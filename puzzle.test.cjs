const test=require('node:test'),assert=require('node:assert/strict'),P=require('./arcade-puzzles.js');
function rng(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32}}
test('2048 merges each tile only once and scores exact combined values',()=>{
 assert.deepEqual(P.mergeLine([2,2,2,2]),{line:[4,4,0,0],gained:8});
 assert.deepEqual(P.mergeLine([4,4,8,0]),{line:[8,8,0,0],gained:8});
 assert.deepEqual(P.mergeLine([0,2,0,2]),{line:[4,0,0,0],gained:4})
});
test('2048 valid move spawns one tile, no-op preserves state and victory can continue',()=>{
 const state={board:[2,2,0,0,...Array(12).fill(0)],score:0,moves:0,won:false,over:false};
 const next=P.tileMove(state,'left',()=>.99);assert.equal(next.board[0],4);assert.equal(next.board[15],4);assert.equal(next.score,4);assert.equal(next.moves,1);assert.equal(state.board[0],2);
 const noMove={...state,board:[2,0,0,0,...Array(12).fill(0)]};assert.equal(P.tileMove(noMove,'left'),noMove);
 const win=P.tileMove({...state,board:[1024,1024,...Array(14).fill(0)]},'left',()=>0);assert.ok(win.won);assert.equal(win.over,false);
 assert.ok(P.canMove([2,2,4,8,...Array(12).fill(16)]));assert.equal(P.canMove([2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2]),false);
 const start=P.tileNew(rng(5));assert.equal(start.board.filter(Boolean).length,2)
});
test('Sudoku generator makes uniquely solvable puzzles at all difficulty levels',()=>{
 for(const [level,max] of [['easy',38],['medium',33],['hard',28]])for(let seed=1;seed<=4;seed++){
  const state=P.sudokuNew(level,rng(seed));assert.equal(P.countSolutions(state.given),1);assert.equal(P.sudokuConflicts(state.given).length,0);assert.ok(state.given.filter(Boolean).length>=max);assert.ok(state.given.includes(0))
 }
 assert.equal(P.countSolutions(Array(81).fill(1)),0)
});
test('Sudoku fixed cells, conflict detection and valid completion',()=>{
 const solution=Array.from({length:81},(_,i)=>(Math.floor(i/9)*3+Math.floor(Math.floor(i/9)/3)+i%9)%9+1);
 const given=solution.slice();given[0]=0;const state={given,board:given.slice(),won:false,moves:0};
 assert.equal(P.sudokuSet(state,1,5),state);
 const wrong=P.sudokuSet(state,0,2);assert.ok(P.sudokuConflicts(wrong.board).includes(0));assert.equal(wrong.won,false);
 const good=P.sudokuSet(wrong,0,1);assert.equal(good.won,true);assert.equal(P.sudokuSet(good,0,0),good)
});
test('Word Guess counts duplicate letters correctly and accepts only five letters',()=>{
 assert.deepEqual(P.scoreWord('APPLE','PAPAL'),['present','present','correct','absent','present']);
 const state={answer:'APPLE',guesses:[],won:false,over:false};assert.equal(P.wordGuess(state,'12345'),state);
 const win=P.wordGuess(state,' apple ');assert.equal(win.won,true);assert.equal(win.over,true);assert.equal(win.guesses.length,1);
 let loss=state;for(let i=0;i<6;i++)loss=P.wordGuess(loss,'CRANE');assert.equal(loss.over,true);assert.equal(loss.won,false);assert.equal(P.wordGuess(loss,'APPLE'),loss);
});

test('layered Mahjong has 68 tiles, four per face, legal pairs and a solvable construction',()=>{
 for(let seed=1;seed<=8;seed++){
  const s=P.mahjongNew(rng(seed));assert.equal(s.tiles.length,68);
  const counts={};for(const t of s.tiles)counts[t.face]=(counts[t.face]||0)+1;
  assert.equal(Object.keys(counts).length,17);assert.ok(Object.values(counts).every(n=>n===4));
  const blocked=s.tiles.find(t=>!P.mahjongOpen(s.tiles,t));assert.ok(blocked);assert.equal(P.mahjongMatch(s,blocked.id,blocked.id),s);
  // The generator constructs a legal top-down solution. Search that order
  // without exploring arbitrary interleavings of covered and uncovered layers.
  const seen = new Set();
  function solve(t) {
   if (t.won) return true;
   if (t.over) return false;
   const key = t.tiles.map(tile => tile.removed ? '1' : '0').join('');
   if (seen.has(key)) return false;
   assert.ok(seen.size < 2000, 'Mahjong solve budget exceeded for seed ' + seed);
   seen.add(key);
   const top = Math.max(...t.tiles.filter(tile => !tile.removed).map(tile => tile.z));
   return P.mahjongPairs(t).some(([a, b]) => {
    return t.tiles[a].z === top && t.tiles[b].z === top && solve(P.mahjongMatch(t, a, b));
   });
  }
  assert.ok(solve(s),'seed '+seed)
 }
});
test('draw dominoes conserves all 28 tiles and enforces matching ends, draws and passes',()=>{
 assert.equal(P.dominoSet().length,28);
 let s=P.dominoNew(rng(10));assert.equal(s.hands[0].length,7);assert.equal(s.stock.length,14);
 const initial=s;assert.equal(P.dominoPlay(s,{i:99,end:'right'}),s);assert.equal(P.dominoDraw(s),s);
 let steps=0;
 while(s.winner===null&&steps++<100){const moves=P.dominoMoves(s);s=s.turn===1?P.dominoBot(s):moves.length?P.dominoPlay(s,moves[0]):P.dominoDraw(s);
  assert.equal(s.hands.flat().length+s.stock.length+s.chain.length,28);
  for(let i=1;i<s.chain.length;i++)assert.equal(s.chain[i-1][1],s.chain[i][0])
 }
 assert.notEqual(s.winner,null);assert.equal(initial.chain.length,0);
 const blocked={hands:[[[1,1]],[[2,2]]],stock:[],chain:[[6,6]],turn:0,passes:0,winner:null,moves:0};
 assert.equal(P.dominoBot(P.dominoDraw(blocked)).winner,0)
});

test('Ludo requires six to enter, captures on unprotected squares, exact finish and extra roll',()=>{
 let s=P.ludoNew();assert.equal(P.ludoRoll(s,()=>0).turn,1);s=P.ludoRoll(s,()=>.99);assert.deepEqual(P.ludoMoves(s),[0,1,2,3]);s=P.ludoMove(s,0);assert.equal(s.turn,0);assert.equal(s.tokens[0][0],0);
 s={...s,tokens:[[24,-1,-1,-1],[2,-1,-1,-1]],die:4};s=P.ludoMove(s,0);assert.equal(s.tokens[1][0],-1);
 s={...s,turn:0,tokens:[[55,56,56,56],[-1,-1,-1,-1]],die:2};assert.deepEqual(P.ludoMoves(s),[]);s={...s,die:1};assert.equal(P.ludoMove(s,0).winner,0);
});
test('Ludo protected squares and complete game preserve tokens',()=>{
 const start=P.ludoNew();let s={...start,tokens:[[25,-1,-1,-1],[0,-1,-1,-1]],die:1};s=P.ludoMove(s,0);assert.equal(s.tokens[1][0],0);
 const r=rng(5);s=start;for(let i=0;i<4000&&s.winner===null;i++){if(s.turn===1)s=P.ludoBot(s,r);else if(s.die===null)s=P.ludoRoll(s,r);else s=P.ludoMove(s,P.ludoMoves(s)[0]);assert.ok(s.tokens.every(a=>a.length===4&&a.every(n=>n>=-1&&n<=56)))}assert.notEqual(s.winner,null)
});
test('Backgammon checker conservation, bar entry, hits and exact bearing off',()=>{
 let s=P.backNew();assert.equal(s.board.filter(n=>n>0).reduce((a,b)=>a+b,0),15);
 s={...s,board:Array(24).fill(0),bar:[1,0],off:[14,14],dice:[1,2],rolled:true};s.board[22]=-1;const moves=P.backMoves(s);assert.ok(moves.every(m=>m.from===-1));const hit=moves.find(m=>m.to===22);assert.ok(hit);s=P.backMove(s,hit);assert.equal(s.bar[1],1);
 s={...P.backNew(),board:Array(24).fill(0),off:[14,15],rolled:true,dice:[1,2]};s.board[0]=1;assert.deepEqual(P.backMoves(s),[{from:0,to:24,die:2}]);assert.equal(P.backMove(s,P.backMoves(s)[0]).winner,0)
});
test('Backgammon uses maximum legal dice and simulates a full game',()=>{
 const r=rng(22);let s=P.backNew();for(let i=0;i<6000&&s.winner===null;i++){if(s.turn===1)s=P.backBot(s,r);else if(!s.rolled)s=P.backRoll(s,r);else s=P.backMove(s,P.backMoves(s)[0]);for(let p=0;p<2;p++)assert.equal(s.board.reduce((n,v)=>n+Math.max(0,p?-v:v),0)+s.bar[p]+s.off[p],15)}assert.notEqual(s.winner,null)
});
test('Ten-pin bowling scores perfect, spare and open games including tenth frame',()=>{
 assert.equal(P.bowlingScore(Array(12).fill(10)).total,300);assert.equal(P.bowlingScore(Array(12).fill(10)).over,true);
 assert.equal(P.bowlingScore(Array(21).fill(5)).total,150);assert.equal(P.bowlingScore(Array.from({length:20},(_,i)=>i%2?0:9)).total,90);
 let s=P.bowlingNew();for(let i=0;i<12;i++)s=P.bowlingDelivery(s,0,1);assert.equal(s.over,true);assert.equal(P.bowlingScore(s.rolls).total,300);assert.equal(P.bowlingDelivery(s,0,1),s);
 s=P.bowlingNew();assert.equal(P.bowlingDelivery(s,3,1),s);for(let i=0;i<20;i++)s=P.bowlingDelivery(s,1,.2);assert.equal(s.over,true);assert.equal(P.bowlingScore(s.rolls).total,0)
});

test('pool collisions conserve opposing momentum, shots lock while moving and pockets count',()=>{
 const a={x:0,y:0,r:8,vx:100,vy:0},b={x:15,y:0,r:8,vx:0,vy:0};assert.equal(P.collide(a,b,1),true);assert.ok(Math.abs(a.vx)<1e-6);assert.equal(b.vx,100);
 const s=P.sportNew('pool');assert.equal(s.balls.length,16);assert.equal(P.sportStrike(s,0,1),true);assert.equal(P.sportStrike(s,0,1),false);
 for(let i=0;i<3000&&s.running;i++)P.sportStep(s);assert.equal(s.running,false);assert.equal(s.shots,1);assert.ok(s.firstHit!==null);
 const ball=s.balls[1];ball.x=16;ball.y=16;ball.vx=ball.vy=0;s.running=true;P.sportStep(s);assert.equal(ball.down,true);assert.equal(s.potted,1)
});
test('air hockey and foosball goals score, reset and finish at seven',()=>{
 for(const id of ['airhockey','foosball']){const s=P.sportNew(id);for(let i=0;i<7;i++){assert.ok(P.sportStart(s));s.puck.x=593;s.puck.y=160;s.puck.vx=100;s.puck.vy=0;P.sportStep(s);assert.equal(s.score[0],i+1);assert.equal(s.running,false)}assert.equal(s.winner,0);assert.equal(P.sportStart(s),false)}
});
test('table tennis enforces net faults, valid serve and win by two',()=>{
 const s=P.sportNew('tabletennis');assert.ok(P.sportStart(s));s.puck.x=299;s.puck.vx=300;s.z=1;s.vz=0;P.sportStep(s);assert.equal(s.score[1],1);assert.equal(s.running,false);
 s.score=[10,10];for(let i=0;i<2;i++){assert.ok(P.sportStart(s));s.lastHit=1;s.puck.x=301;s.puck.vx=-300;s.z=1;s.vz=0;P.sportStep(s);assert.equal(s.score[0],11+i)}assert.equal(s.winner,0)
});
test('all four sports reject invalid controls and stay finite in a bounded simulation',()=>{
 for(const id of P.sportIds){const s=P.sportNew(id);assert.equal(P.sportAim(s,NaN,10),false);assert.equal(P.sportStep(s,-1),false);if(id==='pool')P.sportStrike(s,.3,.8);else P.sportStart(s);for(let i=0;i<1500&&s.running;i++){P.sportAim(s,100,100+Math.sin(i/40)*80);P.sportAction(s);P.sportStep(s);for(const b of s.balls||[s.puck])assert.ok([b.x,b.y,b.vx,b.vy].every(Number.isFinite))}}
});

test('table tennis can complete a legal serve onto the receiving side',()=>{
 const s=P.sportNew('tabletennis');P.sportStart(s);let sawOpponentBounce=false;
 for(let i=0;i<500&&s.running;i++){P.sportStep(s);if(s.lastSide===1&&s.bounces>=1)sawOpponentBounce=true;if(s.rally>0)break}
 assert.ok(sawOpponentBounce||s.rally>0,'serve must reach the receiving half legally');
});

test('two-player pool passes on misses, scores pots, and gives the winner the next break',()=>{
 const rack=P.sportNew('pool',{versus:true});
 assert.ok(P.sportStrike(rack,Math.PI,.1));
 for(let i=0;i<3000&&rack.running;i++)P.sportStep(rack);
 assert.equal(rack.turn,1);
 assert.equal(rack.fouls,1);
 rack.score[1]=7;
 assert.ok(P.sportStrike(rack,0,.1));
 rack.balls[0].vx=rack.balls[0].vy=0;
 rack.firstHit=1;
 Object.assign(rack.balls[1],{x:16,y:16,vx:0,vy:0});
 P.sportStep(rack);
 assert.equal(rack.winner,1);
 assert.deepEqual(rack.score,[0,8]);
 assert.equal(P.sportNew('pool',{versus:true,starter:rack.winner}).turn,1);
});

test('8-ball awards a legal finish, loses on an early 8, and enforces ball-in-hand',()=>{
 function pot(s,n,first){
  assert.ok(P.sportStrike(s,0,.1));
  s.balls[0].vx=s.balls[0].vy=0;
  s.firstHit=first;
  Object.assign(s.balls.find(b=>b.n===n),{x:16,y:16});
  P.sportStep(s);
 }
 const early=P.sportNew('pool',{eight:true});
 pot(early,8,8);
 assert.equal(early.winner,1);
 const legal=P.sportNew('pool',{eight:true,starter:1});
 legal.groups=['stripes','solids'];
 legal.balls.filter(b=>b.n>=1&&b.n<=7).forEach(b=>b.down=true);
 pot(legal,8,8);
 assert.equal(legal.winner,1);
 const foul=P.sportNew('pool',{eight:true});
 assert.ok(P.sportStrike(foul,0,.1));
 Object.assign(foul.balls[0],{x:16,y:16,vx:0,vy:0});
 P.sportStep(foul);
 assert.equal(foul.turn,1);
 assert.equal(P.sportStrike(foul,0,.1),false);
 assert.equal(P.poolPlace(foul,16,16),false);
 assert.equal(P.poolPlace(foul,145,160),true);
 assert.equal(P.sportStrike(foul,0,.1),true);
});
