-- CI-only minimal Supabase auth fixtures. Never run against a deployed database.
\set ON_ERROR_STOP on
do $$ begin
 if current_database()<>'arcade_test' or current_user<>'arcade_test' then
  raise exception 'This fixture may only run in the disposable arcade_test database';
 end if;
end $$;
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
create function auth.jwt() returns jsonb language sql stable as $$
 select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb
$$;
grant usage on schema auth to anon,authenticated;
