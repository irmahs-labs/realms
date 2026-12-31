import type { CSSProperties } from "react";

import { ELEMENT_ART } from "./element-art";
import type { Affinity, Element, Tier } from "./rules";

interface EmblemProps {
  element: Element;
  affinity: Affinity;
  tier: Tier;
  /** Its width, in pixels. */
  size?: number;
}

/**
 * An element's carving, in the light or dark shade of its stone, held in a
 * hexagon of a tier's metal: how the Court's page shows the tiers. The words
 * beside it always say what it is, so it is never read out.
 */
export const Emblem = ({ element, affinity, tier, size = 96 }: EmblemProps) => {
  // SAFETY: a CSS variable, which React's CSSProperties doesn't list
  const style = { "--emblem-size": `${size}px` } as CSSProperties;

  return (
    <span className="emblem" style={style} aria-hidden="true">
      <span className={`emblem__metal emblem__metal--${tier}`}>
        <img src={ELEMENT_ART[element][affinity]} alt="" />
      </span>
    </span>
  );
};

/** An element's carving as a round medallion with a gold rim. */
export const Medallion = ({
  element,
  affinity = "light",
}: {
  element: Element;
  affinity?: Affinity;
}) => <img className="medallion" src={ELEMENT_ART[element][affinity]} alt="" />;
