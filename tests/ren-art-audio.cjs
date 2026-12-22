'use strict';

// Recreate the crossing and voyage event streams and render the Web Audio
// graph in offline Chrome. No game package, audio device or server required.
const path = require('node:path');
const {chromium} = require('playwright');
const {control} = require('./ren.cjs');
const {inputs} = require('./crossing.cjs');

function voyage(rescue) {
  const cues = [];
  const g = new KazeRen({aid: 'gale'}, (type, x, y, v) => cues.push([g.time, type, v]));
  while (!g.done && g.time < 80) {
    // In the second run, collide twice, recover, wait at the rail, then
    // answer in less than the usual debounce interval.
    const tick = Math.round(g.phaseTime * 120);
    const cmd = rescue ? control(g) : g.phase === 'sail' ? (g.deaths < 2 ? {} : control(g, false))
      : {jump: g.phase === 'knock' && (tick === 480 || tick === 486)};
    g.step(1 / 120, cmd);
  }
  if (!g.done || g.rescued !== rescue || g.deaths !== (rescue ? 0 : 2)) throw Error('Voyage replay');
  return {name: rescue ? 'rescue' : 'drift', cues, seconds: g.time};
}

function crossing(stage, world) {
  const cues = [[0, 'start']];
  const g = new KazeGame(stage, (type, x, y, v) => cues.push([g.time, type, v]),
    {route: world.aid, strength: 2, world});
  for (const cmd of inputs(stage, world)) {
    g.step(1 / 120, cmd);
    if (g.time > g.crossing.at + 1 && (stage === 3 ? g.crossing.helped : g.crossing.signal)) break;
  }
  if (!cues.some(c => c[1] === (stage === 3 ? 'allies' : 'signal'))) throw Error('Missing crossing');
  return {name: g.crossing.route, stage, cues, seconds: g.time};
}

async function render({name, stage, cues, seconds}) {
  const check = (ok, what) => { if (!ok) throw Error(name + ' ' + what); };
  const rate = 24000, ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  const Native = window.AudioContext;
  window.AudioContext = class { constructor() { return ctx; } };
  const a = new KazeAudio();
  a._init();
  window.AudioContext = Native;
  a.master.gain.value = 1;
  a.stage(stage || 4);
  const previous = a.score;
  if (!stage) {
    a.ren(true);
    a.pause(true);
    a.sfx('renKnock', 1);
    a.mute(true);
    a.pause(false);
    a.sfx('renKnock', 2);
    check(!a.voices.size, 'muted or paused rail');
    a.mute(false);
  }

  // Mirror the scheduler in tests/music.cjs. No ended callbacks can fire
  // until we finish queuing the audio and call startRendering.
  let now = 0, tick = 0, i = 0, peakVoices = 0;
  Object.defineProperty(ctx, 'currentTime', {get: () => now});
  const voice = a._voice.bind(a), knocks = [];
  a._voice = (src, start, length, ...rest) => {
    const count = a.voices.size;
    voice(src, start, length, ...rest);
    check(a.voices.size > count, 'dropped voice at ' + now);
    peakVoices = Math.max(peakVoices, count + 1);
    const v = [...a.voices].at(-1);
    v.until = start + length + .02;
    const stop = src.stop.bind(src);
    src.stop = t => { v.until = t + .02; stop(t); };
    if (src.buffer === a.sounds.rail) knocks.push(start);
  };
  while (now < seconds) {
    const cue = cues[i];
    now = cue ? Math.min(tick, cue[0]) : tick;
    for (const v of a.voices) if (v.until <= now) a.voices.delete(v);
    if (cue && cue[0] === now) {
      a.sfx(cue[1], cue[2]);
      i++;
    } else {
      a._tick();
      tick += .065;
    }
  }
  if (!stage) {
    check(a.score !== previous && a.inTow === (name === 'rescue') && a.finished, 'voyage state');
    check(knocks.length === 2, 'expected two knocks');
    const contacts = cues.filter(c => c[1] === 'renKnock');
    check(Math.abs(knocks[0] - contacts[0][0]) < .01, 'first contact');
    const interval = Math.max(.045, contacts[1][0] - contacts[0][0]);
    check(Math.abs(knocks[1] - knocks[0] - interval) < .0001, 'answer rhythm');
    a.ren(false);
    check(a.score === previous && !a.inTow && a.finished, 'exit');
  }
  const audio = await ctx.startRendering();
  let peak = 0;
  for (let ch = 0; ch < 2; ch++) {
    const data = audio.getChannelData(ch);
    let energy = 0;
    for (const x of data) { energy += x * x; peak = Math.max(peak, Math.abs(x)); }
    check(energy / data.length > .00003, 'silent or invalid channel');
    const impacts = knocks.map(start => data.slice(Math.round(start * rate), Math.round((start + .024) * rate)));
    if (impacts.length) {
      for (const hit of impacts) check(Math.max(...hit.map(Math.abs)) > .18, 'masked knock');
      const [one, two] = impacts;
      const dot = (x, y) => x.reduce((sum, v, k) => sum + v * y[k], 0);
      check(dot(one, two) < .8 * Math.sqrt(dot(one, one) * dot(two, two)), 'indistinguishable knocks');
    }
  }
  check(peak < 1, 'clipping');
  return {name, peakVoices, peakDbFS: +(20 * Math.log10(peak)).toFixed(2), knocks: knocks.length};
}

async function main() {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    const page = await browser.newPage();
    await page.context().setOffline(true);
    await page.addScriptTag({path: path.join(__dirname, '..', 'src', 'audio.js')});
    await page.evaluate(() => {
      const a = new KazeAudio();
      a.mute(true);
      a.unlock();
      a.stage(4);
      a.ren(true);
      a.sfx('renRescue');
      a.sfx('renBell');
      a.pause(true);
      a.sfx('renKnock', 1);
      if (a.ctx || !a.inTow || !a.finished) throw Error('Silent transition');
      a.ren(false);
      a.stage(5);
      if (a.ctx || a.inTow || a.finished) throw Error('Chapter reset');
    });
    const batched = {name: 'same frame', seconds: 3.1,
      cues: [[.3, 'renBell'], [1, 'renKnock', 1], [1, 'renKnock', 2]]};
    const routes = [voyage(true), voyage(false), batched, crossing(4, {})];
    for (const aid of ['beacon', 'gale']) {
      for (const sash of ['beacon', 'gale']) routes.push(crossing(3, {sash, aid}));
      routes.push(crossing(4, {aid, helped: true}));
    }
    const results = [];
    for (const route of routes) results.push(await page.evaluate(render, route));
    console.table(results);
  } finally {
    await browser.close();
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
