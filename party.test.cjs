const test=require('node:test'),assert=require('node:assert/strict'),L=require('./party-lobby.js'),G=require('./party-games.js');
const make=()=>{let i=0;return L.create(()=>String(++i).padStart(48,'0'))};
const move=(s,p,m,now=100)=>assert.equal(G.apply(s,p,m,now),true);
const reject=(s,p,m,now=100)=>{const before=JSON.stringify(s);assert.equal(G.apply(s,p,m,now),false);assert.equal(JSON.stringify(s),before)};
test('six seats, ready gate, host authority, private reconnect secret and spectators',()=>{
 const l=make(),players=[];for(let i=0;i<5;i++){const r=l.join('',undefined);assert.ok(r);players.push(r)}
 assert.equal(l.join('','Other'),null);assert.equal(l.snapshot().seats.length,6);assert.equal(l.start(6),null);
 for(const p of players){assert.ok(l.setReady(p.seat,true))}
 assert.deepEqual(l.start(2),[1,2]);assert.equal(l.actor(2),2);assert.equal(l.actor(6),0);assert.ok(!JSON.stringify(l.snapshot()).includes('secret'));assert.ok(!JSON.stringify(l.snapshot()).includes(players[0].secret));assert.equal(l.join('','Late'),null);
 l.disconnect(2);assert.ok(l.paused());const resumed=l.join(players[0].secret,'Other');assert.equal(resumed.seat,2);assert.equal(resumed.rejoined,true);assert.equal(l.paused(),false);assert.equal(l.join(players[0].secret,'Duplicate'),null);
 l.back();assert.ok(l.remove(2));assert.ok(l.bot());assert.equal(l.snapshot().seats.length,6);assert.ok(l.isBot(2));assert.ok(l.select('uno',['uno','memory']));assert.equal(l.select('bad',['uno']),false)
});

test('spectators see copied public boards and turn/results without private game state', () => {
 const active = [1, 4];
 const state = {id: 'classic', boards: [[1,0,0,0,2,0,0,0,0]], winner: 0, turn: 2};
 const summary = L.spectatorSummary(state, active, false);
 assert.deepEqual(summary, {board: [1,0,0,0,2,0,0,0,0], turn: 4, winners: [], draw: false});
 summary.board[0] = 0;
 assert.equal(state.boards[0][0], 1);
 const finished = L.spectatorSummary({...state, winner: 2}, active, false);
 assert.deepEqual(finished.winners, [4]);
 assert.equal(finished.turn, null);
 for (const id of ['uno', 'battleship', 'groupDraw', 'rps', 'quiz', 'memory']) {
  const game = {...state, id, hands: ['private'], fleets: ['private'], word: 'private', cards: ['private']};
  const view = L.spectatorSummary(game, active, false);
  assert.deepEqual(Object.keys(view), ['board', 'turn', 'winners', 'draw']);
  assert.equal(view.board, null);
  assert.equal(L.cleanSpectatorSummary({...view, board: state.boards[0]}, id, active), null);
 }
 assert.equal(L.cleanSpectatorSummary({...summary, board: Array(9)}, 'classic', active), null);
 assert.equal(L.cleanSpectatorSummary({...summary, turn: 2}, 'classic', active), null);
 assert.equal(L.cleanSpectatorSummary({...summary, turn: null, winners: [4,4]}, 'classic', active), null);
 assert.equal(L.cleanSpectatorSummary({...summary, turn: null, draw: true, winners: [4]}, 'classic', active), null);
 const connect = L.spectatorSummary({id: 'connect', a: Array(42).fill(0), winner: 3, turn: 1}, active, true);
 assert.equal(connect.board.length, 42);
 assert.deepEqual({turn: connect.turn, winners: connect.winners, draw: connect.draw}, {turn: null, winners: [], draw: true});
});
test('lobby supports exactly 2–6 seats and all bot-ready rounds',()=>{for(let n=2;n<=6;n++){const l=make();for(let i=1;i<n;i++)assert.ok(l.bot());assert.deepEqual(l.start(n),Array.from({length:n},(_,i)=>i+1));assert.equal(l.remove(2),false);assert.equal(l.setReady(1,false),false)}});
test('reaction early tap, first valid time and timeout',()=>{const s=G.fresh('groupReaction',4,1000,()=>0);assert.equal(G.view(s,1).goAt,null);move(s,1,{type:'hit'},1200);assert.ok(G.tick(s,2800));move(s,3,{type:'hit'},3000);move(s,2,{type:'hit'},3050);reject(s,2,{type:'hit'},3051);G.tick(s,12801);assert.equal(s.winner,3);assert.equal(s.results[0],-1)});
test('group golf completes bounded turns and excludes unholed players',()=>{for(let n=2;n<=6;n++){const s=G.fresh('groupGolf',n);let turns=0;while(!s.winner&&turns++<n*15){const p=s.turn;const m=G.bot(s,p);move(s,p,m);assert.ok(s.balls.every(([x,y])=>x>=12&&x<=588&&y>=12&&y<=288))}assert.ok(s.winner);assert.ok(s.done.every(Boolean));assert.ok(s.score.every(x=>x<=15))}});
test('draw word is private, strokes bounded, correct guess wins',()=>{const s=G.fresh('groupDraw',6,1000,()=>0);assert.equal(G.view(s,2).word,null);assert.equal(G.view(s,1).word,'apple');reject(s,2,{type:'stroke',points:[0,0,1,1]});reject(s,1,{type:'stroke',points:[-1,0,1,1]});move(s,1,{type:'stroke',points:[0,0,1,1]});move(s,6,{type:'guess',text:'apple'});assert.equal(s.winner,6)});
test('memory exposes only opened cards, mismatches hand off and pairs score',()=>{const s=G.fresh('memory',6);assert.ok(G.view(s,2).cards.every(x=>x===null));const first=s.cards[0],miss=s.cards.findIndex(x=>x!==first);move(s,1,{i:0});move(s,1,{i:miss});assert.equal(G.view(s,6).cards.filter(x=>x!==null).length,2);reject(s,1,{i:1});G.tick(s,1100);assert.equal(s.turn,2);assert.ok(G.view(s,2).cards.every(x=>x===null));for(let i=0;i<16&&!s.winner;i++){if(s.matched[i])continue;const j=s.cards.findIndex((v,k)=>k!==i&&v===s.cards[i]);move(s,s.turn,{i});move(s,s.turn,{i:j})}assert.equal(s.score.reduce((a,b)=>a+b,0),8);assert.ok(s.winner)});
test('quiz answers and question order hidden until reveal; eight rounds finish',()=>{const s=G.fresh('quiz',6,1000,()=>0);let now=1000;for(let q=0;q<8;q++){assert.equal(G.view(s,1).order,undefined);assert.equal(G.view(s,1).correct,null);move(s,1,{i:1},now);assert.equal(G.view(s,2).answers[0],'answered');reject(s,1,{i:2},now);for(let p=2;p<=6;p++)move(s,p,{i:p%4},now);assert.notEqual(G.view(s,1).correct,null);now+=3000;G.tick(s,now)}assert.ok(s.winner);assert.equal(s.q,7)});
test('RPS simultaneous choices are private and scoring is cyclic',()=>{const s=G.fresh('rps',4,0);for(let round=1;round<=5;round++){const now=(round-1)*3000;move(s,1,{i:0},now);assert.equal(G.view(s,2).picks[0],'chosen');move(s,2,{i:1},now);move(s,3,{i:0},now);move(s,4,{i:1},now);assert.equal(s.score[1],round);assert.equal(s.score[3],round);G.tick(s,now+2500)}assert.equal(s.drawGame,true);assert.deepEqual(s.winners,[2,4])});
test('snake group alive bounds, collisions and terminal result',()=>{for(let n=2;n<=6;n++){const s=G.fresh('groupSnake',n);let k=0;while(!s.winner&&k++<1500){for(let p=2;p<=n;p++){const m=G.bot(s,p);if(m)G.apply(s,p,m)}G.tick(s);assert.ok(s.snakes.flat().every(([x,y])=>x>=0&&x<24&&y>=0&&y<16))}assert.ok(s.winner)}});
test('four-player pong uses teams and rejects other player counts',()=>{assert.throws(()=>G.fresh('groupPong',3));assert.throws(()=>G.fresh('groupPong',5));const s=G.fresh('groupPong',4);reject(s,5,{type:'paddle',y:150});move(s,4,{type:'paddle',y:-100});assert.equal(s.y[3],24);for(let i=0;i<5;i++){s.ball=[601,150,5,0];G.tick(s)}assert.deepEqual(s.teams,[5,0]);assert.deepEqual(s.winners,[1,3]);assert.equal(s.winner,1)});

test('group computer difficulty changes legal reaction, pong and golf actions',()=>{
 const reaction=G.fresh('groupReaction',2,1000,()=>0);G.tick(reaction,2800);
 assert.deepEqual(G.bot(G.view(reaction,2),2,3200,'hard'),{type:'hit'});
 assert.equal(G.bot(G.view(reaction,2),2,3200,'easy'),null);
 const pong=G.fresh('groupPong',4);pong.ball=[280,185,5,2];
 const easy=G.bot(G.view(pong,2),2,0,'easy'),hard=G.bot(G.view(pong,2),2,0,'hard');
 assert.notEqual(easy.y,hard.y);
 move(pong,2,easy);move(pong,2,hard);
 const golf=G.fresh('groupGolf',2);
 const first=G.bot(G.view(golf,1),1,0,'easy'),second=G.bot(G.view(golf,1),1,0,'hard');
 assert.notEqual(first.angle,second.angle);
 move(golf,1,first)
});

test('hard Memory bot recalls a previously revealed match without the hidden board',()=>{
 const s=G.fresh('memory',2);
 const i=0,j=s.cards.findIndex((value,k)=>k!==0&&value===s.cards[0]);
 const observations=new Map([[j,s.cards[j]]]);
 move(s,1,{i});
 const visible=G.view(s,1);
 assert.equal(visible.cards[j],null);
 assert.deepEqual(G.bot(visible,1,100,'hard',observations),{i:j});
 move(s,1,{i:j});
 assert.equal(s.score[0],1);
});

test('avatar cosmetics are bounded, copied and scoped to the member and lobby',()=>{
 const l=make(),guest=l.join('','Guest'),appearance={...L.defaultAppearance(),hair:'crest',hat:'cap',shirt:'hoodie',shirtColor:'teal',trousers:'denim',shoes:'white',accessory:'headphones'};
 assert.equal(l.setAppearance(guest.seat,appearance),true);appearance.hat='none';assert.equal(l.snapshot().seats[1].appearance.hat,'cap');
 const snap=l.snapshot();snap.seats[1].appearance.hat='none';assert.equal(l.snapshot().seats[1].appearance.hat,'cap');
 assert.equal(l.setAppearance(guest.seat,{...L.defaultAppearance(),hat:'<script>'}),false);
 assert.equal(l.setAppearance(guest.seat,{...L.defaultAppearance(),seat:1}),false);
 assert.equal(l.setAppearance(99,L.defaultAppearance()),false);
 l.bot();assert.equal(l.setAppearance(3,L.defaultAppearance()),false);
 l.setReady(guest.seat,true);l.start(2);assert.equal(l.setAppearance(guest.seat,L.defaultAppearance()),false);
});
test('private room styles are host-only, enum validated and isolated from snapshot mutation',()=>{
 const l=make(),guest=l.join('','Guest'),style={...L.defaultRoomStyle(),walls:'midnight',floor:'walnut',lighting:'warm',table:'brass',lounge:'sofa'};
 assert.equal(l.setRoomStyle(guest.seat,style),false);assert.equal(l.setRoomStyle(1,{...style,lighting:'javascript:'}),false);
 assert.equal(l.setRoomStyle(1,style),true);style.walls='onyx';
 const snap=l.snapshot();assert.equal(snap.roomStyle.walls,'midnight');snap.roomStyle.walls='onyx';assert.equal(l.snapshot().roomStyle.walls,'midnight');
 l.setReady(guest.seat,true);l.start(2);assert.equal(l.setRoomStyle(1,L.defaultRoomStyle()),false);
});

test('connected lobby rooms have a shared walkable doorway and bounded movement',()=>{
 const style=L.defaultRoomStyle(),spawn=L.spawnPose(1);
 assert.ok(L.cleanPose(spawn,style));assert.equal(L.roomAt(spawn),'main');
 assert.ok(L.moveAllowed(spawn,{...spawn,z:2.13},style));
 assert.equal(L.moveAllowed(spawn,{...spawn,z:-4.55},style),false);
 const approach={x:0,z:-3.3,heading:0,outfit:'seat'};
 assert.ok(L.moveAllowed(approach,{...approach,z:-3.72},style));
 assert.equal(L.moveAllowed({...approach,x:2},{...approach,x:2,z:-3.72},style),false);
 assert.equal(L.walkable(0,0,style),false);assert.equal(L.walkable(4,0,style),false);
 assert.equal(L.walkable(0,-9,style),false);
 assert.equal(L.walkable(0,-8.2,{...style,lounge:'sofa'}),false);
 assert.equal(L.moveAllowed(spawn,{...spawn,x:spawn.x+.42},style,[{x:spawn.x+.68,z:spawn.z}]),false);
 const lounge=L.doorDestination(1,spawn,style);assert.equal(L.roomAt(lounge),'lounge');assert.ok(L.cleanPose(lounge,style));
 const main=L.doorDestination(1,lounge,style);assert.equal(L.roomAt(main),'main');assert.ok(L.cleanPose(main,style));
});

test('customization slots sanitize corrupt saves, room presets and legacy room configurations',()=>{
 const a={...L.defaultAppearance(),hat:'beanie'};
 const slots=L.cleanSlots([a,{...a,hat:'unknown'},null,{...a}],L.cleanAppearance);
 assert.equal(slots.length,3);assert.equal(slots[0].hat,'beanie');assert.equal(slots[1],null);a.hat='none';assert.equal(slots[0].hat,'beanie');
 assert.deepEqual(L.cleanSlots('bad',L.cleanAppearance),[null,null,null]);
 const legacy={walls:'onyx',floor:'grid',lighting:'cool',table:'onyx',lounge:'sofa'};
 const upgraded=L.cleanRoomStyle(legacy);assert.equal(upgraded.furniture,'center');assert.equal(upgraded.decor,'none');
 assert.equal(L.cleanRoomStyle({...legacy,furniture:'outside'}),null);
 for(const style of Object.values(L.ROOM_PRESETS))assert.ok(L.cleanRoomStyle(style));
 const style={...L.defaultRoomStyle(),lounge:'sofa',furniture:'left'};
 assert.equal(L.walkable(-2.55,-8.2,style),false);assert.equal(L.walkable(0,-8.2,style),true)
});

test('RPS completes five stages with an opaque network match identifier',()=>{const s=G.fresh('rps',2,0);s.round='match-uuid';for(let n=1;n<=5;n++){assert.equal(s.stage,n);move(s,1,{i:0},(n-1)*3000);move(s,2,{i:1},(n-1)*3000);G.tick(s,(n-1)*3000+2500);assert.equal(s.round,'match-uuid')}assert.equal(s.winner,2)});

test('party lobby rejects duplicate seats, unknown active seats, malformed names and secrets',()=>{
 const model=make();model.join('','Friend');const s=model.snapshot();assert.equal(L.validSnapshot(s,['uno']),true);
 for(const bad of [{...s,seats:[s.seats[0],s.seats[0]]},{...s,phase:'game',active:[1,6]},{...s,seats:[{...s.seats[0],secret:'private'}]},{...s,seats:[{...s.seats[0],name:'x'.repeat(21)}]}])assert.equal(L.validSnapshot(bad,['uno']),false)
});
test('all eight group snapshots accept real public states and reject malformed fields',()=>{
 for(const id of Object.keys(G.names)){const n=G.min(id),s=G.fresh(id,n,1000,()=>.5);s.round='test-match';const v=G.view(s,2);assert.equal(G.validView(v,2),true,id);assert.equal(G.validView({...v,score:[]},2),false,id)}
 const draw=G.fresh('groupDraw',2);draw.round='draw';const v=G.view(draw,2);assert.equal(G.validView({...v,word:'apple'},2),false);
 const mem=G.fresh('memory',2);mem.round='memory';assert.equal(G.validView({...G.view(mem,2),cards:mem.cards},2),false)
});

test('following camera clears the room edge, doorway sides and configured furniture', () => {
 const mainEdge = L.walkCameraPosition({x: 0, z: 2.55, heading: 0}, L.defaultRoomStyle());
 assert.ok(mainEdge.z >= 2.55 && mainEdge.z < 2.65);
 const openDoor = L.walkCameraPosition({x: .75, z: -2.9, heading: 2}, L.defaultRoomStyle());
 assert.ok(openDoor.z < -4.9, 'follow camera uses the open part of the doorway');
 const doorJamb = L.walkCameraPosition({x: 1.02, z: -2.9, heading: 2}, L.defaultRoomStyle());
 assert.ok(doorJamb.z > -3.16, 'camera shoulders clear the edge of the doorway');
 const sofa = {...L.defaultRoomStyle(), lounge: 'sofa', furniture: 'right'};
 const nearSofa = L.walkCameraPosition({x: 2.55, z: -7.4, heading: 2}, sofa);
 assert.ok(nearSofa.z < -7.4 && nearSofa.z > -7.65);
 assert.ok(L.walkable(nearSofa.x, nearSofa.z, sofa));
});

test('host can lock new party admissions without locking out existing reconnects',()=>{
 const lobby=make(),guest=lobby.join('','Friend');assert.ok(guest);
 assert.equal(lobby.setLocked(guest.seat,true),false);assert.ok(lobby.setLocked(1,true));
 assert.equal(lobby.snapshot().locked,true);assert.equal(lobby.join('','New guest'),null);
 lobby.disconnect(guest.seat);assert.equal(lobby.join(guest.secret,'Friend').seat,guest.seat);
 assert.ok(lobby.setLocked(1,false));assert.ok(lobby.join('','New guest'));
 assert.equal(L.validSnapshot({...lobby.snapshot(),locked:'true'},['uno']),false);
});

test('quiz and RPS network views never expose an opponent selection before reveal',()=>{
 const quiz=G.fresh('quiz',2,1000,()=>.5);quiz.round='quiz-private';quiz.answers[0]=0;
 const q=G.view(quiz,2);assert.ok(G.validView(q,2));assert.equal(q.answers[0],'answered');assert.equal(G.validView({...q,answers:[0,null]},2),false);
 const rps=G.fresh('rps',2,1000,()=>.5);rps.round='rps-private';rps.picks[0]=2;
 const r=G.view(rps,2);assert.ok(G.validView(r,2));assert.equal(r.picks[0],'chosen');assert.equal(G.validView({...r,picks:[2,null]},2),false);
});
