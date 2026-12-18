import { Avatar, Banner, Button, Fold, Icon, PointsChip } from '@familywise/ui';
import Link from 'next/link';
import {
  balanceText,
  ledgerDay,
  ledgerLine,
  type LedgerEntry,
  pointsWord,
  signed,
} from '@/lib/points';
import { registerHref } from '@/lib/points-register';
import { membersArchivedLine, pointsLine } from '@/lib/reward-facts';
import { Line } from '../fold-line';
import { FormBar, FormGroup } from '../form-parts';
import { SheetRow } from '../groceries/sheets';
import { AdminHeader } from '../header';
import { linkMe } from '../link-actions';
import { setArchived } from './actions';
import type { MemberRow } from './data';
import { type AdminOption, MEMBER_FORM, MemberForm } from './member-form';
import { PointsForm } from './points-form';
import type { DayItem } from '@/lib/admin-day';
import type { MissedOrLateRow } from '@/lib/on-time';
import type { OnTimeRow } from '../today/item-row';
import { MissedOrLate } from './missed-or-late';

/**
 * [ACC-04][PTS-07][PTS-02] The household's members: children and adults, with avatar, color, whether
 * they earn rewards and their points. Archived members keep their history and can be restored.
 * [NFR-18] The list open, Archived folded to how many and who (WP-95, D-120), open after an archive.
 */
export function MembersView({
  members,
  emailOf,
  balances,
  saved,
  archivedOpen = false,
}: {
  members: MemberRow[];
  /** An admin's email by their user id. */
  emailOf: Map<string, string>;
  balances: Map<string, number>;
  saved?: string;
  archivedOpen?: boolean;
}) {
  const active = members.filter((m) => !m.archivedAt);
  const archived = members.filter((m) => m.archivedAt);
  return (
    <main className="fw-page fw-page--wide">
      <AdminHeader current="/admin/members" />
      {saved ? <Banner kind="info">Saved {saved}.</Banner> : null}
      {/* The title and Add a member above the list's card, as the fold audit draws them (WP-95). */}
      <div className="fw-page-head">
        <h1 id="members-heading">Members</h1>
        <Link className="fw-btn fw-btn--primary" href="/admin/members/new">
          <Icon name="plus" className="fw-btn__icon" />
          <span>Add a member</span>
        </Link>
      </div>
      <section className="fw-card" aria-labelledby="members-heading">
        {active.length === 0 ? (
          <p className="fw-muted">No members yet. Add the first one.</p>
        ) : (
          <ul className="fw-list" aria-label="Members">
            {active.map((m) => (
              <li key={m.id} className="fw-list__row">
                <span className="fw-item">
                  <Avatar
                    name={m.displayName}
                    avatarKey={m.avatarKey}
                    color={m.color}
                    size={40}
                    decorative
                  />
                  <span className="fw-item__body">
                    <strong>{m.displayName}</strong>
                    <span className="fw-muted">
                      {m.role === 'child' ? 'Child' : 'Adult'}
                      {' · '}
                      {m.earnsRewards
                        ? `Earns rewards · ${balanceText(balances.get(m.id) ?? 0)}`
                        : 'No rewards'}
                      {m.userId ? ` · Signs in as ${emailOf.get(m.userId) ?? 'an admin'}` : ''}
                    </span>
                  </span>
                </span>
                <Link href={`/admin/members/${m.id}`} aria-label={`Edit ${m.displayName}`}>
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {archived.length > 0 ? (
        <Fold
          id="archived"
          title="Archived"
          headingId="archived-heading"
          open={archivedOpen}
          summary={[
            <Line key="a" line={membersArchivedLine(archived.map((m) => m.displayName))} />,
          ]}
        >
          <p className="fw-muted">Off the board, with their history kept.</p>
          <ul className="fw-list" aria-label="Archived members">
            {archived.map((m) => (
              <li key={m.id} className="fw-list__row">
                <span>{m.displayName}</span>
                <form action={setArchived}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="archive" value="false" />
                  <Button type="submit" variant="ghost" icon="undo">
                    Restore {m.displayName}
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        </Fold>
      ) : null}
    </main>
  );
}

export interface MemberViewProps {
  member: MemberRow;
  /** Admins of the household who are not linked to another member. */
  admins: AdminOption[];
  /** [D-61] Sign-ins linked to another member, said on the form. */
  elsewhere: { email: string; name: string; archived: boolean }[];
  /** [D-61] "This is me" is offered; `mine` is the member the sign-in is on now, if any. */
  offerMe: { mine: string | null } | null;
  /** A banner at the top: linked, or why linking failed. */
  linked: boolean;
  linkError: string | null;
  points: { balance: number; entries: LedgerEntry[] };
  /** Who made an adjustment: the admin's member name, else their email. */
  adminName: (userId: string) => string;
  timezone: string;
  /** The household's date (YYYY-MM-DD). */
  today: string;
  /** Points just added (positive) or taken away (negative), from the address. */
  adjusted: number;
  /** [NFR-18] Points (and Change points) open again after a change (`memberOpen`). */
  pointsOpen: boolean;
  /** A fresh id for the points form, so a double tap posts once. */
  requestId: string;
  /** [PTS-09] Penalties (WP-120), drawn by the page: what they owe, Give a penalty, the history. */
  penalties?: React.ReactNode;
  /** [CHR-24] Missed or late (WP-117): the rows, and what Done on time… needs. */
  late?: {
    rows: MissedOrLateRow<DayItem>[];
    onTime: OnTimeRow;
    people: { id: string; displayName: string }[];
    open: boolean;
    notice: string | null;
    error: string | null;
  } | null;
}

/**
 * [ACC-04][PTS-01][PTS-02] A member's page: the form open; Points folded to the balance and the last
 * change, opening to Change points and the history, and open again after a change; Archive set apart
 * at the bottom (WP-95, D-120).
 */
export function MemberView({
  member,
  admins,
  elsewhere,
  offerMe,
  linked,
  linkError,
  points,
  adminName,
  timezone,
  today,
  adjusted,
  pointsOpen,
  requestId,
  penalties = null,
  late = null,
}: MemberViewProps) {
  const showPoints = member.earnsRewards || points.entries.length > 0;
  const canChange = member.earnsRewards && !member.archivedAt;
  const last = points.entries[0];
  return (
    <main className="fw-page">
      <AdminHeader current="/admin/members" />
      <FormBar
        title={member.displayName}
        sub={`${member.role === 'child' ? 'Child' : 'Adult'}${member.earnsRewards ? ` · earns rewards · ${pointsWord(points.balance)}` : ''}`}
        back={{ href: '/admin/members', label: 'Members' }}
        save={{ label: 'Save changes' }}
        form={MEMBER_FORM}
      />
      {linked ? (
        <Banner kind="info">Linked: you’re {member.displayName} now.</Banner>
      ) : linkError ? (
        <Banner kind="notice">{linkError}</Banner>
      ) : null}
      <div className="fw-formcol">
        <section aria-label={`About ${member.displayName}`}>
          <MemberForm id={member.id} initial={member} admins={admins} elsewhere={elsewhere} />
        </section>
        {offerMe || showPoints ? (
          <FormGroup label={`More for ${member.displayName}`}>
            {offerMe ? (
              <SheetRow
                icon="person"
                tone="primary"
                title="Is this you?"
                sub="Link your sign-in here, so your own tasks and reminders find you"
                sheetTitle="Is this you?"
              >
                <div className="fw-sheetpad">
                  <p className="fw-muted">
                    {offerMe.mine
                      ? `Your sign-in is on ${offerMe.mine}, who is archived. Move it here, and your own tasks and reminders will find you.`
                      : 'Your sign-in isn’t linked to anyone yet. Link it here, and your own tasks and reminders will find you.'}
                  </p>
                  <form action={linkMe}>
                    <input type="hidden" name="member" value={member.id} />
                    <input type="hidden" name="back" value={`/admin/members/${member.id}`} />
                    <Button type="submit" variant="secondary" icon="person">
                      This is me
                    </Button>
                  </form>
                </div>
              </SheetRow>
            ) : null}
            {showPoints ? (
              <SheetRow
                icon="star"
                tone="reward"
                title={`Points · ${points.balance.toLocaleString('en-US')}`}
                sub={
                  <Line
                    line={pointsLine(
                      points.balance,
                      last ? { ...last, what: ledgerLine(last, adminName) } : null,
                      timezone,
                      today,
                    )}
                  />
                }
                sheetTitle="Points"
                open={pointsOpen}
              >
                <div className="fw-sheetpad fw-points-sheet">
                  <div className="fw-bar">
                    <PointsChip points={points.balance} size="admin" />
                  </div>
                  {adjusted ? (
                    <Banner kind="info">
                      {adjusted > 0 ? 'Added' : 'Took away'} {pointsWord(Math.abs(adjusted))}.
                    </Banner>
                  ) : null}
                  {canChange ? (
                    <Fold
                      variant="inner"
                      id="change-points"
                      title="Change points"
                      headingId="change-points-heading"
                      button={{ label: 'Change points', icon: 'plus' }}
                      open={Boolean(adjusted)}
                    >
                      <PointsForm
                        memberId={member.id}
                        name={member.displayName}
                        requestId={requestId}
                      />
                    </Fold>
                  ) : (
                    <p className="fw-muted">
                      {member.displayName} doesn&rsquo;t earn rewards now, so their points
                      can&rsquo;t be changed. What they earned stays.
                    </p>
                  )}
                  {points.entries.length === 0 ? (
                    <p className="fw-muted">
                      No points yet. They arrive as {member.displayName} checks off chores.
                    </p>
                  ) : (
                    <ul className="fw-list" aria-label={`${member.displayName}’s points`}>
                      {points.entries.map((e) => (
                        <li key={e.id} className="fw-list__row">
                          <span>
                            <strong>{ledgerDay(e.at, timezone, today)}</strong>{' '}
                            {ledgerLine(e, adminName)}
                          </span>
                          <strong>{signed(e.amount)}</strong>
                        </li>
                      ))}
                    </ul>
                  )}
                  {points.entries.length > 0 ? (
                    <>
                      <div className="fw-actions">
                        <Link
                          href={registerHref({ who: [member.id] })}
                          className="fw-btn fw-btn--secondary"
                        >
                          <Icon name="list-check" className="fw-btn__icon" />
                          <span>All of {member.displayName}&rsquo;s points</span>
                        </Link>
                      </div>
                      <p className="fw-muted">
                        The last 30 here; every one in the points register.
                      </p>
                    </>
                  ) : null}
                  <p className="fw-muted">
                    Points are earned when a chore is done and given back if it&rsquo;s unchecked.
                    Nothing here is ever edited or deleted: to correct a mistake, add or take away
                    points.
                  </p>
                  {/* [ACC-04-c] Penalties sit in Points' sheet, as the approved mockup draws it. */}
                  {penalties}
                </div>
              </SheetRow>
            ) : null}
          </FormGroup>
        ) : null}
      </div>
      {showPoints ? null : penalties}
      {late ? (
        <>
          {late.notice ? <Banner kind="info">{late.notice}</Banner> : null}
          {late.error ? <Banner kind="notice">{late.error}</Banner> : null}
          <MissedOrLate
            rows={late.rows}
            people={late.people}
            request={requestId}
            onTime={late.onTime}
            open={late.open}
          />
        </>
      ) : null}
      {/* Set apart at the bottom, and rare (D-120); a row that asks first (WP-135). */}
      {!member.archivedAt ? (
        <div className="fw-formcol">
          <FormGroup label="Archive">
            <SheetRow
              icon="minus-circle"
              danger
              title={`Archive ${member.displayName}`}
              sub="Off the board; chores and goals stop showing; history kept"
              sheetTitle="Archive"
            >
              <div className="fw-sheetpad">
                <p className="fw-muted">
                  {member.displayName} leaves the board and their chores and goals stop showing.
                  Their history stays, and you can restore them from Members.
                </p>
                <form action={setArchived}>
                  <input type="hidden" name="id" value={member.id} />
                  <input type="hidden" name="archive" value="true" />
                  <Button type="submit" variant="danger" icon="minus-circle">
                    Archive {member.displayName}
                  </Button>
                </form>
              </div>
            </SheetRow>
          </FormGroup>
        </div>
      ) : null}
    </main>
  );
}
