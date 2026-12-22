import * as THREE from "three";

import type { Clay, Kit, Triple, Update } from "../kit";
import {
  INK,
  ball,
  box,
  clay,
  cone,
  flat,
  group,
  stand,
  taper,
  tube,
} from "../kit";

/**
 * The Meadow of Faeoria: a hamlet of mushroom houses among flowers taller
 * than their doors. When it wakes the windows light up, and butterflies and
 * fireflies come out.
 */
const CREAM = 0xff_f3_cf;
const CORAL = 0xd9_78_6a;
const HONEY = 0xf2_d2_7a;
const WOOD = 0x8a_6a_3e;
const LEAF = 0x5c_8f_48;

/** A cap curling under at its rim, 1 wide and about as tall as `tall`. */
const cap = (tall: number) =>
  new THREE.LatheGeometry(
    [
      [0, 1],
      [0.3, 0.95],
      [0.6, 0.78],
      [0.84, 0.48],
      [0.98, 0.14],
      [1, 0],
      [0.93, -0.09],
      [0.8, -0.06],
    ]
      .map(([x = 0, y = 0]) => new THREE.Vector2(x, y * tall))
      .toReversed(),
    18
  );

/** Spots on a cap, each lying flat on its curve. */
const spots = (
  piece: Clay,
  base: THREE.Matrix4,
  at: Triple,
  wide: number,
  tall: number
) => {
  for (let i = 0; i < 9; i += 1) {
    const around = i * 2.4 + 0.3;
    const out = 0.22 + (i % 3) * 0.29;
    const up = Math.sqrt(1 - out * out) * 0.97;
    const size = wide * (0.15 - (i % 3) * 0.02);

    piece.add(
      ball(1, 8, 6),
      CREAM,
      [
        at[0] + Math.sin(around) * out * wide,
        at[1] + up * tall,
        at[2] + Math.cos(around) * out * wide,
      ],
      {
        base,
        edge: 0.006,
        stretch: [size, size * 0.32, size],
        turn: [Math.cos(around) * out * 1.1, 0, -Math.sin(around) * out * 1.1],
      }
    );
  }
};

const mushroom = (
  piece: Clay,
  [x, z]: readonly [number, number],
  size: number,
  color: number
) => {
  const base = stand([x, 0, z], x * 3, size);

  piece.add(
    taper(
      [
        [0, 0, 0],
        [0.02, 0.25, 0],
        [0, 0.5, 0],
      ],
      [0.15, 0.1, 0.11]
    ),
    CREAM,
    [0, 0, 0],
    { base }
  );
  piece.add(cap(0.8), color, [0, 0.46, 0], {
    base,
    stretch: [0.36, 0.36, 0.36],
  });
  spots(piece, base, [0, 0.46, 0], 0.36, 0.29);
};

/** A mushroom someone lives in: a door, round windows and a chimney. */
const mushroomHouse = (
  kit: Kit,
  land: THREE.Object3D,
  lit: THREE.Material,
  {
    at,
    color,
    size,
    turn,
  }: { at: Triple; color: number; size: number; turn: number }
) => {
  const place = group(land, at);
  const house = clay();
  const base = stand([0, 0, 0]);

  place.rotation.y = turn;
  place.scale.setScalar(size);
  house.add(
    new THREE.LatheGeometry(
      [
        [0.46, 0],
        [0.43, 0.15],
        [0.36, 0.45],
        [0.34, 0.7],
        [0.4, 0.86],
      ].map(([x = 0, y = 0]) => new THREE.Vector2(x, y)),
      16
    ),
    CREAM,
    [0, 0, 0]
  );
  // The gills, then the cap over them
  house.add(tube(0.78, 0.36, 0.14, 18), 0xe6_d3_a2, [0, 0.8, 0], { edge: 0 });
  house.add(cap(0.82), color, [0, 0.86, 0], { stretch: [0.86, 0.86, 0.86] });
  spots(house, base, [0, 0.86, 0], 0.86, 0.705);

  // A round-topped door in its frame, with a step and a tiny awning
  house.add(box(0.27, 0.36, 0.06), WOOD, [0, 0.2, 0.42], {
    turn: [-0.14, 0, 0],
  });
  house.add(tube(0.135, 0.135, 0.06, 14), WOOD, [0, 0.37, 0.395], {
    turn: [Math.PI / 2 - 0.14, 0, 0],
  });
  house.add(box(0.2, 0.34, 0.07), LEAF, [0, 0.19, 0.425], {
    edge: 0,
    turn: [-0.14, 0, 0],
  });
  house.add(tube(0.1, 0.1, 0.07, 14), LEAF, [0, 0.36, 0.4], {
    edge: 0,
    turn: [Math.PI / 2 - 0.14, 0, 0],
  });
  house.add(ball(0.018, 6, 5), HONEY, [0.06, 0.2, 0.465], { edge: 0.006 });
  house.add(tube(0.19, 0.22, 0.05, 12), 0xb8_c2_9a, [0, 0.025, 0.52]);

  // The chimney, with a hat of its own
  house.add(tube(0.07, 0.08, 0.34, 8), 0xb8_a0_78, [0.42, 1.42, -0.1], {
    turn: [0, 0, -0.12],
  });
  house.add(cone(0.12, 0.1, 8), color, [0.44, 1.64, -0.1]);

  for (const [x, y, z, face] of [
    [-0.29, 0.5, 0.22, -0.9],
    [0.29, 0.5, 0.22, 0.9],
  ] as const) {
    const frame = stand([x, y, z], face);
    const pane = kit.mesh(tube(0.085, 0.085, 0.05, 14), lit, [0, 0, 0], place);

    pane.applyMatrix4(
      frame.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))
    );
    house.add(new THREE.TorusGeometry(0.09, 0.022, 6, 16), WOOD, [0, 0, 0.02], {
      base: frame,
      edge: 0.008,
    });
    house.add(box(0.016, 0.17, 0.02), WOOD, [0, 0, 0.03], {
      base: frame,
      edge: 0,
    });
    house.add(box(0.17, 0.016, 0.02), WOOD, [0, 0, 0.03], {
      base: frame,
      edge: 0,
    });
  }

  kit.carve(house.done(), [0, 0, 0], place);

  // An attic window in the cap
  const attic = kit.mesh(ball(0.085, 12, 8), lit, [0, 1.2, 0.66], place, 1.25);

  attic.scale.z = 0.5;
};

const PETALS = [CREAM, CORAL, 0xff_d9_68, 0xff_fd_f0];

const flower = (piece: Clay, x: number, z: number, i: number) => {
  const height = 0.16 + (i % 3) * 0.07;
  const head = stand([x, height, z], (i % 5) * 0.2 - 0.4);

  piece.add(tube(0.018, 0.022, height, 5), LEAF, [x, height / 2, z], {
    edge: 0.008,
  });
  piece.add(ball(1, 6, 5), LEAF, [x + 0.05, height * 0.4, z], {
    edge: 0.006,
    stretch: [0.055, 0.012, 0.025],
    turn: [0, 0, 0.5],
  });

  for (let p = 0; p < 6; p += 1) {
    const a = (p / 6) * Math.PI * 2;

    piece.add(
      ball(1, 8, 6),
      PETALS[i % 4] ?? CREAM,
      [Math.cos(a) * 0.085, Math.sin(a) * 0.07 + 0.02, -Math.sin(a) * 0.045],
      { base: head, edge: 0.011, stretch: [0.055, 0.05, 0.03] }
    );
  }

  piece.add(ball(0.05, 8, 6), i % 4 === 2 ? CORAL : HONEY, [0, 0.02, 0.025], {
    base: head,
    edge: 0,
  });
};

const butterfly = ({ mesh }: Kit, parent: THREE.Object3D, color: number) => {
  const body = group(parent);
  const trunk = mesh(tube(0.025, 0.025, 0.3, 6), INK, [0, 0, 0], body);

  trunk.rotation.z = Math.PI / 2;

  // Lit the same from both sides, so a wing never turns dark as it beats
  const wingLook = flat(color, { side: THREE.DoubleSide });

  const wing = new THREE.CircleGeometry(0.16, 14);

  wing.rotateX(-Math.PI / 2);
  wing.translate(0, 0, 0.15);
  const leftWings = group(body);
  const rightWings = group(body);

  for (const [x, size] of [
    [0.06, 1],
    [-0.08, 0.7],
  ] as const) {
    const l = mesh(wing, wingLook, [x, 0, 0], leftWings);

    l.scale.setScalar(size);
    const r = mesh(wing, wingLook, [x, 0, 0], rightWings);

    r.scale.set(size, size, -size);
  }

  const flap = (angle: number) => {
    leftWings.rotation.x = angle;
    rightWings.rotation.x = -angle;
  };

  return { body, flap };
};

export const faeoria = (kit: Kit, land: THREE.Group): Update => {
  const lit = flat(HONEY);
  const meadow = clay();

  mushroomHouse(kit, land, lit, {
    at: [-0.55, 0, -0.15],
    color: CORAL,
    size: 1.12,
    turn: -0.05,
  });
  mushroomHouse(kit, land, lit, {
    at: [0.8, 0, -0.7],
    color: HONEY,
    size: 0.92,
    turn: 0.25,
  });
  mushroomHouse(kit, land, lit, {
    at: [-1.5, 0, -0.85],
    color: 0xa9_c4_6c,
    size: 0.62,
    turn: -0.45,
  });

  for (const [x, z, size, color] of [
    [0.25, 0.1, 0.62, HONEY],
    [0.47, 0.22, 0.42, CORAL],
    [1.62, 0.15, 0.75, CORAL],
    [1.82, -0.1, 0.5, HONEY],
    [-1.55, 0.35, 0.55, HONEY],
    [0.05, -1.55, 0.8, CORAL],
    [-0.7, -1.6, 0.6, HONEY],
  ] as const) {
    mushroom(meadow, [x, z], size, color);
  }

  // Stepping stones from the big house's door
  for (const [x, z] of [
    [-0.55, 0.72],
    [-0.42, 0.95],
    [-0.22, 1.13],
    [-0.12, 1.38],
    [-0.2, 1.63],
    [-0.1, 1.88],
  ] as const) {
    meadow.add(tube(0.1, 0.11, 0.03, 8), 0xb8_c2_9a, [x, 0.012, z], {
      edge: 0.012,
      stretch: [1.15, 1, 0.8],
    });
  }

  for (const [i, [x, z]] of (
    [
      [-0.95, 0.7],
      [-0.65, 1.35],
      [0.1, 0.75],
      [0.3, 1.2],
      [1.35, 0.3],
      [-1.85, -0.2],
      [1.45, -0.85],
      [-1.75, 0.7],
      [0.12, 1.55],
      [-0.55, 1.72],
      [1.85, 0.5],
      [0.35, -1.35],
      [-0.85, 1],
      [0.62, 0.55],
    ] as const
  ).entries()) {
    flower(meadow, x, z, i);
  }

  kit.carve(meadow.done(), [0, 0, 0], land);

  const flutter = [0xff_d9_68, CORAL, CREAM, 0xaf_c5_84].map((color) =>
    butterfly(kit, land, color)
  );

  const spark = flat(0xff_f0_9a);

  const fireflies = Array.from({ length: 12 }, () =>
    kit.mesh(ball(0.032, 8, 6), spark, [0, 0, 0], land)
  );

  const dim = new THREE.Color(0xe8_c0_62);
  const bright = new THREE.Color(0xff_f0_a8);

  return (awake, time) => {
    lit.color.copy(dim).lerp(bright, awake);

    for (const [i, { body, flap }] of flutter.entries()) {
      const a = time * 0.8 + i * 1.6;

      body.position.set(
        Math.cos(a) * 1.6 + Math.sin(time * 1.7 + i) * 0.2,
        1.5 + i * 0.22 + Math.sin(time * 3 + i) * 0.25,
        Math.sin(a) * 1.4
      );
      body.rotation.set(-0.5, -a, 0);
      body.scale.setScalar(Math.max(0.001, awake * 1.5));
      flap(0.3 + Math.sin(time * 18 + i) * 0.8);
    }

    for (const [i, fly] of fireflies.entries()) {
      const a = i * 2.4 + time * 0.25;
      const out = 0.8 + (i % 4) * 0.35;

      fly.position.set(
        Math.sin(a) * out,
        0.5 + (i % 5) * 0.32 + Math.sin(time * 1.3 + i * 2) * 0.15,
        Math.cos(a) * out + 0.2
      );
      fly.scale.setScalar(
        Math.max(0.001, awake * (0.65 + Math.sin(time * 4 + i * 1.9) * 0.35))
      );
    }
  };
};
