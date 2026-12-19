'use client';

import { Banner, DatePick, Icon, Segmented } from '@familywise/ui';
import { useState } from 'react';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import { amountInput, penaltyAmount, type PenaltyReason } from '@/lib/penalties';
import {
  goalChoiceLabel,
  type PaybackGoal,
  paybackChoices,
  periodNoun,
  unitAmount,
} from '@/lib/paybacks';
import {
  MAX_RULE_NAME,
  type PenaltyRule,
  type RuleChore,
  type RuleScope,
} from '@/lib/penalty-rules';
import { saveRule } from '../../../penalties/actions';
import type { PenaltyPerson } from '../../../penalties/give-form';
import { Faces, FieldRow, FormGroup, PickRow } from '../../../form-parts';

export const RULE_FORM = 'penalty-rule';

export type RulePerson = PenaltyPerson;

const SCOPES: { scope: RuleScope; label: string }[] = [
  { scope: 'items', label: 'Chosen items' },
  { scope: 'tag', label: 'A tag' },
  { scope: 'all', label: 'All their items' },
];

/**
 * [PTS-10][US-1112] The penalty rule form (WP-121, the approved mockup): its name, a reason from the
 * household's list (which sets points or money), who it is for, what counts as a miss (chosen items, a
 * tag, or all their items), its start and end dates, what each miss adds and the most it can have on a
 * person. A new rule starts today or later. [PTS-11] Its "Paid back by" card (WP-122): a goal of its
 * people or the family, and what each win pays back, never more than is owed; paying back, or paused
 * while nothing is owed. The form holds both cards, with Save under them (the approved mockup).
 */
export function RuleForm({
  rule,
  reasons,
  people,
  chores,
  tags,
  today,
  on,
  stopped = false,
  goals = [],
}: {
  rule: PenaltyRule | null;
  reasons: PenaltyReason[];
  people: RulePerson[];
  chores: RuleChore[];
  tags: { id: string; name: string }[];
  today: string;
  on: boolean;
  /** A stopped rule: the page's banner says why it can't be saved, so the form says nothing more. */
  stopped?: boolean;
  /** [PTS-11] The goals a rule can be paid back by (WP-122). */
  goals?: PaybackGoal[];
}) {
  const [state, onSubmit] = useFormAction(saveRule, {} as FormState);
  const [reasonId, setReasonId] = useState(rule?.reasonId ?? reasons[0]?.id ?? '');
  const reason = reasons.find((r) => r.id === reasonId) ?? null;
  const unit = reason?.unit ?? rule?.unit ?? 'money';
  const [name, setName] = useState(rule?.name ?? '');
  const [named, setNamed] = useState(Boolean(rule));
  const [who, setWho] = useState<string[]>(rule?.memberIds ?? []);
  const [scope, setScope] = useState<RuleScope>(rule?.scope ?? 'items');
  const [picked, setPicked] = useState<string[]>(rule?.chores.map((c) => c.id) ?? []);
  const [tag, setTag] = useState(rule?.tagId ?? '');
  const [start, setStart] = useState(rule?.startDate ?? today);
  const [end, setEnd] = useState(rule?.endDate ?? '');
  const [amount, setAmount] = useState(
    rule
      ? amountInput(rule.unit, rule.amount)
      : reason
        ? amountInput(reason.unit, reason.amount)
        : '',
  );
  const [max, setMax] = useState(rule ? amountInput(rule.unit, rule.max) : '');
  const [goalId, setGoalId] = useState(rule?.payback?.goalId ?? '');
  const [back, setBack] = useState(
    rule?.payback ? amountInput(rule.unit, rule.payback.amount) : '',
  );
  // A rule's own goal stays listed, even once it no longer could be chosen.
  const own: PaybackGoal[] =
    rule?.payback && !goals.some((g) => g.id === rule.payback!.goalId)
      ? [
          {
            id: rule.payback.goalId,
            title: rule.payback.goal,
            memberId: null,
            repeat: rule.payback.repeat,
          },
        ]
      : [];
  const goalList = [...paybackChoices(goals, who), ...own];
  const goal = goalList.find((g) => g.id === goalId) ?? null;
  // The items listed: those of the people chosen (or every chore while nobody is), and any linked.
  const listed = chores.filter(
    (c) => picked.includes(c.id) || who.length === 0 || c.assignees.some((a) => who.includes(a)),
  );
  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  const chooseReason = (id: string) => {
    setReasonId(id);
    const r = reasons.find((x) => x.id === id);
    if (!r) return;
    if (!named) setName(r.name);
    setAmount(amountInput(r.unit, r.amount));
  };
  const each = Number.isFinite(Number(amount)) && amount ? amount : '1';
  const money = unit === 'money';

  const personName = (id: string) => people.find((p) => p.id === id)?.displayName ?? 'Someone';
  const saved = rule?.payback && rule.payback.goalId === goalId ? rule.payback : null;
  const backWord = (n: number) => unitAmount(unit, n);

  const unitWord = money ? 'Money' : 'Points';
  return (
    <form
      id={RULE_FORM}
      onSubmit={onSubmit}
      className="fw-form fw-groupform fw-rule"
      aria-label="Penalty rule"
    >
      {rule ? <input type="hidden" name="ruleId" value={rule.id} /> : null}
      <FormGroup title="Name" foot="What the board and a child’s page call it.">
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="name"
            aria-label="Name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNamed(true);
            }}
            maxLength={MAX_RULE_NAME}
            required
            autoComplete="off"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup>
        <PickRow
          label="Reason"
          name="reasonId"
          value={reasonId}
          onChange={(v) => chooseReason(v as string)}
          choices={reasons.map((r) => ({
            value: r.id,
            label: r.name,
            hint: penaltyAmount(r.unit, r.amount),
          }))}
          rowLabel={(() => {
            const r = reasons.find((x) => x.id === reasonId);
            return r ? `${r.name} · ${penaltyAmount(r.unit, r.amount)}` : undefined;
          })()}
        />
      </FormGroup>
      <FormGroup
        title="For"
        foot={
          people.length === 0 ? 'Nobody earns rewards yet, so nobody can have a rule.' : undefined
        }
      >
        <Faces name="memberId" legend="For" people={people} value={who} onChange={setWho} />
      </FormGroup>
      <FormGroup
        title="Counts a miss of"
        foot={scope === 'all' ? 'Every chore of theirs counts. A task is never missed.' : undefined}
      >
        <li className="fw-cell fw-fcell fw-fcell--seg">
          <Segmented
            label="Counts a miss of"
            name="scope"
            options={SCOPES.map((x) => ({ value: x.scope, label: x.label }))}
            value={scope}
            onChange={(v) => setScope(v as RuleScope)}
          />
        </li>
        {scope === 'items' ? (
          listed.length === 0 ? (
            <li className="fw-cell fw-fcell">
              <span className="fw-fcell__value">No chores for them yet.</span>
            </li>
          ) : (
            listed.map((c) => (
              <li key={c.id} className="fw-cell">
                <label className="fw-checkrow">
                  <input
                    className="fw-visually-hidden"
                    type="checkbox"
                    name="choreId"
                    value={c.id}
                    checked={picked.includes(c.id)}
                    onChange={() => setPicked((x) => toggle(x, c.id))}
                  />
                  <span>
                    {c.title}
                    {c.schoolDays ? <small>school days</small> : null}
                  </span>
                  {/* [D-168] A tick at the row's end, as Give a penalty's reasons have it. */}
                  <Icon name="check" size={22} className="fw-checkrow__mark" />
                </label>
              </li>
            ))
          )
        ) : scope === 'tag' ? (
          <PickRow
            label="Tag"
            name="tagId"
            value={tag}
            onChange={(v) => setTag(v as string)}
            choices={tags.map((t) => ({ value: t.id, label: t.name }))}
            rowLabel={tags.find((t) => t.id === tag)?.name ?? 'Choose a tag'}
          />
        ) : null}
      </FormGroup>
      <FormGroup title="When">
        <FieldRow label="Starts">
          <DatePick
            type="date"
            name="startDate"
            label="Starts"
            required
            min={rule && rule.startDate < today ? rule.startDate : today}
            initial={rule?.startDate ?? today}
            value={start}
            onValue={setStart}
            className="fw-pick--row"
          />
        </FieldRow>
        <FieldRow label="Ends">
          <DatePick
            type="date"
            name="endDate"
            label="Ends"
            required
            min={start}
            initial={rule?.endDate ?? ''}
            value={end}
            onValue={setEnd}
            className="fw-pick--row"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup
        title="Amount"
        foot={
          <>
            {unitWord}, from the reason. A skipped or covered day, a day off or a no-school day adds
            nothing. Mark done on time on a missed day takes its{' '}
            {money ? `$${each}` : `${each} ${each === '1' ? 'point' : 'points'}`} back. After the
            end date nothing is added; what’s owed stays until it’s paid or paid back.
          </>
        }
      >
        <FieldRow label="Each miss adds" htmlFor="rule-amount">
          {money ? (
            <span className="fw-unit" aria-hidden>
              $
            </span>
          ) : null}
          <input
            id="rule-amount"
            className="fw-input fw-input--end"
            name="amount"
            inputMode={money ? 'decimal' : 'numeric'}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            autoComplete="off"
          />
          {money ? null : <span className="fw-unit">points</span>}
        </FieldRow>
        <FieldRow label="Max owed" htmlFor="rule-max">
          {money ? (
            <span className="fw-unit" aria-hidden>
              $
            </span>
          ) : null}
          <input
            id="rule-max"
            className="fw-input fw-input--end"
            name="max"
            inputMode={money ? 'decimal' : 'numeric'}
            value={max}
            onChange={(e) => setMax(e.target.value)}
            required
            autoComplete="off"
          />
          {money ? null : <span className="fw-unit">points</span>}
        </FieldRow>
      </FormGroup>
      {/* [PTS-11][US-1113] Paid back by a goal (WP-122, the approved mockup). */}
      <FormGroup
        title="Paid back by"
        foot={
          goal
            ? 'Never more than is owed. The goal keeps its own prize; only the payback pauses.'
            : 'A goal of the people it’s for, or a family goal. A goal’s prize can be a reward from the shop.'
        }
      >
        <PickRow
          label="Goal or reward"
          name="paybackGoalId"
          value={goalId}
          onChange={(v) => setGoalId(v as string)}
          choices={[
            { value: '', label: 'Not paid back' },
            ...goalList.map((g) => ({ value: g.id, label: goalChoiceLabel(g) })),
          ]}
        />
        {goal ? (
          <FieldRow label="Each win pays back" htmlFor="rule-back">
            {money ? (
              <span className="fw-unit" aria-hidden>
                $
              </span>
            ) : null}
            <input
              id="rule-back"
              className="fw-input fw-input--end"
              name="paybackAmount"
              inputMode={money ? 'decimal' : 'numeric'}
              value={back}
              onChange={(e) => setBack(e.target.value)}
              required
              autoComplete="off"
            />
            {money ? null : <span className="fw-unit">points</span>}
          </FieldRow>
        ) : null}
      </FormGroup>
      {goal ? (
        saved ? (
          (rule?.memberIds ?? []).map((id) => {
            const owed = rule?.held[id] ?? 0;
            return owed > 0 ? (
              <p key={id} className="fw-rule__state fw-callout" data-member={id}>
                <strong>Paying back.</strong> {personName(id)} owes {backWord(owed)}; the next{' '}
                {periodNoun(saved.repeat) ? `${periodNoun(saved.repeat)} won` : 'win'} pays back{' '}
                {backWord(Math.min(saved.amount, owed))}.
              </p>
            ) : (
              <p key={id} className="fw-rule__state fw-callout" data-member={id} data-paused="true">
                <strong>{personName(id)} owes nothing:</strong> payback paused, “Nothing owed”. It
                starts again on the next miss.
              </p>
            );
          })
        ) : (
          <p className="fw-rule__state fw-callout" data-paused="true">
            <strong>When nothing is owed:</strong> payback paused, “Nothing owed”. It starts again
            on the next miss.
          </p>
        )
      ) : null}
      {!on && !stopped ? (
        <Banner kind="notice">Penalties are off. Turn them on to save a rule.</Banner>
      ) : null}
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
    </form>
  );
}
