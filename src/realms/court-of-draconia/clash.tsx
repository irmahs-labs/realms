import type { ReactNode } from "react";

import { useLanguage } from "../../lib/language";
import { ELEMENT_ART } from "./element-art";
import { DUO_KIND_INFO, bentElement, ultimateOf } from "./magic";
import { duoOf } from "./rules";
import type { Being } from "./rules";

interface ClashProps {
  /** The two draconoids: a light one goes before a dark one. */
  one: Being;
  other: Being;
  /** The name's id, for whatever points at it. */
  id: string;
  /** A line under what the ultimate does. */
  children?: ReactNode;
}

/**
 * A duo ultimate on black stone: one draconoid's carving and the
 * other's as the broken halves of one disc, joined by a gold crack.
 */
export const Clash = ({ one, other, id, children }: ClashProps) => {
  const language = useLanguage();
  const ultimate = ultimateOf(one, other);
  const kind = DUO_KIND_INFO[duoOf(one, other).kind];

  const [left, right] =
    one.affinity === "dark" && other.affinity === "light"
      ? [other, one]
      : [one, other];

  return (
    <section
      className="clash stone--black"
      aria-live="polite"
      aria-labelledby={id}
    >
      <div className="clash__disc" aria-hidden="true">
        <img src={ELEMENT_ART[left.element][left.affinity]} alt="" />
        <img
          className="clash__right"
          src={ELEMENT_ART[right.element][right.affinity]}
          alt=""
        />
        <svg viewBox="0 0 100 100">
          <path d="M56 0 50 16l8 15-12 16 9 16-12 18 6 19" />
        </svg>
      </div>
      <div className="clash__text">
        <p className="draconia-kicker">
          {kind.name[language]} ·{" "}
          {bentElement(left.element, left.affinity, language)} +{" "}
          {bentElement(right.element, right.affinity, language).toLowerCase()}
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
