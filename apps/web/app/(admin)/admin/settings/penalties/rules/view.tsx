import { Banner, Button, Icon } from '@familywise/ui';
import type { PenaltyReason } from '@/lib/penalties';
import { type PenaltyRule, type RuleChore, ruleHeadLine, stoppedWords } from '@/lib/penalty-rules';
import { removeRule, stopRule } from '../../../penalties/actions';
import { AdminHeader } from '../../../header';
import type { NavWho } from '../../../nav';
import type { PaybackGoal } from '@/lib/paybacks';
import { FormBar, FormGroup } from '../../../form-parts';
import { SheetRow } from '../../../groceries/sheets';
import { ActRow } from '../../../rewards/rows';
import { RULE_FORM, RuleForm, type RulePerson } from './rule-form';

/**
 * [PTS-10][US-1112] A penalty rule's page (WP-121) on the redesign (WP-136, D-168 (11)): the form's bar
 * (‹ Penalties, Save; Cancel on a new rule), the form grouped as WP-135's forms, and Stop now and Remove
 * the rule as red rows at the end (beside the form on a laptop), each opening a sheet that says what
 * happens before it acts.
 */
export function RuleView({
  rule,
  reasons,
  people,
  chores,
  tags,
  today,
  on,
  waiting,
  who,
  timezone = 'UTC',
  goals = [],
}: {
  rule: PenaltyRule | null;
  reasons: PenaltyReason[];
  people: RulePerson[];
  chores: RuleChore[];
  tags: { id: string; name: string }[];
  today: string;
  on: boolean;
  waiting?: number;
  who?: NavWho | null;
  timezone?: string;
  /** [PTS-11] The goals a rule can be paid back by (WP-122). */
  goals?: PaybackGoal[];
}) {
  const stopped = rule?.stoppedAt ?? null;
  const name = (id: string) => people.find((p) => p.id === id)?.displayName ?? 'Someone';
  // [PTS-10] Stop now, and Remove while the rule has added nothing (the owner, 21 November).
  const ends =
    rule && !stopped ? (
      <FormGroup
        title="Stop or remove"
        foot={
          (rule.added ?? 0) === 0
            ? 'It hasn’t added anything yet, so it can be removed.'
            : `It has added ${rule.added} ${rule.added === 1 ? 'miss' : 'misses'}, so it can’t be removed; stop it instead.`
        }
      >
        <SheetRow
          icon="close"
          danger
          title="Stop now"
          sub="Nothing more is added, from today. What it added stays until it’s paid or taken back."
          sheetTitle={`Stop ${rule.name}?`}
          cancelLabel="Cancel"
        >
          {/* [D-168] As the mockup draws it: what happens, then Stop now as a red row. */}
          <p className="fw-sheetline fw-menuline">
            <strong>Nothing more is added, from today.</strong>
            <br />
            What it added stays until it’s paid or taken back. A stopped rule can’t be started
            again.
          </p>
          <form action={stopRule} className="fw-group">
            <input type="hidden" name="ruleId" value={rule.id} />
            <ul className="fw-group__list" role="list">
              <ActRow
                icon={<Icon name="close" size={20} />}
                title="Stop now"
                label="Stop now"
                danger
              />
            </ul>
          </form>
        </SheetRow>
        {(rule.added ?? 0) === 0 ? (
          <SheetRow
            icon="trash"
            danger
            title="Remove the rule"
            sub="It hasn’t added anything, so nothing is lost"
            sheetTitle={`Remove ${rule.name}?`}
          >
            <div className="fw-sheetpad">
              <p className="fw-muted">
                It hasn’t added anything yet, so it can be removed. This can’t be undone.
              </p>
              <form action={removeRule}>
                <input type="hidden" name="ruleId" value={rule.id} />
                <Button type="submit" variant="danger" icon="trash">
                  Remove the rule
                </Button>
              </form>
            </div>
          </SheetRow>
        ) : null}
      </FormGroup>
    ) : null;
  return (
    <main className="fw-page fw-page--wide fw-plist">
      <AdminHeader current="/admin/settings/penalties" waiting={waiting} who={who} crumb={false} />
      <FormBar
        title={rule ? rule.name : 'Add a rule'}
        sub={rule ? ruleHeadLine(rule, name) : undefined}
        back={{ href: '/admin/settings/penalties#rules', label: 'Penalties' }}
        cancel={rule ? undefined : { href: '/admin/settings/penalties#rules' }}
        save={{ label: rule ? 'Save' : 'Add', disabled: !on || Boolean(stopped) }}
        form={RULE_FORM}
      />
      {stopped ? (
        <Banner kind="info">
          {stoppedWords(stopped, timezone)}. It adds nothing more and can’t be changed; what it
          added stays until it’s paid or taken back.
        </Banner>
      ) : null}
      <div className="fw-formcols">
        <div className="fw-formcol">
          {/* The form holds "The rule" and [PTS-11] "Paid back by" (WP-122). */}
          <RuleForm
            rule={rule}
            reasons={reasons}
            people={people}
            chores={chores}
            tags={tags}
            today={today}
            on={on}
            stopped={Boolean(stopped)}
            goals={goals}
          />
          {ends ? <div className="fw-phone-only">{ends}</div> : null}
        </div>
        {ends ? <div className="fw-formcols__side fw-lap-only">{ends}</div> : null}
      </div>
    </main>
  );
}
