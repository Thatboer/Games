const test = require('node:test');
const assert = require('node:assert/strict');
require('./arcade-connect-four.js');
const Gomoku = globalThis.GomokuCore;
const Arcade = require('./arcade-engine.js');

test('Gomoku contract validates its 15 by 15 board and returns copied legal-cell views', () => {
  const board = Gomoku.rules.initialState();
  assert.equal(board.length, 225);
  assert.equal(Gomoku.rules.isValidState(board), true);
  const view = Gomoku.rules.view(board, 1);
  assert.equal(view.legalCells.length, 225);
  view.board[112] = 1;
  assert.equal(board[112], 0);
  assert.equal(Gomoku.rules.isValidState(Array(224).fill(0)), false);
});

test('Gomoku accepts legal placements and detects horizontal, vertical and diagonal five', () => {
  for (const cells of [
    [105, 106, 107, 108, 109],
    [30, 45, 60, 75, 90],
    [30, 46, 62, 78, 94]
  ]) {
    const board = Array(225).fill(0);
    for (const cell of cells) board[cell] = 1;
    assert.equal(Gomoku.winner(board), 1);
    assert.equal(Gomoku.hasWon(board, cells[2], 1), true);
  }
  let board = Gomoku.rules.initialState();
  board = Gomoku.rules.apply(board, 1, {cell:112});
  assert.ok(board);
  assert.equal(Gomoku.rules.apply(board, 2, {cell:112}), null);
  assert.equal(Gomoku.rules.apply(board, 1, {cell:225}), null);
});

test('Gomoku adapter preserves state shape and routes legal moves through typed rules', () => {
  const state = Arcade.fresh('gomoku');
  state.round = 'typed-gomoku-test';
  for (let n = 0; n < 5; n++) {
    assert.equal(Arcade.apply(state, 1, {i:105+n}), true);
    if (n < 4) assert.equal(Arcade.apply(state, 2, {i:120+n}), true);
  }
  assert.equal(state.winner, 1);
  assert.equal(state.a[105], 1);
  assert.equal(state.rev, 9);
  assert.equal(Arcade.apply(state, 2, {i:104}), false);
  assert.equal(Arcade.validView(Arcade.view(state, 2)), true);
});
