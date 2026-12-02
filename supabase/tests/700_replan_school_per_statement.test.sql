-- [NFR-12-j][SCH-02] WP-128: a change to the school year, its closures or who follows which year
-- replans each household it touches once a statement, not once a row, with the same days as before:
-- closures added in one statement for two households take a school-days chore off both households'
-- closed days; moved, the days follow; removed, the days come back. Dates are relative to today.
begin;
set local client_min_messages = warning;
-- Counts this transaction's calls of a function (pg_stat_get_xact_function_calls).
set local track_functions = 'all';
select plan(12);

insert into auth.users (id, email) values ('70010000-0000-0000-0000-000000000001', 'parent@example.com');
insert into public.household (id, name, timezone) values
  ('70000000-0000-0000-0000-000000000001', 'First family', 'America/New_York'),
  ('70000000-0000-0000-0000-000000000002', 'Second family', 'America/New_York');
insert into public.member (id, household_id, display_name, role) values
  ('70011000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', 'Maya', 'child'),
  ('70011000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000002', 'Leo', 'child');

create function pg_temp.today() returns date language sql as $$
  select private.household_today('70000000-0000-0000-0000-000000000001')
$$;
-- The days from d1 to d2 the household's Homework is due on.
create function pg_temp.due(p_household uuid, d1 date, d2 date) returns int language sql as $$
  select count(*)::int from public.chore_occurrence o join public.chore c on c.id = o.chore_id
   where o.household_id = p_household and c.title = 'Homework' and o.due_date between d1 and d2
$$;
-- The weekdays from d1 to d2.
create function pg_temp.weekdays(d1 date, d2 date) returns int language sql as $$
  select count(*)::int from generate_series(d1, d2, interval '1 day') g where extract(isodow from g) < 6
$$;
create function pg_temp.replans() returns bigint language sql as $$
  select coalesce(pg_stat_get_xact_function_calls('private.replan(uuid, date, uuid[])'::regprocedure), 0)
$$;

insert into public.school_year (id, household_id, name, start_date, end_date, is_default)
select ('7003000' || n || '-0000-0000-0000-000000000001')::uuid, h, 'This year',
       pg_temp.today() - 60, pg_temp.today() + 200, true
  from (values (1, '70000000-0000-0000-0000-000000000001'::uuid),
               (2, '70000000-0000-0000-0000-000000000002'::uuid)) v (n, h);
insert into public.chore (id, household_id, title, kind, points, schedule, day_types, created_by, start_date)
select ('7004000' || n || '-0000-0000-0000-000000000001')::uuid, h, 'Homework', 'chore', 5,
       '{"freq": "daily"}', array['school_day'], '70010000-0000-0000-0000-000000000001', pg_temp.today() - 30
  from (values (1, '70000000-0000-0000-0000-000000000001'::uuid),
               (2, '70000000-0000-0000-0000-000000000002'::uuid)) v (n, h);
insert into public.chore_assignee (household_id, chore_id, member_id) values
  ('70000000-0000-0000-0000-000000000001', '70040001-0000-0000-0000-000000000001', '70011000-0000-0000-0000-000000000001'),
  ('70000000-0000-0000-0000-000000000002', '70040002-0000-0000-0000-000000000001', '70011000-0000-0000-0000-000000000002');

create function pg_temp.tests() returns setof text language plpgsql as $$
declare
  v_first  constant uuid := '70000000-0000-0000-0000-000000000001';
  v_second constant uuid := '70000000-0000-0000-0000-000000000002';
  d1 constant date := pg_temp.today() + 3;
  d2 constant date := pg_temp.today() + 9;
  v_calls bigint;
begin
  -- The triggers: once a statement for each event, none a row.
  return next is(
    (select count(*)::int from pg_trigger t
      where t.tgrelid in ('public.school_year'::regclass, 'public.school_closure'::regclass,
                          'public.member_school_profile'::regclass)
        and t.tgfoid = 'private.replan_school_rows()'::regprocedure and (t.tgtype & 1) = 0),
    9, '[NFR-12-j] the school year, closures and profiles replan by statement: insert, update and delete');
  return next is(
    (select count(*)::int from pg_trigger t join pg_proc p on p.oid = t.tgfoid
      where t.tgrelid in ('public.school_year'::regclass, 'public.school_closure'::regclass,
                          'public.member_school_profile'::regclass)
        and p.proname like 'replan%' and (t.tgtype & 1) = 1),
    0, '[NFR-12-j] no school replan is left by row');

  return next is(pg_temp.due(v_first, d1, d2), pg_temp.weekdays(d1, d2),
    '[SCH-02] before the closures, Homework is due each weekday of the week ahead');

  -- Seven closures for the first household and two for the second, in one statement.
  v_calls := pg_temp.replans();
  insert into public.school_closure (household_id, school_year_id, name, closure_type, start_date, end_date)
  select h, y, 'Closed ' || g, 'break', d, d
    from (values (v_first, '70030001-0000-0000-0000-000000000001'::uuid),
                 (v_second, '70030002-0000-0000-0000-000000000001'::uuid)) v (h, y),
         lateral generate_series(d1, case when h = v_first then d2 else d1 + 1 end, interval '1 day') with ordinality s (d, g);
  return next is(pg_temp.replans() - v_calls, 2::bigint,
    '[NFR-12-j] closures added for two households in one statement replan each household once');
  return next is(pg_temp.due(v_first, d1, d2), 0,
    '[SCH-02] the first household''s closed days have no Homework');
  return next is(pg_temp.due(v_second, d1, d1 + 1), 0,
    '[SCH-02] the second household''s closed days have no Homework');
  return next is(pg_temp.due(v_second, d1 + 2, d2), pg_temp.weekdays(d1 + 2, d2),
    '[SCH-02] the second household''s other days keep theirs');

  -- Moved a week on, in one statement: the days follow, with one replan.
  v_calls := pg_temp.replans();
  update public.school_closure set start_date = start_date + 7, end_date = end_date + 7
   where household_id = v_first;
  return next is(pg_temp.replans() - v_calls, 1::bigint,
    '[NFR-12-j] seven closures moved in one statement replan their household once');
  return next is(pg_temp.due(v_first, d1, d2), pg_temp.weekdays(d1, d2),
    '[SCH-02] moved, the days they left have Homework again');
  return next is(pg_temp.due(v_first, d1 + 7, least(d2 + 7, pg_temp.today() + 14)), 0,
    '[SCH-02] and the days they moved to have none, as far as the plan goes');

  -- Removed for both in one statement: the days come back.
  v_calls := pg_temp.replans();
  delete from public.school_closure where household_id in (v_first, v_second);
  return next is(pg_temp.replans() - v_calls, 2::bigint,
    '[NFR-12-j] closures removed for two households in one statement replan each once');
  return next is(pg_temp.due(v_second, d1, d2), pg_temp.weekdays(d1, d2),
    '[SCH-02] removed, the second household''s closed days have Homework again');
end $$;

select * from pg_temp.tests();
select * from finish();
rollback;
