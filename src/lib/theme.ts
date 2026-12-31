import { useSyncExternalStore } from "react";

/**
 * Light or Dark Matcha. The page always carries one on <html data-theme>:
 * the inline script in index.html sets it before the first paint, from the
 * visitor's saved choice or else their device's setting. Until they pick
 * one with the toggle, the page keeps following the device.
 *
 * A realm can keep a theme of its own (`ownTheme` in src/realms.ts), chosen
 * by what the visitor does there: it holds on that realm's pages alone, and
 * the site's theme comes back on every other page.
 */
export type Theme = "light" | "dark";

const STORAGE_KEY = "theme";

const darkQuery = () => window.matchMedia?.("(prefers-color-scheme: dark)");

/** The realm open now, when it keeps a theme of its own. */
let openRealm: string | null = null;

const realmKey = (realm: string) => `${STORAGE_KEY}:${realm}`;

const themeIn = (key: string): Theme | null => {
  try {
    const saved = window.localStorage.getItem(key);

    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
};

/** What was chosen for the page open now: its realm's own theme, or the site's. */
const savedTheme = (): Theme | null =>
  (openRealm === null ? null : themeIn(realmKey(openRealm))) ??
  themeIn(STORAGE_KEY);

const currentTheme = (): Theme =>
  document.documentElement.dataset.theme === "dark" ? "dark" : "light";

const listeners = new Set<() => void>();

const apply = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;

  for (const listener of listeners) {
    listener();
  }
};

// The device setting only leads while no choice has been saved.
const followDevice = (event: MediaQueryListEvent) => {
  if (savedTheme() === null) {
    apply(event.matches ? "dark" : "light");
  }
};

const subscribe = (onChange: () => void) => {
  listeners.add(onChange);

  const query = darkQuery();

  query?.addEventListener("change", followDevice);

  return () => {
    listeners.delete(onChange);
    query?.removeEventListener("change", followDevice);
  };
};

export const useTheme = () => useSyncExternalStore(subscribe, currentTheme);

const choose = (key: string, theme: Theme) => {
  try {
    window.localStorage.setItem(key, theme);
  } catch {
    // Not saved, but the page still switches for this visit.
  }

  apply(theme);
};

/** Switches the page and remembers the choice in this browser. */
export const chooseTheme = (theme: Theme) => choose(STORAGE_KEY, theme);

/** Switches the open realm's own theme, and remembers it for its pages alone. */
export const chooseRealmTheme = (theme: Theme) => {
  if (openRealm !== null) {
    choose(realmKey(openRealm), theme);
  }
};

/** Says which realm with its own theme is open, or none, and puts its theme on. */
export const openRealmTheme = (realm: string | null) => {
  if (realm === openRealm) {
    return;
  }

  openRealm = realm;
  apply(savedTheme() ?? (darkQuery()?.matches ? "dark" : "light"));
};
