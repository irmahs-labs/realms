/**
 * The 40 × 40 app icons. Each realm's is drawn flat in Cute Matcha's Light
 * Matcha colours, the same in both themes, with a 1.5px `text` rim, which
 * disappears in Light Matcha and turns cream in Dark Matcha, so its edge
 * reads on either header. Realms' own is a picture, public/favicon.png.
 */

/**
 * Realms' own icon, a ringed planet: the same picture as its icon on
 * irmahs.dev's desktop (IrmaOS), and the favicon.
 */
export const RealmsIcon = ({ size = 40 }: { size?: number }) => (
  <img src="/favicon.png" alt="" width={size} height={size} />
);

/** A spellbook, shut, with a crescent moon and a star on its cover. */
export const BookOfShadowsIcon = () => (
  <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40">
    <rect
      x="3"
      y="3"
      width="34"
      height="34"
      rx="9"
      fill="#d4dd9c"
      stroke="var(--text)"
      strokeWidth="1.5"
    />
    <rect x="11" y="8" width="19" height="24" rx="2.5" fill="#2f3b34" />
    <path d="M14.5 8v24" stroke="#afc584" strokeWidth="1.5" />
    <path d="M23.5 13.5a5 5 0 1 0 0 9a4 4 0 1 1 0-9z" fill="#fff3cf" />
    <path
      d="M26.5 22.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"
      fill="#fff3cf"
    />
  </svg>
);

/** A cream crown, its middle point a dragon's horn, a green jewel at its heart. */
export const CourtOfDraconiaIcon = () => (
  <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40">
    <rect
      x="3"
      y="3"
      width="34"
      height="34"
      rx="9"
      fill="#d4dd9c"
      stroke="var(--text)"
      strokeWidth="1.5"
    />
    <path
      d="M8 29.5V16l6.5 5.5L20 9l5.5 12.5L32 16v13.5z"
      fill="#fff3cf"
      stroke="#2f3b34"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle
      cx="20"
      cy="23.5"
      r="2.8"
      fill="#afc584"
      stroke="#2f3b34"
      strokeWidth="1.2"
    />
  </svg>
);
