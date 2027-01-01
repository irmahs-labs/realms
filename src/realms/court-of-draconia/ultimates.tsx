import { useState } from "react";
import type { CSSProperties } from "react";

import { useLanguage } from "../../lib/language";
import { ElementSymbol } from "./element-symbol";
import { DUO_KIND_INFO, bentElement, ultimateOf } from "./magic";
import { AFFINITIES, ELEMENTS, duoOf } from "./rules";
import type { Being } from "./rules";
import { useHall } from "./use-hall";

const COPY = {
  en: {
    change: "Change",
    choose: "Choose yours",
    sub: "Yours is in the middle, with what it unleashes with each of the others.",
    title: "Duo ultimates",
  },
  fr: {
    change: "Changer",
    choose: "Choisissez",
    sub: "Le vôtre est au milieu, avec ce qu’il déchaîne avec chacun des autres.",
    title: "Ultimes en duo",
  },
};

/** The eight a draconoid can be: light ones down the left, dark ones down the right. */
const BEINGS: readonly Being[] = AFFINITIES.flatMap((affinity) =>
  ELEMENTS.map((element) => ({ affinity, element }))
);

/** Degrees around the stone, clockwise from the right, from the top down on each side. */
const angleOf = ({ affinity, element }: Being) => {
  const down = ELEMENTS.indexOf(element) * 45;

  return affinity === "light" ? 247.5 - down : 292.5 + down;
};

/** Its place around the stone, for the styles. */
const at = (being: Being) =>
  // SAFETY: CSSProperties has no custom properties; --at is one, a string.
  ({ "--at": `${angleOf(being)}deg` }) as CSSProperties;

const isSame = (one: Being, other: Being) =>
  one.affinity === other.affinity && one.element === other.element;

/** An element on a coin of its affinity's stone. */
const Coin = ({ of }: { of: Being }) => (
  <span
    className={`duo-coin stone--${of.affinity === "light" ? "ivory" : "black"}`}
  >
    <ElementSymbol of={of.element} />
  </span>
);

interface StoneProps {
  yours: Being;
  partner: Being;
  onYours: (being: Being) => void;
  onPartner: (being: Being) => void;
}

/**
 * Yours in the middle of a stone, half light and half dark, the eight others
 * around it with what you unleash together. Pressing the middle turns the
 * eight into the ones to choose yours from.
 */
const DuoStone = ({ yours, partner, onYours, onPartner }: StoneProps) => {
  const language = useLanguage();
  const t = COPY[language];
  const [choosing, setChoosing] = useState(false);

  const nameOf = (being: Being) =>
    bentElement(being.element, being.affinity, language);

  const pick = (being: Being) => {
    if (choosing) {
      onYours(being);
      setChoosing(false);
    } else {
      onPartner(being);
    }
  };

  return (
    <div
      className={`duo-stone stone--ivory${choosing ? " duo-stone--choosing" : ""}`}
    >
      <span className="duo-stone__dark stone--black" aria-hidden="true" />
      <button
        type="button"
        className="duo-stone__yours"
        aria-expanded={choosing}
        onClick={() => setChoosing(!choosing)}
      >
        <Coin of={yours} />
        <span className="duo-stone__label">
          {choosing ? t.choose : t.change}
          <span className="sr-only"> ({nameOf(yours)})</span>
        </span>
      </button>
      {BEINGS.map((being) => (
        <button
          key={nameOf(being)}
          type="button"
          className={`duo-stone__spot duo-stone__spot--${being.affinity}`}
          style={at(being)}
          aria-pressed={isSame(being, choosing ? yours : partner)}
          onClick={() => pick(being)}
        >
          <ElementSymbol of={being.element} />
          <span className="duo-stone__name">
            {choosing ? nameOf(being) : ultimateOf(yours, being).name[language]}
          </span>
          {choosing ? null : (
            <span className="duo-stone__with">{nameOf(being)}</span>
          )}
        </button>
      ))}
    </div>
  );
};

/** What the visitor's draconoid unleashes with each of the others. */
const Ultimates = () => {
  const language = useLanguage();
  const t = COPY[language];
  const { hall } = useHall();
  const [chosen, setChosen] = useState<Being | null>(null);

  const [partner, setPartner] = useState<Being>({
    affinity: "dark",
    element: "fire",
  });

  // The visitor's own, once known, until they choose another.
  const yours: Being = chosen ??
    hall?.mine ?? { affinity: "light", element: "water" };

  const ultimate = ultimateOf(yours, partner);
  const kind = DUO_KIND_INFO[duoOf(yours, partner).kind];

  return (
    <main className="draconia-wrap draconia-page duo">
      <div className="draconia-head duo__head">
        <h2 className="display draconia-title">{t.title}</h2>
        <p className="draconia-lead">{t.sub}</p>
      </div>

      <DuoStone
        yours={yours}
        partner={partner}
        onYours={setChosen}
        onPartner={setPartner}
      />

      <section
        className="duo__told"
        aria-live="polite"
        aria-labelledby="ultimate-name"
      >
        <p className="draconia-kicker">{kind.name[language]}</p>
        <h3 id="ultimate-name" className="display duo__name">
          {ultimate.name[language]}
        </h3>
        <p className="draconia-lead">{ultimate.effect[language]}</p>
        <p className="duo__pair" aria-hidden="true">
          <Coin of={yours} />+<Coin of={partner} />
        </p>
        <p className="hint">{kind.about[language]}</p>
      </section>
    </main>
  );
};

export default Ultimates;
