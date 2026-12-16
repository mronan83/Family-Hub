-- [MEAL-32][MEAL-33] Bought before, and staples by rhythm (WP-131, D-163; 02 §3.8).
--   * `grocery_bought()`: every thing the household has ever bought, read from its history
--     (`grocery_item_event`): a tick, at a board too, is a buy; an untick on the tick's own household
--     day takes it back (an undo), but an untick on a later day keeps it, as Got recently's Add again
--     ("needed again", the owner's Q7, D-163); two ticks of a thing on one household day count once;
--     a removal or a park is never a buy. The whole history is read this way, so what was recorded
--     before is learned from at once. For each thing: its merge key, the name at its latest
--     buy, how many buys ever, the day of its latest, the days of its buys in the 90 days up to that
--     latest one (for D-163's rhythm, oldest first), and the item it last bought, with that item's
--     category, store, brand and amounts, so Bought before's Add puts it back as last time.
--   * Expand only: `grocery_buys()` stays for the app still deployed; a later change can drop it.
-- Nothing here adds to the list: Bought before's Add goes through add_groceries().

create function public.grocery_bought(p_household uuid)
returns table (name_key text, name text, buys integer, last_day date, days date[], item_id uuid,
               category_id uuid, store_id uuid, brand_id uuid, amounts text[])
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.grocery_access(p_household);
  return query
  with ev as (
    select e.item_id, e.kind, e.at, (e.at at time zone h.timezone)::date as d,
           lead(e.kind) over w as next_kind,
           (lead(e.at) over w at time zone h.timezone)::date as next_d
      from public.grocery_item_event e
      join public.household h on h.id = p_household
     where e.household_id = p_household and e.kind in ('ticked', 'unticked')
    window w as (partition by e.item_id order by e.at, e.id)
  ), bought as (
    select i.name_key as k, i.name as n, i.id as item, ev.at, ev.d
      from ev
      join public.grocery_item i on i.id = ev.item_id
     where ev.kind = 'ticked' and (ev.next_kind is distinct from 'unticked' or ev.next_d > ev.d)
  ), per_day as (
    select k, d, max(at) as at from bought group by k, d
  ), latest as (
    select distinct on (k) k, n, item, d from bought order by k, at desc, item
  ), counted as (
    select p.k, count(*)::integer as c,
           array_agg(p.d order by p.d) filter (where p.d > l.d - 90) as days90
      from per_day p join latest l on l.k = p.k
     group by p.k
  )
  select l.k, l.n, c.c, l.d, c.days90, i.id, i.category_id, i.store_id, i.brand_id,
         array_remove(array_prepend(i.amount,
                      (select array_agg(r.amount order by r.created_at) from public.grocery_item_reason r
                        where r.item_id = i.id and r.amount is not null)), null)
    from latest l
    join counted c on c.k = l.k
    join public.grocery_item i on i.id = l.item
   order by c.c desc, l.d desc, l.k
   limit 5000;
end $$;

revoke all on function public.grocery_bought(uuid) from public, anon;
grant execute on function public.grocery_bought(uuid) to authenticated;
