import type { Role } from "./rules";

/** Each role's sign, engraved in one line on a 36 grid. */
const SIGNS: Readonly<Record<Role, string>> = {
  artificer:
    "M14 4h8M15.5 4v9L7 28c-1 3 0 4 2 4h18c2 0 3-1 2-4l-8.5-15V4M11 22h14M18 25v4M16 27h4",
  guardian:
    "M18 3c4 3 8 4 12 4 0 12-3 20-12 26C9 27 6 19 6 7c4 0 8-1 12-4zM18 24c-9-6-6-12-2.5-11 1.3.3 2 1.2 2.5 2 .5-.8 1.2-1.7 2.5-2 3.5-1 6.5 5-2.5 11z",
  illusionist:
    "M5 9c8-4 18-4 26 0 1 12-4 21-13 24C9 30 4 21 5 9zM10 16c2-2 4-2 6 0M20 16c2-2 4-2 6 0M12 23c4 4 8 4 12 0",
  seer: "M3 18c5-7 10-10 15-10s10 3 15 10c-5 7-10 10-15 10S8 25 3 18zM18 13a5 5 0 1 0 0 10 5 5 0 1 0 0-10zM18 1v4M8 3l2 4M28 3l-2 4",
  summoner: "M18 3a15 15 0 1 0 0 30 15 15 0 1 0 0-30zM18 3l9 27L5 13h26L9 30z",
  wayfarer:
    "M9 5h10l1 13c3 1 9 2 12 5 2 2 1 6-2 6H9zM9 12H3M9 16.5H1M9 21H4M20 23h-4",
};

export const RoleSign = ({ role }: { role: Role }) => (
  <svg className="role-sign" viewBox="0 0 36 36" aria-hidden="true">
    <path d={SIGNS[role]} />
  </svg>
);
