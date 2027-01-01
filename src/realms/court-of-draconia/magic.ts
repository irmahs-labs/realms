import type { Language } from "../../lib/language";
import { duoOf } from "./rules";
import type {
  Affinity,
  Being,
  DuoKind,
  Element,
  Role,
  SamePair,
  Tier,
} from "./rules";

/** A line in each of the site's languages. */
export type Words = Readonly<Record<Language, string>>;

const w = (en: string, fr: string): Words => ({ en, fr });

/**
 * The Elemental Magic System: the world of the Court of Draconia. Every
 * colour is fixed, as artwork: the element takes most of a draconoid's
 * emblem, the affinity its accents, the tier only the trim.
 */

export interface ElementInfo {
  name: Words;
  /** The form every draconoid of the element can use. */
  base: Words;
  /** Its colour on an emblem. */
  colour: string;
  /** The season of the Court member who wields it. */
  season: Words;
}

export const ELEMENT_INFO: Readonly<Record<Element, ElementInfo>> = {
  air: {
    base: w("Wind", "Vent"),
    colour: "#e0a72c",
    name: w("Air", "Air"),
    season: w("autumn", "automne"),
  },
  earth: {
    base: w("Ground", "Sol"),
    colour: "#4b7d2a",
    name: w("Earth", "Terre"),
    season: w("spring", "printemps"),
  },
  fire: {
    base: w("Flame", "Flamme"),
    colour: "#b5372f",
    name: w("Fire", "Feu"),
    season: w("summer", "été"),
  },
  water: {
    base: w("Wave", "Vague"),
    colour: "#2f68b3",
    name: w("Water", "Eau"),
    season: w("winter", "hiver"),
  },
};

export interface AffinityInfo {
  name: Words;
  /** How it goes after an element: "dark fire", "feu d'ombre". */
  of: Words;
  /** What it leans toward. */
  about: Words;
  colour: string;
}

export const AFFINITY_INFO: Readonly<Record<Affinity, AffinityInfo>> = {
  dark: {
    about: w(
      "Moves inward: depth, density, what is hidden.",
      "Va vers l’intérieur : la profondeur, la densité, ce qui est caché."
    ),
    colour: "#16130f",
    name: w("Dark", "Ombre"),
    of: w("dark", "d’ombre"),
  },
  light: {
    about: w(
      "Moves outward: growth, release, radiance.",
      "Va vers l’extérieur : la croissance, la libération, le rayonnement."
    ),
    colour: "#fffaf0",
    name: w("Light", "Lumière"),
    of: w("light", "de lumière"),
  },
};

export interface TierInfo {
  name: Words;
  /** Its trim on an emblem; multichrome shifts through every colour. */
  colour: string;
}

export const TIER_INFO: Readonly<Record<Tier, TierInfo>> = {
  bronze: { colour: "#a8682e", name: w("Bronze", "Bronze") },
  gold: { colour: "#d6ae36", name: w("Gold", "Or") },
  multichrome: { colour: "#9b7fd4", name: w("Multichrome", "Multichrome") },
  silver: { colour: "#b8bcc6", name: w("Silver", "Argent") },
};

/** A light power and its mirrored dark one. */
export interface Mirror {
  light: Words;
  dark: Words;
  /** What sets them apart: "life growing vs life decaying". */
  mirror: Words;
}

const m = (light: Words, dark: Words, mirror: Words): Mirror => ({
  dark,
  light,
  mirror,
});

/** Each element's three specializations, light and dark. */
export const POWERS: Readonly<Record<Element, readonly Mirror[]>> = {
  air: [
    m(
      w("Gravity", "Gravité"),
      w("Void", "Vide"),
      w("weight vs emptiness", "le poids contre le vide")
    ),
    m(
      w("Smoke", "Fumée"),
      w("Cyclone", "Cyclone"),
      w(
        "drifting outward vs spinning inward",
        "dériver vers l’extérieur contre tourner vers l’intérieur"
      )
    ),
    m(
      w("Sound", "Son"),
      w("Thunder", "Tonnerre"),
      w(
        "controlled vibration vs raw shockwave",
        "la vibration maîtrisée contre l’onde de choc brute"
      )
    ),
  ],
  earth: [
    m(
      w("Plant", "Plante"),
      w("Poison", "Poison"),
      w(
        "life growing vs life decaying",
        "la vie qui pousse contre la vie qui se décompose"
      )
    ),
    m(
      w("Crystal", "Cristal"),
      w("Metal", "Métal"),
      w(
        "clear mineral vs dense ore",
        "le minéral clair contre le minerai dense"
      )
    ),
    m(
      w("Sand", "Sable"),
      w("Fossil", "Fossile"),
      w(
        "loose surface grains vs what hardens deep below",
        "les grains libres en surface contre ce qui durcit en profondeur"
      )
    ),
  ],
  fire: [
    m(
      w("Plasma", "Plasma"),
      w("Magma", "Magma"),
      w(
        "glowing superheated matter vs molten rock",
        "la matière surchauffée et lumineuse contre la roche en fusion"
      )
    ),
    m(
      w("Heat", "Chaleur"),
      w("Combustion", "Combustion"),
      w(
        "temperature without flame vs flame consuming fuel",
        "la température sans flamme contre la flamme qui dévore son combustible"
      )
    ),
    m(
      w("Lightning", "Foudre"),
      w("Laser", "Laser"),
      w(
        "wild branching energy vs one focused beam",
        "l’énergie sauvage qui se ramifie contre un seul rayon concentré"
      )
    ),
  ],
  water: [
    m(
      w("Snow", "Neige"),
      w("Ice", "Glace"),
      w(
        "soft and falling vs hard and frozen solid",
        "douce et qui tombe contre dure et gelée"
      )
    ),
    m(
      w("Bubbles", "Bulles"),
      w("Blood", "Sang"),
      w(
        "air inside water vs water inside a body",
        "l’air dans l’eau contre l’eau dans un corps"
      )
    ),
    m(
      w("Mist", "Brume"),
      w("Mire", "Fange"),
      w(
        "light vapor rising vs heavy mud sinking",
        "la vapeur légère qui monte contre la boue lourde qui s’enfonce"
      )
    ),
  ],
};

export interface RoleInfo {
  /** French names are ones that fit anyone, whatever their gender. */
  name: Words;
  focus: Words;
  skills: readonly Words[];
}

/** Basic magic: raw manipulation of magic itself, the same for every element and affinity. */
export const ROLE_INFO: Readonly<Record<Role, RoleInfo>> = {
  artificer: {
    focus: w("Crafting", "Création"),
    name: w("Artificer", "Alchimiste"),
    skills: [
      w("Enchantment (of objects)", "Enchantement (des objets)"),
      w("Runes", "Runes"),
      w("Potions", "Potions"),
    ],
  },
  guardian: {
    focus: w("Body", "Corps"),
    name: w("Guardian", "Sentinelle"),
    skills: [
      w("Enhancement", "Renforcement"),
      w("Protection", "Protection"),
      w("Healing", "Guérison"),
    ],
  },
  illusionist: {
    focus: w("Deception", "Tromperie"),
    name: w("Illusionist", "Illusionniste"),
    skills: [
      w("Illusion", "Illusion"),
      w("Invisibility", "Invisibilité"),
      w("Shapeshifting", "Métamorphose"),
    ],
  },
  seer: {
    focus: w("Insight", "Clairvoyance"),
    name: w("Seer", "Oracle"),
    skills: [
      w("Divination", "Divination"),
      w("Telepathy", "Télépathie"),
      w("Detection", "Détection"),
    ],
  },
  summoner: {
    focus: w("Calling", "Appel"),
    name: w("Summoner", "Mage d’invocation"),
    skills: [
      w(
        "Summoning (pixies, spirits, the undead)",
        "Invocation (pixies, esprits, morts-vivants)"
      ),
      w("Familiars", "Familiers"),
      w("Conjuration", "Conjuration"),
    ],
  },
  wayfarer: {
    focus: w("Movement", "Mouvement"),
    name: w("Wayfarer", "Nomade"),
    skills: [
      w("Teleportation", "Téléportation"),
      w("Flying (yourself)", "Vol (soi-même)"),
      w("Levitation (objects and others)", "Lévitation (objets et autres)"),
    ],
  },
};

/** How far a role's skills reach at each tier: a bronze wayfarer blinks a few metres, a multichrome one crosses the world. */
export const TIER_REACH: Readonly<Record<Tier, Words>> = {
  bronze: w(
    "A first spark: skills reach a few metres and last moments.",
    "Une première étincelle : les sorts portent à quelques mètres et durent un instant."
  ),
  gold: w(
    "Mastery: skills reach across a land.",
    "La maîtrise : les sorts portent à travers tout un pays."
  ),
  multichrome: w(
    "The summit: skills reach across the world.",
    "Le sommet : les sorts portent à travers le monde."
  ),
  silver: w(
    "Practised: skills reach across a town.",
    "L’habitude : les sorts portent à travers une ville."
  ),
};

export interface Ultimate {
  name: Words;
  effect: Words;
}

const u = (name: Words, effect: Words): Ultimate => ({ effect, name });

/** What becomes of two draconoids together, by their affinities. */
export const DUO_KIND_INFO: Readonly<
  Record<DuoKind, { name: Words; about: Words }>
> = {
  deficit: {
    about: w(
      "Two dark draconoids together: not enough of something.",
      "Deux draconoïdes d’ombre ensemble : il manque quelque chose."
    ),
    name: w("Deficit", "Déficit"),
  },
  equilibrium: {
    about: w(
      "Light needs dark to shine, just as dark needs light to become a shadow.",
      "La lumière a besoin du noir pour briller, et le noir a besoin de la lumière pour devenir une ombre."
    ),
    name: w("Equilibrium", "Équilibre"),
  },
  excess: {
    about: w(
      "Two light draconoids together: too much of something.",
      "Deux draconoïdes de lumière ensemble : il y a trop de quelque chose."
    ),
    name: w("Excess", "Excès"),
  },
};

/**
 * The sixteen ultimates of equilibrium, by the light draconoid's element
 * (first key) and the dark one's (second).
 */
const EQUILIBRIUM: Readonly<
  Record<Element, Readonly<Record<Element, Ultimate>>>
> = {
  air: {
    air: u(
      w("Tornado", "Tornade"),
      w(
        "Wind and a cyclone spin into a funnel.",
        "Le vent et un cyclone tournent en entonnoir."
      )
    ),
    earth: u(
      w("Plague", "Peste"),
      w(
        "Wind and smoke spread poison.",
        "Le vent et la fumée répandent le poison."
      )
    ),
    fire: u(
      w("Firestorm", "Tempête de feu"),
      w("Wind makes the fire bigger.", "Le vent fait grandir le feu.")
    ),
    water: u(
      w("Monsoon", "Mousson"),
      w("Wind brings heavy rain.", "Le vent apporte de fortes pluies.")
    ),
  },
  earth: {
    air: u(
      w("Sandstorm", "Tempête de sable"),
      w(
        "Cyclones blow sand everywhere.",
        "Des cyclones soufflent du sable partout."
      )
    ),
    earth: u(
      w("Earthquake", "Séisme"),
      w("The ground shakes and splits open.", "Le sol tremble et s’ouvre.")
    ),
    fire: u(
      w("Volcano", "Volcan"),
      w("Magma erupts from the ground.", "Le magma jaillit du sol.")
    ),
    water: u(
      w("Mudslide", "Coulée de boue"),
      w(
        "Mire turns the soil into sliding mud.",
        "La fange change la terre en boue qui glisse."
      )
    ),
  },
  fire: {
    air: u(
      w("Thunderstorm", "Orage"),
      w(
        "Lightning and thunder fill the sky.",
        "La foudre et le tonnerre remplissent le ciel."
      )
    ),
    earth: u(
      w("Meteor", "Météore"),
      w("Burning metal falls from the sky.", "Du métal en feu tombe du ciel.")
    ),
    fire: u(
      w("Wildfire", "Feu de forêt"),
      w(
        "Lightning starts a fire that spreads.",
        "La foudre allume un feu qui se propage."
      )
    ),
    water: u(
      w("Drought", "Sécheresse"),
      w("Heat dries up all the water.", "La chaleur assèche toute l’eau.")
    ),
  },
  water: {
    air: u(
      w("Snowstorm", "Tempête de neige"),
      w(
        "Cyclones blow snow everywhere.",
        "Des cyclones soufflent de la neige partout."
      )
    ),
    earth: u(
      w("Sinkhole", "Gouffre"),
      w(
        "Water wears away the ground until it caves in.",
        "L’eau ronge le sol jusqu’à ce qu’il s’effondre."
      )
    ),
    fire: u(
      w("Geyser", "Geyser"),
      w(
        "Magma heats the water until it shoots up as steam.",
        "Le magma chauffe l’eau jusqu’à ce qu’elle jaillisse en vapeur."
      )
    ),
    water: u(
      w("Hurricane", "Ouragan"),
      w(
        "Strong waves and ice spin into a huge storm.",
        "De fortes vagues et de la glace tournent en une immense tempête."
      )
    ),
  },
};

/** The ten of excess, two light draconoids together. */
const EXCESS: Readonly<Record<SamePair, Ultimate>> = {
  "air-air": u(
    w("Resonance", "Résonance"),
    w(
      "A sound gets so loud that everything shatters.",
      "Un son devient si fort que tout se brise."
    )
  ),
  "air-fire": u(
    w("Solar Storm", "Tempête solaire"),
    w(
      "Plasma from the sun burns the sky.",
      "Le plasma du soleil brûle le ciel."
    )
  ),
  "earth-air": u(
    w("Pollen Storm", "Tempête de pollen"),
    w(
      "Pollen and sand fill the air.",
      "Le pollen et le sable remplissent l’air."
    )
  ),
  "earth-earth": u(
    w("Overgrowth", "Prolifération"),
    w(
      "Plants and crystals cover everything.",
      "Les plantes et les cristaux recouvrent tout."
    )
  ),
  "earth-fire": u(
    w("Glass Desert", "Désert de verre"),
    w(
      "Lightning and heat melt the sand into glass.",
      "La foudre et la chaleur fondent le sable en verre."
    )
  ),
  "earth-water": u(
    w("Green Tide", "Marée verte"),
    w(
      "Plants fill the water and choke it.",
      "Les plantes remplissent l’eau et l’étouffent."
    )
  ),
  "fire-fire": u(
    w("Midnight Sun", "Soleil de minuit"),
    w("The sun never sets.", "Le soleil ne se couche jamais.")
  ),
  "water-air": u(
    w("Avalanche", "Avalanche"),
    w(
      "A loud sound brings the snow down.",
      "Un grand bruit fait tomber la neige."
    )
  ),
  "water-fire": u(
    w("Great Flood", "Déluge"),
    w(
      "Heat melts all the snow at once.",
      "La chaleur fond toute la neige d’un coup."
    )
  ),
  "water-water": u(
    w("Whiteout", "Jour blanc"),
    w("Snow and mist hide everything.", "La neige et la brume cachent tout.")
  ),
};

/** The ten of deficit, two dark draconoids together. */
const DEFICIT: Readonly<Record<SamePair, Ultimate>> = {
  "air-air": u(
    w("Black Hole", "Trou noir"),
    w(
      "The void pulls everything in, even light.",
      "Le vide aspire tout, même la lumière."
    )
  ),
  "air-fire": u(
    w("Eclipse", "Éclipse"),
    w("The void blocks out the sun.", "Le vide cache le soleil.")
  ),
  "earth-air": u(
    w("Abyss", "Abîme"),
    w("The void takes the ground away.", "Le vide emporte le sol.")
  ),
  "earth-earth": u(
    w("Extinction", "Extinction"),
    w("Everything dies and turns to fossil.", "Tout meurt et devient fossile.")
  ),
  "earth-fire": u(
    w("Scorched Earth", "Terre brûlée"),
    w("Fire and poison kill the soil.", "Le feu et le poison tuent la terre.")
  ),
  "earth-water": u(
    w("Dead Zone", "Zone morte"),
    w(
      "Poison takes the oxygen out of the water.",
      "Le poison retire l’oxygène de l’eau."
    )
  ),
  "fire-fire": u(
    w("Dead Star", "Étoile morte"),
    w(
      "A star burns all its fuel and goes cold.",
      "Une étoile brûle tout son combustible et refroidit."
    )
  ),
  "water-air": u(
    w("Lost Sea", "Mer perdue"),
    w("The void empties the sea.", "Le vide assèche la mer.")
  ),
  "water-fire": u(
    w("Last Ember", "Dernière braise"),
    w("Ice puts out every fire.", "La glace éteint tous les feux.")
  ),
  "water-water": u(
    w("Ice Age", "Ère glaciaire"),
    w("Everything freezes.", "Tout gèle.")
  ),
};

/** The ultimate two draconoids unleash together, whoever asks. */
export const ultimateOf = (one: Being, other: Being): Ultimate => {
  const duo = duoOf(one, other);

  if (duo.kind === "equilibrium") {
    return EQUILIBRIUM[duo.light][duo.dark];
  }

  return (duo.kind === "excess" ? EXCESS : DEFICIT)[duo.pair];
};

export type CourtId =
  | "chunlin"
  | "ehecatl"
  | "himani"
  | "ljosa"
  | "tenebrus"
  | "zarko";

export interface CourtMember {
  id: CourtId;
  name: string;
  title: Words;
  /** Spring to winter for the four advisors; none for the queen and king. */
  season: Words | null;
  /** The element they wield; the queen and king wield light and dark themselves. */
  wields: Element | Affinity;
  /** What kind of dragon they are. */
  kind: Words;
  /** Where that kind of dragon comes from. */
  home: Words;
  /** The stone they are carved in. */
  stone: Words;
  /** Who they are close to, and who they clash with, as Irma painted them. */
  friends: readonly CourtId[];
  rival: CourtId;
  /** Where their name comes from. */
  nameMeaning: Words;
}

/**
 * The six original elemental wielders: the two rulers, a light queen and a
 * dark king, and their four advisors, one for each season, each holding a
 * title from their own region.
 */
export const COURT: readonly CourtMember[] = [
  {
    friends: ["tenebrus"],
    home: w("Northern Europe", "Europe du Nord"),
    id: "ljosa",
    kind: w("Fae dragon", "Dragon féerique"),
    rival: "tenebrus",
    stone: w("Ivory limestone", "Calcaire ivoire"),
    name: "Ljósa",
    nameMeaning: w(
      "From Old Norse ljós, light, the same root as the light elves (Ljósálfar).",
      "Du vieux norrois ljós, la lumière, la même racine que les elfes de lumière (Ljósálfar)."
    ),
    season: null,
    title: w("Queen", "Reine"),
    wields: "light",
  },
  {
    friends: ["ljosa"],
    home: w("Western Europe", "Europe de l’Ouest"),
    id: "tenebrus",
    kind: w("Draco", "Draco"),
    rival: "ljosa",
    stone: w("Black volcanic stone", "Pierre volcanique noire"),
    name: "Tenebrus",
    nameMeaning: w(
      "From Latin tenebrae, darkness, the same root as “tenebrous”.",
      "Du latin tenebrae, l’obscurité, la même racine que « ténébreux »."
    ),
    season: null,
    title: w("King", "Roi"),
    wields: "dark",
  },
  {
    friends: ["himani", "zarko"],
    home: w("East Asia", "Asie de l’Est"),
    id: "chunlin",
    kind: w("Qilin", "Qilin"),
    rival: "ehecatl",
    stone: w("Dark jade", "Jade sombre"),
    name: "Chunlin",
    nameMeaning: w(
      "From Chinese chun, spring, and lin, as in Qilin.",
      "Du chinois chun, le printemps, et lin, comme dans Qilin."
    ),
    season: w("Spring", "Printemps"),
    title: w("Gongzhu", "Gongzhu"),
    wields: "earth",
  },
  {
    friends: ["chunlin", "ehecatl"],
    home: w("Eastern Europe", "Europe de l’Est"),
    id: "zarko",
    kind: w("Zilant, a wyvern", "Zilant, une vouivre"),
    rival: "himani",
    stone: w("Red jasper", "Jaspe rouge"),
    name: "Žarko",
    nameMeaning: w(
      "From South Slavic žar, embers, the same root as the Firebird (Zhar-ptitsa).",
      "Du slave du Sud žar, les braises, la même racine que l’Oiseau de feu (Jar-ptitsa)."
    ),
    season: w("Summer", "Été"),
    title: w("Voivode", "Voïvode"),
    wields: "fire",
  },
  {
    friends: ["himani", "zarko"],
    home: w("Mesoamerica", "Mésoamérique"),
    id: "ehecatl",
    kind: w("Quetzalcoatl, an amphiptere", "Quetzalcoatl, un amphiptère"),
    rival: "chunlin",
    stone: w("Honey onyx", "Onyx miel"),
    name: "Ehecatl",
    nameMeaning: w(
      "From Nahuatl ehecatl, wind, the name of the Aztec god of wind.",
      "Du nahuatl ehecatl, le vent, le nom du dieu aztèque du vent."
    ),
    season: w("Autumn", "Automne"),
    title: w("Tlatoani", "Tlatoani"),
    wields: "air",
  },
  {
    friends: ["chunlin", "ehecatl"],
    home: w("South and Southeast Asia", "Asie du Sud et du Sud-Est"),
    id: "himani",
    kind: w("Naga, a sea serpent", "Naga, un serpent de mer"),
    rival: "zarko",
    stone: w("Lapis lazuli", "Lapis-lazuli"),
    name: "Himani",
    nameMeaning: w(
      "From Sanskrit hima, snow, the same root as the Himalayas.",
      "Du sanskrit hima, la neige, la même racine que l’Himalaya."
    ),
    season: w("Winter", "Hiver"),
    title: w("Rajkumari", "Rajkumari"),
    wields: "water",
  },
];

/** "Dark fire", "feu d'ombre": an element as its affinity bends it. */
export const bentElement = (
  element: Element,
  affinity: Affinity,
  language: Language
): string => {
  const name = ELEMENT_INFO[element].name[language];
  const of = AFFINITY_INFO[affinity].of[language];

  return language === "fr"
    ? `${name} ${of}`
    : `${of.charAt(0).toUpperCase()}${of.slice(1)} ${name.toLowerCase()}`;
};
