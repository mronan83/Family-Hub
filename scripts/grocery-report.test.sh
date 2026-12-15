#!/usr/bin/env bash
# [MEAL-33] Tests for scripts/grocery-report.sh on native Postgres (CI database job; no Docker), on the
# demo family and its made-up tick history: the report runs read only, counts the demo family's
# buys, numbers households and names no member, item or household.
set -uo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
admin=(psql -X -q -v ON_ERROR_STOP=1 -d "${PGDATABASE_ADMIN:-postgres}")
work=$(mktemp -d)
db="grocery_report_test_$$"
failures=0
trap '"${admin[@]}" -c "drop database if exists $db with (force)" >/dev/null 2>&1; rm -rf "$work"' EXIT

url() { echo "postgresql://${PGUSER:-postgres}${PGPASSWORD:+:$PGPASSWORD}@${PGHOST:-localhost}:${PGPORT:-5432}/$db"; }
q() { psql "$(url)" -X -A -t -q -v ON_ERROR_STOP=1 -c "$1"; }
check() { if [ "$2" = ok ]; then echo "ok - $1"; else echo "not ok - $1 ($2)"; sed 's/^/#   /' "$work/log"; failures=$((failures + 1)); fi; }
is() { [ "$1" = "$2" ] && echo ok || echo "got '$1', expected '$2'"; }

"${admin[@]}" -c "create database $db" >/dev/null
"${admin[@]}" -c "alter database $db set search_path = \"\$user\", public, extensions" >/dev/null
for f in "$root"/supabase/tests/bootstrap/*.sql; do psql "$(url)" -X -q -v ON_ERROR_STOP=1 -f "$f" >/dev/null; done
SUPABASE_DB_URL=$(url) bash "$root/scripts/db-migrate.sh" >/dev/null
psql "$(url)" -X -q -v ON_ERROR_STOP=1 -f "$root/supabase/seed.sql" >/dev/null

SUPABASE_DB_URL="$(url)" bash "$root/scripts/grocery-report.sh" > "$work/log" 2>&1; rc=$?
check "[MEAL-33-a] runs and exits cleanly" "$(is "$rc" 0)"
check "[MEAL-33-a] numbers each household" \
  "$(is "$(grep -c '^## H[0-9]*: grocery history of' "$work/log")" "$(q "select count(*) from public.household")")"
ticks=$(q "select count(*) from public.grocery_item_event e
             join public.household h on h.id = e.household_id
            where e.kind = 'ticked' and h.created_at = (select min(created_at) from public.household)")
check "[MEAL-33-a] counts the demo family's ticks" "$(is "$(grep -m1 -oE '^\| ticked \| [0-9]+' "$work/log" | grep -oE '[0-9]+$')" "$ticks")"
check "[MEAL-33-a] ... and it has ticks to count" "$(is "$([ "${ticks:-0}" -gt 0 ] && echo yes)" yes)"
bought=$(grep -m1 -oE '^\| Things ever ticked[^|]*\| [0-9]+' "$work/log" | grep -oE '[0-9]+$')
check "[MEAL-33-a] counts the things ever ticked" "$(is "$([ "${bought:-0}" -gt 0 ] && echo yes)" yes)"
named=$(q "select display_name from public.member union select name from public.grocery_item
           union select name_key from public.grocery_item union select name from public.household" |
        while IFS= read -r name; do [ "${#name}" -gt 2 ] && grep -qiwF -- "$name" "$work/log" && echo "$name"; done)
check "[MEAL-33-a] names no member, item or household" "$(is "$named" '')"
check "[MEAL-33-a] reads only: the script opens its session read only" \
  "$(grep -q "PGOPTIONS='-c default_transaction_read_only=on'" "$root/scripts/grocery-report.sh" && echo ok || echo 'not read only')"

[ "$failures" -eq 0 ] || { echo "$failures failed"; exit 1; }
echo "grocery-report: all passed"
