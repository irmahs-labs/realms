/** The hub's movement as plain sums, apart from the page and the pictures. */

/** Seconds after which an island is wide awake. */
export const AWAKE = 8;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Eases in and out, from 0 to 1. */
export const soft = (x: number): number => {
  const v = clamp(x);

  return v * v * (3 - 2 * v);
};

/** A soft pop, then a long glide to a stop, from 0 to 1. */
export const glide = (x: number): number => 1 - (1 - clamp(x) ** 1.2) ** 2.5;

export interface Waking {
  /** When it starts and how long it takes, in seconds. */
  when: number;
  long: number;
  /** How much it springs past its full size before it settles. */
  spring?: number;
}

/** How far along a waking piece is, 0 to 1, a little past it when it springs. */
export const grown = (
  { when, long, spring = 0 }: Waking,
  born: number
): number => {
  const x = clamp((born - when) / long) - 1;

  return 1 + (spring + 1) * x ** 3 + spring * x ** 2;
};

export type Point = readonly [number, number];

/** Where a path starts, the two bends it goes by, and where it ends. */
export type Path = readonly [Point, Point, Point, Point];

/** The point a share `u` of the way along a loose path. */
export const along = ([from, one, two, to]: Path, u: number): Point => {
  const v = 1 - u;

  const at = (n: 0 | 1) =>
    v * v * v * from[n] +
    3 * v * v * u * one[n] +
    3 * v * u * u * two[n] +
    u * u * u * to[n];

  return [at(0), at(1)];
};

/** The ring the islands stand on, seen a little from above. */
export interface Ring {
  /** The hub's own width and height. */
  width: number;
  height: number;
  /** Held upright, as on a phone. */
  tall: boolean;
  /** The front island's height, before each one's own. */
  unit: number;
  /** How far down the front island's middle is. */
  middle: number;
  /** How far out the ring goes, as one smooth curve. */
  a: number;
  b: number;
  /** How much higher the back is than the front. */
  rise: number;
}

/** The angle from one of `count` islands to the next. */
const stepOf = (count: number) => (Math.PI * 2) / count;

export const ringFor = (width: number, height: number, count: number): Ring => {
  const tall = width < height;
  const short = height < 480;

  const unit = tall
    ? Math.min(height * 0.46, width * 0.94)
    : Math.min(height * (short ? 0.53 : 0.6), width * 0.36);

  // On a short phone the island moves up to leave the words their room
  const middle = tall
    ? Math.min(height * 0.445, height - 270 - unit * 0.53)
    : height * (short ? 0.4 : 0.415);

  // Where the side islands and the two at the back stand, from the middle
  const side = tall ? width * 0.47 : Math.min(width * 0.4, unit * 1.5);
  const rear = tall ? width * 0.27 : Math.min(width * 0.24, unit * 0.86);
  const p = Math.sin(stepOf(count));
  const q = Math.sin(2 * stepOf(count));

  return {
    a: (side * p + rear * q) / (p * p + q * q),
    b: (side * q - rear * p) / (p * p + q * q),
    height,
    middle,
    rise: tall
      ? Math.min(unit * 0.72, (middle - 64 - unit * 0.19) / 0.905)
      : unit * 0.22,
    tall,
    unit,
    width,
  };
};

export interface Seat {
  x: number;
  y: number;
  /** Its size: 1 at the front. */
  scale: number;
  /** 0 at the front, 1 right at the back. */
  back: number;
}

/** Where island `index` stands when the ring is turned to `turned`. */
export const seatAt = (
  ring: Ring,
  index: number,
  turned: number,
  count: number
): Seat => {
  const angle = (index - turned) * stepOf(count);
  const back = (1 - Math.cos(angle)) / 2;

  return {
    back,
    scale: 1 / (1 + 1.75 * back ** 0.715),
    x: ring.width / 2 + Math.sin(angle) * ring.a + Math.sin(2 * angle) * ring.b,
    y: ring.middle - back * ring.rise,
  };
};
