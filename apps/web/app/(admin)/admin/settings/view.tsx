import { Icon } from '@familywise/ui';
import Link from 'next/link';
import { HELP_HREF, type SettingsGroup, SETTINGS_GROUPS } from '@/lib/admin-nav';
import type { StatusLine } from '@/lib/settings-status';
import { AdminHeader } from '../header';
import type { NavWho } from '../nav';

/** [NFR-15][D-170 (1)] How a page stands, under its name: a warning in amber with its sign. */
function StatusSub({ line }: { line: StatusLine }) {
  return (
    <span className="fw-cell__sub fw-setstat" data-warn={line.warn || undefined}>
      {line.warn ? <Icon name="warning" size={16} /> : null}
      {line.text}
    </span>
  );
}

function SettingsGroupList({
  group,
  status,
}: {
  group: SettingsGroup;
  status: Record<string, StatusLine>;
}) {
  const id = `settings-${group.label.toLowerCase().replaceAll(' ', '-')}`;
  return (
    <section className="fw-group" role="listitem" aria-labelledby={id}>
      <h2 className="fw-group__title" id={id}>
        <span>{group.label}</span>
      </h2>
      <ul className="fw-group__list" role="list" aria-labelledby={id}>
        {group.pages.map((p) => {
          const line = status[p.href];
          return (
            <li key={p.href} className="fw-cell fw-cell--icon">
              <Link href={p.href} className="fw-cell__hit fw-press">
                <span className="fw-cell__icon" data-tone="primary">
                  <Icon name={p.icon} size={20} />
                </span>
                <span className="fw-cell__text">
                  <span className="fw-cell__title">{p.label}</span>
                  {line ? (
                    <StatusSub line={line} />
                  ) : p.href === HELP_HREF ? (
                    <span className="fw-cell__sub">{p.what}</span>
                  ) : null}
                </span>
                <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
              </Link>
            </li>
          );
        })}
      </ul>
      {group.foot ? <p className="fw-group__foot">{group.foot}</p> : null}
    </section>
  );
}

/**
 * [NFR-15][US-107] Settings (WP-51, D-81): the pages set once and left alone, each with how it stands
 * now. [D-170 (1)] One grouped list (WP-137): The family, Boards and phones, Behind the scenes and
 * Help; each row its page's icon, name and line, a warning in amber with its sign; on a laptop the
 * last two groups sit beside the first two. The whole is one list of groups, named Settings.
 */
export function SettingsView({
  status,
  waiting,
  who,
}: {
  /** Each page's line, by its href. */
  status: Record<string, StatusLine>;
  /** For a dev page; the live page leaves them to the header. */
  waiting?: number;
  who?: NavWho | null;
}) {
  const [a, b, c, d] = SETTINGS_GROUPS;
  return (
    <main className="fw-page fw-page--wide fw-setpage">
      <AdminHeader current="/admin/settings" waiting={waiting} who={who} />
      <header className="fw-groc__head">
        <h1 className="fw-type-large">Settings</h1>
        <p className="fw-type-subhead">
          How FamilyWise is set up for your family. Most of it is set once and left alone.
        </p>
      </header>
      <div className="fw-sidecols" role="list" aria-label="Settings">
        <div>
          <SettingsGroupList group={a!} status={status} />
          <SettingsGroupList group={b!} status={status} />
        </div>
        <div>
          <SettingsGroupList group={c!} status={status} />
          <SettingsGroupList group={d!} status={status} />
        </div>
      </div>
    </main>
  );
}
