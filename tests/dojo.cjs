'use strict';

const assert = require('node:assert/strict');
require('../src/dojo.js');
const {KazeDojo} = globalThis;
const dt = 1 / 120;

// The browser replays these ordinary inputs. Wait for the cues instead of
// tapping on a loop. Allow for the same press to last several video frames.
function inputs(index, slow = false) {
  const g = new KazeDojo(index), frames = [];
  let jumpUntil = 0, last = 0;
  for (let n = 0; n < 7200 && !g.done; n++) {
    const {time:t, player:p, rival:r, gap, focus} = g;
    const threat = r.state === 'windup';
    const opening = r.open && (index < 3 || r.state === 'stun' || r.state === 'recover');
    const close = (threat || opening) && gap > 136 && r.move !== 'lunge';
    const charge = focus === 2;
    if (p.ground && ((threat && r.move === 'sweep' && r.left < .29) ||
        (charge && opening && gap <= 220 && t - last > .54))) jumpUntil = t + .41;
    if ((r.parry && r.left < (slow ? .04 : .12)) ||
        (opening && gap <= 155 && t - last > (slow ? .86 : .55) && !charge && p.ground) ||
        (opening && charge && gap <= 220 && !p.ground && p.y < 459 && t - last > .5) ||
        (g.twin && t - last > (slow ? .50 : .34) && gap <= 180)) last = t;
    const input = {move:close ? Math.sign(r.x - p.x) : 0, jump:t < jumpUntil,
      attack:last > 0 && t - last < .085, dash:false};
    frames.push(input);
    g.step(dt, input);
  }
  assert.ok(g.done && g.won, 'Dojo route ' + index + ' failed');
  return frames;
}

function replay(index, slow) {
  const frames = inputs(index, slow), events = [];
  const g = new KazeDojo(index, (type, x, y, value) => {
    assert.ok(Number.isFinite(x) && Number.isFinite(y));
    events.push({type, value});
  });
  for (const input of frames) {
    assert.ok(!g.done);
    g.step(dt, input);
    assert.ok(g.focus >= 0 && g.focus <= 2);
    for (const f of [g.player, g.rival]) {
      assert.ok(f.x >= 215 && f.x <= 1065 && f.y <= 500 && f.y >= 315);
      assert.ok(f.hp >= 0 && f.hp <= f.maxHp);
    }
  }
  assert.ok(g.won && g.done && g.time - g.end >= .55 - 1e-8);
  assert.equal(g.hitsTaken, 0);
  assert.equal(g.player.hp, g.player.maxHp);
  const count = type => events.filter(e => e.type === type).length;
  assert.deepEqual([count('guard'), count('twin'), count('split')], [g.guards, g.twins, g.splits]);
  if (index < 3) {
    assert.equal(g.rival.hp, g.rival.maxHp);
    assert.equal([g.twins, g.guards, g.splits][index], 1);
    if (index === 2) assert.equal(g.twins, 2);
  } else {
    assert.equal(g.rival.hp, 0);
    assert.ok(g.guards && g.twins && g.splits);
    assert.ok(events.some(e => e.type === 'strike' && e.value === 'sweep'));
  }
  const end = g.time;
  g.step(dt, {attack:true, move:1});
  assert.equal(g.time, end);
  if (!slow) console.log('Dojo', index, end.toFixed(2) + 's', g.twins, 'twins', g.guards, 'guards', g.splits, 'splits');
}

function advance(g, ticks, input = {}) {
  for (let n = 0; n < ticks; n++) g.step(dt, input);
}

function until(g, ready, input = {}) {
  for (let n = 0; n < 720 && !g.done && !ready(); n++) g.step(dt, input);
  assert.ok(ready(), 'Dojo ' + g.index + ' stalled at ' + g.time + ' in ' + g.rival.state);
}

function timing() {
  const rules = KazeDojo.combat;
  assert.ok(rules.twin(.22) && rules.twin(.55) && rules.parry(.22) && rules.parry(0));
  assert.ok(!rules.twin(.21) && !rules.twin(.56) && !rules.parry(.23) && !rules.parry(-dt));
  for (const delay of [26, 27, 66, 67]) {
    const g = new KazeDojo(0);
    g.step(dt, {attack:true});
    advance(g, delay - 1);
    g.step(dt, {attack:true});
    assert.equal(g.won, delay >= 27 && delay <= 66);
    if (delay === 26) assert.match(g.hint, /soon/i);
  }
  const held = new KazeDojo(0);
  advance(held, 90, {attack:true});
  assert.match(held.hint, /release/i);
  assert.equal(held.twins, 0);
  held.step(dt);
  held.step(dt, {attack:true});
  advance(held, 68);
  assert.match(held.hint, /late/i);
  // The oldest and newest frames inside the guard window both work.
  for (const delay of [0, 25, 26]) {
    const g = new KazeDojo(1);
    until(g, () => g.rival.parry);
    advance(g, delay);
    assert.equal(g.rival.parry, delay < 26);
    g.step(dt, {attack:true});
    advance(g, 30);
    assert.equal(g.won, delay < 26);
  }
  const g = new KazeDojo(1);
  until(g, () => g.rival.state === 'windup');
  g.step(dt, {attack:true});
  assert.match(g.hint, /early/i);
  until(g, () => g.rival.state === 'strike', {attack:true});
  assert.match(g.hint, /release/i);
  assert.equal(g.hitsTaken, 0);
  until(g, () => g.rival.parry);
  g.step(dt, {attack:true});
  advance(g, 36);
  assert.ok(g.won && g.guards === 1);
}

function movement() {
  for (const button of ['jump', 'dash']) {
    const g = new KazeDojo(3), p = g.player;
    advance(g, 28, {jump:true});
    g.step(dt);
    const {x, y} = p;
    advance(g, 18, {[button]:true});
    assert.ok(Math.abs(p.x - x - 192) < 1e-7);
    assert.equal(p.y, y);
    assert.ok(!p.canDash && !p.dashing);
    g.step(dt);
    g.step(dt, {jump:true});
    assert.ok(p.vy > 0 && !p.dashing);
    until(g, () => p.ground);
    assert.ok(p.canDash);
  }
  const g = new KazeDojo(4), {player:p, rival:r} = g;
  until(g, () => r.state === 'windup');
  assert.equal(r.move, 'lunge');
  const target = r.target;
  until(g, () => r.state === 'strike', {move:-1});
  assert.ok(Math.abs(r.x - target) < 1e-7);
  assert.equal(p.x, 215);
  assert.equal(g.hitsTaken, 0);
  until(g, () => r.state === 'recover');
  assert.ok(r.open);
  const cross = new KazeDojo(0);
  advance(cross, 35, {jump:true, move:1});
  cross.step(dt, {move:1});
  cross.step(dt, {jump:true, move:1});
  advance(cross, 170, {move:1});
  assert.ok(cross.player.x === 1065 && cross.player.face === -1 && cross.rival.face === 1);
}

function openings() {
  // A late guard should still give Kaze a clean follow-up immediately.
  const guard = new KazeDojo(3);
  until(guard, () => guard.rival.parry);
  advance(guard, 23);
  guard.step(dt, {attack:true});
  until(guard, () => guard.guards);
  assert.match(guard.hint, /Opening/);
  advance(guard, 10);
  guard.step(dt, {attack:true});
  assert.equal(guard.rival.hp, guard.rival.maxHp - 1);
  const distant = new KazeDojo(5);
  for (const input of inputs(5)) {
    distant.step(dt, input);
    if (distant.focus === 2) break;
  }
  until(distant, () => distant.gap >= 362, {move:-1});
  until(distant, () => distant.rival.state === 'windup');
  assert.equal(distant.rival.move, 'lunge');
  assert.ok(distant.gap > 230);
  assert.doesNotMatch(distant.hint, /interrupt|Splitter/);
  // Kaze can take the initiative before the first tell.
  const g = new KazeDojo(3);
  until(g, () => g.gap <= 154, {move:1});
  g.step(dt, {attack:true});
  assert.equal(g.rival.state, 'stun');
  assert.equal(g.rival.hp, g.rival.maxHp - 1);
  const fox = new KazeDojo(5), r = fox.rival;
  until(fox, () => r.state === 'windup');
  assert.ok(r.move === 'sweep' && r.duration > .6 && !r.open);
  until(fox, () => r.left < .26, {move:1});
  // No ground parry against a sweep. Jump it and convert a late opening.
  while (r.state === 'windup') {
    assert.ok(!r.parry);
    fox.step(dt, {jump:true});
  }
  until(fox, () => r.state === 'recover' && r.left < .08);
  assert.ok(r.open && !fox.hitsTaken);
  fox.step(dt, {attack:true});
  advance(fox, 59);
  fox.step(dt, {attack:true});
  assert.ok(fox.twins === 1 && fox.focus === 1);
  // An uncharged blade bounces, a charged airborne one interrupts.
  for (const charged of [false, true]) {
    const d = new KazeDojo(3);
    for (const input of inputs(3)) {
      d.step(dt, input);
      if (d.focus === 2 && d.rival.state === 'windup' && d.gap <= 152) break;
    }
    assert.ok(d.focus === 2 && d.rival.state === 'windup');
    d.step(dt, {jump:charged, attack:true});
    if (charged) {
      assert.ok(d.focus === 0 && d.splits === 1 && d.rival.state === 'stun');
      advance(d, 74);
      assert.equal(d.hitsTaken, 0);
    } else {
      assert.equal(d.rival.block, d.time);
      assert.ok(d.focus === 2 && d.rival.state === 'windup');
      until(d, () => d.hitsTaken === 1);
      const x = d.player.x;
      advance(d, 18, {attack:true, move:1});
      assert.ok(d.player.invuln > 0 && d.player.x < x && d.player.hp === 4);
    }
  }
  const lesson = new KazeDojo(2);
  lesson.step(dt, {attack:true, jump:true});
  assert.ok(lesson.player.blade === 'cut' && !lesson.splits);
  advance(lesson, 100);
  for (const frame of inputs(2)) {
    lesson.step(dt, frame);
    if (lesson.focus === 2) break;
  }
  advance(lesson, 84, {move:-1});
  assert.ok(lesson.focus === 2 && lesson.gap > 230);
  lesson.step(dt, {jump:true, attack:true});
  assert.ok(!lesson.won && !lesson.splits && lesson.focus === 0);
  assert.match(lesson.hint, /missed/i);
}

function defeats() {
  for (let index = 0; index < 6; index++) {
    const patterns = index < 3 ? [0, 2, 18] : [0, 2, 18, 27, 36, 48, 66];
    for (const period of patterns) {
      const g = new KazeDojo(index);
      for (let tick = 0; tick < 3600 && !g.done; tick++)
        g.step(dt, {attack:!period || tick % period === 0});
      assert.ok(!g.won);
      if (index < 3) {
        assert.ok(!g.done && !g.hitsTaken);
      } else {
        assert.ok(g.done && g.hitsTaken > 0 && g.player.hp === 0);
        if (!period) assert.equal(g.hitsTaken, index === 4 ? 4 : 5);
      }
    }
  }
}

if (require.main === module) {
  for (let index = 0; index < 6; index++) {
    replay(index, false);
    replay(index, true);
  }
  timing();
  movement();
  openings();
  defeats();
  console.log('Timing edges, retries, air dash, spacing, openings, interruptions and losses passed.');
}

module.exports = {inputs};
