'use strict';

const assert = require('node:assert/strict');
require('../src/game.js');
const { KazeGame } = globalThis;
const dt = 1 / 120;

// Hold right and press jump at each X coordinate. Ground presses jump, air
// presses dash. Every chapter is cleared without a dedicated dash input.
const routes = [
  [
    415, 892, 1270, 1675, 2070, 2657, 2802, 3350, 3600, 3956, 4285,
    4751, 4896, 6075, 6455, 6875, 7194, 7860, 8192, 8780, 8925, 9420,
    9772, 10137, 10552, 10944, 11560, 11865, 12236, 12639, 12777, 13276,
  ],
  [
    414, 815, 1225, 1574, 1928, 2072, 2320, 3040, 3370, 3520, 3980, 4440,
    4791, 4936, 5476, 5812, 6178, 7325, 7725, 8440, 8786, 9155, 9745,
    9890, 10140, 10690, 11049, 11194, 11750, 12105, 12490, 13110,
    13397, 14280, 14628, 15115, 15260, 15510,
  ],
  [
    422, 810, 1178, 1700, 2010, 2385, 2530, 2780, 3862, 4007, 4510,
    4866, 5298, 5763, 5908, 6158, 6408, 6986, 7340, 7700, 8167, 8545,
    9255, 9580, 10015, 10160, 10785, 11180, 11540, 12138, 12283,
    12533, 13170, 13505, 13885, 14614, 14978, 15340, 16005, 16150,
    16642, 16990, 17510, 17655, 17905, 18155,
  ],
];

// Alternative routes avoid all nine seals and their special jumps.
const skip = [
  [3600, 7860, 11865],
  [3040, 3370, 3520, 8440, 13397],
  [2010, 9255, 14614],
];
function lowRoad(stage) {
  const route = routes[stage].filter(x => !skip[stage].includes(x));
  if (stage === 1) route.splice(7, 0, 3634);
  if (stage === 2) route[route.indexOf(9580)] = 9612;
  return route;
}

function inputs(stage, route = routes[stage]) {
  const frames = [], g = new KazeGame(stage);
  let i = 0, heldUntil = 0;
  while (!g.done && !g.dead && frames.length < 7200) {
    if (g.player.x >= route[i]) {
      heldUntil = frames.length + 30;
      i++;
    }
    const input = {move: 1, jump: frames.length < heldUntil, attack:!!g.blade.target && !g.blade.held};
    frames.push(input);
    g.step(dt, input);
  }
  assert.ok(g.done, 'Stage ' + stage + ' stalled at x=' + g.player.x.toFixed(0));
  return frames;
}

function checkRoute(stage, route, seals) {
  const events = [], g = new KazeGame(stage, type => events.push(type));
  const frames = inputs(stage, route);
  for (const frame of frames) g.step(dt, frame);
  assert.ok(g.done);
  assert.equal(events.at(-1), 'goal');
  assert.equal(g.deaths, 0);
  assert.ok(events.includes('dash') && frames.every(f => !f.dash));
  assert.equal(g.seals, seals);
  assert.equal(g.motes, g.level.motes);
  assert.equal(g.motes, [51, 51, 61][stage]);
  assert.ok(g.level.checkpoints.every(c => c.active));
  assert.equal(events.filter(e => e === 'crystal').length, [0, 3, 6][stage]);
  const t = g.time;
  g.step(dt, {move: -1});
  assert.equal(g.time, t);
  console.log(['Dawn', 'Dusk', 'Moon'][stage], t.toFixed(2) + 's',
    g.seals, 'seals,', g.motes, 'motes,', g.deaths, 'deaths');
}

function checkControls() {
  function rise(hold) {
    const g = new KazeGame();
    let peak = g.player.y;
    for (let i = 0; i < 120; i++) {
      g.step(dt, {jump: i < hold});
      peak = Math.min(peak, g.player.y);
    }
    assert.ok(g.player.grounded);
    return g.player.y - peak;
  }
  assert.ok(rise(1) < 70 && rise(50) > 145);

  // Press jump after leaving the lip. Tap dash twice in one flight.
  const events = [], g = new KazeGame(0, type => events.push(type));
  for (let i = 0; i < 81; i++) g.step(dt, {move: 1});
  assert.ok(!g.player.grounded);
  for (let i = 0; i < 70; i++) g.step(dt, {move: 1, jump: true, dash: i === 35 || i === 59});
  assert.equal(events.filter(e => e === 'jump').length, 1);
  assert.equal(events.filter(e => e === 'dash').length, 1);
  assert.ok(!g.player.canDash);
  for (let i = 0; i < 60; i++) g.step(dt, {});
  assert.ok(g.player.canDash && g.player.grounded);

  // A press before touching down should jump on the first grounded tick.
  const actions = [], b = new KazeGame(0, type => actions.push(type));
  for (let i = 0; i < 93; i++) b.step(dt, {jump: i < 50 || i === 82});
  assert.deepEqual(actions, ['jump', 'land', 'jump']);
}

function checkWind() {
  // The second A press and the shoulder button deliver the same 192px
  // of horizontal travel in 18 ticks. Holding A cannot trigger the dash.
  for (const button of ['jump', 'dash']) {
    const g = new KazeGame();
    for (let i = 0; i < 45; i++) g.step(dt, {jump: i < 32});
    const {x, y} = g.player;
    assert.ok(!g.player.grounded && g.player.canDash);
    for (let i = 0; i < 18; i++) {
      g.step(dt, {[button]: true});
      assert.equal(g.player.y, y);
      assert.equal(g.player.dashing, i < 17);
      assert.ok(!g.player.canDash);
    }
    assert.ok(Math.abs(g.player.x - x - 192) < 1e-6);
    g.step(dt, {});
    assert.ok(g.player.vy > 0);
  }
  const held = new KazeGame();
  for (let i = 0; i < 150; i++) held.step(dt, {jump: true});
  assert.equal(held.player.x, held.level.start.x);
  assert.ok(held.player.grounded);

  for (const move of [-1, -.5, -.125, 0, .25, .75, 1]) {
    const g = new KazeGame();
    for (let i = 0; i < 25; i++) g.step(dt, {move});
    assert.equal(g.player.vx, move * 400);
    if (move) assert.equal(g.player.facing, Math.sign(move));
  }
}

function checkRecovery() {
  const g = new KazeGame();
  for (const frame of inputs(0)) {
    g.step(dt, frame);
    if (g.checkpoint !== g.level.start) break;
  }
  const save = g.checkpoint, kept = g.motes;
  for (let i = 0; i < 200 && !g.dead; i++) g.step(dt, {move: 1});
  assert.ok(g.dead);
  for (let i = 0; i < 40; i++) g.step(dt, {});
  assert.equal(g.player.x, save.x);
  assert.equal(g.player.y, save.y);
  assert.equal(g.motes, kept);
  assert.equal(g.deaths, 1);
  g.respawn();
  assert.equal(g.deaths, 2);
  assert.ok(!g.dead && g.player.grounded);
}

function checkRetryInputs() {
  const frames = inputs(0);
  for (const key of ['jump', 'dash']) {
    for (const release of [false, true]) {
      const g = new KazeGame();
      for (const frame of frames) {
        g.step(dt, frame);
        if (g.checkpoint !== g.level.start) break;
      }

      // Dash from the brink into the chasm. Grace must expire while crossing
      // open air, even when a jump is buffered before the dash ends.
      for (let i = 0; i < 200 && !g.dead; i++) {
        g.step(dt, {move: 1, dash: g.player.x >= 2700, jump: g.player.x >= 2800});
        assert.ok(g.player.vy >= 0);
      }
      assert.ok(g.dead && g.player.x > 2900);
      const held = {[key]: true};
      for (let i = 0; i < 45 && g.dead; i++) {
        g.step(dt, release && i < 12 ? {} : held);
      }
      assert.ok(!g.dead);
      assert.equal(g.player.x, g.checkpoint.x);
      g.step(dt, held);
      assert.equal(g.player.dashing, key === 'dash' && release);
      assert.equal(g.player.vy < 0, key === 'jump' && release);
    }
  }
}

function checkCrystalTiming() {
  // Cross the two-crystal stretch from a stopped start. Vary the jump
  // length and response time. The player must press again after a refill.
  const route = inputs(2);
  for (const hold of [9, 30]) {
    for (const reaction of [9, 30, 48, Infinity]) {
      let tick = 0, next = Infinity, count = 0;
      const g = new KazeGame(2);
      for (const frame of route) {
        g.step(dt, frame);
        if (g.player.x >= 5650) break;
      }
      for (let i = 0; i < 25; i++) g.step(dt, {});
      g.onEvent = type => {
        if (type === 'crystal') {
          next = tick + reaction;
          count++;
        }
      };
      let jumped = false, end = 0;
      for (; tick < 400 && !g.dead; tick++) {
        if (!jumped && g.player.x >= 5763) {
          jumped = true;
          end = tick + hold;
          next = tick + 44;
        } else if (tick === next) {
          end = reaction === Infinity ? Infinity : tick + 5;
        }
        g.step(dt, {move: 1, jump: tick < end});
        if (g.player.grounded && g.player.x > 6610) break;
      }
      if (reaction === Infinity) {
        assert.ok(g.dead && count === 1);
        g.respawn();
        assert.ok(g.level.pickups.every(c => c.kind !== 'crystal' || c.active));
      } else {
        assert.ok(g.player.grounded && g.player.x >= 6610 && count === 2);
      }
    }
  }
}

function checkFlock() {
  for (const miss of [false, true]) {
    const chimes = [];
    const g = new KazeGame(0, (kind, x, y, n) => {
      if (kind === 'flock') chimes.push(n);
    });
    // Move just the sixth mote out of reach, keeping the same route and jumps.
    const sixth = g.level.pickups.filter(c => c.kind === 'mote').sort((a,b) => a.x - b.x)[5];
    if (miss) sixth.y -= 800;
    for (const frame of inputs(0)) {
      g.step(dt, frame);
      if (g.motes === 38) break;
    }
    assert.equal(g.motes, 38);
    assert.equal(g.streak, miss ? 33 : 38);
    assert.deepEqual(chimes, miss ? [5, 5, 15, 30] : [5, 15, 30]);
    g.respawn();
    assert.equal(g.streak, 0);
    assert.equal(g.bestStreak, miss ? 33 : 38);
  }
}

function checkObstacles() {
  // Start each case by playing to the obstacle, preserving platform phase.
  function reach(stage, x) {
    const g = new KazeGame(stage);
    for (const frame of inputs(stage)) {
      g.step(dt, frame);
      if (g.player.x >= x && g.player.grounded) break;
    }
    return g;
  }

  const dawn = reach(0, 2050);
  for (let i = 0; i < 60 && !dawn.dead; i++) dawn.step(dt, {move: 1});
  assert.ok(dawn.dead && dawn.player.y < 720);
  assert.equal(dawn.checkpoint, dawn.level.start);

  const dusk = reach(1, 650);
  const deck = dusk.standing;
  assert.equal(deck.kind, 'moving');
  for (let i = 0; i < 24; i++) dusk.step(dt, {});
  const offset = dusk.player.x - deck.x;
  for (let i = 0; i < 60; i++) dusk.step(dt, {});
  assert.ok(Math.abs(dusk.player.x - deck.x - offset) < 0.01);
  assert.equal(dusk.standing, deck);

  const moon = reach(2, 650);
  const tile = moon.standing;
  assert.equal(tile.kind, 'falling');
  for (let i = 0; i < 24; i++) moon.step(dt, {});
  assert.ok(tile.shake > 0 && tile.active);
  for (let i = 0; i < 60; i++) moon.step(dt, {});
  assert.ok(!tile.active && !moon.player.grounded);
  moon.respawn();
  assert.ok(tile.active && !tile.shake);
}

function checkMoonCrossing() {
  const frames = inputs(2);
  for (const delay of [12, 48, 96, 144, 192, 240, 288, 336]) {
    const g = new KazeGame(2);
    for (const frame of frames) {
      g.step(dt, frame);
      if (g.player.x > 10510 && g.player.grounded) break;
    }
    for (let i = 0; i < delay; i++) g.step(dt, {});
    // Restart at a different point in the stone's cycle each time.
    // Both running jumps take off 40px from the visible edge.
    let hold = 0;
    for (let i = 0; i < 400 && !g.dead; i++) {
      const deck = g.standing;
      if (deck?.kind === 'falling') break;
      if (deck && deck.x + deck.w - g.player.x <= 40) hold = 35;
      g.step(dt, {move: 1, jump: hold-- > 0});
    }
    assert.equal(g.standing?.kind, 'falling');
  }
}

if (require.main === module) {
  for (let stage = 0; stage < 3; stage++) {
    checkRoute(stage, routes[stage], 3);
    checkRoute(stage, lowRoad(stage), 0);
  }
  checkControls();
  checkWind();
  checkRecovery();
  checkRetryInputs();
  checkCrystalTiming();
  checkFlock();
  checkObstacles();
  checkMoonCrossing();
  console.log('All route, control, checkpoint and obstacle checks passed.');
}

module.exports = { inputs, lowRoad };
