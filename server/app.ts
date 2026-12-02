import { Hono } from "hono";

import { placeRequest } from "../src/realms/book-of-shadows/place-search";
import type { PlaceAnswer } from "../src/realms/book-of-shadows/place-search";
import { brewRequest } from "../src/realms/book-of-shadows/potion-brewing/api";
import type {
  Book,
  BrewAnswer,
  Brewer,
  LatestBrew,
  SoloBook,
  SoloBrewAnswer,
} from "../src/realms/book-of-shadows/potion-brewing/api";
import {
  bookOf,
  brew,
  foundPageOf,
  isPotion,
  soloBookOf,
  soloFoundPageOf,
} from "../src/realms/book-of-shadows/potion-brewing/brewing";
import { isValidSelection } from "../src/realms/book-of-shadows/potion-brewing/rules";
import type { Selection } from "../src/realms/book-of-shadows/potion-brewing/rules";
import {
  HALL_SIZE,
  draconoidRequest,
} from "../src/realms/court-of-draconia/api";
import type { Hall, HallEntry } from "../src/realms/court-of-draconia/api";
import { isValidName, tidyName } from "../src/realms/court-of-draconia/rules";
import { clientAddress } from "./client-address";
import type { DraconoidFields } from "./draconoids";
import { createLimiter } from "./limiter";
import type { SearchPlaces } from "./places";
import type { BrewLog, Recorded } from "./potions";
import { shortName } from "./session";
import type { IsAdmin, SessionAccount, WhoIs } from "./session";
import type { AskWitchQuiz } from "./witch-quiz";

/** Enough for anyone mixing by hand; too few to try every mix in a night. */
const BREWS_PER_MINUTE = 30;

/**
 * What a brew request put in the cauldron, or null when it is not JSON, not
 * a cauldron, or a cauldron that cannot be: an ingredient that is not in the
 * pantry, a form it does not come in, too few or too many.
 */
const readCauldron = async (request: Request): Promise<Selection | null> => {
  try {
    const parsed = brewRequest.safeParse(await request.json());

    return parsed.success && isValidSelection(parsed.data.ingredients)
      ? parsed.data.ingredients
      : null;
  } catch {
    return null;
  }
};

/** Plenty for anyone making and remaking their draconoid; too few to flood the hall. */
const SAVES_PER_MINUTE = 20;

/**
 * Birthplace searches a visitor may make a minute: the field asks once a
 * pause in typing, so this is plenty, and keeps Open-Meteo's free service
 * from being used through this server.
 */
const SEARCHES_PER_MINUTE = 30;

/**
 * Witch quiz results a visitor may ask for a minute: the profile asks once
 * as it opens. Each one is a request to Mini Games, and from there to the
 * account service.
 */
const QUIZ_ASKS_PER_MINUTE = 20;

/** The text of a birthplace search, or null when it is not one. */
const readPlaceQuery = async (request: Request): Promise<string | null> => {
  try {
    const parsed = placeRequest.safeParse(await request.json());

    return parsed.success ? parsed.data.query.trim() || null : null;
  } catch {
    return null;
  }
};

/** A draconoid's number in the hall, as the database has it: a bigint. */
const DRACONOID_ID = /^\d{1,18}$/u;

/**
 * The draconoid a request asks to save, its name tidied, or null when it is
 * not JSON, not a draconoid, or one whose name the hall can't show.
 */
const readDraconoid = async (
  request: Request
): Promise<DraconoidFields | null> => {
  try {
    const parsed = draconoidRequest.safeParse(await request.json());

    if (!parsed.success) {
      return null;
    }

    const name = tidyName(parsed.data.name);

    return isValidName(name) ? { ...parsed.data, name } : null;
  } catch {
    return null;
  }
};

interface AppOptions {
  whoIs: WhoIs;
  /** Potion Brewing's shared recipe book. */
  potions: {
    readBrews: (userId: string | null) => Promise<BrewLog>;
    recordBrew: (potion: string, account: SessionAccount) => Promise<Recorded>;
    readLatest: () => Promise<LatestBrew | null>;
    readBrewers: (potion: string) => Promise<Brewer[]>;
    /** The player's own book, played solo. */
    readSoloFinds: (userId: string) => Promise<ReadonlyMap<string, string>>;
    recordSoloBrew: (
      userId: string,
      potion: string
    ) => Promise<{ isNew: boolean; foundAt: string }>;
    resetSolo: (userId: string) => Promise<void>;
  };
  /** The Court of Draconia's hall: one draconoid per account. */
  draconoids: {
    readHall: (limit: number) => Promise<HallEntry[]>;
    readMine: (userId: string) => Promise<HallEntry | null>;
    save: (
      account: SessionAccount,
      fields: DraconoidFields
    ) => Promise<HallEntry>;
    removeMine: (userId: string) => Promise<void>;
    /** False when there is no such draconoid. */
    remove: (id: string) => Promise<boolean>;
  };
  /** The visitor's witch quiz result, asked of Mini Games with their cookie. */
  witchQuiz: AskWitchQuiz;
  /** Towns for the birthplace field, asked of Open-Meteo by this server. */
  searchPlaces: SearchPlaces;
  /** Whether a visitor may take draconoids down, from their cookie. */
  isAdmin: IsAdmin;
  /** The site's own origin; brews and saves from any other are refused. */
  appOrigin: string;
}

/**
 * The server's routes: /api for who is signed in, Potion Brewing's recipe
 * books, the witch quiz result on the Book of Shadows' profile and the Court
 * of Draconia's hall. Who someone is comes from the
 * shared irmahs.dev sign-in cookie, asked of the account service, never from
 * anything the page sends.
 */
export const createApp = ({
  whoIs,
  potions,
  draconoids,
  witchQuiz,
  searchPlaces,
  isAdmin,
  appOrigin,
}: AppOptions) => {
  const app = new Hono();
  const brews = createLimiter({ max: BREWS_PER_MINUTE, windowMs: 60_000 });
  const saves = createLimiter({ max: SAVES_PER_MINUTE, windowMs: 60_000 });

  // Signed in or not, so these count by the visitor's address.
  const searches = createLimiter({
    max: SEARCHES_PER_MINUTE,
    windowMs: 60_000,
  });

  const quizAsks = createLimiter({
    max: QUIZ_ASKS_PER_MINUTE,
    windowMs: 60_000,
  });

  app.get("/healthz", (c) => c.text("ok"));

  // Answers carry account data or change with every brew.
  app.use("/api/*", (c, next) => {
    c.header("cache-control", "no-store");

    return next();
  });

  app.get("/api/me", async (c) => {
    const { account, setCookies } = await whoIs(c.req.header("cookie"));

    for (const cookie of setCookies) {
      c.header("set-cookie", cookie, { append: true });
    }

    return c.json({
      account: account ? { name: shortName(account.name) } : null,
    });
  });

  app.get("/api/potions", async (c) => {
    const { account } = await whoIs(c.req.header("cookie"));

    const [log, latest] = await Promise.all([
      potions.readBrews(account?.id ?? null),
      potions.readLatest(),
    ]);

    return c.json({ latest, pages: bookOf(log) } satisfies Book);
  });

  app.get("/api/potions/brewers", async (c) => {
    const potion = c.req.query("potion") ?? "";

    if (!isPotion(potion)) {
      return c.text("There is no potion by that name.", 404);
    }

    return c.json({ brewers: await potions.readBrewers(potion) });
  });

  /**
   * What every brew must be: from the site itself, since the sign-in cookie
   * reaches here from any irmahs.dev page; by someone signed in; within
   * their brews a minute; and a cauldron that can be. Either the refusal to
   * send, or who is brewing and what.
   */
  const takeBrew = async (
    request: Request,
    cookie: string | undefined
  ): Promise<
    | { refused: string; status: 400 | 401 | 403 | 429 }
    | { account: SessionAccount; cauldron: Selection }
  > => {
    if (request.headers.get("origin") !== appOrigin) {
      return {
        refused: "Brews are only taken from the site itself.",
        status: 403,
      };
    }

    const { account } = await whoIs(cookie);

    if (!account) {
      return { refused: "Sign in to brew.", status: 401 };
    }

    if (!brews.allow(account.id)) {
      return {
        refused: "The cauldron needs a moment. Try again in a minute.",
        status: 429,
      };
    }

    const cauldron = await readCauldron(request);

    return cauldron
      ? { account, cauldron }
      : { refused: "That brew was not understood.", status: 400 };
  };

  // The server brews, so the page never needs the recipes: it sends what is
  // in the cauldron and hears back a potion or a hint.
  app.post("/api/potions/brew", async (c) => {
    const taken = await takeBrew(c.req.raw, c.req.header("cookie"));

    if ("refused" in taken) {
      return c.text(taken.refused, taken.status);
    }

    const { account, cauldron } = taken;
    const log = await potions.readBrews(account.id);
    const result = brew(cauldron, new Set(log.keys()));

    if (result.type === "mystery") {
      return c.json(result satisfies BrewAnswer);
    }

    const { brewers, first, isNew } = await potions.recordBrew(
      result.recipe.name,
      { id: account.id, name: shortName(account.name) }
    );

    return c.json({
      first,
      isNew,
      page: foundPageOf(result.recipe, brewers),
      type: "potion",
    } satisfies BrewAnswer);
  });

  // Played solo: the player's own book, on their account, apart from the
  // shared one. Brewing for it never puts a name in the shared book.
  app.get("/api/potions/solo", async (c) => {
    const { account } = await whoIs(c.req.header("cookie"));

    if (!account) {
      return c.text("Sign in to keep your own grimoire.", 401);
    }

    const finds = await potions.readSoloFinds(account.id);

    return c.json({ pages: soloBookOf(finds) } satisfies SoloBook);
  });

  app.post("/api/potions/solo/brew", async (c) => {
    const taken = await takeBrew(c.req.raw, c.req.header("cookie"));

    if ("refused" in taken) {
      return c.text(taken.refused, taken.status);
    }

    const { account, cauldron } = taken;
    const finds = await potions.readSoloFinds(account.id);
    const result = brew(cauldron, new Set(finds.keys()));

    if (result.type === "mystery") {
      return c.json(result satisfies SoloBrewAnswer);
    }

    const { foundAt, isNew } = await potions.recordSoloBrew(
      account.id,
      result.recipe.name
    );

    return c.json({
      isNew,
      page: soloFoundPageOf(result.recipe, foundAt),
      type: "potion",
    } satisfies SoloBrewAnswer);
  });

  app.delete("/api/potions/solo", async (c) => {
    if (c.req.header("origin") !== appOrigin) {
      return c.text("Only the site itself can start a grimoire over.", 403);
    }

    const { account } = await whoIs(c.req.header("cookie"));

    if (!account) {
      return c.text("Sign in to start over.", 401);
    }

    await potions.resetSolo(account.id);

    return c.body(null, 204);
  });

  // The visitor's witch quiz result for the Book of Shadows' profile, asked
  // of Mini Games with their cookie: the quiz and its results live there.
  app.get("/api/book-of-shadows/witch-quiz", async (c) => {
    if (!quizAsks.allow(clientAddress(c.req.raw.headers))) {
      return c.text("Too many asks. Try again in a minute.", 429);
    }

    const answer = await witchQuiz(c.req.header("cookie"));

    if (!answer) {
      return c.text("Mini Games can't be reached right now.", 502);
    }

    return c.json(answer);
  });

  // Towns for the birthplace field, asked of Open-Meteo from here so the
  // visitor's browser never reaches it. Only the site's own page asks.
  app.post("/api/book-of-shadows/places", async (c) => {
    if (c.req.header("origin") !== appOrigin) {
      return c.text("Towns are only searched from the site itself.", 403);
    }

    if (!searches.allow(clientAddress(c.req.raw.headers))) {
      return c.text("Too many searches. Try again in a minute.", 429);
    }

    const query = await readPlaceQuery(c.req.raw);

    if (!query) {
      return c.text("That search was not understood.", 400);
    }

    const places = await searchPlaces(query);

    if (!places) {
      return c.text("Towns can't be searched right now.", 502);
    }

    return c.json({ places } satisfies PlaceAnswer);
  });

  // The hall: everyone's draconoids, signed in or not, and the asker's own.
  // An admin is asked of the account service only when signed in.
  app.get("/api/court-of-draconia/hall", async (c) => {
    const cookie = c.req.header("cookie");
    const { account } = await whoIs(cookie);

    const [all, mine, admin] = await Promise.all([
      draconoids.readHall(HALL_SIZE),
      account ? draconoids.readMine(account.id) : null,
      account ? isAdmin(cookie) : false,
    ]);

    return c.json({ admin, draconoids: all, mine } satisfies Hall);
  });

  // Makes or remakes the asker's draconoid: from the site itself, since the
  // sign-in cookie reaches here from any irmahs.dev page, signed in, and a
  // name the hall can show. The tier is never the page's to set.
  app.put("/api/court-of-draconia/me", async (c) => {
    if (c.req.header("origin") !== appOrigin) {
      return c.text("Draconoids are only made from the site itself.", 403);
    }

    const { account } = await whoIs(c.req.header("cookie"));

    if (!account) {
      return c.text("Sign in to make your draconoid.", 401);
    }

    if (!saves.allow(account.id)) {
      return c.text("That's a lot of changes. Try again in a minute.", 429);
    }

    const fields = await readDraconoid(c.req.raw);

    if (!fields) {
      return c.text(
        "A name is 1 to 30 letters, with spaces, hyphens or apostrophes between them.",
        400
      );
    }

    const saved = await draconoids.save(
      { id: account.id, name: shortName(account.name) },
      fields
    );

    return c.json(saved satisfies HallEntry);
  });

  app.delete("/api/court-of-draconia/me", async (c) => {
    if (c.req.header("origin") !== appOrigin) {
      return c.text("Draconoids are only let go from the site itself.", 403);
    }

    const { account } = await whoIs(c.req.header("cookie"));

    if (!account) {
      return c.text("Sign in to let your draconoid go.", 401);
    }

    await draconoids.removeMine(account.id);

    return c.body(null, 204);
  });

  // Takes someone's draconoid down: admins only, listed for ADMIN_APP in the
  // account service's APP_ACCESS.
  app.delete("/api/court-of-draconia/draconoids/:id", async (c) => {
    if (c.req.header("origin") !== appOrigin) {
      return c.text(
        "Draconoids are only taken down from the site itself.",
        403
      );
    }

    const cookie = c.req.header("cookie");
    const { account } = await whoIs(cookie);

    if (!account) {
      return c.text("Sign in to take a draconoid down.", 401);
    }

    if (!(await isAdmin(cookie))) {
      return c.text("Only an admin can take a draconoid down.", 403);
    }

    const id = c.req.param("id");

    if (!(DRACONOID_ID.test(id) && (await draconoids.remove(id)))) {
      return c.text("There is no such draconoid.", 404);
    }

    return c.body(null, 204);
  });

  return { app };
};
