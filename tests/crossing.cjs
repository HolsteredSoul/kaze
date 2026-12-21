'use strict';

const assert = require('node:assert/strict');
const dragon = require('./dragon.cjs');
const coast = require('./tides.cjs');
require('../src/routefx.js');
const {KazeGame} = globalThis;
const dt = 1 / 120;

// Replace just the fork in an ordinary full replay. These are positions of
// fresh jump presses. A second tap in midair is the usual horizontal burst.
const marks = {
  stairs: [3500, 3807, 4212],
  pennant: [3500, 3807, 3952, 4332, 4477],
  smoke: [3500, 3807, 3952, 4202],
  shutters: [3500, 3645, 4020, 4165, 4550, 4695],
  ferry: [3967],
  buoys: [3452, 3937],
  mist: [3128, 3273, 3608]
};

function inputs(stage, world = {}) {
  const [begin, end] = stage === 3 ? [3370, 5160] : [3050, 4380];
  const frames = stage === 3 ? dragon.inputs() : coast.inputs(4);
  const reference = new KazeGame(stage);
  const g = new KazeGame(stage, undefined, {world});
  const jumps = marks[g.crossing.route];
  let first = 0, last = 0;
  while (reference.player.x < end) {
    if (reference.player.x < begin) g.step(dt, frames[first++]);
    reference.step(dt, frames[last++]);
  }
  const fork = [];
  let next = 0, until = 0;
  while (g.player.x < end && !g.dead && fork.length < 900) {
    if (g.player.x >= jumps[next]) {
      next++;
      until = fork.length + 28;
    }
    const frame = {move: 1, jump: fork.length < until};
    g.step(dt, frame);
    fork.push(frame);
  }
  assert.ok(g.player.x >= end && !g.dead, g.crossing.route + ' stopped at ' + g.player.x);
  frames.splice(first, last - first, ...fork);
  // The extra wind on the mist crossing leaves the runner 1.33 px behind
  // the ordinary replay at the gate, just short of its 10 px catch radius.
  if (g.crossing.route === 'mist') frames.push({move: 1});
  return frames;
}

module.exports = {inputs};

function replay(stage, world, route, retryAt = 0) {
  const events = [], landings = new Set();
  const wake = stage === 3, reward = wake ? 'allies' : 'signal';
  const g = new KazeGame(stage, type => {
    if (['chime', 'allies', 'signal'].includes(type)) events.push(type);
  }, {world, route: world.aid, strength: 1});
  const c = g.crossing;
  assert.equal(c.route, route);
  assert.equal(c.progress, 0);
  assert.equal(c.helped, !wake && !!world.helped);
  assert.equal(c.signal, false);
  assert.ok(c.platforms.every(p => g.surfaces.includes(p) && !g.level.platforms.includes(p)));
  assert.ok(c.platforms.every(p => p.active === (!wake && (route !== 'ferry' || p === c.platforms[0]))));
  const step = frame => {
    g.step(dt, frame);
    if (g.standing?.kind === 'crossing') landings.add(g.standing);
    assert.equal(c.progress, events.length);
    assert.ok(!g.dead, route + ' missed at ' + g.player.x);
  };
  const frames = inputs(stage, world);
  let raised = false;
  for (const frame of frames) {
    step(frame);
    if (route === 'ferry' && c.progress === 1) {
      const s = c.platforms[1];
      if (s.y > s.baseY && s.rise > 0) {
        assert.ok(!s.active && s.rise < 1);
        raised = true;
      }
    }
    if (retryAt && c.progress === retryAt) break;
  }
  if (retryAt) {
    const at = c.at;
    g.respawn();
    assert.equal(c.at, at);
    assert.equal(c.progress, retryAt);
    assert.equal(g.player.x, g.level.checkpoints[0].x);
    if (wake) {
      assert.ok(!c.engaged && g.seals === 1);
      assert.ok(c.platforms.every(p => p.active === !p.requires));
    } else if (route === 'ferry') assert.ok(c.platforms[1].active);
    // Replay the high walk or the signal, including already earned steps.
    // A cleared vent still has to restore the runner's wind on a retry.
    const jumps = marks[route];
    let next = 0, until = 0;
    for (let i = 0; i < 900 && g.player.x < (wake ? 5200 : 4370); i++) {
      if (g.player.x >= jumps[next]) { next++; until = i + 28; }
      step({move: 1, jump: i < until});
    }
    assert.ok(g.player.grounded && g.standing.kind === (wake ? 'palace' : 'deck'));
    assert.equal(g.deaths, 1);
  } else {
    assert.ok(g.done && !g.deaths && g.level.checkpoints.every(p => p.active));
    assert.equal(g.seals, 3);
    assert.equal(g.motes, wake ? 92 : 52);
    assert.equal(g.bestStreak, g.level.motes);
    if (g.path) assert.equal(g.path.count, g.path.total);
    if (route === 'ferry') assert.ok(raised);
  }
  assert.deepEqual(events, wake ? ['chime', 'chime', reward] : ['chime', reward]);
  assert.equal(c.progress, c.targets.length);
  assert.equal(c.helped, wake || !!world.helped);
  assert.equal(c.signal, !wake);
  assert.ok(c.platforms.every(p => landings.has(p)), route + ' skipped a new landing');
}

function bypass(stage, world) {
  const g = new KazeGame(stage, undefined, {world});
  const frames = stage === 3 ? dragon.inputs() : coast.inputs(4);
  for (const frame of frames) {
    g.step(dt, frame);
    assert.notEqual(g.standing?.kind, 'crossing');
  }
  assert.ok(g.done && !g.deaths && g.seals === 3);
  assert.equal(g.motes, g.level.motes);
  assert.equal(g.crossing.progress, 0);
  assert.equal(g.crossing.helped, stage === 4 && !!world.helped);
  assert.equal(g.crossing.signal, false);
}

function checkWind() {
  // A running leap can touch the shutter without cutting it. Even a jump
  // from the very lip of the lantern pier falls short of the mist.
  const world = {aid: 'gale', sash: 'gale', helped: true};
  for (const stage of [3, 4]) {
    const wake = stage === 3;
    const g = new KazeGame(stage, undefined, {world});
    const first = g.crossing.targets[0];
    for (const frame of wake ? dragon.inputs() : coast.inputs(4)) {
      if (g.player.x >= (wake ? 3550 : 3100)) break;
      g.step(dt, frame);
    }
    for (let i = 0; i < 240 && g.player.x < first.x; i++) {
      g.step(dt, {move: 1, jump: g.player.x >= (wake ? 3550 : 3176)});
    }
    assert.ok(!g.dead && g.player.x >= first.x);
    if (wake) {
      assert.ok(Math.abs(g.player.y - 32 - first.y) < 45);
      assert.ok(g.crossing.platforms.every(p => !p.active));
    } else assert.ok(g.player.y > first.deck.y);
    assert.equal(g.crossing.progress, 0);
  }
}

if (require.main === module) {
  checkWind();
  // Even when an earlier clear has earned a feat, a fresh run starts clean.
  for (const [sash, aid, route] of [
    ['beacon', 'beacon', 'stairs'], ['gale', 'beacon', 'pennant'],
    ['beacon', 'gale', 'smoke'], ['gale', 'gale', 'shutters'],
    ['neutral', 'neutral', 'stairs']
  ]) {
    const world = {sash, aid, helped: true, signal: true};
    bypass(3, world);
    for (const retry of [0, 1, 2, 3]) replay(3, world, route, retry);
  }
  for (const aid of ['beacon', 'gale', 'neutral']) for (const helped of [false, true]) {
    const world = {sash: 'neutral', aid, helped, signal: true};
    const route = helped ? (aid === 'gale' ? 'mist' : 'ferry') : 'buoys';
    bypass(4, world);
    for (const retry of [0, 1, 2]) replay(4, world, route, retry);
  }
  console.log('Four interventions, three sea crossings, original routes and every chime retry passed.');
}
