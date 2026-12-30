import { art } from "./art";
import { ISLANDS } from "./islands";
import type { Look } from "./islands";

/**
 * What each look's scene is made of: its backdrop, its version of the five
 * islands and the small things in the air. All of it is fixed markup written
 * here, never anything a visitor typed.
 *
 * Pictures: i-<look>-<island> is an island sharp and b-<look>-<island> the
 * same one blurred; a-<look> and m-<look> are the pieces of the look's own
 * island and what glows on it (alive.ts); p-<name> is a small thing in the
 * air, and p-<name>-b the same out of focus.
 */

type Aspects = Readonly<Record<`${Look}-${Look}`, number>>;

/** Each island picture's width over its height, by look and island. */
export const ASPECTS: Aspects = {
  "ang-ang": 1.022,
  "ang-dra": 1.019,
  "ang-fae": 0.888,
  "ang-mer": 1.022,
  "ang-sha": 0.937,
  "dra-ang": 1.031,
  "dra-dra": 1.019,
  "dra-fae": 0.892,
  "dra-mer": 1.051,
  "dra-sha": 0.945,
  "fae-ang": 1.033,
  "fae-dra": 1.019,
  "fae-fae": 0.965,
  "fae-mer": 1.03,
  "fae-sha": 0.946,
  "mer-ang": 1.029,
  "mer-dra": 1.019,
  "mer-fae": 0.89,
  "mer-mer": 1.074,
  "mer-sha": 0.941,
  "sha-ang": 1.022,
  "sha-dra": 1.019,
  "sha-fae": 0.898,
  "sha-mer": 1.047,
  "sha-sha": 1.022,
};

type Spot = readonly [number, number, number];

/** What lights up at night: across, down and size, in percent of the width. */
const LIGHTS: Readonly<Record<Look, readonly Spot[]>> = {
  sha: [
    [52, 27.7, 12],
    [41.7, 40.6, 12],
    [63.4, 40.6, 12],
    [33, 19.5, 12],
  ],
  fae: [
    [51, 29.3, 16],
    [29.7, 41.3, 10],
    [72, 41.3, 10],
  ],
  ang: [[50.7, 42, 11]],
  mer: [[49.8, 41.6, 25]],
  dra: [],
};

/** The same on the look's own island, which is a larger picture. */
const OWN_LIGHTS: Readonly<Record<Look, readonly Spot[]>> = {
  sha: [
    [50.3, 28.2, 12],
    [38.7, 41.2, 13],
    [61.9, 41.2, 13],
    [30.4, 21.6, 11],
  ],
  fae: [
    [49.7, 27.5, 16],
    [29.5, 39.9, 10],
    [71.6, 40.4, 10],
  ],
  ang: [[50.3, 45, 10]],
  mer: [[49.6, 39.8, 25]],
  dra: [],
};

const picture = (name: string, extra = "") =>
  `<img src="${art(name)}" alt="" draggable="false"${extra}>`;

const bubble = (left: number, size: number, wait: number) =>
  `<div class="bit bub up" style="left:${left}%;top:100%;width:${size}cqmin;animation-delay:-${wait}s;animation-duration:${16 + size * 1.5}s"></div>`;

const BACK: Readonly<Record<Look, string>> = {
  dra: '<div class="day"></div><div class="dark"></div><div class="sun"></div>',
  sha: '<div class="day"></div><div class="dark"></div>',
  fae: '<div class="day"></div><div class="hue"></div><div class="dark"></div>',
  ang: '<div class="day"></div><div class="hue"></div><div class="dark"></div><div class="moon"></div>',
  mer: '<div class="day"></div><div class="dark"></div>',
};

/**
 * How something in the air moves: "hang" floats in place, "fall" and "rise"
 * cross from top to bottom and back, "swim" crosses from side to side, and
 * "flit" wanders on folding wings.
 */
type AirMove = "hang" | "fall" | "rise" | "swim" | "flit";

interface AirOptions {
  /** "far" is behind every island, "near" in front of ours. */
  deep?: "far" | "mid" | "near";
  /** Its place on a tall screen, or false to leave it out there. */
  phone?: readonly [number, number] | false;
  /** Out of focus. */
  soft?: boolean;
  /** How far it is turned, in degrees. */
  spin?: number;
  flip?: boolean;
  /** Comes out with the others as the island wakes, then flies off. */
  guest?: boolean;
}

const airPicture = (name: string, move: AirMove, img: string) => {
  // Two wings that fold, and the body still between them
  if (move === "flit") {
    return `<b class="wings">${img.repeat(3)}</b>`;
  }

  return name.startsWith("lantern") || name === "lotus"
    ? `<b class="aglow">${img}</b>`
    : img;
};

/**
 * Something small in the air. x, y: where it is, or where it rests when the
 * visitor asked for less motion, in percent. size: percent of the hub's short
 * side. time: seconds for one round. late: how far into it it starts.
 */
const air = (
  name: string,
  move: AirMove,
  x: number,
  y: number,
  size: number,
  time: number,
  late: number,
  { deep = "mid", phone, soft, spin = 0, flip, guest }: AirOptions = {}
) => {
  const [px, py] = phone || [x, y];

  const classes = [
    "air",
    move,
    deep,
    `p-${name}`,
    phone === false && "wide",
    flip && "flip",
    guest && "guest",
  ].filter(Boolean);

  const img = picture(`p-${name}${soft ? "-b" : ""}`);

  return `<span class="${classes.join(" ")}" style="--x:${x}%;--y:${y}%;--px:${px}%;--py:${py}%;--s:${size};--t:${time}s;--d:-${late}s;--r:${spin}deg;--nx:${x};--ny:${y}"><i>${airPicture(name, move, img)}</i></span>`;
};

interface DrakeOptions {
  /** How wide and tall its round is, in percent of the hub. */
  wide?: number;
  tall?: number;
  /** How clearly it shows. */
  faint?: number;
  /** Seconds for one wingbeat. */
  beat?: number;
  back?: boolean;
  phone?: false;
}

/**
 * A dragon too far away to make out: only its shadow, behind every island.
 * It goes round and round ("circle") or crosses the sky ("cross"). x, y: the
 * middle of its round, or how high it crosses.
 */
const drake = (
  move: "circle" | "cross",
  x: number,
  y: number,
  size: number,
  time: number,
  late: number,
  { wide = 0, tall = 0, faint = 1, beat = 1.5, back, phone }: DrakeOptions = {}
) =>
  `<span class="drake ${move}${back ? " back" : ""}${phone === false ? " wide" : ""}" style="--x:${x}%;--y:${y}%;--s:${size};--t:${time}s;--d:-${late}s;--rx:${wide}cqw;--ry:${tall}cqh;--faint:${faint};--beat:${beat}s"><i><b><u></u></b></i></span>`;

const AIR: Readonly<Record<Look, string>> = {
  dra:
    drake("circle", 50, 24, 7.5, 46, 6, { wide: 37, tall: 11 }) +
    drake("circle", 50, 15, 5, 58, 33, {
      wide: 42,
      tall: 6,
      faint: 0.8,
      beat: 1.2,
    }) +
    drake("circle", 19, 62, 6.4, 38, 12, {
      wide: 14,
      tall: 9,
      faint: 0.9,
      beat: 1.35,
      phone: false,
    }) +
    drake("circle", 80, 58, 5.4, 34, 24, {
      wide: 13,
      tall: 10,
      faint: 0.8,
      beat: 1.25,
      phone: false,
    }) +
    drake("cross", 0, 8, 6, 52, 20, { faint: 0.85, beat: 1.4 }) +
    drake("cross", 0, 50, 11, 64, 44, { faint: 0.7, beat: 2.1, back: true }) +
    drake("cross", 0, 13, 3.4, 70, 33, { faint: 0.7, beat: 1, back: true }) +
    air("wind", "hang", 21, 53, 13.4, 9, 0, { phone: [3, 58] }) +
    air("wave", "hang", 8, 69, 13.2, 11, 4, { phone: [13, 64], spin: -3 }) +
    air("flame", "hang", 73, 50, 7.4, 10, 2, { phone: [88, 57], spin: 6 }) +
    air("peak", "hang", 82, 67, 12.2, 12, 7, { phone: [75, 64] }) +
    air("chip", "hang", 91, 82, 19, 14, 3, {
      deep: "near",
      soft: true,
      phone: false,
    }) +
    air("leaf-gold", "fall", 16, 30, 3.4, 26, 3) +
    air("leaf-gold", "fall", 23, 12, 2.4, 31, 17, { deep: "far" }) +
    air("leaf-gold", "fall", 78, 74, 3, 28, 9) +
    air("leaf-gold", "fall", 88, 44, 3.8, 24, 20) +
    air("leaf-gold", "fall", 5, 66, 12, 21, 13, { deep: "near", soft: true }),
  sha: `<div class="motes" style="--mote:#ffc866"></div>${air(
    "moth-red",
    "flit",
    25,
    57,
    9,
    23,
    2,
    { phone: [6, 58] }
  )}${air("moth-black", "flit", 71, 50, 9, 27, 11, { phone: [80, 60] })}${air("moth-red", "flit", 37.5, 27, 4.6, 19, 6, { deep: "near", phone: [22, 30] })}${air("moth-black", "flit", 50, 40, 6, 21, 3, { guest: true })}${air(
    "moth-red",
    "flit",
    50,
    40,
    6.6,
    24,
    8,
    { guest: true }
  )}${air("page", "fall", 12, 60, 7.5, 27, 5)}${air("card", "fall", 87, 66, 6.6, 25, 14)}${air(
    "card",
    "fall",
    23,
    14,
    4,
    33,
    26,
    { deep: "far", phone: false }
  )}${air("leaf", "fall", 76, 20, 4.2, 22, 3)}${air("leaf", "fall", 19, 34, 3.4, 26, 18, { deep: "far" })}${air(
    "leaf",
    "fall",
    93,
    40,
    14,
    19,
    8,
    { deep: "near", soft: true }
  )}${air("star", "hang", 8, 74, 3.4, 8, 1, { phone: false })}${air("star", "hang", 93, 78, 4.4, 9, 5, { phone: false })}${air("page", "fall", 2, 78, 18, 23, 17, { deep: "near", soft: true, phone: false })}`,
  fae:
    air("fly-red", "flit", 28, 54, 10, 21, 0, { phone: [5, 57] }) +
    air("fly-cream", "flit", 69, 54, 9, 25, 9, { phone: [80, 61] }) +
    air("fly-coral", "flit", 64, 15, 6.4, 19, 4, {
      deep: "near",
      phone: [70, 22],
    }) +
    air("fly-red", "flit", 50, 40, 6.6, 22, 3, { guest: true }) +
    air("fly-cream", "flit", 50, 40, 7, 24, 8, { guest: true }) +
    air("petal", "fall", 14, 62, 4.6, 23, 6) +
    air("petal", "fall", 85, 30, 3.4, 27, 19, { deep: "far" }) +
    air("felt-leaf", "fall", 77, 68, 4.4, 24, 13) +
    air("felt-leaf", "fall", 23, 24, 3, 29, 3, { deep: "far" }) +
    air("petal", "fall", 3, 70, 15, 20, 11, { deep: "near", soft: true }) +
    air("puff", "rise", 10, 40, 6.5, 30, 12) +
    air("puff", "rise", 90, 58, 5, 34, 27) +
    air("puff", "rise", 80, 26, 3.4, 38, 8, { deep: "far" }) +
    air("fly-coral", "hang", 92, 74, 17, 12, 5, {
      deep: "near",
      soft: true,
      phone: false,
    }),
  ang: `<div class="motes" style="--mote:#ffb35e"></div>${air(
    "lantern",
    "rise",
    17,
    60,
    8,
    36,
    20
  )}${air("lantern-tall", "rise", 80, 55, 5.4, 41, 9)}${air("lantern", "rise", 77, 24, 4, 47, 31, { deep: "far" })}${air(
    "lantern-tall",
    "rise",
    23,
    20,
    2.6,
    50,
    14,
    { deep: "far" }
  )}${air("lantern", "rise", 8, 32, 3.4, 45, 38, { deep: "far" })}${air("lantern", "rise", 90, 70, 16, 31, 5, { deep: "near", soft: true })}${air(
    "lantern-tall",
    "rise",
    86,
    12,
    2.4,
    53,
    42,
    { deep: "far" }
  )}${air("lotus", "hang", 23, 63, 10, 11, 2, { phone: [3, 60] })}${air("lotus-petal", "fall", 22, 40, 3.6, 25, 7)}${air("lotus-petal2", "fall", 84, 48, 4.6, 27, 16)}${air("lotus-petal", "fall", 95, 66, 13, 21, 12, { deep: "near", soft: true, phone: false })}${air("frangipani", "fall", 79, 72, 4.4, 26, 22)}`,
  mer:
    bubble(12, 5, 3) +
    bubble(30, 3, 11) +
    bubble(68, 4, 7) +
    bubble(84, 6, 15) +
    bubble(52, 2, 1) +
    air("jelly", "rise", 15, 55, 12, 40, 22) +
    air("jelly-lilac", "rise", 84, 60, 8, 46, 8) +
    air("jelly", "rise", 78, 24, 4.6, 54, 33, { deep: "far" }) +
    air("fish", "swim", 24, 66, 10, 34, 9) +
    air("angelfish", "swim", 74, 62, 8, 43, 26, {
      flip: true,
      phone: [74, 8],
    }) +
    air("fish", "swim", 36, 12, 4.4, 52, 40, { deep: "far", flip: true }) +
    air("fish", "swim", 8, 80, 22, 29, 3, {
      deep: "near",
      soft: true,
      phone: false,
    }) +
    air("seahorse", "hang", 26.5, 53, 7.6, 9, 3, { phone: [4, 57], spin: 4 }) +
    air("pearl", "hang", 76, 72, 3, 8, 1, { phone: [90, 63] }) +
    air("pearl", "hang", 9, 78, 2.2, 10, 6, { phone: false }),
};

/** A piece broken off the island, floating under it and going where it goes. */
const shard = (
  name: string,
  x: number,
  y: number,
  width: number,
  turn: number,
  late: number
) =>
  `<span class="shard" style="left:${x}%;top:${y}%;width:${width}%;animation-delay:-${late}s">${picture(name, ` style="rotate:${turn}deg"`)}</span>`;

const LOOSE: Readonly<Partial<Record<Look, string>>> = {
  dra:
    shard("p-chip", 24, 88, 5, 12, 0) +
    shard("p-chip", 31.5, 95, 2.8, 140, 2.2) +
    shard("p-chip", 69, 90, 5.8, 205, 3.4) +
    shard("p-chip", 61, 99, 2.4, 70, 1.2) +
    shard("p-chip", 79, 83, 2.6, 300, 4.4),
  mer:
    shard("m-shard1", 26, 91, 4.6, 14, 0) +
    shard("m-shard3", 35.5, 98, 3, -24, 2.4) +
    shard("m-shard2", 68, 93, 6, 18, 3.6) +
    shard("m-shard1", 60.5, 101, 2.6, -16, 1.3) +
    shard("m-shard3", 79, 86, 2.8, 32, 4.6),
};

/**
 * What an island sends out once as it wakes: from where on it (percent), how
 * far it flies (percent of the hub's short side), its size, when it sets off
 * and for how long (seconds), and how far it turns (degrees).
 */
const puff = (
  name: string,
  x: number,
  y: number,
  dx: number,
  dy: number,
  size: number,
  when: number,
  long: number,
  turn = 0
) =>
  `<span class="burst b-${name}" style="left:${x}%;top:${y}%;--dx:${dx};--dy:${dy};--s:${size};--w:${when}s;--l:${long}s;--turn:${turn}deg">${name === "bubble" ? '<b class="orb"></b>' : picture(`p-${name}`)}</span>`;

/** Moths, butterflies and Draconia's elements fly out instead: flights.ts. */
const BURST: Readonly<Partial<Record<Look, string>>> = {
  ang:
    puff("lantern", 32, 54, -19, -46, 5, 0.8, 10, 4) +
    puff("lantern-tall", 68, 54, 18, -48, 3.4, 1.3, 10.5, -4) +
    puff("lantern", 43, 60, -7, -56, 3.4, 1.9, 11, -3) +
    puff("lantern", 59, 60, 9, -54, 4, 2.5, 10.5, 3) +
    puff("lantern-tall", 22, 62, -27, -38, 3, 3, 10, 3) +
    puff("lantern", 79, 62, 27, -40, 3.6, 3.5, 10.5, -3) +
    puff("lantern", 50, 64, 1, -60, 2.8, 4.1, 11, 2) +
    puff("lantern-tall", 37, 62, -14, -52, 2.6, 4.7, 10.5, -3),
  mer:
    puff("pearl", 46.4, 43, -30, -14, 3.8, 0.7, 4.2) +
    puff("pearl", 53.6, 43, 30, -16, 3.5, 0.79, 4.6) +
    puff("pearl", 47.7, 43, -19, -28, 2.9, 0.88, 5) +
    puff("pearl", 52.4, 43, 20, -27, 3.2, 0.97, 4.2) +
    puff("pearl", 45.6, 43, -37, 4, 2.6, 1.06, 4.6) +
    puff("pearl", 54.4, 43, 37, 3, 2.9, 1.15, 5) +
    puff("pearl", 49, 43, -8, -34, 2.3, 1.24, 4.2) +
    puff("pearl", 51.1, 43, 9, -33, 2.6, 1.33, 4.6) +
    puff("pearl", 46.8, 43, -27, 14, 2.2, 1.42, 5) +
    puff("pearl", 53.2, 43, 27, 13, 2.3, 1.51, 4.2) +
    puff("bubble", 45.2, 42, -34, -24, 6.1, 0.75, 5.6) +
    puff("bubble", 54.6, 42, 33, -27, 6.7, 0.86, 6.2) +
    puff("bubble", 46.9, 42, -22, -37, 4.3, 0.97, 6.7) +
    puff("bubble", 53.2, 42, 23, -38, 4.9, 1.08, 7.3) +
    puff("bubble", 49.3, 42, -5, -44, 3.8, 1.19, 5.6) +
    puff("bubble", 50.8, 42, 6, -42, 5.2, 1.3, 6.2) +
    puff("bubble", 44.3, 42, -41, -9, 3.5, 1.41, 6.7) +
    puff("bubble", 55.7, 42, 41, -10, 4.1, 1.52, 7.3) +
    puff("bubble", 48, 42, -14, -40, 2.6, 1.63, 5.6) +
    puff("bubble", 52, 42, 14, -46, 2.9, 1.74, 6.2) +
    puff("bubble", 45.8, 42, -30, -34, 2.3, 1.85, 6.7) +
    puff("bubble", 54.3, 42, 31, -36, 2.6, 1.96, 7.3),
};

const CLOUDS =
  '<b class="cloud c1"></b><b class="cloud c2"></b><b class="cloud c3"></b>';

const isleMarkup = (look: Look, key: Look) => {
  const own = key === look;

  const lights = (own ? OWN_LIGHTS : LIGHTS)[key]
    .map(
      ([x, y, width]) =>
        `<i class="lit${key === "mer" ? " pale" : ""}" style="left:${x}%;top:${y}%;width:${width}%"></i>`
    )
    .join("");

  const sharp = picture(`i-${look}-${key}`);
  const blurred = `<img class="soft" src="${art(`b-${look}-${key}`)}" alt="" draggable="false">`;

  if (!own) {
    return `<div class="isle">${sharp}${blurred}${lights}${CLOUDS}</div>`;
  }

  // Our own island also has a glow behind it, a shine across it, what broke
  // off it and what it sends out as it wakes
  return `<div class="isle own"><i class="dawn"></i>${sharp}${blurred}<span class="loose">${LOOSE[look] ?? ""}</span>${look === "dra" ? '<i class="sheen"></i>' : ""}<span class="bursts">${BURST[look] ?? ""}</span>${lights}${CLOUDS}</div>`;
};

/** A look's whole scene, for a new element to hold. */
export const sceneMarkup = (look: Look): string =>
  `<div class="world"><div class="back">${BACK[look]}</div>${ISLANDS.map(({ look: key }) => isleMarkup(look, key)).join("")}${AIR[look]}</div>`;

/** The backdrop's pictures, loaded before the scene is shown. */
export const backdrops = (look: Look): string[] =>
  (look === "dra" ? ["d-marble", "d-marble-night"] : [`bg-${look}`]).map(art);

/** Every picture a look needs, to download before its scene is built. */
export const picturesOf = (look: Look): string[] => [
  ...new Set([
    ...[...sceneMarkup(look).matchAll(/src="(?<url>[^"]+)"/gu)].map(
      ([, url]) => url ?? ""
    ),
    ...backdrops(look),
    ...(look === "dra" ? [] : [`a-${look}`, `m-${look}`].map(art)),
  ]),
];

/** The lettering a look needs before its words are shown. */
export const LETTERING: Readonly<Record<Look, readonly string[]>> = {
  ang: ['500 40px "Cormorant"'],
  dra: ['40px "Playfair Display"'],
  fae: ['700 40px "Vollkorn"', 'italic 500 24px "Vollkorn"'],
  mer: ['italic 400 40px "Playfair Variable"'],
  sha: ['40px "Manufacturing Consent"', 'italic 600 24px "Alegreya"'],
};
