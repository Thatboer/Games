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


