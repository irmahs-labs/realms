import { useState } from "react";

import { useEdgeMask } from "../../lib/edge-mask";
import { useLanguage } from "../../lib/language";
import { Clash } from "./clash";
import { ULTIMATES, bentElement } from "./magic";
import { Medallion } from "./medallion";
import { ELEMENTS } from "./rules";
import type { Element } from "./rules";
import { useHall } from "./use-hall";

const COPY = {
  en: {
    caption:
      "Duo ultimates: a light draconoid’s element down the side, a dark one’s across the top. Order matters: light fire with dark earth is not dark fire with light earth.",
    corner: "Light ↓ · Dark →",
    same: "Same element",
    sub: "A light draconoid and a dark one together unleash a natural catastrophe.",
    title: "Duo ultimates",
    yours: (bent: string, where: string) =>
      `Your draconoid is ${bent.toLowerCase()}: yours are in its ${where}.`,
    yoursColumn: "column",
    yoursRow: "row",
  },
  fr: {
    caption:
      "Ultimes en duo : l’élément d’un draconoïde de lumière sur le côté, celui d’un draconoïde d’ombre en haut. L’ordre compte : le feu de lumière avec la terre d’ombre n’est pas le feu d’ombre avec la terre de lumière.",
    corner: "Lumière ↓ · Ombre →",
    same: "Même élément",
    sub: "Un draconoïde de lumière et un draconoïde d’ombre déchaînent ensemble une catastrophe naturelle.",
    title: "Ultimes en duo",
    yours: (bent: string, where: string) =>
      `Votre draconoïde est ${bent.toLowerCase()} : les vôtres sont dans sa ${where}.`,
    yoursColumn: "colonne",
    yoursRow: "ligne",
  },
};

interface Cell {
  light: Element;
  dark: Element;
}

/** All sixteen duo ultimates, and what the one picked does. */
const Ultimates = () => {
  const language = useLanguage();
  const scroller = useEdgeMask<HTMLDivElement>();
  const t = COPY[language];
  const { hall } = useHall();
  const mine = hall?.mine ?? null;
  const [chosen, setChosen] = useState<Cell | null>(null);

  // Until one is chosen, it opens on one of the visitor's own, once their
  // draconoid is known, and on Meteor otherwise.
  const picked: Cell =
    chosen ??
    (mine?.affinity === "light"
      ? { dark: "earth", light: mine.element }
      : { dark: mine?.element ?? "earth", light: "fire" });

  const isMine = (cell: Cell) =>
    mine !== null &&
    (mine.affinity === "light"
      ? cell.light === mine.element
      : cell.dark === mine.element);

  return (
    <main className="draconia-wrap draconia-page">
      <div className="draconia-head">
        <h2 className="display draconia-title">{t.title}</h2>
        <p className="draconia-lead">{t.sub}</p>
        {mine ? (
          <p>
            {t.yours(
              bentElement(mine.element, mine.affinity, language),
              mine.affinity === "light" ? t.yoursRow : t.yoursColumn
            )}
          </p>
        ) : null}
      </div>

      <Clash light={picked.light} dark={picked.dark} id="ultimate-name" />

      <div>
        <p className="ultimates__caption" aria-hidden="true">
          {t.caption}
        </p>
        <div className="ultimates-scroll edge-mask" ref={scroller}>
          <table className="ultimates">
            <caption className="sr-only">{t.caption}</caption>
            <thead>
              <tr>
                <th scope="col" className="ultimates__corner">
                  {t.corner}
                </th>
                {ELEMENTS.map((dark) => (
                  <th key={dark} scope="col">
                    <Medallion element={dark} affinity="dark" />
                    {bentElement(dark, "dark", language)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ELEMENTS.map((light) => (
                <tr key={light}>
                  <th scope="row">
                    <Medallion element={light} />
                    {bentElement(light, "light", language)}
                  </th>
                  {ELEMENTS.map((dark) => {
                    const cell = { dark, light };

                    const classes = [
                      "ultimates__cell",
                      light === dark ? "ultimates__cell--same" : "",
                      isMine(cell) ? "ultimates__cell--mine" : "",
                    ]
                      .filter(Boolean)
                      .join(" ");

                    return (
                      <td key={dark} className={classes}>
                        <button
                          type="button"
                          className="ultimates__pick"
                          aria-pressed={
                            picked.light === light && picked.dark === dark
                          }
                          onClick={() => setChosen(cell)}
                        >
                          {ULTIMATES[light][dark].name[language]}
                          {light === dark ? (
                            <span className="sr-only"> ({t.same})</span>
                          ) : null}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
};

export default Ultimates;
