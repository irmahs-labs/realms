import type { Look } from "./islands";
import { AWAKE, along, glide, soft } from "./motion";
import type { Path, Point, Ring } from "./motion";

/**
 * What comes out of an island as it wakes: moths and butterflies pop out,
 * slow down and float along a loose path to where they live, always to the
 * side of the island; Draconia's elements come out of the disc and swirl
 * slowly round it for as long as the visitor stays.
 */

/** The front island's own size on the page. */
export interface Size {
  width: number;
  height: number;
}

export interface Flier {
  el: HTMLElement;
  /** Percent of the hub's short side. */
  size: number;
  /** Its height over its width. */
  stretch: number;
  /** Where it lives, in percent, on a wide screen and on a tall one. */
  home: Point;
  phoneHome: Point;
}

interface Flight {
  /** Places are from the island's middle, in shares of its size. */
  from: Point;
  bends: readonly [Point, Point];
  /** Where a guest drifts off to, instead of staying. */
  to?: Point;
  /** Seconds after the island wakes. */
  start: number;
  done: number;
}

const flight = (
  from: Point,
  start: number,
  done: number,
  one: Point,
  two: Point,
  to?: Point
): Flight => ({ bends: [one, two], done, from, start, to });

/** In the order they stand in the scene (scenery.ts). */
const FLIGHTS: Readonly<Partial<Record<Look, readonly Flight[]>>> = {
  fae: [
    flight([-0.33, 0.04], 0.8, 7, [-0.5, -0.36], [-1, -0.1]),
    flight([0.35, 0.04], 1.15, 7.4, [0.55, -0.38], [1.02, -0.08]),
    flight([0.33, 0], 1.6, 7.8, [0.72, -0.05], [0.8, -0.5]),
    flight([-0.35, 0.02], 2, 7.4, [-0.7, 0.06], [-0.85, -0.4], [-1.12, -0.12]),
    flight([0.34, 0.06], 2.4, 7.8, [0.62, 0.22], [1, 0.12], [1.15, -0.14]),
  ],
  sha: [
    flight([-0.14, 0.02], 0.6, 7, [-0.42, -0.34], [-0.98, -0.12]),
    flight([0.16, 0.02], 0.95, 7.4, [0.4, -0.42], [1, -0.1]),
    flight([0.02, -0.02], 1.4, 7.8, [0.3, -0.5], [-0.35, -0.62]),
    flight([0.1, 0.04], 1.8, 7.4, [0.6, -0.1], [0.85, -0.42], [1.12, -0.12]),
    flight([-0.1, 0.04], 2.2, 7.8, [-0.6, 0], [-0.9, -0.38], [-1.12, -0.1]),
  ],
};

/** The things in a scene that fly out, and where each one lives. */
export const findFliers = (scene: HTMLElement, look: Look): Flier[] =>
  [
    ...scene.querySelectorAll<HTMLElement>(
      look === "dra" ? ".air.hang:not(.near)" : ".air.flit"
    ),
  ].map((el) => {
    const at = (name: string) =>
      Number(el.style.getPropertyValue(name).replace("%", ""));

    return {
      el,
      home: [at("--x"), at("--y")],
      phoneHome: [at("--px"), at("--py")],
      stretch: el.offsetHeight / el.offsetWidth || 1,
      size: at("--s"),
    };
  });

interface Pose {
  /** How far from home, in pixels. */
  x: number;
  y: number;
  scale: number;
  turn: number;
  opacity: number;
  /** In front of the island, or behind it. */
  isBehind?: boolean;
}

const apply = (el: HTMLElement, pose: Pose) => {
  el.style.translate = `${pose.x.toFixed(1)}px ${pose.y.toFixed(1)}px`;
  el.style.scale = pose.scale.toFixed(3);
  el.style.rotate = `${pose.turn.toFixed(1)}deg`;
  el.style.opacity = pose.opacity.toFixed(2);
  el.style.zIndex = pose.isBehind ? "60" : "110";
};

/** Back to its own place, where the stylesheet moves it. */
const land = (el: HTMLElement) => {
  for (const name of ["translate", "scale", "rotate", "opacity", "z-index"]) {
    el.style.removeProperty(name);
  }
};

const homeOf = ({ home, phoneHome }: Flier, ring: Ring): Point => {
  const [x, y] = ring.tall ? phoneHome : home;

  return [(x / 100) * ring.width, (y / 100) * ring.height];
};

const halfOf = ({ size }: Flier, ring: Ring) =>
  (size * Math.min(ring.width, ring.height)) / 200;

/** Seconds the elements take to go once round the disc. */
const ROUND = 44;

/** Where each element sets off from, in degrees, 90 being in front. */
const OFFS = [200, 110, 290, 20];

/** Draconia's elements, `t` seconds after the island woke. */
export const swirl = (
  fliers: readonly Flier[],
  t: number,
  ring: Ring,
  isle: Size
) => {
  for (const [i, flier] of fliers.entries()) {
    const half = halfOf(flier, ring);
    const [homeX, homeY] = homeOf(flier, ring);

    // A little quicker as they come out, then one steady pace, a quarter of
    // the way round from each other
    const angle =
      (((OFFS[i] ?? 0) - (t / ROUND) * 360 - 70 * glide(t / 4)) * Math.PI) /
      180;

    const since = t - 0.1 - i * 0.06;
    const out = glide(since / 1.6);
    const front = Math.sin(angle);

    const reach = Math.min(
      isle.width * 0.72,
      ring.width * 0.5 - half * 1.25 - 4
    );

    const bob = 0.012 * Math.sin(t * 0.9 + i * 1.9);

    const x =
      ring.width / 2 +
      Math.cos(angle) * reach * out +
      (1 - out) * 0.02 * isle.width;

    const y =
      ring.middle +
      isle.height * (-0.17 * (1 - out) + (0.04 + 0.17 * front + bob) * out);

    apply(flier.el, {
      // They leave by the front of the disc, then go behind the island while
      // they are on the far side
      isBehind: front <= 0 && out > 0.85,
      opacity: soft(since / 0.25),
      scale: (0.15 + 0.85 * soft(since / 0.7)) * (1 + front * 0.14 * out),
      turn: Math.cos(angle) * 9 * out,
      x: x - homeX - half,
      y: y - homeY - half * flier.stretch,
    });
  }
};

const floatPose = (
  flier: Flier,
  one: Flight,
  i: number,
  t: number,
  ring: Ring,
  isle: Size
): Pose => {
  const half = halfOf(flier, ring);
  const [left, top] = homeOf(flier, ring);
  const homeX = left + half;
  const homeY = top + half;
  // Where there is little room beside the island, the path is drawn in to fit
  const room = Math.min(1, (ring.width / 2 - half - 22) / isle.width);

  const spot = ([x, y]: Point, within = 1): Point => [
    ring.width / 2 + x * within * isle.width,
    ring.middle + y * isle.height,
  ];

  const path: Path = [
    spot(one.from),
    spot(one.bends[0], room),
    spot(one.bends[1], room),
    one.to ? spot(one.to, room) : [homeX, homeY],
  ];

  const where = (when: number): Point => {
    const x = Math.min(
      1,
      Math.max(0, (when - one.start) / (one.done - one.start))
    );

    const [px, py] = along(path, glide(x));
    // The breeze: slow, uneven, and gone by the time it is home
    const breeze = isle.height * 0.055 * Math.sin(Math.PI * Math.sqrt(x));

    return [
      px +
        breeze *
          (Math.sin(when * 1.15 + i * 2.1) + 0.45 * Math.sin(when * 2.3 + i)),
      py +
        breeze *
          (Math.cos(when * 1.45 + i * 1.7) +
            0.4 * Math.sin(when * 2.9 + i * 3)),
    ];
  };

  const [x, y] = where(t);
  // It tips a little the way it is going
  const drift = (where(t + 0.12)[0] - where(t - 0.12)[0]) / isle.width;

  const inside = Math.min(ring.width - half - 6, Math.max(half + 6, x));

  return {
    opacity:
      soft((t - one.start) / 0.5) * (one.to ? soft((one.done - t) / 2) : 1),
    scale: 0.15 + 0.85 * soft((t - one.start) / 1.3),
    turn: Math.max(-28, Math.min(28, drift * 260)),
    x: inside - homeX,
    y: y - homeY,
  };
};

/**
 * Moths and butterflies, `t` seconds after the island woke. Gives back
 * whether any may still be on its way.
 */
export const float = (
  fliers: readonly Flier[],
  look: Look,
  t: number,
  ring: Ring,
  isle: Size
): boolean => {
  const flights = FLIGHTS[look] ?? [];

  for (const [i, flier] of fliers.entries()) {
    const one = flights[i];

    if (!one || t >= one.done) {
      land(flier.el);
    } else {
      apply(flier.el, floatPose(flier, one, i, t, ring, isle));
    }
  }

  return t < AWAKE;
};
