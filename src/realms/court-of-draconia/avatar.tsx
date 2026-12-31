import air from "./art/avatar-air.webp";
import earth from "./art/avatar-earth.webp";
import fire from "./art/avatar-fire.webp";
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
import water from "./art/avatar-water.webp";
import type { Affinity, Element, Tier } from "./rules";

type ByElement = Readonly<Record<Element, string>>;

/** The one character each element has, for now. */
const CHARACTERS: ByElement = { air, earth, fire, water };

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
 * affinity, its element's character, its tier's metal frame and its
 * element's gem. The words beside it always say what it is, so it is never
 * read out.
 */
export const Avatar = ({
  element,
  affinity,
  tier,
}: {
  element: Element;
  affinity: Affinity;
  tier: Tier;
}) => (
  <span className="avatar" aria-hidden="true">
    {[
      STONES[affinity][element],
      CHARACTERS[element],
      FRAMES[tier],
      GEMS[element],
    ].map((layer) => (
      <img key={layer} src={layer} width={600} height={600} alt="" />
    ))}
  </span>
);
