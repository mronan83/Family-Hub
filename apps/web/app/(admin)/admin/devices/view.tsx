import { Banner, Icon } from '@familywise/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { type BoardLayout, layoutSummary } from '@/lib/board-layout';
import { boardFacts } from '@/lib/board-facts';
import type { SchoolDays } from '@/lib/board-sleep';
import { dayAndTime } from '@/lib/format';
import { OpenSheet } from '../groceries/sheets';
import { LayoutForm, layoutFormId } from './layout-form';
import type { PairingState } from './actions';
import { AddBoardSheet } from './pairing-form';
import { AddBoardRow, IconSheetRow } from './rows';

export interface BoardsBoard {
  id: string;
  name: string;
  lastSeenAt: string | null;
  config: unknown;
}

export interface BoardsViewProps {
  header: ReactNode;
  boards: BoardsBoard[];
  disconnected: { id: string; name: string; revokedAt: string | null }[];
  householdLayout: BoardLayout;
  now: number;
  timeZone: string;
  school: SchoolDays | null;
  /** What was just saved, or not, and where: `board` is "household" for every board's layout. */
  params: { did?: string; name?: string; error?: string; board?: string };
  /** A sheet open at first: the dev page's pictures (`?open=`), or after a save that comes back to it. */
  open?: 'household' | 'disconnected' | 'add' | null;
  /** Where a board's row goes: its page (the dev page's stand-in there). */
  boardHref?: (id: string) => string;
  /** The dev page's picture of a pairing code given. */
  pairing?: PairingState;
}

/** [BRD-05] The household's layout saved, or not: said on the page and in its sheet. */
function layoutNotice(params: BoardsViewProps['params']) {
  if (params.board !== 'household') return null;
  return params.error === 'layout' ? (
    <Banner kind="notice">That layout wasn’t saved. Try again in a moment.</Banner>
  ) : params.did === 'layout' ? (
    <Banner kind="info">
      Saved the home screen for every board. It shows the change in a moment.
    </Banner>
  ) : null;
}

/**
 * [DEV-01][DEV-03][DEV-05][DEV-07][CAL-05][BRD-05][BRD-08][DEV-09][D-118] Boards. [DEV-09-a][D-170 (5)]
 * On the redesign (WP-137): Paired boards as rows (awake or asleep with its next time, when it was
 * seen, Not seen in amber) that open each board's own page; Every board's Home screen a row that
 * opens the household's layout as a sheet, and Disconnected a row that opens the disconnected boards;
 * + in the page bar and on Paired boards' heading opens Add a board. Two columns on a laptop.
 */
export function BoardsView({
  header,
  boards,
  disconnected,
  householdLayout,
  now,
  timeZone: tz,
  school,
  params,
  open = null,
  boardHref = (id) => `/admin/devices/${id}`,
  pairing,
}: BoardsViewProps) {
  const notice = layoutNotice(params);
  return (
    <main className="fw-page fw-page--wide fw-plist fw-boards">
      {header}
      <nav className="fw-pagebar" aria-label="Boards">
        <Link href="/admin/settings" className="fw-pagebar__btn fw-press fw-pagebar__back">
          <Icon name="chevron-left" size={22} />
          Settings
        </Link>
        <span className="fw-pagebar__grow" />
        <OpenSheet name="add-board" label="Add a board" icon="plus" />
      </nav>
      <header className="fw-groc__head">
        <h1 className="fw-type-large">Boards</h1>
        <p className="fw-type-subhead">
          The boards in the house: their theme, text size, calendars and home screen.
        </p>
      </header>
      {notice}

      <div className="fw-sidecols">
        <div>
          <section className="fw-group" aria-labelledby="paired-heading">
            <h2 className="fw-group__title" id="paired-heading">
              <span>Paired boards</span>
              <span className="fw-group__aside">
                <OpenSheet name="add-board" label="Add a board" icon="plus" />
              </span>
            </h2>
            <ul className="fw-group__list" role="list" aria-label="Paired boards">
              {boards.length === 0 ? (
                <AddBoardRow />
              ) : (
                boards.map((d) => {
                  const facts = boardFacts(d, now, tz, school);
                  return (
                    <li key={d.id} className="fw-cell fw-cell--icon">
                      <Link href={boardHref(d.id)} className="fw-cell__hit fw-press">
                        <span
                          className="fw-cell__icon"
                          data-tone={facts.warning ? 'reward' : 'primary'}
                        >
                          <Icon name="board" size={20} />
                        </span>
                        <span className="fw-cell__text">
                          <span className="fw-cell__title">{d.name}</span>
                          <span className="fw-cell__sub">{facts.line}</span>
                          {facts.warning ? (
                            <span className="fw-cell__sub">
                              <BoardWarning>{facts.warning}</BoardWarning>
                            </span>
                          ) : null}
                        </span>
                        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                      </Link>
                    </li>
                  );
                })
              )}
            </ul>
          </section>
        </div>

        <div className="fw-sidecols__side">
          <section className="fw-group" aria-labelledby="every-heading">
            <h2 className="fw-group__title" id="every-heading">
              <span>Every board</span>
            </h2>
            <ul className="fw-group__list" role="list" aria-label="Every board">
              <IconSheetRow
                icon="calendar"
                title="Home screen"
                sub={layoutSummary(householdLayout)}
                sheetTitle="Home screen"
                cancelLabel="Cancel"
                action={{ label: 'Save', form: layoutFormId(null) }}
                open={open === 'household'}
              >
                {notice}
                <LayoutForm
                  layout={householdLayout}
                  device={null}
                  name="every board"
                  foot="Every board, unless it has its own home screen."
                />
              </IconSheetRow>
              {disconnected.length > 0 ? (
                <IconSheetRow
                  icon="archive"
                  tone="plain"
                  title="Disconnected"
                  sub={disconnected.map((d) => d.name).join(', ')}
                  sheetTitle="Disconnected"
                  open={open === 'disconnected'}
                >
                  <p className="fw-sheetline fw-menuline">
                    A disconnected board reads nothing and can’t sign in again. Pair it again for a
                    new code.
                  </p>
                  <section className="fw-group">
                    <ul className="fw-group__list" role="list" aria-label="Disconnected boards">
                      {disconnected.map((d) => (
                        <li key={d.id} className="fw-cell">
                          <div className="fw-cell__hit">
                            <span className="fw-cell__text">
                              <span className="fw-cell__title">{d.name}</span>
                              <span className="fw-cell__sub">
                                Disconnected {d.revokedAt ? dayAndTime(d.revokedAt, tz) : ''}
                              </span>
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                </IconSheetRow>
              ) : null}
            </ul>
            <p className="fw-group__foot">
              A board can have its own home screen instead; set it on the board.
            </p>
          </section>
        </div>
      </div>
      <AddBoardSheet timeZone={tz} open={open === 'add'} shown={pairing} />
    </main>
  );
}

/** [DEV-09][D-118] Home's not-seen warning, in amber with its sign (WP-91, WP-137). */
export function BoardWarning({ children }: { children: ReactNode }) {
  return (
    <span className="fw-boards__warn">
      <Icon name="warning" size={16} />
      {children}
    </span>
  );
}
