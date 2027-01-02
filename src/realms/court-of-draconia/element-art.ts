import airDark from "./art/air-dark.webp";
import airLight from "./art/air-light.webp";
import airQuarter from "./art/air-quarter.webp";
import earthDark from "./art/earth-dark.webp";
import earthLight from "./art/earth-light.webp";
import earthQuarter from "./art/earth-quarter.webp";
import fireDark from "./art/fire-dark.webp";
import fireLight from "./art/fire-light.webp";
import fireQuarter from "./art/fire-quarter.webp";
import waterDark from "./art/water-dark.webp";
import waterLight from "./art/water-light.webp";
import waterQuarter from "./art/water-quarter.webp";
import type { Affinity, Element } from "./rules";

type ElementArt = Readonly<Record<Element, Readonly<Record<Affinity, string>>>>;

/**
 * Each element carved in its own stone: jade earth, lapis water, onyx
 * air and jasper fire, with a deeper shade of the same stone for the dark.
 */
export const ELEMENT_ART: ElementArt = {
  air: { dark: airDark, light: airLight },
  earth: { dark: earthDark, light: earthLight },
  fire: { dark: fireDark, light: fireLight },
  water: { dark: waterDark, light: waterLight },
};

/** The quarters of the maker's disc, cut from the hub's stone island, the same for light and dark. */
export const ELEMENT_QUARTERS: Readonly<Record<Element, string>> = {
  air: airQuarter,
  earth: earthQuarter,
  fire: fireQuarter,
  water: waterQuarter,
};

/** The stone an affinity is carved in, as the class that sets its colours. */
export const STONE: Readonly<Record<Affinity, string>> = {
  dark: "stone--black",
  light: "stone--ivory",
};
