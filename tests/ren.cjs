'use strict';

const assert = require('node:assert/strict');
require('../src/ren-physics.js');
require('../src/ren.js');
const {KazeRen} = globalThis;
const dt = 1 / 120;

// Steer from the next landmark with digital inputs, allowing for glide.
// Trim ahead of each crest. Throw a line or sail past on the far side.
function control(g, rescue = true) {
  if (g.phase !== 'sail') {
    const tick = Math.round(g.phaseTime / dt);
    return {move: 0, jump: g.phase === 'knock' && (tick === 60 || tick === 120)};
  }
  const kind = g.next?.kind;
  let target = g.next?.x ?? g.x;
  if (kind === 'squall') target = g.x;
  if (kind === 'boat' && !rescue) target = 1280 - target;
  const dx = target - g.x - .12 * g.vx;
  const jump = (kind === 'squall' && g.ahead < 1.3) ||
    (kind === 'boat' && rescue && g.ahead < 1.8);
  return {move: Math.abs(dx) > 30 ? Math.sign(dx) : 0, jump};
}

function inputs(world = {}, rescue = true) {
  const game = new KazeRen(world), frames = [];
  while (!game.done && frames.length < 90 * 120) {
    const cmd = control(game, rescue);
    frames.push(cmd);
    game.step(dt, cmd);
  }
  assert.ok(game.done && game.answered && !game.deaths);
  assert.equal(game.rescued, rescue);
  return frames;
}

module.exports = {inputs, control};

function crossings() {
  const choices = ['neutral', 'beacon', 'gale'];
  const times = [];
  for (const sash of choices) for (const aid of choices) {
    for (const helped of [false, true]) for (const signal of [false, true]) {
      for (const rescue of [false, true]) {
        // Replaying an old victory starts with an empty line and rail.
        const world = Object.freeze({sash, aid, helped, signal, rescued: true, answered: true});
        const sounds = [];
        const g = new KazeRen(world, type => sounds.push(type));
        assert.ok(!g.answered && !g.rescued && g.ren);
        assert.equal(g.echo, aid === 'neutral' ? sash : aid);
        assert.equal(g.boat.x, g.echo === 'gale' ? 940 : 340);
        for (const cmd of inputs(world, rescue)) g.step(dt, cmd);
        assert.ok(g.done && g.answered && !g.deaths && g.rescued === rescue);
        assert.equal(g.distance, g.length);
        assert.ok(g.time >= 35 && g.time <= 60);
        times.push(g.time);
        assert.deepEqual(sounds, [
          'renReef', 'renWind', 'renWave', 'renReef', 'renWind', rescue ? 'renRescue' : 'renMiss',
          'renReef', 'renWave', 'renWind', 'renReef', 'renWave', 'renReef', 'renBell', 'renKnock', 'renKnock'
        ]);
      }
    }
  }
  console.log(times.length, 'Ren crossings in', Math.min(...times).toFixed(2), 'to',
    Math.max(...times).toFixed(2), 'seconds. Every gap, wave and wind lane cleared.');
}

function helm() {
  function steer(move, jump, ticks) {
    const g = new KazeRen();
    for (let i = 0; i < ticks; i++) g.step(dt, {move, jump});
    return g;
  }
  const full = steer(1, false, 60), half = steer(.5, false, 60), reefed = steer(1, true, 60);
  assert.ok(full.x > half.x && half.x > 640 && full.vx > half.vx);
  assert.ok(reefed.sheltered && reefed.speed < full.speed);
  const glide = g => {
    const x = g.x;
    for (let i = 0; i < 48; i++) g.step(dt, {jump:g.holding});
    return g.x - x;
  };
  assert.ok(glide(full) > glide(reefed) * 1.5);
  assert.equal(steer(-1, false, 240).x, 180);
  assert.equal(steer(1, false, 240).x, 1100);

  // Re-evaluate the helm only every quarter second. No single-tick
  // steering, scripted lateral corrections or separate dash needed.
  for (const aid of ['neutral', 'gale']) {
    const g = new KazeRen({aid});
    let cmd;
    for (let i = 0; i < 60 * 120 && g.phase === 'sail'; i++) {
      if (i % 30 === 0) cmd = control(g);
      g.step(dt, cmd);
    }
    assert.equal(g.phase, 'knock');
    assert.ok(g.course.every(e => e.result === 'pass'));
  }
}

function consequences() {
  // Approach the edge of the opening. A lit channel or a wider current
  // changes the outcome of an otherwise identical set of inputs.
  function approach(aid, helped, index, offset, jump = false) {
    const g = new KazeRen({aid, helped}), target = g.course[index];
    for (let i = 0; i < 12 * 120 && target.result === 'pending'; i++) {
      if (g.next !== target) g.step(dt, control(g));
      else {
        const dx = target.x + offset - g.x - .12 * g.vx;
        g.step(dt, {move: Math.max(-1, Math.min(1, dx / 20)), jump});
      }
    }
    g.step(dt, {jump});
    return g;
  }
  const struck = approach('beacon', false, 0, -205);
  assert.ok(struck.hit > 0 && struck.speed < .2 && struck.vx > 0);
  assert.equal(approach('beacon', true, 0, -205).course[0].result, 'pass');
  assert.equal(approach('gale', false, 1, 175).course[1].result, 'miss');
  assert.ok(approach('gale', true, 1, 175).speed > 1);
  assert.equal(approach('gale', true, 1, 0, true).course[1].result, 'miss');
  // Get back on course after the first impact and recover the boat.
  for (let i = 0; i < 60 * 120 && !struck.done; i++) struck.step(dt, control(struck));
  assert.ok(struck.done && struck.rescued && struck.deaths === 1);

  // Even a player who misses every wave gets a quiet, untimed rail.
  const idle = new KazeRen();
  for (let i = 0; i < 75 * 120; i++) idle.step(dt);
  assert.equal(idle.phase, 'knock');
  assert.ok(!idle.rescued && !idle.knocks && idle.phaseTime > 15);
  assert.ok(idle.course.filter(e => e.kind === 'squall').every(e => e.result === 'hit'));
  assert.equal(idle.deaths, idle.course.filter(e => e.result === 'hit').length);
}

if (require.main === module) {
  crossings();
  helm();
  consequences();
  console.log('Ren steering, sail trim, assistance, impacts and recovery passed.');
}
