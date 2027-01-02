import { useState } from "react";
import type { ReactNode, Ref } from "react";

import { useLanguage } from "../../lib/language";
import type { Language } from "../../lib/language";
import chunlinHuman from "./art/chunlin-human.webp";
import chunlin from "./art/chunlin.webp";
import ehecatlHuman from "./art/ehecatl-human.webp";
import ehecatl from "./art/ehecatl.webp";
import himaniHuman from "./art/himani-human.webp";
import himani from "./art/himani.webp";
import chunlinHome from "./art/home-chunlin.webp";
import ehecatlHome from "./art/home-ehecatl.webp";
import himaniHome from "./art/home-himani.webp";
import ljosaHome from "./art/home-ljosa.webp";
import tenebrusHome from "./art/home-tenebrus.webp";
import zarkoHome from "./art/home-zarko.webp";
import ljosaHuman from "./art/ljosa-human.webp";
import ljosa from "./art/ljosa.webp";
import tenebrusHuman from "./art/tenebrus-human.webp";
import tenebrus from "./art/tenebrus.webp";
import zarkoHuman from "./art/zarko-human.webp";
import zarko from "./art/zarko.webp";
import { ElementSymbol } from "./element-symbol";
import { AFFINITY_INFO, COURT, POWERS } from "./magic";
import type { CourtId, CourtMember, Words } from "./magic";
import { AFFINITIES, ELEMENTS } from "./rules";
import type { Affinity, Element } from "./rules";
import { useTurning } from "./turning";

const COPY = {
  en: {
    choose: "Choose a ruler or an advisor",
    darkPowers: "Dark powers",
    friendAndRival: "Friend and rival",
    friends: "Friends",
    home: "Home",
    kind: "Kind",
    lightPowers: "Light powers",
    magic: "Magic",
    name: "Name",
    rival: "Rival",
    season: "Season",
    seeDragon: (name: string) => `See ${name} as a dragon`,
    seeHuman: (name: string) => `See ${name} as a human`,
    stone: "Stone",
  },
  fr: {
    choose: "Choisir un souverain ou un conseiller",
    darkPowers: "Pouvoirs d’ombre",
    friendAndRival: "Amitié et rivalité",
    friends: "Amitiés",
    home: "Origine",
    kind: "Espèce",
    lightPowers: "Pouvoirs de lumière",
    magic: "Magie",
    name: "Nom",
    rival: "Rivalité",
    season: "Saison",
    seeDragon: (name: string) => `Voir ${name} sous forme de dragon`,
    seeHuman: (name: string) => `Voir ${name} sous forme humaine`,
    stone: "Pierre",
  },
};

interface Picture {
  src: string;
  width: number;
  height: number;
  alt: Words;
}

/** Each member's statue as a dragon, by their id in COURT. */
const STATUES = {
  chunlin: {
    alt: {
      en: "A green jade Qilin with an ivory mane, golden antlers and plum blossoms lifts a hoof towards a jade orb wrapped in a flowering branch",
      fr: "Un Qilin de jade vert à la crinière d’ivoire, aux bois dorés et aux fleurs de prunier, lève un sabot vers un orbe de jade entouré d’une branche fleurie",
    },
    height: 829,
    src: chunlin,
    width: 1200,
  },
  ehecatl: {
    alt: {
      en: "A feathered serpent of honey onyx, ivory and black, crowned with golden leaves, spreads its wings beside an orb of wind and maple leaves",
      fr: "Un serpent à plumes d’onyx miel, d’ivoire et de noir, couronné de feuilles d’or, déploie ses ailes près d’un orbe de vent et de feuilles d’érable",
    },
    height: 803,
    src: ehecatl,
    width: 1200,
  },
  himani: {
    alt: {
      en: "A lapis blue sea serpent with a wave-shaped hood, strings of pearls and a lotus crown, coiled, with a lapis orb in a wave at the tip of her tail",
      fr: "Un serpent de mer bleu lapis, à la coiffe en forme de vague, orné de rangs de perles et d’une couronne de lotus, enroulé sur lui-même, un orbe de lapis dans une vague au bout de la queue",
    },
    height: 808,
    src: himani,
    width: 1199,
  },
  ljosa: {
    alt: {
      en: "An ivory faerie dragon with black-tipped butterfly wings, golden antennae and a golden crown lifts a paw towards an open orb with a golden star inside",
      fr: "Un dragon féerique d’ivoire, aux ailes de papillon bordées de noir, aux antennes et à la couronne dorées, lève une patte vers un orbe ouvert où brille une étoile dorée",
    },
    height: 746,
    src: ljosa,
    width: 1200,
  },
  tenebrus: {
    alt: {
      en: "A black stone dragon with curled ivory horns and a golden crown sits with a claw raised towards a dark orb wreathed in smoke",
      fr: "Un dragon de pierre noire, aux cornes d’ivoire enroulées et à la couronne dorée, est assis, une griffe levée vers un orbe sombre entouré de fumée",
    },
    height: 793,
    src: tenebrus,
    width: 1200,
  },
  zarko: {
    alt: {
      en: "A red jasper wyvern with black and ivory scales and a crown of wheat breathes fire around a jasper orb",
      fr: "Une vouivre de jaspe rouge, aux écailles noires et ivoire et à la couronne de blé, crache du feu autour d’un orbe de jaspe",
    },
    height: 795,
    src: zarko,
    width: 1200,
  },
} satisfies Record<CourtId, Picture>;

/** The same six in human form. */
const HUMANS = {
  chunlin: {
    alt: {
      en: "Chunlin as a woman with golden antlers and plum blossoms in her dark hair, in flowing green and ivory robes, a jade-hilted sword in one hand and a flowering branch and mossy stones floating above the other",
      fr: "Chunlin en femme, bois dorés et fleurs de prunier dans ses cheveux sombres, en longue robe verte et ivoire, une épée à la garde de jade dans une main, une branche fleurie et des pierres moussues flottant au-dessus de l’autre",
    },
    height: 1200,
    src: chunlinHuman,
    width: 759,
  },
  ehecatl: {
    alt: {
      en: "Ehecatl as a man with golden horns and a tall feathered headdress, in an amber and maroon cloak with a spiral shell on his chest, an obsidian-edged club in one hand and wind and maple leaves turning above the other",
      fr: "Ehecatl en homme, cornes dorées et haute coiffe de plumes, en cape ambre et bordeaux, une conque en spirale sur la poitrine, une massue bordée d’obsidienne dans une main, le vent et des feuilles d’érable tournant au-dessus de l’autre",
    },
    height: 1200,
    src: ehecatlHuman,
    width: 764,
  },
  himani: {
    alt: {
      en: "Himani as a woman with blue horns and a lotus crown, in a deep blue and aqua sari with pearls and snowflakes, a golden trident in one hand and water curling around a lotus above the other",
      fr: "Himani en femme, cornes bleues et couronne de lotus, en sari bleu profond et vert d’eau orné de perles et de flocons, un trident doré dans une main, l’eau s’enroulant autour d’un lotus au-dessus de l’autre",
    },
    height: 1200,
    src: himaniHuman,
    width: 770,
  },
  ljosa: {
    alt: {
      en: "Ljósa as a fair-haired woman with pearly horns, in white and gold with silver scales and a fur mantle, a spear in one hand and a star of light above the other",
      fr: "Ljósa en femme blonde aux cornes nacrées, vêtue de blanc et d’or, avec des écailles d’argent et un manteau de fourrure, une lance dans une main et une étoile de lumière au-dessus de l’autre",
    },
    height: 1200,
    src: ljosaHuman,
    width: 768,
  },
  tenebrus: {
    alt: {
      en: "Tenebrus as a man with dark curled horns and a gold laurel crown, in black Roman armour and a violet cloak, a sword in one hand and an eclipse floating above the other",
      fr: "Tenebrus en homme, cornes sombres recourbées et couronne de laurier dorée, en armure romaine noire et cape violette, une épée dans une main et une éclipse flottant au-dessus de l’autre",
    },
    height: 1200,
    src: tenebrusHuman,
    width: 758,
  },
  zarko: {
    alt: {
      en: "Žarko as a red-haired man with red horns and a crown of wheat, in plated armour and an embroidered red robe, a burning axe in one hand and a flame above the other",
      fr: "Žarko en homme roux, cornes rouges et couronne de blé, en armure de plaques et robe rouge brodée, une hache en feu dans une main et une flamme au-dessus de l’autre",
    },
    height: 1200,
    src: zarkoHuman,
    width: 784,
  },
} satisfies Record<CourtId, Picture>;

/** Each in the land they come from. */
const HOMES = {
  chunlin: {
    alt: {
      en: "Chunlin the Qilin touches noses with a fawn under plum blossoms, before misty peaks and rice terraces",
      fr: "Chunlin, le Qilin, touche du museau un faon sous les fleurs de prunier, devant des pics embrumés et des rizières en terrasses",
    },
    height: 1024,
    src: chunlinHome,
    width: 1536,
  },
  ehecatl: {
    alt: {
      en: "Ehecatl the feathered dragon soars among autumn leaves above a stepped pyramid and a river",
      fr: "Ehecatl, le dragon à plumes, plane parmi les feuilles d’automne au-dessus d’une pyramide à degrés et d’une rivière",
    },
    height: 1024,
    src: ehecatlHome,
    width: 1536,
  },
  himani: {
    alt: {
      en: "Himani the sea serpent breathes on a lotus flower in an icy lake, below snowy mountains and a temple",
      fr: "Himani, le serpent de mer, souffle sur une fleur de lotus dans un lac glacé, sous des montagnes enneigées et un temple",
    },
    height: 1024,
    src: himaniHome,
    width: 1536,
  },
  ljosa: {
    alt: {
      en: "Ljósa the faerie dragon flies over a fjord at sunset, past waterfalls and a small boat",
      fr: "Ljósa, le dragon féerique, survole un fjord au coucher du soleil, devant des cascades et un petit bateau",
    },
    height: 1024,
    src: ljosaHome,
    width: 1536,
  },
  tenebrus: {
    alt: {
      en: "Tenebrus the dark dragon sits on a ruined aqueduct before a full moon, above a hillside town",
      fr: "Tenebrus, le dragon sombre, est assis sur un aqueduc en ruine devant la pleine lune, au-dessus d’une ville à flanc de colline",
    },
    height: 1024,
    src: tenebrusHome,
    width: 1536,
  },
  zarko: {
    alt: {
      en: "Žarko the wyvern skims a field of ripe wheat among swallows, under a stormy sunset",
      fr: "Žarko, la vouivre, frôle un champ de blé mûr parmi les hirondelles, sous un couchant d’orage",
    },
    height: 1024,
    src: zarkoHome,
    width: 1536,
  },
} satisfies Record<CourtId, Picture>;

/** "Gongzhu of spring": what comes after an advisor's title. */
const OF_SEASON = {
  air: { en: "of autumn", fr: "de l’automne" },
  earth: { en: "of spring", fr: "du printemps" },
  fire: { en: "of summer", fr: "de l’été" },
  water: { en: "of winter", fr: "de l’hiver" },
} satisfies Record<Element, Words>;

/** The two rulers, light before dark, then the advisors in the elements' order. */
const MEMBERS = [...AFFINITIES, ...ELEMENTS].flatMap((power) =>
  COURT.filter((member) => member.wields === power)
);

const isElement = (power: Element | Affinity): power is Element =>
  power !== "light" && power !== "dark";

/** Their full title: "Queen of the light", "Gongzhu of spring". */
const titleOf = ({ title, wields }: CourtMember, language: Language) => {
  if (isElement(wields)) {
    return `${title[language]} ${OF_SEASON[wields][language]}`;
  }

  return `${title[language]} ${language === "en" ? "of the " : ""}${AFFINITY_INFO[wields].of[language]}`;
};

/** One of a member's two forms; the one not chosen is hidden. */
const Form = ({
  statue,
  shown,
  ref,
}: {
  statue: Picture;
  shown: boolean;
  ref: Ref<HTMLImageElement>;
}) => {
  const language = useLanguage();

  return (
    <img
      ref={ref}
      className={shown ? undefined : "court-member__form--hidden"}
      src={statue.src}
      width={statue.width}
      height={statue.height}
      alt={statue.alt[language]}
      loading="lazy"
    />
  );
};

/** Two arrows turning around a star: one form becoming the other. */
const TurnSign = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4.2 13.8A8 8 0 0 1 18.3 7.1M18.6 3.2v4.2h-4.2M19.8 10.2A8 8 0 0 1 5.7 16.9M5.4 20.8v-4.2h4.2" />
    <path
      className="court-member__star"
      d="M12 8.2c.5 2.5 1.3 3.3 3.8 3.8-2.5.5-3.3 1.3-3.8 3.8-.5-2.5-1.3-3.3-3.8-3.8 2.5-.5 3.3-1.3 3.8-3.8z"
    />
  </svg>
);

/** A statue in its gold-edged niche, turned through light at the press of a button. */
const Niche = ({ member }: { member: CourtMember }) => {
  const t = COPY[useLanguage()];
  const [human, setHuman] = useState(false);
  const { dragonRef, humanRef, lightRef } = useTurning(human);
  const turn = human ? t.seeDragon(member.name) : t.seeHuman(member.name);

  return (
    <div
      className={`court-member__niche stone--opposite court-member__niche--${member.wields}`}
    >
      <Form ref={dragonRef} statue={STATUES[member.id]} shown={!human} />
      <Form ref={humanRef} statue={HUMANS[member.id]} shown={human} />
      <canvas
        ref={lightRef}
        className="court-member__light"
        aria-hidden="true"
      />
      <button
        type="button"
        className="court-member__turn"
        aria-label={turn}
        title={turn}
        data-turned={human}
        onClick={() => setHuman(!human)}
      >
        <TurnSign />
      </button>
    </div>
  );
};

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
);

/** Other members by name, each a way to see them. */
const Bonds = ({
  ids,
  onPick,
}: {
  ids: readonly CourtId[];
  onPick: (id: CourtId) => void;
}) =>
  MEMBERS.flatMap(({ id, name, wields }) =>
    ids.includes(id) ? (
      <button
        key={id}
        type="button"
        className="court-bond"
        onClick={() => onPick(id)}
      >
        <ElementSymbol of={wields} />
        {name}
      </button>
    ) : (
      []
    )
  );

const Facts = ({
  member,
  onPick,
}: {
  member: CourtMember;
  onPick: (id: CourtId) => void;
}) => {
  const language = useLanguage();
  const t = COPY[language];
  const { friends, rival, season, wields } = member;

  return (
    <dl className="court-facts">
      <Fact label={t.kind}>{member.kind[language]}</Fact>
      <Fact label={t.home}>{member.home[language]}</Fact>
      {season ? <Fact label={t.season}>{season[language]}</Fact> : null}
      <Fact label={t.stone}>{member.stone[language]}</Fact>
      <Fact label={t.name}>{member.nameMeaning[language]}</Fact>
      {isElement(wields) ? (
        <>
          <Fact label={t.lightPowers}>
            {POWERS[wields].map(({ light }) => light[language]).join(", ")}
          </Fact>
          <Fact label={t.darkPowers}>
            {POWERS[wields].map(({ dark }) => dark[language]).join(", ")}
          </Fact>
        </>
      ) : (
        <Fact label={t.magic}>{AFFINITY_INFO[wields].about[language]}</Fact>
      )}
      {friends.includes(rival) ? (
        <Fact label={t.friendAndRival}>
          <Bonds ids={friends} onPick={onPick} />
        </Fact>
      ) : (
        <>
          <Fact label={t.friends}>
            <Bonds ids={friends} onPick={onPick} />
          </Fact>
          <Fact label={t.rival}>
            <Bonds ids={[rival]} onPick={onPick} />
          </Fact>
        </>
      )}
    </dl>
  );
};

/**
 * The Court, one member at a time, chosen by their symbol: the painting of
 * their homeland melts into the stone, and their statue, their name and what
 * there is to know of them rise over it.
 */
export const Members = () => {
  const language = useLanguage();
  const t = COPY[language];
  const [chosen, setChosen] = useState<CourtId>("ljosa");
  const member = MEMBERS.find(({ id }) => id === chosen);

  if (!member) {
    return null;
  }

  const home = HOMES[member.id];

  return (
    <div className="court-members">
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
      <div className="court-picker" role="group" aria-label={t.choose}>
        {MEMBERS.map(({ id, name, wields }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === chosen}
            onClick={() => setChosen(id)}
          >
            <ElementSymbol of={wields} />
            {name}
          </button>
        ))}
      </div>
      <article className="court-member" key={member.id}>
        <img
          className="court-member__home"
          src={home.src}
          width={home.width}
          height={home.height}
          alt={home.alt[language]}
          loading="lazy"
        />
        <div className="court-member__over">
          <Niche member={member} />
          <div className="court-member__told">
            <div className="court-member__title">
              <p>{titleOf(member, language)}</p>
              <h3 className="display">{member.name}</h3>
            </div>
            <Facts member={member} onPick={setChosen} />
          </div>
        </div>
      </article>
    </div>
  );
};
