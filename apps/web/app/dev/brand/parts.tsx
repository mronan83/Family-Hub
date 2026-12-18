'use client';
// [NFR-11][NFR-13][D-164] The redesign's foundation on the made-up demo family (WP-132): the text
// styles, spacing, materials, press feedback, the spring and its curves, and the grouped list, row,
// segmented control, switch and sheet, at the admin app's or the board's size. Nothing in the app
// uses them yet; the area items (WP-133 to WP-141) do.
import {
  Cell,
  Group,
  PressFeedback,
  SHEET_CLOSE,
  SHEET_OPEN,
  Segmented,
  Sheet,
  Switch,
  springCurve,
} from '@familywise/ui';
import { useState } from 'react';

const TYPE = [
  ['large', 'Large title', 'The Rivera family'],
  ['title', 'Title', 'Groceries'],
  ['headline', 'Headline', 'Waiting for you · 3'],
  ['body', 'Body', 'Maya made her bed before school.'],
  ['subhead', 'Subhead', 'Due by 7:30 am · 5 points'],
  ['footnote', 'Footnote', 'The board shows the reason.'],
  ['section', 'Section', 'Quick actions'],
  ['eyebrow', 'Eyebrow', 'Tuesday, October 13'],
] as const;

const SPACING = [
  ['--gutter', 'Page gutter'],
  ['--section-gap', 'Between sections'],
  ['--row-min', 'A row, at least'],
  ['--row-gap', 'Inside a row'],
  ['--group-r', 'A group’s corners'],
] as const;

/** The spring's curve, drawn: what the board's transitions run. */
function Curve({ label, shape }: { label: string; shape: typeof SHEET_OPEN }) {
  const { easing, ms } = springCurve(shape);
  const points = easing
    .slice(7, -1)
    .split(', ')
    .map((v, i, all) => `${(i / (all.length - 1)) * 200},${100 - Number(v) * 80}`);
  return (
    <figure className="parts-curve">
      <svg viewBox="0 0 200 110" role="img" aria-label={`${label}: settles in ${ms} ms`}>
        <line x1="0" y1="20" x2="200" y2="20" className="parts-curve__target" />
        <polyline points={points.join(' ')} className="parts-curve__line" />
      </svg>
      <figcaption className="fw-type-footnote">
        {label}: damping {shape.damping}, response {shape.response} s, {ms} ms
      </figcaption>
    </figure>
  );
}

export function Parts({ surface, sheetOpen }: { surface: 'admin' | 'board'; sheetOpen: boolean }) {
  const [open, setOpen] = useState(sheetOpen);
  const [repeat, setRepeat] = useState('weekly');
  const [privateOn, setPrivate] = useState(false);
  const [okOn, setOk] = useState(true);
  const [saved, setSaved] = useState<string | null>(null);

  return (
    <div className="parts" data-testid="parts">
      <PressFeedback />
      <header className="fw-matbar" data-testid="bar">
        <span className="fw-type-headline">FamilyWise</span>
        <span className="parts-bar__end fw-type-subhead">Demo family</span>
      </header>

      <div className="parts-head">
        <p className="fw-type-eyebrow">
          Redesign foundation · {surface === 'board' ? 'Board' : 'Admin app'}
        </p>
        <h1 className="fw-type-large">The Rivera family</h1>
      </div>

      <Group title="Text styles" headingId="parts-type">
        {TYPE.map(([key, name, sample]) => (
          <li key={key} className="fw-cell">
            <div className="fw-cell__hit parts-type">
              <span className={`fw-type-${key}`} data-type={key}>
                {sample}
              </span>
              <span className="fw-cell__end">{name}</span>
            </div>
          </li>
        ))}
      </Group>

      <Group
        title="Quick actions"
        headingId="parts-press"
        footer="Press and hold: each answers on pointer-down."
      >
        <Cell
          icon="chore-bed"
          title="Add a chore"
          subtitle="Maya, Leo or everyone"
          onClick={() => setOpen(true)}
          chevron
        />
        <Cell icon="minus-circle" tone="missed" title="Give a penalty" href="#parts-press" />
        <Cell
          icon="shopping-cart"
          tone="reward"
          title="Groceries"
          subtitle="12 on the list · 2 asked for"
          trailing="Kroger"
          href="#parts-press"
        />
      </Group>

      <Group title="Repeats" headingId="parts-seg" footer="Segmented: two to four choices.">
        <li className="fw-cell">
          <div className="fw-cell__hit">
            <Segmented
              label="Repeats"
              name="repeats"
              value={repeat}
              onChange={setRepeat}
              options={[
                { value: 'daily', label: 'Daily' },
                { value: 'weekly', label: 'Weekly' },
                { value: 'monthly', label: 'Monthly' },
              ]}
            />
          </div>
        </li>
      </Group>

      <Group title="Settings" headingId="parts-switch">
        <li className="fw-cell">
          <Switch
            label="Private"
            hint="Only grown-ups see it"
            checked={privateOn}
            onChange={setPrivate}
          />
        </li>
        <li className="fw-cell">
          <Switch label="Asks need a grown-up’s OK" checked={okOn} onChange={setOk} />
        </li>
      </Group>

      <Group title="Spacing" headingId="parts-space">
        {SPACING.map(([token, name]) => (
          <li key={token} className="fw-cell">
            <div className="fw-cell__hit">
              <span className="parts-space" style={{ width: `var(${token})` }} aria-hidden="true" />
              <span className="fw-cell__text">
                <span className="fw-cell__title">{name}</span>
              </span>
              <code className="fw-cell__end">{token}</code>
            </div>
          </li>
        ))}
      </Group>

      <Group
        title="Materials"
        headingId="parts-mat"
        footer={
          surface === 'board'
            ? 'The board stays solid: no blur.'
            : 'The bar above is translucent over what scrolls under it.'
        }
      >
        <li className="fw-cell">
          <div className="fw-cell__hit parts-mats">
            <span className="parts-mat parts-mat--bar">Bar</span>
            <span className="parts-mat parts-mat--sheet">Sheet</span>
            <span className="parts-mat parts-mat--scrim">Scrim</span>
          </div>
        </li>
      </Group>

      <Group
        title="Motion"
        headingId="parts-motion"
        footer={saved ?? 'Drag the sheet down, or flick it; grab it again while it moves.'}
      >
        <li className="fw-cell">
          <div className="fw-cell__hit parts-curves">
            <Curve label="Sheet opens" shape={SHEET_OPEN} />
            <Curve label="Sheet closes" shape={SHEET_CLOSE} />
          </div>
        </li>
        <Cell
          icon="clipboard-list"
          title="Open a sheet"
          subtitle="New chore, with Cancel and Save on top"
          onClick={() => setOpen(true)}
          chevron
        />
      </Group>

      <div className="parts-tail" />

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="New chore"
        surface={surface}
        action={{
          label: 'Save',
          onAction: () => {
            setSaved('Saved: Make bed, for Maya, weekly.');
            setOpen(false);
          },
        }}
      >
        <Group title="Chore" headingId="sheet-chore">
          <Cell icon="chore-bed" title="Make bed" subtitle="Before school" />
          <Cell icon="users" title="Who" trailing="Maya" chevron onClick={() => {}} />
        </Group>
        <Group title="Repeats" headingId="sheet-repeats">
          <li className="fw-cell">
            <div className="fw-cell__hit">
              <Segmented
                label="Repeats"
                name="sheet-repeats"
                defaultValue="weekly"
                options={[
                  { value: 'daily', label: 'Daily' },
                  { value: 'weekly', label: 'Weekly' },
                ]}
              />
            </div>
          </li>
          <li className="fw-cell">
            <Switch label="Private" defaultChecked={false} name="private" />
          </li>
        </Group>
      </Sheet>
    </div>
  );
}
