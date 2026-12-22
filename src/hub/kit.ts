import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { Sculpture } from "./terrain";

/** What the hub's islands are made with: shapes, clay and the sky's own brushes. */
export const INK = 0x2f_3b_34;

export type Triple = readonly [number, number, number];

/** Called every frame: how awake the island is (0 to 1), the time, the frame's length. */
export type Update = (awake: number, time: number, delta: number) => void;

/** What the sky lends each island to build itself with. */
export interface Kit {
  /** For a visitor who asked for less motion. */
  calm: boolean;
  outline: THREE.Material;
  ramp: THREE.Texture;
  toon: (color: number) => THREE.MeshToonMaterial;
  mesh: (
    geometry: THREE.BufferGeometry,
    look: number | THREE.Material,
    at: Triple,
    parent: THREE.Object3D,
    rim?: number
  ) => THREE.Mesh;
  /** A sculpted or assembled piece with its outline. */
  carve: (
    piece: Sculpture,
    at: Triple,
    parent: THREE.Object3D,
    look?: THREE.Material
  ) => THREE.Mesh;
  cloud: (
    parent: THREE.Object3D,
    at: Triple,
    size?: number,
    color?: number
  ) => THREE.Group;
}

export const ball = (r: number, w = 10, h = 8, ...rest: number[]) =>
  new THREE.SphereGeometry(r, w, h, ...rest);

export const dome = (r: number) =>
  ball(r, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);

export const tube = (top: number, bottom: number, height: number, sides = 10) =>
  new THREE.CylinderGeometry(top, bottom, height, sides);

export const cone = (r: number, height: number, sides = 8) =>
  new THREE.ConeGeometry(r, height, sides);

export const box = (w: number, h: number, d: number) =>
  new THREE.BoxGeometry(w, h, d);

export const flat = (
  color: number,
  more: THREE.MeshBasicMaterialParameters = {}
) => new THREE.MeshBasicMaterial({ color, ...more });

export const group = (
  parent: THREE.Object3D,
  [x, y, z]: readonly [number, number, number] = [0, 0, 0]
) => {
  const made = new THREE.Group();

  made.position.set(x, y, z);
  parent.add(made);

  return made;
};

/** A texture drawn on a canvas; `draw` can paint it again later. */
export const canvasTexture = (
  width: number,
  height: number,
  draw?: (pen: CanvasRenderingContext2D) => void
) => {
  const surface = document.createElement("canvas");

  surface.width = width;
  surface.height = height;

  const pen = surface.getContext("2d");

  if (pen && draw) {
    draw(pen);
  }

  const texture = new THREE.CanvasTexture(surface);

  texture.colorSpace = THREE.SRGBColorSpace;

  return { surface, texture };
};

export const ease = (x: number) => x * x * (3 - 2 * x);

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * A limb: a tube through `points`, as thick as `radii` says at each one, and
 * closed at both ends.
 */
export const taper = (
  points: readonly Triple[],
  radii: readonly number[],
  sides = 8,
  steps = points.length * 4
) => {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  );

  const { binormals, normals } = curve.computeFrenetFrames(steps);
  const places: number[] = [];
  const faces: number[] = [];
  const at = new THREE.Vector3();
  const out = new THREE.Vector3();

  // One more ring at each end, drawn to a point, closes the tube
  for (let ring = -1; ring <= steps + 1; ring += 1) {
    const step = Math.min(steps, Math.max(0, ring));
    const along = (step / steps) * (points.length - 1);
    const index = Math.min(points.length - 2, Math.floor(along));
    const from = radii[index] ?? 0;
    const to = radii[index + 1] ?? from;
    const r = ring === step ? from + (to - from) * (along - index) : 0.001;

    curve.getPoint(step / steps, at);

    for (let side = 0; side < sides; side += 1) {
      const a = (side / sides) * Math.PI * 2;

      out
        .copy(at)
        .addScaledVector(normals[step] ?? at, Math.cos(a) * r)
        .addScaledVector(binormals[step] ?? at, Math.sin(a) * r);
      places.push(out.x, out.y, out.z);

      if (ring <= steps) {
        const here = (ring + 1) * sides;
        const next = (side + 1) % sides;

        faces.push(
          here + side,
          here + next,
          here + sides + side,
          here + next,
          here + sides + next,
          here + sides + side
        );
      }
    }
  }

  const limb = new THREE.BufferGeometry();

  limb.setAttribute("position", new THREE.Float32BufferAttribute(places, 3));
  limb.setIndex(faces);
  limb.computeVertexNormals();

  return limb;
};

interface Press {
  turn?: Triple;
  stretch?: Triple;
  /** How thick its outline is; 0 for none. */
  edge?: number;
  /** Where the whole group of pieces it belongs to stands. */
  base?: THREE.Matrix4;
}

/** Where a group of pieces stands: moved, turned about its height, and sized. */
export const stand = ([x, y, z]: Triple, turn = 0, size = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)),
    new THREE.Vector3(size, size, size)
  );

/** Grows a piece by `edge` all round, for its outline. */
const grow = (
  piece: THREE.BufferGeometry,
  edge: number,
  [sx, sy, sz]: Triple
) => {
  const grown = piece.clone();

  // A limb follows its own curves; anything else grows from its middle
  if (piece.type === "BufferGeometry") {
    const places = grown.getAttribute("position");
    const normals = grown.getAttribute("normal");

    for (let i = 0; i < places.count; i += 1) {
      places.setXYZ(
        i,
        places.getX(i) + (normals.getX(i) * edge) / sx,
        places.getY(i) + (normals.getY(i) * edge) / sy,
        places.getZ(i) + (normals.getZ(i) * edge) / sz
      );
    }

    return grown;
  }

  grown.computeBoundingBox();

  const middle = new THREE.Vector3();
  const size = new THREE.Vector3();

  grown.boundingBox?.getCenter(middle);
  grown.boundingBox?.getSize(size);

  const more = (length: number, stretch: number) =>
    1 + (2 * edge) / Math.max(0.001, length * stretch);

  return grown
    .translate(-middle.x, -middle.y, -middle.z)
    .scale(more(size.x, sx), more(size.y, sy), more(size.z, sz))
    .translate(middle.x, middle.y, middle.z);
};

/**
 * Presses many still pieces into one, each keeping its colour, so a detailed
 * island costs the graphics card no more than a plain one.
 */
export const clay = () => {
  const bodies: THREE.BufferGeometry[] = [];
  const rims: THREE.BufferGeometry[] = [];
  const paint = new THREE.Color();

  const add = (
    piece: THREE.BufferGeometry,
    color: number,
    [x, y, z]: Triple,
    { base, edge = 0.018, stretch = [1, 1, 1], turn = [0, 0, 0] }: Press = {}
  ) => {
    const place = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(...stretch)
    );

    if (base) {
      place.premultiply(base);
    }

    const body = piece.index ? piece.toNonIndexed() : piece.clone();

    body.deleteAttribute("uv");
    paint.setHex(color);

    const { count } = body.getAttribute("position");

    const colours = Array.from({ length: count }, () => [
      paint.r,
      paint.g,
      paint.b,
    ]).flat();

    body.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
    bodies.push(body.applyMatrix4(place));

    if (edge) {
      const grown = grow(piece, edge, stretch);
      const rim = grown.index ? grown.toNonIndexed() : grown;

      rim.deleteAttribute("uv");
      rims.push(rim.applyMatrix4(place));
    }
  };

  const done = (): Sculpture => ({
    body: mergeGeometries(bodies),
    rim: rims.length ? mergeGeometries(rims) : new THREE.BufferGeometry(),
  });

  return { add, done };
};

export type Clay = ReturnType<typeof clay>;
