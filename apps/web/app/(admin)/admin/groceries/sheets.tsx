'use client';
// [NFR-13][D-166] The client parts of Groceries on the redesign (WP-134): rows that open a sheet
// (Asked for and Running low? on a phone; For later, Got recently, Bought before and Staples
// everywhere), an item's ⋯, a sheet the address opens (Edit, Move to…, Store…, Brand…), and List
// settings with its pages. Each sheet holds the server's own forms, so every button sends what it
// sent before; only where it sits changes.
import { Icon, type IconName, Sheet } from '@familywise/ui';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';

/** The laptop's width, from which Asked for and Running low? sit in a column instead (D-166 (2)). */
const LAPTOP = '(min-width: 900px)';

const OPEN_EVENT = 'fw-open-sheet';

/** [NFR-13-v] A button that opens the `SheetRow` of that name: Meals' + above the title. */
export function OpenSheet({
  name,
  label,
  icon,
  children,
}: {
  name: string;
  label: string;
  icon?: IconName;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`fw-pagebar__btn fw-press${icon ? ' fw-pagebar__icon' : ''}`}
      aria-label={label}
      aria-haspopup="dialog"
      onClick={() => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: name }))}
    >
      {icon ? <Icon name={icon} size={22} /> : children}
    </button>
  );
}

/**
 * Links and buttons inside a sheet's children close it once their work has started; not those inside
 * `data-sheet-stays` (the register's filters, which reopen it by the address anyway): closing on a
 * timer while the next page arrives could land after that page reopened it (WP-137).
 */
function closeOnPick(close: () => void) {
  return (e: React.MouseEvent) => {
    const hit = (e.target as Element).closest('a[href]');
    if (hit && !hit.closest('[data-sheet-stays]')) setTimeout(close);
  };
}

/**
 * [NFR-13-p][NFR-13-t] A row that opens a sheet: its icon, title and line, an optional tag at its
 * end, and a chevron. `phoneOnly` rows are hidden on a laptop, and only open by the address there.
 */
export function SheetRow({
  icon,
  tone = 'plain',
  title,
  sub,
  end,
  sheetTitle,
  open: openAtFirst = false,
  phoneOnly = false,
  lapOnly = false,
  action,
  label,
  name,
  keepOpen = false,
  danger = false,
  cancelLabel = 'Close',
  children,
}: {
  /** [D-168] The sheet's left button: Close, or Cancel where it asks first (Stop a rule). */
  cancelLabel?: string;
  icon: IconName;
  tone?: 'primary' | 'reward' | 'plain';
  /** [CHR-01-b][D-167] In missed red: Archive, Cancel a goal (WP-135). */
  danger?: boolean;
  title: ReactNode;
  sub?: ReactNode;
  end?: ReactNode;
  sheetTitle: string;
  open?: boolean;
  phoneOnly?: boolean;
  /** [NFR-13-y] Shown only on a laptop, so opened by the address only there (WP-135's column). */
  lapOnly?: boolean;
  /**
   * The sheet's one action on its bar (Asked for's Add all), submitting a form by its id; or, with
   * `href`, going there (Chores' Filters: Clear, WP-135).
   */
  action?: { label: string; form?: string; href?: string; ariaLabel?: string };
  /** The row's name for a screen reader, when its words alone are not enough. */
  label?: string;
  /** [NFR-13-v] A name an `OpenSheet` button elsewhere on the page opens it by (Meals' +). */
  name?: string;
  /**
   * Stay open after a form in it is sent (Asked for: several asks in a row). Otherwise the sheet
   * closes as its form goes, so the notice that follows, and its Undo, are in view.
   */
  keepOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  useEffect(() => {
    if (!name) return;
    const on = (e: Event) => {
      if ((e as CustomEvent<string>).detail === name) setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
  }, [name]);
  useEffect(() => {
    // Opened by the address (?open=asked, a notice after Add it): only where the row is shown.
    if (
      !openAtFirst ||
      (phoneOnly && matchMedia(LAPTOP).matches) ||
      (lapOnly && !matchMedia(LAPTOP).matches)
    )
      return;
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst, phoneOnly, lapOnly]);
  return (
    <li
      className={`fw-cell fw-cell--icon${phoneOnly ? ' fw-groc__phone' : ''}${danger ? ' fw-cell--danger' : ''}`}
    >
      <button
        type="button"
        className="fw-cell__hit fw-press"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen(true)}
      >
        <span className="fw-cell__icon" data-tone={tone}>
          <Icon name={icon} size={20} />
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">{title}</span>
          {sub ? <span className="fw-cell__sub">{sub}</span> : null}
        </span>
        {end ? <span className="fw-cell__end">{end}</span> : null}
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={sheetTitle}
        cancelLabel={cancelLabel}
        action={
          action
            ? {
                label: action.label,
                form: action.form,
                ariaLabel: action.ariaLabel,
                onAction: action.href
                  ? () => router.push(action.href!, { scroll: false })
                  : undefined,
              }
            : undefined
        }
      >
        <div
          onClick={closeOnPick(() => setOpen(false))}
          onSubmit={keepOpen ? undefined : () => setOpen(false)}
        >
          {children}
        </div>
      </Sheet>
    </li>
  );
}

/** [NFR-13-q] An item's ⋯: a sheet with why it's on the list and what can be done with it. */
export function ItemMenu({
  title,
  label,
  open: openAtFirst = false,
  children,
}: {
  title: string;
  label: string;
  open?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(openAtFirst);
  return (
    <>
      <button
        type="button"
        className="fw-rowmore fw-press"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="more" size={22} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title} cancelLabel="Close">
        <div onClick={closeOnPick(() => setOpen(false))}>{children}</div>
      </Sheet>
    </>
  );
}

/**
 * [NFR-13-q][NFR-13-r] A sheet the address opens (?edit=, ?move=, ?storeOf=, ?brandOf=, a Select
 * tool): open from the start; Cancel, Escape and the scrim go back to the page without it.
 */
export function RouteSheet({
  title,
  closeHref,
  action,
  cancelLabel,
  children,
}: {
  title: string;
  closeHref: string;
  /** Its top start's words: Cancel (a form), or Close (WP-136: a goal's missed day). */
  cancelLabel?: string;
  /** Its action on the bar: submits the form with this id (Save, Move, Done). */
  action?: { label: string; form: string; ariaLabel?: string };
  children: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  return (
    <Sheet
      open={open}
      onClose={() => {
        setOpen(false);
        router.replace(closeHref, { scroll: false });
      }}
      title={title}
      action={action}
      cancelLabel={cancelLabel}
    >
      {children}
    </Sheet>
  );
}

export type SettingsPage = 'settings' | 'categories' | 'stores' | 'brands';

/**
 * [NFR-13-s] List settings, from the page's ⋯ (D-166 (3), (4)): the grown-up's OK, where new items
 * go, and Categories, Stores and Brands as pages with Back. A change made on a page comes back to it.
 */
export function SettingsSheet({
  open: openAtFirst = null,
  pages,
  rows,
}: {
  /** The page to open at first: after a change made in it, or a link to it. */
  open?: SettingsPage | null;
  pages: Record<SettingsPage, ReactNode>;
  /** The settings page's rows for Categories, Stores and Brands: their words. */
  rows: Record<Exclude<SettingsPage, 'settings'>, { sub: string; icon: IconName; title: string }>;
}) {
  const [open, setOpen] = useState(openAtFirst !== null);
  const [page, setPage] = useState<SettingsPage>(openAtFirst ?? 'settings');
  const titles: Record<SettingsPage, string> = {
    settings: 'List settings',
    categories: 'Categories',
    stores: 'Stores',
    brands: 'Brands',
  };
  return (
    <>
      <button
        type="button"
        className="fw-pagebar__btn fw-pagebar__icon fw-press"
        aria-label="List settings"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setPage('settings');
          setOpen(true);
        }}
      >
        <Icon name="more" size={22} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={titles[page]}
        cancelLabel="Close"
        back={
          page === 'settings' ? undefined : { label: 'Back', onBack: () => setPage('settings') }
        }
      >
        {page === 'settings' ? (
          <>
            {pages.settings}
            <section className="fw-group" aria-labelledby="places-heading">
              <h2 className="fw-group__title" id="places-heading">
                <span>Categories and stores</span>
              </h2>
              <ul className="fw-group__list" role="list">
                {(['categories', 'stores', 'brands'] as const).map((p) => (
                  <li key={p} className="fw-cell fw-cell--icon">
                    <button
                      type="button"
                      className="fw-cell__hit fw-press"
                      onClick={() => setPage(p)}
                    >
                      <span className="fw-cell__icon" data-tone="primary">
                        <Icon name={rows[p].icon} size={20} />
                      </span>
                      <span className="fw-cell__text">
                        <span className="fw-cell__title">{rows[p].title}</span>
                        <span className="fw-cell__sub">{rows[p].sub}</span>
                      </span>
                      <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
            <p className="fw-group__foot fw-groc__sync">
              FamilyWise’s own list. Apple Reminders sync is off.
            </p>
          </>
        ) : (
          pages[page]
        )}
      </Sheet>
    </>
  );
}

/**
 * [NFR-13-x] A sheet with no row of its own, opened by an `OpenSheet` button of its name (the Meal
 * library's and School menus' +), or open at first (?add=1, a menu's search results).
 */
export function NamedSheet({
  name,
  title,
  open: openAtFirst = false,
  action,
  children,
}: {
  name: string;
  title: string;
  open?: boolean;
  /** [MEAL-02-a] Its action on the bar: submits the form with this id (Add meal, WP-135). */
  action?: { label: string; form: string };
  children: ReactNode;
}) {
  const [open, setOpen] = useState(openAtFirst);
  useEffect(() => {
    const on = (e: Event) => {
      if ((e as CustomEvent<string>).detail === name) setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
  }, [name]);
  useEffect(() => {
    // Opened by a link inside the app (the library's Duplicate, ?copy=): the address changed
    // without a new page, so the sheet opens on the prop turning true, not only at first render.
    if (!openAtFirst) return;
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst]);
  return (
    <Sheet open={open} onClose={() => setOpen(false)} title={title} action={action}>
      <div className="fw-meal-sheet">{children}</div>
    </Sheet>
  );
}
