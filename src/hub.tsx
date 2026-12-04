import { useEffect, useRef, useState } from "react";

import { HubHeader } from "./components/hub-header";
import { ISLANDS, turnTo, wrap } from "./hub/islands";
import type { Sky } from "./hub/sky";
import { APP_NAME } from "./lib/brand";
import { Icon } from "./lib/icon";
import { Link } from "./lib/router";
import { useTheme } from "./lib/theme";
import { REALMS } from "./realms";

/**
 * The front page: the realms float in the sky as toy islands on a ring. The
 * arrows, the dots, a swipe or a tap on an island turn it; the island facing
 * you wakes when hovered or tapped. Three.js loads only here, after the page
 * is drawn. Where WebGL isn't available, the realms are listed as cards.
 *
 * The hub is in English for now.
 */
const COUNT = ISLANDS.length;

// Three.js comes with the sky, so it loads only on the hub
const loadSky = () => import("./hub/sky");

const Arrow = ({ back }: { back?: boolean }) => (
  <svg
    aria-hidden="true"
    fill="none"
    height="22"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    viewBox="0 0 24 24"
    width="22"
  >
    <path d={back ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
  </svg>
);

/** The cards the hub showed before the sky: kept for when WebGL isn't there. */
const RealmCards = () => (
  <main className="page">
    <ul className="realm-list">
      {REALMS.map((realm) => (
        <li key={realm.slug}>
          <Link className="realm-card" href={`/${realm.slug}`}>
            <span className="legend">{realm.legend}</span>
            <realm.Icon />
            <h2 className="display realm-card__name">
              {realm.name.en}
              <Icon name="arrow" size={20} />
            </h2>
            <p className="realm-card__blurb">{realm.blurb.en}</p>
          </Link>
        </li>
      ))}
    </ul>
  </main>
);

export const Hub = () => {
  const theme = useTheme();
  const canvas = useRef<HTMLCanvasElement>(null);
  const sky = useRef<Sky | null>(null);
  // Where the ring was turned to before the sky had loaded
  const turned = useRef(0);
  const [step, setStep] = useState(0);
  const [state, setState] = useState<"waking" | "ready" | "failed">("waking");
  useEffect(() => {
    let cancelled = false;
    let built: Sky | null = null;

    const wake = async () => {
      try {
        const { createSky } = await loadSky();

        if (cancelled || !canvas.current) {
          return;
        }

        built = createSky(canvas.current, {
          islands: ISLANDS,
          onPick: (index) => setStep((now) => turnTo(now, index, COUNT)),
          onSwipe: (direction) => setStep((now) => now + direction),
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches,
          // The theme the page opened in, so the sky doesn't fade into it
          theme:
            document.documentElement.dataset.theme === "dark"
              ? "dark"
              : "light",
        });
        built?.turn(turned.current);
        sky.current = built;
        setState(built ? "ready" : "failed");
      } catch {
        if (!cancelled) {
          setState("failed");
        }
      }
    };

    // wake() catches its own failures
    void wake();

    return () => {
      cancelled = true;
      built?.dispose();
      sky.current = null;
    };
  }, []);

  // The sky follows the ring's step and the theme
  useEffect(() => {
    turned.current = step;
    sky.current?.turn(step);
  }, [step]);
  useEffect(() => sky.current?.setTheme(theme), [theme]);

  // The arrow keys turn the ring, unless someone is typing
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select")
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        setStep((now) => now - 1);
      } else if (event.key === "ArrowRight") {
        setStep((now) => now + 1);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (state === "failed") {
    return (
      <>
        <HubHeader name={APP_NAME} />
        <RealmCards />
      </>
    );
  }

  const facing = wrap(step, COUNT);
  const island = ISLANDS[facing];

  return (
    <div className="hub">
      <HubHeader name={APP_NAME} />
      <main className="hub__sky">
        {/* The sky is a picture: the names and buttons below say it all */}
        <div aria-hidden="true" className="hub__canvas">
          <canvas ref={canvas} />
        </div>
        {state === "waking" ? (
          <p className="hub__waking">waking up the sky…</p>
        ) : null}
        <div className="hub__hud">
          <div className="hub__row">
            <button
              aria-label="Previous realm"
              className="round-btn"
              onClick={() => setStep((now) => now - 1)}
              type="button"
            >
              <Arrow back />
            </button>
            <div className="hub__card">
              <h2 aria-live="polite" className="hub__name">
                {island?.name}
              </h2>
              {island?.href ? (
                <Link
                  className="btn btn--primary hub__visit"
                  href={island.href}
                >
                  visit realm
                </Link>
              ) : (
                <span className="hub__soon">
                  <svg
                    aria-hidden="true"
                    fill="none"
                    height="18"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    width="18"
                  >
                    <path d="M12 3l10 17H2z" />
                    <path d="M12 10v4M12 17.5v.01" />
                  </svg>
                  under construction
                </span>
              )}
              {island?.quiz ? (
                <a className="hub__quiz" href={island.quiz}>
                  take the quiz
                </a>
              ) : null}
            </div>
            <button
              aria-label="Next realm"
              className="round-btn"
              onClick={() => setStep((now) => now + 1)}
              type="button"
            >
              <Arrow />
            </button>
          </div>
          <div className="hub__dots">
            {ISLANDS.map((one, index) => (
              <button
                aria-current={index === facing}
                aria-label={one.name}
                className="hub__dot"
                key={one.kind}
                onClick={() => setStep((now) => turnTo(now, index, COUNT))}
                type="button"
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};
