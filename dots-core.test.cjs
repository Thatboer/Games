const test = require('node:test');
const assert = require('node:assert/strict');
require('./arcade-connect-four.js');
const Dots = globalThis.DotsCore;
const Arcade = require('./arcade-engine.js');

test('Dots & Boxes contract starts with all 40 edges available', () => {
  const state = Dots.rules.initialState();
  assert.equal(Dots.rules.isValidState(state), true);
  assert.equal(Dots.legalEdges(state).length, 40);
  assert.equal(Dots.rules.isValidState({...state, horizontal:Array(19).fill(0)}), false);
});

test('Dots & Boxes rejects invalid actions and preserves source state', () => {
  const state = Dots.rules.initialState();
  assert.equal(Dots.rules.apply(state, 2, {axis:'h',edge:0}), null);
  assert.equal(Dots.rules.apply(state, 1, {axis:'x',edge:0}), null);
  assert.equal(Dots.rules.apply(state, 1, {axis:'v',edge:20}), null);
  const next = Dots.rules.apply(state, 1, {axis:'h',edge:0});
  assert.ok(next);
  assert.equal(state.horizontal[0], 0);
  assert.equal(next.horizontal[0], 1);
  assert.equal(next.turn, 2);
  assert.equal(Dots.rules.apply(next, 2, {axis:'h',edge:0}), null);
});

test('Dots & Boxes awards a completed box and keeps the scorer active', () => {
  let state = Dots.rules.initialState();
  for (const [player, axis, edge] of [[1,'h',0],[2,'h',4],[1,'v',0]])
    state = Dots.rules.apply(state, player, {axis,edge});
  const original = state;
  state = Dots.rules.apply(state, 2, {axis:'v',edge:1});
  assert.deepEqual(state.boxes.slice(0,1), [2]);
  assert.deepEqual(state.score, [0,1]);
  assert.equal(state.turn, 2);
  assert.equal(state.winner, 0);
  assert.equal(original.boxes[0], 0);
  const view = Dots.rules.view(state, 1);
  view.boxes[0] = 1;
  assert.equal(state.boxes[0], 2);
});

test('Dots & Boxes plays every edge and reports a consistent completed score', () => {
  let state = Dots.rules.initialState();
  while (!state.winner) {
    const move = Dots.legalEdges(state)[0];
    state = Dots.rules.apply(state, state.turn, move);
    assert.ok(state && Dots.rules.isValidState(state));
  }
  assert.equal(state.boxes.every(Boolean), true);
  assert.equal(state.score[0] + state.score[1], 16);
  assert.ok([1,2,3].includes(state.winner));
  assert.equal(Dots.legalEdges(state).length, 0);
});

test('Dots adapter uses typed rules while preserving legacy serialized fields', () => {
  const state = Arcade.fresh('dots');
  state.round = 'typed-dots-test';
  assert.equal(Arcade.apply(state, 1, {axis:'h',i:0}), true);
  assert.equal(state.h[0], 1);
  assert.equal(state.turn, 2);
  assert.equal(state.rev, 1);
  assert.equal(Arcade.apply(state, 1, {axis:'v',i:0}), false);
  assert.equal(Arcade.validView(Arcade.view(state, 2)), true);
});
