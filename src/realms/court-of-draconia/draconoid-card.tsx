import type { ReactNode } from "react";

import { useLanguage } from "../../lib/language";
import { Avatar } from "./avatar";
import { STONE } from "./element-art";
import { ROLE_INFO, TIER_INFO, bentElement } from "./magic";
import type { Draconoid } from "./rules";

const COPY = {
  en: { by: "by", yours: "Yours" },
  fr: { by: "par", yours: "Le vôtre" },
};

interface DraconoidCardProps {
  draconoid: Draconoid;
  /** Who made it, "Ana L."; none for your own. */
  owner?: string;
  yours?: boolean;
  /** Buttons at its foot. */
  children?: ReactNode;
}

/**
 * A draconoid as an arched plaque, carved in ivory stone when it is light
 * and black when it is dark: its avatar, its name, and what it is, "Bronze
 * · Dark fire · Seer".
 */
export const DraconoidCard = ({
  draconoid,
  owner,
  yours = false,
  children,
}: DraconoidCardProps) => {
  const language = useLanguage();
  const t = COPY[language];
  const { name, element, affinity, role, look, tier } = draconoid;

  return (
    <article className={`plaque ${STONE[affinity]}`}>
      <Avatar element={element} affinity={affinity} look={look} tier={tier} />
      <div>
        <h3 className="display plaque__name">{name}</h3>
        <p className="plaque__what">
          {TIER_INFO[tier].name[language]} ·{" "}
          {bentElement(element, affinity, language)} ·{" "}
          {ROLE_INFO[role].name[language]}
        </p>
        {yours ? <p className="plaque__what">{t.yours}</p> : null}
        {owner ? (
          <p className="plaque__what">
            {t.by} {owner}
          </p>
        ) : null}
      </div>
      {children ? <div className="plaque__actions">{children}</div> : null}
    </article>
  );
};
