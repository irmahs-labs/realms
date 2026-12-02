import * as z from "zod/mini";

import { fetchParsed } from "../../lib/fetch-parsed";
import type { Place } from "./places";

/**
 * Any other town on the Earth is asked of this site's server, which asks
 * Open-Meteo (server/places.ts): the browser never reaches Open-Meteo
 * itself. Only what is typed in the birthplace field is sent, in the body
 * rather than the address, and never the birth date.
 */
export const PLACES_PATH = "/api/book-of-shadows/places";

/** Longer than any town's name; more is refused. */
export const MAX_QUERY_LENGTH = 100;

export const placeRequest = z.object({
  query: z.string().check(z.minLength(2), z.maxLength(MAX_QUERY_LENGTH)),
});

export const placeAnswer = z.object({
  places: z.array(
    z.object({
      lat: z.number(),
      lon: z.number(),
      name: z.string(),
      timeZone: z.string(),
    })
  ),
});

export type PlaceAnswer = z.infer<typeof placeAnswer>;

/** Towns matching `query`, or null when the search cannot be had. */
export const searchPlaces = async (
  query: string,
  signal: AbortSignal
): Promise<Place[] | null> => {
  const answer = await fetchParsed(PLACES_PATH, placeAnswer, {
    body: JSON.stringify({
      query: query.trim().slice(0, MAX_QUERY_LENGTH),
    }),
    headers: { "content-type": "application/json" },
    method: "POST",
    signal,
  });

  return answer?.places ?? null;
};
