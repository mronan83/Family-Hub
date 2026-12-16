'use client';

import { Button, Fold, Icon } from '@familywise/ui';
import { useMemo, useState } from 'react';
import { brandOf, type GroceryBrand, withBrand } from '@/lib/grocery-brands';
import {
  boughtLine,
  boughtSummary,
  type BoughtRow,
  FIRST_ROWS,
  lastGotWords,
  searchBought,
} from '@/lib/grocery-bought';
import type { GroceryStore } from '@/lib/groceries';
import { addBought, unparkGroceries } from './actions';

/** [MEAL-32] What Add sends: the thing and last time's details, checked by the action. */
export const pickValue = (r: BoughtRow) =>
  JSON.stringify({
    name: r.name,
    key: r.key,
    amount: r.amount,
    categoryId: r.categoryId,
    storeId: r.storeId,
    brandId: r.brandId,
  });

/**
 * [MEAL-32][US-725] Bought before (WP-131, D-163), folded under Got recently: everything the
 * household has ever bought, most bought first, each with when it was last got, how many times and
 * last time's store. Add puts it on the list as last time; On the list for one already open; Add
 * back for one under For later (the owner's Q1). A search over the whole history; ten rows, then
 * Show all (Q3). Admin app only (Q2).
 */
export function BoughtBefore({
  rows,
  today,
  stores,
  brands,
  storeFilter,
  open,
  initialSearch = '',
}: {
  rows: readonly BoughtRow[];
  today: string;
  stores: readonly GroceryStore[];
  brands: readonly GroceryBrand[];
  storeFilter: string;
  open: boolean;
  /** For the dev page only: the search typed. */
  initialSearch?: string;
}) {
  const [q, setQ] = useState(initialSearch);
  const [all, setAll] = useState(false);
  const found = useMemo(() => searchBought(rows, q), [rows, q]);
  const shown = all || q.trim() ? found : found.slice(0, FIRST_ROWS);
  const storeName = (id: string | null) => stores.find((s) => s.id === id)?.name ?? null;
  return (
    <Fold
      id="bought"
      title={
        <>
          Bought before
          {rows.length > 0 ? (
            <>
              {' '}
              <span className="fw-groc__count">{rows.length}</span>
            </>
          ) : null}
        </>
      }
      headingId="bought-heading"
      open={open}
      summary={[
        <span key="s">
          {rows.length > 0 ? (
            <>
              <b>{boughtSummary(rows)}</b> · anything you’ve ever got
            </>
          ) : (
            boughtSummary(rows)
          )}
        </span>,
      ]}
    >
      {rows.length === 0 ? (
        <p className="fw-muted">
          Nothing bought yet. Whatever is ticked as got, here or at the board, comes here for good,
          ready to add again.
        </p>
      ) : (
        <>
          <p className="fw-muted">
            Everything ticked as got, here or at the board, most bought first. <b>Add</b> puts it on
            the list as last time: its amount, aisle, store and brand.
          </p>
          <label className="fw-groc__boughtfind">
            <span className="fw-visually-hidden">Find something bought before</span>
            <input
              id="bought-search"
              className="fw-input"
              type="search"
              autoComplete="off"
              placeholder="Find something, like paprika"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          {found.length === 0 ? (
            <p className="fw-muted" role="status">
              Nothing bought before matches “{q.trim()}”.
            </p>
          ) : (
            <ul className="fw-groc__rows" aria-label="Bought before">
              {shown.map((r) => (
                <li key={r.key} className="fw-groc__row fw-groc__row--got">
                  <span className="fw-groc__words">
                    <span className="fw-groc__l1">
                      <strong>{withBrand(r.name, brandOf(r.brandId, brands))}</strong>
                      {r.amount ? <span className="fw-groc__amt">{r.amount}</span> : null}
                    </span>
                    <span className="fw-groc__l2">
                      {boughtLine(r, today, storeName(r.storeId))}
                    </span>
                  </span>
                  {r.state.kind === 'on-list' ? (
                    <span className="fw-muted fw-groc__onlist">On the list</span>
                  ) : r.state.kind === 'for-later' ? (
                    <form action={unparkGroceries}>
                      <input type="hidden" name="ids" value={r.state.itemId} />
                      <input type="hidden" name="store" value={storeFilter} />
                      <Button
                        type="submit"
                        variant="secondary"
                        icon="plus"
                        aria-label={`Add back ${r.name}`}
                      >
                        Add back
                      </Button>
                    </form>
                  ) : (
                    <form action={addBought}>
                      <input type="hidden" name="bought" value={pickValue(r)} />
                      <input type="hidden" name="store" value={storeFilter} />
                      <Button
                        type="submit"
                        variant="secondary"
                        icon="plus"
                        aria-label={`Add ${r.name} to the list`}
                      >
                        Add
                      </Button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!all && !q.trim() && found.length > FIRST_ROWS ? (
            <p>
              <Button type="button" variant="ghost" onClick={() => setAll(true)}>
                Show all {found.length}
              </Button>
            </p>
          ) : null}
        </>
      )}
    </Fold>
  );
}

/**
 * [MEAL-32] The add field's recall (WP-131): past things matching what's typed, picked in one tap to
 * go on as last time. Each is a submit button of the add field's own form, sending the thing as
 * `bought`; one already on the list says so and can't be picked. Typing on and pressing Add still
 * adds exactly what was typed.
 */
export function Recall({
  rows,
  typed,
  today,
  stores,
  brands,
  pending,
}: {
  rows: readonly BoughtRow[];
  typed: string;
  /** The household's today, for "Last got 6 weeks ago". */
  today: string;
  stores: readonly GroceryStore[];
  brands: readonly GroceryBrand[];
  pending: boolean;
}) {
  if (rows.length === 0) return null;
  const storeName = (id: string | null) => stores.find((s) => s.id === id)?.name ?? null;
  return (
    <div className="fw-groc__recall" role="group" aria-label="Bought before">
      <p className="fw-groc__recallh">Bought before</p>
      <ul>
        {rows.map((r) => {
          const name = withBrand(r.name, brandOf(r.brandId, brands));
          const line =
            r.state.kind === 'on-list'
              ? 'On the list'
              : [lastGotWords(r.last, today), r.amount, storeName(r.storeId)]
                  .filter(Boolean)
                  .join(' · ');
          return (
            <li key={r.key}>
              {r.state.kind === 'on-list' ? (
                <span className="fw-groc__recallrow">
                  <span className="fw-groc__recallwords">
                    <strong>{name}</strong>
                    <span>{line}</span>
                  </span>
                </span>
              ) : (
                <button
                  type="submit"
                  name="bought"
                  value={pickValue(r)}
                  className="fw-groc__recallrow"
                  disabled={pending}
                  aria-label={`Add ${r.name} as last time`}
                >
                  <span className="fw-groc__recallwords">
                    <strong>{name}</strong>
                    <span>{line}</span>
                  </span>
                  <Icon name="plus" size={22} className="fw-groc__recalladd" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="fw-groc__recallnew">
        Or press <b>Add</b> for “{typed.trim()}” as you typed it
      </p>
    </div>
  );
}
