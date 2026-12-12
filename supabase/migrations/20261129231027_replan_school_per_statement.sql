-- [NFR-12][SCH-02] WP-128: the school year's replan once per statement, not once per row.
--
-- A change to a school year, a closure or who follows which year replans the household's items from
-- tomorrow (private.replan_school(), D-24). The triggers ran it once for each row, and every run is
-- the whole household's plan: a statement adding five closures planned the household five times,
-- each time the same, since an AFTER ROW trigger sees the statement's every row. Each e2e spec's own
-- household (D-137) is a copy of the seed, whose school year (2 rows) and closures (5 rows) made 7
-- full replans: on a local copy, 1.3 s of the 1.8 s the copy took. Now each statement replans each
-- household it touched once, from the rows it changed (its transition tables), with the same result.
--
-- Postgres allows transition tables on a trigger for one event only, hence three triggers a table.

create or replace function private.replan_school_rows() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_households uuid[];
  v_household  uuid;
begin
  if tg_op = 'UPDATE' then
    -- An update's old rows too, in case a row moved between households (none does today).
    v_households := array(select household_id from changed union select household_id from changed_old);
  else
    v_households := array(select distinct household_id from changed);
  end if;
  foreach v_household in array v_households loop
    if exists (select from public.household where id = v_household) then
      perform private.replan(v_household, private.household_today(v_household) + 1);
    end if;
  end loop;
  return null;
end $$;
revoke all on function private.replan_school_rows() from public, anon, authenticated;

drop trigger trg_school_year_replan on public.school_year;
drop trigger trg_school_closure_replan on public.school_closure;
drop trigger trg_member_school_profile_replan on public.member_school_profile;

create trigger trg_school_year_replan_insert after insert on public.school_year
  referencing new table as changed for each statement execute function private.replan_school_rows();
create trigger trg_school_year_replan_update after update on public.school_year
  referencing old table as changed_old new table as changed
  for each statement execute function private.replan_school_rows();
create trigger trg_school_year_replan_delete after delete on public.school_year
  referencing old table as changed for each statement execute function private.replan_school_rows();

create trigger trg_school_closure_replan_insert after insert on public.school_closure
  referencing new table as changed for each statement execute function private.replan_school_rows();
create trigger trg_school_closure_replan_update after update on public.school_closure
  referencing old table as changed_old new table as changed
  for each statement execute function private.replan_school_rows();
create trigger trg_school_closure_replan_delete after delete on public.school_closure
  referencing old table as changed for each statement execute function private.replan_school_rows();

create trigger trg_member_school_profile_replan_insert after insert on public.member_school_profile
  referencing new table as changed for each statement execute function private.replan_school_rows();
create trigger trg_member_school_profile_replan_update after update on public.member_school_profile
  referencing old table as changed_old new table as changed
  for each statement execute function private.replan_school_rows();
create trigger trg_member_school_profile_replan_delete after delete on public.member_school_profile
  referencing old table as changed for each statement execute function private.replan_school_rows();

-- The row-level function has no trigger left.
drop function private.replan_school();
