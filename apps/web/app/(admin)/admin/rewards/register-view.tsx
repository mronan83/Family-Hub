import { Avatar, type AvatarKey, Banner, dateWords, Icon, type MemberColor } from '@familywise/ui';
import Link from 'next/link';
import { SheetRow } from '../groceries/sheets';
import { ChangePointsButton } from '../members/points-sheet';
import { describeBonus, type BonusRule } from '@/lib/bonus';
import { time } from '@/lib/format';
import { pointsWord, signed } from '@/lib/points';
import {
  byDay,
  entryCount,
  entryWords,
  KIND_LABEL,
  type MemberTotal,
  moreLine,
  type RegisterEntry,
  type RegisterFilters,
  REGISTER_KINDS,
  REGISTER_PATH,
  registerHref,
  shownLine,
  toggleType,
  toggleWho,
  totalLine,
} from '@/lib/points-register';
import { Line } from '../fold-line';
import { AdminHeader } from '../header';
import { RegisterDates } from './register-dates';

export interface RegisterMember {
  id: string;
  displayName: string;
  avatarKey: AvatarKey | null;
  color: MemberColor;
}

export interface RegisterViewProps {
  filters: RegisterFilters;
  entries: RegisterEntry[];
  totals: MemberTotal[];
  /** Everyone whose chip shows: who earns rewards, and anyone with entries. */
  chips: RegisterMember[];
  /** Every member, for a name and a face on each entry. */
  members: RegisterMember[];
  /** Every bonus rule, archived ones included, for the bonus filter's words. */
  rules: Pick<BonusRule, 'id' | 'ruleType' | 'streakDays' | 'bonusPoints'>[];
  adminName: (userId: string) => string;
  timezone: string;
  /** The household's date (YYYY-MM-DD). */
  today: string;
  /** More filters open: a type, a date or a bonus is chosen. */
  moreOpen: boolean;
  /** The register's own address (the dev page's for the UI suite). */
  base?: string;
  /** [PTS-12-a] Change points from the register: a fresh id, so a double tap posts once (WP-136). */
  requestId?: string;
  /** [PTS-12-a] Points just changed from here (`?adjusted=`). */
  adjusted?: number;
  /** [PTS-12-a] Whose points can change: who earns rewards now. */
  changeable?: RegisterMember[];
}

/**
 * [PTS-08] The household points register (WP-115, D-147) on the redesign (WP-136, D-168 (6), (7)):
 * ‹ Rewards and + (Change points) in the page bar; the faces in one scrolling row; Type, Dates and a
 * bonus in a Filters row that opens a sheet on a phone and stand open in a right-hand column on a
 * laptop; the total; every entry newest first, grouped by day, with the amount at the row's end;
 * Show older adds the next 50 below.
 */
export function RegisterView({
  filters: f,
  entries,
  totals,
  chips,
  members,
  rules,
  adminName,
  timezone,
  today,
  moreOpen,
  base = REGISTER_PATH,
  requestId,
  adjusted = 0,
  changeable = [],
}: RegisterViewProps) {
  const href = (g: Partial<RegisterFilters>) => registerHref(g, base);
  const member = (id: string) => members.find((m) => m.id === id);
  const name = (id: string) => member(id)?.displayName ?? 'Someone';
  const rule = f.rule ? rules.find((r) => r.id === f.rule) : undefined;
  const count = entryCount(totals);
  const filtered = f.who.length > 0 || f.types.length > 0 || !!f.rule || !!f.from || !!f.to;
  const keep: Record<string, string> = {};
  if (f.who.length) keep.who = f.who.join(',');
  if (f.types.length) keep.type = f.types.join(',');
  if (f.rule) keep.rule = f.rule;
  const clearMore = href({ ...f, types: [], from: null, to: null, rule: null, older: 0 });

  const row = (e: RegisterEntry) => {
    const who = member(e.memberId);
    const { what, by } = entryWords(e, adminName);
    return (
      <li key={e.id} id={`e-${e.id}`} className="fw-cell fw-cell--icon fw-ledger">
        <div className="fw-cell__hit">
          {who ? (
            <Avatar
              name={who.displayName}
              avatarKey={who.avatarKey}
              color={who.color}
              size={32}
              decorative
            />
          ) : (
            <span className="fw-cell__icon" data-tone="plain">
              <Icon name="person" size={20} />
            </span>
          )}
          <span className="fw-cell__text">
            <span className="fw-cell__title">
              {e.kind === 'bonus' && e.ruleId ? (
                <Link className="fw-ledger__link" href={href({ rule: e.ruleId })}>
                  {what}
                </Link>
              ) : (
                what
              )}
            </span>
            <span className="fw-cell__sub">
              <span className="fw-kind" data-kind={e.kind}>
                {KIND_LABEL[e.kind]}
              </span>{' '}
              {name(e.memberId)} · {time(e.at, timezone)}
              {e.kind === 'goal' && e.goalId ? (
                <>
                  {' · goal '}
                  <Link className="fw-ledger__link" href={`/admin/goals/${e.goalId}`}>
                    {e.goalTitle ?? e.reason ?? 'a goal'}
                  </Link>
                </>
              ) : by ? (
                ` · ${by}`
              ) : null}
            </span>
            {e.onTime ? (
              <span className="fw-cell__sub fw-ontime__trace">
                <Icon name="clock" size={18} />
                {e.onTime}
              </span>
            ) : null}
          </span>
          <span className="fw-cell__end">
            <span
              className={`fw-amount fw-ledger__amt${e.amount < 0 ? ' fw-amount--neg fw-ledger__amt--neg' : ''}`}
            >
              {signed(e.amount)}
            </span>
          </span>
        </div>
      </li>
    );
  };

  // [PTS-08][D-168 (7)] Type applies as it is tapped; the dates on Show these days; a bonus clears.
  const filterGroups = (
    <>
      <section className="fw-group" aria-labelledby="register-type-heading">
        <h2 className="fw-group__title" id="register-type-heading">
          <span>Type</span>
        </h2>
        <ul className="fw-group__list" role="list" aria-label="Type">
          {REGISTER_KINDS.map(({ kind, label }) => {
            const on = f.types.includes(kind);
            return (
              <li key={kind} className="fw-cell">
                <Link
                  className="fw-checkrow fw-press"
                  role="button"
                  aria-pressed={on}
                  href={`${href(toggleType(f, kind))}#more-filters`}
                  scroll={false}
                >
                  <span>{label}</span>
                  {on ? (
                    <Icon
                      name="check"
                      size={22}
                      className="fw-checkrow__mark fw-checkrow__mark--on"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="fw-group" aria-labelledby="register-dates-heading">
        <h2 className="fw-group__title" id="register-dates-heading">
          <span>Dates</span>
          {f.from || f.to ? (
            <span className="fw-group__aside">
              <Link
                className="fw-pagebar__btn fw-press"
                href={`${href({ ...f, from: null, to: null, older: 0 })}#more-filters`}
                scroll={false}
              >
                Any day
              </Link>
            </span>
          ) : null}
        </h2>
        <RegisterDates
          key={`${f.from}:${f.to}`}
          from={f.from}
          to={f.to}
          keep={keep}
          action={base}
        />
      </section>
      {/* [D-168 (7)] Bonus: every bonus, or one, chosen in its sheet. */}
      <section className="fw-group" aria-labelledby="register-bonus-heading">
        <h2 className="fw-group__title" id="register-bonus-heading">
          <span>Bonus</span>
        </h2>
        <ul className="fw-group__list" role="list" aria-label="Bonus">
          <SheetRow
            icon={rule?.ruleType === 'streak_bonus' ? 'flame' : 'sparkles'}
            tone="reward"
            title="Bonus"
            sub={f.rule ? (rule ? describeBonus(rule) : 'A bonus no longer here') : 'Every bonus'}
            sheetTitle="Bonus"
          >
            <section className="fw-group">
              <ul className="fw-group__list" role="list" aria-label="Bonuses">
                {[null, ...rules].map((r) => {
                  const on = r ? f.rule === r.id : !f.rule;
                  return (
                    <li key={r?.id ?? 'every'} className="fw-cell">
                      <Link
                        className="fw-checkrow fw-press"
                        aria-current={on || undefined}
                        href={`${href({ ...f, rule: r?.id ?? null, older: 0 })}#more-filters`}
                        scroll={false}
                      >
                        <span>{r ? describeBonus(r) : 'Every bonus'}</span>
                        {on ? (
                          <Icon
                            name="check"
                            size={22}
                            className="fw-checkrow__mark fw-checkrow__mark--on"
                          />
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          </SheetRow>
        </ul>
      </section>
    </>
  );

  const last = entries.at(-1);
  return (
    <main className="fw-page fw-page--wide fw-plist">
      <AdminHeader current="/admin/rewards" />
      <nav className="fw-pagebar" aria-label="Points register">
        <Link href="/admin/rewards" className="fw-pagebar__btn fw-press fw-pagebar__back">
          <Icon name="chevron-left" size={22} />
          Rewards
        </Link>
        <span className="fw-pagebar__grow" />
        {requestId && changeable.length ? (
          <ChangePointsButton people={changeable} requestId={requestId} back={base} />
        ) : null}
      </nav>
      <header className="fw-groc__head fw-register">
        <h1 id="register-heading" className="fw-type-large">
          Points register
        </h1>
        <p className="fw-type-subhead">
          Every points change for every child, newest first. Nothing here is ever edited or deleted.
        </p>
      </header>
      {adjusted ? (
        <Banner kind="info">
          {adjusted > 0 ? 'Added' : 'Took away'} {pointsWord(Math.abs(adjusted))}.
        </Banner>
      ) : null}
      <div className="fw-sidecols">
        <div>
          <ul className="fw-facechips" role="group" aria-label="Whose">
            {chips.map((m) => {
              const on = f.who.includes(m.id);
              return (
                <li key={m.id}>
                  <Link
                    className="fw-facechip fw-press"
                    role="button"
                    aria-pressed={on}
                    href={href(toggleWho(f, m.id))}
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
            {f.who.length ? (
              <li>
                <Link className="fw-chips__clear" href={href({ ...f, who: [], older: 0 })}>
                  Clear
                </Link>
              </li>
            ) : null}
          </ul>
          <div className="fw-phone-only">
            <section className="fw-group">
              <ul className="fw-group__list" role="list" aria-label="Filters">
                <SheetRow
                  icon="settings"
                  title="Filters"
                  sub={<Line line={moreLine(f, dateWords, rule ? describeBonus(rule) : null)} />}
                  sheetTitle="Filters"
                  open={moreOpen}
                  phoneOnly
                  action={
                    filtered && (f.types.length || f.from || f.to || f.rule)
                      ? { label: 'Clear', href: clearMore }
                      : undefined
                  }
                >
                  <div id="more-filters" data-sheet-stays>
                    {filterGroups}
                  </div>
                </SheetRow>
              </ul>
            </section>
          </div>
          <section className="fw-register" aria-label="Entries">
            <p className="fw-register__total">
              <Line line={totalLine(totals, { rule: !!f.rule, name, timeZone: timezone, today })} />
            </p>
            {entries.length === 0 ? (
              <p className="fw-empty">
                {filtered
                  ? 'Nothing with these filters.'
                  : 'No points yet. They arrive as the children check off chores.'}
              </p>
            ) : (
              byDay(entries, timezone, today).map((g) => (
                <section key={g.day} className="fw-group" aria-label={g.heading}>
                  <h2 className="fw-group__title">
                    <span>
                      {g.heading} <span className="fw-dh__n">· {g.entries.length}</span>
                    </span>
                  </h2>
                  <ul className="fw-group__list fw-rows" role="list" aria-label={g.heading}>
                    {g.entries.map(row)}
                  </ul>
                </section>
              ))
            )}
            {last && entries.length < count ? (
              <div className="fw-older">
                <span className="fw-muted">{shownLine(entries.length, count)}</span>
                <Link
                  className="fw-btn fw-btn--secondary"
                  href={`${href({ ...f, older: f.older + 1 })}#e-${last.id}`}
                >
                  Show older
                </Link>
              </div>
            ) : null}
          </section>
        </div>
        <div className="fw-sidecols__side fw-lap-only" id="more-filters-side">
          <h2 className="fw-type-title fw-formsec fw-rulehead">
            <span>Filters</span>
            {f.types.length || f.from || f.to || f.rule ? (
              <Link className="fw-pagebar__btn fw-press" href={clearMore} scroll={false}>
                Clear
              </Link>
            ) : null}
          </h2>
          {filterGroups}
        </div>
      </div>
    </main>
  );
}
