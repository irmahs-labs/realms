import { describe, expect, it } from "vitest";

import { LANGUAGES } from "../../lib/language";
import {
  AFFINITY_INFO,
  COURT,
  DUO_KIND_INFO,
  ELEMENT_INFO,
  POWERS,
  ROLE_INFO,
  bentElement,
  ultimateOf,
} from "./magic";
import type { Words } from "./magic";
import { AFFINITIES, ELEMENTS, ROLES } from "./rules";
import type { Being, Element } from "./rules";

/** The eight a draconoid can be: each element, light and dark. */
const BEINGS = AFFINITIES.flatMap((affinity) =>
  ELEMENTS.map((element) => ({ affinity, element }))
);

/** What every draconoid unleashes with every other. */
const everyUltimate = () =>
  BEINGS.flatMap((one) => BEINGS.map((other) => ultimateOf(one, other)));

const light = (element: Element) => ({ affinity: "light", element }) as const;
const dark = (element: Element) => ({ affinity: "dark", element }) as const;
const nameOf = (one: Being, other: Being) => ultimateOf(one, other).name.en;

/** Every line, from every table, to check none is missing a language. */
const allWords = (): Words[] => [
  ...Object.values(ELEMENT_INFO).flatMap((e) => [e.name, e.base, e.season]),
  ...Object.values(AFFINITY_INFO).flatMap((a) => [a.name, a.of, a.about]),
  ...Object.values(POWERS).flatMap((pairs) =>
    pairs.flatMap((p) => [p.light, p.dark, p.mirror])
  ),
  ...Object.values(ROLE_INFO).flatMap((r) => [r.name, r.focus, ...r.skills]),
  ...Object.values(DUO_KIND_INFO).flatMap((k) => [k.name, k.about]),
  ...everyUltimate().flatMap((ultimate) => [ultimate.name, ultimate.effect]),
  ...COURT.flatMap((c) => [
    c.title,
    c.kind,
    c.home,
    c.stone,
    c.nameMeaning,
    ...(c.season ? [c.season] : []),
  ]),
];

/** Every friendship, or every rivalry, from one member to the other. */
const bonds = (of: "friends" | "rival") =>
  COURT.flatMap((member) =>
    [member[of]].flat().map((other) => [member.id, other].join(" "))
  );

describe("the Elemental Magic System", () => {
  it("says everything in every language", () => {
    for (const words of allWords()) {
      for (const language of LANGUAGES) {
        expect(words[language].trim()).not.toBe("");
      }
    }
  });

  it("gives each element three mirrored light and dark powers, all different", () => {
    const names = ELEMENTS.flatMap((element) => {
      expect(POWERS[element]).toHaveLength(3);

      return POWERS[element].flatMap((p) => [p.light.en, p.dark.en]);
    });

    expect(new Set(names).size).toBe(24);
  });

  it("has thirty-six different ultimates, named differently in each language", () => {
    for (const language of LANGUAGES) {
      const names = everyUltimate().map((ultimate) => ultimate.name[language]);

      expect(new Set(names).size).toBe(36);
    }
  });

  it("unleashes the same ultimate whoever asks", () => {
    for (const one of BEINGS) {
      for (const other of BEINGS) {
        expect(ultimateOf(one, other)).toBe(ultimateOf(other, one));
      }
    }
  });

  it("unleashes the right one for each kind of pair", () => {
    expect(nameOf(light("fire"), dark("earth"))).toBe("Meteor");
    expect(nameOf(light("earth"), dark("fire"))).toBe("Volcano");
    expect(nameOf(light("fire"), light("earth"))).toBe("Glass Desert");
    expect(nameOf(dark("fire"), dark("earth"))).toBe("Scorched Earth");
  });

  it("gives every role three skills", () => {
    for (const role of ROLES) {
      expect(ROLE_INFO[role].skills).toHaveLength(3);
    }
  });

  it("seats one Court member for each of the six elements, light and dark included", () => {
    expect(COURT.map((member) => member.wields).toSorted()).toEqual(
      [...ELEMENTS, ...AFFINITIES].toSorted()
    );
  });

  it("has every friendship and rivalry of the Court go both ways", () => {
    for (const of of ["friends", "rival"] as const) {
      const turned = bonds(of).map((bond) =>
        bond.split(" ").toReversed().join(" ")
      );

      expect(turned.toSorted()).toEqual(bonds(of).toSorted());
    }
  });

  it("names an element as its affinity bends it, in each language", () => {
    expect(bentElement("fire", "dark", "en")).toBe("Dark fire");
    expect(bentElement("water", "light", "fr")).toBe("Eau de lumière");
    expect(bentElement("fire", "dark", "fr")).toBe("Feu d’ombre");
  });
});
