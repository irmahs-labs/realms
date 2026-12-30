import { describe, expect, it } from "vitest";

import { AWAKE, along, glide, grown, ringFor, seatAt, soft } from "./motion";

const COUNT = 5;

const SCREENS = [
  { height: 900, name: "a computer", width: 1440 },
  { height: 720, name: "a small computer", width: 1280 },
  { height: 844, name: "a phone", width: 390 },
  { height: 568, name: "a small phone", width: 320 },
  { height: 390, name: "a phone on its side", width: 844 },
] as const;

describe("easing", () => {
  it("goes from 0 to 1 and stays within them", () => {
    for (const ease of [soft, glide]) {
      expect(ease(-1)).toBe(0);
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
      expect(ease(3)).toBe(1);
      expect(ease(0.4)).toBeLessThan(ease(0.6));
    }
  });

  it("follows a path from its start to its end", () => {
    const path = [
      [0, 0],
      [10, 40],
      [60, 40],
      [100, 20],
    ] as const;

    expect(along(path, 0)).toEqual([0, 0]);
    expect(along(path, 1)).toEqual([100, 20]);
  });
});

describe("a waking piece", () => {
  it("is asleep before its moment and whole after it", () => {
    const piece = { long: 1, spring: 1.2, when: 0.5 };

    expect(grown(piece, 0)).toBeCloseTo(0);
    expect(grown(piece, 0.5)).toBeCloseTo(0);
    expect(grown(piece, 1.5)).toBeCloseTo(1);
    expect(grown(piece, AWAKE)).toBeCloseTo(1);
  });

  it("springs a little past its size", () => {
    expect(grown({ long: 1, spring: 1.2, when: 0 }, 0.7)).toBeGreaterThan(1);
    expect(grown({ long: 1, when: 0 }, 0.7)).toBeLessThan(1);
  });
});

describe.each(SCREENS)("the ring on $name", ({ width, height }) => {
  const ring = ringFor(width, height, COUNT);

  it("puts the chosen island in the middle, at its full size", () => {
    const seat = seatAt(ring, 2, 2, COUNT);

    expect(seat.x).toBeCloseTo(width / 2);
    expect(seat.back).toBeCloseTo(0);
    expect(seat.scale).toBeCloseTo(1);
  });

  it("puts its neighbours at the same distance on each side", () => {
    const left = seatAt(ring, 1, 2, COUNT);
    const right = seatAt(ring, 3, 2, COUNT);

    expect(left.x + right.x).toBeCloseTo(width);
    expect(left.x).toBeLessThan(right.x);
    expect(left.y).toBeCloseTo(right.y);
    expect(left.scale).toBeLessThan(1);
  });

  it("keeps every island's middle on the screen", () => {
    for (let i = 0; i < COUNT; i += 1) {
      const { x, y } = seatAt(ring, i, 0, COUNT);

      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(height);
    }
  });

  it("comes back to the same places after a whole turn", () => {
    const now = seatAt(ring, 1, 0, COUNT);
    const later = seatAt(ring, 1, COUNT, COUNT);

    expect(later.x).toBeCloseTo(now.x);
    expect(later.y).toBeCloseTo(now.y);
  });
});
