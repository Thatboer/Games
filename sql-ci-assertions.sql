-- Isolated regression suite. These fixtures contain no live user data.
\set ON_ERROR_STOP on
begin;
\ir arcade-social-test.sql
rollback;
begin;
insert into auth.users(id) values('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000001"}',true);
do $$
declare x jsonb; denied boolean:=false;
begin
 x:=public.boer_arcade_social('shop');if (x->>'coins')::int<>100 then raise exception 'Authenticated shop failed';end if;
 x:=public.boer_arcade_social('daily');if (x->>'coins')::int<>150 then raise exception 'Authenticated daily failed';end if;
 x:=public.boer_arcade_social('daily');if (x->>'coins')::int<>150 then raise exception 'Duplicate daily credited';end if;
 begin perform coins from arcade_social.profiles;exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'Private profiles readable';end if;
 denied:=false;begin perform public.boer_arcade_social('buy','{"item":"gold","user_id":"00000000-0000-4000-8000-000000000002"}');exception when others then denied:=true;end;
 if denied then raise exception 'Actor scoped purchase should use own account';end if;
 x:=public.boer_arcade_social('shop');if (x->>'coins')::int<>0 then raise exception 'Server price or ownership incorrect';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000002"}',true);
do $$ declare x jsonb;begin x:=public.boer_arcade_social('shop');if (x->>'coins')::int<>100 then raise exception 'Cross-account wallet changed';end if;end $$;
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":true}',true);
do $$ declare denied boolean:=false;begin
 begin perform public.boer_arcade_social('shop');exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'Anonymous sign-in reached authenticated wallet';end if;
end $$;
reset role;
set local role anon;
do $$ declare denied boolean:=false;begin
 begin perform public.boer_arcade_social('shop');exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'Unauthenticated role executed wallet RPC';end if;
end $$;
reset role;
rollback;
select 'Isolated SQL and actual role-boundary tests passed' as verification;


-- Catalog-wide checks, rather than relying on one representative private table.
do $$
declare rel record;fn record;role_name text;privilege text;
begin
 for rel in select c.oid,c.relname,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='arcade_social' and c.relkind in ('r','p') loop
  if not rel.relrowsecurity then raise exception 'Missing RLS on %',rel.relname;end if;
  foreach role_name in array array['anon','authenticated'] loop
   foreach privilege in array array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
    if has_table_privilege(role_name,rel.oid,privilege) then raise exception 'Unexpected table grant for % on %',role_name,rel.relname;end if;
   end loop;
  end loop;
 end loop;
 for fn in select p.oid,p.proname,p.prosecdef from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='arcade_social' loop
  if has_function_privilege('anon',fn.oid,'EXECUTE') then raise exception 'Unexpected anonymous function access: %',fn.proname;end if;
  if has_function_privilege('authenticated',fn.oid,'EXECUTE')<>(fn.proname='command') then raise exception 'Unexpected authenticated function access: %',fn.proname;end if;
  if fn.prosecdef<>(fn.proname='command') then raise exception 'Unexpected definer function: %',fn.proname;end if;
 end loop;
end $$;
begin;
insert into auth.users(id) values('00000000-0000-4000-8000-000000000011'),('00000000-0000-4000-8000-000000000012');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000011',true);
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000011"}',true);
do $$
declare x jsonb;denied boolean:=false;i int;
begin
 for i in 1..20 loop perform public.boer_arcade_social('friend_code');end loop;
 begin perform public.boer_arcade_social('friend_code');exception when others then if sqlerrm like 'Too many account requests%' then denied:=true;else raise;end if;end;
 if not denied then raise exception 'Invite budget not enforced';end if;
 x:=public.boer_arcade_social('profile');
 if x ? 'uid' or x ? 'email' or x ? 'token' then raise exception 'Private account identifier leaked';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000012',true);
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000012"}',true);
do $$ begin perform public.boer_arcade_social('friend_code');end $$;
reset role;
update arcade_social.request_budget set window_start=clock_timestamp()-interval '61 seconds' where uid='00000000-0000-4000-8000-000000000011' and bucket='invite';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000011',true);
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000011"}',true);
do $$ begin perform public.boer_arcade_social('friend_code');end $$;
reset role;
rollback;
select 'Catalog RLS, role isolation, actor privacy and per-account command budget checks passed' as verification;

-- The report queue uses the normal player submission path and stays private.
begin;
do $$
declare
 player_a uuid:=gen_random_uuid();
 player_b uuid:=gen_random_uuid();
 friendship uuid;
 report uuid;
begin
 insert into auth.users(id) values(player_a),(player_b);
 insert into arcade_social.profiles(uid) values(player_a),(player_b);
 insert into arcade_social.friends(a,b) values(least(player_a,player_b),greatest(player_a,player_b))
 returning id into friendship;
 perform set_config('request.jwt.claim.sub',player_a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',player_a,'role','authenticated')::text,true);
 set local role authenticated;
 perform public.boer_arcade_social('report_friend',jsonb_build_object('id',friendship,'reason','harassment'));
 reset role;
 select report_id into strict report from arcade_social.pending_reports() where source_id=friendship;
 if not arcade_social.review_report(report,'dismissed') then raise exception 'Could not dismiss a pending report';end if;
 if arcade_social.review_report(report,'reviewed') then raise exception 'A second decision overwrote the report';end if;
 if exists(select 1 from arcade_social.pending_reports() where report_id=report)
    or (select decision from arcade_social.report_reviews where report_id=report) is distinct from 'dismissed' then
  raise exception 'Report status and review history disagree';
 end if;
end $$;
rollback;
select 'Private report submission, queue and one-time moderation decision passed' as verification;
