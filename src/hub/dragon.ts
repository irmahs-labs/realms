import * as THREE from "three";

import type { Kit, Triple } from "./kit";
import { INK, clay, taper } from "./kit";

/**
 * The Court of Draconia's dragon, coiled around its mountain. It sleeps with
 * its chin on its tail; when the island wakes it lifts its head, opens its
 * eyes and spreads its wings.
 *
 * Its body is one long tube bent along a spine, bent again every frame as it
 * goes from one pose to the other.
 */
const SCALES = 0xf2_c4_5a;
const BELLY = 0xff_f3_cf;
const WING = 0xd9_78_6a;
const HORN = 0xff_fd_f0;

const RINGS = 84;
const AROUND = 10;
const SPIKES = 26;

interface Joint {
  /** Around the mountain in degrees (0 faces the visitor), distance, height. */
  asleep: Triple;
  awake?: Triple;
  thick: number;
  /** Which way its back points once awake, when it isn't up and out. */
  back?: Triple;
}

// From the tip of the tail to the back of the head.
const SPINE: readonly Joint[] = [
  { asleep: [-88, 1.72, 0.1], thick: 0.015 },
  { asleep: [-55, 1.66, 0.09], thick: 0.055 },
  { asleep: [-15, 1.52, 0.12], thick: 0.1 },
  { asleep: [30, 1.42, 0.18], thick: 0.145 },
  { asleep: [80, 1.3, 0.34], thick: 0.19 },
  { asleep: [130, 1.17, 0.54], thick: 0.215 },
  { asleep: [180, 1.06, 0.73], thick: 0.225 },
  { asleep: [230, 0.97, 0.91], thick: 0.235 },
  { asleep: [280, 0.9, 1.06], thick: 0.24 },
  { asleep: [325, 0.85, 1.14], thick: 0.235 },
  { asleep: [362, 0.86, 1.16], awake: [362, 0.86, 1.2], thick: 0.21 },
  {
    asleep: [388, 1.02, 1.04],
    awake: [391, 0.95, 1.38],
    back: [-0.7, 0.7, 0],
    thick: 0.165,
  },
  {
    asleep: [399, 1.28, 0.8],
    awake: [398, 1, 1.72],
    back: [-0.45, 0.3, -0.8],
    thick: 0.14,
  },
  {
    asleep: [398, 1.55, 0.62],
    awake: [391, 1.2, 1.94],
    back: [0, 1, -0.35],
    thick: 0.13,
  },
];

const around = ([degrees, distance, height]: Triple) => {
  const a = (degrees / 180) * Math.PI;

  return new THREE.Vector3(
    Math.sin(a) * distance,
    height,
    Math.cos(a) * distance
  );
};

const JOINTS = SPINE.map(({ asleep, awake, back, thick }) => {
  const from = around(asleep);

  const up = new THREE.Vector3(from.x, 0, from.z)
    .normalize()
    .multiplyScalar(0.55)
    .add(new THREE.Vector3(0, 1, 0))
    .normalize();

  return {
    from,
    fromBack: up,
    thick,
    to: around(awake ?? asleep),
    toBack: back ? new THREE.Vector3(...back).normalize() : up,
  };
});

const line = (points: THREE.Vector3[], thick: number, closed = false) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, closed, "catmullrom", closed ? 0 : 0.5),
    closed ? points.length * 2 : 10,
    thick,
    6,
    closed
  );

const flatPoint = (x: number, y: number) => new THREE.Vector3(x, y, 0);

const ball = (r: number) => new THREE.SphereGeometry(r, 16, 12);

/** One wing in its own plane, spread to the right of the shoulder. */
const wing = ({ mesh, ramp }: Kit, parent: THREE.Object3D) => {
  const membrane = new THREE.Shape();

  membrane.moveTo(0, 0);
  membrane.quadraticCurveTo(0.1, 0.55, 0.42, 0.86);
  membrane.quadraticCurveTo(0.95, 1.02, 1.42, 0.78);
  membrane.quadraticCurveTo(1.1, 0.68, 1.12, 0.38);
  membrane.quadraticCurveTo(0.86, 0.42, 0.74, 0.1);
  membrane.quadraticCurveTo(0.5, 0.22, 0.34, -0.06);
  membrane.quadraticCurveTo(0.2, 0.06, 0, 0);

  mesh(
    new THREE.ShapeGeometry(membrane, 8),
    new THREE.MeshToonMaterial({
      color: WING,
      gradientMap: ramp,
      side: THREE.DoubleSide,
    }),
    [0, 0, 0],
    parent
  );

  const edge = membrane
    .getPoints(8)
    .slice(0, -1)
    .map(({ x, y }) => flatPoint(x, y));

  mesh(
    line(edge, 0.018, true),
    new THREE.MeshBasicMaterial({ color: INK }),
    [0, 0, 0],
    parent
  );

  // The arm, then the fingers that hold the wing open
  mesh(
    line([flatPoint(0, 0), flatPoint(0.14, 0.5), flatPoint(0.42, 0.86)], 0.045),
    SCALES,
    [0, 0, 0.01],
    parent
  );

  for (const [x, y] of [
    [1.42, 0.78],
    [1.12, 0.38],
    [0.74, 0.1],
  ] as const) {
    mesh(
      line(
        [
          flatPoint(0.42, 0.86),
          flatPoint((x + 0.42) / 2 + 0.05, (y + 0.86) / 2 + 0.06),
          flatPoint(x, y),
        ],
        0.024
      ),
      SCALES,
      [0, 0, 0.01],
      parent
    );
  }

  mesh(
    new THREE.ConeGeometry(0.045, 0.18, 6),
    HORN,
    [0.42, 0.95, 0.01],
    parent,
    1.15
  );
};

const buildHead = ({ mesh }: Kit, parent: THREE.Object3D) => {
  const head = new THREE.Group();

  parent.add(head);
  mesh(ball(0.23), SCALES, [0, 0.03, 0.08], head, 1.09).scale.set(
    1,
    0.88,
    1.05
  );
  mesh(ball(0.16), SCALES, [0, -0.03, 0.31], head, 1.12).scale.set(
    1.02,
    0.72,
    1.2
  );
  mesh(ball(0.145), BELLY, [0, -0.095, 0.27], head, 1.1).scale.set(1, 0.5, 1.3);

  const eyes = [-1, 1].map((side) => {
    mesh(ball(0.022), INK, [side * 0.065, 0.045, 0.47], head);

    const horn = mesh(
      new THREE.ConeGeometry(0.06, 0.36, 7),
      HORN,
      [side * 0.13, 0.27, -0.07],
      head,
      1.14
    );

    horn.rotation.set(-0.65, 0, side * -0.3);

    const ear = mesh(
      new THREE.ConeGeometry(0.075, 0.26, 5),
      WING,
      [side * 0.27, 0.06, -0.04],
      head,
      1.14
    );

    ear.rotation.set(-0.5, 0, side * -1.25);
    ear.scale.z = 0.4;

    // An eye is a dark ball with a glint, squeezed to a line while it sleeps
    const eye = new THREE.Group();

    eye.position.set(side * 0.155, 0.075, 0.24);
    head.add(eye);
    mesh(
      ball(0.062),
      new THREE.MeshBasicMaterial({ color: INK }),
      [0, 0, 0],
      eye
    );
    mesh(
      ball(0.02),
      new THREE.MeshBasicMaterial({ color: HORN }),
      [side * 0.012 + 0.012, 0.026, 0.05],
      eye
    );

    return eye;
  });

  return { eyes, head };
};

/** Lays the body's tube along the spine, `extra` thicker for its outline. */
const makeSkin = (extra: number) => {
  const geometry = new THREE.BufferGeometry();
  const count = (RINGS + 1) * AROUND;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const normals = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const colours: number[] = [];
  const faces: number[] = [];
  const scales = new THREE.Color(SCALES);
  const belly = new THREE.Color(BELLY);

  for (let ring = 0; ring <= RINGS; ring += 1) {
    for (let i = 0; i < AROUND; i += 1) {
      // Around the tube, 0 is its back and the half turn is its belly
      const under = Math.abs(i - AROUND / 2) <= 2;
      const { r, g, b } = under ? belly : scales;

      colours.push(r, g, b);

      if (ring < RINGS) {
        const next = (i + 1) % AROUND;
        const a = ring * AROUND + i;
        const b2 = ring * AROUND + next;

        faces.push(a, b2, a + AROUND, b2, b2 + AROUND, a + AROUND);
      }
    }
  }

  geometry.setAttribute("position", positions);
  geometry.setAttribute("normal", normals);
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(faces);

  return { extra, geometry, normals, positions };
};

/** Builds the dragon around the middle of `parent`; call it back every frame. */
export const createDragon = (
  kit: Kit,
  parent: THREE.Object3D,
  calm: boolean
) => {
  const { mesh, outline, ramp } = kit;
  const skin = makeSkin(0);
  const edge = makeSkin(0.028);

  const body = mesh(
    skin.geometry,
    new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true }),
    [0, 0, 0],
    parent
  );

  const bodyEdge = mesh(edge.geometry, outline, [0, 0, 0], parent);

  // Its shape changes every frame, so its first bounds would be wrong
  body.frustumCulled = false;
  bodyEdge.frustumCulled = false;

  const spikes = Array.from({ length: SPIKES }, () =>
    mesh(new THREE.ConeGeometry(0.06, 0.17, 5), WING, [0, 0, 0], parent, 1.16)
  );

  const tail = mesh(
    new THREE.ConeGeometry(0.13, 0.3, 4),
    WING,
    [0, 0, 0],
    parent,
    1.12
  );

  // Back legs on the ground, front claws holding on to the rock
  const claw = (at: Triple, size: number) => {
    const paw = new THREE.Group();

    paw.position.copy(around(at));
    paw.rotation.y = (at[0] / 180) * Math.PI;
    paw.scale.setScalar(size);
    parent.add(paw);
    mesh(new THREE.SphereGeometry(0.13, 12, 8), SCALES, [0, 0, 0], paw, 1.12);

    for (const x of [-0.08, 0, 0.08]) {
      const nail = mesh(
        new THREE.ConeGeometry(0.03, 0.1, 5),
        HORN,
        [x, -0.07, 0.1],
        paw,
        1.2
      );

      nail.rotation.x = 2.4;
    }
  };

  // Its front legs reach down from its chest to the rock
  const legs = clay();

  for (const [chest, paw] of [
    [-24, -30],
    [10, 16],
  ] as const) {
    const joints: Triple[] = [
      [chest, 0.9, 1.14],
      [chest, 1.13, 0.98],
      [paw, 1.16, 0.76],
      [paw, 1.1, 0.6],
    ];

    legs.add(
      taper(
        joints.map((joint) => around(joint).toArray()),
        [0.15, 0.14, 0.095, 0.08]
      ),
      SCALES,
      [0, 0, 0]
    );
    claw([paw, 1.13, 0.56], 0.85);
  }

  kit.carve(legs.done(), [0, 0, 0], parent);
  claw([68, 1.56, 0.12], 1.1);

  const thigh = mesh(
    new THREE.SphereGeometry(0.25, 14, 10),
    SCALES,
    [0, 0, 0],
    parent,
    1.08
  );

  thigh.position.copy(around([76, 1.42, 0.32]));
  thigh.scale.set(0.8, 1, 1.05);

  const shoulders = [-1, 1].map((side) => {
    const shoulder = new THREE.Group();

    shoulder.position.set(side * 0.14 - 0.04, 1.3, 0.78);
    parent.add(shoulder);
    wing(kit, shoulder);

    return { shoulder, side };
  });

  const { eyes, head } = buildHead(kit, parent);
  const points = JOINTS.map(() => new THREE.Vector3());
  const curve = new THREE.CatmullRomCurve3(points);
  const up = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const back = new THREE.Vector3();
  const across = new THREE.Vector3();
  const out = new THREE.Vector3();

  /** Where the spine is at `along` (0 tail, 1 head), and its thickness. */
  const follow = (along: number, awake: number) => {
    const place = along * (JOINTS.length - 1);
    const index = Math.min(JOINTS.length - 2, Math.floor(place));
    const between = place - index;
    const a = JOINTS[index];
    const b = JOINTS[index + 1];

    curve.getPoint(along, at);
    curve.getTangent(along, ahead);

    if (!a || !b) {
      return 0;
    }

    back.copy(a.fromBack).lerp(a.toBack, awake);
    out.copy(b.fromBack).lerp(b.toBack, awake);
    back.lerp(out, between);
    across.crossVectors(ahead, back).normalize();
    back.crossVectors(across, ahead).normalize();

    return a.thick + (b.thick - a.thick) * between;
  };

  const bend = (awake: number, breath: number) => {
    for (let ring = 0; ring <= RINGS; ring += 1) {
      const along = ring / RINGS;

      // Its chest, two thirds of the way up, is what breathes
      const chest = Math.max(0, 1 - Math.abs(along - 0.68) * 4);
      const thick = follow(along, awake) * (1 + breath * chest * 0.07);

      for (let i = 0; i < AROUND; i += 1) {
        const a = (i / AROUND) * Math.PI * 2;
        const index = ring * AROUND + i;

        out
          .copy(back)
          .multiplyScalar(Math.cos(a))
          .addScaledVector(across, Math.sin(a));

        for (const { extra, normals, positions } of [skin, edge]) {
          const r = thick + extra;

          positions.setXYZ(
            index,
            at.x + out.x * r,
            at.y + out.y * r,
            at.z + out.z * r
          );
          normals.setXYZ(index, out.x, out.y, out.z);
        }
      }
    }

    for (const { normals, positions } of [skin, edge]) {
      positions.needsUpdate = true;
      normals.needsUpdate = true;
    }

    for (const [i, spike] of spikes.entries()) {
      const thick = follow(0.06 + (i / SPIKES) * 0.92, awake);

      spike.position.copy(at).addScaledVector(back, thick + 0.04);
      spike.quaternion.setFromUnitVectors(up, back);
      spike.scale.setScalar(0.45 + thick * 2.6);
    }

    follow(0, awake);
    tail.position.copy(at);
    tail.quaternion.setFromUnitVectors(up, ahead.negate());
  };

  return (awake: number, time: number) => {
    const breath = calm ? 0 : Math.sin(time * 1.5);
    const sway = calm ? 0 : Math.sin(time * 1.1) * awake;

    for (const [i, { from, to }] of JOINTS.entries()) {
      const free = Math.max(0, i - (JOINTS.length - 4)) / 3;

      points[i]
        ?.copy(from)
        .lerp(to, awake)
        .add(
          out.set(
            sway * 0.06 * free,
            breath * 0.012 * (free + (i > 6 ? 1 : 0)),
            0
          )
        );
    }

    bend(awake, breath);

    const neck = points.at(-1);

    if (neck) {
      head.position.copy(neck);
    }

    head.rotation.set(
      0.2 - awake * 0.08,
      0.45 - awake * 0.85 + sway * 0.12,
      (1 - awake) * -0.08
    );

    for (const eye of eyes) {
      eye.scale.y = 0.16 + 0.84 * awake;
    }

    for (const { shoulder, side } of shoulders) {
      const beat = calm ? 0 : Math.sin(time * 2.6) * awake * 0.16;
      const spread = 0.42 + awake * 0.53;

      // Folded, a wing hangs down the flank; spread, it opens behind the head
      shoulder.scale.set(side * spread, 0.55 + awake * 0.4, 1);
      shoulder.rotation.set(
        -0.1,
        side * (0.75 - awake * 0.5 + beat),
        side * (-0.95 + awake * 0.95 + beat * 0.4)
      );
    }
  };
};
