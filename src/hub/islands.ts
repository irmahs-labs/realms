import { REALMS } from "../realms";

/**
 * The islands floating in the hub's sky, in the order the carousel turns
 * through them: the realms you can step into, then the ones still being
 * built. The hub is in English for now, so names here are English only.
 */
export type IslandKind =
  | "court-of-draconia"
  | "book-of-shadows"
  | "meadow-of-faeoria"
  | "kingdom-of-angkoria"
  | "cove-of-meridia";

/** How an island still being built shows it: a board, a crane, barricades. */
export type Construction = "board" | "crane" | "barricades";

export interface Island {
  kind: IslandKind;
  name: string;
  /** Where "visit realm" goes; none while the realm is being built. */
  href?: string;
  /** A quiz that goes with the realm, on Mini Games. */
  quiz?: string;
  construction?: Construction;
  /** The grass on top and the earth under it. */
  top: number;
  earth: number;
}

const realmName = (slug: string) =>
  REALMS.find((realm) => realm.slug === slug)?.name.en ?? slug;

export const ISLANDS: readonly Island[] = [
  {
    earth: 0x4e_61_52,
    href: "/court-of-draconia",
    kind: "court-of-draconia",
    name: realmName("court-of-draconia"),
    top: 0xaf_c5_84,
  },
  {
    earth: 0x3b_4a_42,
    href: "/book-of-shadows",
    kind: "book-of-shadows",
    name: realmName("book-of-shadows"),
    quiz: "https://minigames.irmahs.dev/quizzes/what-type-of-witch",
    top: 0x9e_b2_7a,
  },
  {
    construction: "board",
    earth: 0x4e_61_52,
    kind: "meadow-of-faeoria",
    name: "Meadow of Faeoria",
    top: 0xc9_d6_8f,
  },
  {
    construction: "crane",
    earth: 0x40_50_45,
    kind: "kingdom-of-angkoria",
    name: "Kingdom of Angkoria",
    top: 0xd4_dd_9c,
  },
  {
    construction: "barricades",
    earth: 0x4e_61_52,
    kind: "cove-of-meridia",
    name: "Cove of Meridia",
    top: 0xf2_d2_7a,
  },
];

/** The island at turn `step` of the carousel, which turns forever both ways. */
export const wrap = (step: number, count: number): number =>
  ((step % count) + count) % count;

/**
 * The step to turn to so that island `index` faces the visitor, going the
 * short way round from `step`.
 */
export const turnTo = (step: number, index: number, count: number): number => {
  let distance = wrap(index - wrap(step, count), count);

  if (distance > count / 2) {
    distance -= count;
  }

  return step + distance;
};
