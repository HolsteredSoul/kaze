'use strict';

const assert = require('node:assert/strict');
const {inputs: normalRoute} = require('./dragon.cjs');
const {inputs: counterRoute} = require('./counter.cjs');
require('../src/dojo.js');
const {KazeGame, KazeDojo} = globalThis;
const dt = 1 / 120;

// Keep every movement between fights from the original perfect route.
// Shorter battles release the runner from the tether sooner.
function inputs(training = 3) {
  const normal = new KazeGame(3), g = new KazeGame(3), frames = [];
  g.training = training;
  for (let frame of normalRoute()) {
    const a = normal.boss.arena;
    normal.step(dt, frame);
    if (a && !g.boss.arena) continue;
    if (a) {
      const q = g.boss.phase;
      const tap = time => q >= time && q < time + .05;
      const jump = q >= 1.78 && q < 2.06;
      if (a.i === 0 && training >= 2) frame = {move:1, attack:tap(2.02)};
      if (a.i === 1 && training >= 1) frame = {move:1, jump, attack:tap(2.43) || tap(2.70)};
      if (a.i === 2 && training >= 3) frame = {move:frame.move, jump, attack:tap(2.43)};
    }
    frames.push(frame);
    g.step(dt, frame);
  }
  assert.ok(g.done && !g.deaths && g.motes === g.level.motes && g.seals === 3);
  return frames;
}
module.exports = {inputs};

function run(training, frames, stop) {
  const events = [], g = new KazeGame(3, (type, x, y, value) => events.push({type, value}));
  g.training = training;
  for (const frame of frames) {
    g.step(dt, frame);
    if (stop?.(g)) break;
  }
  assert.ok(stop ? stop(g) : g.done && !g.deaths && g.motes === 92 && g.seals === 3);
  return {g, hits:type => events.filter(e => e.type === type).map(e => e.value)};
}

function routes() {
  let last = Infinity;
  for (const training of [0, 1, 2, 3]) {
    const {g, hits} = run(training, inputs(training));
    assert.deepEqual(hits('strike'), [1,2,3]);
    assert.deepEqual(hits('focus'), training === 3 ? [1,2] : []);
    assert.equal(hits('parry').length, Number(training >= 2));
    assert.equal(hits('splitter').length, Number(training >= 3));
    assert.equal(hits('twin').length, training === 0 ? 0 : training === 3 ? 1 : 2);
    assert.equal(g.boss.focus, 0);
    assert.ok(g.time < last);
    last = g.time;
  }
  // Training doesn't change the earlier blind dash counters or their timing.
  const frames = counterRoute(), learned = run(3, frames);
  assert.equal(learned.g.time, run(0, frames).g.time);
  assert.equal(learned.hits('counter').length, 2);
  assert.deepEqual(learned.hits('focus'), []);
  console.log('All three techniques, 92 motes, no deaths in ' + last.toFixed(3) + 's.');
}

function guard(frames) {
  const start = g => g.boss.arena?.i === 0 && g.boss.phase >= 1.75;
  const {g} = run(3, frames, start);
  const ready = [];
  for (let i = 1; i <= 80 && !g.dead; i++) {
    g.step(dt, {move:1});
    if (!g.dead && g.boss.guardWave) ready.push(i);
  }
  assert.ok(g.dead);
  assert.equal(ready.length, Math.floor(KazeDojo.combat.guard / dt));
  // Two flames can be on screen at once. The diamond belongs to the
  // approaching wave even while the older one is still behind Kaze.
  const last = run(3, frames, g => g.boss.arena?.i === 2 && g.boss.phase > 2.30).g;
  for (let i = 0; i < 100 && !last.boss.guardWave; i++) last.step(dt, {move:1});
  assert.equal(last.boss.waves.length, 2);
  assert.equal(last.boss.guardWave, last.boss.waves[1]);
  assert.ok(last.boss.guardWave.x > last.player.x);
  last.step(dt, {move:1, attack:true});
  assert.equal(last.boss.parryAt, last.time);
  assert.equal(last.boss.guardWave, null);
  const first = ready[0], impact = ready.at(-1) + 1;
  for (const [rank, press, success] of [
    [1, i => i === first + 4, false], [2, i => i === first, true],
    [3, i => i === first - 1, false], [3, i => i === impact, true],
    [3, () => true, false], [3, i => i % 4 === 0, false]
  ]) {
    const {g, hits} = run(rank, frames, start);
    for (let i = 1; i <= impact; i++) {
      g.step(dt, {move:1, attack:press(i)});
      if (g.boss.parryAt === g.time) {
        assert.ok(g.player.grounded && !g.player.dashing);
        assert.equal(g.boss.waves.length, 0);
        assert.ok(g.boss.shots.length === 1 && g.boss.shots[0].returned);
      }
    }
    assert.equal(g.dead, !success);
    assert.equal(hits('parry').length, Number(success));
    if (!success) assert.equal(g.boss.focus, 0);
  }
}

function twins(frames) {
  for (const delay of [26, 27, 66, 67]) {
    const {g, hits} = run(3, frames, g => g.boss.arena?.i === 1 && g.boss.phase >= 2.39);
    const paired = delay === 27 || delay === 66;
    assert.ok(g.boss.open && g.boss.focus === 1);
    for (let i = 0; i <= delay; i++) {
      g.step(dt, {attack:i === 0 || i === delay});
      if (i < delay) assert.equal(g.boss.twinReady, KazeDojo.combat.twin(i * dt));
    }
    assert.equal(g.boss.focus, 1, 'The second projectile is still in flight');
    assert.equal(hits('twin').length, Number(paired));
    if (paired) assert.ok(Math.hypot(g.boss.shots[0].vx, g.boss.shots[0].vy) > 1100);
    for (let i = 0; i < 25; i++) g.step(dt, {});
    assert.equal(g.boss.focus, paired ? 2 : 1);
    assert.equal(g.seals, delay === 26 ? 1 : 2);
  }
}

function charge(frames) {
  const unbanked = run(3, frames, g => g.boss.parryAt === g.time).g;
  assert.equal(unbanked.boss.focus, 1);
  unbanked.respawn();
  assert.equal(unbanked.boss.focus, 0);
  assert.ok(!unbanked.boss.twinReady && !unbanked.boss.guardWave && !unbanked.boss.shots.length);
  // A ground cut at full charge can still start a pair. Jump during
  // its window and both the cue and the next cut change to Sky Splitter.
  const full = run(3, frames, g => g.boss.arena?.i === 2 && g.boss.phase >= 2.37).g;
  for (let i = 0; i < 35; i++) full.step(dt, {});
  full.step(dt, {attack:true});
  assert.ok(full.player.grounded && full.boss.focus === 2);
  for (let i = 0; i < 28; i++) full.step(dt, {});
  assert.ok(full.boss.twinReady);
  full.step(dt, {jump:true});
  assert.ok(!full.boss.twinReady && !full.player.grounded);
  full.step(dt, {jump:true, attack:true});
  assert.ok(full.boss.shots[0].splitter && !full.boss.shots[0].twin);
  for (const stop of [
    g => g.seals === 2 && !g.boss.arena,
    g => g.boss.arena?.i === 2 && g.boss.phase >= .6,
    g => g.boss.arena?.i === 2 && g.boss.phase >= 2.37
  ]) {
    const {g, hits} = run(3, frames, stop);
    g.step(dt, {jump:true, attack:true});
    assert.ok(!g.player.grounded);
    if (!g.boss.open) {
      assert.equal(g.boss.focus, 2, 'No charge is spent outside an opening');
      assert.deepEqual(hits('splitter'), []);
      continue;
    }
    assert.equal(g.boss.focus, 0);
    assert.ok(g.boss.shots[0].splitter);
    g.respawn();
    assert.equal(g.boss.focus, 2);
    assert.equal(g.boss.shots.length, 0);
    for (let i = 0; i < 20; i++) g.step(dt, {move:1, attack:true});
    assert.ok(g.boss.arena && !g.boss.shots.length, 'Held through retry stays spent');
    // Dodge twice. Fire just before the closing beat, while still in
    // the air. A committed splitter must finish across the cycle change.
    for (let i = 0; i < 720 && g.seals < 3 && !g.dead; i++) {
      const q = g.boss.phase;
      const jump = (q >= 1.78 && q < 2.06) || (q >= 2.98 && q < 3.26) || q >= 5.25;
      g.step(dt, {move:q < .76 || q >= 1.48 ? 1 : 0, jump, attack:q >= 5.40});
    }
    assert.equal(hits('splitter').length, 2);
    assert.ok(!g.dead && g.boss.phase < .25 && g.seals === 3 && g.boss.focus === 0);
  }
}

if (require.main === module) {
  const frames = inputs();
  routes();
  guard(frames);
  twins(frames);
  charge(frames);
  console.log('Guard timing, blade rhythm, spam, checkpoint charge and closing beat passed.');
}
