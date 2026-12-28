// [NFR-16][D-127] Screenshots of the made-up family's screens for a side-by-side with their mockups
// (WP-100): the admin app as an iPhone (390 px, WebKit, Safari's engine) and a laptop (1280 px), the
// board at 1920 px, in Day and Evening. CI's build job runs it with WebKit after the UI suite and
// keeps the pictures as the `screen-shots` artifact; locally, BROWSER=chromium runs it with the
// container's Chromium. It reads /dev pages only: no database, no sign-in, no real family's data.
//
//   node scripts/screen-shots.mjs [--base=http://localhost:3100] [--out=test-results/screens]
import { mkdir } from 'node:fs/promises';
import { chromium, devices, webkit } from '@playwright/test';
import { answerPrefetches } from './next-prefetch.mjs';

const arg = (name, fallback) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = arg('base', 'http://localhost:3100');
const out = arg('out', 'test-results/screens');
const engine = process.env.BROWSER === 'chromium' ? chromium : webkit;
const executablePath = process.env.CHROMIUM_PATH;

/** Thursday, Oct 15, 2026, 11 am in the family's zone: the board's goal cards are drawn for it. */
const THURSDAY = new Date('2026-10-15T15:00:00Z');

/**
 * [name, path, tap] per admin screen: the goal screens of the WP-80 to WP-82 mockups, then the rest;
 * with `tap`, the row whose words start with it is tapped first and its sheet pictured (WP-135).
 */
export const ADMIN = [
  ['goals', '/dev/goals'],
  ['goals-steps', '/dev/goals?list=steps'],
  ['goals-perfect', '/dev/goals?list=perfect'],
  ['goal-new', '/dev/goals?form=new'],
  ['goal-homework', '/dev/goals?form=homework'],
  ['goal-repeating', '/dev/goals?form=repeating&open=weeks'],
  ['goal-steps', '/dev/goals?form=steps'],
  ['goal-count-steps', '/dev/goals?form=count-steps'],
  ['goal-weighted', '/dev/goals?form=weighted'],
  ['goal-family', '/dev/goals?form=family'],
  ['goal-perfect', '/dev/goals?form=perfect'],
  ['goal-family-weeks', '/dev/goals?form=family-weeks'],
  // [D-164] WP-132: the redesign's foundation on /dev/brand, the admin app's size and the board's,
  // with its sheet open.
  ['brand-parts', '/dev/brand?parts=1'],
  ['brand-parts-sheet', '/dev/brand?parts=1&sheet=open'],
  ['brand-parts-board', '/dev/brand?parts=1&surface=board'],
  ['brand-parts-board-sheet', '/dev/brand?parts=1&surface=board&sheet=open'],
  ['admin-home', '/dev/admin'],
  ['admin-today', '/dev/admin?view=today'],
  ['admin-my', '/dev/admin?view=my'],
  // [NFR-18] WP-97: Today just after a part's last item was marked done (D-145), Insights back from
  // a rebuild with History open.
  ['admin-today-changed', '/dev/admin?changed=1'],
  // [NFR-13] WP-133 (D-165): Today's Who did it? for a shared item, a row's ⋯, and Select.
  ['today-who', '/dev/admin?view=today&sheet=who'],
  ['today-more', '/dev/admin?view=today&sheet=more'],
  ['today-select', '/dev/admin?view=today&sheet=select'],
  // [CHR-24] WP-117's Done on time…: Today on a past day with it open, a settled week's confirm, the
  // page after; Maya's Missed or late; a goal's missed day; the register's trace.
  ['ontime-today', '/dev/admin?ontime=open'],
  ['ontime-confirm', '/dev/admin?ontime=confirm'],
  ['ontime-after', '/dev/admin?ontime=after'],
  ['ontime-member', '/dev/members?page=member&late=open'],
  ['ontime-goal-day', '/dev/goals?day=open'],
  ['ontime-register', '/dev/rewards/points?ontime=1'],
  ['forms', '/dev/forms'],
  ['rewards', '/dev/rewards'],
  ['meals', '/dev/meals'],
  ['meals-library', '/dev/meals?page=library'],
  // [NFR-18] WP-93's folds opened: Archived, a menu, a calendar (the fold audit's open frames).
  ['meals-library-archived', '/dev/meals?page=library&open=archived'],
  ['menus', '/dev/menus'],
  ['menus-open', '/dev/menus?open=1'],
  // [NFR-18] WP-94's set-up pages, as the fold audit draws them: a failed weather read, a removed
  // device and a failing job on their folded headers.
  // [D-170] WP-137's Settings and set-up, for the side-by-side: Settings, Family options and its
  // sheets, Help and the first-run set-up; School and a school year; Calendars; Tags; Boards and a
  // board; Reminders; Health; Insights; Members.
  ['settings', '/dev/settings'],
  // [NFR-15-g][D-171] WP-138's shell: the phone's menu open as a sheet (on a laptop it is the
  // sidebar, so the laptop's picture is Settings as it stands).
  ['menu', '/dev/settings', 'Menu'],
  ['family', '/dev/family'],
  ['family-week', '/dev/family?open=week'],
  ['family-weather', '/dev/family?place=Springfield'],
  ['family-stop', '/dev/family?open=stop'],
  ['family-invite', '/dev/family?open=invite&link=1'],
  ['family-invite-more', '/dev/family?open=invite-more'],
  ['family-invite-cancel', '/dev/family?open=invite-cancel'],
  ['help', '/help'],
  ['help-contents', '/help', 'Contents'],
  ['setup', '/dev/setup?state=new'],
  ['school', '/dev/school'],
  ['school-add', '/dev/school?open=add'],
  ['school-lunch', '/dev/school?open=lunch'],
  ['school-archived', '/dev/school?open=archived'],
  ['school-year', '/dev/school?page=year'],
  ['year-dayoff', '/dev/school?page=year&open=dayoff'],
  ['year-term', '/dev/school?page=year&open=term'],
  ['year-remove', '/dev/school?page=year&open=more'],
  ['year-edit', '/dev/school?page=year&open=edit'],
  ['year-archive', '/dev/school?page=year&open=archive'],
  ['calendars', '/dev/calendars'],
  ['calendars-open', '/dev/calendars?open=1'],
  ['calendars-add', '/dev/calendars?add=1'],
  ['calendars-cantsync', '/dev/calendars?open=2'],
  ['calendars-remove', '/dev/calendars?open=1', 'Remove Family'],
  ['tags', '/dev/tags'],
  ['tags-menu', '/dev/tags?menu=Kitchen'],
  ['tags-edit', '/dev/tags?open=Kitchen'],
  ['tags-archived', '/dev/tags?open=archived'],
  ['boards', '/dev/boards'],
  ['board', '/dev/boards?page=kitchen'],
  ['board-sleep', '/dev/boards?page=kitchen&open=sleep'],
  ['board-layout', '/dev/boards?open=household'],
  ['board-add', '/dev/boards?open=code'],
  ['board-disconnect', '/dev/boards?page=kitchen&open=disconnect'],
  ['reminders', '/dev/reminders'],
  ['reminders-when', '/dev/reminders?open=when'],
  ['reminders-device', '/dev/reminders?menu=1'],
  ['reminders-remove', '/dev/reminders?menu=remove'],
  ['reminders-unlinked', '/dev/reminders?state=unlinked'],
  ['health', '/dev/health'],
  ['insights', '/dev/insights'],
  ['insights-day', '/dev/insights', 'Day by day'],
  ['insights-history', '/dev/insights?history=rebuilt'],
  ['members', '/dev/members'],
  ['members-archived', '/dev/members?archived=1'],
  // [MEAL-18][MEAL-23][MEAL-24] WP-104's Groceries, as the smart grocery list mockup draws it (D-138):
  // busy, an item's ⋯, adding with the suggestion, moving several, categories and stores, empty.
  ['groceries', '/dev/groceries'],
  ['groceries-menu', '/dev/groceries?menu=Onions'],
  ['groceries-adding', '/dev/groceries?typed=greek%20yog'],
  ['groceries-select', '/dev/groceries?select=1&sel=Apples,Avocados,Bananas&panel=move'],
  // [NFR-13-r] Select with three ticked and its bar of tools, before a tool is picked (WP-134).
  ['groceries-select-bar', '/dev/groceries?select=1&sel=Apples,Avocados,Bananas'],
  ['groceries-places', '/dev/groceries?store=Costco&open=places'],
  ['groceries-got', '/dev/groceries?open=got'],
  // [MEAL-31] WP-127's Not this week and For later.
  ['groceries-park-menu', '/dev/groceries?menu=Peanut%20butter'],
  ['groceries-later', '/dev/groceries?open=later'],
  ['groceries-parked', '/dev/groceries?park=Peanut%20butter'],
  ['groceries-select-later', '/dev/groceries?select=1&sel=Peanut%20butter,Rice,Dish%20soap'],
  ['groceries-later-typed', '/dev/groceries?typed=coconut%20water'],
  // [MEAL-32][MEAL-33] WP-131's Bought before, the add field's recall, and Staples by rhythm.
  ['groceries-bought', '/dev/groceries?open=bought'],
  ['groceries-bought-search', '/dev/groceries?open=bought&find=pa'],
  ['groceries-bought-added', '/dev/groceries?bought=added'],
  ['groceries-recall', '/dev/groceries?typed=pap'],
  ['home-recall', '/dev/home?typed=pap'],
  ['groceries-staples-rhythm', '/dev/groceries?open=staples'],
  ['groceries-empty', '/dev/groceries?state=empty'],
  // [NFR-13] WP-134's Groceries on the redesign (D-166), as its mockup draws it: Asked for and
  // Running low? (sheets on a phone, the column on a laptop), an item's Edit and Move to…, and List
  // settings.
  ['groceries-asked', '/dev/groceries?open=asked'],
  ['groceries-low', '/dev/groceries?open=low'],
  ['groceries-edit', '/dev/groceries?edit=Onions'],
  ['groceries-move', '/dev/groceries?move=Onions'],
  ['groceries-settings', '/dev/groceries?open=settings'],
  ['groceries-categories', '/dev/groceries?open=categories'],
  // [MEAL-19] WP-105's week into groceries.
  ['meals-groceries', '/dev/meals?groceries=1'],
  // [NFR-13] WP-134's Meals on the redesign (D-166): an entry's sheet, Add to the plan, a Wednesday
  // lunch opened, Usual week, the library's Add a meal and a meal's ⋯, and Add a school menu.
  ['meals-entry', '/dev/meals?edit=f2e10000-0000-4000-8000-000000000003'],
  ['meals-add', '/dev/meals?add=open'],
  ['meals-usual', '/dev/meals?usual=1'],
  ['meals-library-add', '/dev/meals?page=library&add=open'],
  // [MEAL-07][MEAL-25] WP-105's meal form: its ingredients and recipe.
  ['meals-recipe', '/dev/meals?page=library&edit=Tacos'],
  // [CHR-21][CHR-22][CHR-23][NFR-18] WP-96's Chores in four sections, as its mockup draws them
  // (D-132): busy, Maya chosen, More filters, a ⋯ menu, Duplicate's form, Do again's date step and
  // after it, Show older, empty; an item's page; the Meal library's and Tags' ⋯ rows.
  ['chores', '/dev/chores'],
  ['chores-maya', '/dev/chores?who=Maya'],
  ['chores-more', '/dev/chores?open=more'],
  ['chores-more-set', '/dev/chores?tag=Kitchen'],
  ['chores-menu', '/dev/chores?menu=Wash%20the%20car'],
  ['chores-menu-completed', '/dev/chores?open=completed&menu=Clean%20out%20the%20garage'],
  ['chores-menu-archived', '/dev/chores?open=archived&menu=Recorder%20practice'],
  ['chores-copy', '/dev/chores?page=copy'],
  ['chores-again', '/dev/chores?open=completed&again=Clean%20out%20the%20garage'],
  ['chores-again-added', '/dev/chores?banner=again'],
  ['chores-older', '/dev/chores?state=older&open=completed'],
  ['chores-empty', '/dev/chores?state=empty'],
  ['chores-filtered-empty', '/dev/chores?who=Alex&kind=chore'],
  ['chores-item', '/dev/chores?page=item'],
  ['chores-item-open', '/dev/chores?page=item&open=coming-up'],
  ['meals-library-menu', '/dev/meals?page=library&menu=Spaghetti'],
  // [NFR-13-z][D-167] WP-135's forms as groups, next to its mockup: a chore being edited, the member
  // and reward forms, a goal's What counts, and a started goal's page.
  ['forms-edit', '/dev/forms?icon=washing-machine'],
  ['forms-member', '/dev/forms?form=member'],
  ['forms-reward', '/dev/forms?form=reward'],
  ['forms-task', '/dev/forms?kind=task'],
  ['forms-icon', '/dev/forms', 'Icon'],
  ['forms-pick', '/dev/chores?page=item', 'Reminders'],
  ['goal-what', '/dev/goals?form=items', 'What counts'],
  ['goal-page', '/dev/goals?form=repeating'],
  // [NFR-13][D-168] WP-136's Rewards, Goals and Penalties, next to its mockup: Rewards, To give's ⋯,
  // Bonus points, a bonus's ⋯, Add a bonus, a child's Points and Change points, the register, its
  // Filters and Change points from it, Goals, a missed day, Goals' History, a member's Penalties,
  // Record paid, Give a penalty, Take back, Settings' Penalties, Add a reason, a reason's ⋯, a rule.
  ['r-list', '/dev/rewards'],
  ['r-give', '/dev/rewards', 'More for Ice cream trip'],
  ['r-bonus', '/dev/rewards?bonus=on'],
  ['r-bonusmore', '/dev/rewards?bonus=on', 'More for 20 points'],
  ['r-addbonus', '/dev/rewards?add=bonus'],
  ['p-points', '/dev/rewards?who=maya'],
  ['p-change', '/dev/rewards?who=maya&sheet=change'],
  ['p-register', '/dev/rewards/points'],
  ['p-filters', '/dev/rewards/points?type=adjustment,spend&from=2026-10-01'],
  ['p-who', '/dev/rewards/points', 'Change points'],
  ['g-list', '/dev/goals'],
  ['g-day', '/dev/goals?day=1'],
  ['g-history', '/dev/goals', 'History'],
  ['m-page', '/dev/members?page=member&penalties=none'],
  ['m-penalties', '/dev/members?page=member&penalties=1'],
  ['m-paid', '/dev/members?page=member&penalties=1', 'Record paid for Left bike'],
  ['m-give', '/dev/members?page=member&penalties=1', 'Give Maya a penalty'],
  ['m-takeback', '/dev/members?page=member&penalties=1', 'More for Rude to a sibling'],
  ['s-penalties', '/dev/settings/penalties'],
  ['s-reason', '/dev/settings/penalties?add=reason'],
  ['s-reasonmore', '/dev/settings/penalties', 'More for Screen time'],
  ['s-rule', '/dev/settings/penalties/rule'],
  ['s-stop', '/dev/settings/penalties/rule', 'Stop now'],
  // [MEAL-27][MEAL-28] WP-112's Groceries on Home and the preferred store, as its mockup draws them
  // (D-142): Home busy, typing something had before, something new, something on the list already,
  // after Add, and with nothing on the list; New items go to; Groceries' add field with the
  // preferred store picked.
  ['home', '/dev/home'],
  ['home-typing', '/dev/home?typed=2%20lb%20ground%20beef'],
  ['home-preferred', '/dev/home?typed=olive%20oil'],
  ['home-merge', '/dev/home?typed=1%20onion'],
  ['home-added', '/dev/home?groceries=added'],
  ['home-empty', '/dev/home?groceries=empty'],
  ['groceries-stores', '/dev/groceries?preferred=Costco&open=places'],
  ['groceries-preferred', '/dev/groceries?preferred=Costco&typed=olive%20oil'],
  // [NFR-18] WP-95's Rewards, Members and a member's page folded, as the fold audit draws them; then
  // opened as a save leaves them: Bonus points with Archived bonuses, the shop's Archived, Points.
  ['rewards-open', '/dev/rewards?bonus=archive&archived=1'],
  ['member', '/dev/members?page=member'],
  ['member-points', '/dev/members?page=member&adjusted=5'],
  // [RWD-21] WP-114's goal Some items, as its mockup's four scenes draw them (D-146): a new goal for
  // Leo, a done and an archived item kept, changed to Maya, and a goal ending Oct 29.
  ['goal-items-new', '/dev/goals?form=items-new'],
  ['goal-items', '/dev/goals?form=items'],
  ['goal-items-maya', '/dev/goals?form=items-maya'],
  ['goal-items-dates', '/dev/goals?form=items-dates'],
  // [PTS-08] WP-115's points register, as its mockup's scenes draw it (D-147): everyone, one bonus's
  // payouts, Maya's By hand and Spent in October; and Rewards with its Points card and payouts.
  ['points-register', '/dev/rewards/points'],
  ['points-register-bonus', '/dev/rewards/points?rule=f3000000-0000-4000-8000-000000000001'],
  [
    'points-register-filters',
    '/dev/rewards/points?who=f1000000-0000-4000-8000-000000000001&type=adjustment,spend&from=2026-10-01&to=2026-10-31',
  ],
  ['rewards-bonus-open', '/dev/rewards?bonus=archive'],
  // [MEAL-29] WP-116's grocery brands, as its mockup draws them (D-148): the list with brands, typing
  // a brand, last time's brand, a new brand, an item's ⋯ and Brand…, Select's Brand…, Brands and a
  // merge; Home last time's brand, typing a brand, and after Add.
  ['brands-list', '/dev/groceries'],
  ['brands-typing', '/dev/groceries?typed=milk&brand=kirk'],
  ['brands-prefill', '/dev/groceries?typed=coffee'],
  ['brands-new', '/dev/groceries?typed=sparkling%20water&brand=La%20Croix'],
  ['brands-menu', '/dev/groceries?menu=Milk'],
  ['brands-brandof', '/dev/groceries?brandOf=Milk'],
  ['brands-select', '/dev/groceries?select=1&sel=Apples,Bananas&panel=brand'],
  ['brands-places', '/dev/groceries?open=places'],
  ['brands-merge', '/dev/groceries?merge=Kirkland%20Signature'],
  ['brands-home-prefill', '/dev/home?typed=coffee'],
  ['brands-home-typing', '/dev/home?typed=yogurt&brand=fair'],
  ['brands-home-added', '/dev/home?groceries=added-brand'],
  // [MEAL-22][MEAL-30] WP-107: Groceries with Asked for and each child's OK, Got recently with a
  // board's tick, and Home's Needs you line.
  ['asks-groceries', '/dev/groceries'],
  ['asks-got', '/dev/groceries?open=got'],
  ['asks-home', '/dev/home?asks=1'],
  // [MEAL-21] WP-106's staples: Running low?, after Add, Staples open, nothing due, Home's line.
  ['staples-low', '/dev/groceries'],
  ['staples-added', '/dev/groceries?staple=added'],
  ['staples-list', '/dev/groceries?open=staples'],
  ['staples-none', '/dev/groceries?state=empty'],
  ['staples-home', '/dev/home'],
  // [NFR-17] WP-129's Home quick actions, as its mockup draws them: Home with every tile, Give a
  // penalty's sheet, Add a meal's choice and School today's sheet.
  ['quick-home', '/dev/home?penalties=1'],
  ['quick-penalty', '/dev/home?penalties=1&open=penalty'],
  ['quick-meal', '/dev/home?penalties=1&open=meal'],
  ['quick-school', '/dev/home?penalties=1&open=school'],
  // [PTS-09] WP-120's penalties, as its mockup draws them: Home's Give a penalty, Maya's Penalties
  // (and with Give a penalty open), Settings' Penalties, and the register's Penalty type.
  ['penalty-home', '/dev/home?penalties=1&open=penalty'],
  ['penalty-member', '/dev/members?page=member&penalties=1'],
  ['penalty-member-give', '/dev/members?page=member&penalties=give'],
  ['penalty-settings', '/dev/settings/penalties'],
  ['penalty-register', '/dev/rewards/points?penalties=1&type=penalty'],
  // [PTS-10] WP-121's penalty rules: Settings' Penalty rules (penalty-settings above), the rule form,
  // and a rule's misses on Maya's page (penalty-member above) and in the register (penalty-register).
  ['penalty-rule', '/dev/settings/penalties/rule'],
  // Remove offered while a rule has added nothing, and a stopped rule (the owner, 21 November).
  ['penalty-rule-remove', '/dev/settings/penalties/rule?rule=bed'],
  ['penalty-rule-stopped', '/dev/settings/penalties/rule?state=stopped'],
  // [PTS-11] WP-122: the rule form's Paid back by (penalty-rule, paying back; penalty-rule-remove,
  // paused), Settings' payback lines (penalty-settings), Maya's payback line and a won week in her
  // history, and the register's Penalty payback type.
  ['penalty-member-payback', '/dev/members?page=member&penalties=payback'],
  ['penalty-register-payback', '/dev/rewards/points?penalties=1&type=penalty_payback'],
];
/**
 * [name, query, person, whole, then] per board screen: with no person, the board's Home as it opens
 * (WP-139), after a tap on `then` if given (the count that opens what waits); Maya's goal cards; with `whole`, a screen of
 * the rail drawn as the board shows it (WP-104's Groceries), after a tap on `then` if given (WP-105).
 * [MEAL-22] `then` may be a list of taps (WP-107): the first on the screen, the rest in the dialog it
 * opens (a single letter is a key of the board's keyboard); the picture waits for the dialog, or for
 * the bar when the last tap closed it.
 */
export const BOARD = [
  // [NFR-13][D-172] WP-139: the board's Home and rail on the redesign, as its mockup's frames: as the
  // board opens; a crowded moment (old data, two things waiting, Maya owing, five asks, more all-day
  // events) and what waits, opened; the month, 7 and 3 days; Larger, Largest and Smaller text; a
  // family of seven; and a new family. No person: the board's own Home, as the screen shows it.
  ['board-home', '?groceries=1'],
  ['board-home-busy', '?groceries=full&penalties=1&allday=1&stale=1&jobs=1&home=waiting'],
  [
    'board-home-waiting',
    '?groceries=full&penalties=1&allday=1&stale=1&jobs=1&home=waiting',
    null,
    'whole',
    '2 waiting for a parent',
  ],
  ['board-home-month', '?groceries=1&span=month'],
  ['board-home-7', '?groceries=1&span=7'],
  ['board-home-3', '?groceries=1&span=3'],
  ['board-home-larger', '?groceries=1&text=larger'],
  ['board-home-largest', '?groceries=1&text=largest'],
  ['board-home-smaller', '?groceries=1&text=smaller'],
  ['board-home-family', '?groceries=1&family=big'],
  ['board-home-new', '?groceries=1&home=new'],
  // [BRD-09][D-173] WP-145: Home on days shaped like a real family's, which the full demo day hid: a
  // quiet one, at every text size and with meals; a packed one, at 5 and 7 days and larger text; only
  // one of the two cards; and the days of a to-do overdue from three, opened.
  ['board-day-quiet', '?groceries=1&day=quiet'],
  ['board-day-meals', '?groceries=1&day=quiet&meals=1'],
  ['board-day-smaller', '?groceries=1&day=quiet&text=smaller'],
  ['board-day-larger', '?groceries=1&day=quiet&text=larger'],
  ['board-day-largest', '?groceries=1&day=quiet&text=largest'],
  ['board-day-packed', '?groceries=1&day=packed&meals=1'],
  ['board-day-packed-7', '?groceries=1&day=packed&meals=1&span=7'],
  ['board-day-packed-larger', '?groceries=1&day=packed&meals=1&text=larger'],
  ['board-day-nogoals', '?groceries=1&day=nogoals'],
  ['board-day-nocoming', '?groceries=1&day=nocoming'],
  ['board-day-overdue', '?groceries=1&day=quiet', null, 'whole', 'Choose which day'],
  // [NFR-13][D-174] WP-140: the Calendar, Chores and a person's screen, on the mockup's made-up states:
  // empty, ordinary and crowded, Smaller and larger text, and what they open.
  ['board-week', '?groceries=1', 'Calendar', 'whole'],
  ['board-week-long', '?groceries=1&cal=long', 'Calendar', 'whole'],
  ['board-week-packed', '?groceries=1&day=packed&meals=1', 'Calendar', 'whole'],
  ['board-week-none', '?groceries=1&cal=none', 'Calendar', 'whole'],
  ['board-week-smaller', '?groceries=1&cal=long&text=smaller', 'Calendar', 'whole'],
  ['board-week-larger', '?groceries=1&cal=long&text=larger', 'Calendar', 'whole'],
  ['board-one-day', '?groceries=1', 'Calendar', 'whole', /^Day$/],
  ['board-one-day-long', '?groceries=1&cal=long', 'Calendar', 'whole', /^Day$/],
  ['board-month', '?groceries=1&busy=1', 'Calendar', 'whole', /^Month$/],
  ['board-month-long', '?groceries=1&cal=long', 'Calendar', 'whole', /^Month$/],
  ['board-month-largest', '?groceries=1&cal=long&text=largest', 'Calendar', 'whole', /^Month$/],
  ['board-event', '?groceries=1&cal=long', 'Calendar', 'whole', 'Parent-teacher'],
  ['board-chores', '?groceries=1', 'Chores', 'whole'],
  ['board-chores-1', '?groceries=1&people=1', 'Chores', 'whole'],
  ['board-chores-3', '?groceries=1&day=quiet&penalties=1', 'Chores', 'whole'],
  ['board-chores-7', '?groceries=1&family=big&chores=long&goals=many', 'Chores', 'whole'],
  ['board-chores-long', '?groceries=1&chores=long&goals=many', 'Chores', 'whole'],
  ['board-chores-none', '?groceries=1&chores=none&goals=none', 'Chores', 'whole'],
  ['board-chores-larger', '?groceries=1&text=larger', 'Chores', 'whole'],
  ['board-chores-days', '?groceries=1&day=quiet', 'Chores', 'whole', 'Choose which day'],
  ['board-chores-who', '?groceries=1', 'Chores', 'whole', 'Check off Feed the dog'],
  ['board-child', '?groceries=1&lunches=1', 'Leo', 'whole'],
  ['board-parent', '?groceries=1', 'Alex', 'whole'],
  [
    'board-child-full',
    '?groceries=1&penalties=payback&home=waiting&goals=many&chores=long',
    'Maya',
    'whole',
  ],
  ['board-child-bare', '?groceries=1&goals=none&shop=none&chores=none', 'Maya', 'whole'],
  ['board-child-larger', '?groceries=1&text=larger', 'Maya', 'whole'],
  ['board-shop', '?groceries=1&shop=many', 'Maya', 'whole', 'Shop'],
  ['board-wish', '?groceries=1&shop=many', 'Maya', 'whole', 'Change'],
  // [PTS-12] WP-123: Maya's whole screen, her points list with a parent's reason for points taken away.
  ['board-person', '?x=1', 'Maya', 'whole'],
  // [PTS-09] WP-120: Maya's whole screen with a points penalty and what she owes, and the rail's chip.
  ['board-penalties', '?penalties=1', 'Maya', 'whole'],
  ['board-penalties-below', '?penalties=below', 'Maya', 'whole'],
  // [PTS-11] WP-122: Maya's whole screen paying back (the Owes card's line), her goal card paying back,
  // and paused with nothing owed.
  ['board-payback', '?penalties=payback', 'Maya', 'whole'],
  ['board-payback-goal', '?penalties=payback', 'Maya'],
  ['board-paused', '?penalties=paused', 'Maya'],
  ['board-going', '?repeating=going', 'Maya'],
  ['board-missed', '?repeating=missed', 'Maya'],
  ['board-won', '?repeating=won', 'Maya'],
  ['board-steps', '?steps=going', 'Maya'],
  ['board-weighted', '?steps=weighted', 'Maya'],
  ['board-family', '?perfect=missed', 'Maya'],
  ['board-groceries', '?groceries=1', 'Groceries', 'whole'],
  // [MEAL-29] WP-116: the same board screen shows each thing's brand (board-groceries above).
  ['board-groceries-empty', '?groceries=empty', 'Groceries', 'whole'],
  // [MEAL-26] WP-105's recipe on the board: Meals, then a tap on Tacos.
  ['board-recipe', '?x=1', 'Meals', 'whole', 'Tacos: open the recipe'],
  // [MEAL-22][MEAL-30] WP-107: asking (who and what, a brand, typed, 5 waiting), a thing's sheet as an
  // adult and as a child, and the Undo bar after taking a thing off.
  ['board-ask', '?groceries=1', 'Groceries', 'whole', ['Ask for something', 'Maya']],
  [
    'board-ask-brand',
    '?groceries=1',
    'Groceries',
    'whole',
    ['Ask for something', 'Maya', 'Sourdough'],
  ],
  [
    'board-ask-type',
    '?groceries=1',
    'Groceries',
    'whole',
    ['Ask for something', 'Maya', 'Something else', 'Y', 'O', 'G'],
  ],
  ['board-ask-full', '?groceries=full', 'Groceries', 'whole', ['Ask for something', 'Maya']],
  // A long list (35 things) from the top, and its last thing reached and opened.
  ['board-groceries-long', '?groceries=long', 'Groceries', 'whole'],
  ['board-groceries-long-end', '?groceries=long', 'Groceries', 'whole', ['Trash bags']],
  ['board-sheet', '?groceries=1', 'Groceries', 'whole', ['Paper towels', 'Sam']],
  ['board-sheet-child', '?groceries=1', 'Groceries', 'whole', ['Paper towels', 'Leo']],
  [
    'board-undo',
    '?groceries=1',
    'Groceries',
    'whole',
    ['Paper towels', 'Sam', 'Take it off the list'],
  ],
];

/** A view of the board's Calendar, tapped by its whole name ("Day" is in "Today" too). */
const VIEW = /^\/\^(Month|Week|Day)\$\/$/;

const only = arg('only', '');
const wanted = (name) => !only || only.split(',').some((o) => name.startsWith(o));

async function shoot(context, url, file, person, whole = false, then = null) {
  const page = await context.newPage();
  await page.clock.setFixedTime(THURSDAY);
  await page.goto(url);
  // The page is ready once React has hydrated it (D-110) and its fonts have loaded.
  await page.locator('html[data-hydrated]').waitFor();
  // [D-128] A goal form shows its live summaries once they are worked out (WP-101).
  await page.waitForFunction(() => !document.querySelector('form[data-live="waiting"]'));
  if (person) {
    // [MEAL-22] Groceries' rail button also says how many asks wait (WP-107).
    await page
      .getByRole('list', { name: 'Family', exact: true })
      .getByRole(
        'button',
        person === 'Groceries' ? { name: /^Groceries/ } : { name: person, exact: true },
      )
      .click();
    // The rail says which screen shows (Chores and the Calendar have no heading of their name).
    await page
      .getByRole('list', { name: 'Family', exact: true })
      .locator('button[aria-pressed="true"]', { hasText: person })
      .waitFor();
    const taps = then ? [then].flat() : [];
    for (const [i, name] of taps.entries()) {
      const within = i === 0 ? page : page.getByRole('dialog');
      await within
        .getByRole('button', {
          name,
          ...(name instanceof RegExp ? {} : { exact: name.length === 1 }),
        })
        .first()
        .click();
    }
    // One of the Calendar's views opens nothing to wait for.
    if (taps.length && !VIEW.test(String(taps.at(-1)))) {
      await page.locator('[role="dialog"], dialog[open], .fw-bgroc__bar').first().waitFor();
    }
  }
  if (!person && then) {
    // [NFR-13-z][D-167] A form's row that opens a sheet (the icon, a picker, What counts; WP-135):
    // tapped by the start of its words, the first one shown, then its sheet waited for.
    // [D-168] A row a phone opens as a sheet (the register's Filters, WP-136) is part of the page
    // on a laptop, with no row to tap: the laptop's picture is the page as it stands.
    const row = page
      .getByRole('button', { name: new RegExp(`^${then}`) })
      .filter({ visible: true })
      .first();
    const inPlace = (await page.evaluate(() => innerWidth >= 900)) && (await row.count()) === 0;
    if (!inPlace) {
      await row.click();
      await page.locator('dialog[open]').first().waitFor();
    }
  }
  await page.evaluate(() => document.fonts.ready);
  // [NFR-13] A sheet the address opens (WP-134) opens a frame after hydration, then slides in: the
  // picture waits for two frames and for every animation to end.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  // Safari doesn't always list a sheet's opening transition while it starts, so each open sheet's
  // panel must also be at rest: open, with no transform and full opacity (as e2e/ui/test.ts's
  // sheetsSettled waits; a picture taken mid-spring cut the School menus sheet in WP-134's run).
  await page.waitForFunction(() => {
    const atRest = [...document.querySelectorAll('dialog[open].fw-bsheet')].every((d) => {
      if (d.getAttribute('data-state') !== 'open') return false;
      const panel = d.querySelector(':scope > .fw-bsheet__panel');
      if (!panel) return true;
      const style = getComputedStyle(panel);
      return style.transform === 'none' && style.opacity === '1';
    });
    return atRest && document.getAnimations().every((a) => a.playState !== 'running');
  });
  // A sheet, or Select's bar fixed to the screen's foot, is pictured as the screen shows it, as the
  // mockup's frames are (a whole-page picture put the bar mid-page, WP-134).
  const sheet = !person && (await page.locator('dialog[open], .fw-toolbar').count()) > 0;
  if (person && whole) {
    await page.screenshot({ path: file });
  } else if (person) {
    // The board is one screen that scrolls inside; the goal cards are its Goals section, drawn
    // whole by letting the parts around it grow.
    const goals = page.getByRole('region', { name: 'Goals' });
    await goals.evaluate(async (el) => {
      const list = el.querySelector('.fw-dash__scroll');
      for (let n = list ?? el.parentElement; n; n = n.parentElement) {
        n.style.overflow = 'visible';
        n.style.maxHeight = 'none';
        n.style.height = 'auto';
        n.style.flex = 'none';
      }
      // Its rows are clipped to those that fit (WP-140) until it is measured again.
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      if (list) list.style.clipPath = 'none';
    });
    await goals.screenshot({ path: file });
  } else {
    // A sheet is drawn at the screen's size, as it is seen; a page, whole, up to what a browser can
    // picture (32,767 px): Help, the whole guide on one page, is pictured at the screen's size (WP-137).
    const tall = await page.evaluate(() => document.documentElement.scrollHeight > 16_000);
    await page.screenshot({ path: file, fullPage: !sheet && !tall });
  }
  await page.close();
}

const browser = await engine.launch(
  executablePath && engine === chromium ? { executablePath } : {},
);
await mkdir(out, { recursive: true });
const shapes = [
  ['iphone', { ...devices['iPhone 13'], deviceScaleFactor: 2 }],
  ['laptop', { viewport: { width: 1280, height: 800 } }],
];
/**
 * Every context of the run. No service worker: the pictures are of the pages, and under one WebKit's
 * navigations can fail ("WebKit encountered an internal error", WP-113). [NFR-16-v][D-152] Next.js's
 * router prefetches answered by the run: a page closed or left with one still in flight makes
 * WebKit fail or never answer the next page load (WP-118).
 */
async function contextFor(options) {
  const context = await browser.newContext({ ...options, serviceWorkers: 'block' });
  await answerPrefetches(context);
  return context;
}
let n = 0;
for (const theme of ['day', 'evening']) {
  for (const [shape, options] of shapes) {
    const context = await contextFor(
      engine === chromium ? { ...options, isMobile: false, hasTouch: false } : options,
    );
    for (const [name, path, tap] of ADMIN.filter(([name]) => wanted(name))) {
      const url = `${base}${path}${path.includes('?') ? '&' : '?'}theme=${theme}`;
      await shoot(context, url, `${out}/${name}-${shape}-${theme}.png`, null, false, tap ?? null);
      n += 1;
    }
    await context.close();
  }
  const board = await contextFor({ viewport: { width: 1920, height: 1080 } });
  for (const [name, query, person, whole, then] of BOARD.filter(([name]) => wanted(name))) {
    const url = `${base}/dev/board${query}&theme=${theme}`;
    await shoot(board, url, `${out}/${name}-${theme}.png`, person, whole === 'whole', then);
    n += 1;
  }
  await board.close();
}
await browser.close();
console.log(`${n} screenshots in ${out} (${engine.name()})`);
