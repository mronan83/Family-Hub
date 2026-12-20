import {
  Avatar,
  type AvatarKey,
  Banner,
  Button,
  Icon,
  type IconName,
  type MemberColor,
} from '@familywise/ui';
import Link from 'next/link';
import { day } from '@/lib/format';
import { daysWord, duration, heatmapWeeks, type Insights, percent } from '@/lib/history';
import { checkingLine, dayByDayLine, missedLine, tagLine } from '@/lib/insight-facts';
import type { FoldLine } from '@/lib/setup-facts';
import { SheetRow } from '../groceries/sheets';

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

const CLASS_WORDS = {
  good: { label: 'Good day', icon: 'check' },
  bad: { label: 'Bad day', icon: 'close' },
  open: { label: 'Waiting for a parent', icon: 'hourglass' },
  neutral: { label: 'Nothing that counted', icon: null },
} as const satisfies Record<string, { label: string; icon: IconName | null }>;

/** A folded header's line as a row's plain words (WP-137: a row's line is not bold). */
const words = (line: FoldLine) => line.map((p) => (typeof p === 'string' ? p : p.b)).join('');

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Wed, Oct 7" for a household-local date. */
const dateLabel = (iso: string) => day(`${iso}T12:00:00Z`, 'UTC');

export interface InsightsMember {
  id: string;
  name: string;
  avatarKey?: AvatarKey | null;
  color?: MemberColor;
}

/**
 * [RWD-12][US-408] A parent's insights for one member (WP-17, D-55): their runs of good and bad days,
 * how much of what counted they did, a day heatmap, what they miss most, completion by tag, and how
 * often a parent unchecks or sends back their check-offs, to inform the approval switch. Parent
 * words: "bad" is allowed here (06 §2), never on the board. [RWD-12-d][D-170 (11)] As a grouped list
 * (WP-137): whose as faces and the range as 7, 30 and 90 days, both still links; Streaks and Done
 * open; Day by day, Missed most, By tag, Checking and History rows with their finding that open
 * sheets, on a laptop too (Day by day's table needs the width); Rebuild from history in History's
 * sheet, open again after a rebuild with how it went.
 */
export function InsightsView({
  members,
  memberId,
  range,
  insights,
  weekStart,
  notice,
  basePath,
  rebuild,
  rebuilt = false,
}: {
  members: InsightsMember[];
  memberId: string;
  range: Range;
  insights: Insights;
  weekStart: number;
  notice: string | null;
  basePath: string;
  rebuild?: (form: FormData) => Promise<void>;
  /** After a rebuild: History's sheet comes back open, with the notice in it. */
  rebuilt?: boolean;
}) {
  const name = members.find((m) => m.id === memberId)?.name ?? 'This member';
  const href = (member: string, days: Range) => `${basePath}?member=${member}&days=${days}`;
  const s = insights.streaks;
  const t = insights.trust;
  const judged = t.approved + t.sent_back;
  const weeks = heatmapWeeks(insights.days, insights.from, insights.to, weekStart);
  const order = [...WEEKDAYS.slice(weekStart), ...WEEKDAYS.slice(0, weekStart)];

  return (
    <>
      <header className="fw-groc__head">
        <h1 className="fw-type-large" id="insights-heading">
          Insights
        </h1>
        <p className="fw-type-subhead">
          {s.through
            ? `${name}’s days from ${dateLabel(insights.from)} to ${dateLabel(insights.to)}. Today is added once it closes.`
            : `${name} has no days to show yet: history starts with their first routine.`}
        </p>
      </header>
      {notice && !rebuilt ? <Banner kind="notice">{notice}</Banner> : null}
      <div className="fw-insights__pick">
        <nav aria-label="Member" className="fw-faces fw-insights__faces">
          {members.map((m) => (
            <Link
              key={m.id}
              href={href(m.id, range)}
              className="fw-faces__one fw-press"
              aria-current={m.id === memberId ? 'page' : undefined}
            >
              <span className="fw-faces__face">
                <Avatar
                  name={m.name}
                  avatarKey={m.avatarKey ?? null}
                  color={m.color ?? 'member-1'}
                  size={48}
                  decorative
                />
                <span className="fw-faces__tick" aria-hidden="true">
                  <Icon name="check" size={13} />
                </span>
              </span>
              {m.name}
            </Link>
          ))}
        </nav>
        <nav aria-label="Range" className="fw-segmented fw-insights__range">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={href(memberId, r)}
              className="fw-segmented__opt fw-press"
              aria-current={r === range ? 'page' : undefined}
            >
              {r} days
            </Link>
          ))}
        </nav>
      </div>

      <div className="fw-sidecols">
        <div>
          <section className="fw-group" aria-labelledby="streaks-heading">
            <h2 className="fw-group__title" id="streaks-heading">
              <span>Streaks</span>
            </h2>
            <div className="fw-group__list fw-insights__box">
              <dl className="fw-insights__stats fw-insights__stats--three">
                <div>
                  <dt>Good run now</dt>
                  <dd>
                    {s.current_kind === 'good' ? daysWord(s.current_length) : '0 days'}
                    {s.current_kind === 'bad' ? (
                      <span className="fw-muted">
                        {' '}
                        (bad streak of {daysWord(s.current_length)})
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt>Best good run</dt>
                  <dd>{daysWord(s.best_good)}</dd>
                </div>
                <div>
                  <dt>Longest bad streak</dt>
                  <dd>{daysWord(s.longest_bad)}</dd>
                </div>
              </dl>
            </div>
            <p className="fw-group__foot">
              Over all of {name}’s history. A day with nothing that counted, or one still waiting
              for a parent, neither adds to a run nor breaks it.
            </p>
          </section>

          <section className="fw-group" aria-labelledby="rate-heading">
            <h2 className="fw-group__title" id="rate-heading">
              <span>Done</span>
            </h2>
            <div className="fw-group__list fw-insights__box">
              <p className="fw-insights__big">
                {percent(insights.rate.done, insights.rate.counted)}
                <span className="fw-muted">
                  {' '}
                  {insights.rate.done} of {insights.rate.counted} routines that counted
                </span>
              </p>
              <Meter done={insights.rate.done} counted={insights.rate.counted} />
            </div>
            <p className="fw-group__foot">
              Skipped routines, and ones someone else did, don’t count.
            </p>
          </section>
        </div>

        <div>
          <section className="fw-group" aria-labelledby="more-heading">
            <h2 className="fw-group__title" id="more-heading">
              <span>More about {name}</span>
            </h2>
            <ul className="fw-group__list" role="list">
              <SheetRow
                icon="heatmap"
                tone="primary"
                title="Day by day"
                sub={words(dayByDayLine(insights.days, weekStart))}
                sheetTitle="Day by day"
              >
                <section className="fw-group">
                  <div className="fw-group__list fw-insights__box">
                    <div className="fw-insights__heat-wrap">
                      <table className="fw-heat" aria-label="Day by day">
                        <thead>
                          <tr>
                            {order.map((d) => (
                              <th key={d} scope="col">
                                {d}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {weeks.map((week, i) => (
                            <tr key={i}>
                              {week.map((cell, j) => {
                                if (!cell)
                                  return <td key={j} className="fw-heat__cell" data-class="none" />;
                                const cls = 'empty' in cell ? 'neutral' : cell.class;
                                const words = CLASS_WORDS[cls];
                                const detail =
                                  'empty' in cell
                                    ? 'no routines'
                                    : `${cell.done} done of ${cell.scheduled}${cell.missed ? `, ${cell.missed} missed` : ''}`;
                                return (
                                  <td
                                    key={j}
                                    className="fw-heat__cell"
                                    data-class={cls}
                                    title={`${dateLabel(cell.date)}: ${words.label}, ${detail}`}
                                  >
                                    {words.icon ? <Icon name={words.icon} size={16} /> : null}
                                    <span className="fw-visually-hidden">
                                      {dateLabel(cell.date)}: {words.label}, {detail}
                                    </span>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <ul className="fw-insights__legend" aria-label="Key">
                      {(['good', 'bad', 'open', 'neutral'] as const).map((c) => (
                        <li key={c}>
                          <span className="fw-heat__cell" data-class={c} aria-hidden="true">
                            {CLASS_WORDS[c].icon ? (
                              <Icon name={CLASS_WORDS[c].icon} size={16} />
                            ) : null}
                          </span>
                          {CLASS_WORDS[c].label}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="fw-group__foot">{words(dayByDayLine(insights.days, weekStart))}.</p>
                </section>
              </SheetRow>
              <SheetRow
                icon="x-circle"
                tone="primary"
                title="Missed most"
                sub={words(missedLine(insights.most_missed))}
                sheetTitle="Missed most"
              >
                <section className="fw-group">
                  <ul className="fw-group__list" role="list" aria-label="Missed most">
                    {insights.most_missed.length === 0 ? (
                      <li className="fw-cell">
                        <div className="fw-cell__hit">
                          <span className="fw-cell__text">
                            <span className="fw-cell__sub">Nothing missed in these days.</span>
                          </span>
                        </div>
                      </li>
                    ) : (
                      insights.most_missed.map((m) => (
                        <li key={m.chore_id} className="fw-cell">
                          <div className="fw-cell__hit">
                            <span className="fw-cell__text">
                              <span className="fw-cell__title">{m.title}</span>
                              <span className="fw-cell__sub">
                                missed {m.missed === 1 ? 'once' : `${m.missed} times`}
                              </span>
                            </span>
                          </div>
                        </li>
                      ))
                    )}
                  </ul>
                </section>
              </SheetRow>
              <SheetRow
                icon="tag"
                tone="primary"
                title="By tag"
                sub={words(tagLine(insights.by_tag))}
                sheetTitle="By tag"
              >
                <section className="fw-group">
                  <ul className="fw-group__list" role="list" aria-label="By tag">
                    {insights.by_tag.length === 0 ? (
                      <li className="fw-cell">
                        <div className="fw-cell__hit">
                          <span className="fw-cell__text">
                            <span className="fw-cell__sub">No tagged routines in these days.</span>
                          </span>
                        </div>
                      </li>
                    ) : (
                      insights.by_tag.map((g) => (
                        <li key={g.tag_id} className="fw-cell">
                          <div className="fw-cell__hit fw-insights__tag">
                            <span className="fw-cell__text">
                              <span className="fw-cell__title">{g.name}</span>
                              <span className="fw-cell__sub">
                                {' '}
                                {percent(g.done, g.counted)} · {g.done} of {g.counted}
                              </span>
                            </span>
                            <Meter done={g.done} counted={g.counted} />
                          </div>
                        </li>
                      ))
                    )}
                  </ul>
                </section>
              </SheetRow>
              <SheetRow
                icon="shield-check"
                tone="primary"
                title="Checking"
                sub={words(checkingLine(t))}
                sheetTitle="Checking"
              >
                <section className="fw-group">
                  <div className="fw-group__list fw-insights__box">
                    <dl className="fw-insights__stats">
                      <div>
                        <dt>Check-offs</dt>
                        <dd>{t.checkoffs}</dd>
                      </div>
                      <div>
                        <dt>Unchecked by a parent</dt>
                        <dd>
                          {t.unchecked}{' '}
                          <span className="fw-muted">({percent(t.unchecked, t.checkoffs)})</span>
                        </dd>
                      </div>
                      <div>
                        <dt>Sent back</dt>
                        <dd>
                          {t.sent_back} of {judged}{' '}
                          <span className="fw-muted">({percent(t.sent_back, judged)})</span>
                        </dd>
                      </div>
                      <div>
                        <dt>Time to check</dt>
                        <dd>{duration(t.median_verify_seconds)}</dd>
                      </div>
                    </dl>
                  </div>
                  <p className="fw-group__foot">
                    {name}’s own check-offs in these days, and what a parent did next. Few unchecked
                    or sent back suggests check-offs can count straight away; many suggests they
                    should wait for a parent (the switch is in Settings, Family options).
                  </p>
                </section>
              </SheetRow>
              {rebuild ? (
                <SheetRow
                  icon="sync"
                  tone="primary"
                  title="History"
                  sub={notice ? 'Rebuild from history' : 'Up to date · rebuild from history'}
                  sheetTitle="History"
                  open={rebuilt}
                >
                  {rebuilt && notice ? (
                    <div className="fw-sheetpad">
                      <Banner kind={notice.startsWith('History rebuilt') ? 'info' : 'notice'}>
                        {notice}
                      </Banner>
                    </div>
                  ) : null}
                  <p className="fw-sheetline fw-menuline">
                    Kept up to date each hour from every check-off. Rebuilding reads it all again;
                    the same check-offs always give the same history.
                  </p>
                  <form action={rebuild} className="fw-sheetpad">
                    <input type="hidden" name="memberId" value={memberId} />
                    <input type="hidden" name="days" value={range} />
                    <Button type="submit" variant="secondary" icon="sync">
                      Rebuild from history
                    </Button>
                  </form>
                </SheetRow>
              ) : null}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

function Meter({ done, counted }: { done: number; counted: number }) {
  const pct = counted === 0 ? 0 : Math.round((done / counted) * 100);
  return (
    <span className="fw-insights__meter" aria-hidden="true">
      <span style={{ width: `${pct}%` }} />
    </span>
  );
}
