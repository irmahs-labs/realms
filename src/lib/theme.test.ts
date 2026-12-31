// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";

import { chooseRealmTheme, chooseTheme, openRealmTheme } from "./theme";

const shown = () => document.documentElement.dataset.theme;

beforeEach(() => {
  localStorage.clear();
  openRealmTheme(null);
  chooseTheme("light");
});

describe("a realm's own theme", () => {
  it("is the site's until something is chosen there", () => {
    chooseTheme("dark");
    openRealmTheme("court");

    expect(shown()).toBe("dark");
  });

  it("holds on the realm's pages alone, and comes back with them", () => {
    openRealmTheme("court");
    chooseRealmTheme("dark");
    expect(shown()).toBe("dark");

    openRealmTheme(null);
    expect(shown()).toBe("light");

    openRealmTheme("court");
    expect(shown()).toBe("dark");
  });

  it("changes nothing while no such realm is open", () => {
    chooseRealmTheme("dark");

    expect(shown()).toBe("light");
  });
});
