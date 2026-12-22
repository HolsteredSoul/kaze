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

  // Neither drifting nor parking the rudder can carry Ren to the bell.
  const choices = ['neutral', 'beacon', 'gale'];
  for (const sash of choices) for (const aid of choices) {
    for (const helped of [false, true]) for (const signal of [false, true]) {
      for (const move of [-1, 0, 1]) for (const jump of [false, true]) {
        const g = new KazeRen({sash, aid, helped, signal});
        for (let i = 0; i < 75 * 120; i++) g.step(dt, {move, jump});
        assert.equal(g.phase, 'sail');
        assert.ok(g.deaths > 1 && !g.knocks && !g.answered && !g.rescued);
      }
      const held = new KazeRen({sash, aid, helped, signal});
      for (let i = 0; i < 75 * 120; i++) held.step(dt, {move:control(held).move, jump:true});
      assert.equal(held.next, held.course[0]);
      assert.ok(held.deaths > 1);
    }
  }
}

function retries() {
  // Miss every hazard once, on both courses and with each tow outcome.
  for (const aid of ['beacon', 'gale']) for (const rescue of [false, true]) {
    const sounds = [];
    const g = new KazeRen({aid, helped:true}, type => sounds.push(type));
    const hazards = g.course.filter(item => ['reef', 'squall'].includes(item.kind));
    for (const [i, item] of hazards.entries()) {
      while (g.next !== item && g.time < 90) g.step(dt, control(g, rescue));
      assert.equal(g.next, item);
      const before = g.boat.result;
      const move = item.x > 640 ? -1 : 1;
      while (!g.hit && g.time < 90) g.step(dt, {move});
      assert.equal(g.next, item);
      assert.equal(item.result, 'hit');
      assert.equal(g.deaths, i + 1);
      const time = g.time;
      for (let j = 0; j < 35; j++) g.step(dt, {move, jump:true});
      assert.ok(g.hit && g.ahead < 0);
      g.step(dt, {move, jump:true});
      assert.ok(Math.abs(g.time - time - .3) < 1e-9);
      assert.ok(g.ahead >= 2 && g.ahead <= 2.5);
      assert.deepEqual([g.x, g.vx, g.trim, g.hit, g.boost], [640, 0, 0, 0, 0]);
      assert.equal(item.result, 'pending');
      assert.equal(g.next, item);
      const safe = g.distance;
      for (let j = 0; j < 120; j++) g.step(dt, {move, jump:true});
      assert.ok(g.retry());
      assert.equal(g.distance, safe);
      assert.equal(g.deaths, i + 1);
      assert.equal(g.boat.result, before);
      assert.equal(g.line, before === 'pass' ? 1 : 0);
      while (item.result === 'pending' && g.time < 90) g.step(dt, control(g, rescue));
      assert.equal(item.result, 'pass');
    }
    while (g.phase === 'sail' && g.time < 90) g.step(dt, {jump:true});
    assert.equal(g.phase, 'knock');
    assert.equal(g.retry(), false);
    for (let i = 0; i < 16 * 120; i++) g.step(dt, {jump:true});
    assert.equal(g.knocks, 0);
    for (const jump of [false, true, false, true]) g.step(dt, {jump});
    assert.ok(g.answered && g.knocks === 2 && g.rescued === rescue);
    assert.equal(g.retry(), false);
    assert.equal(sounds.filter(s => s === 'renHit').length, hazards.length);
    assert.deepEqual(sounds.filter(s => s === 'renRescue' || s === 'renMiss'), [rescue ? 'renRescue' : 'renMiss']);
  }
}

if (require.main === module) {
  crossings();
  helm();
  consequences();
  retries();
  console.log('Ren steering, sail trim, assistance, impacts and recovery passed.');
}
