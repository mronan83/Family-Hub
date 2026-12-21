import { Avatar, Banner, Button, Icon } from '@familywise/ui';
import Link from 'next/link';
import { balanceText, ledgerLine, type LedgerEntry, pointsWord } from '@/lib/points';
import { andList } from '@/lib/format';
import { pointsLine } from '@/lib/reward-facts';
import { Line } from '../fold-line';
import { FormBar, FormGroup } from '../form-parts';
import { SheetRow } from '../groceries/sheets';
import { AdminHeader } from '../header';
import { linkMe } from '../link-actions';
import { setArchived } from './actions';
import type { MemberRow } from './data';
import { type AdminOption, MEMBER_FORM, MemberForm } from './member-form';
import type { PenaltyReason } from '@/lib/penalties';
import { PointsHead, PointsList } from './points-list';
import { PointsActions, PointsSheetRow } from './points-sheet';
import type { DayItem } from '@/lib/admin-day';
import type { MissedOrLateRow } from '@/lib/on-time';
import type { OnTimeRow } from '../today/item-row';
import { MissedOrLate } from './missed-or-late';

/** "Aug 12": the day a member was archived, in the household's zone (Archived's sheet). */
const archivedOn = (at: string, timeZone: string) =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone }).format(
    new Date(at),
  );

/**
 * [ACC-04][PTS-07][PTS-02] The household's members: children and adults, with avatar, color, whether
 * they earn rewards and their points. Archived members keep their history and can be restored.
 * [ACC-04-f][D-170 (11)] A grouped list (WP-137): each member a row that opens their page (Edit
 * goes); + in the bar and on the heading adds one; Archived a row that opens a sheet with Restore,
 * open again after an archive.
 */
export function MembersView({
  members,
  emailOf,
  balances,
  saved,
  archivedOpen = false,
  timezone = 'UTC',
}: {
  members: MemberRow[];
  /** An admin's email by their user id. */
  emailOf: Map<string, string>;
  balances: Map<string, number>;
  saved?: string;
  archivedOpen?: boolean;
  /** The household's time zone, for the day a member was archived. */
  timezone?: string;
}) {
  const active = members.filter((m) => !m.archivedAt);
  const archived = members.filter((m) => m.archivedAt);
  const add = (
    <Link
      href="/admin/members/new"
      className="fw-pagebar__btn fw-pagebar__icon fw-press"
      aria-label="Add a member"
    >
      <Icon name="plus" size={22} />
    </Link>
  );
  return (
    <main className="fw-page fw-page--wide fw-plist fw-members">
      <AdminHeader current="/admin/members" />
      <nav className="fw-pagebar" aria-label="Members">
        <span className="fw-pagebar__grow" />
        {add}
      </nav>
      <header className="fw-groc__head">
        <h1 className="fw-type-large" id="members-heading">
          Members
        </h1>
        <p className="fw-type-subhead">
          Everyone in the family: who earns rewards and who signs in.
        </p>
      </header>
      {saved ? <Banner kind="info">Saved {saved}.</Banner> : null}
      <section className="fw-group fw-members__list" aria-labelledby="family-heading">
        <h2 className="fw-group__title" id="family-heading">
          <span>The family</span>
          <span className="fw-group__aside">{add}</span>
        </h2>
        <ul className="fw-group__list" role="list" aria-label="Members">
          {active.length === 0 ? (
            <li className="fw-cell">
              <div className="fw-cell__hit">
                <span className="fw-cell__text">
                  <span className="fw-cell__sub">No members yet. Add the first one with +.</span>
                </span>
              </div>
            </li>
          ) : (
            active.map((m) => (
              <li key={m.id} className="fw-cell fw-cell--icon">
                {/* The row opens the member's page, their form (WP-137: Edit goes). */}
                <Link
                  className="fw-cell__hit fw-press"
                  href={`/admin/members/${m.id}`}
                  aria-label={`Edit ${m.displayName}`}
                  aria-describedby={`member-${m.id}`}
                >
                  <Avatar
                    name={m.displayName}
                    avatarKey={m.avatarKey}
                    color={m.color}
                    size={36}
                    decorative
                  />
                  <span className="fw-cell__text">
                    <span className="fw-cell__title">{m.displayName}</span>
                    <span className="fw-cell__sub" id={`member-${m.id}`}>
                      {m.role === 'child' ? 'Child' : 'Adult'}
                      {' · '}
                      {m.earnsRewards
                        ? `Earns rewards · ${balanceText(balances.get(m.id) ?? 0)}`
                        : 'No rewards'}
                      {m.userId ? ` · Signs in as ${emailOf.get(m.userId) ?? 'an admin'}` : ''}
                    </span>
                  </span>
                  <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                </Link>
              </li>
            ))
          )}
          {archived.length > 0 ? (
            <SheetRow
              icon="archive"
              title="Archived"
              sub={andList(
                archived.length > 3
                  ? [
                      ...archived.slice(0, 3).map((m) => m.displayName),
                      `${archived.length - 3} more`,
                    ]
                  : archived.map((m) => m.displayName),
              )}
              sheetTitle="Archived"
              open={archivedOpen}
            >
              <p className="fw-sheetline fw-menuline">Off the board, with their history kept.</p>
              <section className="fw-group">
                <ul className="fw-group__list" role="list" aria-label="Archived members">
                  {archived.map((m) => (
                    <li key={m.id} className="fw-cell fw-cell--icon">
                      <div className="fw-cell__hit">
                        <Avatar
                          name={m.displayName}
                          avatarKey={m.avatarKey}
                          color={m.color}
                          size={36}
                          decorative
                        />
                        <span className="fw-cell__text">
                          <span className="fw-cell__title">{m.displayName}</span>
                          <span className="fw-cell__sub">
                            {m.role === 'child' ? 'Child' : 'Adult'} · archived{' '}
                            {archivedOn(m.archivedAt!, timezone)}
                          </span>
                        </span>
                        <span className="fw-cell__end">
                          <form action={setArchived}>
                            <input type="hidden" name="id" value={m.id} />
                            <input type="hidden" name="archive" value="false" />
                            <button
                              type="submit"
                              className="fw-btn fw-btn--secondary fw-press fw-members__restore"
                              aria-label={`Restore ${m.displayName}`}
                            >
                              Restore
                            </button>
                          </form>
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </SheetRow>
          ) : null}
        </ul>
      </section>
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
  /**
   * [PTS-09] Penalties (WP-120), drawn by the page: what they owe, Give a penalty, the history; with
   * its row's words and whether it opens at first (WP-136, D-168 (9)).
   */
  penalties?: {
    node: (where: 'phone' | 'laptop') => React.ReactNode;
    title: string;
    sub: string;
    open: boolean;
    /** What they owe ("$3"), for the subtitle; null when nothing is owed. */
    owes?: string | null;
  } | null;
  /** [PTS-09][D-168 (5)] Give a penalty in Points too, while penalties are on (WP-136). */
  give?: { reasons: PenaltyReason[] } | null;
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
  give = null,
  late = null,
}: MemberViewProps) {
  const giveHere = give
    ? { reasons: give.reasons, requestId, back: `/admin/members/${member.id}` }
    : null;
  const showPoints = member.earnsRewards || points.entries.length > 0;
  const canChange = member.earnsRewards && !member.archivedAt;
  const last = points.entries[0];
  const pp = {
    name: member.displayName,
    memberId: member.id,
    points,
    adminName,
    timezone,
    today,
    adjusted,
    canChange,
  };
  const pointsHead = <PointsHead {...pp} />;
  const pointsList = <PointsList {...pp} />;
  return (
    <main className="fw-page fw-page--wide fw-plist">
      <AdminHeader current="/admin/members" />
      <FormBar
        title={member.displayName}
        sub={`${member.role === 'child' ? 'Child' : 'Adult'}${member.earnsRewards ? ` · earns rewards · ${pointsWord(points.balance)}` : ''}${penalties?.owes ? ` · owes ${penalties.owes}` : ''}`}
        back={{ href: '/admin/members', label: 'Members' }}
        save={{ label: 'Save' }}
        form={MEMBER_FORM}
      />
      {linked ? (
        <Banner kind="info">Linked: you’re {member.displayName} now.</Banner>
      ) : linkError ? (
        <Banner kind="notice">{linkError}</Banner>
      ) : null}
      <div className="fw-formcols">
        <div className="fw-formcol">
          <section aria-label={`About ${member.displayName}`}>
            <MemberForm id={member.id} initial={member} admins={admins} elsewhere={elsewhere} />
          </section>
          {offerMe || showPoints || penalties ? (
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
              {/* [D-168 (9)] On a phone, Points and Penalties are rows that open sheets. */}
              {showPoints ? (
                <PointsSheetRow
                  key={requestId}
                  person={member}
                  icon="star"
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
                  phoneOnly
                  change={canChange ? { requestId } : null}
                  give={giveHere}
                  head={pointsHead}
                >
                  {pointsList}
                </PointsSheetRow>
              ) : null}
              {penalties ? (
                <SheetRow
                  icon="minus-circle"
                  title={penalties.title}
                  sub={penalties.sub}
                  sheetTitle={`${member.displayName}’s penalties`}
                  open={penalties.open}
                  phoneOnly
                >
                  {penalties.node('phone')}
                </SheetRow>
              ) : null}
            </FormGroup>
          ) : null}
        </div>
        {/* [D-168 (9)] On a laptop, Points and Penalties stand open beside the form. */}
        {showPoints || penalties ? (
          <div className="fw-formcols__side fw-lap-only">
            {showPoints ? (
              <>
                <h2 className="fw-type-title fw-formsec">Points</h2>
                {pointsHead}
                <PointsActions
                  key={requestId}
                  person={member}
                  change={canChange ? { requestId } : null}
                  give={giveHere}
                  where="points"
                />
                {pointsList}
              </>
            ) : null}
            {penalties ? (
              <>
                <h2 className="fw-type-title fw-formsec" id="penalties">
                  Penalties
                </h2>
                {penalties.node('laptop')}
              </>
            ) : null}
          </div>
        ) : null}
      </div>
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
