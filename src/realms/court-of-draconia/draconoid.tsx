import { Fragment, useId, useState } from "react";
import type { ReactNode } from "react";

import { signInUrl } from "../../lib/account";
import { useLanguage } from "../../lib/language";
import { Link } from "../../lib/router";
import { serverWords } from "../../lib/server-words";
import { useTheme } from "../../lib/theme";
import { useConfirm } from "../../lib/use-confirm";
import type { HallEntry } from "./api";
import { Avatar } from "./avatar";
import { ELEMENT_QUARTERS, STONE } from "./element-art";
import { ElementSymbol } from "./element-symbol";
import { letGoMine, saveMine } from "./hall-api";
import {
  AFFINITY_INFO,
  ELEMENT_INFO,
  POWERS,
  ROLE_INFO,
  TIER_INFO,
  TIER_REACH,
  bentElement,
  ultimateOf,
} from "./magic";
import { RoleSign } from "./role-sign";
import {
  AFFINITIES,
  ELEMENTS,
  FIRST_LOOK,
  FIRST_TIER,
  LOOKS,
  MAX_NAME,
  ROLES,
  isValidName,
  tidyName,
} from "./rules";
import type { Affinity, Draconoid, Element, Look, Role } from "./rules";
import { useHall, useSide } from "./use-hall";

const COPY = {
  en: {
    affinity: "Affinity",
    base: (element: string, base: string) =>
      `Base form, shared by every ${element.toLowerCase()} draconoid: ${base}.`,
    element: "Element",
    letGo: "Let your draconoid go",
    letGoSure: "Sure? Press again",
    look: "Look",
    lookName: { 1: "Long hair", 2: "Short hair" },
    mirror: "its mirror:",
    name: "Name",
    nameHint: "Up to 30 letters, with spaces, hyphens or apostrophes.",
    newName: "Your draconoid",
    noServer:
      "The hall can’t be reached right now, so your draconoid can’t be saved.",
    powers: "Powers",
    role: "Role",
    save: "Save your draconoid",
    saved: "Saved. Everyone can meet your draconoid in the hall.",
    saving: "Saving…",
    signIn: "Sign in to save your draconoid",
    skills: "Skills",
    sub: "Half human, half dragon: choose your magic.",
    tierHint: "Every draconoid starts at bronze; rising comes later.",
    ultimates: "Your duo ultimates",
    ultimatesLead: (them: string) => `With a ${them} draconoid you unleash:`,
    title: "Carve your draconoid",
    viewHall: "See the hall",
  },
  fr: {
    affinity: "Affinité",
    base: (element: string, base: string) =>
      `Forme de base, commune à tout draconoïde de l’élément ${element} : ${base}.`,
    element: "Élément",
    letGo: "Libérer votre draconoïde",
    letGoSure: "Sûr ? Appuyez encore",
    look: "Apparence",
    lookName: { 1: "Cheveux longs", 2: "Cheveux courts" },
    mirror: "son reflet :",
    name: "Nom",
    nameHint:
      "Jusqu’à 30 lettres, avec des espaces, des traits d’union ou des apostrophes.",
    newName: "Votre draconoïde",
    noServer:
      "La salle est injoignable pour le moment : votre draconoïde ne peut pas être enregistré.",
    powers: "Pouvoirs",
    role: "Rôle",
    save: "Enregistrer votre draconoïde",
    saved:
      "Enregistré. Tout le monde peut rencontrer votre draconoïde dans la salle.",
    saving: "Enregistrement…",
    signIn: "Se connecter pour enregistrer",
    skills: "Sorts",
    sub: "Mi-humain, mi-dragon : choisissez votre magie.",
    tierHint:
      "Chaque draconoïde commence au bronze ; la suite viendra plus tard.",
    ultimates: "Vos ultimes en duo",
    ultimatesLead: (them: string) =>
      `Avec un draconoïde ${them}, vous déchaînez :`,
    title: "Sculptez votre draconoïde",
    viewHall: "Voir la salle",
  },
};

const OTHER: Readonly<Record<Affinity, Affinity>> = {
  dark: "light",
  light: "dark",
};

interface Choice {
  name: string;
  element: Element;
  affinity: Affinity;
  role: Role;
  look: Look;
}

/** A first draconoid, but for its affinity: the side the page is on. */
const FIRST_CHOICE: Omit<Choice, "affinity"> = {
  element: "earth",
  look: FIRST_LOOK,
  name: "",
  role: "wayfarer",
};

/** A set of pressed-or-not buttons, under its name. */
const Choices = <T extends string | number>({
  label,
  className,
  options,
  value,
  onPick,
  classOf,
  children,
}: {
  label: string;
  className: string;
  options: readonly T[];
  value: T;
  onPick: (option: T) => void;
  classOf?: (option: T) => string;
  /** What each button holds. */
  children: (option: T) => ReactNode;
}) => (
  <fieldset className="maker__set">
    <legend className="display maker__label">{label}</legend>
    <div className={className}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className={classOf?.(option)}
          aria-pressed={option === value}
          onClick={() => onPick(option)}
        >
          {children(option)}
        </button>
      ))}
    </div>
  </fieldset>
);

/** What the draconoid can do: its element's base form and powers, its role's skills, its ultimates. */
const Powers = ({ draconoid }: { draconoid: Draconoid }) => {
  const language = useLanguage();
  const t = COPY[language];
  const { element, affinity, role, tier } = draconoid;
  const info = ELEMENT_INFO[element];
  const them = OTHER[affinity];

  return (
    <div className="maker-powers">
      <h3 className="display maker-powers__title">{t.powers}</h3>
      <p>{t.base(info.name[language], info.base[language])}</p>
      <ul className="maker-powers__list">
        {POWERS[element].map((pair) => (
          <li key={pair.light.en}>
            <strong>{pair[affinity][language]}</strong>{" "}
            <span className="maker-powers__mirror">
              ({t.mirror} {pair[them][language]}, {pair.mirror[language]})
            </span>
          </li>
        ))}
      </ul>

      <h3 className="display maker-powers__title">
        {t.skills}: {ROLE_INFO[role].name[language]} ·{" "}
        {ROLE_INFO[role].focus[language]}
      </h3>
      <ul className="maker-powers__list">
        {ROLE_INFO[role].skills.map((skill) => (
          <li key={skill.en}>{skill[language]}</li>
        ))}
      </ul>
      <p className="hint">
        {TIER_INFO[tier].name[language]}: {TIER_REACH[tier][language]}
      </p>

      <h3 className="display maker-powers__title">{t.ultimates}</h3>
      {AFFINITIES.map((partner) => (
        <Fragment key={partner}>
          <p>{t.ultimatesLead(AFFINITY_INFO[partner].of[language])}</p>
          <ul className="maker-powers__list">
            {ELEMENTS.map((theirs) => (
              <li key={theirs}>
                <strong>
                  {
                    ultimateOf(draconoid, {
                      affinity: partner,
                      element: theirs,
                    }).name[language]
                  }
                </strong>{" "}
                <span className="maker-powers__mirror">
                  ({bentElement(theirs, partner, language)})
                </span>
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
    </div>
  );
};

/** Makes or remakes the visitor's draconoid, with a live card of what it is. */
const DraconoidMaker = () => {
  const language = useLanguage();
  const t = COPY[language];
  const { account, hall, reload } = useHall();
  const confirm = useConfirm();
  const theme = useTheme();
  const nameField = useId();
  const formId = useId();
  // Null until the visitor changes something: until then the form shows
  // their draconoid as it is, or a first one.
  const [edits, setEdits] = useState<Choice | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState<HallEntry | null>(null);
  const mine = hall?.mine ?? null;

  const choice: Choice =
    edits ??
    (mine
      ? {
          affinity: mine.affinity,
          element: mine.element,
          look: mine.look,
          name: mine.name,
          role: mine.role,
        }
      : { ...FIRST_CHOICE, affinity: theme });

  useSide(edits || mine ? choice.affinity : undefined);

  const tidy = tidyName(choice.name);
  const nameOk = isValidName(tidy);

  const draconoid: Draconoid = {
    ...choice,
    name: tidy || t.newName,
    tier: mine?.tier ?? FIRST_TIER,
  };

  const pick = (fields: Partial<Choice>) => {
    setEdits({ ...choice, ...fields });
    setSaved(null);
    setMessage(null);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const result = await saveMine({ ...choice, name: tidy });
    setSaving(false);

    if (result.ok) {
      setSaved(result.value);
      await reload();
      // Only once the hall has it, so the old one never shows in between;
      // anything changed meanwhile stays
      setEdits((now) => (now === edits ? null : now));
    } else {
      setMessage(serverWords(result.message, language));
    }
  };

  const letGo = async () => {
    const result = await letGoMine();

    if (result.ok) {
      setEdits(null);
      setSaved(null);
      await reload();
    } else {
      setMessage(serverWords(result.message, language));
    }
  };

  const action = () => {
    if (account === null) {
      return (
        <a href={signInUrl()} className="btn btn--primary">
          {t.signIn}
        </a>
      );
    }

    return (
      <button
        type="submit"
        form={formId}
        className="btn btn--primary"
        disabled={!nameOk || saving || account === undefined || !hall}
      >
        {saving ? t.saving : t.save}
      </button>
    );
  };

  return (
    <main className="draconia-wrap maker">
      <form
        id={formId}
        className="maker__form"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="draconia-head">
          <h2 className="display draconia-title">{t.title}</h2>
          <p className="draconia-lead">{t.sub}</p>
          {hall === null ? <p className="hint">{t.noServer}</p> : null}
        </div>
        <div>
          <label className="display maker__label" htmlFor={nameField}>
            {t.name}
          </label>
          <input
            id={nameField}
            className="field maker__name"
            value={choice.name}
            maxLength={MAX_NAME}
            autoComplete="off"
            aria-describedby={`${nameField}-hint`}
            onChange={(event) => pick({ name: event.target.value })}
          />
          <p id={`${nameField}-hint`} className="hint">
            {t.nameHint}
          </p>
        </div>
        <Choices
          label={t.element}
          className="maker-disc"
          options={ELEMENTS}
          value={choice.element}
          onPick={(element) => pick({ element })}
        >
          {(element) => (
            <>
              <img src={ELEMENT_QUARTERS[element]} alt="" />
              <span>{ELEMENT_INFO[element].name[language]}</span>
            </>
          )}
        </Choices>
        <Choices
          label={t.affinity}
          className="maker-sides"
          options={AFFINITIES}
          value={choice.affinity}
          onPick={(affinity) => pick({ affinity })}
          classOf={(affinity) => STONE[affinity]}
        >
          {(affinity) => (
            <>
              <ElementSymbol of={affinity} />
              <span className="display maker-sides__name">
                {AFFINITY_INFO[affinity].name[language]}
              </span>
              <span className="hint">
                {AFFINITY_INFO[affinity].about[language]}
              </span>
            </>
          )}
        </Choices>
        <Choices
          label={t.look}
          className="maker-looks"
          options={LOOKS}
          value={choice.look}
          onPick={(look) => pick({ look })}
        >
          {(look) => (
            <>
              <Avatar
                element={choice.element}
                affinity={choice.affinity}
                look={look}
                tier={draconoid.tier}
              />
              <span className="sr-only">{t.lookName[look]}</span>
            </>
          )}
        </Choices>
        <Choices
          label={t.role}
          className="maker-roles"
          options={ROLES}
          value={choice.role}
          onPick={(role) => pick({ role })}
        >
          {(role) => (
            <>
              <RoleSign role={role} />
              {ROLE_INFO[role].name[language]}
            </>
          )}
        </Choices>
      </form>

      <section
        className={`stele ${STONE[choice.affinity]}`}
        aria-label={t.newName}
      >
        <Avatar
          element={draconoid.element}
          affinity={draconoid.affinity}
          look={draconoid.look}
          tier={draconoid.tier}
        />
        <div>
          <h3 className="display stele__name">{draconoid.name}</h3>
          <p className="draconia-kicker">
            {TIER_INFO[draconoid.tier].name[language]} ·{" "}
            {bentElement(draconoid.element, draconoid.affinity, language)} ·{" "}
            {ROLE_INFO[draconoid.role].name[language]}
          </p>
        </div>
        <Powers draconoid={draconoid} />
        <p className="hint">{t.tierHint}</p>
        <div className="stele__actions">
          {action()}
          {mine ? (
            <button
              type="button"
              className="btn btn--quiet"
              onClick={() => confirm.press("let-go", letGo)}
            >
              {confirm.armed === "let-go" ? t.letGoSure : t.letGo}
            </button>
          ) : null}
        </div>
        <p className="hint" aria-live="polite">
          {saved ? (
            <>
              {t.saved} <Link href="/court-of-draconia/hall">{t.viewHall}</Link>
            </>
          ) : (
            message
          )}
        </p>
      </section>
    </main>
  );
};

export default DraconoidMaker;
