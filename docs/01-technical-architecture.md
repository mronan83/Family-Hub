# 01 — Technical Architecture

> Version 0.8 · Status: build baseline · Maintained by Claude Code
> v0.8.111: the board's Calendar, Chores and a person's screen on the redesign (WP-140, D-174, §12.14): hours that grow for a title, a month that always fits, Home's rows and parts on the other screens, lists that share a column in whole rows, and a sheet for what they open.
> v0.8.110: Home on a family's real days (WP-145, D-173, §12.13): the calendar as tall as what it holds, whole rows with a "N more" button, one row for a to-do overdue from several days.
> v0.8.109: the board's Home and rail on the redesign (WP-139, D-172, §12.12): one top bar for the board, its lines from the home screen's cards, what waits in the foundation's sheet, Today's meals under the calendar, a rail whose pages stay, titles that wrap, and the now line off red.
> v0.8.108: the database test files run one at a time, since roles are the server's and not a database's (WP-144, §9.4).
> v0.8.107: the menu and the laptop shell on the redesign (WP-138, D-171, §12.11): a bar that stays on a phone with the menu as a sheet, a 240 px sidebar on the bar's material with its foot kept, wide pages up to 1080 px.
> v0.8.106: Settings and set-up on the redesign (WP-137, D-170, §12.10): rows that open sheets, single choices that submit as tapped, a board's own page.
> v0.8.105: e2e on a pull request, on request (WP-143, D-169, §9.5, §9.8): Actions → e2e → Run workflow with a PR's number runs the specs it changes on its preview, in the nightly run's group, and posts one comment on the PR.
> v0.8.104: Rewards, the points register, Goals and Penalties on the redesign (WP-136, D-168, §12.9): one button hierarchy, rows that open sheets on a phone and a right-hand column on a laptop, a child's Points as one sheet with pages, Change points coming back where it was changed.
> v0.8.103: Chores and every add and edit form on the redesign (WP-135, D-167, §12.8): grouped forms with Save in the form's bar, pickers that hold the form's own fields in a sheet, the icon as a row, Chores' rows with ⋯ sheets.
> v0.8.102: Groceries and Meals on the redesign (WP-134, D-166, §12.7): sheets that hold the server's own forms, opened by a tap or by the address; List settings with pages; Select's bar of tools; the week as one grouped list with today open.
> v0.8.101: Home and Today on the redesign (WP-133, D-165, §12.6): Today's rows a circle and ⋯, Who did it? and ⋯ as sheets inside the day's form, Select for Not actually done, the day beside Waiting for you on a laptop; Home's rows and tiles; Home's sheets on the foundation's `Sheet`.
> v0.8.100: the redesign's foundation (WP-132, D-164 confirmed, §12.5): tokens for type, materials and motion with the fallbacks built in, the spring in `packages/ui` and its `linear()` curves, and the grouped list, row, segmented control, switch and sheet.
> v0.8.99: the design direction and the board's motion budget (SPIKE-09, D-164, §12): blur measured on Pi-class Chromium drops frames, so the board stays on solid surfaces; the admin app gets translucent bars; one small spring of our own, no motion library.
> v0.8.98: Bought before, and staples by rhythm (WP-131, D-163): `grocery_bought()` gives every thing ever bought with its last item's details; the server learns each staple's rhythm (`lib/grocery-staples.ts`) and builds Bought before and the add field's recall (`lib/grocery-bought.ts`).
> v0.8.97: the board reads only what a change feeds (WP-128, D-161): a change's message names its table, and a grocery table's change reads the grocery list, any other the snapshot, `household` both (`readsFor()`); the e2e run judges a failed `afterAll` and an abandoned save to the worker's next result, and re-runs a file a hook's failure left tests of.
> v0.8.96: the board's live updates by Realtime Broadcast, and one read at a time (WP-126, D-159): the database sends a message on each active board's own private topic when a board-readable change commits, instead of Realtime polling the WAL for each board's Postgres Changes; a board's read is never joined by another while the database may still be running it (§6.1, §7).
> v0.8.95: the e2e run judges a red over the time it really ran (WP-125): a test failed in its `beforeAll` hook, which Playwright reports with no duration, up to the next result its worker ran or the pass's end; a server error in the preview's log over its request, from the log's time (the request's start) to the app's (when it failed) (§9.5).
> v0.8.94: penalties paid back through a goal (WP-122, D-154, D-158): a goal's win pays back its linked penalty rules in the transaction that saves the evaluation, and a win undone takes it back (§5.8); `penalty_payback` in Realtime, and the snapshot's `paybacks` (§5.7; `02` §4.2e).
> v0.8.93: penalty rules (WP-121, D-154, D-157): day close works out each household's penalty rules after it finalizes the day (`close_household_day()`, §5.6, §5.8); a parent's Mark done on time takes a rule's miss back in the same transaction (§5.8).
> v0.8.92: penalties (WP-120, D-154, D-156): `penalty` and `penalty_payment` in Realtime, so a money penalty or a payment tells the board to read again; the snapshot's `owes` per member while penalties are on; the ledger's `penalty` entries (§5.7, §7; `02` §4.2c).
> v0.8.91: a parent marks a missed or late chore done on time (WP-117, D-151): the check-off says so and goals read its time; the admin app asks first when a settled week changes (§5.2).
> v0.8.90: the e2e run reads the preview's own error log (WP-119, D-153): once a minute and before each verdict, with the Vercel CLI; a server error naming the infrastructure (a Supabase gateway's 502, a statement timeout) is a bad reading at its time (§9.5).
> v0.8.89: staples (WP-106, D-150): `grocery_buys()` reads each thing's buys from the history; the admin app learns each gap and what is running low (`lib/grocery-staples.ts`) for Groceries' Running low? and Staples and Home's line; `set_grocery_staple()` keeps Not now and Don't suggest (§5.12).
> v0.8.88: the board's Groceries asks, ticks off and takes off (WP-107, D-149): `POST /api/groceries` as the board (`ask_groceries()`, `call_off_grocery_ask()`, `board_tick_groceries()`, `board_remove_groceries()`, `board_restore_groceries()`), a parent decides on Groceries (`decide_grocery_asks()`); `grocery_ask` in Realtime; the approvals alert counts grocery asks (§5.7, §7).
> v0.8.87: grocery brands (WP-116, D-148): the household's own brands, found as typed by the app (`lib/grocery-brands.ts`) and saved by the one way in, `add_groceries()`; the brand filled in read from the items, as the store; the board reads the brands with `board_groceries()` and follows `grocery_brand` by Realtime.
> v0.8.86: the household points register (WP-115, D-147): Rewards → Points register (`/admin/rewards/points`), read through RLS by `points_register()` and `points_register_totals()` in parts of up to 1,000 rows; each bonus's payouts from `points_rule_payouts()`; the filters are the address, so every view is a link.
> v0.8.85: the e2e run's probes say where a slow reading's time went (WP-113, D-143): the database's own time in a slow probe, and the preview's own way to the test database (`GET /api/health/db`, previews only) every 15 s; a failed test names the page load or save it was still waiting for. `lunch_week()` works out each child's day once, a third of the board's snapshot time.
> v0.8.84: Groceries on Home and a preferred store (WP-112, D-142): the store suggested is last time's, then the household's preferred store, then Any store; Home's Groceries card adds through the one way in.
> v0.8.83: the grocery list and meals → groceries as built (WP-104, WP-105, D-138, D-139, D-140): one way in for every source, a starter list from Open Food Facts for the suggestion, the board's read beside its snapshot, recipes in Storage read for ingredients on the admin's own device, and a guarded fetch of a recipe link (§5.12, §10).
> v0.8.82: the grocery list's logic from its approved mockup (WP-103 to WP-107, D-138): Groceries is FamilyWise's own list and works without the Mac; categories and stores are the household's own, mirrored to Apple's sections where SPIKE-08 allows; the store in a reminder's notes; recipe files in Supabase Storage; ingredients read from a link, a PDF or a photo by free open-source text reading on the device (§4, §5.11).
> v0.8.81: each e2e spec its own made-up household (WP-111, D-137): a copy of the demo family's seed under the spec's own ids and sign-ins, made as the spec starts; nothing is loaded again after a failure; the run counts its Auth sign-ins (§9.5).
> v0.8.80: the two e2e reds of 17 October night (WP-110, D-136): a board reads its snapshot at once after its own ask or call-off, and an ask the server took says "Waiting for a grown-up"; the goal form's live summaries come from `POST /api/goals/summaries`, not a server action, so a save never queues behind one.
> v0.8.79: the three e2e reds of 17 October (WP-108, D-135): the run times the preview's `/api/health`; a late change's read or page loads all over 2 s is infrastructure evidence; a board marks a read still out (§9.5).
> v0.8.78: the smart grocery list, added at the owner's request and recorded only (SPIKE-08, WP-103 to WP-107, D-134): Apple Reminders stays the list; a sync program on the owner's Mac Studio (`MACSYNC`) keeps one shared Apple Reminders grocery list in two-way sync with Supabase, with its own key and a row on Health (§2, §3, §4, §5.11, §10, §11).
> v0.8.77: the e2e findings log and a run by hand (WP-98, D-130): every e2e run with a failed test adds one comment to the issue "E2E findings log", re-runs included; the run summary lists the tests that failed in more than one of the last 30 runs; `e2e.yml` can be started by hand on `main` when no other e2e run is queued or going (§9.5).
> v0.8.76: the e2e red triage (WP-102, D-129): the run hides every connection string from its summary and issues; a board's own read of a late change taking over 2 s is infrastructure evidence (§9.5).
> v0.8.75: the goal form's live summaries (WP-101, D-128): the form asks the server, a moment after each change, for the summaries Preview's own code works out (`liveGoal`, `apps/web/lib/goal-preview.ts`, `goal-summaries.ts`); the preview's facts gain the school's closures (§5.2).
> v0.8.74: perfect periods, and a family goal every child meets (WP-82, D-103, D-126): the rules engine counts another goal's periods and works an every-child goal out for each child (`ENGINE_VERSION` 4); a goal counting periods is worked out after the goal it counts (§5.2).
> v0.8.73: no model name in commits or pull requests (D-125), at the owner's request: `ci / checks` reads the branch's commit messages and its PR's title and body, and `pr-text` reads the title and body again on an edit (§9.3).
> v0.8.72: goals done by a time and paid in steps (WP-81, D-102, D-124): the rules engine reads each tick's time and the payout's steps (`ENGINE_VERSION` 3); the step paid is kept per period and goal (§5.2).
> v0.8.71: WP-50's contract (D-122), added at the owner's request: `save_calendar()` is the only save of a calendar (`save_calendar_source()` dropped), and a board reads a calendar's people only as `member_ids`.
> v0.8.71: goals that repeat each week, month or school term (WP-80, D-101, D-123): periods worked out by the rules engine (`ENGINE_VERSION` 2), stored in `reward_goal_period`, each paid once; facts read 14 days ahead for a repeating goal (§5.2).
> v0.8.70: a calendar for one or more people (WP-50, D-122): Calendars takes who a calendar is for as ticks, `save_calendar()` saves them, and a board reads each calendar's people (§5.4).
> v0.8.69: WP-34 follow-up: the Pi's screen helper runs as a systemd user service with the desktop's display, not from the desktop's start-up folder (§8).
> v0.8.68: approval alerts at once (WP-92, D-119): the database calls the reminders job for the household as something starts waiting, and each alert counts all that waits; the read-only `reminders-report` workflow says why each alert did or did not go (§ approval alerts).
> v0.8.67: sleep and wake per board (WP-34, D-116, D-117): the board's black cover, idle and set times, the waking touch that presses nothing, the burn-in drift, and the Pi's screen helper (§8).
> v0.8.66: Edit on a planned meal (WP-76, D-111): the Meals page edits an entry in place through `update_meal_entry()`.
> v0.8.65: nightly e2e reliability (WP-90, D-110): each worker signs in once per demo persona and reuses the session; a page is used only once React has hydrated it; no blind retries: a failure the infrastructure caused (a statement timeout, a reset connection, a Supabase or Auth 5xx, the preview not answering) re-runs that test once and is labelled in the run summary and the issue, an assertion failure never re-runs; the test database's reset ends sessions stuck in a transaction and logs who waited on them (§9.5).
> v0.8.64: e2e runs nightly only, on a preview of `main`, and never blocks a pull request or a deploy; the deploy gate reads the fast checks on the merge commit and on its pull request's head, and a refused or failed deploy, or a red nightly run, opens an issue (WP-88, D-108) (§9.2, §9.3, §9.5, §9.6).
> v0.8.63: the board's chore rows and rail entries grow with what is in them, so a browser that draws a chip or a word larger never spills or clips them (WP-71, D-100).
> v0.8.62: the board reloads itself after a new deploy, once idle with no dialog open (WP-78, D-99); "and" in a school menu joins a side like "with" (WP-78).
> v0.8.61: the board's reads after a change (WP-70, D-96): one that fails or is still out at 4 s is made again at once, up to three; the board shows when it heard, read and drew a change, for e2e; the calendar is `aria-busy` while a range's first read is out (§7).
> v0.8.60: next week's lunches picked on the board (WP-49, D-95): the board's Lunches screen reads `lunch_week()` itself for the coming week and changes a day through `POST /api/lunches` (`request_lunch()`), a child's change waiting for a parent on Today; `lunch_request` and `lunch_choice` in Realtime; the approvals alert counts lunch changes (§5.7, §7).
> v0.8.59: the school menu by section, as options (WP-64, D-94): `lib/menu/sections.ts` reads "or" and "with" into options for the feed, a file and a day typed in; the board's home shows the entree's options with a tap to the whole menu, and its Meals screen the menu a row a section (§5.5, §7).
> v0.8.58: a meal for any mix of people (WP-62, D-87): the snapshot's meals name each entry's people, and a lunch for several children who bring goes with each (§7).
> v0.8.57: an alert when something waits for a parent (WP-63, D-88): the `reminders` job also plans one approval alert per parent per run, grouped by child, opening Today or Rewards (§2, §5.6, §5.9).
> v0.8.56: a board's calendar range read is brought up to its newest snapshot at once (WP-65, D-92): a calendar unticked leaves a week that starts before yesterday with the snapshot's read (§7).
> v0.8.55: work as a planner and one worker session per item (D-90): approval typed in the worker's session, one approval merges and deploys, each pull request records its own item as done, a worker waits for another pull request's waiting e2e run before it pushes (§9.2, §9.5).
> v0.8.54: a test database for previews and e2e (WP-60, D-85): previews and e2e use the second free Supabase project; each run empties it and rebuilds it from the pull request's migrations; production's database changes only on deploy (§9.1, §9.3–9.5, §9.8, §9.10).
> v0.8.53: Home at a glance and Family options (WP-57, D-84): the admin app's Home as alerts and quick actions; the household's options in Settings; the day-close job applies a waiting change to the week's start day (§4, §5.6).
> v0.8.52: the board's calendar as a time grid (WP-52, D-82): all-day lanes, the home screen's hours lined up, Week and Day to scale, an event's details; the sync keeps an event's place (§5.4, §7).
> v0.8.51: one admin menu (WP-51, D-81): the admin app's menu in three groups, Settings with each part's status, Today's count (§4).
> v0.8.50: meals on the board (WP-28, D-80): the snapshot's `meals`, five meal tables in Realtime, today's meals above Today's list and the Meals screen (§7).
> v0.8.49: school menus (WP-27, D-79): the Nutrislice adapter, a CSV file and days typed in; the `menu_import` job daily over 28 days; a parent's days never replaced; a failed fetch keeps its menus (§5.5, §5.6).
> v0.8.48: school lunch (WP-26, D-78): buy or bring per child and school day, through `set_lunch()`, `set_lunch_defaults()` and `lunch_week()`.
> v0.8.47: meal planning (WP-25, D-77): the admin app's Meals page and meal library, through RLS and `add_meal_entry()`, `move_meal_entry()`, `copy_meal_week()` (and, from WP-76, `update_meal_entry()`).
> v0.8.46: goal payouts and the preview of a change (WP-39, D-75): `save_goal_evaluation()` pays an achievement in the same transaction and undoes it when the goal is undone (§6.2, §8); the goal form's Preview reads `goal_preview_facts()` and runs the engine without saving.
> v0.8.45: the jobs' queries stop after 60 seconds (D-76, §5.6).
> v0.8.44: the board's home screen is one screen with a rail (WP-48, D-74): the page never scrolls, each screen scrolls inside itself, and the calendar's view can be changed on the board until it goes home (§7).
> v0.8.43: e2e never spans the demo family's midnight: a run that would waits for it to pass (§9.5).
> v0.8.42: the board fits the screen it is on (WP-47, D-73): it zooms its 1920×1080 canvas to the screen, times its text size, so Chromium's device scale factor no longer matters (§7, §8).
> v0.8.41: Help in the admin app (D-72): `/help` is the user guide (`07`) made into a static page when the app is built, open without signing in (§3, §5.10).
> v0.8.40: the design system gains the icon picker and the Lucide icons beside our own, and sixteen member colors with Evening line shades (WP-46, D-70, §2 `UI`).
> v0.8.39: weather on the board (WP-45, D-69): Open-Meteo through the `weather` job every 30 minutes and a read when Home changes the place or unit; the board reads it from the snapshot only (§2, §3, §5.6, §7).
> v0.8.38: the board's home screen is a family dashboard, laid out by the household or a board's own layout (WP-35, D-66, D-67): what the snapshot carries for it, and the three-week window (§7).
> v0.8.37: calendars on the boards (WP-23, D-65): each board's own choice of calendars, the snapshot's calendar slice and `board_calendar()` for other ranges, and the board's Day, Week and Month (§7).
> v0.8.36: the board's outbox sends nothing while the browser says it is offline, and sends at once when it says it is back (D-64, §7).
> v0.8.35: calendar sync as built (WP-22, D-63): one call every 15 minutes syncs each household's calendars due; saving a link syncs it at once; a broken link is the calendar's own state, not a failing job (§5.4, §5.6, §6.4).
> v0.8.34: e2e reliability: each spec retires the board it paired when it ends, so no board outlives its spec (§9.5).
> v0.8.33: production's jobs leave the demo family alone (`household.is_demo`, D-62, §5.6, §9.5).
> v0.8.32: a parent links their own sign-in to themselves from Reminders, My tasks or their page on Members (`link_my_member()`, D-61, §6.2).
> v0.8.31: goal progress on the board is the server's while it is connected; projecting it offline is WP-44, a fallback only (D-60, §7).
> v0.8.30: the board's shop, requests and goals (WP-20, D-59): a child asks for a reward from their shop and calls a waiting one off; what they can spend, their requests, goal meters, nudges and a once-only celebration (`POST /api/goals/celebrated`); the shop, requests and goals in Realtime (§5.7, §7).
> v0.8.29: reminders as built (WP-40, D-58): the `reminders` job plans and claims in the database and sends by web push; the Reminders page, the bell in My tasks and an item's lead time; the vapid-keys workflow (§5.6, §5.9, §9.8).
> v0.8.28: bonus rules and the wishlist (WP-30, D-57): day close applies a parent's bonus rules to the stored history and posts each bonus once; `POST /api/wishes` for the board; the board's wish card (§5.6, §5.7, §5.8, §7).
> v0.8.27: goals (WP-19, D-56): the progress pipeline as built: the rules engine evaluates goals in `progress_reconcile` (every 5 minutes, minutes 1, 6, 11 …), right after a check-off where the job's key is present, and on the Goals page before it reads; each status change is applied once (§5.2, §5.6).
> v0.8.26: streak history and insights (WP-17, D-55): day close stores each member's days and runs from the rules engine, the Insights page, and the board's streak flame (§5.8, §7).
> v0.8.25: the board through an outage (WP-13, D-54): its outbox, last snapshot and check-offs in IndexedDB; the service worker keeps its page and build files; offline and stale lines; provisional points (§5.3, §7).
> v0.8.24: the rewards shop (WP-18, D-53): `POST /api/redemptions` and `/api/redemptions/cancel` for the board; a parent decides in the admin app; photos in a private Storage bucket per household (§5.7).
> v0.8.23: a parent's day (WP-12, D-52): the admin app records a parent's completions, unchecks, skips, approvals and rejections through `record_completions()`, with event ids from the form's request id; a batch is put back by `undo_uncheck_batch()` (§5.2).
> v0.8.22: the rules engine as built (WP-15, D-51): `evaluateGoal` and `evaluateHistory` in `packages/rules-engine`, pure and property-tested (§4, `02` §5).
> v0.8.21: the board's Today (WP-11, D-50): the board checks items off through an in-memory outbox and shows them at once; the snapshot carries today's items and the undo window, and `chore_occurrence` and `chore` are in Realtime (§5.2, §7).
> v0.8.20: the points ledger (WP-16, D-49): earns and reversals by trigger, a parent's adjustments, each member's points on the board's snapshot and in Realtime, and the status check covers points too (§5.6, §7).
> v0.8.19: everyone does their own (WP-43, D-47): an item with several people is planned one occurrence per person, or one shared (§3, §5.6).
> v0.8.18: the repository is public (D-48): what a public run page or artifact may hold, fork previews, and e2e on this repository's own commits only (§9.5, §9.8, §9.10).
> v0.8.17: completion events (WP-10, D-46): `POST /api/completions` records a batch as the caller, each event answered on its own; the `day_close` and `status_check` jobs (§5.2, §5.6).
> v0.8.16: occurrences (WP-09, D-45): planned in the database two weeks ahead; edits re-plan at once by trigger, and the hourly `occurrence_gen` job fills the window (§3, §5.6). Vercel no longer skips previews of commits that change no app code (§9.5).
> v0.8.15: school years (WP-21, D-44): day types worked out in the database, each member's school year with the default as fallback (§6.3).
> v0.8.14: the family list (WP-08, D-43): private items in RLS as built, and only an item's creator changes who sees it (§6.3). The migration runner's additive check ignores function bodies (§9.5).
> v0.8.13: WP-42 System Health (D-42): errors kept per household, usage read daily by the usage workflow (§4, §9.8, §9.10).
> v0.8.12: SPIKE-02 (ICS part): what iCloud publishes and how the sync reads it (§5.4).
> v0.8.11: Supabase's own sign-up is off (Y-9 done, §5.10).
> v0.8.10: WP-06 board shell (D-41): `board_snapshot` is the board's one read; the board keeps it live itself (notify, then read the snapshot from the browser), catches up on reconnect, and follows the household's time or an admin's theme hold (§7).
> v0.8.9: WP-05 and SPIKE-01 (D-40): boards pair in the database with an 8-digit code, keep a credential to sign in again unattended, and are disconnected for good; Realtime under RLS confirmed (§4, §5.1, §6.1).
> v0.8.8: WP-04 members: an adult member links only to an admin of the same household, enforced by the database (§6.2).
> v0.8.7: WP-03 admin sign-in and onboarding (D-39): no public sign-up; setup codes and invite links; accounts created by the server; demo sign-ins on previews; audit by triggers (§4, §5.10, §6.1, §6.2, §9.4, §9.5, §9.7, §9.8, §9.10).
> v0.8.6: WP-07 job framework: schedules as code synced by the deploy, `private.call_job`, `POST /api/jobs/[job]`, `job_health()`, the job-secret and job-run workflows, structured logs and `private.app_error` (§3, §5.6, §9.6, §9.8, §9.10).
> v0.8.5: migrations run through `scripts/db-migrate.sh` in the deploy, e2e and CI: one database means it can hold an open pull request's migration that `main` lacks, which `supabase db push` refuses (§9.4–9.6).
> v0.8.4: SPIKE-05 measured job calls on Vercel Hobby: the invocation pattern, the limits and the monthly budget are in §5.6; the job secret comes from a workflow (§9.8, D-38).
> v0.8.3: the deploy gate is `scripts/deploy-gate.sh`, and a test in `ci / checks` drives it through every refusal (§9.3, §9.6).
> v0.8.2: WP-37 brand system: `UI` builds its assets from `brand/` (§4); `ci / build` also runs the brand checks (§9.3).
> v0.8: one database (D-37): previews run as the demo family in the production project; the delivery loop includes your preview and approval (§9.1–9.5, §9.7–9.10, §11).
> v0.7.2: GitHub Free limits (D-36): the deploy workflow enforces the pull request gates (§9.2, §9.3, §9.6); all GitHub secrets are repository secrets (§9.8); GitHub Free constraints in §9.10.
> v0.7: reminders (D-35): `NOTIFY` component, `reminders` job, flow §5.9, VAPID secrets (§9.8), failure mode and alternative.
> v0.6: one family list (D-30..D-34): every member's chores and tasks in one model; one shared occurrence per due date with who-did-it credit; routines get missed, tasks carry over; Family view on the board and My tasks in admin; private items enforced by RLS (§4, §5.2, §5.6, §5.8, §6, §7, §11).
> v0.5.2: `ci / docs` gate: the interactive docs pages build without broken links and pass a layout check on 13 device profiles (§9.3).
> v0.5.1: Supabase publishable/secret API keys (§9.8); SPIKE-04 result: Nutrislice public menu API (§5.5).
> v0.5: free plans only (D-29): one shared Supabase preview project instead of per-PR branches, keepalive against inactivity pausing, migrations over the session pooler, own nightly backups, email limits (§9.10).
> v0.4: event-time ordering for completion events (D-20), today-only board with parent-only late credit (D-21), magic link + password sign-in (D-25), `UI` and `CICD` components, delivery pipeline without Docker or staging (§9, D-26).
> Companions: `00-README.md` · `02-data-model.md` · `03-user-stories.md` · `04-requirements-traceability.md` · `05-backlog.md` · `06-brand-and-style-guide.md`
> Component IDs (e.g. `BRD`, `API`) are used in the traceability matrix. Requirement IDs (e.g. `CHR-04`) are defined in `04`.

---

## 1. Architectural principles

1. **View + input layer, not a system of record for events.** Apple Calendar owns events (read-only here). This system owns chores, rewards, meals, school-year config.
2. **Events are the truth; status is a projection.** Completions are immutable, append-only events. Each occurrence carries a persisted `status` (including `missed`) produced by one SQL fold function, so history, streaks, and points are queryable, auditable, and rebuildable.
3. **A device is not a person.** The kitchen board authenticates as a scoped, revocable device principal, never as a parent.
4. **Reads direct, writes through the API.** The board reads (and subscribes) straight from Postgres under RLS; every write goes through validated API routes.
5. **Degrade, don't blank.** Any dependency failure (wifi, iCloud, school menu feed, Supabase) must leave the board showing the last good data with a quiet staleness indicator.
6. **Pure core.** Reward logic is a pure TypeScript package with no I/O, shared by server and board.
7. **Boring tech, multi-tenant-ready schema.** `household_id` on every table, RLS everywhere, even though v1 serves one family.

---

## 2. System context

```mermaid
flowchart LR
  kid(["Child<br/>touch, ~1m"])
  parents(["Parents / Admins<br/>phone, laptop"])

  subgraph HB["FamilyWise"]
    board["Board App<br/>/board PWA on Pi"]
    admin["Admin Portal<br/>/admin"]
    core[("Core Platform<br/>Vercel + Supabase")]
    board <--> core
    admin <--> core
  end

  apple[("iCloud Calendar<br/>ICS / CalDAV, read-only")]
  menu[("School menu source<br/>Nutrislice / SchoolCafe / CSV")]
  meteo[("Open-Meteo<br/>weather + place search")]
  mac["Mac Studio sync program<br/>MACSYNC (planned, D-134)"]
  areminders[("Apple Reminders<br/>the grocery list")]

  kid -->|"check off, browse"| board
  parents -->|"configure, approve, my tasks"| admin
  parents -->|"family view, check off"| board
  parents -.->|"edit events"| apple
  core -->|"scheduled pull"| apple
  core -->|"adapter / import"| menu
  core -->|"weather every 30 min, place search"| meteo
  parents -->|"add, tick (Siri, Watch, iPhone)"| areminders
  mac <-->|"EventKit, two-way"| areminders
  mac <-->|"its own key"| core
```

---

## 3. Container view

```mermaid
flowchart TB
  subgraph PIHOST["PI — Raspberry Pi 5 + 32in touch display"]
    KIOSK["Chromium kiosk"]
    BRD["BRD — Board App (PWA)"]
    OUTBOX["OUTBOX — service worker + IndexedDB"]
    KIOSK --> BRD --- OUTBOX
  end

  subgraph VERCEL["Vercel — Next.js (TypeScript)"]
    ADM["ADM — Admin App /admin"]
    API["API — route handlers + server actions"]
    AUTH["AUTH — pairing + device sessions"]
    RULES["RULES — rules engine (shared pkg)"]
    OCCGEN["OCCGEN — occurrence generator"]
    CALSYNC["CALSYNC — calendar sync"]
    MENUIMP["MENUIMP — menu adapters + import"]
    NOTIFY["NOTIFY — reminders (web push)"]
  end

  subgraph SUPA["Supabase"]
    DB[("DB — Postgres + RLS")]
    RT["RT — Realtime"]
    VAULT["VAULT — secrets"]
    SAUTH["SAUTH — Supabase Auth"]
    SCHED["SCHED — pg_cron + pg_net"]
  end

  PARENTS(["Admins"]) --> ADM
  ADM --> API
  ADM -.-> SAUTH
  API --> AUTH
  AUTH --> SAUTH
  API --> RULES
  API --> DB
  BRD -- "reads + subscribe (device session)" --> DB
  OUTBOX -- "completions (idempotent)" --> API
  DB --> RT
  RT -- "change notifications" --> BRD
  SCHED -- "signed HTTP" --> OCCGEN
  SCHED -- "signed HTTP" --> CALSYNC
  SCHED -- "signed HTTP" --> MENUIMP
  OCCGEN --> DB
  CALSYNC --> DB
  CALSYNC --> VAULT
  MENUIMP --> DB
  CALSYNC -- "ICS / CalDAV" --> ICLOUD[("iCloud Calendar")]
  SCHED -- "signed HTTP" --> WEATHER
  WEATHER --> DB
  WEATHER -- "HTTPS JSON" --> METEO[("Open-Meteo")]
  MENUIMP -- "adapter fetch" --> MSRC[("School menu source")]
  SCHED -- "signed HTTP" --> NOTIFY
  NOTIFY --> DB
  NOTIFY -- "web push (VAPID)" --> WPUSH[("Push services<br/>Apple, Google, Mozilla")]
  WPUSH -- "notification" --> PARENTS
  subgraph MACHOST["Mac Studio (planned, D-134)"]
    MACSYNC["MACSYNC — grocery sync program"]
  end
  MACSYNC -- "EventKit, two-way" --> AREM[("Apple Reminders grocery list")]
  MACSYNC -- "its own key: grocery list + sync status" --> DB
  RT -. "list changes" .-> MACSYNC
```

---

## 4. Components

| ID | Component | Responsibility | Tech | Primary requirements |
|---|---|---|---|---|
| `BRD` | Board App | Family-facing UI: a family dashboard as home (calendar, today's list, cards; D-66) with the weather beside the clock (D-69), Today per member, Chores (everyone's day in columns), Calendar, Goals, Meals. Optimistic check-off with a who-did-it picker for shared items, notify-then-refetch realtime, idle auto-return, offline cache. Never shows private items. | Next.js route group `(board)`, PWA (Serwist), Dexie (IndexedDB), Tailwind | BRD-*, DEV-04..08, CHR-04, RWD-07/08, CAL-04, MEAL-06 |
| `ADM` | Admin App | Responsive parent portal: **Home** at a glance (alerts with where to deal with each, and quick actions; D-84), members (incl. the earns-rewards switch), devices, the family list of chores and tasks with tags and visibility, My tasks on the phone, goals, calendars, school year, meal plan, menu, audit; **Settings** with **Family options** (the week's start day, check-offs, weather, admins and invites; D-84); and **Help**, the user guide (`/help`, D-72). | Next.js route group `(admin)`, server actions, shadcn/ui | ACC-*, DEV-03, CHR-01/05/06, RWD-01/09/10, CAL-05/06, SCH-*, MEAL-*, MENU-* |
| `API` | API layer | Validated writes (zod), derives `household_id` from the verified session (never from the body), passes `done_by` for check-offs (the database validates it and fixes `rewarded`), invokes `RULES`, uses service role only for derived tables. Owns the redemption workflow (request, approve, deny, fulfill). | Next.js route handlers | CHR-04, RWD-04, DEV-06, PTS-04 |
| `AUTH` | Pairing + device auth | Pairing codes; `redeem_pairing_code` creates the board's own sign-in in the database; the board's credential cookie and unattended sign-in; disconnecting (D-40, §5.1). | Database functions, server actions, `/board/resume` | DEV-01/02/03 |
| `RULES` | Rules engine | Pure functions over per-member facts (`covered` is neutral; tags by id): evaluate goals (COUNT, STREAK, DAILY_ALL_DONE, POINTS, and DAYS_DUE for a repeating goal, each period on its own, WP-80; a rule done by a time, and steps, WP-81; periods won of another goal, and a family goal every child meets, WP-82), AND/OR composition, grace days; computes streak history (good and bad segments, routines only) and daily summaries. Isomorphic (runs on server and board). Built in WP-15 (`02` §5 as built, D-51). | `packages/rules-engine`, TypeScript, Vitest, fast-check | RWD-02..06, RWD-10, RWD-11, NFR-12 |
| `OCCGEN` | Occurrence generator + day close | Materializes one `chore_occurrence` per item per due date for a rolling window, with a snapshot of its assignees, from schedules + day types; re-plans rows nothing has happened to when something changes, never the past (D-45). Day close finalizes unresolved past-due routines as `missed` (tasks carry over), writes daily summaries for every member, and rebuilds streak segments. | Database functions and triggers; route handler jobs | CHR-02/03/07, SCH-03, RWD-11 |
| `CALSYNC` | Calendar sync | Fetch ICS/CalDAV, parse, expand recurrences into a window, upsert events/instances, record health. | `ical.js`, `tsdav` | CAL-01..03, CAL-06..08 |
| `MENUIMP` | Menu import | Adapter interface + implementations + CSV/manual; never overwrites manual overrides. | Route handler job | MENU-01..05 |
| `NOTIFY` | Reminders | Sends web push reminders and the optional daily digest to admins who turned them on, switchable per person, per device and per item (D-35); at most once per item and person and never after it is done; holds reminders during quiet hours; hides private titles on the lock screen; prunes expired subscriptions. Alerts a parent when a check-off or a reward request waits for them (D-88). | Route handler job, `web-push` (VAPID), admin service worker | CHR-15, CHR-16, CHR-17, CHR-20 |
| `OUTBOX` | Offline outbox | Service worker caches app shell; IndexedDB stores board snapshot + queued completion events; replays with idempotency keys. | Service worker (own, D-54), Dexie | DEV-06, NFR-01 |
| `SCHED` | Scheduler | Time-based triggers into signed job endpoints. | `pg_cron` + `pg_net` | CAL-02, CHR-03, MENU-05 |
| `DB` | Database | Postgres, RLS (incl. `can_see_chore` for private items), functions and triggers (the `audit_row` audit triggers, `create_household` and the invite functions (`02` §4.8), `fold_occurrence_status`, status / ledger / dirty-goal triggers, `close_past_due`, `resolve_day_type`, `board_snapshot`), views `v_points_balance`, `v_member_occurrence`. | Supabase Postgres 15+ | all |
| `RT` | Realtime | Change notifications to each board on its own private topic, sent by the database (Broadcast from Database, WP-126). | Supabase Realtime | DEV-05 |
| `VAULT` | Secrets | Calendar URLs/credentials, job signing secret. | Supabase Vault | CAL-01/08, NFR-04 |
| `SAUTH` | Admin identity | Email magic link and email + password (required); Sign in with Apple and passkeys once the production domain exists; device principals live here too. No public sign-up: the server creates accounts, confirmed, for a setup code or an invite (D-39, §5.10). | Supabase Auth | ACC-02, ACC-06, DEV-02 |
| `PI` | Kiosk host | Raspberry Pi OS, Chromium kiosk, watchdog, screen power. | systemd, Chromium | DEV-04/07, NFR-02 |
| `OBS` | Observability | Structured JSON logs without PII (`lib/log.ts`). Server errors and failed jobs are kept 30 days in `private.app_error` (`onRequestError`), each with the household it happened for. `job_run` and `job_health()`. Usage: the database size, read live, and the Vercel account's usage, read daily by the usage workflow. All shown on System Health, where each household sees only its own jobs and errors (WP-42, D-42). | Vercel runtime logs, Postgres, GitHub Actions | NFR-07, NFR-08, CAL-06 |
| `UI` | Design system | FamilyWise tokens (Day and Evening, sixteen member colors with Evening line shades), self-hosted fonts, typed icon set (our own and Lucide's, D-70), avatars and brand components (`ChoreTile`, `PointsChip`, `GoalMeter`, `Banner`, `Button`, `Logo`, `BootSplash`, `IconPicker`) shared by board and admin. `brand/` is the source of truth: `packages/ui/scripts/lucide.mjs` copies the Lucide icons listed in `brand/icons/lucide.json` into the kit, and `packages/ui/scripts/brand.mjs` generates the typed icons (drawings for every surface; words and picker groups in a module only the admin loads) and theme colors (committed, checked in CI) and, before every dev run and build, copies fonts, logos, avatars and app icons into `apps/web/public` and writes the two manifests and the font-precaching service worker. | `packages/ui`, `brand/` | NFR-13, NFR-11 |
| `MACSYNC` | Grocery sync (planned, D-134) | A small program on the owner's Mac Studio, on all the time, started at login: keeps one shared Apple Reminders grocery list in two-way sync with Supabase within seconds, catches up after a restart, the newest change to an item wins; holds its own key (from a single-use code typed at the Mac, kept in the Keychain) that reaches only the household's grocery list and sync status; reports to Health with the background jobs. Apple has no web API for Reminders and upgraded lists don't sync over CalDAV, so nothing else can reach them. SPIKE-08 settles the details (§5.11). | EventKit, or what SPIKE-08 finds best; macOS LaunchAgent | MEAL-16, MEAL-17 |
| `CICD` | Delivery pipeline | Pull-request gates, preview environments, ordered production deploys (migrations, then app), docs traceability. No Docker, no staging. | GitHub Actions, Vercel, Supabase CLI, `psql`/`pg_dump` | NFR-14, NFR-12, NFR-08, NFR-10 |

**As built (WP-51, D-81): the admin app's menu.** Every admin page starts with `AdminHeader` (a server component): it reads who is signed in and how many check-offs wait for a parent (`chore_occurrence` `pending_approval`, through RLS), and renders `AdminNav` (a client component): `NAV_GROUPS` from `lib/admin-nav.ts` (Your day, The family, Set-up), Help, and the person with **Sign out**. From 1024 px the menu is fixed down the left and `.admin:has(.fw-shell)` makes room for it; below, **Menu** on a bar that stays at the top opens it as a sheet (WP-138, §12.11). `/admin/settings` reads each part's state (`lib/settings-status.ts`: the school year, calendars that can't sync, boards, tags, the parent's own reminders, jobs needing a look). A page `SETTINGS_PAGES` lists marks Settings and shows the way back.

---

## 5. Runtime flows

### 5.1 Device pairing (DEV-01, DEV-02, DEV-03, D-40)

```mermaid
sequenceDiagram
  actor A as Admin
  participant ADM as ADM (Boards)
  participant BRD as Board (Pi)
  participant DB
  participant SAUTH

  A->>ADM: Add a board, named Kitchen
  ADM->>DB: create_pairing_code: 8 digits, hash stored, 10 minutes
  ADM-->>A: 1234 5678
  A->>BRD: types it on the board's keypad (/board/pair)
  BRD->>DB: redeem_pairing_code (browser-safe key)
  Note over DB: wrong code: counted; 20 in 10 minutes pauses pairing
  DB->>DB: auth user (role=device, household, device), email identity, device row active, code consumed
  DB-->>BRD: the board's credential (once)
  BRD->>SAUTH: sign in with it; keep it in an httpOnly cookie
  BRD->>DB: reads through RLS (device_household_id); Realtime under RLS
  Note over BRD,SAUTH: session lapses (lost refresh, cleared cookies): /board/resume signs in again
  A->>ADM: Disconnect Kitchen
  ADM->>DB: revoke_device: status revoked (RLS stops reads now), sign-in banned
  BRD->>DB: next read: nothing; resume refused; back to the pairing screen
```

- **The board is a sign-in of its own,** created by `redeem_pairing_code` in the database, not by Supabase's admin API, so pairing needs only the browser-safe key and previews pair the same way as production (D-37, D-40). `app_metadata` says `role=device` with its household and device; what it may read is decided by `device.status` through `private.device_household_id()` on every query.
- **Codes are 8 digits**, one use, 10 minutes, stored as a hash, typed on the board's own keypad (the kiosk has no keyboard). Wrong codes are counted across all households: after 20 in 10 minutes pairing pauses until the window passes, which caps an attacker at about 3 in 10 million chances per window. An attacker can pause pairing for everyone for 10 minutes; that is the accepted cost (R-34).
- **Sessions (SPIKE-01).** Supabase Free has no session time-box or inactivity timeout (Pro features), so a board's refresh token does not expire; its access token lasts an hour and is refreshed by `proxy.ts` on every page. The real risk to a kiosk is refresh-token reuse detection: a refresh whose response is lost on flaky wifi, retried after the reuse window, revokes the whole session. The board therefore keeps its credential in an httpOnly cookie (path `/board`, 400 days) and `/board/resume` signs it in again unattended; e2e clears the session cookies and checks the board recovers on its own.
- **Realtime under RLS (SPIKE-01).** `postgres_changes` delivers a change only if the board's session can read the row, so a board hears its own household and nothing else, and hears nothing once disconnected. e2e checks both: a rename reaches the board live, and after disconnecting the board hears no event at all (it counts what it hears). The first change after a quiet spell can take several seconds while Realtime starts its replication, so the board refetches once whenever its channel (re)connects; WP-06 measures the steady-state budget (DEV-05). Since WP-126 (D-159) the board no longer uses `postgres_changes`: the database sends a message to each active board's own private topic, and only an active board may join it, so a board still hears its own household only and nothing once disconnected (§7).
- **Disconnecting is final.** `revoke_device` sets `device.status = 'revoked'`, so the next query and every Realtime check see nothing, and bans the board's sign-in, so it cannot sign in or refresh again. A disconnected board returns to the pairing screen; it is paired again as a new board. Admins can rename a board but never change its status directly (column grants).
- **Admin routes are closed to boards.** `proxy.ts` answers 403 when a board session asks for `/admin`; admin pages and actions also treat it as signed out.
- **Last seen.** The board calls `device_heartbeat` when it loads (written at most once a minute, and not audited); the Boards page shows it.

### 5.2 Check-off online (CHR-04, RWD-04)

```mermaid
sequenceDiagram
  actor K as Child
  participant B as BRD
  participant O as OUTBOX
  participant A as API
  participant D as DB
  participant R as RULES

  K->>B: tap chore
  B->>B: optimistic UI + local progress projection (RULES)
  B->>O: enqueue {id: uuid, occurrence_id, occurred_at, done_by}
  O->>A: POST /api/completions
  A->>A: verify device session, derive household_id
  A->>D: insert event ON CONFLICT (id) DO NOTHING
  D->>D: normalize (validate done_by, fix rewarded), fold status, post ledger per rewarded member, mark goals dirty
  A->>R: evaluate dirty goals from occurrence statuses
  R-->>A: GoalEvaluation[]
  A->>D: upsert progress, append goal events, clear dirty
  A-->>O: 200 authoritative state
  D-->>B: realtime change notification
  B->>D: refetch changed slice
```

**As built (WP-10, D-46).** `POST /api/completions` takes `{events: [...]}` (at most 100; JSON only, so no form on another site can post with the caller's cookies), checks the shape (`lib/completions.ts`) and calls `record_completions()` as the caller under RLS. Each event is answered on its own, with the occurrence as the caller now sees it: `recorded`, `duplicate` (a replay; nothing new), `gone` (a parent's edit removed its occurrence, D-45), `refused` (with a reason such as `undo_window_passed` or `not_allowed`) or `invalid`. The database works out who recorded it from the session, the credit date, the flag and who is rewarded. Points (WP-16) and goal evaluation (WP-19) join this path when they are built.

If `RULES` evaluation fails after the insert, the completion still stands and the goal stays `dirty`; `progress_reconcile` (5.6) repairs it within minutes.

**As built (WP-19, D-56).** A trigger marks each goal an occurrence may count for when its status, credit or points change, and every open goal of the household when occurrences are planned or removed or an item's tags change. After a batch is recorded, `POST /api/completions` evaluates the goals of the households it touched, after the response (`after()`), with the service-role client; where there is none (previews, D-37) it does nothing and the Goals page and `progress_reconcile` do it. Each goal is evaluated by `lib/goals.ts`: `goal_facts()` reads the goal, its rules and rules version, the household's today and first day of the week, and its facts (the member's, or everyone's for a family goal, inside its dates up to today, every item whatever its visibility); `evaluateGoal` (02 §5) works out the progress and the status changes; `save_goal_evaluation()` stores the progress (a row that didn't change is left as it was) and applies the changes in order, logging each in `reward_goal_event`. It refuses an evaluation that read the goal before its status or rules changed, and the goal is read again, so two at once never both achieve it; the dirty mark clears unless it was made after the read. A failure leaves the goal dirty for the next run.

**As built (WP-80, D-101, D-123): goals that repeat.** A goal may repeat each household week, calendar month or school term (`reward_goal.repeats`). The engine (`ENGINE_VERSION` 2) cuts its dates into periods (`packages/rules-engine/src/periods.ts`; a term goal's terms come from `goal_facts`) and works each out on its own: every rule inside the period, and the new rule `DAYS_DUE` ("every day it's due") from the days in the period when something in scope is due, with 0 to 3 misses allowed. `goal_facts` reads a repeating goal's facts 14 days ahead, as far as chores are planned, so the week going now knows its days due. `save_goal_evaluation()` stores the periods (`reward_goal_period`) in the same transaction: a period newly won is the goal's next achievement and pays once, a won period undone takes back what it paid once, and a period before the goal's `periods_from` (its last rules change) keeps what it was. The goal stays active until its end date; `stop_goal_after_period()` sets that to the last day of the period going now. The Goals page and the board read the periods; the board celebrates each won period once.

**As built (WP-81, D-102, D-124): done by a time, and steps.** A rule can count only ticks made by each chore's due time or by a time of day (`params.on_time`); `goal_facts` gives each fact its tick's time on the household's clock (`done_at`, the board's own time when it was offline, the child's tick for an approved chore) and its chore's `due_time`, and the engine counts a later tick as a miss for that rule only. A goal paying points can pay in steps (`payout.steps`): the engine says which step each period (or a one-off goal) has reached, the best still in reach and whether it is final; the database pays that step's points once and settles the difference when a parent's fix moves it.

**As built (WP-117, D-151): a parent marks a missed or late chore done on time.** A parent's **Mark done on time** is an `admin_complete` event marked `marked_on_time`, with the time the parent gives (`on_time_at`) or none for "On time"; the database checks it (a parent's, on a chore, on its day, by its due time, not after now). `goal_facts` gives such a fact the time given as its `done_at`, or none, so a rule done by a time counts it and the engine needs no change (an ordinary late Mark done keeps its own time and still counts late). The admin app offers **Done on time…** on Today, a child's page and a goal's missed day (`lib/on-time.ts` decides where); before recording, `markOnTime()` runs the engine on the goal's facts with the chore marked on time, and when that changes a week or goal already settled the page asks first; after it, it works the goals out at once, so a payout or its difference is paid once (`02` §4.1).

**As built (WP-82, D-103, D-126): perfect periods, and every child.** A rule can count the periods another (repeating) goal was won, in total or in a row (`PERIODS_WON`): `goal_facts` gives that goal's periods as last worked out (`sources`), and a period of it changing marks the goals counting it, which `goals_to_evaluate` lists after the goals they count. A family goal can need every child to meet it (`each_child`): `goal_facts` gives the children who earn rewards (`members`), the engine works the goal out for each child on their own and decides each period from those with something due, and the database pays only them.

On a member's own screen `done_by` is that member; on the Family view the picker lists the item's assignees first and allows anyone in the family, or several people (D-30). Only members who earn rewards get points, approval and celebrations (D-32).

**As built (WP-12, D-52).** A parent's actions in the admin app (Today and My tasks) are server actions that call `record_completions()` as the parent, so the same rules and points apply as for a board. Each event's id is a hash of the form's request id (one per page view), the occurrence and the event type, so a form sent twice records once. "Not actually done" sends one `admin_uncomplete` per ticked item with the request id as `batch_id`. `undo_uncheck_batch()` (security invoker) puts back, in one transaction, each item whose status still comes from the batch's event, as an `admin_complete` by whoever had done it.

**As built (WP-11, D-50).** A tap lays the check-off over the snapshot at once (`lib/today.ts` works out what the database will make of it: done, or waiting for a parent), and hands the event to the board's outbox (`lib/outbox.ts`). The outbox sends events in order, at most 100 at a time; events queued while a batch is out go together in the next one. A failed send is retried with the same ids after 1, 2, 5, 10, then every 30 seconds, so a resend counts once. A request the API refuses outright (400) is answered as invalid rather than retried. Each answer replaces the board's guess with the database's state; `gone`, `refused` and `invalid` take the guess back and say why in the board's voice. The board's guess stops applying once a snapshot read after the database answered shows the change. Undo posts an `undo` event. WP-13 keeps the outbox in IndexedDB, so a reload or an outage drops nothing (§5.3).

The fold always takes the event with the latest `occurred_at` (D-20), so an event that arrives late but happened earlier never overrides a later decision. `status_event_id` records the event the status was folded from, not the event that was just inserted.

### 5.3 Offline replay and conflicts (DEV-06, NFR-01, D-20, D-21)

```mermaid
sequenceDiagram
  participant B as BRD
  participant O as OUTBOX (IndexedDB)
  participant A as API
  participant D as DB

  Note over B,O: wifi down — board runs from cached snapshot
  B->>O: queue events (client uuid, occurred_at)
  Note over B,O: wifi returns
  O->>A: replay oldest first
  A->>D: insert (idempotent on id)
  D->>D: clamp occurred_at to receipt time
  alt board event and occurred_at outside the due date (household-local)
    D->>D: review_status = flagged
    Note over D: folds to pending_approval for a parent
  else normal
    D->>D: review_status = accepted
  end
  D->>D: re-fold status by occurred_at (latest wins)
  A-->>O: authoritative state, outbox cleared
  O->>B: rebase optimistic state on server state
```

**Conflict rule (D-20).** Every event carries the time it happened (`occurred_at`), online or offline. The fold orders an occurrence's events by `occurred_at`, then `recorded_at`, then `id`, and the latest wins. Example: the child taps *Make bed* offline at 7:00; a parent unchecks it on the phone at 7:30; the tap replays at 8:00. The 7:30 uncheck is later by event time, so the chore stays open. The database clamps `occurred_at` to the time the event was received, so a device clock running fast cannot win future conflicts.

**As built (WP-13, D-54).** The outbox keeps each event in IndexedDB (`lib/board-store.ts`, Dexie) from the tap until the database answers it. When the board starts, what waited goes first, oldest first, ahead of anything new, with the ids it was made with; when the network returns (the browser's `online`), it sends at once rather than at the next retry. While the browser says it is offline (`navigator.onLine`), it sends nothing and waits, looking again at each retry; a browser that says online while the network is down is covered by the retries (D-64). The check-offs the board shows ahead of its snapshot are kept too, so after a reload it looks as it did. The store belongs to the paired board: paired again as another device, it starts empty. The answer to a replayed event carries the occurrence as the database now has it, so a parent's later decision (the 7:30 uncheck above) replaces the board's guess.

**Today only (D-21).** The board shows today's chores only. Late credit for a past day is parent-only (`admin_complete`). A board event whose `occurred_at` falls outside the occurrence's due date is kept but flagged for a parent, which covers an offline board that missed midnight.

### 5.4 Calendar sync (CAL-02, CAL-06, CAL-07)

```mermaid
sequenceDiagram
  participant S as SCHED
  participant C as CALSYNC
  participant V as VAULT
  participant I as iCloud
  participant D as DB

  S->>C: POST /api/jobs/calendar-sync (signed, every 15 min)
  loop each household, then each of its calendars due
    C->>D: calendar_sources_due(): the calendar, its zone, its last hash
    D->>V: read the link (service role only)
    C->>I: fetch (iCloud always sends the whole file)
    alt same hash as the last good sync (file, window's first day, zone)
      C->>D: save_calendar_sync(unchanged): touch last_synced_at
    else changed
      C->>C: parse + expand recurrences (today-7d .. today+120d)
      C->>D: save_calendar_sync(): lock the calendar, upsert events, replace instances
    else failed
      C->>D: save_calendar_sync(failed): status and error only
    end
  end
  C->>D: job_run per household (ok unless the job itself can't work)
```

On failure the last good instances remain; only `last_error` and the board's stale indicator change.

**As built (WP-22, D-63).** `lib/calendar/sync.ts` and `lib/calendar/ics.ts`; the database side is `20261010100000_calendar_sync.sql` (`02` §3.4).

- **Connecting.** Calendars (`/admin/calendars`) takes a name, the public link (`webcal://` or `https://`, a named host), a color, who it's for (**The whole family** or a tick a person, WP-50, D-122), and whether boards show it. `save_calendar()` (`save_calendar_source()` before WP-50) writes the people to `calendar_member` and the link to Vault (`familywise_calendar_<id>`) and keeps only its id; the portal never shows it again, and typing a new one replaces it. Removing a calendar deletes its events and, by trigger, its Vault secret (also when its household goes).
- **Synced at once.** Saving a link syncs it straight away with the link just typed, as the admin (`save_calendar_sync()` accepts a household's admins as well as the job), so they see what's coming up or what's wrong now. Previews, which hold no secret key, do the same.
- **The job.** `calendar_sync` every 15 minutes (minutes 3, 18, 33, 48): for each household, `calendar_sources_due()` (service role only) lists the calendars not tried for their interval less 3 minutes, least recently tried first, each with its link from Vault. Each is fetched (15 s at most, 5 MB at most), hashed with the window's first day and the household's zone, and skipped when the hash matches the last good sync; otherwise expanded and stored. `save_calendar_sync()` locks the calendar's row, upserts its events by (uid, recurrence id), deletes those no longer sent, replaces its instances, and refuses an instance whose event wasn't sent or more than 5,000 (nothing changes).
- **What is kept.** Titles, times, all-day, the place (`LOCATION`, one trimmed line, since WP-52, D-82) and which series or moved instance each instance belongs to; never notes, people, links, alarms or Apple's map coordinates (NFR-05). A new `SYNC_VERSION` in the content hash reads every calendar in full once, so what was kept before gains what is kept now. Timed instances are instants; all-day ones are household-local dates, and each instance carries its household-local first and last day. A series is expanded by its own times, so an instance moved months ahead doesn't end it early.
- **When it fails.** The calendar records its error in words that say what to do ("The link answered 404 (Not Found): the calendar may no longer be public. Share it publicly again in Apple Calendar and replace the link.", "Couldn’t reach the link…", "…took more than 15 seconds…"), and keeps its last good events. Calendars shows it with the last good sync; System Health names each calendar that can't sync. The job's run stays `ok`: it fails only when it can't list or store, so a broken link isn't a server error every 15 minutes.
- **Tests.** Unit (`ics.test.ts`, `sync.test.ts` on the made-up `family-sync.ics`: a weekly series over the November change with a moved, a far-moved, a deleted and a cancelled instance, a monthly rule, all-day with and without an end, a cancelled event, a UTC flight, personal fields, an old event), pgTAP `260_calendar_sync` (56), the UI suite on `/dev/calendars`, and e2e: Alex adds a calendar on the preview, then the job's own code runs on the e2e runner against a made-up calendar built around today (`calendar.spec.ts`).

**What iCloud publishes (SPIKE-02, ICS part).** Measured on a real published family calendar with the `spike-02` workflow, which reports counts and checks only:

- **Fetch.** A `webcal://` link is fetched over https from a `pNN-caldav.icloud.com` host, with no redirect, as `text/calendar; charset=UTF-8`. About 57 KB for a decade of events: 0.3–0.5 s the first time, about 0.1 s after.
- **No conditional requests.** iCloud sends an `ETag`, stable while the calendar is unchanged and new when it changes. It ignores `If-None-Match` (a full 200 again) and sends no `Last-Modified`, `Cache-Control` or `X-PUBLISHED-TTL`. So every sync downloads the file, and compares a hash of it with the last good sync's to skip parsing and writing (`02` §3.4 `calendar_source.content_hash`; the ETag is kept for reference, D-63).
- **The whole history.** Every event ever is in the file (12 years), with no `X-WR-TIMEZONE`. The sync parses it all and expands only its window; with ical.js that took 0.16 s for 101 events.
- **Zones.** A `VTIMEZONE` comes for every zone used; a few events are in UTC; none are floating. The file's zones are registered before expanding (`lib/calendar/ics.ts`).
- **Recurrence.**
  - Rules use `FREQ`, `INTERVAL`, `BYDAY` with ordinals (`2MO`) and `BYSETPOS`.
  - A moved instance is its own `VEVENT` with `RECURRENCE-ID`.
  - All expand correctly, and a weekly series keeps its local time across the November clock change.
  - Deleted instances (`EXDATE`, per RFC 5545) were not in the calendar, so they are covered by made-up fixtures (`synthetic.ics`, and WP-22's `family-sync.ics`).
- **Personal fields.** Events carry `DESCRIPTION`, `LOCATION`, `URL`, `ORGANIZER`, `X-APPLE-STRUCTURED-LOCATION` and `X-APPLE-TRAVEL-START` (map coordinates).
  - The sync keeps only what the board shows: title, times, all-day, and the series identity (NFR-05).
  - Test fixtures are never made from a real calendar. `icloud-shape.ics` has iCloud's properties and rule kinds with made-up events.
- **CalDAV.** The CalDAV part of SPIKE-02 (a secondary read-only Apple ID) runs before WP-29.

### 5.5 School menu import (MENU-02..05)

```mermaid
sequenceDiagram
  participant S as SCHED
  participant M as MENUIMP
  participant X as Menu source
  participant D as DB
  S->>M: POST /api/jobs/menu-import (signed)
  M->>D: load menu_source config
  M->>X: adapter.fetchMenu(config, window)
  alt success
    M->>D: upsert school_menu_day WHERE is_override = false
  else failure
    M->>D: job_run error, source.last_error (cache retained)
  end
```

**SPIKE-04 result (Nutrislice).** The district's menus are on Nutrislice, which serves a public, unauthenticated JSON API:

- `https://{district}.api.nutrislice.com/menu/api/schools/` lists the district's schools with their slugs and active menu types (`breakfast`, `lunch`), so the admin portal can offer a picker instead of asking for identifiers.
- `https://{district}.api.nutrislice.com/menu/api/weeks/school/{school}/menu-type/{type}/{yyyy}/{mm}/{dd}/` returns one Sunday-to-Saturday week: `days[].menu_items[]`, where section titles (`is_section_title`) group entrées and sides, `food.name` is the item, and `is_holiday` marks closures. A week is about 250 KB, mostly nutrition data the adapter discards; a 28-day refresh is four requests.
- `menu_source.config` for this adapter is `{district, school, menu_type}`. The household's actual identifiers are entered in the admin portal and are kept out of the repo and fixtures (NFR-05).

**As built (WP-27, D-79).** `lib/menu/nutrislice.ts` (the addresses, the schools list, a week's days: items under their section titles, a holiday item as no lunch with its text), `lib/menu/csv.ts` (a file: `date`, `item`, optional `section`, a row per item; a date with no item is no lunch) and `lib/menu/import.ts` (the fetch); the database side is `20261011090000_school_menus.sql` (`02` §3.6).

**As built (WP-64, D-94): by section, as options.** `lib/menu/sections.ts`: `withOptions()` reads a day's items into options, each item an option of its section numbered from 1, "or" dropped, "with" dropped and joining the next item to the option before it (a feed sends them as items of their own; a file or a day typed in writes them inside an item, read with `split`); `menuSections()` groups stored items by section and option, and reads days stored before WP-64 by the same rules; `sectionLabel()` shortens a title to show it ("Choice of Entree" → Entree, "Fruits & Vegetables offered" → Fruits & Vegetables); `entreeSection()` is the section whose title says entree or main, else the first; `pickOne()` (a title with "Choice of") is for WP-49. A section's options are joined with "or" when it is a choice or the entree, else with commas. The migration `20261014152244_menu_options.sql` clears each feed's content hash, so its next fetch writes the days again with options.

- **Picked, not typed.** On School menus a parent types their district, or pastes their menu's address; **Find the schools** reads `…/menu/api/schools/` and offers each school's menus to pick. Adding the feed fetches it at once as the parent (`save_menu_fetch()` accepts a household's admins as well as the job), so they see its first weeks or what's wrong.
- **The job.** `menu_import` daily at 10:29 UTC: for each household, `menu_sources_due()` (service role only) lists the feeds not tried for 20 hours. Each fetches the Sunday-to-Saturday weeks covering today to 27 days on (15 s and 4 MB at most each), hashes the window's first day and the days, and skips writing when the hash matches; otherwise `save_menu_fetch()` locks the source, upserts each day unless it is a parent's own, removes the feed's days in the window it no longer has, drops days over 60 days old, and records the success. A failure records only the status and error (MENU-04).
- **A parent's days.** `save_menu_days()` stores a file's days or one typed in as the parent's own (`is_override`); `clear_menu_day()` removes one, and on a feed clears the hash so the next fetch fills it in again.
- **Tests.** Unit (`lib/menu/menu.test.ts` on made-up Nutrislice weeks and files; `menus.test.ts`), pgTAP `360_school_menus` (31), the UI suite on `/dev/menus`, and e2e: four weeks of a made-up file loaded on the preview, then the job's own code on the e2e runner against a made-up Nutrislice that works, fails, and works again (`menus.spec.ts`).

### 5.6 Background jobs

| Job | Cadence | Target | Notes |
|---|---|---|---|
| `heartbeat` | hourly (minute 17) | `/api/jobs/heartbeat` | sample job (WP-07): counts members, reports how late the call arrived; reads only |
| `purge_history` | daily 03:43 UTC (SQL, no call) | — | deletes cron run history after 7 days, `job_run` after 90, `private.app_error` after 30 |
| `calendar_sync` | every 15 min (minutes 3, 18, 33, 48) | `/api/jobs/calendar-sync` | each household's calendars due, one at a time (`calendar_sources_due()`); storing locks the calendar's row; a calendar whose link fails keeps its last good events and its own error, and the run stays `ok` (D-63, §5.4) |
| `weather` | every 30 min (minutes 9, 39) | `/api/jobs/weather` | each household with a place: Open-Meteo's forecast for it (now, today's high and low, in the household's zone and unit; 10 s at most) through `save_weather()`; a failed read is the reading's own state (the boards stop showing it, Home says why) and the run stays `ok`; no place: `skipped` (WP-45, D-69) |
| `menu_import` | daily 10:29 UTC | `/api/jobs/menu-import` | each household's Nutrislice feeds not tried for 20 hours (`menu_sources_due()`), the next 28 days; a parent's own days are never replaced; a feed that fails keeps its days and its own error, and the run stays `ok`; no feed is `skipped` (D-79, §5.5) |
| `occurrence_gen` | hourly (minute 23); edits re-plan at once in the database | `/api/jobs/occurrence-gen` | calls `generate_household_occurrences()`: tomorrow to 14 days ahead, one occurrence per item per due date, or per person for an item where everyone does their own (D-47) (`UNIQUE NULLS NOT DISTINCT (chore_id, due_date, member_id)` + `ON CONFLICT DO NOTHING`) with its `chore_occurrence_assignee` snapshot; idempotent. Triggers re-plan on edits (D-45): an item, its assignees or a member from today, in place; a school year, closure or school profile from tomorrow (D-24) |
| `day_close` | hourly (minute 4; acts once a household's local day has ended) | `/api/jobs/day-close` | First `apply_week_start()`: a change to the week's start day takes effect once its day has come (WP-57, D-84). Then `close_household_day()` → `close_past_due()` marks unresolved routines `missed` and stamps `finalized_at` (tasks stay open, D-31); catches up every earlier day; idempotent (WP-10); then works out the household's penalty rules for the days that closed (`accrue_penalty_rules()`, WP-121, §5.8). Writing `member_daily_summary` and rebuilding `streak_segment` join it with WP-17; then the household's bonus rules are applied (`apply_points_rules()`, WP-30, D-57) |
| `status_check` | daily 09:38 UTC | `/api/jobs/status-check` | `occurrence_status_drift()`: re-folds the past 14 days and the planned 14 ahead, and checks that each member holds exactly the points each of those occurrences owes them (WP-16), report-only; any drift fails the run, so System Health shows it (NFR-06, WP-10) |
| `reminders` | every 5 min (minutes 0, 5, 10 …) | `/api/jobs/reminders` | household-local schedule; skips done items and people, items or devices with reminders off; inserts `reminder_delivery` (dedupe key) before sending; holds during quiet hours; daily digest at each person's chosen time; an alert to each parent when something waits for them (WP-63, D-88). As built (WP-40, D-58): `plan_reminders()`, `claim_reminders()`, web push, `finish_reminder()` |
| `progress_reconcile` | every 5 min (minutes 1, 6, 11 …) | `/api/jobs/progress-reconcile` | recompute dirty goals; apply time-based transitions (scheduled→active, active→expired at household-local midnight); post goal payouts and points bonus rules idempotently; nightly full recompute. **As built (WP-19):** evaluates each goal that is dirty, never computed, computed by another engine or for older rules, due to start or end, or (an open goal) not yet evaluated today, which is the nightly recompute; a goal that fails stays dirty and fails the run. Bonus rules with WP-30. **As built (WP-39):** payouts are made by `save_goal_evaluation()` as it applies `achieved` and `unachieved`, so they happen wherever a goal is evaluated (this job, the Goals page, after check-offs) and only once |

No two job calls are scheduled in the same minute: each schedule has its own minute (and the hourly and daily jobs avoid the 5-minute ones), so calls reach Vercel one at a time.

#### Invocation pattern (SPIKE-05, built in WP-07)

1. **Schedules are code.** `apps/web/lib/jobs/schedule.json` lists every job: its name, `http` or `sql`, a UTC cron expression and its cadence. After each production deploy's smoke check, `scripts/job-schedules.mjs` turns it into pg_cron jobs named `familywise-<name>` (created, updated, and removed when no longer listed) and into `private.job_schedule` rows. A test refuses two HTTP jobs that share a minute.
2. **pg_cron** runs an HTTP job's command, `select private.call_job('<name>')`. `call_job` reads `job_signing_secret` and `job_base_url` from Vault and queues one `net.http_post` to `<base>/api/jobs/<name in kebab-case>` with `Authorization: Bearer <secret>`, `{scheduled_at}` and a 30 s timeout. Until both Vault secrets exist it does nothing, so jobs stay off until the job-secret workflow has run. An SQL job (`purge_history`) runs inside the database and makes no call.
3. **pg_net** sends the call after the command commits. pg_cron records the run as `succeeded` as soon as the call is queued, whatever the endpoint answers, so cron's history only says the job was started. `purge_history` deletes cron's run history after 7 days, `job_run` after 90 and `private.app_error` after 30.
4. **The endpoint** `POST /api/jobs/[job]` (`handleJob`, `lib/jobs/run.ts`) checks the bearer (`jobAuthError`: constant-time compare, 503 where the secret is not set, 401 otherwise), writes one `running` `job_run` row per household (every household but the demo family, D-62), **answers 202 at once**, and does the work after the response with Next.js `after()`, inside the same invocation: household by household, each told when it last succeeded (`since`) so it can catch up, within a 60 s budget (households left over are `skipped` and the next call catches up). Each row ends `ok`, `skipped` or `error`; a failure in one household does not stop the others, and is also kept in `private.app_error`.
5. **Health** comes from `job_run`, never from cron: `public.job_health(household)` gives each HTTP job's state (`ok`, `running`, `stale` when nothing succeeded within twice its cadence, `failing` when the last run errored or ran 5 minutes without a result, `never`). The System Health page shows it (WP-42). Every job is idempotent, so a missed or repeated call is harmless.
6. **The job secret** is generated by the `job-secret` workflow (`scripts/job-secret.sh`): written to Vercel's production environment, production redeployed and checked to accept it, then written to Vault with the app's address, then a heartbeat run through pg_cron's own path. Nobody sees or pastes it, and rotating it is the same workflow. Previews never hold it (D-37), so every job call to a preview answers 503.
7. **Running a job by hand**: the `job-run` workflow calls `private.call_job` for a named job, optionally with `force_failure` (the run fails on purpose, to check it shows as failing), then prints the runs and the job's health.
8. **A query limit** (D-76): the jobs reach the database as `service_role`, which has a 60-second statement timeout, so a stuck query is cancelled and its run fails visibly instead of holding the database. Migrations, backups and pg_cron run as other roles.

Answering at once matters because pg_net works through its queue in batches and starts the next batch only when every call in the current one has finished (measured below): a job that kept its call open for a minute would hold every other job call, and anything else using pg_net, for that minute.

#### Measured on Vercel Hobby (SPIKE-05, 8 October 2026)

Production database (pg_cron 1.6.4, pg_net 0.20.4) calling a preview of the app in `iad1` through pg_net, run by `scripts/spike-05.sh` (workflow `spike-05`, run by hand to measure again).

| What | Measured | Means |
|---|---|---|
| Longest call | 290 s answered 200; 310 s answered **504 `FUNCTION_INVOCATION_TIMEOUT`** | Hobby stops a function at 300 s (Fluid compute default and maximum; `maxDuration = 300`) |
| pg_net queue | 10 calls queued 0.1 s after five long calls (30 to 310 s) were **started only 300.6 s later**, when the last long call ended | A slow call holds the whole queue, hence answer at once |
| pg_net timeout | 330 000 ms accepted; no call timed out | The timeout is ours to choose; 30 s leaves room for a cold start |
| Cold start | 11 cold starts used **301 to 442 ms of CPU** to boot (median 402 ms) | Counts against Active CPU |
| Warm call | 1 to 4 ms of CPU for a call with no work | Nearly free |
| Waiting | 3 to 5 ms of process CPU per second spent waiting (139 ms over 30 s, 1 015 ms over 290 s) | Waits are cheap but not free; keep them short |
| Concurrent calls | 10 at once ran on **10 instances**, 7 of them cold | Calls that start together each pay a cold start, hence one minute per schedule |
| Idle gap | after 300 s with no calls, the next call ran warm on an existing instance | 5-minute jobs should mostly find a warm instance (one sample) |
| pg_cron | a `20 seconds` schedule ran 30 times, 20.0 s apart on average, every run `succeeded`, while its 30 calls to a missing endpoint answered 404 | Sub-minute schedules work; cron's status is not the job's outcome |

#### Hobby budget

Hobby includes, per month: 1 000 000 invocations, 4 hours of Active CPU (billed only while code runs, not while waiting) and 360 GB-hours of provisioned memory (2 GB instances, billed from a request's start until the last request in flight ends; nothing between requests). Sustained use past them can pause the project, and a paused project resumes only by hand.

| Resource | Jobs in the table above | Share of Hobby |
|---|---|---|
| Invocations | about 22 400 a month (8 640 each for `reminders` and `progress_reconcile`, 2 880 for `calendar_sync` however many calendars, 720 each hourly, 30 daily) | 2 % |
| Active CPU | about 4 minutes a month if calls find a warm instance; 2.5 hours if every call started cold | 2 % warm, 63 % all cold |
| Provisioned memory | 12 to 25 GB-hours a month at 1 to 2 s per call | 3 to 7 % |

Cold starts are the only way jobs could matter: each 1 % of calls that start cold costs about 1.5 minutes of Active CPU a month. One minute per schedule, answering at once, and short work keep calls warm and sequential. The board and the admin app share the same allowances; launch check L-11 measures the whole app's use.

### 5.7 Reward redemption (PTS-03, PTS-04)

```mermaid
sequenceDiagram
  actor K as Child
  participant B as BRD
  participant A as API
  participant D as DB
  participant M as ADM
  actor P as Parent

  K->>B: tap a catalog item
  B->>A: POST /api/redemptions {id, item_id}
  A->>D: lock member, check balance minus open requests >= cost
  alt insufficient
    A-->>B: 409 not enough points
  else enough
    A->>D: insert redemption (requested, cost snapshot)
    D-->>M: realtime: pending request
  end
  P->>M: verify chores in real life, then approve
  M->>A: approve redemption
  A->>D: post ledger spend (dedupe key), status = approved
  D-->>B: realtime: balance updated
  P->>M: mark fulfilled after the activity happens
```

**As built (WP-18, D-53).** `POST /api/redemptions` takes `{id, member_id, item_id}` (JSON only) and calls `request_redemption()` as the caller. It answers 200 with the request (asking again with the same id answers the same), 409 with the reason when the shop's rules refuse it (`not_enough_points`, `out_of_stock`, `weekly_limit`, `not_earning`), 403 or 404 otherwise. `POST /api/redemptions/cancel` cancels a request still waiting. A parent approves, says not this time, marks given or cancels (refunding) on the Rewards page, through `decide_redemption()`, `fulfil_redemption()` and `cancel_redemption()`. Reward photos live in Supabase Storage (`rewards` bucket, private, one folder per household under its RLS). The admin app uploads them as the parent and shows them through signed links. Two requests at once are tested with real concurrent sessions (`scripts/redemption-race.sh`, run by `db:test`).

**Wishlist (WP-30, D-57).** `POST /api/wishes` takes `{member_id, item_id}` (JSON only; `item_id` null takes the wish off) and calls `pin_wish()` as the board: 200 with the pin, 409 `not_earning` for someone who doesn't earn rewards, 404 `not_in_shop` for a reward not offered now, 403 or 400 otherwise. Pinning the same again changes nothing. It is not queued in the outbox: choosing a wish needs the network, and the board says so while offline.

**Lunches (WP-49, D-95).** `POST /api/lunches` takes `{member_id, date, mode, choices}` (JSON only; `choices` a buy day's picks, `[{section, options, names}]`) and calls `request_lunch()` as the board: 200 with `{waiting}` (false when the day already is as asked, which takes back anything waiting), 409 with the rule that refused it (`locked` past the day's cut-off, `not_on_menu`, `pick_one`, `no_menu`, `not_buy`, `not_school_day`, `not_a_child`), 403 or 400 otherwise. Not queued: a change is a conversation with a parent, so the board needs the internet for it. `POST /api/lunches/seen` (`{member_id}`, from **Done**) calls `seen_lunch_week()`, so a parent's "kept" lines go. A parent answers on Today (`decide_lunch_requests()`, a server action) and changes a day or its picks on Meals at once (`set_lunch()`, `set_lunch_choices()`).

**Groceries at the board (WP-107, D-149).** `POST /api/groceries` takes one of `{action: 'ask', member_id, name, brand_id?}`, `{action: 'call_off', ask_id}`, `{action: 'tick', member_id, ids, ticked}`, `{action: 'remove', member_id, ids}` and `{action: 'restore', member_id, ids}` (JSON only) and calls `ask_groceries()` (with the starter list's category for a new name, `lib/grocery-starter.ts`), `call_off_grocery_ask()`, `board_tick_groceries()`, `board_remove_groceries()` or `board_restore_groceries()` as the board: 200 with the function's answer, 409 with the rule that refused it (`too_many`, `not_yours`, `not_found`), 403 or 400 otherwise. Not queued: the board says at once whether it worked, and needs the internet for it. The face picked stays 2 minutes on the board, so a bag of shopping is two taps a thing. A parent decides on Groceries' Asked for (`decide_grocery_asks()`) and sets each child's OK there (`set_grocery_ask_ok()`), both server actions.

**The board's shop (WP-20, D-59). On a child's own screen, "Shop" opens their shop: each reward with its cost and how many are left, "Ask for this" where it can be asked for, and otherwise why not ("23 more points to go", "All gone for now", "Asked for this week", "Asking needs the internet"). "Ask for this" asks once more in the card ("Yes, ask" / "Not now"); the wish card's "Ask for it" opens the shop on that question. The board sends `POST /api/redemptions` with an id it makes for the ask, shows the request at once ("Sending…", then "Waiting for a grown-up" as soon as the server has taken it) and holds its cost from what the child can spend until the snapshot has it; a refusal takes it back and says why. Once the server takes an ask or a call-off, the board reads its snapshot at once rather than waiting to hear of its own change through Realtime (WP-110, D-136). A waiting request can be called off from the "Asked for" card (`POST /api/redemptions/cancel`). A parent's yes, "not this time" or "given" reaches the board through Realtime (`redemption` is published), as does a reward added or changed (`reward_catalog_item`). Asking is not queued in the outbox: offline, the shop says it needs the internet.

Approval (when switched on) is the control point: parents verify chores **before** points are spent. If a completion is unchecked after points were already spent, the reversal still posts (truth wins), the balance may go below zero, and it is shown as points to earn back. Goal achievement and payouts are likewise derived and reversible: if a reversal drops a goal below its target, the goal returns to `active` and any points payout is reversed (see `02` §5). A cancelled approved redemption posts a `refund`.

### 5.8 Day close (CHR-07, RWD-11)

```mermaid
sequenceDiagram
  participant S as SCHED
  participant O as OCCGEN
  participant D as DB
  participant R as RULES

  S->>O: POST /api/jobs/day-close (signed, hourly)
  O->>D: households whose local day has ended
  loop each household
    O->>D: close_past_due(): routines scheduled/rejected -> missed, stamp finalized_at; tasks stay open
    O->>D: load v_member_occurrence for affected members
    O->>R: evaluateHistory(per member, per scope)
    R-->>O: streak segments + daily summaries
    O->>D: upsert member_daily_summary, streak_segment
    O->>D: mark affected goals dirty
  end
```

**As built (WP-17, D-55).** A trigger on `chore_occurrence` marks every member an occurrence concerns (its assignees and whoever did it) when its status, credit or finalization changes, so a late credit or an uncheck of a closed day marks them too. After `close_household_day()`, the job lists the marked members (`history_dirty_members()`, also any whose rows an older `ENGINE_VERSION` made) and for each runs `lib/history.ts`: `member_history_facts()` reads all their facts through yesterday (every item, private ones included), `evaluateHistory` makes the days and runs through yesterday, judged as of today (so a miss yesterday is a bad day, not an open one), and `save_member_history()` replaces what was stored, leaving a row that didn't change as it was and clearing the mark unless it was made after the read. A parent's Insights page does the same for a marked member before it reads (`member_history_stale()`), so it is never behind, and so a preview, which holds no job secret, shows it too. Goals are WP-19's.

**Penalty rules (WP-121, D-157).** Inside `close_household_day()`, once `close_past_due()` has finalized the day, `private.accrue_penalty_rules()` works out each of the household's penalty rules for the days that closed since it was last worked out (`accrued_through`), in day order: each chore the rule links that one of its people missed, on a day it was due for them between the rule's dates, adds the rule's amount up to its max, as a penalty the system gave (02 §4.2d). It is in the same transaction as the day close, so a rerun adds nothing twice, and a day is worked out once (also while penalties are off). A parent's Mark done on time (D-151) takes back what that day added, in the transaction that records it (`trg_cce_penalty_rules`); Uncheck after it adds it back.

**Paid back through a goal (WP-122, D-158).** A goal's win pays back the penalty rules linked to it in the same transaction that records the win: `save_goal_evaluation()` writes the goal's `achieved` event (a won period, or a one-off goal reached), and `trg_goal_event_penalty_paybacks` pays back each linked rule for the goal's person, never more than is owed and nothing while penalties are off; the `unachieved` event of a win undone takes its paybacks back. So a rerun of the evaluation pays back nothing twice, and the engine itself knows nothing of penalties (02 §4.2e). `penalty_payback` is in Realtime, so a payback tells the board to read again; the snapshot's `paybacks` comes from a definer function, so a board never reads a rule.

**Bonus rules (WP-30, D-57).** After the histories, the job calls `apply_points_rules()` for the household: each active rule is applied to the stored history of every member who earns rewards. A streak bonus pays for each good run (`streak_segment`) that reached its length on or after the rule's counts-from date, keyed by the run's first day; a perfect-day bonus pays for each good day (`member_daily_summary`) on or after it, keyed by the day. Each goes through `private.post_points_rule_bonus()` to the ledger's one writer with the dedupe key `rule:{rule}:{member}:{key}`, so a rerun, a replay or a parent's "Pay bonuses now" (which first rebuilds any stale history, as day close does) posts nothing twice. A bonus paid is never taken back.

### 5.9 Reminders (CHR-15, CHR-16, CHR-17)

```mermaid
sequenceDiagram
  participant S as SCHED
  participant N as NOTIFY
  participant D as DB
  participant P as Push service
  actor A as Parent (iPhone)

  S->>N: POST /api/jobs/reminders (signed, every 5 min)
  N->>D: reminders due now: open occurrences; person, item and device switched on; outside quiet hours
  loop each person and item
    N->>D: insert reminder_delivery (dedupe key) ON CONFLICT DO NOTHING
    alt inserted
      N->>P: web push (VAPID); private items without their title
      P-->>A: notification; tapping opens the item in My tasks
      N->>D: mark sent, or delete the subscription on 404/410
    end
  end
```

A reminder is due at the item's due time minus its lead time, or at the person's morning time on the due date when the item has no due time. Quiet hours move it to the end of the quiet period. The dedupe key (`due:{occurrence}:{member}`) makes each reminder at most once, and an item completed before its reminder is skipped. On an iPhone, web push needs the admin app added to the Home Screen (iOS 16.4 or later); the permission prompt appears only after the person taps "Turn on reminders".

**As built (WP-40, D-58).** For each household the job (`lib/reminders.ts`) calls `plan_reminders(household, now)`: one `reminder_delivery` per open item (`scheduled` or `rejected`) and assignee whose reminder time came in the last two hours, with the person's reminders on and the item's bell on (`chore_assignee.remind`, else their `default_on`), and each digest whose time came, with something open today or an overdue task; each `held` until any quiet hours end, and pruned after 90 days. Then `claim_reminders(household, now)` takes each held one now due: still wanted (reminders on, item open and its bell on, a device switched on, not over two hours late), it is marked `sent` and returned with its payload `{title, body, url, tag}` and the person's devices; otherwise `skipped` with why. The job sends each with `web-push` (VAPID, aes128gcm; four-hour TTL, high urgency) and `finish_reminder()` records each device's answer: success resets its failures, 404 or 410 deletes the subscription, anything else counts a failure; with no success the delivery is `failed`. A private item's payload reads "Private task" while the person hides private titles. The service worker shows it (one per tag) and a tap opens `/admin/my#item-{occurrence}`. Without the VAPID keys nothing is claimed, and reminders waiting fail the run. The Reminders page (`/admin/reminders`) turns reminders on (the browser asks only after that tap; on an iPhone it says to add FamilyWise to the Home Screen first), lists, tests, switches and removes devices, and saves the settings; My tasks has a bell on each open item (`set_my_reminder()`); the item editor sets `chore.remind_lead_minutes`.

**As built (WP-63, D-88): approval alerts.** `plan_reminders()` also plans, for each parent (an admin of the household with a linked member) with reminders on, **Approvals** on (`reminder_preference.approval_alerts`) and no approval alert held, one `reminder_delivery` of kind `approval` when something they may see became waiting since their last alert, or since they turned Approvals on (`approvals_on_at`, kept by a trigger), and at most two hours ago: a check-off that turned `pending_approval` (`status_changed_at`) or a reward request (`requested_at`). It is held through quiet hours; while it is held no other is planned. `claim_reminders()` closes its window (`waiting_from`, `waiting_to`] at the claim, so what became waiting while it was held is in it, and counts what in that window still waits (`private.approvals_waiting()`), grouped by child in one line (`private.approvals_line()`): "Maya: 3 check-offs and 1 reward request · Leo: 1 check-off waiting". Nothing still waiting (another parent cleared it): `skipped`, `nothing_waiting`. The payload opens `/admin/today` ("Open Today to approve"), or `/admin/rewards` when only requests wait ("Open Rewards to decide"); every approval alert has the tag `approval` and `renotify`, so the service worker replaces the older one and alerts again. A parent hears of a private item only as its creator or one of its people, never of a check-off they made or a reward request they asked for themselves, and the alert never names an item. The job's stats count `approvals`.

**As built (WP-92, D-119): at once.** Triggers on `chore_occurrence` (status becomes `pending_approval`), `redemption` (`requested`) and `lunch_request` (`waiting`, or asked again) call `private.alert_now(household)`, which calls `private.call_job('reminders', {household})` once per transaction (a transaction setting remembers it) and turns any error into a warning, so a check-off never fails for it. pg_net sends the call once the transaction commits; the job endpoint runs only the household a call names (`household` in the body), and the alert is planned, claimed and pushed within seconds. `plan_reminders()` takes a transaction lock per household (`pg_advisory_xact_lock`), so a run called at once and the 5-minute run never both plan; the 5-minute run stays as the safety net. An alert still goes only when something new waits in its window, but `claim_reminders()` words everything that waits for the parent now (`private.approvals_waiting()` from the beginning), so the newest alert, which replaces the older, is never short. Since WP-107 a child's grocery ask that starts waiting does the same (`trg_grocery_ask_alert_now`), the alert says "Maya: 1 grocery ask waiting" with the rest, and opens Groceries' Asked for when only asks wait (D-149 (9)).

**Why an approval alert did or did not go (WP-92, D-119).** `.github/workflows/reminders-report.yml` (Actions → reminders-report → Run workflow) runs `scripts/reminders-report.sql` against production in a read-only session and writes to the log and run summary, with households and parents numbered (H1, H1.P1) and no member, item or household named: each parent's settings (reminders, Approvals and since when, quiet hours, devices on); their approval alerts since yesterday (status, skip reason, window); the reminders job's runs and stats; each check-off since yesterday that waited, and why it was or was not in an alert (own check-off, a private item not theirs, reminders or Approvals off, before Approvals was on, in a sent or skipped alert, an alert held, in none); every check-off since yesterday by what its item asked (family setting or always, needs an OK, earns, status now); approvals and how long after the check-off; the family's approval switch; and each check-off whose item asks for an OK, in local time, with what followed it (undo, approve, by which parent, how long after) and the alert it was in. A check-off on an item left on the family setting with approval off never waits, so it is in no alert; one approved before the next 5-minute run brought none either, which is what alerts at once change (D-119).

### 5.10 Admin sign-in and onboarding (ACC-01, ACC-02, ACC-03, ACC-05, D-39)

```mermaid
sequenceDiagram
  actor O as Owner
  actor P as Second admin
  participant W as setup-code workflow
  participant A as ADM (server actions)
  participant S as SAUTH
  participant D as DB

  W->>D: store the hash of a one-time code (24 h)
  W-->>O: the code, on the run's summary page only
  O->>A: /setup: code, email, password, household name, timezone, week start
  A->>D: setup_code_usable(code), as the service role
  A->>S: admin.createUser(email, password, confirmed)
  A->>S: signInWithPassword
  A->>D: create_household(code, ...) as the owner
  Note over D: household, settings, owner link; code used; audit rows
  O->>A: invite their email
  A->>D: create_invite: random token, hash stored, 7 days
  A-->>O: /invite#token, to copy or share
  O-->>P: the link (Messages, AirDrop)
  P->>A: opens it; the browser reads the token after #
  A->>D: invite_preview(token)
  P->>A: chooses a password (or signs in, if they have an account)
  A->>S: admin.createUser(the invited email, confirmed); sign in
  A->>D: accept_invite(token): that email only, once
```

- **No public sign-up.** Accounts are created by the server, only for a valid setup code or invite, and only in production, where the secret key lives. They are created confirmed, because the built-in mailer reaches only the Supabase team (§9.10); a password works from the first sign-in. Magic links never create an account (`shouldCreateUser: false`), and Supabase's own sign-up is switched off (Y-9, done).
- **Signing in.** Email and password, or a magic link to an existing account; a forgotten password is reset by link. Links land on `/auth/callback`, which trades the one-time code for a session (PKCE, so a link works only in the browser that asked for it) and goes on to a path on this site only. The pages never say whether an account exists.
- **Sessions.** `@supabase/ssr` keeps the session in cookies. `proxy.ts` refreshes it on every page and sends a signed-out visitor from `/admin` to sign in; that is the quick check only. `/help` sits outside `/admin` and is open to anyone: it is the user guide, with nothing of the household in it (D-72). Each admin page and action verifies the user again on the server (`getClaims()`), and RLS decides every row. A board session (`app_metadata.role = device`, WP-05) is never treated as an admin.
- **Invites.** The token is 24 random bytes, stored as its SHA-256. It travels after `#`, which browsers never send to a server, so it is in no request log or Referer; the invite page keeps it in the browser while the invitee signs in. An invite works once, for 7 days, and only for an account with the email it names; a new invite to the same email replaces the open one, and an admin can cancel one. Anyone who has the link and can sign in as that email joins, so the page tells the inviter to share it only with that person (R-32).
- **Audit (ACC-05).** Triggers on `household`, `household_settings`, `household_user`, `member`, `invite`, `device` and `device_pairing` write `audit_log` on every insert, update (changed columns only, from and to) and delete, with the actor: the signed-in admin, a device, or the system (jobs, migrations, the seed). Hashes and timestamps are never copied. Later tables add the same trigger. The viewer is WP-32.
- **Previews.** The demo family has four made-up sign-ins: Alex (owner), Sam (admin), and Jordan and Riley with no household yet, for invites and setup. `scripts/preview-db.sh` sets each password to HMAC-SHA256(`familywise demo sign-in <email>`) keyed with the preview-protection bypass secret, and a preview derives the same password in a one-tap server action, on `VERCEL_ENV=preview` only. Previews still hold no key that bypasses RLS, and demo admins see only the demo family. Account creation is off on previews (no secret key); e2e covers setup and invites with Jordan and Riley, and production account creation is unit-tested and checked at launch (L-12).

---

### 5.11 The grocery list's sync with Apple Reminders (MEAL-16, MEAL-17, D-134)

Planned, not built. **Since D-138 (18 October):** Groceries is FamilyWise's own list first (WP-104) and the sync is an add-on (WP-103), so nothing but the sync waits on SPIKE-08. FamilyWise's categories are the truth: where the Groceries list's sections reach the program and can be set, they mirror the categories by name both ways; otherwise they live in FamilyWise only. An item's store goes to the reminder's notes as "Store: Costco" (or a tag, if tags are reachable), its why to the notes too, and its name and amount to the title. The Mac is late after the interval chosen when the sync is set up (2 min, 10 min, 30 min or 1 hour). Recipe photos and PDFs (WP-105) are kept in Supabase Storage, 10 MB each, within the free plan's 1 GB; a photo's text is read in the admin's browser by an open-source library, never by a paid service. SPIKE-08 records its findings here: two-way changes and the identifier that stays stable for an item; coming back by itself after a restart (automatic login, and FileVault); measured change latency each way, in seconds (counts only); whether the Groceries list's sections reach the sync program; whether Apple Reminders says when and by whom an item was ticked; the tooling and its one-time permission. Until then the intended shape is `MACSYNC` in §4: Apple Reminders stays the list, the Mac Studio's program syncs it, the newest change to an item wins, and the program's own key reaches only the grocery list.

### 5.12 The grocery list and meals → groceries (MEAL-18 to MEAL-26, D-138)

As built (WP-104, WP-105). FamilyWise's own list, with or without the Apple Reminders sync (§5.11, later).

- **One way in.** Every source adds through `add_groceries()` (`02` §3.8): the admin app's add field, a week's meals, and later Apple Reminders, a staple and a child's ask. The app reads what was typed and gives each item its key (`lib/grocery-merge.ts`: capitals, spaces, a trailing plural and the amount set aside); the database joins an add to the open item of the same key, one change to a household's list at a time, so the same thing is on the list once. Each way it came is a reason with the amount it brought; the amount shown is those combined (counts add, the same unit adds, different units side by side).
- **The suggestion.** On add, the admin's browser suggests the category and store from what it was last time, then the household's own learned words (taught by every move, `grocery_learned_word`), then the starter list (D-140: `lib/grocery-starter.json`, 5,928 names from Open Food Facts' category taxonomy under the ODbL plus a few household things, about 29 KB compressed, in the admin's Groceries page; "frozen" or "canned" in a name picks Frozen or the Pantry), else Other. The store (D-142, WP-112): last time's, then the household's preferred store (`grocery_list.preferred_store_id`, Groceries' **New items go to**), then Any store. Items from a week's meals take the same suggestion on the server, and Home's Groceries card takes it in the browser and adds through the same way in (`quickAddGrocery()`), staying on Home.
- **The board** reads `board_groceries()` with each snapshot read and keeps it with the snapshot, so it shows the last list offline; the list's tables are in Realtime, so a change reaches it within seconds as any other (§7). The board never changes the list.
- **Staples** (WP-106, D-150). The database gives each thing's buys (`grocery_buys()`: ticks not undone, at a board too, one a household day, the latest 8 days); the server learns the usual gap and what is running low in `lib/grocery-staples.ts`, on calendar dates in the household's zone, when Groceries or Home is drawn. Nothing runs on a schedule and nothing adds by itself: Add goes through `add_groceries()` with the reason `staple`; Not now and Don't suggest are `grocery_staple`, set by `set_grocery_staple()`.
- **Bought before, and staples by rhythm** (WP-131, D-163). `grocery_bought()` replaces `grocery_buys()` for the app: every thing ever bought, its buys in the 90 days up to its latest, and the item it last bought (store, brand, amounts). The server learns each staple's rhythm from those days (3 buys, the rhythm seen twice, up to 2 skips) and builds Groceries' Bought before and the add field's recall on Groceries and Home; a picked thing goes through `add_groceries()` as last time. The board reads none of it.
- **A meal taken off the plan** (removed, copied over, or changed) takes its share off the list in the database (`trg_meal_off_plan_*`), whatever removed it.
- **Recipes.** Photos and PDFs go from the admin's browser straight to the private Storage bucket `recipes` (10 MB each), in the household's folder; the app then records them. Reading their ingredients happens on the admin's own device with free open-source libraries: a PDF's text with pdf.js, a photo's with Tesseract.js (their worker and language files come from the jsdelivr and tessdata CDNs, version-pinned). A recipe link is read on the server (`POST /api/recipes/read`): only http and https to a public address, every redirect checked again, 8 seconds and 2 MB at most; the page's published schema.org Recipe gives its ingredients and steps. What is read is only ever filled in for the admin to check; nothing is saved until they save. The board opens a meal's recipe from `board_recipes()` and short-lived signed links to its files.

## 6. Security architecture

### 6.1 Principals

| Principal | AuthN | Reads | Writes |
|---|---|---|---|
| Admin | Supabase Auth: email magic link or email + password (ACC-02); Sign in with Apple or passkey later (ACC-06). Accounts only from a setup code or an invite (D-39) | all rows of own household, except another admin's private items (D-34) | config tables via server actions under the user's session (RLS enforced) |
| Board device | Its own Supabase Auth user (`app_metadata.role=device`), created by `redeem_pairing_code`; signs itself in again with the credential it keeps (D-40) | family-visible board tables of own household while `device.status='active'` | none direct; `POST /api/completions` (with `done_by`), `POST /api/redemptions` and `POST /api/wishes` only |
| Jobs | Signed bearer secret + service role | all | derived tables, instances, menu rows |
| Child | not a principal | n/a | acts only through the device |

### 6.2 Rules that must hold

- `household_id` is **always** derived server-side from the verified session. Never trust it from a request body or query string.
- The service-role key exists only in server-side environment variables and is never bundled to the client.
- Nobody signs up: the server creates an account only for a valid setup code or invite (§5.10).
- A member's sign-in link (`member.user_id`) points only to an admin of the same household, enforced by a trigger, because "who am I" (My tasks, reminders, private items, D-34) is read from it. A parent links their own where it is missing, in one tap: Reminders and My tasks ask "Which one is you?", and an adult's page on Members offers "This is me". `link_my_member()` links only the caller's own sign-in, to an adult of their household, and moves it off an archived or duplicate record (D-61).
- Device sessions cannot call admin endpoints (route-level role check **and** RLS).
- Kiosk lockdown (6.5) is defense in depth, not the security boundary.

### 6.3 RLS strategy

- Helper functions in a `private` schema, `SECURITY DEFINER`, `search_path = ''`:
  - `private.admin_household_ids()` → households where `auth.uid()` is in `household_user`.
  - `private.device_household_id()` → the household of `auth.uid()` iff a `device` row exists with `status='active'`.
- Admin policies: full CRUD where `household_id` in `admin_household_ids()`.
- Device policies: `SELECT` only, on board tables, where `household_id = device_household_id()`.
- Derived, instance, and event tables have **no** insert/update/delete policy for end users; only the service role writes them.
- Private items (D-34): `private.can_see_chore(chore_id)` admits family items to everyone in the household and private items only to their creator and assignees who sign in. The item, its occurrences, assignee snapshots, events and audit rows all use it, so the board and the other admin never receive a private row. The `chore` policy applies the same rule to the row's own columns (`visibility`, `created_by`, and `private.is_chore_assignee(id)`) so a private item is readable by its creator in the statement that inserts it. A trigger lets only the creator change `visibility` (D-43).
- School years, terms, days off and school profiles: admins manage them and the board reads them. The day-type functions (`resolve_day_type`, `household_day_types`, `school_year_days`) are security invoker, so each caller sees only its own household (WP-21).
- Views use `security_invoker = true` so RLS applies through them.
- pgTAP suite proves: cross-household isolation, revoked-device denial, device cannot write, admin cannot read other households, and private items are invisible to the board and to the other admin.

### 6.4 Secrets and calendar credentials

- Calendar URLs/credentials live in `VAULT`; tables store only the secret ID. As built (WP-22, D-63): an admin's `save_calendar_source()` (since WP-50, `save_calendar()`) writes a link to Vault, only the job's `calendar_sources_due()` (service role) reads it back, and it goes with its calendar or household (trigger). The admin portal never shows it again, and no table, audit row or log holds it.
- **Default (MVP): published ICS link.** The URL is a bearer secret, so treat it like a password and store it in Vault.
- **Web push (D-35):** a VAPID key pair; the public key ships to browsers and the private key is a server-only Vercel secret. Push subscriptions are stored per device, readable only by their owner and by the reminders job.
- **Later (CAL-08): CalDAV.** An Apple app-specific password is **not scoped to one calendar**; it exposes the whole Apple ID's CalDAV data. Use a secondary Apple ID that is shared read-only on just the calendars the board needs, and generate the app-specific password on that account.

### 6.5 Child data and kiosk lockdown

- Store the minimum: first name or nickname, avatar, optional birth year. No photos of children, no analytics trackers, no third-party scripts on `/board`.
- Kiosk: Chromium `--kiosk`, no address bar, `/board` is the only reachable route group, strict CSP, edge/context menus disabled.

---

## 7. Realtime and offline design

**Notify-then-refetch (D-41).** Realtime events only say "something changed in table X for household H". The board then reads its whole snapshot again with `board_snapshot(from, to)`. This avoids trusting partial payloads for derived data and keeps the client logic simple.

- **Who reads.** The server draws the first snapshot (`/board`, one RPC alongside the heartbeat). After that the board reads it from the browser, straight from Supabase with its own session. No Vercel invocation is spent per change, and the snapshot lives in the browser, where check-off (WP-11) and the offline cache (WP-13) need it.
- **What it listens to (WP-126, D-159).** Its own private Broadcast topic, `board:<device id>`, joined with its token (`listen()` in `apps/web/lib/live.ts`). The database sends to it: each statement that changes a board-readable table (every table in the `supabase_realtime` publication) sends one message, event `change` with the table's name, to each active board the rows concern, the household's boards or the board itself (`private.board_notify()`, `02` §4.6). Realtime reads these messages from the WAL as a stream; before WP-126 each board subscribed to the tables with `postgres_changes`, which Realtime serves by polling a replication slot and checking each change against each board's RLS: on production 7.1 million polls, about 17 hours of database time from 2 October to 23 November, more than every other statement together (WP-124's report). A pgTAP test checks that every published table has the triggers, so a work package that publishes a new table gets them too.
- **Bursts.** Reads are coalesced: a change heard while a read is in flight costs one more read after it, so a burst means at most two reads, and the last read always starts after the last change.
- **A read that fails or hangs (WP-70, D-96; WP-126, D-159).** One read at a time. A read that fails is made again at once; one still out after 10 s (`READ_DEADLINE_MS`: the board's 8 s statement timeout and 2 s more) is lost, since the database has ended it by then, so it is aborted and made again; up to three reads (`readSoon()` in `apps/web/lib/live.ts`). A slow read is never given up while the database may still answer it. WP-70 started a second and a third read beside one still out after 4 s; on a slow database those ran together and tripled the board's load just when the database could least take it, and an abandoned read ran on until its timeout. Before, a failed read was dropped and a hung one held back every read after it, so a change the board had heard stayed off its screen until the four-minute read. Offline, the three reads fail and the board waits for the network's return or Realtime's reconnect, as before. The board's status shows when it last heard a change, when its last read began and came back, and how many failed (`data-heard-at`, `data-read-from`, `data-read-to`, `data-read-failed`), so e2e says which part of a slow change was slow.
- **Catch-up.** The board reads again each time its channel is (re)joined and when the browser reports the network is back (US-204), and every four minutes (DEV-08), so a message Realtime did not deliver is picked up. The first join after a quiet spell can take seconds while Realtime starts (SPIKE-01), and this read covers it.
- **Losing access.** A null snapshot (disconnected) or a sign-out (its refresh refused) sends the board to `/board`, where the server resumes it with its credential or shows the pairing screen (§5.1). The database sends only to active boards and RLS guards every read, so a disconnected board hears nothing and reads nothing from that moment. Realtime checks a private channel's right only when a board joins, which is why each board has a topic of its own rather than one per household (D-159).
- **Budget.** DEV-05's p95 under 3 s is measured by the nightly e2e run (D-108): 20 renames in the admin app, each timed from pressing Save to the name showing on a paired board.
- **A new day.** Nothing in the database changes at midnight, so the board checks each minute whether the household's date has moved past its snapshot's `today`, and reads again when it has (WP-11).
- **Theme.** The board follows household-local time (Day 06:30–19:00) unless an admin holds it on Day or Evening (`device.board_config.theme`, set in Boards), and switches when the snapshot changes.

**Board snapshot** (single RPC, RLS-invoker): day type, every member's family-visible occurrences for today plus open overdue tasks (with assignees, due time, status and who did it), goals + progress, points balance + active catalog + open redemption requests and streak summary for each member who earns rewards, calendar instances (today-1 .. today+21, D-66) **limited to the calendars selected for that device**, meal plan (7 days), school menu for buy days. It is the unit cached in IndexedDB.

**As built (WP-23, D-65): the board's calendar.** The snapshot's `calendar` slice holds the calendars this board shows and their events over the snapshot's window; a range beyond it (a later week or month) is read when the calendar screen opens it, with `board_calendar(from, to)` (62 days at most, as the board under RLS), and read again whenever the snapshot is; until that read comes back, the range shows only the snapshot's calendars, and the snapshot's own events on the dates it covers (`withSnapshot()`, WP-65), so a change heard through Realtime shows with one read, not two. Offline, the screen shows what the snapshot has for those dates and says so. While a range's first read is out the calendar is `aria-busy` (`shownCalendar()`'s `loading`, WP-70), so it says when it has finished drawing. Which calendars a board shows: its own choice once an admin saves one on Boards (`device_calendar`, `set_board_calendars()`), else each calendar's "show on the boards". `calendar_source` and `device_calendar` are in Realtime: a sync updates its calendar's row last, and a board's choice is its own rows, so the board reads again on either; unticking a calendar takes its events off within seconds (the done-when, e2e `board-calendar.spec.ts`). The screen is "Calendar" beside the people: Week (default), Day or Month, by the arrows, a sideways swipe of 120 px or "Today"; it returns to Everyone with the rest of the board when left alone.

**As built (WP-35, D-66, D-67): the home screen.** The board opens on a family dashboard: the calendar (3, 5 or 7 days from today, or the month; ranges beyond the snapshot read as in WP-23), today's list (`lib/dashboard.ts` turns the snapshot's items into a row per item with a face per person, by part of the day), then cards in the layout's order. The layout is in the snapshot (`layout {household, board}`, D-67); `household_settings` and `device` were already in the publication, so a layout saved on Boards reaches the board like any other change, within the 3-second budget (e2e times it). The page scrolls; the bar and the people are `position: sticky`, and the idle timer (90 s) returns to the dashboard at the top. Per-person columns are the Chores screen.

**As built (WP-48, D-74): one screen, with a rail.** `.fw-board` is a grid exactly the screen's height in the board's own px (`100dvh ÷ --fw-zoom`): the rail of people down the left, the bar along the top, and `.fw-today__screen`, which scrolls inside itself; `.fw-today` is `display: contents` so its rail and screen sit in that grid, and the board is positioned so nothing positioned inside spills into a page scroll. The home screen fills the screen: the calendar and today's list stretch, the cards are one row under the calendar, and lists scroll inside their cards; under 1800 board px it stacks and the screen scrolls. The calendar's view on the board is client state in `Today` (`span`), cleared by the idle timer with everything else; the layout's saved view (D-67) is untouched.

**As built (WP-71, D-100): rows and rail entries that grow.** A row of Today's list (`.fw-dash__row`) is at least 96 px with 4 px above and below (104 px, as before) and grows with its title and points chip; Home, Chores, Calendar and Meals in the rail wrap their word under the icon when it doesn't fit beside it, inside 4 px of side padding. The UI suite's `board-fit.spec.ts` measures both in the board's own px at 1180×820, 820×1180 and the stacked 1920×1080.

**As built (WP-52, D-82): the calendar as a time grid.** `lib/board-calendar.ts` lays it out and the board draws it (`calendar-ui.tsx`): `splitDays()` puts all-day events, and timed ones of a day or more, in lanes (`allDayLanes()`, longest first; what finds no lane is "+N" on its days), and cuts each timed event into a piece per day in the household's zone (`hourIn()`). The home screen's 3, 5 or 7 days (`HourRowsGrid`) use `hourRows()`: a CSS grid row for each hour something starts in, a day's events starting in it stacked in one cell that spans down to the row they end in, the heads and lanes fixed above and the hours scrolling under them, opened where now is; a late event's part after midnight shows only on its first day there. The Calendar's Week and Day (`TimeGrid`) draw the hours to scale (`gridHours()`: 8 am to 8 pm at least, stretched to the events and, when today is shown, to now; a part after midnight drawn from the top), events placed by percentage and side by side where they overlap (`sideBySide()`, a short one counted as half an hour tall). Now is a line across today from the board's clock. A tap opens `EventDetails`: when (`eventSpan()`), where (`location`, from `board_calendar()`), the calendar and whose it is. The month and a person's **Today** list (`EventLine`) are unchanged.

**As built (WP-45, D-69): the weather.** The snapshot's `weather` is the household's last good read (`weather_reading`) while the last read worked and is under 75 minutes old, else null. The board shows it beside the clock unless its layout turns it off (`layout.weather`), and only for the household's date it was read for, so a board offline overnight shows none. `weather_reading` is in the publication, so each read reaches the boards like any other change. The board never calls Open-Meteo: the `weather` job and Home's save do (`lib/weather.ts`), with the place's coordinates kept to two decimals.

**As built (WP-28, D-80): meals.** The snapshot's `meals` is the household week's (from its first day, `week_from`): every planned entry in order (day, meal of the day, then their order), each with its name (the library meal's, or what was written in), icon, note and whose it is (`member_ids`, any set of people, since WP-62), and each child's `lunch_week()` (buy or bring, the school's menu on every school day since WP-64, and the menu's name). `lib/board-meals.ts` reads it and makes a day of it: a lunch planned for a child who brings that day goes with them (with each such child, WP-62; it stays under Lunch for anyone else on it). Today's meals sit at the top of Today's list's column on the home screen (shown when the layout's `meals` card is, and the day has any); **Meals** in the rail shows the week as a table; a person's screen has theirs. `meal`, `meal_plan_entry`, `member_lunch`, `lunch_override` and `school_menu_day` are in the publication and the listener. A change to the school calendar itself (a closure added) reaches the board with its next read (every four minutes, or the next change).

**As built (WP-49, D-95): Lunches.** The Lunches screen (`app/(board)/board/lunches-ui.tsx`) reads `lunch_week(household, monday)` with the board's own session for the coming week (`comingWeek()` in `lib/lunch-picks.ts`), and reads it again whenever the snapshot is read (a change heard through Realtime: `lunch_request` and `lunch_choice` joined the publication) and after its own change. Each day says whether it is still `open` (a school day before its cut-off), its picks and any `request` (waiting, or kept and not yet seen). The snapshot's occurrences carry `opens`: a tap on an item with `opens = 'lunches'` opens the child's week instead of checking it off, and **Done** checks it off through the outbox like any tap. Today's meals and the Meals screen show a buy day's picks in place of the options (`entreePickWords()`, `picksWords()`, `menuChanged()`).

**As built (WP-107, D-149): Groceries at the board.** `board_groceries()` gives the Asked for card's asks, today's ticks (Got today) and the things the household has had (the ask's 11 tiles, the matches as a thing is typed on the board's own keyboard, and each thing's brand row); `grocery_ask` joined the publication, so a parent's Add it or Not this time shows on the board with one read. The board's Groceries (`app/(board)/board/groceries-ui.tsx`) calls `POST /api/groceries` (§5.7) and reads again after its own change; the bar's Undo stays 10 seconds.

**Offline rules**

- App shell cached by the service worker; snapshot cached per fetch with a `fetched_at`.
- Check-offs are applied optimistically, queued with a client-generated UUID (idempotency key) and `occurred_at`, and replayed oldest-first.
- Undo is a compensating event, never a delete.
- Points shown offline are projected locally (balance + pending earns); the server ledger is authoritative on rebase.
- `RULES` is isomorphic, so the board can work out goal progress itself, but it does so only offline (D-60): while connected, its meters show the server's progress; while offline (WP-44), they show the last server progress plus this board's own unsaved check-offs, marked as not saved, never celebrated, and replaced by the next snapshot once it is back.
- **Streak flame (WP-17, D-55):** the snapshot carries each earner's run as of the last closed day (`streak_segment`); the board adds today with `evaluateHistory` over today's items once today is good (`lib/streak.ts`). `streak_segment` is in Realtime, so the flame follows day close.
- **Wish (WP-30, D-57):** the snapshot carries the shop (active rewards: id, title, icon, cost) and each earner's `wish` (a pinned reward still in the shop, else null); the meter is the board's balance (provisional points included) against its cost. The board lays its own pick over the snapshot until the snapshot shows it, and puts it back if the server refuses. `wishlist_pin` is in Realtime.
- **Shop, requests and goals (WP-20, D-59):** the snapshot carries each earner's `available` (balance less waiting requests), `requests` and `limited`, each reward's `left` and `photo`, and the household's `goals` in play with each rule's progress. The board does **not** project goal progress (an offline-only fallback is WP-44, D-60): the snapshot has no goal facts, so a meter moves when the server next evaluates the goal (straight after a check-off where the job's key exists, else within five minutes). A nudge names a goal one thing, one day or a few points away, or 90% there (`lib/board-goals.ts`). A reached goal is celebrated full-screen once (`celebrate` in the snapshot); the board posts `POST /api/goals/celebrated {goal_id, n}` (`mark_goal_celebrated()`) as it shows it, keeps it up until tapped or 10 seconds pass, and says so again with each later snapshot if that didn't reach the server. Photos are read with the board's own session as signed links (an hour, renewed ten minutes before); offline, icons. `redemption`, `reward_catalog_item`, `reward_goal`, `reward_goal_progress` and `reward_rule_progress` are in Realtime.
- Stale indicator: subtle icon when `now - fetched_at > 5 min` or realtime is disconnected; calendar-specific stale badge when the source's last success is older than 3 sync intervals.

**As built (WP-13, D-54).**
- **Service worker** (generated into `public/sw.js` from `packages/ui/scripts/sw.template.js`; the project's own, not Serwist): fonts precached; `/_next/static/*` cache first as the board loads it (content-hashed, the newest 400 kept); brand files and icons stale-while-revalidate; the board's page network first, kept, and served from the cache only when there is no network. A redirect (to pairing, or to sign in again) is always followed and never kept. Nothing else is cached.
- **Snapshot:** each one the board reads is saved; when it starts, a saved snapshot later than the page's wins (the page may be the worker's copy). The board reads again every four minutes with nothing heard, so a quiet household's snapshot stays fresh and a change Realtime missed is picked up.
- **Lines in the bar** (06 §7.2), neither a second live region: "Offline: your check-offs are saved" while the browser is offline or the outbox cannot send; "Updated 12 minutes ago" once the snapshot is over five minutes old; "Today's list may be out of date" when `occurrence_gen` or `day_close` is `stale` or `failing` for the household (`job_health()`, which the board may read through job_run's RLS; a job that never ran is not behind). Realtime's own state stays in the live status ("Reconnecting…").
- **Provisional points:** while the outbox cannot send, a balance that counts check-offs the database hasn't answered has a dashed ring and wifi-off ("Not saved yet").
- **The 24 hours (NFR-01):** CI runs a day offline with Playwright's clock (every timer in the UI suite; the board opened after a day on the preview). The real 24-hour soak runs on the Pi (WP-24).

**Time:** all instants are `timestamptz` (UTC). Business dates (`due_date`, `credit_date`, `plan_date`) are `date` in the **household timezone**. The household timezone is stored, never inferred from the device.

---

**Fitting the screen (WP-47, D-73).** `boardFitScript()` (packages/ui) runs first inside `.board`: it sets `--fw-zoom` on `<html>` (React replaces `.board` when it redraws a page afresh, never `<html>`) to `boardZoom(width, height, size)` (the smaller of width ÷ 1920 and height ÷ 1080, times the text size, kept between 0.5 and 4), again on every resize, from the text size kept in `localStorage`, so the first paint, online or not, is at the right size. `ui.css` zooms `.board` by it and divides viewport units by it; code that measures the screen (`getBoundingClientRect`, pointer positions) divides by it, and `offsetHeight` is already in the board's own px. The snapshot's `device.text_size` (`board_config.text_size`, checked to the four sizes) is applied through `window.__fwFit`, and Realtime on `device` brings a change at once.

## 8. Kiosk host (PI)

- Raspberry Pi 5 (8 GB), **NVMe or SSD boot** (SD cards corrupt under power loss), official 27 W PSU, active cooler.
- Raspberry Pi OS (64-bit), autologin, systemd unit launching Chromium in kiosk mode with the board URL and flags to disable error dialogs, pinch zoom, overscroll navigation, and update prompts (verify flags against the current Chromium and Pi OS release).
- Watchdog: systemd `Restart=always`, hardware watchdog, optional nightly reboot at low-traffic hour.
- **New deploys (D-99):** the board asks `/api/health` every 5 minutes which commit is deployed (`DeployWatch`, `lib/board-update.ts`) and reloads itself when it isn't the one it runs, once no dialog is open and nobody has touched it for 2 minutes. The kiosk needs no restart to pick up a release.
- Display: touch calibration verified (with SPIKE-03 and WP-14).
- **Sleep and wake (WP-34, DEV-07, D-116, D-117):** the board decides when it is asleep from its snapshot (`device.sleep`, `school_days`; `lib/board-sleep.ts`), looking every 15 seconds: at its set times (a night takes its times from the day after it) unless touched within its idle time, or after its idle time untouched since it was touched or woke. Asleep, a black cover (`app/(board)/board/sleep.tsx`) lies over everything; the press that wakes it is caught until its click, decided in the same event as waking, so waking presses nothing; the mouse moving wakes it too. The page keeps running asleep: it reads, hears Realtime and reports in, so a sleeping board is never missed for sleeping. Burn-in: the picture drifts a px every 5 minutes within a 4 px square (left and top on `.fw-board`; what drifts past the edge is clipped). No separate dim: sleep is black and the Evening theme darkens the board.
- **Screen power on the Pi (WP-34, D-117):** a web page can't turn its display off, so a helper on the Pi does (`lib/kiosk-scripts.ts`): a Python HTTP server on `127.0.0.1:8737` that answers only the board's own origin (and Chromium's private and local network preflights) and runs `wlopm --off/--on '*'` under Wayland (labwc or Wayfire) or `xset dpms force off/on` under X11. The board, only when it is a Chromium on Linux on ARM (`userAgentData`), POSTs `/screen/off` or `/screen/on` when it sleeps or wakes, and again each minute so the screen follows after a restart of either. `GET /api/kiosk/install` serves the installer for the site it is fetched from: it installs the helper and `wlopm`, sets Chromium's `LocalNetworkAccessAllowedForUrls` (and `InsecurePrivateNetworkRequestsAllowedForUrls`) to that site in `/etc/chromium/policies/managed/`, so kiosk mode never shows a prompt, and runs it as a systemd user service (`familywise-screen.service`, `Restart=always`, enabled for the user's `default.target`) with the display it found (the Wayland socket in the user's runtime directory, else X11's `:0`), so it starts with the Pi whichever desktop reads which start-up folder, and works when run over SSH. (The first version used XDG autostart, which labwc on Debian 13 doesn't read.) No secret is involved. On an iPad or a laptop, sleep is the black cover only.
- **4K target (32" 3840×2160):** the Pi 5 can drive 4Kp60 over HDMI. The UI is laid out at 1920×1080 logical pixels and zooms itself to the screen (D-73): at device scale factor 1 the panel's 3840×2160 CSS px give a zoom of 2, at factor 2 its 1920×1080 give 1, the same picture either way, crisp, with touch targets at a predictable physical size (about 0.37 mm per logical pixel on a 32" panel). Any other screen gets the same layout at its own size; each board's **Text size** zooms it further. Animation performance at 4K on the Pi GPU is the main risk: budget it in SPIKE-03 and keep a 1080p output fallback.
- No local secrets beyond the paired device session. Remote support: optional Tailscale/SSH on the Pi for maintenance only; not required by the app.

---

## 9. Environments and delivery (NFR-14, NFR-12, NFR-08, D-26)

No Docker anywhere, no staging, and free plans only (D-29): Supabase Free, Vercel Hobby, GitHub Free. Each PR gets a preview deployment; production stays dark until launch (D-19).

### 9.1 Environments

| Env | Web | Database | Used for |
|---|---|---|---|
| Workspace | `next dev` | DB tests: native Postgres + Supabase compatibility bootstrap (`scripts/db-test.sh`). App: the production project as the demo family, browser-safe key only | writing code, fast feedback |
| CI | `next build` | native Postgres 17 on the GitHub runner + pgTAP | gates on every push and PR |
| Preview (one per PR) | Vercel preview deployment | the **test database**, Supabase project `puoctwssryisuzakhzxj` (Free), as the **demo family**; the nightly e2e run empties it and rebuilds it from `main`'s migrations (§9.5, D-85, D-108) | your review; nightly e2e on a preview of `main` |
| Production | Vercel production (`family-wise-topaz.vercel.app`) | Supabase project `jpzwmibrsvsxcimbxtmb` (Free); changed only by an approved merge's deploy | the family board |

### 9.2 Workflow

Your part is the requirements, the preview and the approval; Claude Code does the rest.

```mermaid
flowchart LR
  req["You: requirements"] --> dev["Claude Code: develop<br/>branch per work package"]
  dev --> ci{"CI gates<br/>checks · database · docs · build"}
  ci -->|green| prev["Preview<br/>demo family, test database"]
  prev -->|green| look["You: preview"]
  look --> ok{"You: approve"}
  ok -->|changes| dev
  ok -->|approved| merge["Claude Code: squash merge"]
  merge --> gate{"deploy: gate<br/>head of main · merged PR ·<br/>fast checks green"}
  gate --> mig["deploy: migrate<br/>scripts/db-migrate.sh"]
  mig --> app["deploy: app<br/>vercel --prod"]
  app --> smoke{"smoke<br/>/api/health"}
  smoke --> sched["deploy: schedule<br/>pg_cron from schedule.json"]
  sched --> dark["Production (dark until launch)"]
```

Each item runs in its own worker session, started from the planner session (D-90; `.claude/skills/planner`, `.claude/skills/deliver`). The worker opens the pull request as soon as the item is built and its checks pass, and sends you the preview link and its results in its session. Approval is `approve #nn` typed in that worker's session: GitHub does not let you formally approve a pull request opened under your own account, and comments by you and by Claude Code both post as your account. Claude Code merges only after it, and only with every check green. One approval merges and deploys; if a later merge from `main` changes code in the pull request, the worker asks again.

### 9.3 Pull request gates

| Check | What runs | Required |
|---|---|---|
| `ci / checks` | frozen-lockfile install, ESLint, Prettier check, typecheck, Vitest (rules engine ≥ 90% coverage), deploy gate refusals (`scripts/deploy-gate.test.mjs`), migration lint, `check_traceability.py`, no model name in the branch's commit messages or its open PR's title and body (`scripts/no-model-name.mjs`, D-125) | yes |
| `ci / database` | `scripts/db-test.sh`: throwaway database on native Postgres, compatibility bootstrap, all migrations through the deploy's runner, pgTAP via `pg_prove`; `scripts/db-migrate.test.sh`: the runner itself | yes |
| `ci / docs` | `pnpm docs:build --check` (no broken cross-link or unknown ID in the five docs pages), then `pnpm docs:layout`: each page on 13 device profiles from a 320 px phone to a 4K monitor, failing on sideways scroll, content off screen, touch targets under 44 px, or script errors | yes |
| `ci / build` | `next build` for `apps/web`, then the brand checks against `next start` (`pnpm test:ui`): computed-style snapshots of every tile state in Day and Evening, axe contrast on the board, admin and brand pages, both manifests, self-hosted fonts and the service-worker precache | yes |
| `pr-text / pr-text` | `scripts/no-model-name.mjs` on the PR's title and body when the PR is opened, reopened or edited (D-125), since `ci / checks` runs only on a push | no; read before merge |
| `e2e / nightly` | Nightly only, never on a pull request or after a deploy (D-108): build a preview of `main`, empty the test database, apply every migration, load the demo family, then Playwright against that preview (D-85). A red run opens or updates one issue per failing spec, "E2E red on main: <spec>", and does nothing else | no |

The four CI checks are required in two places (D-36, D-108); e2e is required in neither:

- **Before merge:** a pull request is merged only when every check on its head is green. Claude Code checks this before each merge. The repository allows squash merges only.
- **Before deploy:** the deploy gate (§9.6) refuses to ship a commit unless it came from a merged pull request and all four CI checks passed on it and on its pull request's head. It reads no e2e result. A commit pushed to `main` directly, or merged with a red check, never reaches production: its deploy run fails and opens the issue "Deploy refused: <commit>".

Each PR updates the affected docs (`01`–`05`) and logs the change in `04` §I.

### 9.4 Database tests without Docker

- `supabase/tests/bootstrap/` recreates what the hosted platform provides: the `anon`, `authenticated`, `service_role` and `authenticator` roles; an `auth` schema with `auth.users`, `auth.identities`, `auth.uid()`, `auth.jwt()` and `auth.role()` reading `request.jwt.claims`; the `extensions` schema; and the `supabase_realtime` publication. `pg_cron`, `pg_net` and Vault exist only on hosted Supabase: the scheduler migration enables the two extensions only where they are available, and the job path is measured and tested on the real project (SPIKE-05, then e2e in WP-07).
- `scripts/db-test.sh` creates a throwaway database, applies the bootstrap and then every migration through `scripts/db-migrate.sh` (the deploy's runner), runs `pg_prove` over `supabase/tests/*.test.sql`, and drops the database.
- The database job's Node test files (`scripts/db-tests/*.test.mjs`) run one at a time (`node --test --test-concurrency=1`, WP-144). Each makes a database of its own on the job's one Postgres server and applies every migration to it, and a role and its settings belong to the server, not to a database: two files at once ran migration `20261011060000`'s `alter role service_role set statement_timeout` together, and one answered "tuple concurrently updated" (#255). `scripts/db-tests-serial.test.mjs` fails a workflow or a `package.json` script that runs them at once.
- Tests act as a principal with `set local role authenticated` plus `set local request.jwt.claims`, exactly as PostgREST does.
- The bootstrap is never deployed. Migrations must not depend on it beyond what Supabase itself provides.
- Fidelity: every nightly e2e run applies all of `main`'s migrations, from the first, to the test database, a real Supabase project (R-16, D-85). Since D-108 no run does this for a pull request before merge, so a migration that only works against the bootstrap is first caught by the deploy's `migrate`, which applies each migration in its own transaction and stops the deploy.

### 9.5 Previews on the test database (D-85)

- Vercel builds every PR branch as a preview. Previews use the **test database**, the plan's second free Supabase project (`puoctwssryisuzakhzxj`), with its browser-safe keys only (URL and publishable key), so every query goes through RLS. They hold no secret key and no job signing secret, and no job runs there. Production's database never serves a preview or a test: it changes only when an approved merge deploys (§9.6).
- Previews run as the **demo family**: a made-up household defined in `supabase/seed.sql` under a fixed id. The test database holds nothing else worth keeping.
- **Each e2e spec has a made-up household of its own (WP-111, D-137)**, added at the owner's request on 18 October. `ownHousehold('<spec>')` (`e2e/support/household.ts`) makes it afresh in a beforeAll that runs before the spec's own: a copy of the demo family's seed (`scripts/e2e-household.mjs`) with every seed id `0de00000-…` under 8 hex digits taken from the spec's name, and every demo sign-in as `<who>+<spec>@demo.familywise.invalid`, its password derived from the bypass secret as `preview-db.sh` derives the demo family's. The script goes to the database as one query (`\gexec`), so the pooler's round trips add little; about 1.5 s on a local copy. The next file takes the household away as it makes its own (Playwright runs afterAll hooks in declaration order, so one declared first would run before the spec's own clean-up); the last stays until the next run empties the database. No spec sees another's rows, none depends on run order, and nothing is loaded again after a failure. `auth.spec.ts`, which tests the preview's one-tap into the demo family, is the only spec on the demo family; `jobs.spec.ts` and `smoke.spec.ts` touch no data and have none. A node test checks every other spec owns one and names no demo family id or sign-in (NFR-14-x).
- Each nightly e2e run (D-108) runs `scripts/preview-db.sh`: it empties the test database (`scripts/test-db-reset.sql`: everything the migrations made, every sign-in, the Vault entries and scheduled jobs; Supabase's own schemas and the storage bucket stay), applies every migration on `main` (`scripts/db-migrate.sh`), lists the jobs System Health reads (`scripts/job-schedules.mjs --table-only`; none is scheduled there), loads the demo family, and gives its sign-ins their passwords. Every run starts from the same place, whatever the run before it left or whichever branch it came from. Runs are serialized.
- The script resets only the test project: it refuses production's database by name, and any other remote database unless it is the project the workflow names (`TEST_PROJECT_REF`). Its tests (`scripts/preview-db.test.sh`, CI) check both refusals before any connection, and that a second run leaves nothing of the first behind.
- Before the reset, `scripts/preview-db.sh` logs any session waiting on another, then ends any session idle in a transaction for over 30 s, and sets the test database's `idle_in_transaction_session_timeout` to 60 s, so a session left holding a lock (the data API once left one "idle in transaction (aborted)" on a demo row, and the reset, the seed and Auth's sign-ins all waited behind it until their statement timeouts) never stalls a run. It does this only after the test-database guard below, so production is never touched (WP-90).
- The run goes through `scripts/e2e-run.mjs` (WP-90, D-110). Playwright retries nothing. While the specs run, the script probes the test database every 5 s and the preview's `/api/health` every 15 s, timed: an answer over 2 s is the preview slow, as a 5xx or none is the preview down (D-135). A slow probe says how much of it the database spent on the query (WP-113, D-143), so a busy database is told from a slow way to it. Every 15 s it also reads `GET /api/health/db` (previews only: one call to `public.db_probe()`, timed by the preview), the way every admin save takes from the preview to the test database: over 2 s, or failing, is a bad reading like the others. Once a minute, and once more before each verdict, it reads the preview's error-level runtime log with the Vercel CLI (`vercel logs <preview> --level error --json`; Hobby keeps an hour), and each server error whose words name the infrastructure (a gateway's 502, 503 or 504, a statement timeout, a refused or reset connection, a full pool) is a bad reading at its own time (WP-119, D-153): a page the preview renders on the server fails there when Supabase answers it 5xx, and the browser sees only the error page. A read that fails is a note in the summary, never evidence. A failed test says, in its cause, the page load or save its browser was still waiting for from the preview when it ended (`e2e/support/test.ts`); that is evidence of where it stopped, not of infrastructure, and never re-runs it on its own. Each failed test is classified (`scripts/e2e-infra.mjs`): an **infrastructure** failure has hard evidence that the test database, Supabase or the preview failed under it (a statement timeout, a refused or reset connection, a full pool, a Supabase 5xx the browser saw, the preview's demo sign-in finding Auth not answering, a gateway 502/503/504, the preview's server logging one of these while it ran, the probe slow or failing while it ran, a board's own read of a change that reached it late taking over 2 s (D-129; for DEV-05's p95, every late sample's read, a read still out counted by its time so far, `data-reading-since`), every load of an admin page the spec reloads until it shows a change taking over 2 s (D-135), or the demo family's day turned since its load), and re-runs once, that test only, after the demo family is loaded again; anything else is an **assertion** failure and never re-runs. The run summary and the issues it opens hide every database connection string (`redact()`, D-129). The run summary lists each failure with its kind, cause and outcome, the slowest tests, and any test that used over a third of its time limit. A run waits for the preview to answer `/api/health` before it starts (`scripts/e2e-ready.sh`). A failure is judged over the time it ran, 10 s each side (WP-125): a test failed in its `beforeAll` hook, reported with no duration, ran until the next result its worker started or the pass ended (`hookEnd()`), and an error in the preview's log covers its request, from the log's stamp (the request's start) to the app's own `time` (when it failed).
- **The findings log (WP-98, D-130).** After every run, red or green, `scripts/e2e-findings.mjs` reads the run's failures (`e2e-run.mjs --findings`) and adds one comment to the GitHub issue "E2E findings log" when any test failed: per test, the spec and test, its kind and cause, its one infrastructure re-run (passed, failed again, or none for an assertion failure), how many of the last 30 e2e runs it failed in (and how many ended red), and **Done** ("open" until the worker who fixes it writes in the PR). A failure that passed on its re-run is logged too, so every re-run is counted. A run with no failure writes nothing. Each comment carries a hidden marker the next run reads back to count; a test is known by its spec and title. The run summary lists every test that failed in more than one of the last 30 runs. Everything it writes goes through `redact()`. It never fails the run: if GitHub can't be read or written, the summary says so. The run writes the issue with its own `issues: write` and reads its run list with `actions: read`; it never pushes to `main`.
- Every spec imports `test` from `e2e/support/test.ts`. Since WP-111 nothing is loaded again when Playwright starts a new worker after a failure, nor before an infrastructure re-run: the next file, or the re-run, makes its own household afresh. Its page hooks wait, after every `goto` and `reload`, until React has hydrated the page (`<html data-hydrated>`, `apps/web/app/hydrated.tsx`): a form used before then is the browser's own, which reloads the page and saves nothing (the WP-83 stalled saves). It records the infrastructure evidence above for each test.
- Each worker signs in once per persona of the spec's household (`e2e/support/session.ts`, by the one-tap with the household's key, `/sign-in?household=<spec>`, D-137) and reuses that session's cookies for 30 minutes, so a run asks Supabase Auth for about 50 sign-ins (two or so per spec, and one per board paired) instead of one per test; the run summary counts them, with the most in any 5 minutes against Auth's 30 per address (NFR-14-z); only `auth.spec.ts`, which tests signing in, signs in itself. The preview's demo sign-in asks Auth once more when it answers 5xx or not at all, and lands on `/sign-in?error=auth` if it fails twice. Browsers run in the household's zone and locale (America/New_York), and specs read the household's today from the database (`e2e/support/day.ts`) and own the school days they need (`e2e/support/school.ts`).
- Each spec that pairs a board retires it when it ends (`e2e/support/board.ts`): the board's browser closes and its device is removed. Files run one after another in one browser, so a board left open stays live for the rest of the run, and any board of the household may take a goal's celebration (D-59) or replay a queued check-off. A test that checks money (the bonus ledger) reads the ledger before what the page says, and a flaky test says on failure what it saw rather than only that it failed.
- Production's database still holds the demo family from before D-85, unused: its jobs skip it (`household.is_demo`, D-62), and it can be removed with your approval.
- Each pull request writes its item's docs as they read once merged: the status board says Done, `04` §I gets one row, and the item gets an As-built note (D-90).
- e2e runs nightly (D-108), and on a pull request only on request (D-169, below): never by itself on a pull request, never after a deploy, never a required check or a deploy input, and it never cancels, delays or rolls back anything. Its concurrency group (`demo-family`) holds only itself, on the `nightly` job. It can also be started by hand (Actions → e2e → Run workflow, `main`; D-121, D-130): it runs exactly as the night's run does, and its `guard` job (`scripts/e2e-guard.mjs`) refuses it on any other branch, or while another e2e run is queued or going, naming that run, because the group keeps one waiting run and GitHub cancels it when a newer one joins. Each run builds its own preview of `main` with the preview settings, so it needs `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` besides the bypass secret and the test database's URL.
- **e2e on a pull request, on request (WP-143, D-169).** Actions → e2e → Run workflow with a PR's number (`gh api -X POST repos/{owner}/{repo}/actions/workflows/e2e.yml/dispatches -f ref=main -f 'inputs[pr]=<nn>'`); only someone who can push can start it. A worker starts it once, and waits for it, before asking for approval when its PR changes a spec under `e2e/tests/` (the deliver skill, the owner's rule of 19 December). Three jobs replace `guard` and `nightly`:
  - **`pr-plan`** (`scripts/e2e-pr.mjs plan`) reads only GitHub's API and the test database's migration history, and runs none of the PR's code. It refuses a closed PR and a fork's PR (a fork's code never reaches the test database's credentials, D-48); picks the specs the PR adds or changes under `e2e/tests/` (not removed ones, support files or fixtures), each with its own household (D-137; `auth.spec.ts` writes nothing); finds the preview Vercel built of the PR's head commit (its deployment by `vercel[bot]`, given 10 minutes to be ready); refuses if the project's preview environment holds `SUPABASE_SECRET_KEY` or `JOB_SIGNING_SECRET`; and lists the head's migrations the test database lacks. The PR's own stop the run unless the owner said so (`apply_migrations`, D-169); `main`'s, merged since the last nightly reset, are applied. Then it waits until every e2e run started before it has finished (a minute between looks): it joins the group only when nothing waits there, because GitHub cancels a waiting job when a newer one joins.
  - **`pr-e2e`**, in the `demo-family` group with `cancel-in-progress: false`, so it never runs alongside a nightly run and never cancels one: checks out the planned head without stored credentials and with no GitHub write token in the job; applies the pending migrations with this workflow's own `scripts/db-migrate.sh` (never a reset: only `scripts/preview-db.sh` empties the test database); waits for the preview to answer `/api/health` on that commit; runs the specs once through `scripts/e2e-run.mjs`, with the nightly run's infrastructure rules (D-110, D-153: one re-run only on hard evidence). It reads the test database's activity counters before and after (`pg_stat_database`: transactions, rows written and read).
  - **`pr-comment`** posts one comment on the PR, marked as the workflow's own and updated in place on a re-run: the verdict, each test with pass, fail or infra, its cause (`redact()`d) and what happened then, the run's time and the test database's load, the run's link, or why nothing ran (a refusal, nothing to run, cancelled). It is never a required check and never blocks a merge or a deploy (D-108).
- The reset seeds the demo family's history from its own today, so a run never spans its midnight: one that would (it is under 25 minutes away) waits for it to pass before resetting.
- Nothing in the pipeline wipes production's database. The test database is emptied at the start of every run, by design.
- The demo family's four sign-ins (`supabase/seed.sql`) get their passwords from `scripts/preview-db.sh`, in the same transaction as the demo family's load: each is derived from the bypass secret, which never leaves the runner, and stored as a bcrypt hash. The preview's sign-in page offers them as one-tap buttons (§5.10, D-39). Households that e2e sets up with a demo sign-in are removed at the next reset.
- Vercel's "skip deployments of unaffected projects" is off for this project. With it on, Vercel cancelled the preview of a commit that changed only docs or e2e, so no e2e ran and the deploy gate refused the merge (PR #21).
- Previews sit behind Vercel Authentication: sign in to Vercel once on each device you preview from. The e2e workflow uses the automation bypass secret. The production domain is public, so the kiosk and the smoke check reach it without a Vercel login.

### 9.6 Production deploy (ordered)

`deploy.yml` runs when `ci` finishes on `main`, or by hand from `main`:

1. **gate**: deploys only the current head of `main`, so production never moves backwards (an older commit is skipped). The commit must have come from a merged pull request, and `ci / checks`, `ci / database`, `ci / docs` and `ci / build` must have passed on it and on that pull request's head. It reads no e2e result (D-108). Anything else fails the run, and a failed or refused run opens or updates the issue "Deploy refused: <commit>" with the gate's reason (the `report` job, `scripts/open-issue.sh`). A missing secret from §9.8 fails here too, with its name, and so does a `VERCEL_TOKEN` that cannot open the project, before anything touches the database. The gate is `scripts/deploy-gate.sh`; `scripts/deploy-gate.test.mjs` runs it against recorded GitHub responses for each refusal, in `ci / checks`.
2. **migrate**: `scripts/db-migrate.sh` over the Supabase session pooler (IPv4; the Free plan's direct connection is IPv6-only). It applies the commit's pending migrations in filename order, each in its own transaction together with its row in `supabase_migrations.schema_migrations`, so a failed migration leaves nothing behind, and reports migrations in the database that the commit lacks (an open pull request's preview applied them, §9.5). It refuses a migration file that commits part of itself (`BEGIN`/`COMMIT`). A failure stops the deploy. Tested in `ci / database` (`scripts/db-migrate.test.sh`).
3. **app**: `vercel pull`, `vercel build --prod`, `vercel deploy --prebuilt --prod`.
4. **smoke**: `GET /api/health` on production returns 200.
5. **schedule**: `scripts/job-schedules.mjs` syncs the pg_cron jobs and `private.job_schedule` with `schedule.json` (§5.6), after the smoke check so no schedule calls an app that cannot answer it.

Vercel's automatic production deploy from Git is turned off (`vercel.json`), so the app never ships ahead of its schema. Migrations are forward-only and compatible with the previously deployed app; a breaking change is split into expand and contract PRs.

### 9.7 Launch

- Production is deployed continuously but dark: no board paired and no family data.
- Launch happens once every milestone is done and the launch acceptance checklist (`04` §E) passes: tag `v1.0.0`, delete any trial households you made while previewing (the demo family stays, for previews), issue a setup code (setup-code workflow) and create your household at `/setup`, invite the second admin, pair the Pi. Nothing is wiped.
- After launch the same pipeline applies; a migration that rewrites data is preceded by a confirmed backup.

### 9.8 Secrets and configuration

No secret is committed or pasted into chat. The database URL is the **session pooler** URI from the Supabase project's Connect dialog (port 5432, user `postgres.<project-ref>`).

Every GitHub secret below is a repository secret, which any workflow run in the repository can read. Only the owner and Claude Code push, and a change to a workflow is reviewed in the pull request diff like any other code (R-25). The repository is public (D-48): a fork's workflow runs get no secrets, a fork's preview needs the owner's authorization in Vercel, and e2e checks that the commit it is about to run is on one of this repository's branches before it touches the database credential. Run pages and artifacts are public, so no workflow writes a secret, a setup code or a trace to either (R-35).

| Name | Kind | Stored in | Used by |
|---|---|---|---|
| `SUPABASE_DB_URL` | secret | GitHub repository | production's database: migrate, keepalive, backup, jobs workflows |
| `TEST_SUPABASE_DB_URL` | secret | GitHub repository (the test project's session pooler URI, user `postgres.puoctwssryisuzakhzxj`) | e2e (empty, migrate, demo family; `scripts/preview-db.sh` refuses any other database), keepalive (D-85) |
| `VERCEL_TOKEN` | secret | GitHub repository (a Vercel token scoped to the project's team, with an expiry) | app deploy; the nightly e2e run's preview of `main` (D-108); the usage workflow reads the account's usage with it (D-42) |
| `VERCEL_ORG_ID` = `team_A8TfHlLyTc2toipq0WsMVKvK`, `VERCEL_PROJECT_ID` = `prj_DnYxdFgs03cQOWsKZklobWGCTYqe` | variables | GitHub repository | app deploy; the nightly e2e run's preview of `main` |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | secret | GitHub repository (value from Vercel → Deployment Protection); Vercel also gives it to every deployment as a system variable | e2e on protected previews; the demo sign-ins' passwords (`scripts/preview-db.sh`, and the preview's one-tap sign-in, D-39) |
| `PRODUCTION_URL` = `https://family-wise-topaz.vercel.app` | variable | GitHub repository | smoke check |
| `DEPLOY_ENABLED` = `true` | variable | GitHub repository | turns on production deploys (set last, in WP-41) |
| `BACKUP_PASSPHRASE` | secret | GitHub repository | nightly backup encryption (WP-24) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`) | env | Vercel: Production holds production's project; Preview holds the test project's (`https://puoctwssryisuzakhzxj.supabase.co`, D-85) | app (browser-safe; RLS applies) |
| `SUPABASE_SECRET_KEY` (`sb_secret_…`, marked Sensitive) | env, server only | Vercel: Production only; previews never hold it (D-37, D-85) | jobs, derived tables (bypasses RLS; never `NEXT_PUBLIC_`) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | env (browser-safe) | Vercel: Production and Preview; generated and written by the vapid-keys workflow, never by hand (WP-40, D-58) | admin app subscribes to push (WP-40) |
| `VAPID_PRIVATE_KEY` (Sensitive), `VAPID_SUBJECT` (the production URL as the contact) | env, server only | Vercel: Production only; written by the vapid-keys workflow, which refuses to replace existing keys (every device would stop getting reminders) | reminders job, a device's test (WP-40) |
| `JOB_SIGNING_SECRET` | env | Vercel Production only, and Supabase Vault (`job_signing_secret`); generated and written by the job-secret workflow, never by hand (WP-07, D-38) | `pg_net` → job endpoints |
| `job_base_url` = `PRODUCTION_URL` | Vault secret | Supabase Vault; written by the job-secret workflow | `private.call_job`: where job calls go |

### 9.9 Cost ceiling (NFR-08)

| Item | Plan | Monthly cost |
|---|---|---|
| Supabase | Free: two projects, production's and the test database previews and e2e use (D-85) | 0 |
| Vercel | Hobby (personal, non-commercial) | 0 |
| GitHub | Free, private repository: no branch protection or environment secrets (D-36); Actions minutes are capped per month (§9.10) | 0 |
| Domain | optional until ACC-06 or custom email (OQ-06b) | about 1–2 if bought |
| Web Push | Apple, Google and Mozilla push services | 0 |
| Apple Developer Program | only for Sign in with Apple (ACC-06) | about 8 if joined |

**Ceiling: USD 0 per month recurring** during the build, plus the domain and Apple Developer fees only if you choose them. Moving to a paid plan is a deliberate decision, never automatic. System Health shows usage against the Free limits (US-909).

### 9.10 Running on the Free plan

| Free-plan constraint | What we do |
|---|---|
| Projects pause after about a week of low database activity | `keepalive.yml` writes a heartbeat to both projects, production's and the test database, four times a day (`private.heartbeat`). A failed run (usually a paused project) emails you; the runbook restores it from the dashboard. The board keeps working from its offline cache meanwhile (§7). After launch, pg_cron jobs and the board add activity too. |
| No usable automatic backups | Nightly `backup.yml` (WP-24): `pg_dump` over the session pooler, compressed, encrypted with `BACKUP_PASSPHRASE`, kept 30 days somewhere private (not a workflow artifact, which is public while the repository is, D-48). Restore drill: decrypt and load into a throwaway Postgres on the CI runner (§9.4). Storage files (catalog and goal images) are not in the dump; they are re-uploadable. |
| Direct database connection is IPv6-only | All CI access uses the session pooler URI (IPv4). |
| GitHub Free: a monthly cap on Actions minutes for a private repository (2,000 at the time of writing) | The repository is public, where Actions is free (D-48). The private allowance ran out on Oct 9 after about 870 minutes in two days. |
| Public repository: run pages and artifacts are public | No workflow writes a secret, a setup code or a trace to them (D-48, R-35); the deploy gate still enforces the pull request gates (§9.6). |
| No per-PR database branches | Previews run as the demo family on one shared test database, emptied and rebuilt from the pull request's migrations before each e2e run (§9.5, D-85). |
| Built-in auth email reaches only Supabase team members, about 2 per hour | Nothing depends on it: the server creates accounts already confirmed, a password works from the first sign-in, and invites are links the inviter shares (D-39). Magic links and password resets reach the Supabase team (the owner) until custom SMTP (a free-tier email provider, which needs a domain, Y-8) is configured; the second admin uses a password until then. |
| Vercel Hobby keeps runtime logs for one hour | Logs are structured JSON (`lib/log.ts`: no PII, emails and tokens scrubbed); every server error and failed job is also kept 30 days in `private.app_error` (`onRequestError` in `instrumentation.ts`), for System Health. |
| Usage caps (database size, storage, egress, realtime connections) | Our expected use is a small fraction: one household, a few devices, small JSON snapshots. System Health (WP-42) shows the database size, read live, and the Vercel account's function calls, Active CPU, provisioned memory, transfer and CDN requests over the last 30 days. The `usage` workflow reads those daily with the deploy token. Vercel's limits are shared by every project on the account, so the page shows the account's total and FamilyWise's share, and warns at 80 %. Supabase egress, storage and realtime connections need the management API and a personal token, so they are not shown; check them on Supabase's usage page. |

---

## 10. Failure modes and degradation

| Failure | User-visible effect | Behavior |
|---|---|---|
| Home wifi down | none for ≥24 h of cached days; stale icon | cached snapshot, outbox queues check-offs |
| Vercel outage | admin unavailable; board reads still work if Supabase up | board keeps reading DB directly; writes queue |
| Supabase paused/outage | board shows cache + stale icon | outbox queues; replay on recovery; keepalive failure alerts you; restore a paused Free project from the dashboard (runbook) |
| iCloud sync failing | calendar shows last good data + stale badge | admin sees error and last success time |
| Menu feed broken | buy days show "menu unavailable" | manual/CSV override always possible; planning never blocked |
| Rules evaluation fails | meter lags briefly | goal `dirty`; reconcile fixes within ~5 min |
| Day-close job skipped | history views lag | the job catches up all past dates on its next run; `fold_occurrence_status` also reports `missed` for any past-due unresolved occurrence on the next touch |
| Device token revoked | board returns to pairing screen | by design |
| Push service rejects a device, or a subscription expired | that device stops getting reminders | 404/410 deletes the subscription; the Reminders page shows when each device was last reached and has a test button; My tasks and the board still list everything |
| A recipe page that can't be read (WP-105) | Read ingredients finds nothing: the page doesn't publish its recipe, isn't public, is too big or doesn't answer | The form says which, and nothing changes; the admin types the ingredients in, or adds a photo or PDF |
| The jsdelivr or tessdata CDN unreachable (WP-105) | A photo or PDF can't be read on the device | The form says so; the file is kept, and the admin types the ingredients in |
| Mac Studio off, asleep or not signed in (planned, D-134) | FamilyWise's grocery list and Apple Reminders stop syncing; each side still works on its own | Health shows when the Mac was last heard from; the program catches up when it is back; the newest change to an item wins |
| Pi power loss | reboot to board in <2 min | SSD boot, auto-launch |

---

## 11. Alternatives considered

| Decision | Chosen | Rejected | Why |
|---|---|---|---|
| Backend | Supabase | Neon + Clerk + Pusher/Ably | One vendor covers DB, auth, realtime, RLS, cron, vault |
| Device identity | Device as a Supabase Auth user with scoped `app_metadata` | Custom-minted JWT signed by app | Fewer moving parts; native refresh and ban; revocation via RLS device check |
| Occurrence status | Persisted `status` projected from immutable events by one SQL fold function | Derived-only view; status edited in place | Reporting, streak history, and board reads are simple and indexed; events stay the truth, so status is rebuildable and every change is auditable |
| Missed chores | Explicit `missed` status finalized by a day-close job (`finalized_at`) | Computed on read only | Missed days are first-class history (good and bad streaks, completion rates); the fold function still reports `missed` if the job lags |
| Occurrences | Materialized rows | Computed on the fly | Stable denominators for streaks; edits can't rewrite history |
| Realtime payloads | Notify-then-refetch | Apply row deltas client-side | Derived data stays server-authoritative |
| Calendar writes | None (Apple Calendar only) | Two-way sync | Write-back is where sync bugs live |
| Grocery list (D-134) | Apple Reminders stays the list, synced both ways by a program on the owner's Mac Studio | A FamilyWise-only list; CalDAV from the server; an iPhone app | The family shops from Apple Reminders (Siri, the Watch, sharing, sections); Apple has no web API for Reminders and upgraded lists don't sync over CalDAV; an iPhone app was considered and is not chosen now. Two-way here is deliberate: adding by Siri and ticking in the shop are the point |
| Calendar selection | Per-device selection table | Global show/hide flag | Different boards can show different calendars |
| Points | Append-only ledger; balance derived | Mutable balance column | Clawbacks, redemptions, and audits stay exact |
| Family list | One model for every member's chores and tasks; behavior follows the person (earns-rewards switch) | Separate kid and parent lists | One code path for scheduling, history and check-off; the board shows the whole family's day (D-30, D-32) |
| Ownership | Member references (assignees) | Tags such as kid, mom, dad | Reward eligibility, per-person views and reports need a real relationship; tags stay for categories (D-33) |
| Shared items | One occurrence per due date with who-did-it credit | One copy per assignee | Shared work appears once and credit goes to whoever did it (D-30) |
| Late to-dos | Tasks carry over as overdue; routines get missed | Everything missed at day-close | A to-do should not vanish at midnight; routines still build honest history (D-31) |
| Tags | Household tag list referenced by id | Free-text tags | Goals measure by tag; a rename must never break a running goal (D-33) |
| Hosting | Vercel + Supabase | Pi-hosted backend | Admin from anywhere; Pi is a thin, replaceable client |
| Event conflicts | Latest `occurred_at` wins, clamped to receipt time | Arrival order | A later parent decision is never overwritten by an earlier offline tap (D-20) |
| Database tests | Native Postgres + compatibility bootstrap; pgTAP | `supabase start` (Docker) | No Docker in the workflow (D-26) |
| Pre-production | Per-PR previews as the demo family on the test database (the second free project), emptied and rebuilt for each e2e run, approved by you before merge | Previews on production's database (D-37, until D-85); a throwaway Supabase in CI; persistent staging; per-PR Supabase branches | Test load slowed production and failed timing tests at random, and additive migrations reached production before approval; CI Supabase needs Docker; no staging; branches need a paid plan (D-29, D-85) |
| Supabase plan | Free, with keepalive and our own encrypted backups | Pro | Cost ceiling of zero (D-29) |
| Reminders | Web push to the admin app, switchable per person, device and item | Email or SMS | Free, and works for Home Screen apps on iPhone; Supabase's built-in email is limited and SMS costs money (D-29, D-35) |
| Production deploy order | GitHub Actions: migrations, then app | Vercel auto-deploy on merge | The app never runs ahead of its schema |

---

## 12. The design direction (SPIKE-09, D-164)

Added at the owner's request on 16 December ("What would it take to do a complete UI/UX redesign using the apple-design skill?"). The audit, the direction mockup of five screens and the measurements are in [FamilyWise redesign direction](https://claude.ai/artifact/AW9mGPQisKgSjLewfKuK1i); the motion and materials in [FamilyWise motion prototype](https://claude.ai/artifact/FXNertLs7iYPVwaLPCpUuP). Both use the made-up demo family only.

### 12.1 What the audit found

- **Hierarchy, not decoration, is what makes screens feel messy.** Today a region often has a filled button on every row (Today: Mark done on 6 rows and Approve on 3), cards hold cards that hold bordered alerts (Home's Needs you, Groceries' Asked for), and the page's main list starts late (Groceries' list about 1,600 px down an iPhone page, under Asked for, the grown-up's OK switches and Running low).
- **Type:** a scale exists (`--t-*`, `tokens.css`), but with no size-specific tracking or leading, and `ui.css` uses eleven raw pixel sizes outside it.
- **Feedback:** two rules in `ui.css` use `:active`; no control answers on pointer-down; no motion is interruptible.
- **The board:** 28 px and 56 px hold everywhere; eight titles end in "…" on Home, Today's meals runs out of its card, an empty "Waiting for a parent" card holds a whole slot, Groceries on the rail sits below 1080 px, and the calendar's now line is red (D-18 keeps red off the board).
- **What works and stays:** Needs you shown only while its cause lasts, with where to deal with it; Chores' sections and ⋯ rows (D-132); folds with their facts on the header (D-120); icons with colour for every state (NFR-11).

### 12.2 Blur and springs on Pi-class Chromium

No Raspberry Pi is reachable from a cloud session, so the spike emulated one: Chromium 158 headless at 1920 × 1080 in the session's container (no GPU, so software compositing), a 1200 × 780 sheet opened and closed 6 times over a screenshot of the board's Home, dropped frames counted from `requestAnimationFrame` intervals. Three CPU levels: full; the renderer's main thread 6× slower (DevTools throttling); and the whole browser pinned to one core shared with three busy loops (about a quarter of a core, which also slows compositing and raster; my estimate of a Pi 4, not measured).

| Scene | Full CPU | Renderer ×6 | Whole browser, ¼ core |
|---|---|---|---|
| Solid sheet, JavaScript spring | 0 % | 0 % | 37 % |
| Blurred sheet (`backdrop-filter: blur(20px)`), JavaScript spring | 28 % | 31 % | 71 % |
| Solid sheet, content moving under it | 0 % | 0 % | 62 % |
| Blurred sheet, content moving under it | 28 % | 31 % | 82 % |
| Solid sheet, CSS transition | 0 % | 0 % | 10 % |
| Blurred sheet, CSS transition | 23 % | 29 % | 66 % |

**Reading:** blur costs frames at every CPU level tested; a solid surface costs none until the whole browser is starved, and then a compositor transition holds up far better than a script-driven spring. **What this can't tell:** the Pi 4's own GPU compositing (which may make blur cheaper, or at 1080p fill rate no better), the labwc Wayland compositor, thermal throttling over hours, touch latency, and the 24" Dell's real resolution (assumed 1920 × 1080). The prototype's **Measure this screen** runs the same test on any device; one run in the Pi's Chromium settles blur on the board.

### 12.3 The direction, per surface

- **Both:** the FamilyWise brand as it is (Teal, Sun, Plum, the warm paper, Nunito and Inter). One primary action per region; grouped lists, not cards in cards; each page's main list first, the rest one tap deeper; a type scale with size-specific tracking and leading (large title 34/1.1 at −0.02em down to footnote 14 at +0.01em; the board keeps 28 px and up); every pressable scales to 0.97 on pointer-down in 100 ms; reduced motion cross-fades, reduced transparency goes solid, more contrast draws edges, all as tokens.
- **Admin app:** translucent navigation and action bars (`backdrop-filter`) over scrolling content; sheets solid with a dimming scrim, dragged 1:1 and settled on a spring (damping 0.8, response 0.3) with the release velocity handed over and the flick projected (rate 0.998); folds on a critically damped spring (damping 1, response 0.35), retargeted from where they are.
- **Board:** solid surfaces with one soft shadow, no `backdrop-filter`, until a Measure this screen run on the Pi shows blur under 5 % dropped; open and close by compositor transitions (transform and opacity) whose curve is the same spring sampled into CSS `linear()`; a script spring only while a finger drags a sheet.
- **No motion library.** The prototype's spring is about 40 lines; with `linear()` for the rest, the app needs no dependency. Motion (MIT) stays the fallback if gestures outgrow it.

### 12.4 The rollout

Ten items, WP-132 to WP-141, sized and ordered in `05` (SPIKE-09): a foundation item in `packages/ui`, six admin items by area, three board items. Each area item has its mockup approved on this direction first, and its side-by-side (D-127). D-164 was confirmed by the owner on 16 December.

### 12.5 The foundation, as built (WP-132)

- **Tokens** (`brand/familywise-tokens.css`, copied into `packages/ui/src/generated/tokens.css`): `--type-*` (a `font` shorthand) and `--track-*` per surface, the admin app from a 34 px large title at −0.02em to a 13 px eyebrow, the board from 56 px down to 28 px; spacing and shapes; materials (`--mat-bar`, `--mat-blur`, `--mat-sheet`, `--mat-scrim`, `--sep`); press (`--press-scale`, `--press-dim`); the spring's `--spring-open` and `--spring-close` as `linear()` with their durations (453 and 477 ms). `.board` sets its bar to the page colour and its blur to none.
- **Fallbacks, as tokens:** `@media (prefers-reduced-transparency: reduce)` makes bars solid with no blur; `(prefers-contrast: more)` strengthens hairlines and field edges and gives a group an edge for its shadow; `(prefers-reduced-motion: reduce)` makes a press dim instead of scale and a sheet fade instead of slide. Their selectors match the theme blocks', so they hold in either theme and in a scoped `.theme-*` part.
- **The spring** (`packages/ui/src/spring.ts`, about 40 lines of logic): `spring()` steps a damped spring once a frame from the value on screen, with a starting velocity, lands exactly on its target and can be stopped; `springCurve()` samples it from rest into `linear()`; `project()` and `rubberBand()` for flicks and edges. A unit test keeps the tokens' curves equal to `springCurve()`.
- **Components** (`packages/ui`): `Group` and `Cell` (the grouped list and its row), `Segmented` (native radios), `Switch` (a checkbox with `role="switch"`), `Sheet` (a modal `<dialog>`: from the bottom on a phone and the board, in the middle on a laptop; opens and closes on the curves; dragged 1:1 on a phone, then settled by `spring()` with the finger's velocity on the admin app, or by the curve on the board), `PressFeedback` (marks `.fw-press` on pointer-down). Shown on `/dev/brand?parts=1`; the app uses them from WP-133 on, area by area.

### 12.6 Home and Today, as built (WP-133)

- **Today's rows** (`today/item-row.tsx`): what a row's circle does and what its ⋯ holds come from `lib/day-row.ts` (`circleFor()`, `menuFor()`), over the actions the server already allows (`actionsFor()`, D-46); nothing new reaches the server. The circle is a submit button of the day's form (`act` = `done:<id>`, `uncheck:<id>`, `unskip:<id>`), so it works before the page hydrates. Who did it? (`WhoCircle`) and ⋯ (`RowMenu`) are the foundation's `Sheet` rendered inside the same form: their buttons send it as before, the sheet's top action as a named button (`Sheet` `action.name`/`value`).
- **Select** (`DaySelect`) is client state on the page: it shows the done rows' `selected` boxes and a bar whose **Not actually done** sends the day's form by its id (`act` = `batch`), the batch and its Undo as before (WP-12).
- **Layout:** a part of the day is `Fold variant="group"`, so folding (D-120, D-145) is unchanged; Waiting for you comes first in the page and moves to a second column at 900 px and up. My tasks uses the same rows with `only` done and uncheck, so its circle never asks who did it.
- **Home:** Needs you and Heads-up are `Group` and `Cell` link rows; Groceries one group around WP-112's add form, unchanged inside; `QuickSheet` puts each tile's content in a `Sheet`, made afresh each time it opens, and Give a penalty's form (`GivePenaltyForm` with `formId`) is sent by the sheet's **Give**. The shell (menu, sidebar) is WP-138's (§12.11).

### 12.7 Groceries and Meals, as built (WP-134)

- **Sheets over the server's forms** (`groceries/sheets.tsx`): `SheetRow` (a row that opens a sheet), `ItemMenu` (a row's ⋯), `RouteSheet` (a sheet the address opens: `?edit=`, `?move=`, `?storeOf=`, `?brandOf=`, a meal's `?edit=`; closing it replaces the address without it), `NamedSheet` and `OpenSheet` (a + above the title opens a sheet by name), and `SettingsSheet` (List settings with its pages and **Back**, the foundation `Sheet`'s new `back`). Their children are the server's own forms and links, so every action sends what it sent before; a bar action sends its form by id (`Sheet` `action.form`). Nothing new reaches the server.
- **When a sheet opens:** by a tap, or by the address alone (`?open=asked|low|later|got|bought|staples|settings|categories|stores|brands`); after a change the notice and its Undo show instead, and a sheet closes as its form is sent, except Asked for, which stays open for the next ask (D-166 (5)). A phone-only row (Asked for, Running low?) opens by the address only below 900 px; from 900 px those groups sit open in the column beside the list.
- **Groceries:** the list's rows are WP-133's (`fw-day__row`, `fw-done`, `fw-rowmore`) in a `Group` per category; Select (`select-list.tsx`) keeps its client state, its tools in `.fw-toolbar` at the foot and its pickers in one `Sheet`. List settings holds `AskOkSwitches`, `PreferredStoreForm` and the Categories, Stores and Brands pages, as before inside.
- **Meals:** a day is still a native `<details>` (it works before hydration), its summary a row with `daySummary()`; today's opens at load (D-166 (7)). An entry's ⋯ (`EntryMenu`) draws its form only while open. Add to the plan and Copy last week are `SheetRow`s; Add this week to groceries is the foundation `Sheet`. School lunch's whose lunches keeps its buttons as a segmented control, and Usual week is a `Sheet` in `LunchWeek` for the child shown. The Meal library and School menus are `Group`s with sheets for ⋯, Archived, a menu and adding one.

### 12.8 Chores and the forms, as built (WP-135)

- **A form keeps its fields and its server action.** Each form (`chore-form.tsx`, `goal-form.tsx`, `reward-form.tsx`, `meal-form.tsx`, `member-form.tsx`) has an id; its Save sits in `FormBar` outside the form and sends it by that id (`form=`), so no field name or action changed and nothing new reaches the server. On a phone `FormBar` is the bar at the top (Cancel or ‹ back, the title, Save) and a new item's page (`fw-page--sheet`) hides the app's header; on a laptop it is ‹ back, Cancel and Save above the large title.
- **Pickers hold the form's own fields** (`form-parts.tsx`): `PickRow` is a row showing the setting chosen; its sheet (the foundation `Sheet`, a `<dialog>` drawn in place inside the form) holds the radios or checkboxes the form sends, so a choice is in the form the moment it is tapped; Cancel puts back what was chosen when it opened. A rule's What counts and Counts only when done, and the icon (`IconPicker variant="row"`), work the same way. `Faces`, `DayCircles`, `Stepper` and `TickChips` are native checkboxes, radios and number fields, drawn.
- **Chores:** the rows are `Group`s per heading; a row's ⋯ (`row-menu.tsx`) is a `Sheet` opened by a tap, a press and hold or a right-click, its choices the server's own links and forms. Filters, Completed, Archived, Coming up and Last 7 days are WP-134's `SheetRow`s, opened by the address only where shown (a phone's copy below 900 px, a laptop's from 900 px), and a filter is a link that keeps the sheet open.
- **Pages beside a form:** an item's, a goal's and a member's page put what belongs beside the form in a right-hand column from 900 px (`fw-formcols`), and as rows that open sheets on a phone. A member's penalties sit in Points' sheet, which opens for a change of points or a penalty's notice (`memberOpen`).

### 12.9 Rewards, Goals and Penalties, as built (WP-136)

- **One button hierarchy (D-168 (1)).** `rewards/rows.tsx` holds `AskRow` (a request that waits: a face, its words, then one filled button and the other choice as text, Today's Waiting for you), `ActRow` (a submit row in a ⋯ sheet, in missed red when it undoes or removes) and `Amount` (+ in green, − and what is owed in plum). Undoing and removing moved into ⋯ sheets: WP-134's `ItemMenu` holding the server's own form, so each still posts the same `act` value.
- **Rows on a phone, a column on a laptop.** Rewards and the register use `fw-sidecols` (a right-hand column from 900 px); the same server nodes are drawn twice, once inside a phone-only `SheetRow` and once in the column. A copy that holds a form names its ids by where it is drawn (`where`), so a sheet's bar never sends the hidden copy's form. A sheet opened by the address opens only where its row is shown (`phoneOnly`, `lapOnly`).
- **A child's points** (`members/points-sheet.tsx`, `members/points-list.tsx`): `PointsSheetRow` is one `Sheet` whose pages are the points (`PointsHead`, `PointsList`), Change points and Give a penalty, with Back; `PointsActions` is the same two rows on a laptop's column, each opening its own sheet; `ChangePointsButton` is the register's +. Each form is built only on its own page, and keyed by the page's request id so it comes back fresh after a change. Change points posts `back`; `adjustBack` (`lib/points.ts`) sends a change made on Rewards or the register back there with `?adjusted=&who=`, which opens that child's sheet; anywhere else, the member's page as before.
- **Sheets the address opens.** Add a bonus (`?add=bonus`), Add a reason (`?add=reason`) and a goal's missed or late day (`?day=`) are `RouteSheet`s; their forms' actions redirect as before, which closes them. A member's page opens Points after a change of points and Penalties after a penalty's notice (`memberOpen`).
- **Goals** are cards in `fw-goalgrid` (two across from 900 px); the head is a link to the goal's page; History is a `SheetRow`. Nothing new reaches the server anywhere in the item: no migration, no new action.

### 12.10 Settings and set-up, as built (WP-137)

- **One rule for every set-up page (D-170 (2)).** A fold became a row that says how it is set and opens a sheet with its form: WP-134's `SheetRow`, `ItemMenu`, `RouteSheet` and `NamedSheet`, and WP-135's form rows. A sheet the address opens (`?open=…`, `?more=…`) is how a page comes back with the sheet it was saved in (D-120); a save's redirect without it closes the sheet and shows the notice.
- **Applied as tapped (D-170 (3)).** A single choice (the week's first day, Check-offs, °F or °C, a board's theme and text size, who follows a school year, reminders and a device on or off) is the same server form as before, sent by `requestSubmit()` on change; nothing new reaches the server.
- **Asking first (D-170 (4)).** Removing or stopping is a red row, or ⋯ then a red row, opening a sheet that says what happens with the form's own submit inside it.
- **Settings' groups** come from `SETTINGS_GROUPS` in `lib/admin-nav.ts`; `SETTINGS_PAGES` is built from them, so `navCurrent` and each page's way back are unchanged. Help is a row, not a Settings page, and keeps ‹ FamilyWise.
- **A board's own page** is `devices/[id]/page.tsx`; saves made there come back to it, the household's layout and Disconnect to Boards.

### 12.11 The menu and the laptop shell, as built (WP-138)

- **One list, drawn in two places** (`admin/nav.tsx`): `MenuList` holds the groups from `NAV_GROUPS`, Help, who is signed in and Sign out (the same `signOut` form). `AdminNav` draws it in the sidebar's `<nav id="admin-menu">`, shown from 1024 px, and in the foundation's `Sheet` ("Menu", Close) that the phone's **Menu** opens. The sheet's list is drawn only while it is open, so a closed menu holds each link once; a tap on a row closes it and the link goes on. Nothing new reaches the server.
- **The phone's bar** (`.fw-shell`, `.fw-shell__top`): sticky at the top of the page it is the first part of, 56 px, on `--mat-bar` with `--mat-blur` and a hairline. `--shell-bar` on `.admin` is 56 px while a bar shows and 0 otherwise (from 1024 px, and on a new item's form, which hides the bar); what sticks at the top of a page (`.fw-matbar`, `.fw-formbar`, `.fw-groc__selbar`, Groceries' add field) sticks at `top: var(--shell-bar)`.
- **The sidebar** (`.fw-shell__nav`): fixed, `--shell-side` (240 px) wide, on `--mat-bar-solid`: the material over the page is the page's own colour in both themes and nothing scrolls under a sidebar, so it is drawn solid, the same pixels without a blur that could never show (and a contrast check reads its words against the sidebar, not against a sheet's scrim); `.fw-shell__pages` takes the room between the logo and the foot and scrolls by itself, so Help, the name and Sign out stay in a short window.
- **Fallbacks** come from the foundation's tokens: with reduced transparency `--mat-bar` is solid and `--mat-blur` none; with more contrast the hairlines strengthen, and the shell adds an edge on Menu and on the page you are on.
- **Width:** from 1024 px `.admin .fw-page--wide` is 1080 px at most, with 32 px at its sides from 1200 px; a page's parts keep to its width (`grid-template-columns: minmax(0, 1fr)`), which stops Goals' two cards across from pushing the window sideways at 1024 px.
- **Pictures:** headless Chromium doesn't draw `backdrop-filter` in a screenshot at a device scale of 2, so a scrolled phone picture taken locally shows the page sharp under the bar; CI's WebKit pictures are not affected by this.

### 12.12 The board's Home and rail, as built (WP-139)

- **One top bar** (`(board)/board/bar.tsx`, `BoardBar`), drawn by the paired board and by `/dev/board` alike: the date (`.fw-board__date`, the bar's title), then the household's name (still the page's `<h1>`), the board's name and the connection's status (`.fw-live`, a paired board only) under it; the bar's lines; the weather (the sky over the high); the clock, its digits at 96 px and am or pm in a `<small>` (the words read "11:00 am" as before). `Today` takes the bar as a function (`bar(lines)`) and draws it first, because the lines come from today's items, which `Today` holds.
- **The lines** (`lib/dashboard.ts`): `barLines(layout, { goals, waiting, coming })` gives a line for each card Boards shows that has nothing to show, and always one for what waits for a parent (a count when something waits), in Boards' order; `homeCards()` gives the cards left on Home (Goals and Coming up with something to show). `Today` draws them (`HomeLines`) only while Home shows. Offline and old data (`HealthLines`) are lines too. The styles count them (`:has()`): one sits in the bar beside the weather; more than one take a row under it. `.fw-dash[data-cards]` says the cards Boards shows, in its order.
- **What waits for a parent** opens from its count in the foundation's `Sheet` (`surface="board"`, Close): `waitingFor()`'s lines as buttons, each opening that person's screen (or Chores for several people). Its list is drawn only while it is open. Idle closes it.
- **Home's grid** (`dashboard.tsx`, `ui.css`): the calendar over Today's meals (`.fw-dash__meals`, now a grid item of its own) and the cards (`.fw-dash__cards`, one surface holding Goals and Coming up as parts), with Today's list (`.fw-dash__list`) down the column beside them. The second row is as tall as Today's meals (300 px at least, 460 px at most), so the meals never spill; the cards take that height and scroll inside their parts, Coming up whole while Goals keeps 112 px. With no meals or no cards the other takes the width (`:has()`). Under 1800 px of canvas (Larger and Largest text, and a portrait tablet) the screen scrolls: the calendar on top, the list on the left, meals and cards on the right.
- **Nothing cut off:** on Home's days an event is a block whose title wraps (`.fw-hgrid .fw-tgrid__title`), an hour's row is as tall as its events (`auto` rows, an hour's height at least from its rule), and more hours than fit scroll as before (D-82). A list row's title wraps; `useClipped` is gone, so More info is for a description. A child's school menu wraps beside Buys; in the meals card a child's face and Buys or Brings sit in the meal names' column (a negative margin on the line, by `--meal-label`).
- **The rail** stays one list (`<ul aria-label="Family">`): Home (`.fw-today__home`) sticks to its top and the pages (`.fw-today__page`) to its foot at fixed offsets, each with the page's colour behind it and its gap as its own padding, so the people (`.fw-today__who`) scroll between them. A person is a row from five people (`:has(> .fw-today__who:nth-child(n + 6))`) and under 1800 px of canvas.
- **The now line** is `--now: var(--text)` on `.fw-hgrid` and `.fw-tgrid`, so the Calendar's Week and Day change with Home.
- **Surfaces and motion:** `--surface` with `--shadow-group` and no border, no `backdrop-filter`; the rule block holds no transition or animation of its own (a unit test reads it). `PressFeedback` is mounted by `Today`; the rail's buttons, the view switch, the faces, the count and the sheet's rows are `.fw-press`. The sheet's dimming is the foundation's flat `--mat-scrim`.
- **The preview page** gained three states: `?family=big` (seven people), `?home=new` (no goals, nothing coming up) and `?home=waiting` (two things waiting).
- **Not measured:** nothing here was run on the Kitchen Pi (§12.2).

### 12.13 Home on real days, as built (WP-145)

- **The left column** is a flex column (`.fw-dash__left`): the calendar (`.fw-dash__cal`, as tall as what it holds, growing into height to spare, which its hours share) over `.fw-dash__below` (Today's meals and the cards), which gives way first (`flex-shrink: 1000`) but never under `--below-min`, what Today's meals needs (460 px at most); with no meals, what the cards need up to 300 px. `shareColumn()` (`home-column.ts`) measures it, keeps the first goal whole (`--goal-min`), and gives the calendar's hours the height under Goals or Coming up that no further row of theirs would fit. Under 1800 px of canvas both wrappers are `display: contents`, and §12.12's stacked grid places the same cards.
- **Whole rows** (`(board)/board/whole-rows.tsx`): `useWholeRows(box, holds, { units, lines, keep, parts, foot })` rests a scrolling part on a row's top and clips it (`clip-path`) at the foot of the last whole row; a row taller than the part is cut between its own lines, and an hour shows its events that are whole without the rest. Now's time, in the hours' own column, is drawn whole past that foot. It only clips, so it can't change the layout it measures; a card's head is one height with the count or the button for the same reason. `More` is the button. Goals, Coming up, Today's meals, Today's list and Home's hours use it. While a finger moves a part it is all drawn; it rests 160 ms after.
- **The sideways scrollbar** came from a done face's tick, 2 px past Today's list: a box that scrolls one way scrolls the other too, and the kiosk's Chromium draws a bar for it, which then takes 15 px of height and forces an upright one. The list has room for the tick inside it. A headless browser draws no bars, so the test compares each part's `scrollWidth` with its `clientWidth`.
- **All-day lanes** (`HourRowsGrid`): as many as there are while the hours fit under them, else two and "+N"; tried again only when the events or the column's height change.
- **A to-do overdue from several days** (`lib/dashboard.ts`, `groupOverdue()`): a `ListRow` with `days`, a row for each, by to-do and person; `daysLeft()` counts those to do. Its face opens the days in the foundation's `Sheet`, each with the list's own `Face`, so a check-off, its points and its undo are the ones the list has. Nothing new reaches the server.
- **Type:** `.board` sets the display font for the whole board; the bar, Home and its sheets now set the text font (`--font-body`, 500), as the mockup drew. The Calendar, Chores and a person's screen have it since WP-140; Groceries, Meals and Lunches keep `.board`'s until WP-141.
- **The preview page** has `?day=quiet|packed|nogoals|nocoming` (`withDay()`; quiet days have no meals unless `?meals=1`) and draws Live as a paired board does.
- **Not measured:** nothing here was run on the Kitchen Pi (§12.2).

### 12.14 The board's Calendar, Chores and person screens, as built (WP-140)

- **The Calendar** is one card: its title, the arrows either side of Today, and Home's switch (Month, Week, Day). **The hours' heights** are worked out, not percentages: `TimeGrid` measures what each block's words take and `hourHeights()` (`lib/board-calendar.ts`) gives each hour what they need, 28 px at least, then the room left to the shortest hours first. A block's words may reach into the free time after it before an hour grows. A day's column is wider by how many events stand side by side. All-day lanes as Home's: all while the hours fit, else two and "+N". `useWholeRows()` took `blocks` and `words`: at the foot a block whose words are whole ends there, and one whose aren't waits for the next rows; when that would leave over 40 % of the part blank, the cut goes between two lines instead (the known limit in D-174). An hour's name gives way to now's time when they would touch.
- **The month** (`MonthGrid`) draws every event of a day and hides the ones past the cell's foot, counting them beside the date.
- **A person's rows** (`(board)/board/day-list.tsx`, `DayList`) are the same on Chores and on their own screen: `dayRows()` (`lib/today.ts`) makes one row of a to-do overdue from several days, whose days open in a sheet. The row's button covers it (`.fw-today__hit`), More info over it at its end. The tile's words ("Done! · by Maya") stay for a screen reader. In a list that doesn't fit, `DayList` moves what is done last; it decides from the day's own order, and only again when the items or the room change, so it can't flip back and forth. `.fw-today__tile` and the names of its buttons are as they were, so the nightly specs find them.
- **Chores' columns** are on a grid of twelve (`lib/chores-columns.ts`, `choresColumns()`); two rows share the height by what they hold (`minmax(220px, auto)`).
- **A child's middle column** (`(board)/board/share-rows.ts`, `useShareRows()`): what they asked for, today's events, what they owe and their points each get a first row in that order, then a row each in turn while one fits, so no list shows a gap while another is short of a row. A row up to 6 px short of fitting takes those pixels from the gap between the two cards. The column beside it (`useGoalsRoom()`) shows as many goals as fit whole over all of today's meals; when that would leave 120 px or more blank and the next goal fits with the meals cut to a few lines, it is shown.
- **`Part`** (`day-list.tsx`) is Home's part of a card (`.fw-dash__card`) under an `h3`, with a button or a total in its head. The family's goals under Chores are never shorter than their first goal (`--first`), and an every-child goal has the strip's width there, the children side by side.
- **`BoardSheet`** (`(board)/board/board-sheet.tsx`) is the foundation's `Sheet`, drawn only while it is open; `SheetRows` keeps a long list in it on whole rows. `[data-focus]` says what has the focus first.
- **At larger text** (under 1800 px of canvas) Chores and a person's screen are two columns and the screen scrolls; the week and the day scroll with the screen, to now when it would be under the foot; the month stays whole.
- **The preview page** has `?people=`, `?chores=none|long`, `?goals=none|many`, `?shop=none|many` and `?cal=long|none` (`app/dev/board/states.ts`).
- **Not used by the board any more:** `ChoreTile` (the brand page draws it, and its states' words are the rows').
- **Not measured:** nothing here was run on the Kitchen Pi (§12.2).
