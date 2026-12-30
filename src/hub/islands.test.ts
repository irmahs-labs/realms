import { describe, expect, it } from "vitest";

import { REALMS, findPage } from "../realms";
import { ISLANDS, islandAt, nameParts, turnTo, wrap } from "./islands";

describe("hub islands", () => {
  it("floats an island for every realm, linking to its first page", () => {
    for (const realm of REALMS) {
      const island = ISLANDS.find((one) => one.href === `/${realm.slug}`);

      expect(island?.name).toBe(realm.name.en);
      expect(findPage(`/${realm.slug}`)?.realm.slug).toBe(realm.slug);
    }
  });

  it("leaves the realms still being built without a way in", () => {
    const building = ISLANDS.filter((island) => !island.href);

    expect(building.map((island) => island.name)).toEqual([
      "Meadow of Faeoria",
      "Kingdom of Angkoria",
      "Cove of Meridia",
    ]);
  });
});

describe("an island's address and name", () => {
  it("opens on the island the address names, or else the first", () => {
    expect(islandAt("#cove-of-meridia")).toBe(4);
    expect(islandAt("")).toBe(0);
    expect(islandAt("#nowhere")).toBe(0);
  });

  it("splits the name before its last word", () => {
    expect(nameParts("Court of Draconia")).toEqual(["Court of", "Draconia"]);
    expect(nameParts("Draconia")).toEqual(["", "Draconia"]);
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
