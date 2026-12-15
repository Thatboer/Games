const test = require('node:test');
const assert = require('node:assert/strict');
require('./arcade-connect-four.js');
const Ultimate = globalThis.UltimateCore;
const Arcade = require('./arcade-engine.js');

test('Ultimate Tic-Tac-Toe typed state begins with 81 legal placements', () => {
  const state = Ultimate.rules.initialState();
  assert.equal(Ultimate.rules.isValidState(state), true);
  assert.equal(Ultimate.legalActions(state, 1).length, 81);
  const view = Ultimate.rules.view(state, 2);
  view.boards[0][0] = 1;
  assert.equal(state.boards[0][0], 0);
});

test('Ultimate Tic-Tac-Toe enforces the forced board and preserves copies', () => {
  let state = Ultimate.rules.initialState();
  state = Ultimate.rules.apply(state, 1, {board:0,cell:4});
  assert.ok(state);
  assert.equal(state.target, 4);
  assert.equal(Ultimate.legalActions(state, 2).length, 9);
  assert.equal(Ultimate.rules.apply(state, 2, {board:5,cell:0}), null);
  const original = state;
  state = Ultimate.rules.apply(state, 2, {board:4,cell:0});
  assert.ok(state);
  assert.equal(state.target, 0);
  assert.equal(original.boards[4][0], 0);
});

test('Ultimate adapter routes legal moves through typed rules and retains legacy fields', () => {
  const state = Arcade.fresh('ultimate');
  state.round = 'typed-ultimate-test';
  assert.equal(Arcade.apply(state, 1, {b:0,i:4}), true);
  assert.equal(state.target, 4);
  assert.equal(Arcade.apply(state, 2, {b:5,i:0}), false);
  assert.equal(Arcade.apply(state, 2, {b:4,i:0}), true);
  assert.equal(state.target, 0);
  assert.equal(state.moves.length, 2);
  assert.equal(state.rev, 2);
  assert.equal(Arcade.validView(Arcade.view(state, 1)), true);
});
