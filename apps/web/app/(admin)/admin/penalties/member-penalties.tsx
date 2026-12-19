import { Banner, Icon } from '@familywise/ui';
import { type PenaltyPaybackRow, paybackLead } from '@/lib/paybacks';
import {
  money,
  owedTotal,
  type Penalty,
  type PenaltyPayment,
  type PenaltyReason,
  penaltyHistory,
} from '@/lib/penalties';
import {
  missedDays,
  type PenaltyRule,
  perMiss,
  ruleAmount,
  ruleOwing,
  monthDay,
} from '@/lib/penalty-rules';
import { ledgerDay } from '@/lib/points';
import { takeBackPenalty } from './actions';
import { ItemMenu } from '../groceries/sheets';
import { PointsActions } from '../members/points-sheet';
import { ActRow, Amount } from '../rewards/rows';
import type { PenaltyPerson } from './give-form';
import { RecordPaid } from './paid-form';

/** What a penalty change just did, from the address (?penalty=). */
export const PENALTY_NOTICES: Record<string, { kind: 'info' | 'notice'; text: string }> = {
  given: { kind: 'info', text: 'Penalty given. It shows on the board with its reason.' },
  paid: { kind: 'info', text: 'Payment recorded.' },
  back: { kind: 'info', text: 'Penalty taken back. The board no longer shows it.' },
  failed: { kind: 'notice', text: 'Nothing was changed. Try again in a moment.' },
};

/**
 * [PTS-09][US-1111] A member's Penalties (WP-120's mockup; WP-136's redesign, D-168 (9)): what they
 * owe, large; Give a penalty (Home's sheet, the person fixed); each money penalty and each rule's
 * misses still owed, with Record paid in a sheet; and the history newest first, Take back under ⋯
 * saying what it does first (D-156 (3), D-168 (3)). A sheet on a phone, the right-hand column on a
 * laptop: the page draws the row or the column around it.
 */
/**
 * [PTS-09][D-168 (9)] What Take back does, in the entry's own terms: "Gives Maya the 10 points
 * back", or for money "Maya owes nothing on it".
 */
function takeBackWords(amount: string, name: string): string {
  const pts = /^−(\d[\d,]*) pts?$/.exec(amount);
  if (pts) return `Gives ${name} the ${pts[1]} ${pts[1] === '1' ? 'point' : 'points'} back`;
  return `${name} owes nothing on it`;
}

export function MemberPenalties({
  person,
  on,
  canGive,
  penalties,
  payments,
  reasons,
  requestId,
  adminName,
  timezone,
  today,
  notice,
  rules = [],
  paybacks = [],
  giveOpen = false,
  where = 'laptop',
}: {
  /** Drawn twice on a member's page (a sheet on a phone, the column on a laptop): each copy's form ids. */
  where?: 'phone' | 'laptop';
  person: PenaltyPerson;
  /** Penalties are on for the household. */
  on: boolean;
  /** They earn rewards and aren't archived. */
  canGive: boolean;
  penalties: Penalty[];
  payments: PenaltyPayment[];
  reasons: PenaltyReason[];
  requestId: string;
  adminName: (userId: string) => string;
  timezone: string;
  today: string;
  notice: string | null;
  /** [PTS-10] The household's penalty rules, for what a rule's misses say (WP-121). */
  rules?: PenaltyRule[];
  /** [PTS-11] What goals paid back on their rules, for the history (WP-122). */
  paybacks?: PenaltyPaybackRow[];
  /** Give a penalty's sheet open at first (the dev page's). */
  giveOpen?: boolean;
}) {
  const owed = owedTotal(penalties);
  // One-time penalties still owed; a rule's misses are one line each (WP-121, the approved mockup).
  const owing = penalties.filter((p) => p.owed > 0 && !p.ruleId).reverse();
  const byRule = ruleOwing(
    penalties.map((p) => ({
      ruleId: p.ruleId ?? null,
      reason: p.reason,
      owed: p.owed,
      missedOn: p.missedOn ?? null,
      givenAt: p.givenAt,
    })),
  );
  const history = penaltyHistory(penalties, payments, paybacks);
  const back = `/admin/members/${person.id}`;
  const shown = notice ? PENALTY_NOTICES[notice] : null;
  const name = person.displayName;
  return (
    <div className="fw-penalties" data-owed={owed}>
      {shown ? <Banner kind={shown.kind}>{shown.text}</Banner> : null}
      <div className="fw-owes">
        <p className="fw-penalty__owes" data-owed={owed}>
          {owed > 0 ? `${name} owes ${money(owed)}` : `${name} owes nothing`}
        </p>
        <p className="fw-owes__line">
          Money is paid outside FamilyWise. Record it here when it’s paid.
        </p>
      </div>
      {canGive && on ? (
        <PointsActions
          key={requestId}
          person={person}
          change={null}
          give={{ reasons, requestId, back }}
          open={giveOpen ? 'give' : null}
          where={where}
        />
      ) : !on ? (
        <p className="fw-sheetline">
          Penalties are off. Turn them on in{' '}
          <a href="/admin/settings/penalties">Settings, Penalties</a>.
        </p>
      ) : null}
      {owing.length > 0 || byRule.length > 0 ? (
        <section className="fw-group" aria-labelledby={`owed-${person.id}`}>
          <h2 className="fw-group__title" id={`owed-${person.id}`}>
            <span>Owed · {money(owed)}</span>
          </h2>
          <ul className="fw-group__list" role="list" aria-label={`What ${name} owes`}>
            {owing.map((p) => (
              <li key={p.id} className="fw-rowbtn fw-penalty__owing">
                <span className="fw-rowbtn__top">
                  <strong>{p.reason}</strong>
                  <Amount label={money(p.owed)} negative />
                </span>
                <span className="fw-rowbtn__line">
                  Given {ledgerDay(p.givenAt, timezone, today)}
                  {p.givenBy ? ` by ${adminName(p.givenBy)}` : ''}
                  {p.owed < p.amount
                    ? ` · ${money(p.amount - p.owed)} of ${money(p.amount)} paid`
                    : ''}
                </span>
                <RecordPaid
                  penaltyId={p.id}
                  memberId={person.id}
                  reason={p.reason}
                  who={name}
                  owed={p.owed}
                  requestId={`${requestId.slice(0, 24)}${p.id.slice(24)}`}
                  back={back}
                  where={where}
                />
              </li>
            ))}
            {/* [PTS-10] A rule's misses still owed: what it adds, its max and dates, the days missed. */}
            {byRule.map((g) => {
              const rule = rules.find((r) => r.id === g.ruleId);
              return (
                <li key={g.ruleId} className="fw-rowbtn fw-penalty__owing" data-rule={g.ruleId}>
                  <span className="fw-rowbtn__top">
                    <strong>{g.name}</strong>
                    <Amount label={money(g.owed)} negative />
                  </span>
                  <span className="fw-rowbtn__line">
                    {rule
                      ? `${perMiss(rule)} · max ${ruleAmount(rule.unit, rule.max)} · ${monthDay(rule.startDate)} to ${monthDay(rule.endDate)} · `
                      : ''}
                    missed {missedDays(g.missed, today)}
                  </span>
                  {/* [PTS-11] Paid back by a goal (WP-122, the approved mockup). */}
                  {rule?.payback ? (
                    <span className="fw-penalty__payback" data-payback={rule.payback.goalId}>
                      <Icon name="undo" size={18} />
                      <span>
                        {paybackLead(rule.unit, rule.payback)} <strong>{rule.payback.goal}</strong>
                      </span>
                    </span>
                  ) : null}
                  <RecordPaid
                    ruleId={g.ruleId}
                    memberId={person.id}
                    reason={g.name}
                    who={name}
                    owed={g.owed}
                    requestId={`${requestId.slice(0, 24)}${g.ruleId.slice(24)}`}
                    back={back}
                    where={where}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      {history.length > 0 ? (
        <section className="fw-group" aria-labelledby={`penalty-history-${person.id}`}>
          <h2 className="fw-group__title" id={`penalty-history-${person.id}`}>
            <span>History</span>
          </h2>
          <ul className="fw-group__list" role="list" aria-label={`${name}’s penalties`}>
            {history.map((e) => {
              const day = e.day
                ? ledgerDay(`${e.day}T12:00:00Z`, 'UTC', today)
                : ledgerDay(e.at, timezone, today);
              return (
                <li key={e.key} className="fw-cell fw-penalty__hrow">
                  <div className="fw-cell__hit">
                    <span className="fw-cell__text">
                      <span className="fw-cell__title">{e.what}</span>
                      <span className="fw-cell__sub">
                        {day} · {e.tag}
                        {e.by ? ` by ${adminName(e.by)}` : null}
                      </span>
                    </span>
                    <span className="fw-cell__end">
                      <Amount
                        label={e.amount}
                        negative={
                          e.amount.startsWith('−') ||
                          (e.amount.includes('owed') && e.amount.startsWith('+'))
                        }
                      />
                      {e.takeBack ? (
                        <ItemMenu title={e.what} label={`More for ${e.what}, ${day}`}>
                          <p className="fw-sheetline fw-menuline">
                            <strong>
                              {day} · {e.tag}
                              {e.by ? ` by ${adminName(e.by)}` : ''} ·{' '}
                              {e.amount.replace(/ pts$/, ' points').replace(/ pt$/, ' point')}
                            </strong>
                          </p>
                          <form action={takeBackPenalty} className="fw-group">
                            <input type="hidden" name="penaltyId" value={e.takeBack} />
                            <input type="hidden" name="back" value={back} />
                            <ul className="fw-group__list" role="list">
                              <ActRow
                                icon={<Icon name="undo" size={20} />}
                                title="Take back"
                                sub={`${takeBackWords(e.amount, name)}; the board stops showing it. Nothing is deleted.`}
                                label={`Take back ${e.what}, ${day}`}
                                danger
                              />
                            </ul>
                          </form>
                        </ItemMenu>
                      ) : null}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="fw-group__foot">
            Nothing here is edited or deleted. Take back adds an entry that gives the points back,
            or owes nothing; the board stops showing it.
          </p>
        </section>
      ) : null}
    </div>
  );
}
