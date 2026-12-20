import { Banner, Icon, Segmented, Switch, TEXT_SIZES } from '@familywise/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { type BoardLayout, layoutSummary, readLayout } from '@/lib/board-layout';
import { boardFacts, sleepRows } from '@/lib/board-facts';
import { readBoardSleep, type SchoolDays } from '@/lib/board-sleep';
import { BOARD_THEMES, boardTextSize, boardThemeSetting } from '@/lib/devices';
import { FormGroup } from '../form-parts';
import { ActRow } from '../rewards/rows';
import {
  disconnectDevice,
  renameDevice,
  setBoardCalendars,
  setBoardTextSize,
  setBoardTheme,
  setOwnLayout,
} from './actions';
import { LayoutForm, layoutFormId } from './layout-form';
import { AskFirstRow, ApplyForm, SheetRows, ThemeRow } from './rows';
import { SleepForm } from './sleep-form';
import { BoardWarning } from './view';

export interface BoardCalendar {
  id: string;
  name: string;
  color: string;
}

/** A sheet of a board's page open at first: the dev page's pictures, or after a save that failed. */
export type BoardSheet = 'theme' | 'sleep' | 'calendars' | 'layout' | 'name' | 'disconnect';

export interface BoardViewProps {
  header: ReactNode;
  board: {
    id: string;
    name: string;
    lastSeenAt: string | null;
    config: unknown;
    /** Its own choice of calendars once one is saved, and the calendars it shows. */
    calendars: { own: boolean; shown: Set<string> };
  };
  calendars: BoardCalendar[];
  now: number;
  timeZone: string;
  school: SchoolDays | null;
  /** What was just saved on this page, or not. */
  params: { did?: string; error?: string; keep?: string };
  open?: BoardSheet | null;
  /** Where ‹ Boards goes (the dev page's stand-in there). */
  backHref?: string;
}

const NOTICES: Record<string, (name: string) => { kind: 'info' | 'notice'; text: string }> = {
  'did:calendars': (n) => ({
    kind: 'info',
    text: `Saved the calendars on ${n}. It shows them in a moment.`,
  }),
  'error:calendars': () => ({
    kind: 'notice',
    text: 'Those calendars weren’t saved. Try again in a moment.',
  }),
  'did:sleep': (n) => ({
    kind: 'info',
    text: `Saved sleep and wake for ${n}. It follows them in a moment.`,
  }),
  'did:layout': (n) => ({
    kind: 'info',
    text: `Saved the home screen for ${n}. It shows the change in a moment.`,
  }),
  'error:layout': () => ({
    kind: 'notice',
    text: 'That layout wasn’t saved. Try again in a moment.',
  }),
};

/**
 * [DEV-03][DEV-05][DEV-07][CAL-05][BRD-05][BRD-08][DEV-09][DEV-09-b][D-170 (5)] A board's own page
 * (WP-137), ‹ Boards in its bar, its name large and its line under it. Display: Theme a row that opens
 * a picker, and Text size four segments, both applied as tapped. Sleep and wake: Asleep, Warn me if
 * unseen and Idle sleep, rows that open one sheet. What it shows: Calendars and Home screen, each a
 * sheet. Then Name (a sheet) and Disconnect, a red row that asks first. Two columns on a laptop.
 */
export function BoardView({
  header,
  board: d,
  calendars,
  now,
  timeZone: tz,
  school,
  params,
  open = null,
  backHref = '/admin/devices',
}: BoardViewProps) {
  const facts = boardFacts(d, now, tz, school);
  const config = d.config as { sleep?: unknown; layout?: unknown } | null;
  const sleep = readBoardSleep(config?.sleep);
  const rows = sleepRows(sleep);
  const own: BoardLayout | null = readLayout(config?.layout);
  const said = params.did ? `did:${params.did}` : params.error ? `error:${params.error}` : '';
  const notice = NOTICES[said]?.(d.name);
  const sleepFailed = params.error === 'sleep';
  const shown = calendars.filter((c) => d.calendars.shown.has(c.id));
  const calendarsForm = `calendars-${d.id}`;
  const renameForm = `rename-${d.id}`;
  const sleepForm = `sleep-${d.id}`;
  return (
    <main className="fw-page fw-page--wide fw-plist fw-boards">
      {header}
      <nav className="fw-pagebar" aria-label={d.name}>
        <Link href={backHref} className="fw-pagebar__btn fw-press fw-pagebar__back">
          <Icon name="chevron-left" size={22} />
          Boards
        </Link>
        <span className="fw-pagebar__grow" />
      </nav>
      <header className="fw-groc__head">
        <h1 className="fw-type-large">{d.name}</h1>
        <p className="fw-type-subhead">
          {facts.line}
          {facts.warning ? (
            <>
              {' '}
              <BoardWarning>{facts.warning}</BoardWarning>
            </>
          ) : null}
        </p>
      </header>
      {notice ? <Banner kind={notice.kind}>{notice.text}</Banner> : null}

      <div className="fw-sidecols">
        <div>
          <FormGroup title="Display">
            <ThemeRow
              device={d.id}
              name={d.name}
              value={boardThemeSetting(d.config)}
              choices={BOARD_THEMES}
              action={setBoardTheme}
              open={open === 'theme'}
            />
            {/* [BRD-08] The board fits its screen by itself; this makes its words smaller or larger
                for where it hangs (D-73). Applies as tapped (D-170 (3)). */}
            <li className="fw-cell fw-fcell fw-fcell--stack">
              <ApplyForm action={setBoardTextSize} label={`Text size for ${d.name}`}>
                <input type="hidden" name="id" value={d.id} />
                <span className="fw-fcell__label fw-boards__seglabel" aria-hidden="true">
                  Text size
                </span>
                <Segmented
                  label={`Text size for ${d.name}`}
                  name="text_size"
                  options={TEXT_SIZES.map((t) => ({ value: t.value, label: t.label }))}
                  defaultValue={boardTextSize(d.config)}
                />
              </ApplyForm>
            </li>
          </FormGroup>

          <FormGroup title="Sleep and wake">
            <SheetRows
              rows={[
                { label: 'Asleep', value: rows.asleep },
                { label: 'Warn me if unseen', value: rows.warn },
                { label: 'Idle sleep', value: rows.idle },
              ]}
              title="Sleep and wake"
              action={{ label: 'Save', form: sleepForm }}
              open={open === 'sleep' || sleepFailed}
            >
              <SleepForm
                formId={sleepForm}
                device={d.id}
                name={d.name}
                sleep={sleep}
                failed={sleepFailed}
              />
            </SheetRows>
          </FormGroup>
        </div>

        <div className="fw-sidecols__side">
          <FormGroup title="What it shows">
            {calendars.length > 0 ? (
              <SheetRows
                rows={[
                  {
                    label: 'Calendars',
                    value: shown.length ? shown.map((c) => c.name).join(', ') : 'None',
                  },
                ]}
                title="Calendars"
                action={{ label: 'Save', form: calendarsForm }}
                open={open === 'calendars'}
              >
                {/* [CAL-05][US-507] Which calendars it shows (WP-23). */}
                <form
                  id={calendarsForm}
                  action={setBoardCalendars}
                  className="fw-form fw-groupform"
                  aria-label={`Calendars on ${d.name}`}
                >
                  <input type="hidden" name="id" value={d.id} />
                  <input type="hidden" name="name" value={d.name} />
                  <FormGroup
                    title={`Show on ${d.name}`}
                    label={`Show on ${d.name}`}
                    foot={
                      d.calendars.own
                        ? 'Chosen for this board. A calendar you connect later stays off it until you tick it here.'
                        : 'This board shows the calendars set to show on the boards. Saving here makes it choose its own.'
                    }
                  >
                    {calendars.map((c) => (
                      <li key={c.id} className="fw-cell">
                        <label className="fw-checkrow">
                          <span className="fw-checkrow__box" aria-hidden="true">
                            <Icon name="check" size={16} />
                          </span>
                          <input
                            className="fw-visually-hidden"
                            type="checkbox"
                            name="calendars"
                            value={c.id}
                            defaultChecked={d.calendars.shown.has(c.id)}
                          />
                          <span
                            className="fw-checkrow__dot"
                            style={{ background: `var(--${c.color}-line)` }}
                            aria-hidden
                          />
                          <span>{c.name}</span>
                        </label>
                      </li>
                    ))}
                  </FormGroup>
                </form>
              </SheetRows>
            ) : null}
            <SheetRows
              rows={[{ label: 'Home screen', value: own ? 'Its own' : 'The family’s' }]}
              title="Home screen"
              action={own ? { label: 'Save', form: layoutFormId(d.id) } : undefined}
              open={open === 'layout' || params.error === 'layout' || params.keep === '1'}
            >
              {/* [BRD-05][D-67] Its own layout, starting from the household's, or the household's
                  again: applies as switched, the sheet staying open on the layout (WP-137). */}
              <ApplyForm action={setOwnLayout} label={`Layout for ${d.name}`} keep>
                <input type="hidden" name="id" value={d.id} />
                <input type="hidden" name="name" value={d.name} />
                <FormGroup
                  foot={
                    own
                      ? `${layoutSummary(own)}. Only this board changes here. Switch off to follow the family’s layout again.`
                      : 'This board shows the family’s layout (Home screen on Boards). Its own starts as a copy.'
                  }
                >
                  <li className="fw-cell">
                    <Switch
                      label={`Give ${d.name} its own layout`}
                      name="own"
                      defaultChecked={own !== null}
                    />
                  </li>
                </FormGroup>
              </ApplyForm>
              {own ? <LayoutForm layout={own} device={d.id} name={d.name} /> : null}
            </SheetRows>
          </FormGroup>

          <FormGroup foot="It stops showing the family’s board until it’s paired again.">
            <SheetRows
              rows={[{ label: 'Name', value: d.name }]}
              title="Name"
              action={{ label: 'Save', form: renameForm }}
              open={open === 'name'}
            >
              {/* [DEV-03] Rename. */}
              <form
                id={renameForm}
                action={renameDevice}
                className="fw-form fw-groupform"
                aria-label={`Rename ${d.name}`}
              >
                <input type="hidden" name="id" value={d.id} />
                <FormGroup title="Name">
                  <li className="fw-cell fw-fcell">
                    <input
                      className="fw-input fw-input--plain"
                      name="name"
                      aria-label={`New name for ${d.name}`}
                      defaultValue={d.name}
                      maxLength={60}
                      autoComplete="off"
                      required
                    />
                  </li>
                </FormGroup>
              </form>
            </SheetRows>
            {/* [DEV-03][D-170 (4)] Disconnecting is for good, so it asks first (06 §6). */}
            <AskFirstRow
              icon="x-circle"
              title={`Disconnect ${d.name}`}
              sheetTitle={`Disconnect ${d.name}?`}
              open={open === 'disconnect'}
            >
              <p className="fw-sheetline fw-boards__words">
                {d.name} stops showing the family’s board straight away.
                <small>To use it again, pair it with a new code from Add a board.</small>
              </p>
              <form action={disconnectDevice} className="fw-group">
                <input type="hidden" name="id" value={d.id} />
                <ul className="fw-group__list" role="list">
                  <ActRow
                    icon={<Icon name="x-circle" size={20} />}
                    title={`Disconnect ${d.name}`}
                    danger
                  />
                </ul>
              </form>
            </AskFirstRow>
          </FormGroup>
        </div>
      </div>
    </main>
  );
}
