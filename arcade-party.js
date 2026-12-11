/* Six-seat room transport. Existing duel links stay on their original namespace. */
(function(){
'use strict';
const group=PartyGames, choices={...A.names,...group.names};
let net=null,model=null,info=null,pauseAt=0,seat=0,secret='',wires=new Map(),guestWire=null,code='',epoch=0,connected=false,botClock=0,tickClock=0,partyRounds=0,partyWins=[],partyDraws=0,guestRetry=0,retryTimer=0,actionSequence=0,drawBotClock=0,lastRound=null,soundedRound=null;
const $p=id=>document.getElementById(id), actor=()=>info?.active.indexOf(seat)+1||0;
const online=()=>role==='host'||connected;
const paused=()=>!!info&&info.phase==='game'&&info.active.some(n=>!info.seats.some(s=>s.seat===n&&s.online));
const canPlay=()=>online()&&!paused()&&actor()>0;
const safeSend=(c,d)=>{try{if(c?.open)c.send(d)}catch{}};
const storage={get(k){try{return sessionStorage.getItem(k)||''}catch{return ''}},set(k,v){try{sessionStorage.setItem(k,v)}catch{}}};
const poses=new Map(),seenCards=new Map();
const cosmeticStorage={
 get(key,clean,fallback){try{return clean(JSON.parse(localStorage.getItem(key)))||fallback()}catch{return fallback()}},
 set(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
};
const savedAppearance=()=>cosmeticStorage.get('boer.arcade.avatar.v1',PartyLobby.cleanAppearance,PartyLobby.defaultAppearance);
const savedRoomStyle=()=>cosmeticStorage.get('boer.arcade.roomstyle.v1',PartyLobby.cleanRoomStyle,PartyLobby.defaultRoomStyle);
function updateAppearance(value){
 const clean=PartyLobby.cleanAppearance(value);if(!clean||info?.phase!=='lobby'||!online())return false;
 cosmeticStorage.set('boer.arcade.avatar.v1',clean);
 if(role==='host'){if(model.setAppearance(1,clean))publish()}
 else safeSend(guestWire,{type:'appearance',appearance:clean});return true
}
function updateRoomStyle(value){
 const clean=PartyLobby.cleanRoomStyle(value);if(role!=='host'||!model||!clean||!model.setRoomStyle(1,clean))return false;
 cosmeticStorage.set('boer.arcade.roomstyle.v1',clean);publish();return true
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
function setMessage(t){msg(t)}
function close(){
 pauseAt=0;clearTimeout(retryTimer);retryTimer=0;epoch++;const old=net;net=null;wires.clear();poses.clear();guestWire=null;model=null;info=null;seat=0;secret='';connected=false;guestRetry=0;code='';lastRound=null;soundedRound=null;
 if(old)try{old.destroy()}catch{}
 const exit=$p('partyExit');if(exit)exit.hidden=true;
 const back=$p('back');if(back){back.textContent='All games';back.disabled=false}
}
function launch(asHost,roomCode,attempt=0){
 home();partyMode=true;role=asHost?'host':'guest';code=roomCode;room=code;seat=asHost?1:0;session=[0,0,0];partyWins=[];partyRounds=partyDraws=0;connected=false;guestRetry=0;lastRound=null;
 panel(true);setMessage('Connecting to party…');render();
 if(!window.Peer){setMessage('Online signaling unavailable. Local games still work.');return}
 const ticket=epoch;
 try{
  net=asHost?new Peer('thatboer-party-v1-'+code.toLowerCase()):new Peer();
  if(asHost){model=PartyLobby.create();model.setAppearance(1,savedAppearance());model.setRoomStyle(1,savedRoomStyle());info=model.snapshot()}
  net.on('open',()=>{if(ticket!==epoch)return;if(asHost){connected=true;publish();setMessage('Party created. Invite up to five friends.')}else joinHost(ticket)});
  net.on('connection',c=>{if(ticket!==epoch||!asHost){c.close();return}bindHost(c,ticket)});
  net.on('disconnected',()=>{if(ticket===epoch&&!net.destroyed)try{net.reconnect()}catch{}});
  net.on('error',e=>{if(ticket!==epoch)return;if(asHost&&e.type==='unavailable-id'&&attempt<4){launch(true,generateRoomCode(),attempt+1);return}setMessage(e.type==='peer-unavailable'?'Party not found, or host disconnected.':'Party connection interrupted.');if(!asHost&&!connected&&secret)retry(ticket)});
 }catch{setMessage('Could not open party connection.')}
}
function joinHost(ticket){
 actionSequence=0;
 if(ticket!==epoch||!net||net.destroyed)return;
 const c=net.connect('thatboer-party-v1-'+code.toLowerCase(),{reliable:true});guestWire=c;
 c.on('open',()=>{if(ticket!==epoch||guestWire!==c)return;safeSend(c,{type:'join',secret:storage.get(roomKey()),name:''})});
 c.on('data',d=>{
  if(ticket!==epoch||guestWire!==c||!d||typeof d!=='object')return;
  if(d.type==='denied'){setMessage('Party is full, already playing, or your seat is in use.');secret='';guestRetry=4;return}
  if(d.type==='welcome'&&Number.isInteger(d.seat)&&d.seat>=2&&d.seat<=6&&typeof d.secret==='string'){seat=d.seat;secret=d.secret;storage.set(roomKey(),secret);connected=true;guestRetry=0;setMessage('Connected to party');safeSend(c,{type:'appearance',appearance:savedAppearance()})}
  if(d.type==='snapshot'&&connected&&d.info&&Array.isArray(d.info.seats)&&Array.isArray(d.info.active)){
   const prev=shown;info=d.info;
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
 const lost=()=>{if(ticket!==epoch||guestWire!==c)return;guestWire=null;try{c.close()}catch{}connected=false;setMessage('Disconnected. Reconnecting…');render();retry(ticket)};
 c.on('close',lost);c.on('error',lost)
}
function retry(ticket){
 if(ticket!==epoch||role!=='guest'||guestRetry>=4||!secret||retryTimer)return;
 guestRetry++;
 retryTimer=setTimeout(()=>{
  retryTimer=0;
  if(ticket===epoch&&!connected)joinHost(ticket)
 },Math.min(4000,guestRetry*900))
}
function bindHost(c,ticket){
 let assigned=0,lastSequence=0,lastPoseAt=0,windowStart=Date.now(),messages=0;
 const expire=setTimeout(()=>{if(!assigned&&ticket===epoch)try{c.close()}catch{}},10000);
 c.on('data',d=>{
  if(ticket!==epoch||!model||!d||typeof d!=='object')return;
  if(Date.now()-windowStart>=1000){windowStart=Date.now();messages=0}if(++messages>120)return;
  if(!assigned){
   if(d.type!=='join')return;
   const result=model.join(d.secret,d.name);if(!result){safeSend(c,{type:'denied'});setTimeout(()=>c.close(),100);return}
   assigned=result.seat;clearTimeout(expire);wires.set(assigned,c);safeSend(c,{type:'welcome',seat:assigned,secret:result.secret});publish();return
  }
  if(wires.get(assigned)!==c)return;
  if((d.type==='pose'||d.type==='door')&&info.phase==='lobby'){
   if(Date.now()-lastPoseAt<50)return;
   lastPoseAt=Date.now();
   const ok=d.type==='door'?acceptDoor(assigned):acceptWalk(assigned,d.pose);
   if(!ok)safeSend(c,{type:'pose',seat:assigned,pose:poseOf(assigned)});
   return
  }
  if(d.type==='appearance'){if(model.setAppearance(assigned,d.appearance))publish();return}
  if(d.type==='ready'){if(model.setReady(assigned,d.value))publish();return}
  if(d.type==='name'){if(model.rename(assigned,d.name))publish();return}
  if(d.type==='action'&&state&&model.actor(assigned)>0&&!model.paused()&&d.round===state.round&&d.id===state.id){
   if(d.sequence!==undefined){
    if(!Number.isSafeInteger(d.sequence)||d.sequence<=lastSequence)return;
    lastSequence=d.sequence
   }
   const continuous=['pong','snake','reaction','draw','groupPong','groupSnake','groupReaction','groupDraw','quiz','rps'].includes(state.id)||(state.id==='battleship'&&state.phase==='placement');
   if((continuous||d.rev===state.rev)&&apply(state,model.actor(assigned),d.m)){selected=-1;sync()}else{safeSend(c,{type:'rejected'});sendSeat(assigned,c)}
  }
  if(d.type==='rematch'&&state?.winner&&model.actor(assigned)>0&&d.round===state.round&&!model.paused())restart()
 });
 const lost=()=>{clearTimeout(expire);if(ticket!==epoch||!assigned||wires.get(assigned)!==c)return;wires.delete(assigned);model.disconnect(assigned);publish();setMessage('A player disconnected. Active rounds pause until they reconnect, or the host returns to the lobby.')};
 c.on('close',lost);c.on('error',lost)
}
function snapshot(){info=model.snapshot();for(const n of poses.keys())if(!info.seats.some(s=>s.seat===n))poses.delete(n);return info}
function sendSeat(n,c){const p=model.actor(n);const game=state&&p>0?view(state,p):null;safeSend(c,{type:'snapshot',info,s:game,poses:info.phase==='lobby'?Object.fromEntries(poses):undefined,session,wins:partyWins,rounds:partyRounds,draws:partyDraws})}
function publish(){if(!model)return;snapshot();if(model.paused()){if(!pauseAt)pauseAt=Date.now()}else if(pauseAt){const elapsed=Date.now()-pauseAt;pauseAt=0;if(state&&!state.winner){for(const key of ['goAt','started','deadline','revealUntil'])if(Number.isFinite(state[key])&&state[key]>0)state[key]+=elapsed}}if(info.phase==='lobby'){shown=null;state=null;render();for(const [n,c] of wires)sendSeat(n,c)}else sync()}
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
 if(!model)return;
 const k=model.snapshot().game,present=model.snapshot().seats.filter(s=>s.online).sort((a,b)=>a.seat-b.seat);
 if(present.length<required(k)){setMessage('This game needs '+required(k)+' connected seats. Add computers or invite friends.');return}
 const active=model.start(capacity(k));if(!active){setMessage('At least two players must be connected and everyone must be ready.');return}
 lastRound=null;snapshot();startRound(k)
}
function startRound(k){
 if(!model||info.phase!=='game')return;
 if(k==='groupDraw'&&model.isBot(info.active[0])){setMessage('Drawing requires a human host.');backToLobby();return}
 lastRound=null;pauseAt=0;seenCards.clear();window.partyInk=null;window.partyGuessDraft='';drawBotClock=botClock=tickClock=performance.now();unoPage=0;unoPick=null;selected=-1;session=[0,0,0];
 if(group.has(k)){state=group.fresh(k,info.active.length);state.round=crypto.randomUUID();id=k;sync()}
 else{newGame(k);if(k==='battleship'){for(let p=1;p<=2;p++)if(model.isBot(info.active[p-1]))A.apply(state,p,{type:'ready'});sync()}}
 setMessage('Party round · '+info.active.length+' active players')
}
function restart(){if(role==='host'&&model&&state?.winner&&!model.paused())startRound(info.game)}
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
 const level=$p('homeDifficulty').value;
 const now=performance.now(),delay=['snake','groupSnake'].includes(state.id)?180:['pong','groupPong'].includes(state.id)?30:100;
 if(now-tickClock<delay)return;tickClock=now;let dirty=false;
 for(let p=1;p<=info.active.length;p++){
  if(!model.isBot(info.active[p-1]))continue;let m=null;
  if(group.has(state.id)){if(['groupSnake','groupPong','groupReaction'].includes(state.id)||now-botClock>=400)m=group.bot(view(state,p),p,Date.now(),level,seenCards)}
  else if(state.id==='pong'&&state.running)m=Bots.pong(state,level,now);
  else if(state.id==='snake'&&state.running)m=Bots.snake(state,level);
  else if(state.id==='reaction'&&state.phase==='go'&&Date.now()-state.started>({easy:620,medium:390,hard:240}[level]||390))m={type:'hit'};
  else if(state.id==='draw'&&p!==state.drawer&&now-drawBotClock>=1200){
   drawBotClock=now;
   m={type:'guess',text:['apple','tree','cat','house','robot','boat','moon','flower','pizza','kite'][Math.min(state.guesses,9)]}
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
function cosmeticPanel(title,schema,value,save,label){
 const panel=document.createElement('details');panel.className='party-customize';
 const summary=document.createElement('summary');summary.textContent=title;panel.append(summary);
 const fields=document.createElement('div');fields.className='party-customize-fields';const inputs={};
 const name=k=>({shirtColor:'Shirt color',trousers:'Trousers',lounge:'Lounge furniture'}[k]||k[0].toUpperCase()+k.slice(1));
 for(const [k,values] of Object.entries(schema)){
  const field=document.createElement('label');field.textContent=name(k);
  const select=document.createElement('select');select.setAttribute('aria-label',title+' '+name(k));
  for(const v of values){const o=document.createElement('option');o.value=v;o.textContent=v[0].toUpperCase()+v.slice(1);select.append(o)}
  select.value=value[k];inputs[k]=select;field.append(select);fields.append(field)
 }
 panel.append(fields,button(label,()=>save(Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value]))),'btn primary'));
 return panel
}
function renderLobby(root){
 root.replaceChildren();root.dataset.game='party-lobby';root.className='surface';
 const box=document.createElement('div');box.className='party-lobby';
 box.append(uiText(info?.phase==='game'?'Spectating · '+choices[info.game]:'Party lobby','party-title'));
 if(!info){box.append(uiText('Waiting for the host…'));root.append(box);return}
 const roster=document.createElement('div');roster.className='party-roster';
 for(const s of info.seats){const row=document.createElement('div');row.className='party-person';const avatar=document.createElement('span');avatar.className='party-avatar';avatar.textContent=s.bot?'CPU':String(s.seat);const name=document.createElement('span');name.className='party-name';name.textContent=s.name+(s.seat===seat?' (you)':'');const status=document.createElement('span');status.className='party-ready';status.textContent=!s.online?'Offline':s.bot?'Computer':s.ready?'Ready':'Not ready';if(s.ready&&s.online)status.dataset.ready='true';row.append(avatar,name,status);if(role==='host'&&info.phase==='lobby'&&s.seat!==1){const kick=button('Remove',()=>{const c=wires.get(s.seat);wires.delete(s.seat);model.remove(s.seat);if(c)c.close();publish()},'btn');row.append(kick)}roster.append(row)}
 box.append(roster);
 if(info.phase==='lobby'){
  const name=document.createElement('input');name.maxLength=20;name.placeholder='Display name';name.value=info.seats.find(s=>s.seat===seat)?.name||'';const row=document.createElement('div');row.className='party-row';row.append(name,button('Save name',()=>{if(role==='host'){model.rename(seat,name.value);publish()}else safeSend(guestWire,{type:'name',name:name.value})}));box.append(row);
  if(role==='host'){
   const selectEl=document.createElement('select');selectEl.setAttribute('aria-label','Party game');for(const [k,v] of Object.entries(choices)){const o=document.createElement('option');o.value=k;o.textContent=v+' · '+(required(k)===capacity(k)?capacity(k):required(k)+'–'+capacity(k))+' players';selectEl.append(o)}selectEl.value=info.game;selectEl.onchange=()=>select(selectEl.value);box.append(selectEl);
   const actions=document.createElement('div');actions.className='party-row';const add=button('Add computer',()=>{model.bot();publish()});add.disabled=info.seats.length>=6;const begin=button('Start game',start,'btn primary');actions.append(add,begin);box.append(actions)
  }else{box.append(uiText('Selected: '+choices[info.game]));const s=info.seats.find(s=>s.seat===seat);box.append(button(s?.ready?'Not ready':'Ready up',toggleTableSeat,'btn primary'))}
  box.append(cosmeticPanel('Avatar wardrobe',PartyLobby.APPEARANCE,savedAppearance(),updateAppearance,'Save outfit'));
  const style=PartyLobby.cleanRoomStyle(info.roomStyle)||PartyLobby.defaultRoomStyle();
  if(role==='host')box.append(cosmeticPanel('Private room style',PartyLobby.ROOM_STYLE,style,updateRoomStyle,'Save room style'));
  else box.append(uiText('Room style: '+style.walls+' walls · '+style.floor+' floor · '+style.lighting+' lighting','party-room-style'));
  box.append(uiText('Invite-only · '+info.seats.length+'/6 seats · Additional seats spectate two-player games.'))
 }else{box.append(uiText('You are not in the active seats. The host can return to the lobby after the round.'));box.append(uiText('Room wins: '+info.seats.map(s=>s.name+' '+(partyWins[s.seat-1]||0)).join(' · ')))}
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
 if(s.id==='rps'){const picks=document.createElement('div');picks.className='party-answers';['Rock','Paper','Scissors'].forEach((v,i)=>picks.append(add(v,{i},s.phase!=='choose'||s.picks[p-1]!==null)));box.append(uiText('Round '+s.round+'/5','party-title'),picks,uiText(s.phase==='choose'?'Choose secretly.':'Choices: '+s.picks.map(x=>x===null?'—':['Rock','Paper','Scissors'][x]).join(' · ')))}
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

 const root=$p('surface');$p('partyExit').hidden=false;$p('back').textContent=role==='host'&&info?.phase==='game'?'Lobby':'Leave';$p('back').disabled=role==='guest'&&info?.phase==='game';
 $p('gameSelect').disabled=true;$p('gameSelect').value=info?.game||id;$p('roomTools').hidden=false;$p('roomText').textContent=code;$p('roomRole').textContent=role==='host'?'Party host':'Party guest';
 $p('difficultyWrap').hidden=true;$p('unoSeatWrap').hidden=true;$p('newRound').disabled=role==='guest'||info?.phase!=='game'||!shown?.winner;
 $p('newRound').textContent='New round';
 if(!shown||!info||info.phase!=='game'||actor()===0){
  $p('game').dataset.game='party-lobby';
  $p('game').dataset.unoMulti='true';$p('gameName').textContent=info?.phase==='game'?'Party spectator':'Party lobby';$p('roundActions').hidden=true;$p('status').textContent=online()?'Invite-only party':'Connecting…';$p('gameRules').textContent='Share the room link only with people you know. The host controls game selection and active seats.';
  renderLobby(root);window.arcade3D?.lobby(root,info);return true
 }
 if(group.has(shown.id)){
  window.arcade3D?.begin(shown);
  const s=shown;$p('game').dataset.unoMulti='true';$p('game').dataset.game=s.id;$p('gameName').textContent=choices[s.id];$p('gameRules').textContent='Play the group variant with the other active seats. The host validates moves and controls the round.';$p('status').textContent=paused()?'Waiting for reconnect':!online()?'Reconnecting':s.winner?'Round complete':'Player '+actor()+' · '+choices[s.id];
  $p('roundActions').hidden=!s.winner;$p('playAgain').disabled=!online()||paused();const draw=drawn(s),win=s.winners?.length?s.winners:[s.winner];$p('roundActions').dataset.outcome=draw?'draw':win.includes(actor())?'win':'lose';$p('roundResult').textContent=draw?'Draw':win.includes(actor())?'You win':'Player '+s.winner+' wins';$p('resultMark').textContent=draw?'＝':win.includes(actor())?'✓':'×';$p('resultSummary').textContent='Room rounds: '+partyRounds;renderGroup(root,s);return true
 }
 return false
}
function afterRender(){if(!partyMode)return;$p('gameSelect').disabled=true;$p('difficultyWrap').hidden=true;$p('unoSeatWrap').hidden=true;$p('newRound').disabled=role==='guest'||!shown?.winner;$p('back').textContent=role==='host'?'Lobby':'Leave';$p('back').disabled=role==='guest';$p('partyExit').hidden=false;$p('roomRole').textContent=role==='host'?'Party host':'Party guest';$p('playAgain').disabled=!online()||paused();if(paused()||!online())$p('status').textContent=paused()?'Waiting for reconnect':'Reconnecting';if(shown?.id==='uno'&&shown.winner)$p('resultSummary').textContent='Room wins: '+info.active.map(n=>partyWins[n-1]||0).join(' / ')+' · '+partyDraws+' drawn'}
function back(){if(role==='host'&&info?.phase==='game')backToLobby();else home()}
function invite(){const u=new URL(location.href);u.search='?party='+code;u.hash='';navigator.clipboard?.writeText(u.href).then(()=>setMessage('Party invite copied!'),()=>prompt('Copy party invite:',u.href))||prompt('Copy party invite:',u.href)}
window.arcadeParty={moveLobby,travelLobby,toggleTableSeat,lobbyMotion:()=>({seat,poses,initial:lobbyPose(seat)}),close,actor,can:canPlay,players:()=>info?.active.length||2,sync,action,tick,rematch,beforeRender,afterRender,back,invite};
$p('partyHost').onclick=()=>launch(true,generateRoomCode());
$p('partyJoin').onclick=()=>{const c=normalizeRoomCode($p('code').value);if(!c||c.length!==6){$p('homeMessage').textContent='Enter the 6-character party code.';return}launch(false,c)};
$p('partyExit').onclick=home;
const incoming=normalizeRoomCode(new URLSearchParams(location.search).get('party'));if(incoming&&incoming.length===6){$p('code').value=incoming;$p('homeMessage').textContent='Party invite received. Choose Join party.'}
})();
