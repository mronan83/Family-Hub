import {
  Banner,
  Button,
  Icon,
  type IconName,
  type AvatarKey,
  type MemberColor,
  PointsChip,
} from '@familywise/ui';
import Image from 'next/image';
import Link from 'next/link';
import { bonusFacts, describeBonus, type BonusRule } from '@/lib/bonus';
import { day, dayAndTime } from '@/lib/format';
import type { PenaltyReason } from '@/lib/penalties';
import { ledgerDay, ledgerParts, type LedgerEntry, pointsWord, signed } from '@/lib/points';
import { payoutLine, registerHref, seeWords } from '@/lib/points-register';
import {
  archivedBonusesLine,
  archivedWhen,
  bonusLine,
  latelyLine,
  type RewardsOpen,
  settledAt,
  settledWords,
  shopArchivedLine,
} from '@/lib/reward-facts';
import { itemFacts } from '@/lib/rewards';
import { Line } from '../fold-line';
import { ItemMenu, RouteSheet, SheetRow } from '../groceries/sheets';
import { AdminHeader } from '../header';
import { PointsHead, PointsList } from '../members/points-list';
import { FaceLead, PointsSheetRow } from '../members/points-sheet';
import { applyBonusesNow, bonusRuleAction, redemptionAction, setRewardArchived } from './actions';
import { BONUS_FORM, BonusForm } from './bonus-form';
import type { RedemptionRow, RewardRow } from './data';
import { ActRow, AskRow } from './rows';

type Person = { id: string; displayName: string; avatarKey: AvatarKey | null; color: MemberColor };

export interface RewardsViewProps {
  catalog: RewardRow[];
  redemptions: RedemptionRow[];
  members: Person[];
  /** Each child's balance now. */
  balances: Map<string, number>;
  timezone: string;
  /** The household's date (YYYY-MM-DD). */
  today: string;
  /** [PTS-05] The bonus rules, archived ones included. */
  bonusRules: BonusRule[];
  /** [PTS-08] Who the Points group shows: who earns rewards, and anyone with points. */
  pointsPeople?: (Person & { earnsRewards?: boolean; archivedAt?: string | null })[];
  /** [PTS-08] How many times each bonus rule has paid, and its latest (WP-115). */
  payouts?: Map<string, { times: number; latest: string }>;
  /** [D-168] How many entries the register holds, for its row. */
  registerCount?: number;
  /** [PTS-06] What each child is saving for: member id to reward id. */
  wishes: Map<string, string>;
  /** [PTS-01-c] Each child's latest points, for their Points sheet (WP-136). */
  points?: Map<string, { balance: number; entries: LedgerEntry[] }>;
  /** [PTS-09] Penalties on, and the reasons, for Give a penalty in a child's Points sheet. */
  penalties?: { on: boolean; reasons: PenaltyReason[] };
  /** A fresh id per form, so a double tap posts once. */
  requestId?: string;
  /** The parent who posted an adjustment or a penalty, by user id. */
  adminName?: (userId: string) => string;
  /** [PTS-01-c] Points just changed for a child (`?adjusted=&who=`): their sheet opens. */
  adjusted?: { who: string; amount: number; page?: 'points' | 'change' | 'give' } | null;
  /** [D-168 (4)] Add a bonus's sheet open (`?add=bonus`). */
  addBonus?: boolean;
  notice: string | null;
  error: string | null;
  /** [NFR-18] The sheets a save comes back to open (WP-95, WP-136). */
  open?: RewardsOpen;
  /** The page's own address (the dev page's for the UI suite). */
  base?: string;
}

function Picture({ item }: { item: Pick<RewardRow, 'title' | 'icon' | 'imageUrl'> }) {
  return item.imageUrl ? (
    <Image
      src={item.imageUrl}
      alt=""
      width={40}
      height={40}
      unoptimized
      className="fw-cell__icon fw-cell__photo"
    />
  ) : (
    <span className="fw-cell__icon" data-tone="reward">
      <Icon name={item.icon as IconName} size={20} />
    </span>
  );
}

/**
 * [PTS-03][PTS-04][PTS-05][PTS-06][PTS-08] Rewards for a parent on the redesign (WP-136, D-168): what
 * waits first (Asked for: Approve, Not this time; To give: Given, with Cancel and refund under ⋯),
 * then the shop as rows that open each reward, and Archived as a row. Points, Bonus points and Lately
 * are rows that open sheets on a phone and stand open in a right-hand column on a laptop (D-168 (2)).
 * Each form posts to the same server action as before; only where its button sits changes.
 */
export function RewardsView({
  catalog,
  redemptions,
  members,
  balances,
  timezone,
  today,
  bonusRules,
  pointsPeople = [],
  payouts = new Map(),
  registerCount,
  wishes,
  points = new Map(),
  penalties = { on: false, reasons: [] },
  requestId = '00000000-0000-4000-8000-000000000000',
  adminName = () => 'a parent',
  adjusted = null,
  addBonus = false,
  notice,
  error,
  open = { archived: false, bonus: false, archivedBonuses: false },
  base = '/admin/rewards',
}: RewardsViewProps) {
  const name = (id: string) => members.find((m) => m.id === id)?.displayName ?? 'Someone';
  const person = (id: string) => members.find((m) => m.id === id);
  const item = (id: string) => catalog.find((c) => c.id === id);
  const waiting = redemptions.filter((r) => r.status === 'requested').reverse();
  const toGive = redemptions.filter((r) => r.status === 'approved');
  // A balance as a number, below zero with a true minus (D-156): "has 120", "has −8".
  const balanceNumber = (b: number) => (b < 0 ? `−${-b}` : `${b}`);
  // [D-168] The Bonus points row says what every bonus has paid together.
  const paidTogether = [...payouts.values()].reduce<{ times: number; latest: string } | undefined>(
    (all, p) =>
      p.times
        ? {
            times: (all?.times ?? 0) + p.times,
            latest: all && all.latest > p.latest ? all.latest : p.latest,
          }
        : all,
    undefined,
  );
  // Newest settled first, so Lately's row says the last one (WP-95).
  const lately = redemptions
    .filter((r) => r.status === 'fulfilled' || r.status === 'denied' || r.status === 'cancelled')
    .sort((a, b) => settledAt(b).localeCompare(settledAt(a)))
    .slice(0, 10);
  const shop = catalog.filter((c) => !c.archivedAt);
  const archived = catalog.filter((c) => c.archivedAt);
  const savers = (itemId: string) =>
    members.filter((m) => wishes.get(m.id) === itemId).map((m) => m.displayName);
  const rules = bonusRules.filter((r) => !r.archivedAt);
  const oldRules = bonusRules.filter((r) => r.archivedAt);
  const sub = [
    `${waiting.length} asked for`,
    toGive.length ? `${toGive.length} to give` : null,
    `${shop.length} in the shop`,
  ]
    .filter(Boolean)
    .join(' · ');

  // [PTS-01-c][D-168 (5)] A child's row opens their Points sheet: Change points, Give a penalty,
  // their latest entries and the register.
  const childRow = (
    m: Person & { earnsRewards?: boolean; archivedAt?: string | null },
    where: 'phone' | 'laptop',
  ) => {
    const p = points.get(m.id) ?? { balance: balances.get(m.id) ?? 0, entries: [] };
    const canChange = m.earnsRewards !== false && !m.archivedAt;
    const last = p.entries[0];
    return (
      <PointsSheetRow
        key={`${m.id}-${requestId}`}
        person={m}
        lead={<FaceLead person={m} />}
        title={m.displayName}
        sub={
          last
            ? `Last: ${ledgerDay(last.at, timezone, today).toLowerCase()}, ${ledgerParts(last, adminName).title} ${signed(last.amount)}`
            : 'No points yet'
        }
        end={<PointsChip points={balances.get(m.id) ?? p.balance} size="admin" />}
        label={`${m.displayName}’s points: ${pointsWord(balances.get(m.id) ?? p.balance)}`}
        sheetTitle={`${m.displayName}’s points`}
        open={adjusted?.who === m.id}
        page={adjusted?.who === m.id ? adjusted.page : undefined}
        phoneOnly={where === 'phone'}
        lapOnly={where === 'laptop'}
        change={canChange ? { requestId, back: base } : null}
        give={
          canChange && penalties.on ? { reasons: penalties.reasons, requestId, back: base } : null
        }
        head={
          <PointsHead
            name={m.displayName}
            memberId={m.id}
            points={p}
            adminName={adminName}
            timezone={timezone}
            today={today}
            adjusted={adjusted?.who === m.id ? adjusted.amount : 0}
            canChange={canChange}
          />
        }
      >
        <PointsList
          name={m.displayName}
          memberId={m.id}
          points={p}
          adminName={adminName}
          timezone={timezone}
          today={today}
          adjusted={adjusted?.who === m.id ? adjusted.amount : 0}
          canChange={canChange}
        />
      </PointsSheetRow>
    );
  };
  const registerRow = (
    <li className="fw-cell fw-cell--icon">
      <Link className="fw-cell__hit fw-press" href={registerHref()}>
        <span className="fw-cell__icon" data-tone="primary">
          <Icon name="list-check" size={20} />
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">Points register</span>
          <span className="fw-cell__sub">
            {registerCount === undefined
              ? 'Every points change, newest first'
              : `${registerCount.toLocaleString('en-US')} ${registerCount === 1 ? 'entry' : 'entries'} · every change, newest first`}
          </span>
        </span>
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </Link>
    </li>
  );

  // [PTS-05][D-168 (4)] A bonus: its words, a switch, and ⋯ with See it and Archive.
  const bonusRows = (where: 'phone' | 'laptop') => (
    <ul className="fw-group__list" role="list" aria-label="Bonus points">
      {rules.length === 0 ? (
        <li className="fw-cell">
          <div className="fw-cell__hit">
            <span className="fw-cell__text">
              <span className="fw-cell__sub">
                No bonuses yet. A streak bonus rewards keeping it up.
              </span>
            </span>
          </div>
        </li>
      ) : (
        rules.map((r) => {
          const words = describeBonus(r);
          const pay = payouts.get(r.id);
          return (
            <li
              key={r.id}
              className="fw-bonusrow"
              data-bonus={r.id}
              data-off={!r.active || undefined}
            >
              <span className="fw-cell__icon" data-tone="reward">
                <Icon name={r.ruleType === 'streak_bonus' ? 'flame' : 'sparkles'} size={20} />
              </span>
              <span className="fw-bonusrow__text">
                <strong>{words}</strong>
                <span>{bonusFacts(r, today)}</span>
                <span>
                  <Line line={payoutLine(pay, timezone, today)} />
                  {pay?.times ? (
                    <>
                      {' · '}
                      <Link
                        href={registerHref({ rule: r.id })}
                        aria-label={`${seeWords(pay.times)}: ${words}`}
                      >
                        {seeWords(pay.times)}
                      </Link>
                    </>
                  ) : null}
                </span>
              </span>
              <form action={bonusRuleAction} className="fw-bonusrow__switch">
                <button
                  type="submit"
                  name="act"
                  value={`${r.active ? 'off' : 'on'}:${r.id}`}
                  role="switch"
                  aria-checked={r.active}
                  aria-label={words}
                  className="fw-swbtn fw-press"
                >
                  <span className="fw-switch" aria-hidden="true">
                    <span className="fw-switch__knob" />
                  </span>
                </button>
              </form>
              <ItemMenu title={words} label={`More for ${words}`}>
                <p className="fw-sheetline fw-menuline">
                  <strong>
                    {bonusFacts(r, today)}
                    {r.active ? ' · on' : ''}
                  </strong>
                  <br />
                  <Line line={payoutLine(pay, timezone, today)} />
                </p>
                {pay?.times ? (
                  <section className="fw-group">
                    <ul className="fw-group__list" role="list">
                      <li className="fw-cell fw-cell--icon">
                        <Link className="fw-cell__hit fw-press" href={registerHref({ rule: r.id })}>
                          <span className="fw-cell__icon" data-tone="primary">
                            <Icon name="list-check" size={20} />
                          </span>
                          <span className="fw-cell__text">
                            <span className="fw-cell__title">See it in the register</span>
                            <span className="fw-cell__sub">Every time it paid</span>
                          </span>
                          <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                        </Link>
                      </li>
                    </ul>
                  </section>
                ) : null}
                <form action={bonusRuleAction} className="fw-group">
                  <ul className="fw-group__list" role="list">
                    <ActRow
                      icon={<Icon name="archive" size={20} />}
                      title="Archive"
                      sub="It pays nothing more; the bonuses it paid stay"
                      name="act"
                      value={`archive:${r.id}`}
                      label={`Archive: ${words}`}
                      danger
                    />
                  </ul>
                </form>
              </ItemMenu>
            </li>
          );
        })
      )}
      {where === 'laptop' ? bonusEnd(where) : null}
    </ul>
  );
  // [D-168 (4)] Pay bonuses now and Archived bonuses: the bonuses' last rows, as the mockup draws
  // them. Pay bonuses now sends its own form, outside the list (a bonus's row holds forms).
  const bonusEnd = (where: 'phone' | 'laptop') => (
    <>
      {rules.some((r) => r.active) ? (
        <ActRow
          icon={<Icon name="sync" size={20} />}
          title="Pay bonuses now"
          sub="For the days already over, as tonight would"
          label="Pay bonuses now"
          form={`pay-bonuses-${where}`}
        />
      ) : null}
      {oldRules.length > 0 ? (
        <SheetRow
          icon="archive"
          title="Archived bonuses"
          sub={<Line line={archivedBonusesLine(oldRules.map(describeBonus))} />}
          sheetTitle="Archived bonuses"
          open={open.archivedBonuses}
          phoneOnly={where === 'phone'}
          lapOnly={where === 'laptop'}
        >
          <section className="fw-group">
            <ul className="fw-group__list" role="list" aria-label="Archived bonuses">
              {oldRules.map((r) => (
                <li key={r.id} className="fw-cell">
                  <div className="fw-cell__hit">
                    <span className="fw-cell__text">
                      <span className="fw-cell__title">{describeBonus(r)}</span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </SheetRow>
      ) : null}
    </>
  );
  const payForm = (where: 'phone' | 'laptop') =>
    rules.some((r) => r.active) ? (
      <form id={`pay-bonuses-${where}`} action={applyBonusesNow} hidden />
    ) : null;
  const addBonusLink = (
    <Link
      href={`${base}?add=bonus`}
      className="fw-pagebar__btn fw-pagebar__icon fw-press"
      aria-label="Add a bonus"
      scroll={false}
    >
      <Icon name="plus" size={22} />
    </Link>
  );
  const latelyRows = (
    <ul className="fw-group__list" role="list" aria-label="Lately">
      {lately.map((r) => (
        <AskRow
          key={r.id}
          who={person(r.memberId)}
          title={`${name(r.memberId)}: ${item(r.itemId)?.title ?? 'A reward'}`}
          line={settledWords(r, timezone, today)}
        />
      ))}
    </ul>
  );

  return (
    <main className="fw-page fw-page--wide fw-plist">
      <AdminHeader current="/admin/rewards" />
      <nav className="fw-pagebar" aria-label="Rewards">
        <span className="fw-pagebar__grow" />
        <Link
          href="/admin/rewards/new"
          className="fw-pagebar__btn fw-pagebar__icon fw-press"
          aria-label="Add a reward"
        >
          <Icon name="plus" size={22} />
        </Link>
      </nav>
      <header className="fw-groc__head">
        <h1 className="fw-type-large">Rewards</h1>
        <p className="fw-type-subhead">{sub}</p>
      </header>
      {error ? (
        <Banner kind="notice">{error}</Banner>
      ) : notice ? (
        <Banner kind="info">{notice}</Banner>
      ) : null}

      <div className="fw-sidecols">
        <div>
          {/* What waits for a parent comes first, in amber (D-120; WP-133's Waiting for you). */}
          <section className="fw-group fw-group--waiting" aria-labelledby="asked-heading">
            <h2 className="fw-group__title" id="asked-heading">
              <span>Asked for · {waiting.length}</span>
            </h2>
            <form action={redemptionAction}>
              <ul className="fw-group__list" role="list" aria-label="Asked for">
                {waiting.length === 0 ? (
                  <li className="fw-cell">
                    <div className="fw-cell__hit">
                      <span className="fw-cell__text">
                        <span className="fw-cell__sub">
                          Nothing waiting. When a child asks for a reward on the board, it shows
                          here.
                        </span>
                      </span>
                    </div>
                  </li>
                ) : (
                  waiting.map((r) => {
                    const title = item(r.itemId)?.title ?? 'a reward';
                    return (
                      <AskRow
                        key={r.id}
                        who={person(r.memberId)}
                        title={`${name(r.memberId)}: ${item(r.itemId)?.title ?? 'A reward'}`}
                        line={
                          r.goalTitle
                            ? `Reached ${r.goalTitle}, ${dayAndTime(r.requestedAt, timezone)}`
                            : `${pointsWord(r.cost)} · asked ${dayAndTime(r.requestedAt, timezone)} · has ${balanceNumber(balances.get(r.memberId) ?? 0)}`
                        }
                      >
                        <Button
                          type="submit"
                          name="act"
                          value={`approve:${r.id}`}
                          variant="primary"
                          icon="check"
                          aria-label={`Approve ${title} for ${name(r.memberId)}`}
                        >
                          Approve
                        </Button>
                        <Button
                          type="submit"
                          name="act"
                          value={`deny:${r.id}`}
                          variant="ghost"
                          icon="close"
                          aria-label={`Not this time: ${title} for ${name(r.memberId)}`}
                        >
                          Not this time
                        </Button>
                      </AskRow>
                    );
                  })
                )}
              </ul>
            </form>
            <p className="fw-group__foot">
              Approving spends the points. Check the chores were really done first, if you like.
            </p>
          </section>

          {toGive.length > 0 ? (
            <section className="fw-group" aria-labelledby="give-heading">
              <h2 className="fw-group__title" id="give-heading">
                <span>To give · {toGive.length}</span>
              </h2>
              <ul className="fw-group__list" role="list" aria-label="To give">
                {toGive.map((r) => {
                  const title = item(r.itemId)?.title ?? 'a reward';
                  const who = name(r.memberId);
                  return (
                    <AskRow
                      key={r.id}
                      who={person(r.memberId)}
                      title={`${who}: ${item(r.itemId)?.title ?? 'A reward'}`}
                      line={
                        r.goalTitle
                          ? `Reached ${r.goalTitle}, ${dayAndTime(r.requestedAt, timezone)}`
                          : `${pointsWord(r.cost)} · approved ${day(r.decidedAt ?? r.requestedAt, timezone)}`
                      }
                    >
                      <form action={redemptionAction} className="fw-inline-form">
                        <Button
                          type="submit"
                          name="act"
                          value={`fulfil:${r.id}`}
                          variant="primary"
                          icon="check"
                          aria-label={`Mark ${title} given to ${who}`}
                        >
                          Given
                        </Button>
                      </form>
                      {/* [D-168 (3)] Cancel and refund under ⋯, saying what it does first. */}
                      <ItemMenu
                        title={`${item(r.itemId)?.title ?? 'A reward'} for ${who}`}
                        label={`More for ${title} for ${who}`}
                      >
                        <p className="fw-sheetline fw-menuline">
                          <strong>
                            {r.goalTitle
                              ? `Reached ${r.goalTitle} · no points spent`
                              : `Approved ${day(r.decidedAt ?? r.requestedAt, timezone)} · ${pointsWord(r.cost)} spent`}
                          </strong>
                          <br />
                          Mark it given when {who} has had it.
                        </p>
                        <form action={redemptionAction} className="fw-group">
                          <ul className="fw-group__list" role="list">
                            <ActRow
                              icon={<Icon name="undo" size={20} />}
                              title={r.goalTitle ? 'Cancel' : 'Cancel and refund'}
                              sub={
                                r.goalTitle
                                  ? 'It goes to Lately; nothing was spent, so nothing comes back'
                                  : `${who} gets the ${pointsWord(r.cost)} back; it goes to Lately`
                              }
                              name="act"
                              value={`cancel:${r.id}`}
                              label={
                                r.goalTitle
                                  ? `Cancel ${title} for ${who}`
                                  : `Cancel ${title} for ${who} and refund`
                              }
                              danger
                            />
                          </ul>
                          <p className="fw-group__foot">
                            A reward reached by a goal says Cancel: it spent no points.
                          </p>
                        </form>
                      </ItemMenu>
                    </AskRow>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <section className="fw-group" aria-labelledby="shop-heading">
            <h2 className="fw-group__title" id="shop-heading">
              <span>The shop · {shop.length}</span>
              <span className="fw-group__aside">
                <Link
                  href="/admin/rewards/new"
                  className="fw-pagebar__btn fw-pagebar__icon fw-press"
                  aria-label="Add a reward to the shop"
                >
                  <Icon name="plus" size={22} />
                </Link>
              </span>
            </h2>
            <ul className="fw-group__list" role="list" aria-label="The shop">
              {shop.length === 0 ? (
                <li className="fw-cell">
                  <div className="fw-cell__hit">
                    <span className="fw-cell__text">
                      <span className="fw-cell__sub">
                        No rewards yet. Add the first one: a treat, an outing, a privilege.
                      </span>
                    </span>
                  </div>
                </li>
              ) : (
                shop.map((c) => {
                  const who = savers(c.id);
                  return (
                    <li key={c.id} className="fw-cell fw-cell--icon fw-reward__row">
                      <Link
                        className="fw-cell__hit fw-press"
                        href={`/admin/rewards/${c.id}`}
                        aria-label={`Edit ${c.title}`}
                      >
                        <Picture item={c} />
                        <span className="fw-cell__text">
                          <span className="fw-cell__title">{c.title}</span>
                          <span className="fw-cell__sub">
                            {itemFacts(c)}
                            {c.active ? '' : ' · not in the shop now'}
                            {who.length > 0
                              ? ` · ${who.join(' and ')} ${who.length === 1 ? 'is' : 'are'} saving for it`
                              : ''}
                          </span>
                        </span>
                        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                      </Link>
                    </li>
                  );
                })
              )}
              {/* [D-168] Archived is the shop's last row, as the mockup draws it. */}
              {archived.length > 0 ? (
                <SheetRow
                  icon="archive"
                  title="Archived"
                  sub={<Line line={shopArchivedLine(archived.map((a) => a.title))} />}
                  sheetTitle="Archived rewards"
                  open={open.archived}
                >
                  <section className="fw-group">
                    <ul className="fw-group__list" role="list" aria-label="Archived rewards">
                      {archived.map((c) => (
                        <li key={c.id} className="fw-cell fw-cell--icon">
                          <div className="fw-cell__hit">
                            <Picture item={c} />
                            <span className="fw-cell__text">
                              <Link className="fw-cell__title" href={`/admin/rewards/${c.id}`}>
                                {c.title}
                              </Link>
                              <span className="fw-cell__sub">
                                {archivedWhen(c.archivedAt!, timezone)}
                              </span>
                            </span>
                            <form action={setRewardArchived} className="fw-cell__end">
                              <input type="hidden" name="id" value={c.id} />
                              <input type="hidden" name="archive" value="false" />
                              <Button
                                type="submit"
                                variant="secondary"
                                icon="undo"
                                aria-label={`Put ${c.title} back`}
                              >
                                Put back
                              </Button>
                            </form>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                </SheetRow>
              ) : null}
            </ul>
          </section>

          {/* [D-168 (2)] On a phone, Points, Bonus points and Lately are rows that open sheets. */}
          <div className="fw-phone-only">
            <section className="fw-group">
              <ul className="fw-group__list" role="list" aria-label="More on Rewards">
                <SheetRow
                  icon="star"
                  tone="reward"
                  title="Points"
                  sub={
                    pointsPeople.length
                      ? `${pointsPeople.map((m) => `${m.displayName} ${(balances.get(m.id) ?? 0) < 0 ? '−' : ''}${Math.abs(balances.get(m.id) ?? 0)}`).join(' · ')} · the register`
                      : 'The points register'
                  }
                  sheetTitle="Points"
                  open={adjusted !== null}
                  phoneOnly
                >
                  <section className="fw-group">
                    <ul className="fw-group__list" role="list" aria-label="Balances">
                      {pointsPeople.map((m) => childRow(m, 'phone'))}
                      {registerRow}
                    </ul>
                  </section>
                </SheetRow>
                <SheetRow
                  icon="flame"
                  tone="reward"
                  title="Bonus points"
                  sub={<Line line={bonusLine(bonusRules, paidTogether, timezone, today)} />}
                  sheetTitle="Bonus points"
                  open={open.bonus}
                  phoneOnly
                  action={{ label: 'Add', href: `${base}?add=bonus`, ariaLabel: 'Add a bonus' }}
                >
                  <p className="fw-sheetline">
                    Extra points paid automatically, overnight once a day is over. Each bonus is
                    paid once.
                  </p>
                  <section className="fw-group">{bonusRows('phone')}</section>
                  {/* On a phone, as the mockup draws it: a card of their own under the bonuses. */}
                  {rules.some((r) => r.active) || oldRules.length > 0 ? (
                    <section className="fw-group">
                      <ul className="fw-group__list" role="list">
                        {bonusEnd('phone')}
                      </ul>
                    </section>
                  ) : null}
                  {payForm('phone')}
                </SheetRow>
                {lately.length > 0 ? (
                  <SheetRow
                    icon="clock"
                    title="Lately"
                    sub={
                      <Line
                        line={latelyLine(
                          lately,
                          (id) => item(id)?.title ?? 'A reward',
                          name,
                          timezone,
                          today,
                        )}
                      />
                    }
                    sheetTitle="Lately"
                    phoneOnly
                  >
                    <section className="fw-group">{latelyRows}</section>
                  </SheetRow>
                ) : null}
              </ul>
            </section>
          </div>
        </div>

        {/* [D-168 (2)] On a laptop they stand open beside the list. */}
        <div className="fw-sidecols__side fw-lap-only">
          <section className="fw-group" aria-labelledby="points-heading">
            <h2 className="fw-group__title" id="points-heading">
              <span>Points</span>
            </h2>
            <ul className="fw-group__list" role="list" aria-label="Balances">
              {pointsPeople.map((m) => childRow(m, 'laptop'))}
              {registerRow}
            </ul>
          </section>
          <section className="fw-group" id="bonus" aria-labelledby="bonus-heading">
            <h2 className="fw-group__title" id="bonus-heading">
              <span>Bonus points</span>
              <span className="fw-group__aside">{addBonusLink}</span>
            </h2>
            {bonusRows('laptop')}
            <p className="fw-group__foot">
              Extra points paid automatically, overnight once a day is over. Each bonus is paid
              once.
            </p>
          </section>
          {payForm('laptop')}
          {lately.length > 0 ? (
            <section className="fw-group" aria-labelledby="lately-heading">
              <h2 className="fw-group__title" id="lately-heading">
                <span>Lately</span>
              </h2>
              {latelyRows}
            </section>
          ) : null}
        </div>
      </div>
      {addBonus ? (
        <RouteSheet
          title="Add a bonus"
          closeHref={base}
          action={{ label: 'Add', form: BONUS_FORM }}
        >
          <div className="fw-sheetform">
            <BonusForm today={today} formId={BONUS_FORM} />
          </div>
        </RouteSheet>
      ) : null}
    </main>
  );
}
