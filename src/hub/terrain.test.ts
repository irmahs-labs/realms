import { describe, expect, it } from "vitest";

import { ISLANDS } from "./islands";
import { crag, islandRock } from "./terrain";

const pointsOf = (geometry: ReturnType<typeof crag>["body"]) => {
  const points = geometry.getAttribute("position");

  return Array.from({ length: points.count }, (_, i) => ({
    away: Math.hypot(points.getX(i), points.getZ(i)),
    y: points.getY(i),
  }));
};

describe("the islands' rock", () => {
  it.each(ISLANDS)("$name has flat ground for what stands on it", (island) => {
    const { main } = islandRock(island.kind, island.top, island.earth);
    const points = pointsOf(main.body);
    const ground = points.filter(({ away, y }) => y === 0 && away > 1.5);

    expect(Math.max(...points.map(({ y }) => y))).toBe(0);
    expect(Math.min(...ground.map(({ away }) => away))).toBeGreaterThan(1.95);
    expect(points.every(({ away, y }) => !Number.isNaN(away + y))).toBe(true);
  });

  it("is the same on every visit", () => {
    const peak = { height: 2, radius: 1, rock: 0x5c_8f_48, seed: 4 };

    expect(pointsOf(crag(peak).body)).toEqual(pointsOf(crag(peak).body));
  });

  it("hangs down when it's under an island", () => {
    const rock = crag({
      hangs: true,
      height: 2,
      radius: 1,
      rock: 0x4e_61_52,
      seed: 4,
    });

    expect(Math.min(...pointsOf(rock.body).map(({ y }) => y))).toBe(-2);
  });
});
