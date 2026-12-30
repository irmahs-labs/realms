import type { Look } from "./islands";

/**
 * Where each moving piece of an island is. `box`: the island in its 1254 px
 * picture. `at`: each piece, back to front, as [x, y, width, height] in that
 * picture and then its place on the sheet, art/a-<look>.webp.
 */
export type Box = readonly [number, number, number, number];

export type Piece = readonly [number, number, number, number, number, number];

export interface Sheet {
  box: Box;
  sheet: readonly [number, number];
  at: Readonly<Record<string, Piece>>;
}

/** The looks whose own island moves. Draconia's is stone: it only floats. */
export type LivingLook = Exclude<Look, "dra">;

export const PIECES: Readonly<Record<LivingLook, Sheet>> = {
  sha: {
    box: [36, 32, 1182, 1156],
    sheet: [1280, 1438],
    at: {
      plate: [39, 34, 1177, 1151, 16, 16],
      moon: [851, 68, 209, 239, 16, 1183],
      star1: [187, 48, 94, 103, 432, 1183],
      star2: [148, 173, 70, 77, 542, 1183],
      star3: [276, 138, 63, 69, 628, 1183],
      lantern: [360, 194, 70, 147, 241, 1183],
      steam: [294, 453, 89, 134, 327, 1183],
    },
  },
  fae: {
    box: [31, 13, 1194, 1237],
    sheet: [2048, 1372],
    at: {
      plate: [34, 618, 1186, 629, 816, 16],
      leavesL: [46, 16, 462, 509, 16, 847],
      leavesR: [752, 16, 458, 509, 494, 847],
      houses: [240, 46, 784, 815, 16, 16],
      flowerL: [34, 498, 312, 297, 1292, 847],
      flowerR: [914, 500, 308, 301, 968, 847],
    },
  },
  mer: {
    box: [35, 85, 1177, 1096],
    sheet: [1280, 2194],
    at: {
      plate: [45, 97, 1164, 1081, 16, 16],
      coralL: [37, 88, 330, 563, 16, 1113],
      coralR: [1006, 478, 158, 194, 440, 1692],
      fan: [298, 108, 637, 514, 362, 1113],
      front: [72, 540, 1093, 170, 16, 2008],
      pearl: [495, 397, 249, 249, 175, 1692],
      fallL: [237, 718, 139, 300, 1015, 1113],
      fallR: [846, 718, 143, 300, 16, 1692],
    },
  },
  ang: {
    box: [0, 22, 1248, 1221],
    sheet: [1280, 1526],
    at: {
      plate: [1, 25, 1242, 1215, 16, 16],
      poolL: [46, 692, 327, 174, 159, 1247],
      poolR: [882, 692, 327, 174, 502, 1247],
      fallL: [87, 822, 56, 263, 16, 1247],
      fallR: [1112, 822, 55, 260, 88, 1247],
    },
  },
};
