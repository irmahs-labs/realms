import { afterEach, describe, expect, it, vi } from "vitest";

import { searchPlaces } from "./place-search";
import { localMatches, plain } from "./places";

describe("searchPlaces", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("asks this site's server for the town, in the body, and reads its answer", async () => {
    const fetch = vi.fn((_url: string, _init?: RequestInit) =>
      Promise.resolve(
        Response.json({
          places: [
            {
              lat: 11.56,
              lon: 104.92,
              name: "Phnom Penh, Cambodia",
              timeZone: "Asia/Phnom_Penh",
            },
          ],
        })
      )
    );

    vi.stubGlobal("fetch", fetch);

    const places = await searchPlaces(
      " Phnom Penh ",
      new AbortController().signal
    );

    expect(places?.[0]?.name).toBe("Phnom Penh, Cambodia");
    expect(fetch.mock.calls[0]?.[0]).toBe("/api/book-of-shadows/places");
    expect(fetch.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(fetch.mock.calls[0]?.[1]?.body).toBe('{"query":"Phnom Penh"}');
  });

  it("gives null when the search cannot be had", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("offline")))
    );

    expect(
      await searchPlaces("Kampot", new AbortController().signal)
    ).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json({}, { status: 500 })))
    );

    expect(
      await searchPlaces("Kampot", new AbortController().signal)
    ).toBeNull();
  });
});

describe("localMatches", () => {
  it("finds listed places as they are typed, accents or not", () => {
    expect(localMatches("phnom").map((place) => place.name)).toEqual([
      "Phnom Penh, Cambodia",
    ]);
    expect(localMatches("sao p")[0]?.name).toBe("São Paulo, Brazil");
    expect(plain("  Liège ")).toBe("liege");
  });

  it("puts the names that start with it first, and waits for two letters", () => {
    expect(localMatches("par")[0]?.name).toBe("Paris, France");
    expect(localMatches("p")).toEqual([]);
  });
});
