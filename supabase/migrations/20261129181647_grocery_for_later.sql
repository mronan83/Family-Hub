-- [MEAL-31] Not this week, and For later (WP-127, D-160).
-- A parent moves an open grocery item off the list to For later instead of removing it: status
-- `later`, kept with its name, amount, category, store, brand and reasons. Add back puts it on the
-- list as it was; Clear takes it out for good (a removal, with a 10-minute Undo). It never comes
-- back by itself. None of it is a buy: staples learn only from ticks (D-150).
--   * `park_groceries(ids)`, `unpark_groceries(ids)` (Add back, and Not this week's Undo),
--     `clear_groceries(ids)` and `unclear_groceries(ids)` (Clear's Undo); parents only.
--   * Add back: a meal's reason whose plan entry is gone, or before the household's today, comes
--     back as the parent's own, with its amount (D-160 (2)); an open twin added meanwhile takes the
--     parked one in, so the list has the thing once.
--   * `add_groceries()` (every way in: Groceries, Home, the week's meals, Running low?, an approved
--     ask) brings a parked thing back before it merges (D-160 (4)).
--   * `board_groceries()`: the board never shows For later; a child's ask that was parked still
--     reads "On the list" until the household's day ends (D-160 (3)).
-- Expand only: the app on main before this ignores `later` items.

alter table public.grocery_item
  add column parked_at timestamptz,
  add column parked_by uuid;
alter table public.grocery_item drop constraint grocery_item_status_check;
alter table public.grocery_item add constraint grocery_item_status_check
  check (status in ('open', 'ticked', 'removed', 'later'));
alter table public.grocery_item add constraint grocery_item_parked_check
  check (status <> 'later' or parked_at is not null);
create index on public.grocery_item (household_id, name_key) where status = 'later';

alter table public.grocery_item_event drop constraint grocery_item_event_kind_check;
alter table public.grocery_item_event add constraint grocery_item_event_kind_check
  check (kind in ('added', 'merged', 'changed', 'ticked', 'unticked', 'removed', 'restored',
                  'parked', 'unparked'));

-- Brings one parked item back onto the list, as it was. A meal's reason whose plan entry is gone or
-- already past becomes the caller's own, with its amount. If the thing is open on the list already,
-- the parked one is folded into it. Returns the open item. The caller checks access and holds the
-- household's lock.
create function private.grocery_unpark(p_household uuid, p_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_today date := private.household_today(p_household);
  v_twin  uuid;
begin
  update public.grocery_item_reason x
     set kind = 'added', by_user = auth.uid(), meal_plan_entry_id = null, label = null
   where x.item_id = p_id and x.kind = 'meal'
     and (x.meal_plan_entry_id is null
          or exists (select from public.meal_plan_entry e
                      where e.id = x.meal_plan_entry_id and e.plan_date < v_today));
  select t.id into v_twin from public.grocery_item t
   where t.household_id = p_household and t.name_key = (select name_key from public.grocery_item where id = p_id)
     and t.status = 'open' and t.id <> p_id;
  if v_twin is not null then
    update public.grocery_item_reason set item_id = v_twin where item_id = p_id;
    update public.grocery_ask set item_id = v_twin where item_id = p_id;
    update public.grocery_item set status = 'removed', removed_at = now() where id = p_id;
    insert into public.grocery_item_event (household_id, item_id, kind, by_user, detail)
    values (p_household, p_id, 'merged', auth.uid(), jsonb_build_object('into', v_twin, 'from', 'later'));
    return v_twin;
  end if;
  update public.grocery_item set status = 'open', parked_at = null, parked_by = null where id = p_id;
  insert into public.grocery_item_event (household_id, item_id, kind, by_user)
  values (p_household, p_id, 'unparked', auth.uid());
  return p_id;
end $$;

-- Not this week: open items to For later. Returns how many moved.
create function public.park_groceries(p_ids uuid[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_household uuid := private.grocery_items_household(p_ids);
  v_n         integer;
begin
  with parked as (
    update public.grocery_item set status = 'later', parked_at = now(), parked_by = auth.uid()
     where id = any (p_ids) and status = 'open'
    returning id)
  insert into public.grocery_item_event (household_id, item_id, kind, by_user)
  select v_household, id, 'parked', auth.uid() from parked;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- Add back (and Not this week's Undo): items under For later back onto the list. Returns how many.
create function public.unpark_groceries(p_ids uuid[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_household uuid := private.grocery_items_household(p_ids);
  v_id        uuid;
  v_n         integer := 0;
begin
  for v_id in select id from public.grocery_item where id = any (p_ids) and status = 'later' order by name loop
    perform private.grocery_unpark(v_household, v_id);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

-- Clear: items under For later taken out for good (a removal, never a buy). `parked_at` is kept, so
-- Undo puts it back where it was.
create function public.clear_groceries(p_ids uuid[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_household uuid := private.grocery_items_household(p_ids);
  v_n         integer;
begin
  with gone as (
    update public.grocery_item set status = 'removed', removed_at = now()
     where id = any (p_ids) and status = 'later'
    returning id)
  insert into public.grocery_item_event (household_id, item_id, kind, by_user, detail)
  select v_household, id, 'removed', auth.uid(), '{"from": "later"}' from gone;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- Clear's Undo: what was cleared from For later in the last 10 minutes goes back under For later.
create function public.unclear_groceries(p_ids uuid[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_household uuid := private.grocery_items_household(p_ids);
  v_n         integer;
begin
  with back as (
    update public.grocery_item x set status = 'later', removed_at = null
     where x.id = any (p_ids) and x.status = 'removed' and x.parked_at is not null
       and x.removed_at > now() - interval '10 minutes'
       and exists (select from public.grocery_item_event e
                    where e.item_id = x.id and e.kind = 'removed' and e.detail ->> 'from' = 'later'
                      and e.at >= x.removed_at)
    returning x.id)
  insert into public.grocery_item_event (household_id, item_id, kind, by_user, detail)
  select v_household, id, 'restored', auth.uid(), '{"to": "later"}' from back;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

revoke all on function private.grocery_unpark(uuid, uuid) from public, anon, authenticated;
revoke all on function public.park_groceries(uuid[]), public.unpark_groceries(uuid[]),
  public.clear_groceries(uuid[]), public.unclear_groceries(uuid[]) from public, anon;
grant execute on function public.park_groceries(uuid[]), public.unpark_groceries(uuid[]),
  public.clear_groceries(uuid[]), public.unclear_groceries(uuid[]) to authenticated;

-- [MEAL-20][MEAL-29][MEAL-31] The one way in, as WP-107 left it, bringing a parked thing back first.
create or replace function private.grocery_add_items(p_household uuid, p_items jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  x        jsonb;
  r        jsonb;
  v_list   uuid;
  v_name   text;
  v_key    text;
  v_amount text;
  v_into   uuid;
  v_item   uuid;
  v_store  uuid;
  v_brand  uuid;
  v_kind   text;
  v_member uuid;
  v_entry  uuid;
  v_merged boolean;
  v_later  uuid;
  v_out    jsonb := '[]';
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0
     or jsonb_array_length(p_items) > 200 then
    raise exception 'items to add' using errcode = '22023', hint = 'bad_request';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('groceries:' || p_household, 0));
  select id into v_list from public.grocery_list where household_id = p_household;

  for x in select * from jsonb_array_elements(p_items) loop
    v_name := nullif(btrim(x ->> 'name'), '');
    v_key := nullif(btrim(x ->> 'key'), '');
    v_amount := nullif(btrim(x ->> 'amount'), '');
    r := coalesce(x -> 'reason', '{}');
    v_kind := coalesce(r ->> 'kind', 'added');
    begin
      v_into := nullif(x ->> 'into_id', '')::uuid;
      v_store := nullif(x ->> 'store_id', '')::uuid;
      v_brand := nullif(x ->> 'brand_id', '')::uuid;
      v_member := nullif(r ->> 'member_id', '')::uuid;
      v_entry := nullif(r ->> 'meal_plan_entry_id', '')::uuid;
    exception when invalid_text_representation then
      raise exception 'bad item' using errcode = '22023', hint = 'bad_request';
    end;
    if v_name is null or v_key is null then
      raise exception 'a name' using errcode = '22023', hint = 'bad_request';
    end if;
    if v_kind not in ('added', 'meal', 'ask', 'staple') then
      raise exception 'bad reason' using errcode = '22023', hint = 'bad_request';
    end if;
    if v_entry is not null and not exists (select from public.meal_plan_entry e
                                            where e.id = v_entry and e.household_id = p_household) then
      raise exception 'not this family''s meal' using errcode = '22023', hint = 'meal_gone';
    end if;
    if v_member is not null and not exists (select from public.member m
                                             where m.id = v_member and m.household_id = p_household) then
      raise exception 'not this family''s member' using errcode = '22023', hint = 'bad_request';
    end if;
    if v_store is not null and not exists (select from public.grocery_store s
                                            where s.id = v_store and s.household_id = p_household) then
      v_store := null;
    end if;

    if v_brand is not null then
      update public.grocery_brand set archived_at = null
       where id = v_brand and household_id = p_household and archived_at is not null;
      if not exists (select from public.grocery_brand b where b.id = v_brand and b.household_id = p_household) then
        v_brand := null;
      end if;
    end if;
    if v_brand is null then
      v_brand := private.grocery_brand_for(p_household, x ->> 'brand');
    end if;

    -- [MEAL-31] Something under For later comes back with it (D-160 (4)): it is unparked (or folded
    -- into an open twin) first, so the merge below finds it on the list and it is never in both.
    for v_later in select i.id from public.grocery_item i
                    where i.household_id = p_household and i.name_key = v_key and i.status = 'later' loop
      perform private.grocery_unpark(p_household, v_later);
    end loop;
    v_item := null;
    if v_into is not null then
      select i.id into v_item from public.grocery_item i
       where i.id = v_into and i.household_id = p_household and i.status = 'open';
    end if;
    if v_item is null then
      select i.id into v_item from public.grocery_item i
       where i.household_id = p_household and i.name_key = v_key and i.status = 'open';
    end if;
    v_merged := v_item is not null;
    if not v_merged then
      insert into public.grocery_item (household_id, list_id, name, name_key, category_id, store_id,
                                       brand_id, created_by)
      values (p_household, v_list, v_name, v_key,
              private.grocery_category_or_other(p_household, nullif(x ->> 'category_id', '')::uuid),
              v_store, v_brand, auth.uid())
      returning id into v_item;
    elsif v_brand is not null then
      with changed as (
        update public.grocery_item set brand_id = v_brand
         where id = v_item and brand_id is distinct from v_brand
        returning id)
      insert into public.grocery_item_event (household_id, item_id, kind, by_user, detail)
      select p_household, id, 'changed', auth.uid(), jsonb_build_object('brand', v_brand) from changed;
    end if;
    insert into public.grocery_item_reason (household_id, item_id, kind, by_user, member_id,
                                            meal_plan_entry_id, label, amount)
    values (p_household, v_item, v_kind, auth.uid(), v_member, v_entry,
            nullif(btrim(r ->> 'label'), ''), v_amount);
    insert into public.grocery_item_event (household_id, item_id, kind, by_user, member_id, device_id, detail)
    values (p_household, v_item, case when v_merged then 'merged' else 'added' end, auth.uid(),
            case when v_kind = 'ask' then v_member end, private.my_device_id(),
            jsonb_strip_nulls(jsonb_build_object('name', v_name, 'amount', v_amount, 'reason', v_kind,
                                                 'label', nullif(btrim(r ->> 'label'), ''))));
    v_out := v_out || jsonb_build_array(jsonb_build_object('id', v_item, 'merged', v_merged));
  end loop;
  return v_out;
end $$;

-- [MEAL-18][MEAL-22][MEAL-30][MEAL-31] The board's read, as WP-107 left it; For later is never on it.
create or replace function public.board_groceries() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  v_household uuid := private.device_household_id();
  v_tz        text;
  v_today     date;
begin
  if v_household is null then
    return null;
  end if;
  select h.timezone into v_tz from public.household h where h.id = v_household;
  v_today := private.local_date(v_tz, now());
  return jsonb_build_object(
    'ever', exists (select from public.grocery_item i where i.household_id = v_household),
    'today', v_today,
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'icon', c.icon,
                                          'starter_key', c.starter_key, 'is_other', c.is_other,
                                          'sort_order', c.sort_order)
                       order by c.is_other, c.sort_order, c.name)
        from public.grocery_category c where c.household_id = v_household), '[]'),
    'stores', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'sort_order', s.sort_order)
                       order by s.sort_order, s.name)
        from public.grocery_store s where s.household_id = v_household), '[]'),
    'brands', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'archived', b.archived_at is not null)
                       order by lower(b.name))
        from public.grocery_brand b where b.household_id = v_household), '[]'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', i.id, 'name', i.name, 'amount', i.amount, 'category_id', i.category_id,
               'store_id', i.store_id, 'brand_id', i.brand_id, 'created_at', i.created_at,
               'reasons', coalesce((
                 select jsonb_agg(jsonb_build_object('kind', r.kind, 'member_id', r.member_id,
                                                     'label', r.label, 'amount', r.amount,
                                                     'created_at', r.created_at)
                                  order by r.created_at)
                   from public.grocery_item_reason r where r.item_id = i.id), '[]'))
             order by lower(i.name))
        from public.grocery_item i where i.household_id = v_household and i.status = 'open'), '[]'),
    'asks', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'member_id', a.member_id, 'name', a.name, 'brand_id', a.brand_id,
               'status', a.status, 'asked_at', a.asked_at,
               -- [MEAL-31] A parked ask still reads On the list until the day ends (D-160 (3)).
               'item_status', case when i.status = 'later' then 'open' else i.status end,
               'got_today', i.status = 'ticked' and private.local_date(v_tz, i.ticked_at) = v_today)
             order by a.asked_at desc)
        from public.grocery_ask a
        left join public.grocery_item i on i.id = a.item_id
       where a.household_id = v_household
         and (a.status = 'waiting'
              or (a.status = 'added' and i.status = 'open' and a.asked_at > now() - interval '7 days')
              or (a.status = 'added' and i.status = 'later' and private.local_date(v_tz, i.parked_at) = v_today)
              or (a.status = 'added' and i.status = 'ticked' and private.local_date(v_tz, i.ticked_at) = v_today)
              or (a.status = 'declined' and private.local_date(v_tz, a.decided_at) = v_today))), '[]'),
    'got', coalesce((
      select jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'brand_id', i.brand_id,
                                          'category_id', i.category_id, 'ticked_at', i.ticked_at,
                                          'member_id', i.ticked_member_id)
                       order by i.ticked_at desc)
        from public.grocery_item i
       where i.household_id = v_household and i.status = 'ticked'
         and i.ticked_at > now() - interval '2 days'
         and private.local_date(v_tz, i.ticked_at) = v_today), '[]'),
    'known', coalesce((
      select jsonb_agg(jsonb_build_object('key', k.name_key, 'name', k.name, 'category_id', k.category_id,
                                          'buys', k.buys, 'brand_ids', k.brand_ids)
                       order by k.buys desc, k.last_at desc)
        from (select i.name_key,
                     (array_agg(i.name order by i.created_at desc))[1] as name,
                     (array_agg(i.category_id order by i.created_at desc))[1] as category_id,
                     count(*) filter (where i.status = 'ticked') as buys,
                     max(i.created_at) as last_at,
                     coalesce((select jsonb_agg(b.brand_id order by b.last_at desc)
                                 from (select j.brand_id, max(j.created_at) as last_at
                                         from public.grocery_item j
                                        where j.household_id = v_household and j.name_key = i.name_key
                                          and j.brand_id is not null
                                        group by j.brand_id) b), '[]') as brand_ids
                from public.grocery_item i
               where i.household_id = v_household
               group by i.name_key
               order by count(*) filter (where i.status = 'ticked') desc, max(i.created_at) desc
               limit 300) k), '[]'));
end $$;
