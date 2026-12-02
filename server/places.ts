import * as z from "zod/mini";

import { fetchParsed } from "../src/lib/fetch-parsed";
import type { Place } from "../src/realms/book-of-shadows/places";
import { isTimeZone } from "../src/realms/book-of-shadows/time";

/**
 * Any town on the Earth, from Open-Meteo's free geocoding (GeoNames' data,
 * no key): its coordinates and its time zone, so nobody has to type them
 * in. This server asks, not the visitor's browser, so Open-Meteo hears only
 * the letters typed in the birthplace field: never the visitor's address,
 * and never the birth date.
 */
const ENDPOINT = "https://geocoding-api.open-meteo.com/v1/search";

/** How long Open-Meteo has to answer before the field says it can't search. */
const TIMEOUT_MS = 4000;

export const answerSchema = z.object({
  results: z.optional(
    z.array(
      z.object({
        admin1: z.optional(z.string()),
        country: z.optional(z.string()),
        latitude: z.number(),
        longitude: z.number(),
        name: z.string(),
        timezone: z.optional(z.string()),
      })
    )
  ),
});

export type GeocodingAnswer = z.infer<typeof answerSchema>;

/**
 * The places in an answer, named "Kampot, Kampot, Cambodia" → "Kampot,
 * Cambodia": the region only where it adds something. Any without a time
 * zone the browser knows are left out.
 */
export const placesIn = (answer: GeocodingAnswer): Place[] =>
  (answer.results ?? []).flatMap((result) => {
    const timeZone = result.timezone ?? "";

    if (!isTimeZone(timeZone)) {
      return [];
    }

    const parts = [
      result.name,
      result.admin1 === result.name ? undefined : result.admin1,
      result.country,
    ].filter((part) => part !== undefined && part !== "");

    return [
      {
        lat: Math.round(result.latitude * 100) / 100,
        lon: Math.round(result.longitude * 100) / 100,
        name: parts.join(", "),
        timeZone,
      },
    ];
  });

/** Towns matching a query; null when they can't be had. */
export type SearchPlaces = (query: string) => Promise<Place[] | null>;

/** Asks Open-Meteo for towns matching `query`, from this server. */
export const askOpenMeteo: SearchPlaces = async (query) => {
  const url = `${ENDPOINT}?name=${encodeURIComponent(query)}&count=8&language=en&format=json`;

  const answer = await fetchParsed(url, answerSchema, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  return answer ? placesIn(answer) : null;
};
