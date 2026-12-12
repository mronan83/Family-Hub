-- [DEV-05-j] WP-128: the board's two reads feed from separate tables, so a change reads only what its
-- table feeds (apps/web/lib/live.ts readsFor()): board_snapshot(), and every function it calls, reads
-- no grocery table; board_groceries() reads only the grocery tables and household; and every table
-- that tells the board of a change (board_notify, WP-126) is read by the read its change makes, so a
-- table added later can't stop updating the board unnoticed. Checked on the functions' text as the
-- migrations left it.
begin;
select plan(3);

select is(
  (with recursive calls (oid, src, depth) as (
     select p.oid, p.prosrc, 0 from pg_proc p where p.oid = 'public.board_snapshot(date, date)'::regprocedure
     union
     select p.oid, p.prosrc, c.depth + 1
       from calls c, pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where c.depth < 4 and n.nspname in ('public', 'private')
        and c.src ~ ('\m' || n.nspname || '\.' || p.proname || '\M')
   )
   select coalesce(string_agg(distinct p.proname, ', '), '') from calls c join pg_proc p on p.oid = c.oid
    where c.src ~ '\mpublic\.grocery_'),
  '',
  '[DEV-05-j] board_snapshot() and what it calls read no grocery table');

select is(
  (select coalesce(string_agg(t.relname, ', ' order by t.relname), '')
     from pg_proc p, pg_class t
    where p.oid = 'public.board_groceries()'::regprocedure
      and t.relnamespace = 'public'::regnamespace and t.relkind in ('r', 'p', 'v')
      and p.prosrc ~ ('\mpublic\.' || t.relname || '\M')
      and t.relname not in ('household', 'grocery_item', 'grocery_item_reason', 'grocery_category',
                            'grocery_store', 'grocery_brand', 'grocery_ask')),
  '',
  '[DEV-05-j] board_groceries() reads only the grocery tables (live.ts GROCERY_TABLES) and household');

-- Every board-notifying table, mapped as readsFor() maps it (a grocery table the grocery list,
-- household both, any other the snapshot), is read by that read.
select is(
  (with recursive calls (oid, src, depth) as (
     select p.oid, p.prosrc, 0 from pg_proc p where p.oid = 'public.board_snapshot(date, date)'::regprocedure
     union
     select p.oid, p.prosrc, c.depth + 1
       from calls c, pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where c.depth < 4 and n.nspname in ('public', 'private')
        and c.src ~ ('\m' || n.nspname || '\.' || p.proname || '\M')
   ),
   notifying as (
     select distinct c.relname from pg_trigger t join pg_class c on c.oid = t.tgrelid
      where t.tgname = 'board_notify_insert'
   ),
   mapped as (
     select relname,
            relname in ('grocery_item', 'grocery_item_reason', 'grocery_category', 'grocery_store',
                        'grocery_brand', 'grocery_ask') as list_only
       from notifying
   )
   select coalesce(string_agg(m.relname, ', ' order by m.relname), '')
     from mapped m
    where not (case when m.list_only
                    then (select prosrc from pg_proc where oid = 'public.board_groceries()'::regprocedure)
                           ~ ('\mpublic\.' || m.relname || '\M')
                    else exists (select from calls where src ~ ('\mpublic\.' || m.relname || '\M'))
               end)),
  '',
  '[DEV-05-j] every table that tells the board of a change is read by the read that change makes');

select * from finish();
rollback;
