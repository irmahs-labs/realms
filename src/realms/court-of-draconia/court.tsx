import { useLanguage } from "../../lib/language";
import { Link } from "../../lib/router";
import courtArt from "./art/court.webp";
import { DraconoidCard } from "./draconoid-card";
import { Members } from "./members";
import { useHall, useSide } from "./use-hall";
import type { HallState } from "./use-hall";

const COPY = {
  en: {
    advisorsLead:
      "Each advisor watches over a season of Draconia: master of its element, and governor of its region.",
    art: "Ljósa, Tenebrus and their four advisors, as dragons, gathered around a star of every colour",
    become: "Become a draconoid",
    change: "Change your draconoid",
    hall: "Meet everyone’s draconoids",
    lead: "Two rulers and their four advisors, maintaining the balance of Draconia: a place where draconoids, half human and half dragon, thrive.",
    noHall:
      "The hall can’t be reached right now, so your draconoid can’t be shown.",
    rulersTitle: "The rulers and their advisors",
    title: "Court of Draconia",
    yours: "Your draconoid",
  },
  fr: {
    advisorsLead:
      "Chaque conseiller veille sur une saison de Draconia : maître de son élément, et gouverneur de sa région.",
    art: "Ljósa, Tenebrus et leurs quatre conseillers, en dragons, réunis autour d’une étoile de toutes les couleurs",
    become: "Devenir draconoïde",
    change: "Changer votre draconoïde",
    hall: "Rencontrer les draconoïdes de tout le monde",
    lead: "Deux souverains et leurs quatre conseillers maintiennent l’équilibre de Draconia : un lieu où s’épanouissent les draconoïdes, mi-humains, mi-dragons.",
    noHall:
      "La salle est injoignable pour le moment : votre draconoïde ne peut pas s’afficher.",
    rulersTitle: "Les souverains et leurs conseillers",
    title: "Cour de Draconia",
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

/** The Court of Draconia's first page: its dragons, and the visitor's draconoid. */
const Court = () => {
  const t = COPY[useLanguage()];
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
            className="court-hero__scene"
            src={courtArt}
            width={1125}
            height={1028}
            fetchPriority="high"
            alt={t.art}
          />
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
    </main>
  );
};

export default Court;
