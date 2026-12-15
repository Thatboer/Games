'use strict';
const $=id=>document.getElementById(id), A=Arcade, names=A.names, colors=['#17151f','#b778ff','#55e0df'];
const desc={classic:'Three in a row.',ultimate:'Nine boards. One winner.',connect:'Drop four in a line.',gomoku:'Five in a row.',dots:'Claim the most boxes.',reversi:'Flip the board.',checkers:'Capture and crown.',chess:'The classic strategy duel.',battleship:'Find the hidden fleet.',pong:'First to five points.',snake:'Outlast your opponent.',draw:'Sketch and guess.',golf:'Sink your ball in fewer shots.',reaction:'Tap when the light changes.',uno:'Match colors. Empty your hand.'};
let duelSequence=0;
let botWorker=null,botPending=null,botWorkerDisabled=false,botJob=0;
const workerGames=new Set(['classic','ultimate','connect','gomoku','reversi','checkers','dots','golf']);
function stopBotWorker(){
 if(botPending)clearTimeout(botPending.timeout);
 botPending=null;
 if(botWorker)botWorker.terminate();
 botWorker=null;
 const game=$('game');if(game)game.dataset.botWorker='idle'
}
function chooseSoloBot(s,level){
 if(botWorkerDisabled||typeof window.Worker!=='function'||level==='easy'||!workerGames.has(s.id))return Bots.turn(s,level);
 if(botPending)return null;
 try{
  if(!botWorker){
   const w=new window.Worker('./arcade-bot-worker.js');botWorker=w;
   const fail=()=>{if(botWorker!==w)return;stopBotWorker();botWorkerDisabled=true};
   w.onerror=fail;w.onmessageerror=fail;
   w.onmessage=({data})=>{
    if(botWorker!==w||!botPending||data?.job!==botPending.job)return;
    const pending=botPending;clearTimeout(pending.timeout);botPending=null;
    $('game').dataset.botWorker='idle';
    if(data.error){fail();return}
    if(role!=='solo'||partyMode||screen!=='game'||!state||state.round!==pending.round||state.rev!==pending.rev||state.turn!==2||state.winner||$('difficulty').value!==pending.level)return;
    if(data.move&&A.apply(state,2,data.move)){
     botAt=performance.now()+320;$('game').dataset.botWorker='applied';sync()
    }else if(Bots.moves(state).length)fail()
   };
  }
  const job=++botJob;
  const w=botWorker;
  const timeout=setTimeout(()=>{if(botWorker===w&&botPending?.job===job){stopBotWorker();botWorkerDisabled=true}},5000);
  botPending={job,round:s.round,rev:s.rev,level,timeout};
  $('game').dataset.botWorker='thinking';
  w.postMessage({job,state:s,level});
  return null
 }catch{stopBotWorker();botWorkerDisabled=true;return Bots.turn(s,level)}
}

let partyMode=false,state=null,shown=null,id='classic',role='local',peer=null,conn=null,room='',ready=false,selected=-1,session=[0,0,0],lastWinner=0,gen=0,lastTick=0,localDrawer=false,screen='home',lastDraw=null,keys=new Set(),lastPaddle=0,botAt=0,botSketch=[],botIndex=0,battleSelected='carrier',battleDir='h',battlePass=false,battleViewPlayer=1,battleError='',promotionChoice='q',unoPage=0,unoPick=null,unoPass=false,unoWins=[],unoDraws=0,duelConnectTimer=null;
const me=()=>partyMode?window.arcadeParty.actor():role==='guest'?2:1, host=()=>role!=='guest', can=()=>partyMode?window.arcadeParty.can():role==='local'||role==='solo'||ready, current=()=>role==='local'?shown.turn:me();
function msg(s){$('message').textContent=s}
let gameTicker=null;
function updateGameTicker() {
 const playing=screen==='game'&&shown&&!shown.winner;
 if(playing&&gameTicker===null)gameTicker=setInterval(tickGame,30);
 else if(!playing&&gameTicker!==null){
  clearInterval(gameTicker);
  gameTicker=null
 }
}
function panel(on){
 screen=on?'game':'home';
 $('home').hidden=on;
 $('game').hidden=!on;
 updateGameTicker();
 window.scrollTo?.({top:0,behavior:'instant'})
}
function button(label,fn,cls='btn'){const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;return b}
const resultEffects=$('resultEffects');
function setResultEffects(){let enabled=true;try{enabled=window.localStorage.getItem('boer.arcade.result.effects')!=='off'}catch{}if(resultEffects)resultEffects.value=enabled?'on':'off';$('roundActions').dataset.effects=enabled?'on':'off'}
if(resultEffects){setResultEffects();resultEffects.onchange=()=>{try{window.localStorage.setItem('boer.arcade.result.effects',resultEffects.value)}catch{}$('roundActions').dataset.effects=resultEffects.value};const particles=$('resultParticles');if(particles)for(let i=0;i<12;i++){const p=document.createElement('span');p.style.setProperty('--i',String(i));p.style.setProperty('--dx',Math.cos(i*Math.PI/6)*96+'px');p.style.setProperty('--dy',Math.sin(i*Math.PI/6)*66+'px');particles.append(p)}}
const threeGames=new Set(['classic','ultimate','connect','battleship','chess','checkers','uno','gomoku','reversi','dots','pong','snake','draw','golf','reaction']);
let category='all';
let store=null;try{store=window.localStorage}catch{}let profileUid=null,Profile=createArcadeProfile(store,Object.keys(names));
$('soundEnabled').checked=Profile.data.settings.sound;$('homeDifficulty').value=Profile.data.settings.difficulty;$('playMode').value=Profile.data.settings.mode;
$('soundEnabled').onchange=()=>{Profile.setting('sound',$('soundEnabled').checked);if($('soundEnabled').checked)Visuals.sound('move')};
$('homeDifficulty').onchange=()=>Profile.setting('difficulty',$('homeDifficulty').value);
$('playMode').onchange=()=>Profile.setting('mode',$('playMode').value);
$('difficulty').onchange=()=>{$('homeDifficulty').value=$('difficulty').value;Profile.setting('difficulty',$('difficulty').value)};
window.arcadeAccountChanged=uid=>{uid=typeof uid==='string'&&uid?uid:null;if(uid===profileUid)return;profileUid=uid;Profile=createArcadeProfile(store,Object.keys(names),uid,event=>{if(uid)window.arcadeCloudEvent?.(uid,event)});$('soundEnabled').checked=Profile.data.settings.sound;$('homeDifficulty').value=Profile.data.settings.difficulty;$('difficulty').value=Profile.data.settings.difficulty;$('playMode').value=Profile.data.settings.mode;if(screen==='game'){home();$('homeMessage').textContent='Account changed. Start a new game to keep records separate.'}else{renderCatalog();renderProfile()}$('profileNotice').textContent=uid?'Account records saved locally while syncing.':'Guest results saved on this device.'};
window.arcadeCloudRestore=(uid,events)=>{if(uid!==profileUid)return;const next=createArcadeProfile(null,Object.keys(names));for(const e of events){if(e.type==='favorite'&&typeof e.value==='boolean'&&next.data.favorites.includes(e.id)!==e.value)next.favorite(e.id);else if(e.type==='visit')next.visit(e.id);else if(e.type==='record')next.record(e.id,e.outcome,e.round);else if(e.type==='setting')next.setting(e.key,e.value)}try{store?.setItem('thatboer.arcade.profile.v1.account.'+encodeURIComponent(uid),JSON.stringify(next.data))}catch{}Profile=createArcadeProfile(store,Object.keys(names),uid,event=>window.arcadeCloudEvent?.(uid,event));$('soundEnabled').checked=Profile.data.settings.sound;$('homeDifficulty').value=Profile.data.settings.difficulty;$('playMode').value=Profile.data.settings.mode;if(screen==='home'){renderCatalog();renderProfile()}$('profileNotice').textContent='Account records synced across devices.'};

const rules={classic:'Place three matching marks in a row, column or diagonal.',ultimate:'Claim small boards by making three in a row. Your square determines the opponent’s next board. If that board is finished, they may choose any open board. Claim three large boards to win.',connect:'Select a column. Your piece falls to the lowest open space. Connect four horizontally, vertically or diagonally.',gomoku:'Place a piece on an empty square and make a line of five or more.',dots:'Select an empty edge. Completing a box earns a point and another turn. Claim more boxes than your opponent.',reversi:'Place a disc to trap opposing discs between your own. The trapped discs flip to your colour. The player with the most discs at the end wins.',checkers:'Choose a piece and a legal diagonal destination. Jump opposing pieces to capture them. Captures are required when available. Reach the far row to promote.',chess:'Choose a piece and a legal destination. Checkmate wins; standard draw rules apply. Choose promotion before moving a pawn to the final rank.',battleship:'Select or drag a ship to move it; rotate, shuffle or lock your fleet. Both fleets must be ready before play. Take turns choosing squares on the opponent’s board. Sink all five opposing ships to win.',pong:'Move the paddle using the mouse, touch, or keyboard controls shown below the board. Return the ball and score five points.',snake:'Use the directional controls or keyboard to steer. Eat food, avoid walls and snakes, and outlast your opponent.',draw:'Guess the drawing from the revealed strokes. In solo mode, the computer draws a predefined sketch. In two-player mode, one player draws and the other guesses.',golf:'Aim by selecting a point on the course. Distance from your ball controls shot strength. Reach the hole in fewer shots.',reaction:'Start the round, then wait for the signal to change. React as quickly as possible; tapping early loses the round.',uno:'Match the active color or value. Wilds choose a color; +4 requires no matching color. Draw once, then play the drawn card or pass. UNO calls are automatic; no stacking or bluff challenges. Empty your hand to win. Solo, shared-device and party rooms support 2–6 players; legacy duels support two.'};
window.arcadeLocalProgress=()=>({...Profile.progression(),milestones:Profile.milestones()});
function renderProfile(){const t=Profile.totals(),progress=Profile.progression();$('careerProgress').textContent='Level '+progress.level+' · '+progress.xp+' XP · '+progress.tier;
const meter=$('careerLevelMeter'),next=$('careerNextLevel'),achievements=$('achievementList');
if(meter){meter.value=progress.xp%100;meter.setAttribute('aria-label','Experience toward level '+(progress.level+1))}if(next)next.textContent=(100-progress.xp%100)+' XP to level '+(progress.level+1);
if(achievements){achievements.replaceChildren();for(const m of Profile.milestones()){const item=document.createElement('li');item.dataset.earned=String(m.earned);const name=document.createElement('strong');name.textContent=m.name;const value=document.createElement('span');value.textContent=m.earned?'Earned':m.current+' / '+m.target;item.append(name,value);achievements.append(item)}const count=$('achievementCount');if(count)count.textContent=progress.achievements.length+' / '+Profile.milestones().length;}const total=t.wins+t.losses+t.draws;$('careerPlayed').textContent=total;$('careerWinRate').textContent=total?Math.round(t.wins/total*100)+'%':'N/A';$('winMeter').style.setProperty('--rate',total?(t.wins/total*100)+'%':'0%');$('careerWins').textContent=t.wins;$('careerLosses').textContent=t.losses;$('careerDraws').textContent=t.draws;const recent=$('recentList');recent.replaceChildren();$('recentSection').hidden=Profile.data.recent.length===0;Profile.data.recent.forEach(k=>{const b=button('',()=>startLocal(k,$('playMode').value),'recent-item');const art=document.createElement('span');art.className='recent-art';art.innerHTML=Visuals.art(k);const label=document.createElement('span');label.textContent=names[k];b.append(art,label);recent.append(b)});}
function favorite(k){Profile.favorite(k);renderCatalog();renderProfile()}

function renderCatalog(){const q=$('search').value.trim().toLowerCase(),entries=Object.entries(names).filter(([k,n])=>(category==='all'||(category==='favorites'?Profile.data.favorites.includes(k):category==='3d'?threeGames.has(k):Visuals.groups[k]===category))&&(n+' '+desc[k]+(threeGames.has(k)?' 3D':'' )).toLowerCase().includes(q));$('catalog').replaceChildren();$('libraryCount').textContent=entries.length;$('emptyLibrary').hidden=entries.length>0;entries.forEach(([k,n],i)=>{const b=document.createElement('button');b.className='tile';const frame=document.createElement('article');frame.className='tile-frame';frame.dataset.game=k;frame.style.setProperty('--game-accent',Visuals.accent(k));frame.style.setProperty('--delay',Math.min(i,8)*25+'ms');b.onclick=()=>{id=k;startLocal(k,$('playMode').value)};b.setAttribute('aria-label','Play '+n);const art=document.createElement('span');art.className='tile-art';art.innerHTML=Visuals.art(k);const body=document.createElement('span');body.className='tile-body';const title=document.createElement('strong');title.textContent=n;const detail=document.createElement('small');detail.textContent=desc[k];const tag=document.createElement('span');tag.className='tile-tag';tag.textContent=Visuals.groups[k];const modes=document.createElement('span');modes.className='tile-modes';for(const name of k==='uno'?['2–6 players','Solo','Online']:['Solo','2 players','Online']){const chip=document.createElement('span');chip.className='mode-chip';chip.textContent=name;modes.append(chip)}if(threeGames.has(k)){const chip=document.createElement('span');chip.className='mode-chip three-chip';chip.textContent='3D';modes.append(chip)}body.append(title,detail,tag,modes);b.append(art,body);const saved=Profile.data.favorites.includes(k);const save=button('',()=>favorite(k),'save-game');save.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5S4 15.5 4 9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5c0 6-8 11-8 11z"/></svg>';save.setAttribute('aria-label',(saved?'Remove ':'Save ')+n+(saved?' from favourites':' to favourites'));save.setAttribute('aria-pressed',String(saved));frame.append(b,save);$('catalog').append(frame)});$('gameSelect').replaceChildren(...Object.entries(names).map(([k,n])=>{const o=document.createElement('option');o.value=k;o.textContent=n;return o}));$('gameSelect').value=id}
$('filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{category=b.dataset.category;$('filters').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderCatalog()});
$('featuredPlay').onclick=()=>startLocal('connect',$('playMode').value);$('navFavorites').onclick=()=>{const filter=Array.from($('filters').querySelectorAll('button')).find(b=>b.dataset.category==='favorites');filter?.onclick();$('libraryHeading').scrollIntoView?.({behavior:navScrollBehavior()})};
function navScrollBehavior(){return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}
$('featuredArt').innerHTML=Visuals.art('connect');$('mobileHome').onclick=()=>{if(screen==='puzzle')home();window.scrollTo?.({top:0,behavior:navScrollBehavior()})};$('mobileGames').onclick=()=>{if(screen==='puzzle')home();$('filters').querySelectorAll('button')[0].onclick();$('libraryHeading').scrollIntoView?.({behavior:navScrollBehavior()})};$('mobileFavorites').onclick=()=>$('navFavorites').onclick();$('mobileAccount').onclick=()=>$('accountButton').onclick?.();
function close(){stopBotWorker();duelSequence=0;clearTimeout(duelConnectTimer);duelConnectTimer=null;window.arcade3D?.begin(null);if(partyMode){window.arcadeParty?.close();partyMode=false}gen++;const old=peer;peer=null;conn=null;ready=false;if(old)old.destroy();role='local';room='';state=null;shown=null;lastDraw=null;keys.clear()}
function home(){window.arcadePuzzles?.close();close();panel(false);msg('');renderProfile();renderCatalog();history.replaceState(null,'',location.pathname)}
function startLocal(k,mode='solo'){close();id=k;role=mode==='local'?'local':'solo';session=[0,0,0];unoWins=[];unoDraws=0;$('difficulty').value=$('homeDifficulty').value;panel(true);newGame(k);msg(role==='solo'?'Solo match':'Local match · Share this device')}
function newGame(k,starter=state?.id===k&&state.winner&&!state.drawGame&&state.winner<=(state.players??2)?state.winner:undefined){if(!names[k])return;stopBotWorker();$('roundActions').hidden=true;promotionChoice='q';if(k==='chess'&&typeof Chess==='undefined'){id=k;state=null;shown=null;const ticket=gen;if(window.chessReady){$('gameName').textContent=names[k];$('gameSelect').value=k;gameNotice('Loading chess','Preparing the game engine. You can return to the game library.',true);window.chessReady.then(loaded=>{if(ticket!==gen||id!==k||screen!=='game')return;if(loaded)newGame(k,starter);else{gameNotice('Chess unavailable','Reload to retry or select another game.')}});return}$('gameName').textContent=names[k];$('gameSelect').value=k;gameNotice('Chess unavailable','Check your connection and reload, or select another game.');msg('Chess library unavailable.');return}id=k;unoPage=0;unoPick=null;unoPass=role==='local'&&k==='uno';battleSelected='carrier';battleDir='h';battlePass=false;battleViewPlayer=1;battleError='';Profile.visit(k);$('gameRules').textContent=rules[k]||'';state=A.fresh(k,{starter,...(k==='uno'?{players:partyMode?window.arcadeParty.players():role==='solo'||role==='local'?Number($('unoSeats').value)||2:2}:{})});if(k==='uno'&&unoWins.length!==state.players){unoWins=Array(state.players).fill(0);unoDraws=0;}if(role==='solo'&&k==='battleship')A.apply(state,2,{type:'ready'});if(role==='solo'&&k==='draw'){state.drawer=2;state.turn=starter||1;botSketch=Bots.drawing(state.word);botIndex=0;}if(role==='solo'&&starter===2&&['pong','snake','reaction'].includes(k))A.apply(state,2,{type:'start'});botAt=performance.now()+450;state.round=crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random();selected=-1;lastWinner=0;lastDraw=null;localDrawer=true;lastTick=performance.now();$('surface').replaceChildren();$('surface').dataset.kind='';$('gameSelect').value=id;sync()}
function send(d){if(conn&&conn.open)try{conn.send(d)}catch{msg('Connection interrupted.')}}
function sync(){if(partyMode)return window.arcadeParty.sync();if(!state)return;if(state.winner&&!lastWinner){const isDraw=state.id==='uno'?state.drawGame||state.winner===-1||(state.players===2&&state.winner===3):state.winner===3;if(state.id==='uno'&&state.players>2){if(isDraw)unoDraws++;else unoWins[state.winner-1]=(unoWins[state.winner-1]||0)+1;session[isDraw?2:state.winner===1?0:1]++}else session[state.winner-1]++;lastWinner=state.winner;if(role==='solo')Profile.record(state.id,isDraw?'draws':state.winner===1?'wins':'losses',state.round);Visuals.sound(isDraw?'move':state.winner===1?'win':'lose')}shown=A.view(state,role==='local'?(state.id==='draw'?state.drawer:state.id==='battleship'?battleViewPlayer:state.turn):1);render();if(role==='host'&&ready)send({type:'state',s:A.view(state,2),session})}
function action(m,p){if(partyMode)return window.arcadeParty.action(m,p);if(!shown||!can())return;if(role==='solo'&&p>1)return;if(role==='guest'){send({type:'action',id:shown.id,round:shown.round,rev:shown.rev,sequence:++duelSequence,m});return}const previousTurn=state?.turn;if(A.apply(state,p||current(),m)){if(state.id==='uno'){unoPick=null;if(m.type==='draw'&&state.drawn!==null)unoPage=Math.floor((state.hands[previousTurn-1].length-1)/6);if(state.turn!==previousTurn){unoPage=0;if(role==='local'&&!state.winner)unoPass=true}}battleError='';if(state.id==='battleship'&&role==='local'&&((m.type==='ready'||m.type==='fire')&&!state.winner)){battlePass=true;battleViewPlayer=state.turn;}if(!['paddle','stroke','dir'].includes(m.type))Visuals.sound('move');selected=-1;if(role==='solo'&&!['pong','snake','reaction','draw'].includes(state.id))botAt=performance.now()+300;sync()}else if(state.id==='battleship'){battleError='That placement or move is not available.';render()}}
const roomAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function generateRoomCode(length=12){return Array.from(crypto.getRandomValues(new Uint8Array(length)),n=>roomAlphabet[n&31]).join('')}
function normalizeRoomCode(value){const code=String(value??'').trim().toUpperCase();return /^(?:[A-HJ-NP-Z2-9]{6}|[A-HJ-NP-Z2-9]{12}|[0-9A-F]{16})$/.test(code)?code:''}
function clearDuelDeadline(){
 clearTimeout(duelConnectTimer);
 duelConnectTimer=null
}
function duelJoinFailed(g,text){
 if(g!==gen)return;
 clearDuelDeadline();
 const wire=conn, signaling=peer;
 conn=null;ready=false;peer=null;
 try{wire?.close()}catch{}
 try{signaling?.destroy()}catch{}
 msg(text);render()
}
function connect(asHost,code,attempt=0){
 close();
 role=asHost?'host':'guest';room=code;session=[0,0,0];
 panel(true);$('roomText').textContent=room;
 msg('Connecting…');$('roomTools').hidden=false;
 $('gameSelect').disabled=!asHost;$('newRound').disabled=!asHost;
 if(!window.Peer){msg('Online library unavailable. Try local play.');return}
 const g=gen, peerId='thatboer-arcade-'+code.toLowerCase();
 let opened=false;
 try{
  const signaling=asHost?new window.Peer(peerId):new window.Peer();
  peer=signaling;
  duelConnectTimer=setTimeout(()=>{
   if(peer===signaling)duelJoinFailed(g,'Could not reach the room service. Check your network and try again.')
  },15000);
  signaling.on('error',e=>{
   if(g!==gen||peer!==signaling)return;
   if(asHost&&!opened&&e.type==='unavailable-id'){
    if(attempt<4){connect(true,generateRoomCode(),attempt+1);return}
    duelJoinFailed(g,'Could not reserve a room code. Return to the menu and try again.');return
   }
   const text=e.type==='peer-unavailable'?'Room not found. Check the code and ask your friend to keep the room open.':'Connection error: '+(e.type||'network');
   if(!opened||(!asHost&&!ready))duelJoinFailed(g,text);
   else msg(text)
  });
  signaling.on('disconnected',()=>{
   if(g===gen&&peer===signaling&&!signaling.destroyed)try{signaling.reconnect()}catch{}
  });
  signaling.on('open',()=>{
   if(g!==gen||peer!==signaling||opened)return;
   opened=true;clearDuelDeadline();
   if(asHost){msg('Room created · Invite a friend');newGame(id);return}
   try{bind(signaling.connect(peerId,{reliable:true}),g)}
   catch{duelJoinFailed(g,'Could not join the room. Check the code and try again.')}
  });
  if(asHost)signaling.on('connection',c=>{
   if(g!==gen||peer!==signaling){c.close();return}
   if(conn){
    const reject=()=>{c.send({type:'full'});setTimeout(()=>c.close(),150)};
    if(c.open)reject();else c.on('open',reject);
    return
   }
   bind(c,g)
  })
 }catch{duelJoinFailed(g,'Could not create connection.')}
 render()
}
function rematch(){if(partyMode)return window.arcadeParty.rematch();if(!shown?.winner)return;if(role==='guest'){if(ready&&conn?.open){send({type:'rematch',id:shown.id,round:shown.round});}return}newGame(shown.id)}
function boundedMessage(d,limit){
 if(!d||typeof d!=='object'||Array.isArray(d)||typeof d.type!=='string'||!d.type.length||d.type.length>32)return false;
 try{return JSON.stringify(d).length<=limit}catch{return false}
}
function bind(c,g){
 const detach=()=>{
  clearDuelDeadline();conn=null;ready=false;
  try{c.close()}catch{}
 };
 conn=c;duelSequence=0;clearDuelDeadline();
 duelConnectTimer=setTimeout(()=>{
  if(g!==gen||conn!==c||ready)return;
  detach();msg('Connection timed out. Check the code and network, then try again.');render()
 },15000);
 let lastSequence=0,windowStart=Date.now(),messages=0;
 const opened=()=>{
  if(g!==gen||conn!==c)return;
  if(role==='host'){
   clearDuelDeadline();ready=true;msg('Connected · You are Player 1');
   if(!state)newGame(id);
   sync()
  }else if(!ready)msg('Connected · Waiting for game…')
 };
 c.on('data',d=>{
  if(g!==gen||conn!==c||!boundedMessage(d,role==='host'?4096:700000))return;
  if(role==='host'){if(Date.now()-windowStart>=1000){windowStart=Date.now();messages=0}if(++messages>120)return}
  if(d.type==='full'&&role==='guest'){detach();msg('Room is full.');render();return}
  if(d.type==='battle-error'&&role==='guest'){battleError='That placement or move is not available.';render();return}
  if(role==='host'&&d.type==='rematch'){if(ready&&state?.winner&&d.id===state.id&&d.round===state.round)newGame(state.id);return}
  if(role==='host'&&d.type==='action'&&ready&&state&&d.id===state.id&&d.round===state.round&&d.m&&typeof d.m==='object'&&!Array.isArray(d.m)){
   if(!Number.isSafeInteger(d.sequence)||d.sequence<=lastSequence||!Number.isSafeInteger(d.rev)||d.rev<0||d.rev>state.rev)return;lastSequence=d.sequence;
   const realtime=['pong','snake','reaction','draw'].includes(state.id),placing=state.id==='battleship'&&state.phase==='placement';
   if((realtime||placing||d.rev===state.rev)&&A.apply(state,2,d.m)){selected=-1;sync()}else if(state.id==='battleship')send({type:'battle-error'})
  }else if(role==='guest'&&d.type==='state'&&A.validPlayerView(d.s,2)&&Array.isArray(d.session)&&d.session.length===3&&d.session.every(n=>Number.isSafeInteger(n)&&n>=0)){
   if(shown&&shown.round===d.s.round&&d.s.rev<shown.rev)return;
   if(!shown||shown.id!==d.s.id||shown.round!==d.s.round||d.s.rev>shown.rev)selected=-1;
   if(shown&&d.s.rev>shown.rev)battleError='';shown=d.s;id=shown.id;session=d.session;ready=true;clearDuelDeadline();msg('Connected · You are Player 2');render()
  }
 });
 c.on('close',()=>{if(g!==gen||conn!==c)return;clearTimeout(duelConnectTimer);duelConnectTimer=null;conn=null;ready=false;msg(role==='host'?'Friend disconnected · Share the invite to reconnect':'Disconnected · Return to menu and join again');render()});
 c.on('error',()=>{if(g===gen&&conn===c){detach();msg('Connection error.');render()}});
 c.on('open',opened);if(c.open)opened()
}
function online(){connect(true,generateRoomCode())}
$('host').onclick=online;$('join').onclick=()=>{const code=normalizeRoomCode($('code').value);if(!code){$('homeMessage').textContent='Enter a 6- or 12-character room code, or an older 16-character code.';return}connect(false,code)};
$('invite').onclick=async()=>{if(partyMode)return window.arcadeParty.invite();const u=new URL(location.href);u.search='?arcade='+room;try{await navigator.clipboard.writeText(u.href);msg('Invite copied!')}catch{prompt('Copy your invite:',u.href)}};
$('unoSeats').onchange=()=>{if((role==='solo'||role==='local')&&id==='uno'){session=[0,0,0];unoWins=[];unoDraws=0;newGame('uno')}};$('back').onclick=()=>partyMode?window.arcadeParty.back():home();$('search').oninput=renderCatalog;$('gameSelect').onchange=()=>{if(host())newGame($('gameSelect').value)};$('newRound').onclick=()=>{if(partyMode)window.arcadeParty.rematch();else if(host())newGame(id)};$('playAgain').onclick=rematch;
function grid(w,arr,click,format,extra){const el=document.createElement('div');el.className='grid';el.style.gridTemplateColumns='repeat('+w+', minmax(0,1fr))';arr.forEach((v,i)=>{const b=button(format?format(v,i):v?'●':'',()=>click(i),'cell');b.style.setProperty('--piece',colors[Math.abs(v)]||colors[0]);b.setAttribute('aria-label','Square '+(i+1)+(v?' occupied':''));if(extra)extra(b,v,i);el.append(b)});return el}
function text(t){const p=document.createElement('p');p.textContent=t;return p}
function gameNotice(title,detail,busy=false){
 const root=$('surface'),box=document.createElement('div');box.className='game-notice';
 box.setAttribute('role','status');box.setAttribute('aria-live','polite');box.setAttribute('aria-busy',String(busy));
 if(busy){const indicator=document.createElement('span');indicator.className='game-loading-indicator';indicator.setAttribute('aria-hidden','true');box.append(indicator)}
 const heading=document.createElement('strong');heading.textContent=title;box.append(heading,text(detail));
 root.replaceChildren(box);root.dataset.kind='';$('status').textContent=busy?'Loading':'Game unavailable'
}
function render(){
 updateGameTicker();
if(partyMode&&window.arcadeParty.beforeRender())return;
window.arcade3D?.begin(shown);
$('roundActions').hidden=!shown?.winner;$('game').dataset.activeTurn=shown&&!shown.winner&&!['pong','snake','reaction','draw'].includes(shown.id)?String(shown.turn):'';$('playAgain').disabled=role==='guest'&&!ready;
$('roomTools').hidden=role==='local'||role==='solo';$('difficultyWrap').hidden=role!=='solo';$('unoSeatWrap').hidden=!(shown?.id==='uno'&&(role==='solo'||role==='local'));$('game').dataset.unoMulti=String(shown?.id==='uno'&&shown.players>2);$('playerOneLabel').textContent=role==='solo'?'You':'Player 1';$('playerTwoLabel').textContent=role==='solo'?'Computer':'Player 2';$('roomText').textContent=room;$('roomRole').textContent=role==='host'?'Host · Room code':role==='guest'?'Guest · Room code':'Room code';$('gameSelect').disabled=role==='guest';$('newRound').disabled=role==='guest';if(!shown){$('gameName').textContent=role==='guest'||role==='host'?'Private room':names[id];$('surface').replaceChildren(text('Waiting for the game to load.'));$('status').textContent='Waiting for game';return}
const s=shown;$('gameRules').textContent=rules[s.id]||'';$('gameSelect').value=s.id;$('gameName').textContent=names[s.id];$('session1').textContent=session[0];$('session2').textContent=session[1];$('sessionD').textContent=session[2];
const isDraw=s.id==='uno'?s.drawGame||s.winner===-1||(s.players===2&&s.winner===3):s.winner===3;const winner=isDraw?'Draw':s.winner?(role==='solo'?(s.winner===1?'You win':'Computer wins'):'Player '+s.winner+' wins'):'';
$('roundResult').textContent=winner;$('game').dataset.game=s.id;$('game').style.setProperty('--game-accent',Visuals.accent(s.id));$('roundActions').dataset.outcome=isDraw?'draw':s.winner?(role==='local'?'win':s.winner===me()?'win':'lose'):'';$('resultMark').textContent=isDraw?'＝':s.winner?(role!=='local'&&s.winner!==me()?'×':'✓'):'';$('resultSummary').textContent=s.id==='uno'&&s.players>2?'Round points: '+s.points+' · '+(role==='local'?'Wins: '+unoWins.join(' / '):'Session '+session[0]+' : '+session[1])+' · '+unoDraws+' drawn':'Session '+session[0]+' : '+session[1]+' · '+session[2]+' drawn';
const realtime=['pong','snake','reaction','draw'].includes(s.id);$('status').textContent=winner||(!can()?'Waiting for friend':realtime?(role==='solo'&&s.id==='draw'?'Guess the computer’s sketch':'Ready to play'):(role==='solo'?(s.turn===1?'Your turn':'Computer’s turn'):'Player '+s.turn+'’s turn'+(role!=='local'?(current()===s.turn?' · Your turn':' · Opponent'):'')));
$('game').classList.toggle('round-complete',!!s.winner);$('status').classList.toggle('result',!!s.winner);$('status').classList.toggle('thinking',!s.winner&&role==='solo'&&s.turn===2&&!realtime);const root=$('surface');root.dataset.game=s.id;if(partyMode)window.arcadeParty.afterRender();if(s.id==='uno'){renderUno(root,s);window.arcade3D?.uno(root,s);return}if(['pong','snake','draw','golf','reaction'].includes(s.id)){renderSpecial(root,s);return}root.replaceChildren();root.dataset.kind='';root.className='surface';const enabled=can()&&!s.winner&&(role==='local'||me()===s.turn);
const make=(w,a,fn,fmt,extra)=>grid(w,a,i=>{if(enabled)fn(i)},fmt,(b,v,i)=>{b.disabled=!enabled;if(extra)extra(b,v,i)});
if(s.id==='classic'||s.id==='ultimate'){const big=document.createElement('div');big.className=s.id==='ultimate'?'ultimate':'classic';s.boards.forEach((a,b)=>{const mini=make(3,a,i=>action({b,i}),v=>v===1?'×':v===2?'○':'',(el,v)=>el.disabled=!enabled||!!v||!!s.claims[b]||(s.target!==-1&&s.target!==b));mini.classList.add('mini');mini.setAttribute('aria-label','Board '+(b+1));if(!s.claims[b]&&(s.target===-1||s.target===b))mini.classList.add('active');if(s.claims[b]&&s.id==='ultimate'){const overlay=document.createElement('span');overlay.className='claim';overlay.textContent=s.claims[b]===1?'×':s.claims[b]===2?'○':'·';overlay.style.color=colors[s.claims[b]]||'#aaa';mini.append(overlay)}big.append(mini)});root.append(big,text(s.id==='classic'?'Three in a row wins.':s.target<0?'Choose any open board.':'Play in board '+(s.target+1)));window.arcade3D?.tic(root,s)}
if(s.id==='connect'||s.id==='gomoku'){const w=s.id==='connect'?7:15;const el=make(w,s.a,i=>action({i:s.id==='connect'?i%7:i}),()=>'',(b,v,i)=>{if(v)b.classList.add('disc','disc-'+v);if(s.id==='gomoku')b.disabled=!enabled||!!v;else b.disabled=!enabled||!!s.a[i%7]});el.classList.add(s.id);root.append(el,text(s.id==='connect'?'Tap any column to drop a piece.':'Place five in a row.'));if(s.id==='connect')window.arcade3D?.connect(root,s,{enabled,move:i=>action({i})});else window.arcade3D?.discs(root,s)}
if(s.id==='reversi'){const el=make(8,s.a,i=>action({i}), ()=>'',(b,v,i)=>{b.disabled=!enabled||!A.flips(s.a,i,s.turn).length;if(v)b.classList.add('disc','disc-'+v);else if(!b.disabled)b.classList.add('legal')});el.classList.add('reversi-board');root.append(el,text('Player 1: '+s.a.filter(v=>v===1).length+' · Player 2: '+s.a.filter(v=>v===2).length));window.arcade3D?.discs(root,s)}
if(s.id==='checkers'||s.id==='chess'){
const chess=s.id==='chess'?A.chessGame(s):null;if(s.id==='chess'&&!chess){root.append(text('Chess library unavailable. Reload to retry.'));return}const flat=chess?chess.board().flat():null,vals=flat?flat.map(p=>p?(p.color==='w'?1:2):0):s.a||Array(64).fill(0);
const sq=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8)),idx=q=>'abcdefgh'.indexOf(q[0])+(8-Number(q[1]))*8;
const moves=chess?chess.moves({verbose:true}).map(m=>[idx(m.from),idx(m.to)]):A.checkMoves(s.a,s.turn,s.chain);
if(!chess&&s.chain>=0)selected=s.chain;
const from=new Set(moves.map(m=>m[0])),to=new Set(moves.filter(m=>m[0]===selected).map(m=>m[1]));
const el=make(8,vals,i=>{if(selected===i&&s.chain!==i){selected=-1;render();return}if(from.has(i)){selected=i;render();return}if(selected>=0&&to.has(i))action({i:selected,j:i,promotion:promotionChoice})},()=>'',(btn,v,i)=>{btn.classList.add((Math.floor(i/8)+i%8)%2?'dark-square':'light-square');if(i===selected)btn.classList.add('chosen');if(to.has(i))btn.classList.add('legal');btn.disabled=!enabled||!(from.has(i)||to.has(i));btn.setAttribute('aria-label',sq(i)+(flat&&flat[i]?' '+(v===1?'white':'black')+' '+({k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'}[flat[i].type]):v?' player '+Math.abs(v)+' '+(v<0?'king':'piece'):' empty'));if(v){const piece=document.createElement('span');piece.className='board-piece piece-'+Math.abs(v);if(flat)piece.innerHTML=chessPiece(flat[i].type,v);else piece.className+=' checker-piece'+(v<0?' crowned':'');btn.append(piece)}});
el.classList.add('checker',chess?'chess-board':'checkers-board');root.append(el,text(s.chain>=0?'Continue the capture with this piece.':chess&&chess.isCheck()?'Check. Select a legal move.':'Choose a piece, then a highlighted square.'));
if(chess){const label=document.createElement('label');label.className='promotion-control';label.textContent='Pawn promotion';let select=document.createElement('select');select.id='promotion';['q','r','b','n'].forEach((v,i)=>{let o=document.createElement('option');o.value=v;o.textContent=['Queen','Rook','Bishop','Knight'][i];select.append(o)});select.value=promotionChoice;select.onchange=()=>promotionChoice=select.value;label.append(select);root.append(label)}
window.arcade3D?.strategy(root,s,flat);
}

if(s.id==='dots'){const el=document.createElement('div');el.className='dots';for(let r=0;r<9;r++)for(let c=0;c<9;c++){let b=document.createElement('span');if(r%2===0&&c%2===0)b.className='dot';else if(r%2===1&&c%2===1){b.className='boxcell';b.style.background=colors[s.box[Math.floor(r/2)*4+Math.floor(c/2)]]}else{const axis=r%2===0?'h':'v',i=axis==='h'?(r/2)*4+Math.floor(c/2):Math.floor(r/2)*5+c/2,v=s[axis][i];b=button('',()=>action({axis,i}),'edge');b.disabled=!enabled||!!v;b.style.background=v?colors[v]:'#494052'}el.append(b)}root.append(el,text('Boxes: '+s.score[0]+' / '+s.score[1]));window.arcade3D?.dots(root,s)}
if(s.id==='battleship')renderBattle(root,s)

}
function chessPiece(type,p){
const paths={p:'M20 29 Q13 24 17 18 Q14 9 24 9 Q34 9 31 18 Q35 24 28 29 L32 36 H16 Z',r:'M13 10 H19 V15 H22 V10 H26 V15 H29 V10 H35 V21 L30 25 L32 36 H16 L18 25 L13 21Z',n:'M14 36 Q13 29 21 23 L15 24 L12 19 L23 9 L27 13 Q36 15 34 30 L32 36 Z',b:'M16 36 L19 28 Q11 23 24 10 Q37 23 29 28 L32 36 Z',q:'M14 36 L10 15 L19 24 L24 12 L29 24 L38 15 L34 36 Z',k:'M15 36 L19 28 Q11 20 24 18 Q37 20 29 28 L33 36 Z M24 7 V19 M18 12 H30'};
const fill=p===1?'#e7e5ee':'#303448',stroke=p===1?'#4d4c5f':'#d2cbe1';let details=type==='n'?'<circle cx="24" cy="17" r="1.5" fill="'+stroke+'"/>':type==='b'?'<path d="M24 15 L20 23" stroke="'+stroke+'" stroke-width="2"/>':type==='q'?'<circle cx="10" cy="14" r="2" fill="'+fill+'"/><circle cx="24" cy="11" r="2" fill="'+fill+'"/><circle cx="38" cy="14" r="2" fill="'+fill+'"/>':'';
return '<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="'+stroke+'" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="'+fill+'"><path d="'+paths[type]+'"/><rect x="12" y="35" width="24" height="6" rx="2"/></g>'+details+'</svg>'}
function shipArt(ship){
// Original fictional game tokens: distinct top-down silhouettes, not technical ship diagrams.
const w=ship.len*100,mid=w/2,carrier=ship.id==='carrier',destroyer=ship.id==='destroyer',frigate=ship.id==='submarine';
const hull=carrier?'M12 33 L28 22 H'+(w-82)+' Q'+(w-25)+' 26 '+(w-8)+' 50 Q'+(w-25)+' 74 '+(w-82)+' 78 H28 L12 67Z':'M15 38 Q27 24 49 24 H'+(w-90)+' Q'+(w-39)+' 26 '+(w-7)+' 50 Q'+(w-39)+' 74 '+(w-90)+' 76 H49 Q27 76 15 62Z';
let details;
if(carrier){details='<path d="M27 29 H'+(w-82)+' L'+(w-28)+' 42 V58 L'+(w-82)+' 71 H27 Z" fill="#454e59" stroke="#a4b5c2" stroke-width="1.5"/><path d="M42 50 H'+(w-45)+'" stroke="#d4dce2" stroke-dasharray="13 8" stroke-width="2"/><path d="M47 36 V64 M'+(w-93)+' 36 V64" stroke="#aab7c0" stroke-width="1.5"/><rect x="'+(mid+22)+'" y="21" width="43" height="16" rx="3" fill="#c4d0d7" stroke="#536c7f"/><rect x="'+(mid+32)+'" y="24" width="20" height="5" rx="1" fill="#6d879a"/>'}
else{const bridgeW=destroyer?36:frigate?48:62;details='<path d="M36 37 H'+(w-73)+' L'+(w-38)+' 50 L'+(w-73)+' 63 H36Z" fill="#a1b4c0" stroke="#647d8c"/><rect x="'+(mid-bridgeW/2)+'" y="34" width="'+bridgeW+'" height="32" rx="4" fill="#c4d0d7" stroke="#536c7f" stroke-width="1.5"/><rect x="'+(mid+bridgeW/2-15)+'" y="39" width="11" height="22" rx="2" fill="#526d83"/><path d="M'+(mid-8)+' 39 V61" stroke="#859aa9" stroke-width="2"/>';
if(!destroyer)details+='<circle cx="51" cy="50" r="'+(frigate?13:10)+'" fill="#647a8a" stroke="#c2d2da" stroke-width="1.5"/><path d="M44 50 H58 M51 43 V57" stroke="#c9d7de" stroke-width="1"/>';
if(!frigate&&!destroyer)details+='<rect x="'+(w-83)+'" y="42" width="27" height="16" rx="3" fill="#738c9d" stroke="#4b6679"/>';
}
return '<svg viewBox="0 0 '+(ship.dir==='v'?'100 '+w:w+' 100')+'" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g'+(ship.dir==='v'?' transform="translate(100 0) rotate(90)"':'')+'><path d="'+hull+'" fill="#263f50" stroke="#102531" stroke-width="4" transform="translate(0 4)"/><path d="'+hull+'" fill="#7d95a5" stroke="#c5d4dc" stroke-width="1.8"/>'+details+'<path d="M22 41 V59" stroke="#cbd8de" stroke-width="1.2" opacity=".7"/></g></svg>'}

function renderBattle(root,s){
const size=A.FLEET_SIZE,unit=100/size,count=A.SHIP_COUNT;const p=role==='local'?battleViewPlayer:me(),k=p-1,placing=s.phase==='placement',mine=s.placements[k]||[];if(placing){const chosen=mine.find(x=>x.id===battleSelected);if(chosen)battleDir=chosen.dir;}
$('status').textContent=s.winner?(s.winner===p?'Fleet victory':'Fleet defeated'):placing?(s.ready[k]?'Fleet locked. Waiting for opponent.':'Arrange your fleet'):(s.turn===p?'Choose a target':'Opponent’s turn');
if(role==='local'&&battlePass){window.arcade3D?.dispose();const cover=document.createElement('div');cover.className='fleet-pass';cover.append(text('Pass the device to Player '+p+'.'),button('Show my fleet',()=>{battlePass=false;battleSelected='carrier';battleDir='h';render()},'btn primary'));root.append(cover);return}
function dispatch(m){if(!can())return;action(m,p)}
function place(i){if(!Number.isInteger(i)||i<0||i>=size*size)return;dispatch({type:'place',shipId:battleSelected,row:Math.floor(i/size),col:i%size,dir:battleDir})}
function board(label,ships,shots,interactive,placement,kind='own'){const panel=document.createElement('section');panel.className='fleet-panel';panel.dataset.fleet=kind;const h=document.createElement('h3');h.textContent=label;panel.append(h);const board=document.createElement('div');board.className='fleet-grid';board.style.setProperty('--fleet-size',String(size));const cells=[];const coords=document.createElement('div');coords.className='fleet-coords';for(let i=0;i<size;i++){const col=document.createElement('span'),row=document.createElement('span');col.className='fleet-col';row.className='fleet-row';col.textContent=i+1;row.textContent='ABCDEFGHIJ'[i];col.style.left=(i*unit+unit/2)+'%';row.style.top=(i*unit+unit/2)+'%';coords.append(col,row)}for(let i=0;i<size*size;i++){let c=button('',()=>placement?place(i):dispatch({type:'fire',i}),'fleet-cell');c.disabled=!interactive||(shots&&!!shots[i]);c.setAttribute('aria-label','ABCDEFGHIJ'[Math.floor(i/size)]+(i%size+1)+(shots&&shots[i]===2?', hit':shots&&shots[i]===1?', miss':''));if(shots&&shots[i])c.classList.add(shots[i]===2?'hit':'miss');cells.push(c);board.append(c)}
const layer=document.createElement('div');layer.className='fleet-layer';for(const ship of ships){const token=document.createElement(placement?'button':'div');token.className='fleet-ship '+(ship.dir==='v'?'vertical':'horizontal')+(placement&&ship.id===battleSelected?' active':'');token.style.left=ship.col*unit+'%';token.style.top=ship.row*unit+'%';token.style.width=(ship.dir==='h'?ship.len:1)*unit+'%';token.style.height=(ship.dir==='v'?ship.len:1)*unit+'%';const inner=document.createElement('span');inner.className='ship-drawing';inner.innerHTML=shipArt(ship);token.append(inner);if(placement){token.type='button';token.setAttribute('aria-label',ship.name+', length '+ship.len);token.setAttribute('aria-pressed',String(ship.id===battleSelected));token.onclick=()=>{battleSelected=ship.id;battleDir=ship.dir;render()};token.onpointerdown=e=>{if(!interactive)return;const startX=e.clientX,startY=e.clientY;const bounds=board.getBoundingClientRect(),offsetCol=Math.floor((startX-bounds.left)*size/bounds.width)-ship.col,offsetRow=Math.floor((startY-bounds.top)*size/bounds.height)-ship.row;token.setPointerCapture?.(e.pointerId);token.classList.add('dragging');token.onpointermove=ev=>{token.style.transform='translate('+(ev.clientX-startX)+'px,'+(ev.clientY-startY)+'px)'};token.onpointercancel=()=>{token.style.transform='';token.classList.remove('dragging');token.onpointermove=null};token.onpointerup=ev=>{token.style.transform='';token.classList.remove('dragging');token.onpointermove=null;if(Math.hypot(ev.clientX-startX,ev.clientY-startY)<8)return;ev.preventDefault();token.onclick=null;const r=board.getBoundingClientRect(),x=Math.floor((ev.clientX-r.left)*size/r.width)-offsetCol,y=Math.floor((ev.clientY-r.top)*size/r.height)-offsetRow;if(x>=0&&x<size&&y>=0&&y<size){battleSelected=ship.id;battleDir=ship.dir;place(y*size+x)}else{battleError='Keep the entire ship inside the board.';render()}}}};layer.append(token)}
board.append(layer);if(shots){const marks=document.createElement('div');marks.className='fleet-marks';shots.forEach((v,i)=>{if(!v)return;const mark=document.createElement('span');mark.className=v===2?'hit':'miss';mark.style.left=(i%size*unit+unit/2)+'%';mark.style.top=(Math.floor(i/size)*unit+unit/2)+'%';marks.append(mark)});board.append(marks)}const frame=document.createElement('div');frame.className='fleet-frame';frame.append(coords,board);panel.append(frame);return panel}
if(placing){const editable=can()&&!s.ready[k];const ship=mine.find(x=>x.id===battleSelected)||mine[0];if(ship&&battleSelected!==ship.id){battleSelected=ship.id;battleDir=ship.dir}const controls=document.createElement('div');controls.className='fleet-controls';const rot=button('Rotate',()=>{if(!ship)return;const dir=ship.dir==='h'?'v':'h';battleDir=dir;dispatch({type:'place',shipId:ship.id,row:ship.row,col:ship.col,dir})});rot.disabled=!editable;const shuffle=button('Shuffle',()=>dispatch({type:'shuffle'}));shuffle.disabled=!editable;const lock=button('Lock fleet',()=>dispatch({type:'ready'}),'btn primary');lock.disabled=!editable;controls.append(rot,shuffle,lock);const layout=document.createElement('div');layout.className='fleet-setup';const sidebar=document.createElement('div');sidebar.className='fleet-sidebar';const heading=document.createElement('h3');heading.textContent='Fleet manifest';sidebar.append(heading);for(const item of mine){const line=button(item.name+' · '+item.len+' cells',()=>{battleSelected=item.id;battleDir=item.dir;render()},'fleet-manifest-item');line.disabled=!editable;line.setAttribute('aria-pressed',String(item.id===battleSelected));sidebar.append(line)}sidebar.append(controls,text('Drag a ship, or select it and tap a square. Rotate to change its orientation.'),text((s.ready[0]?'Fleet 1 ready':'Fleet 1 arranging')+' · '+(s.ready[1]?(role==='solo'?'Computer ready':'Fleet 2 ready'):'Fleet 2 arranging')));layout.append(board('Your fleet',mine,null,editable,editable),sidebar);root.append(layout)}
else{const wrap=document.createElement('div');wrap.className='fleet-battle';const enemy=s.winner?(s.placements[2-p]||[]):(s.sunk[k]||[]);wrap.append(board('My grid',mine,s.shots[2-p],false,false,'own'),board('Opposing grid',enemy,s.shots[k],can()&&!s.winner&&s.turn===p,false,'target'));const legend=document.createElement('div');legend.className='fleet-legend';for(const [kind,label] of [['miss','Water / miss'],['hit','Hit'],['ship','My ships']]){const item=document.createElement('span'),mark=document.createElement('i');mark.className='legend-mark '+kind;mark.setAttribute('aria-hidden','true');const name=document.createElement('span');name.textContent=label;item.append(mark,name);legend.append(item)}root.append(wrap,legend,text('Ships sunk: '+s.sunk[k].length+' / '+count+' · Your ships remaining: '+(count-s.sunk[2-p].length)))}
if(battleError){const error=text(battleError);error.className='fleet-error';error.setAttribute('role','alert');root.append(error)}
window.arcade3D?.battle(root,s,{player:p,editable:placing&&can()&&!s.ready[k],enabled:!placing&&can()&&!s.winner&&s.turn===p,selected:battleSelected,move:i=>placing?place(i):dispatch({type:'fire',i})});
}
function canvas(root,s){let c=$('arena');if(!c||root.dataset.kind!==s.id){root.replaceChildren();root.dataset.kind=s.id;c=document.createElement('canvas');c.id='arena';c.width=600;c.height=s.id==='snake'?480:300;root.append(c)}return c}
function unoFace(c,interactive){
 const el=document.createElement(interactive?'button':'div');el.className='uno-card';el.dataset.color=c.color||'wild';
 const marks={skip:'⊘',reverse:'⇄',draw2:'+2',wild:'W',draw4:'+4'},labels={skip:'Skip',reverse:'Reverse',draw2:'Draw two',wild:'Wild',draw4:'Wild draw four'},mark=marks[c.value]||c.value;
 const corner=document.createElement('span');corner.className='uno-corner';corner.textContent=mark;
 const face=document.createElement('span');face.className='uno-face';face.textContent=mark;
 const caption=document.createElement('span');caption.className='uno-caption';caption.textContent=c.color||labels[c.value];
 el.append(corner,face,caption);el.setAttribute('aria-label',(c.color?c.color+' ':'')+(labels[c.value]||c.value));return el
}
function renderUno(root,s){
 root.replaceChildren();root.dataset.kind='uno';root.className='surface';
 const p=role==='local'?s.turn:me(),hand=s.hands[p-1]||[],counts=s.counts;
 const table=document.createElement('div');table.className='uno-table';
 const seats=document.createElement('div');seats.className='uno-seats';
 counts.forEach((n,i)=>{const seat=document.createElement('span');seat.className='uno-seat';seat.dataset.active=String(s.turn===i+1);seat.textContent=(role==='solo'?(i===0?'You':'CPU '+i):'P'+(i+1))+' · '+n;seats.append(seat)});table.append(seats);
 const center=document.createElement('div');center.className='uno-center';
 const deck=document.createElement('div');deck.className='uno-card uno-back';deck.textContent='BOER';deck.setAttribute('aria-label','Draw pile: '+s.deckCount+' cards');
 const pile=document.createElement('div');pile.className='uno-pile';pile.append(deck,unoFace(A.unoCard(s.discard[0]),false));
 const color=document.createElement('span');color.className='uno-color';color.dataset.color=s.color;color.textContent=s.color.toUpperCase()+' · '+s.deckCount+' in deck · '+(s.direction===1?'↻':'↺');center.append(pile,color);table.append(center);
 const info=text(s.last);info.className='uno-notice';table.append(info);
 if(role==='local'&&unoPass&&!s.winner){table.append(button('Player '+p+': reveal hand',()=>{unoPass=false;render()},'btn primary'));root.append(table);return}
 const enabled=can()&&!s.winner&&s.turn===p;
 const label=text((role==='local'?'Player '+p+' hand':'Your hand')+' · '+hand.length+' cards');label.className='uno-hand-label';table.append(label);
 const pageCount=Math.max(1,Math.ceil(hand.length/6));unoPage=Math.max(0,Math.min(unoPage,pageCount-1));
 const cards=document.createElement('div');cards.className='uno-hand';
 for(const id of hand.slice(unoPage*6,unoPage*6+6)){
  const c=A.unoCard(id),b=unoFace(c,true);b.disabled=!enabled||!A.unoCanPlay(s,p,id);b.onclick=()=>{if(c.color){unoPick=null;action({type:'play',card:id})}else{unoPick=id;render()}};cards.append(b)
 }
 table.append(cards);
 const tools=document.createElement('div');tools.className='uno-controls';
 if(unoPick!==null&&enabled&&A.unoCanPlay(s,p,unoPick)){
  for(const color of A.unoColors){const b=button(color,()=>{const id=unoPick;unoPick=null;action({type:'play',card:id,color})},'btn uno-choose');b.dataset.color=color;tools.append(b)}
  tools.append(button('Cancel',()=>{unoPick=null;render()}));
 }else{
  unoPick=null;const prev=button('‹',()=>{unoPage--;render()},'btn uno-page');prev.disabled=unoPage===0;prev.setAttribute('aria-label','Previous cards');
  const next=button('›',()=>{unoPage++;render()},'btn uno-page');next.disabled=unoPage>=pageCount-1;next.setAttribute('aria-label','Next cards');
  const draw=button(s.drawn!==null?'Pass':'Draw card',()=>action({type:s.drawn!==null?'pass':'draw'}),'btn primary');draw.disabled=!enabled;
  const page=document.createElement('span');page.textContent=(unoPage+1)+' / '+pageCount;tools.append(prev,page,next,draw)
 }
 table.append(tools);root.append(table)
}

function arenaPoint(e,c){const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height].map(v=>Math.max(0,Math.min(1,v)))}
function renderSpecial(root,s){if(root.dataset.kind!==s.id){root.replaceChildren();root.dataset.kind=s.id}if(s.id==='reaction'){root.replaceChildren();const b=button(s.phase==='go'?'TAP NOW!':s.phase==='wait'?'WAIT…':s.phase==='done'?'ROUND OVER':'Start duel',()=>{if(s.phase==='idle')action({type:'start'});else if(role!=='local')action({type:'hit'})},'reaction '+s.phase);b.disabled=!!s.winner||!can()||(s.phase==='idle'&&role!=='local'&&!!s.starter&&me()!==s.starter);root.append(b);if(role==='local'&&['wait','go'].includes(s.phase)){root.append(button('Player 1 tap',()=>action({type:'hit'},1)),button('Player 2 tap',()=>action({type:'hit'},2)))}root.append(text(s.ms!=null?'Reaction: '+s.ms+' ms':'A false start loses the round. Network delay affects online results.'));window.arcade3D?.arena(root,s);return}
const c=canvas(root,s),ctx=c.getContext('2d');ctx.fillStyle='#17131f';ctx.fillRect(0,0,c.width,c.height);const circle=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()};
if(s.id==='pong'){ctx.strokeStyle='#4e3a64';ctx.setLineDash([6,10]);ctx.beginPath();ctx.moveTo(300,0);ctx.lineTo(300,300);ctx.stroke();ctx.setLineDash([]);s.y.forEach((y,i)=>{ctx.fillStyle=colors[i+1];ctx.fillRect(i?576:10,y-29,14,58)});circle(s.ball[0],s.ball[1],8,'#fff');c.onpointermove=(e,point=arenaPoint(e,c))=>{if(!s.running||!can()||performance.now()-lastPaddle<30)return;lastPaddle=performance.now();action({type:'paddle',y:point[1]*300},role==='local'?(point[0]<.5?1:2):me())}}
if(s.id==='snake'){ctx.fillStyle='#201929';for(let x=0;x<20;x++)for(let y=0;y<16;y++)ctx.fillRect(x*30+1,y*30+1,28,28);s.snakes.forEach((a,p)=>{ctx.fillStyle=colors[p+1];a.forEach(([x,y],i)=>{ctx.fillStyle=i===0?colors[p+1]:p===0?'#8050b6':'#338c8c';ctx.fillRect(x*30+2,y*30+2,26,26)});ctx.fillStyle='#15141c';const [hx,hy]=a[0];ctx.fillRect(hx*30+10,hy*30+10,4,4);ctx.fillRect(hx*30+17,hy*30+10,4,4)});circle(s.food[0]*30+15,s.food[1]*30+15,9,'#f9cb64')}
if(s.id==='draw'){ctx.fillStyle='#f1eaf8';ctx.fillRect(0,0,600,300);ctx.strokeStyle='#35214e';ctx.lineWidth=4;ctx.lineCap='round';for(const [x,y,x2,y2] of s.strokes){ctx.beginPath();ctx.moveTo(x*600,y*300);ctx.lineTo(x2*600,y2*300);ctx.stroke()}const canDraw=role==='local'?localDrawer:me()===s.drawer;c.onpointerdown=(e,p=arenaPoint(e,c))=>{if(canDraw&&!s.winner){e.currentTarget.setPointerCapture(e.pointerId);lastDraw=p}};c.onpointermove=(e,p=arenaPoint(e,c))=>{if(!lastDraw||!canDraw)return;action({type:'stroke',points:[...lastDraw,...p]},s.drawer);lastDraw=p};c.onpointerup=c.onpointercancel=()=>lastDraw=null}
if(s.id==='golf'){ctx.fillStyle='#244d3e';ctx.fillRect(0,0,600,300);ctx.strokeStyle='#578b67';ctx.lineWidth=8;ctx.strokeRect(4,4,592,292);circle(...s.hole,14,'#101018');s.balls.forEach(([x,y],p)=>circle(x,y,9,colors[p+1]));c.onpointerdown=(e,p=arenaPoint(e,c))=>{if(s.winner||!can()||role!=='local'&&me()!==s.turn)return;const x=p[0]*600,y=p[1]*300,[bx,by]=s.balls[s.turn-1];action({angle:Math.atan2(y-by,x-bx),power:Math.max(5,Math.min(250,Math.hypot(x-bx,y-by)*.55))})}}
let controls=$('specialControls');if(!controls){controls=document.createElement('div');controls.id='specialControls';root.append(controls)}
if(s.id==='pong'||s.id==='snake'){if(controls.dataset.phase!==String(s.running)||!s.running){controls.replaceChildren();controls.dataset.phase=String(s.running);if(!s.running&&!s.winner)controls.append(button('Start',()=>action({type:'start'},me()),'btn primary'));if(s.id==='snake'&&s.running){for(const p of role==='local'?[1,2]:[me()]){const row=document.createElement('div');row.className='controls';row.append(text('P'+p));['Up','Right','Down','Left'].forEach((d,i)=>row.append(button(d,()=>action({type:'dir',i},p))));controls.append(row)}}}let info=$('arcadeInfo');if(!info){info=text('');info.id='arcadeInfo';controls.append(info)}info.textContent='Score '+s.score.join(' : ')+(s.id==='pong'?' · Move pointer or use W/S and arrow keys':' · WASD and arrow keys')}
if(s.id==='draw'){if(!controls.children.length){const line=text('');line.id='wordLine';const input=document.createElement('input');input.id='guess';input.maxLength=32;input.placeholder='Your guess';controls.append(line,input,button('Guess',()=>{action({type:'guess',text:input.value},role==='solo'?1:2);input.value=''}),button('Clear drawing',()=>action({type:'clear'},s.drawer)),button('Pass to guesser / drawer',()=>{localDrawer=!localDrawer;render()}))}const drawing=role==='local'?localDrawer:me()===s.drawer;$('wordLine').textContent=s.winner?'Word: '+s.word:drawing?'Draw: '+s.word:'Guess the drawing · '+s.guesses+'/10 guesses';$('guess').hidden=drawing;controls.children[2].hidden=drawing;controls.children[3].hidden=!drawing;controls.children[4].hidden=role!=='local'}
if(s.id==='golf'){controls.textContent='Strokes '+s.strokes.join(' : ')+' · Tap a point to aim and putt.'}
window.arcade3D?.arena(root,s,c);
}
document.addEventListener('keydown',e=>{if(screen!=='game'||!shown||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&['snake','pong'].includes(shown.id)){e.preventDefault();keys.add(k);if(shown.id==='snake'){let map={w:0,d:1,s:2,a:3,arrowup:0,arrowright:1,arrowdown:2,arrowleft:3};action({type:'dir',i:map[k]},role==='local'?(k.startsWith('arrow')?2:1):me())}}});document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
function tickGame(){if(!shown||screen!=='game'||!can())return;if(shown.id==='pong'&&shown.running){for(const p of role==='local'?[1,2]:[me()]){const u=role==='local'&&p===2?'arrowup':'w',d=role==='local'&&p===2?'arrowdown':'s';const delta=(keys.has(d)?7:0)-(keys.has(u)?7:0)+(role!=='local'?((keys.has('arrowdown')?7:0)-(keys.has('arrowup')?7:0)):0);if(delta)action({type:'paddle',y:shown.y[p-1]+delta},p)}}if(partyMode){window.arcadeParty.tick();return}if(host()&&state){const now=performance.now(),delay=state.id==='snake'?145:state.id==='pong'?30:35;if(now-lastTick>=delay){lastTick=now;let dirty=false;if(role==='solo'&&!state.winner){const level=$('difficulty').value,realLevel=level==='expert'?'hard':level;let m=null;if(state.id==='uno'&&state.turn>1&&now>=botAt){const actor=state.turn;const move=Bots.turn(A.view(state,actor),level);botAt=now+320;if(move)dirty=A.apply(state,actor,move)||dirty;}else if(state.id==='pong'&&state.running)m=Bots.pong(state,realLevel,now);else if(state.id==='snake'&&state.running)m=Bots.snake(state,realLevel);else if(state.id==='reaction'&&state.phase==='go'&&Date.now()-state.started>=(realLevel==='easy'?620:realLevel==='medium'?390:240))m={type:'hit'};else if(state.id==='draw'&&botIndex<botSketch.length&&now>=botAt){m={type:'stroke',points:botSketch[botIndex++]};botAt=now+(level==='easy'?120:level==='medium'?220:340)}else if(!['pong','snake','reaction','draw','uno'].includes(state.id)&&state.turn===2&&now>=botAt&&(state.id!=='battleship'||state.phase==='battle')){m=chooseSoloBot(state.id==='battleship'?A.view(state,2):state,level);botAt=now+320}if(m)dirty=A.apply(state,2,m)||dirty}const ticked=A.tick(state);if(dirty||ticked)sync()}}}
renderCatalog();renderProfile();const code=normalizeRoomCode(new URLSearchParams(location.search).get('arcade'));if(code){$('code').value=code;$('homeMessage').textContent='Your friend invited you. Tap Join room.'}
