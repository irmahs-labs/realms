import airDarkQuarter from "./art/air-dark-quarter.webp";
import airDark from "./art/air-dark.webp";
import airLightQuarter from "./art/air-light-quarter.webp";
import airLight from "./art/air-light.webp";
import earthDarkQuarter from "./art/earth-dark-quarter.webp";
import earthDark from "./art/earth-dark.webp";
import earthLightQuarter from "./art/earth-light-quarter.webp";
import earthLight from "./art/earth-light.webp";
import fireDarkQuarter from "./art/fire-dark-quarter.webp";
import fireDark from "./art/fire-dark.webp";
import fireLightQuarter from "./art/fire-light-quarter.webp";
import fireLight from "./art/fire-light.webp";
import waterDarkQuarter from "./art/water-dark-quarter.webp";
import waterDark from "./art/water-dark.webp";
import waterLightQuarter from "./art/water-light-quarter.webp";
import waterLight from "./art/water-light.webp";
import type { Affinity, Element } from "./rules";

type ElementArt = Readonly<Record<Element, Readonly<Record<Affinity, string>>>>;

/**
 * Each element carved in its own stone: jade earth, lapis water, jasper
 * fire and onyx air, with a deeper shade of the same stone for the dark.
 */
export const ELEMENT_ART: ElementArt = {
  air: { dark: airDark, light: airLight },
  earth: { dark: earthDark, light: earthLight },
  fire: { dark: fireDark, light: fireLight },
  water: { dark: waterDark, light: waterLight },
};

/** The same carvings as the quarters of the maker's disc. */
export const ELEMENT_QUARTERS: ElementArt = {
  air: { dark: airDarkQuarter, light: airLightQuarter },
  earth: { dark: earthDarkQuarter, light: earthLightQuarter },
  fire: { dark: fireDarkQuarter, light: fireLightQuarter },
  water: { dark: waterDarkQuarter, light: waterLightQuarter },
};

/** The stone an affinity is carved in, as the class that sets its colours. */
export const STONE: Readonly<Record<Affinity, string>> = {
  dark: "stone--black",
  light: "stone--ivory",
};
