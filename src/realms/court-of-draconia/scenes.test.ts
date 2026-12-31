import { describe, expect, it } from "vitest";

import { SCENES, nextScene } from "./scenes";

describe("the scene that opens the Court", () => {
  it("is never the one seen last time, and can be any other", () => {
    for (const last of SCENES.keys()) {
      const seen = new Set(
        Array.from(SCENES.keys(), (i) =>
          nextScene(last, SCENES.length, () => i / SCENES.length)
        )
      );

      expect(seen.has(last)).toBe(false);
      expect(seen.size).toBe(SCENES.length - 1);
    }
  });

  it("can be any of them on a first visit, or when what was kept is no scene", () => {
    expect(nextScene(null, 10, () => 0)).toBe(0);
    expect(nextScene(null, 10, () => 0.999)).toBe(9);
    expect(nextScene(42, 10, () => 0.999)).toBe(9);
  });
});
