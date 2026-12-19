// [NFR-13][D-168] The rows WP-136 adds on top of WP-132's group and WP-133 to 135's rows: a request that
// waits on a parent (a face, its words, then one filled button and the other choice), and an amount at
// a row's end (+ in green, − and what is owed in plum, D-156 (6)).
import { Avatar, type AvatarKey, Icon, type MemberColor } from '@familywise/ui';
import type { ReactNode } from 'react';

/**
 * [D-168 (1)] A request that waits on a parent, as Today's Waiting for you (WP-133): the child's face,
 * what and when, then its buttons under the words: Approve or Given filled, the other choice as text,
 * and ⋯ at the end when there is more.
 */
export function AskRow({
  who,
  title,
  line,
  children,
}: {
  who: { displayName: string; avatarKey: AvatarKey | null; color: MemberColor } | undefined;
  title: ReactNode;
  line: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="fw-askrow">
      {who ? (
        <Avatar
          name={who.displayName}
          avatarKey={who.avatarKey}
          color={who.color}
          size={40}
          decorative
        />
      ) : null}
      <span className="fw-askrow__main">
        <strong>{title}</strong>
        <span className="fw-askrow__line">{line}</span>
        {children ? <span className="fw-askrow__btns">{children}</span> : null}
      </span>
    </li>
  );
}

/** An amount at a row's end: "+5", "−60", "+$1 owed". */
export function Amount({ label, negative = false }: { label: string; negative?: boolean }) {
  return <span className={`fw-amount${negative ? ' fw-amount--neg' : ''}`}>{label}</span>;
}

/**
 * [D-168 (3)] A row in a ⋯ sheet that acts: its icon, words and line, a submit button of the form
 * around it (`name`/`value`), in missed red when it undoes or removes.
 */
export function ActRow({
  icon,
  title,
  sub,
  name,
  value,
  label,
  danger = false,
  form,
}: {
  icon: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  name?: string;
  value?: string;
  label?: string;
  danger?: boolean;
  /** The id of a form elsewhere on the page, for a row in a list that holds forms of its own. */
  form?: string;
}) {
  return (
    <li className={`fw-cell fw-cell--icon${danger ? ' fw-cell--danger' : ''}`}>
      <button
        type="submit"
        name={name}
        value={value}
        form={form}
        aria-label={label}
        className="fw-cell__hit fw-press"
      >
        <span className="fw-cell__icon" data-tone={danger ? 'missed' : 'primary'}>
          {icon}
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">{title}</span>
          {sub ? <span className="fw-cell__sub">{sub}</span> : null}
        </span>
      </button>
    </li>
  );
}

/** A link row: its icon, words and line, and a chevron. */
export function LinkRow({
  icon,
  title,
  sub,
  href,
  label,
  tone = 'primary',
  end,
}: {
  icon: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  href: string;
  label?: string;
  tone?: 'primary' | 'reward' | 'plain';
  end?: ReactNode;
}) {
  return (
    <li className="fw-cell fw-cell--icon">
      <a className="fw-cell__hit fw-press" href={href} aria-label={label}>
        <span className="fw-cell__icon" data-tone={tone}>
          {icon}
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">{title}</span>
          {sub ? <span className="fw-cell__sub">{sub}</span> : null}
        </span>
        {end ? <span className="fw-cell__end">{end}</span> : null}
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </a>
    </li>
  );
}
