#!/usr/bin/env bash
# Spins up a throwaway Postgres 16, applies migrations + seed, runs RLS tests.
set -euo pipefail
cd "$(dirname "$0")/../.."
BIN=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
DATA=$(mktemp -d); PORT=54329
chown -R postgres "$DATA" 2>/dev/null || true
run() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
run "$BIN/initdb -D $DATA -U postgres >/dev/null"
run "$BIN/pg_ctl -D $DATA -o '-p $PORT -k /tmp' -l $DATA/log start >/dev/null"
trap 'run "$BIN/pg_ctl -D $DATA stop -m fast >/dev/null"; rm -rf $DATA' EXIT
P="psql -h /tmp -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -t"
$P -c "create database addmet_test"
$P -d addmet_test -f tests/db/supabase-shim.sql
for f in supabase/migrations/*.sql; do echo "applying $f"; $P -d addmet_test -f "$f"; done
$P -d addmet_test -f supabase/seed.sql
$P -d addmet_test -f tests/db/rls.test.sql 2>&1 | sed 's/^psql:[^ ]* //'
