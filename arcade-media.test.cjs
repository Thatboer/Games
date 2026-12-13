const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function eventTarget(properties = {}) {
  const listeners = new Map();
  return {
    ...properties,
    addEventListener(name, handler) { listeners.set(name, handler); },
    emit(name, event) { return listeners.get(name)?.(event); }
  };
}

function audioHarness(savedAmbient = 'off') {
  const settings = new Map([['boer.arcade.ambient', savedAmbient]]);
  const ambient = eventTarget({value: ''});
  const effects = {checked: false};
  const oscillators = [];
  const intervals = new Map();
  const resumes = [];
  let timerId = 0;
  let created = 0;
  class AudioContext {
    constructor() { this.state = 'suspended'; this.currentTime = 7; created++; }
    resume() {
      return new Promise(resolve => resumes.push(() => { this.state = 'running'; resolve(); }));
    }
    createOscillator() {
      const node = {
        frequency: {},
        connects: 0,
        stops: [],
        connect() { this.connects++; },
        disconnect() { this.connects--; },
        start(time) { this.startTime = time; },
        stop(time) { this.stops.push(time); }
      };
      oscillators.push(node);
      return node;
    }
    createGain() {
      return {gain: {setValueAtTime() {}, exponentialRampToValueAtTime() {}}, connect() {}, disconnect() {}};
    }
  }
  const window = eventTarget({
    AudioContext,
    localStorage: {getItem: key => settings.get(key), setItem: (key, value) => settings.set(key, value)}
  });
  const document = eventTarget({
    hidden: false,
    getElementById: id => ({ambientMusic: ambient, soundEnabled: effects})[id]
  });
  const source = fs.readFileSync(path.join(__dirname, 'arcade-visuals.js'), 'utf8');
  const visuals = vm.runInNewContext(source + '\nVisuals', {
    document, window,
    setInterval(callback, delay) { const id = ++timerId; intervals.set(id, {callback, delay}); return id; },
    clearInterval(id) { intervals.delete(id); }
  });
  return {
    ambient, effects, oscillators, intervals, resumes, settings, window, document, visuals,
    contexts: () => created,
    async resume() {
      resumes.shift()();
      await new Promise(resolve => setImmediate(resolve));
    }
  };
}

test('music waits for an interaction, uses one timer and stops for a hidden or cached page', async () => {
  const h = audioHarness('on');
  assert.equal(h.contexts(), 0);
  h.document.emit('keydown');
  h.document.emit('pointerdown');
  assert.equal(h.resumes.length, 1);
  await h.resume();
  assert.equal(h.oscillators.length, 3);
  assert.equal(h.intervals.size, 1);
  const [{callback, delay}] = h.intervals.values();
  assert.equal(delay, 3200);
  callback();
  assert.equal(h.oscillators.length, 6);
  h.oscillators[0].onended();
  assert.equal(h.oscillators[0].connects, 0);
  h.document.hidden = true;
  h.document.emit('visibilitychange');
  assert.equal(h.intervals.size, 0);
  assert.equal(h.oscillators[0].stops.length, 1);
  assert.ok(h.oscillators.slice(1).every(node => node.stops.at(-1) === undefined));
  h.document.hidden = false;
  h.document.emit('visibilitychange');
  assert.equal(h.intervals.size, 1);
  h.window.emit('pagehide');
  assert.equal(h.intervals.size, 0);
  h.document.emit('pointerdown');
  assert.equal(h.intervals.size, 0);
  h.window.emit('pageshow');
  assert.equal(h.intervals.size, 1);
  h.ambient.value = 'off';
  h.ambient.emit('change');
  assert.equal(h.intervals.size, 0);
  assert.equal(h.settings.get('boer.arcade.ambient'), 'off');
});

test('turning music off during audio startup prevents a delayed chord', async () => {
  const h = audioHarness();
  h.ambient.value = 'on';
  h.ambient.emit('change');
  h.ambient.value = 'off';
  h.ambient.emit('change');
  await h.resume();
  assert.equal(h.oscillators.length, 0);
  assert.equal(h.intervals.size, 0);
});

test('move and result sounds respect mute and release their audio nodes', async () => {
  const h = audioHarness();
  h.visuals.sound('move');
  assert.equal(h.contexts(), 0);
  h.effects.checked = true;
  h.visuals.sound('move');
  await h.resume();
  assert.deepEqual(h.oscillators.map(node => node.frequency.value), [523.25, 392]);
  h.visuals.sound('win');
  assert.equal(h.oscillators.filter(node => node.type === 'triangle').length, 4);
  h.document.hidden = true;
  h.visuals.sound('lose');
  assert.equal(h.oscillators.length, 6);
  for (const node of h.oscillators) {
    assert.ok(node.stops[0] > node.startTime);
    node.onended();
    assert.equal(node.connects, 0);
  }
});

function fullscreenHarness(supported = true) {
  const document = eventTarget({fullscreenEnabled: supported, fullscreenElement: null, getElementById: () => null});
  const buttons = Array.from({length: 2}, () => {
    const status = {textContent: ''};
    return eventTarget({
      hidden: true, status, pressed: undefined,
      parentElement: {querySelector: () => status},
      setAttribute(name, value) { assert.equal(name, 'aria-pressed'); this.pressed = value; }
    });
  });
  document.querySelectorAll = () => buttons;
  document.documentElement = {async requestFullscreen() {
    document.fullscreenElement = document.documentElement;
    document.emit('fullscreenchange');
  }};
  document.exitFullscreen = async () => {
    document.fullscreenElement = null;
    document.emit('fullscreenchange');
  };
  const window = eventTarget({matchMedia: () => ({matches: false})});
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'arcade-pwa.js'), 'utf8'), {
    window, document, navigator: {userAgent: 'Test browser'}
  });
  return {document, buttons};
}

test('fullscreen controls stay synchronized across main games and puzzles', async () => {
  const {document, buttons} = fullscreenHarness();
  assert.ok(buttons.every(button => !button.hidden && button.pressed === 'false'));
  await buttons[0].emit('click');
  assert.equal(document.fullscreenElement, document.documentElement);
  assert.ok(buttons.every(button => button.pressed === 'true'));
  await buttons[1].emit('click');
  assert.equal(document.fullscreenElement, null);
  assert.ok(buttons.every(button => button.pressed === 'false'));
  document.documentElement.requestFullscreen = async () => { throw new Error('Denied'); };
  await buttons[1].emit('click');
  assert.equal(buttons[1].status.textContent, 'Fullscreen is unavailable in this window.');
  assert.equal(buttons[0].status.textContent, '');
  assert.ok(fullscreenHarness(false).buttons.every(button => button.hidden));
});

function graphicsHarness() {
  const frames = new Map();
  const timeouts = new Map(), intervals = new Map();
  let frameId = 0;
  let timerId = 0;
  const toggle = {setAttribute() {}};
  const document = eventTarget({hidden: false, getElementById: id => id === 'view3D' ? toggle : null});
  const window = eventTarget({matchMedia: () => ({matches: false})});
  const source = fs.readFileSync(path.join(__dirname, 'arcade-3d.js'), 'utf8').replace(
    'window.arcade3D={arena',
    'window.graphicsTest = {clearWorld, trimCardTextures, paint, holdMovement, setActive: value => { active = value; }};\nwindow.arcade3D={arena'
  );
  vm.runInNewContext(source, {
    document, window, threeGames: [],
    PartyLobby: {roomAt: () => 'main'},
    performance: {now: () => 0},
    requestAnimationFrame(callback) { frames.set(++frameId, callback); return frameId; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout(callback) { timeouts.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timeouts.delete(id); },
    setInterval(callback) { intervals.set(++timerId, callback); return timerId; },
    clearInterval(id) { intervals.delete(id); }
  });
  return {frames, timeouts, intervals, document, ...window.graphicsTest, ...window.arcade3D, window};
}

test('3D scene teardown releases instanced attributes and shared resources exactly once', () => {
  const {clearWorld} = graphicsHarness();
  const released = [];
  const resource = key => ({dispose: () => released.push(key)});
  const geometry = resource('geometry');
  const texture = resource('texture');
  const material = {...resource('material'), map: texture};
  const instances = {...resource('instances'), isInstancedMesh: true, geometry, material};
  const world = {traverse(visitor) { visitor(instances); visitor({geometry, material: [material]}); }};
  const scene = {remove(group) { assert.equal(group, world); released.push('world'); }};
  const active = {world, scene};
  clearWorld(active);
  clearWorld(active);
  assert.equal(active.world, null);
  assert.deepEqual(released, ['instances', 'geometry', 'material', 'texture', 'world']);
});

test('3D rendering skips hidden tabs and a lobby avatar completes a walk without a missing motion type', () => {
  const {paint, document, setActive, frames, lobbyMotion, window} = graphicsHarness();
  let draws = 0;
  const renderer = {render() { draws++; }};
  document.hidden = true;
  paint({renderer});
  assert.equal(draws, 0);
  document.hidden = false;
  paint({renderer});
  assert.equal(draws, 1);

  const start = {x: 0, z: 0, heading: 0};
  const target = {...start, x: .3};
  window.arcadeParty = {lobbyMotion: () => ({seat: 1, poses: new Map([[1, target]]), initial: start})};
  const avatar = {
    userData: {positioned: true, chair: null, coat: {color: {set() {}}}, limbs: []},
    position: {...start, y: 0, set(x, y, z) { Object.assign(this, {x, y, z}); }},
    rotation: {}
  };
  const canvas = {dataset: {}};
  setActive({avatars: new Map([[1, avatar]]), camera: {}, canvas, frame: 0});
  lobbyMotion();
  assert.equal(canvas.dataset.avatarMotion, '1:walk');
  frames.get(1)(55);
  assert.ok(avatar.position.y > 0);
  frames.get(2)(220);
  assert.equal(avatar.position.x, target.x);
  assert.equal(avatar.position.y, 0);
  assert.equal(canvas.dataset.avatarMotion, '');
});

test('lobby touch controls move immediately, repeat while held and preserve keyboard activation', () => {
  const active = {};
  const {holdMovement, setActive, timeouts, intervals, document, window} = graphicsHarness();
  const button = eventTarget({isConnected: true});
  const touch = {button: 0, isPrimary: true, pointerId: 1};
  let moves = 0;
  setActive(active);
  holdMovement(active, button, () => { moves++; });
  button.emit('pointerdown', touch);
  assert.equal(moves, 1);
  const [[timeout, repeat]] = timeouts;
  timeouts.delete(timeout);
  repeat();
  assert.equal(moves, 2);
  const [step] = intervals.values();
  step();
  assert.equal(moves, 3);
  button.emit('pointercancel');
  assert.equal(intervals.size, 0);
  button.onclick({detail: 1});
  assert.equal(moves, 3);
  button.onclick({detail: 0});
  assert.equal(moves, 4);
  button.emit('pointerdown', touch);
  window.emit('blur');
  assert.equal(timeouts.size, 0);
  document.hidden = true;
  button.emit('pointerdown', touch);
  assert.equal(moves, 5);
});

test('cached UNO faces survive scene refresh and evict before the cache grows', () => {
  const {clearWorld, trimCardTextures} = graphicsHarness();
  const disposed = [];
  const cached = id => ({userData: {boerCardFace: true}, dispose() { disposed.push(id); }});
  const first = cached('first'), current = cached('current');
  const cache = new Map([['first', first], ['current', current]]);
  const world = {traverse(visitor) { visitor({material: {map: current, dispose() { disposed.push('material'); }}}); }};
  const active = {world, scene: {remove() {}}, cardTextures: cache};
  clearWorld(active);
  assert.deepEqual(disposed, ['material']);
  trimCardTextures(active, 1);
  assert.deepEqual(disposed, ['material', 'first']);
  assert.equal(cache.get('current'), current);
  trimCardTextures(active, 0);
  assert.deepEqual(disposed, ['material', 'first', 'current']);
});
