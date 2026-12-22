'use client';

import { Avatar, type AvatarKey, Icon, Logo, type MemberColor, Sheet } from '@familywise/ui';
import Link from 'next/link';
import { useState } from 'react';
import { NAV_GROUPS } from '@/lib/admin-nav';
import { signOut } from './actions';

/** Who is signed in, as the menu shows them; null before they are linked to someone in the family. */
export interface NavWho {
  name: string;
  avatarKey: AvatarKey | null;
  color: MemberColor;
}

/** How many check-offs wait for a parent, to see; the button or link it is on says it in words. */
function Count({ n }: { n: number }) {
  return (
    <span className="fw-shell__count" aria-hidden>
      {n}
    </span>
  );
}

/**
 * The menu's pages, Help, who is signed in and Sign out: the same list down the laptop's side and in
 * the phone's sheet.
 */
function MenuList({
  current,
  countOf,
  who,
  onGo,
}: {
  current: string;
  countOf: (href: string) => number | null;
  who: NavWho | null;
  onGo?: () => void;
}) {
  return (
    <>
      <div className="fw-shell__pages">
        {NAV_GROUPS.map((g) => (
          <div key={g.label} className="fw-shell__group" role="group" aria-label={g.label}>
            <p className="fw-shell__label" aria-hidden>
              {g.label}
            </p>
            <ul className="fw-shell__list" data-pages={g.pages.length}>
              {g.pages.map((p) => (
                <li key={p.href}>
                  <Link
                    href={p.href}
                    className="fw-shell__link fw-press"
                    aria-current={p.href === current ? 'page' : undefined}
                    aria-label={
                      countOf(p.href) ? `${p.label}, ${countOf(p.href)} waiting for you` : undefined
                    }
                    onClick={onGo}
                  >
                    <Icon name={p.icon} size={22} />
                    <span className="fw-shell__text">{p.label}</span>
                    {countOf(p.href) ? <Count n={countOf(p.href)!} /> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="fw-shell__foot">
        <ul className="fw-shell__list">
          <li>
            <Link href="/help" className="fw-shell__link fw-press" onClick={onGo}>
              <Icon name="book-open" size={22} />
              <span className="fw-shell__text">Help</span>
            </Link>
          </li>
        </ul>
        <div className="fw-shell__who">
          {who ? (
            <>
              <Avatar
                name={who.name}
                avatarKey={who.avatarKey}
                color={who.color}
                size={32}
                decorative
              />
              <span className="fw-shell__name">{who.name}</span>
            </>
          ) : (
            <span className="fw-shell__name" />
          )}
          <form action={signOut}>
            <button type="submit" className="fw-shell__out fw-press">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

/**
 * [NFR-15][US-107] The admin app's one menu (WP-51, D-81), on the redesign (WP-138). On a laptop it
 * stays down the left of every page, on the bar's material; on a phone a bar stays at the top of the
 * page with Menu, which opens the same list as a sheet: Close, Escape, the scrim or a drag shuts it.
 * Today carries how many check-offs wait for a parent.
 */
export function AdminNav({
  current,
  waiting,
  asks = 0,
  who,
}: {
  /** The menu item to mark (a page Settings holds marks Settings). */
  current: string;
  waiting: number;
  /** [MEAL-22] Grocery asks waiting for a parent, counted on Groceries (WP-107). */
  asks?: number;
  who: NavWho | null;
}) {
  const [open, setOpen] = useState(false);
  const count = waiting > 0 ? waiting : null;
  const total = waiting + asks > 0 ? waiting + asks : null;
  // Today counts check-offs and lunch changes; Groceries the grocery asks.
  const countOf = (href: string) =>
    href === '/admin/today' ? count : href === '/admin/groceries' && asks > 0 ? asks : null;

  return (
    <header className="fw-shell">
      <div className="fw-shell__top">
        <Logo width={128} />
        <button
          type="button"
          className="fw-shell__menu fw-press"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={total ? `Menu, ${total} waiting for you` : undefined}
          onClick={() => setOpen(true)}
        >
          <Icon name="menu" size={20} />
          Menu
          {total ? <Count n={total} /> : null}
        </button>
      </div>
      <nav id="admin-menu" aria-label="Admin" className="fw-shell__nav">
        <div className="fw-shell__head">
          <Logo width={148} />
        </div>
        <MenuList current={current} countOf={countOf} who={who} />
      </nav>
      {/* The sheet's list is drawn only while it is open, so a closed menu holds each link once. */}
      <Sheet open={open} onClose={() => setOpen(false)} title="Menu" cancelLabel="Close">
        {open ? (
          <nav aria-label="Admin" className="fw-shell__sheet">
            <MenuList current={current} countOf={countOf} who={who} onGo={() => setOpen(false)} />
          </nav>
        ) : null}
      </Sheet>
    </header>
  );
}
