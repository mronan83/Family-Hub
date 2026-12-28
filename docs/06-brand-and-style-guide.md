# 06 — FamilyWise Brand and Style Guide

> Version 1.18 · Status: built (WP-37, WP-06, WP-11, WP-13, WP-17, WP-19, WP-30, WP-40, WP-20, WP-22, WP-23, WP-35, WP-45, WP-46, WP-47, WP-48, WP-28, WP-51, WP-52)
> v1.39: the board's Calendar, Chores and a person's screen on the redesign (§7.2, WP-140, D-174): a circle on each row, whole titles on the Calendar, and what they open in a sheet.
> v1.38: Home on real days (§7.2, WP-145, D-173): the text font on Home's rows; points under the title; faces 52 px with a green done ring; "N more"; a to-do overdue from several days as one row.
> v1.37: the board's Home and rail on the redesign (§7.2, WP-139, D-172): solid cards with one soft shadow; the date as the bar's title and the bar's lines; Today's meals under the calendar; Goals and Coming up in one card; a rail whose pages stay; titles that wrap; the now line in the text's colour.
> v1.36: the admin shell on the redesign (§7.3, WP-138, D-171): the phone's bar and the laptop's sidebar on the bar's material; the menu a sheet on a phone; group names in sentence case; Sign out as words.
> v1.35: Home and Today on the redesign (WP-133, D-165, §11): a row's done circle (open in the field edge, missed in Plum, waiting in Sun, done filled Leaf with its tick, skipped dashed, not yet due dotted), ⋯ in the tertiary grey, the day's ring in Leaf, "Waits for you" in Sun tint, Select's square boxes in Teal and its bar on the bar material; Home's tiles three across with the group's surface and shadow.
> v1.34: the redesign's foundation (WP-132, D-164, §11): text styles with size-specific tracking and leading, materials (bar, sheet, scrim) per surface, press feedback, the spring's curves, and the reduced-transparency, more-contrast and reduced-motion fallbacks, all as tokens; the grouped list, row, segmented control, switch and sheet in `packages/ui`.
> v1.33: penalties paid back through a goal (WP-122, D-158): on the board, a goal card's payback line in the reward tint (Sun tint, reward text), paused ("Nothing owed · payback paused") with a dashed edge in the soft text, and the **Owes** card's "Win a Folder home week: pays back $1" under a line, in the primary text; all at the board's 28 px. In the admin app, the rule form's state line in the primary tint (paused: dashed, soft text).
> v1.32: penalties (WP-120, D-154, D-156): on the board, a penalty in a child's points list tagged "Penalty" (a pill in the missed tint) beside its reason, negative amounts there in Plum text, the **Owes** card (its total in Plum, each penalty's reason and amount) and "Owes $3" under a person's points in the rail; in the admin app, Settings' Penalties with its on/off switch (`.fw-switch`), Give a penalty's reason chips with their amounts and the line saying what the board will show, and a child's Penalties (§7.2, §7.3). Penalties are never alarm red. A negative balance in the rail is the compact chip, "−8" (`PointsChip compact`), as "−8 to earn back" ran past the rail's edge.
> v1.31: points taken away show the parent's reason on the board, as points added do: "Left the iPad on the couch −5" (§2 Voice, WP-123, D-155, replacing v1.4's "A parent changed your points").
> v1.30: the set-up pages folded (§7.3, WP-94, D-120, D-133): a count waiting for a parent on a fold's header (the invites waiting) in Sun tint without the sign, 600 weight; a school year's **Archive** last, its button the danger button; Home's **Add a day off** an inner fold.
> v1.29: Calendars, School menus and the meal library folded (§7.3, WP-93, D-120, D-131): a calendar's colour before its name on its header; Rename set apart as a name field with its button; a menu day's **Change** a 44 px target, beside the day's date and menu; an event its title, then when; the fold's header 64 px tall, padding included, and 56 px inside another fold; on a phone a long title keeps its line and its button goes under it.
> v1.28: the goal screens' dates and the form's callouts (WP-101, D-128): a whole date "Mon, Oct 12, 2026" and a time "6:00 pm" on the goal screens, written over the real picker; the callout (a soft fill with the primary colour's bar on its left); a rule folded to its summary line with a list's chevron, items with their picture (§2, §7).
> v1.27: the admin app's form controls drawn by the app on every engine (WP-100, D-127): fields 44 px, 10 px round, filled with the background, with `--field-edge` (3:1) and the focus ring, 16 px text; radios and check boxes 20 px in Teal; segmented chips (`.fw-seg`), boxes (`.fw-box`), the app's file picker; admin buttons 12 px round in Inter 600, secondary on the card with a Teal edge, ghost as Teal words, danger in Plum.
> v1.26: a family goal every child meets (WP-82, D-126): a row per child (`.fw-goal__kids`), their avatar and name with how it stands for them and their days; a goal counting weeks won shows the counted goal's weeks as period marks (`.fw-goal__counted`).
> v1.25: a goal's steps (WP-81, D-124): chips (`.fw-steps`), the one in reach or won at in Sun with a heavier border and `aria-current`; a day missed by a late tick marked as missed (`late`, the same Plum cross, its words "missed, ticked after the time").
> v1.24: a repeating goal (WP-80, D-123): its days as marks (`DayMarks`: done a filled Leaf check, missed a Plum cross, today a Teal ring, a day off school a dash) and its periods as marks (`PeriodMarks`: won a Sun trophy, missed a Plum cross, a break a dash, the one going now a dashed Teal square); "Missed, starts again" in the missed tint with `repeat`, "Won this week!" in the Sun tint with `trophy` (§7.2, §7.3).
> v1.23: the fold, one shared component (`Fold`): a section, an inner fold or a row of a list, its warning in amber on the header open or closed; Boards folded to each board's facts (§7.3, WP-91, D-118, D-120).
> v1.22: a chore's row grows with its title and points chip; the rail's word goes under its icon when it doesn't fit beside it (§7.2, WP-71, D-100).
> v1.21: the board's calendar as a time grid: all-day lanes, the hours, now, an event's details, and the calendar's own text sizes (§3, §7.2, WP-52, D-82).
> v1.20: the admin app's one menu and Settings (§7.3, WP-51, D-81).
> v1.19: meals on the board: today's meals above Today's list, the Meals screen's week, Meals in the rail (§7.2, WP-28, D-80).
> v1.18: the board's rail, its one-row bar and a home screen that fits the screen; the calendar's view switch; the weather on one line (§7.2, WP-48, D-74).
> v1.17: the board fits its screen and has a text size (§5.1, WP-47, D-73).
> v1.16: sixteen colors for members, tags and calendars, each with a lighter Evening shade for lines and dots (§4.2); the icon set grows to 305 with Lucide's icons and our vacuum and iron, and one icon picker with groups and a search (§8, WP-46, D-70).
> v1.15: the weather beside the board's clock and Weather on the boards on Home (§7.2, §7.3, WP-45).
> v1.14: the board's home screen as a family dashboard (WP-35, D-66): the calendar panel and the month's dots, today's list with a face per person, the cards, the top bar with each person's points, tiles of one height and "More info"; the home screen's layout on Boards (§7.2, §7.3).
> v1.13: the board's Calendar (Day, Week, Month), events in their calendar's color with whose they are, and a board's calendars on Boards (§7.2, §7.3, WP-23).
> v1.12: Calendars in the admin portal: each calendar's color pill, its sync in words beside an icon, and what's coming up (§7.3, WP-22).
> v1.11: "Which one is you?" on Reminders and My tasks, a pill per adult with their avatar ("I’m Alex"), and "This is me" on a member's page (§7.3, D-61).
> v1.10: the board's shop, "Asked for" card, goals card, nudge pill, family goals and the goal celebration (§7.2, WP-20).
> v1.9: reminders in the admin app: the Reminders page and the bell on each item in My tasks (`bell`, pressed Teal-tinted "Bell on", plain "Bell off"); a reminder notification is the item's title (or "Private task") and "Due at 3:00 pm" (§7.3, WP-40).
> v1.8: the wish card and picker on a child's own screen (the goal meter labelled "Saved", "N more points to go", a sparkle and "You have enough! Ask a grown-up for it."), and the Rewards page's bonus rules with `flame` and `sparkles` (§7.2, §7.3, WP-30).
> v1.7: goals in the admin app (WP-19): a card per goal with a meter per rule; its state in a pill (Achieved in the reward colour with a trophy, Going in the primary tint, Starts later outlined), never colour alone; "Needs a look" in the missed colour with a warning icon; a file picker shrinks with a phone's column.
> v1.6: the streak flame as built: tiers at 3, 7, 14 and 30 days, a glow on reaching one; the Insights heatmap marks each day with an icon as well as a colour (§7.2, WP-17).
> v1.5: the board's offline and stale lines sit in its bar as pills; a balance not yet saved while offline is provisional: dashed plum ring and `wifi-off` (§7.2, WP-13).
> v1.4: the board's points list says what each entry was for; points a parent took away read "A parent changed your points", never the reason (D-50, § Voice).
> v1.3: every board action works by touch, mouse click and keyboard; no gesture is the only way to do anything (§ Touch).
> v1.2: the board's manual theme override is a per-board hold an admin sets in Boards (Always Day or Always Evening); the board's live status uses `wifi` and `wifi-off`.
> v1.1: Evening success is Leaf 400; display states (overdue, past its time, covered, done by, private) and admin words for each status; `.theme-day`/`.theme-evening` force a theme on part of a page; board theme times; two manifests; implementation notes match the code. The brand page `/dev/brand` renders everything from the real components.
> Companions: `01-technical-architecture.md` · `02-data-model.md` · `03-user-stories.md` · `04-requirements-traceability.md` · `05-backlog.md`
> Assets live in `brand/`. Open `brand/specimen.html` to see everything rendered. Implementation lands in WP-37.

---

## 1. Brand essence

**FamilyWise** is the calm center of a busy house: the place where a child sees what's next, gets credit for it, and a parent can trust the record.

| | |
|---|---|
| **Promise** | Everyone knows what's next, and effort gets noticed. |
| **Personality** | Warm, capable, encouraging, fair. A kind coach, not a game show and not a nag. |
| **Principles** | **1. Kid-first, parent-trusted.** The board is for a child. The admin is for adults. Same brand, two registers. **2. Honest, never shaming.** Trust and accountability are the point, so misses and reversals are stated plainly and kindly. **3. Calm by default, joyful on purpose.** Quiet surfaces; celebration is rare and earned. **4. Legible from across the room.** Large, simple, high contrast. |
| **Name** | One word, capital F and W: **FamilyWise**. Never "Family Wise", "Familywise", or "FW" in user-facing text. "Wise" refers to being smart with time and effort, not a mascot. |

**Name clearance (action for you).** I could not verify availability. A similarly named product, FamilyWize (a prescription discount card), exists in an unrelated category. For a private household app this is low risk, but run a USPTO and domain check before you register a domain or publish an app-store listing.

---

## 2. Voice and tone

**Board (to the child):** short, positive, concrete, present tense. Second person. Never sarcasm, never guilt.
**Admin (to parents):** clear, brief, neutral. Say what happened and what the next step is.

| Situation | Board | Admin |
|---|---|---|
| Chore done | "Done! +5" | "Sam checked off *Make bed* at 7:42 am." |
| Waiting for approval | "Waiting for a parent" | "3 check-offs need review." |
| Rejected | "Try again" | "You sent *Dishes* back. Sam sees it as open." |
| Missed day | "Missed" (history only) | "Missed 2 of 6 on Tue." |
| Reversal took points | "Make bed, undone −5" | "Reversed *Make bed*. −5 points." |
| Points taken away | "Left the iPad on the couch −5" (the reason the parent gave, D-155) | "Took away 5 points." The reason shows in the member's history and on the board. |
| Balance below zero | "−5 to earn back" | "Balance is −5 after a reversal." |
| Goal un-achieved | "Almost there again: 4 of 5" | "*Movie night* dropped from achieved to 80% because *Dishes* was reversed." |
| Offline | "Offline: your check-offs are saved" | "Board offline since 6:10 pm. 3 changes queued." |
| Stale data | "Updated 12 minutes ago" | "Calendar sync failed at 5:55 pm. Showing last good data." |
| Empty chores | "All done today. Nice work!" | "No chores yet. Add the first one." |

**Rules**
- No red, no exclamation on bad news, no "failed", "wrong", "lazy", "bad".
- Use "bad streak" only in parent insights. On the board it is "a rough patch" or just a plain count.
- Points are "points" in the app. Arcade-style tickets are an *icon style* for the shop, not different currency.
- Sentence case everywhere. No ALL CAPS except tiny labels in admin tables.
- Numbers: digits always ("5 chores", "120 points"). Dates: "Tue, Oct 7"; where the year matters, as on the goal screens and their fields, "Mon, Oct 12, 2026" (D-128). Times: "7:42 am".
- Contractions are fine. Emoji are not used in UI copy; icons do that job.

---

## 3. Logo

### 3.1 Construction
The mark is a rounded square (the app tile) holding a **roof line** (home and family) over a **check** (done). The check is the only warm element, so the eye lands on completion. The wordmark is **Family** in Nunito 600 followed by **Wise** in Nunito 800, which makes "Wise" the emphasis.

### 3.2 Files (`brand/logo/`)

| File | Use |
|---|---|
| `familywise-horizontal-color.svg` | Default lockup on light backgrounds (admin header, emails, docs) |
| `familywise-horizontal-reversed.svg` | On Evening (dark) backgrounds |
| `familywise-horizontal-mono-light.svg` | White on brand teal or photos |
| `familywise-horizontal-mono-dark.svg` | One-color print, fax-style, stamps |
| `familywise-stacked-*.svg` | Square spaces: login, pairing screen, splash |
| `familywise-wordmark-*.svg` | Text-only, when the mark already appears nearby |
| `familywise-mark*.svg` | App tile, avatars, favicons, small spaces |
| `familywise-glyph-on-teal.svg`, `-glyph-ink.svg` | The roof and check without the tile, for use on teal or as a watermark |
| `*.png` | 160 px and 360 px renders for slide decks and documents |

All text is outlined, so the logo renders correctly without the font installed.

### 3.3 Rules
- **Clear space:** keep a margin equal to the height of the check (about 1/4 of the tile) on all sides.
- **Minimum size:** mark 24 px; horizontal lockup 112 px wide; stacked lockup 72 px wide. Below that, use the mark alone.
- **Backgrounds:** color lockup on Paper, white, or light tints only. Reversed lockup on Evening or ink. Mono-light on brand teal.
- **Don't:** recolor outside the files provided, stretch, rotate, add shadows or gradients, outline, place on busy photos, replace the check with another symbol, or set the name in another typeface.

---

## 4. Color

Defined once in `brand/familywise-tokens.css`. Use the **role** tokens (`--primary`, `--text`, `--surface`) in components, never raw hex.

### 4.1 Palette

| Name | Hex | Role | Contrast |
|---|---|---|---|
| **Teal 600** | `#0F766E` | Primary actions, brand | White on it **5.47:1** |
| Teal 700 | `#115E59` | Primary text on light | On Paper **7.10:1** |
| Teal 300 | `#5EEAD4` | Primary in Evening theme | On Evening bg **11.30:1** |
| Teal 100 | `#CCFBF1` | Primary tint (done, selected) | Teal 700 on it **6.73:1** |
| **Sun 400** | `#FBBF24` | Points, rewards, celebration | Ink on it **8.79:1** |
| Sun 800 | `#92400E` | Reward text on tint | On Sun 100 **6.37:1** |
| Sun 100 | `#FEF3C7` | Reward tint, "waiting" | |
| Leaf 600 | `#15803D` | Success (admin) | White on it **5.02:1** |
| Leaf 400 | `#4ADE80` | Success in the Evening theme | On Evening surface **8.33:1** |
| **Plum 600** | `#7E4F8F` | Missed, reversed: calm, never alarm red | White on it **6.17:1** |
| Plum 700 / 100 | `#5B3A68` / `#F1E8F5` | Missed text / tint | **7.82:1** |
| Sky 600 | `#0369A1` | Info, "try again", focus ring | White on it **5.93:1** |
| **Paper** | `#FAF7F2` | App background | Ink on it **13.74:1** |
| Surface | `#FFFFFF` | Cards | Ink on it **14.68:1** |
| **Ink** | `#1F2937` | Text | |
| Ink soft | `#4B5563` | Secondary text | On Paper **7.07:1** |
| Line | `#E7E1D6` | Borders and dividers | |

**Evening theme** (board switches automatically by time of day and ambient setting; admin follows the OS): background `#14201F`, surface `#1D2C2B`, text `#F3EFE8` (14.59:1), soft text `#B7C2BE` (9.13:1), primary `#5EEAD4`, reward `#FCD34D` (10.06:1 on surface), success `#4ADE80` (8.33:1 on surface; Leaf 600 was only 2.89:1). All pairs verified at AA or better, by a unit test over every role pair the components use and by axe in CI.

**When the theme changes.** The board is Day from 06:30 to 19:00 household-local time and Evening otherwise, unless an admin holds that board on Day or Evening (Boards in the admin app); the admin app follows the device's dark mode. The theme is `data-theme` on `<html>`; `.theme-day` and `.theme-evening` force one theme on part of a page (the boot splash is always Evening).

### 4.2 Usage
- **Ratio:** about 80% Paper/Surface and Ink, 15% Teal, 5% Sun. Sun is a reward signal; if everything is gold, nothing is.
- **Never use red** for a child-visible state. A miss is Plum, a warning is Sun, an error in admin forms is Plum with an icon and text.
- **Never rely on color alone.** Every state pairs color with an icon and a label (see 7.1).
- **Family member colors** (`--member-1..16`, all ≥ 4.92:1 with white) are assigned per person, and also color tags and calendars. Always pair with the member's avatar or initial, or a name; never color-code alone. Sixteen (D-70), each named for the pickers and screen readers:

| Token | Name | Day (fill and line) | Evening line | | Token | Name | Day (fill and line) | Evening line |
|---|---|---|---|---|---|---|---|---|
| `member-1` | Blue | `#0369A1` | `#38BDF8` | | `member-9` | Lime | `#4D7C0F` | `#A3E635` |
| `member-2` | Rose | `#BE3A5B` | `#FB7194` | | `member-10` | Cyan | `#0E7490` | `#22D3EE` |
| `member-3` | Orange | `#C2410C` | `#FB923C` | | `member-11` | Navy | `#1E40AF` | `#7DA2F8` |
| `member-4` | Violet | `#6D5BD0` | `#A79BF5` | | `member-12` | Indigo | `#4338CA` | `#A5B4FC` |
| `member-5` | Green | `#2F6B3A` | `#6CC17A` | | `member-13` | Purple | `#7E22CE` | `#C084FC` |
| `member-6` | Teal | `#0F766E` | `#2DD4BF` | | `member-14` | Magenta | `#A21CAF` | `#E879F9` |
| `member-7` | Red | `#B91C1C` | `#F87171` | | `member-15` | Brown | `#8B4513` | `#D9A066` |
| `member-8` | Gold | `#A16207` | `#FACC15` | | `member-16` | Slate | `#475569` | `#A3B1C6` |

- **Fill or line.** A color behind white initials (an avatar) uses `--member-N` in both themes. A color drawn as a line or dot (an event's edge, a calendar's dot, a tag's or calendar's swatch) uses `--member-N-line`: the same color by day, the lighter shade in the Evening theme, where the color itself is under 3:1 on the dark surface. Every line shade is at least 5.25:1 on the Evening surface; a unit test and the UI suite check both themes. Red is a member color only: it never marks a state.
- **Burn-in:** the board avoids large static bright fills. Use tints for large areas; reserve saturated teal and sun for small controls and chips.

---

## 5. Typography

| Role | Family | Weights | Where |
|---|---|---|---|
| Display and UI | **Nunito** | 600, 700, 800 | Board everything; admin headings and buttons |
| Body | **Inter** | 400, 500, 600, 700 | Admin body, tables, forms |

Both are open source (SIL OFL), **self-hosted** in `brand/fonts/` and loaded by `brand/fonts.css` so the kiosk works offline. Precache them in the service worker. Do not use Google Fonts at runtime.

### 5.1 Type scales (logical px)

| Token | Board (1920×1080 @ DPR 2) | Admin (phone/laptop) | Weight |
|---|---|---|---|
| `--t-hero` | 96 | 40 | Nunito 800 |
| `--t-title` | 56 | 28 | Nunito 800 |
| `--t-heading` | 40 | 20 | Nunito 700 |
| `--t-body` | **32** | 16 | Nunito 600 / Inter 400 |
| `--t-small` | 28 (minimum) | 14 | Nunito 600 / Inter 500 |

Why the board is large: one logical pixel is about 0.37 mm on the 32" 4K panel, so 32 px gives a cap height near 8 mm, comfortable at 2 m. **No child-facing text below 28 px**, except in the calendar's time grid (WP-52, D-82), read up close as on a phone: its event titles are 24 px (22 px in seven days), their times, the hours and "+N" 20 px, and an event's block at least 30 px tall. **Any screen (WP-47, D-73).** These sizes are on the 1920×1080 canvas; the board zooms the canvas to its screen (×2 on a 4K panel at device scale 1, about ×0.77 in a 13" laptop's browser) and by its **Text size**: Smaller ×0.85, Standard, Larger ×1.15, Largest ×1.3. A screen shows more room, never smaller words; under 1800 canvas px the dashboard puts the list under the calendar. Line height 1.25 for headings, 1.4 for body. Numbers in points chips use Nunito 800 with tabular figures.

---

## 6. Layout, shape, motion

**Grid and spacing.** 8 px base unit (`--s-1..12`). Board safe margin 48 px; no essential control within 24 px of the screen edge. Admin uses a 4-column phone, 12-column desktop grid, max content width 1180 px.

**Shape.** Cards `--r-lg` 24 px, controls `--r-md` 16 px, chips and primary buttons `--r-pill`. Borders 2 px on the board, 1 px in admin. In admin, as the approved mockups draw them (D-127): fields 10 px round, filled with the background, edged with `--field-edge` (3:1 on the card and the fill), 44 px tall with 16 px text (so an iPhone doesn't zoom in); radios and check boxes 20 px, Teal when chosen; segmented chips and buttons 12 px round, buttons in Inter 600; a group of fields in a 12 px box with its title in bold. Every control is drawn by the app (`appearance: none`), never by the browser. Shadows are soft and used only to separate layers (`--shadow-1`, `--shadow-2`).

**Touch (board).** Minimum target 56 logical px (about 21 mm); primary actions 96 px tall. 16 px minimum gap between targets. Debounce taps; destructive actions need a confirm step. No hover-only behavior anywhere on the board. Every action is a real button: it works by touch, mouse click and keyboard (Enter or Space) alike, and no gesture (long-press, swipe, pinch) is the only way to do anything. Those gestures are blocked on the kiosk (US-203); the Pi hides the cursor.

**Motion.** Fast and small: 120 ms feedback, 220 ms transitions, 1.4 s celebrations. Animate `transform` and `opacity` only (the 4K Pi budget from SPIKE-03). Honor `prefers-reduced-motion` and the in-app setting: replace motion with a static state change plus a sound or icon swap. A celebration never blocks input and never plays more than once per achievement.

**Celebration ladder**
1. *Chore done:* check pops, tile tint fades in, points count up (about 600 ms).
2. *Streak milestone:* flame glows, short confetti burst in Sun and Teal (about 1.4 s).
3. *Goal achieved:* full-screen moment, once per achievement, dismissible by touch.
4. *Reward approved:* the prize card flips to a "Yours!" state.

---

## 7. Components

### 7.1 Chore tile states (icon + label + color; all seven statuses)

| Status | Icon | Board label | Style |
|---|---|---|---|
| `scheduled` | `circle` | To do | Surface, line border |
| `completed` | `check-circle` | Done! | Teal tint, teal border |
| `pending_approval` | `clock` | Waiting for a parent | Sun tint, sun border |
| `approved` | `shield-check` | Approved | Teal tint, teal border |
| `rejected` | `retry` | Try again | Surface, sky border |
| `skipped` | `moon` | Skipped today | Dashed border, no fill |
| `missed` | `minus-circle` | Missed | Plum tint, plum border |

`missed` appears only on past days (history, calendar, insights), never on today's list.

Admin views use plain words for the same statuses: Open, Done, Needs review, Approved, Sent back, Skipped, Missed.

**Display states** are views of a status, not stored statuses (D-30, D-31):

| Display state | When | Icon | Label | Style |
|---|---|---|---|---|
| Overdue | A task still open after its due date | `hourglass` | Overdue | Surface, sun border, sun text |
| Past its time | Today's item still open after its due time | `hourglass` | Past its time | Surface, sun border, sun text |
| Covered | A shared item done by another assignee | `check` | Covered · by Maya | Surface, soft text |
| Done by | Who did a shared item | the status icon | Done! · by Maya | The status style |
| Private | Admin views only, never on the board | `lock` | Private | Outline pill |

### 7.2 Other board components
- **Points chip:** Sun pill with `star`, Nunito 800, minimum height 56. Negative balance: Plum pill, "−5 to earn back". Provisional (offline, counting check-offs not yet saved): a dashed Plum ring and a small `wifi-off`, "Not saved yet" for screen readers.
- **Streak flame:** `flame` plus count; one flame size per milestone tier, no animation unless a milestone was just reached. As built: Sun text beside the name, flame 36 px below 3 days, then 40, 48, 52 and 56 px at 3, 7, 14 and 30; the glow is a 1.4 s scale of the flame (none with reduced motion). In admin Insights a day is Teal with `check` (good), Plum with `close` (bad), Sun with `hourglass` (waiting) or dotted (nothing counted).
- **Goal meter:** 28 px tall pill, teal-to-sun fill, percentage label always visible, never color-only.
- **Wish card (WP-30):** in the side column of a child's own screen, under Points: "Saving for", the reward's icon and title (Nunito 800, heading size), the goal meter labelled "Saved" ("42 of 100 · 42%"), then "58 more points to go." in soft text, or with enough a `sparkles` and "You have enough!" in Teal text (with "Ask for it" since WP-20). "Choose a wish" (primary, `gift`) or "Change" (secondary, `edit`), 56 px; while offline the button is disabled and a line says choosing needs the internet. The picker is the who-did-it dialog's sibling: the shop's rewards as 56 px option cards two to a row (icon, title, cost chip; the pinned one Teal-tinted with `check-circle`), "No wish" (`minus-circle`) when one is pinned, and Cancel; Escape cancels.
- **Shop card:** 280 px wide, image on tint, title, cost chip with `ticket`, one "Ask" button. Unaffordable items stay visible with "Need 40 more". As built (WP-20): the shop is a dialog ("Maya’s shop", what she can spend as a points chip and "to spend"); cards at least 420 px wide, the photo or icon at 96 px, the title in Nunito 800, the cost chip and "3 left". What can be asked for is outlined in Teal with a secondary "Ask for this" (`gift`); asking again sits in the card on a Teal tint ("Ask for Movie night for 100 points?", primary "Yes, ask" with `check`, ghost "Not now"). Otherwise one soft line says why: "23 more points to go", "All gone for now", "Asked for this week. Try next week!", "Asking needs the internet".
- **Asked for (WP-20):** a side card under Points: each request's icon, title and cost chip, then its state in words, never colour alone: "Waiting for a grown-up" (soft) with a ghost "Call off", "Yes! It’s coming" and "You got it!" (Teal, `sparkles`), "Not this time" and "Called off" (soft). The Points card adds "2 to spend · 25 waiting for a grown-up" while something waits, and a secondary "Shop" (`gift`) beside its heading. With enough for the wish, the wish card says "You have enough!" and offers "Ask for it" (primary, `gift`); once asked, "Asked: Waiting for a grown-up" in Teal.
- **Goals card (WP-20):** "Goals", the child's goals then the family's (an outline "Family" pill): icon or photo and title, "All of these:" or "Any one of these:" when there are several rules, a goal meter per rule ("Things done", "Days with everything done", "Good days in a row", "Points earned"), a streak's "2 in a row now, best 3", and "Ends Tuesday" in soft text. Reached: a Sun-tint line with `trophy`, "Reached! A grown-up will sort out the reward." A **nudge** is a Sun-tint pill with `target` under the day's progress ("One more thing to do for Bike ride!"); everyone's view shows a child's own in their column, and **Family goals** sits under the columns in a card of its own.
- **Goal celebration (WP-20):** full screen over a dimmed board: the goal's photo or icon at 160 px in Sun, "Leo reached Bike ride!" at title size, "Well done! A grown-up will sort out the reward.", and a primary "Yay!" (`sparkles`, 96 px tall) that has the focus. Sun and Teal sparks fly out from the middle and the card pops (transform and opacity only, 1.6 s); with reduced motion there are no sparks and no pop. It closes on "Yay!" or after 10 seconds, and comes once per achievement.
- **A repeating goal (WP-80, D-123):** on a child's screen, under the goal's head, "Every day it's due this week" in soft text, then a mark per day of the week (56 px circles: done filled Leaf with a white `check`; missed Plum tint with a Plum `close`; today a 3 px Teal ring; to come a dashed line; a day off school a line circle with `minus`; the weekend with nothing due not shown), each with its short day under it, the state in its label, never colour alone. Going: the goal meter labelled "Days · 10 points" ("3 of 4"), and "Today makes it! No school Friday." in soft text. Lost: a missed-tint line with `repeat`, "Missed, starts again Monday, Oct 19", and no meter. Won: a Sun-tint line with `trophy`, "Won this week! 10 points.", and "Next week starts Monday, Oct 19.". Under it, "Won 3 of the last 4 weeks" and a row of 44 px marks for the last five weeks (won Sun with a `trophy`, missed Plum, a break a line with `minus`, this week a dashed Teal square). A won week is celebrated once: "Maya won this week of Homework home!".
- **Calendar (WP-23):** "Calendar" with `calendar` (64 px) after the people. A pill of three views, each icon and word (`view-day` Day, `view-week` Week, `view-month` Month, 96 px tall, the chosen one in Teal tint); round 96 px arrows (`chevron-left`, `chevron-right`) around the title at title size ("Tuesday, October 20", "Oct 18 – 24", "October 2026"), and "Today" (dashed while showing today). Each event on a surface card with a 10 px bar in its calendar's color (14 px in Day), the time in soft text at 28 px ("5:00 pm", "All day", "Until 1:00 am") then the title, and the avatar of whose calendar it is. Week: seven columns, today's in Teal tint with a Teal border. Month: whole weeks; each day a button with its number, three titles with a color bar, then "+N more" in soft text; days of other months dashed. A calendar behind: a Sun-tint pill with `hourglass`, "School hasn’t updated since Sat, Oct 10 at 12:34 pm. Showing its last good events." Offline beyond the board's dates: `wifi-off`, "Showing what this board has for these dates." A person's side column lists today's events under "Today".
- **Family dashboard (WP-35, D-66):** the home screen. The bar (household, date, clock, health lines) and the top bar (Home with `home`; each person's avatar, name and points chip; Chores with `list-check`; Calendar) stay pinned while the rest scrolls. Below, panels on Surface with a line border and 24 px radius, each headed at heading size with a Teal icon and a soft note on the right. **Calendar** (left, everything but 680 px): 3, 5 or 7 day columns, today Teal-tinted, each day's head a 56 px button ("Tue 13", "Today"), events as in the Week view (at 7 days, titles at small size with tighter padding, about 140 px a day; a word longer than its day breaks inside its event, never past it); or the **month**: a 7-column grid of 104 px day buttons, the date at body size, a row of 18 px dots in each calendar's color (four at most), today Teal-outlined, days outside the month soft. **Today's list** (right, 680 px): parts of the day as in §7.1's columns; a row per item 104 px tall: its icon (48), the title on one line (Nunito 700, body size, cut with an ellipsis), the points chip under it, then a face per person: their 56 px avatar in a 72 px button with a 4 px ring (Sun: past its time or overdue; Teal with a `check` badge: done; dashed Sun with `hourglass`: waiting for a parent; dashed line: done by someone else, or skipped); "Anyone" is a dashed `family` circle. A row whose items are all done reads its title soft and struck through. **Cards** under the calendar, two to a row: Goals (each goal compact, with whose it is), Waiting for a parent (faces, what, a points chip), Coming up (a 8 px stripe in the calendar's color, the date, the title, whose, "In 4 days"). **Tiles are one height** in any list (168 px on a person's screen, 212 px in Chores; the title two lines at most). **More info** is a 56 px round button with `info` on a row or tile; it opens a dialog with the icon and title, the description at body size, When, Points and Who (each face and how it stands), and Close.
- **One screen, with a rail (WP-48, D-74):** the rail is 216 px of Surface down the left with a line on its right: Home (`home`), each person (their 56 px avatar, name at small size, points chip under it), and at its foot Chores and Calendar (icon beside the word, 8 px apart, inside 4 px at the sides; the word under the icon when it doesn't fit beside it, never cut); each a 96 px button with a 24 px radius, the one showing Teal-tinted. The bar is one row: the household (Nunito 800, 48 px) over the date and the board's name in Text-soft, then the weather, the clock (80 px) and Live. The home screen fills the rest: the calendar and today's list (560 px) full height, the cards in one row under the calendar, 300 px tall; anything longer scrolls inside its card. The calendar card's view switch is a pill of four 56 px buttons (Month, 7 days, 5 days, 3 days) at small size, the one showing filled Teal. A goal, a request or an event on a card is one button over the whole row (a focus ring on its edge). Text stays at 28 px or more.
- **The calendar as a time grid (WP-52, D-82):** all-day events in lanes across the top of the days, under a 2 px line: each a 40 px bar with a 6 px edge in its calendar's color over a 16% tint of it on Surface, the title at 24 px Inter 600 on one line, cut with "…"; an event over several days one bar across them. A day's head is its weekday (20 px, Text-soft) and date (Nunito 800, body size), today's date white in a 48 px Teal circle; "+2" in a Background pill when lanes run out. "All day" and the hours ("9 am", "2 pm") in Text-soft at 20 px, right-aligned beside the days. Timed events as the bars, at least 30 px tall: on the home screen in rows an hour each (42 px at least), the start before the title at 20 px Text-soft ("9:30 Dentist"), a skipped stretch a 12 px Background band; on Week and Day in columns with a line each hour, the title then its time ("9:30 – 10:15") when there's room, two at once side by side with a 2 px Surface gap. Today's column a 55% Teal-tint wash. Now: a 3 px line in `--member-7-line` across today with a 15 px dot at its start, and its time ("4:20") white in a pill of the same color in place of the nearest hour. Earlier today's events: Background with their edge half-tinted, the title in Text-soft. An event's details: the sheet of §7.2's "More info", its title beside a 20 × 56 px swatch of its color, then **When**, **Where**, **Calendar**, **Whose** (an avatar, or `family` and "Everyone") each with its icon (`clock`, `map-pin`, `calendar`, `person`) at body size, and **Close**.
- **Weather (WP-45, D-69):** beside the clock in the bar: the sky's icon in Teal at 64 px (`sun` by day or `moon` at night when clear; `cloud-sun` or `cloud-moon` when partly cloudy; `cloudy`, `cloud-fog`, `cloud-drizzle`, `rain` for rain and showers, `cloud-snow`, and `cloud-lightning` for storms, the Lucide ones since WP-46), the temperature now in whole degrees at title size (Nunito 800), and three lines in Text-soft at small size: the sky's word ("Partly cloudy", "Snow"), "High 61°", and the licence's credit "Weather by Open-Meteo.com". The three lines (line-height 1.1) are no taller than the clock, so the bar is the same with weather or without (since WP-48 one line, "Partly cloudy · High 61°", at 56 px for the icon; the credit is in Help and on Home); with no reading nothing shows in its place. On Home, **Weather on the boards** has the place search (a search field and **Find**, then **Use this** on each match), the last read in a muted line or a notice when it failed, °F or °C as a picker, and the credit link.
- **Meals (WP-28, D-80):** **Today's meals** heads Today's list's column with `utensils` at heading size, a line under it: a row a meal of the day, its name in soft small text, then each thing planned with its icon in Teal (the library meal's, else `breakfast`, `snack`, `lunch` or `dinner`) and a face when it is one person's; dinner in Nunito 800 at body size in Teal text. A child's lunch: their face, a pill (**Buys** in Teal tint, **Brings** on the page's ground) and the menu or what they bring; **No menu yet** in soft text. **Meals** in the rail (`utensils`) opens **Meals this week**: a table of 7 day columns after a 150 px column of meal names, each cell a Background tile with a line, today's head in Teal with "Today" and today's cells in Teal tint with a 2 px Teal border; an empty cell "–", a day without school lunch its reason in soft text. All text 28 px or more.
- **Home and the rail on the redesign (WP-139, D-172),** where it replaces the four entries above (the dashboard, one screen with a rail, the time grid's "…" and now line, the weather's one line, and where Today's meals sits). **Surfaces:** each part of Home is Surface with the group's soft shadow, a 28 px radius and no border (none in Evening, where the shadow is none); no blur anywhere. **The bar:** the date in the large title style (Nunito 800, 56 px), under it the household, the board's name and the connection in Text-soft at small size; then the bar's lines; the weather (icon 56 px, the temperature at title size, the sky over the high at small size); the clock at 96 px with am or pm at 40 px. **A line:** a 52 px pill on Surface with the soft shadow, Text-soft at small size, its card's icon (`target`, `bell`, `sparkles`); the count of what waits is a 56 px button on the Sun tint in the reward's text colour, bold, with `chevron-right`. One line sits in the bar; more than one take a row under it, starting at the left. **The rail** is 232 px on the page's colour behind a hairline: each entry Surface with the soft shadow and a 20 px radius, Home 72 px and the pages 60 px with a 36 px icon beside the word, the one showing Teal-tinted; a person is a card (56 px face, name, points chip, **Owes**) or, from five people and at larger text, a row with the face beside them. **Home's grid:** the calendar over Today's meals and one card for Goals and Coming up (each part's name in Nunito 800 at 30 px with its icon in Teal and how many it holds in Text-soft), Today's list 540 px wide down the right. **Today's list:** a row 68 px at least, its icon 40 px, the title in Inter 600 at small size on as many lines as it needs, the points chip under it at small size (WP-145), More info a 56 px circle on the page's colour, then a face per person: a 52 px avatar in a 60 px button with a 4 px ring (Sun when due or waiting, Leaf when done, dashed grey for covered); Overdue in Plum text. **Today's meals:** the meal's name in Text-soft, what is planned beside it in Inter 500 at small size, two things side by side when they fit; a child's face and **Buys** or **Brings** in the names' column with the menu whole beside them; dinner in Inter 700 in Teal text. **The calendar:** as the time grid above, with a title on a second line when it doesn't fit (never "…"), an hour's row as tall as its events, and now a 3 px line in the text's colour with its time in the page's colour on a pill of the same. **What waits for a parent:** the foundation's sheet (§11) with Close; a grouped list, each row 80 px: the face at 56 px, what waits in Inter 600 over whose it is and what a parent does in Text-soft, a reward's cost chip, `chevron-right`. **Motion:** a press only.
- **Home on real days (WP-145, D-173).** **Type:** Home's words are Inter (500; 600 for a list title, 700 for a part's name, points and a goal's name); Nunito 800 is for the date, the clock, the temperature, card headings, day numbers and the rail. **Height:** the calendar is as tall as what it holds, the cards under it have the rest, and height to spare goes to the hours. **More than fits:** whole rows only, never a line cut through and no scrollbar; "7 more" with a chevron, a Field pill 40 px tall in a 56 px button at the end of the part's heading (across the foot of Today's list; in the empty corner beside the days' heads in the calendar, at its 20 px). **No meals:** Goals and Coming up side by side with a hairline between them. **Overdue from several days:** one row, "3 overdue" in Plum text beside the points; its days in the sheet, each row 80 px with the day, its points and the face to tap. **The board's sheet of rows** is 1,100 px wide, its rows a card inside it, Close a pill on Surface, no grab handle.
- **The Calendar, Chores and a person's screen (WP-140, D-174),** where they replace the entries above (the wish, shop, asked-for and goals cards, the calendar and its time grid). **Surfaces and type** are Home's. **A row:** Home's list row, with a 52 px circle where Home has faces: a `--field-edge` ring to do, a Sun ring with `clock` when late or overdue, filled Leaf with `check` when done, filled Sun with `hourglass` while it waits, dashed when covered (with `check`) or skipped. In a column under 420 px "Past its time" is the clock alone, the words for a screen reader. "Undo", then "Tap again to undo", in Teal text under the title. **Chores:** a card a person, face 56 px, name in Nunito 800 at 34 px, "2 of 4 done" under it, points and flame at the end; the nearly-reached goal's line, Sun tint, at the foot. **A person:** face 72 px, name at title size, that line beside it; three columns, 540 px for the list. **A small action in a card's head** (Shop, Change, Pick lunches, Call off): a Teal-tint pill drawn 44 px tall, 56 px to press; the main one filled Teal. **The Calendar:** titles 22 px in the week and the month, 28 px on a day on its own; times and hours 20 px (24 px for a day's times); a month's day a quiet block, today ringed in Teal; now's line runs behind an event. **Sheets:** the foundation's, a card of rows with Close on top; the shop up to 1640 px wide.
- **Banners:** `hourglass` for stale, `wifi-off` for offline. Sun tint and Plum tint respectively; never red; never cover chores. On the board they are pills among the bar's lines (WP-139; under the clock before): "Offline: your check-offs are saved", "Updated 12 minutes ago", "Today's list may be out of date"; not a second live region.
- **Buttons:** primary (teal, white text), secondary (teal tint), ghost (line border). Minimum height 56, label Nunito 800, always icon + word on the board.

### 7.3 Admin conventions
- Top app bar with the horizontal logo (112 px) and household name; bottom tab bar on phones (Today, Chores, Rewards, Calendar, More). As built (WP-51, D-81): one menu instead. From 1024 px it is a 264 px Surface column down the left with a line on its right: the logo, then the groups (Your day, The family, Set-up) under small uppercase soft labels, each page a 48 px row with its icon (22 px) and name in ink, the page you are on in Teal tint with Teal text; Help, the person's avatar and name, and a ghost **Sign out** at its foot. On a phone the logo and a pill **Menu** button head the page; the menu opens over the whole screen with **Close**, the family's six pages two to a row. Today's count is a Sun pill. On the redesign (WP-138, D-171): the sidebar is 240 px in the page's tone (the bar's material over the page, drawn solid), a hairline on its right, group names in sentence case at footnote size, rows 44 px with Teal icons, and Help, the name and **Sign out** (Teal words, no outline) kept at its foot; on a phone the logo (128 px) and a Surface pill **Menu** (44 px) sit on a 56 px bar of the same material that stays at the top, and the menu opens as a sheet, each group a grouped list, The family's pages two to a row. **Settings** is a grid of Surface tiles (icon in a 44 px Teal-tint square, the name in Nunito 800 at heading size, a chevron, what it is for in soft text, and a status line in Teal text, or in amber with `warning` when it needs a look).
- The fold (WP-75, made one component in WP-91, D-120): the browser's own disclosure, so it opens before the page loads. Its header, at least 64 px: the chevron (turning down when open), the title, then while closed its button (a form that adds something) or its summary lines in Text Soft, the key fact in 600 weight. A row of a list (a board) shows its name and facts, one line of Text Soft. A warning sits on the header in Sun tint with the `warning` sign, open or closed, so a fold never hides a problem. Opened, a row's groups have small headings; Rename and Disconnect sit apart under a dashed line. A fold comes back open after a save, an add or an error in it. A count waiting for a parent (the invites waiting on Family options) sits on the header in Sun tint without the sign, at 600 weight, before the button (WP-94). A calendar's row starts with its colour, a 14 px dot, before its name; a school menu's set-apart group is headed **Menu** (Fetch now, then Rename as its name field and button, then Remove, which asks first) (WP-93).
- Approval queue is a badge on Chores, not a modal.
- Insights uses the trust panel and heatmap; heatmap cells use Teal (good), Plum (missed), empty (neutral), plus a text legend.
- Destructive actions: ghost button, confirm dialog stating the consequence ("This reverses 4 chores and 20 points").
- Bonus rules (WP-30) on the Rewards page: each rule as a sentence ("20 points for 7 good days in a row", "5 points for each day with everything done") on a Sun-tint tile with `flame` or `sparkles`, then when it counts from and "off" when paused; Turn off / Turn on and Archive as ghost buttons; "Add a bonus" folded under a disclosure. Each reward says who is saving for it, with `target`.
- Reminders (WP-40): the Reminders page says plainly whether they are on ("On. Reminders come to the devices below." in Teal, or "Off. Nothing is sent to you."), then my devices (each with Send a test, Switch off or on, Remove) and "When to remind me". Each open item in My tasks has a bell: "Bell on" pressed (Teal tint) or "Bell off" (ghost), named "Remind me about …". A notification reads like the board: the item's title, or "Private task" for a private item, over "Due at 3:00 pm"; the digest is "Your day: 3 to do, 1 overdue" over the first three titles.
- Linking your sign-in (D-61): where a parent's sign-in is linked to no one, Reminders and My tasks ask "Which one is you?" with a pill per adult still here with no sign-in (avatar and "I’m Alex", 44 px), then how to fix a record that says Child or add yourself. A member's page offers "This is me" (secondary) when it is you. A Child record says "Only an adult can have a sign-in. Choose Adult above to link one." Linking says so: "Linked: these are your reminders now.", "Linked: you’re Alex. These are your tasks." or "Linked: you’re Alex now."
- A board's calendars (WP-23): under each board on Boards, "Calendars on Kitchen: Family, School" opens a tick per calendar (its swatch and name) and "Save calendars"; it says whether the board follows the calendars' own setting or has its own choice, and that one connected later stays off until ticked.
- The home screen's layout (WP-35, D-67): on Boards, "Home screen" sets every board's: "The calendar shows" (3 days, 5 days, 7 days, Month as radio pills) and "Under the calendar, in this order", a row per card with its tick, name and a soft note, and ghost Up and Down buttons (`chevron-up`, `chevron-down`) that save as they move; then "Save layout". Under each board, "Home screen on Kitchen: the household’s layout" opens "Give Kitchen its own layout" (a tick and Save) and, when it has one, the same form for that board only.
- Calendars (WP-22, D-63): each calendar as a pill with its color swatch and name, then whose it is ("Ava’s", "The whole family", "· Not on the boards"); its sync as an icon and a word, never colour alone: `check-circle` "Synced" in Teal, `x-circle` "Can’t sync" in Plum, `hourglass` "Not synced yet", then a sentence saying when, or what went wrong and what to do ("Share it publicly again in Apple Calendar and replace the link.") and that the board keeps the last good events. Below it, the next five events in soft-text time then title ("Tue, Oct 20 · 5:00 pm Swim", "Wed, Nov 25 – Sat, Nov 28 · All day Grandparents visit", "· moved"), then "and 19 more in the next four months". Edit and Remove sit in disclosures; removing says the calendar stays in Apple Calendar. The link field says it is kept privately and isn't shown again. Nothing offers to add or change an event.
- A repeating goal on Goals (WP-80, D-123): its line says how it repeats ("Maya · each week · 1 miss allowed · Pays 10 points"); its pill "Going", "Missed this week" (missed tint) or "Won this week" (Sun tint, `trophy`); "**This week:** 3 of 4 days · Friday no school", the lost week's line in the missed tint with `repeat` ("Missed Tuesday and Wednesday. Starts again Monday, Oct 19."), the day marks at 32 px, and "Won 3 of the last 4 weeks" beside 26 px period marks. The goal form's **Repeats** is a row of picker pills (Doesn't repeat, Each week, Each month, Each school term). A goal's page folds **Weeks** ("Won 3 of the last 4 weeks", "30 points paid · this week 3 of 4 days"), a row per week newest first with its mark and "+10" in a Sun pill; **What happened** and **Stop or cancel** (D-120) folded below.

---

## 8. Iconography

**Set:** 305 icons, all on a 24 px grid, **2 px stroke, round caps and joins**, `currentColor`, no fills except tiny dots. They inherit text color and size with the font. **87 are our own** in `brand/icons/` (`ui/` and `chores/`, now with vacuum and iron); **218 come from [Lucide](https://lucide.dev)** (ISC licence, `icons/LICENSE-lucide.txt`), which shares the grid and stroke, listed in `icons/lucide.json` with a picker group and everyday search words and copied into `icons/lucide/` by `pnpm --filter @familywise/ui brand:lucide` (D-70). See `icons/index.json` for every icon's name, category and search words, `icons/groups.json` for the picker's groups, and `icons/sprite.svg` for the sprite of our own (`<use href="#fw-check"/>`).

| Category | Icons |
|---|---|
| Status | circle, check, check-circle, clock, shield-check, retry, moon, minus-circle, x-circle, info, warning, sparkles |
| Navigation | home, sun, list-check, calendar, view-day, view-week, view-month, utensils, gift, target, chart, settings, board, person, family, logout, menu |
| Rewards | star (points), ticket (shop cost), flame (streak), trophy (achieved), bookmark (wishlist) |
| School | backpack, buy, bring |
| Meals | breakfast, snack, lunch, dinner |
| System | plus, minus, close, edit, trash, undo, copy, select-multiple, chevrons, more, search, image, link, download, heatmap, lock, bell, sync, wifi, wifi-off, hourglass |
| Weather | cloud, rain (sun is shared) |
| Chores (picker) | bed, dishes, table, bin, teeth, laundry, pet, plant, toys, shoes, broom, bath, read, homework, outdoors, music, exercise, pack |

**Sizes (logical px):** board 56 (tiles), 36 (chips and rows), 28 (inline); admin 24 and 20. Touch targets are never the icon size; pad to 56 (board) or 44 (admin).
**Rules:** one icon per meaning (`hourglass` means time has passed: stale data, overdue, past its time); only our own icons and the Lucide icons in `lucide.json`, no other set; don't fill the outline icons; for new icons keep the grid, stroke, and 2 px minimum gaps. Every icon has its own spoken name (a Lucide icon that would sound like one of ours takes a name of its own, like `bathtub`), and the UI suite checks that each Lucide icon draws exactly as Lucide draws it.
**The icon picker (one, for chores, tasks, tags, rewards and goals):** the chosen icon and its name; a search over names and everyday words ("laundry" finds the washing machine); a row of group chips that scrolls sideways on a phone (All, Home, Kitchen and food, School and learning, Pets and garden, Health and care, Play and sport, Music and making, Errands and money, Out and about, Treats and rewards, Weather and time, People and labels); and the icons as 44 px square tiles in a box of its own height. Each form starts with its own group first (chores Home, tags People and labels, rewards and goals Treats and rewards). The app's own controls (chevrons, close, menu, trash) are never offered; an icon chosen before that the picker no longer offers stays chosen. The radios are the form field, so an icon hidden by a search stays chosen and the picker works before its script loads. The icon's name is stored (`chore.icon`, `tag.icon`, `reward.icon`, `goal.icon`).

### 8.1 Avatars
Eight friendly characters (`brand/avatars/`): owl, bear, fox, cat, bunny, dog, frog, panda, in 64 px circles on soft tints. Store the file stem in `member.avatar_key` (for example `owl`). Adults can use initials on their member color. The owl is the default and nods to the "Wise" in the name; it is **not** a mascot and does not appear in UI chrome.

---

## 9. App identity and surfaces

| Asset | File | Notes |
|---|---|---|
| Favicon | `app-icons/favicon.svg`, `favicon.ico`, `favicon-16/32/48.png` | SVG adapts to dark mode |
| Apple touch | `app-icons/apple-touch-icon.png` (180) | Full-bleed teal; iOS rounds the corners |
| PWA icons | `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png` | Maskable has a safe zone for circle and squircle crops |
| Manifests | `board.webmanifest`, `admin.webmanifest` (generated) | Board: `fullscreen`, landscape, `start_url: /board`, background Evening. Admin: `standalone`, any orientation, `start_url: /admin`, background Paper. Both theme teal, colors read from the tokens file. `app-icons/manifest.webmanifest` supplies the icon list |
| Head tags | root layout metadata | Icons, theme colors for light and dark, each surface's manifest, Apple Home Screen tags on admin (`app-icons/head-snippet.html` is the reference) |
| Board splash | `app-icons/board-splash-3840x2160.png` | Shown while the board loads; Evening background, stacked reversed logo |

**Surfaces**
- **Board boot and pairing:** Evening background, stacked reversed logo, one short line of text ("Getting your day ready").
- **Admin sign-in:** Paper background, stacked color logo, "Sign in with Apple" first.
- **Emails:** horizontal color logo, 560 px wide layout, Inter 16 px, one teal button.
- **Browser tab:** "FamilyWise" on admin pages; "FamilyWise Board" on `/board`.

---

## 10. Accessibility (ties to NFR-11, NFR-03, BRD-03)

- Text and meaningful graphics meet WCAG AA (4.5:1 text, 3:1 large text and icons). All token pairs in 4.1 are verified.
- Color is never the only cue; every state has an icon and a word.
- Focus ring: 3 px sky (`--focus`) with 2 px offset, always visible for keyboard and switch access in admin.
- Reduced motion is honored globally (tokens file) and by the in-app setting.
- Touch targets and spacing per section 6.
- Screen reader names for icon-only controls come from `icons/index.json` names; icons inside labeled buttons are `aria-hidden`.

---

## 11. Implementation notes (for Claude Code)

- **Where it goes:** `packages/ui` holds the components (`Icon`, `Avatar`, `ChoreTile`, `PointsChip`, `GoalMeter`, `Banner`, `Button`, `Logo`, `BootSplash`) and `ui.css`. `packages/ui/scripts/brand.mjs` generates the typed icons, theme colors and a copy of the tokens (committed; CI fails if stale), and before every dev run and build copies fonts, logos, avatars and app icons into `apps/web/public` and writes the two manifests and the service worker (not committed).
- **Tokens:** import `brand/familywise-tokens.css` once at the root. Map Tailwind (or CSS modules) to the role tokens; do not hardcode hex in components. A lint rule or a test greps for raw hex outside the tokens file.
- **Icons:** a typed `IconName` union is generated from `icons/index.json`; `<Icon name="check-circle" size={36} />` renders inline SVG, and the generator accepts only drawing elements. Add new icons by adding an SVG file, rebuilding the index, and running `pnpm --filter @familywise/ui brand`.
- **Theme switching:** `data-theme="evening"` on `<html>`, set before first paint by a small boot script; the board switches by household-local time (06:30 and 19:00) unless an admin holds it on one theme (`device.board_config.theme`); admin uses `prefers-color-scheme`. `.theme-day` and `.theme-evening` force a theme on part of a page.
- **Fonts:** load `brand/fonts.css`; add the eight `.woff2` files to the service worker precache.
- **Tests:** Playwright snapshots of the chore tile in all seven states and the display states, in both themes and both surfaces, taken as computed styles (icon, word, colors, borders) so they match on every machine; an axe contrast check on the board, admin and brand pages; a unit test that every `OccurrenceStatus` has a tile mapping; a contrast test over the token pairs; a test that fails on raw hex outside the tokens file.
- **The redesign's foundation (WP-132, D-164):** text through `.fw-type-large`, `-title`, `-headline`, `-body`, `-subhead`, `-footnote`, `-section` and `-eyebrow`, each a size with its own leading and tracking (the board's 28 px and up); a section's rows in `Group` and `Cell`, not cards in cards; `Segmented` for two to four choices; `Switch` for a setting that takes effect at once; `Sheet` for a form on a phone, Cancel and the one action on top; `.fw-press` on anything pressable, with `PressFeedback` mounted once; `.fw-matbar` for a bar. Translucent colours (`--mat-bar`, `--mat-scrim`, `--sep`) are tokens too: no `rgb()` or `hsl()` outside the tokens file. The board stays solid. The parts are shown on `/dev/brand?parts=1`.
- **Home and Today (WP-133, D-165):** a Today row is a circle (`.fw-done`, 44 px, its look from `data-look`: open, done, skipped, missed, waiting, off), its words, and ⋯ (`.fw-rowmore`, 44 px) opening a `Sheet` with the rest; the circle is never colour alone (a done one has its tick, a skipped one its moon, a waiting one the words "Waits for you"). The day's parts are `Fold variant="group"`; Select's boxes are `.fw-day__select`, its bar `.fw-selectbar`. Home's rows are `Group` and `Cell` with the place at the end (`.fw-cell__go`); its tiles `.fw-qtiles` and `.fw-qtile`, three across; its sheets the foundation's `Sheet`, through `QuickSheet`.
- **Source of truth:** if this guide and `familywise-tokens.css` disagree, the tokens file wins; fix the guide.

---

## 12. Asset index

```
brand/
├── familywise-tokens.css        design tokens (light + Evening)
├── fonts.css, fonts/            self-hosted Nunito and Inter
├── specimen.html                everything rendered (open in a browser)
├── logo/                        lockups, wordmarks, marks, glyphs (SVG + PNG)
├── app-icons/                   favicon, touch icon, PWA icons, manifest, splash
├── icons/ui, icons/chores       our 87 SVG icons
├── icons/lucide/, lucide.json   218 Lucide icons and the list they come from (D-70)
├── icons/sprite.svg, index.json sprite of our own; searchable index of all 305
├── icons/groups.json            the icon picker's groups
└── avatars/                     8 member avatars
```
