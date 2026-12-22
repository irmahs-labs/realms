import * as THREE from "three";

import type { Kit, Update } from "../kit";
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
import { chance } from "../terrain";

/**
 * The Book of Shadows' island: a crooked witch's house under its own hat, a
 * cauldron on the boil, a cat on the lookout and the book on its stand. When
 * it wakes the clouds part for the full moon, and the book opens in the air.
 */
const WALL = 0x8f_9b_80;
const ROOF = 0x55_68_5c;
const WOOD = 0x6b_52_38;
const LIME = 0xc9_e0_6a;
const GLOW = 0xff_d9_68;

/** Bends a hat's point over to one side, more towards its tip. */
const crooked = (hat: THREE.BufferGeometry, tall: number) => {
  const places = hat.getAttribute("position");

  for (let i = 0; i < places.count; i += 1) {
    const up = Math.max(0, places.getY(i) / tall + 0.5);

    places.setX(i, places.getX(i) + up ** 2.4 * 0.42);
    places.setY(i, places.getY(i) - up ** 4 * 0.16);
  }

  hat.computeVertexNormals();

  return hat;
};

const buildHouse = (kit: Kit, land: THREE.Object3D) => {
  const house = group(land, [-0.35, 0, -0.5]);
  const walls = clay();
  const lit = flat(GLOW);

  walls.add(tube(0.44, 0.52, 0.85, 9), WALL, [0, 0.42, 0]);

  // Rough stones in the wall
  for (let i = 0; i < 16; i += 1) {
    const a = i * 2.4;
    const y = 0.1 + chance(5, i) * 0.65;
    const r = 0.5 - y * 0.09;

    walls.add(
      box(0.14, 0.08, 0.05),
      i % 2 ? 0x74_80_68 : 0xa8_b2_96,
      [Math.sin(a) * r, y, Math.cos(a) * r],
      { edge: 0, turn: [0, a, 0] }
    );
  }

  // The upper floor leans out over the lower one, on beams
  const upper = stand([0.05, 0.85, 0.03], 0.12);

  walls.add(tube(0.6, 0.5, 0.62, 9), 0xe2_d9_b4, [0, 0.3, 0], {
    base: upper,
    turn: [0, 0, -0.05],
  });

  for (let i = 0; i < 9; i += 1) {
    const a = ((i + 0.5) / 9) * Math.PI * 2;

    walls.add(
      box(0.055, 0.66, 0.05),
      WOOD,
      [Math.sin(a) * 0.55, 0.3, Math.cos(a) * 0.55],
      { base: upper, edge: 0.008, turn: [Math.cos(a) * 0.15, a, 0] }
    );
  }

  walls.add(tube(0.53, 0.53, 0.07, 9), WOOD, [0, 0, 0], { base: upper });

  // The roof is a witch's hat, band and all
  walls.add(tube(0.92, 0.98, 0.06, 18), ROOF, [0.03, 1.5, 0], {
    turn: [0.05, 0, -0.08],
  });
  walls.add(tube(0.55, 0.6, 0.15, 14), 0xd9_78_6a, [0.04, 1.6, 0], {
    turn: [0.05, 0, -0.08],
  });
  walls.add(
    crooked(new THREE.ConeGeometry(0.56, 1.35, 14, 9), 1.35),
    ROOF,
    [0.05, 2.3, 0],
    { turn: [0.05, 0, -0.08] }
  );
  walls.add(box(0.2, 0.17, 0.05), GLOW, [0.06, 1.6, 0.6], {});
  walls.add(box(0.1, 0.08, 0.06), ROOF, [0.06, 1.6, 0.605], { edge: 0 });

  // A chimney that has given up on standing straight
  for (let i = 0; i < 4; i += 1) {
    walls.add(
      box(0.2 - i * 0.012, 0.17, 0.2 - i * 0.012),
      i % 2 ? 0x74_80_68 : WALL,
      [-0.52 - i * 0.03, 1.55 + i * 0.165, -0.08],
      { edge: 0.014, turn: [0, i * 0.22, i % 2 ? 0.07 : -0.05] }
    );
  }

  // The door, its step, and a lantern beside it
  walls.add(box(0.27, 0.46, 0.08), WOOD, [0.12, 0.25, 0.49], {
    turn: [-0.08, 0.2, 0],
  });
  walls.add(tube(0.135, 0.135, 0.08, 12), WOOD, [0.12, 0.48, 0.47], {
    turn: [Math.PI / 2 - 0.08, 0, -0.2],
  });
  walls.add(ball(0.022, 6, 5), GLOW, [0.21, 0.26, 0.53], { edge: 0.008 });
  walls.add(box(0.4, 0.07, 0.22), 0xa8_b2_96, [0.14, 0.035, 0.62], {
    turn: [0, 0.2, 0],
  });
  kit.carve(walls.done(), [0, 0, 0], house);

  const panes = clay();

  for (const [x, y, z, turn, size] of [
    [-0.13, 1.16, 0.6, -0.2, 1],
    [0.3, 1.18, 0.55, 0.45, 1],
    [-0.27, 0.5, 0.41, -0.55, 0.75],
    [0.6, 1.14, 0.03, 1.5, 0.9],
    [-0.52, 1.16, 0.1, -1.4, 0.9],
  ] as const) {
    const base = stand([x, y, z], turn, size);

    kit
      .mesh(box(0.2, 0.26, 0.05), lit, [0, 0, 0], group(house))
      .applyMatrix4(base);
    panes.add(box(0.022, 0.26, 0.06), INK, [0, 0, 0.005], { base, edge: 0 });
    panes.add(box(0.2, 0.022, 0.06), INK, [0, 0, 0.005], { base, edge: 0 });

    for (const side of [-0.11, 0.11]) {
      panes.add(box(0.03, 0.3, 0.07), WOOD, [side, 0, 0], {
        base,
        edge: 0.008,
      });
    }

    for (const side of [-0.14, 0.14]) {
      panes.add(box(0.25, 0.03, 0.07), WOOD, [0, side, 0], {
        base,
        edge: 0.008,
      });
    }
  }

  kit.carve(panes.done(), [0, 0, 0], house);

  return lit;
};

const buildCauldron = (kit: Kit, land: THREE.Object3D) => {
  const place = group(land, [1, 0, 0.7]);
  const iron = clay();

  iron.add(ball(0.34, 16, 10), 0x46_56_4d, [0, 0.42, 0], {
    stretch: [1, 0.82, 1],
  });
  iron.add(
    new THREE.TorusGeometry(0.29, 0.045, 8, 20),
    0x5c_6e_62,
    [0, 0.64, 0],
    {
      turn: [Math.PI / 2, 0, 0],
    }
  );

  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.5;

    iron.add(
      cone(0.055, 0.22, 6),
      0x46_56_4d,
      [Math.sin(a) * 0.23, 0.1, Math.cos(a) * 0.23],
      { turn: [Math.PI, 0, 0] }
    );
    iron.add(
      tube(0.045, 0.05, 0.42, 6),
      WOOD,
      [Math.sin(a + 1) * 0.13, 0.05, Math.cos(a + 1) * 0.13],
      { turn: [Math.PI / 2, a + 1, 0] }
    );
  }

  for (const side of [-1, 1]) {
    iron.add(
      new THREE.TorusGeometry(0.075, 0.02, 6, 12),
      0x5c_6e_62,
      [side * 0.36, 0.5, 0],
      { edge: 0.012 }
    );
  }

  // The spoon left in it
  iron.add(tube(0.02, 0.024, 0.65, 6), 0xc7_9a_5b, [0.16, 0.85, -0.05], {
    turn: [0.15, 0, -0.45],
  });
  kit.carve(iron.done(), [0, 0, 0], place);
  kit.mesh(tube(0.28, 0.28, 0.03, 18), flat(LIME), [0, 0.645, 0], place);

  const flames = [0, 1, 2, 3].map((i) =>
    kit.mesh(
      cone(0.06, 0.2, 6),
      flat(i % 2 ? GLOW : 0xe8_8a_4a),
      [Math.sin(i * 1.7) * 0.12, 0.13, Math.cos(i * 1.7) * 0.12 + 0.06],
      place
    )
  );

  const bubbles = [0, 1, 2, 3, 4].map((i) =>
    kit.mesh(
      ball(0.055 + (i % 3) * 0.015, 8, 6),
      flat(LIME),
      [0, 0, 0],
      place,
      1.2
    )
  );

  return (awake: number, time: number) => {
    for (const [i, flame] of flames.entries()) {
      flame.scale.y = 1 + (kit.calm ? 0 : Math.sin(time * 9 + i * 2) * 0.25);
    }

    for (const [i, bubble] of bubbles.entries()) {
      const rise = (time * (0.35 + awake * 0.4) + i / 5) % 1;

      bubble.position.set(
        Math.sin(i * 2.4) * 0.16,
        0.65 + rise * (0.35 + awake * 0.6),
        Math.cos(i * 2.4) * 0.16
      );
      bubble.scale.setScalar(Math.max(0.001, Math.sin(rise * Math.PI)));
    }
  };
};

const buildCat = (kit: Kit, land: THREE.Object3D) => {
  const place = group(land, [0.42, 0, 1.45]);
  const stump = clay();
  const cat = clay();
  const fur = 0x3a_46_40;

  place.rotation.y = -0.25;
  stump.add(tube(0.17, 0.21, 0.2, 9), WOOD, [0, 0.1, 0]);
  stump.add(tube(0.14, 0.14, 0.012, 9), 0xc7_9a_5b, [0, 0.204, 0], { edge: 0 });
  kit.carve(stump.done(), [0, 0, 0], place);
  cat.add(ball(0.12, 12, 10), fur, [0, 0.32, 0], { stretch: [0.9, 1.15, 0.9] });
  cat.add(ball(0.095, 12, 10), fur, [0, 0.49, 0.04]);

  for (const side of [-1, 1]) {
    cat.add(cone(0.038, 0.09, 4), fur, [side * 0.055, 0.59, 0.03], {
      edge: 0.012,
      turn: [0, 0, side * -0.2],
    });
    cat.add(ball(0.035, 8, 6), fur, [side * 0.045, 0.225, 0.1], {
      edge: 0.012,
    });
  }

  kit.carve(cat.done(), [0, 0, 0], place);

  const eyes = [-1, 1].map((side) =>
    kit.mesh(ball(0.022, 8, 6), flat(LIME), [side * 0.038, 0.5, 0.125], place)
  );

  const tail = group(place, [0.06, 0.24, -0.08]);
  const tailClay = clay();

  tailClay.add(
    taper(
      [
        [0, 0, 0],
        [0.14, 0.02, -0.02],
        [0.2, 0.14, 0],
        [0.15, 0.27, 0.02],
      ],
      [0.03, 0.03, 0.027, 0.022]
    ),
    fur,
    [0, 0, 0],
    { edge: 0.012 }
  );
  kit.carve(tailClay.done(), [0, 0, 0], tail);

  return (time: number) => {
    tail.rotation.z = kit.calm ? 0 : Math.sin(time * 1.6) * 0.16;

    // It blinks now and then
    for (const eye of eyes) {
      eye.scale.y = time % 4.2 > 4.05 ? 0.1 : 1;
    }
  };
};

/** The book on its stand; it rises and opens as the island wakes. */
const buildBook = (kit: Kit, land: THREE.Object3D) => {
  const place = group(land, [-0.95, 0, 0.95]);
  const lectern = clay();

  place.rotation.y = 0.3;
  lectern.add(tube(0.17, 0.21, 0.08, 8), 0xa8_b2_96, [0, 0.04, 0]);
  lectern.add(tube(0.05, 0.07, 0.42, 8), WOOD, [0, 0.27, 0]);
  lectern.add(box(0.42, 0.04, 0.3), WOOD, [0, 0.5, 0], { turn: [0.5, 0, 0] });
  kit.carve(lectern.done(), [0, 0, 0], place);

  const book = group(place, [0, 0.6, 0.02]);

  const halves = [-1, 1].map((side) => {
    const hinge = group(book);
    const half = clay();

    half.add(box(0.26, 0.03, 0.34), 0xd9_78_6a, [side * 0.13, 0, 0], {
      edge: 0.012,
    });
    half.add(box(0.235, 0.04, 0.3), 0xff_f3_cf, [side * 0.12, 0.034, 0], {
      edge: 0,
    });

    for (let line = 0; line < 4; line += 1) {
      half.add(
        box(0.15, 0.004, 0.014),
        ROOF,
        [side * 0.125, 0.056, -0.09 + line * 0.058],
        { edge: 0 }
      );
    }

    kit.carve(half.done(), [0, 0, 0], hinge);

    return { hinge, side };
  });

  const sparks = Array.from({ length: 7 }, (_, i) =>
    kit.mesh(
      new THREE.OctahedronGeometry(0.035 + (i % 3) * 0.01),
      flat(i % 2 ? GLOW : LIME),
      [0, 0, 0],
      book
    )
  );

  return (awake: number, time: number) => {
    const bob = kit.calm ? 0 : Math.sin(time * 1.8) * 0.05 * awake;

    book.position.y = 0.58 + awake * 0.75 + bob;
    book.rotation.set(0.5 + awake * 0.3, 0, 0);
    book.scale.setScalar(1 + awake * 0.55);

    for (const { hinge, side } of halves) {
      hinge.rotation.z = side * (1.35 - awake * 1.1);
    }

    for (const [i, spark] of sparks.entries()) {
      const rise = (time * 0.4 + i / 7) % 1;

      spark.position.set(
        Math.sin(i * 2.4 + time * 0.5) * 0.2,
        0.08 + rise * 0.6,
        Math.cos(i * 1.7) * 0.1
      );
      spark.scale.setScalar(Math.max(0.001, awake * Math.sin(rise * Math.PI)));
      spark.rotation.y = time * 2;
    }
  };
};

export const shadows = (kit: Kit, land: THREE.Group): Update => {
  const { carve, cloud, mesh } = kit;

  // The full moon hides under the island until the clouds part for it.
  const moon = mesh(
    ball(0.85, 24, 16),
    flat(0xff_f3_cf),
    [0, -1.6, -1.8],
    land
  );

  mesh(ball(0.13, 8, 6), flat(0xe8_e1_bd), [-0.3, 0.2, 0.75], moon);
  mesh(ball(0.1, 8, 6), flat(0xe8_e1_bd), [0.38, -0.15, 0.72], moon);
  mesh(ball(0.07, 8, 6), flat(0xe8_e1_bd), [0.25, 0.4, 0.68], moon);

  const lit = buildHouse(kit, land);
  const boil = buildCauldron(kit, land);
  const watch = buildCat(kit, land);
  const read = buildBook(kit, land);
  const garden = clay();

  // A tree with no leaves, and pumpkins by the door
  garden.add(
    taper(
      [
        [-1.6, -0.05, -0.55],
        [-1.55, 0.45, -0.55],
        [-1.68, 0.9, -0.5],
        [-1.5, 1.35, -0.5],
        [-1.62, 1.65, -0.45],
      ],
      [0.15, 0.1, 0.08, 0.05, 0.015]
    ),
    WOOD,
    [0, 0, 0]
  );

  for (const [from, middle, tip] of [
    [
      [-1.62, 0.75, -0.52],
      [-1.9, 1, -0.5],
      [-1.95, 1.3, -0.45],
    ],
    [
      [-1.6, 1.05, -0.5],
      [-1.32, 1.22, -0.45],
      [-1.2, 1.5, -0.45],
    ],
    [
      [-1.57, 0.55, -0.55],
      [-1.3, 0.72, -0.4],
      [-1.22, 0.9, -0.35],
    ],
  ] as const) {
    garden.add(
      taper([from, middle, tip], [0.05, 0.035, 0.01]),
      WOOD,
      [0, 0, 0],
      {
        edge: 0.014,
      }
    );
  }

  for (const [x, z, size] of [
    [0.38, 0.35, 1],
    [0.6, 0.22, 0.7],
    [-1.55, 0.35, 0.9],
  ] as const) {
    const base = stand([x, 0, z], x, size);

    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;

      garden.add(
        ball(0.09, 8, 6),
        i % 2 ? 0xe8_9a_4a : 0xd9_85_3f,
        [Math.sin(a) * 0.065, 0.09, Math.cos(a) * 0.065],
        { base, edge: 0.014 }
      );
    }

    garden.add(tube(0.014, 0.022, 0.08, 5), 0x5c_8f_48, [0, 0.2, 0], {
      base,
      edge: 0.01,
    });
  }

  // Her broom, against the wall
  garden.add(tube(0.018, 0.018, 0.95, 6), 0xc7_9a_5b, [0.33, 0.58, 0.02], {
    edge: 0.012,
    turn: [-0.2, 0, 0.18],
  });
  garden.add(cone(0.1, 0.28, 8), GLOW, [0.43, 0.13, 0.11], {
    turn: [-0.2, 0, 0.18],
  });
  carve(garden.done(), [0, 0, 0], land);

  const mists = [0, 1, 2, 3, 4, 5].map((i) => {
    const wisp = mesh(
      ball(0.35, 10, 6),
      flat(0xf7_f8_de, { depthWrite: false, opacity: 0.4, transparent: true }),
      [Math.cos(i) * 1.6, 0.06, Math.sin(i * 1.7) * 1.4],
      land
    );

    wisp.scale.y = 0.22;

    return wisp;
  });

  const smoke = [0, 1, 2].map(() =>
    mesh(
      ball(0.11, 10, 8),
      flat(0xf7_f8_de, { depthWrite: false, opacity: 0.7, transparent: true }),
      [0, 0, 0],
      land
    )
  );

  const left = cloud(land, [-0.75, 3.15, -1.3], 0.8, 0xd4_dd_9c);
  const right = cloud(land, [0.75, 3.3, -1.4], 0.75, 0xd4_dd_9c);

  // Turned a little, so they still look like clouds from the side
  left.rotation.y = 0.7;
  right.rotation.y = -0.7;

  const dim = new THREE.Color(0xe8_b8_4a);
  const bright = new THREE.Color(0xff_ea_9a);

  return (awake, time) => {
    moon.position.y = -1.6 + awake * 4.2;
    moon.visible = awake > 0.02;
    left.position.x = -0.75 - awake * 1.5;
    right.position.x = 0.75 + awake * 1.5;
    lit.color.copy(dim).lerp(bright, awake);
    boil(awake, time);
    watch(time);
    read(awake, time);

    for (const [i, puff] of smoke.entries()) {
      const rise = (time * 0.22 + i / 3) % 1;

      puff.position.set(-0.97 - rise * 0.3, 2.15 + rise * 0.75, -0.58);
      puff.scale.setScalar(Math.max(0.001, Math.sin(rise * Math.PI) * 1.1));
    }

    for (const [i, wisp] of mists.entries()) {
      wisp.position.x += Math.sin(time * 0.5 + i) * 0.002;
    }
  };
};
