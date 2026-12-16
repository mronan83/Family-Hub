-- [MEAL-33] What the household's grocery history can teach (grocery-report workflow, WP-131, D-163). Read
-- only. Prints one line of JSON a household, numbered (H1, H2), for scripts/grocery-report.mjs, which
-- prints counts only. No name, name key or item id leaves the database: a thing is only the list of
-- days it was bought, as days before the household's today.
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
  select e.household_id, e.item_id, e.kind, e.at,
         lead(e.kind) over (partition by e.item_id order by e.at, e.id) as next_kind
    from public.grocery_item_event e
   where e.kind in ('ticked', 'unticked')
), per_day as (
  select distinct ev.household_id, i.name_key as k, (ev.at at time zone hh.timezone)::date as d
    from ev
    join public.grocery_item i on i.id = ev.item_id
    join hh on hh.id = ev.household_id
   where ev.kind = 'ticked' and ev.next_kind is distinct from 'unticked'
), things as (
  select household_id, k, array_agg(d order by d) as days from per_day group by household_id, k
)
select json_build_object(
  'h', hh.h,
  'historyDays', (select hh.today - min((e.at at time zone hh.timezone)::date)
                    from public.grocery_item_event e where e.household_id = hh.id),
  'thingsAdded', (select count(distinct i.name_key) from public.grocery_item i where i.household_id = hh.id),
  'things', coalesce((select json_agg((select array_agg(hh.today - d order by d desc) from unnest(t.days) as d))
                        from things t where t.household_id = hh.id), '[]'::json),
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
