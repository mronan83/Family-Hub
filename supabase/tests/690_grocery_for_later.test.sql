-- [MEAL-31] Not this week, and For later (WP-127, D-160): open items parked by a parent, kept as they
-- were; Add back puts them on the list again (a meal's reason gone or past becoming the parent's
-- own); Clear and its Undo; adding the thing again brings it back; never a buy; never on the board,
-- where a parked ask still reads On the list until the day ends.
begin;
select plan(25);

insert into auth.users (id, email) values
  ('69100000-0000-0000-0000-000000000001', 'parent@example.com'),
  ('69300000-0000-0000-0000-000000000003', 'neighbour@example.com'),
  ('69d00000-0000-0000-0000-00000000000d', null);
insert into public.household (id, name, timezone) values
  ('69000000-0000-0000-0000-000000000001', 'Later family', 'America/Chicago'),
  ('69000000-0000-0000-0000-000000000002', 'Neighbours', 'America/Chicago');
insert into public.household_settings (household_id) values
  ('69000000-0000-0000-0000-000000000001'), ('69000000-0000-0000-0000-000000000002');
insert into public.household_user (household_id, user_id, role) values
  ('69000000-0000-0000-0000-000000000001', '69100000-0000-0000-0000-000000000001', 'owner'),
  ('69000000-0000-0000-0000-000000000002', '69300000-0000-0000-0000-000000000003', 'owner');
insert into public.device (id, household_id, name, auth_user_id) values
  ('69dd0000-0000-0000-0000-000000000001', '69000000-0000-0000-0000-000000000001', 'Kitchen',
   '69d00000-0000-0000-0000-00000000000d');
insert into public.member (id, household_id, display_name, role) values
  ('69110000-0000-0000-0000-00000000000d', '69000000-0000-0000-0000-000000000001', 'Leo', 'child');
insert into public.meal (id, household_id, name) values
  ('69f00000-0000-0000-0000-000000000001', '69000000-0000-0000-0000-000000000001', 'Tacos');
insert into public.meal_plan_entry (id, household_id, plan_date, slot, meal_id) values
  -- Past, still ahead, and one taken off the plan while its thing is parked.
  ('69e00000-0000-0000-0000-000000000001', '69000000-0000-0000-0000-000000000001',
   private.household_today('69000000-0000-0000-0000-000000000001') - 3, 'dinner', '69f00000-0000-0000-0000-000000000001'),
  ('69e00000-0000-0000-0000-000000000002', '69000000-0000-0000-0000-000000000001',
   private.household_today('69000000-0000-0000-0000-000000000001') + 3, 'dinner', '69f00000-0000-0000-0000-000000000001'),
  ('69e00000-0000-0000-0000-000000000003', '69000000-0000-0000-0000-000000000001',
   private.household_today('69000000-0000-0000-0000-000000000001') + 4, 'dinner', '69f00000-0000-0000-0000-000000000001');

create function pg_temp.as_user(p_sub uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated')::text, true);
end $$;
create function pg_temp.parent() returns void language sql as $$
  select pg_temp.as_user('69100000-0000-0000-0000-000000000001') $$;
create function pg_temp.neighbour() returns void language sql as $$
  select pg_temp.as_user('69300000-0000-0000-0000-000000000003') $$;
create function pg_temp.board() returns void language sql as $$
  select pg_temp.as_user('69d00000-0000-0000-0000-00000000000d') $$;
create function pg_temp.as_owner() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '{}', true);
end $$;
create function pg_temp.item(p_key text, p_status text default null) returns public.grocery_item language sql as $$
  select * from public.grocery_item
   where household_id = '69000000-0000-0000-0000-000000000001' and name_key = p_key
     and (p_status is null or status = p_status)
   order by created_at desc limit 1 $$;
create temp table k (key text, id uuid);
grant select on k to authenticated;
create function pg_temp.ids(p_keys text[]) returns uuid[] language sql as $$
  select array_agg(id) from k where key = any (p_keys) $$;

-- Butter, bought once before (a tick in its history).
insert into public.grocery_item (household_id, list_id, name, name_key, category_id, status, ticked_at)
select l.household_id, l.id, 'Butter', 'butter', c.id, 'ticked', now() - interval '9 days'
  from public.grocery_list l join public.grocery_category c on c.household_id = l.household_id and c.is_other
 where l.household_id = '69000000-0000-0000-0000-000000000001';
insert into public.grocery_item_event (household_id, item_id, kind, at)
select household_id, id, 'ticked', ticked_at from public.grocery_item where name_key = 'butter';

select pg_temp.parent();
select public.add_groceries('69000000-0000-0000-0000-000000000001', jsonb_build_array(
  jsonb_build_object('name', 'Coconut water', 'key', 'coconut water', 'amount', '×2', 'brand', 'Vita Coco',
                     'store_id', (select id from public.grocery_store where household_id = '69000000-0000-0000-0000-000000000001' and name = 'Costco')),
  jsonb_build_object('name', 'Taco shells', 'key', 'taco shell', 'amount', '×2',
                     'reason', jsonb_build_object('kind', 'meal', 'label', 'Tacos', 'meal_plan_entry_id', '69e00000-0000-0000-0000-000000000001')),
  jsonb_build_object('name', 'Salsa', 'key', 'salsa', 'amount', '1 jar',
                     'reason', jsonb_build_object('kind', 'meal', 'label', 'Tacos', 'meal_plan_entry_id', '69e00000-0000-0000-0000-000000000002')),
  jsonb_build_object('name', 'Tortillas', 'key', 'tortilla', 'amount', '×8',
                     'reason', jsonb_build_object('kind', 'meal', 'label', 'Tacos', 'meal_plan_entry_id', '69e00000-0000-0000-0000-000000000003')),
  jsonb_build_object('name', 'Fruit snacks', 'key', 'fruit snack',
                     'reason', jsonb_build_object('kind', 'ask', 'member_id', '69110000-0000-0000-0000-00000000000d')),
  jsonb_build_object('name', 'Butter', 'key', 'butter')));
select pg_temp.as_owner();
insert into k select name_key, id from public.grocery_item
 where household_id = '69000000-0000-0000-0000-000000000001' and status = 'open';
insert into public.grocery_ask (household_id, member_id, name, name_key, status, item_id, decided_at)
select household_id, '69110000-0000-0000-0000-00000000000d', 'Fruit snacks', 'fruit snack', 'added', id, now()
  from public.grocery_item where name_key = 'fruit snack';

-- MEAL-31-a: parking, a parent's only.
select pg_temp.neighbour();
select throws_ok($$ select public.park_groceries(pg_temp.ids(array['coconut water'])) $$, '42501', null,
                 '[MEAL-31-a] another household''s parent cannot park the family''s things');
select pg_temp.board();
select throws_ok($$ select public.park_groceries(pg_temp.ids(array['coconut water'])) $$, '42501', null,
                 '[MEAL-31-a] a board cannot park things');
select pg_temp.parent();
select is(public.park_groceries(pg_temp.ids(array['coconut water', 'taco shell', 'salsa', 'tortilla', 'fruit snack', 'butter'])), 6,
          '[MEAL-31-a] Not this week moves each open thing to For later');
select pg_temp.as_owner();
select ok((select i.status = 'later' and i.parked_by = '69100000-0000-0000-0000-000000000001' and i.parked_at is not null
                  and i.amount is null and i.store_id is not null and i.brand_id is not null
             from pg_temp.item('coconut water') i),
          '[MEAL-31-a] a parked thing keeps its store and brand, with who parked it and when');
select is((select string_agg(r.kind || ':' || coalesce(r.amount, ''), ',' order by r.kind)
             from public.grocery_item_reason r where r.item_id = (pg_temp.item('taco shell')).id), 'meal:×2',
          '[MEAL-31-a] a parked thing keeps why it was on the list, and the amount each reason brought');
select is((select count(*)::int from public.grocery_item_event e
            where e.household_id = '69000000-0000-0000-0000-000000000001' and e.kind = 'parked'), 6,
          '[MEAL-31-a] each park is in the thing''s history');
select pg_temp.parent();
select is(public.park_groceries(pg_temp.ids(array['coconut water'])), 0, '[MEAL-31-a] a thing already parked is not parked again');

-- MEAL-31-e: never on the board, and never a buy.
select pg_temp.board();
select is((select count(*)::int from jsonb_array_elements(public.board_groceries() -> 'items')), 0,
          '[MEAL-31-e] the board never shows what is under For later');
select is((select a ->> 'item_status' from jsonb_array_elements(public.board_groceries() -> 'asks') a
            where a ->> 'name' = 'Fruit snacks'), 'open',
          '[MEAL-31-e] a child''s ask that was parked still reads On the list on the board today');
select pg_temp.as_owner();
update public.grocery_item set parked_at = now() - interval '2 days' where name_key = 'fruit snack';
select pg_temp.board();
select is((select count(*)::int from jsonb_array_elements(public.board_groceries() -> 'asks') a
            where a ->> 'name' = 'Fruit snacks'), 0,
          '[MEAL-31-e] once the day it was parked ends, the ask is off the board');
select pg_temp.as_owner();

-- MEAL-31-d: a meal off the plan leaves a parked thing parked.
delete from public.meal_plan_entry where id = '69e00000-0000-0000-0000-000000000003';
select is((pg_temp.item('tortilla')).status, 'later', '[MEAL-31-d] a meal taken off the plan leaves its parked thing under For later');

-- MEAL-31-d: adding a parked thing again brings it back, never a second one.
select pg_temp.parent();
select is((public.add_groceries('69000000-0000-0000-0000-000000000001',
             jsonb_build_array(jsonb_build_object('name', 'coconut water', 'key', 'coconut water', 'amount', '×1'))) -> 0 ->> 'id')::uuid,
          (select id from public.grocery_item where name_key = 'coconut water'),
          '[MEAL-31-d] adding a parked thing brings that one back and adds to it');
select pg_temp.as_owner();
select is((select string_agg(status, ',') from public.grocery_item where name_key = 'coconut water'), 'open',
          '[MEAL-31-d] the thing is on the list once, and not under For later');
select is((select count(*)::int from public.grocery_item_reason where item_id = (pg_temp.item('coconut water')).id), 2,
          '[MEAL-31-d] it keeps its reasons and gains what was typed');

-- MEAL-31-b: Add back.
select pg_temp.neighbour();
select throws_ok($$ select public.unpark_groceries(pg_temp.ids(array['salsa'])) $$, '42501', null,
                 '[MEAL-31-b] another household''s parent cannot add the family''s things back');
select pg_temp.parent();
select is(public.unpark_groceries(pg_temp.ids(array['taco shell', 'salsa', 'tortilla'])), 3, '[MEAL-31-b] Add back puts each back on the list');
select pg_temp.as_owner();
select is((select string_agg(r.kind || ':' || coalesce(r.amount, '') || ':' || (r.meal_plan_entry_id is null)::text
                             || ':' || (r.by_user = '69100000-0000-0000-0000-000000000001')::text, ',')
             from public.grocery_item_reason r where r.item_id in ((pg_temp.item('taco shell')).id, (pg_temp.item('tortilla')).id)),
          'added:×2:true:true,added:×8:true:true',
          '[MEAL-31-b] a meal''s reason past or off the plan comes back as the parent''s own, with its amount');
select is((select r.kind || ':' || r.amount from public.grocery_item_reason r where r.item_id = (pg_temp.item('salsa')).id),
          'meal:1 jar', '[MEAL-31-b] a meal still ahead keeps its reason');
-- An open twin, added meanwhile, takes the parked one in.
insert into public.grocery_item (household_id, list_id, name, name_key, category_id)
select l.household_id, l.id, 'Butter', 'butter', c.id
  from public.grocery_list l join public.grocery_category c on c.household_id = l.household_id and c.is_other
 where l.household_id = '69000000-0000-0000-0000-000000000001';
select pg_temp.parent();
select is(public.unpark_groceries(array[(pg_temp.item('butter', 'later')).id]), 1, '[MEAL-31-b] Add back with the thing on the list already');
select pg_temp.as_owner();
select is((select count(*)::int from public.grocery_item where name_key = 'butter' and status in ('open', 'later')), 1,
          '[MEAL-31-b] the thing is on the list once: the open one took the parked one in');
select pg_temp.parent();
select is((select buys from public.grocery_buys('69000000-0000-0000-0000-000000000001') where name_key = 'butter'), 1,
          '[MEAL-31-e] parking and adding back are never a buy');

-- MEAL-31-c: Clear, and its Undo.
select pg_temp.parent();
select is(public.clear_groceries(pg_temp.ids(array['salsa', 'fruit snack'])), 1, '[MEAL-31-c] Clear takes only what is under For later');
select is(public.unclear_groceries(array[(pg_temp.item('fruit snack')).id]), 1, '[MEAL-31-c] Undo puts it back under For later');
select is((pg_temp.item('fruit snack')).status, 'later', '[MEAL-31-c] it is under For later again, as it was');
select public.clear_groceries(array[(pg_temp.item('fruit snack')).id]);
select pg_temp.as_owner();
update public.grocery_item set removed_at = now() - interval '11 minutes' where name_key = 'fruit snack';
update public.grocery_item_event set at = now() - interval '11 minutes'
 where kind = 'removed' and item_id = (pg_temp.item('fruit snack')).id;
select pg_temp.parent();
select is(public.unclear_groceries(array[(pg_temp.item('fruit snack')).id]), 0, '[MEAL-31-c] after 10 minutes Clear is for good');

select * from finish();
rollback;
