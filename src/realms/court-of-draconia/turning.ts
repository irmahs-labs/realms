import { useLayoutEffect, useRef } from "react";

import { ease, momentAt, silhouetteOf } from "./transformation";
import type { Silhouette } from "./transformation";

/** From one form to the other, in milliseconds. */
const DURATION = 1900;

/** The light is drawn small and soft, and stretched over the niche. */
const GRID = 300;

type Colour = readonly [number, number, number];

interface Scene {
  context: CanvasRenderingContext2D;
  frame: ImageData;
  dragon: Silhouette;
  human: Silhouette;
  /** The colour in the heart of the light, and at its edge. */
  core: Colour;
  rim: Colour;
}

/** A CSS colour as red, green and blue. */
const readColour = (colour: string): Colour => {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;

  const context = canvas.getContext("2d");

  if (!context) {
    return [255, 255, 255];
  }

  context.fillStyle = colour.trim();
  context.fillRect(0, 0, 1, 1);

  const [red = 255, green = 255, blue = 255] = context.getImageData(
    0,
    0,
    1,
    1
  ).data;

  return [red, green, blue];
};

/** A statue's shape, exactly where the page draws it in the niche. */
const readSilhouette = (
  image: HTMLImageElement,
  width: number,
  height: number,
  scale: number
): Silhouette | null => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    return null;
  }

  // The same sums as object-fit: contain, clear of the padding
  const boxHeight =
    image.offsetHeight -
    Number(getComputedStyle(image).paddingBottom.replace("px", ""));

  const fit = Math.min(
    image.offsetWidth / image.naturalWidth,
    boxHeight / image.naturalHeight
  );

  const drawnWidth = image.naturalWidth * fit;
  const drawnHeight = image.naturalHeight * fit;
  context.drawImage(
    image,
    (image.offsetLeft + (image.offsetWidth - drawnWidth) / 2) * scale,
    (image.offsetTop + (boxHeight - drawnHeight) / 2) * scale,
    drawnWidth * scale,
    drawnHeight * scale
  );

  return silhouetteOf(
    context.getImageData(0, 0, width, height).data,
    width,
    height
  );
};

const setScene = (
  canvas: HTMLCanvasElement,
  dragonImage: HTMLImageElement,
  humanImage: HTMLImageElement
): Scene | null => {
  const scale = GRID / Math.max(canvas.offsetWidth, canvas.offsetHeight, 1);
  const width = Math.max(1, Math.round(canvas.offsetWidth * scale));
  const height = Math.max(1, Math.round(canvas.offsetHeight * scale));
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  const dragon = readSilhouette(dragonImage, width, height, scale);
  const human = readSilhouette(humanImage, width, height, scale);

  if (!(context && dragon && human)) {
    return null;
  }

  const style = getComputedStyle(canvas);

  return {
    context,
    core: readColour(style.getPropertyValue("--light-core")),
    dragon,
    frame: context.createImageData(width, height),
    human,
    rim: readColour(style.getPropertyValue("--light-rim")),
  };
};

/** One frame of the light, `time` seconds in. */
const paint = (scene: Scene, progress: number, time: number) => {
  const { context, core, dragon, frame, human, rim } = scene;
  const { data, height, width } = frame;
  const { lit, melt } = momentAt(progress);
  // The edge ripples most halfway, when it is neither one nor the other
  const between = Math.sin(Math.PI * melt);

  for (let y = 0; y < height; y += 1) {
    const climbed = 1 - y / height;

    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;

      const ripple =
        Math.sin(x * 0.09 + time * 3.1) +
        Math.sin(y * 0.11 - time * 4.3) +
        Math.sin((x + y) * 0.06 + time * 2.3);

      const depth =
        (dragon.distances[index] ?? 0) * (1 - melt) +
        (human.distances[index] ?? 0) * melt +
        between * (3 + ripple * 1.6);

      // The light climbs from the feet, its front as uneven as a flame
      const front = lit * 1.5 - 0.25 + ripple * 0.035;
      const reached = 1 - ease(front - 0.12, front + 0.12, climbed);
      const body = ease(-1, 1, depth);
      const halo = depth < 0 ? Math.exp(depth / 9) * 0.6 : 0.6;

      // Brighter towards the middle, with slow currents running through it
      const current =
        Math.sin(x * 0.05 + ripple * 0.9 - time * 1.7) *
        Math.sin(y * 0.045 + ripple * 0.7 + time * 2.6);

      const heart = ease(0, 34, depth + 9) * (0.74 + 0.26 * current);

      const pixel = index * 4;
      data[pixel] = rim[0] + (core[0] - rim[0]) * heart;
      data[pixel + 1] = rim[1] + (core[1] - rim[1]) * heart;
      data[pixel + 2] = rim[2] + (core[2] - rim[2]) * heart;
      data[pixel + 3] = 255 * reached * Math.max(body, halo);
    }
  }

  context.putImageData(frame, 0, 0);
};

/** Shows a statue behind the light, whichever form was asked for. */
const stand = (image: HTMLImageElement, shown: boolean, solid: number) => {
  image.style.visibility = shown ? "visible" : "hidden";
  image.style.opacity = String(solid);
};

/** Leaves a statue to the page's own styles again. */
const release = (image: HTMLImageElement) => {
  image.style.visibility = "";
  image.style.opacity = "";
};

/**
 * Turns a Court member from one form to the other through light. Pressed
 * again halfway, it goes back the way it came. With less motion asked for,
 * or if the light can't be drawn, the forms just change places.
 */
export const useTurning = (human: boolean) => {
  const dragonRef = useRef<HTMLImageElement>(null);
  const humanRef = useRef<HTMLImageElement>(null);
  const lightRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(human ? 1 : 0);

  // Before the page is painted, so the new form never flashes first
  useLayoutEffect(() => {
    const target = human ? 1 : 0;
    const dragonImage = dragonRef.current;
    const humanImage = humanRef.current;
    const light = lightRef.current;

    if (
      progressRef.current === target ||
      !(dragonImage && humanImage && light)
    ) {
      return;
    }

    let frame = 0;
    let stopped = false;

    const settle = () => {
      progressRef.current = target;
      release(dragonImage);
      release(humanImage);
      light.getContext("2d")?.clearRect(0, 0, light.width, light.height);
    };

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      settle();

      return;
    }

    const show = () => {
      const moment = momentAt(progressRef.current);
      stand(dragonImage, !moment.human, moment.solid);
      stand(humanImage, moment.human, moment.solid);
    };

    const run = (scene: Scene) => {
      let last = performance.now();

      const step = (now: number) => {
        const moved = Math.min(now - last, 50) / DURATION;
        last = now;
        progressRef.current = human
          ? Math.min(1, progressRef.current + moved)
          : Math.max(0, progressRef.current - moved);

        if (progressRef.current === target) {
          settle();

          return;
        }

        show();
        paint(scene, progressRef.current, now / 1000);
        frame = requestAnimationFrame(step);
      };

      frame = requestAnimationFrame(step);
    };

    const start = async () => {
      try {
        await Promise.all([dragonImage.decode(), humanImage.decode()]);

        if (stopped) {
          return;
        }

        const scene = setScene(light, dragonImage, humanImage);

        if (scene) {
          run(scene);
        } else {
          settle();
        }
      } catch {
        if (!stopped) {
          settle();
        }
      }
    };

    show();
    void start();

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [human]);

  return { dragonRef, humanRef, lightRef };
};
