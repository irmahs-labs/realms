import { afterEach, describe, expect, it, vi } from "vitest";

import { answerSchema, askOpenMeteo, placesIn } from "./places";

/** Open-Meteo's answer for "Phnom Penh", cut down to what is read. */
const PHNOM_PENH = {
  results: [
    {
      admin1: "Phnom Penh",
      country: "Cambodia",
      latitude: 11.56245,
      longitude: 104.91601,
      name: "Phnom Penh",
      timezone: "Asia/Phnom_Penh",
    },
    {
      admin1: "Phnom Penh",
      country: "Cambodia",
      latitude: 11.58963,
      longitude: 104.8692,
      name: "Phnom Penh Thmei",
      timezone: "Asia/Phnom_Penh",
    },
    { latitude: 0, longitude: 0, name: "Nowhere", timezone: "Mars/Olympus" },
  ],
};

describe("placesIn", () => {
  it("names the place by town, region and country, without saying it twice", () => {
    expect(placesIn(answerSchema.parse(PHNOM_PENH))).toEqual([
      {
        lat: 11.56,
        lon: 104.92,
        name: "Phnom Penh, Cambodia",
        timeZone: "Asia/Phnom_Penh",
      },
      {
        lat: 11.59,
        lon: 104.87,
        name: "Phnom Penh Thmei, Phnom Penh, Cambodia",
        timeZone: "Asia/Phnom_Penh",
      },
    ]);
  });

  it("finds nothing in an answer with no results", () => {
    expect(placesIn(answerSchema.parse({}))).toEqual([]);
  });
});

describe("askOpenMeteo", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends Open-Meteo only the town, and reads its answer", async () => {
    const fetch = vi.fn((_url: string, _init?: RequestInit) =>
      Promise.resolve(Response.json(PHNOM_PENH))
    );

    vi.stubGlobal("fetch", fetch);

    const places = await askOpenMeteo("Phnom Penh");
    const [url, init] = fetch.mock.calls[0] ?? [];

    expect(places?.[0]?.name).toBe("Phnom Penh, Cambodia");
    expect(url).toBe(
      "https://geocoding-api.open-meteo.com/v1/search?name=Phnom%20Penh&count=8&language=en&format=json"
    );
    expect(init?.headers).toBeUndefined();
  });

  it("gives null when Open-Meteo can't be had", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("offline")))
    );

    expect(await askOpenMeteo("Kampot")).toBeNull();
  });
});
