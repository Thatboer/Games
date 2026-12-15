const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {Chess}=require('chess.js');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const ids=[...read('index.html').matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const source=["arcade-engine.js","arcade-bots.js","arcade-art-v2.js","arcade-visuals.js","arcade-profile.js","arcade-ui.js"].map(read).join('\n');
const harness="let nodes=new Map(),interval,now=0;class Node{constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.style={setProperty(){}};this.classList={add(){},toggle(){}};this.value='';this.hidden=false;this.textContent='';this.checked=false;this.attrs={};}append(...v){this.children.push(...v)}replaceChildren(...v){this.children=v}setAttribute(k,v){this.attrs[k]=v}addEventListener(){}querySelectorAll(){return this.children}getContext(){return new Proxy({},{get:()=>()=>{},set:()=>true})}getBoundingClientRect(){return {left:0,top:0,width:400,height:400}}};ids.forEach(i=>nodes.set(i,new Node()));for(const category of ['all','strategy','arcade','casual','favorites']){const n=new Node('button');n.dataset.category=category;nodes.get('filters').append(n)}const document={getElementById:id=>{if(nodes.has(id))return nodes.get(id);function walk(x){if(x.id===id)return x;for(const c of x.children){if(c&&typeof c==='object'){const z=walk(c);if(z)return z}}}for(const x of nodes.values()){const z=walk(x);if(z)return z}return null},createElement:t=>new Node(t),addEventListener(){}};const window={addEventListener(){},localStorage:{data:null,getItem(){return this.data},setItem(k,v){this.data=v}}},location={search:'',pathname:'/Games/'},history={replaceState(){}},performance={now:()=>now},crypto={randomUUID:()=>String(Math.random())},setInterval=f=>(interval=f,1),clearInterval=()=>{interval=null},URLSearchParams=class{get(){return null}};nodes.get('search').value='';";
const scenarios="\nconst check=(v,m)=>{if(!v)throw Error(m)};\nlet results=[];\nfor(const k of Object.keys(names)){startLocal(k,'solo');check(shown&&shown.id===k,'solo initialization '+k);if(k==='battleship'){check(state.ready[1]&&!state.ready[0]&&shown.placements[1]===null,'solo fleet');const destroyer=state.placements[0][3];check(shipArt({...destroyer,dir:'v'}).includes('rotate(90)'),'vertical SVG');check(shipArt({...destroyer,dir:'h'}).includes('<svg'),'horizontal SVG');action({type:'shuffle'},1);action({type:'ready'},1);check(state.phase==='battle','solo phase');action({type:'fire',i:0},1);now+=1000;interval();check(state.shots[1].filter(Boolean).length===1,'bot attacks')}\nelse if(k==='draw'){now+=1000;interval();check(state.strokes.length===1&&shown.word===null,'draw view');action({type:'guess',text:state.word},1);check(state.winner===1,'guess')}\nelse if(k==='reaction'){action({type:'start'});state.goAt=Date.now()-1500;now+=1000;interval();now+=1000;interval();check(state.winner===2,'reaction bot')}\nelse if(k==='pong'||k==='snake'){action({type:'start'},1);now+=1000;interval();check(state.rev>=3,'realtime '+k)}\nelse if(k==='uno'){check(state.players===2&&shown.hands[1]===null,'private card hand');state.turn=2;sync();now+=1000;interval();check(state.rev>=1,'card bot responds')}\nelse{let m=k==='golf'?{angle:0,power:100}:Bots.moves(state)[0];action(m);now+=1000;interval();check(state.rev>=2,'bot response '+k)}results.push(k)}\nstartLocal('battleship','local');check(battleViewPlayer===1&&shown.placements[1]===null,'local privacy P1');action({type:'ready'},1);check(battlePass&&battleViewPlayer===2,'handoff P2');check(shown.placements[0]===null,'P1 concealed');battlePass=false;render();action({type:'ready'},2);check(battlePass&&battleViewPlayer===1&&state.phase==='battle','handoff P1');battlePass=false;render();action({type:'fire',i:0},1);check(battlePass&&battleViewPlayer===2,'shot handoff');check(shown.placements[0]===null,'battle privacy');\nreturn {games:results,localHandoff:'passed',shipGeometry:'passed'};";
test('all fifteen solo UI paths, ship geometry and local fleet privacy',()=>new Function('ids','Chess',harness+source+scenarios)(ids,Chess));

test('room codes use a longer secure duel code and retain legacy invites',()=>new Function('ids','Chess',harness+source+`
crypto.getRandomValues=a=>{for(let i=0;i<a.length;i++)a[i]=[0,7,8,22,23,31][i%6];return a};
const check=(condition,message)=>{if(!condition)throw Error(message)};
const sampleCode=generateRoomCode();check(sampleCode.length===12&&/^[A-HJ-NP-Z2-9]{12}$/.test(sampleCode),'12 character duel code');
check(new Set(roomAlphabet).size===32,'uniform alphabet');
check(normalizeRoomCode('  k7m2qx  ')==='K7M2QX','case insensitive');
check(normalizeRoomCode('K7M2QXK7M2QX')==='K7M2QXK7M2QX','12 character code');
check(normalizeRoomCode('0123456789abcdef')==='0123456789ABCDEF','legacy code');
for(const bad of ['','ABCDE','ABCDEF7','I0O1AB','AB-CDE','K7M2QXK7M2Q','<script>'])check(normalizeRoomCode(bad)==='','invalid '+bad);
let peers=[];class Peer{constructor(id){this.id=id;this.handlers={};peers.push(this)}on(event,fn){this.handlers[event]=fn}destroy(){this.destroyed=true}connect(id){this.target=id;return {on(){}}}}
window.Peer=Peer;
online();check(room===sampleCode&&peers[0].id==='thatboer-arcade-'+sampleCode.toLowerCase(),'host code');
const first=peers[0];crypto.getRandomValues=a=>a.fill(31);first.handlers.error({type:'unavailable-id'});
check(first.destroyed&&room==='999999999999'&&peers.length===2,'collision retry');
first.handlers.open();check(peers.length===2,'stale callback ignored');
peers[1].handlers.open();check(state&&role==='host','room opened');
home();nodes.get('code').value='k7m2qx';nodes.get('join').onclick();peers.at(-1).handlers.open();check(peers.at(-1).target==='thatboer-arcade-k7m2qx','join short code');
home();nodes.get('code').value='0123456789abcdef';nodes.get('join').onclick();peers.at(-1).handlers.open();check(peers.at(-1).target==='thatboer-arcade-0123456789abcdef','legacy join');
`)(ids,Chess));

test('duel deadlines cover signaling, the data channel and the first valid game state',()=>new Function('ids','Chess',harness+source+`
const check=(condition,message)=>{if(!condition)throw Error(message)};
const nativeSetTimeout=globalThis.setTimeout,nativeClearTimeout=globalThis.clearTimeout;
let callback=null,delay=0,cleared=false;
globalThis.setTimeout=(fn,ms)=>{callback=fn;delay=ms;return 47};
globalThis.clearTimeout=id=>{if(id===47)cleared=true};
try{
 startLocal('classic','local');role='guest';let events={},closed=false;
 const wire={on(event,fn){events[event]=fn},close(){closed=true;events.close?.()}};
 bind(wire,gen);check(delay===15000,'connection deadline');callback();
 check(closed&&conn===null,'stalled connection closed');
 check(nodes.get('message').textContent.includes('timed out'),'timeout explained to player');
 startLocal('classic','local');role='guest';events={};cleared=false;
 const openedWire={on(event,fn){events[event]=fn},close(){}};
 bind(openedWire,gen);events.open();check(duelConnectTimer===47,'deadline stays active while waiting for the first game state');
 const initial=A.fresh('classic');initial.round='new';
 events.data({type:'state',s:A.view(initial,2),session:[0,0,0]});
 check(cleared&&duelConnectTimer===null&&ready,'deadline cleared after the first valid state');
 startLocal('classic','local');role='host';events={};
 const silentWire={on(event,fn){events[event]=fn},close(){}};
 bind(silentWire,gen);callback();check(conn===null&&!ready,'a close without a close event still releases the host seat');
 window.Peer=class Peer{
  constructor(){this.events={}}
  on(event,fn){this.events[event]=fn}
  destroy(){this.destroyed=true}
 };
 connect(true,'ABCDEF');const stalled=peer;callback();
 check(stalled.destroyed&&peer===null,'stalled signaling gets torn down');
 stalled.events.open();
 check(state===null&&nodes.get('message').textContent.includes('room service'),'late signaling callback cannot revive the room');
 home();
}finally{globalThis.setTimeout=nativeSetTimeout;globalThis.clearTimeout=nativeClearTimeout}
`)(ids,Chess));

test('solo hidden-information bots receive only their own player view',()=>new Function('ids','Chess',harness+source+`
const check=(condition,message)=>{if(!condition)throw Error(message)};
const original= Bots.turn,received=[];
Bots.turn=(view,level)=>{received.push(view);return original(view,level)};
try{
 startLocal('uno','solo');state.turn=2;botAt=0;now+=1000;tickGame();
 check(received[0]?.id==='uno'&&received[0].hands[0]===null&&Array.isArray(received[0].hands[1]),'UNO bot sees only its own hand');
 startLocal('battleship','solo');A.apply(state,1,{type:'shuffle'});A.apply(state,1,{type:'ready'});state.turn=2;botAt=0;now+=1000;tickGame();
 const fleetView=received.find(view=>view.id==='battleship');
 check(fleetView&&fleetView.placements[0]===null&&Array.isArray(fleetView.placements[1]),'Battleship bot cannot see the human fleet');
}finally{Bots.turn=original}
`)(ids,Chess));

test('round-end rematch works across all games and preserves session score; guest requests are round-scoped',()=>new Function('ids','Chess',harness+source+`
const verify=(v,m)=>{if(!v)throw Error(m)};
for(const k of Object.keys(names)){startLocal(k,'local');verify(nodes.get('roundActions').hidden,'hidden during '+k);state.winner=1;sync();verify(!nodes.get('roundActions').hidden,'shown after '+k);const previousRound=state.round;nodes.get('playAgain').onclick();verify(state.id===k&&!state.winner&&state.round!==previousRound,'fresh '+k);verify(session[0]===1&&nodes.get('roundActions').hidden,'score retained '+k)}
startLocal('classic','local');role='host';ready=true;const events={};const wire={open:true,on(event,fn){events[event]=fn},send(){}};bind(wire,gen);state.winner=3;sync();const completed=state.round;events.data({type:'rematch',id:'classic',round:'stale'});verify(state.round===completed,'ignore stale');events.data({type:'rematch',id:'classic',round:completed});verify(state.round!==completed&&session[2]===1&&!state.winner,'remote rematch');const active=state.round;events.data({type:'rematch',id:'classic',round:completed});verify(state.round===active,'duplicate ignored');
role='guest';ready=true;shown={...A.view(state,2),winner:1};let sent=null;conn={open:true,send(d){sent=d}};render();nodes.get('playAgain').onclick();verify(sent?.type==='rematch'&&sent.round===shown.round&&sent.id==='classic','guest requests rematch');ready=false;render();verify(nodes.get('playAgain').disabled,'disconnected guest disabled');
`)(ids,Chess));

test('legacy duel accepts valid actor-bound moves once and rejects malformed or stale guest state',()=>new Function('ids','Chess',harness+source+`
const verify=(v,m)=>{if(!v)throw Error(m)};
startLocal('draw','local');role='host';ready=true;state.drawer=2;sync();
const events={},sent=[];const wire={open:true,on(event,fn){events[event]=fn},send(d){sent.push(d)}};bind(wire,gen);events.open();
const move={type:'action',id:'draw',round:state.round,rev:state.rev,sequence:1,m:{type:'stroke',points:[0,0,1,1]}};
events.data({...move,sequence:undefined});verify(state.strokes.length===0,'missing sequence rejected');events.data({...move,rev:state.rev+100});verify(state.strokes.length===0,'future revision rejected');events.data(move);verify(state.strokes.length===1,'valid stroke');events.data(move);verify(state.strokes.length===1,'duplicate rejected');
events.data({...move,sequence:2,round:'stale'});verify(state.strokes.length===1,'stale round rejected');
events.data({...move,sequence:2,m:{type:'stroke',points:[0,0,1,1],junk:'x'.repeat(5000)}});verify(state.strokes.length===1,'oversized message rejected');
events.data({...move,sequence:2});verify(state.strokes.length===2,'valid second stroke');
role='guest';shown=null;events.data({type:'state',s:{id:'classic',round:'x',rev:1},session:[0,0,0]});verify(shown===null,'malformed state rejected');
const valid=A.fresh('classic');valid.round='ok';events.data({type:'state',s:A.view(valid,2),session:[0,0,0]});verify(shown?.id==='classic','valid snapshot accepted');
events.data({type:'state',s:{...shown,rev:-1},session:[0,0,0]});verify(shown.rev===0,'invalid revision ignored');
`)(ids,Chess));

test('casual levels preserve previous XP, reduce outcome gap and unlock tier names',()=>{
 const make=new Function(read('arcade-profile.js')+'\nreturn createArcadeProfile')();
 const p=make(null,['classic']);for(let i=0;i<20;i++)p.record('classic','losses','loss'+i);
 assert.equal(p.progression().xp,300);assert.equal(p.progression().level,4);assert.equal(p.progression().tier,'Rookie');
 for(let i=0;i<4;i++)p.record('classic','wins','win'+i);
 assert.equal(p.progression().level,5);assert.equal(p.progression().tier,'Regular');
});

test('game ticks are scheduled only while a round is playable',()=>new Function('ids','Chess',harness+source+`
 if(interval)throw Error('Home should not run a game tick');
 startLocal('classic','local');
 if(typeof interval!=='function')throw Error('A playable round needs a game tick');
 const activeTick=interval;
 render();
 if(interval!==activeTick)throw Error('Rendering should preserve the active ticker');
 for(const i of [0,3,1,4,2])action({b:0,i});
 if(!state.winner||interval!==null)throw Error('A finished round should stop game ticks');
 newGame('classic');
 if(typeof interval!=='function')throw Error('A rematch should restart game ticks');
 home();
 if(interval!==null)throw Error('Leaving a game should stop game ticks');
`)(ids,Chess));
