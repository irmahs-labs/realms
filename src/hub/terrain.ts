import * as THREE from "three";

import type { IslandKind } from "./islands";

/**
 * The hub's rock: islands and mountains sculpted ring by ring, each with its
 * own crags. Everything here is worked out from a seed, so an island keeps
 * its shape from one visit to the next.
 */
export interface Sculpture {
  /** The rock itself, flat-shaded, each face with its own colour. */
  body: THREE.BufferGeometry;
  /** The same rock a little bigger, for the dark outline around it. */
  rim: THREE.BufferGeometry;
}

type Point = readonly [number, number, number];

interface Plan {
  sides: number;
  /** Rings of points from top to bottom; a ring of one point closes the shape. */
  rings: readonly (readonly Point[])[];
  /** A face's colour, from the ring above it, its side and its middle. */
  paint: (ring: number, side: number, middle: THREE.Vector3) => THREE.Color;
  rim?: number;
}

/** A number from 0 to 1 that's always the same for the same seed. */
export const chance = (seed: number, a = 0, b = 0): number => {
  const x = Math.sin(seed * 127.1 + a * 311.7 + b * 74.7) * 43_758.5453;

  return x - Math.floor(x);
};

const sculpt = ({ sides, rings, paint, rim = 0.04 }: Plan): Sculpture => {
  const points: number[] = [];
  const starts: number[] = [];

  for (const ring of rings) {
    starts.push(points.length / 3);
    points.push(...ring.flat());
  }

  const at = (ring: number, side: number) =>
    (starts[ring] ?? 0) + (side % (rings[ring]?.length ?? 1));

  const faces: number[] = [];
  const owners: [number, number][] = [];

  for (let ring = 0; ring < rings.length - 1; ring += 1) {
    for (let side = 0; side < sides; side += 1) {
      const a = at(ring, side);
      const b = at(ring, side + 1);
      const c = at(ring + 1, side);
      const d = at(ring + 1, side + 1);

      if (a !== b) {
        faces.push(a, c, b);
        owners.push([ring, side]);
      }

      if (c !== d) {
        faces.push(b, c, d);
        owners.push([ring, side]);
      }
    }
  }

  const smooth = new THREE.BufferGeometry();

  smooth.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  smooth.setIndex(faces);
  smooth.computeVertexNormals();

  const body = smooth.toNonIndexed();
  const corners = body.getAttribute("position");
  const colours: number[] = [];
  const middle = new THREE.Vector3();
  const corner = new THREE.Vector3();

  for (const [face, [ring, side]] of owners.entries()) {
    middle.set(0, 0, 0);

    for (let i = 0; i < 3; i += 1) {
      middle.add(corner.fromBufferAttribute(corners, face * 3 + i));
    }

    const { r, g, b } = paint(ring, side, middle.divideScalar(3));

    colours.push(r, g, b, r, g, b, r, g, b);
  }

  body.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  body.computeVertexNormals();

  // The outline pushes every point out along its normal
  const positions = smooth.getAttribute("position");
  const normals = smooth.getAttribute("normal");
  const push = new THREE.Vector3();

  for (let i = 0; i < positions.count; i += 1) {
    corner.fromBufferAttribute(positions, i);
    corner.addScaledVector(push.fromBufferAttribute(normals, i), rim);
    positions.setXYZ(i, corner.x, corner.y, corner.z);
  }

  return { body, rim: smooth };
};

/** `hex`, lighter or darker by up to `spread` either way. */
const vary = (hex: number, roll: number, spread: number) =>
  new THREE.Color(hex).multiplyScalar(1 + (roll - 0.5) * 2 * spread);

// ---- the islands ----

interface Rock {
  seed: number;
  depth: number;
  /** How wide the rock is, from 1 under the grass to 0 at its tip. */
  width: (down: number) => number;
  /** How rough the rock is. */
  jag: number;
  /** Where the tip leans to. */
  lean: readonly [number, number];
  /** Smaller rocks hanging beside the tip: angle, distance, width, length. */
  hanging: readonly (readonly [number, number, number, number])[];
}

const ROCKS: Record<IslandKind, Rock> = {
  // A crooked claw of rock
  "book-of-shadows": {
    depth: 3.5,
    hanging: [
      [0.6, 1.25, 0.4, 1.3],
      [3.6, 1.2, 0.45, 1.5],
    ],
    jag: 0.16,
    lean: [-0.75, 0.2],
    seed: 11,
    width: (down) => (1 - down) ** 1.25,
  },
  // A jagged crown of rock, upside down
  "court-of-draconia": {
    depth: 3.3,
    hanging: [
      [-0.75, 1.2, 0.5, 1.7],
      [0.8, 1.25, 0.46, 1.4],
      [2.4, 1.2, 0.5, 1.6],
      [4.1, 1.2, 0.42, 1.2],
    ],
    jag: 0.2,
    lean: [0.15, 0],
    seed: 3,
    width: (down) => (1 - down) ** 1.05,
  },
  // Worn smooth by the sea, in two lobes
  "cove-of-meridia": {
    depth: 2.7,
    hanging: [
      [-0.9, 1.05, 0.62, 1.2],
      [2.2, 1.1, 0.55, 1.1],
    ],
    jag: 0.1,
    lean: [-0.3, -0.2],
    seed: 29,
    width: (down) => Math.sqrt(1 - down ** 1.6),
  },
  // Cut in steps, like a temple's terraces turned over
  "kingdom-of-angkoria": {
    depth: 3,
    hanging: [],
    jag: 0.04,
    lean: [0, 0],
    seed: 17,
    width: (down) => 1 - Math.floor(down * 5.99) / 6,
  },
  // A round clod of earth
  "meadow-of-faeoria": {
    depth: 2.5,
    hanging: [
      [0.5, 0.9, 0.4, 0.9],
      [-1.2, 1, 0.36, 0.8],
    ],
    jag: 0.1,
    lean: [0.2, 0.1],
    seed: 23,
    width: (down) => Math.sqrt(1 - down ** 2.2),
  },
};

const SIDES = 26;
const ROWS = 11;

/** A rock that narrows to a point: up for a mountain, down when `hangs`. */
export const crag = ({
  seed,
  radius,
  height,
  rock,
  snow,
  hangs = false,
  sides = 13,
}: {
  seed: number;
  radius: number;
  height: number;
  rock: number;
  snow?: number;
  hangs?: boolean;
  sides?: number;
}): Sculpture => {
  const rows = 7;
  const rings: Point[][] = [];

  for (let row = 0; row <= rows; row += 1) {
    const wide = row / rows;

    if (row === 0) {
      rings.push([[0, hangs ? -height : height, 0]]);
    } else {
      rings.push(
        Array.from({ length: sides }, (_, side): Point => {
          const a = (side / sides) * Math.PI * 2;
          // Ridges run down the rock, and every point is a little off
          const ridge = 1 + (chance(seed, side) - 0.5) * 0.3;
          const rough = 1 + (chance(seed, side, row) - 0.5) * 0.16;
          const r = radius * wide ** 0.9 * ridge * rough;

          const y =
            row === rows
              ? 0
              : height * (1 - wide) +
                (chance(seed + 1, side, row) - 0.5) * height * 0.07;

          return [Math.sin(a) * r, hangs ? -y : y, Math.cos(a) * r];
        })
      );
    }
  }

  // Rings go from top to bottom, and a hanging rock has its tip at the bottom
  if (hangs) {
    rings.reverse();
  }

  return sculpt({
    paint: (ring, side, middle) => {
      const line = height * (0.62 + (chance(seed + 2, side) - 0.5) * 0.16);

      return snow !== undefined && middle.y > line
        ? vary(snow, chance(seed, side, ring), 0.03)
        : vary(rock, chance(seed + 3, side, ring), 0.14);
    },
    rim: 0.03,
    rings,
    sides,
  });
};

/** A rough arch of rock standing on the ground, grass along its top. */
export const rockArch = ({
  seed,
  radius,
  thick,
  tall,
  rock,
  grass,
}: {
  seed: number;
  radius: number;
  thick: number;
  /** How much taller it is than a half circle. */
  tall: number;
  rock: number;
  grass: number;
}): Sculpture => {
  const sides = 9;
  const rows = 15;

  const rings = Array.from({ length: rows + 1 }, (_, row) => {
    // From below the ground on the left, over, and down on the right
    const along = -0.12 + (row / rows) * (Math.PI + 0.24);
    const x = -Math.cos(along);
    const y = Math.sin(along);
    // Its feet are heavier than its top
    const heavy = thick * (1.3 - 0.35 * Math.max(0, y));

    return Array.from({ length: sides }, (__, side): Point => {
      const a = (side / sides) * Math.PI * 2;
      const r = heavy * (0.82 + chance(seed, side, row) * 0.4);
      const out = radius + Math.cos(a) * r;

      return [x * out, y * out * tall, -Math.sin(a) * r * 1.15];
    });
  });

  return sculpt({
    paint: (row, side, middle) => {
      const outside =
        Math.hypot(middle.x, middle.y / tall) > radius + thick * 0.3;

      return outside && middle.y > radius * 0.75
        ? vary(grass, chance(seed, side, row), 0.05)
        : vary(rock, chance(seed + 1, side, row), 0.15);
    },
    rim: 0.028,
    rings,
    sides,
  });
};

/** The rock an island stands on, its grass at y = 0 and about 2.2 across. */
export const islandRock = (kind: IslandKind, top: number, earth: number) => {
  const { depth, hanging, jag, lean, seed, width } = ROCKS[kind];

  const edge = Array.from({ length: SIDES }, (_, side) => {
    const a = (side / SIDES) * Math.PI * 2;

    // Slow bays and headlands; never so deep that anything stands on air
    return (
      2.22 +
      Math.sin(a * 3 + seed) * 0.09 +
      Math.sin(a * 5 + seed * 2) * 0.06 +
      // The cove's waterfall needs its edge where it pours
      (chance(seed, side) - 0.5) * (kind === "cove-of-meridia" ? 0.02 : 0.1)
    );
  });

  const ring = (scale: number, y: (side: number) => number): Point[] =>
    edge.map((r, side) => {
      const a = (side / SIDES) * Math.PI * 2;

      return [Math.sin(a) * r * scale, y(side), Math.cos(a) * r * scale];
    });

  // The grass spills over the edge, further in some places than in others
  const spill = (side: number) => -0.24 - chance(seed + 5, side) * 0.34;

  const rock = Array.from({ length: ROWS }, (_, index): Point[] => {
    const down = (index + 1) / ROWS;

    if (index === ROWS - 1) {
      return [[lean[0], -0.5 - depth, lean[1]]];
    }

    return edge.map((r, side): Point => {
      const a = (side / SIDES) * Math.PI * 2;
      const rough = 1 + (chance(seed + 7, side, index) - 0.5) * 2 * jag;
      const ridge = 1 + (chance(seed + 8, side) - 0.5) * jag;
      const wide = r * 0.93 * width(down) * rough * ridge;

      return [
        Math.sin(a) * wide + lean[0] * down ** 1.5,
        -0.5 -
          depth * down +
          (chance(seed + 9, side, index) - 0.5) * jag * depth * 0.35,
        Math.cos(a) * wide + lean[1] * down ** 1.5,
      ];
    });
  });

  const main = sculpt({
    paint: (row, side, middle) => {
      if (row <= 1) {
        return vary(top, chance(seed + 1, side, row), 0.025);
      }

      if (row <= 3) {
        return vary(top, 0.2 + chance(seed + 1, side, row) * 0.3, 0.16);
      }

      // Bands of paler stone run through the rock
      const band = Math.sin(middle.y * 5 + side * 0.15 + seed) > 0.55;

      return vary(earth, chance(seed + 2, side, row), 0.13).lerp(
        new THREE.Color(top),
        band ? 0.24 : 0.07
      );
    },
    rings: [
      [[0, 0, 0]],
      ring(0.6, () => 0),
      ring(1, () => 0),
      ring(1.025, () => -0.11),
      ring(1, spill),
      ring(0.93, (side) => spill(side) - 0.01),
      ...rock,
    ],
    sides: SIDES,
  });

  const smaller = hanging.map(([angle, distance, radius, length], index) => ({
    at: [Math.sin(angle) * distance, -0.9, Math.cos(angle) * distance] as const,
    rock: crag({
      hangs: true,
      height: length + 0.4,
      radius,
      rock: earth,
      seed: seed + index * 5,
      sides: 9,
    }),
  }));

  return { main, smaller };
};
