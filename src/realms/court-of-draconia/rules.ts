/**
 * What a draconoid is made of, and the rules both the page and the server
 * hold it to. From the Elemental Magic System: a draconoid has a basic
 * magic role, an element, a light or dark affinity, and a tier of mastery.
 */
/** In the order they are always listed, on the carved disc too. */
export const ELEMENTS = ["earth", "water", "air", "fire"] as const;

export type Element = (typeof ELEMENTS)[number];

/** Light moves outward (growth, release, radiance), dark inward (depth, density, what is hidden). */
export const AFFINITIES = ["light", "dark"] as const;

export type Affinity = (typeof AFFINITIES)[number];

export const ROLES = [
  "wayfarer",
  "guardian",
  "artificer",
  "seer",
  "illusionist",
  "summoner",
] as const;

export type Role = (typeof ROLES)[number];

/** Mastery, lowest first. Every draconoid starts at bronze. */
export const TIERS = ["bronze", "silver", "gold", "multichrome"] as const;

export type Tier = (typeof TIERS)[number];

export const FIRST_TIER: Tier = "bronze";

/** Which of its element's two avatars: long hair, then short. */
export const LOOKS = [1, 2] as const;

export type Look = (typeof LOOKS)[number];

export const FIRST_LOOK: Look = 1;

export interface Draconoid {
  name: string;
  element: Element;
  affinity: Affinity;
  role: Role;
  look: Look;
  tier: Tier;
}

export const MAX_NAME = 30;

/**
 * A name as typed, tidied: spaces at the ends dropped and any run of them
 * made one.
 */
export const tidyName = (name: string): string =>
  name.trim().replaceAll(/\s+/gu, " ");

/**
 * A name everyone in the hall will read: 1 to 30 characters of letters,
 * with spaces, hyphens and apostrophes between them. No digits, full stops
 * or other signs, so a name can't be a link, an address or a slur in
 * numbers.
 */
const NAME = /^\p{L}[\p{L}\p{M}' ’-]*$/u;

export const isValidName = (name: string): boolean =>
  name.length > 0 && name.length <= MAX_NAME && NAME.test(name);

/** What a duo ultimate looks at in a draconoid. */
export type Being = Pick<Draconoid, "affinity" | "element">;

/** Two lights are too much of something, two darks not enough, one of each in balance. */
export type DuoKind = "deficit" | "equilibrium" | "excess";

/** Two elements of one affinity, in the order of ELEMENTS. */
export type SamePair =
  | "air-air"
  | "air-fire"
  | "earth-air"
  | "earth-earth"
  | "earth-fire"
  | "earth-water"
  | "fire-fire"
  | "water-air"
  | "water-fire"
  | "water-water";

export type Duo =
  | { kind: "equilibrium"; light: Element; dark: Element }
  | { kind: "deficit" | "excess"; pair: SamePair };

/**
 * Which duo ultimate two draconoids unleash together, whoever asks. One of
 * each affinity: it goes by the light one's element, then the dark one's, so
 * light fire with dark earth is not dark fire with light earth. Two of the
 * same affinity: by their two elements, in no order.
 */
export const duoOf = (one: Being, other: Being): Duo => {
  if (one.affinity !== other.affinity) {
    const [light, dark] =
      one.affinity === "light" ? [one, other] : [other, one];

    return { dark: dark.element, kind: "equilibrium", light: light.element };
  }

  const [first, second] = [one.element, other.element].toSorted(
    (a, b) => ELEMENTS.indexOf(a) - ELEMENTS.indexOf(b)
  );

  return {
    // SAFETY: sorted by ELEMENTS, two elements make one of SamePair's ten.
    pair: `${first}-${second}` as SamePair,
    kind: one.affinity === "light" ? "excess" : "deficit",
  };
};
