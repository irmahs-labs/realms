import type { Affinity, Element } from "./rules";

/**
 * The glyphs on the Court's emblems, each on a 96 grid around (48, 48) as
 * shapes to fill. The emblems draw them (emblem.tsx), and the hub's sky
 * raises them over the Court of Draconia's island (src/hub/sky.ts).
 */
export type Glyph = Element | Affinity;

const r = (n: number) => Math.round(n * 10) / 10;

/**
 * The wind: a spiral widening as it unwinds from the middle, a turn and a
 * half. `grow` thickens it all round, for an outline.
 */
export const windSpiral = (grow = 0): string => {
  const outer: string[] = [];
  const inner: string[] = [];

  for (let i = 0; i <= 60; i += 1) {
    const t = i / 60;
    const radius = 3 + 17 * t;
    const half = 1.5 + 3 * t + grow;
    const angle = t * Math.PI * 3;
    const out = radius + half;
    const back = Math.max(0.5, radius - half);

    outer.push(
      `${r(48 + Math.cos(angle) * out)} ${r(48 + Math.sin(angle) * out)}`
    );
    inner.push(
      `${r(48 + Math.cos(angle) * back)} ${r(48 + Math.sin(angle) * back)}`
    );
  }

  return `M${[...outer, ...inner.toReversed()].join("L")}z`;
};

export const GLYPH_PATHS: Readonly<Record<Glyph, readonly string[]>> = {
  air: [windSpiral()],
  // Light and dark are the two halves of a yin and yang: light's head at
  // the bottom, dark's at the top.
  dark: ["M48 74A26 26 0 0 0 48 22A13 13 0 0 0 48 48A13 13 0 0 1 48 74z"],
  earth: ["M22 68l20-34 10 15 8-11 16 30z"],
  fire: [
    "M48 22c8 14 20 20 18 38a18 18 0 0 1-36 0c0-10 8-14 10-22 4 8 8 10 10 8 2-6 0-14-2-24z",
  ],
  light: ["M48 22A26 26 0 0 0 48 74A13 13 0 0 0 48 48A13 13 0 0 1 48 22z"],
  water: ["M48 22s-20 24-20 36a20 20 0 0 0 40 0c0-12-20-36-20-36z"],
};

/** Where each half of the yin and yang holds a dot of the other's colour. */
export const YIN_YANG_DOT: Readonly<
  Record<Affinity, { x: number; y: number; r: number }>
> = {
  dark: { r: 4.5, x: 48, y: 35 },
  light: { r: 4.5, x: 48, y: 61 },
};
