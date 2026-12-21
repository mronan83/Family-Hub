import type { IconName } from '@familywise/ui';

// [NFR-15][US-107] The admin app's one menu (WP-51, D-81): the pages a parent uses in a day, the
// family's own pages, and Settings, a page of its own that holds the pages set once and left alone,
// in four groups since WP-137 (D-170 (1)).

export interface NavPage {
  href: string;
  label: string;
  icon: IconName;
}

export interface SettingsPage extends NavPage {
  /** What it is for: its page's subtitle; on Settings, Health's group foot and Help's line. */
  what: string;
}

export interface NavGroup {
  label: string;
  pages: NavPage[];
}

export const SETTINGS_HREF = '/admin/settings';

const FAMILY_OPTIONS: SettingsPage = {
  href: '/admin/settings/family',
  label: 'Family options',
  icon: 'family',
  what: 'The day the week starts on, how check-offs count, the weather on the boards, and the admins.',
};
const SCHOOL: SettingsPage = {
  href: '/admin/school',
  label: 'School',
  icon: 'backpack',
  what: 'School years, terms, breaks and days off, so chores and lunch follow the school calendar.',
};
const CALENDARS: SettingsPage = {
  href: '/admin/calendars',
  label: 'Calendars',
  icon: 'calendar',
  what: 'The family’s calendars: who each one is for, and its color.',
};
const BOARDS: SettingsPage = {
  href: '/admin/devices',
  label: 'Boards',
  icon: 'board',
  what: 'The boards in the house: their theme, text size, calendars and home screen.',
};
const TAGS: SettingsPage = {
  href: '/admin/tags',
  label: 'Tags',
  icon: 'tag',
  what: 'Labels like Morning or Kitchen that group chores and let goals count by kind.',
};
// [PTS-09] Penalties (WP-120): the on/off and the reasons.
const PENALTIES: SettingsPage = {
  href: '/admin/settings/penalties',
  label: 'Penalties',
  icon: 'minus-circle',
  what: 'Consequences in points or money, each with a reason the board shows.',
};
const REMINDERS: SettingsPage = {
  href: '/admin/reminders',
  label: 'Reminders',
  icon: 'bell',
  what: 'Your own reminders: when they come, and on which phones and laptops.',
};
const HEALTH: SettingsPage = {
  href: '/admin/health',
  label: 'Health',
  icon: 'activity',
  what: 'Whether calendars, menus and the nightly jobs are running.',
};

export const HELP_HREF = '/help';

/** [NFR-15][D-170 (1)] Help's row on Settings: the user guide, which stays in the menu too. */
export const HELP_ROW: SettingsPage = {
  href: HELP_HREF,
  label: 'The user guide',
  icon: 'book-open',
  what: 'How each part works, step by step',
};

export interface SettingsGroup {
  label: string;
  pages: readonly SettingsPage[];
  /** A footnote under the group: what its one page is for (Health's, D-170 (1)). */
  foot?: string;
}

/**
 * [NFR-15][D-170 (1)] Settings as one grouped list (WP-137): The family, Boards and phones, Behind
 * the scenes, and Help last. Each page is named once.
 */
export const SETTINGS_GROUPS: readonly SettingsGroup[] = [
  { label: 'The family', pages: [FAMILY_OPTIONS, SCHOOL, CALENDARS, TAGS, PENALTIES] },
  { label: 'Boards and phones', pages: [BOARDS, REMINDERS] },
  { label: 'Behind the scenes', pages: [HEALTH], foot: HEALTH.what },
  { label: 'Help', pages: [HELP_ROW] },
];

/**
 * [NFR-15] The pages Settings holds, in its order: each a page of its own with the way back to
 * Settings. Help is a row on Settings but keeps its own way back (‹ FamilyWise), so it is not one.
 */
export const SETTINGS_PAGES: readonly SettingsPage[] = SETTINGS_GROUPS.flatMap(
  (g) => g.pages,
).filter((p) => p.href !== HELP_HREF);

/** [NFR-15] The menu, in its groups. */
export const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: 'Your day',
    pages: [
      { href: '/admin', label: 'Home', icon: 'home' },
      { href: '/admin/today', label: 'Today', icon: 'list-check' },
      { href: '/admin/my', label: 'My tasks', icon: 'user' },
    ],
  },
  {
    label: 'The family',
    pages: [
      { href: '/admin/chores', label: 'Chores', icon: 'clipboard-check' },
      { href: '/admin/members', label: 'Members', icon: 'family' },
      { href: '/admin/rewards', label: 'Rewards', icon: 'gift' },
      { href: '/admin/goals', label: 'Goals', icon: 'target' },
      { href: '/admin/meals', label: 'Meals', icon: 'utensils' },
      { href: '/admin/groceries', label: 'Groceries', icon: 'shopping-cart' },
      { href: '/admin/insights', label: 'Insights', icon: 'chart' },
    ],
  },
  {
    label: 'Set-up',
    pages: [{ href: SETTINGS_HREF, label: 'Settings', icon: 'settings' }],
  },
];

/** The menu item to mark for a page: a page Settings holds marks Settings. */
export function navCurrent(page: string): string {
  return SETTINGS_PAGES.some((p) => p.href === page) ? SETTINGS_HREF : page;
}

/** The Settings page a page belongs to, for its way back; null for any other page. */
export function settingsPage(page: string): SettingsPage | null {
  return SETTINGS_PAGES.find((p) => p.href === page) ?? null;
}
