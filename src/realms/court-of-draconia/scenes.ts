import * as z from "zod/mini";

import { cryptoRandom } from "../../lib/random";
import { readStored, writeStored } from "../../lib/storage";
import airFireFriends from "./art/scene-air-fire-friends.webp";
import earthAirRivals from "./art/scene-earth-air-rivals.webp";
import earthFireFriends from "./art/scene-earth-fire-friends.webp";
import earthWaterFriends from "./art/scene-earth-water-friends.webp";
import fourElements from "./art/scene-four-elements.webp";
import lightDarkFriends from "./art/scene-light-dark-friends.webp";
import lightDarkRivals from "./art/scene-light-dark-rivals.webp";
import waterAirFriends from "./art/scene-water-air-friends.webp";
import waterFireRivals from "./art/scene-water-fire-rivals.webp";
import wholeCourt from "./art/scene-whole-court.webp";
import type { Words } from "./magic";

export interface Scene {
  src: string;
  /** What it shows, for whoever can't see it. */
  alt: Words;
}

/** The Court's dragons together, as friends and as rivals: one opens the Court's page. */
export const SCENES: readonly Scene[] = [
  {
    alt: {
      en: "Himani the sea serpent breathes water against the fire of Žarko the wyvern",
      fr: "Himani, le serpent de mer, souffle son eau contre le feu de Žarko, la vouivre",
    },
    src: waterFireRivals,
  },
  {
    alt: {
      en: "Chunlin the Qilin rears up at Ehecatl the feathered dragon, who roars back",
      fr: "Chunlin, le Qilin, se cabre devant Ehecatl, le dragon à plumes, qui rugit",
    },
    src: earthAirRivals,
  },
  {
    alt: {
      en: "Chunlin the Qilin and Himani the sea serpent curl together among flowers",
      fr: "Chunlin, le Qilin, et Himani, le serpent de mer, s’enlacent parmi les fleurs",
    },
    src: earthWaterFriends,
  },
  {
    alt: {
      en: "Žarko the wyvern and Ehecatl the feathered dragon fly side by side, tails braided",
      fr: "Žarko, la vouivre, et Ehecatl, le dragon à plumes, volent côte à côte, les queues tressées",
    },
    src: airFireFriends,
  },
  {
    alt: {
      en: "Himani the sea serpent and Ehecatl the feathered dragon share a lotus flower",
      fr: "Himani, le serpent de mer, et Ehecatl, le dragon à plumes, partagent une fleur de lotus",
    },
    src: waterAirFriends,
  },
  {
    alt: {
      en: "Žarko the wyvern gently warms a flowering branch held up by Chunlin the Qilin",
      fr: "Žarko, la vouivre, réchauffe doucement une branche fleurie que lui tend Chunlin, le Qilin",
    },
    src: earthFireFriends,
  },
  {
    alt: {
      en: "Ljósa the faerie dragon and Tenebrus the dark dragon face each other over a burst of light",
      fr: "Ljósa, le dragon féerique, et Tenebrus, le dragon sombre, se font face autour d’un éclat de lumière",
    },
    src: lightDarkRivals,
  },
  {
    alt: {
      en: "Ljósa the faerie dragon and Tenebrus the dark dragon embrace, their tails drawing a heart",
      fr: "Ljósa, le dragon féerique, et Tenebrus, le dragon sombre, s’enlacent, leurs queues dessinant un cœur",
    },
    src: lightDarkFriends,
  },
  {
    alt: {
      en: "The four advisors, dragons of earth, water, air and fire, circle together",
      fr: "Les quatre conseillers, dragons de terre, d’eau, d’air et de feu, forment une ronde",
    },
    src: fourElements,
  },
  {
    alt: {
      en: "The whole Court: Ljósa, Tenebrus and their four advisors gather around a star",
      fr: "Toute la Cour : Ljósa, Tenebrus et leurs quatre conseillers réunis autour d’une étoile",
    },
    src: wholeCourt,
  },
];

/** The next scene's place among `count`: any of them but the last one seen. */
export const nextScene = (
  last: number | null,
  count: number,
  random: () => number
): number => {
  if (last === null || last < 0 || last >= count) {
    return Math.floor(random() * count);
  }

  const pick = Math.floor(random() * (count - 1));

  return pick < last ? pick : pick + 1;
};

const STORAGE_KEY = "realms:court-of-draconia:scene:v1";

const lastSchema = z.nullable(z.int());

let thisVisit: Scene | undefined;

/** This visit's scene: another one each time the site is opened, the same until then. */
export const sceneOfVisit = (): Scene | undefined => {
  if (!thisVisit) {
    const last = readStored(STORAGE_KEY, lastSchema, () => null);
    const next = nextScene(last, SCENES.length, cryptoRandom);

    writeStored(STORAGE_KEY, next);
    thisVisit = SCENES[next];
  }

  return thisVisit;
};
