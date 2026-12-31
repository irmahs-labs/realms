import { useState } from "react";
import type { Ref } from "react";

import { useLanguage } from "../../lib/language";
import { Link } from "../../lib/router";
import chunlinHuman from "./art/chunlin-human.webp";
import chunlin from "./art/chunlin.webp";
import ehecatlHuman from "./art/ehecatl-human.webp";
import ehecatl from "./art/ehecatl.webp";
import himaniHuman from "./art/himani-human.webp";
import himani from "./art/himani.webp";
import island from "./art/island.webp";
import ljosaHuman from "./art/ljosa-human.webp";
import ljosa from "./art/ljosa.webp";
import tenebrusHuman from "./art/tenebrus-human.webp";
import tenebrus from "./art/tenebrus.webp";
import zarkoHuman from "./art/zarko-human.webp";
import zarko from "./art/zarko.webp";
import { Avatar } from "./avatar";
import { DraconoidCard } from "./draconoid-card";
import { AFFINITY_INFO, COURT } from "./magic";
import type { CourtId, CourtMember, Words } from "./magic";
import { Medallion } from "./medallion";
import { RoleSign } from "./role-sign";
import { AFFINITIES, ELEMENTS, FIRST_LOOK, TIERS } from "./rules";
import type { Element } from "./rules";
import { useTurning } from "./turning";
import { useHall, useSide } from "./use-hall";
import type { HallState } from "./use-hall";

const COPY = {
  en: {
    advisorsLead:
      "Each advisor watches over a season of Draconia: master of its element, and governor of its region.",
    advisorsTitle: "The four advisors",
    become: "Become a draconoid",
    change: "Change your draconoid",
    hall: "Meet everyone’s draconoids",
    island:
      "A pale faerie dragon lies on a carved disc of the four elements and looks down at a great dark dragon",
    lead: "Two rulers and their four advisors, maintaining the balance of Draconia: a place where draconoids, half human and half dragon, thrive.",
    layers: {
      affinity:
        "Light moves outward (growth, release, radiance), dark inward (depth, density, what is hidden). Every light power has a mirrored dark one.",
      element:
        "The form your magic takes: jade earth, lapis water, onyx air or jasper fire.",
      role: "Your basic magic, the same for every element: wayfarer, guardian, artificer, seer, illusionist or summoner.",
      tier: "Your mastery: bronze, silver, gold, then multichrome. Every draconoid starts at bronze.",
    },
    magicTitle: "How magic works",
    names: {
      affinity: "Affinity",
      element: "Element",
      role: "Role",
      tier: "Tier",
    },
    noHall:
      "The hall can’t be reached right now, so your draconoid can’t be shown.",
    rulersTitle: "The two rulers",
    seeDragon: (name: string) => `See ${name} as a dragon`,
    seeHuman: (name: string) => `See ${name} as a human`,
    title: "Court of Draconia",
    ultimates: "See the duo ultimates",
    yours: "Your draconoid",
  },
  fr: {
    advisorsLead:
      "Chaque conseiller veille sur une saison de Draconia : maître de son élément, et gouverneur de sa région.",
    advisorsTitle: "Les quatre conseillers",
    become: "Devenir draconoïde",
    change: "Changer votre draconoïde",
    hall: "Rencontrer les draconoïdes de tout le monde",
    island:
      "Un pâle dragon féerique, couché sur un disque sculpté des quatre éléments, regarde un grand dragon sombre",
    lead: "Deux souverains et leurs quatre conseillers maintiennent l’équilibre de Draconia : un lieu où s’épanouissent les draconoïdes, mi-humains, mi-dragons.",
    layers: {
      affinity:
        "La lumière va vers l’extérieur (croissance, libération, rayonnement), l’ombre vers l’intérieur (profondeur, densité, ce qui est caché). Chaque pouvoir de lumière a son reflet d’ombre.",
      element:
        "La forme que prend votre magie : terre de jade, eau de lapis, air d’onyx ou feu de jaspe.",
      role: "Votre magie de base, la même pour chaque élément : nomade, sentinelle, alchimiste, oracle, illusionniste ou mage d’invocation.",
      tier: "Votre maîtrise : bronze, argent, or, puis multichrome. Chaque draconoïde commence au bronze.",
    },
    magicTitle: "Comment marche la magie",
    names: {
      affinity: "Affinité",
      element: "Élément",
      role: "Rôle",
      tier: "Rang",
    },
    noHall:
      "La salle est injoignable pour le moment : votre draconoïde ne peut pas s’afficher.",
    rulersTitle: "Les deux souverains",
    seeDragon: (name: string) => `Voir ${name} sous forme de dragon`,
    seeHuman: (name: string) => `Voir ${name} sous forme humaine`,
    title: "Cour de Draconia",
    ultimates: "Voir les ultimes en duo",
    yours: "Votre draconoïde",
  },
};

interface Statue {
  src: string;
  width: number;
  height: number;
  alt: Words;
}

/** Each member's statue as a dragon, by their id in COURT. */
const STATUES = {
  chunlin: {
    alt: {
      en: "A green jade Qilin with an ivory mane lifts a hoof towards an orb wrapped in plum blossoms",
      fr: "Un Qilin de jade vert à la crinière d’ivoire lève un sabot vers un orbe entouré de fleurs de prunier",
    },
    height: 791,
    src: chunlin,
    width: 1200,
  },
  ehecatl: {
    alt: {
      en: "A honey onyx feathered serpent spreads its wings beside an orb of wind and autumn leaves",
      fr: "Un serpent à plumes d’onyx miel déploie ses ailes près d’un orbe de vent et de feuilles d’automne",
    },
    height: 1202,
    src: ehecatl,
    width: 1200,
  },
  himani: {
    alt: {
      en: "A lapis blue sea serpent with a fin-like hood and a pearl crown coils around a whirling wave",
      fr: "Un serpent de mer bleu lapis, à la coiffe en nageoire et à la couronne de perles, s’enroule autour d’une vague",
    },
    height: 1204,
    src: himani,
    width: 1199,
  },
  ljosa: {
    alt: {
      en: "An ivory faerie dragon with gold-veined wings raises a golden star",
      fr: "Un dragon féerique d’ivoire aux ailes veinées d’or lève une étoile dorée",
    },
    height: 741,
    src: ljosa,
    width: 1200,
  },
  tenebrus: {
    alt: {
      en: "A black stone dragon with curled horns and a gold leaf crown raises a dark orb",
      fr: "Un dragon de pierre noire aux cornes enroulées et à la couronne de feuilles d’or lève un orbe sombre",
    },
    height: 1199,
    src: tenebrus,
    width: 1200,
  },
  zarko: {
    alt: {
      en: "A red jasper wyvern in flight breathes a stream of fire",
      fr: "Une vouivre de jaspe rouge en plein vol crache un jet de feu",
    },
    height: 786,
    src: zarko,
    width: 1200,
  },
} satisfies Record<CourtId, Statue>;

/** The same six in human form. */
const HUMANS = {
  chunlin: {
    alt: {
      en: "Chunlin as a woman in flowing green and white robes with plum blossoms and small antlers, a flowering branch and mossy rocks circling her hand",
      fr: "Chunlin en femme, en robe verte et blanche fleurie de prunier, avec de petits bois, une branche en fleurs et des rochers moussus autour de sa main",
    },
    height: 1200,
    src: chunlinHuman,
    width: 784,
  },
  ehecatl: {
    alt: {
      en: "Ehecatl as a man in a feathered headdress and a cloak of autumn feathers, wind and leaves turning above his hand",
      fr: "Ehecatl en homme, coiffe de plumes et cape aux plumes d’automne, le vent et des feuilles tournant au-dessus de sa main",
    },
    height: 1200,
    src: ehecatlHuman,
    width: 792,
  },
  himani: {
    alt: {
      en: "Himani as a woman in a blue and lilac sari with pearls and a lotus crown, water curling around her",
      fr: "Himani en femme, en sari bleu et lilas orné de perles, avec une couronne de lotus, l’eau s’enroulant autour d’elle",
    },
    height: 1200,
    src: himaniHuman,
    width: 785,
  },
  ljosa: {
    alt: {
      en: "Ljósa as a fair-haired woman in white, gold and a fur mantle, with a staff and a star of light above her hand",
      fr: "Ljósa en femme blonde, vêtue de blanc et d’or sous un manteau de fourrure, avec un sceptre et une étoile de lumière au-dessus de sa main",
    },
    height: 1200,
    src: ljosaHuman,
    width: 791,
  },
  tenebrus: {
    alt: {
      en: "Tenebrus as a man in black Roman armour, a dark cloak and a gold laurel crown, purple smoke rising from his hand",
      fr: "Tenebrus en homme, en armure romaine noire, cape sombre et couronne de laurier dorée, une fumée violette s’élevant de sa main",
    },
    height: 1200,
    src: tenebrusHuman,
    width: 776,
  },
  zarko: {
    alt: {
      en: "Žarko as a dark-haired man in an embroidered shirt, a red fur-trimmed cloak and a crown of wheat, with fire around him",
      fr: "Žarko en homme brun, en chemise brodée, cape rouge bordée de fourrure et couronne de blé, entouré de feu",
    },
    height: 1200,
    src: zarkoHuman,
    width: 801,
  },
} satisfies Record<CourtId, Statue>;

/** "Gongzhu of spring": what comes after an advisor's title. */
const OF_SEASON = {
  air: { en: "of autumn", fr: "de l’automne" },
  earth: { en: "of spring", fr: "du printemps" },
  fire: { en: "of summer", fr: "de l’été" },
  water: { en: "of winter", fr: "de l’hiver" },
} satisfies Record<Element, Words>;

/** The two rulers, light before dark. */
const RULERS = AFFINITIES.flatMap((affinity) =>
  COURT.filter((member) => member.wields === affinity).map((member) => ({
    affinity,
    member,
  }))
);

/** The four advisors, in the elements' order. */
const ADVISORS = ELEMENTS.flatMap((element) =>
  COURT.filter((member) => member.wields === element).map((member) => ({
    element,
    member,
  }))
);

/** One of a member's two forms; the one not chosen is hidden. */
const Form = ({
  statue,
  shown,
  ref,
}: {
  statue: Statue;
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

/**
 * A member of the Court: whole in a gold-edged niche, a dragon first and a
 * human at the press of a button, turned through light, then their title, their name, where it
 * comes from, and what they are.
 */
const Member = ({
  member,
  title,
  className,
}: {
  member: CourtMember;
  /** Their full title, "Gongzhu of spring". */
  title: string;
  /** The light in the niche. */
  className: string;
}) => {
  const language = useLanguage();
  const t = COPY[language];
  const [human, setHuman] = useState(false);
  const { dragonRef, humanRef, lightRef } = useTurning(human);
  const turn = human ? t.seeDragon(member.name) : t.seeHuman(member.name);

  return (
    <article className="court-member">
      <div className={`court-member__niche stone--opposite ${className}`}>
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
      <div className="court-member__text">
        <p className="draconia-kicker">{title}</p>
        <h3 className="display court-member__name">{member.name}</h3>
        <p>{member.nameMeaning[language]}</p>
        <p>
          {member.name} {member.being[language]}
        </p>
      </div>
    </article>
  );
};

/** Under the realm's name: the way to become a draconoid, or to yours. */
const Yours = ({ hall }: { hall: HallState["hall"] }) => {
  const t = COPY[useLanguage()];

  if (hall === undefined) {
    return <p className="court-hero__go" aria-busy="true" />;
  }

  if (hall === null) {
    return <p className="hint">{t.noHall}</p>;
  }

  return (
    <div className="court-hero__go">
      <Link href="/court-of-draconia/draconoid" className="btn btn--primary">
        {hall.mine ? t.change : t.become}
      </Link>
      <Link href="/court-of-draconia/hall" className="btn">
        {t.hall}
      </Link>
    </div>
  );
};

const Magic = () => {
  const t = COPY[useLanguage()];

  return (
    <section
      className="court-section court-magic stone--black"
      aria-labelledby="court-magic"
    >
      <div className="draconia-wrap">
        <h2 id="court-magic" className="display draconia-title">
          {t.magicTitle}
        </h2>
        <ul className="court-layers">
          <li>
            <div className="court-layers__art">
              {ELEMENTS.map((element) => (
                <Medallion key={element} element={element} />
              ))}
            </div>
            <h3 className="display">{t.names.element}</h3>
            <p>{t.layers.element}</p>
          </li>
          <li>
            <div className="court-layers__art">
              {AFFINITIES.map((affinity) => (
                <Avatar
                  key={affinity}
                  element="air"
                  affinity={affinity}
                  look={FIRST_LOOK}
                  tier="bronze"
                />
              ))}
            </div>
            <h3 className="display">{t.names.affinity}</h3>
            <p>{t.layers.affinity}</p>
          </li>
          <li>
            <div className="court-layers__art">
              <RoleSign role="wayfarer" />
              <RoleSign role="seer" />
              <RoleSign role="guardian" />
            </div>
            <h3 className="display">{t.names.role}</h3>
            <p>{t.layers.role}</p>
          </li>
          <li>
            <div className="court-layers__art">
              {TIERS.map((tier) => (
                <Avatar
                  key={tier}
                  element="fire"
                  affinity="light"
                  look={FIRST_LOOK}
                  tier={tier}
                />
              ))}
            </div>
            <h3 className="display">{t.names.tier}</h3>
            <p>{t.layers.tier}</p>
          </li>
        </ul>
        <Link href="/court-of-draconia/ultimates" className="btn btn--primary">
          {t.ultimates}
        </Link>
      </div>
    </section>
  );
};

/** The Court of Draconia's first page: the Court, and how its magic works. */
const Court = () => {
  const language = useLanguage();
  const t = COPY[language];
  const { hall } = useHall();
  useSide(hall?.mine?.affinity);

  return (
    <main className="court">
      <div className="court-hero">
        <div className="draconia-wrap court-hero__row">
          <div className="court-hero__text">
            <h2 className="display court-hero__title">{t.title}</h2>
            <p className="draconia-lead">{t.lead}</p>
            <Yours hall={hall} />
          </div>
          <img
            className="court-hero__island"
            src={island}
            width={1100}
            height={1113}
            alt={t.island}
          />
        </div>
      </div>

      <section className="court-section" aria-labelledby="court-rulers">
        <div className="draconia-wrap">
          <h2 id="court-rulers" className="display draconia-title">
            {t.rulersTitle}
          </h2>
          <div className="court-members court-members--rulers">
            {RULERS.map(({ affinity, member }) => (
              <Member
                key={member.id}
                member={member}
                title={`${member.title[language]} ${language === "en" ? "of the " : ""}${AFFINITY_INFO[affinity].of[language]}`}
                className={`court-member__niche--${affinity}`}
              />
            ))}
          </div>
        </div>
      </section>

      <section
        className="court-section court-section--next"
        aria-labelledby="court-advisors"
      >
        <div className="draconia-wrap">
          <div className="draconia-head">
            <h2 id="court-advisors" className="display draconia-title">
              {t.advisorsTitle}
            </h2>
            <p className="draconia-lead">{t.advisorsLead}</p>
          </div>
          <div className="court-members">
            {ADVISORS.map(({ element, member }) => (
              <Member
                key={member.id}
                member={member}
                title={`${member.title[language]} ${OF_SEASON[element][language]}`}
                className={`court-member__niche--${element}`}
              />
            ))}
          </div>
        </div>
      </section>

      {hall?.mine ? (
        <section className="court-section" aria-labelledby="court-yours">
          <div className="draconia-wrap court-yours">
            <h2 id="court-yours" className="display draconia-title">
              {t.yours}
            </h2>
            <DraconoidCard draconoid={hall.mine} />
          </div>
        </section>
      ) : null}

      <Magic />
    </main>
  );
};

export default Court;
