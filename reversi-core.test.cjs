const test = require('node:test');
const assert = require('node:assert/strict');
require('./arcade-connect-four.js');
const Reversi = globalThis.ReversiCore;
const Arcade = require('./arcade-engine.js');

test('Reversi contract initializes the standard board and legal opening cells', () => {
  const board = Reversi.rules.initialState();
  assert.equal(Reversi.rules.isValidState(board), true);
  assert.deepEqual(Reversi.legalCells(board, 1), [19, 26, 37, 44]);
  assert.deepEqual(Reversi.legalCells(board, 2), [20, 29, 34, 43]);
  assert.equal(Reversi.rules.isValidState(Array(63).fill(0)), false);
});

test('Reversi legal move flips opponents, invalid moves are rejected and views are copied', () => {
  const board = Reversi.rules.initialState();
  const next = Reversi.rules.apply(board, 1, {cell:19});
  assert.ok(next);
  assert.equal(next[19], 1);
  assert.equal(next[27], 1);
  assert.equal(board[27], 2);
  assert.equal(Reversi.rules.apply(board, 1, {cell:0}), null);
  const view = Reversi.rules.view(next, 2);
  view.board[0] = 2;
  assert.equal(next[0], 0);
});

test('Reversi adapter preserves the board state and applies turn and revision updates', () => {
  const state = Arcade.fresh('reversi');
  state.round = 'typed-reversi-test';
  assert.equal(Arcade.apply(state, 1, {i:19}), true);
  assert.equal(state.turn, 2);
  assert.equal(state.a[27], 1);
  assert.equal(state.rev, 1);
  assert.equal(Arcade.apply(state, 2, {i:0}), false);
  assert.equal(Arcade.validView(Arcade.view(state, 2)), true);
});
