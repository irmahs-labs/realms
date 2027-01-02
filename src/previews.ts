import { APP_NAME } from "./lib/brand.ts";
import type { LinkPreview } from "./lib/link-preview";

const BOOK = `Book of Shadows · ${APP_NAME}`;

const COURT = `Court of Draconia · ${APP_NAME}`;

/**
 * Every realm page's own link preview, in English. Names are repeated here
 * because vite.config.ts can't load the realms: a test keeps them in step,
 * and fails for a page with none. Each has a screenshot at
 * public/previews/<path>.jpg.
 */
export const PREVIEWS: readonly LinkPreview[] = [
  {
    alt: "Today in the book: the moon, the next sabbat, the lunar year and a card of the day to pull",
    description:
      "Your witch profile: the moon tonight, the Wheel of the Year, your birth chart and your numbers. Brew potions and write spells.",
    path: "/book-of-shadows",
    title: BOOK,
  },
  {
    alt: "A birth chart as a wheel of signs and houses, with the list of where each planet was",
    description:
      "Your birth chart, your numbers and your lunar animal, from when and where you were born.",
    path: "/book-of-shadows/birth-chart",
    title: `Birth chart · ${BOOK}`,
  },
  {
    alt: "Tonight’s moon, a waning crescent, beside a calendar of the month’s phases",
    description:
      "Tonight’s moon, the month’s phases and the eight sabbats of the year.",
    path: "/book-of-shadows/moon",
    title: `Moon and sabbats · ${BOOK}`,
  },
  {
    alt: "The sign each planet is in today, beside the year’s retrogrades",
    description: "Where the planets are today, and the year’s retrogrades.",
    path: "/book-of-shadows/sky",
    title: `Sky · ${BOOK}`,
  },
  {
    alt: "The Moon, chosen from the major arcana, with its reading",
    description: "Draw a card, or choose one, and read what it says.",
    path: "/book-of-shadows/tarot",
    title: `Tarot · ${BOOK}`,
  },
  {
    alt: "Elderberry, lemon and rosehip picked from the pantry, ready to brew",
    description:
      "Brew real wellness shots and teas, and put your name in the grimoire.",
    path: "/book-of-shadows/potion-brewing",
    title: `Potion Brewing · ${BOOK}`,
  },
  {
    alt: "Two rhyming lines rated a legendary spell, beside the tiers a spell can reach",
    description:
      "Write two rhyming lines: the better the rhyme, the stronger the spell.",
    path: "/book-of-shadows/spell-creator",
    title: `Spell Creator · ${BOOK}`,
  },
  {
    alt: "How two people match, by their charts, their numbers and their animals",
    description:
      "A partner, a friend or a crush: how the two of you match, by your charts, your numbers and your animals.",
    path: "/book-of-shadows/compatibility",
    title: `Compatibility calculator · ${BOOK}`,
  },
  {
    alt: "Six dragons of every colour around a shining star",
    description:
      "The dragon realm. Become a draconoid with an element, an affinity and a role, meet everyone else’s, and unleash duo ultimates.",
    path: "/court-of-draconia",
    title: COURT,
  },
  {
    alt: "A draconoid’s portrait in a bronze frame, beside the choices that make it",
    description: "Half human, half dragon: choose your magic.",
    path: "/court-of-draconia/draconoid",
    title: `Your draconoid · ${COURT}`,
  },
  {
    alt: "The hall, with a draconoid’s card under the elements to filter by",
    description: "Everyone’s draconoids, newest first.",
    path: "/court-of-draconia/hall",
    title: `The hall · ${COURT}`,
  },
  {
    alt: "A wheel of the eight elements, light and dark, with water and fire making a geyser",
    description: "Two draconoids, one power. What would yours unleash?",
    path: "/court-of-draconia/ultimates",
    title: `Duo ultimates · ${COURT}`,
  },
];
