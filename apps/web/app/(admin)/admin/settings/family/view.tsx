import { Avatar, type AvatarKey, Banner, Icon, type MemberColor } from '@familywise/ui';
import type { ComponentProps } from 'react';
import { switchDay, WEEK_DAYS } from '@/lib/setup-facts';
import type { InviteState } from '../../actions';
import { setApprovalMode, setWeekStart } from '../../actions';
import { AdminHeader } from '../../header';
import type { NavWho } from '../../nav';
import { WeatherBanner, WeatherSection } from '../../weather-section';
import { InviteAdmin, InviteMenu } from '../../invite-form';
import { CheckOffs, FieldSheet, WeekDays } from './parts';
import { type FamilySheet, familyOpen, inviteLine } from './words';

export { familyOpen, type FamilySheet };

export { WEEK_DAYS, switchDay };

export const FAMILY_NOTICES: Record<string, { kind: 'info' | 'notice'; text: string }> = {
  'approval-on': {
    kind: 'info',
    text: 'Check-offs now wait for a parent. Ones already done stay done.',
  },
  'approval-off': {
    kind: 'info',
    text: 'Check-offs now count straight away. Any already waiting stay in Today for you to decide.',
  },
  'week-saved': { kind: 'info', text: 'Saved. The new start day begins with the next week.' },
  'week-kept': { kind: 'info', text: 'The week keeps its start day.' },
  failed: { kind: 'notice', text: 'That didn’t save. Try again in a moment.' },
};

export interface FamilyFacts {
  name: string;
  timezone: string;
  email: string;
  weekStart: number;
  /** A change waiting for the next week. */
  weekStartNext: { day: number; on: string } | null;
  approvalMode: 'on' | 'off';
  /** Each admin by the name of the member that is theirs, else their email, with its face. */
  admins: {
    userId: string;
    email: string;
    name: string;
    role: string;
    avatarKey?: AvatarKey | null;
    color?: MemberColor;
  }[];
  /**
   * `expiresAt` is when it runs out; `expires` says it in words. `sent` is the day it was made, and
   * `by` who made it, when known.
   */
  invites: {
    id: string;
    email: string;
    expires: string;
    expiresAt: string;
    sent?: string;
    by?: string | null;
  }[];
}

/**
 * [ACC-08][US-110] Family options (WP-57, D-84): the household's options in one place in Settings —
 * the week's start day, how check-offs count, the weather on the boards, and who manages the family.
 * [ACC-08-a][ACC-03-a][D-170 (8)] As grouped lists (WP-137): The week a row that opens the days,
 * Keep on its own row while a change waits; Check-offs two rows with a check; Weather; Admins as rows
 * with + for Invite an admin; Waiting to join in amber, each invite's ⋯ with Copy link and Cancel
 * invite. A single choice applies as it is tapped (D-170 (3)). On a laptop the admins sit beside.
 */
export function FamilyView({
  facts,
  weather,
  notice,
  open = null,
  now = new Date(),
  waiting,
  who,
  shownLink,
}: {
  facts: FamilyFacts;
  weather: ComponentProps<typeof WeatherSection> & {
    notice: ComponentProps<typeof WeatherBanner>['notice'];
  };
  notice?: string | null;
  /** A sheet open at first. */
  open?: FamilySheet | null;
  /** For the weather's "Not updated since"; a dev page fixes it. */
  now?: Date;
  /** For a dev page; the live page leaves them to the header. */
  waiting?: number;
  who?: NavWho | null;
  /** A dev page's link already made, in Invite an admin or an invite's ⋯. */
  shownLink?: InviteState;
}) {
  const n = notice ? FAMILY_NOTICES[notice] : undefined;
  const next = facts.weekStartNext;
  const { notice: weatherNotice, ...weatherProps } = weather;
  const now_ = WEEK_DAYS[facts.weekStart]!;
  return (
    <main className="fw-page fw-page--wide fw-setpage">
      <AdminHeader current="/admin/settings/family" waiting={waiting} who={who} />
      <header className="fw-groc__head">
        <h1 className="fw-type-large">Family options</h1>
        <p className="fw-type-subhead">
          {facts.name} · {facts.timezone.replaceAll('_', ' ')} · Signed in as {facts.email}
        </p>
      </header>
      {n ? <Banner kind={n.kind}>{n.text}</Banner> : null}
      <WeatherBanner notice={weatherNotice} />

      <div className="fw-sidecols">
        <div>
          <section className="fw-group" id="week" aria-labelledby="week-heading">
            <h2 className="fw-group__title" id="week-heading">
              <span>The week</span>
            </h2>
            <ul className="fw-group__list" role="list">
              <FieldSheet
                label="Starts on"
                value={now_}
                rowLabel={`The week starts on ${now_}`}
                sheetTitle="The week starts on"
                open={open === 'week'}
              >
                <WeekDays
                  days={WEEK_DAYS}
                  chosen={next ? next.day : facts.weekStart}
                  keep={now_}
                  action={setWeekStart}
                />
              </FieldSheet>
              {next ? (
                <li className="fw-cell">
                  <div className="fw-cell__hit">
                    <span className="fw-cell__text">
                      <span className="fw-cell__title">
                        From {switchDay(next.on)}, it starts on {WEEK_DAYS[next.day]}
                      </span>
                    </span>
                    <span className="fw-cell__end">
                      <form action={setWeekStart}>
                        <button
                          type="submit"
                          name="keep"
                          value={facts.weekStart}
                          className="fw-btn fw-btn--secondary fw-press fw-setuse"
                        >
                          Keep {now_}
                        </button>
                      </form>
                    </span>
                  </div>
                </li>
              ) : null}
            </ul>
            <p className="fw-group__foot">
              A change starts with the next week, so this week’s goals and streaks stay as they are.
            </p>
          </section>

          <section className="fw-group" id="check-offs" aria-labelledby="approval-heading">
            <h2 className="fw-group__title" id="approval-heading">
              <span>Check-offs</span>
            </h2>
            <CheckOffs mode={facts.approvalMode} action={setApprovalMode} />
            <p className="fw-group__foot">When a child checks something off on the board.</p>
          </section>

          <WeatherSection
            {...weatherProps}
            now={now}
            open={open === 'place' ? 'place' : open === 'stop' ? 'stop' : null}
          />
        </div>

        <div className="fw-sidecols__side">
          <section className="fw-group" id="admins" aria-labelledby="admins-heading">
            <h2 className="fw-group__title" id="admins-heading">
              <span>Admins</span>
              <span className="fw-group__aside">
                <InviteAdmin open={open === 'invite'} shown={shownLink} />
              </span>
            </h2>
            <ul className="fw-group__list" role="list" aria-label="Admins">
              {facts.admins.map((a) => (
                <li key={a.userId} className="fw-cell fw-cell--icon">
                  <div className="fw-cell__hit">
                    <Avatar
                      name={a.name}
                      avatarKey={a.avatarKey ?? null}
                      color={a.color}
                      size={36}
                      decorative
                    />
                    <span className="fw-cell__text">
                      <span className="fw-cell__title">{a.name}</span>
                      <span className="fw-cell__sub">
                        {a.role === 'owner' ? 'Owner' : 'Admin'}
                        {a.name !== a.email ? ` · ${a.email}` : ''}
                      </span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {facts.invites.length > 0 ? (
            <section
              className="fw-group fw-group--waiting"
              id="invites"
              aria-labelledby="invites-heading"
            >
              <h2 className="fw-group__title" id="invites-heading">
                <span>Waiting to join</span>
              </h2>
              <ul className="fw-group__list" role="list" aria-label="Open invites">
                {facts.invites.map((i, k) => (
                  <li key={i.id} className="fw-cell fw-cell--icon">
                    <div className="fw-cell__hit">
                      <span className="fw-cell__icon" data-tone="reward">
                        <Icon name="mail" size={20} />
                      </span>
                      <span className="fw-cell__text">
                        <span className="fw-cell__title">{i.email}</span>
                        <span className="fw-cell__sub">Runs out {i.expires}</span>
                      </span>
                      <span className="fw-cell__end">
                        <InviteMenu
                          id={i.id}
                          email={i.email}
                          line={inviteLine(i)}
                          open={
                            k > 0
                              ? null
                              : open === 'invite-more'
                                ? 'menu'
                                : open === 'invite-cancel'
                                  ? 'cancel'
                                  : null
                          }
                          shown={k === 0 && open === 'invite-more' ? shownLink : undefined}
                        />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="fw-group__foot">
                They join by opening their link and signing in with this email.
              </p>
            </section>
          ) : null}
        </div>
      </div>
    </main>
  );
}
