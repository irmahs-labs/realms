// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Header } from "./header";

// The account pill asks who is signed in: nobody, here
vi.stubGlobal(
  "fetch",
  vi.fn().mockResolvedValue(Response.json({ account: null }))
);

// React's flag for act(), as a test runner sets it
Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

afterEach(() => {
  document.body.innerHTML = "";
});

/** The first button of the header: where it goes, and in which tab. */
const firstLink = (home?: string) => {
  const page = document.createElement("div");

  document.body.append(page);
  act(() =>
    createRoot(page).render(
      <Header icon={null} name="A page" href="/" home={home} />
    )
  );

  const link = page.querySelector("header a");

  return {
    href: link?.getAttribute("href"),
    label: link?.getAttribute("aria-label"),
    target: link?.getAttribute("target"),
  };
};

describe("Header", () => {
  it("goes back to irmahs.dev from the hub, in the same tab", () => {
    expect(firstLink()).toEqual({
      href: "https://irmahs.dev",
      label: "Back to irmahs.dev",
      target: null,
    });
  });

  it("goes back to the hub from a page under it", () => {
    expect(firstLink("Every page")).toEqual({
      href: "/",
      label: "Every page",
      target: null,
    });
  });
});
