import { REALMS } from "../realms";

/**
 * The islands floating in the hub, in the order the ring turns through them:
 * the realms you can step into, then the ones still being built. The hub is
 * in English for now, so names here are English only.
 */

/**
 * What a realm makes of the whole scene: Draconia's marble and gold, the Book
 * of Shadows' cut paper, Faeoria's felt, Angkoria's sunset, Meridia's crystal.
 * These short names are also in the pictures' file names (src/hub/art).
 */
export type Look = "dra" | "sha" | "fae" | "ang" | "mer";

export interface Island {
  look: Look;
  /** Its name in the address, "/#cove-of-meridia". */
  slug: string;
  name: string;
  /** Where "Visit realm" goes; none while the realm is being built. */
  href?: string;
  /** A quiz that goes with the realm, on Mini Games. */
  quiz?: string;
}

const realmName = (slug: string) =>
  REALMS.find((realm) => realm.slug === slug)?.name.en ?? slug;

export const ISLANDS: readonly Island[] = [
  {
    href: "/court-of-draconia",
    look: "dra",
    name: realmName("court-of-draconia"),
    slug: "court-of-draconia",
  },
  {
    href: "/book-of-shadows",
    look: "sha",
    name: realmName("book-of-shadows"),
    quiz: "https://minigames.irmahs.dev/quizzes/what-type-of-witch",
    slug: "book-of-shadows",
  },
  { look: "fae", name: "Meadow of Faeoria", slug: "meadow-of-faeoria" },
  { look: "ang", name: "Kingdom of Angkoria", slug: "kingdom-of-angkoria" },
  { look: "mer", name: "Cove of Meridia", slug: "cove-of-meridia" },
];

/** The island an address's fragment names, or the first. */
export const islandAt = (hash: string): number =>
  Math.max(
    0,
    ISLANDS.findIndex((island) => `#${island.slug}` === hash)
  );

/** "Court of Draconia" → "Court of" and "Draconia": a look may dress each. */
export const nameParts = (name: string): readonly [string, string] => {
  const space = name.lastIndexOf(" ");

  return [name.slice(0, Math.max(0, space)), name.slice(space + 1)];
};

/** The island at turn `step` of the ring, which turns forever both ways. */
export const wrap = (step: number, count: number): number =>
  ((step % count) + count) % count;

/**
 * The step to turn to so that island `index` faces the visitor, going the
 * short way round from `step`.
 */
export const turnTo = (step: number, index: number, count: number): number => {
  let distance = wrap(index - wrap(step, count), count);

  if (distance > count / 2) {
    distance -= count;
  }

  return step + distance;
};
