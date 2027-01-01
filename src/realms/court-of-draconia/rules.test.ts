import { describe, expect, it } from "vitest";

import { duoOf, isValidName, tidyName } from "./rules";

describe("tidyName", () => {
  it("drops spaces at the ends and makes every run one", () => {
    expect(tidyName("  Kaela   of  the   Reeds ")).toBe("Kaela of the Reeds");
  });
});

describe("isValidName", () => {
  it("takes letters from any script, with spaces, hyphens and apostrophes", () => {
    for (const name of [
      "Kaela",
      "Žarko",
      "Ljósa",
      "Anne-Sophie",
      "D’Arcy",
      "春林",
      "Himani",
    ]) {
      expect(isValidName(name)).toBe(true);
    }
  });

  it("refuses empty or long names, digits, links and signs", () => {
    for (const name of [
      "",
      "A".repeat(31),
      "Kaela2",
      "www.example.com",
      "St. Ember",
      "@kaela",
      "-Kaela",
      "<b>",
      "x_y",
    ]) {
      expect(isValidName(name)).toBe(false);
    }
  });

  it("allows exactly 30 characters", () => {
    expect(isValidName("A".repeat(30))).toBe(true);
  });
});

describe("duoOf", () => {
  const lightFire = { affinity: "light", element: "fire" } as const;
  const darkEarth = { affinity: "dark", element: "earth" } as const;

  it("puts the light draconoid's element first, whoever asks", () => {
    const meteor = { dark: "earth", kind: "equilibrium", light: "fire" };

    expect(duoOf(lightFire, darkEarth)).toEqual(meteor);
    expect(duoOf(darkEarth, lightFire)).toEqual(meteor);
  });

  it("keeps order meaningful: light fire with dark earth is not dark fire with light earth", () => {
    const darkFire = { affinity: "dark", element: "fire" } as const;
    const lightEarth = { affinity: "light", element: "earth" } as const;

    expect(duoOf(darkFire, lightEarth)).toEqual({
      dark: "fire",
      kind: "equilibrium",
      light: "earth",
    });
  });

  it("finds an excess between two lights and a deficit between two darks, in either order", () => {
    const lightAir = { affinity: "light", element: "air" } as const;
    const darkWater = { affinity: "dark", element: "water" } as const;

    for (const duo of [
      duoOf(lightFire, lightAir),
      duoOf(lightAir, lightFire),
    ]) {
      expect(duo).toEqual({ kind: "excess", pair: "air-fire" });
    }

    for (const duo of [
      duoOf(darkEarth, darkWater),
      duoOf(darkWater, darkEarth),
    ]) {
      expect(duo).toEqual({ kind: "deficit", pair: "earth-water" });
    }

    expect(duoOf(darkEarth, darkEarth)).toEqual({
      kind: "deficit",
      pair: "earth-earth",
    });
  });
});
