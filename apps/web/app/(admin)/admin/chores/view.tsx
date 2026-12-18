import { Avatar, Banner, Icon, type AvatarKey, type MemberColor } from '@familywise/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  applyFilters,
  byHeading,
  type ChoreFilters,
  COMPLETED_PAGE,
  completedCount,
  doAgainDates,
  filtersHref,
  HEADING_LABELS,
  moreFiltersLine,
  type OnceOccurrence,
  type Part,
  place,
  type Placed,
  rowParts,
  sections,
  togglePerson,
  type Words,
} from '@/lib/chore-sections';
import {
  calendarDay,
  clock,
  DAY_PART_LABELS,
  DAY_PARTS,
  describeSchedule,
  KIND_LABELS,
  lunchDaysNote,
} from '@/lib/chores';
import { andList } from '@/lib/format';
import { Line } from '../fold-line';
import { AdminHeader } from '../header';
import { FormGroup } from '../form-parts';
import { SheetRow } from '../groceries/sheets';
import type { NavWho } from '../nav';
import { setChoreArchived } from './actions';
import type { ChoreRow, TagRow } from './data';
import { DoAgainSheet } from './do-again';
import { MenuRow } from './row-menu';

export interface ChipMember {
  id: string;
  displayName: string;
  avatarKey: AvatarKey | null;
  color: MemberColor;
}

type Item = ChoreRow & { lunchNote: string | null };

/** The page's state from its address: the filters, a fold opened, Completed's pages, Do again. */
export interface ChoresQuery {
  filters: ChoreFilters;
  /** "more", "completed" or "archived": a fold opened, as after a save in it. */
  open: string | null;
  /** How many times Show older was tapped. */
  older: number;
  /** Do again's sheet, for this item. */
  again: string | null;
}

const PARTS_CLASS: Record<NonNullable<Part['tone']>, string> = {
  late: 'fw-row__late',
  done: 'fw-row__done',
  pts: 'fw-row__pts',
};

function Parts({ parts }: { parts: Part[] }) {
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 ? ' · ' : ''}
          {p.tone ? <span className={PARTS_CLASS[p.tone]}>{p.text}</span> : p.text}
        </span>
      ))}
    </>
  );
}

/**
 * [CHR-21][CHR-22][CHR-23][NFR-18][D-132] Chores and tasks in four sections (WP-96), as the approved
 * mockup draws them: person chips and More filters at the top; Scheduled (one-time items not done,
 * under Overdue, Today, This week and Later) and Recurring open; Completed folded to its count, the
 * newest 20 and then Show older; Archived folded. Each row is two lines with ⋯ (Edit, Duplicate,
 * Archive or Restore; Do again on a completed one), and held for the same menu. Private items show
 * only for their creator and assignees who sign in (RLS), marked with a lock.
 */
export function ChoresView({
  items,
  occurrences,
  overdueSince,
  members,
  tags,
  query,
  today,
  weekStart,
  timeZone,
  banner,
  menuOpen = null,
  waiting,
  who,
}: {
  items: ChoreRow[];
  /** The one-time items' occurrences, for which section each is in. */
  occurrences: OnceOccurrence[];
  /** A recurring task's oldest day left open, by its id. */
  overdueSince: Record<string, string | null>;
  /** Active members, children first. */
  members: ChipMember[];
  tags: TagRow[];
  query: ChoresQuery;
  today: string;
  weekStart: number;
  timeZone: string;
  banner: ReactNode | null;
  /** The dev page's picture of an open ⋯ menu: the item's id. */
  menuOpen?: string | null;
  waiting?: number;
  who?: NavWho | null;
}) {
  const f = query.filters;
  const all: Item[] = items.map((c) => ({
    ...c,
    lunchNote: c.lunchDays ? lunchDaysNote(c.lunchDays) : null,
  }));
  const shownItems = applyFilters(all, f);
  const placed = place(shownItems, occurrences, today, weekStart, timeZone);
  const s = sections(placed);
  const memberName = new Map(members.map((m) => [m.id, m.displayName]));
  const tagName = (id: string) => tags.find((t) => t.id === id)?.name ?? 'a tag';
  const chosen = f.people.map((id) => memberName.get(id)).filter((n): n is string => !!n);
  const filtered = f.people.length > 0 || Boolean(f.tag || f.kind || f.when);
  const more = Boolean(f.tag || f.kind || f.when);
  const here = filtersHref(f);
  const withQuery = (extra: Record<string, string>) => {
    const u = new URL(here, 'http://x');
    for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
    return `${u.pathname}${u.search}`;
  };
  const forWhom = chosen.length ? ` for ${chosen.join(' or ')}` : '';

  const row = (p: Placed<Item>) => {
    const c = p.item;
    // In the family's order: children first, then adults.
    const people = members.filter((m) => c.assignees.includes(m.id)).map((m) => m.displayName);
    const each = c.assignment === 'each' && people.length > 1 && p.section === 'recurring';
    const parts = rowParts(p, {
      today,
      timeZone,
      who: `${people.join(', ')}${each ? ', each their own' : ''}`,
      describe: describeSchedule,
      clock,
      overdueSince: overdueSince[c.id] ?? null,
    });
    return (
      <MenuRow
        key={c.id}
        id={`item-${c.id}`}
        menuLabel={`More for ${c.title}`}
        menuTitle={c.title}
        open={menuOpen === c.id}
        menu={
          <RowMenu
            item={c}
            section={p.section}
            back={here}
            againHref={withQuery({ again: c.id })}
            line={
              <>
                <span className="fw-kindpill">{KIND_LABELS[c.kind]}</span> <Parts parts={parts} />
              </>
            }
          />
        }
      >
        <span className="fw-cell__icon" data-tone="primary">
          <Icon name={c.icon} size={20} />
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">
            <Link className="fw-row__name" href={`/admin/chores/${c.id}`}>
              {c.title}
            </Link>
            {c.visibility === 'private' ? (
              <span className="fw-pill">
                <Icon name="lock" size={14} />
                Private
              </span>
            ) : null}
          </span>
          <span className="fw-cell__sub">
            <span className="fw-kindpill">{KIND_LABELS[c.kind]}</span> <Parts parts={parts} />
          </span>
        </span>
      </MenuRow>
    );
  };

  const [done, missed] = completedCount(s.completed).split(' · ') as [string, string?];
  const completedShown = s.completed.slice(0, COMPLETED_PAGE * (query.older + 1));
  const completedSummary: Words =
    s.completed.length === 0
      ? filtered
        ? [{ b: 'None done' }, `${forWhom}${more ? ' with these filters' : ''}`]
        : [{ b: 'None done yet' }, ' · done one-time items move here']
      : [
          { b: done },
          missed ? ` · ${missed}` : '',
          `${forWhom} · latest ${calendarDay(s.completed[0]!.finishedOn!)}`,
        ];
  const archivedSummary: Words =
    s.archived.length === 0
      ? [{ b: 'None archived' }, filtered ? `${forWhom}${more ? ' with these filters' : ''}` : '']
      : [{ b: `${s.archived.length} archived` }];
  const againItem = query.again ? all.find((c) => c.id === query.again) : undefined;
  const againPlaced = againItem ? s.completed.find((p) => p.item.id === againItem.id) : undefined;

  const filterLine = moreFiltersLine(f, tagName, shownItems.length, all.length);
  const clearHref = filtersHref({ ...f, tag: null, kind: null, when: null });
  // [CHR-21-j] Tag, Kind and Time of day, each applied as it is tapped (the page's address).
  const filters = (
    <>
      <FormGroup title="Tag" label="Tag">
        {[
          { value: null as string | null, label: 'Any tag', color: null as string | null },
          ...tags
            .filter((t) => !t.archivedAt || t.id === f.tag)
            .map((t) => ({ value: t.id as string | null, label: t.name, color: t.color })),
        ].map((t) => (
          <li key={t.value ?? 'any'} className="fw-cell">
            <Link
              className="fw-checkrow fw-press"
              href={withOpen(filtersHref({ ...f, tag: t.value }))}
              aria-current={(f.tag ?? null) === t.value ? 'true' : undefined}
              scroll={false}
            >
              {t.color ? (
                <span
                  className="fw-checkrow__dot"
                  style={{ background: `var(--${t.color}-line)` }}
                  aria-hidden="true"
                />
              ) : null}
              <span>{t.label}</span>
              {(f.tag ?? null) === t.value ? (
                <Icon name="check" size={22} className="fw-checkrow__mark fw-checkrow__mark--on" />
              ) : null}
            </Link>
          </li>
        ))}
      </FormGroup>
      <FormGroup title="Kind" label="Kind">
        <li className="fw-cell fw-fcell">
          <div className="fw-segmented" role="group" aria-label="Kind">
            {(
              [
                [null, 'Both'],
                ['chore', 'Chores'],
                ['task', 'Tasks'],
              ] as const
            ).map(([k, label]) => (
              <Link
                key={label}
                className="fw-segmented__opt fw-press"
                aria-current={f.kind === k ? 'true' : undefined}
                href={withOpen(filtersHref({ ...f, kind: k }))}
                scroll={false}
              >
                {label}
              </Link>
            ))}
          </div>
        </li>
      </FormGroup>
      <FormGroup
        title="Time of day"
        label="Time of day"
        foot="Each applies as you tap it. Archived items are under Archived, at the end."
      >
        <li className="fw-cell fw-fcell">
          <div className="fw-segmented" role="group" aria-label="Time of day">
            {[null, ...DAY_PARTS].map((w) => (
              <Link
                key={w ?? 'any'}
                className="fw-segmented__opt fw-press"
                aria-current={f.when === w ? 'true' : undefined}
                href={withOpen(filtersHref({ ...f, when: w }))}
                scroll={false}
              >
                {w ? DAY_PART_LABELS[w] : 'Any'}
              </Link>
            ))}
          </div>
        </li>
      </FormGroup>
    </>
  );

  const doneRows = (where: 'phone' | 'laptop') => (
    <FormGroup
      title="Done and put away"
      foot={
        <>
          <Link href="/admin/tags">Tags</Link> group the list and let goals count by category.
        </>
      }
    >
      <SheetRow
        icon="check-circle"
        title="Completed"
        sub={<Line line={completedSummary} />}
        sheetTitle="Completed"
        open={query.open === 'completed' || query.older > 0}
        phoneOnly={where === 'phone'}
        lapOnly={where === 'laptop'}
      >
        {s.completed.length === 0 ? (
          <p className="fw-sheetline">
            {filtered
              ? `None done${forWhom}${more ? ' with these filters' : ''}.`
              : 'None done yet. A one-time item moves here once it’s done.'}
          </p>
        ) : (
          <>
            <p className="fw-sheetline">
              <Line line={completedSummary} />
            </p>
            <FormGroup label="Completed">{completedShown.map((p) => row(p))}</FormGroup>
            {completedShown.length < s.completed.length ? (
              <div className="fw-chores__older">
                <span className="fw-muted">
                  Showing the newest {completedShown.length} of {s.completed.length}.
                </span>
                <Link
                  className="fw-btn fw-btn--secondary"
                  href={withQuery({ older: String(query.older + 1) })}
                  scroll={false}
                >
                  Show older
                </Link>
              </div>
            ) : null}
          </>
        )}
      </SheetRow>
      <SheetRow
        icon="archive"
        title="Archived"
        sub={<Line line={archivedSummary} />}
        sheetTitle="Archived"
        open={query.open === 'archived'}
        phoneOnly={where === 'phone'}
        lapOnly={where === 'laptop'}
      >
        {s.archived.length === 0 ? (
          <p className="fw-sheetline">
            {filtered
              ? `None archived${forWhom}${more ? ' with these filters' : ''}.`
              : 'None archived. An archived item leaves the board and keeps its history.'}
          </p>
        ) : (
          <FormGroup label="Archived">{s.archived.map((p) => row(p))}</FormGroup>
        )}
      </SheetRow>
    </FormGroup>
  );

  return (
    <main className="fw-page fw-page--wide fw-chores">
      <AdminHeader current="/admin/chores" waiting={waiting} who={who} />
      {banner}
      <nav className="fw-pagebar" aria-label="Chores and tasks">
        <span className="fw-pagebar__grow" />
        <Link
          className="fw-pagebar__btn fw-pagebar__icon fw-press"
          href="/admin/chores/new"
          aria-label="Add a chore or a task"
        >
          <Icon name="plus" size={24} />
        </Link>
      </nav>
      <header className="fw-groc__head">
        <h1 id="chores-heading" className="fw-type-large">
          Chores and tasks
        </h1>
        <p className="fw-type-subhead">
          {s.scheduled.length} scheduled · {s.recurring.length} recurring
        </p>
      </header>
      <div className="fw-chores__cols">
        <div>
          {/* [CHR-21] Person chips (Q2): a face on or off; several show what is any of theirs. */}
          <ul className="fw-facechips" role="group" aria-label="Whose">
            {members.map((m) => {
              const on = f.people.includes(m.id);
              return (
                <li key={m.id}>
                  <Link
                    className="fw-facechip fw-press"
                    role="button"
                    aria-pressed={on}
                    href={filtersHref(togglePerson(f, m.id))}
                    scroll={false}
                  >
                    <Avatar
                      name={m.displayName}
                      avatarKey={m.avatarKey}
                      color={m.color}
                      size={26}
                      decorative
                    />
                    {m.displayName}
                  </Link>
                </li>
              );
            })}
            {f.people.length ? (
              <li>
                <Link
                  className="fw-chips__clear"
                  href={filtersHref({ ...f, people: [] })}
                  scroll={false}
                >
                  Clear
                </Link>
              </li>
            ) : null}
          </ul>

          {/* [CHR-21-j] More filters, one tap deeper on a phone (D-167 (3)). */}
          <div className="fw-phone-only">
            <FormGroup label="Filters">
              <SheetRow
                icon="settings"
                title="Filters"
                sub={<Line line={filterLine} />}
                sheetTitle="Filters"
                open={query.open === 'more'}
                phoneOnly
                action={more ? { label: 'Clear', href: withOpen(clearHref) } : undefined}
              >
                {filters}
              </SheetRow>
            </FormGroup>
          </div>

          <h2 id="scheduled-heading" className="fw-type-title fw-formsec">
            Scheduled
          </h2>
          {s.scheduled.length === 0 ? (
            <p className="fw-empty">
              {filtered
                ? `Nothing${forWhom} here${more ? ' with these filters' : ''}.`
                : 'Nothing one-time coming up. A task, or a chore set to Once, shows here by its date.'}
            </p>
          ) : (
            byHeading(s.scheduled).map((g) => (
              <FormGroup
                key={g.heading}
                label={HEADING_LABELS[g.heading]}
                title={
                  <span
                    className={`fw-chores__headline${g.heading === 'overdue' ? ' fw-chores__headline--late' : ''}`}
                  >
                    {g.heading === 'overdue' ? <Icon name="hourglass" size={16} /> : null}
                    {HEADING_LABELS[g.heading]} · {g.items.length}
                  </span>
                }
              >
                {g.items.map((p) => row(p))}
              </FormGroup>
            ))
          )}

          <h2 id="recurring-heading" className="fw-type-title fw-formsec">
            Recurring · {s.recurring.length}
          </h2>
          {s.recurring.length === 0 ? (
            <p className="fw-empty">
              {filtered
                ? `Nothing${forWhom} here${more ? ' with these filters' : ''}.`
                : 'Nothing repeats yet. A chore or task set to every day, week or month shows here.'}
            </p>
          ) : (
            <FormGroup label="Recurring">{s.recurring.map((p) => row(p))}</FormGroup>
          )}
          <div className="fw-phone-only">{doneRows('phone')}</div>
        </div>
        <div className="fw-chores__side fw-lap-only">
          <h2 className="fw-type-title fw-formsec fw-rulehead">
            <span>Filters</span>
            {more ? (
              <Link className="fw-pagebar__btn fw-press" href={clearHref} scroll={false}>
                Clear the filters
              </Link>
            ) : null}
          </h2>
          {filters}
          {doneRows('laptop')}
        </div>
      </div>

      {againItem && againPlaced ? (
        <DoAgainSheet
          id={againItem.id}
          title={againItem.title}
          kind={againItem.kind}
          who={andList(
            members.filter((m) => againItem.assignees.includes(m.id)).map((m) => m.displayName),
          )}
          points={againItem.points}
          outcome={againPlaced.outcome!}
          finishedOn={calendarDay(againPlaced.finishedOn!)}
          choices={doAgainDates(today)}
          cancelHref={`${withQuery({ open: 'completed' })}#item-${againItem.id}`}
          back={here}
        />
      ) : null}
    </main>
  );

  function withOpen(href: string) {
    return `${href}${href.includes('?') ? '&' : '?'}open=more`;
  }
}

/** [CHR-23-d] A row's ⋯ (Q5, Q10) as a sheet: by its section, Do again first on a completed one. */
function RowMenu({
  item,
  section,
  back,
  againHref,
  line,
}: {
  item: ChoreRow;
  section: string;
  back: string;
  againHref: string;
  /** [CHR-23-d] The row's own line (kind, when, who, points), under the sheet's title. */
  line: ReactNode;
}) {
  const archive = (on: boolean) => (
    <li className={`fw-cell fw-cell--icon${on ? ' fw-cell--danger' : ''}`}>
      <form action={setChoreArchived}>
        <input type="hidden" name="id" value={item.id} />
        <input type="hidden" name="archive" value={String(on)} />
        <input type="hidden" name="back" value={back} />
        <button
          type="submit"
          className="fw-cell__hit fw-press"
          aria-label={`${on ? 'Archive' : 'Restore'} ${item.title}`}
        >
          <span className="fw-cell__icon" data-tone="plain">
            <Icon name={on ? 'archive' : 'undo'} size={20} />
          </span>
          <span className="fw-cell__text">
            <span className="fw-cell__title">{on ? 'Archive' : 'Restore'}</span>
            <span className="fw-cell__sub">
              {on
                ? 'Off the list and the boards; its history stays'
                : 'Back on the list and the boards'}
            </span>
          </span>
        </button>
      </form>
    </li>
  );
  const link = (
    href: string,
    icon: 'repeat' | 'edit' | 'copy',
    title: string,
    label: string,
    sub?: string,
  ) => (
    <li className="fw-cell fw-cell--icon">
      <Link className="fw-cell__hit fw-press" href={href} aria-label={label}>
        <span className="fw-cell__icon" data-tone="primary">
          <Icon name={icon} size={20} />
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">{title}</span>
          {sub ? <span className="fw-cell__sub">{sub}</span> : null}
        </span>
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </Link>
    </li>
  );
  const duplicate = link(
    `/admin/chores/new?from=${item.id}`,
    'copy',
    'Duplicate',
    `Duplicate ${item.title}`,
    'A copy to change; its history stays here',
  );
  const head = <p className="fw-sheetline fw-menuline">{line}</p>;
  if (section === 'archived') {
    return (
      <>
        {head}
        <FormGroup>
          {archive(false)}
          {duplicate}
        </FormGroup>
      </>
    );
  }
  return (
    <>
      {head}
      <FormGroup>
        {section === 'completed'
          ? link(
              againHref,
              'repeat',
              'Do again…',
              `Do again: ${item.title}`,
              `A new one-time ${KIND_LABELS[item.kind].toLowerCase()} on the day you pick`,
            )
          : null}
        {link(`/admin/chores/${item.id}`, 'edit', 'Edit', `Edit ${item.title}`)}
        {duplicate}
      </FormGroup>
      <FormGroup label="Archive">{archive(true)}</FormGroup>
    </>
  );
}

/** The banner after a save, an archive or Do again's Add it. */
export function choresBanner(p: {
  saved?: string;
  archived?: string;
  restored?: string;
  added?: string;
  on?: string;
  heading?: string;
}): ReactNode {
  if (p.added && p.on) {
    return (
      <Banner kind="info">
        Added <b>{p.added}</b> for {calendarDay(p.on)}. It’s in Scheduled, under {p.heading}.
      </Banner>
    );
  }
  if (p.saved) return <Banner kind="info">Saved {p.saved}.</Banner>;
  if (p.archived) return <Banner kind="info">Archived {p.archived}. It’s under Archived.</Banner>;
  if (p.restored) return <Banner kind="info">Restored {p.restored}.</Banner>;
  return null;
}
