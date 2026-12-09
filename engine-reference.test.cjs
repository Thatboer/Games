const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {Chess}=require('chess.js');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const A=new Function('Chess',read('arcade-engine.js')+'\nreturn Arcade;')(Chess);
const B=new Function('Arcade',read('arcade-bots.js')+'\nreturn Bots;')(A);
const copy=s=>JSON.parse(JSON.stringify(s));
function moved(s,m){const t=copy(s);assert.equal(A.apply(t,t.turn,m),true);return t}
function perft(s,depth){if(depth===0)return 1;if(s.winner)return 0;return B.moves(s).reduce((n,m)=>{const t=moved(s,m);return n+perft(t,depth-(s.id==='checkers'&&t.chain>=0?0:1))},0)}
test('checkers opening move tree agrees with published CheckerBoard and BikMove benchmarks',()=>{
 // https://checker-board.blogspot.com/2009/02/perft-for-checkers.html
 // https://www.aartbik.com/MISC/checkers.html
 const expected=[7,49,302,1469,7361,36768];expected.forEach((v,i)=>assert.equal(perft(A.fresh('checkers'),i+1),v,'depth '+(i+1)));
});
test('Reversi opening move tree agrees with OEIS A124004',()=>{
 // https://oeis.org/A124004
 const expected=[4,12,56,244,1396,8200];expected.forEach((v,i)=>assert.equal(perft(A.fresh('reversi'),i+1),v,'depth '+(i+1)));
});
test('Tic-Tac-Toe exhausts every legal game and agrees with known outcome counts',()=>{
 const memo=new Map(),total=s=>{if(s.winner)return [s.winner===1?1:0,s.winner===2?1:0,s.winner===3?1:0];const key=s.boards[0].join('')+s.turn;if(memo.has(key))return memo.get(key);let counts=[0,0,0];for(const m of B.moves(s)){const n=total(moved(s,m));n.forEach((v,i)=>counts[i]+=v)}memo.set(key,counts);return counts};
 assert.deepEqual(total(A.fresh('classic')),[131184,77904,46080]);
});
test('Connect Four opening sequences match independently known early branching',()=>{[7,49,343,2401].forEach((v,i)=>assert.equal(perft(A.fresh('connect'),i+1),v))});
test('Chess library generates reference starting-position counts',()=>{const c=new Chess();const f=d=>{if(!d)return 1;let n=0;for(const m of c.moves({verbose:true})){c.move({from:m.from,to:m.to,promotion:m.promotion});n+=f(d-1);c.undo()}return n};assert.equal(f(1),20);assert.equal(f(2),400);assert.equal(f(3),8902)});
function san(s,m){const c=A.chessGame(s),legal=c.moves({verbose:true}).find(x=>x.san===m);assert.ok(legal,m);const i=q=>'abcdefgh'.indexOf(q[0])+(8-Number(q[1]))*8;assert.equal(A.apply(s,s.turn,{i:i(legal.from),j:i(legal.to),promotion:legal.promotion}),true)}
test('chess adapter supports castling and preserves rook movement',()=>{const s=A.fresh('chess');for(const m of ['e4','e5','Nf3','Nc6','Bc4','Nf6','O-O'])san(s,m);const c=A.chessGame(s);assert.equal(c.get('g1').type,'k');assert.equal(c.get('f1').type,'r');assert.equal(c.get('e1'),undefined)});
test('chess adapter supports en passant and removes captured pawn',()=>{const s=A.fresh('chess');for(const m of ['e4','a6','e5','d5','exd6'])san(s,m);const c=A.chessGame(s);assert.equal(c.get('d6').type,'p');assert.equal(c.get('d5'),undefined)});
test('chess adapter detects threefold repetition as arcade draw',()=>{const s=A.fresh('chess');for(let i=0;i<2;i++)for(const m of ['Nf3','Nf6','Ng1','Ng8'])san(s,m);assert.equal(s.winner,3);assert.equal(A.chessGame(s).isThreefoldRepetition(),true)});
test('chess engine supports underpromotion, stalemate and insufficient material',()=>{const p=new Chess('7k/P7/8/8/8/8/8/4K3 w - - 0 1');p.move({from:'a7',to:'a8',promotion:'n'});assert.equal(p.get('a8').type,'n');assert.equal(p.isInsufficientMaterial(),true);assert.equal(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').isStalemate(),true)});
test('fleet is five standard ship lengths; grid and secret view have the expected dimensions',()=>{const s=A.fresh('battleship');assert.equal(A.FLEET_SIZE,10);assert.equal(A.SHIP_COUNT,5);assert.deepEqual(s.placements[0].map(x=>x.len),[5,4,3,3,2]);assert.equal(s.fleets[0].length,100);assert.equal(s.fleets[0].filter(Boolean).length,17);assert.equal(s.shots[0].length,100);assert.equal(A.view(s,1).placements[1],null);assert.equal(B.moves(s).length,0)});
test('fleet bot never needs secret opposing positions',()=>{const s=A.fresh('battleship');A.apply(s,1,{type:'ready'});A.apply(s,2,{type:'ready'});for(let i=0;i<20&&!s.winner;i++){const view=A.view(s,s.turn);const m=B.turn(view,'hard');assert.ok(m);assert.equal(A.apply(s,s.turn,m),true)}});
test('seeded complete board games preserve legal turns, terminal state and score invariants',()=>{
 let seed=0x7a251a;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 for(const id of ['classic','ultimate','connect','gomoku','dots','reversi','checkers','battleship'])for(let n=0;n<12;n++){
 const s=A.fresh(id);if(id==='battleship'){assert.ok(A.apply(s,1,{type:'ready'}));assert.ok(A.apply(s,2,{type:'ready'}))}
 let steps=0;while(!s.winner&&steps++<700){const options=B.moves(s);assert.ok(options.length,id+' no move');const old=s.rev;const m=options[Math.floor(rand()*options.length)];assert.ok(A.apply(s,s.turn,m),id+' rejected legal move');assert.equal(s.rev,old+1)}
 assert.ok(s.winner,id+' did not finish');assert.equal(B.moves(s).length,0);if(id==='dots')assert.equal(s.score[0]+s.score[1],16);if(id==='battleship')assert.equal(s.sunk[s.winner-1].length,5);
 if(id==='classic'||id==='ultimate')assert.equal(s.moves.length,steps);
 }
});
test('Pong has bounded paddles and terminates at five points in full simulations',()=>{for(let n=0;n<8;n++){const s=A.fresh('pong');A.apply(s,1,{type:'start'});let t=0;while(!s.winner&&t++<30000){assert.ok(A.apply(s,1,{type:'paddle',y:150+Math.sin(t*.047+n)*105}));assert.ok(A.apply(s,2,B.pong(s,'medium',t*30)));A.tick(s);assert.ok(s.y.every(y=>y>=28&&y<=272));assert.ok(s.ball.every(Number.isFinite))}assert.ok(s.winner);assert.equal(s.score[s.winner-1],5)}});
test('Snake full simulations keep legal cells and stop on terminal state',()=>{for(let n=0;n<12;n++){const s=A.fresh('snake');A.apply(s,1,{type:'start'});let t=0;while(!s.winner&&t++<1000){const bot=B.snake(s,'medium');if(bot)assert.ok(A.apply(s,2,bot));A.tick(s);if(!s.winner)assert.ok(s.snakes.flat().every(([x,y])=>x>=0&&x<20&&y>=0&&y<16))}assert.ok(s.winner);assert.equal(A.tick(s),false)}});
test('Golf bounded simulation finishes or caps each player without invalid coordinates',()=>{for(let n=0;n<6;n++){const s=A.fresh('golf');let k=0;while(!s.winner&&k++<30){const m=B.turn(s,'hard');assert.ok(m);assert.ok(A.apply(s,s.turn,m));assert.ok(s.balls.every(([x,y])=>x>=12&&x<=588&&y>=12&&y<=288))}assert.ok(s.winner);assert.ok(s.done.every(Boolean));assert.ok(s.strokes.every(x=>x<=15))}});
test('Draw engine copies input and does not expose hidden word to guesser',()=>{const s=A.fresh('draw'),points=[0,0,1,1];assert.ok(A.apply(s,1,{type:'stroke',points}));points[0]=9;assert.equal(s.strokes[0][0],0);assert.equal(A.view(s,2).word,null);assert.ok(A.apply(s,2,{type:'guess',text:s.word}));assert.equal(s.winner,2)});
test('Reaction rejects invalid timestamps, handles early and valid input, and stops after result',()=>{const s=A.fresh('reaction');assert.equal(A.apply(s,1,{type:'start'},NaN),false);assert.ok(A.apply(s,1,{type:'start'},0));const at=s.goAt;assert.equal(A.view(s,2).goAt,0);assert.ok(A.tick(s,at));assert.ok(A.apply(s,2,{type:'hit'},at+155));assert.equal(s.ms,155);assert.equal(A.apply(s,1,{type:'hit'},at+156),false)});
