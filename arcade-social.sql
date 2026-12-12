-- Additive, private account and competitive data. No changes to arcade_events or Auth settings.
begin;
create schema arcade_social;
revoke all on schema arcade_social from public,anon,authenticated;
create table arcade_social.profiles (
  uid uuid primary key references auth.users(id) on delete cascade,
  alias text not null unique default ('Player-'||substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  leaderboard boolean not null default false,
  coins integer not null default 100 check(coins>=0),
  last_daily date,
  theme text not null default 'violet',
  avatar text not null default 'springbok'
);
create table arcade_social.cosmetics (
  item text primary key, kind text not null check(kind in ('theme','avatar')),
  label text not null, cost integer not null check(cost>=0)
);
insert into arcade_social.cosmetics values
 ('violet','theme','Electric Violet',0),('ocean','theme','Ocean Blue',100),
 ('forest','theme','Emerald Forest',100),('ember','theme','Ember Red',100),
 ('gold','theme','Golden Hour',150),('midnight','theme','Midnight',150),
 ('springbok','avatar','Springbok',0),('crown','avatar','Crown',75),
 ('star','avatar','Star',75),('bolt','avatar','Lightning',75);
create table arcade_social.owned (
 uid uuid references arcade_social.profiles(uid) on delete cascade,
 item text references arcade_social.cosmetics(item),primary key(uid,item)
);
alter table arcade_social.cosmetics enable row level security;
alter table arcade_social.owned enable row level security;
create table arcade_social.invites (
  owner uuid primary key references arcade_social.profiles(uid) on delete cascade,
  token uuid unique not null default gen_random_uuid(),
  expires timestamptz not null default now()+interval '1 hour'
);
create table arcade_social.friends (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references arcade_social.profiles(uid) on delete cascade,
  b uuid not null references arcade_social.profiles(uid) on delete cascade,
  check(a<b),unique(a,b)
);
create table arcade_social.blocks (
  owner uuid references arcade_social.profiles(uid) on delete cascade,
  target uuid references arcade_social.profiles(uid) on delete cascade,
  primary key(owner,target),check(owner<>target)
);
create table arcade_social.ratings (
  uid uuid references arcade_social.profiles(uid) on delete cascade,
  game text check(game in ('classic','connect')),
  rating integer not null default 1000 check(rating>=100),
  played integer not null default 0, wins integer not null default 0,
  primary key(uid,game)
);
create table arcade_social.queue (
  uid uuid primary key references arcade_social.profiles(uid) on delete cascade,
  game text not null check(game in ('classic','connect')),
  seen timestamptz not null default now(),joined timestamptz not null default now()
);
create index arcade_social_queue_game on arcade_social.queue(game,seen,joined);
create table arcade_social.matches (
  id uuid primary key default gen_random_uuid(),
  game text not null check(game in ('classic','connect')),
  p1 uuid not null references arcade_social.profiles(uid) on delete cascade,
  p2 uuid not null references arcade_social.profiles(uid) on delete cascade,
  board integer[] not null, turn integer not null default 1 check(turn in (1,2)),
  winner integer not null default 0 check(winner between 0 and 3),
  rev integer not null default 0, rated boolean not null default true,
  delta1 integer not null default 0,delta2 integer not null default 0,
  created timestamptz not null default now(), moved timestamptz not null default now(),
  check(p1<>p2),check(cardinality(board)=case game when 'classic' then 9 else 42 end)
);
create index arcade_social_match_p1 on arcade_social.matches(p1,created desc);
create index arcade_social_match_p2 on arcade_social.matches(p2,created desc);
alter table arcade_social.profiles enable row level security;
alter table arcade_social.invites enable row level security;
alter table arcade_social.friends enable row level security;
alter table arcade_social.blocks enable row level security;
alter table arcade_social.ratings enable row level security;
alter table arcade_social.queue enable row level security;
alter table arcade_social.matches enable row level security;
revoke all on all tables in schema arcade_social from public,anon,authenticated;


alter table arcade_social.profiles add column if not exists presence boolean not null default false;
alter table arcade_social.profiles add column if not exists party_invites boolean not null default false;
alter table arcade_social.profiles add column if not exists last_seen timestamptz;
alter table arcade_social.blocks add column if not exists block_id uuid not null default gen_random_uuid();
create unique index if not exists arcade_social_block_id on arcade_social.blocks(block_id);
alter table arcade_social.queue add column if not exists mode text not null default 'ranked' check(mode in ('ranked','casual'));
alter table arcade_social.matches add column if not exists mode text not null default 'ranked' check(mode in ('ranked','casual'));
alter table arcade_social.matches add column if not exists moves integer[] not null default '{}';
create table if not exists arcade_social.party_invites (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null references arcade_social.profiles(uid) on delete cascade,
 recipient uuid not null references arcade_social.profiles(uid) on delete cascade,
 code text not null check(code~'^[A-HJ-NP-Z2-9]{6} Board arrays are 1-indexed; UI actions use 0-based indexes.
create function arcade_social.line_win(b integer[],w integer,h integer,n integer,p integer,pos integer)
returns boolean language plpgsql immutable set search_path='' as $$
declare r integer:=(pos-1)/w; c integer:=(pos-1)%w; dr integer; dc integer; k integer; step integer; rr integer; cc integer; total integer;
begin
 for k in 1..4 loop
  dr:=(array[0,1,1,1])[k]; dc:=(array[1,0,1,-1])[k]; total:=1;
  for step in 1..n-1 loop
   rr:=r+step*dr;cc:=c+step*dc;
   if rr<0 or rr>=h or cc<0 or cc>=w or b[rr*w+cc+1]<>p then exit;end if;
   total:=total+1;
  end loop;
  for step in 1..n-1 loop
   rr:=r-step*dr;cc:=c-step*dc;
   if rr<0 or rr>=h or cc<0 or cc>=w or b[rr*w+cc+1]<>p then exit;end if;
   total:=total+1;
  end loop;
  if total>=n then return true;end if;
 end loop;return false;
end $$;

create function arcade_social.snapshot(m arcade_social.matches,u uuid)
returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('id',m.id,'game',m.game,'board',m.board,'turn',m.turn,'winner',m.winner,
 'rev',m.rev,'rated',m.rated,'mode',m.mode,'moves',case when m.winner<>0 then m.moves else '{}'::integer[] end,'seat',case when m.p1=u then 1 else 2 end,
 'opponent',(select alias from arcade_social.profiles where uid=case when m.p1=u then m.p2 else m.p1 end),
 'delta',case when m.p1=u then m.delta1 else m.delta2 end,'moved',m.moved)
where u in (m.p1,m.p2)
$$;

-- Only the internal command dispatcher calls this, while holding the matchmaking/move lock.
create function arcade_social.finish(mid uuid,result integer)
returns arcade_social.matches language plpgsql set search_path='' as $$
declare m arcade_social.matches; r1 integer; r2 integer; d integer; a numeric; delta_a integer:=0;delta_b integer:=0;
begin
 select * into strict m from arcade_social.matches where id=mid for update;
 if m.winner<>0 then return m;end if;
 if result not in (1,2,3) then raise exception 'Invalid result';end if;
 if m.rated then
  insert into arcade_social.ratings(uid,game) values(m.p1,m.game),(m.p2,m.game) on conflict do nothing;
  select rating into r1 from arcade_social.ratings where uid=m.p1 and game=m.game;
  select rating into r2 from arcade_social.ratings where uid=m.p2 and game=m.game;
  a:=case result when 1 then 1 when 2 then 0 else .5 end;
  d:=round(24*(a-1/(1+power(10::numeric,(r2-r1)/400::numeric))));
  delta_a:=greatest(100,r1+d)-r1;delta_b:=greatest(100,r2-d)-r2;
  update arcade_social.ratings set rating=rating+delta_a,played=played+1,wins=wins+(result=1)::int where uid=m.p1 and game=m.game;
  update arcade_social.ratings set rating=rating+delta_b,played=played+1,wins=wins+(result=2)::int where uid=m.p2 and game=m.game;
 end if;
 update arcade_social.matches set winner=result,delta1=delta_a,delta2=delta_b,moved=now() where id=mid returning * into m;
 return m;
end $$;

create function arcade_social.command(op text,args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); g text:=args->>'game'; mode_wanted text:=coalesce(args->>'mode','ranked'); prof arcade_social.profiles; opponent uuid; friend_id uuid;
 m arcade_social.matches; inv arcade_social.invites; mid uuid; seat integer; pos integer; col integer; i integer; w integer; h integer; n integer; board_cells integer[]; result integer; cosmetic arcade_social.cosmetics; pi arcade_social.party_invites; source_id uuid; reason text; my_rating integer; today date:=(now() at time zone 'UTC')::date;
begin
 if u is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' or not exists(select 1 from auth.users where id=u) then raise exception 'Sign in required' using errcode='42501';end if;
 if args is null or jsonb_typeof(args)<>'object' or octet_length(args::text)>4096 then raise exception 'Invalid request';end if;
 insert into arcade_social.profiles(uid) values(u) on conflict do nothing;
 select * into strict prof from arcade_social.profiles where uid=u;
 if op in ('shop','daily','buy','equip') then
  -- All wallet operations serialize on the account row. Prices and dates come from the database.
  select * into strict prof from arcade_social.profiles where uid=u for update;
  if op='daily' then
   update arcade_social.profiles set coins=coins+50,last_daily=today where uid=u and (last_daily is null or last_daily<today);
  elsif op in ('buy','equip') then
   select * into cosmetic from arcade_social.cosmetics where item=args->>'item';
   if not found then raise exception 'Unknown cosmetic';end if;
   if op='buy' then
    if cosmetic.cost>0 and not exists(select 1 from arcade_social.owned o where o.uid=u and o.item=cosmetic.item) then
     if prof.coins<cosmetic.cost then raise exception 'Not enough Arcade Coins';end if;
     update arcade_social.profiles set coins=coins-cosmetic.cost where uid=u;
     insert into arcade_social.owned values(u,cosmetic.item);
    end if;
   else
    if cosmetic.cost>0 and not exists(select 1 from arcade_social.owned o where o.uid=u and o.item=cosmetic.item) then raise exception 'Cosmetic not owned';end if;
    if cosmetic.kind='theme' then update arcade_social.profiles set theme=cosmetic.item where uid=u;
    elsif cosmetic.kind='avatar' then update arcade_social.profiles set avatar=cosmetic.item where uid=u;
    else update arcade_social.profiles set equipped=jsonb_set(equipped,array[cosmetic.kind],to_jsonb(cosmetic.item),true) where uid=u;end if;
   end if;
  end if;
  select * into strict prof from arcade_social.profiles where uid=u;
  return jsonb_build_object('coins',prof.coins,'dailyAvailable',prof.last_daily is null or prof.last_daily<today,
    'theme',prof.theme,'avatar',prof.avatar,'equipped',prof.equipped,'items',(select jsonb_agg(jsonb_build_object('id',c.item,'kind',c.kind,'name',c.label,'price',c.cost,'owned',c.cost=0 or exists(select 1 from arcade_social.owned o where o.uid=u and o.item=c.item)) order by c.kind desc,c.cost,c.item) from arcade_social.cosmetics c));
 elsif op='profile' then
  return jsonb_build_object('alias',prof.alias,'leaderboard',prof.leaderboard,'coins',prof.coins,'theme',prof.theme,'avatar',prof.avatar,'equipped',prof.equipped,'presence',prof.presence,'partyInvites',prof.party_invites,'ratings',coalesce((select jsonb_agg(jsonb_build_object('game',game,'rating',rating,'played',played,'wins',wins)) from arcade_social.ratings where uid=u),'[]'::jsonb));
 elsif op='privacy' then
  if jsonb_typeof(args->'enabled') is distinct from 'boolean' then raise exception 'Invalid preference';end if;
  update arcade_social.profiles set leaderboard=(args->>'enabled')::boolean where uid=u;
  return jsonb_build_object('enabled',(args->>'enabled')::boolean);

 elsif op='social_privacy' then
  if jsonb_typeof(args->'presence') is distinct from 'boolean' or jsonb_typeof(args->'partyInvites') is distinct from 'boolean' then raise exception 'Invalid preference';end if;
  update arcade_social.profiles set presence=(args->>'presence')::boolean,party_invites=(args->>'partyInvites')::boolean,last_seen=case when (args->>'presence')::boolean then now() else null end where uid=u;
  if not (args->>'partyInvites')::boolean then delete from arcade_social.party_invites where recipient=u;end if;
  return jsonb_build_object('ok',true);
 elsif op='party_send' then
  friend_id:=(args->>'id')::uuid;
  select case when a=u then b else a end into opponent from arcade_social.friends where id=friend_id and u in(a,b);
  if opponent is null or not exists(select 1 from arcade_social.profiles where uid=opponent and party_invites) or exists(select 1 from arcade_social.blocks where (owner=u and target=opponent) or (owner=opponent and target=u)) then raise exception 'Invite unavailable';end if;
  if coalesce(args->>'code','')!~'^[A-HJ-NP-Z2-9]{6}
  insert into arcade_social.invites(owner) values(u) on conflict(owner) do update set token=gen_random_uuid(),expires=now()+interval '1 hour' returning * into inv;
  return jsonb_build_object('code',inv.token,'expires',inv.expires);
 elsif op='friend_accept' then
  select * into inv from arcade_social.invites where token=(args->>'code')::uuid and expires>now() for update;
  if not found or inv.owner=u then raise exception 'Invalid or expired invite';end if;
  if exists(select 1 from arcade_social.blocks where (owner=u and target=inv.owner) or (owner=inv.owner and target=u)) then raise exception 'Invite unavailable';end if;
  insert into arcade_social.friends(a,b) values(least(u,inv.owner),greatest(u,inv.owner)) on conflict(a,b) do nothing;
  delete from arcade_social.invites where owner=inv.owner;
  return jsonb_build_object('ok',true);
 elsif op='friends' then
  update arcade_social.profiles set last_seen=now() where uid=u and presence;
  return coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'alias',p.alias,'recentlyActive',p.presence and coalesce(p.last_seen>now()-interval '2 minutes',false),'acceptsParty',p.party_invites) order by p.alias) from arcade_social.friends f join arcade_social.profiles p on p.uid=case when f.a=u then f.b else f.a end where u in(f.a,f.b)),'[]'::jsonb);
 elsif op in ('friend_remove','friend_block') then
  friend_id:=(args->>'id')::uuid;
  select case when a=u then b else a end into opponent from arcade_social.friends where id=friend_id and u in(a,b);
  if opponent is null then raise exception 'Friend not found';end if;
  if op='friend_block' then insert into arcade_social.blocks(owner,target) values(u,opponent) on conflict do nothing;end if;
  delete from arcade_social.party_invites where (sender=u and recipient=opponent) or (sender=opponent and recipient=u);
  delete from arcade_social.friends where id=friend_id and u in(a,b);
  return jsonb_build_object('ok',true);
 elsif op='leaderboard' then
  if g is null or g not in ('classic','connect') then raise exception 'Invalid game';end if;
  return coalesce((select jsonb_agg(to_jsonb(q)) from (select p.alias,r.rating,r.played,r.wins from arcade_social.ratings r join arcade_social.profiles p on p.uid=r.uid where r.game=g and p.leaderboard and r.played>=3 order by r.rating desc,r.played desc,p.alias limit 20)q),'[]'::jsonb);
 elsif op='history' then
  return coalesce((select jsonb_agg(arcade_social.snapshot(q,u) order by q.created desc) from (select * from arcade_social.matches where u in(p1,p2) and winner<>0 order by created desc limit 20)q),'[]'::jsonb);
 elsif op='block_match' then
  mid:=(args->>'id')::uuid;
  select case when p1=u then p2 else p1 end into opponent from arcade_social.matches where id=mid and u in(p1,p2);
  if opponent is null then raise exception 'Match not found';end if;
  insert into arcade_social.blocks(owner,target) values(u,opponent) on conflict do nothing;
  delete from arcade_social.party_invites where (sender=u and recipient=opponent) or (sender=opponent and recipient=u);
  delete from arcade_social.friends where a=least(u,opponent) and b=greatest(u,opponent);
  return jsonb_build_object('ok',true);
 end if;
 -- Mutating matchmaking operations share a transactional lock, so two requests cannot claim one seat.
 if op is null or op not in ('queue','cancel','status','move','resign','rematch','cancel_rematch') then raise exception 'Unknown command';end if;
 perform pg_advisory_xact_lock(62700451);
 if op='cancel_rematch' then
  delete from arcade_social.rematches where uid=u and match_id=(args->>'id')::uuid;return jsonb_build_object('ok',true);
 end if;
 if op='rematch' then
  mid:=(args->>'id')::uuid;select * into m from arcade_social.matches where id=mid and u in(p1,p2) and winner<>0 and moved>now()-interval '30 minutes';
  if not found then raise exception 'Rematch unavailable';end if;
  opponent:=case when m.p1=u then m.p2 else m.p1 end;
  if exists(select 1 from arcade_social.blocks where (owner=u and target=opponent) or (owner=opponent and target=u)) then raise exception 'Rematch unavailable';end if;
  if exists(select 1 from arcade_social.matches where winner=0 and (p1 in(u,opponent) or p2 in(u,opponent))) then raise exception 'Player already has a match';end if;
  delete from arcade_social.rematches where created<now()-interval '10 minutes';
  insert into arcade_social.rematches(match_id,uid) values(mid,u) on conflict do nothing;
  if not exists(select 1 from arcade_social.rematches where match_id=mid and uid=opponent) then return jsonb_build_object('rematchWaiting',true);end if;
  insert into arcade_social.matches(game,p1,p2,board,rated,mode) values(m.game,m.p2,m.p1,array_fill(0,array[case m.game when 'classic' then 9 else 42 end]),false,'casual') returning * into m;
  delete from arcade_social.rematches where match_id=mid;
  delete from arcade_social.queue where uid in(u,opponent);
  return jsonb_build_object('match',arcade_social.snapshot(m,u));
 end if;
 if op='cancel' then delete from arcade_social.queue where uid=u;return jsonb_build_object('ok',true);end if;
 if op in ('status','move','resign') and args ? 'id' then
  mid:=(args->>'id')::uuid;
  select * into m from arcade_social.matches where id=mid and u in(p1,p2) for update;
  if not found then raise exception 'Match not found' using errcode='42501';end if;
 else
  select * into m from arcade_social.matches where u in(p1,p2) and winner=0 order by created desc limit 1 for update;
 end if;
 if m.id is not null and m.winner=0 and m.moved<now()-interval '3 minutes' then
  if m.rev<2 then update arcade_social.matches set rated=false where id=m.id;end if;
  m:=arcade_social.finish(m.id,3-m.turn);
 end if;
 if op='status' then return jsonb_build_object('match',case when m.id is null then null else arcade_social.snapshot(m,u) end);end if;
 if op='queue' then
  if g is null or g not in ('classic','connect') or mode_wanted not in ('ranked','casual') then raise exception 'Invalid game or mode';end if;
  if m.id is not null and m.winner=0 then return jsonb_build_object('match',arcade_social.snapshot(m,u));end if;
  delete from arcade_social.queue where seen<now()-interval '75 seconds';
  insert into arcade_social.queue(uid,game,mode) values(u,g,mode_wanted) on conflict(uid) do update set game=excluded.game,mode=excluded.mode,seen=now(),joined=case when arcade_social.queue.game=excluded.game and arcade_social.queue.mode=excluded.mode then arcade_social.queue.joined else now() end;
  select coalesce((select rating from arcade_social.ratings where uid=u and game=g),1000) into my_rating;
  select q.uid into opponent from arcade_social.queue q
   where q.game=g and q.mode=mode_wanted and q.uid<>u and not exists(select 1 from arcade_social.matches x where q.uid in(x.p1,x.p2) and x.winner=0)
   and not exists(select 1 from arcade_social.blocks z where (z.owner=u and z.target=q.uid) or (z.owner=q.uid and z.target=u)) and (mode_wanted='casual' or abs(my_rating-coalesce((select rating from arcade_social.ratings r where r.uid=q.uid and r.game=g),1000))<=150+least(600,extract(epoch from (now()-least(q.joined,(select joined from arcade_social.queue where uid=u))))::integer*10)) order by q.joined limit 1;
  if opponent is null then return jsonb_build_object('waiting',true);end if;
  insert into arcade_social.matches(game,p1,p2,board,rated,mode) values(g,opponent,u,array_fill(0,array[case g when 'classic' then 9 else 42 end]),
   mode_wanted='ranked' and not exists(select 1 from arcade_social.matches x where x.game=g and x.created>now()-interval '15 minutes' and ((x.p1=u and x.p2=opponent) or (x.p1=opponent and x.p2=u))),mode_wanted) returning * into m;
  delete from arcade_social.queue where uid in(u,opponent);
  return jsonb_build_object('match',arcade_social.snapshot(m,u));
 end if;
 if m.id is null or m.winner<>0 then raise exception 'No active match';end if;
 seat:=case when m.p1=u then 1 else 2 end;
 if op='resign' then
  if m.rev<2 then update arcade_social.matches set rated=false where id=m.id;end if;
  m:=arcade_social.finish(m.id,3-seat);return jsonb_build_object('match',arcade_social.snapshot(m,u));
 end if;
 if m.turn<>seat or jsonb_typeof(args->'rev') is distinct from 'number' or (args->>'rev')::int<>m.rev then raise exception 'Not your current turn';end if;
 if jsonb_typeof(args->'index') is distinct from 'number' or (args->>'index')!~'^[0-9]+$' then raise exception 'Invalid move';end if;
 pos:=(args->>'index')::int;board_cells:=m.board;
 if m.game='classic' then w:=3;h:=3;n:=3;if pos>8 then raise exception 'Invalid square';end if;pos:=pos+1;
 else w:=7;h:=6;n:=4;if pos>6 then raise exception 'Invalid column';end if;col:=pos;pos:=0;
  for i in reverse 5..0 loop if board_cells[i*7+col+1]=0 then pos:=i*7+col+1;exit;end if;end loop;
  if pos=0 then raise exception 'Column full';end if;
 end if;
 if board_cells[pos]<>0 then raise exception 'Square occupied';end if;
 board_cells[pos]:=seat;result:=case when arcade_social.line_win(board_cells,w,h,n,seat,pos) then seat when not(0=any(board_cells)) then 3 else 0 end;
 update arcade_social.matches set board=board_cells,moves=array_append(moves,pos-1),rev=rev+1,turn=3-seat,moved=now() where id=m.id returning * into m;
 if result<>0 then m:=arcade_social.finish(m.id,result);end if;
 return jsonb_build_object('match',arcade_social.snapshot(m,u));
end $$;

-- Expose only the small authenticated RPC wrapper. Private relations remain inaccessible.
revoke all on all functions in schema arcade_social from public,anon,authenticated;
grant usage on schema arcade_social to authenticated;
grant execute on function arcade_social.command(text,jsonb) to authenticated;
create function public.boer_arcade_social(op text,args jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select arcade_social.command(op,args)
$$;
revoke all on function public.boer_arcade_social(text,jsonb) from public,anon,authenticated;
grant execute on function public.boer_arcade_social(text,jsonb) to authenticated;
commit;
),
 created timestamptz not null default now(),expires timestamptz not null default now()+interval '10 minutes',
 check(sender<>recipient),unique(sender,recipient)
);
create table if not exists arcade_social.reports (
 id uuid primary key default gen_random_uuid(),reporter uuid not null references arcade_social.profiles(uid) on delete cascade,
 target uuid not null references arcade_social.profiles(uid) on delete cascade,
 source uuid not null,kind text not null check(kind in ('friend','match')),
 reason text not null check(reason in ('harassment','cheating','inappropriate_name','other')),
 created timestamptz not null default now(),status text not null default 'pending' check(status in ('pending','reviewed','dismissed')),
 unique(reporter,kind,source),check(reporter<>target)
);
create table if not exists arcade_social.rematches(
 match_id uuid not null references arcade_social.matches(id) on delete cascade,
 uid uuid not null references arcade_social.profiles(uid) on delete cascade,
 created timestamptz not null default now(),primary key(match_id,uid)
);
alter table arcade_social.party_invites enable row level security;
alter table arcade_social.reports enable row level security;
alter table arcade_social.rematches enable row level security;
revoke all on arcade_social.party_invites,arcade_social.reports,arcade_social.rematches from public,anon,authenticated;


alter table arcade_social.profiles add column if not exists equipped jsonb not null default '{}'::jsonb check(jsonb_typeof(equipped)='object');
alter table arcade_social.cosmetics drop constraint if exists cosmetics_kind_check;
alter table arcade_social.cosmetics add constraint cosmetics_kind_check check(kind in ('theme','avatar','clothing','table','board','card','room','background','title','victory'));
insert into arcade_social.cosmetics(item,kind,label,cost) values
 ('clothing-default','clothing','Standard wardrobe',0),('clothing-bomber','clothing','Violet bomber',100),('clothing-varsity','clothing','Teal varsity',100),
 ('table-default','table','Standard finish',0),('table-carbon','table','Carbon weave',125),('table-copper','table','Copper trim',125),
 ('board-default','board','Standard board',0),('board-marble','board','Marble board',125),('board-graphite','board','Graphite board',125),
 ('card-default','card','Standard cards',0),('card-prism','card','Prism foil',125),('card-classic','card','Classic border',100),
 ('room-default','room','Standard room decor',0),('room-aurora','room','Aurora wall lights',150),('room-gallery','room','Gallery wall',125),
 ('background-default','background','Standard profile',0),('background-nebula','background','Nebula profile',100),('background-sunrise','background','Sunrise profile',100),
 ('title-default','title','No title',0),('title-strategist','title','Strategist',100),('title-arcade','title','Arcade regular',100),
 ('victory-default','victory','Standard victory',0),('victory-comet','victory','Comet burst',125),('victory-confetti','victory','Confetti burst',125)
 on conflict(item) do nothing;

-- Pure server-side line checker. Board arrays are 1-indexed; UI actions use 0-based indexes.
create function arcade_social.line_win(b integer[],w integer,h integer,n integer,p integer,pos integer)
returns boolean language plpgsql immutable set search_path='' as $$
declare r integer:=(pos-1)/w; c integer:=(pos-1)%w; dr integer; dc integer; k integer; step integer; rr integer; cc integer; total integer;
begin
 for k in 1..4 loop
  dr:=(array[0,1,1,1])[k]; dc:=(array[1,0,1,-1])[k]; total:=1;
  for step in 1..n-1 loop
   rr:=r+step*dr;cc:=c+step*dc;
   if rr<0 or rr>=h or cc<0 or cc>=w or b[rr*w+cc+1]<>p then exit;end if;
   total:=total+1;
  end loop;
  for step in 1..n-1 loop
   rr:=r-step*dr;cc:=c-step*dc;
   if rr<0 or rr>=h or cc<0 or cc>=w or b[rr*w+cc+1]<>p then exit;end if;
   total:=total+1;
  end loop;
  if total>=n then return true;end if;
 end loop;return false;
end $$;

create function arcade_social.snapshot(m arcade_social.matches,u uuid)
returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('id',m.id,'game',m.game,'board',m.board,'turn',m.turn,'winner',m.winner,
 'rev',m.rev,'rated',m.rated,'seat',case when m.p1=u then 1 else 2 end,
 'opponent',(select alias from arcade_social.profiles where uid=case when m.p1=u then m.p2 else m.p1 end),
 'delta',case when m.p1=u then m.delta1 else m.delta2 end,'moved',m.moved)
where u in (m.p1,m.p2)
$$;

-- Only the internal command dispatcher calls this, while holding the matchmaking/move lock.
create function arcade_social.finish(mid uuid,result integer)
returns arcade_social.matches language plpgsql set search_path='' as $$
declare m arcade_social.matches; r1 integer; r2 integer; d integer; a numeric; delta_a integer:=0;delta_b integer:=0;
begin
 select * into strict m from arcade_social.matches where id=mid for update;
 if m.winner<>0 then return m;end if;
 if result not in (1,2,3) then raise exception 'Invalid result';end if;
 if m.rated then
  insert into arcade_social.ratings(uid,game) values(m.p1,m.game),(m.p2,m.game) on conflict do nothing;
  select rating into r1 from arcade_social.ratings where uid=m.p1 and game=m.game;
  select rating into r2 from arcade_social.ratings where uid=m.p2 and game=m.game;
  a:=case result when 1 then 1 when 2 then 0 else .5 end;
  d:=round(24*(a-1/(1+power(10::numeric,(r2-r1)/400::numeric))));
  delta_a:=greatest(100,r1+d)-r1;delta_b:=greatest(100,r2-d)-r2;
  update arcade_social.ratings set rating=rating+delta_a,played=played+1,wins=wins+(result=1)::int where uid=m.p1 and game=m.game;
  update arcade_social.ratings set rating=rating+delta_b,played=played+1,wins=wins+(result=2)::int where uid=m.p2 and game=m.game;
 end if;
 update arcade_social.matches set winner=result,delta1=delta_a,delta2=delta_b,moved=now() where id=mid returning * into m;
 return m;
end $$;

create function arcade_social.command(op text,args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); g text:=args->>'game'; prof arcade_social.profiles; opponent uuid; friend_id uuid;
 m arcade_social.matches; inv arcade_social.invites; mid uuid; seat integer; pos integer; col integer; i integer; w integer; h integer; n integer; board_cells integer[]; result integer; cosmetic arcade_social.cosmetics; today date:=(now() at time zone 'UTC')::date;
begin
 if u is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' or not exists(select 1 from auth.users where id=u) then raise exception 'Sign in required' using errcode='42501';end if;
 if args is null or jsonb_typeof(args)<>'object' or octet_length(args::text)>4096 then raise exception 'Invalid request';end if;
 insert into arcade_social.profiles(uid) values(u) on conflict do nothing;
 select * into strict prof from arcade_social.profiles where uid=u;
 if op in ('shop','daily','buy','equip') then
  -- All wallet operations serialize on the account row. Prices and dates come from the database.
  select * into strict prof from arcade_social.profiles where uid=u for update;
  if op='daily' then
   update arcade_social.profiles set coins=coins+50,last_daily=today where uid=u and (last_daily is null or last_daily<today);
  elsif op in ('buy','equip') then
   select * into cosmetic from arcade_social.cosmetics where item=args->>'item';
   if not found then raise exception 'Unknown cosmetic';end if;
   if op='buy' then
    if cosmetic.cost>0 and not exists(select 1 from arcade_social.owned o where o.uid=u and o.item=cosmetic.item) then
     if prof.coins<cosmetic.cost then raise exception 'Not enough Arcade Coins';end if;
     update arcade_social.profiles set coins=coins-cosmetic.cost where uid=u;
     insert into arcade_social.owned values(u,cosmetic.item);
    end if;
   else
    if cosmetic.cost>0 and not exists(select 1 from arcade_social.owned o where o.uid=u and o.item=cosmetic.item) then raise exception 'Cosmetic not owned';end if;
    if cosmetic.kind='theme' then update arcade_social.profiles set theme=cosmetic.item where uid=u;
    else update arcade_social.profiles set avatar=cosmetic.item where uid=u;end if;
   end if;
  end if;
  select * into strict prof from arcade_social.profiles where uid=u;
  return jsonb_build_object('coins',prof.coins,'dailyAvailable',prof.last_daily is null or prof.last_daily<today,
    'theme',prof.theme,'avatar',prof.avatar,'items',(select jsonb_agg(jsonb_build_object('id',c.item,'kind',c.kind,'name',c.label,'price',c.cost,'owned',c.cost=0 or exists(select 1 from arcade_social.owned o where o.uid=u and o.item=c.item)) order by c.kind desc,c.cost,c.item) from arcade_social.cosmetics c));
 elsif op='profile' then
  return jsonb_build_object('alias',prof.alias,'leaderboard',prof.leaderboard,'coins',prof.coins,'theme',prof.theme,'avatar',prof.avatar,'ratings',coalesce((select jsonb_agg(jsonb_build_object('game',game,'rating',rating,'played',played,'wins',wins)) from arcade_social.ratings where uid=u),'[]'::jsonb));
 elsif op='privacy' then
  if jsonb_typeof(args->'enabled') is distinct from 'boolean' then raise exception 'Invalid preference';end if;
  update arcade_social.profiles set leaderboard=(args->>'enabled')::boolean where uid=u;
  return jsonb_build_object('enabled',(args->>'enabled')::boolean);
 elsif op='friend_code' then
  insert into arcade_social.invites(owner) values(u) on conflict(owner) do update set token=gen_random_uuid(),expires=now()+interval '1 hour' returning * into inv;
  return jsonb_build_object('code',inv.token,'expires',inv.expires);
 elsif op='friend_accept' then
  select * into inv from arcade_social.invites where token=(args->>'code')::uuid and expires>now() for update;
  if not found or inv.owner=u then raise exception 'Invalid or expired invite';end if;
  if exists(select 1 from arcade_social.blocks where (owner=u and target=inv.owner) or (owner=inv.owner and target=u)) then raise exception 'Invite unavailable';end if;
  insert into arcade_social.friends(a,b) values(least(u,inv.owner),greatest(u,inv.owner)) on conflict(a,b) do nothing;
  delete from arcade_social.invites where owner=inv.owner;
  return jsonb_build_object('ok',true);
 elsif op='friends' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'alias',p.alias) order by p.alias) from arcade_social.friends f join arcade_social.profiles p on p.uid=case when f.a=u then f.b else f.a end where u in(f.a,f.b)),'[]'::jsonb);
 elsif op in ('friend_remove','friend_block') then
  friend_id:=(args->>'id')::uuid;
  select case when a=u then b else a end into opponent from arcade_social.friends where id=friend_id and u in(a,b);
  if opponent is null then raise exception 'Friend not found';end if;
  if op='friend_block' then insert into arcade_social.blocks values(u,opponent) on conflict do nothing;end if;
  delete from arcade_social.friends where id=friend_id and u in(a,b);
  return jsonb_build_object('ok',true);
 elsif op='leaderboard' then
  if g is null or g not in ('classic','connect') then raise exception 'Invalid game';end if;
  return coalesce((select jsonb_agg(to_jsonb(q)) from (select p.alias,r.rating,r.played,r.wins from arcade_social.ratings r join arcade_social.profiles p on p.uid=r.uid where r.game=g and p.leaderboard and r.played>=3 order by r.rating desc,r.played desc,p.alias limit 20)q),'[]'::jsonb);
 elsif op='history' then
  return coalesce((select jsonb_agg(arcade_social.snapshot(q,u) order by q.created desc) from (select * from arcade_social.matches where u in(p1,p2) and winner<>0 order by created desc limit 20)q),'[]'::jsonb);
 elsif op='block_match' then
  mid:=(args->>'id')::uuid;
  select case when p1=u then p2 else p1 end into opponent from arcade_social.matches where id=mid and u in(p1,p2);
  if opponent is null then raise exception 'Match not found';end if;
  insert into arcade_social.blocks values(u,opponent) on conflict do nothing;
  delete from arcade_social.friends where a=least(u,opponent) and b=greatest(u,opponent);
  return jsonb_build_object('ok',true);
 end if;
 -- Mutating matchmaking operations share a transactional lock, so two requests cannot claim one seat.
 if op is null or op not in ('queue','cancel','status','move','resign') then raise exception 'Unknown command';end if;
 perform pg_advisory_xact_lock(62700451);
 if op='cancel' then delete from arcade_social.queue where uid=u;return jsonb_build_object('ok',true);end if;
 if op in ('status','move','resign') and args ? 'id' then
  mid:=(args->>'id')::uuid;
  select * into m from arcade_social.matches where id=mid and u in(p1,p2) for update;
  if not found then raise exception 'Match not found' using errcode='42501';end if;
 else
  select * into m from arcade_social.matches where u in(p1,p2) and winner=0 order by created desc limit 1 for update;
 end if;
 if m.id is not null and m.winner=0 and m.moved<now()-interval '3 minutes' then
  if m.rev<2 then update arcade_social.matches set rated=false where id=m.id;end if;
  m:=arcade_social.finish(m.id,3-m.turn);
 end if;
 if op='status' then return jsonb_build_object('match',case when m.id is null then null else arcade_social.snapshot(m,u) end);end if;
 if op='queue' then
  if g is null or g not in ('classic','connect') then raise exception 'Invalid game';end if;
  if m.id is not null and m.winner=0 then return jsonb_build_object('match',arcade_social.snapshot(m,u));end if;
  delete from arcade_social.queue where seen<now()-interval '75 seconds';
  insert into arcade_social.queue(uid,game) values(u,g) on conflict(uid) do update set game=excluded.game,seen=now(),joined=case when arcade_social.queue.game=excluded.game then arcade_social.queue.joined else now() end;
  select q.uid into opponent from arcade_social.queue q
   where q.game=g and q.uid<>u and not exists(select 1 from arcade_social.matches x where q.uid in(x.p1,x.p2) and x.winner=0)
   and not exists(select 1 from arcade_social.blocks z where (z.owner=u and z.target=q.uid) or (z.owner=q.uid and z.target=u)) order by q.joined limit 1;
  if opponent is null then return jsonb_build_object('waiting',true);end if;
  insert into arcade_social.matches(game,p1,p2,board,rated) values(g,opponent,u,array_fill(0,array[case g when 'classic' then 9 else 42 end]),
   not exists(select 1 from arcade_social.matches x where x.game=g and x.created>now()-interval '15 minutes' and ((x.p1=u and x.p2=opponent) or (x.p1=opponent and x.p2=u)))) returning * into m;
  delete from arcade_social.queue where uid in(u,opponent);
  return jsonb_build_object('match',arcade_social.snapshot(m,u));
 end if;
 if m.id is null or m.winner<>0 then raise exception 'No active match';end if;
 seat:=case when m.p1=u then 1 else 2 end;
 if op='resign' then
  if m.rev<2 then update arcade_social.matches set rated=false where id=m.id;end if;
  m:=arcade_social.finish(m.id,3-seat);return jsonb_build_object('match',arcade_social.snapshot(m,u));
 end if;
 if m.turn<>seat or jsonb_typeof(args->'rev') is distinct from 'number' or (args->>'rev')::int<>m.rev then raise exception 'Not your current turn';end if;
 if jsonb_typeof(args->'index') is distinct from 'number' or (args->>'index')!~'^[0-9]+$' then raise exception 'Invalid move';end if;
 pos:=(args->>'index')::int;board_cells:=m.board;
 if m.game='classic' then w:=3;h:=3;n:=3;if pos>8 then raise exception 'Invalid square';end if;pos:=pos+1;
 else w:=7;h:=6;n:=4;if pos>6 then raise exception 'Invalid column';end if;col:=pos;pos:=0;
  for i in reverse 5..0 loop if board_cells[i*7+col+1]=0 then pos:=i*7+col+1;exit;end if;end loop;
  if pos=0 then raise exception 'Column full';end if;
 end if;
 if board_cells[pos]<>0 then raise exception 'Square occupied';end if;
 board_cells[pos]:=seat;result:=case when arcade_social.line_win(board_cells,w,h,n,seat,pos) then seat when not(0=any(board_cells)) then 3 else 0 end;
 update arcade_social.matches set board=board_cells,rev=rev+1,turn=3-seat,moved=now() where id=m.id returning * into m;
 if result<>0 then m:=arcade_social.finish(m.id,result);end if;
 return jsonb_build_object('match',arcade_social.snapshot(m,u));
end $$;

-- Expose only the small authenticated RPC wrapper. Private relations remain inaccessible.
revoke all on all functions in schema arcade_social from public,anon,authenticated;
grant usage on schema arcade_social to authenticated;
grant execute on function arcade_social.command(text,jsonb) to authenticated;
create function public.boer_arcade_social(op text,args jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select arcade_social.command(op,args)
$$;
revoke all on function public.boer_arcade_social(text,jsonb) from public,anon,authenticated;
grant execute on function public.boer_arcade_social(text,jsonb) to authenticated;
commit;
 then raise exception 'Invalid party code';end if;
  perform pg_advisory_xact_lock(62700452);
  delete from arcade_social.party_invites where expires<=now();
  if exists(select 1 from arcade_social.party_invites where sender=u and recipient=opponent and created>now()-interval '10 seconds') or (select count(*) from arcade_social.party_invites where sender=u)>=10 then raise exception 'Invite limit reached';end if;
  insert into arcade_social.party_invites(sender,recipient,code) values(u,opponent,args->>'code') on conflict(sender,recipient) do update set code=excluded.code,created=now(),expires=now()+interval '10 minutes';
  return jsonb_build_object('ok',true);
 elsif op='party_inbox' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'alias',p.alias) order by v.created desc) from arcade_social.party_invites v join arcade_social.profiles p on p.uid=v.sender where v.recipient=u and v.expires>now() and prof.party_invites and exists(select 1 from arcade_social.friends f where f.a=least(u,v.sender) and f.b=greatest(u,v.sender)) and not exists(select 1 from arcade_social.blocks z where (z.owner=u and z.target=v.sender) or (z.owner=v.sender and z.target=u))),'[]'::jsonb);
 elsif op in ('party_accept','party_decline') then
  select * into pi from arcade_social.party_invites where id=(args->>'id')::uuid and recipient=u and expires>now() for update;
  if not found then raise exception 'Invite unavailable';end if;
  if op='party_accept' and (not prof.party_invites or not exists(select 1 from arcade_social.friends f where f.a=least(u,pi.sender) and f.b=greatest(u,pi.sender)) or exists(select 1 from arcade_social.blocks z where (z.owner=u and z.target=pi.sender) or (z.owner=pi.sender and z.target=u))) then raise exception 'Invite unavailable';end if;
  delete from arcade_social.party_invites where id=pi.id;
  return case when op='party_accept' then jsonb_build_object('code',pi.code) else jsonb_build_object('ok',true) end;
 elsif op='blocked' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',b.block_id,'alias',p.alias) order by p.alias) from arcade_social.blocks b join arcade_social.profiles p on p.uid=b.target where b.owner=u),'[]'::jsonb);
 elsif op='unblock' then
  delete from arcade_social.blocks where owner=u and block_id=(args->>'id')::uuid;
  return jsonb_build_object('ok',true);
 elsif op in ('report_friend','report_match') then
  source_id:=(args->>'id')::uuid;reason:=args->>'reason';
  if reason is null or reason not in ('harassment','cheating','inappropriate_name','other') then raise exception 'Invalid report reason';end if;
  if op='report_friend' then select case when a=u then b else a end into opponent from arcade_social.friends where id=source_id and u in(a,b);
  else select case when p1=u then p2 else p1 end into opponent from arcade_social.matches where id=source_id and u in(p1,p2);end if;
  if opponent is null then raise exception 'Report source unavailable';end if;
  perform pg_advisory_xact_lock(62700453);
  if (select count(*) from arcade_social.reports where reporter=u and created>now()-interval '1 day')>=5 then raise exception 'Report limit reached';end if;
  insert into arcade_social.reports(reporter,target,source,kind,reason) values(u,opponent,source_id,case when op='report_friend' then 'friend' else 'match' end,reason) on conflict(reporter,kind,source) do nothing;
  return jsonb_build_object('ok',true);
 elsif op='friend_code' then
  insert into arcade_social.invites(owner) values(u) on conflict(owner) do update set token=gen_random_uuid(),expires=now()+interval '1 hour' returning * into inv;
  return jsonb_build_object('code',inv.token,'expires',inv.expires);
 elsif op='friend_accept' then
  select * into inv from arcade_social.invites where token=(args->>'code')::uuid and expires>now() for update;
  if not found or inv.owner=u then raise exception 'Invalid or expired invite';end if;
  if exists(select 1 from arcade_social.blocks where (owner=u and target=inv.owner) or (owner=inv.owner and target=u)) then raise exception 'Invite unavailable';end if;
  insert into arcade_social.friends(a,b) values(least(u,inv.owner),greatest(u,inv.owner)) on conflict(a,b) do nothing;
  delete from arcade_social.invites where owner=inv.owner;
  return jsonb_build_object('ok',true);
 elsif op='friends' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'alias',p.alias) order by p.alias) from arcade_social.friends f join arcade_social.profiles p on p.uid=case when f.a=u then f.b else f.a end where u in(f.a,f.b)),'[]'::jsonb);
 elsif op in ('friend_remove','friend_block') then
  friend_id:=(args->>'id')::uuid;
  select case when a=u then b else a end into opponent from arcade_social.friends where id=friend_id and u in(a,b);
  if opponent is null then raise exception 'Friend not found';end if;
  if op='friend_block' then insert into arcade_social.blocks values(u,opponent) on conflict do nothing;end if;
  delete from arcade_social.friends where id=friend_id and u in(a,b);
  return jsonb_build_object('ok',true);
 elsif op='leaderboard' then
  if g is null or g not in ('classic','connect') then raise exception 'Invalid game';end if;
  return coalesce((select jsonb_agg(to_jsonb(q)) from (select p.alias,r.rating,r.played,r.wins from arcade_social.ratings r join arcade_social.profiles p on p.uid=r.uid where r.game=g and p.leaderboard and r.played>=3 order by r.rating desc,r.played desc,p.alias limit 20)q),'[]'::jsonb);
 elsif op='history' then
  return coalesce((select jsonb_agg(arcade_social.snapshot(q,u) order by q.created desc) from (select * from arcade_social.matches where u in(p1,p2) and winner<>0 order by created desc limit 20)q),'[]'::jsonb);
 elsif op='block_match' then
  mid:=(args->>'id')::uuid;
  select case when p1=u then p2 else p1 end into opponent from arcade_social.matches where id=mid and u in(p1,p2);
  if opponent is null then raise exception 'Match not found';end if;
  insert into arcade_social.blocks values(u,opponent) on conflict do nothing;
  delete from arcade_social.friends where a=least(u,opponent) and b=greatest(u,opponent);
  return jsonb_build_object('ok',true);
 end if;
 -- Mutating matchmaking operations share a transactional lock, so two requests cannot claim one seat.
 if op is null or op not in ('queue','cancel','status','move','resign') then raise exception 'Unknown command';end if;
 perform pg_advisory_xact_lock(62700451);
 if op='cancel' then delete from arcade_social.queue where uid=u;return jsonb_build_object('ok',true);end if;
 if op in ('status','move','resign') and args ? 'id' then
  mid:=(args->>'id')::uuid;
  select * into m from arcade_social.matches where id=mid and u in(p1,p2) for update;
  if not found then raise exception 'Match not found' using errcode='42501';end if;
 else
  select * into m from arcade_social.matches where u in(p1,p2) and winner=0 order by created desc limit 1 for update;
 end if;
 if m.id is not null and m.winner=0 and m.moved<now()-interval '3 minutes' then
  if m.rev<2 then update arcade_social.matches set rated=false where id=m.id;end if;
  m:=arcade_social.finish(m.id,3-m.turn);
 end if;
 if op='status' then return jsonb_build_object('match',case when m.id is null then null else arcade_social.snapshot(m,u) end);end if;
 if op='queue' then
  if g is null or g not in ('classic','connect') then raise exception 'Invalid game';end if;
  if m.id is not null and m.winner=0 then return jsonb_build_object('match',arcade_social.snapshot(m,u));end if;
  delete from arcade_social.queue where seen<now()-interval '75 seconds';
  insert into arcade_social.queue(uid,game) values(u,g) on conflict(uid) do update set game=excluded.game,seen=now(),joined=case when arcade_social.queue.game=excluded.game then arcade_social.queue.joined else now() end;
  select q.uid into opponent from arcade_social.queue q
   where q.game=g and q.uid<>u and not exists(select 1 from arcade_social.matches x where q.uid in(x.p1,x.p2) and x.winner=0)
   and not exists(select 1 from arcade_social.blocks z where (z.owner=u and z.target=q.uid) or (z.owner=q.uid and z.target=u)) order by q.joined limit 1;
  if opponent is null then return jsonb_build_object('waiting',true);end if;
  insert into arcade_social.matches(game,p1,p2,board,rated) values(g,opponent,u,array_fill(0,array[case g when 'classic' then 9 else 42 end]),
   not exists(select 1 from arcade_social.matches x where x.game=g and x.created>now()-interval '15 minutes' and ((x.p1=u and x.p2=opponent) or (x.p1=opponent and x.p2=u)))) returning * into m;
  delete from arcade_social.queue where uid in(u,opponent);
  return jsonb_build_object('match',arcade_social.snapshot(m,u));
 end if;
 if m.id is null or m.winner<>0 then raise exception 'No active match';end if;
 seat:=case when m.p1=u then 1 else 2 end;
 if op='resign' then
  if m.rev<2 then update arcade_social.matches set rated=false where id=m.id;end if;
  m:=arcade_social.finish(m.id,3-seat);return jsonb_build_object('match',arcade_social.snapshot(m,u));
 end if;
 if m.turn<>seat or jsonb_typeof(args->'rev') is distinct from 'number' or (args->>'rev')::int<>m.rev then raise exception 'Not your current turn';end if;
 if jsonb_typeof(args->'index') is distinct from 'number' or (args->>'index')!~'^[0-9]+$' then raise exception 'Invalid move';end if;
 pos:=(args->>'index')::int;board_cells:=m.board;
 if m.game='classic' then w:=3;h:=3;n:=3;if pos>8 then raise exception 'Invalid square';end if;pos:=pos+1;
 else w:=7;h:=6;n:=4;if pos>6 then raise exception 'Invalid column';end if;col:=pos;pos:=0;
  for i in reverse 5..0 loop if board_cells[i*7+col+1]=0 then pos:=i*7+col+1;exit;end if;end loop;
  if pos=0 then raise exception 'Column full';end if;
 end if;
 if board_cells[pos]<>0 then raise exception 'Square occupied';end if;
 board_cells[pos]:=seat;result:=case when arcade_social.line_win(board_cells,w,h,n,seat,pos) then seat when not(0=any(board_cells)) then 3 else 0 end;
 update arcade_social.matches set board=board_cells,rev=rev+1,turn=3-seat,moved=now() where id=m.id returning * into m;
 if result<>0 then m:=arcade_social.finish(m.id,result);end if;
 return jsonb_build_object('match',arcade_social.snapshot(m,u));
end $$;

-- Expose only the small authenticated RPC wrapper. Private relations remain inaccessible.
revoke all on all functions in schema arcade_social from public,anon,authenticated;
grant usage on schema arcade_social to authenticated;
grant execute on function arcade_social.command(text,jsonb) to authenticated;
create function public.boer_arcade_social(op text,args jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select arcade_social.command(op,args)
$$;
revoke all on function public.boer_arcade_social(text,jsonb) from public,anon,authenticated;
grant execute on function public.boer_arcade_social(text,jsonb) to authenticated;
commit;
),
 created timestamptz not null default now(),expires timestamptz not null default now()+interval '10 minutes',
 check(sender<>recipient),unique(sender,recipient)
);
create table if not exists arcade_social.reports (
 id uuid primary key default gen_random_uuid(),reporter uuid not null references arcade_social.profiles(uid) on delete cascade,
 target uuid not null references arcade_social.profiles(uid) on delete cascade,
 source uuid not null,kind text not null check(kind in ('friend','match')),
 reason text not null check(reason in ('harassment','cheating','inappropriate_name','other')),
 created timestamptz not null default now(),status text not null default 'pending' check(status in ('pending','reviewed','dismissed')),
 unique(reporter,kind,source),check(reporter<>target)
);
create table if not exists arcade_social.rematches(
 match_id uuid not null references arcade_social.matches(id) on delete cascade,
 uid uuid not null references arcade_social.profiles(uid) on delete cascade,
 created timestamptz not null default now(),primary key(match_id,uid)
);
alter table arcade_social.party_invites enable row level security;
alter table arcade_social.reports enable row level security;
alter table arcade_social.rematches enable row level security;
revoke all on arcade_social.party_invites,arcade_social.reports,arcade_social.rematches from public,anon,authenticated;

-- Pure server-side line checker. Board arrays are 1-indexed; UI actions use 0-based indexes.
create function arcade_social.line_win(b integer[],w integer,h integer,n integer,p integer,pos integer)
returns boolean language plpgsql immutable set search_path='' as $$
declare r integer:=(pos-1)/w; c integer:=(pos-1)%w; dr integer; dc integer; k integer; step integer; rr integer; cc integer; total integer;
begin
 for k in 1..4 loop
  dr:=(array[0,1,1,1])[k]; dc:=(array[1,0,1,-1])[k]; total:=1;
  for step in 1..n-1 loop
   rr:=r+step*dr;cc:=c+step*dc;
   if rr<0 or rr>=h or cc<0 or cc>=w or b[rr*w+cc+1]<>p then exit;end if;
   total:=total+1;
  end loop;
  for step in 1..n-1 loop
   rr:=r-step*dr;cc:=c-step*dc;
   if rr<0 or rr>=h or cc<0 or cc>=w or b[rr*w+cc+1]<>p then exit;end if;
   total:=total+1;
  end loop;
  if total>=n then return true;end if;
 end loop;return false;
end $$;

create function arcade_social.snapshot(m arcade_social.matches,u uuid)
returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('id',m.id,'game',m.game,'board',m.board,'turn',m.turn,'winner',m.winner,
 'rev',m.rev,'rated',m.rated,'seat',case when m.p1=u then 1 else 2 end,
 'opponent',(select alias from arcade_social.profiles where uid=case when m.p1=u then m.p2 else m.p1 end),
 'delta',case when m.p1=u then m.delta1 else m.delta2 end,'moved',m.moved)
where u in (m.p1,m.p2)
$$;

-- Only the internal command dispatcher calls this, while holding the matchmaking/move lock.
create function arcade_social.finish(mid uuid,result integer)
returns arcade_social.matches language plpgsql set search_path='' as $$
declare m arcade_social.matches; r1 integer; r2 integer; d integer; a numeric; delta_a integer:=0;delta_b integer:=0;
begin
 select * into strict m from arcade_social.matches where id=mid for update;
 if m.winner<>0 then return m;end if;
 if result not in (1,2,3) then raise exception 'Invalid result';end if;
 if m.rated then
  insert into arcade_social.ratings(uid,game) values(m.p1,m.game),(m.p2,m.game) on conflict do nothing;
  select rating into r1 from arcade_social.ratings where uid=m.p1 and game=m.game;
  select rating into r2 from arcade_social.ratings where uid=m.p2 and game=m.game;
  a:=case result when 1 then 1 when 2 then 0 else .5 end;
  d:=round(24*(a-1/(1+power(10::numeric,(r2-r1)/400::numeric))));
  delta_a:=greatest(100,r1+d)-r1;delta_b:=greatest(100,r2-d)-r2;
  update arcade_social.ratings set rating=rating+delta_a,played=played+1,wins=wins+(result=1)::int where uid=m.p1 and game=m.game;
  update arcade_social.ratings set rating=rating+delta_b,played=played+1,wins=wins+(result=2)::int where uid=m.p2 and game=m.game;
 end if;
 update arcade_social.matches set winner=result,delta1=delta_a,delta2=delta_b,moved=now() where id=mid returning * into m;
 return m;
end $$;

create function arcade_social.command(op text,args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); g text:=args->>'game'; prof arcade_social.profiles; opponent uuid; friend_id uuid;
 m arcade_social.matches; inv arcade_social.invites; mid uuid; seat integer; pos integer; col integer; i integer; w integer; h integer; n integer; board_cells integer[]; result integer; cosmetic arcade_social.cosmetics; today date:=(now() at time zone 'UTC')::date;
begin
 if u is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' or not exists(select 1 from auth.users where id=u) then raise exception 'Sign in required' using errcode='42501';end if;
 if args is null or jsonb_typeof(args)<>'object' or octet_length(args::text)>4096 then raise exception 'Invalid request';end if;
 insert into arcade_social.profiles(uid) values(u) on conflict do nothing;
 select * into strict prof from arcade_social.profiles where uid=u;
 if op in ('shop','daily','buy','equip') then
  -- All wallet operations serialize on the account row. Prices and dates come from the database.
  select * into strict prof from arcade_social.profiles where uid=u for update;
  if op='daily' then
   update arcade_social.profiles set coins=coins+50,last_daily=today where uid=u and (last_daily is null or last_daily<today);
  elsif op in ('buy','equip') then
   select * into cosmetic from arcade_social.cosmetics where item=args->>'item';
   if not found then raise exception 'Unknown cosmetic';end if;
   if op='buy' then
    if cosmetic.cost>0 and not exists(select 1 from arcade_social.owned o where o.uid=u and o.item=cosmetic.item) then
     if prof.coins<cosmetic.cost then raise exception 'Not enough Arcade Coins';end if;
     update arcade_social.profiles set coins=coins-cosmetic.cost where uid=u;
     insert into arcade_social.owned values(u,cosmetic.item);
    end if;
   else
    if cosmetic.cost>0 and not exists(select 1 from arcade_social.owned o where o.uid=u and o.item=cosmetic.item) then raise exception 'Cosmetic not owned';end if;
    if cosmetic.kind='theme' then update arcade_social.profiles set theme=cosmetic.item where uid=u;
    else update arcade_social.profiles set avatar=cosmetic.item where uid=u;end if;
   end if;
  end if;
  select * into strict prof from arcade_social.profiles where uid=u;
  return jsonb_build_object('coins',prof.coins,'dailyAvailable',prof.last_daily is null or prof.last_daily<today,
    'theme',prof.theme,'avatar',prof.avatar,'items',(select jsonb_agg(jsonb_build_object('id',c.item,'kind',c.kind,'name',c.label,'price',c.cost,'owned',c.cost=0 or exists(select 1 from arcade_social.owned o where o.uid=u and o.item=c.item)) order by c.kind desc,c.cost,c.item) from arcade_social.cosmetics c));
 elsif op='profile' then
  return jsonb_build_object('alias',prof.alias,'leaderboard',prof.leaderboard,'coins',prof.coins,'theme',prof.theme,'avatar',prof.avatar,'ratings',coalesce((select jsonb_agg(jsonb_build_object('game',game,'rating',rating,'played',played,'wins',wins)) from arcade_social.ratings where uid=u),'[]'::jsonb));
 elsif op='privacy' then
  if jsonb_typeof(args->'enabled') is distinct from 'boolean' then raise exception 'Invalid preference';end if;
  update arcade_social.profiles set leaderboard=(args->>'enabled')::boolean where uid=u;
  return jsonb_build_object('enabled',(args->>'enabled')::boolean);
 elsif op='friend_code' then
  insert into arcade_social.invites(owner) values(u) on conflict(owner) do update set token=gen_random_uuid(),expires=now()+interval '1 hour' returning * into inv;
  return jsonb_build_object('code',inv.token,'expires',inv.expires);
 elsif op='friend_accept' then
  select * into inv from arcade_social.invites where token=(args->>'code')::uuid and expires>now() for update;
  if not found or inv.owner=u then raise exception 'Invalid or expired invite';end if;
  if exists(select 1 from arcade_social.blocks where (owner=u and target=inv.owner) or (owner=inv.owner and target=u)) then raise exception 'Invite unavailable';end if;
  insert into arcade_social.friends(a,b) values(least(u,inv.owner),greatest(u,inv.owner)) on conflict(a,b) do nothing;
  delete from arcade_social.invites where owner=inv.owner;
  return jsonb_build_object('ok',true);
 elsif op='friends' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'alias',p.alias) order by p.alias) from arcade_social.friends f join arcade_social.profiles p on p.uid=case when f.a=u then f.b else f.a end where u in(f.a,f.b)),'[]'::jsonb);
 elsif op in ('friend_remove','friend_block') then
  friend_id:=(args->>'id')::uuid;
  select case when a=u then b else a end into opponent from arcade_social.friends where id=friend_id and u in(a,b);
  if opponent is null then raise exception 'Friend not found';end if;
  if op='friend_block' then insert into arcade_social.blocks values(u,opponent) on conflict do nothing;end if;
  delete from arcade_social.friends where id=friend_id and u in(a,b);
  return jsonb_build_object('ok',true);
 elsif op='leaderboard' then
  if g is null or g not in ('classic','connect') then raise exception 'Invalid game';end if;
  return coalesce((select jsonb_agg(to_jsonb(q)) from (select p.alias,r.rating,r.played,r.wins from arcade_social.ratings r join arcade_social.profiles p on p.uid=r.uid where r.game=g and p.leaderboard and r.played>=3 order by r.rating desc,r.played desc,p.alias limit 20)q),'[]'::jsonb);
 elsif op='history' then
  return coalesce((select jsonb_agg(arcade_social.snapshot(q,u) order by q.created desc) from (select * from arcade_social.matches where u in(p1,p2) and winner<>0 order by created desc limit 20)q),'[]'::jsonb);
 elsif op='block_match' then
  mid:=(args->>'id')::uuid;
  select case when p1=u then p2 else p1 end into opponent from arcade_social.matches where id=mid and u in(p1,p2);
  if opponent is null then raise exception 'Match not found';end if;
  insert into arcade_social.blocks values(u,opponent) on conflict do nothing;
  delete from arcade_social.friends where a=least(u,opponent) and b=greatest(u,opponent);
  return jsonb_build_object('ok',true);
 end if;
 -- Mutating matchmaking operations share a transactional lock, so two requests cannot claim one seat.
 if op is null or op not in ('queue','cancel','status','move','resign') then raise exception 'Unknown command';end if;
 perform pg_advisory_xact_lock(62700451);
 if op='cancel' then delete from arcade_social.queue where uid=u;return jsonb_build_object('ok',true);end if;
 if op in ('status','move','resign') and args ? 'id' then
  mid:=(args->>'id')::uuid;
  select * into m from arcade_social.matches where id=mid and u in(p1,p2) for update;
  if not found then raise exception 'Match not found' using errcode='42501';end if;
 else
  select * into m from arcade_social.matches where u in(p1,p2) and winner=0 order by created desc limit 1 for update;
 end if;
 if m.id is not null and m.winner=0 and m.moved<now()-interval '3 minutes' then
  if m.rev<2 then update arcade_social.matches set rated=false where id=m.id;end if;
  m:=arcade_social.finish(m.id,3-m.turn);
 end if;
 if op='status' then return jsonb_build_object('match',case when m.id is null then null else arcade_social.snapshot(m,u) end);end if;
 if op='queue' then
  if g is null or g not in ('classic','connect') then raise exception 'Invalid game';end if;
  if m.id is not null and m.winner=0 then return jsonb_build_object('match',arcade_social.snapshot(m,u));end if;
  delete from arcade_social.queue where seen<now()-interval '75 seconds';
  insert into arcade_social.queue(uid,game) values(u,g) on conflict(uid) do update set game=excluded.game,seen=now(),joined=case when arcade_social.queue.game=excluded.game then arcade_social.queue.joined else now() end;
  select q.uid into opponent from arcade_social.queue q
   where q.game=g and q.uid<>u and not exists(select 1 from arcade_social.matches x where q.uid in(x.p1,x.p2) and x.winner=0)
   and not exists(select 1 from arcade_social.blocks z where (z.owner=u and z.target=q.uid) or (z.owner=q.uid and z.target=u)) order by q.joined limit 1;
  if opponent is null then return jsonb_build_object('waiting',true);end if;
  insert into arcade_social.matches(game,p1,p2,board,rated) values(g,opponent,u,array_fill(0,array[case g when 'classic' then 9 else 42 end]),
   not exists(select 1 from arcade_social.matches x where x.game=g and x.created>now()-interval '15 minutes' and ((x.p1=u and x.p2=opponent) or (x.p1=opponent and x.p2=u)))) returning * into m;
  delete from arcade_social.queue where uid in(u,opponent);
  return jsonb_build_object('match',arcade_social.snapshot(m,u));
 end if;
 if m.id is null or m.winner<>0 then raise exception 'No active match';end if;
 seat:=case when m.p1=u then 1 else 2 end;
 if op='resign' then
  if m.rev<2 then update arcade_social.matches set rated=false where id=m.id;end if;
  m:=arcade_social.finish(m.id,3-seat);return jsonb_build_object('match',arcade_social.snapshot(m,u));
 end if;
 if m.turn<>seat or jsonb_typeof(args->'rev') is distinct from 'number' or (args->>'rev')::int<>m.rev then raise exception 'Not your current turn';end if;
 if jsonb_typeof(args->'index') is distinct from 'number' or (args->>'index')!~'^[0-9]+$' then raise exception 'Invalid move';end if;
 pos:=(args->>'index')::int;board_cells:=m.board;
 if m.game='classic' then w:=3;h:=3;n:=3;if pos>8 then raise exception 'Invalid square';end if;pos:=pos+1;
 else w:=7;h:=6;n:=4;if pos>6 then raise exception 'Invalid column';end if;col:=pos;pos:=0;
  for i in reverse 5..0 loop if board_cells[i*7+col+1]=0 then pos:=i*7+col+1;exit;end if;end loop;
  if pos=0 then raise exception 'Column full';end if;
 end if;
 if board_cells[pos]<>0 then raise exception 'Square occupied';end if;
 board_cells[pos]:=seat;result:=case when arcade_social.line_win(board_cells,w,h,n,seat,pos) then seat when not(0=any(board_cells)) then 3 else 0 end;
 update arcade_social.matches set board=board_cells,rev=rev+1,turn=3-seat,moved=now() where id=m.id returning * into m;
 if result<>0 then m:=arcade_social.finish(m.id,result);end if;
 return jsonb_build_object('match',arcade_social.snapshot(m,u));
end $$;

-- Expose only the small authenticated RPC wrapper. Private relations remain inaccessible.
revoke all on all functions in schema arcade_social from public,anon,authenticated;
grant usage on schema arcade_social to authenticated;
grant execute on function arcade_social.command(text,jsonb) to authenticated;
create function public.boer_arcade_social(op text,args jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select arcade_social.command(op,args)
$$;
revoke all on function public.boer_arcade_social(text,jsonb) from public,anon,authenticated;
grant execute on function public.boer_arcade_social(text,jsonb) to authenticated;
commit;
