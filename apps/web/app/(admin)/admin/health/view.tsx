import { Banner, Icon } from '@familywise/ui';
import Link from 'next/link';
import { dayAndTime } from '@/lib/format';
import { JOB_STATES, jobLabel, type JobState, type UsageLine } from '@/lib/health';
import { errorsLine, type FoldLine, jobsFacts, usageFacts } from '@/lib/setup-facts';
import { AdminHeader } from '../header';
import type { NavWho } from '../nav';

export interface JobRow {
  job_type: string;
  state: JobState;
  last_ok_at: string | null;
  last_run_at: string | null;
  message: string | null;
}

export interface ErrorRow {
  occurred_at: string;
  route: string | null;
  kind: string;
  message: string;
}

/** The page reads this many server errors at most. */
export const ERROR_LIMIT = 20;

/** A folded header's line as a group's plain words (WP-137). */
const words = (line: FoldLine) => line.map((p) => (typeof p === 'string' ? p : p.b)).join('');

/** A job's icon and tone at the row's start, by its state: in amber when it needs a look. */
const JOB_TONE: Record<JobState, 'primary' | 'reward' | 'plain'> = {
  ok: 'primary',
  running: 'primary',
  stale: 'reward',
  failing: 'reward',
  never: 'plain',
};

/**
 * [NFR-07][NFR-08] System Health (WP-42, D-42): this household's background jobs and server errors,
 * and the deployment's usage against the Free-plan limits. [NFR-07-a][D-170 (11)] Read only, as
 * grouped lists (WP-137): what needs a look on top; Background jobs as rows with their state at the
 * row's end; Server errors and Usage as groups, beside the jobs on a laptop.
 */
export function HealthView({
  jobs,
  errors,
  usage,
  demo,
  broken,
  tz,
  waiting,
  who,
}: {
  jobs: JobRow[];
  errors: ErrorRow[];
  usage: { lines: UsageLine[]; vercelReadAt: string | null; vercelStale: boolean };
  /** The demo family: production's jobs leave it alone (D-62). */
  demo: boolean;
  /** Calendars that can't sync, by name. */
  broken: string[];
  tz: string;
  waiting?: number;
  who?: NavWho | null;
}) {
  const failing = jobs.filter((j) => j.state === 'failing' || j.state === 'stale');
  const near = usage.lines.filter((l) => l.warn);
  const jobFacts = jobsFacts(jobs.map((j) => ({ label: jobLabel(j.job_type), state: j.state })));
  const usageFact = usageFacts(usage.lines);
  const none = (words: string) => (
    <li className="fw-cell">
      <div className="fw-cell__hit">
        <span className="fw-cell__text">
          <span className="fw-cell__sub">{words}</span>
        </span>
      </div>
    </li>
  );
  return (
    <main className="fw-page fw-page--wide fw-plist fw-health">
      <AdminHeader current="/admin/health" waiting={waiting} who={who} />
      <header className="fw-groc__head">
        <h1 className="fw-type-large" id="health-heading">
          System health
        </h1>
        <p className="fw-type-subhead">
          Whether calendars, menus and the nightly jobs are running.
        </p>
      </header>
      <div className="fw-health__verdict">
        {failing.length === 0 && near.length === 0 && broken.length === 0 ? (
          <Banner kind="info">Everything is running normally.</Banner>
        ) : null}
        {failing.length > 0 ? (
          <Banner kind="stale">
            {failing.length === 1 ? 'A background job needs' : 'Background jobs need'} attention:{' '}
            {failing.map((j) => jobLabel(j.job_type)).join(', ')}.
          </Banner>
        ) : null}
        {broken.length > 0 ? (
          <Banner kind="notice">
            {broken.length === 1 ? 'A calendar can’t sync' : 'Calendars can’t sync'}:{' '}
            {broken.join(', ')}. The board keeps their last good events; see{' '}
            <Link href="/admin/calendars">Calendars</Link> for what to do.
          </Banner>
        ) : null}
        {near.length > 0 ? (
          <Banner kind="stale">
            Near a Free-plan limit: {near.map((l) => l.label).join(', ')}. See Usage.
          </Banner>
        ) : null}
      </div>

      <div className="fw-sidecols">
        <div>
          <section className="fw-group" aria-labelledby="jobs-heading">
            <h2 className="fw-group__title" id="jobs-heading">
              <span>Background jobs</span>
            </h2>
            <ul className="fw-group__list" role="list" aria-label="Background jobs">
              {jobs.length === 0
                ? none('No background jobs are scheduled yet.')
                : jobs.map((j) => (
                    <li
                      key={j.job_type}
                      className="fw-cell fw-cell--icon fw-health__job"
                      data-state={j.state}
                    >
                      <div className="fw-cell__hit">
                        <span className="fw-cell__icon" data-tone={JOB_TONE[j.state]}>
                          <Icon
                            name={
                              JOB_TONE[j.state] === 'reward' ? 'warning' : JOB_STATES[j.state].icon
                            }
                            size={20}
                          />
                        </span>
                        <span className="fw-cell__text">
                          <span className="fw-cell__title">{jobLabel(j.job_type)}</span>
                          <span className="fw-cell__sub">
                            {j.last_ok_at
                              ? `Last worked ${dayAndTime(j.last_ok_at, tz)}`
                              : 'Has not worked yet'}
                          </span>
                          {j.message ? (
                            <span className="fw-cell__sub fw-health__message">{j.message}</span>
                          ) : null}
                        </span>
                        <span className="fw-cell__end fw-health__state">
                          {JOB_STATES[j.state].label}
                        </span>
                      </div>
                    </li>
                  ))}
            </ul>
            <p className="fw-group__foot">
              {words(jobFacts.line)}
              {demo
                ? '. The background jobs leave the demo family alone, so here they show as not run yet. In a real household they run on schedule.'
                : null}
            </p>
          </section>
        </div>

        <div>
          <section className="fw-group" aria-labelledby="errors-heading">
            <h2 className="fw-group__title" id="errors-heading">
              <span>Server errors</span>
            </h2>
            <ul className="fw-group__list" role="list" aria-label="Server errors">
              {errors.length === 0
                ? none('No server errors for your household in the last 30 days.')
                : errors.map((e, i) => (
                    <li key={`${e.occurred_at}-${i}`} className="fw-cell fw-cell--icon">
                      <div className="fw-cell__hit">
                        <span className="fw-cell__icon" data-tone="plain">
                          <Icon name="circle-alert" size={20} />
                        </span>
                        <span className="fw-cell__text">
                          <span className="fw-cell__title fw-health__route">
                            {e.route ?? e.kind}
                          </span>
                          <span className="fw-cell__sub">
                            {dayAndTime(e.occurred_at, tz)} · {e.message}
                          </span>
                        </span>
                      </div>
                    </li>
                  ))}
            </ul>
            <p className="fw-group__foot">
              {`${words(
                errorsLine(
                  errors.map((e) => e.occurred_at),
                  ERROR_LIMIT,
                  tz,
                ),
              )} · newest first; older ones are removed.`}
            </p>
          </section>

          <section className="fw-group" aria-labelledby="usage-heading">
            <h2 className="fw-group__title" id="usage-heading">
              <span>Usage</span>
            </h2>
            {usage.vercelStale ? (
              <Banner kind="stale">
                {usage.vercelReadAt
                  ? `Vercel usage was last read ${dayAndTime(usage.vercelReadAt, tz)}. The usage workflow reads it daily.`
                  : 'Vercel usage has not been read yet. The usage workflow reads it daily.'}
              </Banner>
            ) : null}
            <ul className="fw-group__list" role="list" aria-label="Usage">
              {usage.lines.map((l) => (
                <li key={l.label} className="fw-cell fw-usage" data-warn={l.warn || undefined}>
                  <div className="fw-cell__hit fw-usage__row">
                    <span className="fw-usage__top">
                      <span className="fw-cell__title">{l.label}</span>
                      {l.share !== null ? (
                        <span className="fw-cell__sub fw-usage__pct">
                          {Math.round(l.share * 100)}% of the free plan
                        </span>
                      ) : null}
                    </span>
                    {l.share !== null ? (
                      <span className="fw-usage__bar" aria-hidden="true">
                        <span style={{ width: `${Math.min(100, Math.round(l.share * 100))}%` }} />
                      </span>
                    ) : null}
                    <span className="fw-cell__sub">
                      {l.text}
                      {l.ours !== null ? ` · FamilyWise ${l.ours}` : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="fw-group__foot">
              {words(usageFact.line)}. Against the free plans’ monthly limits. Vercel’s limits are
              shared by every project on the account; FamilyWise’s own share is shown beside each.
              {usage.vercelReadAt && !usage.vercelStale
                ? ` Vercel usage read ${dayAndTime(usage.vercelReadAt, tz)}.`
                : ''}
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
