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
