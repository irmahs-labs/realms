import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { ISLANDS, islandAt, nameParts, wrap } from "./hub/islands";
import type { Island } from "./hub/islands";
import { createPainting } from "./hub/painting";
import type { Painting } from "./hub/painting";
import { APP_NAME } from "./lib/brand";
import { Link } from "./lib/router";
import { accountUrl, firstName, useSession } from "./lib/session";
import { chooseTheme, useTheme } from "./lib/theme";

import "@fontsource/alegreya/latin-600-italic.css";
import "@fontsource/cormorant/latin-500.css";
import "@fontsource/jost/latin-400.css";
import "@fontsource/jost/latin-500.css";
import "@fontsource/manufacturing-consent/latin-400.css";
import "@fontsource/playfair-display/latin-400.css";
import "@fontsource/vollkorn/latin-500-italic.css";
import "@fontsource/vollkorn/latin-700.css";
import "@fontsource-variable/playfair/opsz-italic.css";
import "./hub/hub.css";

/**
 * The front page: the realms float in a ring as painted islands, and the one
 * in front makes the whole page its own: the scene, the letters, the
 * buttons. The arrows, the dots, a drag, a flick or a tap on an island turn
 * the ring. The scene itself is src/hub/painting.ts.
 *
 * The hub is in English for now.
 */
const COUNT = ISLANDS.length;

const Drawing = ({
  children,
  className,
  viewBox = "0 0 24 24",
}: {
  children: ReactNode;
  className?: string;
  viewBox?: string;
}) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.6"
    viewBox={viewBox}
  >
    {children}
  </svg>
);

const SUN =
  "M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4";

const MOON = "M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z";

const ThemeTool = () => {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} mode`;

  return (
    <button
      aria-label={label}
      className="tool t-theme"
      onClick={() => chooseTheme(next)}
      title={label}
      type="button"
    >
      <Drawing>
        <path d={theme === "dark" ? SUN : MOON} />
      </Drawing>
    </button>
  );
};

/** To the IrmaHS Labs account page: a figure, or the person's own picture. */
const AccountTool = () => {
  const user = useSession();
  const label = user ? `Signed in as ${firstName(user)}` : "Sign in";

  return (
    <a
      aria-label={label}
      className="tool t-user"
      href={accountUrl(window.location.href)}
      title={label}
    >
      {user?.image ? (
        // Google's picture host refuses requests that carry a referrer
        <img
          alt=""
          className="face"
          referrerPolicy="no-referrer"
          src={user.image}
        />
      ) : (
        <Drawing>
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20.5c0-4.2 3.2-6.5 7.5-6.5s7.5 2.3 7.5 6.5" />
        </Drawing>
      )}
    </a>
  );
};

/** The controls at the top: home, the name, the theme and the account. */
const Top = ({ here }: { here: number }) => (
  <header className="top">
    <a
      aria-label="Back to irmahs.dev"
      className="tool t-home"
      href="https://irmahs.dev"
      title="Back to irmahs.dev"
    >
      <Drawing>
        <path d="M3.5 11 12 3.8 20.5 11M5.8 9.3V20h12.4V9.3M10 20v-5.5h4V20" />
      </Drawing>
    </a>
    <h1 className="logo">{APP_NAME}</h1>
    <span aria-hidden="true" className="count">
      {`0${here + 1} / 0${COUNT}`}
    </span>
    <div className="tools">
      <ThemeTool />
      <AccountTool />
    </div>
  </header>
);

/** The realm in front: its name, and the way in or that there is none yet. */
const Card = ({ island }: { island: Island }) => {
  const [lead, last] = nameParts(island.name);

  return (
    <div className="card">
      <h2 aria-live="polite" className="name">
        <span>{lead}</span> <span>{last}</span>
      </h2>
      {island.href ? (
        <div className="go">
          <Link className="visit" href={island.href}>
            Visit realm{" "}
            <Drawing>
              <path d="M3 12h18M14 5l7 7-7 7" />
            </Drawing>
          </Link>
        </div>
      ) : (
        <p className="busy">
          <span className="soon">
            <Drawing>
              <rect height="10.5" rx="1.5" width="14" x="5" y="10.5" />
              <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 15v2.5" />
            </Drawing>
            Under construction
          </span>
        </p>
      )}
      {island.quiz ? (
        <div className="ask">
          <span className="rule" />
          <a className="quiz" href={island.quiz}>
            Take the quiz
          </a>
        </div>
      ) : null}
    </div>
  );
};

const Turn = ({
  label,
  long,
  onClick,
  short,
  side,
}: {
  label: string;
  /** The arrow's two drawings: each look shows the one that suits it. */
  long: string;
  onClick: () => void;
  short: string;
  side: "next" | "prev";
}) => (
  <button
    aria-label={label}
    className={`turn ${side}`}
    onClick={onClick}
    type="button"
  >
    <Drawing className="short">
      <path d={short} />
    </Drawing>
    <Drawing className="long" viewBox="0 0 120 24">
      <path d={long} />
    </Drawing>
  </button>
);

/** The arrow keys turn the ring, unless someone is typing. */
const useArrowKeys = (turn: (by: number) => void) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.target instanceof HTMLElement &&
          event.target.closest("input, textarea, select"))
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        turn(-1);
      } else if (event.key === "ArrowRight") {
        turn(1);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [turn]);
};

const Hub = () => {
  const theme = useTheme();
  const view = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLElement>(null);
  const painting = useRef<Painting | null>(null);
  // The realm chosen, and the one whose words are showing: a chosen realm's
  // words come in once its scene has mostly arrived
  const [here, setHere] = useState(() => islandAt(window.location.hash));
  const chosen = useRef(here);
  const [isChanging, setIsChanging] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [showsHint, setShowsHint] = useState(false);

  useEffect(() => {
    if (!view.current || !tag.current) {
      return;
    }

    const made = createPainting({
      calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      first: chosen.current,
      night: document.documentElement.dataset.theme === "dark",
      onArrive: (index) => {
        setHere(index);
        setIsChanging(false);
      },
      onChoose: (index) => {
        chosen.current = index;
        setIsChanging(true);
        setShowsHint(false);
        // So that coming back from a realm finds its island in front
        window.history.replaceState(
          window.history.state,
          "",
          `#${ISLANDS[index]?.slug ?? ""}`
        );
      },
      onLoad: (share) =>
        bar.current?.style.setProperty("--done", String(share)),
      onOpen: () => {
        setIsOpen(true);
        setShowsHint(true);
      },
      onTouch: () => setShowsHint(false),
      tag: tag.current,
      view: view.current,
    });

    painting.current = made;

    return () => {
      made.dispose();
      painting.current = null;
    };
  }, []);

  useEffect(() => painting.current?.setNight(theme === "dark"), [theme]);

  useEffect(() => {
    if (!showsHint) {
      return;
    }

    const id = window.setTimeout(() => setShowsHint(false), 5200);

    return () => window.clearTimeout(id);
  }, [showsHint]);

  useEffect(() => {
    const onHash = () => painting.current?.go(islandAt(window.location.hash));

    window.addEventListener("hashchange", onHash);

    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const turn = useCallback(
    (by: number) => painting.current?.go(wrap(chosen.current + by, COUNT)),
    []
  );

  useArrowKeys(turn);

  const island = ISLANDS[here];

  if (!island) {
    return null;
  }

  return (
    <div className="hub">
      {/* The scene is a picture: the names and buttons say it all */}
      <div aria-hidden="true" className="view" ref={view} />
      <div
        className={`stage${theme === "dark" ? " night" : ""}${isChanging ? " swap" : ""}`}
        data-realm={island.look}
      >
        <Top here={here} />
        <main className="hud">
          <Card island={island} />
          <Turn
            label="Previous realm"
            long="M118 12H2M12 2 2 12l10 10"
            onClick={() => turn(-1)}
            short="M15.5 4l-8 8 8 8"
            side="prev"
          />
          <div className="dots">
            {ISLANDS.map((one, index) => (
              <button
                aria-current={index === here}
                aria-label={one.name}
                className="dot"
                key={one.slug}
                onClick={() => painting.current?.go(index)}
                type="button"
              >
                <i />
                <span aria-hidden="true">{one.name}</span>
              </button>
            ))}
          </div>
          <Turn
            label="Next realm"
            long="M2 12h116M108 2l10 10-10 10"
            onClick={() => turn(1)}
            short="M8.5 4l8 8-8 8"
            side="next"
          />
        </main>
      </div>
      <p className={`hint${showsHint ? "" : " gone"}`}>Drag to turn the ring</p>
      <span aria-hidden="true" className="hint tag gone" ref={tag} />
      <div aria-hidden="true" className={`wait${isOpen ? " gone" : ""}`}>
        <span>{APP_NAME}</span>
        <i ref={bar} />
      </div>
    </div>
  );
};

export default Hub;
