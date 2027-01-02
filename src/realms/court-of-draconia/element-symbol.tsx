import air from "./art/symbol-air.webp";
import dark from "./art/symbol-dark.webp";
import earth from "./art/symbol-earth.webp";
import fire from "./art/symbol-fire.webp";
import light from "./art/symbol-light.webp";
import water from "./art/symbol-water.webp";
import type { Affinity, Element } from "./rules";

const SYMBOLS: Readonly<Record<Element | Affinity, string>> = {
  air,
  dark,
  earth,
  fire,
  light,
  water,
};

/**
 * The jewelled star of an element, or of light or dark: four points for an
 * element, eight for an affinity. The words beside it always name it.
 */
export const ElementSymbol = ({ of }: { of: Element | Affinity }) => (
  <img className="symbol" src={SYMBOLS[of]} width={320} height={320} alt="" />
);
