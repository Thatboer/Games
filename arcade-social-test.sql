-- Run only inside a rollback transaction on a test database.
do $$
declare u1 uuid:=gen_random_uuid(); u2 uuid:=gen_random_uuid(); u3 uuid:=gen_random_uuid(); x jsonb; mid uuid; invite text; denied boolean; i int;
begin
 insert into auth.users(id) values(u1),(u2),(u3);
 perform set_config('request.jwt.claim.sub',u1::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u1,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('shop');if (x->>'coins')::int<>100 then raise exception 'starter coins';end if;
 x:=public.boer_arcade_social('daily');if (x->>'coins')::int<>150 then raise exception 'daily claim';end if;
 x:=public.boer_arcade_social('daily');if (x->>'coins')::int<>150 then raise exception 'duplicate daily';end if;
 x:=public.boer_arcade_social('buy','{"item":"ocean","price":0}');if (x->>'coins')::int<>50 then raise exception 'server price';end if;
 x:=public.boer_arcade_social('buy','{"item":"ocean"}');if (x->>'coins')::int<>50 then raise exception 'double purchase';end if;
 x:=public.boer_arcade_social('equip','{"item":"ocean"}');if x->>'theme'<>'ocean' then raise exception 'equip';end if;
 denied:=false;begin perform public.boer_arcade_social('equip','{"item":"gold"}');exception when others then denied:=true;end;if not denied then raise exception 'unowned equip';end if;
 denied:=false;begin perform public.boer_arcade_social('buy','{"item":"gold"}');exception when others then denied:=true;end;if not denied then raise exception 'negative wallet';end if;
 x:=public.boer_arcade_social('friend_code');invite:=x->>'code';
 x:=public.boer_arcade_social('queue','{"game":"classic"}');if not (x->>'waiting')::boolean then raise exception 'queue';end if;
 perform set_config('request.jwt.claim.sub',u2::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('shop');if (x->>'coins')::int<>100 or x->>'theme'<>'violet' then raise exception 'wallet isolation';end if;
 x:=public.boer_arcade_social('friend_accept',jsonb_build_object('code',invite));
 x:=public.boer_arcade_social('friends');if jsonb_array_length(x)<>1 then raise exception 'friend relationship';end if;
 x:=public.boer_arcade_social('queue','{"game":"classic"}');mid:=(x->'match'->>'id')::uuid;
 denied:=false;begin perform public.boer_arcade_social('move',jsonb_build_object('id',mid,'rev',0,'index',0));exception when others then denied:=true;end;if not denied then raise exception 'out of turn';end if;
 perform set_config('request.jwt.claim.sub',u3::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u3,'role','authenticated')::text,true);
 denied:=false;begin perform public.boer_arcade_social('status',jsonb_build_object('id',mid));exception when others then denied:=true;end;if not denied then raise exception 'match isolation';end if;
 for i in 0..4 loop
  perform set_config('request.jwt.claim.sub',case when i%2=0 then u1::text else u2::text end,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',case when i%2=0 then u1 else u2 end,'role','authenticated')::text,true);
  x:=public.boer_arcade_social('move',jsonb_build_object('id',mid,'rev',i,'index',(array[0,3,1,4,2])[i+1]));
 end loop;
 if (x->'match'->>'winner')::int<>1 then raise exception 'winner';end if;
 if (select rating from arcade_social.ratings where uid=u1 and game='classic')<>1012 then raise exception 'rating';end if;
 if (select rating from arcade_social.ratings where uid=u2 and game='classic')<>988 then raise exception 'rating loss';end if;
 x:=public.boer_arcade_social('history');if jsonb_array_length(x)<>1 then raise exception 'history';end if;
 if has_table_privilege('authenticated','arcade_social.profiles','SELECT') or has_function_privilege('anon','public.boer_arcade_social(text,jsonb)','EXECUTE') then raise exception 'privacy grants';end if;
 perform set_config('request.jwt.claim.sub',u1::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u1,'role','authenticated')::text,true);
 perform public.boer_arcade_social('queue','{"game":"connect"}');
 perform set_config('request.jwt.claim.sub',u2::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('queue','{"game":"connect"}');mid:=(x->'match'->>'id')::uuid;
 for i in 0..6 loop
  perform set_config('request.jwt.claim.sub',case when i%2=0 then u1::text else u2::text end,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',case when i%2=0 then u1 else u2 end,'role','authenticated')::text,true);
  x:=public.boer_arcade_social('move',jsonb_build_object('id',mid,'rev',i,'index',i%2));
 end loop;
 if (x->'match'->>'winner')::int<>1 then raise exception 'connect winner';end if;
end $$;
select 'All wallet, daily, shop, friends, isolation, ranked rules and history assertions passed' as verification;

-- Private social controls, server-authoritative casual and replay/rematch tests.
do $$
declare u1 uuid:=gen_random_uuid();u2 uuid:=gen_random_uuid();u3 uuid:=gen_random_uuid();x jsonb;code text;fid uuid;pid uuid;mid uuid;denied boolean;i integer;
begin
 insert into auth.users(id) values(u1),(u2),(u3);
 perform set_config('request.jwt.claim.sub',u1::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u1,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('profile');if (x->>'presence')::boolean or (x->>'partyInvites')::boolean then raise exception 'Privacy must be off by default';end if;
 code:=public.boer_arcade_social('friend_code')->>'code';
 perform set_config('request.jwt.claim.sub',u2::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
 perform public.boer_arcade_social('friend_accept',jsonb_build_object('code',code));
 x:=public.boer_arcade_social('friends');fid:=(x->0->>'id')::uuid;
 if (x->0->>'recentlyActive')::boolean is distinct from false or x->0 ? 'last_seen' then
  raise exception 'Default offline presence exposed activity';
 end if;
 perform set_config('request.jwt.claim.sub',u3::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u3,'role','authenticated')::text,true);
 denied:=false;
 begin
  perform public.boer_arcade_social('friend_accept',jsonb_build_object('code',code));
 exception when raise_exception then
  denied:=sqlerrm='Invalid or expired invite';
 end;
 if not denied then raise exception 'Friend invitation was reusable';end if;
 perform set_config('request.jwt.claim.sub',u2::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
 denied:=false;begin perform public.boer_arcade_social('party_send',jsonb_build_object('id',fid,'code','ABC234'));exception when others then denied:=true;end;if not denied then raise exception 'Party privacy bypass';end if;
 perform public.boer_arcade_social('social_privacy','{"presence":true,"partyInvites":true}');
 perform set_config('request.jwt.claim.sub',u1::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u1,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('friends');
 if (x->0->>'recentlyActive')::boolean is distinct from true or x->0 ? 'last_seen' or x->0 ? 'uid' then
  raise exception 'Friend-only presence failed or exposed private fields';
 end if;
 update arcade_social.profiles set last_seen=now()-interval '3 minutes' where uid=u2;
 x:=public.boer_arcade_social('friends');
 if (x->0->>'recentlyActive')::boolean is distinct from false then
  raise exception 'Old presence continued to show as active';
 end if;
 perform public.boer_arcade_social('party_send',jsonb_build_object('id',fid,'code','ABC234'));
 denied:=false;
 begin
  perform public.boer_arcade_social('party_send',jsonb_build_object('id',fid,'code','ABC234'));
 exception when raise_exception then
  denied:=sqlerrm='Invite limit reached';
 end;
 if not denied then raise exception 'Immediate repeated private invite was accepted';end if;
 perform set_config('request.jwt.claim.sub',u2::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('party_inbox');pid:=(x->0->>'id')::uuid;if pid is null or x->0 ? 'code' then raise exception 'Inbox visibility';end if;
 perform set_config('request.jwt.claim.sub',u3::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u3,'role','authenticated')::text,true);
 denied:=false;begin perform public.boer_arcade_social('party_accept',jsonb_build_object('id',pid));exception when others then denied:=true;end;if not denied then raise exception 'Cross-user invitation access';end if;
 perform set_config('request.jwt.claim.sub',u2::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('party_accept',jsonb_build_object('id',pid));if x->>'code'<>'ABC234' then raise exception 'Private party acceptance';end if;
 perform set_config('request.jwt.claim.sub',u1::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u1,'role','authenticated')::text,true);
 perform public.boer_arcade_social('party_send',jsonb_build_object('id',fid,'code','DEF456'));
 perform set_config('request.jwt.claim.sub',u2::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
 perform public.boer_arcade_social('social_privacy','{"presence":false,"partyInvites":false}');
 if public.boer_arcade_social('party_inbox') is distinct from '[]'::jsonb
    or exists(select 1 from arcade_social.party_invites where recipient=u2)
    or exists(select 1 from arcade_social.profiles where uid=u2 and last_seen is not null) then
  raise exception 'Turning off privacy preferences kept invitation or activity data';
 end if;
 perform public.boer_arcade_social('report_friend',jsonb_build_object('id',fid,'reason','harassment'));
 if (select count(*) from arcade_social.reports where reporter=u2)<>1 then raise exception 'Private report not stored';end if;
 perform public.boer_arcade_social('queue','{"game":"classic","mode":"casual"}');
 perform set_config('request.jwt.claim.sub',u1::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u1,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('queue','{"game":"classic","mode":"ranked"}');if not (x->>'waiting')::boolean then raise exception 'Ranked/casual separation';end if;
 x:=public.boer_arcade_social('queue','{"game":"classic","mode":"casual"}');mid:=(x->'match'->>'id')::uuid;if mid is null or (x->'match'->>'rated')::boolean then raise exception 'Casual must be unrated';end if;
 for i in 0..4 loop
  perform set_config('request.jwt.claim.sub',case when i%2=0 then u2::text else u1::text end,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',case when i%2=0 then u2 else u1 end,'role','authenticated')::text,true);
  x:=public.boer_arcade_social('move',jsonb_build_object('id',mid,'rev',i,'index',(array[0,3,1,4,2])[i+1]));
 end loop;
 if x->'match'->'moves'<>'[0,3,1,4,2]'::jsonb then raise exception 'Replay log';end if;
 if exists(select 1 from arcade_social.ratings where uid in(u1,u2)) then raise exception 'Casual changed ratings';end if;
 x:=public.boer_arcade_social('rematch',jsonb_build_object('id',mid));if not (x->>'rematchWaiting')::boolean then raise exception 'Rematch must wait for consent';end if;
 perform set_config('request.jwt.claim.sub',u1::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',u1,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('rematch',jsonb_build_object('id',mid));if (x->'match'->>'rated')::boolean or x->'match'->>'id' is null then raise exception 'Rematch creation';end if;
 if (x->'match'->>'seat')::int is distinct from 2 then raise exception 'Rematch winner did not get the first move';end if;
 perform public.boer_arcade_social('friend_block',jsonb_build_object('id',fid));x:=public.boer_arcade_social('blocked');if jsonb_array_length(x)<>1 then raise exception 'Blocked list';end if;
 perform public.boer_arcade_social('unblock',jsonb_build_object('id',x->0->>'id'));if jsonb_array_length(public.boer_arcade_social('blocked'))<>0 then raise exception 'Unblock';end if;
 if has_table_privilege('authenticated','arcade_social.reports','SELECT') or has_table_privilege('authenticated','arcade_social.party_invites','SELECT') then raise exception 'Private data grants';end if;
end $$;

-- Every paid cosmetic category is server-priced, ownership-gated and private.
do $$
declare
 u1 uuid:=gen_random_uuid();
 u2 uuid:=gen_random_uuid();
 x jsonb;
 denied boolean;
 expected record;
 balance integer:=2000;
begin
 insert into auth.users(id) values(u1),(u2);
 perform set_config('request.jwt.claim.sub',u1::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u1,'role','authenticated')::text,true);
 perform public.boer_arcade_social('shop');
 update arcade_social.profiles set coins=balance where uid=u1;

 for expected in
  select * from (values
   ('clothing','clothing-bomber',100),
   ('table','table-carbon',125),
   ('board','board-marble',125),
   ('card','card-prism',125),
   ('room','room-aurora',150),
   ('background','background-nebula',100),
   ('title','title-strategist',100),
   ('victory','victory-comet',125)
  ) as catalog(kind,item,cost)
 loop
  denied:=false;
  begin
   perform public.boer_arcade_social('equip',jsonb_build_object('item',expected.item));
  exception when raise_exception then
   if sqlerrm <> 'Cosmetic not owned' then raise;end if;
   denied:=true;
  end;
  if not denied then raise exception 'Unowned cosmetic equipped: %',expected.item;end if;

  balance:=balance-expected.cost;
  x:=public.boer_arcade_social('buy',jsonb_build_object('item',expected.item,'price',0));
  if (x->>'coins')::int is distinct from balance then raise exception 'Server price incorrect: %',expected.item;end if;
  x:=public.boer_arcade_social('buy',jsonb_build_object('item',expected.item));
  if (x->>'coins')::int is distinct from balance then raise exception 'Duplicate purchase charged: %',expected.item;end if;

  x:=public.boer_arcade_social('equip',jsonb_build_object('item',expected.item));
  if (x->'equipped'->>expected.kind) is distinct from expected.item then
   raise exception 'Cosmetic equip missing: %',expected.kind;
  end if;
 end loop;

 x:=public.boer_arcade_social('equip','{"item":"table-default"}');
 if (x->'equipped'->>'table') is distinct from 'table-default' then raise exception 'Free reset missing';end if;
 perform set_config('request.jwt.claim.sub',u2::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u2,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('shop');
 if (x->'equipped') is distinct from '{}'::jsonb then raise exception 'Cross-account cosmetic leaked';end if;
end $$;

-- Ranked queue widening, repeat-opponent rating limits and opt-in visibility.
do $$
declare
 a uuid := gen_random_uuid();
 b uuid := gen_random_uuid();
 current_match uuid;
 first_match uuid;
 x jsonb;
 a_rating integer;
 b_rating integer;
 duplicate_rejected boolean:=false;
 i integer;
begin
 insert into auth.users(id) values(a),(b);
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 perform public.boer_arcade_social('profile');
 perform set_config('request.jwt.claim.sub',b::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 perform public.boer_arcade_social('profile');
 insert into arcade_social.ratings(uid,game,rating,played)
 values(a,'connect',1000,3),(b,'connect',1200,3);
 if public.boer_arcade_social('leaderboard','{"game":"connect"}') is distinct from '[]'::jsonb then
  raise exception 'Leaderboard is not private by default';
 end if;
 perform public.boer_arcade_social('privacy','{"enabled":true}');
 x:=public.boer_arcade_social('leaderboard','{"game":"connect"}');
 if jsonb_array_length(x)<>1 or (x->0->>'rating')::int is distinct from 1200
    or x->0 ? 'uid' or x->0 ? 'email' then
  raise exception 'Opt-in leaderboard exposed incorrect entries';
 end if;
 perform public.boer_arcade_social('privacy','{"enabled":false}');

 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 perform public.boer_arcade_social('queue','{"game":"connect"}');
 perform set_config('request.jwt.claim.sub',b::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('queue','{"game":"connect"}');
 if (x->>'waiting')::boolean is distinct from true then
  raise exception 'New ranked queue ignored starting skill band';
 end if;
 update arcade_social.queue set joined=now()-interval '4 seconds' where uid=a;
 x:=public.boer_arcade_social('queue','{"game":"connect"}');
 if (x->>'waiting')::boolean is distinct from true then
  raise exception 'Ranked queue widened too early';
 end if;
 update arcade_social.queue set joined=now()-interval '5 seconds' where uid=a;
 x:=public.boer_arcade_social('queue','{"game":"connect"}');
 first_match:=(x->'match'->>'id')::uuid;
 if first_match is null or (x->'match'->>'rated')::boolean is distinct from true then
  raise exception 'Skill band failed to widen to include the first rated opponent';
 end if;
 for i in 0..1 loop
  perform set_config('request.jwt.claim.sub',case when i=0 then a::text else b::text end,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',case when i=0 then a else b end,'role','authenticated')::text,true);
  perform public.boer_arcade_social('move',jsonb_build_object('id',first_match,'rev',i,'index',i));
 end loop;
 perform public.boer_arcade_social('resign',jsonb_build_object('id',first_match));
 select rating into strict a_rating from arcade_social.ratings where uid=a and game='connect';
 select rating into strict b_rating from arcade_social.ratings where uid=b and game='connect';
 if not (a_rating>1000 and b_rating<1200) then raise exception 'Rated finish did not change both ratings';end if;
 begin
  perform public.boer_arcade_social('resign',jsonb_build_object('id',first_match));
 exception when raise_exception then
  if sqlerrm<>'No active match' then raise;end if;
  duplicate_rejected:=true;
 end;
 if not duplicate_rejected
    or (select rating from arcade_social.ratings where uid=a and game='connect') is distinct from a_rating
    or (select rating from arcade_social.ratings where uid=b and game='connect') is distinct from b_rating then
  raise exception 'Duplicate resignation changed a settled ranked result';
 end if;
 perform public.boer_arcade_social('queue','{"game":"connect"}');
 update arcade_social.queue set joined=now()-interval '30 seconds' where uid=b;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 x:=public.boer_arcade_social('queue','{"game":"connect"}');
 current_match:=(x->'match'->>'id')::uuid;
 if current_match is null or current_match=first_match or (x->'match'->>'rated')::boolean is distinct from false then
  raise exception 'Immediate repeat ranked opponent was rated';
 end if;
 for i in 0..1 loop
  perform set_config('request.jwt.claim.sub',case when i=0 then b::text else a::text end,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',case when i=0 then b else a end,'role','authenticated')::text,true);
  perform public.boer_arcade_social('move',jsonb_build_object('id',current_match,'rev',i,'index',i));
 end loop;
 perform public.boer_arcade_social('resign',jsonb_build_object('id',current_match));
 if (select rating from arcade_social.ratings where uid=a and game='connect') is distinct from a_rating
    or (select rating from arcade_social.ratings where uid=b and game='connect') is distinct from b_rating then
  raise exception 'Repeat pairing changed ranked ratings';
 end if;
 if public.boer_arcade_social('leaderboard','{"game":"connect"}') is distinct from '[]'::jsonb then
  raise exception 'Leaderboard opt-out not respected';
 end if;
end $$;

-- Early connection loss is unrated. A late timeout settles once on repeated polls.
do $$
declare
 player_a uuid:=gen_random_uuid();
 player_b uuid:=gen_random_uuid();
 early_match uuid;
 late_match uuid;
 result jsonb;
begin
 insert into auth.users(id) values(player_a),(player_b);
 insert into arcade_social.profiles(uid) values(player_a),(player_b);
 insert into arcade_social.matches(game,p1,p2,board,turn,rev,moved)
 values('classic',player_a,player_b,array[1,0,0,0,0,0,0,0,0],2,1,now()-interval '4 minutes')
 returning id into early_match;
 perform set_config('request.jwt.claim.sub',player_a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',player_a,'role','authenticated')::text,true);
 result:=public.boer_arcade_social('status',jsonb_build_object('id',early_match))->'match';
 if (result->>'winner')::int is distinct from 1
    or (result->>'rated')::boolean is distinct from false
    or exists(select 1 from arcade_social.ratings where uid in(player_a,player_b)) then
  raise exception 'Early disconnect awarded ranking points';
 end if;
 insert into arcade_social.matches(game,p1,p2,board,turn,rev,moved,moves)
 values('classic',player_a,player_b,array[1,0,0,0,2,0,0,0,0],1,2,now()-interval '4 minutes',array[0,4])
 returning id into late_match;
 result:=public.boer_arcade_social('status',jsonb_build_object('id',late_match))->'match';
 if (result->>'winner')::int is distinct from 2 or (result->>'rated')::boolean is distinct from true then
  raise exception 'Late disconnect did not settle the rated match';
 end if;
 perform public.boer_arcade_social('status',jsonb_build_object('id',late_match));
 if (select count(*) from arcade_social.ratings where uid in(player_a,player_b) and game='classic' and played=1)<>2
    or (select rating from arcade_social.ratings where uid=player_a and game='classic') is distinct from 988
    or (select rating from arcade_social.ratings where uid=player_b and game='classic') is distinct from 1012 then
  raise exception 'Repeated timeout polling changed ratings more than once';
 end if;
end $$;
