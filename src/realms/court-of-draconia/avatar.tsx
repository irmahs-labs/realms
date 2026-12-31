import airDark1 from "./art/avatar-air-dark-1.webp";
import airDark2 from "./art/avatar-air-dark-2.webp";
import airLight1 from "./art/avatar-air-light-1.webp";
import airLight2 from "./art/avatar-air-light-2.webp";
import earthDark1 from "./art/avatar-earth-dark-1.webp";
import earthDark2 from "./art/avatar-earth-dark-2.webp";
import earthLight1 from "./art/avatar-earth-light-1.webp";
import earthLight2 from "./art/avatar-earth-light-2.webp";
import fireDark1 from "./art/avatar-fire-dark-1.webp";
import fireDark2 from "./art/avatar-fire-dark-2.webp";
import fireLight1 from "./art/avatar-fire-light-1.webp";
import fireLight2 from "./art/avatar-fire-light-2.webp";
import waterDark1 from "./art/avatar-water-dark-1.webp";
import waterDark2 from "./art/avatar-water-dark-2.webp";
import waterLight1 from "./art/avatar-water-light-1.webp";
import waterLight2 from "./art/avatar-water-light-2.webp";
import type { Affinity, Draconoid, Element, Look } from "./rules";

/** Two avatars for each element and affinity, cut out with their frames. */
const AVATARS: Readonly<
  Record<Element, Readonly<Record<Affinity, Readonly<Record<Look, string>>>>>
> = {
  air: {
    dark: { 1: airDark1, 2: airDark2 },
    light: { 1: airLight1, 2: airLight2 },
  },
  earth: {
    dark: { 1: earthDark1, 2: earthDark2 },
    light: { 1: earthLight1, 2: earthLight2 },
  },
  fire: {
    dark: { 1: fireDark1, 2: fireDark2 },
    light: { 1: fireLight1, 2: fireLight2 },
  },
  water: {
    dark: { 1: waterDark1, 2: waterDark2 },
    light: { 1: waterLight1, 2: waterLight2 },
  },
};

/**
 * A draconoid's avatar, in the look its maker chose. The words beside it
 * always say what it is, its tier included, so it is never read out.
 */
export const Avatar = ({
  element,
  affinity,
  look,
}: Pick<Draconoid, "element" | "affinity" | "look">) => (
  <img
    className="avatar"
    src={AVATARS[element][affinity][look]}
    width={560}
    height={560}
    alt=""
  />
);
