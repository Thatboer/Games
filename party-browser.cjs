const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.join(__dirname,u.pathname==='/'?'index.html':u.pathname.slice(1));if(!p.startsWith(__dirname+path.sep)){res.writeHead(403);return res.end()}fs.readFile(p,(err,data)=>{if(err){res.writeHead(404);return res.end()}res.setHeader('Content-Type',types[path.extname(p)]||'text/plain');res.end(data)})});
/* Mock the transport, not the room implementation. Distinct tabs exchange serialized messages through BroadcastChannel. */
const peerMock=String.raw`
(()=>{const bus=new BroadcastChannel('arcade-party-browser'),peers=new Map();
class Events{constructor(){this.events={}}on(k,fn){(this.events[k]||(this.events[k]=[])).push(fn);return this}emit(k,x){for(const f of this.events[k]||[])f(x)}}
class Conn extends Events{constructor(p,remote,id){super();this.p=p;this.remote=remote;this.id=id;this.open=false}send(data){if(this.open)bus.postMessage({to:this.remote,from:this.p.id,kind:'data',id:this.id,data})}close(){if(!this.open)return;this.open=false;bus.postMessage({to:this.remote,from:this.p.id,kind:'close',id:this.id});this.emit('close')}}
class Peer extends Events{constructor(id){super();this.id=id||crypto.randomUUID();this.wires=new Map();this.destroyed=false;peers.set(this.id,this);window.testPeer=this;setTimeout(()=>this.emit('open',this.id),0)}connect(remote){const id=crypto.randomUUID(),c=new Conn(this,remote,id);this.wires.set(id,c);setTimeout(()=>bus.postMessage({to:remote,from:this.id,kind:'connect',id}),0);return c}reconnect(){}destroy(){this.destroyed=true;for(const c of this.wires.values())c.close();peers.delete(this.id)}}
bus.onmessage=e=>{const m=e.data,p=peers.get(m.to);if(!p)return;let c=p.wires.get(m.id);if(m.kind==='connect'){c=new Conn(p,m.from,m.id);p.wires.set(m.id,c);p.emit('connection',c);c.open=true;c.emit('open');bus.postMessage({to:m.from,from:p.id,kind:'accept',id:m.id});return}if(!c)return;if(m.kind==='accept'){c.open=true;c.emit('open')}else if(m.kind==='data')c.emit('data',m.data);else if(m.kind==='close'){c.open=false;c.emit('close')}};window.Peer=Peer;})();
`;
(async()=>{let browser;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});const errors=[];
await context.route('**/vendor/peerjs.min.js',r=>r.fulfill({contentType:'application/javascript',body:peerMock}));
await context.route('https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js',r=>r.fulfill({path:path.join(path.dirname(require.resolve('chess.js')),'../esm/chess.js'),contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
await context.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',r=>{const file=path.basename(new URL(r.request().url()).pathname);return r.fulfill({path:path.join(path.dirname(require.resolve('three')),file),contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
await context.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm',r=>r.abort());
async function tab(target=url){const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(target);await p.locator('#catalog .tile').first().waitFor();return p}
const duelHost=await tab();
await duelHost.locator('#host').click();
await duelHost.getByText('Room created · Invite a friend',{exact:true}).waitFor();
const duelCode=await duelHost.locator('#roomText').textContent();
assert.match(duelCode,/^[A-HJ-NP-Z2-9]{12}$/);
const duelGuest=await tab(url+'/?arcade='+duelCode);
assert.equal(await duelGuest.locator('#code').inputValue(),duelCode);
await duelGuest.locator('#join').click();
await duelGuest.getByText('Connected · You are Player 2',{exact:true}).waitFor();
await duelHost.locator('.classic .cell').nth(0).click();
await duelGuest.waitForFunction(()=>shown?.boards[0][0]===1);
await duelGuest.locator('.classic .cell').nth(4).click();
await duelHost.waitForFunction(()=>shown?.boards[0][4]===2);
await duelGuest.locator('#back').click();
await duelHost.getByText('Friend disconnected · Share the invite to reconnect',{exact:true}).waitFor();
await duelGuest.locator('#code').fill(duelCode);
await duelGuest.locator('#join').click();
await duelGuest.getByText('Connected · You are Player 2',{exact:true}).waitFor();
assert.equal(await duelGuest.evaluate(()=>shown.boards[0][4]),2);
await duelGuest.close();await duelHost.close();
const host=await tab();await host.locator('#partyHost').click();await host.getByRole('button',{name:'Start game',exact:true}).waitFor();const code=await host.locator('#roomText').textContent();assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/);
await host.getByRole('button',{name:'Invite friends',exact:true}).waitFor();
await host.locator('#view3D').click();await host.locator('.three-lobby-stage canvas').waitFor();
await host.getByRole('combobox',{name:'3D table finish'}).selectOption('slate');
assert.equal(await host.locator('.three-lobby-stage canvas').count(),1);
await host.screenshot({path:path.join(__dirname,'browser-screenshots','3d-party-lobby-390.png')});
await host.locator('#view3D').click();assert.equal(await host.locator('.three-lobby-stage canvas').count(),0);

await host.getByRole('button',{name:'Lock room',exact:true}).click();
const blocked=await tab();await blocked.locator('#code').fill(code);await blocked.locator('#partyJoin').click();await blocked.waitForFunction(()=>document.getElementById('message').textContent.includes('locked'));assert.equal(await host.locator('.party-person').count(),1);await blocked.close();
await host.getByRole('button',{name:'Unlock room',exact:true}).click();
const guests=[];for(let i=0;i<5;i++){const p=await tab();await p.locator('#code').fill(code);await p.locator('#partyJoin').click();await p.getByRole('button',{name:'Ready up',exact:true}).waitFor();guests.push(p)}
await host.waitForFunction(()=>document.querySelectorAll('.party-person').length===6);
await host.locator('#view3D').click();await host.getByRole('button',{name:'Walk',exact:true}).click();
const walkStarted=await host.evaluate(()=>{[...document.querySelectorAll('.three-lobby-movement button')].find(b=>b.textContent==='Forward').click();return document.querySelector('.three-lobby-stage canvas').dataset.avatarMotion});
assert.match(walkStarted,/1:walk/);
await host.waitForFunction(()=>document.querySelector('.three-lobby-stage canvas')?.dataset.avatarMotion==='');
await guests[0].waitForFunction(()=>window.arcadeParty.lobbyMotion().poses.get(1)?.z<2.55);
await host.getByRole('button',{name:'Use lounge doorway'}).click();
await guests[0].waitForFunction(()=>window.arcadeParty.lobbyMotion().poses.get(1)?.z<-3.5);
assert.equal(await host.locator('.three-lobby-stage canvas').getAttribute('data-lobby-room'),'lounge');
await host.screenshot({path:path.join(__dirname,'browser-screenshots','3d-connected-lounge.png')});
await host.getByRole('button',{name:'Use lounge doorway'}).click();
await guests[0].waitForFunction(()=>window.arcadeParty.lobbyMotion().poses.get(1)?.z>-3.5);
await host.getByRole('button',{name:'First person',exact:true}).click();
await host.screenshot({path:path.join(__dirname,'browser-screenshots','3d-party-first-person-390.png')});
await guests[0].locator('#view3D').click();await guests[0].getByRole('button',{name:'Walk',exact:true}).click();
await guests[0].getByRole('button',{name:'Turn right',exact:true}).click();
await host.waitForFunction(()=>window.arcadeParty.lobbyMotion().poses.get(2)?.heading===1);
await guests[0].getByRole('button',{name:'Use lounge doorway'}).click();
await host.waitForFunction(()=>window.arcadeParty.lobbyMotion().poses.get(2)?.z<-3.5);
await guests[0].waitForFunction(()=>document.querySelector('.three-lobby-stage canvas')?.dataset.lobbyRoom==='lounge');
await guests[0].evaluate(()=>{const c=[...window.testPeer.wires.values()][0];c.send({type:'pose',seat:1,pose:{x:0,z:0,heading:0,outfit:'seat'}})});
await host.waitForTimeout(100);assert.ok(await host.evaluate(()=>window.arcadeParty.lobbyMotion().poses.get(2).z<-3.5));
await guests[0].getByRole('button',{name:'Use lounge doorway'}).click();
await host.waitForFunction(()=>window.arcadeParty.lobbyMotion().poses.get(2)?.z>-3.5);
 // The wardrobe works from the accessible panel and reaches another player's renderer.
 await guests[0].locator('.party-customize summary').filter({hasText:'Avatar wardrobe'}).click();
 await guests[0].getByRole('combobox',{name:'Avatar wardrobe Hat',exact:true}).selectOption('cap');
 await guests[0].getByRole('combobox',{name:'Avatar wardrobe Shirt',exact:true}).selectOption('hoodie');
 await guests[0].getByRole('combobox',{name:'Avatar wardrobe Shirt color',exact:true}).selectOption('teal');
 await guests[0].getByRole('combobox',{name:'Avatar wardrobe Accessory',exact:true}).selectOption('headphones');
 const wardrobe=guests[0].locator('.party-customize').filter({hasText:'Avatar wardrobe'});
 assert.equal(await wardrobe.locator('.cosmetic-preview').evaluate(el=>JSON.parse(el.dataset.preview).hat),'cap');
 await wardrobe.getByRole('combobox',{name:'Avatar wardrobe saved slot'}).selectOption('1');
 await wardrobe.getByRole('button',{name:'Save slot',exact:true}).click();
 await guests[0].getByRole('combobox',{name:'Avatar wardrobe Hat',exact:true}).selectOption('beanie');
 await wardrobe.getByRole('button',{name:'Load slot',exact:true}).click();
 assert.equal(await guests[0].getByRole('combobox',{name:'Avatar wardrobe Hat',exact:true}).inputValue(),'cap');
 await guests[0].getByRole('button',{name:'Save outfit',exact:true}).click();
 await host.waitForFunction(()=>JSON.parse(document.querySelector('.three-lobby-stage canvas')?.dataset.avatarStyles||'[]').some(p=>p.seat===2&&p.appearance.hat==='cap'&&p.appearance.shirt==='hoodie'&&p.appearance.accessory==='headphones'));
 assert.equal(await guests[0].evaluate(()=>JSON.parse(localStorage.getItem('boer.arcade.avatar.v1')).shirtColor),'teal');
 await host.locator('.party-customize summary').filter({hasText:'Private room style'}).click();
 await host.getByRole('combobox',{name:'Room preset',exact:true}).selectOption('vintage');
 assert.equal(await host.getByRole('combobox',{name:'Private room style Furniture placement',exact:true}).inputValue(),'left');
 await host.getByRole('combobox',{name:'Private room style Walls',exact:true}).selectOption('midnight');
 await host.getByRole('combobox',{name:'Private room style Floor',exact:true}).selectOption('walnut');
 await host.getByRole('combobox',{name:'Private room style Lighting',exact:true}).selectOption('warm');
 await host.getByRole('combobox',{name:'Private room style Lounge furniture',exact:true}).selectOption('sofa');
 const roomPanel=host.locator('.party-customize').filter({hasText:'Private room style'});
 assert.equal(await roomPanel.locator('.cosmetic-preview').evaluate(el=>JSON.parse(el.dataset.preview).decor),'panels');
 await roomPanel.getByRole('button',{name:'Save slot',exact:true}).click();
 await host.getByRole('combobox',{name:'Private room style Furniture placement',exact:true}).selectOption('right');
 await roomPanel.getByRole('button',{name:'Load slot',exact:true}).click();
 assert.equal(await host.getByRole('combobox',{name:'Private room style Furniture placement',exact:true}).inputValue(),'left');
 await host.getByRole('button',{name:'Save room style',exact:true}).click();
 await guests[0].waitForFunction(()=>{const d=document.querySelector('.three-lobby-stage canvas')?.dataset.roomStyle;return d&&JSON.parse(d).walls==='midnight'&&JSON.parse(d).lounge==='sofa'&&JSON.parse(d).furniture==='left'&&JSON.parse(d).decor==='panels'});
 assert.equal(await guests[0].locator('.party-customize summary').filter({hasText:'Private room style'}).count(),0);
 await guests[0].evaluate(()=>{const c=[...window.testPeer.wires.values()][0];c.send({type:'roomStyle',style:{...PartyLobby.defaultRoomStyle(),walls:'onyx'}});c.send({type:'appearance',seat:1,appearance:{...PartyLobby.defaultAppearance(),hat:'<script>'}})});
 await host.waitForTimeout(120);assert.equal(await host.evaluate(()=>JSON.parse(document.querySelector('.three-lobby-stage canvas').dataset.roomStyle).walls),'midnight');
 await host.screenshot({path:path.join(__dirname,'browser-screenshots','3d-party-custom-room.png')});

await guests[0].getByRole('button',{name:'Sit at table',exact:true}).click();
await host.waitForFunction(()=>document.querySelectorAll('.party-ready[data-ready=true]').length===2);
await host.waitForFunction(()=>document.querySelector('.three-lobby-stage canvas')?.dataset.avatarMotion==='');
assert.ok(await host.evaluate(()=>document.querySelector('.three-lobby-stage canvas').dataset.avatarStyles.includes('"seat":2')));
await guests[0].getByRole('button',{name:'Stand up',exact:true}).click();
await host.waitForFunction(()=>document.querySelectorAll('.party-ready[data-ready=true]').length===1);
await guests[0].locator('#view3D').click();await host.locator('#view3D').click();

const extra=await tab();await extra.locator('#code').fill(code);await extra.locator('#partyJoin').click();await extra.waitForFunction(()=>document.getElementById('message').textContent.includes('full'));await extra.close();
await host.getByRole('button',{name:'Start game',exact:true}).click();await host.waitForFunction(()=>document.getElementById('message').textContent.includes('ready'));
for(const p of guests)await p.getByRole('button',{name:'Ready up',exact:true}).click();
await host.waitForFunction(()=>document.querySelectorAll('.party-ready[data-ready=true]').length===6);
await host.getByRole('button',{name:'Start game',exact:true}).click();
for(let i=0;i<6;i++){const p=[host,...guests][i];await p.waitForFunction(()=>shown?.id==='uno'&&shown.players===6);assert.ok(await p.evaluate(n=>shown.hands.filter(Boolean).length===1&&shown.hands[n]!==null&&shown.deck===null,i));assert.ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1))}
await host.screenshot({path:path.join(__dirname,'browser-screenshots','party-six-390.png'),animations:'disabled'});
await host.locator('#view3D').click();await host.locator('.three-uno-stage canvas').waitFor();
await guests[0].locator('#view3D').click();await guests[0].locator('.three-uno-stage canvas').waitFor();
assert.ok(await guests[0].evaluate(()=>shown.hands.filter(Boolean).length===1&&shown.deck===null));
await host.screenshot({path:path.join(__dirname,'browser-screenshots','3d-party-uno-six-390.png')});

const firstRoom=await host.evaluate(()=>state.round),simultaneousHost=await tab();
await simultaneousHost.locator('#partyHost').click();await simultaneousHost.getByRole('button',{name:'Start game',exact:true}).waitFor();
await simultaneousHost.getByRole('combobox',{name:'Party game'}).selectOption('classic');
const secondCode=await simultaneousHost.locator('#roomText').textContent();assert.notEqual(secondCode,code);
const simultaneousGuest=await tab();await simultaneousGuest.locator('#code').fill(secondCode);await simultaneousGuest.locator('#partyJoin').click();await simultaneousGuest.getByRole('button',{name:'Ready up',exact:true}).waitFor();
await simultaneousHost.getByRole('button',{name:'Start game',exact:true}).click();await simultaneousGuest.getByRole('button',{name:'Ready up',exact:true}).click();await simultaneousHost.getByRole('button',{name:'Start game',exact:true}).click();
await simultaneousHost.waitForFunction(()=>shown?.id==='classic');await simultaneousGuest.waitForFunction(()=>shown?.id==='classic');await simultaneousHost.evaluate(()=>window.arcadeParty.action({b:0,i:0},1));await simultaneousGuest.waitForFunction(()=>shown?.boards[0][0]===1);
assert.equal(await host.evaluate(()=>state.round),firstRoom,'separate party room keeps its active UNO match');
await simultaneousGuest.close();await simultaneousHost.close();

const before=await host.evaluate(()=>state.rev);
await guests[4].evaluate(()=>{const c=[...window.testPeer.wires.values()][0];c.send({type:'action',id:shown.id,round:shown.round,rev:shown.rev,m:{type:'draw'},actor:1})});
await host.waitForTimeout(100);assert.equal(await host.evaluate(()=>state.rev),before);
await host.getByRole('button',{name:'Draw card',exact:true}).click();await guests[0].waitForFunction(()=>shown.rev>0);assert.equal(await host.evaluate(()=>state.hands[0].length),8);
await host.getByRole('button',{name:'Pass',exact:true}).click();await guests[0].waitForFunction(()=>shown.turn===2);
await host.locator('#view3D').click();await guests[0].locator('#view3D').click();
await guests[0].evaluate(()=>[...window.testPeer.wires.values()][0].close());
await host.waitForFunction(()=>document.getElementById('status').textContent.includes('reconnect'));await guests[0].waitForFunction(()=>document.getElementById('status').textContent.includes('Player 2')||document.getElementById('message').textContent==='Connected to party',{timeout:8000});
await host.waitForFunction(()=>!document.getElementById('status').textContent.includes('reconnect'));
await guests[0].evaluate(()=>{
 const original=window.setTimeout;
 window.testRoomTimeout=original;
 window.setTimeout=(work,delay,...args)=>original(work,delay===900?12000:delay,...args);
 [...window.testPeer.wires.values()].find(wire=>wire.open).close();
});
await host.waitForFunction(()=>document.getElementById('status').textContent.includes('reconnect'));
await guests[0].getByRole('button',{name:'Retry connection',exact:true}).click();
await guests[0].waitForFunction(()=>document.getElementById('message').textContent==='Connected to party');
await guests[0].evaluate(()=>{window.setTimeout=window.testRoomTimeout;delete window.testRoomTimeout});
assert.equal(await guests[0].locator('#partyRetry').isVisible(),false);
await host.waitForFunction(()=>!document.getElementById('status').textContent.includes('reconnect'));
await host.locator('#back').click();await host.getByRole('combobox',{name:'Party game'}).selectOption('classic');for(const p of guests){await p.getByRole('button',{name:'Ready up',exact:true}).waitFor();await p.getByRole('button',{name:'Ready up',exact:true}).click()}
await host.waitForFunction(()=>document.querySelectorAll('.party-ready[data-ready=true]').length===6);await host.getByRole('button',{name:'Start game',exact:true}).click();await guests[4].waitForFunction(()=>document.getElementById('gameName').textContent==='Party spectator');assert.equal(await guests[4].evaluate(()=>shown),null);
await host.locator('.classic .cell').nth(0).click();await guests[0].waitForFunction(()=>shown?.boards[0][0]===1);await guests[0].locator('.classic .cell').nth(4).click();await host.waitForFunction(()=>shown?.boards[0][4]===2);
const spectator=guests[4];
await spectator.waitForFunction(()=>document.querySelectorAll('.spectator-cell[data-player="1"]').length===1&&document.querySelectorAll('.spectator-cell[data-player="2"]').length===1);
assert.equal(await spectator.locator('.spectator-board button').count(),0);
assert.equal(await spectator.locator('.spectator-board [data-player="1"]').textContent(),'X');
assert.equal(await spectator.locator('.spectator-board [data-player="2"]').textContent(),'O');
assert.equal(await spectator.evaluate(()=>shown),null);
const repeatedPackets=await host.evaluate(()=>{
 let spectatorPackets=0, playerPackets=0;
 const open=[...window.testPeer.wires.values()].filter(c=>c.open);
 const originals=open.map(c=>c.send);
 open.forEach((c,i)=>{c.send=function(message){
  if(message.type==='snapshot'&&message.info.phase==='game'){
   if(message.s===null)spectatorPackets++;else playerPackets++;
  }
  return originals[i].call(this,message);
 }});
 try{for(let i=0;i<20;i++)window.arcadeParty.sync();}
 finally{open.forEach((c,i)=>{c.send=originals[i]})}
 return {spectatorPackets,playerPackets};
});
assert.equal(repeatedPackets.spectatorPackets,0);
assert.ok(repeatedPackets.playerPackets>=20);
const matchStage=host.locator('#game[data-party-stage="match"] .game-stage');
assert.equal(await matchStage.evaluate(el=>getComputedStyle(el).animationName),'arcade-stage-in');
await host.emulateMedia({reducedMotion:'reduce'});
assert.equal(await matchStage.evaluate(el=>getComputedStyle(el).animationName),'none');
await host.emulateMedia({reducedMotion:'no-preference'});
await spectator.screenshot({path:path.join(__dirname,'browser-screenshots','party-spectator-classic.png')});
await host.locator('#back').click();
await host.getByRole('combobox',{name:'Party game'}).selectOption('pong');
for(const p of guests)await p.getByRole('button',{name:'Ready up',exact:true}).click();
await host.waitForFunction(()=>document.querySelectorAll('.party-ready[data-ready=true]').length===6);
await host.getByRole('button',{name:'Start game',exact:true}).click();
await host.getByRole('button',{name:'Start',exact:true}).click();
await guests[0].waitForFunction(()=>shown?.id==='pong'&&shown.running);
const paddleBefore=await host.evaluate(()=>state.y[1]);
await guests[0].keyboard.down('ArrowUp');
try{await host.waitForFunction(y=>state.y[1]<y,paddleBefore)}finally{await guests[0].keyboard.up('ArrowUp')}
await host.locator('#back').click();
await host.getByRole('combobox',{name:'Party game'}).selectOption('draw');
for(const p of guests)await p.getByRole('button',{name:'Ready up',exact:true}).click();
await host.waitForFunction(()=>document.querySelectorAll('.party-ready[data-ready=true]').length===6);
await host.getByRole('button',{name:'Start game',exact:true}).click();
await guests[0].waitForFunction(()=>shown?.id==='draw');
assert.equal(await guests[0].evaluate(()=>shown.word),null);
await guests[0].evaluate(()=>{
 const wire=[...window.testPeer.wires.values()].find(c=>c.open);
 const send=wire.send.bind(wire);
 wire.send=data=>{send(data);if(data.type==='action')send(data)};
});
await guests[0].locator('#guess').fill('not a match');
await guests[0].getByRole('button',{name:'Guess',exact:true}).click();
await host.waitForFunction(()=>state.guesses>0);await host.waitForTimeout(100);
assert.equal(await host.evaluate(()=>state.guesses),1,'A repeated continuous move counts once');
await host.locator('#back').click();for(const p of guests)await p.locator('#partyExit').click();
await host.waitForFunction(()=>document.querySelectorAll('.party-ready').length===6);
while(await host.getByRole('button',{name:'Remove',exact:true}).count())await host.getByRole('button',{name:'Remove',exact:true}).first().click();
for(let i=0;i<5;i++)await host.getByRole('button',{name:'Add computer',exact:true}).click();
await host.getByRole('combobox',{name:'Party game'}).selectOption('draw');
await host.getByRole('button',{name:'Start game',exact:true}).click();
await host.waitForFunction(()=>state?.guesses>0,{},{timeout:5000});
await host.locator('#back').click();
for(const k of ['groupReaction','groupGolf','groupDraw','groupSnake','groupPong','memory','quiz','rps']){
 await host.getByRole('combobox',{name:'Party game'}).selectOption(k);await host.getByRole('button',{name:'Start game',exact:true}).click();await host.waitForFunction(k=>shown?.id===k,k);
 if(k==='rps'){assert.equal(await host.evaluate(()=>state.stage),1);assert.equal(typeof await host.evaluate(()=>state.round),'string');assert.match(await host.locator('.party-game').innerText(),/Round 1\/5/)}
 for(const viewport of [{width:390,height:844},{width:320,height:740},{width:844,height:390}]){await host.setViewportSize(viewport);assert.ok(await host.evaluate(()=>{const r=document.getElementById('surface');return document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1&&r.scrollHeight<=r.clientHeight+2}),k+' '+viewport.width)}
 {
  await host.locator('#view3D').click();
  const scene=host.locator('.party-game .arcade-three-canvas');await scene.waitFor();
  for(const v of [{width:390,height:844},{width:320,height:740},{width:844,height:390}]){
   await host.setViewportSize(v);
   const size=await scene.boundingBox();
   assert.ok(size&&size.width>100&&size.height>50,k+' 3D canvas too small '+JSON.stringify(v));
   assert.ok(await host.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1),k+' 3D viewport overflow '+v.width)
  }
  if(k==='groupGolf'){
   await host.setViewportSize({width:390,height:844});
   await scene.click();await host.waitForFunction(()=>state.score[0]===1);
   await host.screenshot({path:path.join(__dirname,'browser-screenshots','3d-party-golf-390.png')});
  }
  await host.locator('#view3D').click();assert.equal(await scene.count(),0);
 }
 await host.locator('#back').click();await host.getByRole('combobox',{name:'Party game'}).waitFor()
}
// A deliberate host exit must stop guest retries without migrating hidden state.
const closeHost=await tab(),closeGuest=await tab();await closeHost.locator('#partyHost').click();await closeHost.getByRole('button',{name:'Start game',exact:true}).waitFor();
const closeCode=await closeHost.locator('#roomText').textContent();await closeGuest.locator('#code').fill(closeCode);await closeGuest.locator('#partyJoin').click();await closeGuest.getByRole('button',{name:'Ready up',exact:true}).waitFor();
await closeHost.locator('#partyExit').click();await closeGuest.waitForFunction(()=>document.getElementById('message').textContent.includes('host closed the party'));assert.equal(await closeGuest.locator('#partyRetry').isVisible(),false);await closeGuest.close();await closeHost.close();
assert.deepEqual(errors,[]);console.log('Duel invite, moves and rejoin, six-seat party, simultaneous independent match, capacity, ready gate, private hands, actor spoof rejection, reconnect, spectators and eight group interfaces passed (mock transport).');
await context.close();
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
