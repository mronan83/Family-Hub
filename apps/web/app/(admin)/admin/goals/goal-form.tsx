'use client';

import type { Repeat, RuleType } from '@familywise/rules-engine';
import {
  type AvatarKey,
  Banner,
  Button,
  DatePick,
  dateWords,
  FileField,
  Icon,
  IconPicker,
  type IconName,
  type MemberColor,
  Segmented,
  Sheet,
  Switch,
  timeWords,
} from '@familywise/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PhotoRow } from '../photo-row';
import { useFormAction } from '@/lib/forms';
import { periodWord, REPEAT_WORDS } from '@/lib/goal-periods';
import { type LowerStep, type StepKind, stepKind } from '@/lib/goal-steps';
import {
  type GoalSummaries,
  partsText,
  ruleProblem,
  ruleSummaryParts,
  scopeParts,
  type SummaryNames,
  type SummaryPart,
} from '@/lib/goal-summaries';
import {
  EACH_CHILD_FIELD,
  type GoalPayout,
  REPEATS,
  RULE_TYPES,
  RULE_WORDS,
  type ScopeChoice,
} from '@/lib/goals';
import { type GoalItem, type ItemChoice, itemGroups, type ItemsFor } from '@/lib/goal-items';
import { LIVE_PATH, liveFrom } from '@/lib/goal-live';
import { type GoalFormState, type GoalPreviewView, saveGoal } from './actions';
import {
  CheckRows,
  Faces,
  FieldRow,
  FormGroup,
  type HeldSheet,
  PickRow,
  ReadRow,
} from '../form-parts';
import { EndDateField } from './end-date-field';

/** The form's id: the bar's Save (outside the form) submits it. */
export const GOAL_FORM = 'goal-form';

export interface GoalFormRule {
  type: RuleType;
  target: number;
  scope: ScopeChoice;
  tagIds: string[];
  itemIds: string[];
  grace: number;
  /** [RWD-16] Every day it's due: the days a period may miss, 0 to 3. */
  misses?: number;
  /** [RWD-17] When a tick counts: 'due_time', a time 'HH:MM', or null for any time that day. */
  onTime?: string | null;
  /** [RWD-18] Its weight, 1 to 100, on a goal with two or more rules that pays in steps. */
  weight?: number | null;
  /** [RWD-19] Weeks won: the repeating goal it counts, and in a row (else in total). */
  source?: string | null;
  inARow?: boolean;
}

/** [RWD-19] A repeating goal a rule may count: its person (null, the family's) and how it repeats. */
export interface CountableGoal {
  id: string;
  title: string;
  memberId: string | null;
  repeat: Exclude<Repeat, 'none'>;
}

export interface GoalFormInitial {
  title: string;
  description: string | null;
  icon: IconName;
  memberId: string | null;
  startDate: string;
  endDate: string | null;
  logic: 'all' | 'any';
  /** [RWD-15] How it repeats; absent for a goal that doesn't. */
  repeat?: Repeat;
  /** [RWD-20] A family goal every child meets. */
  eachChild?: boolean;
  rules: GoalFormRule[];
  payout: GoalPayout;
}

export type { GoalItem } from '@/lib/goal-items';

/** A reward in the shop a goal can pay: those not removed, and the goal's own even if it was. */
export interface GoalPrize {
  id: string;
  title: string;
  cost: number;
}

/**
 * What may still change: everything while a goal waits to start; once it has started, not who it's
 * for or its start date, and its end date is today or later; once it is reached, redeemed, ended or
 * cancelled, only its name, description and picture (D-56, D-115).
 */
export type GoalLock = 'none' | 'started' | 'finished';

interface Row extends GoalFormRule {
  key: string;
  /** [RWD-21] Every item ticked on this form: one unticked stays on it, so a slip can be undone. */
  seen: string[];
}

const NEW_RULE: GoalFormRule = {
  type: 'COUNT',
  target: 10,
  scope: 'all',
  tagIds: [],
  itemIds: [],
  grace: 1,
};
const SCOPE_WORDS: Record<ScopeChoice, string> = {
  all: 'Everything',
  tags: 'Some tags',
  items: 'Some items',
};

/**
 * A rule's key names its fields (`rule-<key>-<field>`). It is the same on the server and in the
 * browser, so the fields the server drew keep the names `rule-keys` lists once the page hydrates (a
 * counter shared by every render gave the server's fields other names, WP-101): the rules a form
 * starts with are r1, r2…, and each rule added takes the next number.
 */
const keyOf = (n: number) => `r${n}`;

const PAYOUT_CHOICE = { custom: 'custom', points: 'points', catalog_item: 'item' } as const;

/**
 * [RWD-01][RWD-02][RWD-03][RWD-13] Set a goal for a child who earns rewards, or the whole family: a
 * name, its dates, up to 5 rules (things done, days with everything done, good days in a row, points
 * earned; counting everything, some tags or some items) combined with all or any, what reaching it
 * pays (the celebration, points, or a reward from the shop), and an icon or photo. Preview shows what
 * the goal would be from every check-off, and what saving would do, before anything is saved (RWD-10).
 */
export function GoalForm({
  id,
  initial,
  members,
  tags,
  items,
  prizes,
  today,
  lock = 'none',
  hasPhoto = false,
  preview,
  countable = [],
  livePath = LIVE_PATH,
  draft,
  lockWords,
  photo,
}: {
  /** [RWD-01-a] Why some fields are fixed: under them, on a started or finished goal. */
  lockWords?: string;
  /** The goal's photo, with the form (outside this one) that removes it. */
  photo?: { url: string; alt: string; removeForm: string };
  id: string;
  initial?: GoalFormInitial;
  members: { id: string; displayName: string; avatarKey: AvatarKey | null; color: MemberColor }[];
  tags: { id: string; name: string }[];
  /** [NFR-16][D-128] Each item with its picture, shown beside its name (WP-101). */
  items: GoalItem[];
  prizes: GoalPrize[];
  today: string;
  lock?: GoalLock;
  hasPhoto?: boolean;
  /** A preview to show at first (the made-up /dev/goals page). */
  preview?: GoalPreviewView;
  /** [RWD-19] The repeating goals a rule may count (not this one, nor one that counts weeks). */
  countable?: CountableGoal[];
  /** A new goal's fields filled in already (the made-up /dev/goals page draws a mockup's frame). */
  draft?: GoalFormInitial;
  /**
   * [NFR-16][D-128] Where the live summaries are worked out from the form as it stands, as Preview
   * does (the /dev pages ask a stand-in on made-up facts).
   */
  livePath?: string;
}) {
  const [state, onSubmit, pending] = useFormAction<GoalFormState>(saveGoal, { preview });
  const seed = initial ?? draft;
  const [rows, setRows] = useState<Row[]>(() =>
    (seed?.rules.length ? seed.rules : [NEW_RULE]).map((r, i) => ({
      ...r,
      key: keyOf(i + 1),
      seen: r.itemIds,
    })),
  );
  const added = useRef(rows.length);
  const change = (key: string, patch: Partial<Omit<Row, 'key'>>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  // [NFR-16][D-128] The rules open to their fields: a new goal's first rule, each one added, and each
  // one tapped, until its Done folds it; any number at once (the owner's choice). A rule with
  // something to fix stays open whatever.
  const [openKeys, setOpenKeys] = useState<ReadonlySet<string>>(
    () => new Set(initial || !rows[0] ? [] : [rows[0].key]),
  );
  const setOpen = (key: string, on: boolean) =>
    setOpenKeys((ks) => {
      const next = new Set(ks);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  const [start, setStart] = useState(seed?.startDate ?? today);
  const [end, setEnd] = useState<string | null>(seed?.endDate ?? null);
  const rulesLocked = lock === 'finished';
  const whoLocked = lock !== 'none';
  const [who, setWho] = useState(seed ? (seed.memberId ?? 'family') : (members[0]?.id ?? 'family'));
  // [RWD-15] How it repeats: chosen until it starts, then fixed (D-123).
  const [repeat, setRepeat] = useState<Repeat>(seed?.repeat ?? 'none');
  const chooseRepeat = (r: Repeat) => {
    setRepeat(r);
    // Every day it's due is for a goal that repeats.
    if (r === 'none') {
      setRows((rs) => rs.map((x) => (x.type === 'DAYS_DUE' ? { ...x, type: 'COUNT' } : x)));
    }
  };
  // [RWD-20] Every child meets it: a family goal's option, fixed once it starts (D-126).
  const [eachChild, setEachChild] = useState(seed?.eachChild ?? false);
  const family = who === 'family';
  const each = family && eachChild;
  // [RWD-19] The goals this person's (or the family's) rule may count.
  const canCount = countable.filter((c) => c.memberId === (family ? null : who) && c.id !== id);
  // A rule counting weeks counts this person's goals: with none to count, it becomes things done.
  const chooseWho = (next: string) => {
    setWho(next);
    const owner = next === 'family' ? null : next;
    if (!countable.some((c) => c.memberId === owner && c.id !== id)) {
      setRows((rs) => rs.map((x) => (x.type === 'PERIODS_WON' ? { ...x, type: 'COUNT' } : x)));
    }
  };
  const [pays, setPays] = useState<'custom' | 'points' | 'item'>(
    PAYOUT_CHOICE[seed?.payout.type ?? 'custom'],
  );
  // [RWD-18] Pay in steps (points only); with two or more rules, each rule's weight.
  const initialSteps = seed?.payout.type === 'points' ? (seed.payout.steps ?? []) : [];
  const [stepsOn, setStepsOn] = useState(initialSteps.length > 0);
  const kind = stepKind(rows);
  const inSteps = pays === 'points' && stepsOn && !each;
  const weighted = inSteps && rows.length > 1;
  const [lowest, setLowest] = useState<number>(
    initialSteps.at(-1)?.misses ?? (rows[0]?.misses || 1),
  );
  const label = initial ? `Edit ${initial.title}` : 'Set a goal';

  // [NFR-16][D-128] The live summaries, worked out as Preview works them out each time the form
  // changes (a short pause first, so typing sends one request); a late answer never replaces a newer.
  const formRef = useRef<HTMLFormElement>(null);
  const [summaries, setSummaries] = useState<GoalSummaries | null>(
    () => preview?.summaries ?? null,
  );
  const asked = useRef(0);
  // Whether the first summaries have come back: the form says so (data-live), for its screenshots.
  const [answered, setAnswered] = useState(rulesLocked);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // [WP-110] Asked for with fetch, not a server action, so the save never waits behind one; the
  // one still out when a newer is asked for is dropped.
  const live = useMemo(() => liveFrom(livePath), [livePath]);
  const out = useRef<AbortController | null>(null);
  const refresh = useCallback(() => {
    if (rulesLocked) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const form = formRef.current;
      if (!form) return;
      const n = (asked.current += 1);
      const data = new FormData(form);
      data.delete('photo');
      out.current?.abort();
      const request = new AbortController();
      out.current = request;
      live(data, request.signal).then(
        (out) => {
          if (n !== asked.current) return;
          setSummaries(out);
          setAnswered(true);
        },
        () => {
          if (n !== asked.current) return;
          setSummaries(null);
          setAnswered(true);
        },
      );
    }, 300);
  }, [live, rulesLocked]);
  useEffect(() => {
    refresh();
  }, [refresh, rows, who, repeat, eachChild, pays, stepsOn, lowest, start]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      out.current?.abort();
    },
    [],
  );
  const names: SummaryNames = { tags, items, goals: countable };
  // [RWD-21][D-146] Some items lists what can still count for who it's for, within its dates.
  const itemsFor: ItemsFor = {
    memberId: family ? null : who,
    members,
    start: whoLocked ? (seed?.startDate ?? today) : start,
    end,
    today,
  };
  const points = seed?.payout.type === 'points' ? seed.payout.amount : 10;
  const prize = seed?.payout.type === 'catalog_item' ? seed.payout.item_id : prizes[0]?.id;

  const [endWords, setEndWords] = useState('');
  const whoName = family
    ? 'The whole family'
    : (members.find((m) => m.id === who)?.displayName ?? 'Someone');

  return (
    <form
      id={GOAL_FORM}
      ref={formRef}
      onSubmit={onSubmit}
      onInput={refresh}
      data-live={answered ? 'ready' : 'waiting'}
      className="fw-form fw-groupform"
      aria-label={label}
      encType="multipart/form-data"
    >
      <input type="hidden" name="id" value={id} />
      <FormGroup title="Name">
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="title"
            aria-label="Name"
            maxLength={80}
            required
            defaultValue={seed?.title ?? ''}
            autoComplete="off"
            placeholder="Movie night"
          />
        </FieldRow>
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="description"
            aria-label="Description (optional)"
            maxLength={300}
            defaultValue={seed?.description ?? ''}
            autoComplete="off"
            placeholder="Description (optional)"
          />
        </FieldRow>
      </FormGroup>

      <input type="hidden" name={EACH_CHILD_FIELD} value="on" />
      {whoLocked ? (
        <FormGroup
          title="Who and how often"
          foot={rulesLocked ? lockWords : [endWords, lockWords].filter(Boolean).join(' ')}
        >
          {/* [NFR-16][D-127] Fixed once it starts: shown, not editable. */}
          <ReadRow label="Who it’s for">{whoName}</ReadRow>
          <ReadRow label="Repeats">{REPEAT_WORDS[repeat]}</ReadRow>
          <ReadRow label="Starts">{dateWords(seed?.startDate ?? today)}</ReadRow>
          {rulesLocked ? null : (
            <EndDateField
              initial={seed?.endDate ?? null}
              min={lock === 'started' ? today : undefined}
              onEnd={setEnd}
              onWords={setEndWords}
            />
          )}
        </FormGroup>
      ) : (
        <FormGroup
          title="Who it’s for"
          foot={
            family
              ? 'Each child needs it on their own. A child with nothing due doesn’t hold it back, and only the children with something due are paid. Fixed once the goal starts.'
              : 'Goals are for those who earn rewards, or everyone together.'
          }
        >
          <Faces
            name="member"
            legend="Who it’s for"
            people={members}
            one
            family={{ value: 'family', label: 'The whole family' }}
            value={[who]}
            onChange={(next) => {
              const v = next[0] ?? 'family';
              chooseWho(v);
              if (v === 'family' && pays === 'item') setPays('custom');
            }}
          />
          {family ? (
            <li className="fw-cell">
              <Switch
                label="Every child meets it"
                hint="Each child who earns rewards does it on their own"
                name="eachChild"
                checked={eachChild}
                onChange={(on) => {
                  setEachChild(on);
                  if (on) {
                    setStepsOn(false);
                    setRows((rs) =>
                      rs.map((x) => (x.type === 'PERIODS_WON' ? { ...x, type: 'COUNT' } : x)),
                    );
                  }
                }}
              />
            </li>
          ) : null}
        </FormGroup>
      )}
      {whoLocked ? (
        <>
          <input type="hidden" name="member" value={who} />
          <input type="hidden" name="repeat" value={repeat} />
          <input type="hidden" name="startDate" value={seed?.startDate ?? today} />
          {family && eachChild ? <input type="hidden" name="eachChild" value="on" /> : null}
          {rulesLocked ? <input type="hidden" name="endDate" value={seed?.endDate ?? ''} /> : null}
        </>
      ) : (
        <>
          <FormGroup
            title="Repeats"
            foot={
              repeat === 'none'
                ? 'Reached once, between its dates.'
                : repeat === 'week'
                  ? 'Each of the family’s weeks is worked out, won and paid on its own.'
                  : repeat === 'month'
                    ? 'Each calendar month is worked out, won and paid on its own.'
                    : 'Each term of the school year (the child’s, or the family’s for a family goal) is worked out, won and paid on its own. Days between terms don’t count.'
            }
          >
            <CheckRows
              name="repeat"
              choices={REPEATS.map((r) => ({ value: r, label: REPEAT_WORDS[r] }))}
              value={repeat}
              onChange={(r) => chooseRepeat(r as Repeat)}
            />
          </FormGroup>
          <FormGroup title="Dates" foot={endWords}>
            <FieldRow label="Starts">
              <DatePick
                type="date"
                name="startDate"
                label="Starts"
                required
                initial={seed?.startDate ?? today}
                value={start}
                onValue={setStart}
              />
            </FieldRow>
            <EndDateField initial={seed?.endDate ?? null} onEnd={setEnd} onWords={setEndWords} />
          </FormGroup>
        </>
      )}

      <h2 className="fw-type-title fw-formsec">Rules</h2>
      <input type="hidden" name="rule-keys" value={rows.map((r) => r.key).join(',')} />
      {rows.map((r, i) => (
        <RuleRow
          key={r.key}
          row={r}
          n={i + 1}
          weight={weighted ? (r.weight ?? equalWeight(rows.length, i)) : null}
          missesByStep={inSteps && kind === 'misses' ? lowest : null}
          only={rows.length === 1}
          locked={rulesLocked}
          repeat={repeat}
          tags={tags}
          items={items}
          itemsFor={itemsFor}
          countable={each ? [] : canCount}
          names={names}
          open={openKeys.has(r.key)}
          onOpen={(on) => setOpen(r.key, on)}
          summary={summaries?.rules[i] ?? null}
          onChange={(patch) => change(r.key, patch)}
          onRemove={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
        />
      ))}
      {weighted && !rulesLocked ? (
        <p className="fw-formfoot" data-testid="weights-total">
          Weights total{' '}
          <b>{rows.reduce((sum, r, i) => sum + (r.weight ?? equalWeight(rows.length, i)), 0)}%</b>.
          With steps, the goal’s % is each rule’s % times its weight, and it is reached at 100%:
          every rule met.
        </p>
      ) : null}
      {!rulesLocked && rows.length < 5 ? (
        <div className="fw-formend">
          <Button
            type="button"
            variant="secondary"
            icon="plus"
            onClick={() => {
              // A new rule opens to its fields; the others stay as they are.
              const key = keyOf((added.current += 1));
              setRows((rs) => [...rs, { ...NEW_RULE, key, seen: [] }]);
              setOpen(key, true);
            }}
          >
            Add a rule
          </Button>
        </div>
      ) : null}
      {weighted ? (
        <input type="hidden" name="logic" value="all" />
      ) : rows.length > 1 ? (
        rulesLocked ? (
          <input type="hidden" name="logic" value={seed?.logic ?? 'all'} />
        ) : (
          <FormGroup title="It’s reached when">
            <FieldRow>
              <Segmented
                label="It’s reached when"
                name="logic"
                options={[
                  { value: 'all', label: 'Every rule is met' },
                  { value: 'any', label: 'Any one rule is met' },
                ]}
                defaultValue={seed?.logic ?? 'all'}
              />
            </FieldRow>
          </FormGroup>
        )
      ) : (
        <input type="hidden" name="logic" value="all" />
      )}

      <PayoutField
        locked={rulesLocked}
        family={who === 'family'}
        pays={pays}
        onPays={setPays}
        points={points}
        prize={prize}
        prizes={prizes}
        repeat={repeat}
        stepsOn={stepsOn}
        onStepsOn={setStepsOn}
        steps={initialSteps}
        kind={kind}
        target={rows[0]?.target ?? 1}
        oneOff={repeat === 'none'}
        onLowest={setLowest}
        noSteps={each}
        stepsLine={summaries?.steps ?? null}
      />

      <FormGroup
        title="Picture"
        foot="The icon shows when there’s no photo. A photo: JPEG, PNG or WebP, up to 2 MB."
      >
        <IconPicker
          variant="row"
          legend="Icon, shown when there’s no photo"
          rowLabel="Icon"
          selected={seed?.icon ?? 'trophy'}
          start="rewards"
        />
        {photo ? <PhotoRow {...photo} /> : null}
        <li className="fw-cell fw-photo">
          <FileField
            label={hasPhoto ? 'A new photo (optional)' : 'Photo (optional)'}
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            button="Choose a photo"
            empty="No photo chosen"
          />
        </li>
      </FormGroup>

      {weighted && summaries?.weights ? (
        <p className="fw-rulesum" data-testid="weights-summary" aria-live="polite">
          {summaries.weights}
        </p>
      ) : null}
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
      {state.preview && !state.message ? <PreviewPanel preview={state.preview} /> : null}
      {rulesLocked ? null : (
        <div className="fw-formend">
          <Button
            type="submit"
            name="intent"
            value="preview"
            variant="secondary"
            icon="search"
            disabled={pending}
          >
            Preview
          </Button>
        </div>
      )}
    </form>
  );
}

/**
 * [RWD-13] What reaching it pays: just the celebration (a parent gives the reward and marks it
 * redeemed), points (to each child, for a family goal), or a reward from the shop (a child's goal
 * only), approved at once and costing nothing. A finished goal's payout is sent back unchanged.
 * [RWD-01-a][D-167] Rows with a check, the points a field, the reward a row with its sheet.
 */
function PayoutField({
  locked,
  family,
  pays,
  onPays,
  points,
  prize,
  prizes,
  repeat,
  stepsOn,
  onStepsOn,
  steps,
  kind,
  target,
  oneOff,
  onLowest,
  noSteps = false,
  stepsLine,
}: {
  /** [RWD-20] Every child meets it: no steps (D-126). */
  noSteps?: boolean;
  repeat: Repeat;
  stepsOn: boolean;
  onStepsOn: (on: boolean) => void;
  steps: LowerStep[];
  kind: StepKind;
  target: number;
  oneOff: boolean;
  onLowest: (misses: number) => void;
  locked: boolean;
  family: boolean;
  pays: 'custom' | 'points' | 'item';
  onPays: (p: 'custom' | 'points' | 'item') => void;
  points: number;
  prize: string | undefined;
  prizes: GoalPrize[];
  stepsLine: string | null;
}) {
  const [item, setItem] = useState(prize ?? '');
  if (locked) {
    return (
      <>
        <input type="hidden" name="payout" value={pays} />
        <input type="hidden" name="payoutPoints" value={points} />
        <input type="hidden" name="payoutItem" value={prize ?? ''} />
        {stepsOn ? <input type="hidden" name="payoutSteps" value="on" /> : null}
        {steps.map((st, i) => (
          <span key={i}>
            <input type="hidden" name={`step-${i + 1}-at`} value={st.misses ?? st.at ?? ''} />
            <input type="hidden" name={`step-${i + 1}-amount`} value={st.amount} />
          </span>
        ))}
      </>
    );
  }
  const noItem = family || prizes.length === 0;
  return (
    <>
      <FormGroup
        title={repeat === 'none' ? 'What reaching it pays' : `What each ${periodWord(repeat)} pays`}
        foot={
          repeat !== 'none'
            ? `Each ${periodWord(repeat)} won pays once${pays === 'item' ? ': its reward goes to To give once for each one' : ''}. If a check-off it needed is undone, what that ${periodWord(repeat)} paid is taken back.`
            : pays === 'points'
              ? family
                ? 'Each child who earns rewards gets them when it’s reached. If a check-off it needed is undone, they’re taken back.'
                : 'Paid when it’s reached. If a check-off it needed is undone, they’re taken back; reached again, paid again.'
              : pays === 'item'
                ? 'Approved for them as soon as it’s reached, at no cost. Mark it given in Rewards as usual.'
                : family
                  ? 'You give the reward and mark it redeemed. A family goal can pay points to each child; a reward from the shop is for one child’s goal.'
                  : 'You give the reward and mark it redeemed.'
        }
      >
        <CheckRows
          name="payout"
          choices={[
            { value: 'points', label: 'Points' },
            {
              value: 'item',
              label: 'A reward from the shop',
              disabled: noItem,
              hint: family ? 'For one child’s goal' : undefined,
            },
            { value: 'custom', label: 'Something else' },
          ]}
          value={pays}
          onChange={(p) => onPays(p as 'custom' | 'points' | 'item')}
        />
        {pays === 'points' ? (
          <FieldRow label="Points" htmlFor="goal-payout-points">
            <input
              id="goal-payout-points"
              className="fw-input fw-input--end"
              name="payoutPoints"
              type="number"
              inputMode="numeric"
              aria-label="Points paid"
              min={1}
              max={10000}
              required
              defaultValue={points}
            />
          </FieldRow>
        ) : null}
        {pays === 'item' && !noItem ? (
          <PickRow
            label="Reward"
            name="payoutItem"
            choices={prizes.map((p) => ({
              value: p.id,
              label: p.title,
              hint: `${p.cost.toLocaleString('en-US')} points in the shop`,
            }))}
            value={item}
            onChange={(v) => setItem(v as string)}
          />
        ) : null}
      </FormGroup>
      {pays === 'points' && noSteps ? (
        <p className="fw-formfoot">Pay in steps isn’t offered when every child meets it.</p>
      ) : pays === 'points' ? (
        <StepsField
          on={stepsOn}
          onOn={onStepsOn}
          steps={steps}
          kind={kind}
          target={target}
          oneOff={oneOff}
          period={repeat === 'none' ? null : periodWord(repeat)}
          onLowest={onLowest}
          line={stepsLine}
        />
      ) : null}
    </>
  );
}

/** An even split of 100 among `n` rules, the first taking what is left over. */
function equalWeight(n: number, i: number): number {
  const each = Math.floor(100 / n);
  return i === 0 ? 100 - each * (n - 1) : each;
}

/**
 * [RWD-18] Pay in steps (the approved mockups): the points above are the top step; up to 3 lower
 * steps, each days missed (one "every day it's due" rule: 1, 2 and 3 missed, a step left empty is
 * none), or where it's reached (a number under the target, or the goal's % with two or more rules).
 * [RWD-01-a][D-167] A switch, then a row per step with its field.
 */
function StepsField({
  on,
  onOn,
  steps,
  kind,
  target,
  oneOff,
  period,
  onLowest,
  line,
}: {
  on: boolean;
  onOn: (on: boolean) => void;
  steps: LowerStep[];
  kind: StepKind;
  target: number;
  oneOff: boolean;
  period: string | null;
  onLowest: (misses: number) => void;
  line: string | null;
}) {
  const missesAmounts = [1, 2, 3].map((m) => steps.find((st) => st.misses === m)?.amount);
  const recount = (form: HTMLElement | null) => {
    if (!form) return;
    let last = 0;
    for (const m of [1, 2, 3]) {
      const el = form.querySelector<HTMLInputElement>(`[name="step-${m}-amount"]`);
      if (el && el.value.trim()) last = m;
    }
    if (last) onLowest(last);
  };
  const num = (name: string, label: string, value: string | number, max: number) => (
    <input
      className="fw-input fw-input--end"
      name={name}
      type="number"
      inputMode="numeric"
      aria-label={label}
      min={1}
      max={max}
      placeholder="–"
      defaultValue={value}
    />
  );
  return (
    <section className="fw-group fw-goal-steps" aria-label="Pay in steps">
      <h2 className="fw-group__title">
        <span>Pay in steps</span>
      </h2>
      <ul
        className="fw-group__list"
        role="list"
        onInput={kind === 'misses' ? (e) => recount(e.currentTarget) : undefined}
      >
        <li className="fw-cell">
          <Switch
            label={
              kind === 'misses'
                ? `Pay less for a ${period ?? 'period'} with misses`
                : 'Pay less for less done'
            }
            name="payoutSteps"
            checked={on}
            onChange={onOn}
          />
        </li>
        {on && kind === 'misses' ? (
          <>
            <FieldRow label="All days">
              <span className="fw-fcell__value">The points above</span>
            </FieldRow>
            {[1, 2, 3].map((m) => (
              <FieldRow key={m} label={`${m} missed`}>
                <input type="hidden" name={`step-${m}-at`} value={m} />
                {num(`step-${m}-amount`, `${m} missed`, missesAmounts[m - 1] ?? '', 10000)}
              </FieldRow>
            ))}
          </>
        ) : on ? (
          <>
            <FieldRow
              label={
                kind === 'weighted' ? '100%' : `${target.toLocaleString('en-US')} (the target)`
              }
            >
              <span className="fw-fcell__value">The points above</span>
            </FieldRow>
            {[1, 2, 3].map((i) => (
              <FieldRow key={i} label={`Step ${i + 1}`} className="fw-goal-steps__step">
                <span className="fw-weight">
                  {kind === 'weighted' ? 'At %' : 'At'}
                  {num(
                    `step-${i}-at`,
                    kind === 'weighted' ? 'At %' : 'At',
                    steps[i - 1]?.at ?? '',
                    kind === 'weighted' ? 99 : Math.max(1, target - 1),
                  )}
                  Pays
                  {num(`step-${i}-amount`, 'Pays', steps[i - 1]?.amount ?? '', 10000)}
                </span>
              </FieldRow>
            ))}
          </>
        ) : null}
      </ul>
      {on ? (
        <p className="fw-group__foot">
          The highest step reached pays, not the sum. The top step pays as soon as it is reached; a
          lower step pays when the {period ?? 'goal'} {period ? 'closes' : 'ends'}, or as soon as
          nothing higher can be reached. Steps pay points only.
          {kind === 'misses' ? ' The lowest step sets the misses allowed.' : ''}
          {oneOff ? ' A goal in steps needs an end date.' : ''}
        </p>
      ) : null}
      {line ? (
        <p className="fw-rulesum" data-testid="steps-summary" aria-live="polite">
          {line}
        </p>
      ) : null}
    </section>
  );
}

/** [RWD-10][US-406] What the change would do, from every check-off; nothing is saved yet. */
function PreviewPanel({ preview }: { preview: GoalPreviewView }) {
  return (
    <section className="fw-goal-preview" aria-labelledby="goal-preview-heading" aria-live="polite">
      <h2 id="goal-preview-heading">Preview</h2>
      {preview.period ? <p className="fw-goal-preview__outcome">{preview.period}</p> : null}
      <p className="fw-goal-preview__outcome">{preview.outcome}</p>
      <div className="fw-goal-preview__table">
        <table>
          <thead>
            <tr>
              <th scope="col">Rule</th>
              {preview.before !== null ? <th scope="col">Now</th> : null}
              <th scope="col">{preview.before !== null ? 'After saving' : 'From what’s done'}</th>
            </tr>
          </thead>
          <tbody>
            {preview.rows.map((r, i) => (
              <tr key={i}>
                <th scope="row">{r.text}</th>
                {preview.before !== null ? <td>{r.before ?? 'New or changed'}</td> : null}
                <td>{r.after}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">The goal</th>
              {preview.before !== null ? <td>{preview.before}</td> : null}
              <td>{preview.after}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="fw-muted">Nothing is saved until you save.</p>
    </section>
  );
}

interface RuleRowProps {
  /** [RWD-19] The repeating goals it may count. */
  countable: CountableGoal[];
  /** [RWD-21] Who the goal is for and its dates, for the items Some items lists. */
  itemsFor: ItemsFor;
  row: Row;
  n: number;
  /** [RWD-18] Its weight when the goal pays in steps with two or more rules; null otherwise. */
  weight: number | null;
  /** [RWD-18] The misses allowed set by the steps' lowest; null when the steps don't set it. */
  missesByStep: number | null;
  only: boolean;
  locked: boolean;
  repeat: Repeat;
  tags: { id: string; name: string }[];
  items: GoalItem[];
  /** [NFR-16][D-128] Names and pictures for its summary line. */
  names: SummaryNames;
  /** [NFR-16][D-128] Open to its fields (on a goal with two or more rules), or its What counts open. */
  open: boolean;
  onOpen: (open: boolean) => void;
  /** [NFR-16][D-128] Its live summary: its days due this period, or the weeks it counts. */
  summary: string | null;
  onChange: (patch: Partial<Omit<Row, 'key'>>) => void;
  onRemove: () => void;
  /** [RWD-01-a] Its Counts sheet, held by RuleRow so a change of kind keeps it open (WP-142). */
  countsSheet?: HeldSheet;
}

/**
 * A rule of the goal. [NFR-16][D-128] On a goal with two or more rules each folds to one summary
 * line, "Rule 1 · weight" with its weight beside it (the WP-81 addendum), and opens to its fields on a
 * tap, and folds again with Done; any number may be open at once. A new rule and a rule with
 * something to fix are open. A folded rule sends every field as it stands, so saving is the same
 * folded or open. [RWD-01-a][D-167] Each rule is its own group (WP-135).
 */
function RuleRow(props: RuleRowProps) {
  const { row, n, weight, only, locked, names, open, onOpen, onChange } = props;
  // [RWD-01-a] Weeks won is drawn by CountedRule, the others by OpenRule: choosing it, or leaving
  // it, draws the rule again, so its Counts sheet is held here and stays open until Done or Cancel
  // as every other choice's does (WP-142; it closed by itself, and Cancel couldn't undo it).
  const [counts, setCounts] = useState<{ open: boolean; atOpen: string | string[] }>({
    open: false,
    atOpen: row.type,
  });
  const countsSheet: HeldSheet = {
    ...counts,
    set: (on, atOpen) => setCounts((s) => ({ open: on, atOpen: atOpen ?? s.atOpen })),
  };
  if (locked) {
    // A finished goal's rules stay as they are; they are sent back unchanged.
    return <RuleFields row={row} />;
  }
  const problem = ruleProblem({ ...row, weight }, weight !== null);
  if (!only && !open && !problem) {
    const parts = ruleSummaryParts(row, names);
    const name = (field: string) => `rule-${row.key}-${field}`;
    return (
      <section className="fw-group fw-goal-rule" data-folded="true">
        <h2 className="fw-group__title">
          <span>{weight !== null ? `Rule ${n} · weight` : `Rule ${n}`}</span>
        </h2>
        <RuleFields row={row} weight={weight === null} />
        <ul className="fw-group__list" role="list">
          <li className="fw-cell fw-fcell">
            <span className="fw-visually-hidden" id={name('counts')}>
              Counts
            </span>
            <button
              type="button"
              className="fw-ruleline fw-goal-rule__line fw-press"
              aria-expanded="false"
              aria-labelledby={`${name('counts')} ${name('line')}`}
              onClick={() => onOpen(true)}
            >
              <SummaryLine id={name('line')} parts={parts} />
            </button>
            {weight !== null ? (
              <WeightField name={name('weight')} n={n} weight={weight} onChange={onChange} />
            ) : (
              <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
            )}
          </li>
        </ul>
      </section>
    );
  }
  if (row.type === 'PERIODS_WON')
    return <CountedRule {...props} countsSheet={countsSheet} problem={problem} />;
  return <OpenRule {...props} countsSheet={countsSheet} problem={problem} />;
}

/** [NFR-16][D-128] A summary line's words, each item with its picture beside its name. */
function SummaryLine({ id, parts }: { id?: string; parts: readonly SummaryPart[] }) {
  return (
    <span id={id} className="fw-goal-rule__words" aria-label={partsText(parts)}>
      {parts.map((p, i) => {
        // A space between pieces, but none before a comma.
        const gap = i > 0 && !(typeof p === 'string' && p.startsWith(',')) ? ' ' : '';
        return typeof p === 'string' ? (
          <span key={i}>{`${gap}${p}`}</span>
        ) : (
          <span key={i}>
            {gap}
            <ItemName icon={p.icon} title={p.text} />
          </span>
        );
      })}
    </span>
  );
}

/** [NFR-16][D-128] An item's picture beside its name. */
function ItemName({ icon, title }: { icon?: string | null; title: string }) {
  return (
    <span className="fw-item-pic">
      {icon ? <Icon name={icon as IconName} size={20} /> : null}
      {title}
    </span>
  );
}

/** [RWD-18] A rule's weight, "60" with % beside it (the WP-81 addendum), at the row's end. */
function WeightField({
  name,
  n,
  weight,
  onChange,
}: {
  name: string;
  n: number;
  weight: number;
  onChange: (patch: Partial<GoalFormRule>) => void;
}) {
  return (
    <span className="fw-weight fw-goal-rule__weight">
      <input
        className="fw-input"
        name={name}
        type="number"
        inputMode="numeric"
        aria-label={`Weight of rule ${n}, in %`}
        min={1}
        max={100}
        required
        value={weight}
        onChange={(e) => onChange({ weight: Number(e.target.value) })}
      />
      %
    </span>
  );
}

/**
 * Every field of a rule as hidden fields: a finished goal's rules sent back unchanged, or a folded
 * rule's as it stands (its weight, shown beside the line, is sent by that field unless `weight`).
 */
function RuleFields({ row, weight = true }: { row: Row; weight?: boolean }) {
  const name = (field: string) => `rule-${row.key}-${field}`;
  return (
    <>
      <input type="hidden" name={name('type')} value={row.type} />
      <input type="hidden" name={name('target')} value={row.type === 'DAYS_DUE' ? 1 : row.target} />
      <ScopeFields row={row} />
      <input type="hidden" name={name('grace')} value={row.grace} />
      <input type="hidden" name={name('misses')} value={row.misses ?? 0} />
      <input
        type="hidden"
        name={name('ontime')}
        value={!row.onTime ? 'any' : row.onTime === 'due_time' ? 'due_time' : 'by'}
      />
      <input
        type="hidden"
        name={name('ontime-at')}
        value={row.onTime && row.onTime !== 'due_time' ? row.onTime : ''}
      />
      {weight ? <input type="hidden" name={name('weight')} value={row.weight ?? ''} /> : null}
      <input type="hidden" name={name('source')} value={row.source ?? ''} />
      <input type="hidden" name={name('row')} value={row.inARow ? 'row' : 'total'} />
    </>
  );
}

/** What a rule counts, as hidden fields. */
function ScopeFields({ row }: { row: Row }) {
  const name = (field: string) => `rule-${row.key}-${field}`;
  return (
    <>
      <input type="hidden" name={name('scope')} value={row.scope} />
      {row.tagIds.map((t) => (
        <input key={t} type="hidden" name={name('tag')} value={t} />
      ))}
      {row.itemIds.map((t) => (
        <input key={t} type="hidden" name={name('item')} value={t} />
      ))}
    </>
  );
}

/** Folds a rule back to its summary line, on a goal with two or more rules. */
function FoldButton({ n, onOpen }: { n: number; onOpen: (open: boolean) => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      icon="chevron-up"
      onClick={() => onOpen(false)}
      aria-label={`Done with rule ${n}`}
    >
      Done
    </Button>
  );
}

/** A rule group's heading: its name, and Remove when there are others. */
function RuleHead({
  n,
  only,
  weighted,
  onRemove,
}: {
  n: number;
  only: boolean;
  weighted: boolean;
  onRemove: () => void;
}) {
  return (
    <h2 className="fw-group__title">
      <span>{only ? 'Rule' : weighted ? `Rule ${n} · weight` : `Rule ${n}`}</span>
      {only ? null : (
        <span className="fw-group__aside">
          <button
            type="button"
            className="fw-pagebar__btn fw-press fw-goal-rule__remove"
            onClick={onRemove}
            aria-label={`Remove rule ${n}`}
          >
            Remove
          </button>
        </span>
      )}
    </h2>
  );
}

/** A choice of 0 to 3, as a row with its sheet. */
function CountPick({
  label,
  name,
  value,
  onChange,
}: {
  label: string;
  name: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <PickRow
      label={label}
      name={name}
      choices={[0, 1, 2, 3].map((g) => ({ value: String(g), label: String(g) }))}
      value={String(value)}
      onChange={(v) => onChange(Number(v))}
    />
  );
}

function OpenRule({
  row,
  n,
  weight,
  missesByStep,
  only,
  repeat,
  tags,
  items,
  itemsFor,
  names,
  open,
  onOpen,
  summary,
  onChange,
  onRemove,
  countable,
  problem,
  countsSheet,
}: RuleRowProps & { problem: string | null }) {
  const name = (field: string) => `rule-${row.key}-${field}`;
  const onChoice = !row.onTime ? 'any' : row.onTime === 'due_time' ? 'due_time' : 'by';
  const daysDue = row.type === 'DAYS_DUE';
  const toggle = (list: string[], id: string, on: boolean) =>
    on ? [...new Set([...list, id])] : list.filter((x) => x !== id);
  // [RWD-21][D-146] Repeats, Once still to do, and Still counted: what it counts, never dropped.
  const groups = itemGroups(items, itemsFor, [...new Set([...row.seen, ...row.itemIds])]);
  const itemCount = groups.repeats.length + groups.once.length + groups.kept.length;
  // [RWD-01-b] What counts opens a sheet from its row.
  const [scopeOpen, setScopeOpen] = useState(false);
  const [scopeAt, setScopeAt] = useState<Pick<Row, 'scope' | 'tagIds' | 'itemIds'>>(row);
  const [timeOpen, setTimeOpen] = useState(false);
  const [timeAt, setTimeAt] = useState(row.onTime ?? null);
  const itemChoice = ({ item, when, flags }: ItemChoice) => (
    <li key={item.id} className="fw-cell">
      <label className="fw-checkrow">
        <span className="fw-checkrow__box" aria-hidden="true">
          <Icon name="check" size={16} />
        </span>
        <input
          className="fw-visually-hidden"
          type="checkbox"
          name={name('item')}
          value={item.id}
          checked={row.itemIds.includes(item.id)}
          onChange={(e) =>
            onChange({
              itemIds: toggle(row.itemIds, item.id, e.target.checked),
              seen: toggle(row.seen, item.id, true),
            })
          }
        />
        <span className="fw-goal-items__text">
          <ItemName icon={item.icon} title={item.title} />
          {when ? <small className="fw-goal-items__when">{when}</small> : null}
          {flags?.map((f) => (
            <span key={f} className="fw-pill">
              {f}
            </span>
          ))}
        </span>
      </label>
    </li>
  );
  const onTimeWords =
    onChoice === 'any'
      ? 'Any time that day'
      : onChoice === 'due_time'
        ? 'By each chore’s due time'
        : `By ${timeWords(row.onTime ?? '18:00')}`;
  return (
    <section className="fw-group fw-goal-rule" aria-label={only ? 'Rule' : `Rule ${n}`}>
      <RuleHead n={n} only={only} weighted={weight !== null} onRemove={onRemove} />
      <ul className="fw-group__list" role="list">
        <PickRow
          label="Counts"
          held={countsSheet}
          name={name('type')}
          choices={RULE_TYPES.filter(
            (t) =>
              (t !== 'DAYS_DUE' || repeat !== 'none') &&
              (t !== 'PERIODS_WON' || countable.length > 0),
          ).map((t) => ({ value: t, label: RULE_WORDS[t].label }))}
          value={row.type}
          onChange={(v) => onChange({ type: v as RuleType })}
        />
        {daysDue ? (
          <>
            {/* [RWD-16] Its target is each period's days due: the database stores 1. */}
            <input type="hidden" name={name('target')} value={1} />
            {missesByStep !== null ? (
              <li className="fw-cell fw-fcell fw-fcell--read">
                <span className="fw-fcell__label">
                  Misses allowed each {repeat === 'none' ? 'period' : periodWord(repeat)}
                </span>
                <input type="hidden" name={name('misses')} value={missesByStep} />
                <span className="fw-fcell__value" aria-readonly="true">
                  {missesByStep} (set by the steps)
                </span>
              </li>
            ) : (
              <CountPick
                label={`Misses allowed each ${repeat === 'none' ? 'period' : periodWord(repeat)}`}
                name={name('misses')}
                value={row.misses ?? 0}
                onChange={(m) => onChange({ misses: m })}
              />
            )}
          </>
        ) : (
          <FieldRow label="Target" htmlFor={name('target')}>
            <input
              id={name('target')}
              className="fw-input fw-input--end"
              name={name('target')}
              type="number"
              inputMode="numeric"
              min={1}
              max={100000}
              required
              value={row.target}
              onChange={(e) => onChange({ target: Number(e.target.value) })}
            />
          </FieldRow>
        )}
        {weight !== null ? (
          <FieldRow label="Weight">
            <WeightField name={name('weight')} n={n} weight={weight} onChange={onChange} />
          </FieldRow>
        ) : null}
        {row.type === 'STREAK' ? (
          <CountPick
            label="Misses forgiven a week"
            name={name('grace')}
            value={row.grace}
            onChange={(g) => onChange({ grace: g })}
          />
        ) : null}
        <li className="fw-cell fw-pickrow">
          <button
            type="button"
            className="fw-fcell fw-press"
            aria-haspopup="dialog"
            aria-expanded={scopeOpen}
            onClick={() => {
              setScopeAt({ scope: row.scope, tagIds: row.tagIds, itemIds: row.itemIds });
              setScopeOpen(true);
            }}
          >
            <span className="fw-fcell__label" id={name('what')}>
              What counts
            </span>
            <span className="fw-fcell__value fw-fcell__value--on">
              <SummaryLine id={name('what-line')} parts={scopeParts(row, names)} />
            </span>
            <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
          </button>
          <Sheet
            open={scopeOpen}
            onClose={() => {
              onChange(scopeAt);
              setScopeOpen(false);
            }}
            title="What counts"
            action={{ label: 'Done', onAction: () => setScopeOpen(false) }}
          >
            <FormGroup label="What counts">
              <li className="fw-cell fw-fcell">
                <fieldset className="fw-segmented">
                  <legend className="fw-visually-hidden">What counts</legend>
                  {(['all', 'tags', 'items'] as const).map((sc) => (
                    <label key={sc} className="fw-segmented__opt fw-press">
                      <input
                        className="fw-visually-hidden"
                        type="radio"
                        name={name('scope')}
                        value={sc}
                        checked={row.scope === sc}
                        onChange={() => onChange({ scope: sc })}
                        disabled={
                          (sc === 'tags' && tags.length === 0) ||
                          (sc === 'items' && itemCount === 0)
                        }
                      />
                      <span>{SCOPE_WORDS[sc]}</span>
                    </label>
                  ))}
                </fieldset>
              </li>
            </FormGroup>
            {row.scope === 'tags' ? (
              <FormGroup title="Tags" label={`Tags for rule ${n}`}>
                {tags.map((t) => (
                  <li key={t.id} className="fw-cell">
                    <label className="fw-checkrow">
                      <span className="fw-checkrow__box" aria-hidden="true">
                        <Icon name="check" size={16} />
                      </span>
                      <input
                        className="fw-visually-hidden"
                        type="checkbox"
                        name={name('tag')}
                        value={t.id}
                        checked={row.tagIds.includes(t.id)}
                        onChange={(e) =>
                          onChange({ tagIds: toggle(row.tagIds, t.id, e.target.checked) })
                        }
                      />
                      <span>{t.name}</span>
                    </label>
                  </li>
                ))}
              </FormGroup>
            ) : null}
            {row.scope === 'items' ? (
              <section className="fw-group fw-goal-items" aria-label={`Items for rule ${n}`}>
                <ul className="fw-group__list" role="list">
                  {groups.repeats.length > 0 ? (
                    <>
                      <li className="fw-cell">
                        <p className="fw-checkhead fw-goal-items__head">Repeats</p>
                      </li>
                      {groups.repeats.map(itemChoice)}
                    </>
                  ) : null}
                  {groups.once.length > 0 ? (
                    <>
                      <li className="fw-cell">
                        <p className="fw-checkhead fw-goal-items__head">Once, still to do</p>
                      </li>
                      {groups.once.map(itemChoice)}
                    </>
                  ) : null}
                  {groups.kept.length > 0 ? (
                    <>
                      <li className="fw-cell">
                        <p className="fw-checkhead fw-goal-items__head">Still counted</p>
                        <p className="fw-group__foot">
                          Ticked before, but not listed now. Each still counts until you untick it.
                        </p>
                      </li>
                      {groups.kept.map(itemChoice)}
                    </>
                  ) : null}
                  {itemCount === 0 ? (
                    <li className="fw-cell">
                      <p className="fw-cell__hit fw-muted">
                        Nothing that repeats or is still to do is for them.
                      </p>
                    </li>
                  ) : null}
                </ul>
              </section>
            ) : null}
          </Sheet>
        </li>
        {/* [RWD-17][D-124] When a tick counts, as a row and its sheet. */}
        <li className="fw-cell fw-pickrow fw-goal-ontime">
          <button
            type="button"
            className="fw-fcell fw-press"
            aria-haspopup="dialog"
            aria-expanded={timeOpen}
            onClick={() => {
              setTimeAt(row.onTime ?? null);
              setTimeOpen(true);
            }}
          >
            <span className="fw-fcell__label">Counts only when done</span>
            <span className="fw-fcell__value">{onTimeWords}</span>
            <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
          </button>
          <Sheet
            open={timeOpen}
            onClose={() => {
              onChange({ onTime: timeAt });
              setTimeOpen(false);
            }}
            title="Counts only when done"
            action={{ label: 'Done', onAction: () => setTimeOpen(false) }}
          >
            <FormGroup
              label="Counts only when done"
              foot={
                onChoice !== 'any'
                  ? `A tick after ${onChoice === 'due_time' ? 'its due time' : 'the time'} still completes the chore and earns its points; it doesn’t count here. A board offline keeps the tick’s own time; a parent’s ordinary tick after the time doesn’t count either, but Mark done on time does.${onChoice === 'due_time' ? ' A chore without a due time counts any time that day.' : ''}`
                  : undefined
              }
            >
              <CheckRows
                name={name('ontime')}
                choices={[
                  { value: 'any', label: 'Any time that day' },
                  { value: 'due_time', label: 'By each chore’s due time' },
                  { value: 'by', label: 'By a time' },
                ]}
                value={onChoice}
                onChange={(v) =>
                  onChange({
                    onTime: v === 'any' ? null : v === 'due_time' ? 'due_time' : '18:00',
                  })
                }
              />
              {onChoice === 'by' ? (
                <FieldRow label="Time">
                  <DatePick
                    type="time"
                    className="fw-pick--clock"
                    name={name('ontime-at')}
                    label="Time"
                    initial={row.onTime ?? '18:00'}
                    value={row.onTime ?? '18:00'}
                    onValue={(t) => onChange({ onTime: t || '18:00' })}
                  />
                </FieldRow>
              ) : null}
            </FormGroup>
          </Sheet>
        </li>
      </ul>
      {daysDue ? (
        <p className="fw-group__foot">
          A day counts when everything it counts that is due that day is done. Each{' '}
          {repeat === 'none' ? 'period' : periodWord(repeat)} needs every day it’s due, less the
          misses allowed: a short week needs only its days.
        </p>
      ) : null}
      {problem ? (
        <p className="fw-group__foot fw-goal-rule__problem" role="status">
          {problem}
        </p>
      ) : null}
      {summary ? (
        <p className="fw-rulesum" data-testid={`rule-${n}-summary`} aria-live="polite">
          {summary}
        </p>
      ) : null}
      {(only && open && !problem) || (!only && !problem) ? (
        <div className="fw-actions">
          <FoldButton n={n} onOpen={onOpen} />
        </div>
      ) : null}
    </section>
  );
}

/**
 * [RWD-19] Weeks won of a repeating goal (the approved mockup and addendum): the target, which goal
 * (this person's repeating goals, or the family's), and in total or in a row. It counts no items of
 * its own, and only the weeks that start on or after this goal's start date (D-126).
 */
function CountedRule({
  row,
  n,
  only,
  countable,
  onOpen,
  summary,
  onChange,
  onRemove,
  countsSheet,
}: RuleRowProps & { problem: string | null }) {
  const name = (field: string) => `rule-${row.key}-${field}`;
  const source = countable.find((c) => c.id === row.source) ?? countable[0];
  const unit = source ? periodWord(source.repeat, 2) : 'weeks';
  return (
    <section className="fw-group fw-goal-rule" aria-label={only ? 'Rule' : `Rule ${n}`}>
      <RuleHead n={n} only={only} weighted={false} onRemove={onRemove} />
      <ul className="fw-group__list" role="list">
        <PickRow
          label="Counts"
          held={countsSheet}
          name={name('type')}
          choices={RULE_TYPES.filter((t) => t !== 'DAYS_DUE').map((t) => ({
            value: t,
            label: RULE_WORDS[t].label,
          }))}
          value={row.type}
          onChange={(v) => onChange({ type: v as RuleType })}
        />
        <FieldRow label="Target" htmlFor={name('target')}>
          <input
            id={name('target')}
            className="fw-input fw-input--end"
            name={name('target')}
            type="number"
            inputMode="numeric"
            min={1}
            max={100000}
            required
            value={row.target}
            onChange={(e) => onChange({ target: Number(e.target.value) })}
          />
        </FieldRow>
        <PickRow
          label="Which goal"
          name={name('source')}
          choices={countable.map((c) => ({
            value: c.id,
            label: c.title,
            hint: REPEAT_WORDS[c.repeat],
          }))}
          value={source?.id ?? ''}
          onChange={(v) => onChange({ source: v as string })}
        />
        <FieldRow>
          <Segmented
            label="How"
            name={name('row')}
            options={[
              { value: 'total', label: 'In total' },
              { value: 'row', label: 'In a row' },
            ]}
            value={row.inARow ? 'row' : 'total'}
            onChange={(v) => onChange({ inARow: v === 'row' })}
          />
        </FieldRow>
      </ul>
      <p className="fw-group__foot">
        A {source ? periodWord(source.repeat) : 'week'} with nothing due neither counts nor breaks
        the run; a missed one breaks it. Only {unit} that start on or after this goal’s start date
        count.
      </p>
      {summary ? (
        <p className="fw-rulesum" data-testid={`rule-${n}-summary`} aria-live="polite">
          {summary}
        </p>
      ) : null}
      {only ? null : (
        <div className="fw-actions">
          <FoldButton n={n} onOpen={onOpen} />
        </div>
      )}
    </section>
  );
}
