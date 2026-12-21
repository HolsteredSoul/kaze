'use strict';

// Use the same save operations as a clear, a chapter replay and New Journey.
const assert = require('node:assert/strict');
require('../src/paths.js');
require('../src/journeys.js');
const {KazePaths:P, KazeJourneys:J} = globalThis;
const decisions = ['beacon','gale'];
const none = {sash:'neutral',aid:'neutral',harbor:'neutral',flock:false,
  rescue:false,gate:false,helped:false,signal:false,answered:false,rescued:false};
const neutral = 'neutral';
const save = state => {
  const copy = JSON.parse(JSON.stringify(state));
  Object.freeze(copy.marks);
  Object.freeze(copy.choices);
  return Object.freeze(copy);
};
function journey({sash,aid,harbor,helped,signal,answered,rescued,feats=0}){
  let s = P.normalize(null);
  for(let i=0;i<7;i++){
    const hit = !!(feats & (1<<i));
    s = P.finish(save(s),i,{bestStreak:hit?15:0, path:{route:P.effects(s,i).route,count:+hit},
      world:{helped,signal}});
    if(i===4)s = P.ren(save(s),{answered,rescued});
    if(i===0||i===2||i===4)s = P.choose(save(s),i,[sash,aid,harbor][i/2]);
  }
  return save(s);
}

if(require.main===module){
  const names = new Set(), stories = new Set();
  let runs = 0;
  for (const sash of decisions) for (const aid of decisions) for (const harbor of decisions) {
    for(const helped of [true,false])for(const signal of [true,false]){
      for(const [answered,rescued] of [[false,false],[true,false],[true,true]]){
        for(const feats of [0,1,2,4,8,16,32,64,127]){
          const s = journey({sash,aid,harbor,helped,signal,answered,rescued,feats});
          const seen = new Set();
          for(let i=0;i<=7;i++){
            const memory = P.memory(s,i);
            assert.deepEqual(memory,{sash:i>0?sash:neutral,aid:i>2?aid:neutral,harbor:i>4?harbor:neutral,
              flock:i>0&&!!(feats&1), rescue:seen.has('beacon'),gate:seen.has('gale'),
              helped:i>3&&helped, signal:i>4&&signal, answered:i>4&&answered, rescued:i>4&&rescued});
            if(i>0 && (feats&(1<<i)))seen.add(i<=2?sash:i<=4?aid:harbor);
          }
          const o = P.outcome(s);
          assert.deepEqual(o.memory,P.memory(s,7));
          names.add(o.title);
          if(!feats)stories.add(o.summary);
          assert.ok(o.summary.length < 220);
          if(!helped)assert.doesNotMatch(o.summary,/families|dragon/i);
          if(helped)assert.match(o.summary,aid==='gale'?/dragon/i:/families/i);
          // A late IV success changes later memories without changing the
          // choices, Ren's once-only voyage, or the opening of IV itself.
          const retry = P.finish(s,3,{world:{helped:true}});
          assert.deepEqual(P.memory(s,3),P.memory(retry,3));
          assert.deepEqual(P.outcome(retry).memory,{...o.memory,helped:true});
          assert.equal(P.outcome(retry).title,o.title);
          assert.equal(P.outcome(retry).summary===o.summary,helped);
          const bells = P.finish(s,4,{world:{signal:true}});
          assert.deepEqual(P.memory(s,4),P.memory(bells,4));
          assert.deepEqual(P.outcome(bells).memory,{...o.memory,signal:true});
          assert.deepEqual(P.ren(bells,{answered:true,rescued:true}),bells);
          runs++;
        }
      }
    }
  }
  assert.equal(names.size,8);
  assert.equal(stories.size,16);
  const late = P.finish(null,3,{world:{helped:true}});
  assert.deepEqual(P.memory(late,4),{...none,helped:true});
  const dragon = P.choose(P.finish(late,2),2,'gale');
  assert.deepEqual(P.memory(dragon,4),{...none,aid:'gale'});
  assert.equal(P.outcome(dragon).title,P.outcome(null).title,'Do not invent a harbor plan from an earlier choice');
  const coast = P.choose(P.ren(P.finish(null,4),{answered:true,rescued:true}),4,'beacon');
  assert.deepEqual(P.memory(coast,5),{...none,harbor:'beacon',answered:true,rescued:true});
  for(const i of [-1,2.2,8,'7',null,undefined,Infinity])assert.deepEqual(P.memory(coast,i),none);
  const old = J.load({bests:Array.from({length:7},()=>({time:63,motes:51,seals:2}))});
  assert.deepEqual(P.outcome(old.paths).memory,none);
  const prefs = J.load({...old,paths:coast});
  assert.deepEqual(P.memory(J.reset(prefs).paths,7),none);
  const forged = P.memory({...P.normalize(null),wake:127,helped:true,rescued:true,memory:{gate:true}},7);
  assert.deepEqual(forged,none);
  console.log(runs+' journey variants, 16 letters, replay order, both shortcuts, legacy saves and resets passed.');
}
module.exports = {journey};
