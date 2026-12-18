'use client';

import { Icon, Sheet } from '@familywise/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { andList } from '@/lib/format';
import type { GroceryItem } from '@/lib/groceries';
import { rowNotes, startTicked, type WeekReview } from '@/lib/meal-groceries';
import { addWeekToGroceries } from './actions';

/**
 * [MEAL-19][MEAL-20] The week's Add to groceries (WP-105, D-138 (6)): each planned meal with its
 * ingredients, in day order; what we usually have and a meal already added that week start unticked;
 * a row that merges says what it makes. Nothing is added until "Add n" on the sheet's bar (on the
 * foundation's sheet, WP-134).
 */
export function WeekGroceries({
  review,
  open,
  week,
  cancelHref,
}: {
  review: WeekReview;
  open: readonly GroceryItem[];
  week: string;
  cancelHref: string;
}) {
  const [ticked, setTicked] = useState<Set<string>>(() => startTicked(review));
  const notes = useMemo(() => rowNotes(review, ticked, open), [review, ticked, open]);
  const router = useRouter();
  const [shown, setShown] = useState(true);
  const toggle = (id: string) =>
    setTicked((was) => {
      const next = new Set(was);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const n = ticked.size;
  return (
    <Sheet
      open={shown}
      onClose={() => {
        setShown(false);
        router.replace(cancelHref, { scroll: false });
      }}
      title="Add this week to groceries"
      action={{
        label: `Add ${n}`,
        form: 'week-groceries',
        disabled: n === 0,
        ariaLabel: `Add ${n} to groceries`,
      }}
    >
      <p className="fw-group__foot fw-wg__help">
        Untick what you have. Things already on the list are merged, not added twice.
        {review.without.length > 0
          ? ` ${andList(review.without)} ${review.without.length === 1 ? 'has' : 'have'} no ingredients yet.`
          : ''}
      </p>
      {review.meals.length === 0 ? (
        <p className="fw-group__foot fw-wg__help">
          No meal planned this week has ingredients yet. Add them in the Meal library.
        </p>
      ) : null}
      <form
        id="week-groceries"
        action={addWeekToGroceries}
        className="fw-wg"
        aria-label="Add this week to groceries"
      >
        <input type="hidden" name="week" value={week} />
        <input type="hidden" name="rows" value={JSON.stringify([...ticked])} />
        {review.meals.map((m) => (
          <section key={m.entryId} className="fw-group" aria-label={`${m.name}, ${m.day}`}>
            <h2 className="fw-group__title">
              <span className="fw-wg__meal">
                <Icon name="utensils" size={16} />
                {m.name} · {m.day}
              </span>
            </h2>
            <ul className="fw-group__list" role="list">
              {m.rows.map((r) => {
                const note = notes.get(r.id);
                return (
                  <li key={r.id} className="fw-cell">
                    <label className="fw-cell__hit fw-press fw-wg__row">
                      <input
                        type="checkbox"
                        checked={ticked.has(r.id)}
                        onChange={() => toggle(r.id)}
                      />
                      <span className="fw-cell__text fw-wg__name">
                        <span className="fw-cell__title">
                          {r.name}
                          {r.amount ? <span className="fw-wg__amt"> {r.amount}</span> : null}
                        </span>
                      </span>
                      {note ? (
                        <span className={`fw-wg__note${note.merge ? ' fw-wg__note--merge' : ''}`}>
                          {note.text}
                        </span>
                      ) : null}
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </form>
    </Sheet>
  );
}
