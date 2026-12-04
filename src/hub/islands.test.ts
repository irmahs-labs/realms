import { describe, expect, it } from "vitest";

import { REALMS, findPage } from "../realms";
import { ISLANDS, turnTo, wrap } from "./islands";

describe("hub islands", () => {
  it("floats an island for every realm, linking to its first page", () => {
    for (const realm of REALMS) {
      const island = ISLANDS.find((one) => one.href === `/${realm.slug}`);

      expect(island?.name).toBe(realm.name.en);
      expect(findPage(`/${realm.slug}`)?.realm.slug).toBe(realm.slug);
    }
  });

  it("gives every island being built a sign and no way in", () => {
    const building = ISLANDS.filter((island) => !island.href);

    expect(building.map((island) => island.name)).toEqual([
      "Meadow of Faeoria",
      "Kingdom of Angkoria",
      "Cove of Meridia",
    ]);
    expect(new Set(building.map((island) => island.construction)).size).toBe(3);
  });
});

describe("the carousel", () => {
  it("wraps steps both ways round", () => {
    expect(wrap(0, 5)).toBe(0);
    expect(wrap(7, 5)).toBe(2);
    expect(wrap(-1, 5)).toBe(4);
    expect(wrap(-6, 5)).toBe(4);
  });

  it("turns the short way to an island", () => {
    expect(turnTo(0, 1, 5)).toBe(1);
    expect(turnTo(0, 4, 5)).toBe(-1);
    expect(turnTo(0, 3, 5)).toBe(-2);
    expect(turnTo(12, 0, 5)).toBe(10);
    expect(turnTo(-3, 2, 5)).toBe(-3);
  });
});
