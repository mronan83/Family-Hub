-- [MEAL-33] What the household's grocery history can teach (grocery-report workflow, WP-131, D-163). Read
-- only. Prints one line of JSON a household, numbered (H1, H2), for scripts/grocery-report.mjs, which
-- prints counts only. No name, name key or item id leaves the database: a thing is only the list of
-- days it was bought, as days before the household's today.
--
-- Also, for the planner's Q7 (WP-131): how many unticks came on the same household day as their tick
-- (an undo) or a later day (a re-add from Got recently), how many days later, and the things' buy days
-- read with a later-day untick keeping its buy.
--
-- A buy is read as `grocery_buys()` reads it (D-150): a tick, at a board too; an untick takes back the
-- tick before it; two ticks of a thing on one household day count once; a removal is never a buy.

\pset footer off
\pset tuples_only on
\pset format unaligned

with hh as (
  select h.id, h.timezone, 'H' || row_number() over (order by h.created_at, h.id) as h,
         (now() at time zone h.timezone)::date as today
    from public.household h
), ev as (
  select e.household_id, e.item_id, e.kind, e.at, (e.at at time zone hh.timezone)::date as d,
         lead(e.kind) over w as next_kind,
         (lead(e.at) over w at time zone hh.timezone)::date as next_d,
         lag(e.kind) over w as prev_kind,
         (lag(e.at) over w at time zone hh.timezone)::date as prev_d
    from public.grocery_item_event e
    join hh on hh.id = e.household_id
   where e.kind in ('ticked', 'unticked')
  window w as (partition by e.item_id order by e.at, e.id)
), per_day as (
  select distinct ev.household_id, i.name_key as k, ev.d
    from ev
    join public.grocery_item i on i.id = ev.item_id
   where ev.kind = 'ticked' and ev.next_kind is distinct from 'unticked'
), things as (
  select household_id, k, array_agg(d order by d) as days from per_day group by household_id, k
), per_day_keep as (
  -- The planner's Q7 reading: an untick on a later household day than its tick keeps the buy.
  select distinct ev.household_id, i.name_key as k, ev.d
    from ev
    join public.grocery_item i on i.id = ev.item_id
   where ev.kind = 'ticked' and (ev.next_kind is distinct from 'unticked' or ev.next_d > ev.d)
), things_keep as (
  select household_id, k, array_agg(d order by d) as days from per_day_keep group by household_id, k
)
select json_build_object(
  'h', hh.h,
  'historyDays', (select hh.today - min((e.at at time zone hh.timezone)::date)
                    from public.grocery_item_event e where e.household_id = hh.id),
  'thingsAdded', (select count(distinct i.name_key) from public.grocery_item i where i.household_id = hh.id),
  'things', coalesce((select json_agg((select array_agg(hh.today - d order by d desc) from unnest(t.days) as d))
                        from things t where t.household_id = hh.id), '[]'::json),
  'thingsKeep', coalesce((select json_agg((select array_agg(hh.today - d order by d desc) from unnest(t.days) as d))
                            from things_keep t where t.household_id = hh.id), '[]'::json),
  'untickSameDay', (select count(*) from ev where ev.household_id = hh.id and ev.kind = 'unticked'
                       and ev.prev_kind = 'ticked' and ev.prev_d = ev.d),
  'untickLaterDay', (select count(*) from ev where ev.household_id = hh.id and ev.kind = 'unticked'
                        and ev.prev_kind = 'ticked' and ev.prev_d < ev.d),
  'untickLaterDays', coalesce((select json_agg(x.n order by x.n) from (
                        select (ev.d - ev.prev_d) as n from ev where ev.household_id = hh.id
                           and ev.kind = 'unticked' and ev.prev_kind = 'ticked' and ev.prev_d < ev.d) x), '[]'::json),
  'events', coalesce((select json_object_agg(x.kind, x.n)
                        from (select e.kind, count(*) as n from public.grocery_item_event e
                               where e.household_id = hh.id group by e.kind) x), '{}'::json),
  'events90', coalesce((select json_object_agg(x.kind, x.n)
                          from (select e.kind, count(*) as n from public.grocery_item_event e
                                 where e.household_id = hh.id
                                   and (e.at at time zone hh.timezone)::date > hh.today - 90
                                 group by e.kind) x), '{}'::json)
)::jsonb -- one line a household
  from hh
 order by hh.h;
