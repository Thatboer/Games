const test = require('node:test');
const assert = require('node:assert/strict');
require('./arcade-connect-four.js');
const Checkers = globalThis.CheckersCore;
const Arcade = require('./arcade-engine.js');
const stateFor = (board, turn=1, chain=-1, quiet=0, positions={}) => {
  const position = board.join(',') + '|' + turn;
  return {board,turn,chain,quiet,positions:{...positions,[position]:positions[position]||1},winner:0};
};

test('Checkers initial position has twelve pieces each and seven legal opening moves', () => {
  const state = Checkers.rules.initialState();
  assert.equal(Checkers.rules.isValidState(state), true);
  assert.equal(state.board.filter(piece=>Math.abs(piece)===1).length,12);
  assert.equal(state.board.filter(piece=>Math.abs(piece)===2).length,12);
  assert.equal(Checkers.legalMoves(state.board,1).length,7);
});

test('Checkers enforces turns and mandatory captures', () => {
  let board=Array(64).fill(0);board[40]=1;board[33]=2;board[17]=2;
  const state=stateFor(board);
  assert.deepEqual(Checkers.legalMoves(state.board,1),[{from:40,to:26}]);
  assert.equal(Checkers.rules.apply(state,2,{from:40,to:26}),null);
  assert.equal(Checkers.rules.apply(state,1,{from:40,to:32}),null);
});

test('Checkers supports multi-jumps and keeps the capturing player active', () => {
  let board=Array(64).fill(0);board[42]=1;board[33]=2;board[17]=2;
  let state=stateFor(board);
  state=Checkers.rules.apply(state,1,{from:42,to:24});
  assert.ok(state);assert.equal(state.turn,1);assert.equal(state.chain,24);assert.equal(state.board[33],0);
  assert.deepEqual(Checkers.legalMoves(state.board,1,state.chain),[{from:24,to:10}]);
  const next=Checkers.rules.apply(state,1,{from:24,to:10});
  assert.ok(next);assert.equal(next.turn,2);assert.equal(next.chain,-1);assert.equal(next.board[17],0);
});

test('Checkers promotes men, detects a win and copies state and views', () => {
  const board=Array(64).fill(0);board[8]=1;
  const state=stateFor(board);
  const next=Checkers.rules.apply(state,1,{from:8,to:1});
  assert.ok(next);assert.equal(next.board[1],-1);assert.equal(next.winner,1);
  assert.equal(state.board[8],1);
  const view=Checkers.rules.view(next,2);view.board[1]=0;
  assert.equal(next.board[1],-1);
});

test('Checkers recognizes the eighty quiet king-move draw', () => {
  const board=Array(64).fill(0);board[17]=-1;board[46]=-2;
  const state=stateFor(board,1,-1,79);
  const next=Checkers.rules.apply(state,1,{from:17,to:8});
  assert.ok(next);assert.equal(next.quiet,80);assert.equal(next.winner,3);
});

test('Checkers records repetition and draws on the third position occurrence', () => {
  const board=Array(64).fill(0);board[17]=-1;board[46]=-2;
  const state=stateFor(board);
  const probe=Checkers.rules.apply(state,1,{from:17,to:8});
  assert.ok(probe);
  const repeatedKey=probe.board.join(',')+'|'+probe.turn;
  const withHistory={...state,positions:{...state.positions,[repeatedKey]:2}};
  const next=Checkers.rules.apply(withHistory,1,{from:17,to:8});
  assert.ok(next);assert.equal(next.positions[repeatedKey],3);assert.equal(next.winner,3);
});

test('Checkers adapter keeps legacy arrays and routes moves through typed rules', () => {
  const state=Arcade.fresh('checkers');state.round='typed-checkers-test';
  assert.equal(Arcade.apply(state,1,{i:40,j:33}),true);
  assert.equal(state.a[40],0);assert.equal(state.a[33],1);assert.equal(state.turn,2);assert.equal(state.rev,1);
  assert.equal(Arcade.apply(state,1,{i:42,j:34}),false);
  assert.equal(Arcade.validView(Arcade.view(state,2)),true);
});
