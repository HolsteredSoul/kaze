'use strict';

// Replay the same jump presses as the campaign. For misses and retries
// change only the inputs, never the player's position or the level state.
const assert = require('node:assert/strict');
const {inputs} = require('./tides.cjs');
require('../src/escort.js');
require('../src/routefx.js');
const {KazeGame, KazeEscort} = globalThis;
const dt = 1 / 120;

function run(stage, rescued = false) {
  const events = [];
  const g = new KazeGame(stage, (type, x, y, value) => {
    events.push({type, x, y, value, time:g.time});
  });
  if (stage === 5) KazeEscort.prepare(g, {rescued});
  const log = type => events.filter(e => e.type === type);
  return {g, log};
}

// Both the seal route and the lower route must work with either vent layout.
for (const high of [false, true]) {
  for (const rescued of [false, true]) {
    const {g, log} = run(5, rescued);
    const {ember, springs, checkpoints} = g.level;
    assert.equal(!!g.escort, rescued);
    assert.equal(ember.spring, springs.at(-1));
    assert.equal(ember.releasedAt, -1);
    assert.equal(ember.caughtAt, -1);
    for (const cmd of inputs(5, high)) g.step(dt, cmd);
    assert.deepEqual([g.done, g.deaths, g.motes, g.seals], [true, 0, 63, high ? 3 : 0]);
    assert.ok(checkpoints.every(c => c.active));
    assert.deepEqual(log('release').map(e => e.time), [log('spring').at(-1).time]);
    assert.equal(ember.releasedAt, log('release')[0].time);
    assert.deepEqual(log('ember').map(e => e.time), [ember.caughtAt]);
    assert.ok(ember.caughtAt > ember.releasedAt + 1 && ember.caughtAt < log('goal')[0].time);
  }
  const {g, log} = run(6);
  for (const cmd of inputs(6, high)) g.step(dt, cmd);
  assert.deepEqual([g.done, g.deaths, g.motes, g.seals], [true, 0, 83, high ? 3 : 0]);
  assert.deepEqual(log('ring').map(e => e.value), [1, 2, 3]);
  const times = g.level.rings.map(r => r.at);
  assert.deepEqual(log('ring').map(e => e.time), times);
  assert.ok(times[0] > 7 && times[1] - times[0] > 12 && times[2] - times[1] > 12);
  assert.deepEqual(log('nova').map(e => e.time), [times[2]]);
  assert.ok(g.time > times[2] + 2);
}

// Rejoin a crossing at running speed after a lantern, then drive by the
// same visible lip and crystal positions even if the launch clock changes.
function approach(g, checkpoint) {
  for (const cmd of inputs(g.stage)) {
    g.step(dt, cmd);
    if (g.checkpoint === checkpoint) return;
  }
  assert.fail('Missed lantern at ' + checkpoint.x);
}
function drive(g, stop, jumps = [], dashAt = Infinity) {
  let j = 0, until = 0;
  for (let tick = 0; tick < 480 && !g.dead && !stop(); tick++) {
    if (g.player.x >= jumps[j]) {
      until = tick + 28;
      j++;
    }
    g.step(dt, {move:1, jump:tick < until, dash:g.player.x >= dashAt});
  }
  assert.ok(stop(), 'Unexpected stop at ' + Math.round(g.player.x));
}
function retry(g, checkpoint, deaths) {
  // If the burst succeeded but there is still a gap below, letting go
  // should cause a real fall without losing the earned objective.
  for (let i = 0; i < 240 && !g.dead; i++) g.step(dt, {});
  assert.ok(g.dead && !g.done);
  for (let i = 0; i < 40 && g.dead; i++) g.step(dt, {});
  assert.ok(!g.dead && g.player.grounded && g.standing.active);
  assert.equal(g.checkpoint, checkpoint);
  assert.equal(g.player.x, checkpoint.x);
  assert.equal(g.deaths, deaths);
}

// Turn back from inside the target and land on the takeoff deck. A reverse
// dash cannot unlock it or silently advance the retry lantern.
function turnBack(g, deck, target) {
  const save = g.checkpoint;
  drive(g, () => g.player.x >= target.x - 54, [deck.x + deck.w - 48]);
  g.step(dt, {move:-1, dash:true});
  assert.ok(g.player.dashing && g.player.facing < 0);
  assert.ok(Math.abs(g.player.x - target.x) < target.r + 24);
  assert.ok(Math.abs(g.player.y - 32 - target.y) < target.r + 26);
  for (let i = 0; i < 180 && !g.player.grounded && !g.dead; i++) g.step(dt, {});
  assert.ok(!g.dead && g.standing === deck);
  assert.equal(g.checkpoint, save);
}

for (const rescued of [false, true]) {
  const {g, log} = run(5, rescued);
  const {ember, checkpoints, platforms} = g.level;
  const launch = checkpoints.at(-2), lip = checkpoints.at(-1);
  const edge = platforms.at(-2).x + platforms.at(-2).w;
  const jump = edge - 48, dash = edge + 97;
  approach(g, launch);
  // Leap over the last plume. Never save on the unreachable high ledge.
  drive(g, () => g.dead, [launch.x + 24]);
  assert.equal(ember.releasedAt, -1);
  assert.ok(!lip.active);
  retry(g, launch, 1);

  drive(g, () => ember.releasedAt >= 0);
  const released = ember.releasedAt;
  g.respawn();
  assert.equal(g.checkpoint, launch);
  drive(g, () => g.checkpoint === lip);
  assert.equal(ember.releasedAt, released);
  assert.equal(log('release').length, 1);
  turnBack(g, platforms.at(-2), ember);
  assert.equal(ember.caughtAt, -1);
  // A jump alone, then a premature low burst, both miss the catch.
  drive(g, () => g.dead, [jump]);
  retry(g, lip, 3);
  drive(g, () => g.dead, [jump], jump + 12);
  retry(g, lip, 4);
  assert.equal(ember.caughtAt, -1);
  assert.deepEqual(log('missEmber').map(e => e.value), ['spring', 'dash', 'dash']);
  assert.equal(log('goal').length, 0);

  // The dedicated dash key and a second jump press follow the same arc.
  drive(g, () => ember.caughtAt >= 0, [jump], dash);
  const caught = ember.caughtAt;
  retry(g, lip, 5);
  assert.equal(ember.caughtAt, caught);
  drive(g, () => g.done, [jump, dash]);
  assert.deepEqual(log('ember').map(e => e.time), [caught]);
  assert.equal(log('goal').length, 1);
  assert.equal(log('death').length, 5);
}

// Leave the ledge late and press at the last possible moment. The first
// dash tick ends outside the target but started within its far rim.
{
  const {g} = run(5);
  const {ember, checkpoints, platforms} = g.level;
  approach(g, checkpoints.at(-1));
  const deck = platforms.at(-2);
  drive(g, () => g.player.x >= ember.x + ember.r + 18, [deck.x + deck.w + 39]);
  g.step(dt, {move:1, dash:true});
  assert.ok(g.player.x > ember.x + ember.r + 24);
  assert.ok(!g.dead && ember.caughtAt === g.time);
}

for (let i = 0; i < 3; i++) {
  const {g, log} = run(6);
  const {platforms, checkpoints, rings} = g.level;
  const ring = rings[i], bridges = platforms.filter(p => p.ring);
  const bridge = bridges[i], deck = platforms[platforms.indexOf(bridge) - 1];
  const edge = deck.x + deck.w;
  const save = checkpoints.find(c => c.x >= deck.x && c.x < edge);
  assert.ok(save && bridge.ring === ring && !bridge.active);
  assert.ok(g.level.hints.some(h => h.kind === 'ring' && h.ring === ring && h.x < save.x));
  approach(g, save);
  turnBack(g, deck, ring);
  assert.equal(g.stars, i);
  drive(g, () => g.dead, [edge - 48]);
  assert.deepEqual(log('missRing').map(e => e.value), [i + 1]);
  assert.equal(g.stars, i);
  assert.ok(!ring.lit && !bridge.active && checkpoints.every(c => !c.active || c.x < ring.x));
  retry(g, save, 1);

  const presses = [edge - 48, edge + 97, edge + 347, edge + 597];
  drive(g, () => ring.lit, presses);
  const at = ring.at;
  retry(g, save, 2);
  assert.deepEqual(bridges.map(p => p.active), bridges.map((_, k) => k <= i));
  drive(g, () => g.standing === bridge, presses);
  assert.equal(g.stars, i + 1);
  assert.equal(ring.at, at);
  assert.equal(log('ring').length, i + 1);
  assert.equal(log('nova').length, i === 2 ? 1 : 0);
  assert.equal(log('death').length, 2);
}

const fresh = new KazeGame(6, undefined, {route:'gale', strength:1});
assert.equal(fresh.stars, 0);
assert.equal(fresh.novaAt, -1);
assert.ok(fresh.level.rings.every(r => !r.lit && r.at === -1 &&
  fresh.path.sites.every(site => Math.abs(r.x - site.x) > 150)));
assert.equal(new KazeGame(5).level.ember.caughtAt, -1);
console.log('Ember launch, catch, both vent layouts and three spaced gates passed with misses, retries and restarts.');
