const test = require('node:test');
const assert = require('node:assert/strict');
const bundle = require('./arcade-connect-four.js');
const Classic = globalThis.ClassicCore;
const Arcade = require('./arcade-engine.js');

test('Classic Tic-Tac-Toe contract creates independent valid boards and views', () => {
  const board = Classic.rules.initialState();
  assert.equal(Classic.rules.isValidState(board), true);
  const view = Classic.rules.view(board, 2);
  assert.deepEqual(view.legalCells, [0,1,2,3,4,5,6,7,8]);
  view.board[0] = 1;
  assert.equal(board[0], 0);
  assert.equal(bundle.rules.id, 'connect');
});

test('Classic Tic-Tac-Toe typed rules accept legal cells and reject invalid or terminal moves', () => {
  let board = Classic.rules.initialState();
  for (const [player, cell] of [[1,0],[2,3],[1,1],[2,4],[1,2]]) {
    board = Classic.rules.apply(board, player, {cell});
    assert.ok(board);
  }
  assert.equal(Classic.rules.view(board, 2).winner, 1);
  assert.equal(Classic.rules.apply(board, 2, {cell:5}), null);
  assert.equal(Classic.rules.apply(Classic.rules.initialState(), 1, {cell:9}), null);
});

test('classic game adapter routes accepted moves through typed rules and keeps serialized shape', () => {
  const state = Arcade.fresh('classic');
  state.round = 'typed-classic-test';
  for (const [player, cell] of [[1,0],[2,3],[1,1],[2,4],[1,2]])
    assert.equal(Arcade.apply(state, player, {b:0,i:cell}), true);
  assert.equal(state.winner, 1);
  assert.deepEqual(state.boards[0], [1,1,1,2,2,0,0,0,0]);
  assert.equal(state.moves.length, 5);
  assert.equal(Arcade.apply(state, 2, {b:0,i:5}), false);
  assert.equal(Arcade.validView(Arcade.view(state, 2)), true);
});
