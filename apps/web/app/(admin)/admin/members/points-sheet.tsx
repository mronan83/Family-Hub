'use client';
// [PTS-01][PTS-09][D-168 (5), (6), (9)] A child's points on the redesign (WP-136): a row that opens a
// sheet with their balance, Change points and Give a penalty (each a page of the same sheet, with
// Back), the latest entries and the way to the register. On a laptop's column the same rows open
// sheets of their own. The forms are the server's own, so each sends what it sent before.
import { Avatar, Icon, type IconName, Sheet } from '@familywise/ui';
import { type ReactNode, type Ref, useCallback, useEffect, useRef, useState } from 'react';
import type { PenaltyReason } from '@/lib/penalties';
import { GivePenaltyForm, type PenaltyPerson } from '../penalties/give-form';
import { type Direction, PointsForm } from './points-form';

export type PointsPage = 'points' | 'change' | 'give';

export interface PointsActionsProps {
  person: PenaltyPerson;
  /** Change points: null when they don't earn rewards now. */
  change: { requestId: string; back?: string } | null;
  /** Give a penalty: null while penalties are off, or they can't get one. */
  give: { reasons: PenaltyReason[]; requestId: string; back: string } | null;
}

/** A row that opens something: an icon or a face, its words, and a chevron. */
function OpenRow({
  icon,
  lead,
  title,
  sub,
  end,
  label,
  onOpen,
  expanded,
  tone = 'primary',
  phoneOnly = false,
  rowRef,
}: {
  phoneOnly?: boolean;
  rowRef?: Ref<HTMLLIElement>;
  icon?: IconName;
  lead?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  end?: ReactNode;
  label?: string;
  onOpen: () => void;
  expanded?: boolean;
  tone?: 'primary' | 'plain' | 'reward';
}) {
  return (
    <li ref={rowRef} className={`fw-cell fw-cell--icon${phoneOnly ? ' fw-groc__phone' : ''}`}>
      <button
        type="button"
        className="fw-cell__hit fw-press"
        aria-haspopup="dialog"
        aria-expanded={expanded}
        aria-label={label}
        onClick={onOpen}
      >
        {lead ?? (
          <span className="fw-cell__icon" data-tone={tone}>
            <Icon name={icon ?? 'star'} size={20} />
          </span>
        )}
        <span className="fw-cell__text">
          <span className="fw-cell__title">{title}</span>
          {sub ? <span className="fw-cell__sub">{sub}</span> : null}
        </span>
        {end ? <span className="fw-cell__end">{end}</span> : null}
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </button>
    </li>
  );
}

/** Change points and Give a penalty as rows: they call `onPick`, or open sheets of their own. */
function ActionRows({
  person,
  change,
  give,
  onPick,
}: PointsActionsProps & { onPick: (p: Exclude<PointsPage, 'points'>) => void }) {
  if (!change && !give) return null;
  return (
    <section className="fw-group">
      <ul
        className="fw-group__list"
        role="list"
        aria-label={`Change ${person.displayName}’s points or give a penalty`}
      >
        {change ? (
          <OpenRow
            icon="plus"
            title="Change points"
            sub="Add or take away, with the reason the board shows"
            label={`Change ${person.displayName}’s points`}
            onOpen={() => onPick('change')}
          />
        ) : null}
        {give ? (
          <OpenRow
            icon="minus-circle"
            tone="primary"
            title="Give a penalty"
            sub="From the family’s reasons, in points or money"
            label={`Give ${person.displayName} a penalty`}
            onOpen={() => onPick('give')}
          />
        ) : null}
      </ul>
    </section>
  );
}

/** The page's form and the bar's action: Add or Take away, or Give. */
function usePageForm(props: PointsActionsProps, page: PointsPage, where: string) {
  const { person, change, give } = props;
  const [direction, setDirection] = useState<Direction>('add');
  const [ready, setReady] = useState(false);
  const onDirection = useCallback((d: Direction) => setDirection(d), []);
  const changeId = `points-form-${where}-${person.id}`;
  const giveId = `give-penalty-${where}-${person.id}`;
  if (page === 'change' && change) {
    return {
      title: `Change ${person.displayName}’s points`,
      action: {
        label: direction === 'add' ? 'Add' : 'Take away',
        form: changeId,
        ariaLabel: `${direction === 'add' ? 'Add points for' : 'Take away points from'} ${person.displayName}`,
      },
      body: (
        <div className="fw-sheetform">
          <PointsForm
            memberId={person.id}
            name={person.displayName}
            requestId={change.requestId}
            back={change.back}
            formId={changeId}
            onDirection={onDirection}
          />
        </div>
      ),
    };
  }
  if (page === 'give' && give) {
    return {
      title: 'Give a penalty',
      action:
        give.reasons.length > 0 ? { label: 'Give', form: giveId, disabled: !ready } : undefined,
      body: (
        <div className="fw-sheetform">
          <GivePenaltyForm
            people={[person]}
            reasons={give.reasons}
            requestId={give.requestId}
            back={give.back}
            fixed={person.id}
            formId={giveId}
            onReady={setReady}
          />
        </div>
      ),
    };
  }
  return null;
}

/**
 * [PTS-01-c] A child's Points row and its sheet: their balance and its line, Change points and Give a
 * penalty (pages with Back), then `children`, the entries and the register's row. Opened by the
 * address after a change (`open`), on the page it was on.
 */
export function PointsSheetRow({
  lead,
  icon,
  title,
  sub,
  end,
  label,
  sheetTitle,
  open: openAtFirst = false,
  page: pageAtFirst = 'points',
  phoneOnly = false,
  lapOnly = false,
  head,
  children,
  ...props
}: PointsActionsProps & {
  /** Above the rows: the balance and its line. */
  head?: ReactNode;
  lead?: ReactNode;
  icon?: IconName;
  title: ReactNode;
  sub?: ReactNode;
  end?: ReactNode;
  label?: string;
  sheetTitle: string;
  open?: boolean;
  page?: PointsPage;
  /** Shown on a phone only; a laptop has the column. */
  phoneOnly?: boolean;
  /** In a laptop's column: opened by the address only there. */
  lapOnly?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<PointsPage>(pageAtFirst);
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const laptop = matchMedia('(min-width: 900px)').matches;
    if (!openAtFirst || (phoneOnly && laptop) || (lapOnly && !laptop)) return;
    // [PTS-01][WP-136] A child's row inside another sheet (Rewards' Points on a phone) opens its own
    // sheet once that one is open, so it lands on top of it; React runs the inner effect first.
    let frame = 0;
    let tries = 0;
    const tick = () => {
      const host = row.current?.closest('dialog');
      if (host && !host.open && tries++ < 30) frame = requestAnimationFrame(tick);
      else setOpen(true);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst, phoneOnly, lapOnly]);
  const form = usePageForm(props, page, 'sheet');
  return (
    <>
      <OpenRow
        rowRef={row}
        lead={lead}
        icon={icon}
        tone="reward"
        title={title}
        sub={sub}
        end={end}
        label={label}
        expanded={open}
        phoneOnly={phoneOnly}
        onOpen={() => {
          setPage('points');
          setOpen(true);
        }}
      />
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={form?.title ?? sheetTitle}
        cancelLabel={form ? 'Cancel' : 'Close'}
        action={form?.action}
        back={form ? { label: 'Back', onBack: () => setPage('points') } : undefined}
      >
        {form ? (
          form.body
        ) : (
          <>
            {head}
            <ActionRows {...props} onPick={setPage} />
            {children}
          </>
        )}
      </Sheet>
    </>
  );
}

/**
 * [PTS-01-c] On a laptop's column: Change points and Give a penalty as rows, each opening its own
 * sheet. Opened by the address after a change that failed nothing (`open`).
 */
export function PointsActions({
  where = 'col',
  ...props
}: PointsActionsProps & { open?: PointsPage | null; where?: string }) {
  const [page, setPage] = useState<PointsPage | null>(null);
  const form = usePageForm(props, page ?? 'points', where);
  const { open: openAtFirst = null } = props;
  useEffect(() => {
    if (!openAtFirst || openAtFirst === 'points' || !matchMedia('(min-width: 900px)').matches)
      return;
    const frame = requestAnimationFrame(() => setPage(openAtFirst));
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst]);
  return (
    <>
      <ActionRows {...props} onPick={setPage} />
      <Sheet
        open={page !== null && form !== null}
        onClose={() => setPage(null)}
        title={form?.title ?? ''}
        action={form?.action}
      >
        {form?.body ?? null}
      </Sheet>
    </>
  );
}

/** A face as a row's lead. */
export function FaceLead({ person }: { person: PenaltyPerson }) {
  return (
    <Avatar
      name={person.displayName}
      avatarKey={person.avatarKey}
      color={person.color}
      size={36}
      decorative
    />
  );
}

/**
 * [PTS-12-a][D-168 (6)] Change points from the register: + in the page bar opens the sheet with
 * Whose as faces first, then Add | Take away, Points and Why; Add or Take away on its bar.
 */
export function ChangePointsButton({
  people,
  requestId,
  back,
}: {
  people: PenaltyPerson[];
  requestId: string;
  back: string;
}) {
  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState<Direction>('add');
  const onDirection = useCallback((d: Direction) => setDirection(d), []);
  return (
    <>
      <button
        type="button"
        className="fw-pagebar__btn fw-pagebar__icon fw-press"
        aria-label="Change points"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="plus" size={22} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Change points"
        action={{
          label: direction === 'add' ? 'Add' : 'Take away',
          form: 'points-form-register',
        }}
      >
        <div className="fw-sheetform">
          <PointsForm
            people={people}
            requestId={requestId}
            back={back}
            formId="points-form-register"
            onDirection={onDirection}
          />
        </div>
      </Sheet>
    </>
  );
}
