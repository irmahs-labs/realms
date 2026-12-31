import air1 from "./art/avatar-air-1.webp";
import air2 from "./art/avatar-air-2.webp";
import air3 from "./art/avatar-air-3.webp";
import air4 from "./art/avatar-air-4.webp";
import earth1 from "./art/avatar-earth-1.webp";
import earth2 from "./art/avatar-earth-2.webp";
import earth3 from "./art/avatar-earth-3.webp";
import earth4 from "./art/avatar-earth-4.webp";
import fire1 from "./art/avatar-fire-1.webp";
import fire2 from "./art/avatar-fire-2.webp";
import fire3 from "./art/avatar-fire-3.webp";
import fire4 from "./art/avatar-fire-4.webp";
import frameBronze from "./art/avatar-frame-bronze.webp";
import frameGold from "./art/avatar-frame-gold.webp";
import frameMultichrome from "./art/avatar-frame-multichrome.webp";
import frameSilver from "./art/avatar-frame-silver.webp";
import gemAir from "./art/avatar-gem-air.webp";
import gemEarth from "./art/avatar-gem-earth.webp";
import gemFire from "./art/avatar-gem-fire.webp";
import gemWater from "./art/avatar-gem-water.webp";
import stoneDarkAir from "./art/avatar-stone-dark-air.webp";
import stoneDarkEarth from "./art/avatar-stone-dark-earth.webp";
import stoneDarkFire from "./art/avatar-stone-dark-fire.webp";
import stoneDarkWater from "./art/avatar-stone-dark-water.webp";
import stoneLightAir from "./art/avatar-stone-light-air.webp";
import stoneLightEarth from "./art/avatar-stone-light-earth.webp";
import stoneLightFire from "./art/avatar-stone-light-fire.webp";
import stoneLightWater from "./art/avatar-stone-light-water.webp";
import water1 from "./art/avatar-water-1.webp";
import water2 from "./art/avatar-water-2.webp";
import water3 from "./art/avatar-water-3.webp";
import water4 from "./art/avatar-water-4.webp";
import type { Affinity, Draconoid, Element, Look, Tier } from "./rules";

type ByElement = Readonly<Record<Element, string>>;

/** Four characters for each element, by look. */
const CHARACTERS: Readonly<Record<Element, Readonly<Record<Look, string>>>> = {
  air: { 1: air1, 2: air2, 3: air3, 4: air4 },
  earth: { 1: earth1, 2: earth2, 3: earth3, 4: earth4 },
  fire: { 1: fire1, 2: fire2, 3: fire3, 4: fire4 },
  water: { 1: water1, 2: water2, 3: water3, 4: water4 },
};

/** Ivory limestone behind the light, black volcanic stone behind the dark. */
const STONES: Readonly<Record<Affinity, ByElement>> = {
  dark: {
    air: stoneDarkAir,
    earth: stoneDarkEarth,
    fire: stoneDarkFire,
    water: stoneDarkWater,
  },
  light: {
    air: stoneLightAir,
    earth: stoneLightEarth,
    fire: stoneLightFire,
    water: stoneLightWater,
  },
};

const FRAMES: Readonly<Record<Tier, string>> = {
  bronze: frameBronze,
  gold: frameGold,
  multichrome: frameMultichrome,
  silver: frameSilver,
};

const GEMS: ByElement = {
  air: gemAir,
  earth: gemEarth,
  fire: gemFire,
  water: gemWater,
};

/**
 * A draconoid's avatar, in four layers of the same size: the stone of its
 * affinity, the character its maker chose, its tier's metal frame and its
 * element's gem. The words beside it always say what it is, so it is never
 * read out.
 */
export const Avatar = ({
  element,
  affinity,
  look,
  tier,
}: Pick<Draconoid, "element" | "affinity" | "look" | "tier">) => (
  <span className="avatar" aria-hidden="true">
    {[
      STONES[affinity][element],
      CHARACTERS[element][look],
      FRAMES[tier],
      GEMS[element],
    ].map((layer) => (
      <img key={layer} src={layer} width={600} height={600} alt="" />
    ))}
  </span>
);
