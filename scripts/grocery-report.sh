#!/usr/bin/env bash
# [MEAL-33] Reports what each household's grocery history can teach, for staples (grocery-report
# workflow, WP-131, D-163). Read only, and counts only: households are numbered, nothing is named.
# Needs SUPABASE_DB_URL; psql 15+; node 22+.
set -euo pipefail

: "${SUPABASE_DB_URL:?}"
root="$(cd "$(dirname "$0")/.." && pwd)"
PGOPTIONS='-c default_transaction_read_only=on' \
  psql "$SUPABASE_DB_URL" -X -q -v ON_ERROR_STOP=1 -f "$root/scripts/grocery-report.sql" |
  node "$root/scripts/grocery-report.mjs"
