import { art } from "./art";
import { grown } from "./motion";
import type { Waking } from "./motion";
import { PIECES } from "./pieces";
import type { LivingLook } from "./pieces";
import { FALLS, FRAG, LAKE, PAD, STEAM, STILL, VERT } from "./shaders";

/**
 * The front island comes to life: its pieces, on the sheet art/a-<look>.webp,
 * are drawn back to front with WebGL, each moving by itself.
 * art/m-<look>.webp says what ripples, glows and twinkles, and holds the
 * island's shadow.
 */

interface Move {
  /**
   * The still point it turns about (in the 1254 px picture), how far
   * (degrees), how fast, how far it slides (across, down, in hundredths), its
   * place in time, and how far from the still point it is fully loose.
   */
  move?: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  kind?: number;
  /** Where falling water ends in mist. */
  end?: readonly [number, number];
}

/** A piece that isn't here stays still. */
const MOVES: Readonly<Record<LivingLook, Readonly<Record<string, Move>>>> = {
  sha: {
    lantern: { move: [396, 200, 5, 1.7, 0, 0, 0, 0.05] },
    moon: { move: [950, 190, 3, 0.7, 0, 0.35, 1, 0.01] },
    star1: { move: [233, 98, 5, 0.8, 0.1, 0.4, 0.4, 0.01] },
    star2: { move: [182, 211, 6, 0.9, 0.1, 0.35, 2.1, 0.01] },
    star3: { move: [307, 172, 6, 0.7, 0.1, 0.35, 3.7, 0.01] },
    steam: { kind: STEAM },
  },
  fae: {
    leavesL: { move: [285, 560, 3.4, 0.95, 0, 0, 0, 0.3] },
    leavesR: { move: [970, 560, 3.4, 0.85, 0, 0, 1.6, 0.3] },
    houses: { kind: STILL },
    flowerL: { move: [190, 800, 4, 1.1, 0, 0, 0.5, 0.14] },
    flowerR: { move: [1068, 800, 4, 1, 0, 0, 2.4, 0.14] },
  },
  ang: {
    poolL: { kind: LAKE },
    poolR: { kind: LAKE },
    fallL: { kind: FALLS },
    fallR: { kind: FALLS },
  },
  mer: {
    coralL: { move: [225, 640, 2.6, 0.9, 0, 0, 0, 0.3] },
    coralR: { move: [1085, 670, 3.4, 1, 0, 0, 1.2, 0.12] },
    fan: { move: [617, 610, 0.7, 0.7, 0, 0.45, 0, 0.3] },
    front: { kind: STILL },
    pearl: { move: [619, 640, 0, 0.7, 0, -0.35, 0.6, 0.01] },
    fallL: { kind: FALLS, end: [278, 992] },
    fallR: { kind: FALLS, end: [944, 992] },
  },
};

interface Wakes extends Waking {
  /** The point it grows from. */
  at?: readonly [number, number];
  /** Its size asleep, across and up. */
  from?: readonly [number, number];
  /** How far off it lies asleep (in the picture's pixels), and turned. */
  off?: readonly [number, number];
  turn?: number;
  fade?: boolean;
  /** The water starts to fall instead. */
  pour?: boolean;
}

/** How a piece wakes when its realm arrives. */
const WAKES: Readonly<Record<LivingLook, Readonly<Record<string, Wakes>>>> = {
  sha: {
    moon: {
      at: [955, 190],
      from: [0.8, 0.8],
      off: [-26, 70],
      turn: -24,
      when: 0.35,
      long: 1.5,
      fade: true,
    },
    star1: {
      at: [234, 99],
      from: [0, 0],
      turn: -120,
      when: 1,
      long: 0.7,
      spring: 1.6,
    },
    star2: {
      at: [183, 211],
      from: [0, 0],
      turn: -120,
      when: 1.25,
      long: 0.7,
      spring: 1.6,
    },
    star3: {
      at: [307, 172],
      from: [0, 0],
      turn: -120,
      when: 1.5,
      long: 0.7,
      spring: 1.6,
    },
    steam: { at: [338, 587], from: [0.5, 0], when: 1.1, long: 1.6, fade: true },
  },
  fae: {
    leavesL: {
      at: [285, 560],
      from: [0.5, 0.5],
      turn: 22,
      when: 0.25,
      long: 1.2,
      spring: 1.2,
    },
    leavesR: {
      at: [970, 560],
      from: [0.5, 0.5],
      turn: -22,
      when: 0.4,
      long: 1.2,
      spring: 1.2,
    },
    flowerL: {
      at: [190, 690],
      from: [0.3, 0.3],
      turn: -80,
      when: 0.8,
      long: 1.1,
      spring: 1.3,
    },
    flowerR: {
      at: [1068, 690],
      from: [0.3, 0.3],
      turn: 80,
      when: 1.05,
      long: 1.1,
      spring: 1.3,
    },
  },
  ang: {
    fallL: { pour: true, when: 0.9, long: 1.5 },
    fallR: { pour: true, when: 1.05, long: 1.5 },
  },
  mer: {
    coralL: {
      at: [225, 640],
      from: [0.6, 0.55],
      when: 0.5,
      long: 1.2,
      spring: 0.9,
    },
    coralR: {
      at: [1085, 670],
      from: [0.5, 0.4],
      when: 0.7,
      long: 1.2,
      spring: 0.9,
    },
    fallL: { pour: true, when: 1, long: 1.4 },
    fallR: { pour: true, when: 1.15, long: 1.4 },
  },
};

type Rgb = readonly [number, number, number];

interface Feel {
  ripple: number;
  /** How strongly things glow, and in what colour. */
  glow: number;
  tint: Rgb;
  /** The shine that passes over it. */
  shine: number;
  candle?: number;
  twinkle?: number;
  /** The cat's, left and right. */
  eyes?: readonly [readonly [number, number], readonly [number, number]];
  /** The shadow: across, down, its colour by day and by night. */
  shade?: readonly [number, number, Rgb, Rgb];
}

const FEEL: Readonly<Record<LivingLook, Feel>> = {
  sha: {
    ripple: 0,
    tint: [1, 0.72, 0.3],
    glow: 0.55,
    shine: 0,
    candle: 1,
    twinkle: 0.55,
    eyes: [
      [884.9, 547.9],
      [914.8, 549.2],
    ],
  },
  fae: {
    ripple: 0,
    tint: [1, 0.8, 0.35],
    glow: 0.4,
    shine: 0,
    candle: 1,
    shade: [0, 0.036, [130, 62, 6], [20, 4, 24]],
  },
  ang: { ripple: 0, tint: [1, 0.75, 0.35], glow: 0.5, shine: 0.25 },
  mer: {
    ripple: 0.0032,
    tint: [1, 0.86, 0.95],
    glow: 0.16,
    shine: 0.6,
    shade: [0, 0.044, [92, 98, 190], [12, 14, 80]],
  },
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const load = async (name: string) => {
  const image = new Image();

  image.src = art(name);
  await image.decode();

  return image;
};

/** One blink, `x` seconds after it begins. */
const shut = (x: number) => Math.max(0, 1 - Math.abs(x / 0.17 - 1) ** 3);

/** How far a cat's eyes are shut: a blink every six seconds or so, and sometimes two. */
const blink = (t: number) => {
  const n = Math.floor(t / 5.6);
  const since = (t % 5.6) - 2 - ((n * 7) % 5) * 0.45;

  return Math.max(shut(since), n % 3 === 1 ? shut(since - 0.45) : 0);
};

const createProgram = (gl: WebGL2RenderingContext) => {
  const program = gl.createProgram();

  for (const [kind, text] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(kind);

    if (!shader) {
      throw new Error("No shader");
    }

    gl.shaderSource(shader, text);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "The shader failed");
    }

    gl.attachShader(program, shader);
  }

  gl.linkProgram(program);

  return program;
};

const addTexture = (
  gl: WebGL2RenderingContext,
  image: HTMLImageElement,
  unit: number
) => {
  const isSheet = unit === 0;

  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, isSheet);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    isSheet ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR
  );

  // The pieces lie 16 px apart on the sheet, so no smaller size than this
  // may be used, or they'd run together
  if (isSheet) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
};

/** An island drawn piece by piece on a canvas. */
export interface Alive {
  canvas: HTMLCanvasElement;
  /** True once the browser has taken the drawing away. */
  isLost: () => boolean;
  /** Fewer pixels, for a device that can't keep up; false once there is nothing left to give. */
  ease: () => boolean;
  /** born: seconds since the island arrived, 0 while it is still asleep. */
  draw: (t: number, height: number, night: number, born: number) => void;
  dispose: () => void;
}

/**
 * Gives back a canvas to lay over the still picture, or null where it can't
 * be drawn. ratio: the island's width over its height. quiet: waited for before
 * each heavy step, so that together they never hold up the page.
 */
export const wake = async (
  look: LivingLook,
  ratio: number,
  quiet: () => Promise<void>
): Promise<Alive | null> => {
  const canvas = document.createElement("canvas");

  canvas.className = "alive";

  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
    premultipliedAlpha: true,
  });

  if (!gl) {
    return null;
  }

  const [sheet, map] = await Promise.all([
    load(`a-${look}`),
    load(`m-${look}`),
  ]);

  await quiet();

  const program = createProgram(gl);

  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  await quiet();
  addTexture(gl, sheet, 0);
  await quiet();
  addTexture(gl, map, 1);

  const spots = new Map<string, WebGLUniformLocation | null>();

  const at = (name: string) => {
    if (!spots.has(name)) {
      spots.set(name, gl.getUniformLocation(program, name));
    }

    return spots.get(name) ?? null;
  };

  const {
    at: pieces,
    box: [x0, y0, w, h],
    sheet: [sheetWidth, sheetHeight],
  } = PIECES[look];

  const feel = FEEL[look];
  const across = (x: number) => (x - x0) / w;
  const down = (y: number) => (y - y0) / h;

  // Everything each piece needs, worked out once
  const layers = Object.entries(pieces).map(
    ([name, [x, y, width, height, sheetX, sheetY]], index) => {
      const { move, kind = 0, end } = MOVES[look][name] ?? {};
      const px = across(x);
      const py = down(y);
      const loose = move || kind === STEAM ? 0.05 : 0;
      const room = end ? 0.11 : loose;

      return {
        cut: [
          sheetX / sheetWidth,
          sheetY / sheetHeight,
          width / sheetWidth,
          height / sheetHeight,
        ],
        end: end ? [across(end[0]), down(end[1])] : [-1, -1],
        isFirst: index === 0,
        kind,
        place: [px, py, width / w, height / h],
        quad:
          index === 0
            ? [-PAD, -PAD, 1 + PAD, 1 + PAD]
            : [
                px - room,
                py - room,
                px + width / w + room,
                py + height / h + room,
              ],
        slide: move
          ? [move[4] / 100, move[5] / 100, move[6], move[7]]
          : [0, 0, 0, 1],
        swing: move
          ? [
              across(move[0]) * ratio,
              down(move[1]),
              (move[2] * Math.PI) / 180,
              move[3],
            ]
          : [0, 0, 0, 0],
        wakes: WAKES[look][name],
      };
    }
  );

  gl.uniform1i(at("art"), 0);
  gl.uniform1i(at("map"), 1);
  gl.uniform1f(at("ratio"), ratio);
  gl.uniform1f(at("glow"), feel.glow);
  gl.uniform1f(at("shine"), feel.shine);
  gl.uniform3fv(at("tint"), feel.tint);
  // Crystal shines all over, the others only where they are gold
  gl.uniform1f(at("allover"), look === "mer" ? 1 : 0);
  gl.uniform2f(at("off"), feel.shade?.[0] ?? 0, feel.shade?.[1] ?? 0);
  gl.uniform1f(at("candle"), feel.candle ?? 0);
  gl.uniform1f(at("twinkle"), feel.twinkle ?? 0);

  if (feel.eyes) {
    const [left, right] = feel.eyes;

    gl.uniform4f(
      at("eyes"),
      across(left[0]),
      down(left[1]),
      across(right[0]),
      down(right[1])
    );
    gl.uniform2f(at("eye"), 11.5 / w, 8 / h);
  }

  /** How a waking piece stands at this moment. */
  const pose = (wakes: Wakes | undefined, born: number) => {
    const g = wakes ? grown(wakes, born) : 1;

    const {
      at: spot,
      from = [1, 1],
      off = [0, 0],
      turn = 0,
    } = wakes && !wakes.pour ? wakes : {};

    const along = wakes ? clamp((born - wakes.when) / wakes.long) : 1;
    const fades = wakes && !wakes.pour && (wakes.fade || from[0] === 0);

    gl.uniform4f(
      at("grow"),
      spot ? across(spot[0]) * ratio : 0,
      spot ? down(spot[1]) : 0,
      Math.max(0.001, from[0] + (1 - from[0]) * g),
      Math.max(0.001, from[1] + (1 - from[1]) * g)
    );
    gl.uniform2f(at("lie"), (off[0] / h) * (1 - g), (off[1] / h) * (1 - g));
    gl.uniform1f(at("turn"), ((turn * Math.PI) / 180) * (1 - g));
    gl.uniform1f(at("fade"), fades ? Math.min(1, along * 2.5) : 1);
    gl.uniform1f(at("pour"), wakes?.pour ? 2.2 * along : 2.2);
  };

  const shadow = (night: number, born: number) => {
    if (!feel.shade) {
      gl.uniform4f(at("shade"), 0, 0, 0, 0);

      return;
    }

    const { 2: day, 3: dark } = feel.shade;
    const mix = (i: 0 | 1 | 2) => (day[i] + (dark[i] - day[i]) * night) / 255;

    gl.uniform4f(
      at("shade"),
      mix(0),
      mix(1),
      mix(2),
      (look === "mer" ? 0.34 : 0.42) * clamp((born - 0.6) / 1.3)
    );
  };

  let lost = false;
  let sharpness = 1;

  canvas.addEventListener("webglcontextlost", () => {
    lost = true;
  });

  return {
    canvas,
    dispose: () => {
      canvas.remove();
      // Browsers keep only so many of these, so give this one back now
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    draw: (t, height, night, born) => {
      const tall = Math.min(
        1500,
        Math.round(
          height *
            (1 + 2 * PAD) *
            Math.min(window.devicePixelRatio, 2) *
            sharpness
        )
      );

      const wide = Math.round(tall * ratio);

      if (canvas.height !== tall || canvas.width !== wide) {
        canvas.width = wide;
        canvas.height = tall;
        gl.viewport(0, 0, wide, tall);
      }

      gl.uniform1f(at("t"), t % 3600);
      gl.uniform1f(at("born"), born);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // The cat opens its eyes a little after the island wakes
      const lid = feel.eyes
        ? Math.max(blink(t), 1 - clamp((born - 1.9) / 0.4))
        : 0;

      for (const layer of layers) {
        gl.uniform4fv(at("quad"), layer.quad);
        gl.uniform4fv(at("place"), layer.place);
        gl.uniform4fv(at("cut"), layer.cut);
        gl.uniform4fv(at("a"), layer.swing);
        gl.uniform4fv(at("b"), layer.slide);
        gl.uniform1i(at("kind"), layer.kind);
        gl.uniform2fv(at("end"), layer.end);
        pose(layer.wakes, born);

        // The first layer is the island itself: its shadow, its ripple
        if (layer.isFirst) {
          gl.uniform1f(at("ripple"), feel.ripple);
          gl.uniform1f(at("lid"), lid);
          shadow(night, born);
        } else {
          gl.uniform1f(at("ripple"), 0);
          gl.uniform1f(at("lid"), 0);
          gl.uniform4f(at("shade"), 0, 0, 0, 0);
        }

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
    ease: () => {
      sharpness *= 0.72;

      return sharpness > 0.45;
    },
    isLost: () => lost,
  };
};
