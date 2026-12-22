'use strict';

const assert = require('node:assert/strict');
require('../src/routefx.js');
const {inputs: inland} = require('./route.cjs');
const {inputs: dragon} = require('./dragon.cjs');
const {inputs: counter} = require('./counter.cjs');
const {inputs: coast} = require('./tides.cjs');
const {KazeGame} = globalThis;
const dt = 1 / 120;

// The inland driver takes jump marks. These two alternatives stay below the seals.
const low = [
  [414, 815, 1225, 1574, 1928, 2072, 2320, 3634, 3980, 4440, 4791, 4936, 5476, 5812,
    6178, 7325, 7725, 8786, 9155, 9745, 9890, 10140, 10690, 11049, 11194, 11750,
    12105, 12490, 13110, 14280, 14628, 15115, 15260, 15510],
  [422, 810, 1178, 1700, 2385, 2530, 2780, 3862, 4007, 4510, 4866, 5298, 5763,
    5908, 6158, 6408, 6986, 7340, 7700, 8167, 8545, 9612, 10015, 10160, 10785,
    11180, 11540, 12138, 12283, 12533, 13170, 13505, 13885, 14978, 15340, 16005,
    16150, 16642, 16990, 17510, 17655, 17905, 18155],
];

function checkRoute(stage, frames, routeName) {
  const neutral = new KazeGame(stage);
  assert.equal(neutral.path, null);
  const runs = ['beacon', 'gale'].map(route => {
    const events = {escort: 0, score: 0};
    const game = new KazeGame(stage, (type, x, y, n) => {
      if (type === 'escort') events.escort++;
      if (type === 'rescue' || type === 'gale') {
        assert.equal(type, route === 'beacon' ? 'rescue' : 'gale');
        assert.equal(n, ++events.score);
      }
    }, {route, strength: 2});
    assert.equal(game.path.route, route);
    assert.equal(game.path.count, 0);
    return {game, events};
  });
  // Advance all three with the same recorded controls. A change to movement,
  // a crystal refill or a landing buffer must not desynchronise a ghost.
  for (const input of frames) {
    neutral.step(dt, input);
    for (const {game} of runs) {
      game.step(dt, input);
      for (const key of ['x', 'y', 'grounded', 'dashing', 'canDash'])
        assert.equal(game.player[key], neutral.player[key]);
    }
  }
  assert.ok(neutral.done && !neutral.deaths);
  for (const {game, events} of runs) {
    const {path} = game;
    assert.ok(game.done && !game.deaths && game.time === neutral.time);
    assert.ok(game.level.checkpoints.every(c => c.active));
    assert.equal(game.seals, neutral.seals);
    assert.ok(game.motes >= neutral.motes && game.motes <= game.level.motes);
    assert.equal(path.count, events.score);
    assert.equal(events.escort, path.route === 'beacon' ? path.count : 0);
    assert.equal(path.count, path.sites.filter(s => s.done).length);
    assert.ok(path.total === path.sites.length && path.total > 0);
    if (routeName === 'low') {
      // Stay below the optional cranes. Dusk's lesson and the three duels
      // are shared, as are several of the longer wind crossings.
      const scores = path.route === 'beacon' ? [1, 0, 3, 0, 0, 0] : [4, 5, 4, 6, 5, 8];
      assert.equal(path.count, scores[stage - 1]);
    } else {
      // The second counter stays below a crane. The original high routes
      // pass underneath one new wind crossing apiece in VI and VII.
      const missed = stage >= 5 || (routeName === 'counter' && path.route === 'beacon') ? 1 : 0;
      assert.equal(path.count, path.total - missed, 'Missed ' + path.route + ' site in chapter ' + (stage + 1));
      assert.equal(game.bestStreak, game.level.motes);
    }
  }
  console.log('Chapter', stage + 1, routeName, ...runs.map(({game: {path: p}}) =>
    p.route + ' ' + p.count + '/' + p.total));
}

// Extend a short jump with one more tap near its apex. The two disciplines
// use different takeoffs. In VI brake on the safe deck to keep vent timing.
function detour(stage, route) {
  const frames = coast(stage);
  const takeoff = stage === 5 ? (route === 'beacon' ? 1757 : 6796)
                              : (route === 'beacon' ? 10007 : 5468);
  const g = new KazeGame(stage);
  for (let i = 0; i < frames.length; i++) {
    if (frames[i].jump && !g.lastJump && Math.abs(g.player.x - takeoff) < 2) {
      assert.ok(g.player.grounded);
      // A 192px gust saves about 40 running ticks. Start the next
      // approach that much sooner on Starfall's uninterrupted route.
      frames.splice(i + 44, stage === 5 ? 1 : 41, {move: 1, jump: true});
      if (stage === 5) {
        frames.fill({move: 0}, i + 122, i + 161);
        frames.push({move: 1}, {move: 1}, {move: 1});
      }
      return frames;
    }
    g.step(dt, frames[i]);
  }
  assert.fail('Missing takeoff near ' + takeoff);
}

function checkDetours() {
  for (const stage of [5, 6]) for (const route of ['beacon', 'gale']) {
    const g = new KazeGame(stage, undefined, {route, strength: 1});
    for (const frame of detour(stage, route)) g.step(dt, frame);
    assert.ok(g.done && !g.deaths && g.seals === 3);
    assert.equal(g.bestStreak, g.level.motes);
    assert.equal(g.path.count, g.path.total);
    console.log('Chapter', stage + 1, route, 'detour', g.path.count + '/' + g.path.total);
  }
}

// Release jump early on one ledge of Dusk. No pickups, platforms or player
// state are edited. Each recording still reaches the exit with all seals.
function shortHop(at, held) {
  const frames = inland(1), g = new KazeGame(1);
  for (let i = 0; i < frames.length; i++) {
    if (g.player.x >= at && frames[i].jump && !g.lastJump) {
      assert.ok(g.player.grounded && g.player.x < at + 5);
      for (let j = i + held; frames[j].jump; j++) frames[j].jump = false;
      return frames;
    }
    g.step(dt, frames[i]);
  }
  assert.fail('Missed takeoff at ' + at);
}

function checkRewards() {
  function replay(frames, route, strength) {
    const wards = [];
    const g = new KazeGame(1, (type, x) => {
      if (type === 'ward') wards.push(x);
    }, {route, strength});
    for (const frame of frames) g.step(dt, frame);
    assert.ok(g.done && !g.deaths && g.seals === 3);
    return {lost: g.level.motes - g.motes, wards, streak: g.bestStreak};
  }
  const crossing = shortHop(1928, 5), ledge = shortHop(4791, 8);
  assert.equal(replay(crossing, 'neutral', 0).lost, 4);
  assert.equal(replay(ledge, 'neutral', 0).lost, 1);
  for (const strength of [1, 2, 3]) {
    const run = replay(crossing, 'beacon', strength);
    assert.deepEqual(run.wards, [2091, 2145, 2367].slice(0, strength));
    assert.equal(run.lost, 4 - strength);
  }
  assert.equal(replay(shortHop(4791, 5), 'beacon', 2).lost, 2); // Five misses, three wards stored.
  assert.deepEqual(replay(ledge, 'beacon', 1), {lost: 0, wards: [5157], streak: 51});

  // These rows are reached about 2.5s and 5.9s after their last gate.
  const close = shortHop(11049, 5), late = shortHop(7325, 5);
  assert.equal(replay(close, 'neutral', 0).lost, 5);
  assert.deepEqual(replay(close, 'gale', 1), {lost: 0, wards: [], streak: 51});
  assert.equal(replay(late, 'gale', 2).lost, 2);
  assert.equal(replay(late, 'gale', 3).lost, 0);
}

function checkCrossings() {
  function fall(g) {
    for (let i = 0; i < 240 && !g.dead; i++) g.step(dt, {});
    assert.ok(g.dead);
    for (let i = 0; i < 40 && g.dead; i++) g.step(dt, {});
    assert.ok(!g.dead && g.player.grounded && g.player.x === g.checkpoint.x);
  }
  function reach(g, x, crossing = [1928, 2072, 2320]) {
    const jumps = [414, 815, 1225, 1574, ...crossing].filter(j => j > g.player.x);
    let end = 0;
    for (let i = 0; i < 800 && g.player.x < x && !g.dead; i++) {
      if (g.player.x >= jumps[0]) { jumps.shift(); end = i + 30; }
      g.step(dt, {move: 1, jump: i < end});
    }
    assert.ok(!g.dead && g.player.x >= x);
  }
  const beacon = new KazeGame(1, undefined, {route: 'beacon', strength: 2});
  reach(beacon, 945);
  assert.ok(beacon.path.carry && !beacon.path.count && !beacon.path.wards);
  fall(beacon);
  assert.ok(!beacon.path.carry && !beacon.path.count && !beacon.path.wards);
  reach(beacon, 2210);
  assert.equal(beacon.path.count, 1);
  fall(beacon);
  assert.equal(beacon.path.count, 1);
  assert.equal(beacon.path.wards, 2);

  // Both cross at the right height. Only the second uses wind, with the
  // final tick of its 192px burst just reaching the gate.
  for (const [marks, count] of [[[2008], 0], [[1880, 2005], 1]]) {
    const g = new KazeGame(1, undefined, {route: 'gale', strength: 1});
    const gate = g.path.sites[0];
    reach(g, gate.x, marks);
    assert.ok(!g.player.dashing && Math.abs(g.player.y - 32 - gate.y) < g.path.tolerance);
    assert.equal(g.path.count, count);
  }
  const gale = new KazeGame(1, undefined, {route: 'gale', strength: 1});
  reach(gale, 2210);
  assert.ok(gale.path.until > gale.time && gale.path.count === 1);
  fall(gale);
  assert.ok(gale.path.until <= gale.time && gale.path.count === 1);
  reach(gale, 2750);
  assert.ok(gale.path.until <= gale.time && gale.path.count === 1);
}

assert.equal(new KazeGame(0, undefined, {route: 'gale', strength: 3}).path, null);
assert.equal(new KazeGame(2, undefined, {route: 'neutral', strength: 0}).path, null);
for (let stage = 1; stage <= 6; stage++) {
  for (const high of [true, false]) {
    const frames = stage < 3 ? inland(stage, high ? undefined : low[stage - 1])
      : stage === 3 ? dragon(!high) : coast(stage, high);
    checkRoute(stage, frames, high ? 'high' : 'low');
  }
}
checkRoute(3, counter(), 'counter');
checkDetours();
checkRewards();
checkCrossings();
console.log('Path replays, wind, escorts, retries, streak protection and timed pull passed.');
