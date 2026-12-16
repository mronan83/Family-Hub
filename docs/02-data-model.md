# 02 — Data Model

> Version 0.8 · Status: build baseline · Database: Supabase Postgres 15+ · Maintained by Claude Code
> v0.8.71: Bought before, and staples by rhythm (WP-131, D-163): `grocery_bought()` (every thing ever bought, its buys in the 90 days up to its latest, and the item it last bought with its store, brand and amounts); `grocery_buys()` kept for the deployed app until a later change drops it (§3.8).
> v0.8.70: the school year's replan once a statement (WP-128, D-161): `private.replan_school_rows()` and its nine statement triggers on `school_year`, `school_closure` and `member_school_profile` replace the row triggers and `private.replan_school()`; the same days, one replan for each household a statement touched.
> v0.8.69: Not this week and For later (WP-127, D-160; §3.8): `grocery_item.status` `later`, `parked_at`, `parked_by`; the `parked` and `unparked` events; `park_groceries()`, `unpark_groceries()`, `clear_groceries()`, `unclear_groceries()`; `add_groceries()` brings a parked thing back; `board_groceries()` never shows one.
> v0.8.68: the board's live updates by Realtime Broadcast (WP-126, D-159; §4.6): `private.board_notify()` and its statement triggers on every board-readable table, `private.device_id()`, and the policy `board_hears_its_own_topic` on `realtime.messages`.
> v0.8.67: penalties paid back through a goal (WP-122, D-154, D-158; §4.2e): `penalty_rule.payback_goal_id`, `payback_amount`; `penalty_payback`; `penalty_payment.payback_id` (a payback's money, posted again negative when undone); the ledger's `penalty_payback` type; a goal's `achieved` and `unachieved` events pay back and take back (`trg_goal_event_penalty_paybacks`); `private.penalty_rule_held()` counts points paid back; `save_penalty_rule()`'s payback; `board_snapshot()`'s `paybacks`; `points_register()`'s `penalty_payback`.
> v0.8.66: penalty rules (WP-121, D-154, D-157; §4.2d): `penalty_rule`, `penalty_rule_member`, `penalty_rule_chore`; `penalty.rule_id`, `occurrence_id`, `missed_on`, `taken_back_on_time` (`given_by` null for a rule's miss); `save_penalty_rule()`, `record_penalty_rule_paid()`; day close works out the rules (`close_household_day()`); Mark done on time takes a miss back (`trg_cce_penalty_rules`); `board_snapshot()`'s `owes` groups a rule's misses; `points_register()`'s `penalty_rule`; Stop now (`penalty_rule.stopped_at`, `stop_penalty_rule()`) and Remove while a rule has added nothing (`remove_penalty_rule()`), at the owner's request.
> v0.8.65: penalties (WP-120, D-154, D-156; §4.2c): `household_settings.penalties_on`; `penalty_reason`, `penalty`, `penalty_payment`; the ledger's `penalty` type and `penalty_id`; `give_penalty()`, `take_back_penalty()`, `record_penalty_paid()`, the reasons' functions; `board_snapshot()`'s `owes`.
> v0.8.64: the board's read, lighter (WP-124): `private.day_types()` (every member's day type over a range in one query, as `resolve_day_type()`); `school_days()` and `lunch_week()` use it; `job_health()` reads a row per job through `job_run_household_id_job_type_started_at_idx` and the new `job_run_last_ok_idx`.
> v0.8.63: a parent marks a missed or late chore done on time (WP-117, D-151): `chore_completion_event.marked_on_time` and `on_time_at`, checked on insert; `trg_cce_on_time_goals_dirty`; `goal_facts_between()` reads the time given; `check_offs()` (§4.1, §4.7).
> v0.8.62: staples (WP-106, D-150): `grocery_staple` (a household's Not now and Don't suggest for a thing); `grocery_buys()` (each thing's buys from its history); `set_grocery_staple()` (§3.8).
> v0.8.61: the board's grocery asks, ticks and removals (WP-107, D-149): `grocery_ask`; `member.grocery_ask_ok`; `grocery_item.ticked_member_id`, `ticked_device_id`; `grocery_item_event.member_id`, `device_id` and the `restored` kind; `ask_groceries()`, `call_off_grocery_ask()`, `decide_grocery_asks()`, `set_grocery_ask_ok()`, `board_tick_groceries()`, `board_remove_groceries()`, `board_restore_groceries()`; `board_groceries()` gives the asks, today's ticks and what the household has had; the approvals alert counts grocery asks (§3.8).
> v0.8.60: grocery brands (WP-116, D-148): `grocery_brand`, one per name ignoring case and spacing; `grocery_item.brand_id`; `add_grocery_brand()`, `rename_grocery_brand()`, `archive_grocery_brand()`, `merge_grocery_brands()`, `set_groceries_brand()`; `add_groceries()` takes a brand; `board_groceries()` gives the brands (§3.8).
> v0.8.59: the household points register (WP-115, D-147): `points_register()`, `points_register_totals()` and `points_rule_payouts()`, invoker functions over `points_ledger` through RLS, a goal payout told apart from a bonus, the household's own days (§4.2b).
> v0.8.58: `lunch_week()` works out each child's day once (WP-113, D-143), the same answer, about a third of `board_snapshot()`'s time before; `public.db_probe()`, for the preview's `GET /api/health/db` (§3.6).
> v0.8.57: the household's preferred store (WP-112, D-142): `grocery_list.preferred_store_id`, cleared with its store; `set_grocery_preferred_store()`; `grocery_list` audited (§3.8).
> v0.8.56: Do again (WP-96, D-132, D-141): `do_chore_again()` adds a new one-time item from a done one, the original untouched (§3.2).
> v0.8.55: the grocery list and meals → groceries (WP-104, WP-105, D-138, D-139): `grocery_list`, `grocery_category`, `grocery_store`, `grocery_item`, `grocery_item_reason`, `grocery_item_event`, `grocery_learned_word`; the one way in, `add_groceries()`; `board_groceries()`; `meal.ingredients` checked (§3.8).
> v0.8.54: the goal form's live summaries (WP-101, D-128): `goal_preview_facts()` gains `closures`, the school calendar's closures on the weekdays around today for the goal's person or each child, from `private.goal_closures()` (§5).
> v0.8.53: perfect periods, and a family goal every child meets (WP-82, D-103, D-126): `reward_goal.each_child`, the `PERIODS_WON` rule (`params.goal_id`, `in_a_row`), `reward_goal_period.children` and `reward_goal_progress.children`, the `payees_changed` event, `private.goal_children()`, `private.goal_sources()`, `private.goal_payees()`, `private.pay_goal_children()`, `private.mark_counting_goals_dirty()`; `goal_facts()` gives `members` and `sources`; `ENGINE_VERSION` 4.
> v0.8.52: goals done by a time and paid in steps (WP-81, D-102, D-124): `reward_rule.weight` and `params.on_time`, the payout's `steps`, `reward_goal.paid_step`, `reward_goal_period.step` and `step_best`, `reward_goal_progress.step` and `step_best`, the `step_changed` event, `private.clean_goal_steps()`, `private.pay_goal_step()`, `private.settle_goal_to()`, `private.goal_step_amount()`; each fact's `done_at` and `due_time`; `ENGINE_VERSION` 3.
> v0.8.51: WP-50's contract (D-122), added at the owner's request: `calendar_source.member_id`, `public.save_calendar_source()` and `private.carry_calendar_members()` dropped, after `private.assert_calendar_people_carried()` refused while any calendar's person was not in `calendar_member`; `save_calendar()` and `board_calendar()` no longer write or send `member_id`; the audit trigger on `calendar_source` watches name, color and board default.
> v0.8.51: goals that repeat (WP-80, D-101, D-123): `reward_goal.repeats` and `periods_from`, the `DAYS_DUE` rule, `reward_goal_period`, `stop_goal_after_period()`, `private.save_goal_periods()`, `private.goal_terms()`, `private.goal_day_type()`; `save_goal()`, `goal_facts()`, `goal_preview_facts()`, `save_goal_evaluation()`, `mark_goal_celebrated()` and the board snapshot's goals learn them; the engine's periods (§3.3, §4.6, §5).
> v0.8.50: a calendar for one or more people (WP-50, D-122): `calendar_member`, `save_calendar()`, `private.calendar_people()`, `private.carry_calendar_members()`, and `board_calendar()`'s `member_ids`; `calendar_source.member_id` kept until a contract migration (§3.4).
> v0.8.49: approval alerts at once (WP-92, D-119): `private.alert_now()` and its triggers on `chore_occurrence`, `redemption` and `lunch_request`; `plan_reminders()` locks per household; `claim_reminders()` words all that waits for the parent (§3.7).
> v0.8.48: sleep and wake per board (WP-34, D-116, D-117): `device.board_config.sleep` (`missed`, `schedule`, `idle_minutes`) checked by `private.valid_board_sleep()`; `public.school_days()`; the snapshot's `device.sleep` and `school_days` (§3.1, §4.6, §4.8).
> v0.8.47: a goal's end date that can be cleared (WP-79, D-115): `save_goal()` keeps a reached goal's rules, dates, person and payout (`goal_achieved`), and a started goal's end date today or later (`end_in_past`); taking it off is always allowed.
> v0.8.46: Edit on a planned meal (WP-76, D-111): `update_meal_entry()` changes an entry in place, keeping its id and, in the same day and slot, its `sort_order`, and replaces its people (§3.6).
> v0.8.45: next week's lunches picked on the board (WP-49, D-95): `lunch_request` and `lunch_choice` as built, `household_settings.lunch_cutoff`, `chore.opens`; `request_lunch()`, `decide_lunch_requests()`, `lunch_requests_waiting()`, `seen_lunch_week()`, `set_lunch_choices()`, `set_lunch_cutoff()`; `lunch_week()` gives each day's `open`, `open_until`, `choices`, `request` and `by_board`; `set_lunch()` and `set_lunch_defaults()` drop a bring day's picks; the approvals alert counts lunch changes (§3.6, §3.7).
> v0.8.44: the school menu by section, as options (WP-64, D-94): `school_menu_day.items[]` keeps `option` (`private.menu_items()` checks it is 1 to 60); `lunch_week()` gives `menu_name` and the day's menu on every school day, buy or bring; each feed's `content_hash` cleared once so its next fetch writes its days with options (§3.6).
> v0.8.43: planned, not built (D-93): `device.board_config.orientation` and the snapshot's `device.orientation` (WP-68, with WP-58) (§3.1).
> v0.8.42: a meal for any mix of people (WP-62, D-87): `meal_plan_entry_member` as built, each entry's one person carried over by `private.carry_meal_people()`; `meal_plan_entry.member_id` held empty until a later migration drops it; `add_meal_entry()` takes `member_ids`, `copy_meal_week()` copies them, and `board_snapshot()` gives them (§3.6).
> v0.8.41: approval alerts as built (WP-63, D-88): `reminder_preference.approval_alerts` and `approvals_on_at`; `reminder_delivery` kind `approval` with `waiting_from` and `waiting_to`; `plan_reminders()` and `claim_reminders()` plan and send them; `private.approvals_waiting()` and `private.approvals_line()` (§3.7).
> v0.8.40: planned, not built (D-87 to D-89): `meal_plan_entry_member` (WP-62), `reminder_preference.approval_alerts` and `reminder_delivery` kind `approval` (WP-63), `school_menu_day.items[].option` (WP-64) and `lunch_choice` (WP-49) (§3.6, §3.7).
> v0.8.39: chores on lunch days (WP-61, D-86): `chore.lunch_days` (`bring` or `buy`, an `each` item's only); `private.occurrence_due()` follows each child's `lunch_mode()`; `trg_lunch_override_replan` and `trg_member_lunch_replan` re-plan a child's lunch-day items when their lunch changes (§3.2, §3.6).
> v0.8.38: Family options and Home at a glance (WP-57, D-84): `household_settings.week_start_next` and `week_start_next_on`, `set_week_start()` and `apply_week_start()`; `no_school_today()` and `undo_no_school_today()` re-plan today (§3.1, functions).
> v0.8.37: an event's place (WP-52, D-82): `calendar_event.location` and `calendar_event_instance.location`; `save_calendar_sync()` stores them and `board_calendar()` returns them (§3.4).
> v0.8.36: meals on the board (WP-28, D-80): `board_snapshot()` gains `meals` (§4.6); `meal`, `meal_plan_entry`, `member_lunch`, `lunch_override` and `school_menu_day` in the `supabase_realtime` publication.
> v0.8.35: school menus (WP-27, D-79): `menu_source` and `school_menu_day` as built, `member_lunch.menu_source_id`; `save_menu_source()`, `save_menu_days()`, `clear_menu_day()`, `save_menu_fetch()`, `menu_sources_due()`, `set_child_menu()`; `lunch_week()` with the menu on buy days (§3.6).
> v0.8.34: school lunch (WP-26, D-78): `member_lunch`, `lunch_override` as built; `lunch_mode()`, `lunch_week()`, `set_lunch()`, `set_lunch_defaults()` (§3.6).
> v0.8.33: meals (WP-25, D-77): `meal` and `meal_plan_entry` as built, and the functions that plan (§3.6).
> v0.8.32: goal payouts (WP-39, D-75): `points_ledger.goal_id`/`goal_n` and `redemption.goal_id`/`goal_n`; a goal's shop reward costs nothing (`cost_snapshot` 0, `requested_by_type` `system`); `payout_restored` events; `pay_goal`, `settle_goal_points`, `take_back_goal`; `goal_preview_facts()` (§3.3, §3.3b, §4.2b, §5).
> v0.8.31: a board's text size (WP-47, D-73): `device.board_config.text_size`, one of `smaller`, `standard`, `larger`, `largest` (none is Standard), checked like its theme; the snapshot's `device.text_size`.
> v0.8.30: sixteen colors (WP-46, D-70): `member.color`, `tag.color` and `calendar_source.color` take `member-1` to `member-16` (the checks are now `^member-([1-9]|1[0-6])$`); icons stay checked by name only, so the larger icon set needed no change (§3.1, §4.3, §4.7).
> v0.8.29: weather on the board (WP-45, D-69): the household's place and unit on `household_settings`, `weather_reading`, `set_weather_place()`, `set_temperature_unit()`, `save_weather()`, the snapshot's `weather` and the layout's `weather` switch (§3.1, §4.6, §4.8).
> v0.8.28: the home screen's layout (WP-35, D-67): `household_settings.board_layout` and a board's own `board_config.layout`, their shape (`private.valid_board_layout()`), `set_board_layout()`, and the snapshot's `layout`, items' `description` and three-week window (§3.1, §4.6, §4.8).
> v0.8.27: `device_calendar` as built, a board's reads of the calendars, `set_board_calendars()`, `board_calendar()` and the snapshot's `calendar` slice (WP-23, D-65, §3.4, §4.6).
> v0.8.26: calendars as built (WP-22, D-63): `calendar_source` (`pending` until its first sync; the link only in Vault), `calendar_event` and `calendar_event_instance` without places, and `save_calendar_source()`, `remove_calendar_source()`, `calendar_sources_due()` and `save_calendar_sync()` (§3.4).
> v0.8.25: `household.is_demo`: production's jobs leave the demo family alone; only the server, the seed or a migration changes it (D-62, §3.1).
> v0.8.24: `link_my_member()`: a parent links their own sign-in to an adult of their household, moving it from wherever it was (D-61, §4.8).
> v0.8.23: the board's shop, requests and goals (WP-20, D-59): the snapshot's `available`, `requests` and `limited` for each earner, the shop's `left`, `photo` and `description`, and `goals`; `mark_goal_celebrated()`; the shop, requests and goals in the Realtime publication (§4.6, §4.8).
> v0.8.22: reminders as built (WP-40, D-58): `reminder_preference`, `push_subscription` and `reminder_delivery` with each person's own RLS, and the functions that plan, claim and finish reminders (§3.7).
> v0.8.21: bonus rules and the wishlist (WP-30, D-57): `points_rule` as built, `wishlist_pin`, the ledger's `points_rule_id`, `apply_points_rules()` and `pin_wish()`, and the snapshot's `shop` and each earner's `wish` (§3.3b, §4.2b, §4.6).
> v0.8.20: goals as built (WP-19, D-56): `reward_goal`, `reward_rule`, `reward_goal_progress`, `reward_rule_progress` and `reward_goal_event`; the dirty marks; `save_goal()`, `redeem_goal()`, `cancel_goal()`, `clear_goal_review()` and the pipeline's `goals_to_evaluate()`, `goal_facts()` and `save_goal_evaluation()` (§3.3, §4.3, §4.7).
> v0.8.19: streak history and insights (WP-17, D-55): `member_daily_summary` and `streak_segment` as built, the marks and functions that keep them, `member_insights()`, and the snapshot's streak (§3.3, §4.6, §4.7); `evaluateHistory` takes `through`, so stored days are judged as of today (§5).
> v0.8.18: the board through an outage (WP-13, D-54): no schema change; the snapshot is what a board saves in IndexedDB, and a board reads its household's `job_health()` through job_run's RLS (§4.6).
> v0.8.17: the rewards shop as built (WP-18, D-53): `reward_catalog_item` with icon, photo, stock and weekly limit; `redemption` with who asked; the ledger's `redemption_id`; the redemption functions and the `rewards` Storage bucket (§3.3b, §4.2b).
> v0.8.16: a parent's day (WP-12, D-52): `undo_uncheck_batch()` puts back a "Not actually done" batch (§4.7). The approval switches now re-resolve every `scheduled` occurrence, as D-22 says, including one a parent has unchecked (§3.2).
> v0.8.15: the rules engine as built (WP-15, D-51): the contract's types, when a day is good, bad, neutral or open (today counts as good once it qualifies), streak targets, qualify modes and the status changes an evaluation calls for (§5).
> v0.8.14: the board's Today (WP-11, D-50): the snapshot's `occurrences` and `household.undo_window_seconds` as built; `chore_occurrence` and `chore` join the Realtime publication (§4.6).
> v0.8.13: the points ledger (WP-16, D-49): `points_ledger` and `v_points_balance` as built; earn and reversal reconcile each occurrence's points; `adjust_points()`; the snapshot's points; the ledger drift check (§3.3b, §4.2b, §4.6, §4.7).
> v0.8.12: everyone does their own (WP-43, D-47): `chore.assignment` (`each` or `shared`) and `chore_occurrence.member_id`, one occurrence per item, day and person (§3.2).
> v0.8.11: completion events (WP-10, D-46): `chore_completion_event` as built, with who recorded it taken from the session; the fold, day close, rebuild and drift check; `record_completions()` (§4.1, §4.2, §4.5, §4.7).
> v0.8.10: occurrences (WP-09, D-45): `chore_occurrence` and `chore_occurrence_assignee` as built, with each assignee's day type in the snapshot; the generator, re-planning triggers and `v_member_occurrence` (§3.2, §4.2, §4.5, §4.7).
> v0.8.9: school years (WP-21, D-44): `school_year`, `school_term`, `school_closure` and `member_school_profile` as built; `resolve_day_type` and the day-type functions (§3.5, §4.4, §4.8).
> v0.8.8: the family list (WP-08, D-43): `chore`, `chore_assignee`, `tag` and `chore_tag` as built, `save_chore()`, private items in RLS and in `audit_log` (§3.2, §4.5, §4.8).
> v0.8.7: System Health (WP-42, D-42): `private.app_error.household_id`, `private.usage_sample`, `household_errors()`, `system_usage()` and the 7-argument `record_app_error()` (§3.1, §4.7, §6).
> v0.8.6: `calendar_source.content_hash` and how the sync uses `etag` (SPIKE-02, §3.1).
> v0.8.5: board snapshot (WP-06, D-41): `public.board_snapshot` as built (members slice, defaults, who gets null) and `device.board_config.theme` (§3.1, §4.6, §4.8).
> v0.8.4: boards (WP-05, D-40): `device_pairing.device_name`, `private.pairing_failure`, and the pairing, revoke and heartbeat functions (§3.1, §4.8); a board's status changes only through `revoke_device` (§3.1); retention (§6).
> v0.8.3: members (WP-04): `member.user_id` links only to an admin of the same household and is cleared when that admin leaves (§3.1, §4.8).
> v0.8.2: admin access (WP-03, D-39): `audit_log` written by triggers, `private.household_setup_code`, and the onboarding and invite functions (§3.1, §4.8).
> v0.8.1: job framework (WP-07): `private.job_schedule`, `private.app_error`, `public.job_health()`, `public.record_app_error()`, `private.call_job()` (§3.1, §4.7); retention for job history and errors (§6).
> v0.8: seed data is the demo family (`supabase/seed.sql`, D-37), the household previews and e2e run as in the one database.
> v0.7: reminders (D-35): `reminder_preference`, `push_subscription`, `reminder_delivery` (§2.4, §3.7); `chore_assignee.remind`, `chore.remind_lead_minutes`.
> v0.6: one family list (D-30..D-34): one shared occurrence per due date with an assignee snapshot (`chore_occurrence_assignee`) and `done_by`/`rewarded` credit on events; per-member status view with `covered`; routines get missed, tasks carry over; `due_time`; household `tag` list referenced by id; private visibility in RLS; `member.earns_rewards`; ledger posts per rewarded member.
> v0.4: events fold in `occurred_at` order with a receipt-time clamp (D-20); board events outside the due date are flagged (D-21); the approval switch re-resolves `scheduled` occurrences only (D-22); day-close turns `rejected` into `missed` (D-23); closures regenerate dates after today only (D-24); ledger writes only through definer functions (D-28); rebuild is report-only unless applied.
> Companions: `01-technical-architecture.md` · `03-user-stories.md` · `04-requirements-traceability.md` · `05-backlog.md`

---

## 1. Conventions

- Primary keys are `uuid` (`gen_random_uuid()`), except `chore_completion_event.id`, which is **client-generated** (idempotency key).
- **Every table has `household_id uuid not null`** (FK to `household`), `created_at timestamptz default now()`, and `updated_at` where rows are mutable. (NFR-09)
- Instants are `timestamptz` (UTC). Business dates are `date` interpreted in `household.timezone`.
- Enumerations are `text` with `CHECK` constraints (easier to migrate than Postgres enums).
- Config entities are archived (`archived_at`), not deleted. Events and ledger rows are never updated or deleted.
- **Truth vs projection (v0.2):** `chore_completion_event` and `points_ledger` are append-only truth. `chore_occurrence.status`, `member_daily_summary`, `streak_segment` and all `*_progress` tables are **persisted projections** that can be rebuilt from truth at any time (§4.2).
- RLS enabled on **every** table in `public`; policies per `01-technical-architecture.md` §6.3. `supabase/tests/001_schema_lint.test.sql` fails CI if a public table lacks RLS or a non-null `household_id`, or if `anon` can execute a `private` function.
- **Ownership is a member reference, never a tag** (D-30): `chore_assignee` links items to members of any role; tags are household categories (`tag`) referenced by id (D-33).
- **Visibility** (D-34): an item is `family` (board and every admin) or `private` (its creator and assignees who sign in). Every table derived from an item (occurrences, assignee snapshots, events, audit rows) applies the same rule through `private.can_see_chore`.
- Naming: snake_case, singular table names.

---

## 2. Entity-relationship diagrams

### 2.1 Tenancy, access, devices

```mermaid
erDiagram
  household ||--o{ household_user : "has admins"
  household ||--o{ member : "has"
  household ||--o{ invite : "issues"
  household ||--o{ device : "pairs"
  household ||--o{ device_pairing : "creates"
  household ||--|| household_settings : "configured by"
  household ||--o{ audit_log : "records"
  household ||--o{ job_run : "runs"
  member |o--o| household_user : "adult may be admin"

  household {
    uuid id PK
    text name
    text timezone
    smallint week_start
  }
  household_user {
    uuid household_id FK
    uuid user_id FK
    text role
  }
  member {
    uuid id PK
    uuid household_id FK
    text display_name
    text role
    text avatar_key
    text color
    bool earns_rewards
  }
  device {
    uuid id PK
    uuid household_id FK
    uuid auth_user_id
    text status
    timestamptz last_seen_at
  }
```

### 2.2 Chores and rewards

```mermaid
erDiagram
  member ||--o{ chore_assignee : "assigned"
  chore ||--o{ chore_assignee : "has"
  tag ||--o{ chore_tag : "labels"
  chore ||--o{ chore_tag : "tagged"
  chore ||--o{ chore_occurrence : "generates"
  chore_occurrence ||--|{ chore_occurrence_assignee : "shared by"
  member ||--o{ chore_occurrence_assignee : "responsible for"
  chore_occurrence ||--o{ chore_completion_event : "recorded by"
  member ||--o{ reward_goal : "pursues"
  reward_goal ||--|{ reward_rule : "defined by"
  reward_rule ||--o| reward_rule_progress : "evaluated into"
  reward_goal ||--o| reward_goal_progress : "summarized in"
  reward_goal ||--o{ reward_goal_event : "logs"
  reward_goal ||--o{ reward_goal_period : "repeats in"
  member ||--o{ points_ledger : "earns and spends"
  chore_occurrence ||--o{ points_ledger : "earn or reversal"
  reward_catalog_item ||--o{ redemption : "redeemed as"
  member ||--o{ redemption : "requests"
  redemption ||--o| points_ledger : "spend or refund"
  member ||--o{ member_daily_summary : "day history"
  member ||--o{ streak_segment : "good and bad runs"

  chore {
    uuid id PK
    text title
    text kind
    int points
    text approval
    jsonb schedule
    time due_time
    text_arr day_types
    text visibility
    uuid created_by
  }
  tag {
    uuid id PK
    text name
    text color
    text icon
  }
  chore_occurrence {
    uuid id PK
    uuid chore_id FK
    date due_date
    uuid member_id FK
    time due_time
    text kind
    int points_snapshot
    bool requires_approval_snapshot
    text status
    uuid_arr done_by
    uuid_arr rewarded
    uuid status_event_id
    timestamptz finalized_at
  }
  chore_occurrence_assignee {
    uuid occurrence_id PK
    uuid member_id PK
    date due_date
    text day_type
  }
  chore_completion_event {
    uuid id PK
    uuid occurrence_id FK
    text event_type
    uuid_arr done_by
    uuid_arr rewarded
    timestamptz occurred_at
    date credit_date
    text review_status
    uuid batch_id
    bool marked_on_time
    timestamptz on_time_at
  }
  points_ledger {
    uuid id PK
    uuid member_id FK
    text entry_type
    int amount
    uuid occurrence_id FK
    uuid redemption_id FK
    text dedupe_key
  }
  reward_catalog_item {
    uuid id PK
    text title
    int cost_points
    int stock
    bool active
  }
  redemption {
    uuid id PK
    uuid member_id FK
    uuid catalog_item_id FK
    int cost_snapshot
    text status
  }
  member_daily_summary {
    uuid member_id PK
    date summary_date PK
    int scheduled_count
    int done_count
    int missed_count
    text day_class
  }
  streak_segment {
    uuid id PK
    uuid member_id FK
    text kind
    date start_date
    date end_date
    int length_days
  }
  reward_goal {
    uuid id PK
    uuid member_id FK
    text title
    date start_date
    date end_date
    text rule_logic
    text status
    jsonb payout
  }
  reward_rule {
    uuid id PK
    uuid goal_id FK
    text rule_type
    int target
    jsonb scope
    jsonb params
  }
```

### 2.3 Calendar, school year, meals, menu

```mermaid
erDiagram
  household ||--o{ calendar_source : "connects"
  calendar_source ||--o{ calendar_event : "contains"
  device ||--o{ device_calendar : "selects"
  calendar_source ||--o{ device_calendar : "shown on"
  calendar_source ||--o{ calendar_member : "for"
  calendar_event ||--o{ calendar_event_instance : "expands to"
  household ||--o{ school_year : "defines"
  school_year ||--o{ school_term : "has"
  school_year ||--o{ school_closure : "has"
  member ||--o{ member_school_profile : "attends"
  school_year ||--o{ member_school_profile : "applies to"
  household ||--o{ menu_source : "configures"
  menu_source ||--o{ school_menu_day : "yields"
  member_school_profile }o--o| menu_source : "uses"
  household ||--o{ meal : "library"
  household ||--o{ meal_plan_entry : "plans"
  meal ||--o{ meal_plan_entry : "used in"
  member ||--o{ lunch_override : "buy or bring"

  calendar_source {
    uuid id PK
    text type
    uuid url_secret_id
    text status
    timestamptz last_success_at
  }
  calendar_member {
    uuid calendar_id FK
    uuid member_id FK
  }
  device_calendar {
    uuid device_id PK
    uuid calendar_source_id PK
    bool visible
    text color_override
  }
  calendar_event_instance {
    uuid id PK
    uuid event_id FK
    timestamptz instance_start
    timestamptz instance_end
    bool all_day
    date local_start_date
  }
  school_closure {
    uuid id PK
    uuid school_year_id FK
    text closure_type
    date start_date
    date end_date
  }
  meal_plan_entry {
    uuid id PK
    date plan_date
    text slot
    uuid meal_id FK
    text free_text
  }
  school_menu_day {
    uuid id PK
    date menu_date
    text meal_service
    jsonb items
    bool is_override
  }
```

### 2.4 Reminders

```mermaid
erDiagram
  member ||--o| reminder_preference : "chooses"
  member ||--o{ push_subscription : "receives on"
  member ||--o{ reminder_delivery : "is reminded"
  chore_occurrence ||--o{ reminder_delivery : "reminds about"
  member ||--o{ chore_assignee : "bell per item"

  reminder_preference {
    uuid member_id PK
    bool enabled
    bool default_on
    int default_lead_minutes
    time morning_time
    time digest_time
    time quiet_start
    time quiet_end
    bool hide_private_titles
  }
  push_subscription {
    uuid id PK
    uuid member_id FK
    text endpoint
    text device_label
    timestamptz last_success_at
  }
  reminder_delivery {
    uuid id PK
    uuid occurrence_id FK
    uuid member_id FK
    text kind
    timestamptz scheduled_for
    text status
    text dedupe_key
  }
  chore_assignee {
    uuid chore_id PK
    uuid member_id PK
    bool remind
  }
```

---

## 3. Table catalog

### 3.1 Tenancy and access

| Table | Key columns | Notes |
|---|---|---|
| `household` | `name`, `timezone` (IANA), `week_start` (0–6), `locale`, `is_demo` | `timezone` is authoritative for all business dates; an unknown zone is rejected by trigger (`private.check_timezone`). Its `id` is the tenant key, so it is the one table without a `household_id` column. `is_demo` (default false) marks the demo family, which production's jobs leave alone; only the server, the seed or a migration changes it (`private.guard_household_demo`, D-62). |
| `household_user` | `household_id`, `user_id → auth.users`, `role` (`owner`/`admin`) | PK `(household_id, user_id)`. Defines admins. |
| `member` | `display_name`, `role` (`child`/`adult`), `avatar_key` (one of the 8 brand avatars), `color` (brand token key `member-1`..`member-16`, never hex, D-18, D-70), `birth_year?`, `user_id?`, `earns_rewards`, `archived_at` | Children have no `user_id` (enforced by check). An adult's `user_id` must be an admin of the same household (`trg_member_user`), and is cleared when that admin leaves it (WP-04). Archived, never deleted, from the admin app. Supports multiple children. `earns_rewards` is set from the role on insert (on for a child, off for an adult) and can be changed per person (D-32). |
| `invite` | `email`, `token_hash`, `role`, `invited_by`, `expires_at`, `accepted_at`, `accepted_by`, `revoked_at` | Token stored only as its SHA-256 (D-39). One use, 7 days, accepted only by an account with its email; a new invite to the same email revokes the open one; admins can cancel. |
| `device` | `name`, `auth_user_id → auth.users`, `status` (`active`/`revoked`), `last_seen_at`, `app_version`, `board_config jsonb`, `revoked_at` | One auth user per device, created by `redeem_pairing_code` (D-40). Admins update only `name` and `board_config` (column grants); `status` changes only through `revoke_device`, and a revoked board is never reactivated (trigger). `last_seen_at` and `app_version` are left out of the audit. `board_config.theme` is `auto` (or absent), `day` or `evening` (check constraint; an admin's hold, WP-06). `board_config.layout`, when present, is this board's own home screen layout in the shape of `household_settings.board_layout` (checked by `private.valid_board_layout()`; WP-35, D-67); absent, the board follows the household's. `board_config.sleep`, when present, is the board's sleep and wake (WP-34, D-116, D-117): `missed` (`always`, `awake` or `never`; absent is Always), `schedule` (`school` and `weekend`, each `{sleep, wake}` as `HH:MM`, different; absent, no set times) and `idle_minutes` (5, 10, 15, 30, 60 or 120; absent, never idle), checked by `private.valid_board_sleep()`. |
| `device_pairing` | `code_hash`, `device_name`, `expires_at`, `consumed_at`, `device_id?`, `created_by` | 8 digits, stored as the SHA-256 of the digits; single use; TTL capped at 10 minutes by check. |
| `private.pairing_failure` | `at` | One row per wrong code, across all households; 20 within 10 minutes pause pairing. Pruned after a day. |
| `household_settings` | `quiet_hours`, `celebration`, `streak_defaults`, `approval_mode` (`off`/`on`; household switch, changeable at any time), `undo_window_seconds`, `board_layout`, `points_settings` (all `jsonb`, zod-validated) | 1:1 with `household`. `board_layout` is the home screen's layout for every board without its own (D-67): `{calendar?: '3'|'5'|'7'|'month', cards?: [{id: 'meals'|'goals'|'waiting'|'coming', show: bool}]}`, each card at most once; `{}` is the defaults (5 days, every card). Checked where it is stored (`private.valid_board_layout()`); written by `set_board_layout()`. The weather's place (WP-45, D-69): `weather_place` (its name as chosen, at most 120 characters), `weather_latitude` and `weather_longitude` (`numeric(5,2)`: about a kilometre), all three or none (check), and `temperature_unit` (`fahrenheit` by default, or `celsius`); written by `set_weather_place()` and `set_temperature_unit()`. The layout may also say `weather: false` to hide the weather (missing: it shows). A change to the week's start day waits for the next week (WP-57, D-84): `week_start_next` (0–6) and `week_start_next_on` (the new start's first day on or after the end of the week now running), both or neither; written by `set_week_start()` (the current day cancels it) and applied to `household.week_start` by `apply_week_start()` once that day has come. `penalties_on` (WP-120, off by default): written by `set_penalties_on()`. |
| `weather_reading` | PK `household_id`, `temperature`, `high`, `low` (`numeric(4,1)`), `weather_code` (WMO 0–99), `is_day`, `unit`, `for_date` (the place's date the high and low are for), `observed_at`, `read_at`, `failed_at`, `error` | The household's last read (WP-45, D-69), one row; kept apart from `household_settings` so a read every half hour is not a settings change (no audit). A failed read keeps the last good values and sets `failed_at` and `error` (both or neither). Admins and the household's boards read it; it is written only by `save_weather()`. In the Realtime publication. |
| `audit_log` | `actor_type` (`admin`/`device`/`system`), `actor_id`, `action` (`insert`/`update`/`delete`), `entity_type`, `entity_id`, `chore_id?`, `diff jsonb`, `at` | Written only by the `trg_audit` triggers (`private.audit_row()`, §4.8) on every household table, so no route can skip it (D-39): inserts and deletes keep the row, updates keep the changed columns as `{from, to}`; hashes and timestamps are never copied. Admins of the household read it; nobody writes it directly. Rows about an item carry its `chore_id`, so a private item's history is visible only to those who can see the item (D-34). |
| `private.household_setup_code` | `code_hash` (PK), `created_at`, `expires_at`, `used_at`, `used_by`, `household_id` | One-time codes for creating a household (D-39), issued by the setup-code workflow for 24 hours. Only the SHA-256 of the code (upper-cased, separators removed) is stored. Not exposed through the API. |
| `job_run` | `job_type`, `target_id`, `started_at`, `finished_at`, `status` (`running`/`ok`/`error`/`skipped`), `stats jsonb`, `error` | One row per job per household per call, written by the job endpoint as service role (`running` before it answers, then the outcome); read by admins and the board, and summarized by `job_health()` (§4.7). `skipped` means nothing to do yet, or out of time with the rest left for the next call. |
| `private.heartbeat` | `source` (PK), `beat_at`, `beats` | Infrastructure only: the keepalive target that stops Supabase Free from pausing the project (`01` §9.10). Not exposed through the API; not tenant data. |
| `private.job_schedule` | `job_type` (PK), `cron`, `kind` (`http`/`sql`), `every_minutes`, `updated_at` | Infrastructure: mirrors `apps/web/lib/jobs/schedule.json`, written by the deploy with the pg_cron jobs (`01` §5.6); gives `job_health()` each job's cadence. Readable by signed-in users (schedules only, no data). |
| `private.app_error` | `occurred_at`, `request_id`, `method`, `route`, `kind` (`render`/`route`/`action`/`proxy`/`job`), `message` (scrubbed, at most 1000 characters), `digest`, `household_id?` | Infrastructure: server errors from Next.js `onRequestError` and failed jobs, kept longer than Vercel Hobby's one hour of logs, for System Health (WP-42). `household_id` is the household the error happened for (the job's, or the request's board or admin; D-42); errors on signed-out pages have none and appear on no household's page. No request body, no PII (NFR-05). Written only through `record_app_error()` by the service role; read only through `household_errors()`. |
| `private.usage_sample` | `taken_at`, `source` (`vercel`), `period_start`, `service`, `unit`, `account_quantity`, `project_quantity` | Infrastructure: the Vercel account's usage over the last 30 days for the services with Hobby limits, written daily by the usage workflow (`scripts/usage-sample.sh`), the account's total and this project's share. Read only through `system_usage()`; kept 90 days. |

**Planned (D-93, WP-68; not built):** `device.board_config.orientation`, `auto`, `landscape` or `portrait` (none is Automatic: the board follows its screen's shape), checked like `text_size`, and set by an admin like it; the snapshot's `device.orientation`, which the board applies before its first paint, as it does its text size.

### 3.2 Chores

| Table | Key columns | Notes |
|---|---|---|
| `chore` | `title`, `description`, `icon`, `kind` (`chore` routine / `task` to-do), `points`, `approval` (`inherit`/`required`/`none`), `schedule jsonb`, `due_time?` (household-local), `day_types text[]`, `visibility` (`family`/`private`), `created_by → auth.users`, `remind_lead_minutes?`, `lunch_days?` (`bring`/`buy`, WP-61), `start_date`, `end_date`, `archived_at` | One model for the whole family's list (D-30). A routine not done on its day becomes `missed`; a task, one-off or repeating, stays open and shows as overdue until done or cancelled (D-31). `due_time` orders and groups the day; it never changes scoring. |
| `chore_assignee` | `chore_id`, `member_id`, `remind?` | Any member, child or adult; several per item. All assignees share one occurrence per due date. |
| `tag` | `name` (unique per household, case-insensitive), `color` (brand token key), `icon` (brand icon key), `sort_order`, `archived_at` | Household-defined (D-33). Rules, filters and insights reference the id, so renaming or archiving never breaks a goal. |
| `chore_tag` | PK `(chore_id, tag_id)` | Tags on an item. |
| `chore_occurrence` | `chore_id`, `due_date`, `due_time?`, `kind`, `points_snapshot`, `requires_approval_snapshot` (resolved from the chore override and `approval_mode` at generation and whenever either changes, for `scheduled` occurrences only; check-offs already `pending_approval` stay in the queue, D-22), `status`, `done_by uuid[]`, `rewarded uuid[]`, `status_event_id`, `status_changed_at`, `finalized_at` | `UNIQUE (chore_id, due_date)`: one occurrence per item per due date, shared by its assignees. `done_by` and `rewarded` come from the folded event (who did it, and which of them earn rewards). **`status` is a persisted projection** of the event log, maintained by trigger and by the day-close job (§4.2). `status_event_id` has no FK (avoids a cycle). Index `(household_id, due_date, status)`. Snapshots protect history from later chore edits. |
| `chore_occurrence_assignee` | PK `(occurrence_id, member_id)`, `due_date`, `day_type` | Snapshot of who was responsible on that date, and each one's day type then, written by the generator; later assignee changes affect only occurrences nothing has happened to (D-45). Index `(household_id, member_id, due_date)`. |
| `v_member_occurrence` (view) | one row per occurrence and member: each assignee, plus anyone in `done_by` who was not assigned | `member_status` is the occurrence status, except `covered` when someone else did it; `credited` is true for members in `done_by`. Security invoker. Feeds the rules engine, daily summaries and My tasks. |
| `chore_completion_event` | see DDL §4.1 | **Append-only.** `done_by` records who did it; `rewarded` is computed on insert from each member's earns-rewards switch, so later switch changes never rewrite history. `batch_id` groups a bulk uncheck so it can be reviewed or reversed as one action (CHR-08). |

`chore_occurrence.status` values:

| Status | Meaning | Counts as done | Notes |
|---|---|---|---|
| `scheduled` | Open, due today or later | no | Initial value. |
| `completed` | Checked off, no approval needed | **yes** | Earns points. |
| `pending_approval` | Checked off, awaiting parent | no | Only when approval is required or flagged. |
| `approved` | Parent approved or admin-completed | **yes** | Earns points. |
| `rejected` | Parent rejected | no | Returns to open for the kid. Becomes `missed` at day-close if not redone (D-23). |
| `skipped` | Parent skipped | neutral | Excluded from numerator and denominator. |
| `missed` | Past due and never done | no (bad) | Routines only: set by the day-close job from `scheduled` or `rejected`; `finalized_at` is set at the same time. Shown only on past days, never on the board's today list. A task is never missed (D-31). |

Per member (`v_member_occurrence`), a done or pending occurrence is `covered` for an assignee who is not in `done_by`: neutral, like `skipped`. An open task whose due date (or due time today) has passed is shown as **overdue**; that is a display state of `scheduled`, not a stored status. A task completed after its due date is recorded as late (`credit_date` after `due_date`).

`schedule jsonb` shape (validated by zod):

```json
{ "freq": "daily|weekly|monthly|once",
  "interval": 1,
  "by_weekday": [1,2,3,4,5],
  "by_month_day": [1],
  "on_date": "2026-11-02" }
```

`day_types` is the allow-list of day types on which the chore applies (default: all). Example: homework chore = `{school_day}`.

**As built (WP-08, D-43):**
- `schedule`: `by_weekday` is ISO (1 = Monday … 7 = Sunday, as `resolve_day_type` uses), `by_month_day` 1–31, `interval` 1–52, `on_date` a real calendar date, and only the keys the frequency uses. The app checks it with zod (`lib/chores.ts`) and the database with `private.valid_schedule()`, a check constraint.
- `day_types` defaults to all five (`school_day`, `no_school`, `break`, `weekend`, `summer`); `due_time` is whole minutes; `title` 1–80 characters; `points` 0–1000; `icon` a brand icon name (default `list-check`).
- `created_by` is set from the session on insert (the seed names one) and never changes, except to clear it when that sign-in is deleted. `start_date` defaults to today in the household's time zone. Both by `private.chore_guard()`, which also lets only the creator change `visibility`; an item with no creator is claimed by the admin who changes it.
- `chore_assignee` and `chore_tag` carry `household_id` and reference `chore (household_id, id)`, `member (household_id, id)` and `tag (household_id, id)`, so a link never crosses households.
- `tag.name` is unique per household ignoring case, archived tags included; `color` is one of the sixteen member colors (`member-1`…`member-16`, D-70); `icon` is optional, any name in the icon set.
- An item, its assignees and its tags are saved by `public.save_chore()` (§4.8). Items and tags are archived, never deleted.
- [CHR-23] `public.do_chore_again(household, chore, on_date)` (WP-96): a done one-time item done again is a new one-time item on `on_date`, with the original's title, icon, kind, points, approval, time, days, assignment, lunch days, reminder lead, `opens` and visibility, its people not archived since and its active tags; the admin who calls it is its creator. Security invoker, so RLS applies; a repeating item (`chore_not_once`), another household's (`chore_not_found`) and no date (`chore_needs_date`) are refused. The original's occurrences, points and goal credit are not touched.

**As built (WP-09, D-45):**
- Occurrences are made by the database for today and the next 14 days, household-local (`private.household_today()`). The hourly `occurrence_gen` job calls `generate_household_occurrences()` for tomorrow to 14 days ahead; triggers re-plan at once when an item, its assignees, a member, a school year, a closure or a school profile changes (§4.7).
- An item is due on a date when its schedule falls on it (`private.schedule_matches()`), the date is within `start_date`..`end_date` (a one-off ignores `start_date`), it is not archived, and the day type of at least one active assignee is in its `day_types`. Intervals count from `start_date`; weeks are ISO; a monthly day past the end of a shorter month falls on its last day.
- Each assignee's day type on the date is kept in `chore_occurrence_assignee.day_type`, not one per occurrence, since a child at another school can have another day type on the same date (D-44).
- Re-planning changes only occurrences nothing has happened to (`scheduled`, `status_event_id` null), never a past one. After today they are replaced. Today's follow an item's own edit, or a member archived or restored, in place: same id, new points, time, approval and assignees, or removed if the item is no longer due today. A school-year change starts tomorrow (D-24). An open one-off task follows its date, so one entered after its date is made on that date and shows as overdue.
- Changing the household's approval switch re-resolves `requires_approval_snapshot` on every `scheduled` occurrence (D-22), and changing an item's own setting does the same for that item's (`trg_chore_approval`, WP-12). WP-09 re-resolved only those nothing had happened to, so an item a parent had unchecked kept the old setting. A check-off waiting for a parent keeps its flag.
- Both tables carry `household_id` and reference `chore (household_id, id)`, `chore_occurrence (household_id, id)` and `member (household_id, id)`. Admins and the board read them under the item's visibility; nobody writes them directly; they are not audited.

**As built (WP-43, D-47):**
- `chore.assignment` is `each` (everyone does their own) or `shared` (any one of them, D-30). The column defaults to `shared`, so items saved before WP-43 keep their behaviour. The item form starts a new chore as `each` and a new task as `shared` and always sends the mode; `save_chore()` given none keeps an item's mode (`shared` for a new one), so the app already in production behaves as before while a preview of this waits for approval (D-37).
- `chore_occurrence.member_id` is the person an `each` occurrence belongs to, and null for a shared one; it references `member (household_id, id)`. The key is `UNIQUE NULLS NOT DISTINCT (chore_id, due_date, member_id)`: one occurrence per item, day and person.
- An `each` item is due for a person on a date when its schedule and dates fall on it and that person's own day type is in its `day_types`, while they are an active assignee (`private.occurrence_due()`); a shared item is due as before (`chore_due_on`, any active assignee's day type). An `each` occurrence's snapshot is its own person.
- Re-planning (D-45) treats an occurrence of the other mode like one no longer due: after a mode change, today's untouched ones are replaced; one someone acted on stays, and the other mode is not added for that day, so it is never counted twice.
- Events, the fold, day close and `v_member_occurrence` are unchanged: an `each` occurrence is simply its person's. When someone else does it (an older sister makes her brother's bed), she is credited and it is `covered` for him.

**As built (WP-61, D-86):**
- `chore.lunch_days` is null (any day), `bring` or `buy`. Only an `each` item may have it (`chore_lunch_days_each`), since each child has their own lunch. `save_chore()` takes `lunch_days`; an edit that leaves it out keeps it.
- An `each` item with lunch days is due for a person on a date only when, besides the rules above, `lunch_mode(person, date)` equals it (`private.occurrence_due()`). `lunch_mode()` is null for an adult and on a day that isn't a school day for the child, so such an item never comes up for an adult, at a weekend, in a break or on a day off.
- A child's lunch changing re-plans their lunch-day items at once (`private.replan_lunch_days()`): a day's change (`trg_lunch_override_replan`, on insert, update and delete of `lunch_override`) from today when it is today's, else from tomorrow; a new usual week (`trg_member_lunch_replan`) from today. As everywhere, one already checked off stays. `trg_chore_replan` also fires on `lunch_days`.

### 3.3 Rewards

| Table | Key columns | Notes |
|---|---|---|
| `reward_goal` | `member_id?` (null = family goal), `title`, `description`, `image_path`, `reward_kind` (`item`/`experience`/`privilege`/`other`), `payout jsonb` (`{type:'custom'}` \| `{type:'points', amount}` \| `{type:'catalog_item', item_id}`), `start_date`, `end_date`, `rule_logic` (`all`/`any`), `each_child`, `status`, `achieved_at`, `redeemed_at`, `redeemed_by`, `celebrated_at`, `rules_version`, `archived_at` | `status`: `draft`, `scheduled`, `active`, `achieved`, `redeemed`, `expired`, `cancelled`. `each_child` (WP-82): a family goal every child meets, fixed once it starts. |
| `reward_rule` | `goal_id`, `rule_type` (`COUNT`/`STREAK`/`DAILY_ALL_DONE`/`POINTS`/`DAYS_DUE`/`PERIODS_WON`), `target`, `scope jsonb`, `params jsonb`, `weight`, `sort_order` | `scope`: `{ "all": true }` or `{ "chore_ids": [...], "tag_ids": [...] }`. Tags by id (D-33). `params.on_time`: `'due_time'` or `'HH:MM'` (WP-81); `weight` 1 to 100 on a goal with two or more rules that pays in steps. `PERIODS_WON` (WP-82): `params` `{goal_id, in_a_row}`, scope everything. |
| `reward_rule_progress` | `rule_id` PK, `goal_id`, `current_value`, `target_value`, `current_streak`, `best_streak`, `last_qualifying_date`, `is_met`, `computed_at`, `engine_version` | **Derived.** Rebuildable. |
| `reward_goal_progress` | `goal_id` PK, `pct`, `is_achieved`, `dirty`, `computed_at`, `engine_version`, `step`, `step_best`, `children` | **Derived.** `dirty` set by trigger. `children` (WP-82): an every-child goal's children, `[{member_id, contributes, outcome, pct}]`. |
| `reward_goal_event` | `goal_id`, `type` (`created`, `activated`, `rules_changed`, `achieved`, `unachieved`, `payout_reversed`, `payout_restored`, `needs_review`, `redeemed`, `expired`, `cancelled`, `recomputed`), `actor`, `payload jsonb`, `at` | Lifecycle log; drives celebrations and history. |
| `reward_goal_period` | `goal_id` + `start_date` PK, `end_date`, `outcome` (`open`/`won`/`missed`/`neutral`), `next_start`, `pct`, `days_due`, `days_done`, `days_missed`, `misses_allowed`, `days jsonb`, `n`, `won_at`, `celebrated_at`, `step`, `step_best`, `children` | **Derived** (WP-80; `step` WP-81; `children` WP-82, each child's period of an every-child goal, with their days). A repeating goal's periods, as the engine last worked them out; a won period is achievement `n` and keeps what it paid. |

**As built (WP-19, D-56).** Every goal table carries `household_id`; the derived and log tables reference `reward_goal (household_id, id)` and `reward_rule (household_id, id)`.

- `reward_goal`: `id` is made by the form, so a form sent twice saves one goal. `icon` (default `trophy`) and an optional photo in the shop's private `rewards` bucket (`{household}/{goal}/{file}`, D-53) say what it is, so there is no `reward_kind`. `payout` defaults to `{type: 'custom'}`. **As built (WP-39):** `save_goal()` takes `payout`: `{type: 'points', amount}` (1 to 10,000) or `{type: 'catalog_item', item_id}` (the household's, not archived unless it is already the goal's; a child's goal only); left out, a goal keeps its own. A change is logged with the edit (`payload.payout` from and to) and refused once the goal has finished. `needs_review` is raised with `payload.why`: `reward_given` (its shop reward was given, then the goal was undone) or `undone` (redeemed, then no longer met). It also has `achievement_count` (n of the latest achievement), `needs_review`, `created_by` and `updated_at`. A new goal is `scheduled`, and the engine starts it on its start date. `draft` is allowed but nothing makes one yet.
- `reward_rule`: `target` is 1 to 100 000. `save_goal()` stores `scope` as `{all: true}` or sorted, distinct `tag_ids` and/or `chore_ids` of the household. A STREAK's `params` are `{grace_per_week}` (0 to 3, default 1), so an unchanged rule list compares equal.
- `reward_goal_progress`: also `marked_at` (the last mark, so a save clears only marks made before its read), `rules_version` (the goal's, as computed) and `computed_at` (null until the first evaluation). `pct` is `numeric(5,2)`.
- `reward_rule_progress`: also `pct`. For a repeating goal, the period going now (or its last).
- **Steps (WP-81, D-124).** `reward_goal.payout` for points may hold `steps` (`[{misses, amount}]` or `[{at, amount}]`, checked by `private.clean_goal_steps()`); a newly won period or reached goal pays its step's points (`private.pay_goal_step()`), keeps the step (`reward_goal_period.step`, `reward_goal.paid_step`), and a later step change settles the difference once (`private.settle_goal_to()`, event `step_changed`).
- **Perfect periods, and every child (WP-82, D-103, D-126).** A `PERIODS_WON` rule counts the periods of `params.goal_id`: a repeating goal of the same person (or the family's), not the goal itself and not one with a `PERIODS_WON` rule; a goal another goal counts keeps repeating (`rule_source`). Only periods starting on or after the counting goal's start date count. `goal_facts()` gives them as `sources` (`private.goal_sources()`); a statement trigger on `reward_goal_period` marks the goals counting a changed goal (`private.mark_counting_goals_dirty()`), and `goals_to_evaluate()` lists them last. `reward_goal.each_child` (a family goal only, without steps or a `PERIODS_WON` rule, fixed once started: `each_child_family`, `each_child_steps`, `each_child_counted`, `each_child_fixed`) gives the engine the children who earn rewards (`members`, `private.goal_children()`); each child's period is kept in `children` (a day with nothing due named by the child's day type); a won period, or a reached one-off goal, pays the points to the children with something due and to no one else (`private.pay_goal_children()`, `private.goal_payees()`), and a parent's fix that changes who had something due settles the difference once (event `payees_changed`).
- **Repeating goals (WP-80, D-101, D-123).** `reward_goal.repeats` is `none`, `week` (the household's week, from `week_start`), `month` (the calendar month) or `term` (the child's school year's terms, `member_school_year()` when each term starts; the household's default year for a family goal); fixed once the goal starts (`repeat_fixed`). `periods_from`: periods starting before it keep the outcome they had when the rules last changed (the period going now, or the next when that one was won). A `DAYS_DUE` rule ("every day it's due") is only on a repeating goal (`rule_repeat`); its `target` is stored as 1 and its `params` are `{misses_allowed}` (0 to 3, default 0, `rule_misses`). `reward_goal_period` holds each period: its days cut to the goal's dates; for the first `DAYS_DUE` rule the days due, done and missed and the misses allowed; for a week, `days` (`[{date, mark, day_type}]`, `mark` one of `done`, `missed`, `open`, `today`, `later`, `none`; `day_type` for a day with nothing due); `n`, `won_at` and `celebrated_at` while won. The goal itself stays `active` until its end date (never `achieved`), and `achievement_count` counts its won periods. Parents and boards read it (RLS); only `save_goal_evaluation()` writes it; it is in the `supabase_realtime` publication.
- `reward_goal_event`: also `edited` (name, description or picture only). `actor_type` is `admin` or `system`.
- **Access.** Parents read all five tables. Boards read goals, rules and both progress tables (for WP-20), not the log. Only the functions in §4.7 write. Goals are never deleted (cancelled instead). A parent's goal and rule changes are audited (`audit_row`).

### 3.3b Points economy and streak history

| Table | Key columns | Notes |
|---|---|---|
| `points_ledger` | `member_id`, `entry_type` (`earn`/`reversal`/`bonus`/`spend`/`refund`/`adjustment`/`penalty`/`penalty_payback`), `penalty_id?`, `penalty_payback_id?`, `amount` (signed, never 0), `occurrence_id?`, `redemption_id?`, `goal_id?`, `goal_n?`, `reason`, `dedupe_key` (unique), `created_by_type`, `created_by`, `created_at` | **Append-only.** Balance is a sum. Each rewarded member holds a done occurrence's points, and nobody holds a not-done one's (D-32, D-49). A reversal after a spend may take the balance negative; the board shows it as points to earn back (R-12). **As built (WP-16):** without `redemption_id` and `goal_id`, which arrive with redemptions (WP-18) and goal payouts (WP-30); `created_at` is the posting time (`clock_timestamp()`), so entries keep their order within a transaction. |
| `penalty_reason` | `name` (1–80, one of a name at a time), `unit` (`points`/`money`), `amount` (points, or cents), `removed_at?`, `created_by`, `created_at` | The household's penalty reasons (WP-120, D-154): what a parent picks from, each with its default amount. Removed, not deleted: a penalty given with it keeps its reason. Audited. §4.2c. |
| `penalty` | `member_id`, `reason_id?`, `reason` (copied), `unit`, `amount`, `given_by`, `given_at`, `dedupe_key` (unique), `taken_back_at?`, `taken_back_by?` | A penalty a parent gave (WP-120, D-154, D-156). In points it is a `penalty` ledger entry, taken at once; in money it is owed until paid. Changes once, when taken back. §4.2c. |
| `penalty_payment` | `penalty_id`, `amount` (cents), `recorded_by?`, `recorded_at`, `dedupe_key` (unique), `payback_id?` | Money paid outside FamilyWise against one money penalty (WP-120). Append-only. §4.2c. A goal's payback is payments by nobody with `payback_id`, posted again negative when the win is undone (WP-122, §4.2e). |
| `penalty_payback` | `rule_id`, `member_id`, `goal_id`, `goal_n` (unique with the rule, person and goal), `period_start?`, `period_end?`, `unit`, `amount`, `paid_at`, `taken_back_at?` | One goal win's payback on a penalty rule and person (WP-122, D-158): never more than was owed. Changes once, when the win is undone. §4.2e. |
| `penalty_rule` | `name` (1–80), `reason_id`, `unit` (the reason's), `amount` (per miss), `max_amount`, `scope` (`items`/`tag`/`all`), `tag_id?`, `start_date`, `end_date`, `accrued_through?`, `created_by`, `payback_goal_id?`, `payback_amount?` | A parent's penalty rule (WP-121, D-154, D-157): each miss of a linked chore by one of its people, judged at day close between its dates, adds its amount up to its max. Audited. §4.2d. |
| `penalty_rule_member` | PK `(rule_id, member_id)` | Who a penalty rule is for (WP-121). §4.2d. |
| `penalty_rule_chore` | PK `(rule_id, chore_id)` | The chores a rule links, when it counts chosen items (WP-121). §4.2d. |
| `reward_catalog_item` | `title`, `description`, `icon`, `image_path`, `cost_points`, `stock?`, `weekly_limit?`, `active`, `sort_order`, `archived_at` | Admin-defined reward and activity inventory (arcade-style prizes). **As built (WP-18):** `image_path` is `{household}/{item}/{file}` in the private `rewards` Storage bucket; `stock` counts requests waiting, approved and given (a denial or cancel frees one); `weekly_limit` is per child per household week. RLS: the household's admins read, add and change it (never delete; archive); its boards read it. |
| `redemption` | `id` (client uuid), `member_id`, `catalog_item_id`, `cost_snapshot`, `status` (`requested`/`approved`/`denied`/`fulfilled`/`cancelled`), `requested_at`, `decided_at`, `decided_by`, `fulfilled_at`, `note` | Approval posts the `spend` entry. A request is accepted only if balance minus open requests is at least the cost. **As built (WP-18):** also `requested_by_type` (`device`/`admin`), `requested_by` and `cancelled_at`. Changed only by the functions in §4.2b; the household's admins and boards read it. `points_ledger.redemption_id` names a spend's or refund's redemption, and every spend and refund has one. **As built (WP-39):** `goal_id` and `goal_n` name the goal and achievement that paid it (one per achievement, unique); `cost_snapshot` is 0 for those and above 0 for every other; `requested_by_type` may be `system`. A goal's reward is approved at once, and a parent cancelling it refunds nothing. |
| `points_rule` | `rule_type` (`streak_bonus`/`all_done_bonus`), `params jsonb`, `bonus_points`, `active` | P2 bonus automation (PTS-05). **As built (WP-30, D-57):** `streak_days` (2 to 365, set for a streak bonus and only then) in place of `params`; `bonus_points` 1 to 1,000; `counts_from` (days before it never pay); `active`; `archived_at`; `created_by` (the parent). RLS: the household's admins read, add and change it (never delete; archive). `points_ledger.points_rule_id` names the rule a `bonus` was paid by (only on bonuses). |
| `wishlist_pin` | PK `member_id`, `household_id`, `catalog_item_id`, `pinned_at`, `pinned_by_type` (`device`/`admin`), `pinned_by` | **WP-30 (PTS-06, D-57).** The one reward a child is saving for. Changed only by `pin_wish()`; the household's admins and boards read it; in Realtime. |
| `member_daily_summary` | PK `(member_id, summary_date)`, `scheduled_count`, `done_count`, `missed_count`, `skipped_count`, `covered_count`, `points_earned`, `day_class` (`good`/`bad`/`neutral`), `finalized_at` | One row per member per day, for every member, written by day-close. Day classes use routines only; tasks count toward `done_count` on their credit date and never make a day bad. Feeds heatmaps and insights (RWD-11/12). Rebuildable. |
| `streak_segment` | `member_id`, `kind` (`good`/`bad`), `start_date`, `end_date?` (null = ongoing), `length_days`, `engine_version` | Raw runs of consecutive good or bad days, **no grace applied**. Goal streaks (with grace) are computed separately by the rules engine. Rebuildable. |
| `private.member_history_dirty` | `member_id` (PK), `household_id`, `marked_at` | Members whose history must be rebuilt: marked by `trg_occurrence_history_dirty` when an occurrence they are in changes, cleared by `save_member_history()` (WP-17). |

**As built (WP-17, D-55).** Both carry `household_id` and reference `member (household_id, id)`. `member_daily_summary` is keyed `(member_id, summary_date)`; `day_class` is also `open` for a past day still waiting for a parent (D-51), and `computed_at` changes only when a row's values do. `streak_segment` is keyed `(member_id, start_date)` (runs never overlap; at most one with no end). Rows run through the household's yesterday: today is never stored. `private.member_history_dirty` (one row per marked member) is filled by `trg_occurrence_history_dirty` and emptied by a save. Parents read both tables; a board reads `streak_segment` for its household (the flame); only the functions in §4.7 write.

### 3.4 Calendar

| Table | Key columns | Notes |
|---|---|---|
| `calendar_source` | `name`, `type` (`ics`/`caldav`), `url_secret_id`, `username_secret_id?`, `color`, `show_on_board`, `sync_interval_minutes` (default 15), `status` (`pending`/`ok`/`error`/`disabled`), `last_synced_at`, `last_success_at`, `last_error`, `etag?`, `content_hash?`, `sync_token?` | Secrets only by Vault ID. iCloud ignores conditional requests, so the sync compares `content_hash` itself to skip unchanged files (SPIKE-02, D-63). |
| `calendar_event` | `source_id`, `ical_uid`, `recurrence_id?`, `title`, `location?`, `start_at`, `end_at`, `all_day`, `tz`, `rrule?`, `synced_at` | `UNIQUE (source_id, ical_uid, recurrence_id)`. Descriptions/notes and attendees are **not stored**; the place is (WP-52, D-82). |
| `calendar_member` | `calendar_id`, `member_id`, `UNIQUE (calendar_id, member_id)` | Who a calendar is for (CAL-09): none is the whole family. As built (WP-50, D-122): `household_id`, RLS read by the household's admins and boards, written only by `save_calendar()`; a person removed for good leaves by cascade, someone archived stays; audited and in Realtime. Each calendar's one person (`calendar_source.member_id`) carried over by `private.carry_calendar_members()`. The contract (`20261016135756_calendar_people_contract.sql`) dropped `member_id`, the one-person save and the carry-over, after `private.assert_calendar_people_carried()` confirmed every calendar's person was in `calendar_member` (it refuses, `P0001` `people_not_carried`, otherwise; quiet once the column is gone). |
| `device_calendar` | PK `(device_id, calendar_source_id)`, `visible` | Which calendars each board shows (CAL-05). `calendar_source.show_on_board` is the default for a board with no rows. As built (WP-23, D-65): no `color_override` (a calendar has one color on every board). |
| `calendar_event_instance` | `event_id`, `source_id`, `instance_start`, `instance_end`, `all_day`, `local_start_date`, `local_end_date`, `title`, `location?`, `changed` | Expanded window (today−7d .. today+120d). Board queries only this table. |

**As built (WP-22, D-63).** `calendar_source` also has `household_id`, `created_at` and `updated_at`; `name` is 1–40 characters, `color` one of the sixteen member colors (default `member-6`, D-70), `member_id` an optional member of the household (cleared if the member is deleted; dropped by WP-50's contract, its people in `calendar_member`), `sync_interval_minutes` 15–1440, and `status` is `pending` until its first sync, then `ok` or `error` (`disabled` is kept for later). `content_hash` is the sha256 of the window's first day, the household's zone and the file: the same hash means the same events, so the sync skips parsing and writing, and a new day re-expands. `etag` is kept for reference (iCloud ignores conditional requests). The link is only in Vault, as `familywise_calendar_<id>`. `calendar_event` has `household_id`, `synced_at` and no `location`, `is_cancelled` or `content_hash`: only events with an instance in the window are kept, cancelled ones have none, and places are personal (NFR-05, `01` §5.4); `recurrence_id` (the original start, as `start` is written) is set for an instance moved or edited on its own, and `(source_id, ical_uid, recurrence_id)` is unique with nulls not distinct. `calendar_event_instance` has `household_id`, no `location`, and `changed` (moved or edited on its own); `local_end_date` is its last day (inclusive): an all-day event's end date less one, a timed event's day just before its end in the household's zone. Indexes `(household_id, local_start_date)`, `(source_id, instance_start)` and `(event_id)`.

**As built (WP-52, D-82): an event's place.** `calendar_event` and `calendar_event_instance` gain `location` (text, at most 300 characters, null when the event has none): the event's `LOCATION`, its lines joined and trimmed; an instance moved or edited on its own keeps its own, as its title does. `save_calendar_sync()` takes `location` on events and instances (a sync that sends none stores null, as the app before WP-52 did) and `board_calendar()` returns it with each event. Notes, links, people, alarms and Apple's map coordinates are still never stored (pgTAP `380_calendar_location`).

RLS: the household's admins read all three. A board (WP-23) reads its household's `calendar_source` rows (names and colors; the links stay in Vault) and only the `calendar_event_instance` rows of the calendars it shows (`private.calendar_on_board()`); not `calendar_event`. Nobody writes them directly: every change goes through these functions (`SECURITY DEFINER`, `search_path = ''`).

| Function | Who may call it | What it does |
|---|---|---|
| `public.save_calendar(household, source, name, url, color, members, show_on_board)` | the household's admins | (WP-50; `save_calendar_source()` with one `member` until its contract.) Adds a calendar (`source` null; the link required) or changes one. A link given (https, at most 2,000 characters, else `22023` `bad_link`) is written to Vault, or replaces the old one in place, and resets `status` to `pending`, `last_error`, `etag` and `content_hash` (the last good events stay until the next sync). A link left null keeps it. Another household's calendar is `P0002` `not_found`. Returns the calendar's id. Its people (`members`, none for the whole family) are written to `calendar_member`. Audited: adding, removing, and changing the name, color or board default (not each sync), and each person added or taken off. |
| `public.remove_calendar_source(source)` | the household's admins | Deletes the calendar, its events and instances; `trg_calendar_source_secrets` deletes its Vault secret (also when its household is deleted). |
| `public.calendar_sources_due(household, now)` | service role only (the `calendar_sync` job) | The household's `ics` calendars not `disabled` and not tried within their interval less 3 minutes, least recently tried first: `[{id, name, content_hash, timezone, url}]`, the link read from Vault. |
| `public.save_calendar_sync(source, result)` | the service role, and the calendar's household admins (saving a link syncs it at once, D-63) | Stores one sync under a lock on the calendar's row. `{ok: false, error}`: `status` `error` and the error (300 characters at most), events untouched. `{ok: true, unchanged: true, content_hash, etag}`: only when the hash is the stored one, else `22023` `bad_sync`; `status` `ok`. `{ok: true, content_hash, etag, events, instances}`: events upserted by `(ical_uid, recurrence_id)` and those not sent deleted, instances replaced, all-day dates read in the household's zone; more than 5,000 events or instances is `too_many`, an instance whose event wasn't sent is `bad_sync`, and either changes nothing. Returns `{status: synced, events, instances}`, `{status: unchanged}` or `{status: error}`. |
| `public.set_board_calendars(device, calendars)` | the household's admins (WP-23) | Saves a board's own choice: one `device_calendar` row per calendar of the household, `visible` for those in `calendars`, written only where it changes. From then the board shows exactly those; a calendar connected later has no row and stays off it. A board that isn't active, or another household's, is `42501`. Returns `{shown, hidden}`. Audited. |
| `public.board_calendar(from, to)` | an active board (security invoker, under its RLS); null for anyone else | The calendars the board shows (`{id, name, color, member_ids, status, last_success_at}`, oldest first; `member_ids` a calendar's people still in the family in the board's order since WP-50, its `member_id` gone with the contract) and their events touching the household-local dates `from`..`to` (`{id, calendar_id, title, location, all_day, start, end, start_date, end_date, changed}`, by day, all-day first, then by start; `location` since WP-52). 1 to 62 days, else `22023` `bad_range`. A board shows a calendar by its own choice once one is saved, else by `show_on_board` (`private.calendar_on_board(device, source)`). |

### 3.5 School year and day context

| Table | Key columns | Notes |
|---|---|---|
| `school_year` | `name`, `school_name?`, `start_date`, `end_date`, `is_default`, `archived_at` | Multiple years allowed. Several may be defaults if their dates don't overlap (D-44). Archived, never deleted. |
| `school_term` | `school_year_id`, `name`, `start_date`, `end_date` | Informational and available as reward-window presets. |
| `school_closure` | `school_year_id`, `name`, `start_date`, `end_date`, `closure_type` (`break`/`holiday`/`teacher_day`/`snow_day`/`other`) | `break` → day type `break`; others → `no_school`. |
| `member_school_profile` | `id`, `member_id`, `school_year_id`, `lunch_defaults jsonb` (`{"mon":"buy","tue":"bring",...}`), `menu_source_id?` | Which school year a member follows instead of the default (any member), per year. Drives buyer/bringer defaults (WP-26); `menu_source_id` arrives with menus (WP-27). |

**Day-type resolution** (`resolve_day_type`), precedence top to bottom:

| # | Condition | Day type |
|---|---|---|
| 1 | Saturday or Sunday | `weekend` |
| 2 | Inside a `break` closure | `break` |
| 3 | Inside any other closure | `no_school` |
| 4 | Inside the member's school year | `school_day` |
| 5 | Otherwise | `summer` |

The result is computed, never stored per day (the occurrence stores a snapshot of the type it was generated under). A member without a school profile, usually an adult, follows the household's default school year, so a parent's "pack lunches on school days" works. A shared item is generated for a date when its day-type filter matches for any assignee.

**As built (WP-21, D-44):**
- A member's school year on a date (`member_school_year`) is the one they are assigned to that covers the date, else the household's default that covers it; none means summer. So a child with a profile for one school follows the default again outside that school's dates, and next year's default applies from its first day.
- Default years may not overlap (`default_year_overlap`); a member follows one school year on any date (`profile_overlap`); terms and closures sit inside their year (`outside_school_year`), and a year's dates can't shrink past them (`year_excludes_dates`). Guards are triggers; errors carry the hint.
- An archived year no longer applies; its members fall back to the default.
- `chore_day_type_matches(chore, date)` is the day-type half of generation: true when any active assignee's day type is in the item's `day_types` (WP-09 counts only active members). The generator (WP-09) adds the schedule and re-plans from tomorrow when a year, closure or profile changes (D-24, §3.2).

When a closure or school year changes, the generator re-resolves and regenerates `scheduled` occurrences for dates **after today** only. Today's occurrences and the past are never touched (D-24).

### 3.6 Meals and school menu

| Table | Key columns | Notes |
|---|---|---|
| `meal` | `name`, `description`, `meal_types text[]`, `tags text[]`, `recipe_url`, `ingredients jsonb default '[]'`, `image_path`, `archived_at` | `ingredients` is carried now so a grocery list (MEAL-07) is additive later. |
| `meal_plan_entry` | `plan_date`, `slot` (`breakfast`/`snack`/`lunch`/`dinner`), `sort_order`, `meal_id?`, `free_text?`, `notes` | Check: `meal_id IS NOT NULL OR free_text IS NOT NULL`. Multiple rows per slot allowed (snacks). Its people are in `meal_plan_entry_member` (WP-62). |
| `meal_plan_entry_member` | `entry_id`, `member_id` | An entry's people (WP-62, D-87); none is the whole household. Key `(entry_id, member_id)`. |
| `lunch_override` | `member_id`, `date`, `mode` (`buy`/`bring`), `menu_item_ref?` | `UNIQUE (member_id, date)`. |
| `member_lunch` | `member_id` (one per child), `defaults jsonb` (`{"mon":"buy",…}`, Monday to Friday; none set is bring) | A child's usual lunches (WP-26, D-78), whatever school year they follow. |
| `lunch_request` | `member_id`, `lunch_date`, `mode`, `choices jsonb`, `status` (`waiting`/`approved`/`kept`), `requested_by → device`, `open_until`, `decided_by`, `seen_at` | A child's change from the board, waiting for a parent (WP-49, D-95). `UNIQUE (member_id, lunch_date)`. |
| `lunch_choice` | `member_id`, `lunch_date`, `section`, `options int[]`, `names text[]`, `chosen_by_type`, `chosen_by`, `approved_by` | A buy day's picks, a row a section (WP-49, D-95). PK `(member_id, lunch_date, section)`. |
| `menu_source` | `name`, `adapter` (`nutrislice`/`schoolcafe`/`linq`/`csv`/`manual`), `config jsonb`, `status`, `last_fetch_at`, `last_success_at`, `last_error`, `fetch_window_days` (28) | Adapter is selected by `adapter`; config is adapter-specific. |
| `school_menu_day` | `menu_source_id`, `menu_date`, `meal_service` (`breakfast`/`lunch`), `items jsonb`, `no_service bool`, `origin` (`adapter`/`csv`/`manual`), `is_override`, `fetched_at`, `content_hash` | `UNIQUE (menu_source_id, menu_date, meal_service)`. Adapter refresh **never** overwrites `is_override = true`. |

**As built (WP-25, D-77).**

- `meal`: `name` (1 to 80, one of a name at a time among those not archived, whatever its capitals), `description` (up to 300), `icon` (default `utensils`), `meal_types` (any of `breakfast`, `snack`, `lunch`, `dinner`; none means any), `recipe_url` (a web link, up to 500), `ingredients` (an array, empty until MEAL-07), `archived_at`, `created_at`, `updated_at`. No `tags` or `image_path` yet. A parent adds and changes meals through RLS; none is deleted.
- `meal_plan_entry`: `id` made by the form (adding twice adds once), `plan_date`, `slot`, `sort_order`, `member_id` (null: everyone; empty since WP-62, below), exactly one of `meal_id` and `free_text` (1 to 80), `notes` (up to 200), `created_by`, `created_at`. Indexed on `(household_id, plan_date, slot, sort_order)`.
- `add_meal_entry(entry jsonb)` adds last in its slot (a meal and a person of the household, neither archived); `move_meal_entry(id, ±1)` writes the slot's order afresh with the entry one place earlier or later; `update_meal_entry(entry jsonb)` (WP-76, D-111) changes an entry in place, as `add_meal_entry()` takes it: its id and, in the same day and slot, its `sort_order` stay; moved to another day or slot it goes last there; its people are replaced; a meal or person archived since may stay on it, a new one must not be archived; it returns `{id, sort_order}`; `copy_meal_week(household, from, to, 'skip' | 'overwrite')` copies each day and slot the source week has to the same day of the destination week, keeping or replacing a destination slot that already has something, one copy at a time per household, and returns `{copied, skipped, replaced}`. A parent removes an entry through RLS. Only a parent of the household may; its boards read both tables.

**Effective lunch mode** for member *m* on date *d*:

```
if resolve_day_type(m, d) <> 'school_day'  -> none
else coalesce(lunch_override(m, d).mode,
              member_school_profile.lunch_defaults[weekday(d)])
```

**As built (WP-26, D-78).** The usual lunches live on the child, not the school profile: `member_lunch` (`member_id`, `defaults` `{mon … fri: 'buy' | 'bring'}`; none set is bring). `lunch_override` is as above (`lunch_date`, `mode`, `created_by`), and holds only differences from the usual. `public.lunch_mode(member, date)`: null for an adult or a day that isn't a school day for the child, else the change or the usual. `set_lunch(member, date, mode)` (a school day only; the usual removes the change) and `set_lunch_defaults(member, defaults)` (also removes later changes that now match) are a parent's; `lunch_week(household, from)` gives each child's seven days (day type, mode, changed) to a parent or a board. Since WP-113 it works out each child's day type once a day, in a lateral that `offset 0` keeps from being copied into each use, and the mode from it as `lunch_mode()` would (D-143): before, Postgres pulled the call up into each of its seven uses, so a week of two children ran `resolve_day_type()` 112 times, not 14. `public.db_probe()` (`select 1`, callable by anyone) is only for the preview's `GET /api/health/db`, which times it.

A chore can follow a child's lunch (WP-61, D-86): `chore.lunch_days` makes an `each` item due only on that person's bring days or buy days, and a change to their lunch re-plans it at once (§3.2).

**As built (WP-62, D-87): a meal for any mix of people.**
- `meal_plan_entry_member` (`household_id`, `entry_id`, `member_id`; key `(entry_id, member_id)`; both foreign keys within the household; it goes with its entry): an entry's people; no rows is everyone. RLS: the household's parents and boards read it; nobody writes it but the functions. Audited. Not in Realtime: it is written with its entry, in one transaction, so the entry's change tells the boards.
- `private.carry_meal_people()` carried each entry's one person over from `meal_plan_entry.member_id` and emptied it; the check `meal_plan_entry_member_id_moved` holds it empty. The column stays for the app deployed before WP-62, and a later migration drops it.
- `add_meal_entry()` takes `member_ids` (a list; a single `member_id` is still read as a list of one), each the household's and not archived; the admin form sends everyone ticked as none. `copy_meal_week()` copies each entry's people with it. `board_snapshot()`'s `meals.entries[]` gives `member_ids` (and `member_id`, the one person when there is exactly one, for a board still on the app before WP-62).

**As built (WP-64, D-94): the school menu by section, as options.** Migration `20261014152244_menu_options.sql`:
- `school_menu_day.items[]` is `{name, section?, option?}`: `section` is the title as the menu writes it ("Choice of Entree", up to 60 characters), `option` the option's number within its section, from 1 to 60; a side ("with") shares its option's number. "or" and "with" are not stored as items. `private.menu_items()` keeps `option` and refuses anything but a whole number from 1 to 60 (`bad_menu`). Items stored before have no `option`; the app reads them by the same rules (`lib/menu/sections.ts`).
- `lunch_week()` gives each child's `menu_name` and the day's menu on every day with a school lunch, buy or bring (before: buy days only), for the board's Meals screen; the app still shows a child's menu only on the days they buy.
- Each Nutrislice source's `content_hash` was cleared once, so its next fetch writes its days again with options.
- Tests: pgTAP `420_menu_options.test.sql` (12); `360_school_menus.test.sql`'s day with no menu.

**As built (WP-49, D-95): next week's lunches picked on the board.** Migration `20261014172043_lunch_picks.sql`:
- `lunch_request` (`household_id`, `member_id`, `lunch_date`, `mode`, `choices jsonb` `[{section, options, names}]`, `status` `waiting`/`approved`/`kept`, `requested_by → device`, `requested_at`, `open_until` (the day's cut-off), `decided_by`, `decided_at`, `seen_at`; one a child and day): a child's change from the board, waiting for a parent. Past its cut-off a waiting request is dropped: not listed, counted or approved, and the day stays as it was.
- `lunch_choice` (`household_id`, `member_id`, `lunch_date`, `section` ('' for a menu without sections), `options int[]`, `names text[]` (as picked), `chosen_by_type` `admin`/`device`, `chosen_by`, `approved_by`, `chosen_at`; key `(member_id, lunch_date, section)`): a buy day's picks, a row a section. The names are kept so a menu changed after a pick can be seen (the app marks it **Menu changed**).
- `household_settings.lunch_cutoff` (`time`, default 08:00, household time; `set_lunch_cutoff()` also moves the cut-off of requests still waiting). `chore.opens` (`'lunches'` or null; a parent sets it through RLS).
- `request_lunch(member, date, mode, choices)`, the board's: a school day before its cut-off and at most three weeks ahead; picks checked against the day's menu by `private.lunch_picks()` (the section on the menu, each option on it when the menu has options, one option where the title says "Choice of", none on a bring day). The day as it already is takes back what waited; anything else waits, replacing what waited.
- `decide_lunch_requests(ids, approve)`, a parent's: approved, the day becomes the request (`set_lunch()`, then its picks); kept, it stays. A request past its cut-off is counted as expired. `lunch_requests_waiting(household)` lists them for Today; `seen_lunch_week(member)`, the board's, marks a parent's "kept" seen.
- `set_lunch_choices(member, date, choices)`, a parent's, on a buy day, any day; it and `set_lunch()` replace a request waiting for the day. `set_lunch()` and `set_lunch_defaults()` drop the picks of a day that becomes bring.
- `lunch_week()` gives each day `open`, `open_until`, `choices` (a buy day), `request` (waiting before its cut-off, or kept and not yet seen, with who kept it) and `by_board`.
- Both tables: RLS select for the household's parents and boards, writes only through the functions, audited, and in Realtime.
- [CHR-20] `private.approvals_waiting()` counts `lunches` (a request waiting since the last alert, before its cut-off); `approvals_line()` says "2 lunch changes"; an alert with any opens Today.
- Tests: pgTAP `430_lunch_picks.test.sql` (48); `070_board_snapshot.test.sql` (the publication) and `150_board_today.test.sql` (`opens`).

If the effective mode is `buy`, the board shows `school_menu_day` for `(menu_source, d, 'lunch')`; if `bring`, it shows the planned `meal_plan_entry` for the lunch slot.

**As built (WP-27, D-79).**

- `menu_source`: `name` (1 to 40), `adapter` (`nutrislice`, `csv` or `manual`; it keeps its kind), `config` (Nutrislice: `{district, school, menu_type}` as in the menu's address, plus the `school_name` and `menu_type_name` the picker showed; nothing for the others), `status` (`pending`, `ok`, `error`), `last_fetch_at`, `last_success_at`, `last_error`, `content_hash`. The window is a fixed 28 days, so there is no `fetch_window_days`.
- `school_menu_day`: `menu_date`, `meal_service` (`lunch`; `breakfast` is allowed for later), `items` (`[{name, section?}]`, up to 60, names up to 120), `no_service` and `note` (a holiday), `origin` (`adapter`, `csv`, `manual`), `is_override` (a parent's own, from a file or typed in), `fetched_at`. `UNIQUE (source_id, menu_date, meal_service)`.
- A child's menu is `member_lunch.menu_source_id` (set with `set_child_menu()`; removing the source unlinks them), not `member_school_profile.menu_source_id`, so it sits with their usual lunches (D-78).
- `save_menu_source()` adds or renames a source and changes a feed's settings (new settings wait for the next fetch); `remove_menu_source()`; `save_menu_days(source, days, 'csv' | 'manual')` stores up to 120 days as the parent's own; `clear_menu_day()`; `menu_sources_due()` (service role) and `save_menu_fetch()` (the job, or an admin adding a feed): a feed's days in its window, never over a parent's own, its dropped days removed, days over 60 days old dropped; a failure changes only the status and error.
- `lunch_week()` now gives each child's `menu_source_id` and, on a day they buy, that day's `menu` (`{items, no_service, note, own}`, or null).
- Parents and the household's boards read both tables; every change goes through the functions. A parent's own days and the source's name and settings are audited, the feed's days are not.

### 3.7 Reminders

| Table | Key columns | Notes |
|---|---|---|
| `reminder_preference` | PK `member_id`, `enabled` (default false), `default_on` (bell on for new items), `default_lead_minutes` (0, 15, 60 or 1440), `morning_time` (default 08:00), `digest_time?` (null = off), `quiet_start?`, `quiet_end?`, `hide_private_titles` (default true), `approval_alerts` (default true), `approvals_on_at?` | One row per adult with a login (D-35). Readable and editable only by that person. |
| `push_subscription` | `member_id`, `user_id → auth.users`, `endpoint` (unique), `p256dh`, `auth_secret`, `device_label`, `last_success_at`, `failure_count` | One per device and browser. Readable only by its owner; the reminders job reads it as service role. Deleted when the push service answers 404 or 410. |
| `reminder_delivery` | `occurrence_id?`, `member_id`, `kind` (`due`/`digest`/`approval`), `scheduled_for`, `waiting_from?`, `waiting_to?`, `sent_at?`, `status` (`held`/`sent`/`skipped`/`failed`), `dedupe_key` (unique) | One row per reminder per person (`due:{occurrence}:{member}`, `digest:{member}:{date}` or `approval:{member}:{run}`), inserted before sending so a retry never sends twice. Readable only by that person. Pruned after 90 days. |

**As built (D-88, WP-63): approval alerts.** `reminder_preference.approval_alerts` (boolean, default true) and `reminder_delivery.kind` `approval` (no `occurrence_id`; dedupe key `approval:{member}:{run}`; `waiting_from` set exactly for `approval`, `waiting_to` when it is claimed), so a parent gets at most one alert per run for check-offs (`pending_approval`, by `status_changed_at`) and reward requests (`requested`, by `requested_at`) that became waiting in (`waiting_from`, `waiting_to`]: from the latest of their last alert's `waiting_to`, when they turned Approvals on (`approvals_on_at`: set by `trg_reminder_preference_approvals_on` whenever `enabled` and `approval_alerts` become both true; rows already on at the migration count from then) and two hours ago. One held stops another being planned, and the claim closes the window, so each thing is in one alert only. A held one with nothing still waiting is skipped (`nothing_waiting`); one claimed with Approvals off is skipped (`approvals_off`). `private.approvals_waiting(household, member, from, to)` (security definer) returns, per child, the check-offs and requests still waiting that the parent may see (a private item: its creator or its people; never one they checked off, nor a request they made in the admin app); `private.approvals_line(waiting)` words it. Neither is granted to anyone but the job's functions.

**As built (D-119, WP-92): at once.** `trg_chore_occurrence_alert_now` (status becomes `pending_approval`), `trg_redemption_alert_now` (`requested`) and `trg_lunch_request_alert_now` (`waiting`, or `requested_at` changed) call `private.alert_now(household)` (security definer, granted to no one), which calls `private.call_job('reminders', {household})` at most once per household per transaction (the transaction setting `familywise.alert_now_<household>`) and never raises. `plan_reminders()` takes `pg_advisory_xact_lock` on the household first. `claim_reminders()` still skips an alert with nothing in its window still waiting (`nothing_waiting`), and otherwise words `approvals_waiting(household, member, '-infinity', now)`: all that waits for the parent.

Whether and when each assignee is reminded: `chore_assignee.remind` (null follows the person's `default_on`; true or false overrides it) and `chore.remind_lead_minutes` (null uses the person's `default_lead_minutes`). An item without a due time reminds at the person's `morning_time` on its due date. Nothing is sent when the person, the item or every device is switched off, or when the occurrence is already done.

**As built (WP-40, D-58).** `reminder_preference` also has `household_id` and `updated_at`; quiet hours are both set or both null and may run past midnight. `push_subscription` has `id`, `household_id`, `enabled` (the device's own switch) and `created_at`; `endpoint` is https. `reminder_delivery` has `id`, `household_id`, `detail` (why skipped or failed: `reminders_off`, `item_off`, `done`, `no_device`, `late`, `nothing_due`, `gone`, `push_failed`) and `created_at`; `occurrence_id` is set exactly for `due`. RLS: a person (`private.my_member_ids()`, their member rows by sign-in) reads and writes their own preferences; reads, switches, renames and deletes their own subscriptions (added only through `save_push_subscription(household, endpoint, p256dh, auth, label)`, which moves a browser that subscribed for someone else); and reads their own deliveries. `set_my_reminder(chore, remind)` sets the caller's bell on an item they are on. The job's functions are the service role's: `plan_reminders(household, now)` (§3.7's rules; only reminders whose time came in the last two hours, held until quiet hours end by `private.after_quiet`), `claim_reminders(household, now)` (marks each now due `sent` before it goes, or `skipped`; returns each payload and its devices) and `finish_reminder(delivery, results)` (success, 404/410 deletes, failure count; `failed` with no success).

### 3.8 Groceries

FamilyWise's own grocery list (D-138 (1)): it works with no Mac and no Apple Reminders; the sync (WP-103) adds its own table later.

| Table | Key columns | Notes |
|---|---|---|
| `grocery_list` | `household_id` (unique), `preferred_store_id` | The household's one list. Every household has one from the start. `preferred_store_id` (WP-112, D-142): New items go to, null for Any store; set only by `set_grocery_preferred_store()`, cleared when its store is removed (`on delete set null (preferred_store_id)`); audited. |
| `grocery_category` | `name`, `icon`, `starter_key?`, `is_other`, `sort_order` | The household's own categories, in its order (MEAL-23). A made-up starter set and Other (one per household; never renamed or removed, always last). `starter_key` keeps a starter category findable by the starter word list through a rename. |
| `grocery_store` | `name`, `sort_order` | The household's own stores, six to start. |
| `grocery_brand` | `name`, `name_key` (generated), `archived_at?` | The household's own brands (WP-116, D-148), none to start. One per `name_key`, the name in lower case with every space taken out after NFKC (`grocery_brand_name_key`), as the app's `brandKey()`. Archived: kept on its items, never offered. Audited. |
| `grocery_item` | `list_id`, `name`, `name_key`, `amount?`, `category_id`, `store_id?`, `brand_id?` (WP-116), `status` (`open`/`ticked`/`removed`/`later`), `ticked_at?`, `ticked_by?`, `ticked_member_id?`, `ticked_device_id?` (WP-107), `removed_at?`, `parked_at?`, `parked_by?` (WP-127), `created_by` | A thing to buy. `later` is under For later (WP-127, D-160): off this week's list, not bought, until added back or cleared. `name_key` is the one merge's key (MEAL-20, set by the app); one open item of a key (`grocery_item_open_key`). A tick is a buy, a removal is not; never deleted. `amount` is the admin's own (Edit). |
| `grocery_item_reason` | `item_id`, `kind` (`added`/`meal`/`ask`/`staple`), `by_user?`, `member_id?`, `meal_plan_entry_id?`, `label?`, `amount?` | Why an item is on the list, a row per way it came, each with the amount it brought; the amount shown is the item's and its reasons' combined by the app. |
| `grocery_item_event` | `item_id`, `kind` (`added`/`merged`/`changed`/`ticked`/`unticked`/`removed`/`restored`/`parked`/`unparked`), `at`, `by_user?`, `member_id?`, `device_id?` (WP-107: who, at which board), `detail jsonb` | Each item's history, kept for good (D-138 (2)); what WP-106's staples learn from. |
| `grocery_ask` | `member_id`, `name`, `name_key`, `category_id?`, `brand_id?`, `status` (`waiting`/`added`/`declined`/`called_off`), `item_id?`, `asked_by?` (a board), `asked_at`, `decided_by?`, `decided_at?` | What someone asked for at the board, as theirs (WP-107, MEAL-22, D-149). `item_id` is the item it went on the list as or joined, set exactly when `added`. At most 5 `waiting` a child. |
| `grocery_staple` | `name_key` (unique in the household), `not_now_until?` (date), `off_at?`, `updated_by?`, `updated_at` | The household's choice for a staple (WP-106, D-150): Not now until a day, or Don't suggest until Suggest again. Audited. |
| `grocery_learned_word` | PK `(household_id, word, category_id)`, `weight` | The household's own words: every move teaches each word of the item's key its category (MEAL-24). |
| `meal_recipe_file` | `meal_id`, `kind` (`photo`/`pdf`), `name`, `path` (unique), `size_bytes` (≤ 10 MB), `sort_order`, `created_by` | A library meal's recipe photos and PDFs (MEAL-25), in the private Storage bucket `recipes`, a folder per household then per meal. |

**As built (WP-104, D-138).** Migrations `20261018101513_groceries.sql` and `20261018103755_board_groceries.sql`:
- Every table has `household_id`, RLS and pgTAP (`540_groceries.test.sql`). The household's parents read all of them; its boards read the list, its items, reasons, categories and stores; nobody writes any of them but the functions below, each as a parent of the household (`private.grocery_access()`), one change to a household's list at a time (an advisory lock).
- `private.grocery_starter(household)` makes the list, the starter categories (Produce, Dairy & Eggs, Bakery, Meat & Seafood, Pantry, Frozen, Snacks, Household, Other) and stores (Costco, Kroger, Aldi, Walmart, Meijer, Sam's Club); `trg_grocery_starter` runs it for each new household, and the migration ran it for every household then.
- `add_groceries(household, items jsonb)`: **the one way in** every source uses. Each item `{name, key, amount, category_id, store_id, into_id, reason}` joins the open item with its key (or `into_id`, the open item an admin chose with Make it one), adding its reason and amount and a `merged` event; otherwise it is a new item in its category (Other when none is given) and store, with an `added` event. A ticked item is never merged into. Returns `[{id, merged}]`.
- `set_groceries_ticked(ids, ticked)` (unticking folds an open twin added meanwhile into the item), `remove_groceries(ids)`, `update_grocery_item(id, name, key, amount)` (the amount typed replaces the reasons'; a name another open item has is refused, `already_on_list`), `move_groceries(ids, category)` (teaches the words), `set_groceries_store(ids, store?)`.
- `set_grocery_preferred_store(household, store | null)` (WP-112): the household's preferred store, one of its own stores or none; a parent of the household only.
- `add_grocery_place(household, 'category' | 'store', name)`, `rename_grocery_place()`, `move_grocery_place(kind, id, ±1)` and `remove_grocery_place(kind, id)`: a removed category's items go to Other; a removed store leaves its items with any store (`on delete set null (store_id)`). Categories and stores are audited.
- `board_groceries()` (a board only; null for anyone else): the household's categories, stores and open items with their reasons, and `ever` (whether it has had an item). `grocery_item`, `grocery_item_reason`, `grocery_category` and `grocery_store` are in Realtime; the board reads `board_groceries()` with each snapshot read and keeps it with the snapshot.

**As built (WP-127, D-160).** Migration `20261129181647_grocery_for_later.sql`, pgTAP `690_grocery_for_later.test.sql`:
- `grocery_item.status` `later` (For later), `parked_at` (required while `later`, kept through Clear for its Undo) and `parked_by`; an index on `(household_id, name_key) where status = 'later'`. `grocery_item_open_key` stays on open items only.
- `park_groceries(ids)`: open items under For later, a `parked` event each. `unpark_groceries(ids)` (Add back, and Not this week's Undo) through `private.grocery_unpark()`: a meal's reason whose plan entry is gone (`on delete set null`) or before the household's today becomes the caller's `added` reason with its amount; an open item of the same key takes the parked one in (its reasons and asks moved, the parked one `removed` with a `merged` event), else it is open again with an `unparked` event.
- `clear_groceries(ids)`: `later` items `removed`, the event's detail `{"from": "later"}`; `unclear_groceries(ids)` puts back under For later what was cleared in the last 10 minutes. Parents of the household only, as every grocery function.
- `private.grocery_add_items()` (every way in) unparks a `later` item of the key before it merges. A meal taken off the plan (`take_meal_share()`) touches only open items, so a parked one stays parked.
- `board_groceries()` lists open items only, as before; an `added` ask whose item is `later` shows (as `open`) until the household's day it was parked ends. `grocery_buys()` reads ticks only, so none of this is a buy.

**As built (WP-116, D-148).** Migration `20261028022825_grocery_brands.sql`, pgTAP `600_grocery_brands.test.sql`:
- `grocery_brand` has `household_id`, RLS (the household's parents and boards read it; nobody writes it but the functions), the audit trigger, and Realtime. `grocery_item.brand_id` is set null when its brand is deleted (`on delete set null (brand_id)`).
- `private.grocery_brand_for(household, name)`: the household's brand by that name ignoring case and spacing, an archived one brought back, else a new one; null for no name.
- `add_groceries()` takes each item's `brand_id` (one of the household's) or `brand` (a name, through `grocery_brand_for()`); a new item gets it; an open item added again with a brand gets that brand (a `changed` event); with none it keeps its own.
- `set_groceries_brand(ids, name | null)`: an item's or several items' Brand…; empty is none. `add_grocery_brand(household, name)` (a live brand by that name is refused, `brand_taken`; an archived one comes back), `rename_grocery_brand(id, name)` (another brand's name is refused, `brand_taken`), `archive_grocery_brand(id, archived)` (returns its name), `merge_grocery_brands(from, into)` (every item with `from`, any status, gets `into`; `from` is deleted; into itself, an archived brand or another household's is refused; returns the kept name).
- `board_groceries()` gives `brands` (each with `archived`) and each item's `brand_id`.
- The brand filled in is read by the app from the household's items (`lastBrand()`): the latest item of that thing, its brand if it has one that is not archived.

**As built (WP-107, D-149).** Migration `20261030014449_board_grocery_asks.sql`, pgTAP `610_board_grocery_asks.test.sql`:
- `grocery_ask` has `household_id`, RLS (the household's parents and boards read it; nobody writes it but the functions) and Realtime. `member.grocery_ask_ok` (true to start) is each child's parent OK, set only by `set_grocery_ask_ok(member, ok)`, a parent of the household, for a child (`not_a_child` otherwise).
- `add_groceries()`'s body is `private.grocery_add_items(household, items)`, which the board's asks and a parent's approval use too; `add_groceries()` checks the parent and calls it. Each event says the asker (`member_id`) and the board (`device_id`) when a board added it.
- `ask_groceries(member, name, key, category?, brand?)` (a board, as a member of its household): the same thing waiting for that member already is that ask; something open on the list takes the asker as an `ask` reason (`already`); an adult's ask, or a child's with their OK off, goes on the list through the merge with last time's category (else the board's suggestion) and store (else the preferred one) and the brand picked; a child's with their OK on waits, the 6th refused (`too_many`). Returns `{id, status, item_id, already}`.
- `call_off_grocery_ask(ask)` (a board of the household; a waiting ask only), `decide_grocery_asks(ids, approve)` (a parent of the household; each waiting ask added through the merge, or `declined`).
- `board_tick_groceries(ids, member, ticked)`, `board_remove_groceries(ids, member)` and `board_restore_groceries(ids, member)` (a board, as a member of its household, its household's items only, `not_found` otherwise): the same tick and removal as the admin app (`private.grocery_set_ticked()`, which `set_groceries_ticked()` now calls), recorded with the member and the board; a child takes off only a thing every reason of which is their own ask (`not_yours`); Undo puts back what that board took off in the last 10 minutes, folding in an open twin added meanwhile (`restored`).
- `board_groceries()` also gives `today` (the household's day), `asks` (waiting; added in the last 7 days while their item is open; and today's got or turned down), `got` (today's ticks, with who) and `known` (the things the household has had, most bought first, each with its brands newest first).
- `private.approvals_waiting()` gains `groceries` (a child's waiting asks); `approvals_line()` says "Maya: 1 grocery ask waiting"; `claim_reminders()` opens `/admin/groceries#asked` when only asks wait; `trg_grocery_ask_alert_now` calls the alert at once.

**As built (WP-106, D-150).** Migration `20261030205957_grocery_staples.sql`, pgTAP `620_grocery_staples.test.sql`:
- `grocery_staple` has `household_id`, RLS (the household's parents read it; nobody writes it but its function) and the audit trigger.
- `grocery_buys(household)` (a parent of the household): each thing's merge key, the name at its latest buy, how many buys and the household days of its latest 8, oldest first. A buy is a `ticked` event not followed (for that item) by `unticked`; ticks at a board count; two on one household day count once; things last bought over 400 days ago are left out. The app works out the gap and what is due (`lib/grocery-staples.ts`).
- `grocery_bought(household)` (a parent of the household; WP-131, D-163): every thing the household has ever bought, read from its history with no cut-off (a tick, at a board too, is a buy; an untick on the tick's own household day takes it back, one on a later day keeps it, D-163 (5); one a day; a removal or a park never): its merge key, the name at its latest buy, how many buys ever, the household day of its latest, the days of its buys in the 90 days up to that latest one (oldest first, for staples by rhythm), and the item it last bought with its category, store, brand and amounts (the item's own, then its reasons'), so Bought before's Add puts it back as last time. Most bought first, then the latest, at most 5000. `grocery_buys()` stays for the app deployed before it, until a later change drops it.
- `set_grocery_staple(household, key, 'not_now' | 'off' | 'on', until?)` (a parent of the household): Not now until a day in the coming year, Don't suggest, or Suggest again (which clears Not now too); one row a thing.
- A staple goes on the list only through `add_groceries()`, its reason `{kind: 'staple'}`, when a parent taps Add.

**As built (WP-105, D-138 (6)).** Migrations `20261018104414_meal_ingredients.sql` and `20261018105509_meal_off_plan.sql`, pgTAP `550_meal_groceries.test.sql`:
- `meal.ingredients` is checked (`meal_ingredients_shape`, `private.meal_ingredients_ok()`): an array of at most 60 rows, each `{name (1 to 80), amount? (up to 40: what to buy, "1 lb", "8", not the recipe's spoonfuls), have? (we usually have it)}` (MEAL-07).
- The week's Add to groceries calls `add_groceries()` with one item per ticked ingredient, its reason `{kind: 'meal', meal_plan_entry_id, label: "Tacos, Tue"}`; a plan entry must be the household's (`meal_gone`). A meal already added that week is known by its reasons' `meal_plan_entry_id`.
- `trg_meal_off_plan_delete` (before a plan entry is deleted) and `trg_meal_off_plan_change` (after its `meal_id` changes) call `private.take_meal_share(entry)`: each open item loses that entry's reasons and amounts (a `changed` event), and one left with no reason is removed (a `removed` event); a ticked item is left as it is, its reason's `meal_plan_entry_id` set to null by the foreign key. Nothing happens while the household itself is being deleted.

**As built (WP-105, D-138 (6)): recipes.** Migration `20261018110649_meal_recipes.sql`, pgTAP `550_meal_groceries.test.sql`:
- Storage bucket `recipes` (private, 10 MB a file; JPEG, PNG, WebP, HEIC and PDF). `storage.objects` policies: the household's admins add and remove in its folder (`<household>/…`); its admins and boards read (signed links).
- `meal_recipe_file`: `household_id`, `meal_id` (the household's), `kind`, `name` (1 to 120), `path` (in the household's and the meal's folder: a check), `size_bytes` (1 to 10 MB), `sort_order`, `created_by`, `created_at`. RLS: the household's admins read, add and remove; its boards read. Audited. The admin's browser uploads the file, then the app records it (and removes the stored file if it can't).
- `meal.recipe_steps` (jsonb, up to 60): the steps a recipe link's page publishes, kept when the admin saves the form after Read ingredients.
- `board_recipes(from, to)` (a board only; at most 6 weeks): each planned library meal with a recipe (a link, ingredients, steps or files) with its link, ingredients, steps and files, for the board's Meals to open full screen.

---

## 4. Key DDL

### 4.1 Append-only completion events

```sql
create table chore_completion_event (
  id            uuid primary key,                 -- client-generated idempotency key
  household_id  uuid not null references household(id),
  occurrence_id uuid not null references chore_occurrence(id),
  event_type    text not null check (event_type in
                  ('complete','undo','approve','reject',
                   'admin_complete','admin_uncomplete','skip')),
  done_by       uuid[] not null default '{}',     -- who did it (D-30); set on complete, approve, admin_complete
  rewarded      uuid[] not null default '{}',     -- members in done_by who earn rewards, fixed on insert (D-32)
  actor_type    text not null check (actor_type in ('device','admin','system')),
  actor_id      uuid,
  occurred_at   timestamptz not null,             -- client-claimed time
  recorded_at   timestamptz not null default now(),
  credit_date   date not null,                    -- routine: its due date; task: the day it was done
  review_status text not null default 'accepted'
                  check (review_status in ('accepted','flagged')),
  batch_id      uuid,                             -- groups a bulk uncheck (CHR-08)
  note          text,
  check ((event_type in ('complete','approve','admin_complete')) = (cardinality(done_by) > 0))
);
create index on chore_completion_event (household_id, credit_date);
create index on chore_completion_event using gin (done_by);
create index on chore_completion_event (occurrence_id, occurred_at desc, recorded_at desc, id desc);

-- Server-side normalization (never trust the caller): household and credit date come from the
-- occurrence; occurred_at is clamped to receipt time (D-20); done_by must name household members and
-- rewarded is fixed from their earns-rewards switch (D-32); a board event on a routine outside its
-- due date is flagged for a parent (D-21). Tasks can be done on any day (D-31).
create function private.normalize_completion_event() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o record;
begin
  select occ.household_id, occ.due_date, occ.kind, occ.done_by as current_done_by, h.timezone
    into strict o
    from public.chore_occurrence occ
    join public.household h on h.id = occ.household_id
   where occ.id = new.occurrence_id;
  new.household_id := o.household_id;
  new.recorded_at  := now();
  new.occurred_at  := least(new.occurred_at, new.recorded_at);
  if new.event_type = 'approve' and cardinality(new.done_by) = 0 then
    new.done_by := o.current_done_by;               -- an approval credits whoever the check-off credited
  elsif new.event_type not in ('complete', 'approve', 'admin_complete') then
    new.done_by := '{}';
  end if;
  if exists (select 1 from unnest(new.done_by) d(id)
             where not exists (select 1 from public.member m
                               where m.id = d.id and m.household_id = o.household_id)) then
    raise exception 'done_by must name members of this household' using errcode = '23514';
  end if;
  new.rewarded := array(select m.id from public.member m
                        where m.id = any(new.done_by) and m.earns_rewards order by m.id);
  new.credit_date := case when o.kind = 'chore' then o.due_date
                          else (new.occurred_at at time zone o.timezone)::date end;
  if new.actor_type = 'device' and o.kind = 'chore'
     and (new.occurred_at at time zone o.timezone)::date <> o.due_date then
    new.review_status := 'flagged';
  end if;
  return new;
end $$;

create trigger trg_cce_normalize before insert on chore_completion_event
  for each row execute function private.normalize_completion_event();

create function private.prevent_mutation() returns trigger
language plpgsql as $$ begin raise exception 'append-only table'; end $$;

create trigger trg_cce_immutable
  before update or delete on chore_completion_event
  for each row execute function private.prevent_mutation();
revoke truncate on chore_completion_event from public, anon, authenticated;
```

**As built (WP-10, D-46):**
- `household_id` and `occurrence_id` reference `chore_occurrence (household_id, id)`; `note` is at most 500 characters; an index on `batch_id`.
- `actor_type` and `actor_id` come from the session, never the caller: an active board of that household (`device`, its id), an admin of it (`admin`, their user id), or no session at all (`system`: the seed and jobs). Anyone else is refused.
- A board may record only `complete` and `undo`, and `undo` only when a `complete` on the same occurrence happened within `household_settings.undo_window_seconds` before it (event times, so an offline replay is judged as it happened). A board's `batch_id` is dropped.
- `done_by` is sorted and deduplicated, must name members of the household (`done_by_not_member`), and is required for `complete`, `approve` and `admin_complete` (`done_by_required`; an approval without one credits whoever the check-off credited).
- The occurrence row is locked while an event is normalized, so events on one occurrence are recorded one at a time and each fold sees every earlier one.
- Never updated; deleted only with its household (export and delete, or the demo family's reset), when the household row is already gone. Not copied to `audit_log`: the events are the record.
- `public.record_completions(events jsonb)` records a batch (at most 100) as the caller and answers each event on its own (§4.7).
- **Mark done on time (WP-117, CHR-24, D-151):** `marked_on_time boolean not null default false` and `on_time_at timestamptz` (checked: only an `admin_complete` is marked on time, and only one marked carries a time). A parent's **Mark done on time** is an `admin_complete` with `marked_on_time`, and `on_time_at` the time it was done as the parent gives it (null for "On time", by its due time). Normalization refuses it from a board (`not_allowed`), on another event (`on_time_not_done`), on a task (`on_time_chore_only`), with a time not on its due date, after its due time or after now (`on_time_bad_time`), and with "On time" before its day or its due time today (`on_time_not_due`). It folds as any parent's completion (`approved`, its points earned once). `record_completions()` passes `marked_on_time` and `on_time_at` through. Since its status may not change (a chore ticked late is already done), the trigger `trg_cce_on_time_goals_dirty` marks the goals it may count for. `private.goal_facts_between()` reads its `done_at` as the time given, or none for "On time" (never late for any rule). `public.check_offs(occurrences uuid[])` (invoker, under RLS) gives each done or waiting occurrence's check-off (the latest board tick or parent's Mark done up to its status event): its time on the household's clock and, when marked on time, the time given, who marked it (their member name) and the day. A later item reads the same flag on an occurrence's status event (penalties, WP-121).

### 4.2 Occurrence status projection (events are truth, status is persisted)

`chore_occurrence.status` is written only by the three functions below. It can always be rebuilt from `chore_completion_event`.

WP-09 built the status columns and both indexes with the table, and `v_member_occurrence` as below. WP-10 built the fold, the trigger, day close and rebuild as below (`rebuild_occurrence_status` is plpgsql, returning its report). Day close runs per household through `close_household_day()`; the nightly `occurrence_status_drift()` re-folds the past 14 days and the planned 14 ahead, since a task can be done early.

```sql
alter table chore_occurrence
  add column status            text not null default 'scheduled'
    check (status in ('scheduled','completed','pending_approval','approved',
                      'rejected','skipped','missed')),
  add column done_by           uuid[] not null default '{}',  -- from the folded event
  add column rewarded          uuid[] not null default '{}',  -- from the folded event
  add column status_event_id   uuid,              -- last event folded in; no FK on purpose
  add column status_changed_at timestamptz,
  add column finalized_at      timestamptz;       -- set by day-close for routines; null for tasks
create index on chore_occurrence (household_id, due_date, status);
create index on chore_occurrence (household_id, due_date)          -- open tasks, shown as overdue
  where kind = 'task' and status = 'scheduled';

-- Single source of folding logic (used by the trigger and by rebuild).
-- The latest event by event time wins (D-20); ties break on recorded_at, then id.
create type private.folded_status as (status text, event_id uuid, done_by uuid[], rewarded uuid[]);

create function private.fold_occurrence_status(p_occ uuid) returns private.folded_status
language sql stable set search_path = '' as $$
  select row(
           case
             when e.event_type is null then
               case when o.finalized_at is not null then 'missed' else 'scheduled' end
             when e.event_type = 'complete' then
               -- approval applies only when someone credited earns rewards (D-32)
               case when (o.requires_approval_snapshot and cardinality(e.rewarded) > 0)
                         or e.review_status = 'flagged'
                    then 'pending_approval' else 'completed' end
             when e.event_type in ('approve', 'admin_complete') then 'approved'
             when e.event_type = 'skip' then 'skipped'
             -- reject, undo and admin_uncomplete reopen the chore; once the day is closed it is missed (D-23)
             when o.finalized_at is not null then 'missed'
             when e.event_type = 'reject' then 'rejected'
             else 'scheduled'
           end,
           e.id,
           case when e.event_type in ('complete', 'approve', 'admin_complete') then e.done_by
                else '{}'::uuid[] end,
           case when e.event_type in ('complete', 'approve', 'admin_complete') then e.rewarded
                else '{}'::uuid[] end)::private.folded_status
  from public.chore_occurrence o
  left join lateral (
    select ev.id, ev.event_type, ev.review_status, ev.done_by, ev.rewarded
    from public.chore_completion_event ev
    where ev.occurrence_id = o.id
    order by ev.occurred_at desc, ev.recorded_at desc, ev.id desc
    limit 1
  ) e on true
  where o.id = p_occ
$$;

-- Keep status current on every event (same transaction as the insert).
-- status_event_id is the event the status was folded from, which may not be the event just inserted.
create function private.apply_completion_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.chore_occurrence o
     set status            = f.status,
         done_by           = f.done_by,
         rewarded          = f.rewarded,
         status_event_id   = f.event_id,
         status_changed_at = case when o.status is distinct from f.status
                                  then now() else o.status_changed_at end
    from private.fold_occurrence_status(new.occurrence_id) f
   where o.id = new.occurrence_id;
  return new;
end $$;

create trigger trg_cce_apply after insert on chore_completion_event
  for each row execute function private.apply_completion_event();

-- Per-member view of shared occurrences (D-30): every assignee, plus anyone credited who was not
-- assigned. Someone else's check-off is 'covered' for an assignee: neutral, like skipped.
create view v_member_occurrence with (security_invoker = true) as
select o.id as occurrence_id, o.household_id, o.chore_id, o.kind, o.due_date, o.due_time,
       m.member_id,
       m.member_id = any(o.done_by)  as credited,
       m.member_id = any(o.rewarded) as rewarded,
       case when cardinality(o.done_by) > 0 and not m.member_id = any(o.done_by) then 'covered'
            else o.status end        as member_status,
       o.points_snapshot, o.finalized_at
from chore_occurrence o
cross join lateral (
  select a.member_id from chore_occurrence_assignee a where a.occurrence_id = o.id
  union
  select unnest(o.done_by)
) m(member_id);

-- Day close: runs hourly (cheap, idempotent). Closes any household whose local day has ended.
create function private.close_past_due(p_household uuid default null) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  with closing as (
    select o.id
    from public.chore_occurrence o
    join public.household h on h.id = o.household_id
    where o.finalized_at is null
      and o.kind = 'chore'                        -- routines only; tasks carry over (D-31)
      and o.due_date < (now() at time zone h.timezone)::date
      and (p_household is null or o.household_id = p_household)
    for update of o skip locked
  )
  update public.chore_occurrence o
     set finalized_at      = now(),
         status            = case when o.status in ('scheduled', 'rejected') then 'missed'
                                  else o.status end,
         status_changed_at = case when o.status in ('scheduled', 'rejected') then now()
                                  else o.status_changed_at end
    from closing c
   where o.id = c.id;
  get diagnostics n = row_count;
  -- the job then upserts member_daily_summary and streak_segment for the closed dates
  -- (rules-engine evaluateHistory) and writes a job_run row
  return n;
end $$;

-- Rebuild (admin tool and nightly check): re-fold every occurrence in range and report drift.
-- Report-only by default; p_apply => true writes the corrections (which may post ledger corrections
-- through trg_occ_points).
create function private.rebuild_occurrence_status(
  p_household uuid, p_from date, p_to date, p_apply boolean default false)
returns table (occurrence_id uuid, was text, now_is text)
language sql security definer set search_path = '' as $$
  with drift as (
    select o.id, o.status as was, f.status as now_is, f.event_id, f.done_by, f.rewarded
    from public.chore_occurrence o
    cross join lateral private.fold_occurrence_status(o.id) f
    where o.household_id = p_household
      and o.due_date between p_from and p_to
      and (o.status is distinct from f.status or o.status_event_id is distinct from f.event_id
           or o.done_by is distinct from f.done_by or o.rewarded is distinct from f.rewarded)
  ), applied as (
    update public.chore_occurrence o
       set status = d.now_is, status_event_id = d.event_id, done_by = d.done_by,
           rewarded = d.rewarded, status_changed_at = now()
      from drift d
     where p_apply and o.id = d.id
    returning o.id
  )
  select d.id, d.was, d.now_is from drift d
$$;
```

Rules:

- Late credit for a routine after day-close is a parent action (`admin_complete`, D-21). It folds normally; `credit_date` stays the due date, and history tables are re-derived for that date. A board event on a routine outside its due date is stored `flagged` and folds to `pending_approval`.
- Tasks are never finalized by day-close, so they never fold to `missed`; they are completed whenever they are done, on the board or a phone, with `credit_date` the day done (late when after `due_date`).
- Shared occurrences (D-30): the folded event's `done_by` is who did it and `rewarded` those of them who earn rewards. Approval applies only when `rewarded` is not empty.
- `missed` is therefore a status, not a tombstone: an undo of a late completion returns the occurrence to `missed`.
- Conflicts resolve by event time (D-20): an event that arrives late but happened earlier than the current folded event does not change the status.
- Counted-as-done: `completed`, `approved` (per member: only when credited). Neutral (excluded from numerator and denominator): `skipped`, and per member `covered`. Bad: `missed`. Not counted: `scheduled`, `pending_approval`, `rejected`.
- A nightly job runs `rebuild_occurrence_status` (report-only) for the last 14 days and alerts on drift (NFR-06); applying the fix is an explicit admin action.

### 4.2b Points ledger

As built (WP-16, `20261009130000_points_ledger.sql`, D-49), in outline:

```sql
create table public.points_ledger (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.household (id) on delete cascade,
  member_id       uuid not null,                     -- (household_id, member_id) → member
  entry_type      text not null check (entry_type in
                    ('earn','reversal','bonus','spend','refund','adjustment','penalty')),  -- penalty: WP-120
  amount          integer not null check (amount <> 0),   -- signed
  occurrence_id   uuid,                              -- (household_id, occurrence_id) → chore_occurrence
  reason          text check (char_length(reason) between 1 and 200),
  dedupe_key      text not null unique,
  created_by_type text not null check (created_by_type in ('system','admin','device')),
  created_by      uuid,
  created_at      timestamptz not null default clock_timestamp(),
  check (entry_type <> 'earn' or (amount > 0 and occurrence_id is not null)),
  check (entry_type <> 'reversal' or amount < 0),
  check (entry_type <> 'adjustment' or (reason is not null and created_by_type = 'admin' and created_by is not null))
);
-- Append-only: no update; no delete while the household exists (trg_pl_immutable).

-- Earn and reversal (D-32, D-49): reconcile, not diff. An occurrence owes points_snapshot to each
-- member of `rewarded` while it is completed or approved, and 0 otherwise. Each change posts the
-- difference between what it owes and what the ledger holds for it, so every path that changes a
-- status (an event, day close, a parent's rebuild) leaves the ledger agreeing, and posting again
-- posts nothing. Postings for one occurrence happen under its row lock, one at a time.
create trigger trg_occ_points after update of status, rewarded, points_snapshot on public.chore_occurrence
  for each row when (old.status is distinct from new.status or old.rewarded is distinct from new.rewarded
                     or old.points_snapshot is distinct from new.points_snapshot)
  execute function private.post_points();   -- calls private.reconcile_occurrence_points(new.id)
-- keys: 'occ:{occurrence}:{member}:{n}', n counting that member's postings on that occurrence

create view public.v_points_balance with (security_invoker = true) as
select household_id, member_id, sum(amount)::int as balance,
       coalesce(sum(amount) filter (where entry_type in ('earn','reversal','bonus')), 0)::int as earned,
       max(created_at) as last_entry_at
  from public.points_ledger group by household_id, member_id;
```

`earned` is what doing things has brought in, net of reversals, before spending and adjustments. RLS: admins and the board read their whole household's ledger, because a balance is a sum; a private item's earn shows only its amount, as the item's title stays behind its own RLS. `insert`, `update`, `delete` and `truncate` are revoked from `anon`, `authenticated` and `service_role`. The ledger is in the `supabase_realtime` publication, so a points change tells the board to read its snapshot again.

**Ledger write functions (D-28).** Application code never inserts into `points_ledger`. Earn and reversal come from `trg_occ_points`; every other entry goes through one `SECURITY DEFINER` function, `private.post_ledger(...)` (insert `on conflict (dedupe_key) do nothing`), called by these entry points:

| Entry point | Caller | Entry | Dedupe key |
|---|---|---|---|
| `public.adjust_points(member, amount, reason, request_id)` | admin (checked inside), built in WP-16 | `adjustment` | `adj:{request_id}` |
| `public.decide_redemption(redemption, 'approve' \| 'deny')` | admin | `spend` on approve | `red:{id}:spend` |
| `public.cancel_redemption(redemption)` | admin, or device while `requested` | `refund` if it was approved | `red:{id}:refund` |
| `private.pay_goal(goal, n)` / `private.settle_goal_points(goal, n, paid)` (WP-39; from `save_goal_evaluation()`) | wherever a goal is evaluated | `bonus` / `reversal` or `bonus` (`goal_id`, `goal_n` set) | `goal:{id}:payout:{n}:{member}` / `goal:{id}:payout:{n}:{member}:{k}` (k: the entries already there) |
| `private.post_points_rule_bonus(rule, member, key, reason)` | `apply_points_rules()` (day close; a parent's "Pay bonuses now") | `bonus` | `rule:{id}:{member}:{key}` (the run's first day, or the day) |
| `public.give_penalty(member, reason, amount, request_id)` / `public.take_back_penalty(penalty)` (WP-120, §4.2c) | admin | `penalty` (−amount, or +amount taken back; `penalty_id` set) | `pen:{penalty}` / `pen-back:{penalty}` |

Redemption flow: `requested` (`public.request_redemption` checks `balance − sum(open requests) ≥ cost` under a member lock) → admin `approved` (spend posted) or `denied`; `cancelled` before approval; after approval a cancel posts a `refund`. `fulfilled` is bookkeeping only.

**As built (WP-18, D-53).** `request_redemption(id, member, item)` is for a board or an admin of the member's household. It locks the member, then the reward. It refuses a member who doesn't earn rewards (`not_earning`), a reward not offered (`item_unavailable`), out of stock (`out_of_stock`), over its weekly limit (`weekly_limit`) or beyond what is available (`not_enough_points`). The same id answers the same request again, and a reused id for something else is refused (`request_reused`). `decide_redemption(id, 'approve' | 'deny', note)` and `fulfil_redemption(id)` are a parent's. `cancel_redemption(id)` is a board's or a parent's while waiting, and a parent's once approved (refunded); a given reward is not cancelled (`not_cancellable`). Each answers `{id, status, member_id, catalog_item_id, cost, duplicate}`, and doing the same thing twice answers `duplicate`. Spends and refunds carry the reward's title as `reason`, which the board's points list shows. `private.post_ledger` takes the redemption as a ninth, defaulted argument.

**As built (WP-30, D-57).** `public.apply_points_rules(household)` (the service role, or an admin of the household) applies each active, unarchived rule to the stored history of every member who earns rewards and isn't archived: a streak bonus to each `good` `streak_segment` of at least `streak_days` whose length was reached on or after `counts_from` (`start_date + streak_days − 1 ≥ counts_from`), keyed by `start_date`, reason "N good days in a row"; a perfect-day bonus to each `good` `member_daily_summary` day on or after `counts_from`, keyed by the day, reason "Everything done". It answers `{posted}`; a rerun posts 0. A run that grows longer is the same run and pays nothing more. `private.post_ledger` takes the rule as a tenth, defaulted argument (`created_by_type` `system`). `public.pin_wish(member, item | null)` is for a board or an admin of the member's household: it refuses a member who doesn't earn rewards (`not_earning`) or a reward not offered now (`not_in_shop`, `P0002`), and with a null item takes the wish off; pinning the same again changes nothing.

**As built (WP-115, D-147).** The household points register reads the ledger through three functions that run as their caller (`security invoker`), so RLS decides what they read: a parent of the household (or its board) reads its ledger, and an earn on an item the parent may not see comes back with no `item_title` (D-34). `public.points_register(household, members[], kinds[], rule, from, to, limit, offset)` lists the entries newest first (`created_at`, then `id`), each with `kind` (the entry type, but a `bonus` with a `goal_id` is `goal`, a goal payout), the item's title through `chore_occurrence` and `chore`, the goal's title, `points_rule_id`, `created_by_type` and `created_by` (an adjustment's, spend's or refund's parent). Filters, each optional: members, kinds, one bonus rule, and `from`/`to` as the household's own days (its `timezone`), both included; at most 1,000 a call (`max_rows`), so the app reads a long list in parts. `public.points_register_totals(...)` takes the same filters and answers, per member, how many entries, what they added and took away, and the latest. `public.points_rule_payouts(household)` answers each bonus rule's payouts and its latest. Nothing new is stored. Migration `20261027232230_points_register.sql`; pgTAP `590_points_register.test.sql`.

### 4.2c Penalties

As built (WP-120, `20261121031038_penalties.sql`, D-154, D-156). A parent gives a member who earns rewards a one-time penalty, with a reason from the household's list, in points or money. Money is kept in cents and paid outside FamilyWise.

```sql
alter table public.household_settings add column penalties_on boolean not null default false;

create table public.penalty_reason (            -- the household's list; a parent adds and removes
  id, household_id, name text (1–80, trimmed), unit text ('points','money'),
  amount integer (1–10000 points, 1–100000 cents), removed_at timestamptz, created_by, created_at
);                                              -- one name at a time among those not removed

create table public.penalty (                   -- one given; changes once, when taken back
  id, household_id, member_id, reason_id, reason text (copied), unit, amount,
  given_by uuid, given_at timestamptz, dedupe_key text unique ('pen:{request_id}'),
  taken_back_at timestamptz, taken_back_by uuid
);

create table public.penalty_payment (           -- money paid outside, against one penalty; append-only
  id, household_id, penalty_id, amount integer (cents), recorded_by, recorded_at,
  dedupe_key text unique ('paid:{request_id}')
);

alter table public.points_ledger add column penalty_id uuid;   -- (household_id, penalty_id) → penalty
-- entry_type gains 'penalty'; a penalty entry has a penalty_id, and only it does.
```

- **Owed** (`private.penalty_owed(penalty)`): a money penalty not taken back, less its payments; a points penalty owes nothing, as it is taken at once (D-156 (2)).
- **Functions**, each `SECURITY DEFINER` and for a parent of the household (`not_allowed`): `set_penalties_on(household, on)`; `add_penalty_reason(household, name, unit, amount)` (`bad_name`, `bad_unit`, `bad_amount`, `duplicate_name`); `remove_penalty_reason(reason)`; `give_penalty(member, reason, amount, request_id)` (amount null: the reason's; refuses `penalties_off`, `member_archived`, `not_earning`, `bad_reason`, `bad_amount`, `request_reused`; in points it posts a `penalty` entry of −amount, key `pen:{penalty}`, by the parent; answers `{id, duplicate, unit, amount, owed, balance}`); `take_back_penalty(penalty)` (once; in points a `penalty` entry of +amount, key `pen-back:{penalty}`); `record_penalty_paid(penalty, cents, request_id)` (money only, `not_money`; 1 cent up to what is owed, `bad_amount`).
- **RLS:** parents read all three tables; a board reads penalties and payments (`board_snapshot()` runs as its caller). Nobody inserts, updates or deletes but the functions; `trg_penalty_immutable` lets a penalty change only to be taken back, and a payment never, while the household exists. Penalties and payments are in the `supabase_realtime` publication; the reasons are audited.
- **The board's snapshot:** each member's `points.recent` leaves out a penalty taken back (both of its entries); each member who earns rewards has `owes` while the household's penalties are on, `[{id, reason, owed}]` (cents, oldest first, only what is still owed), and `null` while off.
- **The register:** `points_register()` lists penalty entries as their own kind, `penalty`.
- pgTAP `650_penalties.test.sql`. WP-121's penalty rules (§4.2d) and WP-122's payback add to these tables.

### 4.2d Penalty rules

As built (WP-121, `20261121114749_penalty_rules.sql`, D-154, D-157). A parent sets a rule for one or more people who earn rewards, counting chosen chores, a tag, or all their chores, with start and end dates, an amount per miss and a max, in its reason's unit. Each miss is a `penalty` (§4.2c) the system gave, so it is owed, paid, shown and listed as any penalty.

```sql
create table public.penalty_rule (               -- a parent's rule; changed by save_penalty_rule()
  id, household_id, name text (1–80), reason_id → penalty_reason, unit text (the reason's),
  amount integer (per miss), max_amount integer (≥ amount), scope text ('items','tag','all'),
  tag_id → tag (scope 'tag'), start_date date, end_date date (≥ start),
  accrued_through date,                          -- worked out through this day: each day once
  created_by, created_at, updated_at
);
create table public.penalty_rule_member (household_id, rule_id, member_id);   -- who it is for
create table public.penalty_rule_chore  (household_id, rule_id, chore_id);    -- its chores (items)

alter table public.penalty
  add column rule_id uuid,                       -- the rule that added it
  add column occurrence_id uuid,                 -- the chore's day it was for (set null if removed)
  add column missed_on date,                     -- that day
  add column taken_back_on_time boolean,         -- taken back by Mark done on time (D-157)
  alter column given_by drop not null;           -- null only on a rule's miss (the system)
-- One live miss per rule, chore's day and person (penalty_rule_live).
```

- **What a rule has on a person** (`private.penalty_rule_held(rule, member)`): in money, what is owed on its misses less what was paid; in points, the points its misses took. Misses taken back count for nothing. It never goes over the max (D-157 (2)).
- **Day close** (`close_household_day()` → `private.accrue_penalty_rules(household)`): for each rule, the days after `accrued_through` up to yesterday and its end date, in day order: each miss `private.rule_misses()` finds adds the amount, or what is left under the max (`private.add_rule_miss()`), as a `penalty` with `rule_id`, `occurrence_id`, `missed_on`, key `rule:{rule}:{occurrence}:{member}:{n}`; in points also a `penalty` ledger entry, "Name, missed Tuesday", by the system. Then `accrued_through` moves on, also while penalties are off, so a day is never worked out twice. A miss: a chore (never a task) the rule links, that person's own status `missed` in `v_member_occurrence` (covered and skipped are not), on a day between the rule's dates whose day type for them is one the chore is due on (a day off or a no-school day never counts).
- **Mark done on time** (`trg_cce_penalty_rules` → `private.penalty_rules_on_event()`, after each check-off event): a chore whose status event is a parent's Mark done on time (D-151) takes back its live rule misses, as that parent, `taken_back_on_time`, and in points posts `+amount` ("…, marked on time", key `pen-back:{penalty}`). An event that makes the day `missed` again (Uncheck) adds back what Mark done on time took, up to the max, on a day the rule has worked out. An ordinary late Mark done takes nothing back.
- **Functions**, each `SECURITY DEFINER`, for a parent of the household: `save_penalty_rule(household, rule jsonb)` (new, or changed with its `id`; refuses `penalties_off`, `bad_name`, `bad_reason`, `bad_people` (not earning, archived or another household's), `bad_scope`, `bad_items` (a task, archived, or another household's), `bad_tag`, `bad_dates`, `start_past` (a new start before today), `bad_amount`, `bad_max`, `unit_changed`; a change counts from the next day close); `record_penalty_rule_paid(rule, member, cents, request_id)` (money only, `not_money`; up to what is owed on the rule, `bad_amount`; spread over its misses oldest first, each a `penalty_payment` keyed `paid:{request_id}:{penalty}`; a resend records it once, `request_reused`).
- **RLS:** parents read the three rule tables; nobody writes them but the functions; a board reads the misses a rule added (as `penalty` rows), never the rule. `trg_penalty_immutable` now also lets a miss's `taken_back_on_time` be set as it is taken back, and its `occurrence_id` be cleared when the occurrence goes.
- **The board's snapshot:** `owes` keeps each one-time money penalty `{id, reason, owed}`, and gives each rule's money misses still owed as one entry, `{id: rule, reason: its name, owed, rule: true, missed: [days]}`.
- **The register:** `points_register()` adds `penalty_rule`, the name of the rule a penalty entry came from.
- **Stop now and Remove** (the owner, 21 November; `20261121132921_penalty_rule_stop.sql`): `penalty_rule.stopped_at`, `stopped_by`; `stop_penalty_rule(rule)` (once; a stopped rule is left out of day close and of Uncheck's add-back, and `trg_penalty_rule_stopped` refuses any change to it, `rule_stopped`); `remove_penalty_rule(rule)` (only while no penalty has ever had its `rule_id`, else `rule_used`; its people and chores go with it). A rule's miss is taken back with WP-120's `take_back_penalty()`.
- pgTAP `660_penalty_rules.test.sql`.

### 4.2e Penalties paid back through a goal

As built (WP-122, `20261122043530_penalty_paybacks.sql`, D-154, D-158). A rule's **Paid back by**: a goal of the household and what each win pays back, in the rule's unit. A won period of the goal (a repeating goal's week, month or term) or a one-off goal reached pays back each of the rule's people it is for, never more than is owed on the rule; with nothing owed it pays nothing (paused). A win undone takes its payback back once.

```sql
alter table public.penalty_rule
  add column payback_goal_id uuid,               -- → reward_goal (same household); null: not paid back
  add column payback_amount integer;             -- per win: points, or cents; set with the goal, else null

create table public.penalty_payback (            -- one win's payback on a rule and person
  id, household_id, rule_id → penalty_rule, member_id → member, goal_id → reward_goal,
  goal_n integer,                                -- which achievement of the goal (unique per rule, person, goal, n)
  period_start date, period_end date,            -- a repeating goal's period
  unit text, amount integer,                     -- what it paid back (never more than was owed)
  paid_at timestamptz, taken_back_at timestamptz -- changes once, when the win is undone
);

alter table public.penalty_payment
  add column payback_id uuid,                    -- a payback's money; recorded_by null (the system)
  alter column recorded_by drop not null;        -- amount negative only on a payback's undo

alter table public.points_ledger
  add column penalty_payback_id uuid;            -- entry_type 'penalty_payback' (+ paid back, − undone)
```

- **Paying back** (`trg_goal_event_penalty_paybacks` → `private.penalty_paybacks_on_goal_event()`, after each goal event): an `achieved` event (a won period, or a one-off goal reached; its payload has `n`) pays back each rule with that goal, for each of the rule's people the goal is for (its person; a family goal, each of them), while penalties are on: `private.pay_back_rule()` pays the least of the rule's payback amount and what the rule has on the person, once per (rule, person, goal, n). In money, as payments spread over the rule's misses oldest first (as `record_penalty_rule_paid()`); in points, a `penalty_payback` ledger entry "Week won: Folder home every school day" (`private.payback_words()`). A stopped rule, or one past its end date, still pays back what is owed on it.
- **Undone** (an `unachieved` event for that `n`): `private.take_back_payback()` marks each of its paybacks taken back, and posts its payments again negative (owed again) or a `penalty_payback` entry of −amount.
- **What a rule has on a person** (`private.penalty_rule_held()`) now subtracts a points rule's paybacks not taken back, so the max counts what is still to earn back (D-158 (3)). Every other sum of what is owed (`private.penalty_owed()`, the snapshot's `owes`) already sums all payments, paybacks and their undoing included.
- **`save_penalty_rule()`** reads `payback_goal_id` and `payback_amount`: a goal of the household, not archived, in draft, scheduled or going, for one of the rule's people or the family (else `bad_payback_goal`), and an amount from 1 in the rule's unit (else `bad_payback_amount`); no goal clears it.
- **RLS:** parents and the household's boards read `penalty_payback`; nobody writes it but the functions; `trg_penalty_payback_immutable` lets only `taken_back_at` change, once. Realtime publishes it, so the board reads again.
- **The board's snapshot:** `paybacks`, from `private.board_paybacks(household)` (a definer function, so a board never reads the rule): `[{rule_id, rule, member_id, unit, amount, owed, goal_id, goal, repeat}]`, one per rule with a goal and person, while penalties are on; a rule stopped or past its end only while something is owed on it.
- **The register:** `points_register()` lists a payback as its own kind, `penalty_payback`, with its goal (`goal_id`, `goal_title`) and rule (`penalty_rule`).
- pgTAP `670_penalty_paybacks.test.sql`.

### 4.3 Dirty-marking trigger

```sql
create function private.mark_goals_dirty() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.reward_goal_progress p
     set dirty = true
    from public.reward_goal g
   where p.goal_id = g.id
     and g.household_id = new.household_id
     and g.status in ('active','achieved')
     and (g.member_id is null
          or exists (select 1 from public.chore_occurrence_assignee a
                     where a.occurrence_id = new.occurrence_id and a.member_id = g.member_id)
          or exists (select 1 from public.chore_completion_event ev   -- anyone ever credited
                     where ev.occurrence_id = new.occurrence_id and g.member_id = any(ev.done_by)))
     and g.start_date <= new.credit_date
     and (g.end_date is null or g.end_date >= new.credit_date);
  return new;
end $$;

create trigger trg_cce_dirty after insert on chore_completion_event
  for each row execute function private.mark_goals_dirty();
```

**As built (WP-19, D-56).** The marks follow the occurrence, not the event, so a late credit, an uncheck and day close count as well as a check-off:

- `trg_occurrence_goals_dirty` (`private.mark_goals_dirty_for_occurrence`) runs per row when an occurrence's `status`, `done_by` or `points_snapshot` changes. It marks the household's family goals, and the goals of its assignees and of whoever did it, before and after, whose dates hold its due date (a task, which counts on the day it was done, marks whatever its date). Goals that are scheduled, active, achieved, expired (a late credit may still achieve one) or redeemed (a reversal flags one) are marked.
- `private.mark_household_goals_dirty` runs once per statement on occurrence insert and delete (planned days, D-45 re-plans) and on `chore_tag` insert and delete. It marks every scheduled, active or achieved goal of the households concerned.

A mark sets `dirty` and `marked_at`.

### 4.4 Day type

```sql
-- The school year a member follows on a date: their own, else the household default for that date.
create function public.member_school_year(p_member uuid, p_date date) returns uuid
language sql stable set search_path = '' as $$
  select coalesce(
    (select y.id from public.member_school_profile p join public.school_year y on y.id = p.school_year_id
      where p.member_id = p_member and y.archived_at is null and p_date between y.start_date and y.end_date
      limit 1),
    (select y.id from public.school_year y join public.member m on m.household_id = y.household_id
      where m.id = p_member and y.is_default and y.archived_at is null
        and p_date between y.start_date and y.end_date
        and not exists (select from public.member_school_profile p
                          join public.school_year own on own.id = p.school_year_id
                         where p.member_id = p_member and own.archived_at is null
                           and p_date between own.start_date and own.end_date)
      limit 1))
$$;

-- A date's type in a school year, by precedence (§3.5).
create function public.school_day_type(p_school_year uuid, p_date date) returns text
language sql stable set search_path = '' as $$
  select case
    when extract(isodow from p_date) in (6, 7) then 'weekend'
    when p_school_year is null then 'summer'
    when exists (select from public.school_closure c where c.school_year_id = p_school_year
                   and c.closure_type = 'break' and p_date between c.start_date and c.end_date) then 'break'
    when exists (select from public.school_closure c where c.school_year_id = p_school_year
                   and p_date between c.start_date and c.end_date) then 'no_school'
    when exists (select from public.school_year y where y.id = p_school_year
                   and p_date between y.start_date and y.end_date) then 'school_day'
    else 'summer'
  end
$$;

create function public.resolve_day_type(p_member uuid, p_date date) returns text
language sql stable set search_path = '' as $$
  select public.school_day_type(public.member_school_year(p_member, p_date), p_date)
$$;
```

All are security invoker (each caller reads through its own access) and callable by signed-in users and the service role, not by anonymous callers.

### 4.5 RLS helpers (pattern)

```sql
create function private.admin_household_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select household_id from public.household_user where user_id = (select auth.uid())
$$;

create function private.device_household_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select household_id from public.device
  where auth_user_id = (select auth.uid()) and status = 'active'
$$;

-- Whether the signed-in admin is an assignee of the item, through their linked member (WP-04).
create function private.is_chore_assignee(p_chore uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.chore_assignee a
      join public.member m on m.id = a.member_id
     where a.chore_id = p_chore and m.user_id = (select auth.uid()))
$$;

-- Visibility of an item (D-34): family items to everyone in the household; private items only to
-- their creator and to assignees who sign in. Derived tables (assignees, tags, occurrences, events,
-- audit rows with a chore_id) call it with their chore_id. created_by is set from auth.uid() on
-- insert and never changes; only the creator changes visibility (private.chore_guard, D-43).
create function private.can_see_chore(p_chore uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.chore c
     where c.id = p_chore
       and (c.visibility = 'family'
            or c.created_by = (select auth.uid())
            or private.is_chore_assignee(c.id)))
$$;

-- The item itself: the same rule on the row's own columns. can_see_chore reads the table again, and
-- a statement does not see the row it is inserting, so a private item would be unreadable to its
-- creator at insert. No delete policy: items are archived.
create policy chore_admin_select on public.chore for select to authenticated
  using (household_id in (select private.admin_household_ids())
         and (visibility = 'family' or created_by = (select auth.uid()) or private.is_chore_assignee(id)));
create policy chore_admin_insert on public.chore for insert to authenticated
  with check (household_id in (select private.admin_household_ids()));
create policy chore_admin_update on public.chore for update to authenticated
  using (household_id in (select private.admin_household_ids())
         and (visibility = 'family' or created_by = (select auth.uid()) or private.is_chore_assignee(id)))
  with check (household_id in (select private.admin_household_ids()));
create policy chore_device_select on public.chore for select to authenticated
  using (household_id = (select private.device_household_id()) and visibility = 'family');

-- links follow the item (chore_tag the same)
create policy chore_assignee_admin_all on public.chore_assignee for all to authenticated
  using (household_id in (select private.admin_household_ids()) and private.can_see_chore(chore_id))
  with check (household_id in (select private.admin_household_ids()) and private.can_see_chore(chore_id));
create policy chore_assignee_device_select on public.chore_assignee for select to authenticated
  using (household_id = (select private.device_household_id()) and private.can_see_chore(chore_id));

-- audit rows about an item follow it
alter policy audit_log_admin_select on public.audit_log
  using (household_id in (select private.admin_household_ids())
         and (chore_id is null or private.can_see_chore(chore_id)));

-- derived tables follow the item (the board never sees a private one: the device user is neither
-- its creator nor an assignee)
create policy chore_occurrence_admin_select on public.chore_occurrence for select to authenticated
  using (household_id in (select private.admin_household_ids()) and private.can_see_chore(chore_id));
create policy chore_occurrence_device_select on public.chore_occurrence for select to authenticated
  using (household_id = (select private.device_household_id()) and private.can_see_chore(chore_id));
-- the snapshot follows its occurrence (private.can_see_occurrence); there are no write policies, and
-- insert, update and delete are revoked from anon and authenticated (WP-09)

-- events (WP-10): read by admins and the board under the item's visibility; a board inserts only
-- complete and undo as itself, an admin anything as themselves; no update, delete or truncate
create policy chore_completion_event_device_insert on public.chore_completion_event for insert to authenticated
  with check (household_id = (select private.device_household_id()) and actor_type = 'device'
              and event_type in ('complete', 'undo') and private.can_see_occurrence(occurrence_id));
```

### 4.6 Board snapshot contract

`board_snapshot(p_from date default null, p_to date default null) returns jsonb` (SECURITY INVOKER, so RLS applies; `authenticated` only). It answers only an active board: it finds the caller's own `device` row (RLS shows a board its row while it is active) and returns null for anyone else, and for a board from the moment it is disconnected. `p_from` defaults to yesterday and `p_to` to two weeks ahead, both household-local; a window that ends before it starts or spans more than 32 days is refused (`22023`, hint `bad_range`).

**Built so far (WP-06, WP-16, WP-11, `v: 1`):** `v`, `fetched_at`, `today` (household-local), `range {from, to}`, `household {id, name, timezone, week_start, undo_window_seconds}`, `device {id, name, theme}` (`auto`, `day` or `evening`) and `members` (not archived; children first, then by name: `id, display_name, role, avatar_key, color, earns_rewards, points`). `points` is null for a member who does not earn rewards, else `{balance, recent}`: `recent` is the five latest entries, newest first, each `{id, type, amount, at, label}`, where `label` is the item's title (null for a private item, which the board cannot see) or an adjustment's reason. `occurrences` (WP-11, D-50) holds the occurrences the board can see (family-visible, by RLS) that are due today, plus open overdue tasks (`scheduled`, `rejected` or `pending_approval`) of items not archived (D-21). Each is `{id, chore_id, title, icon, kind, due_date, due_time (HH:MM or null), member_id (whose own, D-47; null when shared), assignees, status, done_by, rewarded, points, requires_approval, checked_at}`, ordered by due date, due time (anytime last), title and member. `checked_at` is when the check-off it shows happened (its status event's `occurred_at` when that event is a `complete`), so the board knows how long it may still undo it; it is null otherwise, including after a parent's `admin_complete`. `undo_window_seconds` is the household's (default 120). `chore_occurrence` and `chore` are in the `supabase_realtime` publication, so a check-off or an edit tells the board to read again. The board reads it through `apps/web/lib/snapshot.ts`, which refuses a shape it does not know. Each later work package adds its slice to the same object and bumps `v` only for a breaking change.

**Offline (WP-13, D-54):** a board saves each snapshot it reads in IndexedDB with its outbox, and starts from a saved one later than its page's; `v` lets a later version ignore a saved snapshot in a shape it doesn't read. Its stale line also reads `public.job_health(household)`, which job_run's device policy lets a board call for its own household only (pgTAP `180_board_job_health`).

**Streak (WP-17, D-55):** each member who earns rewards has `streak {kind, length, best}`: the run going as of the last closed day (`kind` null when there is none) and the best good run, from `streak_segment`. The board adds today itself.

**Wishlist (WP-30, D-57):** `shop` lists the rewards offered now (active, not archived; `{id, title, icon, cost}`, in the shop's order), and each member who earns rewards has `wish {item_id, title, icon, cost}`, the reward they pinned while it is still offered, else null (null for everyone else). `wishlist_pin` is in the `supabase_realtime` publication. The board reads a snapshot without them (an older database) as no shop and no wishes.

**Repeating goals (WP-80, D-123):** each goal also has `repeat`, `pays` (the points it, or each period, pays; null otherwise), `period` (the period going now, or the last started: `{start, end, outcome, next_start, days_due, days_done, days_missed, misses_allowed, days}`; null before its first) and `history` (its last five periods started, oldest first: `{start, end, outcome}`). A repeating goal's `celebrate` is a won period no board has celebrated yet, its `n` and `achieved_at` that period's.

**Shop, requests and goals (WP-20, D-59):** each member who earns rewards also has `available` (their balance less the cost of their `requested` redemptions, as `request_redemption()` reckons it), `requests` (their redemptions still `requested` or `approved`, and any settled in the last two days, newest first, at most six: `{id, item_id, title, icon, cost, status, at}`, where `at` is when it last changed) and `limited` (the ids of rewards with a weekly limit they have reached this household week); for everyone else `available` is null and both lists are empty. Each `shop` item adds `photo` (its path in the `rewards` bucket, or null), `description` and `left` (stock less its requested, approved and given redemptions; null without stock). `goals` lists the goals in play, `active` or `achieved` and not archived, for the family or a member still here who earns rewards, each child's first (reached first), then the family's: `{id, member_id, title, icon, photo, status, n (achievement_count), achieved_at, celebrate (achieved and not yet celebrated), end_date, logic, pct, rules: [{id, type, target, current, pct, met, streak, best}]}`, the progress as last evaluated (0 and not met before the first). `reward_catalog_item`, `redemption`, `reward_goal`, `reward_goal_progress` and `reward_rule_progress` are in the `supabase_realtime` publication (pgTAP `070` pins it, `230_board_shop_goals` the rest).

**Layout, descriptions and window (WP-35, D-66, D-67):** `layout {household, board}`: the household's layout and this board's own (`board_config.layout`, null when it has none); the board shows its own, else the household's, else the defaults. Each item in `occurrences` carries its chore's `description` (null when none) for "More info". The default window is yesterday through three weeks ahead (was two), for "Coming up".

**Calendar (WP-23, D-65):** `calendar` is `board_calendar(range.from, range.to)`: `{from, to, calendars, events}` for the calendars this board shows (§3.4). `calendar_source` and `device_calendar` are in the `supabase_realtime` publication, so a sync or a change to this board's choice tells it to read again (pgTAP `270_board_calendars`). The board reads a snapshot without it (an older database) as no calendar.

**Meals (WP-28, D-80):** `meals {week_from, entries, lunch}` for the household week holding today (from its `week_start`): `entries` are its `meal_plan_entry` rows, `{id, date, slot, member_id, name, icon, notes}` (`name` the library meal's or the text written in, `icon` the library meal's), by day, meal of the day (breakfast, snack, lunch, dinner) and order; `lunch` is `lunch_week(household, week_from)`. The five meal tables are in the `supabase_realtime` publication (070, 370 pin it).

**Sleep and wake (WP-34, D-116, D-117):** `device.sleep` is the board's `board_config.sleep` (null until set), and `school_days {from, to, days}` the household's `school_days()` from yesterday to a week ahead, so the board knows which night is a school night (a night takes its times from the day after it). The board decides from these when it is asleep; past `to` it counts Monday to Friday.

**Full shape**, as the slices arrive:

```
{ fetched_at, household: {timezone, week_start},
  members: [... incl. earns_rewards ...], day_types: {member_id: {date: type}},
  occurrences: [ family-visible occurrences due today plus open overdue tasks, with kind,
                 due_time, assignees, status, done_by ],
  points: { per member who earns rewards: balance, earned_total, open_requests, recent_ledger },
  catalog: [ reward_catalog_item rows (active) ], redemptions: [ open and recent ],
  streaks: { per member who earns rewards: current_good, best_good, current_bad,
             heatmap: [ member_daily_summary rows ] },
  goals: [ {goal, rules, progress} ],
  calendar: [ calendar_event_instance rows for this device's device_calendar selection ],
  meals: [ meal_plan_entry + meal ], lunch: [ effective mode per child per day ],
  school_menu: [ school_menu_day rows for buy days ] }
```

---

**Weather (WP-45, D-69):** `weather {temperature, high, low, code, day, unit, for_date, read_at}` from `weather_reading` while its last read worked (`failed_at` null) and is under 75 minutes old; otherwise null (no place, no read yet, the source failing, or the job behind). The board shows it beside the clock for its own date only, unless the layout turns it off.

**How a board hears a change (WP-126, D-159):** each board-readable table (the `supabase_realtime` publication) has three statement-level triggers, `board_notify_insert`, `board_notify_update` and `board_notify_delete`, that run `private.board_notify(scope, column)` (SECURITY DEFINER) over the statement's changed rows. It sends one Broadcast message, `realtime.send({"table": <name>}, 'change', 'board:<device id>', private => true)`, to each active board the rows concern: the household's boards (`household_id`, or `id` on `household`), or the board itself (`device.id`, `device_calendar.device_id`). One message a board a statement, however many rows; none for a statement that changes no row, for another household's board, or for a disconnected board. The message names the table only; the board reads its snapshot. Realtime authorization: the policy `board_hears_its_own_topic` on `realtime.messages` (select, `authenticated`) lets a board receive on `board:` followed by `private.device_id()` (the caller's board while active), Broadcast only; there is no insert policy, so no client sends on a board's topic. pgTAP `680_board_broadcast.test.sql`. The tables stay in the publication until a later change removes them (D-159).

### 4.7 Job framework functions (WP-07)

| Function | Who may call it | What it does |
|---|---|---|
| `private.call_job(job, payload)` | the owner only (pg_cron runs as it) | Reads `job_signing_secret` and `job_base_url` from Vault; if either is missing returns null (jobs are off), else queues `net.http_post` to `<base>/api/jobs/<job in kebab-case>` with the bearer secret, `{scheduled_at, …payload}` and a 30 s timeout. Refuses names that are not snake_case. |
| `public.job_health(household_id)` | admins, devices, service role (security invoker, so `job_run`'s RLS applies) | One row per HTTP job in `private.job_schedule`: `state` is `never` (no run), `failing` (last run errored, or ran 5 minutes without a result), `running`, `stale` (no `ok`/`skipped` run within twice its cadence) or `ok`; with `last_ok_at`, `last_run_at` and the error `message`. |
| `public.generate_household_occurrences(household_id)` | service role only (the `occurrence_gen` job) | Adds a household's missing occurrences from tomorrow to 14 days ahead, and late one-off tasks; returns `{added, from, through}`. Idempotent (WP-09, D-45). |
| `private.generate_occurrences()`, `private.replan()` | the job and triggers only | Make occurrences with their snapshots for a range; replace those nothing has happened to after a change (§3.2). Triggers: `trg_chore_replan`, `trg_chore_assignee_added`/`_removed`, `trg_member_replan` (from today), `trg_school_year_replan`, `trg_school_closure_replan`, `trg_member_school_profile_replan` (from tomorrow), `trg_household_settings_approval` (D-22); `trg_lunch_override_replan`, `trg_member_lunch_replan` (a child's lunch-day items, `private.replan_lunch_days()`, WP-61). |
| `set_week_start()`, `apply_week_start()` | admins; `apply_week_start` also the day-close job | Ask for a new start day for the week, held for the next week; apply it once its day has come (WP-57, D-84). |
| `no_school_today()`, `undo_no_school_today()` | admins | Today becomes a snow day in the school year it falls in and today is re-planned at once (only untouched items no longer due go); Undo removes today's own snow day and re-plans today (WP-57, D-84). Refused on a weekend, a day already off, or outside every school year. |
| `public.record_completions(events)` | admins and boards (security invoker, under RLS) | Records up to 100 completion events as the caller, each on its own: `recorded`, `duplicate`, `gone`, `refused` or `invalid`, with a reason and the occurrence as the caller sees it (WP-10, D-46). A parent's Mark done on time passes `marked_on_time` and `on_time_at` (WP-117). |
| `public.check_offs(occurrences)` | admins and boards (security invoker, under RLS) | [CHR-24] Each done or waiting occurrence's check-off: its time, and for a Mark done on time the time given, who marked it and the day (WP-117, §4.1). |
| `public.undo_uncheck_batch(batch_id)` | admins (security invoker: RLS and the event rules apply, so a board or another household is refused or finds nothing) | Puts back a "Not actually done" batch: each occurrence whose status still comes from the batch's `admin_uncomplete` gets an `admin_complete` by whoever had done it (the event the uncheck reversed), so it is approved and earns its points again; one changed since is left alone. Event ids come from the batch and the occurrence, so running it twice does nothing more. Returns `{restored, unchanged}` (WP-12, D-52). |
| `public.close_household_day(household_id)` | service role only (the `day_close` job) | Finalizes the household's past routines (`close_past_due`); returns `{closed, through}`. |
| `public.occurrence_status_drift(household_id)` | service role only (the `status_check` job) | Report-only rebuild of the past 14 days and the planned 14 ahead; returns `{from, through, drift, sample, points_drift, points_sample}`. `points_drift` counts members whose points for one of those occurrences differ from what it owes them (`private.points_drift`, WP-16). |
| `public.adjust_points(member, amount, reason, request_id)` | admins of the member's household (checked inside; `42501` otherwise) | Posts an `adjustment` of 1 to 10,000 points either way with a trimmed reason of up to 200 characters, as the caller. Refused for a member who does not earn rewards (`not_earning`) or is archived (`member_archived`), and for a bad amount (`bad_amount`) or reason (`reason_required`). Keyed `adj:{request_id}`: the same request again posts nothing and answers the same; a request id reused for a different member or amount is refused (`request_reused`). Returns `{id, duplicate, balance}` (WP-16). |
| `private.reconcile_occurrence_points(occurrence)`, `private.post_points()` | the trigger `trg_occ_points`; an operator's fix | Posts the difference between what an occurrence owes each member (its `points_snapshot` to each of `rewarded` while `completed` or `approved`, else 0) and what the ledger holds for them: an `earn` or a `reversal`, keyed `occ:{occurrence}:{member}:{n}` (WP-16). |
| `private.post_ledger(…)`, `private.member_balance(member)`, `private.backfill_points()` | definer functions only | The one writer for entries other than earn and reversal (`on conflict (dedupe_key) do nothing`, returning the new id or null); a member's balance; the migration's one-off earns for check-offs made before the ledger (safe to run again). |
| `private.prevent_ledger_change()` | trigger only | Keeps `points_ledger` append-only: no update, and no delete while its household exists. |
| `private.normalize_completion_event()`, `private.apply_completion_event()`, `private.prevent_event_change()` | triggers only | Normalize each event (§4.1 as built); fold it into the occurrence's status; keep events append-only. |
| `public.record_app_error(…)` | service role only | Inserts into `private.app_error`, trimming each field. The 7-argument form adds the household (WP-42); the 6-argument form stays for code deployed before it. |
| `public.household_errors(household_id, limit)` | that household's admins | Its server errors from the last 30 days, newest first (time, route, kind, message). |
| `public.system_usage()` | any admin | The database size, read live, and the latest Vercel reading from `private.usage_sample` (account total and this project's share, with when it was read). |

### 4.8 Admin access functions (WP-03)

All are `SECURITY DEFINER` with `search_path = ''`, and errors carry a stable code in `HINT` that the app maps to a message: `not_signed_in`, `setup_code_invalid`, `household_exists`, `not_admin`, `bad_email`, `admin_exists`, `invite_unknown`, `invite_used`, `invite_revoked`, `invite_expired`, `invite_other_email`, `other_household`.

| Function | Who may call it | What it does |
|---|---|---|
| `public.create_household(code, name, timezone, week_start)` | signed-in users | Uses a setup code (case and separators do not matter), then creates the household, its settings and the caller's `owner` link. One household per admin. |
| `public.create_invite(household_id, email)` | that household's admins | Returns a new token (shown once) and stores its hash, for 7 days; revokes an open invite to the same email; refuses an email that is already an admin. |
| `public.invite_preview(token)` | anyone | The household's name, the invited email and the state (`valid`, `used`, `revoked`, `expired`); nothing for an unknown token. |
| `public.accept_invite(token)` | signed-in users | Adds the caller as `admin` and marks the invite used. Refuses an unknown, used, revoked or expired invite, an account with another email, and an admin of another household. |
| `public.household_admins(household_id)` | that household's admins | Its admins with their sign-in emails, roles and when they joined. |
| `public.setup_code_usable(code)` | service role only | Whether a code would work, so the server can check it before creating an account. |
| `public.create_pairing_code(household_id, device_name)` | that household's admins | An 8-digit code for a named board, valid 10 minutes; only its hash is kept. |
| `public.redeem_pairing_code(code)` | anyone (the board, signed out) | Creates the board's auth user (`role=device`), its email identity and its `device` row, consumes the code, and returns the board's credential once. A wrong or used code answers `{ok: false, reason: invalid}` and is counted; past 20 in 10 minutes, `{reason: paused}`. |
| `public.revoke_device(device_id)` | that household's admins | Final: `status = revoked`, and the board's sign-in is banned. |
| `public.device_heartbeat(app_version)` | the board itself | Records `last_seen_at` (at most once a minute) and the app version. |
| `public.board_snapshot(from, to)` | the board itself (security invoker) | Everything the board shows, in one read (§4.6); null for anyone but an active board. |
| `public.set_board_layout(household, device, layout)` | that household's admins (security invoker: their RLS and column grants apply) | [BRD-05] Saves the household's home screen layout (`device` null; a null layout is the defaults) or a board's own in `board_config.layout` (a null layout removes it, so the board follows the household's again). A layout of the wrong shape is refused (`22023`, `bad_layout`); another household (`42501`) or a board not active in it (`P0002`, `not_found`) too (WP-35, D-67). |
| `private.valid_board_layout(layout)` | check constraints, `set_board_layout()` | Whether a layout has the known shape (null is fine: a board without its own). |
| `public.set_weather_place(household, place, latitude, longitude)`, `public.set_temperature_unit(household, unit)` | that household's admins (definer's rights after the admin check) | The weather's place, kept to two decimals (null clears it), and °F or °C. A new place or unit drops the last read, so a board never shows one place's or unit's weather as another's (WP-45, D-69). |
| `public.save_weather(household, result)` | the `weather` job (service role) and that household's admins | Stores a read `{ok: true, latitude, longitude, unit, temperature, high, low, weather_code, is_day, for_date, observed_at}` or a failure `{ok: false, error}`; a good read for a place or unit the household no longer has is dropped (`stale`); a failure keeps the last good values and marks them. |
| `public.mark_goal_celebrated(goal, n)` | a board or a parent of the goal's household | [RWD-08] Records that achievement `n` of a reached goal has been celebrated (`celebrated_at`). True when this call recorded it; false when it was already recorded or the goal is no longer reached at `n` (unachieved since, or reached again, which is celebrated on its own). Another household's goal is `P0002` (WP-20, D-59). |
| `public.member_history_facts(member, through)`, `public.save_member_history(member, through, days, segments, engine_version, read_at)` | the day-close job (service role), or a parent of the member's household | Read all of a member's facts for `evaluateHistory` (02 §5), every item whatever its visibility; replace their stored days and runs, leaving unchanged rows as they were, and clear their mark unless it is newer than the read (WP-17). |
| `public.save_goal(goal)` | a parent of the goal's household | [RWD-01] Adds a goal or changes one with its rules (`{id, household_id, member_id, title, description, icon, image_path?, start_date, end_date, rule_logic, rules}`). It checks the person earns rewards (or it is the family's), the dates, and 1 to 5 rules with this household's tags and items. It refuses a started goal's new person or start date, a started goal's end date added or moved to before the household's today (`end_in_past`, WP-79), a reached goal's new rules, dates, person or payout (`goal_achieved`, D-115), and a finished goal's new rules or dates. A started goal's end date can be taken off. New dates, logic or rules start a new `rules_version` (`rules_changed`, with before and after) and mark the goal. Saving the same thing again changes nothing (WP-19). |
| `public.redeem_goal(goal)`, `public.cancel_goal(goal)`, `public.clear_goal_review(goal)` | a parent of the goal's household | [RWD-09] An achieved goal becomes `redeemed`, with who and when. A goal that isn't redeemed becomes `cancelled` and moves to history. A redeemed goal's review flag clears. Each is safe to send twice (WP-19). |
| `public.goals_to_evaluate(household, engine_version)`, `public.goal_facts(goal)`, `public.save_goal_evaluation(goal, status, rules_version, evaluation, engine_version, read_at)` | `progress_reconcile` (service role), or a parent of the household | [RWD-04] The goals to evaluate now. One goal's input for `evaluateGoal` (02 §5), with the household's today. Storing an evaluation and applying its status changes once, refused if the goal's status or rules changed since the read (WP-19, D-56). |
| `public.history_dirty_members(household, engine_version)` | the job only | The members to rebuild: marked, or with rows an older engine made. |
| `public.member_history_stale(member, engine_version)` | a parent of the household | Whether the Insights page must rebuild the member first. |
| `public.member_insights(member, from, to)` | parents (security invoker: RLS applies) | One member's insights over 1 to 367 closed days: streaks over all history, routines done of those that counted, the days, the five most missed, completion by tag, and what a parent did next to their check-offs (RWD-12). |
| `public.link_my_member(member)` | a signed-in parent of the member's household | [ACC-04] Links the caller's own sign-in to `member`: an adult of their household, not archived, with no one else's sign-in (else `23514`: `not_adult`, `member_archived`, `linked_to_someone_else`; a member of another household, or none, is `P0002`). The sign-in moves from any other member it was on, archived or not (`moved_from`); linking the member already linked changes nothing (`duplicate`). Only one's own: an admin sets anyone's link from the member form (D-61). |
| `private.check_member_user()`, `private.unlink_departed_admin()` | triggers only | Refuse a member linked to anyone but an admin of its household; unlink the member when its admin leaves (WP-04). |
| `public.resolve_day_type(member, date)`, `public.member_school_year(member, date)`, `public.school_day_type(year, date)` | signed-in users, service role (security invoker) | A member's day type on a date, the school year they follow, and a date's type in a year (§4.4, WP-21). |
| `public.household_day_types(household_id, date)` | that household's admins and board (security invoker) | Each active member's day type and school year on a date. |
| `public.school_days(household_id, from, to)` | that household's admins and board (security invoker); anyone else gets no days | The household's school days over up to 401 days: a day any active member's day type is `school_day`; with no school year at all, Monday to Friday. Which night is a school night for a board's sleep and wake (WP-34, D-117). |
| `public.school_year_days(year)` | that household's admins and board (security invoker) | Every date of a school year with its day type, for the admin timeline. |
| `public.chore_day_type_matches(chore, date)` | signed-in users, service role (security invoker) | Whether an item applies on a date by day type: any active assignee's day type is in its `day_types` (SCH-03). |
| `private.school_year_guard()`, `private.school_dates_guard()`, `private.school_profile_guard()` | triggers only | Default years don't overlap; terms and closures stay inside their year; a member follows one year on any date (D-44). |
| `public.save_chore(household_id, id, item, assignees, tags)` | admins (security invoker, under their RLS) | Adds (`id` null) or edits an item, replaces its assignees and its active tags, in one transaction (WP-08). Assignees must be active members of the household (at least one, else `chore_needs_assignee`); archived tags already on the item stay. On an edit, a field left out of `item` keeps its value. An item the caller cannot see is `chore_not_found`. |
| `private.chore_guard()` | triggers only | Sets `created_by` and `start_date` on insert; keeps `created_by`; lets only the creator change `visibility` (`visibility_creator_only`, D-43). |
| `private.audit_row()` | triggers only | Writes one `audit_log` row per changed row (§3.1); skips rows whose household is being deleted. Rows about an item (`chore`, `chore_assignee`, `chore_tag`) carry its `chore_id`; its completion events are their own record and are not copied here (D-46); an assignee or tag row names the member or tag as `entity_id`. |

## 5. Rules-engine contract (`packages/rules-engine`)

Pure functions, no I/O, no `Date.now()` (the clock is an input).

```ts
type RuleType = 'COUNT' | 'STREAK' | 'DAILY_ALL_DONE' | 'POINTS' | 'DAYS_DUE';
type Repeat = 'none' | 'week' | 'month' | 'term';   // WP-80: goal.repeat (absent: none)
type OccurrenceStatus = 'scheduled'|'completed'|'pending_approval'|'approved'
                      | 'rejected'|'skipped'|'missed';
type MemberStatus = OccurrenceStatus | 'covered';   // per member: someone else did it (neutral)
interface RuleScope { all?: boolean; chore_ids?: string[]; tag_ids?: string[] }  // items or tags: either matches
interface Qualify { mode: 'all_scheduled' | 'min_count' | 'min_pct'; value?: number }
interface StreakParams {                        // a STREAK rule's params
  grace_per_week: number;                       // bad days forgiven per household week (default 1)
  qualify: Qualify;                             // when a day is good (default all_scheduled)
}
interface Rule { id: string; type: RuleType; target: number; scope: RuleScope;
                 params: Record<string, unknown> }
interface OccurrenceFact {                      // from v_member_occurrence: one per occurrence and member
  id: string; chore_id: string; member_id: string; kind: 'chore'|'task'; tag_ids: string[];
  due_date: string; credit_date: string|null; status: MemberStatus; credited: boolean;
  points: number }
type GoalStatus = 'draft'|'scheduled'|'active'|'achieved'|'redeemed'|'expired'|'cancelled';
interface GoalInput { goal: { id: string; member_id: string|null; start_date: string;
                              end_date: string|null; rule_logic: 'all'|'any'; status: GoalStatus };
                      rules: Rule[]; occurrences: OccurrenceFact[];
                      asOf: string /* household-local date */; weekStart: number /* 0 Sunday … 6 */;
                      terms?: { start_date: string; end_date: string }[] /* a term goal's (WP-80) */ }
interface RuleProgress { rule_id: string; type: RuleType; current_value: number; target_value: number;
                         pct: number; is_met: boolean; current_streak: number|null;
                         best_streak: number|null; last_qualifying_date: string|null }
interface GoalTransition { type: 'started'|'achieved'|'unachieved'|'expired'|'needs_review';
                           from: GoalStatus; to: GoalStatus }
interface GoalEvaluation { goal_id: string; pct: number; is_achieved: boolean;
                           rules: RuleProgress[]; transitions: GoalTransition[] }

function evaluateGoal(input: GoalInput): GoalEvaluation;   // deterministic, side-effect free

// History (RWD-11): raw good and bad runs, no grace, used for insights and the heatmap
interface HistoryInput { memberId: string; occurrences: OccurrenceFact[]; asOf: string;
                         through?: string }   // last day to include; default asOf
interface DailySummary { date: string; scheduled: number; done: number; missed: number;
                         skipped: number; covered: number; points: number;
                         dayClass: 'good'|'bad'|'neutral'|'open' }
interface StreakSegment { kind: 'good'|'bad'; start: string; end: string|null; length: number }
function evaluateHistory(input: HistoryInput):
  { days: DailySummary[]; segments: StreakSegment[];
    current: { kind: 'good'|'bad'|null; length: number }; bestGood: number; worstBad: number };

const ENGINE_VERSION = 4;   // stored on derived rows; bumping it forces a full recompute (2: WP-80's periods; 3: WP-81's times and steps; 4: WP-82's periods won and every child)
```

`missed` is now an input status, not something the engine infers. The engine never reads a clock; "today" is `asOf`. Stored history (WP-17, D-55) is evaluated as of today `through` yesterday, so a miss yesterday makes it a bad day; as of yesterday itself it would be today, which is never bad. Facts are per member (D-30): a goal for a member counts only facts where that member is `credited`; a family goal (`member_id` null) counts each done occurrence once. Tasks count toward `COUNT` and `POINTS` on their `credit_date` and never make a day bad (D-31).

### Rule semantics

| Rule | Counts | Edge cases |
|---|---|---|
| `COUNT` | in-scope occurrences in `completed`/`approved` credited to the member, with `credit_date` in `[start, end]` | `pending_approval`, `rejected`, `missed`, `covered` do not count; `undo` removes the count |
| `POINTS` | sum of `points` for the same set | uses `points_snapshot`, so later chore edits don't change history |
| `DAILY_ALL_DONE` | number of days where **every** in-scope routine is done | tasks are ignored; `covered` and `skipped` are neutral; days with zero routines are not counted and not penalized |
| `STREAK` | consecutive qualifying days | see below |

**Day classes (history and streaks)**

| Class | Definition |
|---|---|
| `neutral` | No in-scope routines, or all `skipped` or `covered`. Does not extend or break a run. |
| `good` | The qualify mode is satisfied (default: every routine that counts is done). Today counts as soon as it qualifies (D-51). |
| `open` | Today, unless already good; or a day with a routine still `scheduled`, `rejected` or `pending_approval` (not yet settled, or waiting for a parent). Never counted as bad; does not extend or break a run. |
| `bad` | A past, settled day where the qualify mode is not satisfied, so at least one routine was `missed`. |

**Raw history** (`evaluateHistory`): a good streak is consecutive `good` days; a bad streak is consecutive `bad` days; `neutral` days are transparent. No grace. This is what the board's "current streak" flame, the heatmap, and the parent insights show.

**Goal streaks** (`STREAK` rule)

- Same day classes, plus up to `grace_per_week` bad days per household week are forgiven (they neither extend nor reset). A further bad day resets `current_streak` to 0.
- **Today never counts as a miss** until the household-local day has been finalized.
- `best_streak` is always reported alongside `current_streak`.
- A goal is achieved when `rule_logic = 'all'` → every rule met; `'any'` → at least one rule met. `pct` = mean of rule completion (`all`) or max (`any`), capped at 100.
- **Achievement is derived and reversible.** A goal is achieved only while its rules are met by occurrences that are currently in a done status. If a completion is later reversed (uncheck, bulk uncheck, rejection) and the rules are no longer met, the goal returns from `achieved` to `active`, `achieved_at` and `celebrated_at` are cleared, and an `unachieved` event is logged.
- **Payouts follow achievement.** On achievement the `payout` executes once per achievement (custom: celebration only; points: a `bonus` ledger entry with dedupe `goal:{id}:payout:{n}`; catalog_item: an auto-approved `redemption`), where `n` counts achievements of that goal. On `unachieved`, a points payout is cancelled by a `reversal` entry (dedupe `goal:{id}:payout_rev:{n}`) and an unfulfilled catalog redemption is cancelled. If the reward was already `fulfilled` or the goal already `redeemed`, the status is left alone, a `needs_review` event is logged, and the admin sees a flag. The points reversal still posts.
  **As built (WP-39, D-75):** `private.pay_goal` pays n (points to the child, or to each child who earns rewards for a family goal; a shop reward as a `system` request, approved, `cost_snapshot` 0); the `achieved` event's `paid` says what. `private.settle_goal_points` sums each child's entries for (goal, n) and posts the difference to all or nothing, so undoing and redoing nets out; `private.take_back_goal` also calls off an approved reward and reports a given one, which flags the goal (`why: reward_given`); `payout_reversed` logs what was taken back. A redeemed goal is flagged (`why: undone`) and its points taken back when it stops being met (it was met at the last evaluation), and they are put back (`payout_restored`) when it is met again; its reward is left as it is.
- Re-achieving after a fix starts a new achievement (`n+1`) and celebrates and pays out again.

### Recompute guarantees

- Given identical inputs, output is identical (property-tested).
- Changing a goal's rules triggers `recomputed` on the next evaluation, replayed against full history in `[start, end]`. The admin UI shows a **preview** of the new result before saving (RWD-10). **As built (WP-39):** `public.goal_preview_facts(goal jsonb)` (a parent's only; reads only) returns what `goal_facts` would read for the form's dates and person, with the saved goal's status (or `scheduled`), through the same `private.goal_facts_between`; the app runs the engine on it and on `goal_facts` for the saved goal. **WP-101 (D-128):** it also returns `closures` (`private.goal_closures(household, member, from, to)`): each closure of the school calendar on a weekday from 31 days before today to 31 after, `{date, member_id, name, kind}`, for the goal's person (the school year they follow), or for each child who earns rewards and the household's default year (`member_id` null) on a family goal; the form's live summary names the day off from it.
- `engine_version` is stored on derived rows; bumping it forces a full recompute in the nightly job. `member_daily_summary` and `streak_segment` are rebuilt the same way.

**As built (WP-15, D-51).**

- **Facts.** Done means `completed` or `approved` and credited to the member. Credited and `pending_approval` is waiting. Done or waiting without credit is `covered`. A family goal reads each occurrence once, as whoever did it saw it: the credited view first, then any view but a covered one.
- **Qualify.** `min_count n` is met by n routines done, or by all of them on a day with fewer than n. `min_pct p` (0 < p ≤ 100) is met by at least p% done.
- **The window.** COUNT and POINTS count done facts by `credit_date` (a routine's due date, a task's day done), from `start_date` to the end date or today, whichever comes first. DAILY_ALL_DONE counts the good days (every routine that counts done) in the same window.
- **Streaks.** STREAK reports `current_streak` and `best_streak` over the window. It is met once `best_streak` reaches the target, so a later bad day does not take back a reached target while the days that reached it stay done. `current_value` is the run going now until then.
- **Progress.** Each rule's `pct` is min(100, value ÷ target × 100), or 100 once met, rounded to two decimals. A target of 0 is met at once.
- **Transitions,** applied in turn:
  - scheduled → active on the start date;
  - active → achieved while met, or → expired after the end date;
  - expired → achieved, when a parent's late credit inside the window meets it;
  - achieved → active when no longer met, then → expired if the window has passed;
  - redeemed stays redeemed, with `needs_review`;
  - draft and cancelled never change.

  The caller logs them as `reward_goal_event` rows and runs payouts (WP-19, WP-39).
- **Repeating goals (WP-80, D-101, D-123).** With `goal.repeat` set, the goal's dates are cut into periods (each household week from `weekStart`, each calendar month, or each of `terms`; days between terms belong to none), the first and last cut to the goal's dates, up to the one holding `asOf` (or its end). Each period is worked out on its own: every rule's window is the period's days up to today. `DAYS_DUE` ("every day it's due") tallies the routines in scope on each day of the period, today and later ones included (as far as they are planned): a day is due when anything in scope counts that day (skipped and covered don't), good when all of it is done, missed once settled undone (today never). Its target is the days due less `misses_allowed`, and at least 1 when anything is due; it is met once that many days are good. A period is **won** when its rules are met (all or any), **missed** at once when a `DAYS_DUE` rule has more misses than allowed (all; any: every such rule) or when it closes unmet, **neutral** when it closes with nothing in scope due (a break), and **open** otherwise. The result's `periods` lists them, each with its rules' progress, `next_start` (the next period's first day inside the goal's dates), the first `DAYS_DUE` rule's days and, for a week, each day's mark. The goal's `pct`, `rules` and `is_achieved` are the period going now (or the last); its transitions are only `started` and `expired`. `DAYS_DUE` on a goal that doesn't repeat, or an unknown repeat, throws.
- **Done by a time, and steps (WP-81, D-102, D-124).** A fact carries `due_time` and `done_at` (its tick's time on the household's clock, `'YYYY-MM-DDTHH:MM'`). A rule with `params.on_time` counts a tick after its time (each chore's `due_time`, a chore without one never late; or the time given), to the minute, as a miss for that rule only; such a day of a week is marked `late`. `goal.steps` (highest first: the goal's own target and points, then up to 3 lower) are read by days missed (one `DAYS_DUE` rule), the number reached (one other rule) or the goal's weighted % (two or more rules, each `weight`, totalling 100). Each period, or a one-off goal, gets `step: {reached, best, final, amount, value}`; it is won (or reached) when the step is final: the top at once, a lower one when it closes or, by days missed, as soon as every higher step is out of reach.
- **Perfect periods, and every child (WP-82, D-103, D-126).** A `PERIODS_WON` rule reads `GoalInput.sources[goal_id]` (`[{start, end, outcome}]`): the periods starting inside the goal's (or period's) window, in order; in total it counts the won ones, in a row the best run of won ones (neutral and open pass over, missed breaks it), met once the run reaches the target. `goal.each_child` with `GoalInput.members` works a family goal out for each member as their own goal; each period (or the one-off goal) gets `children: [{member_id, contributes, outcome, pct, days_due, days_done, days_missed, days}]`, where `contributes` is something in scope due for them in it (and, for a period, not neutral); it is won when every child who contributes has won and one does, lost as soon as one has lost, neutral when none contributes, and its `pct` and rules are the child furthest behind.
- **Bad input.** A malformed date, week start, target or streak param throws a `RangeError` rather than guess. A stored null param is the same as unset.
- **Tests.** 62 Vitest tests: one named test per edge case above, and nine fast-check properties. The properties check that results are deterministic and independent of the order facts arrive in and of the machine's time zone, and that settled days come out the same when replayed later. They also check runs against an independent reading of the day classes, goal streaks with no grace against the raw history, that doing more never lowers progress, and that tasks, skipped and covered routines never change a day. Coverage is 100% of lines and 96.7% of branches (the gate is 90%). Seventeen deliberate breaks of the engine are each caught.

---

## 6. Indexing, retention, lifecycle

| Concern | Decision |
|---|---|
| Hot read paths | `chore_occurrence_assignee (household_id, member_id, due_date)`, `chore_occurrence (household_id, due_date, status)`, open tasks (partial index), `chore_completion_event (done_by)` (GIN), `points_ledger (household_id, member_id, created_at)`, `member_daily_summary (member_id, summary_date)`, `calendar_event_instance (household_id, local_start_date)`, `meal_plan_entry (household_id, plan_date, slot)` |
| Retention | Events and goal history kept indefinitely (tiny volume). `calendar_event_instance` pruned to window. `job_run` and `reminder_delivery` pruned at 90 days, `private.app_error` at 30 days, `private.usage_sample` at 90 days (by the usage workflow), pg_cron's run history at 7 days and `private.pairing_failure` after a day (the `purge_history` schedule); `push_subscription` deleted on a 404/410 from the push service. `points_ledger`, `member_daily_summary`, `streak_segment` kept indefinitely. `audit_log` kept 2 years. |
| Export | `/admin/settings/export` returns a JSON/CSV bundle of all household data (NFR-05). |
| Delete | Household deletion cascades via a documented procedure (not raw FK cascade on append-only tables); child profile deletion removes `member` PII and anonymizes events. |
| Migration order | tenancy → devices → tags + chores/occurrences (assignee snapshot, per-member view)/events + status projection → points ledger + catalog + redemptions → history tables + `close_past_due` → rewards (+ triggers) → school year + `resolve_day_type` → calendar (+ `device_calendar`) → meals/menu → `board_snapshot` → RLS pgTAP suite |
| Seed data | the demo family (`supabase/seed.sql`, D-37), a household under a fixed id that previews and e2e run as; re-running the seed resets only it: 2 admins (earns rewards off), 2 children, 4 tags, 6 chores (one shared with a parent), 4 adult tasks (one private, one overdue, one repeating), 14 days of mixed good/missed history, 5 catalog items with a points balance, 2 goals (count + streak, one with a points payout), 1 ICS fixture, 1 school year with breaks, 1 week of meals |

---

## 7. Entity → requirement map

| Entity | Requirements |
|---|---|
| `household`, `household_settings`, `household_user`, `invite`, `member` | ACC-01..04, NFR-09, PTS-07 |
| `device`, `device_pairing` | DEV-01..03, NFR-04 |
| `audit_log` | ACC-05, CHR-13 |
| `private.household_setup_code` | ACC-01 |
| `job_run`, `private.job_schedule`, `private.app_error` | DEV-08, CAL-06, MENU-04, NFR-07 |
| `chore`, `chore_assignee`, `chore_occurrence` (incl. `status`), `chore_occurrence_assignee`, `v_member_occurrence` | CHR-01..03, CHR-07, CHR-09, CHR-11..14, SCH-03 |
| `tag`, `chore_tag` | CHR-10, RWD-02 |
| `reminder_preference`, `push_subscription`, `reminder_delivery` | CHR-15..17 |
| `chore_completion_event` | CHR-04..09, DEV-06, NFR-06 |
| `points_ledger`, `v_points_balance`, `reward_catalog_item`, `redemption`, `points_rule` | PTS-01..06 |
| `penalty_reason`, `penalty`, `penalty_payment` | PTS-09 |
| `member_daily_summary`, `streak_segment` | RWD-11, RWD-12 |
| `reward_goal`, `reward_rule`, `reward_rule_progress`, `reward_goal_progress`, `reward_goal_event` | RWD-01..10, RWD-13 |
| `calendar_source`, `calendar_event`, `calendar_event_instance` | CAL-01..08 |
| `device_calendar` | CAL-05 |
| `school_year`, `school_term`, `school_closure`, `member_school_profile` | SCH-01..04, MEAL-04 |
| `meal`, `meal_plan_entry`, `lunch_override` | MEAL-01..08 |
| `menu_source`, `school_menu_day` | MENU-01..05, MEAL-05 |
