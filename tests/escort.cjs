'use strict';

const assert=require('node:assert/strict');
const {inputs}=require('./tides.cjs');
require('../src/escort.js');
const {KazeGame,KazeEscort}=globalThis;
const rescued={rescued:true};

for(const stage of [4,6]){
  const g=new KazeGame(stage);
  KazeEscort.prepare(g,rescued);
  assert.equal(g.escort,undefined);
}
const untouched=new KazeGame(5);
const crew=new KazeGame(5);
const original=structuredClone(crew.level);
const index=original.vents.findIndex(v=>v.h>150);
assert.ok(index>0);
for(const world of [undefined,{}, {rescued:'yes'}, {signal:true,answered:true,rescued:false}]){
  KazeEscort.prepare(untouched,world);
  assert.equal(untouched.escort,undefined);
  assert.deepEqual(untouched.level,original);
}
KazeEscort.prepare(crew,rescued);
KazeEscort.prepare(crew,rescued);
const [jet]=original.vents.splice(index,1);
assert.deepEqual(crew.escort,jet);
assert.deepEqual(crew.level,original);
// Put the courier on the grate at full pressure, then compare the next tick.
for(const g of [untouched,crew]){
  g.time=1-jet.phase;
  g.player.x=jet.x;
  g.player.y=jet.y;
  g.step(1/120,{});
}
assert.ok(untouched.dead);
assert.ok(!crew.dead);
crew.respawn();
assert.equal(crew.level.vents.length,original.vents.length);
assert.deepEqual(crew.escort,jet);
// Keep both ordinary routes playable with the original timing, including
// the subsequent vent waits and all 63 motes.
for(const high of [true,false]){
  const g=new KazeGame(5);
  KazeEscort.prepare(g,rescued);
  for(const command of inputs(5,high))g.step(1/120,command);
  assert.ok(g.done && !g.deaths);
  assert.equal(g.motes,g.level.motes);
  assert.equal(g.seals,high?3:0);
}
// The inactive and offscreen branches do no drawing or canvas allocation.
KazeEscort.draw(null,untouched,jet.x);
KazeEscort.draw(null,crew,0);
KazeEscort.draw(null,crew,jet.x+320);
console.log('Furnace Peak rescue closes only the first tall vent. Active collision, retries and both routes passed.');
