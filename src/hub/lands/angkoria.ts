import * as THREE from "three";

import type { Clay, Kit, Update } from "../kit";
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
 * The Kingdom of Angkoria, after Angkor Wat: a moat, a causeway between naga
 * railings, three galleries stepping up, and five towers shaped like lotus
 * buds, one at each corner and the tallest in the middle. When it wakes the
 * sun rises over the central tower, as it does there at the equinox, and the
 * towers take back the gold they once wore.
 */
const STONE = 0xd9_c7_98;
const PALE = 0xec_df_b8;
const WORN = 0xb0_9f_74;
const SHADE = 0x6b_62_4c;
const WATER = 0xa9_cb_e8;
const PALM = 0x5c_8f_48;

/** A square whose corners step in twice, the plan of a Khmer tower. */
const redented = (height: number) => {
  const quarter = [
    [1, 0.42],
    [0.82, 0.42],
    [0.82, 0.64],
    [0.64, 0.82],
    [0.42, 0.82],
    [0.42, 1],
  ] as const;

  const plan = new THREE.Shape(
    [0, 1, 2, 3].flatMap((turn) =>
      quarter.map(([x, y]) =>
        new THREE.Vector2(x, y).rotateAround(
          new THREE.Vector2(),
          (turn * Math.PI) / 2
        )
      )
    )
  );

  return new THREE.ExtrudeGeometry(plan, {
    bevelEnabled: false,
    depth: height,
  }).rotateX(-Math.PI / 2);
};

// How wide each storey of a tower is: straight at first, then closing like
// the petals of a bud.
const STOREYS = [1, 0.98, 0.9, 0.78, 0.62, 0.43] as const;

const tower = (
  stones: Clay,
  [x, y, z]: readonly [number, number, number],
  wide: number,
  tall: number
) => {
  const base = stand([x, y, z]);
  const body = tall * 0.26;

  stones.add(redented(1), STONE, [0, 0, 0], {
    base,
    edge: 0.014,
    stretch: [wide * 0.92, body, wide * 0.92],
  });

  // A doorway on each side
  for (let side = 0; side < 4; side += 1) {
    const a = (side * Math.PI) / 2;

    stones.add(
      box(wide * 0.36, body * 0.66, 0.02),
      SHADE,
      [Math.sin(a) * wide * 0.93, body * 0.36, Math.cos(a) * wide * 0.93],
      { base, edge: 0, turn: [0, a, 0] }
    );
  }

  let up = body;

  for (const [index, scale] of STOREYS.entries()) {
    const height = tall * (0.125 - index * 0.009);
    const w = wide * scale;

    stones.add(redented(1), index % 2 ? STONE : WORN, [0, up, 0], {
      base,
      edge: 0,
      stretch: [w * 0.9, height * 0.62, w * 0.9],
    });
    stones.add(redented(1), PALE, [0, up + height * 0.6, 0], {
      base,
      edge: 0.012,
      stretch: [w * 1.04, height * 0.4, w * 1.04],
    });

    // Small stone flames stand along the edge of every storey
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const out = w * (i % 2 ? 1.04 : 0.95);

      stones.add(
        cone(wide * 0.13, height * 0.95, 4),
        i % 2 ? STONE : PALE,
        [Math.sin(a) * out, up + height * 1.35, Math.cos(a) * out],
        { base, edge: 0 }
      );
    }

    up += height;
  }

  // The bud closes in a lotus and a point
  stones.add(ball(1, 10, 6), PALE, [0, up + tall * 0.02, 0], {
    base,
    edge: 0.012,
    stretch: [wide * 0.36, tall * 0.05, wide * 0.36],
  });
  stones.add(
    cone(wide * 0.2, tall * 0.17, 8),
    STONE,
    [0, up + tall * 0.13, 0],
    {
      base,
      edge: 0.012,
    }
  );
};

/** A gallery all round a terrace: pillars, dark between them, a vaulted roof. */
const gallery = (
  stones: Clay,
  y: number,
  wide: number,
  deep: number,
  tall: number
) => {
  for (const [length, out, turn] of [
    [wide, deep / 2, 0],
    [wide, deep / 2, Math.PI],
    [deep, wide / 2, Math.PI / 2],
    [deep, wide / 2, -Math.PI / 2],
  ] as const) {
    const base = stand([Math.sin(turn) * out, y, Math.cos(turn) * out], turn);

    stones.add(box(length, tall, 0.12), SHADE, [0, tall / 2, -0.04], {
      base,
      edge: 0.012,
    });
    stones.add(box(length + 0.12, 0.05, 0.2), STONE, [0, 0.025, 0], {
      base,
      edge: 0.012,
    });

    const pillars = Math.round(length / 0.13);

    for (let i = 0; i <= pillars; i += 1) {
      stones.add(
        box(0.045, tall, 0.045),
        PALE,
        [(i / pillars - 0.5) * length, tall / 2, 0.05],
        { base, edge: 0 }
      );
    }

    // Half a barrel laid along the wall, and a ridge on it
    stones.add(
      new THREE.CylinderGeometry(
        0.13,
        0.13,
        length + 0.24,
        8,
        1,
        false,
        0,
        Math.PI
      ),
      WORN,
      [0, tall, -0.01],
      { base, edge: 0.012, turn: [0, 0, Math.PI / 2] }
    );
    stones.add(box(length + 0.2, 0.03, 0.03), PALE, [0, tall + 0.13, -0.01], {
      base,
      edge: 0,
    });
  }
};

/** A porch with its pediment, over a flight of steep steps. */
const porch = (
  stones: Clay,
  at: readonly [number, number, number],
  size: number
) => {
  const base = stand(at, 0, size);

  stones.add(box(0.34, 0.34, 0.26), STONE, [0, 0.17, 0], { base });
  stones.add(box(0.17, 0.26, 0.02), INK, [0, 0.13, 0.135], { base, edge: 0 });

  for (const x of [-0.13, 0.13]) {
    stones.add(box(0.05, 0.34, 0.05), PALE, [x, 0.17, 0.15], { base });
  }

  for (const [y, wide] of [
    [0.4, 0.27],
    [0.5, 0.19],
  ] as const) {
    stones.add(
      new THREE.CylinderGeometry(wide, wide, 0.26 + (0.5 - y), 3),
      y > 0.45 ? PALE : WORN,
      [0, y, 0.02],
      { base, stretch: [1, 0.85, 1], turn: [-Math.PI / 2, 0, 0] }
    );
  }
};

const steps = (
  stones: Clay,
  [x, y, z]: readonly [number, number, number],
  wide: number,
  rise: number,
  run: number
) => {
  for (let i = 0; i < 5; i += 1) {
    const height = (rise * (5 - i)) / 5;

    stones.add(
      box(wide, height, run / 5 + 0.005),
      i % 2 ? STONE : PALE,
      [x, y + height / 2, z + (run * (i + 0.5)) / 5],
      { edge: i ? 0.006 : 0.014 }
    );
  }
};

/** A naga's railing: its long body, and seven heads fanned out at the end. */
const naga = (stones: Clay, x: number) => {
  stones.add(
    taper(
      [
        [x, 0.17, 0.78],
        [x, 0.17, 1.3],
        [x, 0.17, 1.72],
        [x, 0.24, 1.84],
        [x, 0.36, 1.86],
      ],
      [0.035, 0.035, 0.037, 0.045, 0.05]
    ),
    WORN,
    [0, 0, 0],
    { edge: 0.012 }
  );

  for (let i = 0; i < 5; i += 1) {
    stones.add(box(0.035, 0.12, 0.035), STONE, [x, 0.1, 0.86 + i * 0.2], {
      edge: 0,
    });
  }

  // The hood spreads behind the heads
  stones.add(ball(1, 14, 10), WORN, [x, 0.47, 1.86], {
    edge: 0.014,
    stretch: [0.135, 0.17, 0.035],
  });

  for (let i = -3; i <= 3; i += 1) {
    const lean = i * 0.36;
    const long = 0.19 - Math.abs(i) * 0.014;

    stones.add(
      cone(0.04, 0.12, 6),
      PALE,
      [x + Math.sin(lean) * long, 0.45 + Math.cos(lean) * long, 1.885],
      { edge: 0.012, turn: [0, 0, -lean] }
    );
    stones.add(
      box(0.018, 0.2, 0.02),
      STONE,
      [x + Math.sin(lean) * 0.07, 0.42 + Math.cos(lean) * 0.07, 1.89],
      { edge: 0, turn: [0, 0, -lean] }
    );
  }
};

const sugarPalm = (
  green: Clay,
  [x, z]: readonly [number, number],
  tall: number
) => {
  green.add(
    taper(
      [
        [x, 0, z],
        [x + 0.03, tall * 0.5, z],
        [x, tall, z],
      ],
      [0.055, 0.035, 0.035]
    ),
    0x7d_6a_48,
    [0, 0, 0]
  );

  // A round head of stiff fans
  for (let i = 0; i < 14; i += 1) {
    const a = i * 2.4;
    const lift = 1 - (i / 13) * 1.55;
    const flatness = Math.sqrt(Math.max(0, 1 - lift * lift));

    green.add(
      cone(0.13, 0.3, 5),
      i % 3 ? PALM : 0x3f_6b_3a,
      [
        x + Math.sin(a) * flatness * 0.17,
        tall + 0.08 + lift * 0.17,
        z + Math.cos(a) * flatness * 0.17,
      ],
      {
        edge: 0.014,
        stretch: [1, 1, 0.55],
        // Each fan opens outwards, its narrow end at the trunk
        turn: [
          Math.cos(a) * flatness * 1.4 + Math.PI,
          0,
          Math.sin(a) * flatness * 1.4,
        ],
      }
    );
  }
};

/** Bamboo scaffolding, as the temple's restorers put up. */
const scaffold = (wood: Clay, [x, y, z]: readonly [number, number, number]) => {
  const bamboo = 0xc7_9a_5b;
  const half = 0.27;

  for (const dx of [-half, 0, half]) {
    for (const dz of [-half, half]) {
      wood.add(
        tube(0.013, 0.013, 1.05, 5),
        bamboo,
        [x + dx, y + 0.52, z + dz],
        {
          edge: 0.008,
        }
      );
    }
  }

  for (const up of [0.2, 0.5, 0.8]) {
    for (const side of [-half, half]) {
      wood.add(tube(0.011, 0.011, 0.64, 5), bamboo, [x, y + up, z + side], {
        edge: 0.008,
        turn: [0, 0, Math.PI / 2],
      });
      wood.add(tube(0.011, 0.011, 0.64, 5), bamboo, [x + side, y + up, z], {
        edge: 0.008,
        turn: [Math.PI / 2, 0, 0],
      });
    }

    wood.add(box(0.56, 0.018, 0.1), 0x8a_6a_3e, [x, y + up + 0.02, z + half], {
      edge: 0.006,
    });
  }
};

export const angkoria = (kit: Kit, land: THREE.Group): Update => {
  const { calm, carve, mesh, ramp } = kit;

  // The moat, and the ground it goes round
  mesh(box(2.8, 0.03, 2.5), 0x6b_62_4c, [0, 0.005, -0.25], land);
  mesh(box(2.7, 0.03, 2.4), WATER, [0, 0.012, -0.25], land);

  const temple = group(land, [0, 0, -0.35]);
  const stones = clay();

  stones.add(box(2.12, 0.1, 1.78), WORN, [0, 0.05, 0]);
  gallery(stones, 0.1, 1.86, 1.52, 0.17);
  stones.add(box(1.42, 0.42, 1.16), WORN, [0, 0.25, 0]);
  gallery(stones, 0.44, 1.26, 1, 0.15);
  // The last terrace is the steepest, a mountain of steps
  stones.add(box(1.06, 0.36, 0.92), STONE, [0, 0.58, 0]);
  stones.add(box(1, 0.2, 0.86), WORN, [0, 0.84, 0]);
  gallery(stones, 0.94, 0.86, 0.72, 0.12);
  stones.add(box(0.44, 0.32, 0.44), WORN, [0, 1.08, 0]);

  steps(stones, [0, 0.1, 0.62], 0.3, 0.34, 0.2);
  steps(stones, [0, 0.44, 0.5], 0.26, 0.5, 0.2);
  porch(stones, [0, 0.1, 0.86], 0.95);
  porch(stones, [0, 0.44, 0.52], 0.7);

  for (const x of [-0.95, 0.95]) {
    for (const z of [-0.78, 0.78]) {
      tower(stones, [x, 0.1, z], 0.13, 0.55);
    }
  }

  for (const x of [-0.44, 0.44]) {
    for (const z of [-0.37, 0.37]) {
      tower(stones, [x, 0.92, z], 0.17, 0.92);
    }
  }

  tower(stones, [0, 1.2, 0], 0.23, 1.2);

  // The causeway over the moat, between its two nagas
  stones.add(box(0.36, 0.09, 1.35), PALE, [0, 0.05, 1.62]);

  for (let i = 0; i < 6; i += 1) {
    stones.add(box(0.36, 0.005, 0.012), WORN, [0, 0.097, 1.1 + i * 0.2], {
      edge: 0,
    });
  }

  const rails = clay();

  naga(rails, -0.2);
  naga(rails, 0.2);

  const gilded = new THREE.MeshToonMaterial({
    emissive: 0xff_b8_2e,
    emissiveIntensity: 0,
    gradientMap: ramp,
    vertexColors: true,
  });

  carve(stones.done(), [0, 0, 0], temple, gilded);
  carve(rails.done(), [0, 0, 0.2], land);

  const garden = clay();

  sugarPalm(garden, [-1.78, 0.1], 1.75);
  sugarPalm(garden, [-1.62, -0.75], 1.35);
  sugarPalm(garden, [1.62, -0.95], 1.6);
  scaffold(garden, [0.44, 0.94, 0.02]);
  carve(garden.done(), [0, 0, 0], land);

  // Lotuses float on the moat, closed until the sun is up
  const pads = clay();

  const lotuses = [
    [-0.55, 0.78],
    [-0.9, 0.84],
    [0.5, 0.82],
    [0.95, 0.76],
    [1.22, 0.3],
    [-1.22, 0.35],
    [1.2, -0.6],
    [-1.23, -0.5],
  ].map(([x = 0, z = 0], index) => {
    pads.add(tube(0.085, 0.085, 0.012, 9), PALM, [x, 0.034, z], {
      edge: 0.008,
    });
    pads.add(
      tube(0.06, 0.06, 0.012, 9),
      0x7f_a8_5a,
      [x + 0.11, 0.034, z + 0.05 * (index % 2 ? 1 : -1)],
      { edge: 0.008 }
    );

    const flower = group(land, [x, 0.05, z]);
    const petals = clay();

    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;

      petals.add(
        ball(1, 6, 5),
        index % 2 ? 0xf0_a8_9c : 0xff_f3_e4,
        [Math.sin(a) * 0.038, 0.035, Math.cos(a) * 0.038],
        {
          edge: 0.007,
          stretch: [0.024, 0.05, 0.016],
          turn: [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6],
        }
      );
    }

    petals.add(ball(0.022, 6, 5), 0xff_d9_68, [0, 0.045, 0], { edge: 0 });
    carve(petals.done(), [0, 0, 0], flower);

    return flower;
  });

  carve(pads.done(), [0, 0, 0], land);

  // The sun waits behind the island until it wakes
  const sun = group(land, [0, -2, -2.3]);

  mesh(ball(0.72, 24, 16), flat(0xff_d9_68), [0, 0, 0], sun);

  const rays = group(sun, [0, 0, -0.1]);

  const shine = flat(0xff_d9_68, {
    depthWrite: false,
    opacity: 0,
    transparent: true,
  });

  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;

    const ray = mesh(
      cone(0.1, 0.42, 3),
      shine,
      [Math.sin(a) * 1.08, Math.cos(a) * 1.08, 0],
      rays
    );

    ray.rotation.z = -a;
    ray.scale.z = 0.1;
  }

  return (awake, time) => {
    sun.position.y = -2 + awake * 3.95;
    sun.visible = awake > 0.02;
    shine.opacity = awake * awake * 0.8;
    rays.rotation.z = calm ? 0 : time * 0.15;
    gilded.emissiveIntensity = awake * 0.17;

    for (const [i, lotus] of lotuses.entries()) {
      const open = 0.75 + awake * 0.75;

      lotus.scale.set(open, 0.9 + awake * 0.35, open);
      lotus.position.y = 0.05 + (calm ? 0 : Math.sin(time * 1.4 + i) * 0.006);
    }
  };
};
