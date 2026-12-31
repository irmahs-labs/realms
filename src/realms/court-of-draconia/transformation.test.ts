import { describe, expect, it } from "vitest";

import { ease, momentAt, silhouetteOf } from "./transformation";

/** A picture from rows of "#" (solid) and "." (clear). */
const picture = (rows: string[]) => {
  const cells = rows.join("");
  const pixels = new Uint8ClampedArray(cells.length * 4);

  for (const [index, cell] of [...cells].entries()) {
    pixels[index * 4 + 3] = cell === "#" ? 255 : 0;
  }

  return silhouetteOf(pixels, cells.length / rows.length, rows.length);
};

describe("ease", () => {
  it("stays at 0 before and 1 after", () => {
    expect(ease(0.2, 0.6, 0.1)).toBe(0);
    expect(ease(0.2, 0.6, 0.4)).toBeCloseTo(0.5);
    expect(ease(0.2, 0.6, 0.9)).toBe(1);
  });
});

describe("silhouetteOf", () => {
  it("is deeper inside, and further out is further below zero", () => {
    const { distances } = picture([
      ".......",
      ".#####.",
      ".#####.",
      ".#####.",
      ".......",
    ]);

    const at = (x: number, y: number) => distances[y * 7 + x];

    expect(at(3, 2)).toBe(2);
    expect(at(1, 2)).toBe(1);
    expect(at(0, 2)).toBe(-1);
    expect(at(0, 0)).toBeCloseTo(-Math.SQRT2);
  });

  it("measures from every side", () => {
    const { distances } = picture(["#....", ".....", "....#"]);

    expect(distances[4]).toBe(-2);
    expect(distances[10]).toBe(-2);
  });
});

describe("momentAt", () => {
  it("starts a dragon and ends a human, with no light left", () => {
    expect(momentAt(0)).toEqual({ human: false, lit: 0, melt: 0, solid: 1 });
    expect(momentAt(1)).toEqual({ human: true, lit: 0, melt: 1, solid: 1 });
  });

  it("changes statue only when the light hides it", () => {
    expect(momentAt(0.499).lit).toBe(1);
    expect(momentAt(0.5).lit).toBe(1);
    expect(momentAt(0.499).solid).toBe(0);
    expect(momentAt(0.5).solid).toBe(0);
  });
});
