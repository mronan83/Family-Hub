// [NFR-13][D-164] The grouped list (WP-132): a section's rows in one rounded group with hairlines
// between them, a heading above and a footnote below, instead of cards in cards. A row is a link, a
// button or plain; pressable rows answer on pointer-down (`fw-press`, PressFeedback).
import type { MouseEventHandler, ReactNode } from 'react';
import { Icon } from './Icon';
import type { IconName } from './generated/icons';

export interface GroupProps {
  /** The section's heading, above the group. */
  title?: ReactNode;
  /** Its id, for the section's name. */
  headingId?: string;
  /** A count or a button at the heading's end. */
  aside?: ReactNode;
  /** A footnote under the group. */
  footer?: ReactNode;
  /** The list's own name, where a page names it ("Needs you"). */
  listLabel?: string;
  children: ReactNode;
}

export function Group({ title, headingId, aside, footer, listLabel, children }: GroupProps) {
  return (
    <section className="fw-group" aria-labelledby={title ? headingId : undefined}>
      {title ? (
        <h2 className="fw-group__title" id={headingId}>
          <span>{title}</span>
          {aside ? <span className="fw-group__aside">{aside}</span> : null}
        </h2>
      ) : null}
      <ul className="fw-group__list" role="list" aria-label={listLabel}>
        {children}
      </ul>
      {footer ? <p className="fw-group__foot">{footer}</p> : null}
    </section>
  );
}

export type CellTone = 'primary' | 'reward' | 'missed' | 'plain';

export interface CellProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** A leading icon in a tinted tile. */
  icon?: IconName;
  tone?: CellTone;
  /** What sits at the end: a value, a switch, a button. */
  trailing?: ReactNode;
  /** A link row; gets a chevron. */
  href?: string;
  /** A button row. */
  onClick?: MouseEventHandler<HTMLButtonElement>;
  /** Draw the chevron on a button row too (it opens something). */
  chevron?: boolean;
}

/** One row of a Group. */
export function Cell({
  title,
  subtitle,
  icon,
  tone = 'primary',
  trailing,
  href,
  onClick,
  chevron,
}: CellProps) {
  const body = (
    <>
      {icon ? (
        <span className="fw-cell__icon" data-tone={tone}>
          <Icon name={icon} size={20} />
        </span>
      ) : null}
      <span className="fw-cell__text">
        <span className="fw-cell__title">{title}</span>
        {subtitle ? <span className="fw-cell__sub">{subtitle}</span> : null}
      </span>
      {trailing ? <span className="fw-cell__end">{trailing}</span> : null}
      {href || chevron ? (
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      ) : null}
    </>
  );
  const cls = `fw-cell${icon ? ' fw-cell--icon' : ''}`;
  if (href) {
    return (
      <li className={cls}>
        <a className="fw-cell__hit fw-press" href={href}>
          {body}
        </a>
      </li>
    );
  }
  if (onClick) {
    return (
      <li className={cls}>
        <button type="button" className="fw-cell__hit fw-press" onClick={onClick}>
          {body}
        </button>
      </li>
    );
  }
  return (
    <li className={cls}>
      <div className="fw-cell__hit">{body}</div>
    </li>
  );
}
