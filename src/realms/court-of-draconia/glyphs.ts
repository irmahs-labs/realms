import type { Element } from "./rules";

/**
 * The glyphs on the Court's emblems, each on a 96 grid as shapes to fill.
 * The emblems draw them (emblem.tsx), and the hub's sky raises the
 * elements' glyphs over the Court of Draconia's island (src/hub/sky.ts).
 */
export type Glyph = Element | "sun" | "crescent";

export const GLYPH_PATHS: Readonly<Record<Glyph, readonly string[]>> = {
  air: [
    "M24 39h34a9 9 0 1 0-9-9h6a3 3 0 1 1 3 3H24z",
    "M24 51h44a9 9 0 1 1-9 9h6a3 3 0 1 0 3-3H24z",
    "M28 69h20v-6H28z",
  ],
  crescent: ["M58 24a26 26 0 1 0 0 48a22 22 0 1 1 0-48z"],
  earth: ["M22 68l20-34 10 15 8-11 16 30z"],
  fire: [
    "M48 22c8 14 20 20 18 38a18 18 0 0 1-36 0c0-10 8-14 10-22 4 8 8 10 10 8 2-6 0-14-2-24z",
  ],
  sun: [
    "M48 34a14 14 0 1 0 0 28a14 14 0 1 0 0-28z",
    "M45 16h6v12h-6zM45 68h6v12h-6zM16 45h12v6H16zM68 45h12v6H68z",
    "M24.7 28.9l4.2-4.2 8.5 8.5-4.2 4.2zM58.6 62.8l4.2-4.2 8.5 8.5-4.2 4.2zM24.7 67.1l8.5-8.5 4.2 4.2-8.5 8.5zM58.6 33.2l8.5-8.5 4.2 4.2-8.5 8.5z",
  ],
  water: ["M48 22s-20 24-20 36a20 20 0 0 0 40 0c0-12-20-36-20-36z"],
};
