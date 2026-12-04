import { useId } from "react";

import { useLanguage } from "../../lib/language";
import { GLYPH_PATHS, YIN_YANG_DOT } from "./glyphs";
import type { Glyph } from "./glyphs";
import { AFFINITY_INFO, ELEMENT_INFO, TIER_INFO, bentElement } from "./magic";
import type { Affinity, Element, Tier } from "./rules";

/**
 * An emblem, drawn by the Elemental Magic System's colour rules: the element
 * fills most of it, the affinity colours its glyph, and the tier is only
 * the trim. Its colours are artwork, the same in both themes.
 */
const INK = "#16130f";
const LIGHT = "#fffaf0";

/** The badge's outline: a hexagon standing on a point. */
const HEX = "M48 3 87 25.5v45L48 93 9 70.5v-45z";
const INNER = "M48 12 79 30v36L48 84 17 66V30z";

interface SealProps {
  /** Its body. */
  fill: string;
  glyph: Glyph;
  glyphFill: string;
  tier: Tier;
  size?: number;
  /** Read out in place of the picture; none when the words beside it say it all. */
  label?: string;
  /** The glyph's edge, when the body is as dark as the glyph. */
  edge?: string;
}

const Seal = ({
  fill,
  glyph,
  glyphFill,
  tier,
  size = 72,
  label,
  edge: edgeColour,
}: SealProps) => {
  // React's ids hold colons, which a url(#…) reference can't.
  const shimmer = `shimmer${useId().replaceAll(/[^\w-]/gu, "")}`;

  const trim =
    tier === "multichrome" ? `url(#${shimmer})` : TIER_INFO[tier].colour;

  // A pale glyph gets a dark edge, so it shows on yellow air too.
  const edge = edgeColour ?? (glyphFill === INK ? "none" : INK);

  // Light and dark each hold a dot of the other's colour
  const dot =
    glyph === "light" || glyph === "dark" ? YIN_YANG_DOT[glyph] : null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      className="emblem"
      {...(label
        ? { "aria-label": label, role: "img" }
        : { "aria-hidden": true })}
    >
      {tier === "multichrome" ? (
        <defs>
          <linearGradient id={shimmer} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e86f6f" />
            <stop offset="0.25" stopColor="#f2d27a" />
            <stop offset="0.5" stopColor="#7fc8a9" />
            <stop offset="0.75" stopColor="#6f9be8" />
            <stop offset="1" stopColor="#b07fe0" />
          </linearGradient>
        </defs>
      ) : null}
      <path d={HEX} fill={trim} stroke={INK} strokeWidth="2" />
      <path d={INNER} fill={fill} stroke={INK} strokeWidth="1.5" />
      {GLYPH_PATHS[glyph].map((d) => (
        <path
          key={d}
          d={d}
          fill={glyphFill}
          stroke={edge}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ))}
      {dot ? (
        <circle
          cx={dot.x}
          cy={dot.y}
          r={dot.r}
          fill={glyph === "light" ? INK : LIGHT}
        />
      ) : null}
    </svg>
  );
};

interface EmblemProps {
  element: Element;
  affinity: Affinity;
  tier: Tier;
  size?: number;
  /** Whether to read it out: off when the words beside it already say it. */
  labelled?: boolean;
}

/** A draconoid's emblem: its element's colour and glyph, its affinity's, its tier's trim. */
export const Emblem = ({
  element,
  affinity,
  tier,
  size,
  labelled = false,
}: EmblemProps) => {
  const language = useLanguage();

  return (
    <Seal
      fill={ELEMENT_INFO[element].colour}
      glyph={element}
      glyphFill={AFFINITY_INFO[affinity].colour}
      tier={tier}
      size={size}
      label={
        labelled
          ? `${bentElement(element, affinity, language)}, ${TIER_INFO[tier].name[language]}`
          : undefined
      }
    />
  );
};

/**
 * A Court member's seal, at the highest tier: an element's colour for the
 * four seasonal rulers, and a half of the yin and yang, light or dark, for
 * the queen and king.
 */
export const CourtSeal = ({
  wields,
  size,
}: {
  wields: Element | Affinity;
  size?: number;
}) => {
  if (wields === "light") {
    return (
      <Seal
        fill={LIGHT}
        glyph="light"
        glyphFill={LIGHT}
        tier="multichrome"
        size={size}
      />
    );
  }

  if (wields === "dark") {
    return (
      <Seal
        fill={INK}
        glyph="dark"
        glyphFill={INK}
        edge={LIGHT}
        tier="multichrome"
        size={size}
      />
    );
  }

  return (
    <Seal
      fill={ELEMENT_INFO[wields].colour}
      glyph={wields}
      glyphFill={LIGHT}
      tier="multichrome"
      size={size}
    />
  );
};
