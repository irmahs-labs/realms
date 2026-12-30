import type { ReactNode } from "react";

import { useLanguage } from "../../lib/language";
import { ELEMENT_ART } from "./element-art";
import { ULTIMATES, bentElement } from "./magic";
import type { Element } from "./rules";

interface ClashProps {
  light: Element;
  dark: Element;
  /** The name's id, for whatever points at it. */
  id: string;
  /** A line under what the ultimate does. */
  children?: ReactNode;
}

/**
 * A duo ultimate on black stone: the light element's carving and the dark
 * one's as the broken halves of one disc, joined by a gold crack.
 */
export const Clash = ({ light, dark, id, children }: ClashProps) => {
  const language = useLanguage();
  const ultimate = ULTIMATES[light][dark];

  return (
    <section
      className="clash stone--black"
      aria-live="polite"
      aria-labelledby={id}
    >
      <div className="clash__disc" aria-hidden="true">
        <img src={ELEMENT_ART[light].light} alt="" />
        <img className="clash__dark" src={ELEMENT_ART[dark].dark} alt="" />
        <svg viewBox="0 0 100 100">
          <path d="M56 0 50 16l8 15-12 16 9 16-12 18 6 19" />
        </svg>
      </div>
      <div className="clash__text">
        <p className="draconia-kicker">
          {bentElement(light, "light", language)} +{" "}
          {bentElement(dark, "dark", language).toLowerCase()}
        </p>
        <h2 id={id} className="display clash__name">
          {ultimate.name[language]}
        </h2>
        <p className="draconia-lead">{ultimate.effect[language]}</p>
        {children}
      </div>
    </section>
  );
};
