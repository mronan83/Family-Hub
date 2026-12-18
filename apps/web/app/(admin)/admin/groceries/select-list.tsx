'use client';

import { Button, Icon, type IconName, Sheet } from '@familywise/ui';
import { useState } from 'react';
import type { GroceryBrand } from '@/lib/grocery-brands';
import type { GroceryCategory, GroceryStore, Person, Section } from '@/lib/groceries';
import {
  moveGroceries,
  parkGroceries,
  removeGroceries,
  setGroceriesBrand,
  setGroceriesStore,
} from './actions';
import { BrandField } from './brand-field';
import { CategoryHead, ItemWords } from './rows';

type Tool = 'move' | 'store' | 'brand' | 'remove';

/**
 * [MEAL-23][NFR-13-r] Select (D-138 (3); on the redesign, WP-134, D-166 (6)): a square on each row
 * instead of the circle, no ⋯ or +; the bar at the foot says how many are ticked and holds Move to,
 * Store, [MEAL-29] Brand (WP-116), [MEAL-31] Not this week (WP-127) and Remove, off with none
 * ticked. Move to, Store and Brand open their picker in a sheet; Remove asks first, in its sheet.
 * Done, above the title, goes back to ticking.
 */
export function SelectList({
  sections,
  categories,
  stores,
  brands,
  people,
  initial,
  storeFilter,
  initialPanel = null,
}: {
  sections: readonly Section[];
  categories: readonly GroceryCategory[];
  stores: readonly GroceryStore[];
  brands: readonly GroceryBrand[];
  people: readonly Person[];
  initial: readonly string[];
  storeFilter: string;
  initialPanel?: 'move' | 'brand' | null;
}) {
  const [chosen, setChosen] = useState<Set<string>>(new Set(initial));
  const [tool, setTool] = useState<Tool | null>(initialPanel);
  const [brand, setBrand] = useState('');
  const toggle = (id: string) =>
    setChosen((was) => {
      const next = new Set(was);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const n = chosen.size;
  const counts = new Map(sections.map((s) => [s.category.id, s.items.length]));
  const hidden = (
    <>
      {[...chosen].map((id) => (
        <input key={id} type="hidden" name="ids" value={id} />
      ))}
      <input type="hidden" name="store" value={storeFilter} />
    </>
  );
  const what = `${n} item${n === 1 ? '' : 's'}`;
  const tools: { key: Tool | 'later'; icon: IconName; word: string }[] = [
    { key: 'move', icon: 'list-check', word: 'Move to' },
    { key: 'store', icon: 'store', word: 'Store' },
    { key: 'brand', icon: 'tag', word: 'Brand' },
    { key: 'later', icon: 'clock', word: 'Not this week' },
    { key: 'remove', icon: 'trash', word: 'Remove' },
  ];
  const sheet = {
    move: { title: `Move ${what} to`, action: 'Move' },
    store: { title: `Where to get ${what}`, action: 'Done' },
    brand: { title: `Brand of ${what}`, action: 'Done' },
    remove: { title: `Remove ${what}?`, action: 'Remove' },
  } as const;

  return (
    <div className="fw-groc__select">
      {sections.map((s) => (
        <section
          key={s.category.id}
          className="fw-group fw-groc__cat"
          aria-labelledby={`cat-${s.category.id}`}
        >
          <CategoryHead section={s} />
          <ul className="fw-group__list fw-day__list" role="list">
            {s.items.map((item) => {
              const on = chosen.has(item.id);
              return (
                <li
                  key={item.id}
                  className={`fw-day__row fw-groc__item${on ? ' fw-groc__item--sel' : ''}`}
                >
                  <label className="fw-groc__square">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggle(item.id)}
                      aria-label={`Select ${item.name}`}
                    />
                    <i>
                      <Icon name="check" size={16} />
                    </i>
                  </label>
                  <span className="fw-day__main">
                    <ItemWords item={item} stores={stores} brands={brands} people={people} />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <div className="fw-toolbar" role="region" aria-label="Selected">
        <p aria-live="polite">
          <b>{n} selected</b>
        </p>
        <ul>
          {tools.map((t) =>
            t.key === 'later' ? (
              <li key={t.key}>
                {/* [MEAL-31] Not this week: every one selected goes under For later (WP-127). */}
                <form action={parkGroceries}>
                  {hidden}
                  <button type="submit" className="fw-toolbar__tool fw-press" disabled={n === 0}>
                    <Icon name={t.icon} size={22} />
                    {t.word}
                  </button>
                </form>
              </li>
            ) : (
              <li key={t.key}>
                <button
                  type="button"
                  className={`fw-toolbar__tool fw-press${t.key === 'remove' ? ' fw-toolbar__tool--rm' : ''}`}
                  disabled={n === 0}
                  aria-haspopup="dialog"
                  aria-expanded={tool === t.key}
                  onClick={() => setTool(t.key as Tool)}
                >
                  <Icon name={t.icon} size={22} />
                  {t.word}
                </button>
              </li>
            ),
          )}
        </ul>
      </div>

      <Sheet
        open={tool !== null && n > 0}
        onClose={() => setTool(null)}
        title={tool ? sheet[tool].title : ''}
        action={tool ? { label: sheet[tool].action, form: `select-${tool}` } : undefined}
      >
        {tool === 'move' ? (
          <form
            id="select-move"
            action={moveGroceries}
            className="fw-groc__pick"
            aria-label={`Move ${what} to`}
          >
            {hidden}
            <section className="fw-group">
              <ul className="fw-group__list" role="list">
                {categories.map((c) => (
                  <li key={c.id} className="fw-cell fw-cell--icon">
                    <label className="fw-cell__hit fw-press fw-groc__opt">
                      <span className="fw-cell__icon" data-tone="primary">
                        <Icon name={c.icon as IconName} size={20} />
                      </span>
                      <span className="fw-cell__text">
                        <span className="fw-cell__title">{c.name}</span>
                        <span className="fw-cell__sub">
                          {counts.get(c.id) ? `${counts.get(c.id)} on the list` : 'Empty'}
                        </span>
                      </span>
                      <input type="radio" name="categoryId" value={c.id} required />
                      <Icon name="check" size={20} className="fw-groc__picked" />
                    </label>
                  </li>
                ))}
              </ul>
            </section>
            <section className="fw-group">
              <label className="fw-groc__newcat">
                <span className="fw-visually-hidden">New category…</span>
                <input
                  className="fw-input"
                  name="newCategory"
                  maxLength={40}
                  autoComplete="off"
                  placeholder="Or a new category, like Fruit"
                  onInput={(e) => {
                    const radios = e.currentTarget.form?.querySelectorAll<HTMLInputElement>(
                      'input[name="categoryId"]',
                    );
                    radios?.forEach((r) => {
                      r.required = !e.currentTarget.value.trim();
                      if (e.currentTarget.value.trim()) r.checked = false;
                    });
                  }}
                />
              </label>
            </section>
          </form>
        ) : tool === 'store' ? (
          <form
            id="select-store"
            action={setGroceriesStore}
            className="fw-groc__pick"
            aria-label={`Store for ${what}`}
          >
            {hidden}
            <section className="fw-group">
              <ul className="fw-group__list" role="list">
                {[{ id: '', name: 'Any store' }, ...stores].map((x) => (
                  <li key={x.id || 'any'} className="fw-cell fw-cell--icon">
                    <label className="fw-cell__hit fw-press fw-groc__opt">
                      <span className="fw-cell__icon" data-tone={x.id ? 'primary' : 'plain'}>
                        <Icon name="store" size={20} />
                      </span>
                      <span className="fw-cell__text">
                        <span className="fw-cell__title">{x.name}</span>
                      </span>
                      <input type="radio" name="storeId" value={x.id} required />
                      <Icon name="check" size={20} className="fw-groc__picked" />
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          </form>
        ) : tool === 'brand' ? (
          <form
            id="select-brand"
            action={setGroceriesBrand}
            className="fw-groc__pick fw-groc__pad"
            aria-label={`Brand of ${what}`}
          >
            {hidden}
            <BrandField
              brands={brands}
              value={brand}
              onChange={setBrand}
              hint="Empty is no brand."
            />
          </form>
        ) : tool === 'remove' ? (
          <form
            id="select-remove"
            action={removeGroceries}
            className="fw-groc__pick fw-groc__pad"
            aria-label={`Remove ${what}`}
          >
            {hidden}
            <p>Take {what} off the list? They aren’t counted as bought.</p>
            <Button type="submit" variant="danger" icon="trash">
              Remove {what}
            </Button>
          </form>
        ) : null}
      </Sheet>
    </div>
  );
}
