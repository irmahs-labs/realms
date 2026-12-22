import * as THREE from "three";

import type { Clay, Kit, Update } from "../kit";
import {
  INK,
  ball,
  box,
  canvasTexture,
  clay,
  cone,
  flat,
  group,
  stand,
  taper,
} from "../kit";
import { crag, rockArch } from "../terrain";

/**
 * The Cove of Meridia: cliffs reaching round a lagoon that spills over the
 * island's edge, a sea cave at the back, and a giant clam in its mouth. When
 * it wakes the clam opens on its pearl, a rainbow comes out and a fish jumps.
 */
const WATER = 0x9c_cb_e6;
const SHALLOW = 0xc9_e6_f0;
const SAND = 0xf7_e2_a0;
const CORAL = 0xd9_78_6a;
const CREAM = 0xff_f3_cf;
const LEAF = 0x5c_8f_48;

/** A pool with a wavering shore. */
const pool = (wide: number, deep: number) => {
  const shore = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const r = 1 + Math.sin(a * 3 + 1) * 0.06 + Math.sin(a * 5) * 0.035;

    return new THREE.Vector2(Math.cos(a) * r * wide, Math.sin(a) * r * deep);
  });

  return new THREE.ShapeGeometry(new THREE.Shape(shore)).rotateX(-Math.PI / 2);
};

const CLAM = 0.66;

/**
 * One shell of the clam, domed upwards and fluted, its hinge at the origin
 * and its lip towards the visitor. `inside` gives its lining instead.
 */
const valve = (inside: boolean) => {
  const across = 56;
  const deep = 12;
  const places: number[] = [];
  const faces: number[] = [];

  for (let i = 0; i <= across; i += 1) {
    const u = (i / across) * 2 - 1;
    const a = u * 1.42;
    const flute = Math.cos(u * Math.PI * 7);

    for (let k = 0; k <= deep; k += 1) {
      const v = k / deep;
      const r = CLAM * v * (1.22 - 0.27 * u * u + 0.045 * flute * v);
      const dome = Math.sin(Math.PI * Math.min(1, 0.08 + v * 0.88));

      places.push(
        Math.sin(a) * r,
        0.27 * dome * Math.cos(a * 0.85) +
          0.035 * flute * v -
          (inside ? 0.025 : 0),
        Math.cos(a) * r
      );

      if (i < across && k < deep) {
        const here = i * (deep + 1) + k;
        const next = here + deep + 1;

        if (inside) {
          faces.push(here, next, here + 1, next, next + 1, here + 1);
        } else {
          faces.push(here, here + 1, next, next, here + 1, next + 1);
        }
      }
    }
  }

  const shell = new THREE.BufferGeometry();

  shell.setAttribute("position", new THREE.Float32BufferAttribute(places, 3));
  shell.setIndex(faces);
  shell.computeVertexNormals();

  return shell;
};

/** The giant clam: shut while the island sleeps, open on its pearl awake. */
const buildClam = (kit: Kit, land: THREE.Object3D) => {
  const clam = group(land, [0.08, 0.34, -0.1]);

  clam.scale.setScalar(1.36);
  const half = clay();

  half.add(valve(false), 0xc6_a6_dc, [0, 0, 0], { edge: 0.022 });
  half.add(valve(true), 0xff_e2_dc, [0, 0, 0], { edge: 0 });

  const pressed = half.done();
  const top = group(clam);
  const bottom = group(clam);

  kit.carve(pressed, [0, 0, 0], top);
  kit.carve(pressed, [0, 0, 0], bottom);
  bottom.rotation.set(0.1, 0, Math.PI);

  // The soft bed the pearl lies on
  const cushion = clay();

  cushion.add(ball(1, 20, 12), 0xf7_cf_cb, [0, -0.09, 0.36], {
    edge: 0,
    stretch: [0.36, 0.1, 0.26],
  });

  const bed = kit.carve(cushion.done(), [0, 0, 0], clam);

  const pearl = group(clam, [0, 0.15, 0.42]);

  kit.mesh(ball(0.18, 24, 18), 0xff_fd_f6, [0, 0, 0], pearl, 1.1);
  kit.mesh(ball(0.045, 10, 8), flat(0xff_ff_ff), [-0.07, 0.08, 0.13], pearl);

  // Its own shell would keep the pearl in the dark
  clam.traverse((part) => {
    part.receiveShadow = false;
  });

  const glow = flat(0xff_f3_b8, {
    depthWrite: false,
    opacity: 0,
    transparent: true,
  });

  const halo = kit.mesh(ball(0.3, 24, 16), glow, [0, 0.15, 0.42], clam);

  const sparks = Array.from({ length: 8 }, (_, i) =>
    kit.mesh(
      new THREE.OctahedronGeometry(0.03 + (i % 3) * 0.01),
      flat(i % 2 ? 0xff_f0_9a : 0xff_fd_f0),
      [0, 0, 0],
      clam
    )
  );

  return (awake: number, time: number) => {
    const breath = kit.calm ? 0 : Math.sin(time * 1.3) * 0.03;

    top.rotation.x = 0.13 - awake * 1.33 - breath * awake;
    // Shut in, out of sight, while the island sleeps
    pearl.visible = awake > 0.05;
    bed.visible = pearl.visible;
    pearl.position.y = 0.04 + awake * 0.15;
    pearl.scale.setScalar(0.6 + awake * 0.4);
    halo.position.y = pearl.position.y;
    halo.scale.setScalar(1 + breath * 2);
    glow.opacity = awake * 0.38;

    for (const [i, spark] of sparks.entries()) {
      const rise = (time * 0.35 + i / 8) % 1;
      const a = i * 2.4;

      spark.position.set(
        Math.sin(a) * (0.25 + rise * 0.3),
        0.15 + rise * 0.75,
        0.45 + Math.cos(a) * 0.2
      );
      spark.scale.setScalar(Math.max(0.001, awake * Math.sin(rise * Math.PI)));
      spark.rotation.y = time * 2;
    }
  };
};

const palmTree = (piece: Clay, x: number, z: number) => {
  piece.add(
    taper(
      [
        [x, 0, z],
        [x + 0.08, 0.6, z],
        [x + 0.02, 1.2, z],
        [x - 0.18, 1.72, z],
      ],
      [0.11, 0.08, 0.065, 0.055]
    ),
    WOOD,
    [0, 0, 0]
  );

  const top = [x - 0.18, 1.74, z] as const;

  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const base = stand(top, a);

    piece.add(
      taper(
        [
          [0, 0, 0],
          [0.25, 0.16, 0],
          [0.52, 0.08, 0],
          [0.72, -0.18, 0],
        ],
        [0.05, 0.12, 0.09, 0.01],
        6
      ),
      i % 2 ? LEAF : 0x74_a8_55,
      [0, 0, 0],
      { base, stretch: [1, 1, 0.9] }
    );
  }

  for (const [dx, dz] of [
    [0.07, 0.07],
    [-0.07, 0.06],
    [0.01, -0.08],
  ] as const) {
    piece.add(ball(0.065, 8, 6), 0x8a_5f_3a, [
      top[0] + dx,
      top[1] - 0.06,
      top[2] + dz,
    ]);
  }
};

const WOOD = 0xa8_7d_4c;

const branchCoral = (piece: Clay, x: number, z: number, color: number) => {
  for (const [lean, tall] of [
    [-0.5, 0.26],
    [0, 0.36],
    [0.45, 0.28],
  ] as const) {
    piece.add(
      taper(
        [
          [x, 0, z],
          [x + lean * 0.16, tall * 0.5, z],
          [x + lean * 0.26, tall, z],
        ],
        [0.045, 0.035, 0.035]
      ),
      color,
      [0, 0, 0],
      { edge: 0.013 }
    );
    piece.add(ball(0.045, 8, 6), color, [x + lean * 0.26, tall, z], {
      edge: 0.012,
    });
  }
};

export const meridia = (kit: Kit, land: THREE.Group): Update => {
  const { calm, carve, mesh, ramp } = kit;
  const rainbow = group(land, [0, 0.1, -1.1]);

  for (const [i, color] of [
    CORAL,
    0xf2_d2_7a,
    0xff_d9_68,
    0xaf_c5_84,
    0x4a_7f_c0,
  ].entries()) {
    mesh(
      new THREE.TorusGeometry(2.6 - i * 0.14, 0.07, 6, 48, Math.PI),
      flat(color),
      [0, 0, 0],
      rainbow
    );
  }

  rainbow.scale.setScalar(0.001);

  // The lagoon: pale sand, shallows, then the deep
  mesh(pool(1.42, 1.2), SAND, [0.05, 0.012, 0.35], land);
  mesh(pool(1.3, 1.08), SHALLOW, [0.05, 0.024, 0.35], land);
  mesh(pool(1.05, 0.84), WATER, [0.05, 0.036, 0.3], land);

  // It runs out between two rocks and over the edge
  mesh(box(0.55, 0.05, 1.25), SHALLOW, [0.35, 0.045, 1.86], land);

  const { texture: falling } = canvasTexture(32, 64, (pen) => {
    pen.fillStyle = "#c2d8f5";
    pen.fillRect(0, 0, 32, 64);
    pen.fillStyle = "#ffffff";

    for (let i = 0; i < 6; i += 1) {
      pen.fillRect(3 + i * 5, (i * 23) % 64, 2, 18);
    }
  });

  falling.wrapS = THREE.RepeatWrapping;
  falling.wrapT = THREE.RepeatWrapping;
  falling.repeat.set(1, 3);
  mesh(
    new THREE.PlaneGeometry(0.55, 3.4),
    flat(0xff_ff_ff, {
      map: falling,
      opacity: 0.92,
      side: THREE.DoubleSide,
      transparent: true,
    }),
    [0.35, -1.63, 2.49],
    land
  );

  const splash = [0, 1, 2, 3].map((i) =>
    mesh(ball(0.12, 8, 6), 0xff_fd_f0, [0.2 + i * 0.1, -3.35, 2.52], land)
  );

  // The sea cave at the back of the cove, dark inside
  const cave = group(land, [0.05, 0, -0.62]);

  carve(
    rockArch({
      grass: 0xb9_cc_80,
      radius: 1.16,
      rock: 0x8f_9a_7c,
      seed: 52,
      tall: 1.2,
      thick: 0.36,
    }),
    [0, 0, 0],
    cave
  );

  const hollow = flat(0x35_4d_4c);

  mesh(
    new THREE.CircleGeometry(1.25, 28, 0, Math.PI),
    hollow,
    [0, 0, -0.12],
    cave
  );

  // Cliffs reach round both sides like arms
  for (const [i, [x, z, radius, height]] of (
    [
      [-1.72, 0.3, 0.3, 0.5],
      [-1.62, -0.25, 0.4, 0.95],
      [-1.2, -0.85, 0.55, 1.45],
      [-0.55, -1.4, 0.6, 1.75],
      [0.4, -1.5, 0.6, 1.6],
      [1.1, -1.05, 0.55, 1.5],
      [1.6, -0.5, 0.4, 0.9],
    ] as const
  ).entries()) {
    carve(
      crag({
        height,
        radius,
        rock: i % 2 ? 0x9a_a5_84 : 0x86_93_72,
        seed: 40 + i,
        sides: 9,
        snow: 0xb9_cc_80,
      }),
      [x, 0, z],
      land
    );
  }

  // The clam's rock, and stones by the outlet
  for (const [x, z, radius, height] of [
    [0.08, 0.35, 0.78, 0.22],
    [0.75, 1.5, 0.16, 0.2],
    [-0.05, 1.55, 0.14, 0.17],
  ] as const) {
    carve(
      crag({
        height,
        radius,
        rock: 0xb8_b0_94,
        seed: 60 + x * 10,
        sides: 8,
      }),
      [x, 0, z],
      land
    );
  }

  const shore = clay();

  palmTree(shore, 1.72, 0.05);
  branchCoral(shore, -1.12, 0.75, CORAL);
  branchCoral(shore, 1.22, 0.62, 0xf0_a8_9c);

  // Shells and a starfish on the sand
  for (const [x, z, turn] of [
    [1.05, 1.55, 0.4],
    [-1.72, 0.2, -0.5],
  ] as const) {
    const base = stand([x, 0.07, z], turn);

    for (let i = -2; i <= 2; i += 1) {
      shore.add(
        ball(1, 8, 6),
        i % 2 ? 0xf0_a8_9c : CREAM,
        [i * 0.045, 0.03 - Math.abs(i) * 0.012, 0],
        {
          base,
          edge: 0.011,
          stretch: [0.032, 0.095, 0.03],
          turn: [-0.4, 0, i * -0.32],
        }
      );
    }
  }

  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;

    shore.add(
      cone(0.045, 0.14, 5),
      CORAL,
      [-0.45 + Math.sin(a) * 0.07, 0.035, 1.72 + Math.cos(a) * 0.07],
      { edge: 0.011, stretch: [1, 1, 0.6], turn: [Math.PI / 2, 0, -a] }
    );
  }

  carve(shore.done(), [0, 0, 0], land);

  const openClam = buildClam(kit, land);

  // Rings on the water around the clam's rock
  const rippleLook = new THREE.MeshToonMaterial({
    color: 0xff_fd_f0,
    gradientMap: ramp,
    opacity: 0.8,
    transparent: true,
  });

  const ripples = (
    [
      [0.08, 0.34],
      [-0.62, 0.85],
      [0.85, 0.75],
    ] as const
  ).map(([x, z], i) => {
    const ring = mesh(
      new THREE.TorusGeometry([0.88, 0.14, 0.1][i], 0.012, 4, 32),
      rippleLook,
      [x, 0.045, z],
      land
    );

    ring.castShadow = false;
    ring.rotation.x = Math.PI / 2;

    return ring;
  });

  const fish = group(land);
  const fishClay = clay();

  fishClay.add(ball(1, 10, 8), 0xff_d9_68, [0, 0, 0], {
    edge: 0.013,
    stretch: [0.13, 0.075, 0.05],
  });
  fishClay.add(cone(0.07, 0.11, 4), CORAL, [-0.16, 0, 0], {
    edge: 0.012,
    stretch: [1, 1, 0.4],
    turn: [0, 0, -Math.PI / 2],
  });
  fishClay.add(ball(0.015, 6, 5), INK, [0.08, 0.02, 0.045], { edge: 0 });
  carve(fishClay.done(), [0, 0, 0], fish);

  // The pearl lights the cave a little
  const dark = new THREE.Color(0x35_4d_4c);
  const bright = new THREE.Color(0x5f_8f_8a);

  return (awake, time, delta) => {
    falling.offset.y += delta * (calm ? 0.2 : 1.3);
    rainbow.scale.setScalar(Math.max(0.001, awake));

    for (const [i, drop] of splash.entries()) {
      drop.scale.setScalar(0.8 + Math.sin(time * 6 + i * 1.7) * 0.3);
    }

    openClam(awake, time);
    hollow.color.copy(dark).lerp(bright, awake);

    for (const [i, ripple] of ripples.entries()) {
      ripple.scale.setScalar(1 + (calm ? 0 : Math.sin(time * 1.6 + i) * 0.08));
    }

    // Every few seconds a fish leaps across the lagoon
    const leap = (time % 2.6) / 1.1;

    fish.visible = awake > 0.4 && leap < 1 && !calm;
    fish.position.set(
      0.55 + leap * 0.6,
      Math.sin(leap * Math.PI) * 0.62,
      0.95 - leap * 0.2
    );
    fish.rotation.z = Math.cos(leap * Math.PI) * 1.1;
  };
};
