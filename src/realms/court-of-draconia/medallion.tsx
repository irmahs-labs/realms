import { ELEMENT_ART } from "./element-art";
import type { Affinity, Element } from "./rules";

/** An element's carving as a round medallion with a gold rim. */
export const Medallion = ({
  element,
  affinity = "light",
}: {
  element: Element;
  affinity?: Affinity;
}) => <img className="medallion" src={ELEMENT_ART[element][affinity]} alt="" />;
