'use strict';

const assert = require('node:assert/strict');
const {inputs: normalRoute} = require('./dragon.cjs');
const {KazeGame} = globalThis;
const dt = 1 / 120;

// Stop past the lightning mark. Leave enough runway to meet each flame
// head-on instead of trying to dash in place at the barrier.
function duel(index, q) {
  if (index === 1) {
    return {move: q < .56 || q >= 1.98 ? 1 : 0,
      jump: false, dash: q >= 1.98 && q < 2.07, attack: false};
  }
  return {move: q < .56 || q >= 1.88 ? 1 : 0,
    jump: (q >= 1.88 && q < 1.93) || (q >= 2.01 && q < 2.09) ||
          (q >= 2.98 && q < 3.26),
    attack: q >= 3.52 && q < 3.59};
}

// Use the full collection route between fights. The counter in the second
// arena breaks a binding sooner, so skip the unused part of that fight.
function inputs() {
  const frames = [], normal = new KazeGame(3), demo = new KazeGame(3);
  for (const input of normalRoute()) {
    const arena = normal.boss.arena;
    normal.step(dt, input);
    if (arena && arena.i > 0 && !demo.boss.arena) continue;
    const frame = arena && arena.i > 0 ? duel(arena.i, demo.boss.phase) : input;
    frames.push(frame);
    demo.step(dt, frame);
  }
  assert.ok(demo.done && !demo.deaths && demo.motes === 92 && demo.seals === 3);
  return frames;
}

function reachSecondDuel(frames) {
  const g = new KazeGame(3);
  for (const frame of frames) {
    g.step(dt, frame);
    if (g.boss.arena?.i === 1) return g;
  }
  assert.fail('Did not enter second arena');
}

function checkLightning(frames) {
  for (const escape of [false, true]) {
    const g = reachSecondDuel(frames);
    const b = g.boss;
    const strikes = [];
    g.onEvent = (event, x) => {
      if (event === 'thunder') strikes.push(x);
    };

    for (let i = 0; i < 60 && b.phase < .37; i++) {
      assert.equal(b.boltX, null);
      g.step(dt, {});
    }
    const locked = g.player.x;
    assert.equal(b.boltX, locked);
    assert.equal(b.hint, 'bolt');
    for (let i = 0; i < 150 && b.phase < 1.48 && !g.dead; i++) {
      g.step(dt, {move: escape && b.phase >= 1 ? 1 : 0});
      assert.equal(b.boltX, locked);
      if (b.phase < 1.31) assert.ok(!b.thunder && !g.dead);
    }
    assert.deepEqual(strikes, [locked]);
    assert.equal(g.dead, !escape);
    if (escape) {
      assert.ok(g.player.x > locked + 46);
    } else {
      assert.ok(b.phase >= 1.31 && b.phase < 1.31 + dt);
      g.respawn();
      assert.equal(g.boss.boltX, null);
      assert.equal(g.boss.thunder, false);
    }
  }
}

function checkCounters(frames) {
  const counters = [], strikes = [];
  let button, pending, frame;
  const g = new KazeGame(3);
  g.onEvent = (event, x, y, value) => {
    const {boss, player} = g;
    if (event === 'dash' && boss.arena) {
      assert.equal(player.grounded, boss.arena.i === 1);
      if (frame.dash) button = 'RB';
      else if (frame.jump) button = 'air tap';
      else assert.fail('Unexpected dash in duel');
    }
    if (event === 'counter') {
      assert.ok(player.dashing && player.facing === 1);
      assert.equal(boss.waves.length, 0);
      assert.ok(boss.shots.some(shot => shot.returned));
      assert.equal(boss.health, boss.arena.i + 1);
      counters.push(button);
      pending = boss.health;
    }
    if (pending && (event === 'chip' || event === 'strike')) {
      assert.equal(boss.health, pending - 2);
      assert.equal(event, pending === 2 ? 'strike' : 'chip');
      assert.ok(!boss.shots.some(shot => shot.returned));
      pending = 0;
    }
    if (event === 'strike') strikes.push(value);
  };
  for (frame of frames) g.step(dt, frame);
  assert.equal(pending, 0);
  assert.deepEqual(counters, ['RB', 'air tap']);
  assert.deepEqual(strikes, [1, 2, 3]);
  assert.ok(g.done && g.motes === g.level.motes && g.deaths === 0);
  console.log('Dragon counter route', g.time.toFixed(3) + 's,', g.motes, 'motes, 2 counters, 0 deaths');
}

function checkMisses(frames) {
  for (const high of [false, true]) {
    const g = reachSecondDuel(frames);
    const events = [];
    g.onEvent = event => events.push(event);
    for (let i = 0; i < 330 && !g.dead && g.boss.phase < 2.7; i++) {
      const q = g.boss.phase;
      // On foot the burst ends too early. In the air it sails over the crest.
      g.step(dt, {move: q < .56 || q >= 1.6 ? 1 : 0,
        jump: high && ((q >= 1.6 && q < 1.86) || (q >= 1.95 && q < 2.05)),
        dash: !high && q >= 1.6 && q < 1.7});
    }
    assert.ok(events.includes('flame') && events.includes('dash'));
    assert.ok(!events.includes('counter'));
    assert.equal(g.boss.health, 2);
    assert.equal(g.dead, !high);
  }
}

if (require.main === module) {
  const frames = inputs();
  checkLightning(frames);
  checkCounters(frames);
  checkMisses(frames);
  console.log('Lightning lock, impact, escape, counter damage and missed dash checks passed.');
}

module.exports = { inputs };
