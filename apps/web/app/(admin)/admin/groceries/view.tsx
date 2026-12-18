import { Banner, Button, Icon, type IconName } from '@familywise/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { time } from '@/lib/format';
import { gotByWords } from '@/lib/grocery-asks';
import { brandOf, brandUse, mergeTarget, withBrand } from '@/lib/grocery-brands';
import {
  categoryOrder,
  type GroceryItem,
  forLater,
  forLaterSummary,
  gotRecently,
  parkedLine,
  itemAmount,
  type Person,
  sections,
  storeChips,
  type StoreFilter,
  toGet,
} from '@/lib/groceries';
import { isoDay } from '@/lib/format';
import { itemKey } from '@/lib/grocery-merge';
import { monthDay, staples as staplesOf, staplesSummary } from '@/lib/grocery-staples';
import type { GroceriesData } from './data';
import { AdminHeader } from '../header';
import {
  archiveBrand,
  mergeBrands,
  moveGroceries,
  movePlace,
  removeGroceries,
  removePlace,
  setGroceriesStore,
  tickGrocery,
  clearGroceries,
  parkGroceries,
  unclearGroceries,
  unparkGroceries,
} from './actions';
import { AddForm } from './add-form';
import { BoughtBefore } from './bought-before';
import { boughtBefore, boughtSummary, untickChoice } from '@/lib/grocery-bought';
import { BrandForm, EditForm, PlaceForm, PreferredStoreForm } from './forms';
import { AskList, AskOkSwitches } from './asked-for';
import { RunningLow, Staples } from './staples';
import { CategoryHead, ItemWords } from './rows';
import { MoreMenu } from './more-menu';
import { SelectList } from './select-list';
import { ItemMenu, RouteSheet, type SettingsPage, SettingsSheet, SheetRow } from './sheets';

/** What the page was opened with: the store chip, a row's open panel, Select, a notice. */
export interface GroceriesQuery {
  store?: string;
  did?: string;
  name?: string;
  select?: string;
  sel?: string;
  edit?: string;
  move?: string;
  storeOf?: string;
  /** [MEAL-29] A row's Brand… open, or a brand's Merge into… (WP-116). */
  brandOf?: string;
  merge?: string;
  cat?: string;
  open?: string;
  ask?: string;
  rename?: string;
  t?: string;
  /** [MEAL-27] An item's ⋯ open: Home's Change after Add (WP-112). */
  item?: string;
  /** [MEAL-21] The staple just added (its Undo), and the day Not now hides one until (WP-106). */
  id?: string;
  until?: string;
}

const NOTICES: Record<string, (name: string) => string> = {
  added: (n) => `Added ${n}.`,
  merged: (n) => `${n} was already on the list, so it’s one item now.`,
  ticked: () => 'Got it. It’s under Got recently for a week.',
  unticked: () => 'Back on the list.',
  // [MEAL-33] Add again from Got recently: back on the list, and still counted as bought (Q7).
  'added-again': () => 'Back on the list. It still counts as bought.',
  edited: () => 'Saved.',
  'category-added': () => 'Category added. It’s last before Other.',
  'category-renamed': () => 'Category renamed.',
  'category-moved': () => 'Moved.',
  'category-removed': () => 'Category removed. Its items are in Other.',
  'store-added': () => 'Store added.',
  'store-renamed': () => 'Store renamed.',
  'store-moved': () => 'Moved.',
  'store-removed': () => 'Store removed. Its items can be got anywhere.',
  'preferred-set': () => 'Saved. New items go there.',
  'brand-added': () => 'Brand added.',
  'brand-renamed': () => 'Brand renamed. Every item with it says so.',
  'brand-merged': (n) => `Merged. Those items are ${n} now, and adding them again fills ${n}.`,
  'brand-archived': (n) => `Archived ${n}. Items that have it keep it; it isn’t offered any more.`,
  'brand-restored': (n) => `${n} is back among your brands.`,
  branded: () => 'Saved.',
  'ask-ok-on': () => 'Saved. Their asks wait for a grown-up’s OK.',
  'ask-ok-off': () => 'Saved. Their asks go straight on the list.',
  'staple-off': (n) => `${n} won’t be suggested. Suggest again is in Staples.`,
  'staple-on': (n) => `${n} can be suggested again.`,
};

function noticeOf(did: string | undefined, name: string): string | null {
  if (!did) return null;
  const m = /^(removed|moved|stored|branded)-(\d+)$/.exec(did);
  if (m) {
    const n = Number(m[2]);
    const what = n === 1 ? 'Done: 1 item' : `Done: ${n} items`;
    return m[1] === 'removed'
      ? `${what} taken off the list.`
      : m[1] === 'moved'
        ? `${what} moved.`
        : m[1] === 'branded'
          ? `${what} given a brand.`
          : `${what} given a store.`;
  }
  // [MEAL-22] Add it, Add all, Not this time (WP-107).
  const a = /^asks-(added|declined)-(\d+)$/.exec(did);
  if (a) {
    const n = Number(a[2]);
    const what = n === 1 ? '1 ask' : `${n} asks`;
    return a[1] === 'added' ? `Added ${what} to the list.` : `Not this time: ${what}.`;
  }
  if (did === 'name-taken' || did === 'staple-added' || did === 'bought-added') return null;
  return NOTICES[did]?.(name) ?? null;
}

const weekdayTime = (at: string, tz: string) =>
  `${new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: tz }).format(new Date(at))} ${time(at, tz)}`;

/** The ⋯'s "why it's on the list": each reason with what it brought. */
function whyDetail(item: GroceryItem, people: readonly Person[]): string[] {
  const name = (r: GroceryItem['reasons'][number]) =>
    people.find((p) => p.userId !== null && p.userId === r.byUser)?.name ?? 'an admin';
  const lines = item.reasons.map((r) => {
    const amount = r.amount ? `: ${r.amount}` : '';
    if (r.kind === 'meal')
      return `${r.label ?? 'A meal'}${item.status === 'later' && r.mealPlanEntryId === null ? ' (off the plan)' : ''}${amount}`;
    if (r.kind === 'ask')
      return `${people.find((p) => p.id === r.memberId)?.name ?? 'A child'} asked${amount}`;
    if (r.kind === 'staple') return `A staple${amount}`;
    return `Added by ${name(r)}${amount}`;
  });
  const meals = item.reasons.filter((r) => r.kind === 'meal');
  if (meals.length > 1) {
    const by = people.find((p) => p.userId !== null && p.userId === meals[0]!.byUser)?.name;
    lines.push(`Merged from ${meals.length} meals${by ? ` · added by ${by}` : ''}`);
  }
  if (item.amount) lines.push(`Changed to ${item.amount}`);
  return lines;
}

/**
 * [MEAL-31] What Not this week, Add back and Clear just did (WP-127, D-160), with an Undo for
 * Not this week (Add back) and for Clear (back under For later, within 10 minutes).
 */
function ForLaterNotice({
  did,
  n,
  ids,
  items,
  brands,
  store,
  name,
}: {
  did: 'parked' | 'cleared' | 'back' | 'uncleared';
  n: number;
  ids: readonly string[];
  items: readonly GroceryItem[];
  brands: GroceriesData['brands'];
  store: StoreFilter;
  name?: string;
}) {
  const one = n === 1 ? items.find((i) => i.id === ids[0]) : undefined;
  // A thing cleared is gone from the page: its name came back in the address.
  const what = one
    ? withBrand(one.name, brandOf(one.brandId, brands))
    : n === 1
      ? (name ?? '1 item')
      : `${n} items`;
  const is = n === 1 ? 'is' : 'are';
  const text =
    did === 'parked'
      ? `${what} ${is} under For later. ${n === 1 ? 'It' : 'They'} won’t count as bought.`
      : did === 'cleared'
        ? `Cleared ${what} from For later. Not counted as bought.`
        : did === 'back'
          ? `${what} ${is} back on the list.`
          : `${what} ${is} under For later again.`;
  const undo = did === 'parked' ? unparkGroceries : did === 'cleared' ? unclearGroceries : null;
  if (!undo || ids.length === 0) return <Banner kind="info">{text}</Banner>;
  return (
    <Banner kind="info">
      <span className="fw-groc__undo">
        {text}
        <form action={undo}>
          {ids.map((id) => (
            <input key={id} type="hidden" name="ids" value={id} />
          ))}
          <input type="hidden" name="store" value={store} />
          <Button type="submit" variant="ghost" icon="undo" aria-label={`Undo: ${text}`}>
            Undo
          </Button>
        </form>
      </span>
    </Banner>
  );
}

/**
 * [MEAL-18][MEAL-23][MEAL-24] The admin app's Groceries (WP-104, D-138): the add field open at the
 * top, the category and store suggested; the list by category, A to Z, each item with its amount,
 * store and why, a tick to get it and ⋯ for the rest; store chips; Select to move, set the store
 * of or remove several at once; Got recently for a week, with Untick; and the household's own
 * Categories and stores. It works the same with no Apple Reminders sync (WP-103, later).
 */
export function GroceriesView({
  data,
  timezone,
  now,
  query,
  error,
  dev,
}: {
  data: GroceriesData;
  timezone: string;
  now: number;
  query: GroceriesQuery;
  error: string | null;
  /** For the dev page only: the add field typed into, an item's ⋯ open, Select's panel open. */
  dev?: { typed?: string; menu?: string; panel?: string; brand?: string; find?: string };
}) {
  const { categories, stores, brands, items, people } = data;
  const store: StoreFilter = query.store || 'all';
  const open = items.filter((i) => i.status === 'open');
  const chips = storeChips(items, stores);
  const list = sections(items, categories, store);
  const got = gotRecently(items, now);
  // [MEAL-31] For later (WP-127): off this week's list, not bought.
  const later = forLater(items);
  const laterSum = forLaterSummary(later);
  const justIds = (query.id ?? '').split(',').filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  const forLaterDid = /^(parked|cleared|back|uncleared)-(\d+)$/.exec(query.did ?? '');
  const ordered = categoryOrder(categories);
  const selecting = query.select === '1';
  const notice = noticeOf(query.did, query.name ?? 'It');
  const q = (extra: Record<string, string>) => {
    const p = new URLSearchParams();
    if (store !== 'all') p.set('store', store);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    const s = p.toString();
    return `/admin/groceries${s ? `?${s}` : ''}`;
  };
  const hidden = (id: string) => (
    <>
      <input type="hidden" name="ids" value={id} />
      <input type="hidden" name="store" value={store} />
    </>
  );
  const placeAsk = query.ask ?? null;
  const onList = (catId: string) => open.filter((i) => i.categoryId === catId).length;
  const atStore = (storeId: string) => open.filter((i) => i.storeId === storeId).length;
  const withBrandOf = (brandId: string) => open.filter((i) => i.brandId === brandId).length;
  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
  const liveBrands = brands.filter((b) => !b.archived).sort(byName);
  const archivedBrands = brands.filter((b) => b.archived).sort(byName);
  const countWords = (n: number) => (n === 0 ? 'Empty' : `${n} on the list`);
  // [MEAL-21] Staples (WP-106): what's running low today, in the household's days.
  const today = isoDay(timezone, new Date(now));
  const staples = staplesOf(
    data.bought ?? [],
    data.stapleChoices ?? [],
    today,
    new Set(open.map((i) => itemKey(i.name))),
    new Set((data.asks ?? []).map((a) => itemKey(a.name))),
    new Set(later.map((i) => itemKey(i.name))),
  );
  const suggestCtx = {
    categories,
    past: data.past,
    learned: data.learned,
    preferredStoreId: data.preferredStoreId,
    brands,
  };
  // [MEAL-32] Bought before (WP-131): everything ever bought, with what each offers.
  const bought = boughtBefore(data.bought ?? [], items);
  // [MEAL-21][MEAL-32] Added from Running low?, Bought before or the add field's recall: Undo.
  const asLastTime = query.did === 'bought-added';
  const stapleAdded =
    query.did === 'staple-added' || asLastTime ? open.find((i) => i.id === query.id) : undefined;
  const notNow =
    query.did === 'staple-not-now' && /^\d{4}-\d{2}-\d{2}$/.test(query.until ?? '')
      ? `${query.name ?? 'It'} won’t be suggested until ${monthDay(query.until!)}.`
      : null;

  const asks = data.asks ?? [];
  // A sheet opens by the address alone (?open=asked, Home's links); after a change the notice, and
  // its Undo, are what shows.
  const asksOpen = query.open === 'asked' && !query.did;
  const lowOpen = query.open === 'low' && !query.did;
  const preferredName = stores.find((x) => x.id === data.preferredStoreId)?.name ?? null;
  // [NFR-13-s] List settings opens on the page a change was made in, or that the address names.
  const placeOf = (id: string | undefined) =>
    !id
      ? null
      : categories.some((c) => c.id === id)
        ? ('categories' as const)
        : stores.some((x) => x.id === id)
          ? ('stores' as const)
          : brands.some((b) => b.id === id)
            ? ('brands' as const)
            : null;
  const settingsPage: SettingsPage | null =
    /^category-/.test(query.did ?? '') || placeAsk
      ? 'categories'
      : /^(store|preferred)-/.test(query.did ?? '')
        ? 'stores'
        : /^brand-/.test(query.did ?? '') || query.merge
          ? 'brands'
          : query.rename
            ? placeOf(query.rename)
            : /^ask-ok/.test(query.did ?? '') || query.open === 'settings'
              ? 'settings'
              : query.open === 'places' || query.open === 'categories'
                ? 'categories'
                : query.open === 'stores' || query.open === 'brands'
                  ? query.open
                  : null;
  const editing = items.find((i) => i.id === query.edit && i.status === 'open');
  const moving = items.find((i) => i.id === query.move && i.status === 'open');
  const storing = items.find((i) => i.id === query.storeOf && i.status === 'open');
  const branding = items.find((i) => i.id === query.brandOf && i.status === 'open');
  const withAmount = (item: GroceryItem) => {
    const a = itemAmount(item);
    return a ? `${item.name} ${a}` : item.name;
  };
  /** A row of an item's ⋯ that goes to a sheet of its own: its icon, words and its current choice. */
  const menuLink = (href: string, icon: IconName, words: string, now?: string) => (
    <li className="fw-cell fw-cell--icon">
      <Link className="fw-cell__hit fw-press" href={href} scroll={false}>
        <span className="fw-cell__icon" data-tone="primary">
          <Icon name={icon} size={20} />
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">{words}</span>
        </span>
        {now ? <span className="fw-cell__end">{now}</span> : null}
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </Link>
    </li>
  );
  /** [NFR-13-s] One place's row: its icon tile, name and line, and what can be done with it. */
  const placeRow = (
    key: string,
    icon: IconName,
    title: ReactNode,
    sub: string,
    acts: ReactNode,
    below?: ReactNode,
  ) => (
    <li key={key} className="fw-cell fw-cell--icon fw-groc__place">
      <div className="fw-cell__hit">
        <span className="fw-cell__icon" data-tone="primary">
          <Icon name={icon} size={20} />
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">{title}</span>
          <span className="fw-cell__sub">{sub}</span>
        </span>
        {acts ? <span className="fw-groc__placeacts">{acts}</span> : null}
      </div>
      {below}
    </li>
  );

  // [MEAL-31][NFR-13-t] For later (WP-127, D-160), in its sheet.
  const laterBody =
    later.length === 0 ? (
      <p className="fw-groc__none">
        Nothing for later. An item’s ⋯ has <b>Not this week</b>: it comes here instead of being
        removed, ready to add back.
      </p>
    ) : (
      <section className="fw-group">
        <ul className="fw-group__list fw-day__list" role="list" aria-label="For later">
          {later.map((item) => (
            <li key={item.id} id={`item-${item.id}`} className="fw-day__row fw-groc__item">
              <span className="fw-day__main fw-groc__nocircle">
                <ItemWords item={item} stores={stores} brands={brands} people={people}>
                  <span className="fw-groc__l2">{parkedLine(item, people, timezone, now)}</span>
                </ItemWords>
              </span>
              <span className="fw-groc__acts">
                <form action={unparkGroceries}>
                  {hidden(item.id)}
                  <Button
                    type="submit"
                    variant="secondary"
                    icon="plus"
                    aria-label={`Add back ${item.name}`}
                  >
                    Add back
                  </Button>
                </form>
              </span>
              <ItemMenu title={withAmount(item)} label={`More for ${item.name}`}>
                <section className="fw-group">
                  <div className="fw-group__list fw-groc__whybox">
                    <b>Why it was on the list</b>
                    {whyDetail(item, people).map((l, i) => (
                      <span key={i}>{l}</span>
                    ))}
                  </div>
                </section>
                <section className="fw-group">
                  <ul className="fw-group__list" role="list">
                    <li className="fw-cell fw-cell--icon fw-groc__rm">
                      <form action={clearGroceries}>
                        {hidden(item.id)}
                        <input type="hidden" name="name" value={item.name} />
                        <button type="submit" className="fw-cell__hit fw-press">
                          <span className="fw-cell__icon" data-tone="missed">
                            <Icon name="close" size={20} />
                          </span>
                          <span className="fw-cell__text">
                            <span className="fw-cell__title">Clear {item.name}</span>
                          </span>
                        </button>
                      </form>
                    </li>
                  </ul>
                </section>
              </ItemMenu>
            </li>
          ))}
        </ul>
        <p className="fw-group__foot">
          Off this week’s list, not bought. <b>Add back</b> puts it on the list as it was. ⋯ holds
          why it was on the list, and Clear.
        </p>
      </section>
    );

  // [MEAL-33][NFR-13-o] Got recently: today's tick unticks with its green circle; one from an
  // earlier day keeps Add again (WP-131 Q8, D-166 (1)).
  const gotBody =
    got.length === 0 ? (
      <p className="fw-groc__none">Nothing got in the last 7 days.</p>
    ) : (
      <section className="fw-group">
        <ul className="fw-group__list fw-day__list" role="list" aria-label="Got recently">
          {got.map((item) => {
            const by = item.tickedMemberId
              ? people.find((p) => p.id === item.tickedMemberId)
              : people.find((p) => p.userId !== null && p.userId === item.tickedBy);
            const amount = itemAmount(item);
            const again =
              untickChoice(isoDay(timezone, new Date(item.tickedAt!)), today) === 'add-again';
            const words = (
              <span className="fw-day__main">
                <span className="fw-groc__words">
                  <span className="fw-groc__l1">
                    <strong>{withBrand(item.name, brandOf(item.brandId, brands))}</strong>
                    {amount ? <span className="fw-groc__amt">{amount}</span> : null}
                  </span>
                  <span className="fw-groc__l2">
                    Got {weekdayTime(item.tickedAt!, timezone)}
                    {gotByWords(by?.name ?? null, item.tickedBoard ?? null)}
                  </span>
                </span>
              </span>
            );
            return (
              <li key={item.id} className="fw-day__row fw-groc__item" data-status="completed">
                <form action={tickGrocery} className="fw-groc__gotform">
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="ticked" value="false" />
                  <input type="hidden" name="store" value={store} />
                  {again ? <input type="hidden" name="again" value="true" /> : null}
                  {again ? (
                    <span className="fw-day__circle">
                      <span className="fw-done" data-look="done" aria-hidden="true">
                        <i>
                          <Icon name="check" size={16} />
                        </i>
                      </span>
                    </span>
                  ) : (
                    <span className="fw-day__circle">
                      <button
                        type="submit"
                        className="fw-done fw-press"
                        data-look="done"
                        aria-label={`Untick ${item.name}`}
                      >
                        <i>
                          <Icon name="check" size={16} />
                        </i>
                      </button>
                    </span>
                  )}
                  {words}
                  {again ? (
                    <span className="fw-groc__acts">
                      <Button
                        type="submit"
                        variant="ghost"
                        icon="plus"
                        aria-label={`Add ${item.name} again`}
                      >
                        Add again
                      </Button>
                    </span>
                  ) : null}
                </form>
              </li>
            );
          })}
        </ul>
        <p className="fw-group__foot">
          Today’s tick unticks with its circle. An earlier one stays bought; <b>Add again</b> puts
          it back on the list.
        </p>
      </section>
    );

  const categoriesPage = (
    <section className="fw-group" id="places">
      <ul className="fw-group__list" role="list" aria-label="Categories">
        {ordered.map((c, i) =>
          placeRow(
            c.id,
            c.icon as IconName,
            c.name,
            `${countWords(onList(c.id))}${c.isOther ? ' · always last' : ''}`,
            c.isOther ? null : (
              <>
                <form action={movePlace}>
                  <input type="hidden" name="kind" value="category" />
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="step" value="-1" />
                  <button
                    type="submit"
                    className="fw-groc__iconbtn fw-press"
                    aria-label={`Move ${c.name} up`}
                    disabled={i === 0}
                  >
                    <Icon name="chevron-up" />
                  </button>
                </form>
                <form action={movePlace}>
                  <input type="hidden" name="kind" value="category" />
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="step" value="1" />
                  <button
                    type="submit"
                    className="fw-groc__iconbtn fw-press"
                    aria-label={`Move ${c.name} down`}
                    disabled={i >= ordered.length - 2}
                  >
                    <Icon name="chevron-down" />
                  </button>
                </form>
                <MoreMenu label={`More for ${c.name}`}>
                  <Link
                    className="fw-groc__mi"
                    href={`/admin/groceries?rename=${c.id}`}
                    scroll={false}
                  >
                    <Icon name="edit" size={20} />
                    Rename
                  </Link>
                  {onList(c.id) > 0 ? (
                    <Link
                      className="fw-groc__mi fw-groc__mi--rm"
                      href={`/admin/groceries?ask=${c.id}`}
                      scroll={false}
                    >
                      <Icon name="trash" size={20} />
                      Remove {c.name}
                    </Link>
                  ) : (
                    <form action={removePlace}>
                      <input type="hidden" name="kind" value="category" />
                      <input type="hidden" name="id" value={c.id} />
                      <button type="submit" className="fw-groc__mi fw-groc__mi--rm">
                        <Icon name="trash" size={20} />
                        Remove {c.name}
                      </button>
                    </form>
                  )}
                </MoreMenu>
              </>
            ),
            <>
              {query.rename === c.id ? <PlaceForm kind="category" id={c.id} name={c.name} /> : null}
              {placeAsk === c.id ? (
                <form
                  action={removePlace}
                  className="fw-groc__panel"
                  aria-label={`Remove ${c.name}`}
                >
                  <input type="hidden" name="kind" value="category" />
                  <input type="hidden" name="id" value={c.id} />
                  <p className="fw-groc__panel-h">
                    Remove {c.name}? Its {onList(c.id)} item{onList(c.id) === 1 ? '' : 's'} go to
                    Other.
                  </p>
                  <div className="fw-actions">
                    <Button type="submit" variant="danger" icon="trash">
                      Remove {c.name}
                    </Button>
                    <Link
                      className="fw-btn fw-btn--ghost"
                      href="/admin/groceries?open=places"
                      scroll={false}
                    >
                      Keep it
                    </Link>
                  </div>
                </form>
              ) : null}
            </>,
          ),
        )}
        <li className="fw-cell fw-groc__addplace">
          <PlaceForm kind="category" placeholder="New category, like Baby" />
        </li>
      </ul>
      <p className="fw-group__foot">
        In this order on the list and the board. ⋯ holds Rename and Remove; removing one moves its
        items to Other, and asks first.
      </p>
    </section>
  );

  const sortedStores = [...stores].sort((a, b) => a.sortOrder - b.sortOrder);
  const storesPage = (
    <>
      <section className="fw-group">
        <ul className="fw-group__list" role="list">
          <li className="fw-cell fw-cell--icon fw-groc__prefrow">
            <PreferredStoreForm
              key={data.preferredStoreId ?? 'any'}
              stores={sortedStores}
              preferredStoreId={data.preferredStoreId}
            />
          </li>
        </ul>
      </section>
      <section className="fw-group">
        <ul className="fw-group__list" role="list" aria-label="Stores">
          {sortedStores.map((st, i, all) =>
            placeRow(
              st.id,
              'store',
              <>
                {st.name}
                {st.id === data.preferredStoreId ? (
                  <span className="fw-groc__preferred">Preferred</span>
                ) : null}
              </>,
              atStore(st.id) === 0 ? 'None on the list' : `${atStore(st.id)} on the list`,
              <MoreMenu label={`More for ${st.name}`}>
                <Link
                  className="fw-groc__mi"
                  href={`/admin/groceries?rename=${st.id}`}
                  scroll={false}
                >
                  <Icon name="edit" size={20} />
                  Rename
                </Link>
                {(
                  [
                    [-1, 'up', 'chevron-up', i === 0],
                    [1, 'down', 'chevron-down', i === all.length - 1],
                  ] as const
                ).map(([step, word, icon, off]) =>
                  off ? null : (
                    <form key={word} action={movePlace}>
                      <input type="hidden" name="kind" value="store" />
                      <input type="hidden" name="id" value={st.id} />
                      <input type="hidden" name="step" value={String(step)} />
                      <button type="submit" className="fw-groc__mi">
                        <Icon name={icon} size={20} />
                        Move {word}
                      </button>
                    </form>
                  ),
                )}
                <form action={removePlace}>
                  <input type="hidden" name="kind" value="store" />
                  <input type="hidden" name="id" value={st.id} />
                  <button type="submit" className="fw-groc__mi fw-groc__mi--rm">
                    <Icon name="trash" size={20} />
                    Remove {st.name}
                  </button>
                </form>
              </MoreMenu>,
              query.rename === st.id ? <PlaceForm kind="store" id={st.id} name={st.name} /> : null,
            ),
          )}
          <li className="fw-cell fw-groc__addplace">
            <PlaceForm kind="store" placeholder="New store, like Trader Joe’s" />
          </li>
        </ul>
        <p className="fw-group__foot">
          A new item gets this store. One you’ve had before keeps the store it had last time.
        </p>
      </section>
    </>
  );

  // [MEAL-29] The household's brands (WP-116, D-148): offered as a brand is typed, A to Z.
  const brandsPage = (
    <>
      <section className="fw-group" id="brands">
        {liveBrands.length === 0 ? (
          <p className="fw-groc__none">No brands yet. Type one when you add an item.</p>
        ) : null}
        <ul className="fw-group__list" role="list" aria-label="Brands">
          {liveBrands.map((b) =>
            placeRow(
              b.id,
              'tag',
              b.name,
              brandUse(withBrandOf(b.id)),
              <MoreMenu label={`More for ${b.name}`}>
                <Link
                  className="fw-groc__mi"
                  href={`/admin/groceries?rename=${b.id}`}
                  scroll={false}
                >
                  <Icon name="edit" size={20} />
                  Rename
                </Link>
                {liveBrands.length > 1 ? (
                  <Link
                    className="fw-groc__mi"
                    href={`/admin/groceries?merge=${b.id}`}
                    scroll={false}
                  >
                    <Icon name="chevron-right" size={20} />
                    Merge into…
                  </Link>
                ) : null}
                <form action={archiveBrand}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="archived" value="true" />
                  <button type="submit" className="fw-groc__mi">
                    <Icon name="archive" size={20} />
                    Archive {b.name}
                  </button>
                </form>
              </MoreMenu>,
              <>
                {query.rename === b.id ? <PlaceForm kind="brand" id={b.id} name={b.name} /> : null}
                {query.merge === b.id ? (
                  <form
                    action={mergeBrands}
                    className="fw-groc__panel"
                    aria-label={`Merge ${b.name} into`}
                  >
                    <input type="hidden" name="from" value={b.id} />
                    <p className="fw-groc__panel-h">Merge {b.name} into</p>
                    {liveBrands
                      .filter((x) => x.id !== b.id)
                      .map((x) => (
                        <label key={x.id} className="fw-choice fw-groc__mergeopt">
                          <input
                            type="radio"
                            name="into"
                            value={x.id}
                            required
                            defaultChecked={x.id === mergeTarget(b, brands)}
                          />
                          {x.name}
                        </label>
                      ))}
                    <p className="fw-muted">
                      Every item with {b.name}, on the list or had before, gets the brand you pick,
                      so adding it again fills that one. {b.name} is then removed.
                    </p>
                    <div className="fw-actions">
                      <Button type="submit" icon="check">
                        Merge
                      </Button>
                      <Link
                        className="fw-btn fw-btn--ghost"
                        href="/admin/groceries?open=brands"
                        scroll={false}
                      >
                        Keep both
                      </Link>
                    </div>
                  </form>
                ) : null}
              </>,
            ),
          )}
          <li className="fw-cell fw-groc__addplace">
            <PlaceForm kind="brand" placeholder="New brand, like Kirkland" />
          </li>
        </ul>
        <p className="fw-group__foot">
          Offered as you type a brand. A brand typed that isn’t here is added when the item is. ⋯
          holds Rename, Merge into and Archive.
        </p>
      </section>
      {archivedBrands.length > 0 ? (
        <section className="fw-group" aria-labelledby="brands-archived">
          <h2 className="fw-group__title" id="brands-archived">
            <span>Archived</span>
          </h2>
          <ul className="fw-group__list" role="list" aria-label="Archived brands">
            {archivedBrands.map((b) =>
              placeRow(
                b.id,
                'archive',
                b.name,
                brandUse(withBrandOf(b.id)),
                <form action={archiveBrand}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="archived" value="false" />
                  <Button type="submit" variant="ghost" icon="undo">
                    Restore
                  </Button>
                </form>,
              ),
            )}
          </ul>
        </section>
      ) : null}
    </>
  );

  return (
    <main className="fw-page fw-page--wide fw-groc">
      <AdminHeader current="/admin/groceries" />
      {error || query.did === 'failed' ? (
        <Banner kind="notice">{error ?? 'That didn’t change. Try again in a moment.'}</Banner>
      ) : query.did === 'name-taken' ? (
        <Banner kind="notice">That category name is taken. Pick it from the list instead.</Banner>
      ) : stapleAdded ? (
        <Banner kind="info">
          <span className="fw-groc__undo">
            Added {withBrand(stapleAdded.name, brandOf(stapleAdded.brandId, brands))} to{' '}
            {categories.find((c) => c.id === stapleAdded.categoryId)?.name ?? 'the list'}
            {stapleAdded.storeId
              ? `, at ${stores.find((x) => x.id === stapleAdded.storeId)?.name ?? 'its store'}`
              : ''}
            {asLastTime ? ', as last time' : ''}.
            <form action={removeGroceries}>
              {hidden(stapleAdded.id)}
              <Button
                type="submit"
                variant="ghost"
                aria-label={`Undo: take ${stapleAdded.name} off the list`}
              >
                Undo
              </Button>
            </form>
          </span>
        </Banner>
      ) : forLaterDid ? (
        <ForLaterNotice
          did={forLaterDid[1] as 'parked' | 'cleared' | 'back' | 'uncleared'}
          n={Number(forLaterDid[2])}
          ids={justIds}
          items={items}
          brands={brands}
          store={store}
          name={query.name}
        />
      ) : notNow ? (
        <Banner kind="info">{notNow}</Banner>
      ) : notice ? (
        <Banner kind="info">{notice}</Banner>
      ) : null}

      <div className="fw-groc__cols">
        <div className="fw-groc__main">
          <nav className="fw-pagebar" aria-label="Groceries">
            <span className="fw-pagebar__grow" />
            {open.length > 0 ? (
              selecting ? (
                <Link className="fw-pagebar__btn fw-press" href={q({})}>
                  Done
                </Link>
              ) : (
                <Link className="fw-pagebar__btn fw-press" href={q({ select: '1' })}>
                  Select
                </Link>
              )
            ) : null}
            {selecting ? null : (
              <SettingsSheet
                open={settingsPage}
                rows={{
                  categories: {
                    title: 'Categories',
                    icon: 'list-check',
                    sub: `${categories.length} · in your store’s order`,
                  },
                  stores: {
                    title: 'Stores',
                    icon: 'store',
                    sub: `${stores.length}${preferredName ? ` · ${preferredName} preferred` : ''}`,
                  },
                  brands: {
                    title: 'Brands',
                    icon: 'tag',
                    sub: `${liveBrands.length}${archivedBrands.length ? ` · ${archivedBrands.length} archived` : ''}`,
                  },
                }}
                pages={{
                  settings: (
                    <>
                      <AskOkSwitches people={people} />
                      <section className="fw-group">
                        <ul className="fw-group__list" role="list">
                          <li className="fw-cell fw-cell--icon fw-groc__prefrow">
                            <PreferredStoreForm
                              key={data.preferredStoreId ?? 'any'}
                              stores={[...stores].sort((a, b) => a.sortOrder - b.sortOrder)}
                              preferredStoreId={data.preferredStoreId}
                            />
                          </li>
                        </ul>
                        <p className="fw-group__foot">
                          A new item gets this store. One you’ve had before keeps the store it had
                          last time.
                        </p>
                      </section>
                    </>
                  ),
                  categories: categoriesPage,
                  stores: storesPage,
                  brands: brandsPage,
                }}
              />
            )}
          </nav>
          <header className="fw-groc__head">
            <h1 id="groceries-heading" className="fw-type-large">
              Groceries
            </h1>
            <p className="fw-type-subhead">{toGet(open.length)} · FamilyWise’s own list</p>
          </header>
          <AddForm
            key={query.t ?? 'add'}
            categories={categories}
            stores={stores}
            brands={brands}
            open={open}
            people={people}
            ctx={suggestCtx}
            fixedCategory={query.cat ?? null}
            storeFilter={store}
            bought={bought}
            today={today}
            initial={dev?.typed}
            initialBrand={dev?.brand}
            later={later}
          />

          {/* [NFR-13-n][NFR-13-p] On a phone, what waits is counted on a row each and opens as a
              sheet (D-166 (2)); on a laptop the same rows sit in the column beside the list. */}
          {!selecting && (asks.length > 0 || staples.runningLow.length > 0) ? (
            <section className="fw-group fw-groc__phone" aria-label="Waiting for you">
              <ul className="fw-group__list" role="list">
                {asks.length > 0 ? (
                  <SheetRow
                    phoneOnly
                    icon="family"
                    tone="reward"
                    title={`${asks.length} asked for`}
                    sub={asks.map((a) => a.name).join(', ')}
                    end={<span className="fw-groc__wait">Waiting</span>}
                    sheetTitle="Asked for"
                    open={asksOpen}
                    keepOpen
                    action={
                      asks.length > 1
                        ? { label: 'Add all', form: 'asks-sheet', ariaLabel: 'Add all the asks' }
                        : undefined
                    }
                  >
                    <AskList
                      asks={asks}
                      people={people}
                      brands={brands}
                      timezone={timezone}
                      formId="asks-sheet"
                    />
                  </SheetRow>
                ) : null}
                {staples.runningLow.length > 0 ? (
                  <SheetRow
                    phoneOnly
                    icon="sparkles"
                    tone="primary"
                    title={`${staples.runningLow.length} running low?`}
                    sub={staples.runningLow.map((x) => x.name).join(', ')}
                    sheetTitle="Running low?"
                    open={lowOpen}
                  >
                    <RunningLow
                      view={staples}
                      ctx={suggestCtx}
                      stores={stores}
                      brands={brands}
                      today={today}
                    />
                  </SheetRow>
                ) : null}
              </ul>
            </section>
          ) : null}

          <section className="fw-groc__list" aria-labelledby="list-heading">
            <h2 id="list-heading" className="fw-visually-hidden">
              On the list
            </h2>
            {chips.length > 2 ? (
              <nav className="fw-groc__chips" aria-label="Stores">
                {chips.map((c) => (
                  <Link
                    key={c.filter}
                    className="fw-groc__chip fw-press"
                    aria-current={c.filter === store ? 'true' : undefined}
                    href={
                      c.filter === 'all'
                        ? `/admin/groceries${selecting ? '?select=1' : ''}`
                        : `/admin/groceries?store=${c.filter}${selecting ? '&select=1' : ''}`
                    }
                  >
                    {c.filter !== 'all' && c.filter !== 'any' ? (
                      <Icon name="store" size={16} />
                    ) : null}
                    {c.label} <b>{c.count}</b>
                  </Link>
                ))}
              </nav>
            ) : null}

            {open.length === 0 ? (
              <p className="fw-groc__empty">Nothing on the list right now.</p>
            ) : selecting ? (
              <SelectList
                sections={list}
                categories={ordered}
                stores={stores}
                brands={brands}
                people={people}
                initial={query.sel ? query.sel.split(',') : []}
                storeFilter={store}
                initialPanel={dev?.panel === 'move' || dev?.panel === 'brand' ? dev.panel : null}
              />
            ) : (
              list.map((s) => (
                <section
                  key={s.category.id}
                  className="fw-group fw-groc__cat"
                  aria-labelledby={`cat-${s.category.id}`}
                >
                  <CategoryHead section={s}>
                    <Link
                      className="fw-pagebar__btn fw-pagebar__icon fw-press"
                      href={`${q({ cat: s.category.id })}#add`}
                      aria-label={`Add to ${s.category.name}`}
                    >
                      <Icon name="plus" size={20} />
                    </Link>
                  </CategoryHead>
                  <ul className="fw-group__list fw-day__list" role="list">
                    {s.items.map((item) => (
                      <li
                        key={item.id}
                        id={`item-${item.id}`}
                        className="fw-day__row fw-groc__item"
                      >
                        {/* [NFR-13-o] The circle: got in one tap (D-166 (1)). */}
                        <form action={tickGrocery} className="fw-day__circle">
                          <input type="hidden" name="id" value={item.id} />
                          <input type="hidden" name="ticked" value="true" />
                          <input type="hidden" name="store" value={store} />
                          <button
                            type="submit"
                            className="fw-done fw-press"
                            data-look="open"
                            aria-label={`Got ${item.name}`}
                          >
                            <i />
                          </button>
                        </form>
                        <span className="fw-day__main">
                          <ItemWords item={item} stores={stores} brands={brands} people={people} />
                        </span>
                        {/* [NFR-13-q] ⋯: a sheet with why, and what can be done with it. */}
                        <ItemMenu
                          title={withAmount(item)}
                          label={`More for ${item.name}`}
                          open={dev?.menu === item.id || query.item === item.id}
                        >
                          <section className="fw-group">
                            <div className="fw-group__list fw-groc__whybox">
                              <b>Why it’s on the list</b>
                              {whyDetail(item, people).map((l, i) => (
                                <span key={i}>{l}</span>
                              ))}
                            </div>
                          </section>
                          <section className="fw-group" aria-label={`What to do with ${item.name}`}>
                            <ul className="fw-group__list" role="list">
                              {menuLink(q({ edit: item.id }), 'edit', 'Edit')}
                              {menuLink(
                                q({ move: item.id }),
                                'list-check',
                                'Move to…',
                                s.category.name,
                              )}
                              {menuLink(
                                q({ storeOf: item.id }),
                                'store',
                                'Store…',
                                stores.find((x) => x.id === item.storeId)?.name ?? 'Any store',
                              )}
                              {menuLink(
                                q({ brandOf: item.id }),
                                'tag',
                                'Brand…',
                                brandOf(item.brandId, brands) ?? 'No brand',
                              )}
                              {menuLink(
                                q({ select: '1', sel: item.id }),
                                'select-multiple',
                                'Select several',
                              )}
                              <li className="fw-cell fw-cell--icon">
                                <form action={parkGroceries}>
                                  {hidden(item.id)}
                                  <button type="submit" className="fw-cell__hit fw-press">
                                    <span className="fw-cell__icon" data-tone="primary">
                                      <Icon name="clock" size={20} />
                                    </span>
                                    <span className="fw-cell__text">
                                      <span className="fw-cell__title">Not this week</span>
                                      <span className="fw-cell__sub">
                                        Off this week’s list, to For later
                                      </span>
                                    </span>
                                  </button>
                                </form>
                              </li>
                              <li className="fw-cell fw-cell--icon fw-groc__rm">
                                <form action={removeGroceries}>
                                  {hidden(item.id)}
                                  <button type="submit" className="fw-cell__hit fw-press">
                                    <span className="fw-cell__icon" data-tone="missed">
                                      <Icon name="trash" size={20} />
                                    </span>
                                    <span className="fw-cell__text">
                                      <span className="fw-cell__title">Remove {item.name}</span>
                                    </span>
                                  </button>
                                </form>
                              </li>
                            </ul>
                          </section>
                        </ItemMenu>
                      </li>
                    ))}
                  </ul>
                </section>
              ))
            )}
          </section>
        </div>

        <aside className="fw-groc__side" aria-label="Waiting and not on the list">
          {selecting ? null : (
            <>
              <div className="fw-groc__laptop">
                <AskList
                  asks={asks}
                  people={people}
                  brands={brands}
                  timezone={timezone}
                  formId="asks-side"
                  inline
                />
                <RunningLow
                  view={staples}
                  ctx={suggestCtx}
                  stores={stores}
                  brands={brands}
                  today={today}
                  inline
                />
              </div>
              {/* [NFR-13-t] What's not on the list, each a row that opens its sheet (D-166 (5)). */}
              <section className="fw-group" aria-labelledby="notlist-heading">
                <h2 className="fw-group__title" id="notlist-heading">
                  <span>Not on the list</span>
                </h2>
                <ul className="fw-group__list" role="list">
                  <SheetRow
                    icon="clock"
                    title={`For later${later.length ? ` · ${later.length}` : ''}`}
                    sub={
                      laterSum
                        ? `${laterSum.first}${laterSum.rest} · not on this week’s list`
                        : 'Nothing for later'
                    }
                    sheetTitle="For later"
                    label="For later"
                    open={query.open === 'later' && !query.did}
                  >
                    {laterBody}
                  </SheetRow>
                  <SheetRow
                    icon="check-circle"
                    title={`Got recently${got.length ? ` · ${got.length}` : ''}`}
                    sub={
                      got.length > 0
                        ? `${got[0]!.name}, ${weekdayTime(got[0]!.tickedAt!, timezone)}${got.length > 1 ? `, and ${got.length - 1} more this week` : ''}`
                        : 'Nothing got this week'
                    }
                    sheetTitle="Got recently"
                    label="Got recently"
                    open={query.open === 'got' && !query.did}
                  >
                    {gotBody}
                  </SheetRow>
                  <SheetRow
                    icon="undo"
                    title={`Bought before${bought.length ? ` · ${bought.length}` : ''}`}
                    sub={
                      bought.length > 0
                        ? `${boughtSummary(bought)} · anything you’ve ever got`
                        : boughtSummary(bought)
                    }
                    sheetTitle="Bought before"
                    label="Bought before"
                    open={query.open === 'bought' && !query.did}
                  >
                    <BoughtBefore
                      rows={bought}
                      today={today}
                      stores={stores}
                      brands={brands}
                      storeFilter={store}
                      initialSearch={dev?.find}
                    />
                  </SheetRow>
                  <SheetRow
                    icon="sparkles"
                    title="Staples"
                    sub={staplesSummary(staples)}
                    sheetTitle="Staples"
                    label="Staples"
                    open={query.open === 'staples' && !query.did}
                  >
                    <Staples view={staples} ctx={suggestCtx} timezone={timezone} />
                  </SheetRow>
                </ul>
                <p className="fw-group__foot">
                  Apple Reminders sync is off. <a href="?open=settings">List settings</a>
                </p>
              </section>
            </>
          )}
        </aside>
      </div>

      {/* [NFR-13-q] An item's Edit, Move to…, Store… and Brand…: a sheet each, by the address. */}
      {editing ? (
        <RouteSheet
          title={`Edit ${editing.name}`}
          closeHref={q({})}
          action={{ label: 'Save', form: 'item-edit' }}
        >
          <div className="fw-groc__pad">
            <EditForm
              id={editing.id}
              name={editing.name}
              amount={itemAmount(editing)}
              storeFilter={store}
              formId="item-edit"
            />
          </div>
        </RouteSheet>
      ) : null}
      {moving ? (
        <RouteSheet
          title={`Move ${moving.name} to`}
          closeHref={q({})}
          action={{ label: 'Done', form: 'item-move' }}
        >
          <form
            id="item-move"
            action={moveGroceries}
            className="fw-groc__pick"
            aria-label={`Move ${moving.name} to`}
          >
            {hidden(moving.id)}
            <section className="fw-group">
              <ul className="fw-group__list" role="list">
                {ordered.map((c) => (
                  <li key={c.id} className="fw-cell fw-cell--icon">
                    <label className="fw-cell__hit fw-press fw-groc__opt">
                      <span className="fw-cell__icon" data-tone="primary">
                        <Icon name={c.icon as IconName} size={20} />
                      </span>
                      <span className="fw-cell__text">
                        <span className="fw-cell__title">{c.name}</span>
                        <span className="fw-cell__sub">{countWords(onList(c.id))}</span>
                      </span>
                      <input
                        type="radio"
                        name="categoryId"
                        value={c.id}
                        defaultChecked={c.id === moving.categoryId}
                      />
                      <Icon name="check" size={20} className="fw-groc__picked" />
                    </label>
                  </li>
                ))}
              </ul>
            </section>
            <section className="fw-group">
              <label className="fw-groc__newcat">
                <span className="fw-visually-hidden">Or a new category</span>
                <input
                  className="fw-input"
                  name="newCategory"
                  maxLength={40}
                  autoComplete="off"
                  placeholder="Or a new category"
                />
              </label>
            </section>
          </form>
        </RouteSheet>
      ) : null}
      {storing ? (
        <RouteSheet
          title={`Where to get ${storing.name}`}
          closeHref={q({})}
          action={{ label: 'Done', form: 'item-store' }}
        >
          <form
            id="item-store"
            action={setGroceriesStore}
            className="fw-groc__pick"
            aria-label={`Store for ${storing.name}`}
          >
            {hidden(storing.id)}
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
                      <input
                        type="radio"
                        name="storeId"
                        value={x.id}
                        defaultChecked={(storing.storeId ?? '') === x.id}
                      />
                      <Icon name="check" size={20} className="fw-groc__picked" />
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          </form>
        </RouteSheet>
      ) : null}
      {branding ? (
        <RouteSheet
          title={`Brand of ${branding.name}`}
          closeHref={q({})}
          action={{ label: 'Done', form: 'item-brand' }}
        >
          <div className="fw-groc__pad">
            <BrandForm
              id={branding.id}
              name={branding.name}
              brand={brandOf(branding.brandId, brands)}
              brands={brands}
              storeFilter={store}
              formId="item-brand"
            />
          </div>
        </RouteSheet>
      ) : null}
    </main>
  );
}
