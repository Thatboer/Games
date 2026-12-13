#!/usr/bin/env bash
# Two independent authenticated requests exercise the wallet row lock.
set -euo pipefail

if [[ "${PGHOST:-}" != 127.0.0.1 || "${PGUSER:-}" != arcade_test ||
      ( "${PGDATABASE:-}" != arcade_test && "${PGDATABASE:-}" != arcade_upgrade_test ) ]]; then
  printf 'Wallet concurrency test requires a disposable local Arcade database.\n' >&2
  exit 1
fi

psql_args=(-X -v ON_ERROR_STOP=1 -qAt)
fixture_uid=$(psql "${psql_args[@]}" <<'SQL'
INSERT INTO auth.users(id) VALUES (gen_random_uuid()) RETURNING id;
SQL
)
cleanup() {
  psql "${psql_args[@]}" -v uid="$fixture_uid" <<'SQL'
DELETE FROM auth.users WHERE id = :'uid'::uuid;
SQL
}
trap cleanup EXIT

psql "${psql_args[@]}" -v uid="$fixture_uid" <<'SQL'
INSERT INTO arcade_social.profiles(uid) VALUES (:'uid'::uuid);
SQL

spend() {
  psql "${psql_args[@]}" -v uid="$fixture_uid" <<'SQL'
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', :'uid', true);
SELECT set_config('request.jwt.claims', jsonb_build_object('sub', :'uid'::uuid, 'role', 'authenticated')::text, true);
SELECT public.boer_arcade_social('daily') ->> 'coins';
SELECT public.boer_arcade_social('buy', '{"item":"ocean","price":0}') ->> 'coins';
SELECT pg_sleep(.25);
COMMIT;
SQL
}

spend >/dev/null &
first=$!
spend >/dev/null &
second=$!
failure=0
wait "$first" || failure=1
wait "$second" || failure=1
if [[ "$failure" != 0 ]]; then
  printf 'Concurrent wallet request failed.\n' >&2
  exit 1
fi

status=$(psql "${psql_args[@]}" -v uid="$fixture_uid" <<'SQL'
SELECT coins || ':' ||
 (SELECT count(*) FROM arcade_social.owned WHERE uid = :'uid'::uuid AND item = 'ocean')
FROM arcade_social.profiles
WHERE uid = :'uid'::uuid;
SQL
)
if [[ "$status" != '50:1' ]]; then
  printf 'Concurrent daily claim and purchase left unexpected wallet state: %s\n' "$status" >&2
  exit 1
fi
printf 'Concurrent daily claim and purchase preserved exactly 50 coins and one unlock.\n'
