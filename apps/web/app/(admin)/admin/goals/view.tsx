import {
  Avatar,
  type AvatarKey,
  Banner,
  Button,
  dateWords,
  GoalMeter,
  Icon,
  type IconName,
  type MemberColor,
  PeriodMarks,
} from '@familywise/ui';
import Image from 'next/image';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { day as dayName, isoDay } from '@/lib/format';
import { bestLine, type Counted, countedLine, makesLine } from '@/lib/goal-perfect';
import { periodLabel, REPEAT_WORDS } from '@/lib/goal-periods';
import { goalSteps, stepChips, stepKind, stepNudge } from '@/lib/goal-steps';
import { describeRule, OPEN_STATUSES, payoutWords, STATUS_WORDS, streakLine } from '@/lib/goals';
import { RouteSheet, SheetRow } from '../groceries/sheets';
import { AdminHeader } from '../header';
import { goalAction } from './actions';
import type { GoalRow } from './data';
import { GoalDay, type GoalDayProps } from './goal-day';
import { type ChildNames, PeriodProgress, periodStatus } from './repeating';

export interface GoalsViewProps {
  goals: GoalRow[];
  members: {
    id: string;
    displayName: string;
    avatarKey?: AvatarKey | null;
    color?: MemberColor;
  }[];
  /** Tag and item names, for describing what a rule counts. */
  names: { tags: Map<string, string>; items: Map<string, string> };
  /** The household's parents, for "redeemed by". */
  admins: Map<string, string>;
  /** The shop's rewards by id, for what a goal pays. */
  prizes: Map<string, string>;
  timezone: string;
  /** The household's today, for a repeating goal's period going now. */
  today: string;
  notice: string | null;
  error: string | null;
  /** [CHR-24] A goal's missed or late day, opened from its mark (WP-117). */
  day?: GoalDayProps | null;
}

/** "Oct 7" for a household-local date. */
// [NFR-16][D-128] Dates as the mockups write them: "Mon, Oct 12, 2026" (WP-101).
const dateLabel = (iso: string) => dateWords(iso);
/** "Sep 30" for a household-local date, as History says when a goal ended or was cancelled. */
const shortDate = (iso: string) =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T12:00:00Z`),
  );

export function GoalPicture({
  goal,
  size = 48,
  tile,
}: {
  goal: Pick<GoalRow, 'icon' | 'imageUrl'>;
  size?: number;
  /** [D-168 (8)] On Goals' cards and History: the icon on a row's tile, as the mockup draws it. */
  tile?: 'primary' | 'plain';
}) {
  return goal.imageUrl ? (
    <Image
      src={goal.imageUrl}
      alt=""
      width={size}
      height={size}
      unoptimized
      className="fw-reward__photo"
    />
  ) : tile ? (
    <span className="fw-cell__icon fw-goal__tile" data-tone={tile} aria-hidden>
      <Icon name={goal.icon as IconName} size={24} />
    </span>
  ) : (
    <span className="fw-reward__icon" aria-hidden>
      <Icon name={goal.icon as IconName} size={28} />
    </span>
  );
}

/** "Started Oct 3 · ends Oct 17" / "Starts Oct 12" / "Started Oct 3, no end date". */
function dates(g: GoalRow): string {
  const start =
    g.status === 'scheduled'
      ? `Starts ${dateLabel(g.startDate)}`
      : `Started ${dateLabel(g.startDate)}`;
  return g.endDate ? `${start} · ends ${dateLabel(g.endDate)}` : `${start}, no end date`;
}

/** A goal's state; a repeating goal's says how this period stands (D-123's approved mockup). */
export function GoalStatusPill({ goal: g, today }: { goal: GoalRow; today: string }) {
  const period =
    g.repeat !== 'none' && g.status === 'active' ? periodStatus(g.periods, today, g.repeat) : null;
  const status = period?.status ?? g.status;
  return (
    <span className="fw-goal__status" data-status={status}>
      {status === 'achieved' ? <Icon name="trophy" size={20} /> : null}
      {period
        ? period.words
        : g.status === 'achieved' && g.achievementCount > 1
          ? 'Achieved again'
          : STATUS_WORDS[g.status]}
    </span>
  );
}

type Names = {
  tags: Map<string, string>;
  items: Map<string, string>;
  goals?: Map<string, { title: string; repeat: GoalRow['repeat'] }>;
};

/**
 * [RWD-19] A rule counting another goal's weeks (the approved addendum): "1 of 3 weeks in a row · best
 * so far 1", and that goal's weeks since this one started, with what the week going now would make.
 */
function CountedWeeks({
  goal: g,
  rule: r,
  source,
}: {
  goal: GoalRow;
  rule: GoalRow['rules'][number];
  source: GoalRow | undefined;
}) {
  if (!source || source.repeat === 'none') return null;
  const c: Counted = {
    current: r.progress?.current ?? 0,
    target: r.target,
    inARow: r.params.in_a_row === true,
    best: r.params.in_a_row ? (r.progress?.bestStreak ?? 0) : null,
    met: r.progress?.met ?? false,
    repeat: source.repeat,
  };
  const weeks = source.periods
    .filter((p) => p.start >= g.startDate)
    .slice(-5)
    .map((p) => ({ start: p.start, end: p.end, outcome: p.outcome }));
  const makes = makesLine(c, weeks, 'admin');
  return (
    <div className="fw-goal__counted">
      <span className="fw-muted">{[countedLine(c), bestLine(c)].filter(Boolean).join(' · ')}</span>
      {weeks.length ? (
        <div className="fw-goal__weeks">
          <span className="fw-muted">{makes ?? ''}</span>
          <PeriodMarks
            label={`${source.title}: its last ${weeks.length}`}
            periods={weeks.map((p) => ({
              key: p.start,
              outcome: p.outcome,
              label: periodLabel(p, source.repeat as Exclude<GoalRow['repeat'], 'none'>),
            }))}
          />
        </div>
      ) : null}
    </div>
  );
}

/** [RWD-20] An every-child goal that doesn't repeat: each child's progress. */
function ChildProgress({ goal: g, who }: { goal: GoalRow; who: ChildNames }) {
  if (!g.children?.length) return null;
  return (
    <ul className="fw-goal__kids" aria-label="Each child">
      {g.children.map((c) => {
        const m = who.member(c.memberId);
        return (
          <li key={c.memberId} className="fw-goal__kid" data-outcome={c.outcome}>
            <Avatar
              name={who.name(c.memberId)}
              avatarKey={m?.avatarKey ?? null}
              color={m?.color}
              size={36}
              decorative
            />
            <span className="fw-goal__kid-body">
              <b>{who.name(c.memberId)}</b>
              <span className="fw-muted">
                {!c.contributes
                  ? 'Nothing due'
                  : c.outcome === 'won'
                    ? 'Made it'
                    : `${Math.round(c.pct)}% there`}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** [RWD-02] A meter per rule, with a streak's run now and best. */
function RuleMeters({
  goal: g,
  names,
  goals = [],
}: {
  goal: GoalRow;
  names: Names;
  /** [RWD-19] The household's goals, for the weeks a rule counts. */
  goals?: GoalRow[];
}) {
  const steps = goalSteps(g.payout, g.rules);
  const weighted = steps.length > 0 && g.rules.length > 1;
  return (
    <div className="fw-goal__rules">
      {weighted ? (
        <p className="fw-muted">Weighted: reached at 100%, every rule met.</p>
      ) : g.rules.length > 1 ? (
        <p className="fw-muted">
          {g.logic === 'all'
            ? 'Reached when every rule is met.'
            : 'Reached when any one rule is met.'}
        </p>
      ) : null}
      {g.rules
        .filter((r) => r.type !== 'DAYS_DUE')
        .map((r) => {
          const value =
            r.type === 'STREAK'
              ? Math.max(r.progress?.bestStreak ?? 0, r.progress?.currentStreak ?? 0)
              : (r.progress?.current ?? 0);
          return (
            <div key={r.id} className="fw-goal__rule">
              <GoalMeter
                label={`${describeRule(r, names)}${weighted && r.weight ? ` · ${r.weight}%` : ''}`}
                value={Math.min(value, r.target)}
                target={r.target}
              />
              {r.type === 'PERIODS_WON' ? (
                <CountedWeeks
                  goal={g}
                  rule={r}
                  source={goals.find((x) => x.id === r.params.goal_id)}
                />
              ) : null}
              {r.type === 'STREAK' && r.progress ? (
                <span className="fw-muted">
                  {streakLine({
                    current: r.progress.currentStreak ?? 0,
                    best: r.progress.bestStreak ?? 0,
                    met: r.progress.met,
                  })}
                </span>
              ) : null}
            </div>
          );
        })}
      {steps.length && g.repeat === 'none' ? (
        <p className="fw-muted fw-goal__steps" data-testid="goal-steps">
          <b>Steps:</b> {stepChips(steps, stepKind(g.rules)).join(' · ')}
          {(() => {
            const nudge = stepNudge(
              steps,
              { reached: g.step ?? null, best: g.stepBest ?? null },
              stepKind(g.rules),
            );
            return nudge ? ` · ${nudge}` : '';
          })()}
        </p>
      ) : null}
    </div>
  );
}

/**
 * [RWD-01][RWD-04][RWD-09] A parent's goals: those in play, each with its rules and how far along they
 * are (as the rules engine last worked them out), to mark redeemed once achieved; and the history of
 * goals redeemed, ended or cancelled.
 */
export function GoalsView({
  goals,
  members,
  names,
  admins,
  prizes,
  timezone,
  today,
  notice,
  error,
  day = null,
}: GoalsViewProps) {
  const pays = (g: GoalRow) => {
    const words = payoutWords(g.payout, g.memberId === null, (i) => prizes.get(i));
    return words ? ` · Pays ${words}` : '';
  };
  const who = (id: string | null) =>
    id === null ? 'The whole family' : (members.find((m) => m.id === id)?.displayName ?? 'Someone');
  // [RWD-20] The children an every-child goal names; [RWD-19] the goals a rule may count.
  const childNames: ChildNames = {
    name: (id) => who(id),
    member: (id) => {
      const m = members.find((x) => x.id === id);
      return m ? { avatarKey: m.avatarKey ?? null, color: m.color ?? 'member-1' } : undefined;
    },
  };
  const allNames: Names = {
    ...names,
    goals: new Map(goals.map((g) => [g.id, { title: g.title, repeat: g.repeat }])),
  };
  const open = goals
    .filter((g) => OPEN_STATUSES.includes(g.status))
    .sort((a, b) => OPEN_STATUSES.indexOf(a.status) - OPEN_STATUSES.indexOf(b.status));
  const history = goals.filter((g) => !OPEN_STATUSES.includes(g.status));
  const count = (status: GoalRow['status']) => history.filter((g) => g.status === status).length;
  const historySummary = [
    count('redeemed') ? `${count('redeemed')} redeemed` : null,
    count('expired') ? `${count('expired')} ended` : null,
    count('cancelled') ? `${count('cancelled')} cancelled` : null,
  ].filter(Boolean) as string[];
  const toLook = history.filter((g) => g.needsReview).length;
  /** "Maya · each week · 1 miss allowed · Pays 10 points" for a repeating goal. */
  const repeatLine = (g: GoalRow) => {
    const misses = g.rules.find((r) => r.type === 'DAYS_DUE')?.params.misses_allowed ?? 0;
    return `${who(g.memberId)}${g.eachChild ? ' · every child meets it' : ''} · ${REPEAT_WORDS[g.repeat].toLowerCase()}${
      misses ? ` · ${misses} miss${misses > 1 ? 'es' : ''} allowed` : ''
    }${pays(g)}`;
  };

  // [D-168 (8)] The title's line counts the goals on the page: in play, achieved, needing a look.
  const inPlay = open.length;
  const achieved = open.filter((g) => g.status === 'achieved').length;
  const looks = open.filter((g) => g.needsReview).length;
  const sub = [
    `${inPlay} in play`,
    achieved ? `${achieved} achieved` : null,
    looks ? `${looks} ${looks === 1 ? 'needs' : 'need'} a look` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const dayGoal = day ? goals.find((g) => g.id === day.goalId) : null;

  return (
    <main className="fw-page fw-page--wide fw-plist">
      <AdminHeader current="/admin/goals" />
      <nav className="fw-pagebar" aria-label="Goals">
        <span className="fw-pagebar__grow" />
        <Link
          href="/admin/goals/new"
          className="fw-pagebar__btn fw-pagebar__icon fw-press"
          aria-label="Set a goal"
        >
          <Icon name="plus" size={22} />
        </Link>
      </nav>
      <header className="fw-groc__head">
        <h1 id="goals-heading" className="fw-type-large">
          Goals
        </h1>
        <p className="fw-type-subhead">{sub}</p>
      </header>
      {error ? (
        <Banner kind="notice">{error}</Banner>
      ) : notice ? (
        <Banner kind="info">{notice}</Banner>
      ) : null}

      {/* [D-168 (8)] Goal cards, two across on a laptop; the head is the way in. */}
      {open.length === 0 ? (
        <p className="fw-empty">
          No goals going. Set one to give your family something to aim for.
        </p>
      ) : (
        <ul className="fw-goalgrid" aria-label="Goals in play">
          {open.map((g) => (
            <li key={g.id} className="fw-goal fw-goalcard" aria-labelledby={`goal-${g.id}`}>
              <Link
                href={`/admin/goals/${g.id}`}
                className="fw-goalcard__head fw-press"
                aria-label={`Change ${g.title}`}
              >
                <GoalPicture goal={g} tile="primary" />
                <span className="fw-goalcard__text">
                  <strong id={`goal-${g.id}`}>{g.title}</strong>
                  <span className="fw-goalcard__line">
                    {g.repeat !== 'none' ? (
                      repeatLine(g)
                    ) : g.rules[0]?.type === 'PERIODS_WON' ? (
                      // [RWD-19] "Maya · counts Homework home every school day · Pays …".
                      <>
                        {who(g.memberId)} · counts{' '}
                        {goals.find((x) => x.id === g.rules[0]!.params.goal_id)?.title ??
                          'a removed goal'}
                        {pays(g)}
                      </>
                    ) : (
                      <>
                        {who(g.memberId)}
                        {g.eachChild ? ' · every child meets it' : ''} · {dates(g)}
                        {pays(g)}
                      </>
                    )}
                  </span>
                  <span className="fw-goalcard__tags">
                    <GoalStatusPill goal={g} today={today} />
                    {g.needsReview ? (
                      <span className="fw-goal__flag">
                        <Icon name="warning" size={20} />
                        Needs a look
                      </span>
                    ) : null}
                  </span>
                </span>
                <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
              </Link>
              <div className="fw-goalcard__body">
                {g.description ? <p className="fw-goal__description">{g.description}</p> : null}
                {g.pct === null ? (
                  <p className="fw-muted">Working out its progress…</p>
                ) : g.repeat !== 'none' ? (
                  <PeriodProgress
                    repeat={g.repeat}
                    periods={g.periods}
                    today={today}
                    pays={payoutWords(g.payout, g.memberId === null, (i) => prizes.get(i))}
                    steps={goalSteps(g.payout, g.rules)}
                    kind={stepKind(g.rules)}
                    onTime={g.rules[0]?.params.on_time ?? null}
                    who={g.eachChild ? childNames : undefined}
                    points={g.payout.type === 'points' ? g.payout.amount : null}
                    dayLink={(d) => `/admin/goals?day=${g.id}:${d}`}
                    selectedDay={day?.goalId === g.id ? day.date : null}
                    dayPanel={null}
                  >
                    {g.rules.some((r) => r.type !== 'DAYS_DUE') ? (
                      <RuleMeters goal={g} names={allNames} goals={goals} />
                    ) : null}
                  </PeriodProgress>
                ) : (
                  <>
                    <RuleMeters goal={g} names={allNames} goals={goals} />
                    {g.eachChild ? <ChildProgress goal={g} who={childNames} /> : null}
                  </>
                )}
              </div>
              {g.status === 'achieved' ? (
                <form action={goalAction} className="fw-goalcard__btns">
                  <Button
                    type="submit"
                    name="act"
                    value={`redeem:${g.id}`}
                    icon="gift"
                    aria-label={`Mark ${g.title} redeemed`}
                  >
                    Mark redeemed
                  </Button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {/* [D-168 (8)] History as a row at the end that opens a sheet; a tap opens the goal's page. */}
      <section className="fw-group" aria-label="History">
        <ul className="fw-group__list" role="list">
          <SheetRow
            icon="clock"
            title="History"
            sub={
              historySummary.length
                ? historySummary.join(' · ')
                : 'Goals that are redeemed, end or are cancelled are kept here.'
            }
            end={
              toLook ? (
                <span className="fw-goal__flag">
                  <Icon name="warning" size={18} />
                  {toLook} {toLook === 1 ? 'needs' : 'need'} a look
                </span>
              ) : undefined
            }
            sheetTitle="History"
          >
            {history.length === 0 ? (
              <p className="fw-sheetline">
                Goals that are redeemed, end or are cancelled are kept here.
              </p>
            ) : (
              <section className="fw-group">
                <ul className="fw-group__list" role="list" aria-labelledby="history-heading">
                  {history.map((g) => (
                    <li key={g.id} className="fw-cell fw-cell--icon">
                      <Link
                        className="fw-cell__hit fw-press"
                        href={`/admin/goals/${g.id}`}
                        aria-label={`Details of ${g.title}`}
                      >
                        <GoalPicture goal={g} tile="plain" />
                        <span className="fw-cell__text">
                          <span className="fw-cell__title">{g.title}</span>
                          <span className="fw-cell__sub">
                            {who(g.memberId)} · {STATUS_WORDS[g.status]}
                            {g.status === 'redeemed' && g.redeemedAt
                              ? ` ${dayName(g.redeemedAt, timezone)}${g.redeemedBy && admins.get(g.redeemedBy) ? ` by ${admins.get(g.redeemedBy)}` : ''}`
                              : g.status === 'expired' && g.endDate
                                ? ` ${shortDate(g.endDate)}`
                                : g.status === 'cancelled' && g.archivedAt
                                  ? ` ${shortDate(isoDay(timezone, new Date(g.archivedAt)))}`
                                  : ''}
                          </span>
                        </span>
                        {g.needsReview ? (
                          <span className="fw-cell__end fw-goal__flag">
                            <Icon name="warning" size={20} />
                            Needs a look
                          </span>
                        ) : null}
                        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {history.length ? (
              <p className="fw-group__foot fw-goal__histfoot">
                Goals that are redeemed, end or are cancelled are kept here. A tap opens its page.
              </p>
            ) : null}
            <span id="history-heading" className="fw-visually-hidden">
              History
            </span>
          </SheetRow>
        </ul>
      </section>

      {/* [CHR-24][D-168 (8)] A missed or late day opens as a sheet (WP-117's day, unchanged inside). */}
      {day && dayGoal ? (
        <RouteSheet title="A missed or late day" closeHref="/admin/goals" cancelLabel="Close">
          <p className="fw-sheetline fw-menuline">
            {dayGoal.title} · {who(dayGoal.memberId)}. Mark a chore done on time if it was done and
            not checked off.
          </p>
          <GoalDay {...day} />
        </RouteSheet>
      ) : null}
    </main>
  );
}

/**
 * [NFR-16][D-127] A goal page's head, as the approved mockups draw it (WP-100): the way back to Goals,
 * the title with the goal's state beside it, and its line, above the card that holds the form.
 */
export function GoalHead({
  title,
  pill,
  line,
}: {
  title: string;
  pill?: ReactNode;
  line?: ReactNode;
}) {
  return (
    <>
      <Link href="/admin/goals" className="fw-crumb">
        <Icon name="chevron-left" size={18} />
        Goals
      </Link>
      <div className="fw-goal-head">
        <h1>{title}</h1>
        {pill}
      </div>
      {line ? <p className="fw-muted">{line}</p> : null}
    </>
  );
}
