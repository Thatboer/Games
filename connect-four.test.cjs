const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./arcade-connect-four.js');
const C = core;
const A = require('./arcade-engine.js');
const fs = require('node:fs');
const Bots = new Function('Arcade', fs.readFileSync('arcade-bots.js', 'utf8') + '\nreturn Bots;')(A);

test('Connect Four exposes only columns that can accept a piece', () => {
  const board = Array(42).fill(0);
  for (let row = 0; row < 6; row++) board[row * 7 + 2] = row % 2 + 1;
  assert.deepEqual(C.legalColumns(board), [0, 1, 3, 4, 5, 6]);
  assert.deepEqual(C.legalColumns(Array(41).fill(0)), []);
});

test('drops obey gravity, return a new board and preserve the old board', () => {
  const board = Array(42).fill(0);
  const first = C.drop(board, 1, 4);
  assert.ok(first);
  assert.equal(first.row, 5);
  assert.equal(first.board[39], 1);
  assert.deepEqual(board, Array(42).fill(0));
  const second = C.drop(first.board, 2, 4);
  assert.equal(second.row, 4);
  assert.equal(second.board[32], 2);
});

test('rejects invalid players, columns, malformed cells and floating pieces', () => {
  const empty = Array(42).fill(0);
  for (const column of [-1, 7, 1.5, NaN]) assert.equal(C.drop(empty, 1, column), null);
  assert.equal(C.drop(empty, 3, 0), null);
  assert.equal(C.drop([...empty.slice(1), 9], 1, 0), null);
  const floating = [...empty]; floating[0] = 1;
  assert.equal(C.isBoard(floating), false);
  assert.equal(C.drop(floating, 2, 1), null);
});

test('detects vertical and horizontal wins only for the placed player', () => {
  let board = Array(42).fill(0);
  for (let n = 0; n < 3; n++) {
    board = C.drop(board, 1, 0).board;
    board = C.drop(board, 2, 1).board;
  }
  const vertical = C.drop(board, 1, 0);
  assert.equal(vertical.winner, 1);

  board = Array(42).fill(0);
  for (let col = 0; col < 4; col++) board[35 + col] = 2;
  assert.equal(C.hasWon(board, 5, 3, 2), true);
  assert.equal(C.hasWon(board, 5, 3, 1), false);
});

test('detects diagonal wins in both directions', () => {
  const rising = Array(42).fill(0);
  const risingCells = [[5, 0], [4, 1], [3, 2], [2, 3]];
  for (const [row, col] of risingCells) {
    for (let r = 5; r > row; r--) rising[r * 7 + col] = 2;
    rising[row * 7 + col] = 1;
  }
  assert.equal(C.isBoard(rising), true);
  assert.equal(C.hasWon(rising, 2, 3, 1), true);

  const falling = Array(42).fill(0);
  const fallingCells = [[2, 0], [3, 1], [4, 2], [5, 3]];
  for (const [row, col] of fallingCells) {
    for (let r = 5; r > row; r--) falling[r * 7 + col] = 2;
    falling[row * 7 + col] = 1;
  }
  assert.equal(C.isBoard(falling), true);
  assert.equal(C.hasWon(falling, 5, 3, 1), true);
});

test('the existing game adapter uses the typed core and preserves network state shape', () => {
  const state = A.fresh('connect');
  state.round = 'connect-four-test';
  for (let n = 0; n < 3; n++) {
    assert.equal(A.apply(state, 1, { i: 0 }), true);
    assert.equal(A.apply(state, 2, { i: 1 }), true);
  }
  assert.equal(A.apply(state, 1, { i: 0 }), true);
  assert.equal(state.winner, 1);
  assert.equal(state.a[35], 1);
  assert.equal(state.rev, 7);
  assert.equal(A.validPlayerView(A.view(state, 2), 2), true);
  assert.equal(A.apply(state, 2, { i: 2 }), false);
});

test('rejects network views with impossible Connect Four gravity', () => {
  const state = A.fresh('connect');
  state.round = 'connect-four-invalid-view';
  state.a[0] = 1;
  assert.equal(A.validView(A.view(state, 1)), false);
});


test('all four AI difficulties return legal Connect Four actions without mutating state', () => {
  for (const level of ['easy', 'medium', 'hard', 'expert']) {
    const state = A.fresh('connect');
    const before = JSON.stringify(state);
    const move = Bots.turn(state, level);
    assert.ok(move && Number.isInteger(move.i) && move.i >= 0 && move.i < 7, level);
    assert.equal(JSON.stringify(state), before, level + ' leaves the engine state unchanged');
    assert.equal(A.apply(state, 1, move), true, level + ' action is legal');
  }
});

test('the browser and AI worker both load the same generated Connect Four core', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const worker = fs.readFileSync('arcade-bot-worker.js', 'utf8');
  assert.match(html, /arcade-connect-four\.js/);
  assert.match(worker, /importScripts\('arcade-connect-four\.js','arcade-engine\.js'/);
});

test('Connect Four implements the shared typed engine contract with isolated player views', () => {
  const board = C.rules.initialState();
  assert.equal(C.rules.isValidState(board), true);
  const next = C.rules.apply(board, 1, { column: 3 });
  assert.ok(next);
  assert.equal(board[38], 0);
  const view = C.rules.view(next, 2);
  assert.ok(view);
  assert.deepEqual(view.legalColumns, [0, 1, 2, 3, 4, 5, 6]);
  assert.notEqual(view.board, next);
  view.board[38] = 2;
  assert.equal(next[38], 1);
  assert.equal(C.rules.apply(next, 1, { column: 7 }), null);
});

test('typed contract rejects finished states and invalid actions without changing input', () => {
  const board = C.rules.initialState();
  let position = board;
  for (const [player, column] of [[1, 0], [2, 1], [1, 0], [2, 1], [1, 0], [2, 1], [1, 0]]) {
    position = C.rules.apply(position, player, { column });
    assert.ok(position);
  }
  assert.equal(C.rules.view(position, 2).winner, 1);
  assert.equal(C.rules.apply(position, 2, { column: 2 }), null);
  assert.equal(C.rules.apply(board, 1, { column: 99 }), null);
  assert.deepEqual(board, Array(42).fill(0));
});
