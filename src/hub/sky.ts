import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";

import type { Theme } from "../lib/theme";
import {
  GLYPH_PATHS,
  YIN_YANG_DOT,
  windSpiral,
} from "../realms/court-of-draconia/glyphs";
import type { Affinity } from "../realms/court-of-draconia/rules";
import { createDragon } from "./dragon";
import type { Construction, Island, IslandKind } from "./islands";
import { wrap } from "./islands";
import type { Kit, Update } from "./kit";
import {
  INK,
  ball,
  box,
  canvasTexture,
  clamp01,
  cone,
  dome,
  ease,
  flat,
  group,
  tube,
} from "./kit";
import { angkoria } from "./lands/angkoria";
import { faeoria } from "./lands/faeoria";
import { meridia } from "./lands/meridia";
import { shadows } from "./lands/shadows";
import type { Sculpture } from "./terrain";
import { crag, islandRock } from "./terrain";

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

const RADIUS = 6.5;

// The sky, top to bottom: a pale matcha day, or the same sky at dusk.
const SKIES = {
  dark: {
    fog: 0x36_46_3c,
    hemi: 1.05,
    moonlight: 1.5,
    stops: [0x1f_29_24, 0x36_46_3c, 0x40_50_45],
    sun: 1.5,
  },
  light: {
    fog: 0xe6_ec_b8,
    hemi: 1.35,
    moonlight: 0,
    stops: [0xc9_d6_8f, 0xe6_ec_b8, 0xf3_f1_c8],
    sun: 1.6,
  },
} as const;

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

/** The light and dark halves are a little smaller than the elements. */
const YIN_YANG_SCALE = 0.008;

/**
 * An emblem's glyph, raised from its flat outline, around the middle of the
 * emblems' grid so it turns on the spot.
 */
const raise = (paths: readonly string[], depth = GLYPH_DEPTH) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">${paths
    .map((d) => `<path d="${d}"/>`)
    .join("")}</svg>`;

  const outlines = new SVGLoader()
    .parse(svg)
    .paths.flatMap((path) => SVGLoader.createShapes(path));

  const geometry = new THREE.ExtrudeGeometry(outlines, {
    bevelEnabled: false,
    curveSegments: 12,
    depth,
  });

  geometry.translate(-48, -48, -depth / 2);

  return geometry;
};

/** A glyph's mesh, the right way up: the emblems' 96 grid points down. */
const upright = (parent: THREE.Object3D, scale: number) => {
  const drawn = group(parent);

  drawn.scale.set(scale, -scale, scale);

  return drawn;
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

  // Its shadows reach the whole ring, so an island keeps them as it turns
  sun.position.set(9, 16, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(canHover ? 2048 : 1024);
  sun.shadow.camera.left = -11;
  sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 11;
  sun.shadow.camera.bottom = -11;
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  renderer.shadowMap.enabled = true;
  // Nothing moves fast enough to need new shadows every frame
  renderer.shadowMap.autoUpdate = false;

  // At night a pale light from the side picks the islands out of the dark
  const moonlight = new THREE.DirectionalLight(0xd6_e6_f2, 0);

  moonlight.position.set(-9, 5, 3);
  scene.add(hemi, sun, moonlight);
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

    const solid = made.material instanceof THREE.MeshToonMaterial;

    made.castShadow = solid;
    made.receiveShadow = solid;

    if (rim) {
      const edge = new THREE.Mesh(geometry, outline);

      edge.scale.setScalar(rim);
      made.add(edge);
    }

    parent.add(made);

    return made;
  };

  const stone = new THREE.MeshToonMaterial({
    gradientMap: ramp,
    vertexColors: true,
  });

  /** A sculpted rock, with its outline. */
  const carve = (
    { body, rim }: Sculpture,
    at: readonly [number, number, number],
    parent: THREE.Object3D,
    look: THREE.Material = stone
  ) => {
    const made = mesh(body, look, at, parent);

    made.add(new THREE.Mesh(rim, outline));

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
      const part = mesh(ball(r, 14, 10), color, [x, y, z], puff, 1.06);

      // Clouds drift by without darkening the islands
      part.castShadow = false;
      part.receiveShadow = false;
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
    moonlight.intensity = SKIES.dark.moonlight * night;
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

  /** One half of the yin and yang, holding a dot of the other's colour. */
  const yinYangHalf = (parent: THREE.Object3D, affinity: Affinity) => {
    const half = group(parent);
    const drawn = upright(half, YIN_YANG_SCALE);
    const { r, x, y } = YIN_YANG_DOT[affinity];

    mesh(
      raise(GLYPH_PATHS[affinity]),
      affinity === "light" ? LIGHT : DARK,
      [0, 0, 0],
      drawn,
      1.08
    );

    const dot = mesh(
      tube(r, r, GLYPH_DEPTH + 0.6, 16),
      affinity === "light" ? DARK : LIGHT,
      [x - 48, y - 48, 0],
      drawn
    );

    dot.rotation.x = Math.PI / 2;
    half.scale.setScalar(0.001);

    return half;
  };

  const draconia = (land: THREE.Group): Update => {
    // The mountain, a lower peak behind it, and boulders at its feet
    const peak = [0, 0, -0.45] as const;

    carve(
      crag({
        height: 2.35,
        radius: 1.12,
        rock: 0x5c_8f_48,
        seed: 6,
        snow: 0xff_f3_cf,
      }),
      peak,
      land
    );
    carve(
      crag({
        height: 1.25,
        radius: 0.62,
        rock: 0x9e_b2_7a,
        seed: 9,
        snow: 0xff_f3_cf,
        sides: 10,
      }),
      [1.2, 0, -1.25],
      land
    );

    for (const [x, z, size] of [
      [-1.35, -0.95, 0.42],
      [-1.62, -0.5, 0.26],
    ] as const) {
      carve(
        crag({
          height: size * 1.3,
          radius: size,
          rock: 0x9e_b2_7a,
          seed: x * 10,
          sides: 7,
        }),
        [x, 0, z],
        land
      );
    }

    for (const [x, z, size] of [
      [1.72, 0.55, 1],
      [1.5, 1.05, 0.7],
      [-1.85, 0.3, 0.8],
      [-1.2, -1.55, 1],
      [1.85, -0.55, 0.85],
    ] as const) {
      const pine = group(land, [x, 0, z]);

      mesh(tube(0.05, 0.06, 0.2, 6), 0x8a_6a_3e, [0, 0.1, 0], pine, 1.12);

      for (const [i, wide] of [0.25, 0.2, 0.14].entries()) {
        mesh(
          cone(wide, 0.32, 7),
          0x3f_6b_3a,
          [0, 0.32 + i * 0.18, 0],
          pine,
          1.09
        );
      }

      pine.scale.setScalar(size);
    }

    const dragon = createDragon(kit, group(land, peak), calm);

    // The four elements circle the mountain when it wakes, drawn as the
    // Court's emblems draw them.
    const elements = (["earth", "fire", "water", "air"] as const).map(
      (element) => {
        const holder = group(land);
        const drawn = upright(holder, GLYPH_SCALE);

        if (element === "air") {
          mesh(
            raise([windSpiral(1.5)], GLYPH_DEPTH + 1.5),
            outline,
            [0, 0, 0],
            drawn
          );
          mesh(raise(GLYPH_PATHS.air), ELEMENT_COLOURS.air, [0, 0, 0], drawn);
        } else {
          mesh(
            raise(GLYPH_PATHS[element]),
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
      new THREE.TorusGeometry(2.1, 0.02, 6, 64),
      haloLook,
      [0, 0.8, -0.45],
      land
    );

    halo.rotation.x = Math.PI / 2;

    // Light and dark, as the two halves of a yin and yang: they wind out of
    // the mountain like a strand of DNA, then circle above the elements.
    const halves = [yinYangHalf(land, "light"), yinYangHalf(land, "dark")];

    let since = -1;

    return (awake, time) => {
      dragon(awake, time);

      for (const [i, { drawn, holder }] of elements.entries()) {
        const rise = ease(clamp01(awake * 1.6 - i * 0.2));
        const a = time * 0.6 + (i * Math.PI) / 2;

        holder.position.set(
          Math.cos(a) * 2.1,
          0.1 + rise * 0.7 + Math.sin(time * 2 + i) * 0.1,
          -0.45 + Math.sin(a) * 2.1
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
          Math.cos(turn) * radius,
          1.2 + climb * 1.75,
          -0.45 + Math.sin(turn) * radius
        );
        // Each faces out from the axis it winds round
        half.rotation.y = Math.PI / 2 - turn;
        half.scale.setScalar(
          since < 0 ? 0.001 : Math.max(0.001, awake * ease(clamp01(t / 0.4)))
        );
      }
    };
  };

  const kit: Kit = { calm, carve, cloud, mesh, outline, ramp, toon };

  const BUILD: Record<IslandKind, (land: THREE.Group) => Update> = {
    "book-of-shadows": (land) => shadows(kit, land),
    "court-of-draconia": draconia,
    "cove-of-meridia": (land) => meridia(kit, land),
    "kingdom-of-angkoria": (land) => angkoria(kit, land),
    "meadow-of-faeoria": (land) => faeoria(kit, land),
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
    // A small tower crane beside the temple, its hook swinging a block of stone.
    const crane = group(land, [1.68, 0, -0.1]);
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

    top.rotation.y = 0.62;
    mesh(box(2.3, 0.1, 0.12), yellow, [-0.75, 0, 0], top, 1.12);
    mesh(box(0.32, 0.26, 0.26), 0x3b_4a_42, [0.48, -0.05, 0], top, 1.08);
    mesh(cone(0.07, 0.5, 4), yellow, [0, 0.3, 0], top, 1.12);
    const hook = group(top, [-0.62, 0, 0]);

    mesh(tube(0.008, 0.008, 1.1, 4), INK, [0, -0.55, 0], hook);

    const crate = mesh(
      box(0.32, 0.24, 0.26),
      0xe5_d6_ae,
      [0, -1.22, 0],
      hook,
      1.08
    );

    mesh(box(0.04, 0.26, 0.28), 0x8a_6a_3e, [0, 0, 0], crate);

    // The board beside the causeway, and a hard hat on the grass.
    const gate = group(land, [-1.22, 0, 1.28]);

    gate.rotation.y = 0.2;
    board(gate, [0, 0.5, 0], 0.85, 0.65);
    const hat = group(land, [0.75, 0, 1.55]);

    mesh(dome(0.16), yellow, [0, 0.02, 0], hat, 1.08);
    mesh(tube(0.21, 0.21, 0.025, 14), yellow, [0, 0.02, 0], hat, 1.08);

    return (_awake, time) => {
      hook.rotation.z = calm ? 0 : Math.sin(time * 1.3) * 0.12;
      hook.rotation.x = calm ? 0 : Math.cos(time * 1.1) * 0.08;
    };
  };

  const signBarricades = (land: THREE.Group): Update => {
    // Striped sawhorses with blinking lamps either side of the lagoon, so it
    // stays in view, the board behind one and a pennant by the other.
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

    const front = group(land);
    const lamps: THREE.MeshBasicMaterial[] = [];

    for (const [x, z, turn] of [
      [-1.22, 1.42, -0.45],
      [1.5, 1.02, 0.75],
    ] as const) {
      const horse = group(front, [x, 0, z]);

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

    const notice = group(front, [-1.62, 0, 0.72]);

    notice.rotation.y = 0.25;
    board(notice, [0, 0.95, 0], 0.95, 1);
    const pole = group(front, [1.85, 0, 0.75]);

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

    const { main, smaller } = islandRock(island.kind, island.top, island.earth);

    carve(main, [0, 0, 0], land);

    for (const { at, rock } of smaller) {
      carve(rock, at, land);
    }

    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.4;

      mesh(
        new THREE.DodecahedronGeometry(0.22),
        0x9e_b2_7a,
        [Math.cos(a) * 2.1, -1.7 - i * 0.3, Math.sin(a) * 2.1],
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
  // Drawn on the very first frame, then every few
  let shadowsAge = 9;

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

    shadowsAge += 1;

    if (shadowsAge >= (canHover ? 2 : 3)) {
      shadowsAge = 0;
      renderer.shadowMap.needsUpdate = true;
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

      stone.dispose();
      sun.dispose();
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
