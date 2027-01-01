import { useState } from "react";
import type { ReactNode } from "react";

import { signInUrl } from "../../lib/account";
import { useLanguage } from "../../lib/language";
import { Link } from "../../lib/router";
import { serverWords } from "../../lib/server-words";
import { useConfirm } from "../../lib/use-confirm";
import type { HallEntry } from "./api";
import { Clash } from "./clash";
import { DraconoidCard } from "./draconoid-card";
import { ElementSymbol } from "./element-symbol";
import { takeDown } from "./hall-api";
import { AFFINITY_INFO, ELEMENT_INFO, bentElement } from "./magic";
import { AFFINITIES, ELEMENTS, duoOf } from "./rules";
import type { Affinity, Element } from "./rules";
import { useHall, useSide } from "./use-hall";

const COPY = {
  en: {
    affinityFilter: "Affinity",
    all: "All",
    become: "Become a draconoid",
    count: (n: number) => (n === 1 ? "1 draconoid" : `${n} draconoids`),
    duoWith: (theirs: string) => `Unleash with ${theirs}`,
    elementFilter: "Element",
    empty: "No draconoid here yet.",
    emptyFiltered: "No draconoid matches these.",
    loading: "Opening the hall…",
    noServer: "The hall can’t be reached right now.",
    signIn: "Sign in to bring your draconoid",
    sub: "Everyone’s draconoids, newest first.",
    takeDown: "Take down",
    takeDownSure: "Sure? Press again",
    together: (yours: string, theirs: string, light: string, dark: string) =>
      `${yours} and ${theirs}: ${light} with ${dark}.`,
    title: "The hall",
    unleash:
      "Pick someone of the other affinity to unleash a duo ultimate with them.",
  },
  fr: {
    affinityFilter: "Affinité",
    all: "Tous",
    become: "Devenir draconoïde",
    count: (n: number) => (n === 1 ? "1 draconoïde" : `${n} draconoïdes`),
    duoWith: (theirs: string) => `Déchaîner avec ${theirs}`,
    elementFilter: "Élément",
    empty: "Aucun draconoïde ici pour l’instant.",
    emptyFiltered: "Aucun draconoïde ne correspond.",
    loading: "Ouverture de la salle…",
    noServer: "La salle est injoignable pour le moment.",
    signIn: "Se connecter pour amener votre draconoïde",
    sub: "Les draconoïdes de tout le monde, les plus récents d’abord.",
    takeDown: "Retirer",
    takeDownSure: "Sûr ? Appuyez encore",
    together: (yours: string, theirs: string, light: string, dark: string) =>
      `${yours} et ${theirs} : ${light} avec ${dark}.`,
    title: "La salle",
    unleash:
      "Choisissez quelqu’un de l’autre affinité pour déchaîner un ultime en duo.",
  },
};

type Filter<T> = T | "all";

/** One filter of the hall: "all", then each of its options. */
const FilterPicker = <T extends string>({
  label,
  all,
  options,
  value,
  nameOf,
  art,
  onPick,
}: {
  label: string;
  all: string;
  options: readonly T[];
  value: Filter<T>;
  nameOf: (option: T) => string;
  /** A picture before each option's name. */
  art?: Readonly<Record<T, ReactNode>>;
  onPick: (option: Filter<T>) => void;
}) => (
  <fieldset className="hall-filter">
    <legend className="sr-only">{label}</legend>
    <div className="hall-filter__options">
      {(["all", ...options] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onPick(option)}
        >
          {option === "all" ? null : art?.[option]}
          {option === "all" ? all : nameOf(option)}
        </button>
      ))}
    </div>
  </fieldset>
);

/** The ultimate your draconoid and another unleash, once one is picked. */
const DuoResult = ({
  mine,
  theirs,
}: {
  mine: HallEntry;
  theirs: HallEntry;
}) => {
  const language = useLanguage();
  const t = COPY[language];
  const duo = duoOf(mine, theirs);

  if (!duo) {
    return null;
  }

  const [light, dark] =
    mine.affinity === "light" ? [mine, theirs] : [theirs, mine];

  return (
    <div id="hall-duo-panel" className="hall-duo">
      <Clash light={duo.light} dark={duo.dark} id="hall-duo">
        <p>
          {t.together(
            mine.name,
            theirs.name,
            bentElement(light.element, "light", language).toLowerCase(),
            bentElement(dark.element, "dark", language).toLowerCase()
          )}
        </p>
      </Clash>
    </div>
  );
};

/** Each element's symbol, for its filter. */
const ELEMENT_SYMBOLS = {
  air: <ElementSymbol of="air" />,
  earth: <ElementSymbol of="earth" />,
  fire: <ElementSymbol of="fire" />,
  water: <ElementSymbol of="water" />,
} satisfies Record<Element, ReactNode>;

/** Light's and dark's, for theirs. */
const AFFINITY_SYMBOLS = {
  dark: <ElementSymbol of="dark" />,
  light: <ElementSymbol of="light" />,
} satisfies Record<Affinity, ReactNode>;

/** Everyone's draconoids, and what yours unleashes with each. */
const Hall = () => {
  const language = useLanguage();
  const t = COPY[language];
  const { account, hall, reload } = useHall();
  useSide(hall?.mine?.affinity);
  const confirm = useConfirm();
  const [element, setElement] = useState<Filter<Element>>("all");
  const [affinity, setAffinity] = useState<Filter<Affinity>>("all");
  const [partner, setPartner] = useState<HallEntry | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const mine = hall?.mine ?? null;

  const shown = (hall?.draconoids ?? []).filter(
    (draconoid) =>
      (element === "all" || draconoid.element === element) &&
      (affinity === "all" || draconoid.affinity === affinity)
  );

  // On a phone the ultimate opens above the card pressed, out of sight:
  // it is brought into view once drawn.
  const unleashWith = (draconoid: HallEntry) => {
    setPartner(draconoid);
    window.requestAnimationFrame(() =>
      document
        .querySelector("#hall-duo-panel")
        ?.scrollIntoView({ block: "start" })
    );
  };

  const remove = async (id: string) => {
    const result = await takeDown(id);

    if (result.ok) {
      setPartner((current) => (current?.id === id ? null : current));
      await reload();
    } else {
      setMessage(serverWords(result.message, language));
    }
  };

  const body = () => {
    if (hall === undefined) {
      return (
        <p className="hint" aria-busy="true">
          {t.loading}
        </p>
      );
    }

    if (hall === null) {
      return <p className="hint">{t.noServer}</p>;
    }

    if (shown.length === 0) {
      return (
        <p className="hint">
          {hall.draconoids.length === 0 ? t.empty : t.emptyFiltered}
        </p>
      );
    }

    return (
      <ul className="hall-list">
        {shown.map((draconoid) => {
          const yours = draconoid.id === mine?.id;
          const canDuo = Boolean(mine && !yours && duoOf(mine, draconoid));

          return (
            <li key={draconoid.id}>
              <DraconoidCard
                draconoid={draconoid}
                owner={yours ? undefined : draconoid.owner}
                yours={yours}
              >
                {canDuo ? (
                  <button
                    type="button"
                    className="btn"
                    aria-pressed={partner?.id === draconoid.id}
                    onClick={() => unleashWith(draconoid)}
                  >
                    {t.duoWith(draconoid.name)}
                  </button>
                ) : null}
                {hall.admin && !yours ? (
                  <button
                    type="button"
                    className="btn btn--quiet"
                    onClick={() =>
                      confirm.press(draconoid.id, () => remove(draconoid.id))
                    }
                  >
                    {confirm.armed === draconoid.id
                      ? t.takeDownSure
                      : t.takeDown}
                  </button>
                ) : null}
              </DraconoidCard>
            </li>
          );
        })}
      </ul>
    );
  };

  const invite = () => {
    if (mine) {
      return <p className="draconia-lead">{t.unleash}</p>;
    }

    if (account === null) {
      return (
        <a href={signInUrl()} className="btn btn--primary">
          {t.signIn}
        </a>
      );
    }

    return hall ? (
      <Link href="/court-of-draconia/draconoid" className="btn btn--primary">
        {t.become}
      </Link>
    ) : null;
  };

  return (
    <main className="draconia-wrap draconia-page">
      <div className="draconia-head">
        <h2 className="display draconia-title">{t.title}</h2>
        <p className="draconia-lead">{t.sub}</p>
        {invite()}
      </div>

      {mine && partner ? <DuoResult mine={mine} theirs={partner} /> : null}

      <section className="hall" aria-labelledby="hall-count">
        <h3 id="hall-count" className="display hall__count">
          {hall ? t.count(shown.length) : null}
        </h3>
        <div className="hall-filters">
          <FilterPicker
            label={t.elementFilter}
            all={t.all}
            options={ELEMENTS}
            value={element}
            nameOf={(option) => ELEMENT_INFO[option].name[language]}
            art={ELEMENT_SYMBOLS}
            onPick={setElement}
          />
          <FilterPicker
            label={t.affinityFilter}
            all={t.all}
            options={AFFINITIES}
            value={affinity}
            nameOf={(option) => AFFINITY_INFO[option].name[language]}
            art={AFFINITY_SYMBOLS}
            onPick={setAffinity}
          />
        </div>
        {message ? (
          <p className="hint" aria-live="polite">
            {message}
          </p>
        ) : null}
        {body()}
      </section>
    </main>
  );
};

export default Hall;
