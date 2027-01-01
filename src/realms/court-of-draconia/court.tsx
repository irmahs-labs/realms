import { useLanguage } from "../../lib/language";
import { Link } from "../../lib/router";
import { Avatar } from "./avatar";
import { DraconoidCard } from "./draconoid-card";
import { ElementSymbol } from "./element-symbol";
import { Members } from "./members";
import { RoleSign } from "./role-sign";
import { AFFINITIES, ELEMENTS, FIRST_LOOK, TIERS } from "./rules";
import { sceneOfVisit } from "./scenes";
import { useHall, useSide } from "./use-hall";
import type { HallState } from "./use-hall";

const COPY = {
  en: {
    advisorsLead:
      "Each advisor watches over a season of Draconia: master of its element, and governor of its region.",
    become: "Become a draconoid",
    change: "Change your draconoid",
    hall: "Meet everyone’s draconoids",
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
    rulersTitle: "The rulers and their advisors",
    title: "Court of Draconia",
    ultimates: "See the duo ultimates",
    yours: "Your draconoid",
  },
  fr: {
    advisorsLead:
      "Chaque conseiller veille sur une saison de Draconia : maître de son élément, et gouverneur de sa région.",
    become: "Devenir draconoïde",
    change: "Changer votre draconoïde",
    hall: "Rencontrer les draconoïdes de tout le monde",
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
    rulersTitle: "Les souverains et leurs conseillers",
    title: "Cour de Draconia",
    ultimates: "Voir les ultimes en duo",
    yours: "Votre draconoïde",
  },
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
                <ElementSymbol key={element} of={element} />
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
  const scene = sceneOfVisit();

  return (
    <main className="court">
      <div className="court-hero">
        <div className="draconia-wrap court-hero__row">
          <div className="court-hero__text">
            <h2 className="display court-hero__title">{t.title}</h2>
            <p className="draconia-lead">{t.lead}</p>
            <Yours hall={hall} />
          </div>
          {scene ? (
            <img
              className="court-hero__scene"
              src={scene.src}
              width={1120}
              height={1120}
              fetchPriority="high"
              alt={scene.alt[language]}
            />
          ) : null}
        </div>
      </div>

      <section className="court-section" aria-labelledby="court-rulers">
        <div className="draconia-wrap">
          <div className="draconia-head">
            <h2 id="court-rulers" className="display draconia-title">
              {t.rulersTitle}
            </h2>
            <p className="draconia-lead">{t.advisorsLead}</p>
          </div>
          <Members />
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
