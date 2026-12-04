import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";

import type { Theme } from "../lib/theme";
import { GLYPH_PATHS } from "../realms/court-of-draconia/glyphs";
import type { Construction, Island, IslandKind } from "./islands";
import { wrap } from "./islands";

/**
 * The hub's sky: the realms float on a ring of toy islands, drawn with
 * Three.js in Cute Matcha's colours. Each island wakes when it's hovered (or
 * tapped while it faces the visitor) and shows what lives there. The page
 * owns which island faces the visitor; the sky only turns to it.
 */
export interface Sky {
  /** Turns the ring to `step`; the island facing the visitor is `step` wrapped. */
  turn: (step: number) => void;
  setTheme: (theme: Theme) => void;
  dispose: () => void;
}

export interface SkyOptions {
  islands: readonly Island[];
  theme: Theme;
  reducedMotion: boolean;
  /** A tap or click on an island that isn't facing the visitor. */
  onPick: (index: number) => void;
  /** A swipe across the sky: +1 to the next island, -1 to the one before. */
  onSwipe: (direction: 1 | -1) => void;
}

/** Called every frame: how awake the island is (0 to 1), the time, the frame's length. */
type Update = (awake: number, time: number, delta: number) => void;

const RADIUS = 6.5;
const INK = 0x2f_3b_34;

// The sky, top to bottom: a pale matcha day, or the same sky at dusk.
const SKIES = {
  dark: {
    fog: 0x2f_3d_34,
    hemi: 0.9,
    stops: [0x1c_24_20, 0x2f_3d_34, 0x40_50_45],
    sun: 1.1,
  },
  light: {
    fog: 0xe6_ec_b8,
    hemi: 1.4,
    stops: [0xc9_d6_8f, 0xe6_ec_b8, 0xf3_f1_c8],
    sun: 1.6,
  },
} as const;

// ---- shapes, the same for every island ----

const ball = (r: number, w = 10, h = 8, ...rest: number[]) =>
  new THREE.SphereGeometry(r, w, h, ...rest);

const dome = (r: number) => ball(r, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);

const tube = (top: number, bottom: number, height: number, sides = 10) =>
  new THREE.CylinderGeometry(top, bottom, height, sides);

const cone = (r: number, height: number, sides = 8) =>
  new THREE.ConeGeometry(r, height, sides);

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

const flat = (color: number, more: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ color, ...more });

const group = (
  parent: THREE.Object3D,
  [x, y, z]: readonly [number, number, number] = [0, 0, 0]
) => {
  const made = new THREE.Group();

  made.position.set(x, y, z);
  parent.add(made);

  return made;
};

/** A texture drawn on a canvas; `draw` can paint it again later. */
const canvasTexture = (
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

const ease = (x: number) => x * x * (3 - 2 * x);

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// A cloud's five puffs: x, y, z and radius.
const PUFFS = [
  [0, 0, 0, 0.6],
  [0.55, -0.05, 0.1, 0.45],
  [-0.55, -0.08, 0, 0.42],
  [0.2, 0.3, -0.05, 0.42],
  [-0.15, 0.25, 0.1, 0.38],
] as const;

// ---- the Court's symbols ----

/** The Court's element colours, as its emblems paint them (magic.ts). */
const ELEMENT_COLOURS = {
  air: 0xe0_a7_2c,
  earth: 0x4b_7d_2a,
  fire: 0xb5_37_2f,
  water: 0x2f_68_b3,
} as const;

const LIGHT = 0xff_fa_f0;
const DARK = 0x16_13_0f;

/** From the emblems' 96 grid to the sky, and how thick the symbols are on it. */
const GLYPH_SCALE = 0.013;
const GLYPH_DEPTH = 8;

/** How long light and dark take to wind up out of the mountain, in seconds. */
const HELIX_RISE = 2.4;

/** An emblem's glyph, raised from its flat outline and centred. */
const glyph = (glyphName: "earth" | "fire" | "water") => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">${GLYPH_PATHS[glyphName]
    .map((d) => `<path d="${d}"/>`)
    .join("")}</svg>`;

  const outlines = new SVGLoader()
    .parse(svg)
    .paths.flatMap((path) => SVGLoader.createShapes(path));

  const geometry = new THREE.ExtrudeGeometry(outlines, {
    bevelEnabled: false,
    curveSegments: 10,
    depth: GLYPH_DEPTH,
  });

  geometry.center();

  return geometry;
};

/**
 * The wind, a spiral widening as it unwinds, on the emblems' grid around
 * (0, 0). `grow` thickens it all round, for its outline.
 */
const windSpiral = (grow: number) => {
  const outer: THREE.Vector2[] = [];
  const inner: THREE.Vector2[] = [];

  for (let i = 0; i <= 80; i += 1) {
    const t = i / 80;
    const r = 4 + 20 * t;
    const half = 1.5 + 3.5 * t + grow;
    const a = t * Math.PI * 3.2;

    outer.push(
      new THREE.Vector2(Math.cos(a) * (r + half), Math.sin(a) * (r + half))
    );
    inner.push(
      new THREE.Vector2(
        Math.cos(a) * Math.max(0.5, r - half),
        Math.sin(a) * Math.max(0.5, r - half)
      )
    );
  }

  const depth = GLYPH_DEPTH + grow;

  const geometry = new THREE.ExtrudeGeometry(
    new THREE.Shape([...outer, ...inner.toReversed()]),
    { bevelEnabled: false, depth }
  );

  geometry.translate(0, 0, -depth / 2);

  return geometry;
};

/**
 * Half a yin and yang, its head at the bottom, holding a dot of the other
 * colour: a round left side, the head bulging right below, the other half's
 * head cut away above.
 */
const YIN_YANG_R = 0.2;
const YIN_YANG_DEPTH = 0.06;

const yinYangGeometry = () => {
  const r = YIN_YANG_R;
  const fish = new THREE.Shape();

  fish.moveTo(0, r);
  fish.absarc(0, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
  fish.absarc(0, -r / 2, r / 2, -Math.PI / 2, Math.PI / 2, false);
  fish.absarc(0, r / 2, r / 2, -Math.PI / 2, Math.PI / 2, true);

  const hole = new THREE.Path();

  hole.absarc(0, -r / 2, r / 6, 0, Math.PI * 2, true);
  fish.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(fish, {
    bevelEnabled: false,
    curveSegments: 16,
    depth: YIN_YANG_DEPTH,
  });

  geometry.translate(0, 0, -YIN_YANG_DEPTH / 2);

  return geometry;
};

/** Builds the sky in `canvas`, or returns null where WebGL isn't available. */
export const createSky = (
  canvas: HTMLCanvasElement,
  options: SkyOptions
): Sky | null => {
  let renderer: THREE.WebGLRenderer;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, canvas });
  } catch {
    return null;
  }

  const { islands, reducedMotion: calm } = options;
  const count = islands.length;
  const stepAngle = (Math.PI * 2) / count;
  const canHover = window.matchMedia("(hover: hover)").matches;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const hemi = new THREE.HemisphereLight(0xff_fd_f0, 0x9e_b2_7a, 1.4);
  const sun = new THREE.DirectionalLight(0xff_ff_ff, 1.6);

  sun.position.set(4, 8, 6);
  scene.add(hemi, sun);
  const fog = new THREE.Fog(SKIES.light.fog, 14, 34);

  scene.fog = fog;

  // ---- materials ----

  const ramp = new THREE.DataTexture(
    new Uint8Array([110, 190, 255]),
    3,
    1,
    THREE.RedFormat
  );

  ramp.minFilter = THREE.NearestFilter;
  ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;

  const toons = new Map<number, THREE.MeshToonMaterial>();

  const toon = (color: number) => {
    let material = toons.get(color);

    if (!material) {
      material = new THREE.MeshToonMaterial({ color, gradientMap: ramp });
      toons.set(color, material);
    }

    return material;
  };

  const outline = new THREE.MeshBasicMaterial({
    color: INK,
    side: THREE.BackSide,
  });

  /** A mesh at (x, y, z) in `parent`, with a dark outline when `rim` is given. */
  const mesh = (
    geometry: THREE.BufferGeometry,
    look: number | THREE.Material,
    [x, y, z]: readonly [number, number, number],
    parent: THREE.Object3D,
    rim?: number
  ) => {
    const made = new THREE.Mesh(
      geometry,
      look instanceof THREE.Material ? look : toon(look)
    );

    made.position.set(x, y, z);

    if (rim) {
      const edge = new THREE.Mesh(geometry, outline);

      edge.scale.setScalar(rim);
      made.add(edge);
    }

    parent.add(made);

    return made;
  };

  const cloud = (
    parent: THREE.Object3D,
    at: readonly [number, number, number],
    size = 1,
    color = 0xf7_f8_de
  ) => {
    const puff = group(parent, at);

    for (const [x, y, z, r] of PUFFS) {
      mesh(ball(r), color, [x, y, z], puff, 1.06);
    }

    puff.scale.setScalar(size);

    return puff;
  };

  // ---- the sky ----

  const { surface: skySurface, texture: skyTexture } = canvasTexture(2, 256);

  scene.background = skyTexture;
  const skyFrom = SKIES.light.stops.map((hex) => new THREE.Color(hex));
  const skyTo = SKIES.dark.stops.map((hex) => new THREE.Color(hex));
  const fogFrom = new THREE.Color(SKIES.light.fog);
  const fogTo = new THREE.Color(SKIES.dark.fog);
  const mixed = new THREE.Color();
  let night = options.theme === "dark" ? 1 : 0;
  let nightGoal = night;

  const paintSky = () => {
    const pen = skySurface.getContext("2d");

    if (!pen) {
      return;
    }

    const fade = pen.createLinearGradient(0, 0, 0, 256);

    for (const [index, from] of skyFrom.entries()) {
      const to = skyTo[index] ?? from;

      fade.addColorStop(
        index / 2,
        `#${mixed.copy(from).lerp(to, night).getHexString()}`
      );
    }

    pen.fillStyle = fade;
    pen.fillRect(0, 0, 2, 256);
    skyTexture.needsUpdate = true;
    fog.color.copy(fogFrom).lerp(fogTo, night);
    hemi.intensity =
      SKIES.light.hemi + (SKIES.dark.hemi - SKIES.light.hemi) * night;
    sun.intensity =
      SKIES.light.sun + (SKIES.dark.sun - SKIES.light.sun) * night;
  };

  paintSky();

  const skyClouds: THREE.Group[] = [];

  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2 + i * 0.3;
    const far = 4 + ((i * 53) % 10) * 1.1;
    const y = i % 3 ? -5.6 + ((i * 7) % 3) * 0.5 : 4.2 + (i % 2);

    skyClouds.push(
      cloud(
        scene,
        [Math.sin(angle) * far * 1.2, y, Math.cos(angle) * far - 3],
        0.8 + (i % 3) * 0.3
      )
    );
  }

  // ---- what lives on each island ----

  /** One half of the yin and yang, standing on its own; the dark half is turned over. */
  const yinYangHalf = (parent: THREE.Object3D, color: number, dot: number) => {
    const half = group(parent);
    const turned = group(half);

    if (color === DARK) {
      turned.rotation.z = Math.PI;
    }

    mesh(yinYangGeometry(), color, [0, 0, 0], turned, 1.08);

    const seed = mesh(
      tube(YIN_YANG_R / 6, YIN_YANG_R / 6, YIN_YANG_DEPTH + 0.004, 16),
      dot,
      [0, -YIN_YANG_R / 2, 0],
      turned
    );

    seed.rotation.x = Math.PI / 2;
    half.scale.setScalar(0.001);

    return half;
  };

  const draconia = (land: THREE.Group): Update => {
    mesh(cone(0.95, 1.9, 6), 0x5c_8f_48, [-0.4, 0.95, -0.5], land, 1.04);
    mesh(cone(0.36, 0.6, 6), 0xff_f3_cf, [-0.4, 1.6, -0.5], land);
    mesh(cone(0.7, 1.3, 6), 0x9e_b2_7a, [0.7, 0.65, -0.8], land, 1.04);
    mesh(cone(0.25, 0.35, 6), 0xff_f3_cf, [0.7, 1.17, -0.8], land);
    mesh(
      ball(0.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      INK,
      [0.15, 0, 0.35],
      land
    );
    mesh(cone(0.15, 0.45, 5), 0x3b_4a_42, [1.4, 0.22, 0.6], land, 1.08);
    mesh(cone(0.15, 0.4, 5), 0x3b_4a_42, [-1.3, 0.2, 0.8], land, 1.08);

    // The four elements circle the mountain when it wakes, drawn as the
    // Court's emblems draw them, but with a spiral for the wind.
    const elements = (["earth", "fire", "water", "air"] as const).map(
      (element) => {
        const holder = group(land);
        // The emblems' 96 grid points down; the sky's y points up
        const drawn = group(holder);

        drawn.scale.set(GLYPH_SCALE, -GLYPH_SCALE, GLYPH_SCALE);

        if (element === "air") {
          mesh(windSpiral(4.5), outline, [0, 0, 0], drawn);
          mesh(windSpiral(0), ELEMENT_COLOURS.air, [0, 0, 0], drawn);
        } else {
          mesh(
            glyph(element),
            ELEMENT_COLOURS[element],
            [0, 0, 0],
            drawn,
            1.08
          );
        }

        holder.scale.setScalar(0.001);

        return { drawn, holder };
      }
    );

    const haloLook = flat(0xff_f3_cf, { opacity: 0, transparent: true });

    const halo = mesh(
      new THREE.TorusGeometry(1.5, 0.025, 6, 48),
      haloLook,
      [0.1, 1.45, -0.4],
      land
    );

    halo.rotation.x = Math.PI / 2;

    // Light and dark, as the two halves of a yin and yang: they wind out of
    // the mountain like a strand of DNA, then circle above the elements.
    const halves = [
      yinYangHalf(land, LIGHT, DARK),
      yinYangHalf(land, DARK, LIGHT),
    ];

    let since = -1;

    return (awake, time) => {
      for (const [i, { drawn, holder }] of elements.entries()) {
        const rise = ease(clamp01(awake * 1.6 - i * 0.2));
        const a = time * 0.6 + (i * Math.PI) / 2;

        holder.position.set(
          0.1 + Math.cos(a) * 1.6,
          0.2 + rise * 1.25 + Math.sin(time * 2 + i) * 0.1,
          -0.4 + Math.sin(a) * 1.6
        );
        holder.scale.setScalar(Math.max(0.001, rise));
        holder.rotation.y = time;

        if (i === 3) {
          drawn.rotation.z = -time * 2;
        }
      }

      haloLook.opacity = awake * 0.6;

      // Their climb starts each time the island wakes
      if (awake < 0.05) {
        since = -1;
      } else if (since < 0 && awake > 0.4) {
        since = time;
      }

      const t = since < 0 ? 0 : time - since;
      const climb = ease(clamp01(t / HELIX_RISE));

      const radius =
        t < HELIX_RISE
          ? 0.22 * ease(clamp01(t / 0.4))
          : 0.22 + 0.45 * ease(clamp01((t - HELIX_RISE) / 2.5));

      for (const [k, half] of halves.entries()) {
        const turn = t * 2.6 + k * Math.PI;

        half.position.set(
          0.1 + Math.cos(turn) * radius,
          0.9 + climb * 1.6,
          -0.4 + Math.sin(turn) * radius
        );
        // Each faces out from the axis it winds round
        half.rotation.y = Math.PI / 2 - turn;
        half.scale.setScalar(
          since < 0 ? 0.001 : Math.max(0.001, awake * ease(clamp01(t / 0.4)))
        );
      }
    };
  };

  const shadows = (land: THREE.Group): Update => {
    // The full moon hides under the island until the clouds part for it.
    const moon = mesh(
      ball(0.75, 16, 12),
      flat(0xff_f3_cf),
      [0, -1.6, -1.8],
      land
    );

    mesh(ball(0.12, 8, 6), flat(0xe8_e1_bd), [-0.25, 0.2, 0.7], moon);
    mesh(ball(0.09, 8, 6), flat(0xe8_e1_bd), [0.3, -0.15, 0.7], moon);
    mesh(tube(0.36, 0.42, 1.5, 8), 0x3b_4a_42, [-0.3, 0.75, -0.3], land, 1.05);
    mesh(box(0.18, 0.26, 0.05), flat(0xff_d9_68), [-0.3, 0.95, 0.08], land);
    mesh(tube(0.75, 0.75, 0.05, 16), INK, [-0.3, 1.5, -0.3], land);
    const hat = mesh(cone(0.5, 1.1, 10), INK, [-0.3, 2.05, -0.3], land);

    hat.rotation.z = 0.18;
    mesh(
      ball(0.32, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      INK,
      [0.95, 0.32, 0.55],
      land
    );
    mesh(tube(0.3, 0.3, 0.04, 12), flat(0xaf_c5_84), [0.95, 0.32, 0.55], land);

    const bubbles = [0, 1, 2].map(() =>
      mesh(ball(0.06, 6, 4), flat(0xc9_d6_8f), [0.95, 0.4, 0.55], land)
    );

    const mists = [0, 1, 2, 3, 4, 5].map((i) => {
      const wisp = mesh(
        ball(0.35, 8, 6),
        flat(0xf7_f8_de, {
          depthWrite: false,
          opacity: 0.6,
          transparent: true,
        }),
        [Math.cos(i) * 1.5, 0.15, Math.sin(i * 1.7) * 1.2],
        land
      );

      wisp.scale.y = 0.4;

      return wisp;
    });

    const left = cloud(land, [-0.7, 2.9, -1], 0.9, 0xd4_dd_9c);
    const right = cloud(land, [0.7, 3.1, -1.1], 0.85, 0xd4_dd_9c);
    const glow = new THREE.PointLight(0xff_e0_8a, 0, 8);

    glow.position.set(0, 2.5, 0);
    land.add(glow);

    return (awake, time) => {
      moon.position.y = -1.6 + awake * 4.4;
      moon.visible = awake > 0.02;
      left.position.x = -0.7 - awake * 2.1;
      right.position.x = 0.7 + awake * 2.1;
      glow.intensity = awake * 6;

      for (const [i, bubble] of bubbles.entries()) {
        const rise = (time * 0.6 + i / 3) % 1;

        bubble.position.y = 0.4 + rise * 0.6;
        bubble.scale.setScalar(1 - rise);
      }

      for (const [i, wisp] of mists.entries()) {
        wisp.position.x += Math.sin(time * 0.5 + i) * 0.002;
      }
    };
  };

  const butterfly = (parent: THREE.Object3D, color: number) => {
    const body = group(parent);
    const trunk = mesh(tube(0.025, 0.025, 0.3, 6), INK, [0, 0, 0], body);

    trunk.rotation.z = Math.PI / 2;

    const wingLook = new THREE.MeshToonMaterial({
      color,
      gradientMap: ramp,
      side: THREE.DoubleSide,
    });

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

  const faeoria = (land: THREE.Group): Update => {
    const mushroom = (x: number, z: number, size: number, color: number) => {
      mesh(
        tube(0.12 * size, 0.16 * size, 0.5 * size, 8),
        0xff_f3_cf,
        [x, 0.25 * size, z],
        land,
        1.08
      );
      mesh(dome(0.4 * size), color, [x, 0.48 * size, z], land, 1.06);

      for (const [dx, dy] of [
        [0.15, 0.2],
        [-0.18, 0.12],
        [0, 0.3],
      ] as const) {
        mesh(
          ball(0.06 * size, 6, 4),
          0xff_f3_cf,
          [x + dx * size, 0.48 * size + dy * size, z + 0.25 * size],
          land
        );
      }
    };

    mushroom(-0.6, 0.2, 1.4, 0xd9_78_6a);
    mushroom(0.5, -0.4, 1, 0xf2_d2_7a);
    mushroom(0.9, 0.6, 0.7, 0xd9_78_6a);
    mushroom(-1.1, -0.7, 1.2, 0xf2_d2_7a);
    mushroom(-0.35, -0.75, 0.7, 0xd9_78_6a);
    mushroom(0.3, -1.35, 0.6, 0xf2_d2_7a);
    mushroom(1.55, 0.45, 0.55, 0xf2_d2_7a);
    const petals = [0xff_f3_cf, 0xd9_78_6a, 0xff_d9_68, 0xff_fd_f0];

    const flowers = [
      [-1.4, 0.6],
      [-0.1, 1.3],
      [0.4, 1.1],
      [1.4, 0],
      [-0.1, -0.9],
      [1.1, -1],
      [-1.6, -0.1],
      [0.2, 0.4],
      [-0.9, 1.2],
      [1.6, 0.9],
      [0.95, 1.35],
      [-0.45, 0.95],
    ] as const;

    for (const [i, [x, z]] of flowers.entries()) {
      const height = 0.12 + (i % 3) * 0.05;

      mesh(tube(0.02, 0.02, height, 5), 0x5c_8f_48, [x, height / 2, z], land);
      const head = group(land, [x, height, z]);

      head.rotation.x = -0.6;

      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;

        const petal = mesh(
          ball(0.075, 8, 6),
          petals[i % 4] ?? 0xff_f3_cf,
          [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0],
          head,
          1.15
        );

        petal.scale.z = 0.4;
      }

      mesh(
        ball(0.055, 8, 6),
        i % 4 === 2 ? 0xd9_78_6a : 0xf2_d2_7a,
        [0, 0, 0.02],
        head
      );
    }

    const flutter = [0xff_d9_68, 0xd9_78_6a, 0xff_f3_cf, 0xaf_c5_84].map(
      (color) => butterfly(land, color)
    );

    return (awake, time) => {
      for (const [i, { body, flap }] of flutter.entries()) {
        const a = time * 0.8 + i * 1.6;

        body.position.set(
          Math.cos(a) * 1.4 + Math.sin(time * 1.7 + i) * 0.2,
          1 + i * 0.22 + Math.sin(time * 3 + i) * 0.25,
          Math.sin(a) * 1.2
        );
        body.rotation.set(-0.5, -a, 0);
        body.scale.setScalar(Math.max(0.001, awake * 1.7));
        flap(0.3 + Math.sin(time * 18 + i) * 0.8);
      }
    };
  };

  const angkoria = (land: THREE.Group): Update => {
    mesh(box(1.3, 0.9, 0.9), 0xff_f3_cf, [0, 0.45, -0.2], land, 1.04);
    mesh(box(0.4, 0.55, 0.05), 0xaf_c5_84, [0, 0.28, 0.27], land);

    for (const [x, z, height] of [
      [-0.75, -0.6, 1.5],
      [0.75, -0.6, 1.5],
      [-0.75, 0.3, 1.15],
      [0.75, 0.3, 1.15],
    ] as const) {
      mesh(
        tube(0.22, 0.24, height, 10),
        0xff_f3_cf,
        [x, height / 2, z],
        land,
        1.06
      );
      mesh(cone(0.3, 0.55, 10), 0xd9_78_6a, [x, height + 0.27, z], land, 1.06);
    }

    const pennant = new THREE.MeshToonMaterial({
      color: 0xff_d9_68,
      gradientMap: ramp,
      side: THREE.DoubleSide,
    });

    const flags = [-0.75, 0.75].map((x) => {
      mesh(tube(0.015, 0.015, 0.4, 4), INK, [x, 2.15, -0.6], land);
      const pole = group(land, [x, 2.3, -0.6]);

      mesh(new THREE.PlaneGeometry(0.32, 0.18), pennant, [0.16, 0, 0], pole);

      return pole;
    });

    // The crown rises over the castle, with confetti, when the kingdom wakes.
    const crown = group(land, [0, 0.6, -0.2]);

    mesh(tube(0.42, 0.38, 0.24, 16), 0xf2_d2_7a, [0, 0, 0], crown, 1.06);

    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;

      mesh(
        cone(0.1, 0.3, 6),
        0xf2_d2_7a,
        [Math.sin(a) * 0.38, 0.26, Math.cos(a) * 0.38],
        crown,
        1.1
      );
      mesh(
        ball(0.045, 8, 6),
        0xff_f3_cf,
        [Math.sin(a) * 0.38, 0.43, Math.cos(a) * 0.38],
        crown
      );
      mesh(
        ball(0.055, 8, 6),
        i % 2 ? 0xd9_78_6a : 0x5c_8f_48,
        [Math.sin(a) * 0.41, 0, Math.cos(a) * 0.41],
        crown
      );
    }

    crown.scale.setScalar(0.001);

    const colours = [
      0xff_d9_68, 0xd9_78_6a, 0xf2_d2_7a, 0xaf_c5_84, 0x5c_8f_48, 0xff_f3_cf,
    ];

    const confetti = Array.from({ length: 46 }, (_, i) => {
      const bit = mesh(
        new THREE.PlaneGeometry(0.07, 0.11),
        flat(colours[i % 6] ?? 0xff_d9_68, { side: THREE.DoubleSide }),
        [0, -5, 0],
        land
      );

      bit.visible = false;

      return { bit, speed: new THREE.Vector3() };
    });

    let was = 0;

    return (awake, time, delta) => {
      for (const [i, flag] of flags.entries()) {
        flag.rotation.y = Math.sin(time * 3 + i) * 0.4;
      }

      crown.position.y = 0.6 + awake * 1.9 + Math.sin(time * 2) * 0.06 * awake;
      crown.scale.setScalar(Math.max(0.001, awake * 1.2));
      crown.rotation.set(0, time * 0.8, Math.sin(time * 1.5) * 0.08);

      if (was < 0.3 && awake >= 0.3) {
        for (const { bit, speed } of confetti) {
          bit.visible = true;
          bit.position.set(
            (Math.random() - 0.5) * 1.4,
            2.2,
            (Math.random() - 0.5) * 0.8
          );
          speed.set(
            (Math.random() - 0.5) * 2.4,
            2 + Math.random() * 2.5,
            (Math.random() - 0.5) * 1.6
          );
        }
      }

      was = awake;

      for (const { bit, speed } of confetti) {
        if (bit.visible) {
          speed.y -= 4 * delta;
          bit.position.addScaledVector(speed, delta);
          bit.rotation.x += delta * 6;
          bit.rotation.y += delta * 4;
          bit.visible = bit.position.y > -1;
        }
      }
    };
  };

  const meridia = (land: THREE.Group): Update => {
    const rainbow = group(land, [0, 0.1, -0.8]);

    for (const [i, color] of [
      0xd9_78_6a, 0xf2_d2_7a, 0xff_d9_68, 0xaf_c5_84, 0x4a_7f_c0,
    ].entries()) {
      mesh(
        new THREE.TorusGeometry(2.75 - i * 0.16, 0.08, 6, 40, Math.PI),
        flat(color),
        [0, 0, 0],
        rainbow
      );
    }

    rainbow.scale.setScalar(0.001);
    mesh(tube(1.15, 1.15, 0.06, 20), 0xc2_d8_f5, [-0.2, 0.03, 0.2], land);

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
      flat(0xff_ff_ff, { map: falling, opacity: 0.92, transparent: true }),
      [0.35, -1.6, 2.18],
      land
    );
    mesh(box(0.55, 0.06, 0.9), 0xc2_d8_f5, [0.35, 0.04, 1.75], land);

    const splash = [0, 1, 2, 3].map((i) =>
      mesh(ball(0.12, 8, 6), 0xff_fd_f0, [0.2 + i * 0.1, -3.35, 2.2], land)
    );

    for (let i = 0; i < 9; i += 1) {
      const a = Math.PI * (1.02 + i * 0.12);
      const height = 0.45 + Math.sin((i / 8) * Math.PI) * 0.6 + (i % 2) * 0.12;

      const rock = mesh(
        tube(0.2, 0.32, height, 6),
        i % 2 ? 0x9e_b2_7a : 0x5c_8f_48,
        [-0.2 + Math.cos(a) * 1.42, height / 2, 0.2 + Math.sin(a) * 1.3],
        land,
        1.07
      );

      rock.rotation.y = i;
      mesh(cone(0.2, 0.18, 6), 0xaf_c5_84, [0, height / 2 + 0.09, 0], rock);
    }

    const arch = mesh(
      new THREE.TorusGeometry(0.32, 0.12, 6, 14, Math.PI),
      0x9e_b2_7a,
      [-1.55, 0, 0.45],
      land,
      1.12
    );

    arch.rotation.y = 0.5;
    const palm = group(land, [1.55, 0, 0.45]);

    for (let i = 0; i < 5; i += 1) {
      mesh(
        tube(0.09, 0.11, 0.36, 6),
        0x3b_4a_42,
        [i * 0.06, 0.18 + i * 0.33, 0],
        palm,
        1.08
      );

      const leaf = mesh(
        cone(0.13, 0.9, 4),
        0x5c_8f_48,
        [0.3, 1.8, 0],
        palm,
        1.06
      );

      leaf.rotation.set(0, i * 1.25, Math.PI / 2 + 0.5);
    }

    const shell = mesh(
      cone(0.25, 0.25, 7),
      0xff_f3_cf,
      [-1, 0.12, 1.3],
      land,
      1.08
    );

    shell.scale.z = 0.4;
    shell.rotation.x = -0.3;

    return (awake, time, delta) => {
      falling.offset.y += delta * (calm ? 0.2 : 1.3);
      rainbow.scale.setScalar(Math.max(0.001, awake));

      for (const [i, drop] of splash.entries()) {
        drop.scale.setScalar(0.8 + Math.sin(time * 6 + i * 1.7) * 0.3);
      }
    };
  };

  const BUILD: Record<IslandKind, (land: THREE.Group) => Update> = {
    "book-of-shadows": shadows,
    "court-of-draconia": draconia,
    "cove-of-meridia": meridia,
    "kingdom-of-angkoria": angkoria,
    "meadow-of-faeoria": faeoria,
  };

  // ---- realms still being built ----

  const { surface: boardSurface, texture: boardTexture } = canvasTexture(
    512,
    256
  );

  const paintBoard = () => {
    const pen = boardSurface.getContext("2d");

    if (!pen) {
      return;
    }

    pen.fillStyle = "#ffd968";
    pen.fillRect(0, 0, 512, 256);
    pen.save();
    pen.beginPath();
    pen.rect(0, 0, 512, 34);
    pen.rect(0, 222, 512, 34);
    pen.clip();
    pen.fillStyle = "#2f3b34";

    for (let i = -2; i < 14; i += 1) {
      pen.beginPath();
      pen.moveTo(i * 44, 0);
      pen.lineTo(i * 44 + 22, 0);
      pen.lineTo(i * 44 - 12, 256);
      pen.lineTo(i * 44 - 34, 256);
      pen.fill();
    }

    pen.restore();
    pen.fillStyle = "#2f3b34";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = '600 64px "Fredoka", sans-serif';
    pen.fillText("UNDER", 256, 96);
    pen.fillText("CONSTRUCTION", 256, 162, 470);
    boardTexture.needsUpdate = true;
  };

  paintBoard();
  // Fredoka may still be loading for the first paint
  document.fonts?.ready.then(paintBoard).catch(paintBoard);
  const boardFace = flat(0xff_ff_ff, { map: boardTexture });

  /** The UNDER CONSTRUCTION board on two posts, with the posts behind it. */
  const board = (
    parent: THREE.Object3D,
    at: readonly [number, number, number],
    width = 1.1,
    postHeight = 0.9
  ) => {
    const sign = group(parent, at);
    const height = width / 2;

    for (const x of [-width * 0.38, width * 0.38]) {
      mesh(
        tube(0.04, 0.04, postHeight, 6),
        0x3b_4a_42,
        [x, postHeight / 2 - at[1], -0.09],
        sign,
        1.15
      );
    }

    mesh(box(width + 0.08, height + 0.07, 0.04), INK, [0, 0, -0.01], sign);
    mesh(
      new THREE.PlaneGeometry(width, height),
      boardFace,
      [0, 0, 0.015],
      sign
    );

    return sign;
  };

  const trafficCone = (
    parent: THREE.Object3D,
    at: readonly [number, number, number]
  ) => {
    const pile = group(parent, at);

    mesh(box(0.32, 0.04, 0.32), 0xd9_78_6a, [0, 0.02, 0], pile, 1.08);
    mesh(cone(0.13, 0.38, 10), 0xd9_78_6a, [0, 0.23, 0], pile, 1.08);
    mesh(tube(0.085, 0.105, 0.07, 10), 0xff_fd_f0, [0, 0.2, 0], pile);
  };

  const signBoard = (land: THREE.Group): null => {
    const front = group(land, [0.85, 0, 1.45]);

    front.rotation.y = -0.25;
    board(front, [0, 0.72, 0]);
    trafficCone(front, [-0.95, 0, 0.15]);

    // A wheelbarrow of soil and flowers waiting to be planted.
    const barrow = group(land, [-1.15, 0, 1.15]);

    barrow.rotation.y = 0.7;

    const tray = mesh(
      tube(0.3, 0.2, 0.2, 4),
      0xd9_78_6a,
      [0, 0.32, 0],
      barrow,
      1.08
    );

    tray.rotation.y = Math.PI / 4;
    tray.scale.set(1.25, 1, 0.8);

    const soil = mesh(
      ball(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      0x8a_6a_3e,
      [0, 0.4, 0],
      barrow
    );

    soil.scale.set(1.35, 0.45, 0.9);

    for (const [i, color] of [0xd9_78_6a, 0xff_d9_68, 0xff_f3_cf].entries()) {
      mesh(
        ball(0.05, 8, 6),
        color,
        [-0.1 + i * 0.09, 0.5, (i - 1) * 0.08],
        barrow,
        1.15
      );
    }

    const wheel = mesh(
      tube(0.11, 0.11, 0.06, 12),
      INK,
      [0.36, 0.11, 0],
      barrow
    );

    wheel.rotation.x = Math.PI / 2;

    for (const z of [-0.11, 0.11]) {
      const handle = mesh(
        tube(0.02, 0.02, 0.5, 5),
        0x3b_4a_42,
        [-0.38, 0.33, z],
        barrow,
        1.15
      );

      handle.rotation.z = Math.PI / 2.4;
      mesh(tube(0.02, 0.02, 0.2, 5), 0x3b_4a_42, [-0.15, 0.1, z], barrow, 1.15);
    }

    // A shovel left standing in a mound of dug-up earth.
    const dig = group(land, [1.5, 0, 0.95]);

    const mound = mesh(
      ball(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      0x8a_6a_3e,
      [0, 0, 0],
      dig,
      1.06
    );

    mound.scale.y = 0.55;
    const shovel = group(dig, [0.02, 0.12, 0]);

    shovel.rotation.z = -0.25;
    mesh(box(0.18, 0.22, 0.03), 0xc2_d8_f5, [0, 0.05, 0], shovel, 1.12);
    mesh(tube(0.022, 0.022, 0.62, 6), 0xc7_9a_5b, [0, 0.46, 0], shovel, 1.15);
    mesh(box(0.14, 0.04, 0.04), 0x3b_4a_42, [0, 0.78, 0], shovel, 1.12);

    // Nothing on it moves
    return null;
  };

  const signCrane = (land: THREE.Group): Update => {
    // A small tower crane behind the castle, its hook swinging a crate.
    const crane = group(land, [1.15, 0, -0.85]);
    const yellow = 0xff_d9_68;

    mesh(box(0.5, 0.12, 0.5), 0x3b_4a_42, [0, 0.06, 0], crane, 1.08);
    mesh(box(0.16, 2.7, 0.16), yellow, [0, 1.45, 0], crane, 1.1);

    for (let i = 0; i < 6; i += 1) {
      const brace = mesh(
        box(0.02, 0.42, 0.02),
        INK,
        [0, 0.35 + i * 0.42, 0.085],
        crane
      );

      brace.rotation.z = i % 2 ? 0.6 : -0.6;
    }

    mesh(box(0.3, 0.26, 0.3), INK, [0, 2.6, 0], crane);
    mesh(box(0.24, 0.18, 0.26), 0xff_fd_f0, [0, 2.6, 0.03], crane);
    const top = group(crane, [0, 2.85, 0]);

    top.rotation.y = Math.PI * 0.85;
    mesh(box(2.3, 0.1, 0.12), yellow, [-0.75, 0, 0], top, 1.12);
    mesh(box(0.32, 0.26, 0.26), 0x3b_4a_42, [0.48, -0.05, 0], top, 1.08);
    mesh(cone(0.07, 0.5, 4), yellow, [0, 0.3, 0], top, 1.12);
    const hook = group(top, [-1.65, 0, 0]);

    mesh(tube(0.008, 0.008, 1.1, 4), INK, [0, -0.55, 0], hook);

    const crate = mesh(
      box(0.32, 0.26, 0.32),
      0xc7_9a_5b,
      [0, -1.22, 0],
      hook,
      1.08
    );

    mesh(box(0.34, 0.04, 0.34), 0x8a_6a_3e, [0, 0, 0], crate);

    // The board in front of the castle gate, and a hard hat on the grass.
    const gate = group(land, [0.05, 0, 1.25]);

    gate.rotation.y = 0.12;
    board(gate, [0, 0.72, 0]);
    const hat = group(land, [-1, 0, 1.05]);

    mesh(dome(0.16), yellow, [0, 0.02, 0], hat, 1.08);
    mesh(tube(0.21, 0.21, 0.025, 14), yellow, [0, 0.02, 0], hat, 1.08);

    return (_awake, time) => {
      hook.rotation.z = calm ? 0 : Math.sin(time * 1.3) * 0.12;
      hook.rotation.x = calm ? 0 : Math.cos(time * 1.1) * 0.08;
    };
  };

  const signBarricades = (land: THREE.Group): Update => {
    // Two striped sawhorses across the front with blinking lamps, the board
    // behind them, and a pennant waving on a pole.
    const { texture: stripes } = canvasTexture(128, 32, (pen) => {
      pen.fillStyle = "#fffdf0";
      pen.fillRect(0, 0, 128, 32);
      pen.fillStyle = "#d9786a";

      for (let i = -1; i < 6; i += 1) {
        pen.beginPath();
        pen.moveTo(i * 26, 32);
        pen.lineTo(i * 26 + 13, 32);
        pen.lineTo(i * 26 + 29, 0);
        pen.lineTo(i * 26 + 16, 0);
        pen.fill();
      }
    });

    const striped = new THREE.MeshToonMaterial({
      gradientMap: ramp,
      map: stripes,
    });

    const front = group(land, [0, 0, 1.55]);
    const lamps: THREE.MeshBasicMaterial[] = [];

    for (const [x, turn] of [
      [-0.62, 0.12],
      [0.62, -0.12],
    ] as const) {
      const horse = group(front, [x, 0, 0]);

      horse.rotation.y = turn;

      for (const legX of [-0.36, 0.36]) {
        for (const legZ of [-0.1, 0.1]) {
          const leg = mesh(
            tube(0.025, 0.025, 0.62, 5),
            0x3b_4a_42,
            [legX, 0.3, legZ],
            horse,
            1.15
          );

          leg.rotation.x = legZ > 0 ? -0.3 : 0.3;
        }
      }

      mesh(box(0.98, 0.16, 0.05), striped, [0, 0.5, 0], horse, 1.06);
      mesh(box(0.98, 0.12, 0.05), striped, [0, 0.26, 0], horse, 1.06);
      mesh(tube(0.035, 0.035, 0.08, 6), INK, [0.36, 0.62, 0], horse);
      const lamp = flat(0xff_d9_68);

      lamps.push(lamp);
      mesh(ball(0.07, 10, 8), lamp, [0.36, 0.7, 0], horse, 1.15);
    }

    board(front, [0, 1, -0.11], 1, 1.05);
    const pole = group(front, [-1.25, 0, -0.25]);

    mesh(tube(0.02, 0.02, 1.2, 5), 0x3b_4a_42, [0, 0.6, 0], pole, 1.15);
    const tip = new THREE.Shape();

    tip.moveTo(0, 0);
    tip.lineTo(0.5, -0.13);
    tip.lineTo(0, -0.26);
    tip.closePath();

    const pennant = mesh(
      new THREE.ShapeGeometry(tip),
      new THREE.MeshToonMaterial({
        color: 0xff_d9_68,
        gradientMap: ramp,
        side: THREE.DoubleSide,
      }),
      [0.02, 1.18, 0],
      pole
    );

    return (_awake, time) => {
      pennant.rotation.y = calm ? 0 : Math.sin(time * 3) * 0.35;

      for (const [i, lamp] of lamps.entries()) {
        lamp.color.setHex(
          (Math.floor(time * 2.2) + i) % 2 ? 0xff_d9_68 : 0x6b_5a_2a
        );
      }
    };
  };

  const SIGNS: Record<Construction, (land: THREE.Group) => Update | null> = {
    barricades: signBarricades,
    board: signBoard,
    crane: signCrane,
  };

  // ---- the ring of islands ----

  const ring = group(scene);
  const hitboxes: THREE.Mesh[] = [];
  const islandOf = new Map<THREE.Object3D, number>();

  const hidden = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
  });

  const floating = islands.map((island, index) => {
    const angle = index * stepAngle;

    const root = group(ring, [
      Math.sin(angle) * RADIUS,
      0,
      Math.cos(angle) * RADIUS,
    ]);

    root.rotation.y = angle;
    const land = group(root);

    mesh(tube(2.2, 2.2, 0.35, 12), island.top, [0, -0.175, 0], land, 1.03);
    mesh(tube(2.22, 2, 0.45, 12), island.earth, [0, -0.55, 0], land, 1.03);
    const under = mesh(cone(2, 3, 9), island.earth, [0, -2.27, 0], land, 1.04);

    under.rotation.x = Math.PI;

    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.4;

      mesh(
        new THREE.DodecahedronGeometry(0.22),
        0x9e_b2_7a,
        [Math.cos(a) * 1.2, -1.4 - i * 0.25, Math.sin(a) * 1.2],
        land,
        1.1
      );
    }

    const hitbox = mesh(tube(2.5, 1.4, 7.5, 8), hidden, [0, 0.2, 0], root);

    hitboxes.push(hitbox);
    islandOf.set(hitbox, index);
    const updates = [BUILD[island.kind](land)];

    const sign = island.construction ? SIGNS[island.construction](land) : null;

    if (sign) {
      updates.push(sign);
    }

    return { awake: 0, land, root, updates, wakeFor: 0 };
  });

  // ---- turning, hovering and tapping ----

  let step = 0;
  let shown = 0;
  let hovered = -1;
  const pointer = new THREE.Vector2(9, 9);
  const ray = new THREE.Raycaster();
  let pressedAt: number | null = null;

  const aim = (event: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect();

    pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1
    );
  };

  const pick = () => {
    ray.setFromCamera(pointer, camera);
    const [hit] = ray.intersectObjects(hitboxes, false);

    hovered = hit ? (islandOf.get(hit.object) ?? -1) : -1;
    canvas.style.cursor = hovered >= 0 ? "pointer" : "";
  };

  const onMove = (event: PointerEvent) => aim(event);
  const onLeave = () => pointer.set(9, 9);

  const onDown = (event: PointerEvent) => {
    pressedAt = event.clientX;
    aim(event);
  };

  const onUp = (event: PointerEvent) => {
    if (pressedAt === null) {
      return;
    }

    const moved = event.clientX - pressedAt;

    pressedAt = null;

    if (Math.abs(moved) > 50) {
      options.onSwipe(moved < 0 ? 1 : -1);

      return;
    }

    pick();

    if (hovered >= 0) {
      const island = floating[hovered];

      if (hovered === wrap(step, count) && island) {
        island.wakeFor = 3.5;
      } else {
        options.onPick(hovered);
      }
    }

    if (!canHover) {
      pointer.set(9, 9);
    }
  };

  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);

  // On a tall phone screen the camera backs off only so far, and the fog
  // moves with it, so the island facing you stays big and clear.
  const resize = () => {
    const host = canvas.parentElement ?? canvas;
    const width = host.clientWidth;
    const height = host.clientHeight;

    if (!width || !height) {
      return;
    }

    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const distance = 12.5 * Math.min(1.45, Math.max(1, 1.15 / camera.aspect));

    fog.near = distance + 1.5;
    fog.far = distance + 21.5;
    camera.position.set(0, 2.4, RADIUS + distance);
    camera.lookAt(0, -0.9, RADIUS);
    camera.updateProjectionMatrix();
  };

  const observer = new ResizeObserver(resize);

  observer.observe(canvas.parentElement ?? canvas);
  resize();

  // ---- every frame ----

  const clock = new THREE.Clock();
  let time = 0;
  let frame = 0;

  const draw = () => {
    const delta = Math.min(clock.getDelta(), 0.05);

    time += delta;

    if (night !== nightGoal) {
      const change = delta / 0.5;

      night =
        night < nightGoal
          ? Math.min(nightGoal, night + change)
          : Math.max(nightGoal, night - change);
      paintSky();
    }

    shown += (step - shown) * (1 - 0.002 ** delta);
    ring.rotation.y = -shown * stepAngle;

    if (canHover || pointer.x < 9) {
      pick();
    }

    for (const [index, island] of floating.entries()) {
      island.wakeFor = Math.max(0, island.wakeFor - delta);

      const wanted =
        (index === hovered && canHover) || island.wakeFor > 0 ? 1 : 0;

      island.awake += (wanted - island.awake) * (1 - 0.02 ** delta);
      const awake = ease(clamp01(island.awake));

      island.root.position.y = calm
        ? 0
        : Math.sin(time * 0.8 + index * 1.3) * 0.15;
      island.land.position.y = awake * 0.25;

      for (const update of island.updates) {
        update(awake, time, delta);
      }
    }

    for (const [i, puff] of skyClouds.entries()) {
      puff.position.x += Math.sin(time * 0.1 + i) * 0.002;
    }

    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  };

  frame = requestAnimationFrame(draw);

  return {
    dispose: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
        }
      });

      for (const material of toons.values()) {
        material.dispose();
      }

      renderer.dispose();
    },
    setTheme: (theme) => {
      nightGoal = theme === "dark" ? 1 : 0;

      if (calm) {
        night = nightGoal;
        paintSky();
      }
    },
    turn: (next) => {
      step = next;
    },
  };
};
