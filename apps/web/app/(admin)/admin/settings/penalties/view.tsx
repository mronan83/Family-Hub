import { Banner, Icon } from '@familywise/ui';
import Link from 'next/link';
import { penaltyAmount, type PenaltyReason } from '@/lib/penalties';
import { PAUSED } from '@/lib/paybacks';
import { type PenaltyRule, ruleLine, ruleStatus, stoppedWords } from '@/lib/penalty-rules';
import { AdminHeader } from '../../header';
import type { NavWho } from '../../nav';
import { removeReason, setPenaltiesOn } from '../../penalties/actions';
import { ItemMenu, RouteSheet } from '../../groceries/sheets';
import { ActRow } from '../../rewards/rows';
import { AddReasonForm, REASON_FORM } from './reason-form';

export const PENALTY_SETTINGS_NOTICES: Record<string, { kind: 'info' | 'notice'; text: string }> = {
  on: { kind: 'info', text: 'Penalties are on. Give one from Home or a child’s page.' },
  off: { kind: 'info', text: 'Penalties are off. The history stays.' },
  added: { kind: 'info', text: 'Reason added.' },
  removed: { kind: 'info', text: 'Reason removed. Penalties given with it keep it.' },
  'rule-added': {
    kind: 'info',
    text: 'Rule added. Each miss adds to what’s owed when the day closes.',
  },
  'rule-saved': { kind: 'info', text: 'Rule saved. It counts from the next day close.' },
  'rule-stopped': {
    kind: 'info',
    text: 'Rule stopped. It adds nothing more; what it added stays until it’s paid or taken back.',
  },
  'rule-removed': { kind: 'info', text: 'Rule removed.' },
  'rule-used': {
    kind: 'notice',
    text: 'That rule has added misses, so it can’t be removed. Stop it instead.',
  },
  failed: { kind: 'notice', text: 'That didn’t save. Try again in a moment.' },
};

/**
 * [PTS-09][US-1111] Settings, Penalties (WP-120, the approved mockup): the household's on/off (off for
 * a new family) and its penalty reasons, each with its amount in points or money, added and removed.
 * [PTS-10][US-1112] And its penalty rules (WP-121): each with who, what counts, the amount per miss,
 * the max and the dates, and what it has on each person. [D-168 (11)] On the redesign (WP-136): the
 * switch, the reasons and the rules as groups; + on a group's heading adds (Add a reason is a sheet);
 * a reason's ⋯ holds Remove; on a laptop the rules sit beside the reasons.
 */
export function PenaltySettingsView({
  on,
  reasons,
  notice,
  waiting,
  who,
  rules = [],
  names = {},
  timezone = 'UTC',
  addReason = false,
  base = '/admin/settings/penalties',
}: {
  on: boolean;
  reasons: PenaltyReason[];
  /** [PTS-10] The household's penalty rules (WP-121). */
  rules?: PenaltyRule[];
  /** Display names by member id. */
  names?: Record<string, string>;
  /** The household's time zone, for when a rule was stopped. */
  timezone?: string;
  notice?: string | null;
  waiting?: number;
  who?: NavWho | null;
  /** [D-168 (11)] Add a reason's sheet open (`?add=reason`). */
  addReason?: boolean;
  /** The page's own address (the dev page's for the UI suite). */
  base?: string;
}) {
  const n = notice ? PENALTY_SETTINGS_NOTICES[notice] : undefined;
  const name = (id: string) => names[id] ?? 'Someone';
  const usedBy = (reasonId: string) => {
    const k = rules.filter((r) => r.reasonId === reasonId).length;
    return k === 0 ? '' : `${k} ${k === 1 ? 'rule' : 'rules'}`;
  };
  const plus = (href: string, label: string) => (
    <Link
      href={href}
      className="fw-pagebar__btn fw-pagebar__icon fw-press"
      aria-label={label}
      scroll={false}
    >
      <Icon name="plus" size={22} />
    </Link>
  );
  return (
    <main className="fw-page fw-page--wide fw-plist">
      <AdminHeader current="/admin/settings/penalties" waiting={waiting} who={who} />
      <header className="fw-groc__head">
        <h1 className="fw-type-large">Penalties</h1>
        <p className="fw-type-subhead">
          Consequences the family agreed on, in points or money, each with a reason everyone can see
          on the board.
        </p>
      </header>
      {n ? <Banner kind={n.kind}>{n.text}</Banner> : null}

      <div className="fw-sidecols">
        <div>
          <section className="fw-group" aria-labelledby="penalties-on-heading">
            <form action={setPenaltiesOn}>
              <input type="hidden" name="on" value={on ? 'false' : 'true'} />
              <ul className="fw-group__list" role="list">
                <li className="fw-cell">
                  <div className="fw-cell__hit">
                    <span className="fw-cell__text">
                      <span className="fw-cell__title" id="penalties-on-heading">
                        Penalties are {on ? 'on' : 'off'}
                      </span>
                    </span>
                    <button
                      type="submit"
                      role="switch"
                      aria-checked={on}
                      aria-label="Penalties"
                      className="fw-swbtn fw-press"
                    >
                      <span className="fw-switch" aria-hidden="true">
                        <span className="fw-switch__knob" />
                      </span>
                    </button>
                  </div>
                </li>
              </ul>
            </form>
            <p className="fw-group__foot">
              Parents can give a penalty to anyone who earns rewards. Turning this off hides Give a
              penalty and what’s owed on the board; the history stays. Off for a new family.
            </p>
          </section>

          <section className="fw-group" id="reasons" aria-labelledby="reasons-heading">
            <h2 className="fw-group__title" id="reasons-heading">
              <span>Penalty reasons</span>
              <span className="fw-group__aside">{plus(`${base}?add=reason`, 'Add a reason')}</span>
            </h2>
            <ul className="fw-group__list" role="list" aria-label="Penalty reasons">
              {reasons.length === 0 ? (
                <li className="fw-cell">
                  <div className="fw-cell__hit">
                    <span className="fw-cell__text">
                      <span className="fw-cell__sub">
                        No reasons yet. Add the first one with +.
                      </span>
                    </span>
                  </div>
                </li>
              ) : (
                reasons.map((r) => (
                  <li key={r.id} className="fw-cell">
                    <div className="fw-cell__hit">
                      <span className="fw-cell__text">
                        <span className="fw-cell__title">{r.name}</span>
                        <span className="fw-cell__sub">
                          {penaltyAmount(r.unit, r.amount)}
                          {usedBy(r.id) ? ` · used by ${usedBy(r.id)}` : ''}
                        </span>
                      </span>
                      <span className="fw-cell__end">
                        <ItemMenu title={r.name} label={`More for ${r.name}`}>
                          <p className="fw-sheetline fw-menuline">
                            {penaltyAmount(r.unit, r.amount)}
                            {usedBy(r.id) ? ` · used by ${usedBy(r.id)}` : ''}
                          </p>
                          <form action={removeReason} className="fw-group">
                            <input type="hidden" name="reasonId" value={r.id} />
                            <ul className="fw-group__list" role="list">
                              <ActRow
                                icon={<Icon name="trash" size={20} />}
                                title="Remove"
                                sub="Penalties given with it keep it; its name can be used again"
                                label={`Remove ${r.name}`}
                                danger
                              />
                            </ul>
                          </form>
                        </ItemMenu>
                      </span>
                    </div>
                  </li>
                ))
              )}
            </ul>
            <p className="fw-group__foot">
              What you pick from when you give a penalty. The amount fills in and can be changed
              each time. Removing a reason keeps the penalties already given.
            </p>
          </section>
        </div>

        <div>
          {/* [PTS-10][US-1112] Penalty rules (WP-121, the approved mockup). */}
          <section className="fw-group" id="rules" aria-labelledby="rules-heading">
            <h2 className="fw-group__title" id="rules-heading">
              <span>Penalty rules</span>
              {on ? (
                <span className="fw-group__aside">
                  {plus('/admin/settings/penalties/rules/new', 'Add a rule')}
                </span>
              ) : null}
            </h2>
            <ul className="fw-group__list" role="list" aria-label="Penalty rules">
              {rules.length === 0 ? (
                <li className="fw-cell">
                  <div className="fw-cell__hit">
                    <span className="fw-cell__text">
                      <span className="fw-cell__sub">No rules yet.</span>
                    </span>
                  </div>
                </li>
              ) : (
                rules.map((r) => (
                  <li key={r.id} className="fw-cell fw-cell--icon" data-rule={r.id}>
                    <Link
                      className="fw-cell__hit fw-press"
                      href={`/admin/settings/penalties/rules/${r.id}`}
                      aria-label={`Edit ${r.name}`}
                    >
                      <span className="fw-cell__icon" data-tone="plain">
                        <Icon name="calendar" size={20} />
                      </span>
                      <span className="fw-cell__text">
                        <span className="fw-cell__title">{r.name}</span>
                        <span className="fw-cell__sub">{ruleLine(r, name)}</span>
                        {/* [PTS-11] Paid back by a goal: "· paid back $1 a week won", or paused (WP-122). */}
                        <span
                          className="fw-penalty__status"
                          data-paused={ruleStatus(r, name) === PAUSED ? 'true' : undefined}
                        >
                          {r.stoppedAt ? `${stoppedWords(r.stoppedAt, timezone)} · ` : ''}
                          {ruleStatus(r, name)}
                        </span>
                      </span>
                      <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                    </Link>
                  </li>
                ))
              )}
            </ul>
            <p className="fw-group__foot">
              A rule adds to what someone owes each time a linked item is missed, between its dates
              and up to its max.{on ? '' : ' Turn penalties on to add a rule.'}
            </p>
          </section>
        </div>
      </div>
      {addReason ? (
        <RouteSheet
          title="Add a reason"
          closeHref={base}
          action={{ label: 'Add', form: REASON_FORM }}
        >
          <div className="fw-sheetform">
            <AddReasonForm formId={REASON_FORM} />
          </div>
        </RouteSheet>
      ) : null}
    </main>
  );
}
