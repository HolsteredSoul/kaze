'use strict';

const assert = require('node:assert/strict');
const { inputs } = require('./route.cjs');
const crossings = require('./crossing.cjs');
const tides = require('./tides.cjs');
require('../src/escort.js');
require('../src/ghost.js');
const { KazeGame, KazeGhost, KazeEscort } = globalThis;

const variant = game => game.crossing?.route ?? (game.stage === 5 ? (game.escort ? 'sealed' : 'open') : undefined);

// Keep this process isolated from any browser or Node profile.
const records = new Map();
const store = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) };
Object.defineProperty(globalThis, 'localStorage', {value: store});

// Observe the world transform, pose and label without a native canvas.
const noop = () => {};
let image = null;
globalThis.document = {createElement: () => ({
  getContext: () => ({clearRect: noop, fillRect: noop, translate: noop, save: noop, restore: noop,
    createRadialGradient: () => ({addColorStop: noop})})
})};
globalThis.KazeHero = {draw: (c, pose) => Object.assign(image, pose)};
function draw(ghost, time, player = {x: 700, y: 400}) {
  image = null;
  ghost.draw({
    globalAlpha: 1, save: noop, restore: noop, fillRect: noop,
    translate(x, y) { image = {x, y}; },
    drawImage() { image.alpha = this.globalAlpha; },
    fillText(text) { image.label = text; }
  }, time, player);
  return image;
}

for (let stage = 0; stage < 7; stage++) {
  const route = stage < 3 ? inputs(stage) :
    stage === 3 ? require('./counter.cjs').inputs() : tides.inputs(stage);
  const game = new KazeGame(stage), ghost = new KazeGhost(stage, null, variant(game));
  assert.equal(ghost.available, false);
  let time = 0;
  const samples = [];
  for (const input of route) {
    game.step(1 / 120, input);
    // Switch pace mid-run. Playback follows the score clock, including slow play.
    const pace = game.time < 1 || game.time > 10 ? 1 : .75;
    time += 1 / (120 * pace);
    const slashing = game.time - (game.boss || game.blade).cut < .32;
    ghost.tick(game.player, time, game.dead, slashing);
    if (time + 1e-8 >= samples.length / 20) samples.push({...game.player, slashing});
  }
  assert.ok(game.done);
  assert.equal(game.deaths, 0);
  assert.ok(ghost.save());
  const record = records.get('kaze.ghost.' + stage);
  const data = JSON.parse(record);
  assert.equal(data.v, stage === 0 ? 3 : 4);
  assert.equal(data.time, time);
  assert.equal(atob(data.path).length, samples.length * 4);
  const replay = new KazeGhost(stage, time, variant(game));
  assert.ok(replay.available);

  // Compare every 20 Hz sample against the live run, independent of the
  // recording's bit layout. The ghost is hidden at and after the finish.
  for (let i = 0; i / 20 < time - 1e-8; i++) {
    const p = samples[i];
    const pose = draw(replay, i / 20, {x: p.x - 300, y: p.y});
    assert.ok(pose, 'Missing pose at chapter ' + (stage + 1) + ', sample ' + i);
    assert.ok(Math.abs(pose.x - p.x) <= .501 && Math.abs(pose.y - p.y) <= .501);
    assert.equal(pose.facing, p.facing);
    assert.equal(pose.grounded, p.grounded);
    assert.equal(pose.ready, p.canDash);
    assert.equal(pose.wall, !!p.wall);
    assert.equal(pose.dash, p.dashing);
    assert.equal(pose.slash !== null, p.slashing);
    assert.ok(pose.alpha > 0 && pose.alpha < 1);
    assert.equal(pose.label, 'BEST');
  }
  assert.ok(samples.some(p => p.dashing && !p.grounded));
  if (stage === 3) assert.ok(samples.some(p => p.dashing && p.grounded));
  if (stage >= 4) assert.ok(samples.some(p => p.x > 20000));
  assert.equal(samples.some(p => p.wall), stage === 3);
  assert.equal(samples.some(p => p.slashing), stage >= 2);
  assert.equal(draw(replay, 6, samples[120]), null);
  assert.equal(draw(replay, time), null);
  assert.equal(new KazeGhost(stage, time + 1).available, false);
  console.log('Stage', stage + 1, samples.length, 'ghost poses in', record.length, 'characters');
}
assert.deepEqual([...records.keys()], Array.from({length: 7}, (_, i) => 'kaze.ghost.' + i));

// A new journey can remove the very deck that supported the best run.
// Sample the real crossing and its two shared approaches on either side.
for (const [stage, world, route, other, before, during, after] of [
  [3, {sash:'gale', aid:'gale'}, 'shutters', 'stairs', 8.5, 10.35, 13.2],
  [4, {aid:'gale', helped:true}, 'mist', 'buoys', 6.5, 8.55, 10.2],
  [4, {}, 'buoys', 'ferry', 6.5, 8.55, 10.3],
  [5, {rescued:true}, 'sealed', 'open', 4.7, 5.25, 5.9]
]) {
  const game = new KazeGame(stage, undefined, {world});
  KazeEscort.prepare(game, world);
  assert.equal(variant(game), route);
  const ghost = new KazeGhost(stage, null, route);
  for (const cmd of stage === 5 ? tides.inputs(stage) : crossings.inputs(stage, world)) {
    game.step(1 / 120, cmd);
    ghost.tick(game.player, game.time, game.dead);
  }
  assert.ok(game.done && ghost.save());
  const saved = records.get(ghost.key);
  const player = {x:stage === 5 ? 1800 : 4150, y:500};
  const pose = draw(new KazeGhost(stage, game.time, route), during, player);
  assert.ok(pose?.grounded, route + ' needs its original landing');
  if (route === 'mist') assert.equal(pose.y, 218);
  function checkMasked(current) {
    const replay = new KazeGhost(stage, game.time, current);
    assert.ok(replay.available && draw(replay, before, player));
    assert.equal(draw(replay, during, player), null);
    assert.ok(draw(replay, after, player));
  }
  checkMasked(other);
  assert.equal(records.get(ghost.key), saved);
  assert.deepEqual(draw(new KazeGhost(stage, game.time, route), during, player), pose);
  const legacy = JSON.parse(saved);
  delete legacy.route;
  records.set(ghost.key, JSON.stringify(legacy));
  checkMasked(route);
}
console.log('Matching routes, changed crossings, rescued crew and untagged v4 ghosts passed.');

// The three extended courses use the spare X range in the 15-bit field.
// Reject stale out-of-bounds poses without relaxing limits in the original four.
for (const stage of [0, 3, 4, 6]) {
  for (const x of [20001, 32000, 32001]) {
    const boundary = new KazeGhost(stage, null);
    boundary.tick({x, y: 400, facing: 1, vx: 0}, .05, false);
    assert.ok(boundary.save());
    assert.equal(new KazeGhost(stage, .05).available, stage >= 4 && x <= 32000);
  }
}

const run = new KazeGhost(0, null);
const p = {x: 250, y: 500, facing: -1, vx: -400, grounded: true, canDash: true};
run.tick(p, 0, false);
run.tick({...p, x: 230}, .05, false);
run.tick({...p, x: 210}, .10, true);
run.tick(p, .15, false);
run.tick({...p, x: 800}, .20, false);
run.tick({...p, x: 780}, .25, false);
assert.ok(run.save());
const test = new KazeGhost(0, .25);
const mid = draw(test, .025);
assert.equal(mid.x, 240);
assert.ok(mid.facing < 0 && mid.ready && mid.grounded);
assert.equal(draw(test, .10), null);  // The recording is between attempts.
assert.equal(draw(test, .175), null); // No interpolation across a manual retry.
test.tick(p, .01, true);
assert.equal(draw(test, .025), null); // Current runner died.

// Dash along the ground, slash while airborne, touch a crystal during the
// dash, then run up a wall. All four states share two 16-bit words.
const actions = new KazeGhost(3, null);
for (let i = 0; i <= 8; i++) {
  actions.tick({...p, grounded: i <= 1 || i >= 7, dashing: i >= 1 && i <= 4,
    vx: i === 1 ? 0 : -400, wall: i === 5 || i === 6, canDash: i === 0 || i >= 4},
    i / 20, false, i >= 2 && i <= 5);
}
assert.ok(actions.save());
const actionReplay = new KazeGhost(3, .4);
for (let i = 0; i < 8; i++) {
  const pose = draw(actionReplay, i / 20);
  assert.equal(pose.dash, i >= 1 && i <= 4);
  assert.equal(pose.slash, i >= 2 && i <= 5 ? (i - 1.5) / 4 : null);
  assert.equal(pose.wall, i === 5 || i === 6);
  assert.equal(pose.ready, i === 0 || i >= 4);
  assert.equal(pose.grounded, i <= 1 || i >= 7);
}
// Even a correctly sized legacy recording uses incompatible motion bits.
const legacy = JSON.parse(records.get('kaze.ghost.3'));
for (const v of [1, 2, 3]) {
  records.set('kaze.ghost.3', JSON.stringify({...legacy, v}));
  assert.equal(new KazeGhost(3, legacy.time).available, false);
}

const long = new KazeGhost(3, null, 'shutters');
for (let tick = 0; tick <= 36000; tick++) long.tick(p, tick / 120, false);
assert.ok(long.save());
assert.ok(records.get(long.key).length < 32100);
assert.ok(new KazeGhost(3, 300, 'shutters').available);
const overtime = new KazeGhost(0, null);
overtime.tick(p, .05, false);
overtime.tick(p, 301, false);
assert.equal(overtime.save(), false);

for (const bad of [null, '{', 'x'.repeat(35000), '{"v":3,"time":1,"path":"!"}', '{"v":3,"time":1,"path":"AA=="}']) {
  records.set('kaze.ghost.0', bad);
  assert.equal(new KazeGhost(0, 1).available, false);
}
store.getItem = store.setItem = () => { throw new Error('Blocked storage'); };
const blocked = new KazeGhost(0, 1);
assert.equal(blocked.available, false);
blocked.tick(p, .1, false);
assert.equal(blocked.save(), false);
console.log('Ghost timing, drawing, retry and storage checks passed.');
