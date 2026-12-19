// [PTS-01][PTS-02][PTS-08] A child's points as the redesign draws them (WP-136, D-168 (5), (9)): the
// balance and the last change, a notice after a change, the latest entries with the amount at the
// row's end, and the way to all of them in the register. The same on Rewards' sheet and a member's
// page (a sheet on a phone, the right-hand column on a laptop).
import { Banner, Icon, PointsChip } from '@familywise/ui';
import { ledgerDay, ledgerParts, type LedgerEntry, pointsWord, signed } from '@/lib/points';
import { registerHref } from '@/lib/points-register';
import { Amount } from '../rewards/rows';

type PointsProps = {
  name: string;
  memberId: string;
  points: { balance: number; entries: LedgerEntry[] };
  adminName: (userId: string) => string;
  timezone: string;
  today: string;
  /** Points just added (positive) or taken away (negative), from the address. */
  adjusted?: number;
  /** They earn rewards and aren't archived; otherwise their points can't change. */
  canChange: boolean;
};

/** The balance and its line, the notice after a change, and why their points can't change. */
export function PointsHead({
  name,
  points,
  adminName,
  timezone,
  today,
  adjusted = 0,
  canChange,
}: PointsProps) {
  const last = points.entries[0];
  return (
    <>
      <div className="fw-balance">
        <PointsChip points={points.balance} size="admin" />
        {/* [D-168 (5)] Beside the balance, the last change: "Last: today, Make bed +5". */}
        <span className="fw-balance__line">
          {last
            ? `Last: ${ledgerDay(last.at, timezone, today).toLowerCase()}, ${ledgerParts(last, adminName).title} ${signed(last.amount)}`
            : 'No points yet'}
        </span>
      </div>
      {adjusted ? (
        <Banner kind="info">
          {adjusted > 0 ? 'Added' : 'Took away'} {pointsWord(Math.abs(adjusted))}.
        </Banner>
      ) : null}
      {canChange ? null : (
        <p className="fw-sheetline">
          {name} doesn&rsquo;t earn rewards now, so their points can&rsquo;t be changed. What they
          earned stays.
        </p>
      )}
    </>
  );
}

/** The latest entries, the amount at each row's end, and the way to the register. */
export function PointsList({ name, memberId, points, adminName, timezone, today }: PointsProps) {
  return (
    <>
      <section className="fw-group" aria-labelledby={`lately-${memberId}`}>
        <h2 className="fw-group__title" id={`lately-${memberId}`}>
          <span>Lately</span>
        </h2>
        <ul className="fw-group__list" role="list" aria-label={`${name}’s points`}>
          {points.entries.length === 0 ? (
            <li className="fw-cell">
              <div className="fw-cell__hit">
                <span className="fw-cell__text">
                  <span className="fw-cell__sub">
                    No points yet. They arrive as {name} checks off chores.
                  </span>
                </span>
              </div>
            </li>
          ) : (
            points.entries.map((e) => {
              const part = ledgerParts(e, adminName);
              return (
                <li key={e.id} className="fw-cell">
                  <div className="fw-cell__hit">
                    <span className="fw-cell__text">
                      <span className="fw-cell__title">{part.title}</span>
                      <span className="fw-cell__sub">
                        {[ledgerDay(e.at, timezone, today), part.kind, part.by]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="fw-cell__end">
                      <Amount label={signed(e.amount)} negative={e.amount < 0} />
                    </span>
                  </div>
                </li>
              );
            })
          )}
          {points.entries.length > 0 ? (
            <li className="fw-cell fw-cell--icon">
              <a className="fw-cell__hit fw-press" href={registerHref({ who: [memberId] })}>
                <span className="fw-cell__icon" data-tone="primary">
                  <Icon name="list-check" size={20} />
                </span>
                <span className="fw-cell__text">
                  <span className="fw-cell__title">All of {name}&rsquo;s points</span>
                  <span className="fw-cell__sub">
                    The last 30 here; every one in the points register
                  </span>
                </span>
                <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
              </a>
            </li>
          ) : null}
        </ul>
        <p className="fw-group__foot">
          Points are earned when a chore is done and given back if it&rsquo;s unchecked. Nothing
          here is ever edited or deleted: to correct a mistake, add or take away points.
        </p>
      </section>
    </>
  );
}
