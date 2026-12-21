import { describe, expect, it } from 'vitest';
import {
  HELP_HREF,
  HELP_ROW,
  NAV_GROUPS,
  navCurrent,
  SETTINGS_GROUPS,
  SETTINGS_HREF,
  SETTINGS_PAGES,
  settingsPage,
} from './admin-nav';

// [NFR-15][D-170 (1)] Settings as one grouped list (WP-137).
describe('Settings’ groups', () => {
  it('[NFR-15-c] name every Settings page once, in order, with Help last', () => {
    expect(SETTINGS_GROUPS.map((g) => g.label)).toEqual([
      'The family',
      'Boards and phones',
      'Behind the scenes',
      'Help',
    ]);
    const rows = SETTINGS_GROUPS.flatMap((g) => g.pages.map((p) => p.label));
    expect(rows).toEqual([
      'Family options',
      'School',
      'Calendars',
      'Tags',
      'Penalties',
      'Boards',
      'Reminders',
      'Health',
      'The user guide',
    ]);
    const hrefs = SETTINGS_GROUPS.flatMap((g) => g.pages.map((p) => p.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    // Every page Settings holds is in a group, once, in the groups' order; Help is the last row.
    expect(SETTINGS_PAGES.map((p) => p.href)).toEqual(hrefs.slice(0, -1));
    expect(SETTINGS_GROUPS.at(-1)!.pages).toEqual([HELP_ROW]);
    expect(HELP_ROW.href).toBe('/help');
    // Health's "what" is its group's foot (D-170 (1)).
    expect(SETTINGS_GROUPS[2]!.foot).toBe(
      'Whether calendars, menus and the nightly jobs are running.',
    );
  });

  it('[NFR-15-c] a Settings page still finds its way back to Settings, and marks it in the menu', () => {
    for (const p of SETTINGS_PAGES) {
      expect(settingsPage(p.href), p.href).toEqual(p);
      expect(navCurrent(p.href), p.href).toBe(SETTINGS_HREF);
    }
    // Help keeps its own way back (‹ FamilyWise) and its place in the menu's foot.
    expect(settingsPage(HELP_HREF)).toBeNull();
    expect(navCurrent(HELP_HREF)).toBe(HELP_HREF);
    // A page of the family's marks itself.
    expect(settingsPage('/admin/meals')).toBeNull();
    expect(navCurrent('/admin/meals')).toBe('/admin/meals');
    // Insights and Members stay in the menu, not on Settings (D-170 (14)).
    const menu = NAV_GROUPS.flatMap((g) => g.pages.map((p) => p.href));
    expect(menu).toEqual(expect.arrayContaining(['/admin/insights', '/admin/members']));
    expect(SETTINGS_PAGES.map((p) => p.href)).not.toContain('/admin/insights');
  });
});
