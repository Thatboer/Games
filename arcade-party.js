/* Six-seat room transport. Existing duel links stay on their original namespace. */
(function(){
'use strict';
const group=PartyGames, choices={...A.names,...group.names};
let handshakeTimer=0,joinDenied=false,hostEnded=false;
const pendingPeers=new Set();
let spectator=null;
let spectatorPackets=new WeakMap();
let net=null,model=null,info=null,pauseAt=0,seat=0,secret='',wires=new Map(),guestWire=null,code='',epoch=0,connected=false,botClock=0,tickClock=0,partyRounds=0,partyWins=[],partyDraws=0,guestRetry=0,retryTimer=0,actionSequence=0,drawBotClock=0,lastRound=null,soundedRound=null;
const $p=id=>document.getElementById(id), actor=()=>info?.active.indexOf(seat)+1||0;
const online=()=>connected;
const paused=()=>!!info&&info.phase==='game'&&info.active.some(n=>!info.seats.some(s=>s.seat===n&&s.online));
const canPlay=()=>online()&&!paused()&&actor()>0;
const safeSend=(c,d)=>{
 try{if(c?.open){c.send(d);return true}}catch{}
 return false
};
const storage={get(k){try{return sessionStorage.getItem(k)||''}catch{return ''}},set(k,v){try{sessionStorage.setItem(k,v)}catch{}}};
const poses=new Map(),seenCards=new Map();
const cosmeticStorage={
 get(key,clean,fallback){try{return clean(JSON.parse(localStorage.getItem(key)))||fallback()}catch{return fallback()}},
 set(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
};
const savedAppearance=()=>{
 const base=cosmeticStorage.get('boer.arcade.avatar.v1',PartyLobby.cleanAppearance,PartyLobby.defaultAppearance),item=window.arcadeCosmetic?.('clothing');
 return {...base,...(item==='clothing-bomber'?{shirt:'bomber',shirtColor:'violet'}:item==='clothing-varsity'?{shirt:'varsity',shirtColor:'teal'}:{shirt:['bomber','varsity'].includes(base.shirt)?'classic':base.shirt})}
};
const savedRoomStyle=()=>{
 const base=cosmeticStorage.get('boer.arcade.roomstyle.v1',PartyLobby.cleanRoomStyle,PartyLobby.defaultRoomStyle),item=window.arcadeCosmetic?.('room');
 return {...base,decor:item==='room-aurora'?'aurora':item==='room-gallery'?'gallery':['aurora','gallery'].includes(base.decor)?'none':base.decor}
};
function updateAppearance(value){
 const clean=PartyLobby.cleanAppearance(value);if(!clean||info?.phase!=='lobby'||!online())return false;
 cosmeticStorage.set('boer.arcade.avatar.v1',clean);
 if(role==='host'){if(model.setAppearance(1,clean))publish()}
 else safeSend(guestWire,{type:'appearance',appearance:clean});return true
}
function updateRoomStyle(value){
 const clean=PartyLobby.cleanRoomStyle(value);if(role!=='host'||!model||!clean||!model.setRoomStyle(1,clean))return false;
 cosmeticStorage.set('boer.arcade.roomstyle.v1',clean);
 // If a new furnishing overlaps a standing player, move them to a valid spot before broadcasting.
 for(const member of info.seats.filter(s=>s.online&&!s.bot)){
  const p=poseOf(member.seat);if(PartyLobby.cleanPose(p,clean))continue;
  const next=PartyLobby.doorDestination(member.seat,p,clean,occupied(member.seat))||{...lobbyPose(member.seat),outfit:p.outfit};poses.set(member.seat,next)
 }
 publish();return true
}
const lobbyPose=PartyLobby.spawnPose;
const styleNow=()=>PartyLobby.cleanRoomStyle(info?.roomStyle)||PartyLobby.defaultRoomStyle();
const poseValid=p=>!!PartyLobby.cleanPose(p,styleNow());
const memberCanWalk=n=>info?.phase==='lobby'&&info.seats.some(s=>s.seat===n&&s.online&&!s.bot&&(n===1||!s.ready));
const poseOf=n=>poses.get(n)||lobbyPose(n);
const occupied=n=>info.seats.filter(s=>s.seat!==n&&s.online&&!s.bot&&(s.seat===1||!s.ready)).map(s=>poseOf(s.seat));
function sendPose(n,p){
 const pose=usePose(n,p);
 for(const [,wire] of wires)safeSend(wire,{type:'pose',seat:n,pose});
}
function acceptWalk(n,p){
 if(!memberCanWalk(n)||!PartyLobby.moveAllowed(poseOf(n),p,styleNow(),occupied(n)))return false;
 sendPose(n,p);return true
}
function acceptDoor(n){
 if(!memberCanWalk(n))return false;
 const p=PartyLobby.doorDestination(n,poseOf(n),styleNow(),occupied(n));if(!p)return false;
 sendPose(n,p);return true
}
function travelLobby(){
 if(!online()||!memberCanWalk(seat))return;
 if(role==='host')acceptDoor(seat);else safeSend(guestWire,{type:'door'})
}
function usePose(n,p){
 const clean={x:p.x,z:p.z,heading:p.heading,outfit:p.outfit||'seat'};
 poses.set(n,clean);
 window.arcade3D?.lobbyMotion();
 return clean
}
function moveLobby(p){
 if(!online()||!memberCanWalk(seat)||!PartyLobby.moveAllowed(poseOf(seat),p,styleNow(),occupied(seat)))return;
 if(role==='host')acceptWalk(seat,p);
 else safeSend(guestWire,{type:'pose',pose:p})
}
function toggleTableSeat(){
 if(role!=='guest'||!connected||info?.phase!=='lobby')return;
 const member=info.seats.find(s=>s.seat===seat);
 if(member)safeSend(guestWire,{type:'ready',value:!member.ready})
}
const roomKey=()=> 'boer.party.resume.'+code;
const capacity=id=>id==='uno'?6:group.has(id)?group.limit(id):2;
const required=id=>group.has(id)?group.min(id):2;
function updateRetryButton(){
 const button=$p('partyRetry');
 if(!button)return;
 const waiting=retryTimer||(!handshakeTimer&&(guestRetry>=4||net?.destroyed));
 button.hidden=!(partyMode&&role==='guest'&&code&&!connected&&!joinDenied&&waiting)
}
function setMessage(t){msg(t);updateRetryButton()}
function retryConnection(){
 if(!partyMode||role!=='guest'||connected||joinDenied||!code)return;
 clearTimeout(retryTimer);retryTimer=0;
 clearTimeout(handshakeTimer);handshakeTimer=0;
 guestRetry=0;
 if(!net||net.destroyed){launch(false,code);return}
 const previous=guestWire;guestWire=null;
 if(previous)try{previous.close()}catch{}
 setMessage('Reconnecting to the host…');
 joinHost(epoch)
}
function close(){
 if(role==='host'&&model)for(const wire of wires.values())safeSend(wire,{type:'room-ended'});
 pendingPeers.clear();hostEnded=false;window.arcadeClearPartyInvite?.();pauseAt=0;spectator=null;spectatorPackets=new WeakMap();clearTimeout(handshakeTimer);handshakeTimer=0;joinDenied=false;clearTimeout(retryTimer);retryTimer=0;epoch++;const old=net;net=null;wires.clear();poses.clear();guestWire=null;model=null;info=null;seat=0;secret='';connected=false;guestRetry=0;code='';lastRound=null;soundedRound=null;
 if(old)try{old.destroy()}catch{}
 const exit=$p('partyExit');if(exit)exit.hidden=true;
 updateRetryButton();
 const back=$p('back');if(back){back.textContent='All games';back.disabled=false}
 delete $p('game').dataset.partyStage;
}
function launch(asHost,roomCode,attempt=0){
 home();partyMode=true;role=asHost?'host':'guest';code=roomCode;room=code;seat=asHost?1:0;session=[0,0,0];partyWins=[];partyRounds=partyDraws=0;connected=false;guestRetry=0;lastRound=null;
 panel(true);setMessage('Connecting to party…');render();
 if(!window.Peer){setMessage('Online signaling unavailable. Local games still work.');return}
 const ticket=epoch;
 handshakeTimer=setTimeout(()=>{if(ticket!==epoch||connected)return;handshakeTimer=0;try{net?.destroy()}catch{}setMessage('Connection timed out. Check your network and retry.')},15000);
 try{
  net=asHost?new Peer('thatboer-party-v1-'+code.toLowerCase()):new Peer();
  if(asHost){model=PartyLobby.create();model.setAppearance(1,savedAppearance());model.setRoomStyle(1,savedRoomStyle());info=model.snapshot()}
  net.on('open',()=>{if(ticket!==epoch)return;if(asHost){clearTimeout(handshakeTimer);handshakeTimer=0;connected=true;publish();setMessage('Party created. Invite up to five friends.')}else if(!guestWire&&!joinDenied)joinHost(ticket)});
  net.on('connection',c=>{if(ticket!==epoch||!asHost){c.close();return}bindHost(c,ticket)});
  net.on('disconnected',()=>{if(ticket===epoch&&!net.destroyed)try{net.reconnect()}catch{}});
  net.on('error',e=>{if(ticket!==epoch)return;if(asHost&&e.type==='unavailable-id'&&attempt<4){launch(true,generateRoomCode(6),attempt+1);return}setMessage(e.type==='peer-unavailable'?'Party not found, or host disconnected.':'Party connection interrupted.');if(!asHost&&!connected&&!joinDenied&&e.type==='peer-unavailable'){if(guestWire){const old=guestWire;guestWire=null;try{old.close()}catch{}}clearTimeout(handshakeTimer);handshakeTimer=0;retry(ticket)}});
 }catch{setMessage('Could not open party connection.')}
}
function joinHost(ticket){
 actionSequence=0;
 if(ticket!==epoch||!net||net.destroyed||guestWire||joinDenied)return;
 let c;try{c=net.connect('thatboer-party-v1-'+code.toLowerCase(),{reliable:true})}catch{setMessage('Could not connect to host. Check the room code and network.');retry(ticket);return}guestWire=c;
 clearTimeout(handshakeTimer);handshakeTimer=setTimeout(()=>{if(ticket===epoch&&guestWire===c&&!connected)lost()},12000);updateRetryButton();
 c.on('open',()=>{if(ticket!==epoch||guestWire!==c)return;safeSend(c,{type:'join',secret:storage.get(roomKey()),name:''})});
 c.on('data',d=>{
  if(ticket!==epoch||guestWire!==c||!boundedMessage(d,700000))return;
  if(d.type==='room-ended'&&connected){hostEnded=true;joinDenied=true;connected=false;clearTimeout(handshakeTimer);handshakeTimer=0;clearTimeout(retryTimer);retryTimer=0;storage.set(roomKey(),'');setMessage('The host closed the party. Leave to start or join another room.');render();return}
  if(d.type==='denied'){clearTimeout(handshakeTimer);handshakeTimer=0;joinDenied=true;connected=false;setMessage('Party is locked, full, already playing, or your seat is in use. Leave and try again.');guestRetry=4;return}
  if(d.type==='welcome'&&!connected&&!joinDenied&&Number.isInteger(d.seat)&&d.seat>=2&&d.seat<=6&&typeof d.secret==='string'&&/^[0-9a-f]{48}$/.test(d.secret)){clearTimeout(handshakeTimer);handshakeTimer=0;seat=d.seat;secret=d.secret;storage.set(roomKey(),secret);connected=true;guestRetry=0;setMessage('Connected to party');safeSend(c,{type:'appearance',appearance:savedAppearance()})}
  if(d.type==='snapshot'&&connected&&PartyLobby.validSnapshot(d.info,Object.keys(choices))){
   const nextActor=d.info.active.indexOf(seat)+1;
   const validCounts=Array.isArray(d.session)&&d.session.length===3&&d.session.every(n=>Number.isSafeInteger(n)&&n>=0)&&Array.isArray(d.wins)&&d.wins.length<=6&&d.wins.every(n=>n===null||Number.isSafeInteger(n)&&n>=0)&&Number.isSafeInteger(d.rounds)&&d.rounds>=0&&Number.isSafeInteger(d.draws)&&d.draws>=0;
   if(!validCounts||!d.info.seats.some(s=>s.seat===seat))return;
   if(d.info.phase==='game'&&nextActor>0){
    if(!d.s||d.s.id!==d.info.game||!(group.has(d.s.id)?group.validView(d.s,nextActor):A.validPlayerView(d.s,nextActor,d.info.active.length)))return;
    if(d.s.id==='uno'&&(d.s.players!==d.info.active.length||d.s.hands.some((h,i)=>i===nextActor-1?!Array.isArray(h):h!==null)))return;
    if(d.s.id==='battleship'&&!d.s.winner&&(d.s.fleets[2-nextActor]!==null||d.s.placements[2-nextActor]!==null))return;
    if(d.s.id==='draw'&&!d.s.winner&&nextActor!==d.s.drawer&&d.s.word!==null)return;
    if(group.has(d.s.id)&&d.s.players!==d.info.active.length)return;
   }else if(d.s!==null)return;
   const prev=shown;if(d.s&&prev?.round===d.s.round&&d.s.rev<prev.rev)return;info=d.info;
   spectator=info.phase==='game'&&nextActor===0
    ? PartyLobby.cleanSpectatorSummary(d.spectator,info.game,info.active) : null;
   if(d.poses&&typeof d.poses==='object')for(const n of info.seats.map(s=>s.seat)){
    if(poseValid(d.poses[n]))usePose(n,d.poses[n])
   }
partyWins=Array.isArray(d.wins)?d.wins:[];partyRounds=d.rounds||0;partyDraws=d.draws||0;
   if(d.s&&choices[d.s.id]&&(!prev||prev.round!==d.s.round||d.s.rev>=prev.rev)){
    if(prev?.round!==d.s.round){unoPage=0;unoPick=null;selected=-1}
    if(d.s.id==='uno'&&d.s.drawn!==null&&prev?.drawn!==d.s.drawn&&d.s.hands[actor()-1])unoPage=Math.floor((d.s.hands[actor()-1].length-1)/6);
    shown=d.s;id=shown.id;session=Array.isArray(d.session)?d.session:[0,0,0]
   }else if(!d.s){shown=null;state=null}
   render();
  }
  if(d.type==='pose'&&connected&&info?.phase==='lobby'&&info.seats.some(s=>s.seat===d.seat)&&poseValid(d.pose))usePose(d.seat,d.pose);
  if(d.type==='rejected'){setMessage('Move unavailable. The current round has been synchronized.')}
 });
 const lost=()=>{if(ticket!==epoch||guestWire!==c)return;clearTimeout(handshakeTimer);handshakeTimer=0;guestWire=null;try{c.close()}catch{}connected=false;if(joinDenied)return;setMessage(guestRetry>=4?'Could not reconnect automatically. Retry or leave the party.':'Disconnected. Reconnecting…');render();retry(ticket)};
 c.on('close',lost);c.on('error',lost)
}
function retry(ticket){
 if(ticket!==epoch||role!=='guest'||guestRetry>=4||joinDenied||retryTimer)return;
 guestRetry++;
 retryTimer=setTimeout(()=>{
  retryTimer=0;
  if(ticket===epoch&&!connected)joinHost(ticket)
 },Math.min(4000,guestRetry*900));
 updateRetryButton();
}
function bindHost(c,ticket){
 if(pendingPeers.size>=12){const reject=()=>{try{c.close()}catch{}};if(c.open)reject();else c.on('open',reject);return}
 pendingPeers.add(c);
 let assigned=0,lastSequence=0,lastPoseAt=0,lastDoorAt=0,windowStart=Date.now(),messages=0;
 const expire=setTimeout(()=>{pendingPeers.delete(c);if(!assigned&&ticket===epoch)try{c.close()}catch{}},10000);
 c.on('data',d=>{
  if(ticket!==epoch||!model||!boundedMessage(d,4096))return;
  if(Date.now()-windowStart>=1000){windowStart=Date.now();messages=0}if(++messages>120)return;
  if(!assigned){
   if(d.type!=='join'||typeof d.secret!=='string'||(d.secret!==''&&!/^[0-9a-f]{48}$/.test(d.secret)))return;
   const result=model.join(d.secret,d.name);if(!result){safeSend(c,{type:'denied'});setTimeout(()=>c.close(),100);return}
   assigned=result.seat;pendingPeers.delete(c);clearTimeout(expire);wires.set(assigned,c);safeSend(c,{type:'welcome',seat:assigned,secret:result.secret});publish();return
  }
  if(wires.get(assigned)!==c)return;
  if((d.type==='pose'||d.type==='door')&&info.phase==='lobby'){
   const now=Date.now(),door=d.type==='door';
   // Door and movement controls are separate. Turning immediately before using a door is valid.
   if(door){if(now-lastDoorAt<50)return;lastDoorAt=now}
   else{if(now-lastPoseAt<50)return;lastPoseAt=now}
   const ok=door?acceptDoor(assigned):acceptWalk(assigned,d.pose);
   if(!ok)safeSend(c,{type:'pose',seat:assigned,pose:poseOf(assigned)});
   return
  }
  if(d.type==='appearance'){if(model.setAppearance(assigned,d.appearance))publish();return}
  if(d.type==='ready'){if(model.setReady(assigned,d.value))publish();return}
  if(d.type==='name'){if(model.rename(assigned,d.name))publish();return}
  if(d.type==='action'&&d.m&&typeof d.m==='object'&&!Array.isArray(d.m)&&state&&model.actor(assigned)>0&&!model.paused()&&d.round===state.round&&d.id===state.id){
   if(!Number.isSafeInteger(d.sequence)||d.sequence<=lastSequence||!Number.isSafeInteger(d.rev)||d.rev<0||d.rev>state.rev)return;
   lastSequence=d.sequence;
   const continuous=['pong','snake','reaction','draw','groupPong','groupSnake','groupReaction','groupDraw','quiz','rps'].includes(state.id)||(state.id==='battleship'&&state.phase==='placement');
   if((continuous||d.rev===state.rev)&&apply(state,model.actor(assigned),d.m)){selected=-1;sync()}else{safeSend(c,{type:'rejected'});sendSeat(assigned,c)}
  }
  if(d.type==='rematch'&&state?.winner&&model.actor(assigned)>0&&d.round===state.round&&!model.paused())restart()
 });
 const lost=()=>{pendingPeers.delete(c);clearTimeout(expire);if(ticket!==epoch||!assigned||wires.get(assigned)!==c)return;wires.delete(assigned);model.disconnect(assigned);publish();setMessage('A player disconnected. Active rounds pause until they reconnect, or the host returns to the lobby.')};
 c.on('close',lost);c.on('error',lost)
}
function snapshot(){info=model.snapshot();for(const n of poses.keys())if(!info.seats.some(s=>s.seat===n))poses.delete(n);return info}
function sendSeat(n,c){
 const player=model.actor(n),playing=info.phase==='game'&&state;
 const game=playing&&player>0?view(state,player):null;
 const summary=playing&&player===0?PartyLobby.spectatorSummary(state,info.active,drawn(state)):undefined;
 // Position-only game ticks do not change the read-only spectator panel.
 const signature=summary?JSON.stringify([state.round,summary]):null;
 if(signature!==null&&spectatorPackets.get(c)===signature)return;
 const sent=safeSend(c,{type:'snapshot',info,s:game,spectator:summary,poses:info.phase==='lobby'?Object.fromEntries(poses):undefined,
  session,wins:partyWins,rounds:partyRounds,draws:partyDraws});
 if(sent&&signature!==null)spectatorPackets.set(c,signature);
 else spectatorPackets.delete(c)
}
function publish(){if(!model)return;spectatorPackets=new WeakMap();snapshot();if(model.paused()){if(!pauseAt)pauseAt=Date.now()}else if(pauseAt){const elapsed=Date.now()-pauseAt;pauseAt=0;if(state&&!state.winner){for(const key of ['goAt','started','deadline','revealUntil'])if(Number.isFinite(state[key])&&state[key]>0)state[key]+=elapsed}}if(info.phase==='lobby'){shown=null;state=null;render();for(const [n,c] of wires)sendSeat(n,c)}else sync()}
function view(s,p){return group.has(s.id)?group.view(s,p):A.view(s,p)}
function apply(s,p,m){return group.has(s.id)?group.apply(s,p,m):A.apply(s,p,m)}
function drawn(s){return s.id==='uno'?s.drawGame||s.winner===-1||(s.players===2&&s.winner===3):group.has(s.id)?s.drawGame||s.winner===-1:s.winner===3}
function sync(broadcast=true){
 if(!state||!model)return;snapshot();
 if(state.id==='memory'){const visible=group.view(state,1);for(const i of visible.open)seenCards.set(i,visible.cards[i])}
 if(state.winner&&lastRound!==state.round){
  lastRound=state.round;partyRounds++;
  if(drawn(state)){partyDraws++;session[2]++}else{
   const winners=state.winners?.length?state.winners:[state.winner];for(const p of winners){const n=info.active[p-1];partyWins[n-1]=(partyWins[n-1]||0)+1}session[state.winner===1?0:1]++;
  }
 }
 shown=view(state,1);id=state.id;render();
 if(broadcast)for(const [n,c] of wires)sendSeat(n,c)
}
function select(k){if(!model||!model.select(k,Object.keys(choices)))return;publish()}
function start(){
 if(!model||!connected){setMessage('Wait until the party is connected.');return}
 const k=model.snapshot().game,present=model.snapshot().seats.filter(s=>s.online).sort((a,b)=>a.seat-b.seat);
 if(present.length<required(k)){setMessage('This game needs '+required(k)+' connected seats. Add computers or invite friends.');return}
 const active=model.start(capacity(k));if(!active){setMessage('At least two players must be connected and everyone must be ready.');return}
 lastRound=null;snapshot();startRound(k)
}
function startRound(k,starter){
 if(!model||info.phase!=='game')return;
 if(k==='groupDraw'&&model.isBot(info.active[0])){setMessage('Drawing requires a human host.');backToLobby();return}
 lastRound=null;pauseAt=0;seenCards.clear();window.partyInk=null;window.partyGuessDraft='';drawBotClock=botClock=tickClock=performance.now();unoPage=0;unoPick=null;selected=-1;session=[0,0,0];
 if(group.has(k)){state=group.fresh(k,info.active.length,Date.now(),Math.random,starter);state.round=crypto.randomUUID();id=k;sync()}
 else{newGame(k,starter??null);if(k==='battleship'){for(let p=1;p<=2;p++)if(model.isBot(info.active[p-1]))A.apply(state,p,{type:'ready'});sync()}}
 setMessage('Party round · '+info.active.length+' active players')
}
function restart(){if(role==='host'&&model&&state?.winner&&!model.paused())startRound(info.game,state.drawGame?undefined:state.winner)}
function backToLobby(){if(role!=='host'||!model)return;model.back();state=shown=null;publish();setMessage('Choose a game and ready up.')}
function rematch(){if(role==='host')restart();else if(connected&&shown?.winner)safeSend(guestWire,{type:'rematch',round:shown.round})}
function action(m,p){
 if(!canPlay()||!shown||shown.winner)return;
 const a=actor();if(p!==undefined&&p!==a)return;
 if(role==='guest'){safeSend(guestWire,{type:'action',id:shown.id,round:shown.round,rev:shown.rev,sequence:++actionSequence,m});return}
 const before=state.turn;if(apply(state,a,m)){selected=-1;unoPick=null;if(state.id==='uno'){if(m.type==='draw'&&state.drawn!==null)unoPage=Math.floor((state.hands[a-1].length-1)/6);if(state.turn!==before)unoPage=0}sync()}
}
function tick(){
 if(role!=='host'||!state||!model||model.paused()||state.winner)return;
 const selectedLevel=$p('homeDifficulty').value,level=selectedLevel==='expert'?'hard':selectedLevel;
 const now=performance.now(),delay=['snake','groupSnake'].includes(state.id)?180:['pong','groupPong'].includes(state.id)?30:100;
 if(now-tickClock<delay)return;tickClock=now;let dirty=false;
 for(let p=1;p<=info.active.length;p++){
  if(!model.isBot(info.active[p-1]))continue;let m=null;
  if(group.has(state.id)){
   if(state.id==='groupDraw'&&p!==state.drawer&&now-drawBotClock>=1800&&state.strokes.length>=3&&state.guesses[p-1]<8){
    drawBotClock=now;m={type:'guess',text:Bots.guessDrawing(state.strokes,level,state.guesses[p-1])}
   }else if(['groupSnake','groupPong','groupReaction'].includes(state.id)||now-botClock>=400)m=group.bot(view(state,p),p,Date.now(),level,seenCards)
  }
  else if(state.id==='pong'&&state.running)m=Bots.pong(state,level,now);
  else if(state.id==='snake'&&state.running)m=Bots.snake(state,level);
  else if(state.id==='reaction'&&state.phase==='go'&&Date.now()-state.started>({easy:620,medium:390,hard:240}[level]||390))m={type:'hit'};
  else if(state.id==='draw'&&p!==state.drawer&&now-drawBotClock>=1200){
   drawBotClock=now;
   m={type:'guess',text:Bots.guessDrawing(state.strokes,level,state.guesses)}
  }
  else if(state.id==='battleship'&&state.phase==='placement'&&!state.ready[p-1])m={type:'ready'};
  else if(state.turn===p&&now-botClock>=400)m=Bots.turn(view(state,p),level);
  if(m)dirty=apply(state,p,m)||dirty
 }
 if(now-botClock>=400)botClock=now;
 const changed=group.has(state.id)?group.tick(state):A.tick(state);
 if(changed||dirty)sync()
}
function uiText(t,cls){const e=document.createElement('p');e.textContent=t;if(cls)e.className=cls;return e}
// Live vector previews work without WebGL, including in the 2D room menu.
function avatarPreview(v){
 const c={seat:'#b463ff',violet:'#8f00ff',teal:'#28afa5',navy:'#2a3b68',ivory:'#e6e2d8'}[v.shirtColor],pants={charcoal:'#34313e',denim:'#345676',sand:'#9e8664'}[v.trousers],shoe={black:'#171921',white:'#e5e5ec',violet:'#8f00ff'}[v.shoes];
 const hair=v.hair==='crest'?'<path d="M52 30V19H60V15H68V30Z" fill="#40364f"/>':v.hair==='swept'?'<path d="M42 31Q47 10 75 20L77 33Z" fill="#40364f"/>':'';
 const hat=v.hat==='cap'?'<path d="M40 26Q44 12 60 12Q76 12 79 26L88 29H40Z" fill="#57506e"/>':v.hat==='beanie'?'<path d="M40 28Q40 8 60 8Q80 8 80 28Z" fill="#57506e"/><path d="M40 26H80V32H40Z" fill="#c7bbdf"/>':'';
 const shirt=v.shirt==='bomber'||v.shirt==='varsity'?'<path d="M60 54V95M42 69H50M70 69H78M42 91H78" stroke="#ead9ff" stroke-width="3"/>':v.shirt==='jacket'?'<path d="M60 58V96M68 66H75" stroke="#c7bbdf" stroke-width="2"/>':v.shirt==='hoodie'?'<path d="M47 57Q60 70 73 57M51 83H69V91H51Z" stroke="#c7bbdf" fill="none" stroke-width="2"/>':'';
 const accessory=v.accessory==='headphones'?'<path d="M38 38Q38 14 60 14Q82 14 82 38" stroke="#c7bbdf" stroke-width="3" fill="none"/><rect x="35" y="33" width="8" height="17" rx="3" fill="#171123"/><rect x="77" y="33" width="8" height="17" rx="3" fill="#171123"/>':v.accessory==='backpack'?'<path d="M48 57L43 90M72 57L77 90" stroke="#171123" stroke-width="5"/>':'';
 return '<svg viewBox="0 0 120 144" role="img" aria-label="Avatar appearance preview"><rect width="120" height="144" rx="12" fill="#171421"/><ellipse cx="60" cy="133" rx="35" ry="7" fill="#0d0c13"/><rect x="45" y="91" width="13" height="34" rx="4" fill="'+pants+'"/><rect x="62" y="91" width="13" height="34" rx="4" fill="'+pants+'"/><rect x="42" y="120" width="17" height="10" rx="4" fill="'+shoe+'"/><rect x="61" y="120" width="17" height="10" rx="4" fill="'+shoe+'"/><rect x="30" y="56" width="13" height="39" rx="6" fill="'+c+'"/><rect x="77" y="56" width="13" height="39" rx="6" fill="'+c+'"/><rect x="41" y="53" width="38" height="46" rx="12" fill="'+c+'"/>'+shirt+'<circle cx="60" cy="36" r="19" fill="#aeb7cf"/><rect x="45" y="32" width="30" height="10" rx="4" fill="#171123"/>'+hair+hat+accessory+'</svg>'
}
function roomPreview(v){
 const walls={violet:'#332148',onyx:'#20232b',midnight:'#1a2947'}[v.walls],floor={slate:'#28283b',walnut:'#5a4036',grid:'#202332'}[v.floor],light={violet:'#c18bff',warm:'#ffc798',cool:'#c3deff'}[v.lighting],table={theme:'#403174',onyx:'#242334',brass:'#865839',walnut:'#634331'}[v.table],x=({center:60,left:27,right:93})[v.furniture];
 const decor=v.decor==='aurora'?'<path d="M15 18H105M22 24H98M30 30H90" stroke="#7edbe9" stroke-width="2"/>':v.decor==='gallery'?'<path d="M16 14H35V32H16ZM43 14H62V32H43ZM70 14H89V32H70Z" fill="'+light+'" opacity=".65"/>':v.decor==='neon'?'<path d="M15 18H105" stroke="'+light+'" stroke-width="4"/>':v.decor==='panels'?'<path d="M16 14H35V32H16ZM85 14H104V32H85Z" fill="'+light+'" opacity=".65"/>':'';
 const lounge=v.lounge==='sofa'?'<rect x="'+(x-15)+'" y="42" width="30" height="12" rx="3" fill="#625079"/><rect x="'+(x-15)+'" y="39" width="30" height="5" rx="2" fill="#84729b"/>':v.lounge==='plants'?'<circle cx="'+(x-9)+'" cy="48" r="6" fill="#477e64"/><circle cx="'+(x+9)+'" cy="48" r="6" fill="#477e64"/>':'';
 return '<svg viewBox="0 0 120 110" role="img" aria-label="Room style preview"><rect width="120" height="110" rx="9" fill="#14111d"/><rect x="8" y="8" width="104" height="36" fill="'+walls+'"/><path d="M8 44H112L119 101H1Z" fill="'+floor+'"/>'+decor+lounge+'<ellipse cx="60" cy="81" rx="23" ry="13" fill="'+table+'" stroke="'+light+'" stroke-width="2"/><path d="M5 100H115" stroke="'+light+'" stroke-width="2" opacity=".6"/></svg>'
}
function cosmeticPanel(title,schema,value,save,label){
 const avatar=title==='Avatar wardrobe',clean=avatar?PartyLobby.cleanAppearance:PartyLobby.cleanRoomStyle;
 const slotsKey=avatar?'boer.arcade.avatar.slots.v1':'boer.arcade.roomstyle.slots.v1';
 const panel=document.createElement('details');panel.className='party-customize';
 const summary=document.createElement('summary');summary.textContent=title;panel.append(summary);
 const preview=document.createElement('div');preview.className='cosmetic-preview';panel.append(preview);
 const fields=document.createElement('div');fields.className='party-customize-fields';const inputs={};
 const name=k=>({shirtColor:'Shirt color',trousers:'Trousers',lounge:'Lounge furniture',furniture:'Furniture placement',decor:'Wall decoration'}[k]||k[0].toUpperCase()+k.slice(1));
 const read=()=>Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value]));
 const refresh=()=>{const v=clean(read());if(!v)return;preview.innerHTML=avatar?avatarPreview(v):roomPreview(v);preview.dataset.preview=JSON.stringify(v)};
 const load=v=>{for(const [k,select] of Object.entries(inputs))select.value=v[k];refresh()};
 for(const [k,values] of Object.entries(schema)){
  const field=document.createElement('label');field.textContent=name(k);
  const select=document.createElement('select');select.setAttribute('aria-label',title+' '+name(k));
  for(const v of values){const item=({bomber:'clothing-bomber',varsity:'clothing-varsity',aurora:'room-aurora',gallery:'room-gallery'})[v];if(item&&!window.arcadeCosmeticOwned?.(item)&&v!==value[k])continue;const o=document.createElement('option');o.value=v;o.textContent=v[0].toUpperCase()+v.slice(1);select.append(o)}
  select.value=value[k];select.onchange=refresh;inputs[k]=select;field.append(select);fields.append(field)
 }
 panel.append(fields);
 if(!avatar){
  const presets=document.createElement('select');presets.setAttribute('aria-label','Room preset');
  for(const [key,name] of [['','Choose preset'],['violet','Electric Violet'],['onyx','Onyx Grid'],['vintage','Vintage Lounge']]){const opt=document.createElement('option');opt.value=key;opt.textContent=name;presets.append(opt)}
  presets.onchange=()=>{if(PartyLobby.ROOM_PRESETS[presets.value])load(PartyLobby.ROOM_PRESETS[presets.value])};panel.append(presets)
 }
 const slots=cosmeticStorage.get(slotsKey,v=>PartyLobby.cleanSlots(v,clean),()=>[null,null,null]);
 const slot=document.createElement('select');slot.setAttribute('aria-label',title+' saved slot');
 const status=uiText('','cosmetic-slot-status');status.setAttribute('role','status');
 function slotLabels(){const chosen=slot.value||'0';slot.replaceChildren();for(let i=0;i<3;i++){const opt=document.createElement('option');opt.value=String(i);opt.textContent='Slot '+(i+1)+(slots[i]?' · saved':' · empty');slot.append(opt)}slot.value=chosen}
 slotLabels();
 const slotRow=document.createElement('div');slotRow.className='cosmetic-slot-row';
 slotRow.append(slot,button('Save slot',()=>{slots[Number(slot.value)]=clean(read());cosmeticStorage.set(slotsKey,slots);slotLabels();status.textContent='Saved to slot '+(Number(slot.value)+1)}),button('Load slot',()=>{const v=slots[Number(slot.value)];if(v){load(v);status.textContent='Loaded slot '+(Number(slot.value)+1)}else status.textContent='This slot is empty'}));
 panel.append(slotRow,status,button(label,()=>save(read()),'btn primary'));refresh();
 return panel
}
function spectatorPanel(){
 const panel=document.createElement('section');
 panel.className='spectator-panel';
 panel.setAttribute('aria-label','Live match');
 const players=info.active.map(n=>info.seats.find(member=>member.seat===n));
 const playerName=n=>players.find(member=>member?.seat===n)?.name||'Seat '+n;
 panel.append(uiText(players.map(member=>member.name).join('  ·  '),'spectator-players'));
 const line=paused()?'Waiting for a player to reconnect':spectator?.draw?'Round drawn':
  spectator?.winners.length?spectator.winners.map(playerName).join(' and ')+' won':
  spectator?.turn?playerName(spectator.turn)+' to play':'Round in progress';
 panel.append(uiText(line,'spectator-status'));
 if(spectator?.board){
  const classic=info.game==='classic', columns=classic?3:7;
  const board=document.createElement('div');
  board.className='spectator-board';
  board.dataset.columns=String(columns);
  board.setAttribute('role','img');
  board.setAttribute('aria-label',Array.from({length:spectator.board.length/columns},(_,row)=>
   'Row '+(row+1)+': '+spectator.board.slice(row*columns,(row+1)*columns)
    .map(cell=>cell?classic?(cell===1?'X':'O'):playerName(info.active[cell-1]):'empty').join(', ')
  ).join('. '));
  for(const value of spectator.board){
   const square=uiText(classic?['','X','O'][value]:'','spectator-cell');
   square.dataset.player=String(value);
   square.setAttribute('aria-hidden','true');
   board.append(square)
  }
  panel.append(board)
 }
 return panel
}
function renderLobby(root){
 root.replaceChildren();root.dataset.game='party-lobby';root.className='surface';
 const box=document.createElement('div');box.className='party-lobby';
 box.append(uiText(info?.phase==='game'?'Spectating · '+choices[info.game]:'Party lobby','party-title'));
 if(!info){box.append(uiText('Waiting for the host…'));root.append(box);return}
 const roster=document.createElement('div');roster.className='party-roster';
 for(const s of info.seats){const row=document.createElement('div');row.className='party-person';const avatar=document.createElement('span');avatar.className='party-avatar';avatar.textContent=s.bot?'CPU':String(s.seat);const name=document.createElement('span');name.className='party-name';name.textContent=s.name+(s.seat===seat?' (you)':'');const status=document.createElement('span');status.className='party-ready';status.textContent=!s.online?'Offline':s.bot?'Computer':s.ready?'Ready':'Not ready';if(s.ready&&s.online)status.dataset.ready='true';row.append(avatar,name,status);if(role==='host'&&info.phase==='lobby'&&s.seat!==1){const kick=button('Remove',()=>{const c=wires.get(s.seat);wires.delete(s.seat);model.remove(s.seat);if(c)c.close();publish()},'btn');row.append(kick)}roster.append(row)}
 if(info.phase==='game')box.append(spectatorPanel());
 box.append(roster);
 if(info.phase==='lobby'){
  const name=document.createElement('input');name.maxLength=20;name.placeholder='Display name';name.value=info.seats.find(s=>s.seat===seat)?.name||'';const row=document.createElement('div');row.className='party-row';row.append(name,button('Save name',()=>{if(role==='host'){model.rename(seat,name.value);publish()}else safeSend(guestWire,{type:'name',name:name.value})}));box.append(row);
  if(role==='host'){
   const selectEl=document.createElement('select');selectEl.setAttribute('aria-label','Party game');for(const [k,v] of Object.entries(choices)){const o=document.createElement('option');o.value=k;o.textContent=v+' · '+(required(k)===capacity(k)?capacity(k):required(k)+'–'+capacity(k))+' players';selectEl.append(o)}selectEl.value=info.game;selectEl.onchange=()=>select(selectEl.value);box.append(selectEl);
   const actions=document.createElement('div');actions.className='party-row';const add=button('Add computer',()=>{model.bot();publish()});add.disabled=info.seats.length>=6;const begin=button('Start game',start,'btn primary');begin.disabled=!connected;actions.append(add,begin,button(info.locked?'Unlock room':'Lock room',()=>{if(model.setLocked(1,!info.locked))publish()}));if(window.arcadeInviteFriends)actions.append(button('Invite friends',()=>{if(!window.arcadeInviteFriends(code))invite()}));box.append(actions)
  }else{box.append(uiText('Selected: '+choices[info.game]));const s=info.seats.find(s=>s.seat===seat);box.append(button(s?.ready?'Not ready':'Ready up',toggleTableSeat,'btn primary'))}
  box.append(cosmeticPanel('Avatar wardrobe',PartyLobby.APPEARANCE,savedAppearance(),updateAppearance,'Save outfit'));
  const style=PartyLobby.cleanRoomStyle(info.roomStyle)||PartyLobby.defaultRoomStyle();
  if(role==='host')box.append(cosmeticPanel('Private room style',PartyLobby.ROOM_STYLE,style,updateRoomStyle,'Save room style'));
  else box.append(uiText('Room style: '+style.walls+' walls · '+style.floor+' floor · '+style.lighting+' lighting','party-room-style'));
  box.append(uiText((info.locked?'Room locked to new guests':'Invite-only')+' · '+info.seats.length+'/6 seats · Additional seats spectate two-player games.'))
 }else{box.append(uiText('Room wins: '+info.seats.map(s=>s.name+' '+(partyWins[s.seat-1]||0)).join(' · ')))}
 root.append(box)
}
const hue=['#b778ff','#55e0df','#ffbf58','#f26c88','#72df9b','#8aa7ff'];
function groupPoint(e,c){const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height].map(v=>Math.max(0,Math.min(1,v)))}
function groupCanvas(root,s){
 let c=root.querySelector('.party-source');if(!c){c=document.createElement('canvas');c.className='party-source';c.width=600;c.height=s.id==='groupSnake'?400:300;root.append(c)}const ctx=c.getContext('2d');if(!ctx)return;
 const circle=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()};
 ctx.fillStyle='#10101a';ctx.fillRect(0,0,c.width,c.height);
 if(s.id==='groupGolf'){ctx.fillStyle='#244c40';ctx.fillRect(0,0,600,300);circle(545,150,13,'#0c1714');s.balls.forEach(([x,y],i)=>circle(x,y,9,hue[i]));c.onpointerdown=(e,point=groupPoint(e,c))=>{const x=point[0]*600,y=point[1]*300,a=actor();if(!a||s.turn!==a)return;const [bx,by]=s.balls[a-1];action({angle:Math.atan2(y-by,x-bx),power:Math.max(5,Math.min(250,Math.hypot(x-bx,y-by)*.55))})}}
 if(s.id==='groupSnake'){s.snakes.forEach((a,i)=>{ctx.fillStyle=hue[i];for(const [x,y] of a)ctx.fillRect(x*25+1,y*25+1,23,23)});circle(s.food[0]*25+12,s.food[1]*25+12,8,'#ffe17a')}
 if(s.id==='groupPong'){ctx.fillStyle='#373143';ctx.fillRect(299,0,2,300);s.y.forEach((y,i)=>{ctx.fillStyle=hue[i];ctx.fillRect([20,576,60,536][i],y-23,5,46)});circle(s.ball[0],s.ball[1],7,'#fff');c.onpointermove=(e,point=groupPoint(e,c))=>{if(e.pointerType==='touch'&&!e.buttons)return;action({type:'paddle',y:point[1]*300})}}
 if(s.id==='groupDraw'){ctx.fillStyle='#ede7f8';ctx.fillRect(0,0,600,300);ctx.strokeStyle='#22192d';ctx.lineWidth=3;ctx.lineCap='round';for(const [x,y,a,b] of s.strokes){ctx.beginPath();ctx.moveTo(x*600,y*300);ctx.lineTo(a*600,b*300);ctx.stroke()}c.onpointerdown=(e,point=groupPoint(e,c))=>{if(actor()!==s.drawer)return;e.currentTarget.setPointerCapture?.(e.pointerId);window.partyInk=point};c.onpointermove=(e,point=groupPoint(e,c))=>{if(!window.partyInk||!e.buttons||actor()!==s.drawer)return;const points=[...window.partyInk,...point];window.partyInk=point;action({type:'stroke',points})};c.onpointerup=c.onpointercancel=()=>{window.partyInk=null}}
 return c
}
function renderGroup(root,s){
 const p=actor(),enabled=canPlay()&&!s.winner;const graphical=['groupGolf','groupSnake','groupPong','groupDraw'].includes(s.id);let box=graphical&&root.dataset.groupRound===s.round?root.querySelector('.party-game'):null;if(!box){root.replaceChildren();box=document.createElement('div');box.className='party-game';root.append(box);root.dataset.groupRound=s.round}root.className='surface';root.dataset.game=s.id;
 const canvas=graphical?box.querySelector('.party-source'):null;const oldControls=graphical?box.querySelector('.party-row'):null;if(canvas){box.querySelector('.party-score-grid')?.remove();}else box.replaceChildren();
 const scores=document.createElement('div');scores.className='party-score-grid';s.score.forEach((v,i)=>{const item=document.createElement('span');item.textContent='P'+(i+1)+' · '+v;if(s.turn===i+1)item.dataset.active='true';scores.append(item)});if(canvas)box.insertBefore(scores,canvas);else box.append(scores);
 const add=(label,m,disabled=false)=>{const b=button(label,()=>action(m),'btn');b.disabled=!enabled||disabled;return b};
 if(s.id==='groupReaction'){const b=add(s.phase==='wait'?'WAIT':s.phase==='go'?'TAP NOW':'ROUND OVER',{type:'hit'},s.results[p-1]!==null);b.className='reaction '+(s.phase==='wait'?'wait':'go');box.append(b,uiText(s.results[p-1]===null?'Wait for the green signal.':s.results[p-1]<0?'False start.':s.results[p-1]+' ms'))}
 if(s.id==='memory'){const grid=document.createElement('div');grid.className='party-memory';s.cards.forEach((v,i)=>{const b=add(v===null?'?':String(v+1),{i},s.turn!==p||s.matched[i]||s.open.includes(i)||s.open.length===2);b.dataset.revealed=String(v!==null);grid.append(b)});box.append(grid,uiText('Match pairs · Player '+s.turn+' turn'))}
 if(s.id==='quiz'){box.append(uiText(s.question,'party-title'));const answers=document.createElement('div');answers.className='party-answers';s.options.forEach((v,i)=>{const b=add(v,{i},s.phase!=='question'||s.answers[p-1]!==null);if(s.phase!=='question'&&s.correct===i)b.dataset.correct='true';answers.append(b)});box.append(answers,uiText('Question '+(s.q+1)+'/8 · '+(s.phase==='question'?'Choose one answer':'Answer revealed')))}
 if(s.id==='rps'){const picks=document.createElement('div');picks.className='party-answers';['Rock','Paper','Scissors'].forEach((v,i)=>picks.append(add(v,{i},s.phase!=='choose'||s.picks[p-1]!==null)));box.append(uiText('Round '+s.stage+'/5','party-title'),picks,uiText(s.phase==='choose'?'Choose secretly.':'Choices: '+s.picks.map(x=>x===null?'—':['Rock','Paper','Scissors'][x]).join(' · ')))}
 if(['groupGolf','groupSnake','groupPong','groupDraw'].includes(s.id)){
  const source=groupCanvas(box,s);window.arcade3D?.arena(box,s,source);if(oldControls&&s.id!=='groupDraw')oldControls.remove();if(oldControls&&s.id==='groupDraw'&&document.activeElement?.id==='partyGuess'){return}if(oldControls)oldControls.remove();const controls=document.createElement('div');controls.className='party-row';
  if(s.id==='groupSnake'){['Up','Right','Down','Left'].forEach((v,i)=>controls.append(add(v,{type:'dir',i},!s.alive[p-1])))}
  if(s.id==='groupGolf')controls.append(uiText('Player '+s.turn+' · tap to aim and putt.'));
  if(s.id==='groupPong')controls.append(uiText('Move your paddle over the court. Players 1 and 3 vs 2 and 4.'));
  if(s.id==='groupDraw'){if(p===s.drawer){controls.append(uiText('Draw: '+s.word),add('Clear',{type:'clear'}))}else{const input=document.createElement('input');input.id='partyGuess';input.maxLength=32;input.placeholder='Your guess';input.value=window.partyGuessDraft||'';input.oninput=()=>window.partyGuessDraft=input.value;const b=button('Guess',()=>{const value=input.value;window.partyGuessDraft='';action({type:'guess',text:value})});b.disabled=!enabled||s.guesses[p-1]>=8;controls.append(input,b)}}
  box.append(controls)
 }
 if(s.id==='groupReaction')window.arcade3D?.arena(box,s);
 if(['memory','quiz','rps'].includes(s.id))window.arcade3D?.partyTiles(box,s);
 if(box.parentNode!==root)root.append(box)
}
function beforeRender(){
 const player=actor();
 if(player&&shown?.winner&&shown.round!==soundedRound){
  soundedRound=shown.round;
  Visuals.sound(drawn(shown)?'move':(shown.winners?.length?shown.winners.includes(player):shown.winner===player)?'win':'lose')
 }

 const root=$p('surface');
 const nextStage=info?.phase!=='game'?'lobby':player===0?'spectator':'match';
 if($p('game').dataset.partyStage!==nextStage)$p('game').dataset.partyStage=nextStage;
 $p('partyExit').hidden=false;$p('back').textContent=role==='host'&&info?.phase==='game'?'Lobby':'Leave';$p('back').disabled=role==='guest'&&info?.phase==='game';
 $p('gameSelect').disabled=true;$p('gameSelect').value=info?.game||id;$p('roomTools').hidden=false;$p('roomText').textContent=code;$p('roomRole').textContent=role==='host'?'Party host':'Party guest';
 $p('difficultyWrap').hidden=true;$p('unoSeatWrap').hidden=true;$p('newRound').disabled=role==='guest'||info?.phase!=='game'||!shown?.winner;
 $p('newRound').textContent='New round';
 if(!shown||!info||info.phase!=='game'||actor()===0){
  $p('game').dataset.game='party-lobby';
  $p('game').dataset.unoMulti='true';$p('gameName').textContent=info?.phase==='game'?'Party spectator':'Party lobby';$p('roundActions').hidden=true;$p('status').textContent=hostEnded?'Host closed the party':online()?'Invite-only party':'Connecting…';$p('gameRules').textContent='Share the room link only with people you know. The host controls game selection and active seats.';
  renderLobby(root);
  if(info?.phase==='game')window.arcade3D?.begin(null);
  else window.arcade3D?.lobby(root,info);
  return true
 }
 if(group.has(shown.id)){
  window.arcade3D?.begin(shown);
  const s=shown;$p('game').dataset.unoMulti='true';$p('game').dataset.game=s.id;$p('gameName').textContent=choices[s.id];$p('gameRules').textContent='Play the group variant with the other active seats. The host validates moves and controls the round.';$p('status').textContent=hostEnded?'Host closed the party':paused()?'Waiting for reconnect':!online()?'Reconnecting':s.winner?'Round complete':'Player '+actor()+' · '+choices[s.id];
  $p('roundActions').hidden=!s.winner;$p('playAgain').disabled=!online()||paused();const draw=drawn(s),win=s.winners?.length?s.winners:[s.winner];$p('roundActions').dataset.outcome=draw?'draw':win.includes(actor())?'win':'lose';$p('roundResult').textContent=draw?'Draw':win.includes(actor())?'You win':'Player '+s.winner+' wins';$p('resultMark').textContent=draw?'＝':win.includes(actor())?'✓':'×';$p('resultSummary').textContent='Room rounds: '+partyRounds;renderGroup(root,s);return true
 }
 return false
}
function afterRender(){if(!partyMode)return;$p('gameSelect').disabled=true;$p('difficultyWrap').hidden=true;$p('unoSeatWrap').hidden=true;$p('newRound').disabled=role==='guest'||!shown?.winner;$p('back').textContent=role==='host'?'Lobby':'Leave';$p('back').disabled=role==='guest';$p('partyExit').hidden=false;$p('roomRole').textContent=role==='host'?'Party host':'Party guest';$p('playAgain').disabled=!online()||paused();if(paused()||!online())$p('status').textContent=hostEnded?'Host closed the party':paused()?'Waiting for reconnect':'Reconnecting';if(shown?.id==='uno'&&shown.winner)$p('resultSummary').textContent='Room wins: '+info.active.map(n=>partyWins[n-1]||0).join(' / ')+' · '+partyDraws+' drawn'}
function back(){if(role==='host'&&info?.phase==='game')backToLobby();else home()}
function invite(){const u=new URL(location.href);u.search='?party='+code;u.hash='';navigator.clipboard?.writeText(u.href).then(()=>setMessage('Party invite copied!'),()=>prompt('Copy party invite:',u.href))||prompt('Copy party invite:',u.href)}
window.arcadeParty={moveLobby,travelLobby,toggleTableSeat,lobbyMotion:()=>({seat,poses,initial:lobbyPose(seat)}),close,actor,can:canPlay,players:()=>info?.active.length||2,sync,action,tick,rematch,beforeRender,afterRender,back,invite};
$p('partyHost').onclick=()=>launch(true,generateRoomCode(6));
$p('partyJoin').onclick=()=>{const c=normalizeRoomCode($p('code').value);if(!c||c.length!==6){$p('homeMessage').textContent='Enter the 6-character party code.';return}launch(false,c)};
$p('partyExit').onclick=home;
if($p('partyRetry'))$p('partyRetry').onclick=retryConnection;
const incoming=normalizeRoomCode(new URLSearchParams(location.search).get('party'));if(incoming&&incoming.length===6){$p('code').value=incoming;$p('homeMessage').textContent='Party invite received. Choose Join party.'}
})();
