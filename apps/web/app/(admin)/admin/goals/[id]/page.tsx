import { Banner, Button, dateWords } from '@familywise/ui';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { adminHousehold, requireSignedIn } from '@/lib/auth/session';
import { fullDay, isoDay, time } from '@/lib/format';
import { daysLine, periodWord, REPEAT_WORDS, thisPeriod } from '@/lib/goal-periods';
import { goalSteps, stepKind } from '@/lib/goal-steps';
import { eventWords, payoutWords, STATUS_WORDS } from '@/lib/goals';
import { serverClient } from '@/lib/supabase/server';
import { FormBar, FormGroup } from '../../form-parts';
import { SheetRow } from '../../groceries/sheets';
import { AdminHeader } from '../../header';
import { goalAction, removeGoalPhoto } from '../actions';
import { countableGoals, loadGoalEvents, loadGoals } from '../data';
import { GOAL_FORM, GoalForm, type GoalLock } from '../goal-form';
import { GoalStatusPill } from '../view';
import { bringGoalsUpToDate, loadGoalContext } from '../load';
import { currentPeriod, WeeksFold } from '../repeating';

export const metadata: Metadata = { title: 'Goal' };

/**
 * [RWD-01][RWD-06][RWD-09] One goal: change it (what may change depends on how far it has got, D-56),
 * its photo, a review flag to clear, what happened to it and when, and cancelling it.
 */
export default async function GoalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ photo?: string; did?: string }>;
}) {
  const { id } = await params;
  const db = await serverClient();
  const user = await requireSignedIn(db, `/admin/goals/${id}`);
  const household = await adminHousehold(db!, user.userId);
  if (!household) redirect('/setup');
  await bringGoalsUpToDate(db!, household.id);
  const goals = await loadGoals(db!, household.id);
  const goal = goals.find((g) => g.id === id);
  if (!goal) notFound();
  const [events, ctx] = await Promise.all([
    loadGoalEvents(db!, id),
    loadGoalContext(
      db!,
      household,
      goal.payout.type === 'catalog_item' ? goal.payout.item_id : undefined,
    ),
  ]);
  const query = await searchParams;
  const removed = query.photo === 'removed';
  const stopped = query.did === 'stop';
  const today = isoDay(household.timezone);
  const repeat = goal.repeat;
  const now = repeat !== 'none' ? currentPeriod(goal.periods, today) : null;
  // A reached goal is locked as a finished one is: a change could take back what it unlocked (D-115).
  const lock: GoalLock = ['achieved', 'redeemed', 'expired', 'cancelled'].includes(goal.status)
    ? 'finished'
    : goal.status === 'scheduled' || goal.status === 'draft'
      ? 'none'
      : 'started';
  const who =
    goal.memberId === null
      ? `The whole family${goal.eachChild ? ' · every child meets it' : ''}`
      : (ctx.members.find((m) => m.id === goal.memberId)?.displayName ?? 'Someone');
  // [RWD-20] The children an every-child goal's weeks name.
  const childNames = {
    name: (mid: string) => ctx.members.find((m) => m.id === mid)?.displayName ?? 'Someone',
    member: (mid: string) => ctx.members.find((m) => m.id === mid),
  };
  const pays = payoutWords(goal.payout, goal.memberId === null, (i) => ctx.prizeNames.get(i));
  const actor = (e: (typeof events)[number]) =>
    e.actorType === 'admin' && e.actorId ? ` · ${ctx.adminNames.get(e.actorId) ?? 'A parent'}` : '';

  const lockWords =
    lock === 'none'
      ? undefined
      : lock === 'started' && repeat !== 'none'
        ? `It has started, so who it’s for, its start date and how it repeats stay as they are. A change counts from this ${periodWord(repeat)}, or from the next one when this one is already won; a ${periodWord(repeat)} already won keeps its rules and what it paid.`
        : lock === 'started'
          ? 'It has started, so who it’s for and its start date stay as they are. Changing its rules or end date works its progress out again from every check-off.'
          : goal.status === 'achieved'
            ? 'It has been reached, so its rules and dates stay as they are. Its name, description and picture can still change.'
            : 'It has finished, so its rules and dates stay as they are.';
  const weeks =
    repeat !== 'none'
      ? {
          repeat,
          periods: goal.periods,
          today,
          points: goal.payout.type === 'points' ? goal.payout.amount : null,
          steps: goalSteps(goal.payout, goal.rules),
          kind: stepKind(goal.rules),
          who: goal.eachChild ? childNames : undefined,
        }
      : null;
  const history = (
    <FormGroup title="What happened" label="What happened">
      {events.map((e) => (
        <li key={e.id} className="fw-cell">
          <div className="fw-cell__hit">
            <span className="fw-cell__text">
              <span className="fw-cell__title">{eventWords(e)}</span>
              <span className="fw-cell__sub">
                {fullDay(e.at, household.timezone)} at {time(e.at, household.timezone)}
                {actor(e)}
              </span>
            </span>
          </div>
        </li>
      ))}
    </FormGroup>
  );
  const canStop = repeat !== 'none' && goal.status === 'active';
  const ending =
    goal.status !== 'redeemed' && goal.status !== 'cancelled' ? (
      <FormGroup label={canStop ? 'Stop or cancel' : 'Cancel'}>
        {canStop ? (
          <SheetRow
            icon="calendar-check"
            title={`Stop after this ${periodWord(repeat)}`}
            sub={`It still counts and pays this ${periodWord(repeat)}`}
            sheetTitle={`Stop after this ${periodWord(repeat)}`}
          >
            <div className="fw-sheetpad">
              <p className="fw-muted">
                <b>Stop after this {periodWord(repeat)}</b> ends it on the last day of this{' '}
                {periodWord(repeat)}: it still counts and pays.
              </p>
              <form action={goalAction}>
                <div className="fw-actions">
                  <Button
                    type="submit"
                    name="act"
                    value={`stop:${goal.id}`}
                    variant="secondary"
                    icon="calendar-check"
                  >
                    {`Stop after this ${periodWord(repeat)}`}
                  </Button>
                </div>
              </form>
            </div>
          </SheetRow>
        ) : null}
        <SheetRow
          icon="minus-circle"
          danger
          title={`Cancel ${goal.title}`}
          sub={
            canStop
              ? 'Stops it now; nothing more is paid'
              : 'It stops counting and moves to the history'
          }
          sheetTitle="Cancel"
        >
          <div className="fw-sheetpad">
            <p className="fw-muted">
              {canStop
                ? 'Cancel stops it now; nothing more is paid.'
                : 'It stops counting and moves to the history.'}
            </p>
            <form action={goalAction}>
              <div className="fw-actions">
                <Button
                  type="submit"
                  name="act"
                  value={`cancel:${goal.id}`}
                  variant="danger"
                  icon="minus-circle"
                >
                  {`Cancel ${goal.title}`}
                </Button>
              </div>
            </form>
          </div>
        </SheetRow>
      </FormGroup>
    ) : null;
  const latest = events[0]
    ? `Latest: ${eventWords(events[0])}, ${fullDay(events[0].at, household.timezone)} at ${time(events[0].at, household.timezone)} · ${events.length} ${events.length === 1 ? 'event' : 'events'}`
    : 'Nothing yet';

  return (
    <main className="fw-page fw-page--wide">
      <AdminHeader current="/admin/goals" />
      <FormBar
        title={goal.title}
        sub={
          <>
            <GoalStatusPill goal={goal} today={today} /> {who} · {STATUS_WORDS[goal.status]}
            {repeat !== 'none'
              ? ` · ${REPEAT_WORDS[repeat].toLowerCase()}${now && daysLine(now) ? ` · ${thisPeriod(repeat).toLowerCase()} ${daysLine(now)}` : ''}`
              : goal.pct !== null
                ? ` · ${Math.round(goal.pct)}% there`
                : ''}
            {pays ? ` · Pays ${pays}` : ''}
          </>
        }
        back={{ href: '/admin/goals', label: 'Goals' }}
        save={{ label: 'Save' }}
        form={GOAL_FORM}
      />
      {removed ? <Banner kind="info">The photo is removed; the icon shows instead.</Banner> : null}
      {stopped && goal.endDate ? (
        <Banner kind="info">
          It stops after {dateWords(goal.endDate)}: this{' '}
          {repeat === 'none' ? 'period' : periodWord(repeat)} still counts.
        </Banner>
      ) : null}
      {goal.needsReview ? (
        <div className="fw-goal__review">
          <Banner kind="notice">
            A check-off this goal needed was undone after its reward was given. Have a look (its
            history below says what happened), then clear this.
          </Banner>
          <form action={goalAction}>
            <Button
              type="submit"
              name="act"
              value={`review:${goal.id}`}
              variant="secondary"
              icon="check"
            >
              Clear
            </Button>
          </form>
        </div>
      ) : null}
      {goal.imageUrl ? (
        <form id="goal-remove-photo" action={removeGoalPhoto} hidden>
          <input type="hidden" name="id" value={goal.id} />
        </form>
      ) : null}
      <div className="fw-formcols">
        <div>
          <GoalForm
            lockWords={lockWords}
            photo={
              goal.imageUrl
                ? {
                    url: goal.imageUrl,
                    alt: `Photo of ${goal.title}`,
                    removeForm: 'goal-remove-photo',
                  }
                : undefined
            }
            id={goal.id}
            initial={{
              title: goal.title,
              description: goal.description,
              icon: goal.icon,
              memberId: goal.memberId,
              startDate: goal.startDate,
              endDate: goal.endDate,
              logic: goal.logic,
              repeat: goal.repeat,
              eachChild: goal.eachChild ?? false,
              payout: goal.payout,
              rules: goal.rules.map((r) => ({
                type: r.type,
                target: r.target,
                scope: 'all' in r.scope ? 'all' : r.scope.tag_ids?.length ? 'tags' : 'items',
                tagIds: 'all' in r.scope ? [] : (r.scope.tag_ids ?? []),
                itemIds: 'all' in r.scope ? [] : (r.scope.chore_ids ?? []),
                grace: r.params.grace_per_week ?? 1,
                misses: r.params.misses_allowed ?? 0,
                onTime: r.params.on_time ?? null,
                weight: r.weight,
                source: r.params.goal_id ?? null,
                inARow: r.params.in_a_row ?? false,
              })),
            }}
            members={ctx.earners}
            tags={ctx.tags}
            items={ctx.items}
            prizes={ctx.prizes}
            today={isoDay(household.timezone)}
            lock={lock}
            hasPhoto={!!goal.imagePath}
            countable={countableGoals(goals)}
          />
          <div className="fw-phone-only">
            <FormGroup title="History">
              {weeks ? (
                <SheetRow
                  icon="repeat"
                  tone="primary"
                  title={`Each ${periodWord(repeat as Exclude<typeof repeat, 'none'>)}`}
                  sub={<WeeksFold {...weeks} part="line" />}
                  sheetTitle={`Each ${periodWord(repeat as Exclude<typeof repeat, 'none'>)}`}
                  phoneOnly
                >
                  <div className="fw-sheetpad">
                    <WeeksFold {...weeks} part="list" />
                  </div>
                </SheetRow>
              ) : null}
              <SheetRow
                icon="clock"
                tone="primary"
                title="What happened"
                sub={latest}
                sheetTitle="What happened"
                phoneOnly
              >
                {history}
              </SheetRow>
            </FormGroup>
            {ending}
          </div>
        </div>
        <div className="fw-formcols__side fw-lap-only">
          {weeks ? (
            <section className="fw-group">
              <h2 className="fw-group__title" id="goal-weeks-heading">
                <span>Each {periodWord(repeat as Exclude<typeof repeat, 'none'>)}</span>
              </h2>
              <WeeksFold {...weeks} part="list" />
            </section>
          ) : null}
          {history}
          {ending}
        </div>
      </div>
    </main>
  );
}
