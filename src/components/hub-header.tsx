import { useState } from "react";
import * as z from "zod/mini";

import { Icon } from "../lib/icon";
import { Link } from "../lib/router";
import { readStored, writeStored } from "../lib/storage";
import { chooseTheme, useTheme } from "../lib/theme";
import { AccountButton } from "./account-button";
import { RealmsIcon } from "./app-icons";
import { HomeLink } from "./home-link";

/**
 * The hub's header, with no bar: it floats over the sky. The way back to
 * irmahs.dev, "Realms" and "by Irma HS" at the top left; the flag, the light/dark button and the account
 * pill at the top right. The hub is in English for now, so the flag doesn't
 * change the words: it flips between the UK's and the US's, for fun.
 */
type Flag = "uk" | "us";

const FLAG_KEY = "realms:flag";
const flagSchema = z.enum(["uk", "us"]);

const UnionFlag = () => (
  <svg
    aria-hidden="true"
    className="round-btn__face"
    height="34"
    viewBox="0 0 60 60"
    width="34"
  >
    <clipPath id="flag-uk">
      <circle cx="30" cy="30" r="30" />
    </clipPath>
    <g clipPath="url(#flag-uk)">
      <rect fill="#012169" height="60" width="60" />
      <path d="M0 0L60 60M60 0L0 60" stroke="#fff" strokeWidth="12" />
      <path d="M0 0L60 60M60 0L0 60" stroke="#c8102e" strokeWidth="5" />
      <path d="M30 0v60M0 30h60" stroke="#fff" strokeWidth="18" />
      <path d="M30 0v60M0 30h60" stroke="#c8102e" strokeWidth="10" />
    </g>
  </svg>
);

const STRIPES = Array.from({ length: 7 }, (_, i) => (i * 2 * 60) / 13);

const STARS = [6, 13, 20, 27].flatMap((y) =>
  (y % 2 === 0 ? [5, 12, 19, 26] : [8.5, 15.5, 22.5]).map((x) => ({ x, y }))
);

const StarsAndStripes = () => (
  <svg
    aria-hidden="true"
    className="round-btn__face"
    height="34"
    viewBox="0 0 60 60"
    width="34"
  >
    <clipPath id="flag-us">
      <circle cx="30" cy="30" r="30" />
    </clipPath>
    <g clipPath="url(#flag-us)">
      <rect fill="#fff" height="60" width="60" />
      {STRIPES.map((y) => (
        <rect fill="#b22234" height="4.67" key={y} width="60" y={y} />
      ))}
      <rect fill="#3c3b6e" height="32.3" width="30" />
      {STARS.map(({ x, y }) => (
        <circle cx={x} cy={y} fill="#fff" key={`${x}-${y}`} r="1.4" />
      ))}
    </g>
  </svg>
);

const FlagButton = () => {
  const [flag, setFlag] = useState<Flag>(() =>
    readStored(FLAG_KEY, flagSchema, () => "uk")
  );

  const next = flag === "uk" ? "us" : "uk";

  return (
    <button
      aria-label={`Switch to the ${next.toUpperCase()} flag`}
      className="round-btn round-btn--flag"
      data-face={flag}
      onClick={() => {
        setFlag(next);
        writeStored(FLAG_KEY, next);
      }}
      title={flag === "uk" ? "Colour, or color?" : "Color, or colour?"}
      type="button"
    >
      <UnionFlag />
      <StarsAndStripes />
    </button>
  );
};

/** Sun in Light Matcha, moon in Dark Matcha; they roll past each other. */
const ThemeButton = () => {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";

  return (
    <button
      aria-label={`Switch to ${next} mode`}
      className="round-btn round-btn--theme"
      data-face={theme}
      onClick={() => {
        // Every colour eases across while the theme changes
        const root = document.documentElement;

        root.classList.add("theming");
        window.setTimeout(() => root.classList.remove("theming"), 500);
        chooseTheme(next);
      }}
      title={`${next} mode`}
      type="button"
    >
      <span className="round-btn__face" data-for="light">
        <Icon name="sun" size={20} />
      </span>
      <span className="round-btn__face" data-for="dark">
        <Icon name="moon" size={20} />
      </span>
    </button>
  );
};

export const HubHeader = ({ name }: { name: string }) => (
  <header className="hub-header">
    <HomeLink />
    <Link className="hub-header__home" href="/">
      <RealmsIcon />
      <span>
        <h1 className="hub-header__name">{name}</h1>
        <span className="hub-header__by">by Irma HS</span>
      </span>
    </Link>
    <div className="hub-header__end">
      <FlagButton />
      <ThemeButton />
      <AccountButton />
    </div>
  </header>
);
