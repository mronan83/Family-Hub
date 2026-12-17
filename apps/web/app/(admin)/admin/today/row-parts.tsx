'use client';
// [NFR-13][D-165] The client parts of a Today row on the redesign (WP-133): the ⋯ sheet, Who did it?
// for a shared item, and Select for Not actually done. Each sits inside the day's form, so its buttons
// send that form as today's buttons did (`act` = `skip:<id>`, `done:<id>` …).
import { Icon, Sheet } from '@familywise/ui';
import { type ReactNode, useState } from 'react';

/** [NFR-13-g] A row's ⋯: a sheet holding what the circle doesn't (Skip, Uncheck, Put back, Done on time…). */
export function RowMenu({
  title,
  label,
  open: openAtFirst = false,
  children,
}: {
  /** The item's name, the sheet's title. */
  title: string;
  /** "Feed the dog (Maya)", for the button's name. */
  label: string;
  /** Open at first: Done on time… asking to confirm, or the dev page's pictures. */
  open?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(openAtFirst);
  return (
    <>
      <button
        type="button"
        className="fw-rowmore fw-press"
        aria-label={`More for ${label}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="more" size={22} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title} cancelLabel="Close">
        {children}
      </Sheet>
    </>
  );
}

export interface WhoPerson {
  id: string;
  name: string;
  /** "It’s for them": one of the item's own people. */
  theirs: boolean;
}

/**
 * [NFR-13-e][NFR-13-f] A shared item's circle (D-165 (2)): it asks Who did it? in a sheet, the item's
 * people first, then everyone; one or more ticked; Done sends `done:<id>` with them as `by:<id>`.
 */
export function WhoCircle({
  id,
  title,
  label,
  when,
  people,
  look,
  open: openAtFirst = false,
}: {
  id: string;
  title: string;
  label: string;
  /** "Feed the dog · 5:00 pm", over the list. */
  when: string;
  people: WhoPerson[];
  look: string;
  open?: boolean;
}) {
  const [open, setOpen] = useState(openAtFirst);
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <>
      <button
        type="button"
        className="fw-done fw-press"
        data-look={look}
        aria-label={`Mark ${label} done`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <i />
      </button>
      <Sheet
        open={open}
        onClose={() => {
          setOpen(false);
          setPicked([]);
        }}
        title="Who did it?"
        action={{
          label: 'Done',
          name: 'act',
          value: `done:${id}`,
          disabled: picked.length === 0,
          ariaLabel: `Mark ${label} done`,
        }}
      >
        <section className="fw-group" aria-label={`Who did ${title}?`}>
          <h2 className="fw-group__title">
            <span>{when}</span>
          </h2>
          <ul className="fw-group__list" role="list">
            {people.map((p) => (
              <li key={p.id} className="fw-cell">
                <label className="fw-cell__hit fw-press fw-who">
                  <span className="fw-cell__text">
                    <span className="fw-cell__title">{p.name}</span>
                    {p.theirs ? <span className="fw-cell__sub">It’s for them</span> : null}
                  </span>
                  <input
                    type="checkbox"
                    className="fw-who__box"
                    name={`by:${id}`}
                    value={p.id}
                    checked={picked.includes(p.id)}
                    onChange={(e) =>
                      setPicked((was) =>
                        e.target.checked ? [...was, p.id] : was.filter((x) => x !== p.id),
                      )
                    }
                  />
                </label>
              </li>
            ))}
          </ul>
          <p className="fw-group__foot">Tick everyone who helped; each of them gets its points.</p>
        </section>
      </Sheet>
    </>
  );
}

/**
 * [NFR-13-i] Select (D-165 (5)): the day's page in Select mode shows tick boxes on done items only,
 * and a bar at the foot that unchecks the ticked ones together (`act` = `batch`). `toolbar` gets the
 * Select (or Done) button; the bar sends the day's form by its id.
 */
export function DaySelect({
  formId,
  canSelect,
  toolbar,
  selecting = false,
  children,
}: {
  formId: string;
  /** On at first: the dev page's pictures only. */
  selecting?: boolean;
  /** Anything done on the day to select. */
  canSelect: boolean;
  toolbar: ReactNode;
  children: ReactNode;
}) {
  const [on, setOn] = useState(selecting);
  const [n, setN] = useState(0);
  return (
    <div
      className="fw-dayselect"
      data-selecting={on ? 'true' : undefined}
      onChange={(e) => {
        const t = e.target as HTMLInputElement;
        if (t.name !== 'selected') return;
        const form = document.getElementById(formId);
        setN(form ? form.querySelectorAll('input[name="selected"]:checked').length : 0);
      }}
    >
      <nav className="fw-daybar" aria-label="Days">
        {toolbar}
        <span className="fw-daybar__sp" />
        {canSelect ? (
          <button
            type="button"
            className="fw-daybar__text fw-press"
            aria-pressed={on}
            onClick={() => {
              if (on) {
                // Leaving Select clears the ticks.
                document
                  .getElementById(formId)
                  ?.querySelectorAll<HTMLInputElement>('input[name="selected"]')
                  .forEach((b) => (b.checked = false));
                setN(0);
              }
              setOn(!on);
            }}
          >
            {on ? 'Done' : 'Select'}
          </button>
        ) : null}
      </nav>
      {children}
      {on ? (
        <div className="fw-selectbar" role="region" aria-label="Select">
          <p>
            <b>{n === 0 ? 'Select items' : `${n} selected`}</b>
            Tick what wasn’t really done, then uncheck them together.
          </p>
          <button
            type="submit"
            form={formId}
            name="act"
            value="batch"
            className="fw-btn fw-btn--secondary fw-press"
            disabled={n === 0}
          >
            <Icon name="undo" size={20} />
            <span>Not actually done</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
