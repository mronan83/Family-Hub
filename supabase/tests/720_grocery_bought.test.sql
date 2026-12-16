-- [MEAL-32][MEAL-33] Bought before (WP-131, D-163): `grocery_bought()` reads every thing the household
-- has ever bought from its history, as a buy is read for staples (a tick, at a board too; an untick
-- takes it back; one a household day; a removal or a park never), with no cut-off; for each, the
-- count, the latest day and name, the buys in the 90 days up to it, and the item it last bought with
-- its aisle, store, brand and amounts. Its parents only. Add puts a thing back through the one way in.
begin;
select plan(22);

insert into auth.users (id, email) values
  ('72100000-0000-0000-0000-000000000001', 'parent@example.com'),
  ('72300000-0000-0000-0000-000000000003', 'neighbour@example.com'),
  ('72d00000-0000-0000-0000-00000000000d', null);
insert into public.household (id, name, timezone) values
  ('72000000-0000-0000-0000-000000000001', 'Bought family', 'America/Chicago'),
  ('72000000-0000-0000-0000-000000000002', 'Neighbours', 'America/Chicago');
insert into public.household_settings (household_id) values
  ('72000000-0000-0000-0000-000000000001'), ('72000000-0000-0000-0000-000000000002');
insert into public.household_user (household_id, user_id, role) values
  ('72000000-0000-0000-0000-000000000001', '72100000-0000-0000-0000-000000000001', 'owner'),
  ('72000000-0000-0000-0000-000000000002', '72300000-0000-0000-0000-000000000003', 'owner');
insert into public.device (id, household_id, name, auth_user_id) values
  ('72dd0000-0000-0000-0000-000000000001', '72000000-0000-0000-0000-000000000001', 'Kitchen',
   '72d00000-0000-0000-0000-00000000000d');
insert into public.grocery_store (id, household_id, name) values
  ('72500000-0000-0000-0000-000000000001', '72000000-0000-0000-0000-000000000001', 'Corner shop');
insert into public.grocery_brand (id, household_id, name) values
  ('72b00000-0000-0000-0000-000000000001', '72000000-0000-0000-0000-000000000001', 'McCormick');

create function pg_temp.as_user(p_sub uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', 'authenticated')::text, true);
end $$;
create function pg_temp.parent() returns void language sql as $$
  select pg_temp.as_user('72100000-0000-0000-0000-000000000001') $$;
create function pg_temp.neighbour() returns void language sql as $$
  select pg_temp.as_user('72300000-0000-0000-0000-000000000003') $$;
create function pg_temp.board() returns void language sql as $$
  select pg_temp.as_user('72d00000-0000-0000-0000-00000000000d') $$;
create function pg_temp.as_owner() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- A thing got (and maybe unticked) at a time, with a store, brand and amount: one item each.
create function pg_temp.got(p_name text, p_key text, p_at timestamptz, p_untick boolean default false,
                            p_store uuid default null, p_brand uuid default null, p_amount text default null)
returns uuid language plpgsql as $$
declare
  v_item uuid;
begin
  insert into public.grocery_item (household_id, list_id, name, name_key, category_id, store_id, brand_id,
                                   amount, status, ticked_at)
  select l.household_id, l.id, p_name, p_key, c.id, p_store, p_brand, p_amount, 'ticked', p_at
    from public.grocery_list l join public.grocery_category c on c.household_id = l.household_id and c.is_other
   where l.household_id = '72000000-0000-0000-0000-000000000001'
  returning id into v_item;
  insert into public.grocery_item_event (household_id, item_id, kind, at)
  values ('72000000-0000-0000-0000-000000000001', v_item, 'ticked', p_at);
  if p_untick then
    insert into public.grocery_item_event (household_id, item_id, kind, at)
    values ('72000000-0000-0000-0000-000000000001', v_item, 'unticked', p_at + interval '2 minutes');
  end if;
  return v_item;
end $$;
create function pg_temp.row(p_key text) returns setof record language sql as $$
  select name, buys, last_day, days, store_id, brand_id, amounts
    from public.grocery_bought('72000000-0000-0000-0000-000000000001') where name_key = p_key $$;
create function pg_temp.chi(p_days int, p_time time) returns timestamptz language sql as $$
  select ((current_date - p_days) + p_time) at time zone 'America/Chicago' $$;

-- Paprika: once 400 days ago (older than any cut-off), then twice, the latest at the Corner shop, McCormick, ×2.
select pg_temp.got('paprika', 'paprika', pg_temp.chi(400, '10:00'));
select pg_temp.got('Paprika', 'paprika', pg_temp.chi(130, '10:00'));
select pg_temp.got('Paprika', 'paprika', pg_temp.chi(42, '10:00'), false,
                   '72500000-0000-0000-0000-000000000001', '72b00000-0000-0000-0000-000000000001', '×2');
-- Ticked twice on one day, unticked once by mistake; 11:30 pm in Chicago is its day, not UTC's.
select pg_temp.got('Milk', 'milk', pg_temp.chi(9, '09:00'));
select pg_temp.got('Milk', 'milk', pg_temp.chi(9, '17:00'));
select pg_temp.got('Milk', 'milk', pg_temp.chi(5, '10:00'), true);
select pg_temp.got('Milk', 'milk', pg_temp.chi(2, '23:30'));
-- Ticked at a board: a buy like any other.
update public.grocery_item_event set device_id = '72dd0000-0000-0000-0000-000000000001'
 where item_id = (select id from public.grocery_item where name_key = 'milk' order by ticked_at desc limit 1);
-- [MEAL-33-h] Eggs, one item re-added from Got recently (an untick a week after its tick, Add again)
-- and ticked again: both ticks are buys; an untick the same day (Tea) is an undo.
create function pg_temp.event(p_item uuid, p_kind text, p_at timestamptz) returns void language sql as $$
  insert into public.grocery_item_event (household_id, item_id, kind, at)
  values ('72000000-0000-0000-0000-000000000001', p_item, p_kind, p_at) $$;
select pg_temp.event(pg_temp.got('Eggs', 'eggs', pg_temp.chi(14, '10:00')), 'unticked', pg_temp.chi(7, '09:00'));
select pg_temp.event((select id from public.grocery_item where name_key = 'eggs'), 'ticked', pg_temp.chi(7, '18:00'));
select pg_temp.got('Tea', 'tea', pg_temp.chi(3, '10:00'), true);
-- Removed or parked, never ticked: never bought.
insert into public.grocery_item (household_id, list_id, name, name_key, category_id, status, parked_at)
select l.household_id, l.id, x.n, x.k, c.id, x.s, case when x.s = 'later' then now() end
  from public.grocery_list l join public.grocery_category c on c.household_id = l.household_id and c.is_other,
       (values ('Bread', 'bread', 'removed'), ('Kale', 'kale', 'later')) as x(n, k, s)
 where l.household_id = '72000000-0000-0000-0000-000000000001';

select pg_temp.parent();
select is((select array_agg(name_key order by name_key)
             from public.grocery_bought('72000000-0000-0000-0000-000000000001')),
          array['eggs', 'milk', 'paprika'],
          '[MEAL-32-a] every thing ever bought, and nothing only removed or parked');
select is((select buys from pg_temp.row('paprika') as (name text, buys int, last_day date, days date[],
             store_id uuid, brand_id uuid, amounts text[])), 3,
          '[MEAL-32-a] with no cut-off: a buy 400 days ago counts');
select is((select last_day from pg_temp.row('paprika') as (name text, buys int, last_day date, days date[],
             store_id uuid, brand_id uuid, amounts text[])), current_date - 42,
          '[MEAL-32-a] its latest buy''s day');
select is((select name from pg_temp.row('paprika') as (name text, buys int, last_day date, days date[],
             store_id uuid, brand_id uuid, amounts text[])), 'Paprika',
          '[MEAL-32-a] the name of its latest buy');
select is((select store_id from pg_temp.row('paprika') as (name text, buys int, last_day date, days date[],
             store_id uuid, brand_id uuid, amounts text[])), '72500000-0000-0000-0000-000000000001'::uuid,
          '[MEAL-32-a] the store it was last bought at');
select is((select brand_id from pg_temp.row('paprika') as (name text, buys int, last_day date, days date[],
             store_id uuid, brand_id uuid, amounts text[])), '72b00000-0000-0000-0000-000000000001'::uuid,
          '[MEAL-32-a] and its brand');
select is((select amounts from pg_temp.row('paprika') as (name text, buys int, last_day date, days date[],
             store_id uuid, brand_id uuid, amounts text[])), array['×2'],
          '[MEAL-32-a] and its amount');
select is((select days from pg_temp.row('paprika') as (name text, buys int, last_day date, days date[],
             store_id uuid, brand_id uuid, amounts text[])), array[current_date - 130, current_date - 42]::date[],
          '[MEAL-33-f] the days are those in the 90 days up to its latest buy, oldest first');
select is((select days from pg_temp.row('milk') as (name text, buys int, last_day date, days date[],
             store_id uuid, brand_id uuid, amounts text[])), array[current_date - 9, current_date - 2]::date[],
          '[MEAL-33-f] a tick is a buy (a board''s too), an untick takes it back, two on a day count once, the day is the household''s');
select is((select buys from pg_temp.row('milk') as (name text, buys int, last_day date, days date[],
             store_id uuid, brand_id uuid, amounts text[])), 2, '[MEAL-33-f] so Milk has 2 buys');
select is((select days from pg_temp.row('eggs') as (name text, buys int, last_day date, days date[],
             store_id uuid, brand_id uuid, amounts text[])), array[current_date - 14, current_date - 7]::date[],
          '[MEAL-33-h] an untick on a later day than its tick keeps the buy: re-added and bought again, two buys');
select is((select count(*)::int from public.grocery_bought('72000000-0000-0000-0000-000000000001')
            where name_key = 'tea'), 0, '[MEAL-33-h] an untick on the tick''s own day takes it back');
select is((select count(*)::int from public.grocery_buys('72000000-0000-0000-0000-000000000001')
            where name_key = 'eggs'), 1, '[MEAL-33-h] grocery_buys() for the app still deployed reads as before');
select is((select name_key from public.grocery_bought('72000000-0000-0000-0000-000000000001') limit 1), 'paprika',
          '[MEAL-32-a] most bought first');

-- [MEAL-32-b] Only the household's parents read it.
select pg_temp.neighbour();
select throws_ok($$ select * from public.grocery_bought('72000000-0000-0000-0000-000000000001') $$,
                 '42501', null, '[MEAL-32-b] another household''s parent can''t read it');
select pg_temp.board();
select throws_ok($$ select * from public.grocery_bought('72000000-0000-0000-0000-000000000001') $$,
                 '42501', null, '[MEAL-32-b] nor can a board');
select pg_temp.as_owner();
set local role anon;
select throws_ok($$ select * from public.grocery_bought('72000000-0000-0000-0000-000000000001') $$,
                 '42501', null, '[MEAL-32-b] nor anyone signed out');
reset role;

-- [MEAL-32-d] Add puts it back through the one way in, as last time, as the parent's own.
select pg_temp.parent();
select public.add_groceries('72000000-0000-0000-0000-000000000001',
  '[{"name": "Paprika", "key": "paprika", "amount": "×2", "store_id": "72500000-0000-0000-0000-000000000001",
     "brand_id": "72b00000-0000-0000-0000-000000000001", "reason": {"kind": "added"}}]');
select pg_temp.as_owner();
select is((select row(i.store_id, i.brand_id, r.kind, r.amount)::text from public.grocery_item i
             join public.grocery_item_reason r on r.item_id = i.id
            where i.name_key = 'paprika' and i.status = 'open'),
          row('72500000-0000-0000-0000-000000000001'::uuid, '72b00000-0000-0000-0000-000000000001'::uuid,
              'added', '×2')::text,
          '[MEAL-32-d] Add puts it on the list with last time''s store, brand and amount, as the parent''s own');
select is((select count(*)::int from public.grocery_item_event e join public.grocery_item i on i.id = e.item_id
            where i.name_key = 'paprika' and i.status = 'open' and e.kind = 'added'), 1,
          '[MEAL-32-d] in the item''s history');
-- A thing under For later comes back rather than a second item (D-160 (4)).
select pg_temp.parent();
select is((select buys from public.grocery_bought('72000000-0000-0000-0000-000000000001')
            where name_key = 'paprika'), 3, '[MEAL-32-d] adding it again is not a buy');
select public.add_groceries('72000000-0000-0000-0000-000000000001',
  '[{"name": "Kale", "key": "kale", "reason": {"kind": "added"}}]');
select pg_temp.as_owner();
select is((select count(*)::int from public.grocery_item where name_key = 'kale'), 1,
          '[MEAL-32-d] a parked thing comes back: still one item');
select is((select status from public.grocery_item where name_key = 'kale'), 'open',
          '[MEAL-32-d] on the list again');

select * from finish();
rollback;
