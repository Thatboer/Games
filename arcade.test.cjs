const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {Chess}=require('chess.js');
const root=__dirname;
const A=new Function('Chess',fs.readFileSync(path.join(root,'arcade-engine.js'),'utf8')+'\nreturn Arcade;')(Chess);
const B=new Function('Arcade',fs.readFileSync(path.join(root,'arcade-bots.js'),'utf8')+'\nreturn Bots;')(A);
(function register(A,B,test,assert){
const eq=(a,b)=>assert.equal(a,b),ok=x=>assert.ok(x),same=(a,b)=>assert.deepEqual(a,b);
const move=(s,p,m)=>ok(A.apply(s,p,m));
const blocked=(s,p,m)=>{const before=JSON.stringify(s);eq(A.apply(s,p,m),false);eq(JSON.stringify(s),before)};
const fleet=()=>{let s=A.fresh('battleship');move(s,1,{type:'ready'});move(s,2,{type:'ready'});return s};
const square=(r,c)=>r*8+c;
for(const id of Object.keys(A.names))test(id+' initializes and rejects invalid actor',()=>{const s=A.fresh(id);eq(s.id,id);eq(s.winner,0);blocked(s,'1',{});blocked(s,0,{});blocked(s,3,{})});
test('classic detects win and locks terminal moves',()=>{let s=A.fresh('classic');for(const [p,i] of [[1,0],[2,3],[1,1],[2,4],[1,2]])move(s,p,{b:0,i});eq(s.winner,1);blocked(s,2,{b:0,i:8})});
test('classic rejects occupied and out-of-turn moves and draws',()=>{let s=A.fresh('classic');move(s,1,{b:0,i:0});blocked(s,2,{b:0,i:0});blocked(s,1,{b:0,i:1});for(const i of [1,2,4,3,5,7,6,8])move(s,s.turn,{b:0,i});eq(s.winner,3)});
test('ultimate enforces destination and opens choice on closed board',()=>{let s=A.fresh('ultimate');move(s,1,{b:0,i:8});eq(s.target,8);blocked(s,2,{b:0,i:1});move(s,2,{b:8,i:4});eq(s.target,4);s.claims[3]=2;move(s,1,{b:4,i:3});eq(s.target,-1)});
test('ultimate claims small and large wins; drawn boards do not win',()=>{let s=A.fresh('ultimate');s.claims[0]=s.claims[1]=1;s.boards[2][0]=s.boards[2][1]=1;move(s,1,{b:2,i:2});eq(s.claims[2],1);eq(s.winner,1);let t=A.fresh('ultimate');t.claims=[3,3,3,1,2,1,2,1,0];t.boards[8]=[1,2,1,1,2,2,2,1,0];move(t,1,{b:8,i:8});eq(t.winner,3)});
test('connect four drops pieces and detects vertical win',()=>{let s=A.fresh('connect');for(let k=0;k<3;k++){move(s,1,{i:0});move(s,2,{i:1})}eq(s.a[35],1);move(s,1,{i:0});eq(s.winner,1)});
test('connect four horizontal and diagonal detection',()=>{let s=A.fresh('connect');for(let k=0;k<3;k++){move(s,1,{i:k});move(s,2,{i:k})}move(s,1,{i:3});eq(s.winner,1);s=A.fresh('connect');s.a[35]=1;s.a[29]=1;s.a[23]=1;s.a[38]=2;s.a[31]=2;s.a[24]=2;move(s,1,{i:3});eq(s.winner,1)});
test('connect four rejects a full column',()=>{let s=A.fresh('connect');for(let n=0;n<6;n++)move(s,s.turn,{i:0});blocked(s,s.turn,{i:0})});
test('gomoku five in a row and occupied rejection',()=>{let s=A.fresh('gomoku');for(let k=0;k<4;k++){move(s,1,{i:k});blocked(s,2,{i:k});move(s,2,{i:15+k})}move(s,1,{i:4});eq(s.winner,1)});
test('dots and boxes claims box, retains turn and rejects used edge',()=>{let s=A.fresh('dots');for(const [p,axis,i] of [[1,'h',0],[2,'v',0],[1,'h',4],[2,'v',1]])move(s,p,{axis,i});eq(s.score[1],1);eq(s.turn,2);blocked(s,2,{axis:'h',i:0})});
test('dots and boxes ends when all boxes owned',()=>{let s=A.fresh('dots');while(!s.winner){let m=B.moves(s)[0];ok(m);move(s,s.turn,m)}eq(s.score[0]+s.score[1],16)});
test('reversi rejects illegal move and flips opponent',()=>{let s=A.fresh('reversi');blocked(s,1,{i:0});move(s,1,{i:19});eq(s.a[27],1);eq(s.turn,2)});
test('reversi passes and terminates without deadlocks',()=>{let s=A.fresh('reversi'),n=0;while(!s.winner&&n++<61){let m=B.moves(s)[0];ok(m);move(s,s.turn,m)}ok(s.winner);ok(n<=60)});
test('checkers enforces forward moves and required captures',()=>{let s=A.fresh('checkers');blocked(s,1,{i:40,j:49});move(s,1,{i:40,j:33});s.a=Array(64).fill(0);s.turn=1;s.a[42]=s.a[46]=1;s.a[35]=2;s.a[19]=2;blocked(s,1,{i:46,j:39});move(s,1,{i:42,j:28});eq(s.chain,28);eq(s.turn,1);move(s,1,{i:28,j:10});eq(s.winner,1)});
test('checkers crowns a piece; kings may move backward',()=>{let s=A.fresh('checkers');s.a=Array(64).fill(0);s.a[10]=1;s.a[47]=2;move(s,1,{i:10,j:3});eq(s.a[3],-1);ok(A.checkMoves(s.a,1).some(m=>m[0]===3&&m[1]===10))});
test('checkers repeated positions end in draw',()=>{let s=A.fresh('checkers');s.a=Array(64).fill(0);s.a[56]=-1;s.a[7]=-2;for(let n=0;n<3&&!s.winner;n++){for(const [p,i,j] of [[1,56,49],[2,7,14],[1,49,56],[2,14,7]]){if(s.winner)break;move(s,p,{i,j})}}eq(s.winner,3)});
test('chess rejects illegal move and accepts legal opening',()=>{let s=A.fresh('chess');blocked(s,1,{i:52,j:28});move(s,1,{i:52,j:36});eq(s.history[0],'e4');eq(s.turn,2)});
test('chess detects checkmate',()=>{let s=A.fresh('chess');for(const [p,i,j] of [[1,53,45],[2,12,28],[1,54,38],[2,3,39]])move(s,p,{i,j});eq(s.winner,2)});
test('chess engine and all difficulties choose legal moves',()=>{let s=A.fresh('chess');move(s,1,{i:52,j:36});for(const level of ['easy','medium','hard','expert']){let t=JSON.parse(JSON.stringify(s));move(t,2,B.turn(t,level));eq(t.history.length,2)}});
test('fleet random layouts never overlap and cover 17 cells',()=>{for(let k=0;k<100;k++){let a=A.fleetGrid(A.randomFleet());ok(a);eq(a.filter(Boolean).length,17);eq(new Set(a.filter(Boolean)).size,5)}});
test('fleet can move and rotate; reject overlap and bounds atomically',()=>{let s=A.fresh('battleship');s.placements[0]=s.placements[0].map((v,i)=>({...v,row:i*2,col:0,dir:'h'}));s.fleets[0]=A.fleetGrid(s.placements[0]);blocked(s,1,{type:'place',shipId:'carrier',row:7,col:7,dir:'h'});blocked(s,1,{type:'place',shipId:'destroyer',row:0,col:0,dir:'h'});move(s,1,{type:'place',shipId:'destroyer',row:6,col:6,dir:'v'});same(A.shipCells(s.placements[0][4]),[66,76]);move(s,1,{type:'place',shipId:'destroyer',row:6,col:6,dir:'h'});same(A.shipCells(s.placements[0][4]),[66,67])});
test('fleet readiness independent; no shots before ready; no edits after lock',()=>{let s=A.fresh('battleship');blocked(s,1,{type:'fire',i:0});move(s,2,{type:'ready'});blocked(s,2,{type:'shuffle'});blocked(s,1,{i:0});move(s,1,{type:'ready'});eq(s.phase,'battle');eq(s.turn,1);blocked(s,1,{type:'shuffle'});blocked(s,2,{type:'fire',i:0})});
test('fleet view hides opposing layout and reveals only sunk ships',()=>{let s=fleet(),ship=s.placements[1][0];eq(A.view(s,1).placements[1],null);eq(A.view(s,2).fleets[0],null);const ownMiss=s.fleets[0].map((v,i)=>v?null:i).filter(v=>v!==null);for(const [n,i] of A.shipCells(ship).entries()){move(s,1,{type:'fire',i});if(!s.winner)move(s,2,{type:'fire',i:ownMiss[n]})}eq(s.sunk[0].length,1);same(A.view(s,1).sunk[0][0],ship);eq(A.view(s,1).placements[1],null)});
test('fleet hit/miss, duplicate shot and win after all ships sink',()=>{let s=fleet(),hits=s.fleets[1].map((v,i)=>v?i:null).filter(v=>v!==null),misses=s.fleets[0].map((v,i)=>v?null:i).filter(v=>v!==null);for(let k=0;k<hits.length;k++){if(k)blocked(s,1,{type:'fire',i:hits[0]});move(s,1,{type:'fire',i:hits[k]});eq(s.shots[0][hits[k]],2);if(!s.winner){move(s,2,{type:'fire',i:misses[k]});eq(s.shots[1][misses[k]],1)}}eq(s.winner,1);eq(s.sunk[0].length,5);ok(A.view(s,1).placements[1])});
test('pong clamps paddles and handles scoring and winner',()=>{let s=A.fresh('pong');blocked(s,1,{type:'paddle',y:0});move(s,1,{type:'start'});move(s,1,{type:'paddle',y:-50});eq(s.y[0],28);move(s,2,{type:'paddle',y:1000});eq(s.y[1],272);s.score[1]=4;s.ball=[1,150,-4,0];ok(A.tick(s));eq(s.score[1],5);eq(s.winner,2);eq(A.tick(s),false)});
test('pong bounces from wall and paddle',()=>{let s=A.fresh('pong');move(s,1,{type:'start'});s.ball=[25,150,-4,0];ok(A.tick(s));ok(s.ball[2]>0);s.ball=[300,9,2,-4];ok(A.tick(s));ok(s.ball[3]>0)});
test('snake prevents reverse, eats food and grows',()=>{let s=A.fresh('snake');move(s,1,{type:'start'});blocked(s,1,{type:'dir',i:3});s.food=[5,8];ok(A.tick(s));eq(s.score[0],1);eq(s.snakes[0].length,4)});
test('snake wall collision and head-on collision',()=>{let s=A.fresh('snake');move(s,1,{type:'start'});s.snakes[0]=[[19,8],[18,8],[17,8]];ok(A.tick(s));eq(s.winner,2);s=A.fresh('snake');move(s,1,{type:'start'});s.snakes=[[[8,8],[7,8],[6,8]],[[10,8],[11,8],[12,8]]];ok(A.tick(s));eq(s.winner,3)});
test('draw protects word, validates strokes and rejects empty guesses',()=>{let s=A.fresh('draw');eq(A.view(s,2).word,null);blocked(s,2,{type:'stroke',points:[0,0,1,1]});blocked(s,1,{type:'stroke',points:[-1,0,1,1]});blocked(s,2,{type:'guess',text:' '});move(s,1,{type:'stroke',points:[0,0,1,1]});eq(s.strokes.length,1);move(s,2,{type:'guess',text:s.word.toUpperCase()});eq(s.winner,2)});
test('draw ends at ten wrong guesses and caps stroke count',()=>{let s=A.fresh('draw');s.strokes=Array(3500).fill([0,0,1,1]);blocked(s,1,{type:'stroke',points:[0,0,1,1]});for(let i=0;i<10;i++)move(s,2,{type:'guess',text:'incorrect'});eq(s.winner,1)});
test('golf validates putt and tracks strokes and holed flag',()=>{let s=A.fresh('golf');blocked(s,1,{angle:0,power:Infinity});blocked(s,1,{angle:0,power:0});s.balls[0]=[530,150];move(s,1,{angle:0,power:10});eq(s.strokes[0],1);eq(s.holed[0],true);eq(s.turn,2)});
test('golf completed hole beats capped-out player',()=>{let s=A.fresh('golf');s.balls[0]=[530,150];s.strokes[0]=14;move(s,1,{angle:0,power:10});s.strokes[1]=14;move(s,2,{angle:Math.PI,power:5});eq(s.done[1],true);eq(s.holed[1],false);eq(s.winner,1)});
test('reaction protects scheduled time, false starts lose',()=>{let s=A.fresh('reaction');ok(A.apply(s,1,{type:'start'},0));eq(A.view(s,2).goAt,0);ok(A.apply(s,2,{type:'hit'},100));eq(s.winner,1);eq(s.ms,null)});
test('reaction uses scheduled time even if tick is late',()=>{let s=A.fresh('reaction');ok(A.apply(s,1,{type:'start'},0));let at=s.goAt;ok(A.tick(s,at+75));ok(A.apply(s,2,{type:'hit'},at+200));eq(s.winner,2);eq(s.ms,200);s=A.fresh('reaction');ok(A.apply(s,1,{type:'start'},0));ok(A.apply(s,2,{type:'hit'},s.goAt+12));eq(s.ms,12);eq(s.winner,2)});
for(const id of ['classic','ultimate','connect','gomoku','dots','reversi','checkers','battleship','golf','uno'])test(id+' bot chooses legal moves at all difficulty levels',()=>{for(const level of ['easy','medium','hard','expert']){let s=id==='battleship'?fleet():A.fresh(id);for(let i=0;i<4&&!s.winner;i++){let m=B.turn(s,level);ok(m);move(s,s.turn,m)}}});
test('classic hard bot cannot lose from either seat',()=>{
 for(const bot of [1,2]){
  const seen=new Set();
  function visit(state){
   if(state.winner){assert.notEqual(state.winner,3-bot);return}
   const key=state.boards[0].join('');
   if(seen.has(key))return;
   seen.add(key);
   const actions=state.turn===bot?[B.turn(state,'hard')]:B.moves(state);
   for(const action of actions){
    const next=structuredClone(state);
    assert.ok(A.apply(next,next.turn,action));
    visit(next);
   }
  }
  visit(A.fresh('classic'));
 }
});
test('classic hard bot blocks immediate win',()=>{let s=A.fresh('classic');for(const [p,i] of [[1,0],[2,4],[1,1]])move(s,p,{b:0,i});eq(B.turn(s,'hard').i,2)});
test('realtime bots generate legal paddle and direction actions',()=>{for(const level of ['easy','medium','hard','expert']){let s=A.fresh('pong');move(s,1,{type:'start'});move(s,2,B.pong(s,level,100));s=A.fresh('snake');move(s,1,{type:'start'});move(s,2,B.snake(s,level))}});
test('computer can draw every built-in word with valid coordinates',()=>{for(const word of ['apple','rocket','tree','cat','house','boat','moon','guitar','flower','pizza','kite','robot']){let s=A.fresh('draw');s.drawer=2;for(const points of B.drawing(word))move(s,2,{type:'stroke',points});ok(s.strokes.length)}});
})(A,B,test,assert);

test('network snapshot shape accepts every initial main game and rejects invalid core fields',()=>{
 for(const id of Object.keys(A.names)){
  const s=A.fresh(id);s.round='test-round';for(const seat of [1,2]){const v=A.view(s,seat);assert.ok(A.validView(v),id+' view '+seat);assert.equal(A.validView({...v,rev:-1}),false);assert.equal(A.validView({...v,round:123}),false)}
 }
 assert.equal(A.validView({id:'__proto__',round:'x',rev:0}),false);
});

test('Pong hard opponent predicts wall bounce using public ball state',()=>{const s=A.fresh('pong');s.ball=[560,287,4,7];s.y[1]=270;assert.equal(B.predictPong(s),271);assert.equal(B.pong(s,'hard',0).y,271);assert.equal(B.predictPong({...s,ball:[300,100,-4,2]}),150)});

test('drawing guesser recognizes its public templates without the answer',()=>{
 for(const word of ['apple','rocket','tree','cat','house','boat','moon','guitar','flower','pizza','kite','robot'])assert.equal(B.guessDrawing(B.drawing(word),'hard',0),word);
});
test('Battleship computer can choose legal shots from redacted public state',()=>{
 const s=A.fresh('battleship');A.apply(s,1,{type:'ready'});A.apply(s,2,{type:'ready'});
 const publicState=A.view(s,1);assert.equal(publicState.fleets[1],null);
 const m=B.turn(publicState,'hard');assert.ok(A.apply(s,1,m))
});

test('expert connect four blocks an immediate opponent win and takes its own win',()=>{
 const s=A.fresh('connect');s.a[35]=s.a[28]=s.a[21]=1;s.turn=2;assert.deepEqual(B.turn(s,'expert'),{i:0});
 s.a[36]=s.a[29]=s.a[22]=2;assert.deepEqual(B.turn(s,'expert'),{i:1})
});
test('expert strategy opponents return legal actions without mutating input',()=>{
 for(const id of ['classic','ultimate','connect','checkers','chess','battleship']){
  const s=A.fresh(id);if(id==='battleship'){A.apply(s,1,{type:'ready'});A.apply(s,2,{type:'ready'})}
  const before=JSON.stringify(s),m=B.turn(id==='battleship'?A.view(s,s.turn):s,'expert');assert.equal(JSON.stringify(s),before,id);assert.ok(m,id);assert.ok(A.apply(s,s.turn,m),id)
 }
});
test('chess AI sees immediate checkmate on every difficulty',()=>{
 const s=A.fresh('chess');for(const [p,m] of [[1,{i:53,j:45}],[2,{i:12,j:28}],[1,{i:54,j:38}]])assert.ok(A.apply(s,p,m));
 for(const level of ['easy','medium','hard','expert']){const t=JSON.parse(JSON.stringify(s));assert.ok(A.apply(t,2,B.turn(t,level)));assert.equal(t.winner,2)}
});
test('record public-board AI response-time benchmark (not a device guarantee)',()=>{
 const output=[];for(const id of ['connect','ultimate','checkers','chess']){const s=A.fresh(id);const start=performance.now();assert.ok(B.turn(s,'hard'));output.push(id+' '+(performance.now()-start).toFixed(1)+'ms')}
 console.log('AI benchmark: '+output.join(', '))
});

test('Snake opponents avoid walls and occupied cells at every difficulty', () => {
 const state = A.fresh('snake');
 state.snakes = [[[10,6],[11,6],[11,7]], [[10,7],[9,7]]];
 state.dir = [[-1,0],[1,0]];
 state.food = [12,6];
 const original = JSON.stringify(state);
 for (const level of ['easy','medium','hard','expert']) {
  assert.deepEqual(B.snake(state,level),{type:'dir',i:2});
 }
 assert.equal(JSON.stringify(state),original);
});

test('actor-specific network views accept every valid game and reject private hand, fleet, answer or timing leaks',()=>{
 for(const id of Object.keys(A.names)){
  const s=A.fresh(id);s.round='privacy-test';
  for(const p of [1,2])assert.ok(A.validPlayerView(A.view(s,p),p),id+' seat '+p);
 }
 const uno=A.fresh('uno',{players:6});uno.round='uno-private';
 const v=A.view(uno,3);assert.ok(A.validPlayerView(v,3,6));
 assert.equal(A.validPlayerView({...v,hands:uno.hands},3,6),false);
 assert.equal(A.validPlayerView({...v,drawn:uno.hands[0][0]},3,6),false);
 const battle=A.fresh('battleship');battle.round='fleet';assert.equal(A.validPlayerView(battle,2),false);
 const draw=A.fresh('draw');draw.round='drawing';assert.equal(A.validPlayerView(draw,2),false);
 const reaction=A.fresh('reaction');reaction.round='reaction';A.apply(reaction,1,{type:'start'},1000);assert.equal(A.validPlayerView(reaction,2),false);assert.ok(A.validPlayerView(A.view(reaction,2),2))
});
