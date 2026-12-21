'use strict';

const assert = require('node:assert/strict');
require('../src/ren-physics.js');
require('../src/ren.js');
const {KazeRen} = globalThis;
const dt = 1 / 120;

// Approach from the side with more open water. Carry a separate sail trim
// through the end of the crossing to check it can't answer the bell.
function crossing(signal, offset, holdTicks, expected, rapid = false) {
  const events = [];
  const g = new KazeRen({signal}, (type, x, y, value) => {
    assert.ok(Number.isFinite(x) && Number.isFinite(y));
    if (['renRescue', 'renMiss', 'renBell', 'renKnock'].includes(type))
      events.push([type, value]);
  });
  const target = g.boat.x + (g.boat.x > 640 ? -offset : offset);
  let reached = false, cast = 0, peak = 0;
  for (let i = 0; i < 90 * 120 && g.phase === 'sail'; i++) {
    const boat = g.next === g.boat;
    const dx = (boat ? target : g.next?.x ?? g.x) - g.x - .12 * g.vx;
    const move = Math.max(-1, Math.min(1, dx / 20));
    const throwing = boat && g.ahead < 1.25 && cast < holdTicks;
    if (throwing) cast++;
    const jump = throwing || (g.next?.kind === 'squall' && g.ahead < 1) || g.distance > g.length - 1;
    g.step(dt, {move, jump});
    reached ||= g.inReach;
    assert.ok(g.line >= 0 && g.line <= 1);
    peak = Math.max(peak, g.line);
  }
  assert.equal(g.phase, 'knock');
  assert.equal(g.rescued, expected);
  assert.equal(g.boat.result, expected ? 'pass' : 'miss');
  assert.equal(g.rescueTime >= 0, expected);
  assert.equal(g.inReach, false);
  assert.equal(g.line, expected ? 1 : 0);
  const outcome = [expected ? 'renRescue' : 'renMiss', 0];
  assert.deepEqual(events, [outcome, ['renBell', 0]]);

  const press = (jump, ticks = 1) => {
    for (let i = 0; i < ticks; i++) g.step(dt, {move: 0, jump});
  };
  press(true, 360);
  assert.equal(g.knocks, 0);
  assert.equal(g.knockTime, -1);
  press(false);
  press(true, rapid ? 1 : 360);
  assert.equal(g.knocks, 1);
  assert.ok(!g.answered && !g.done && g.phase === 'knock');
  press(false);
  press(true);
  assert.ok(g.answered && !g.done && g.phase === 'answer');
  assert.equal(g.knocks, 2);
  assert.equal(g.knockTime, 0);
  press(false, 239);
  assert.ok(!g.done);
  press(false);
  assert.ok(g.done && g.answered);
  const end = g.time;
  press(true);
  assert.equal(g.time, end);
  assert.equal(g.rescued, expected);
  assert.deepEqual(events, [outcome, ['renBell', 0], ['renKnock', 1], ['renKnock', 2]]);
  return {reached, peak};
}

assert.deepEqual(crossing(false, 0, 54, true, true), {reached: true, peak: 1});
assert.deepEqual(crossing(false, 0, 0, false), {reached: true, peak: 0});
const brief = crossing(false, 0, 53, false);
assert.ok(brief.reached && brief.peak > 0 && brief.peak < 1);

// An identical off-centre approach needs the signal to get the line across.
const normal = new KazeRen().boat.r, wide = new KazeRen({signal: true}).boat.r;
assert.ok(wide > normal);
const offset = (normal + wide) / 2;
assert.deepEqual(crossing(false, offset, Infinity, false), {reached: false, peak: 0});
assert.equal(crossing(true, offset, Infinity, true).reached, true);
console.log('Ren line reach, rescue, missed boat, Bellwater signal and two fresh knocks passed.');
