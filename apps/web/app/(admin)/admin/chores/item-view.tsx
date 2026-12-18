import { Button, Icon } from '@familywise/ui';
import { comingUpLine, lastWeekLine } from '@/lib/chore-sections';
import { clock, describeSchedule, historyLine, KIND_LABELS, relativeDay } from '@/lib/chores';
import { Line } from '../fold-line';
import { FormBar, FormGroup } from '../form-parts';
import { SheetRow } from '../groceries/sheets';
import { AdminHeader } from '../header';
import type { MemberRow } from '../members/data';
import type { NavWho } from '../nav';
import { setChoreArchived } from './actions';
import { CHORE_FORM, ChoreForm } from './chore-form';
import type { ChoreRow, ItemDay, TagRow } from './data';

/**
 * [CHR-01][CHR-13][NFR-18][D-120] An item's page. [CHR-01-b][D-167] On the redesign (WP-135): its
 * form as grouped rows with Save in the bar; Coming up (the next one, how many in two weeks) and
 * Last 7 days (done, missed, skipped) as rows that open a sheet on a phone and stand open beside the
 * form on a laptop; Archive (or Restore) the last row, in missed red, asking first.
 */
export function ItemView({
  item,
  members,
  tags,
  approvalMode,
  mine,
  today,
  comingUp,
  lastWeek,
  open = null,
  waiting,
  who,
}: {
  item: ChoreRow;
  members: MemberRow[];
  tags: TagRow[];
  approvalMode: 'on' | 'off';
  /** The admin created it, so they are offered the private switch. */
  mine: boolean;
  today: string;
  comingUp: ItemDay[];
  lastWeek: ItemDay[];
  /** A sheet opened at first on a phone: coming-up or last-week. */
  open?: string | null;
  waiting?: number;
  who?: NavWho | null;
}) {
  const memberName = new Map(members.map((m) => [m.id, m.displayName]));
  const name = (id: string) => memberName.get(id) ?? 'Someone';
  const archivedTags = tags.filter((t) => t.archivedAt && item.tags.includes(t.id));
  const people = members.filter((m) => item.assignees.includes(m.id)).map((m) => m.displayName);
  const line = [
    KIND_LABELS[item.kind],
    describeSchedule(item.schedule),
    item.dueTime ? clock(item.dueTime) : null,
    people.join(', ') || null,
  ]
    .filter(Boolean)
    .join(' · ');

  const coming = (
    <FormGroup
      title="Coming up"
      label="Coming up"
      foot="The next two weeks are planned ahead. A change applies from today; days already past keep what they were."
    >
      {comingUp.length === 0 ? (
        <li className="fw-cell">
          <p className="fw-cell__hit fw-muted">
            Nothing in the next two weeks. Check its schedule, who it’s for, and its days.
          </p>
        </li>
      ) : (
        comingUp.map((day) => (
          <li key={day.dueDate} className="fw-cell">
            <div className="fw-cell__hit">
              <span className="fw-cell__text">
                <span className="fw-cell__title">{relativeDay(day.dueDate, today)}</span>
                <span className="fw-cell__sub">
                  {day.members.map(name).join(' and ')}
                  {day.occurrences.some((o) => o.memberId) && day.members.length > 1
                    ? ', each their own'
                    : ''}
                </span>
                {day.occurrences
                  .filter((o) => o.status !== 'scheduled')
                  .map((o) => (
                    <HistoryLine key={o.id} line={historyLine(o, item.kind, name)} />
                  ))}
              </span>
            </div>
          </li>
        ))
      )}
    </FormGroup>
  );
  const last = (
    <FormGroup
      title="Last 7 days"
      label="Last 7 days"
      foot="Each check-off, undo and parent decision is kept, so a day’s result can always be worked out again. A routine not done by the end of its day is missed; a task stays open."
    >
      {lastWeek.length === 0 ? (
        <li className="fw-cell">
          <p className="fw-cell__hit fw-muted">Nothing was due in the last week.</p>
        </li>
      ) : (
        lastWeek.map((day) => (
          <li key={day.dueDate} className="fw-cell">
            <div className="fw-cell__hit">
              <span className="fw-cell__text">
                <span className="fw-cell__title">{relativeDay(day.dueDate, today)}</span>
                {day.occurrences.map((o) => (
                  <HistoryLine key={o.id} line={historyLine(o, item.kind, name)} />
                ))}
              </span>
            </div>
          </li>
        ))
      )}
    </FormGroup>
  );
  const archived = Boolean(item.archivedAt);
  const archive = (
    <FormGroup label="Archive">
      <SheetRow
        icon={archived ? 'undo' : 'archive'}
        tone="plain"
        danger={!archived}
        title={archived ? `Restore ${item.title}` : `Archive ${item.title}`}
        sub={
          archived
            ? 'Puts it back on the list and the boards'
            : 'Takes it off the list and the boards; its history stays'
        }
        sheetTitle={archived ? 'Restore' : 'Archive'}
      >
        <div className="fw-sheetpad">
          <p className="fw-muted">
            {archived
              ? `${item.title} goes back on the list and the boards.`
              : `${item.title} leaves the list and the boards. Its history stays, and Restore puts it back.`}
          </p>
          <form action={setChoreArchived}>
            <input type="hidden" name="id" value={item.id} />
            <input type="hidden" name="archive" value={archived ? 'false' : 'true'} />
            <div className="fw-actions">
              <Button
                type="submit"
                variant={archived ? 'secondary' : 'danger'}
                icon={archived ? 'undo' : 'archive'}
              >
                {archived ? `Restore ${item.title}` : `Archive ${item.title}`}
              </Button>
            </div>
          </form>
        </div>
      </SheetRow>
    </FormGroup>
  );

  return (
    <main className="fw-page fw-page--wide">
      <AdminHeader current="/admin/chores" waiting={waiting} who={who} />
      <FormBar
        title={item.title}
        sub={line}
        back={{ href: '/admin/chores', label: 'Chores' }}
        save={{ label: 'Save' }}
        form={CHORE_FORM}
      />
      <div className="fw-formcols">
        <div>
          <ChoreForm
            id={item.id}
            initial={item}
            today={today}
            members={members.filter((m) => !m.archivedAt)}
            tags={tags.filter((t) => !t.archivedAt)}
            approvalMode={approvalMode}
            offerVisibility={mine}
          />
          {archivedTags.length > 0 ? (
            <p className="fw-formfoot">
              Also tagged {archivedTags.map((t) => t.name).join(', ')} (archived), which stays for
              goals and history.
            </p>
          ) : null}
          {!mine ? (
            <p className="fw-formfoot">
              {item.visibility === 'private'
                ? 'This is private: only its creator and the people it’s for who sign in can see it.'
                : 'Only the person who created this item can make it private.'}
            </p>
          ) : null}
          <div className="fw-phone-only">
            <FormGroup title="History">
              <SheetRow
                icon="calendar"
                tone="primary"
                title="Coming up"
                sub={
                  <Line
                    line={comingUpLine(comingUp, {
                      today,
                      time: item.dueTime ? clock(item.dueTime) : null,
                      name,
                      relative: relativeDay,
                    })}
                  />
                }
                sheetTitle="Coming up"
                open={open === 'coming-up'}
                phoneOnly
              >
                {coming}
              </SheetRow>
              <SheetRow
                icon="clock"
                tone="primary"
                title="Last 7 days"
                sub={<Line line={lastWeekLine(lastWeek, item.kind)} />}
                sheetTitle="Last 7 days"
                open={open === 'last-week'}
                phoneOnly
              >
                {last}
              </SheetRow>
            </FormGroup>
            {archive}
          </div>
        </div>
        <div className="fw-formcols__side fw-lap-only">
          {coming}
          {last}
          {archive}
        </div>
      </div>
    </main>
  );
}

/** A day's status as an icon and words, in its tone (06 §7.1). */
function HistoryLine({ line }: { line: ReturnType<typeof historyLine> }) {
  return (
    <span className={`fw-history fw-history--${line.tone}`}>
      <Icon name={line.icon} size={20} />
      {line.text}
    </span>
  );
}
