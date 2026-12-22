'use strict';
const assert = require('node:assert/strict');
const mountain = require('./route.cjs'), coast = require('./tides.cjs'), wind = require('./wind.cjs');
const guardian = require('./dragon.cjs');
require('../src/dojo.js');
require('../src/routefx.js');
require('../src/paths.js');
require('../src/journeys.js');
const dt = 1/120;

// The old habitual route. No authored coordinates, no enemy knowledge.
// Run the same grid on the original ten courses to reproduce the baseline.
function habit(stage, lead, threshold) {
  const g = new KazeGame(stage), l = g.level;
  let held = 0, dash = false, event;
  g.onEvent = k => {
    if (['jump','dash','land','spring','reed','missReed','death','crystal'].includes(k)) event = k;
  };
  for (let i = 0; i < 12500 && !g.dead && !g.done; i++) {
    const p = g.player, s = g.standing;
    let tap = false;
    if (s) {
      const lip = s.x + s.w;
      const spike = l.spikes.some(v =>
        v.y === s.y && v.x >= p.x - 5 && v.x + v.w / 2 - p.x < 146);
      if (lip - p.x < lead || spike) {
        tap = true;
        const next = l.platforms.filter(d => d.x >= lip).sort((a,b) => a.x-b.x)[0];
        const lower = l.platforms.some(q => q.x < lip && q.x + q.w > lip && q.y > s.y);
        dash = !spike && next?.x - lip > 300 && !lower;
      }
    } else if (p.canDash && p.vy >= threshold && !p.dashing && dash) tap = true;
    if (tap) held = 23;
    g.step(dt, {move:1, jump:held-- > 0});
    if (event === 'spring') dash = l.reeds?.some(r =>
      r.fromSpring && r.x > p.x && r.x - p.x < 380);
  }
  return g.done;
}
for (const stage of [7,8,9]) {
  let wins = 0;
  for (let lead = 24; lead <= 72; lead += 6)
    for (let vy = -120; vy <= 120; vy += 40) wins += +habit(stage, lead, vy);
  console.log('Habit',stage+1,wins,'of 63');
  assert.equal(wins,0);
}

// Preserve the exact movement from a successful run. Omit the one new
// response being tested. No simulation state or clock edits.
for (let stage = 1; stage < 10; stage++) {
  const frames = (stage < 3 ? mountain : stage === 3 ? guardian : stage < 7 ? coast : wind)
    .inputs(stage === 3 ? false : stage);
  const reckless = new KazeGame(stage);
  for (const frame of frames) {
    const cmd = {...frame};
    if (stage === 1 && reckless.player.x >= 1565 && reckless.player.x < 1710) cmd.jump = false;
    else if (stage === 3) cmd.move = 1;
    else cmd.attack = false;
    reckless.step(dt,cmd);
    if (reckless.dead) break;
  }
  assert.ok(reckless.dead && !reckless.done,'No challenge in '+(stage+1));
  if (stage === 3) assert.ok(reckless.boss.thunder && reckless.seals===2);
  if (reckless.kites.length) {
    const k = reckless.blade.target;
    assert.ok(k.live && reckless.time - k.awake >= .85 && Math.abs(k.x - reckless.player.x) < 22);
    for(let i=0;i<29;i++)reckless.step(dt,{});
    assert.ok(!reckless.dead && !k.live && reckless.player.x === reckless.checkpoint.x);
    const low = stage === 2 ? mountain.inputs(stage,mountain.lowRoad(stage)) :
      (stage<7 ? coast : wind).inputs(stage,false);
    for (const route of ['neutral','beacon','gale']) for (const commands of [frames,low]) {
      for (let rank = 0; rank <= 3; rank++) {
        const events = [];
        const g = new KazeGame(stage, type => events.push(type), {route,strength:2});
        g.training = rank;
        for(const f of commands)g.step(dt,f);
        assert.ok(g.done && !g.deaths && g.seals === (commands===frames?3:0));
        if(commands===frames)assert.equal(g.motes,g.level.motes);
        assert.equal(events.filter(e=>e==='cutThread').length,g.kites.length);
        if(rank===3 && stage===6 && commands===frames)assert.ok(events.includes('splitter') && events.includes('twin'));
      }
    }
    for(let i=0;i<reckless.kites.length;i++){
      // Ignore only this kite. Test the actual checkpoint reached on
      // the way in, including lanterns very close to the strike line.
      const g = new KazeGame(stage), target = g.kites[i];
      for(const f of frames){
        g.step(dt,g.blade.target===target ? {...f,attack:false} : f);
        if(g.dead)break;
      }
      assert.ok(g.dead && target.live && g.blade.target===target);
      for(let n=0;n<29;n++)g.step(dt,{});
      assert.ok(!g.dead && !target.live);
      if(target.x-g.player.x<360){
        for(let n=0;n<180&&!g.dead;n++)g.step(dt,{move:1});
        assert.ok(g.dead && target.live && g.player.x < target.x,'Ran through a charging thread');
      }
    }
  }
  console.log('Chapter',stage+1,'miss at',Math.round(reckless.time*10)/10+'s');
}

// A single press on the grounded guard diamond and braking without
// training are both valid ways through the first Bellwater sentry.
for(const guard of [true,false]){
  const g = new KazeGame(4);
  g.training=guard?3:0;
  const k=g.kites[0];
  for(const f of coast.inputs(4)){
    g.step(dt,{...f,attack:false});
    if (guard?g.blade.guard:g.player.x>k.x-90) break;
  }
  assert.ok(g.player.grounded);
  if(guard)g.step(dt,{attack:true});
  else for(let i=0;i<360 && k.hp;i++)g.step(dt,{});
  assert.ok(!g.dead && !k.hp && g.blade.focus===Number(guard));
}

// Legacy partial counts are a floor, never guessed locations. A slower
// new course can set its first time without touching the old campaign.
const J=KazeJourneys;
const old={time:12,seals:2,motes:22,streak:18};
let p=J.load({bests:[old,old,null,null],unlocked:2,wind:[old]});
for (const mask of [2,2,1,4]) {
  const run={time:52,motes:12,seals:1,sealMask:mask,course:2};
  p=J.load(J.finishWind(J.finish(p,1,run),0,run));
  for (const r of [p.bests[1],p.wind[0]]) {
    assert.equal(r.seals,mask===4?3:2);
    assert.equal(r.time,52);
    assert.equal(r.legacyTime,12);
    assert.equal(r.motes,22);
  }
}
assert.deepEqual(p.bests[0],old);
assert.equal(J.reset(p).wind[0].sealMask,7);
assert.equal(J.load({...p,wind:[{...old,sealMask:7}]}).wind[0].sealMask,undefined);
console.log('Sentry warnings, techniques, waits, distinct seals and old times passed.');
