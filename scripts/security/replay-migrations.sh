#!/usr/bin/env bash
# Replay every supabase/migrations file, in filename order, each in its own transaction,
# onto a fresh database bootstrapped with supabase-shaped-bootstrap.sql. Optionally runs
# supabase/tests/database/*.sql with pgTAP when PGTAP_SQL points at a prepared pgtap.sql.
#   PGHOST=/tmp PGUSER=postgres scripts/security/replay-migrations.sh replay
#   EXCLUDE=20261222120000 scripts/security/replay-migrations.sh replay_legacy   # negative control
set -euo pipefail
DB=${1:-replay}; ROOT=$(cd "$(dirname "$0")/../.." && pwd)
psql -v ON_ERROR_STOP=1 -qc "DROP DATABASE IF EXISTS $DB" -c "CREATE DATABASE $DB"
P=(psql -v ON_ERROR_STOP=1 -q -d "$DB")
"${P[@]}" -f "$ROOT/scripts/security/supabase-shaped-bootstrap.sql" >/dev/null
n=0
for f in $(ls "$ROOT"/supabase/migrations/*.sql | sort); do
  if [[ -n "${EXCLUDE:-}" && "$f" == *"$EXCLUDE"* ]]; then continue; fi
  n=$((n+1)); "${P[@]}" -1 -f "$f" >/dev/null || { echo "FAIL at #$n $(basename "$f")"; exit 1; }
done
echo "replayed $n migrations into $DB"
if [[ -n "${PGTAP_SQL:-}" ]]; then
  "${P[@]}" -f "$PGTAP_SQL" >/dev/null
  for t in "$ROOT"/supabase/tests/database/*.sql; do
    out=$(psql -d "$DB" -f "$t" 2>&1); echo "$out" | grep -E '^ *(not )?ok [0-9]+' | sed 's/^ *//'
    ! echo "$out" | grep -qE '^ *not ok' || { echo "pgTAP failures in $(basename "$t")"; exit 1; }
  done
fi
