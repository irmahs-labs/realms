/**
 * The app icons: Realms' own and one for each realm, pictures of a family.
 * Each is one frosted glass object on a deep glass tile, the same in both
 * themes, 208 px a side so that they serve as the browser tab's icon too.
 */

/**
 * Realms' own icon, a ringed planet: the same picture as its icon on
 * irmahs.dev's desktop (IrmaOS), and the favicon.
 */
export const REALMS_ICON = "/favicon.png";

/** A realm's icon, public/icons/<slug>.png. */
export const realmIcon = (slug: string): string => `/icons/${slug}.png`;

export const RealmsIcon = ({ size = 40 }: { size?: number }) => (
  <img src={REALMS_ICON} alt="" width={size} height={size} />
);

export const RealmIcon = ({
  slug,
  size = 40,
}: {
  slug: string;
  size?: number;
}) => <img src={realmIcon(slug)} alt="" width={size} height={size} />;
