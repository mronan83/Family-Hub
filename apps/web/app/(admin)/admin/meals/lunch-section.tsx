import type { AvatarKey, MemberColor } from '@familywise/ui';
import Link from 'next/link';
import type { LunchChild } from '@/lib/lunch';
import { LunchWeek } from './lunch-week';

/**
 * [MEAL-04][US-703] School lunch for the week: [MEAL-13] one child's Monday to Friday as a list of
 * days (WP-74, D-98), each day's Buy or Bring and, on a Buy day, the day's menu to pick from (WP-49,
 * WP-64); then each child's usual week, Monday to Friday, and the school menu their lunch comes from.
 * [MEAL-04][NFR-13-w] The usual week is a row under the days, the child's line ("Sam: Mon Buy · …"),
 * that opens a sheet with Buy and Bring per weekday and the school menu (WP-134, D-166 (9)).
 */
export function LunchSection({
  week,
  today,
  lunch,
  menus = [],
  members,
  usualOpen = false,
}: {
  week: string;
  /** The household's today, outlined on the list. */
  today: string;
  lunch: LunchChild[];
  /** The household's school menus (WP-27). */
  menus?: { id: string; name: string }[];
  /** The family, for each child's name and face. */
  members: { id: string; displayName: string; avatarKey?: AvatarKey | null; color?: MemberColor }[];
  /** [NFR-13-w] Usual week's sheet open at first (the dev page's picture). */
  usualOpen?: boolean;
}) {
  if (lunch.length === 0) return null;
  return (
    <section className="fw-group fw-lunch" id="lunch" aria-labelledby="lunch-heading">
      <h2 className="fw-group__title" id="lunch-heading">
        <span>School lunch</span>
        <span className="fw-group__aside">
          <Link href="/admin/meals/menus" className="fw-pagebar__btn fw-press">
            School menus
          </Link>
        </span>
      </h2>
      <LunchWeek
        week={week}
        today={today}
        menus={menus}
        usualOpen={usualOpen}
        lunch={lunch.map((c) => {
          const m = members.find((x) => x.id === c.memberId);
          return {
            ...c,
            name: m?.displayName ?? 'A child',
            avatarKey: m?.avatarKey ?? null,
            ...(m?.color ? { color: m.color } : {}),
          };
        })}
      />
      <p className="fw-group__foot">
        Open a day to change Buy or Bring and, on a Buy day, pick from the school’s menu. A check
        means the day is set. A change a child made on the board waits for you on Today; your own
        change here is made at once.
      </p>
    </section>
  );
}
