import { defineConfig, devices } from '@playwright/test';

// Brand checks (WP-37, 06 §11): tile style snapshots in both themes, axe contrast on the shells,
// manifests, fonts and the service worker. CI's build job runs them against `next start` on the
// build it just made, so they gate every pull request without a deployment.
// [NFR-16][D-127] The admin app runs on parents' iPhones, so the goal, form and admin layout specs
// run again as an iPhone in WebKit, Safari's engine (WP-100): iPhone Safari draws its own form
// controls, which Chrome never showed. CI installs WebKit; a machine without it runs `--project=chrome`.
const executablePath = process.env.CHROMIUM_PATH;

export default defineConfig({
  testDir: './ui',
  // Computed styles are the same on every machine, so one snapshot per name, no platform suffix.
  snapshotPathTemplate: '{testDir}/__snapshots__/{arg}{ext}',
  fullyParallel: true,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:3100',
    // [D-110] A failed test keeps its trace (CI uploads test-results as brand-checks), so a red that
    // shows only in WebKit, where no one here can run it, says its own cause (WP-113).
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chrome',
      use: {
        ...devices['Desktop Chrome'],
        ...(executablePath ? { launchOptions: { executablePath } } : {}),
      },
    },
    // [D-110] WebKit runs with the app's service worker blocked (WP-113). Once it controls a page,
    // Playwright's WebKit neither routes that page's fetches to the test (a held save is answered)
    // nor always survives a navigation under it ("WebKit encountered an internal error"), so the
    // WebKit reds of 21 October came and went with when the worker took control. None of these
    // specs tests the worker; the board's and offline specs that do run in Chrome.
    {
      name: 'iphone',
      use: { ...devices['iPhone 13'], serviceWorkers: 'block' },
      // [D-110] Measured on CI's WebKit: the slowest, goals.spec's fit check (four pages, each with
      // axe's contrast scan), took 15 to 27 s and timed out past 30 s on a slower runner; 100 s
      // keeps more than 3× the slowest. Every other iPhone test took under 17 s.
      timeout: 100_000,
      testMatch: [
        // [NFR-11-m] The shared wait before a measure, in WebKit too (WP-144).
        'settled.spec.ts',
        'controls.spec.ts',
        'prefetch.spec.ts',
        'goals.spec.ts',
        'goal-steps.spec.ts',
        'goal-perfect.spec.ts',
        'goal-form-summary.spec.ts',
        'goal-items.spec.ts',
        'forms.spec.ts',
        'admin-day.spec.ts',
        'admin-menu.spec.ts',
        'groceries.spec.ts',
        'meal-groceries.spec.ts',
        'chores.spec.ts',
        'home-groceries.spec.ts',
        'reward-folds.spec.ts',
        'day-folds.spec.ts',
        'points-register.spec.ts',
        'grocery-brands.spec.ts',
        'grocery-asks.spec.ts',
        'grocery-staples.spec.ts',
        'grocery-for-later.spec.ts',
        'grocery-bought.spec.ts',
        'on-time.spec.ts',
        // [NFR-17] Home's sheets in WebKit (WP-129).
        'home.spec.ts',
        // [D-164] The redesign's foundation (WP-132).
        'brand-parts.spec.ts',
        // [D-170] WP-137's Settings and set-up (the board's own sleep is the Pi's Chromium, not an
        // iPhone's: board-sleep stays in chrome).
        'school.spec.ts',
        'health.spec.ts',
        'members.spec.ts',
        'insights.spec.ts',
        'reminders.spec.ts',
        'link-me.spec.ts',
        'boards.spec.ts',
        'calendars.spec.ts',
        'tags.spec.ts',
        'settings-family.spec.ts',
        'help.spec.ts',
      ],
    },
    // [NFR-16][D-132] Safari on a Mac (WP-96): the screens WP-96 changes again in desktop WebKit at
    // 1280 px, as the laptop pictures of the side-by-side are. Desktop Safari's own chrome is not
    // drawn; WebKit is its engine, so its layout and form controls are. Limit as the iPhone's.
    // [MEAL-27] WP-112's Home Groceries card too. [NFR-18] WP-95's Rewards and Members folds too,
    // and WP-97's Today, My tasks and Insights. [RWD-21] WP-114's goal Some items. [PTS-08] WP-115's
    // points register. [MEAL-29] WP-116's grocery brands. [MEAL-22] WP-107's grocery asks. [MEAL-21]
    // WP-106's staples. [NFR-16-w] WP-118's tap during a real prefetch. [CHR-24] WP-117's Done on
    // time…. [MEAL-31] WP-127's For later. [MEAL-32] WP-131's Bought before.
    {
      name: 'mac',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1280, height: 800 },
        serviceWorkers: 'block',
      },
      timeout: 100_000,
      testMatch: [
        'chores.spec.ts',
        'home-groceries.spec.ts',
        'reward-folds.spec.ts',
        'day-folds.spec.ts',
        'goal-items.spec.ts',
        'points-register.spec.ts',
        'grocery-brands.spec.ts',
        'grocery-asks.spec.ts',
        'grocery-staples.spec.ts',
        'grocery-for-later.spec.ts',
        'grocery-bought.spec.ts',
        'prefetch.spec.ts',
        'on-time.spec.ts',
        'brand-parts.spec.ts',
        // [NFR-17] Home's sheets in WebKit (WP-129).
        'home.spec.ts',
        // [D-170] WP-137's Settings and set-up.
        'school.spec.ts',
        'health.spec.ts',
        'members.spec.ts',
        'insights.spec.ts',
        'boards.spec.ts',
        'calendars.spec.ts',
        'tags.spec.ts',
        'settings-family.spec.ts',
      ],
    },
  ],
  webServer: {
    command: 'pnpm --filter @familywise/web exec next start -p 3100',
    url: 'http://localhost:3100/api/health',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
