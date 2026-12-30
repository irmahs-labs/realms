import { wake } from "./alive";
import type { Alive } from "./alive";
import { findFliers, float, swirl } from "./flights";
import type { Flier, Size } from "./flights";
import { ISLANDS, turnTo, wrap } from "./islands";
import type { Look } from "./islands";
import { AWAKE, ringFor, seatAt, soft } from "./motion";
import type { Ring } from "./motion";
import {
  ASPECTS,
  LETTERING,
  backdrops,
  picturesOf,
  sceneMarkup,
} from "./scenery";

/**
 * The hub's painted scene. Each realm has a look, and each look is a whole
 * scene: its backdrop and the same five islands made of its own stuff, in the
 * same places. Choosing a realm turns the ring and slides that realm's scene
 * in from the right, its island waking as it comes.
 *
 * This draws the scene and says what was chosen; src/hub.tsx has the words
 * and the buttons.
 */
const COUNT = ISLANDS.length;

/** How long one scene takes to slide over another, in milliseconds. */
export const SLIDE = 1500;

/** How far into the slide the arriving island starts to wake. */
const STIR = 0.16;

/** It skips the quiet moment before anything opens (seconds)… */
const HEAD_START = 0.35;

/** …and opens a little faster than it then lives. */
const BRISK = 1.4;

/** How firmly the ring is pulled to the island it turns to. */
const PULL = 3.7;

/** How tall a look's own island stands at the front, and how far down its middle sits. */
const STANDS: Readonly<Record<Look, readonly [number, number]>> = {
  ang: [1.04, 0.01],
  dra: [1.06, 0],
  fae: [1.02, 0.01],
  mer: [1, 0.01],
  sha: [1.04, 0],
};

/** How thick each of an island's three clouds is. */
const CLOUD_SHADES = [0.62, 0.9, 0.95];

interface Isle {
  el: HTMLElement;
  size: Size;
  sharp: HTMLElement;
  blurred: HTMLElement;
  /** What broke off it, on a look's own island. */
  loose: HTMLElement | null;
  clouds: HTMLElement[];
}

interface Scene {
  look: Look;
  el: HTMLElement;
  world: HTMLElement;
  back: HTMLElement;
  isles: Isle[];
  /** On the page now, chosen or being covered. */
  isUp: boolean;
  isLoaded: boolean;
  ready: Promise<void>;
  /** Its own island, drawn piece by piece; null where it is a still picture. */
  alive: Alive | null;
  still: HTMLElement | null;
  /** Seconds since its island woke, up to AWAKE, and with no end. */
  born: number;
  awake: number;
  /** The moving island's own time, and how fast it runs, 0 to 1. */
  clock: number;
  pace: number;
  fliers: Flier[] | null;
  isFlying: boolean;
  slide: Animation[] | null;
}

export interface PaintingOptions {
  /** Where the scenes go. */
  view: HTMLElement;
  /** The label that names the island pointed at. */
  tag: HTMLElement;
  /** The island to open on. */
  first: number;
  night: boolean;
  /** The visitor asked for less motion. */
  calm: boolean;
  /** How much of the first scene has loaded, 0 to 1. */
  onLoad: (share: number) => void;
  /** The first scene can be seen. */
  onOpen: () => void;
  /** A realm was chosen: its scene is on its way. */
  onChoose: (index: number) => void;
  /** Its scene is mostly here: its words can come in. */
  onArrive: (index: number) => void;
  /** The ring was turned by hand. */
  onTouch: () => void;
}

export interface Painting {
  go: (index: number) => void;
  setNight: (night: boolean) => void;
  dispose: () => void;
}

const query = (el: HTMLElement, selector: string): HTMLElement => {
  const found = el.querySelector<HTMLElement>(selector);

  if (!found) {
    throw new Error(`The scene has no ${selector}`);
  }

  return found;
};

const nextFrame = () =>
  // oxlint-disable-next-line promise/avoid-new -- requestAnimationFrame has no promise of its own
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

const pause = (ms: number) =>
  // oxlint-disable-next-line promise/avoid-new -- nor has setTimeout
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });

/** A moment when the browser has nothing else to do. */
const idle = () =>
  // oxlint-disable-next-line promise/avoid-new -- nor has requestIdleCallback
  new Promise<void>((resolve) => {
    // Older Safari hasn't got it
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => resolve(), { timeout: 500 });
    } else {
      setTimeout(resolve, 50);
    }
  });

/** Waits for all of them, whether or not each one works out. */
const settled = async (all: Iterable<Promise<unknown> | undefined>) => {
  await Promise.allSettled(all);
};

export const createPainting = ({
  view,
  tag,
  first,
  night: startsAtNight,
  calm,
  onLoad,
  onOpen,
  onChoose,
  onArrive,
  onTouch,
}: PaintingOptions): Painting => {
  const scenes: (Scene | undefined)[] = [];
  const present = () => scenes.filter((scene) => scene !== undefined);
  const sliding = () => present().filter((scene) => scene.slide);

  let ring: Ring = ringFor(1, 1, COUNT);
  let nightGoal = startsAtNight ? 1 : 0;
  let night = nightGoal;

  let chosen = first;
  // Where the ring is heading, where it is, and how fast it turns
  let goal = first;
  let turned = first;
  let speed = 0;
  // Which choice is the latest, so an older one still loading gives way
  let choice = 0;
  let pile = 0;
  let isOpen = false;
  // Taken off the page
  const gone = new AbortController();
  let words = 0;
  let loop = 0;
  let time = 0;
  let struggle = 0;

  let hovered: number | null = null;
  const lifts = ISLANDS.map(() => 0);
  const look = { goalX: 0, goalY: 0, x: 0, y: 0 };
  let hold: { x: number; y: number; at: number; turned: number } | null = null;

  /** Sets how much something shows only when that changes, and drops what can't be seen, so the browser redraws as little as it can. */
  const shades = new WeakMap<HTMLElement, number>();

  const fade = (el: HTMLElement, value: number) => {
    const shade = value < 0.005 ? 0 : Math.round(value * 200) / 200;

    if (shades.get(el) === shade) {
      return;
    }

    shades.set(el, shade);
    el.style.opacity = String(shade);
    el.style.visibility = shade ? "" : "hidden";
  };

  // ---- the scenes, each made when first needed ----

  const ownIsle = (scene: Scene): Isle | undefined =>
    scene.isles[ISLANDS.findIndex((island) => island.look === scene.look)];

  const measureScene = (scene: Scene) => {
    for (const [i, isle] of scene.isles.entries()) {
      const island = ISLANDS[i]?.look ?? "dra";
      const isOwn = island === scene.look;
      const aspect = ASPECTS[`${scene.look}-${island}`];
      const stands = ring.tall && island === "mer" ? 1.06 : STANDS[island][0];
      const fits = ring.tall ? Math.min(1, 1.02 / aspect) : 1;
      const height = ring.unit * (isOwn ? stands * fits : 1);

      isle.size = { height, width: height * aspect };
      isle.el.style.height = `${height}px`;
      isle.el.style.width = `${height * aspect}px`;
    }
  };

  const drawAlive = (scene: Scene) => {
    const isle = ownIsle(scene);

    if (scene.alive && isle) {
      scene.alive.draw(scene.clock, isle.size.height, night, scene.born);
    }
  };

  /** Whether the visitor is waiting for this scene. */
  const isWanted = (scene: Scene) => scenes[chosen] === scene;

  /** Holds back while scenes slide, but never for a scene the visitor is waiting for. */
  const holdBack = async (scene: Scene) => {
    const mustWait = () =>
      !isWanted(scene) && sliding().length > 0 && !gone.signal.aborted;

    while (mustWait()) {
      // oxlint-disable-next-line no-await-in-loop -- looking again until it has stopped
      await pause(100);
    }
  };

  /** The same, and then until a heavy step can't be noticed. */
  const quiet = async (scene: Scene) => {
    await holdBack(scene);

    if (!isWanted(scene)) {
      await idle();
    }
  };

  /** Lays the moving island over the still one. */
  const enliven = async (scene: Scene) => {
    const { look: sceneLook } = scene;

    // Draconia is carved from stone: its island only floats
    if (calm || sceneLook === "dra") {
      return;
    }

    const alive = await wake(
      sceneLook,
      ASPECTS[`${sceneLook}-${sceneLook}`],
      () => quiet(scene)
    );

    const isle = ownIsle(scene);

    if (!alive || !isle) {
      return;
    }

    if (gone.signal.aborted) {
      alive.dispose();

      return;
    }

    scene.alive = alive;
    scene.still = isle.sharp;
    isle.sharp.after(alive.canvas);
    drawAlive(scene);
    fade(alive.canvas, shades.get(isle.sharp) ?? 1);
    fade(isle.sharp, 0);
    isle.sharp = alive.canvas;
  };

  /** Back to the still picture. */
  const rest = (scene: Scene) => {
    const isle = ownIsle(scene);

    if (!scene.alive || !scene.still || !isle) {
      return;
    }

    fade(scene.still, shades.get(scene.alive.canvas) ?? 1);
    isle.sharp = scene.still;
    scene.alive.dispose();
    scene.alive = null;
  };

  const createScene = (sceneLook: Look): Scene => {
    const el = document.createElement("div");

    el.className = `scene ${sceneLook}`;
    el.dataset.woke = calm ? "yes" : "no";
    el.innerHTML = sceneMarkup(sceneLook);
    view.append(el);

    const scene: Scene = {
      alive: null,
      awake: 0,
      back: query(el, ".back"),
      born: calm ? AWAKE : 0,
      clock: 0,
      el,
      fliers: null,
      isFlying: false,
      isLoaded: false,
      isUp: false,
      isles: [...el.querySelectorAll<HTMLElement>(".isle")].map((isle) => ({
        blurred: query(isle, ".soft"),
        clouds: [...isle.querySelectorAll<HTMLElement>(".cloud")],
        el: isle,
        loose: isle.querySelector<HTMLElement>(".loose"),
        sharp: query(isle, "img"),
        size: { height: 0, width: 0 },
      })),
      look: sceneLook,
      pace: 0,
      ready: Promise.resolve(),
      slide: null,
      still: null,
      world: query(el, ".world"),
    };

    const pictures = backdrops(sceneLook).map((src) => {
      const image = new Image();

      image.src = src;

      return image;
    });

    const load = async () => {
      const steps: (() => Promise<void>)[] = [
        ...[...pictures, ...el.querySelectorAll("img")].map(
          (image) => () => image.decode()
        ),
        ...LETTERING[sceneLook].map((font) => async () => {
          await document.fonts?.load(font);
        }),
        () => enliven(scene),
      ];

      // The scene is in its place in the list only after this
      await Promise.resolve();

      // Loading ahead of time goes one small step at a time…
      while (steps.length > 0 && !isWanted(scene)) {
        // oxlint-disable-next-line no-await-in-loop -- one at a time, on purpose
        await holdBack(scene);
        // oxlint-disable-next-line no-await-in-loop -- one at a time, on purpose
        await settled([steps.shift()?.()]);
      }

      let done = 0;

      // …and all that is left at once when the visitor is waiting. A picture
      // that fails leaves a gap; it must not keep the realm shut
      await settled(
        steps.map(async (step) => {
          await settled([step()]);
          done += 1;

          if (!isOpen) {
            onLoad(done / steps.length);
          }
        })
      );
      scene.isLoaded = true;
    };

    scene.ready = load();
    measureScene(scene);

    return scene;
  };

  const sceneAt = (index: number): Scene => {
    const made = scenes[index];

    if (made) {
      return made;
    }

    const scene = createScene(ISLANDS[index]?.look ?? "dra");

    scenes[index] = scene;

    return scene;
  };

  // ---- every frame ----

  const fly = (scene: Scene) => {
    const isle = ownIsle(scene);

    if (calm || !isle) {
      return;
    }

    if (scene.look === "dra") {
      scene.fliers ??= findFliers(scene.el, scene.look);
      swirl(scene.fliers, scene.awake, ring, isle.size);
    } else if (scene.isFlying || scene.born < AWAKE) {
      scene.fliers ??= findFliers(scene.el, scene.look);
      scene.isFlying = float(
        scene.fliers,
        scene.look,
        scene.born,
        ring,
        isle.size
      );
    }
  };

  const layIsle = (scene: Scene, isle: Isle, i: number) => {
    const isOwn = ISLANDS[i]?.look === scene.look;
    const seat = seatAt(ring, i, turned, COUNT);
    const lift = lifts[i] ?? 0;

    const bob = calm
      ? 0
      : Math.sin(time * 0.8 + i * 1.3) * ring.unit * 0.014 * seat.scale;

    // Asleep, our island lies a little lower; waking, it rises
    const down = isOwn && !calm ? (1 - Math.min(1, scene.born / 1.7)) ** 3 : 0;

    const scale = seat.scale * (1 + lift * 0.07) * (1 - down * 0.035);
    const { width, height } = isle.size;
    const x = seat.x - look.x * 22 * (1 - seat.back) - width / 2;

    const y =
      seat.y +
      bob -
      look.y * 10 * (1 - seat.back) +
      (isOwn ? STANDS[scene.look][1] * ring.unit : 0) -
      height / 2 -
      lift * 6 +
      down * height * 0.035;

    const lean = calm ? 0 : Math.sin(time * 0.5 + i * 1.7) * 0.6;

    isle.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${lean.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
    isle.el.style.zIndex = String(Math.round(seat.scale * 100));

    // Only the front island is in focus; the one pointed at clears a little
    const focus = soft(1 - seat.back / 0.32);
    const clear = Math.max(focus, lift * 0.8);

    fade(isle.sharp, Math.min(1, clear * 1.6));
    fade(isle.blurred, Math.min(1, (1 - clear) * 1.6));

    if (isle.loose) {
      fade(isle.loose, Math.min(1, clear * 1.6));
    }

    for (const [n, cloud] of isle.clouds.entries()) {
      fade(cloud, (1 - focus) * (CLOUD_SHADES[n] ?? 0) * (1 - lift * 0.4));

      if (shades.get(cloud)) {
        const drift = calm
          ? 0
          : Math.sin(time * (0.22 + n * 0.09) + i * 2 + n * 2.4) * 7;

        cloud.style.transform = `translateX(${drift.toFixed(2)}%)`;
      }
    }
  };

  const lay = (scene: Scene) => {
    fly(scene);

    for (const [i, isle] of scene.isles.entries()) {
      layIsle(scene, isle, i);
    }

    scene.back.style.setProperty("--lx", look.x.toFixed(3));
    scene.back.style.setProperty("--ly", look.y.toFixed(3));
  };

  const runAlive = (scene: Scene, delta: number) => {
    scene.pace += (1 - scene.pace) * Math.min(1, delta * 2.2);
    scene.clock += delta * scene.pace;
    drawAlive(scene);
  };

  /** While scenes slide, only the arriving island is redrawn, once it stirs; the one being left comes gently to a stop. */
  const drawSliding = (delta: number) => {
    for (const scene of present()) {
      const canDraw = scene.alive && !scene.alive.isLost();

      if (
        canDraw &&
        scene.slide &&
        scene === scenes[chosen] &&
        scene.el.dataset.woke === "yes"
      ) {
        runAlive(scene, delta);
      } else if (canDraw && scene.isUp && !scene.slide && scene.pace > 0.03) {
        scene.pace *= Math.exp(-delta * 14);
        scene.clock += delta * scene.pace;
        drawAlive(scene);
      } else {
        scene.pace = 0;
      }
    }
  };

  /** Draws the moving island on show, more simply on a device that can't keep up. */
  const drawResting = (delta: number) => {
    struggle += ((delta > 0.045 ? 1 : 0) - struggle) * 0.04;

    const isStruggling = struggle > 0.7;

    if (isStruggling) {
      struggle = 0;
    }

    for (const scene of present()) {
      if (scene.isUp && scene.alive) {
        if (scene.alive.isLost() || (isStruggling && !scene.alive.ease())) {
          rest(scene);
        } else if (shades.get(scene.alive.canvas)) {
          runAlive(scene, delta);
        }
      }
    }
  };

  const turnRing = (delta: number) => {
    if (hold) {
      return;
    }

    if (calm) {
      turned = goal;

      return;
    }

    // A spring: it eases away as gently as it settles, even when another
    // realm is chosen half way
    const step = delta / 8;

    for (let n = 0; n < 8; n += 1) {
      speed += ((goal - turned) * PULL * PULL - 2 * PULL * speed) * step;
      turned += speed * step;
    }
  };

  const showNight = () => view.style.setProperty("--night", night.toFixed(3));

  const tick = (delta: number) => {
    time += delta;

    if (!calm) {
      look.x += (look.goalX - look.x) * Math.min(1, delta * 4);
      look.y += (look.goalY - look.y) * Math.min(1, delta * 4);
    }

    if (night !== nightGoal) {
      night += (nightGoal - night) * (calm ? 1 : Math.min(1, delta * 4.5));

      if (Math.abs(nightGoal - night) < 0.01) {
        night = nightGoal;
      }

      showNight();
    }

    turnRing(delta);

    for (const [i, lift] of lifts.entries()) {
      lifts[i] =
        lift + ((hovered === i ? 1 : 0) - lift) * Math.min(1, delta * 9);
    }

    for (const scene of present()) {
      if (scene.el.dataset.woke === "yes") {
        const quicker = 1 + (BRISK - 1) * soft(2.4 - scene.born);

        scene.born = Math.min(
          AWAKE,
          Math.max(HEAD_START, scene.born + delta * quicker)
        );
        scene.awake += delta;
      }

      if (scene.isUp) {
        lay(scene);
      }
    }

    if (sliding().length > 0) {
      drawSliding(delta);
    } else {
      drawResting(delta);
    }
  };

  // ---- from one realm to another ----

  /** Only the chosen scene is left on the page. */
  const settle = () => {
    for (const scene of present()) {
      scene.isUp = scene === scenes[chosen];
      scene.el.className = `scene ${scene.look}${scene.isUp ? " on" : ""}`;

      for (const one of scene.slide ?? []) {
        one.cancel();
      }

      scene.slide = null;

      if (scene.isUp && isOpen) {
        scene.el.dataset.woke = "yes";
      }
    }
  };

  /** Builds a scene in full, too faint to see, so nothing is left to build once it moves. */
  const prepare = async (scene: Scene) => {
    // It sets off asleep, and is already waking when it comes into view
    scene.born = 0;
    scene.awake = 0;
    scene.el.dataset.woke = "no";
    lay(scene);
    drawAlive(scene);
    pile += 1;
    scene.el.style.zIndex = String(pile);
    scene.el.className = `scene ${scene.look} on come faint`;
    await nextFrame();
    await nextFrame();
    await nextFrame();
  };

  /** The scene slides in behind one soft edge, while what is in it slides back by as much, so it seems to be uncovered. */
  const slideIn = async (scene: Scene) => {
    const timing: KeyframeAnimationOptions = {
      duration: SLIDE,
      easing: "cubic-bezier(.45,.05,.3,1)",
      fill: "both",
    };

    scene.isUp = true;
    scene.el.className = `scene ${scene.look} on come`;

    const slide = [
      scene.el.animate(
        [{ transform: "translate3d(134cqw,0,0)" }, { transform: "none" }],
        timing
      ),
      scene.world.animate(
        [{ transform: "translate3d(-134cqw,0,0)" }, { transform: "none" }],
        timing
      ),
    ];

    scene.slide = slide;
    window.setTimeout(() => {
      if (scene.slide === slide) {
        scene.el.dataset.woke = "yes";
      }
    }, SLIDE * STIR);
    await settled(slide.map((one) => one.finished));
  };

  const point = (index: number | null) => {
    hovered = index;
    view.style.cursor = index === null ? "" : "pointer";
    tag.classList.toggle("gone", index === null);

    const isle = index === null ? undefined : scenes[chosen]?.isles[index];

    if (index === null || !isle) {
      return;
    }

    const seat = seatAt(ring, index, turned, COUNT);

    tag.textContent = ISLANDS[index]?.name ?? "";

    const half = tag.offsetWidth / 2 + 8;

    tag.style.left = `${Math.min(ring.width - half, Math.max(half, seat.x))}px`;
    tag.style.top = `${seat.y + isle.size.height * seat.scale * 0.5 + 6}px`;
  };

  const arrive = () => onArrive(chosen);

  /** Whether the ring stands still and the scene is ready, so both can set off together. */
  const canSetOffTogether = (next: number) =>
    !calm &&
    scenes[next]?.isLoaded === true &&
    Math.abs(turned - goal) < 0.02 &&
    sliding().length === 0;

  const change = async (next: number) => {
    const isLatest = () => mine === choice && !gone.signal.aborted;
    const together = canSetOffTogether(next);

    choice += 1;

    const mine = choice;

    if (!together) {
      goal = turnTo(goal, next, COUNT);
    }

    point(null);
    chosen = next;
    window.clearTimeout(words);
    onChoose(next);

    const scene = sceneAt(next);

    await scene.ready;

    if (!isLatest()) {
      return;
    }

    if (calm) {
      turned = goal;
      lay(scene);
      settle();
      arrive();

      return;
    }

    // Going back to a scene that is still being covered: let that finish
    if (scene.isUp) {
      await settled(
        sliding().flatMap((one) => (one.slide ?? []).map((a) => a.finished))
      );

      if (!isLatest()) {
        return;
      }

      if (present().filter((one) => one.isUp).length === 1) {
        settle();
        arrive();

        return;
      }
    }

    await prepare(scene);

    if (!isLatest()) {
      // Another realm was chosen in that moment: put this one away again
      if (scene !== scenes[chosen]) {
        scene.isUp = false;
        scene.el.className = `scene ${scene.look}`;
      }

      return;
    }

    if (together) {
      goal = turnTo(goal, next, COUNT);
    }

    words = window.setTimeout(arrive, SLIDE * 0.5);
    await slideIn(scene);

    if (isLatest()) {
      settle();
    }
  };

  const go = (index: number) => {
    const next = wrap(index, COUNT);

    if (next === chosen) {
      goal = turnTo(goal, next, COUNT);

      return;
    }

    void change(next);
  };

  // ---- turning the ring by hand: drag it round, or flick ----

  /** The island at a point on the page, the nearest first; null for the chosen one. */
  const islandUnder = (event: PointerEvent): number | null => {
    const box = view.getBoundingClientRect();
    const isles = scenes[chosen]?.isles ?? [];

    const seats = isles
      .map((isle, index) => ({
        index,
        isle,
        seat: seatAt(ring, index, turned, COUNT),
      }))
      .toSorted((a, b) => b.seat.scale - a.seat.scale);

    const hit = seats.find(
      ({ isle, seat }) =>
        Math.hypot(
          (event.clientX - box.left - seat.x) / (isle.size.width * seat.scale),
          (event.clientY - box.top - seat.y) / (isle.size.height * seat.scale)
        ) < 0.5
    );

    return hit && hit.index !== chosen ? hit.index : null;
  };

  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) {
      return;
    }

    speed = 0;
    hold = {
      at: event.timeStamp,
      turned,
      x: event.clientX,
      y: event.clientY,
    };
    view.setPointerCapture(event.pointerId);
    onTouch();
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "touch") {
      look.goalX = (event.clientX / window.innerWidth) * 2 - 1;
      look.goalY = (event.clientY / window.innerHeight) * 2 - 1;
    }

    if (hold) {
      turned =
        hold.turned -
        (event.clientX - hold.x) / (ring.width * (ring.tall ? 0.55 : 0.3));
    } else if (event.pointerType !== "touch") {
      point(islandUnder(event));
    }
  };

  const onUp = (event: PointerEvent) => {
    if (!hold) {
      return;
    }

    const { x, y, at, turned: from } = hold;
    const moved = event.clientX - x;

    hold = null;

    // The page is being scrolled instead: the ring goes back by itself
    if (event.type !== "pointerup") {
      return;
    }

    if (Math.hypot(moved, event.clientY - y) < 8) {
      const index = islandUnder(event);

      if (index !== null) {
        go(index);
      }

      return;
    }

    // A flick moves on by one; a longer drag settles on the nearest island
    const isFlick = event.timeStamp - at < 260 && Math.abs(moved) > 45;

    go(isFlick ? Math.round(from) - Math.sign(moved) : Math.round(turned));
  };

  const onLeave = () => point(null);

  // ---- opening ----

  const measure = () => {
    ring = ringFor(view.clientWidth, view.clientHeight, COUNT);

    for (const scene of present()) {
      measureScene(scene);
    }
  };

  const observer = new ResizeObserver(measure);

  const open = async () => {
    const scene = sceneAt(first);

    await scene.ready;

    if (gone.signal.aborted) {
      return;
    }

    settle();
    tick(0.016);
    // The first drawing is the heaviest: it is done before the cover lifts
    await nextFrame();
    await nextFrame();
    await nextFrame();

    if (gone.signal.aborted) {
      return;
    }

    onOpen();
    isOpen = true;
    settle();

    let last = performance.now();

    const run = (now: number) => {
      // After a hitch the ring goes on from where it was, without a jump
      tick(Math.min(0.07, Math.max(0, now - last) / 1000));
      last = now;
      loop = requestAnimationFrame(run);
    };

    loop = requestAnimationFrame(run);

    // The other scenes' pictures come down now, which costs the page nothing…
    for (const { look: other } of ISLANDS) {
      for (const src of other === scene.look ? [] : picturesOf(other)) {
        const image = new Image();

        image.fetchPriority = "low";
        image.src = src;
      }
    }

    // …but making the scenes is work: it waits until this island has woken,
    // or the visitor has moved on
    const isWaking = () =>
      chosen === first && scene.born < AWAKE && !gone.signal.aborted;

    while (isWaking()) {
      // oxlint-disable-next-line no-await-in-loop -- looking again until it has
      await pause(200);
    }

    // Neighbours first
    for (const away of [1, -1, 2, -2]) {
      if (gone.signal.aborted) {
        return;
      }

      // oxlint-disable-next-line no-await-in-loop -- one at a time, on purpose
      await sceneAt(wrap(first + away, COUNT)).ready;
    }
  };

  measure();
  showNight();
  observer.observe(view);
  view.addEventListener("pointerdown", onDown);
  view.addEventListener("pointermove", onMove);
  view.addEventListener("pointerup", onUp);
  view.addEventListener("pointercancel", onUp);
  view.addEventListener("pointerleave", onLeave);
  void open();

  return {
    dispose: () => {
      gone.abort();
      cancelAnimationFrame(loop);
      window.clearTimeout(words);
      observer.disconnect();
      view.removeEventListener("pointerdown", onDown);
      view.removeEventListener("pointermove", onMove);
      view.removeEventListener("pointerup", onUp);
      view.removeEventListener("pointercancel", onUp);
      view.removeEventListener("pointerleave", onLeave);

      for (const scene of present()) {
        scene.alive?.dispose();
        scene.el.remove();
      }
    },
    go,
    setNight: (isNight) => {
      nightGoal = isNight ? 1 : 0;
    },
  };
};
