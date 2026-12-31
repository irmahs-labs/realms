/**
 * The sums behind a Court member turning from dragon to human: both shapes
 * as distances to their own edge, so one can melt into the other, and what
 * is seen at each moment. The drawing is turning.ts.
 */

/** A shape on a small grid: how far inside (+) or outside (-) its edge. */
export interface Silhouette {
  width: number;
  height: number;
  distances: Float32Array;
}

const DIAGONAL = Math.SQRT2;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** 0 up to `from`, 1 after `to`, and an eased way between. */
export const ease = (from: number, to: number, value: number) => {
  const x = clamp((value - from) / (to - from));

  return x * x * (3 - 2 * x);
};

/** How far each cell is from the nearest one that `isTarget`, near enough. */
const distanceTo = (
  width: number,
  height: number,
  isTarget: (index: number) => boolean
) => {
  const far = width + height;
  const out = new Float32Array(width * height);

  const at = (x: number, y: number) =>
    x < 0 || x >= width || y < 0 || y >= height
      ? far
      : (out[y * width + x] ?? far);

  // Down from the top left, then back up from the bottom right
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      out[index] = isTarget(index)
        ? 0
        : Math.min(
            far,
            at(x - 1, y) + 1,
            at(x, y - 1) + 1,
            at(x - 1, y - 1) + DIAGONAL,
            at(x + 1, y - 1) + DIAGONAL
          );
    }
  }

  for (let y = height - 1; y >= 0; y -= 1) {
    for (let x = width - 1; x >= 0; x -= 1) {
      const index = y * width + x;
      out[index] = Math.min(
        out[index] ?? far,
        at(x + 1, y) + 1,
        at(x, y + 1) + 1,
        at(x + 1, y + 1) + DIAGONAL,
        at(x - 1, y + 1) + DIAGONAL
      );
    }
  }

  return out;
};

/** The shape of a picture, from its pixels (RGBA). */
export const silhouetteOf = (
  pixels: Uint8ClampedArray,
  width: number,
  height: number
): Silhouette => {
  const isInside = (index: number) => (pixels[index * 4 + 3] ?? 0) > 127;
  const outside = distanceTo(width, height, isInside);
  const inside = distanceTo(width, height, (index) => !isInside(index));

  return {
    distances: inside.map(
      (distance, index) => distance - (outside[index] ?? 0)
    ),
    height,
    width,
  };
};

export interface Moment {
  /** How much of the body the light has climbed, 0 to 1. */
  lit: number;
  /** How far the shape is from the dragon's (0) to the human's (1). */
  melt: number;
  /** Which statue stands behind the light. */
  human: boolean;
  /** How solid that statue is: gone while the shape melts. */
  solid: number;
}

/**
 * What is seen at `progress`, 0 a dragon and 1 a human: the light climbs the
 * body, the shape melts while there is only light, then the light lifts.
 */
export const momentAt = (progress: number): Moment => ({
  human: progress >= 0.5,
  lit: progress < 0.5 ? ease(0, 0.34, progress) : 1 - ease(0.66, 1, progress),
  melt: ease(0.26, 0.74, progress),
  solid:
    progress < 0.5
      ? 1 - ease(0.24, 0.36, progress)
      : ease(0.64, 0.76, progress),
});
