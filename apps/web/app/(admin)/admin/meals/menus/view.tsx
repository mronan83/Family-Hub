import { Banner, Button, Fold, Icon, type IconName } from '@familywise/ui';
import { NamedSheet, OpenSheet, SheetRow } from '../../groceries/sheets';
import Link from 'next/link';
import { dayName } from '@/lib/board-calendar';
import type { School } from '@/lib/menu/nutrislice';
import { andList } from '@/lib/format';
import { fetchStatus, menuFacts, type MenuSourceRow, sourceWords } from '@/lib/menus';
import { AdminHeader } from '../../header';
import { clearMenuDay, type CsvState, fetchMenuNow, removeMenu, renameMenu } from './actions';
import { AddMenuForm } from './add-form';
import { MenuDayForm } from './day-form';
import { MenuText } from '../menu-text';
import { MenuFileForm } from './file-form';

export interface MenusViewProps {
  menus: MenuSourceRow[];
  /** Children by id, for "whose lunch comes from it". */
  names: Map<string, string>;
  timezone: string;
  today: string;
  /** Now, for when each feed last fetched. */
  now: number;
  /** The menu to show open: one just saved in (its id). */
  open?: string | null;
  notice: string | null;
  error: string | null;
  /** The dev page's: the add form with schools found, a file looked at. */
  found?: { district: string; schools: School[] };
  fileState?: CsvState;
}

const STATE_ICONS: Record<'ok' | 'error' | 'pending', IconName> = {
  ok: 'check-circle',
  error: 'x-circle',
  pending: 'hourglass',
};

/** "Mon, Feb 1" for a date. */
const dayWords = dayName;

/**
 * [MENU-01..05][US-801..803][NFR-18] School menus (WP-27): each menu folded (WP-93) to its name,
 * where it comes from, whose lunch it is, its fetch and the days it has in the next four weeks,
 * "Can’t fetch" on its header. Opened: how its fetches are going (a feed that fails keeps its menus
 * and says why) and its next four weeks, a day at a time to change (the parent's own from then on)
 * or hand back to the feed; then Load a file into and Add a day to as folds, and Fetch now, Rename
 * and Remove set apart. A file's menus load after a look at what the file holds. Add a school menu
 * folds to its button. A menu comes back open after a save in it (D-120). Children choose their
 * menu on Meals.
 */
export function MenusView({
  menus,
  names,
  timezone,
  today,
  now,
  open,
  notice,
  error,
  found,
  fileState,
}: MenusViewProps) {
  return (
    <main className="fw-page fw-mealpage">
      <AdminHeader current="/admin/meals" />
      {error ? (
        <Banner kind="notice">{error}</Banner>
      ) : notice ? (
        <Banner kind="info">{notice}</Banner>
      ) : null}

      <div className="fw-meals__narrow">
        <nav className="fw-pagebar" aria-label="School menus">
          <Link href="/admin/meals#lunch" className="fw-pagebar__btn fw-press fw-pagebar__back">
            <Icon name="chevron-left" size={22} />
            Meals
          </Link>
          <span className="fw-pagebar__grow" />
          <OpenSheet name="add-menu" label="Add a school menu" icon="plus" />
        </nav>
        <header className="fw-groc__head">
          <h1 id="menus-heading" className="fw-type-large">
            School menus
          </h1>
          <p className="fw-type-subhead">What the school serves, shown on the days a child buys</p>
        </header>
        {/* [NFR-13-x] Each menu a row that opens its sheet (D-166). */}
        <section className="fw-group" aria-labelledby="menus-list-heading">
          <h2 className="fw-group__title" id="menus-list-heading">
            <span>Menus</span>
            <span className="fw-group__aside">{menus.length}</span>
          </h2>
          {menus.length === 0 ? (
            <p className="fw-groc__none">No school menus yet. Add one with +.</p>
          ) : (
            <ul className="fw-group__list" role="list" aria-label="School menus">
              {menus.map((m) => {
                const status = fetchStatus(m, timezone);
                const facts = menuFacts(m, names, now, timezone);
                const feed = m.adapter === 'nutrislice';
                return (
                  <SheetRow
                    key={m.id}
                    icon="lunch"
                    tone={facts.warning ? 'reward' : 'primary'}
                    title={m.name}
                    sub={facts.meta}
                    end={
                      facts.warning ? (
                        <span className="fw-groc__wait">{facts.warning}</span>
                      ) : undefined
                    }
                    sheetTitle={m.name}
                    label={m.name}
                    open={open === m.id || (fileState !== undefined && m.adapter === 'csv')}
                  >
                    <div className="fw-meal-sheet" id={`menu-${m.id}`}>
                      <p className="fw-muted">
                        {sourceWords(m)}
                        {' · '}
                        {m.childIds.length > 0
                          ? `Lunch for ${andList(m.childIds.map((id) => names.get(id)).filter((n): n is string => Boolean(n)))}`
                          : 'No child has this menu yet: choose it on Meals.'}
                      </p>
                      {status ? (
                        <p className="fw-calendar__sync" data-state={status.kind}>
                          <span className="fw-health__state">
                            <Icon name={STATE_ICONS[status.kind]} size={20} />
                            {status.label}
                          </span>
                          <span className="fw-health__message">{status.detail}</span>
                        </p>
                      ) : null}
                      {m.days.length > 0 ? (
                        <ul className="fw-menu-days" aria-label={`Lunch at ${m.name}`}>
                          {m.days.map((d) => (
                            <li key={d.date} data-today={d.date === today ? '' : undefined}>
                              <span className="fw-menu-days__date">{dayWords(d.date)}</span>{' '}
                              <MenuText day={d} />
                              {feed && d.own ? (
                                <span className="fw-pill fw-pill--tag">Yours</span>
                              ) : null}
                              <details className="fw-menu-days__change">
                                <summary aria-label={`Change ${dayWords(d.date)}`}>Change</summary>
                                <MenuDayForm
                                  id={m.id}
                                  label={`Change ${dayWords(d.date)}`}
                                  day={d}
                                />
                                {!feed || d.own ? (
                                  <form action={clearMenuDay}>
                                    <input type="hidden" name="id" value={m.id} />
                                    <input type="hidden" name="date" value={d.date} />
                                    <input type="hidden" name="feed" value={String(feed)} />
                                    <Button
                                      type="submit"
                                      variant="ghost"
                                      icon={feed ? 'undo' : 'trash'}
                                    >
                                      {feed
                                        ? 'Use Nutrislice’s menu again'
                                        : `Remove ${dayWords(d.date)}`}
                                    </Button>
                                  </form>
                                ) : null}
                              </details>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="fw-muted">
                          {feed
                            ? 'No menus in the next four weeks yet.'
                            : 'No days in the next four weeks.'}
                        </p>
                      )}
                      {m.adapter === 'csv' ? (
                        <Fold
                          variant="inner"
                          title={`Load a file into ${m.name}`}
                          open={fileState ? true : undefined}
                        >
                          <MenuFileForm id={m.id} name={m.name} initial={fileState} />
                        </Fold>
                      ) : null}
                      <Fold variant="inner" title={`Add a day to ${m.name}`}>
                        <MenuDayForm id={m.id} label={`Add a day to ${m.name}`} />
                      </Fold>
                      <div className="fw-fold__group fw-fold__apart">
                        <h3>Menu</h3>
                        {feed ? (
                          <form action={fetchMenuNow}>
                            <input type="hidden" name="id" value={m.id} />
                            <Button type="submit" variant="secondary" icon="sync">
                              Fetch {m.name} now
                            </Button>
                          </form>
                        ) : null}
                        <form
                          action={renameMenu}
                          className="fw-actions"
                          aria-label={`Rename ${m.name}`}
                        >
                          <input type="hidden" name="id" value={m.id} />
                          <label className="fw-visually-hidden" htmlFor={`name-${m.id}`}>
                            New name for {m.name}
                          </label>
                          <input
                            id={`name-${m.id}`}
                            className="fw-input"
                            name="name"
                            maxLength={40}
                            required
                            defaultValue={m.name}
                          />
                          <Button type="submit" variant="secondary">
                            Rename
                          </Button>
                        </form>
                        {/* Removing takes its menus, so it asks first (06 §6). */}
                        <details className="fw-more">
                          <summary>Remove {m.name}</summary>
                          <p className="fw-muted">
                            Its menus go, and the children who had it have no menu until you choose
                            another.
                          </p>
                          <form action={removeMenu}>
                            <input type="hidden" name="id" value={m.id} />
                            <input type="hidden" name="name" value={m.name} />
                            <Button type="submit" variant="ghost" icon="trash">
                              Remove {m.name}
                            </Button>
                          </form>
                        </details>
                      </div>
                    </div>
                  </SheetRow>
                );
              })}
            </ul>
          )}
          <p className="fw-group__foot">Choose each child’s menu with their usual week on Meals.</p>
        </section>
      </div>

      <NamedSheet
        name="add-menu"
        title="Add a school menu"
        open={menus.length === 0 || found !== undefined}
      >
        <AddMenuForm found={found} />
      </NamedSheet>
    </main>
  );
}
