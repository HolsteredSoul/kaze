'use strict';

// Optional local Chrome check. Decode the real audio graph offline without
// requiring an output device, a web server, or a wall-clock timing threshold.
const path = require('node:path');
const {chromium} = require('playwright');
const {inputs} = require('./tides.cjs');
const wind = require('./wind.cjs');
const dojo = require('./dojo.cjs');
const blade = require('./blade.cjs');
require('../src/routefx.js');
require('../src/story.js');

// Exercise real overlaps, including the last ring and nova on the same tick.
function route(stage, discipline) {
  const events = [[0,'start']];
  const game = new KazeGame(stage, (kind, x, y, value) => {
    const now = game.time;
    if (kind === 'goal' && stage === 6) {
      const end = now + KazeStory.duration(7);
      events.push([now,'story',7], [end,'stage',6], [end,'win']);
    } else events.push([now,kind,value]);
  }, {route:discipline,strength:3});
  for (const frame of (stage>=7 ? wind.inputs(stage) : inputs(stage))) game.step(1/120, frame);
  if (!game.done || game.deaths) throw Error('Incomplete audio route ' + stage + '/' + discipline);
  return events;
}

function spar(index, lose = false) {
  const cues = [];
  const d = new KazeDojo(index, (type, x, y, value) => cues.push([d.time, type, value]));
  for (const input of (lose ? Array(3600).fill({}) : dojo.inputs(index))) d.step(1/120, input);
  if (!d.done || d.won === lose) throw Error('Unexpected bout outcome');
  cues.push([d.time, d.won ? 'goal' : 'defeat']);
  return [index, lose ? 'defeat' : 'victory', cues, 'dojo'];
}

async function check(routes) {
  const ensure = (ok, message) => { if (!ok) throw Error(message); };
  const results = [];
  const rate = 24000, Native = window.AudioContext;
  const silent = new KazeAudio();
  silent.mute(true);
  silent.unlock();
  silent.story(5);
  silent.pause(true);
  silent.stage(6);
  silent.sfx('ring', 3);
  silent.sfx('nova');
  ensure(!silent.ctx && silent.nova && silent.rings === 3, 'Muted chapter transition');
  silent.story(7);
  ensure(silent.storyPage === 7 && !silent.nova && silent.rings === 0, 'Story reset');

  async function mix(kind, index, seconds, cues = [], route = 'neutral') {
    const label = kind + ' ' + index + ' ' + route;
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
    window.AudioContext = class { constructor() { return ctx; } };
    const a = new KazeAudio();
    a._init();
    window.AudioContext = Native;
    a.master.gain.value = 1;
    let now = 0, tick = 0, i = 0, peakVoices = 0, summit = false;
    const films = [];
    const create = ctx.createBufferSource.bind(ctx);
    ctx.createBufferSource = () => {
      const source = create(), start = source.start.bind(source);
      source.start = (...args) => {
        if (a.storyPage === 0 || a.storyPage === 7) {
          ensure(!a.bus.gain.value, label + ' live wind over the film ambience');
          ensure(source.buffer.numberOfChannels === 2 && Math.abs(source.buffer.duration - 44) < .1,
            label + ' extra sample or voice over the score');
          films.push(a.storyPage);
        }
        start(...args);
      };
      return source;
    };
    const knocks = [], voices = a.voices;
    // Reproduce scheduling deadlines before OfflineAudioContext renders.
    // No ended events can fire until the entire score has been queued.
    Object.defineProperty(ctx, 'currentTime', {get: () => now});
    const voice = a._voice.bind(a);
    a._voice = (source, start, length, ...args) => {
      ensure(a.storyPage !== 0 && a.storyPage !== 7, label + ' live orchestra playing over a film');
      const before = voices.size;
      voice(source, start, length, ...args);
      ensure(before < voices.size, label + ' dropped voice at ' + now);
      peakVoices = Math.max(peakVoices, voices.size);
      const v = [...voices].at(-1);
      v.until = start + length + .02;
      const stop = source.stop.bind(source);
      source.stop = t => { v.until = t + .02; stop(t); };
      if (source.buffer === a.sounds.wood && a.storyPage >= 0) knocks.push(v);
    };
    a[kind](index);
    if (kind === 'story' && index < 8) await KazeStory.sync(ctx,a.master,index,0,{route});
    while (now < seconds) {
      const event = cues[i];
      now = event ? Math.min(tick, event[0]) : tick;
      for (const v of voices) if (v.until <= now) voices.delete(v);
      if (event && event[0] === now) {
        if (event[1] === 'story') {
          summit = a.nova && a.rings === 3;
          a.story(event[2]);
          await KazeStory.sync(ctx,a.master,event[2],0,{route});
        } else if (event[1] === 'stage') {
          KazeStory.stop();
          a.stage(event[2]);
        }
        else {
          const before = voices.size;
          if (kind === 'dojo') a.sparring(event[1], event[2]);
          else a.sfx(event[1], event[2]);
          if (['release', 'ember', 'ring', 'reed', 'song', 'guard', 'ready', 'timing', 'twin',
              'split', 'focus', 'parry', 'splitter', 'hurt', 'defeat'].includes(event[1]))
            ensure(voices.size > before, label + ' silent ' + event[1]);
        }
        i++;
      } else {
        a._tick();
        tick += .065;
      }
    }
    if (kind === 'story') {
      const hits = {5:[.7,1.05], 8:[1.75,2.25,3.5], 11:[14.75,15.25,15.75]}[index] || [];
      ensure(knocks.length === hits.length, label + ' knock count');
      ensure(knocks.every((v,i)=>v.at===hits[i]), label + ' signal timing');
      ensure(films.length === (index === 0 || index === 7 ? 1 : 0), label + ' missing or doubled score');
      if (cues.length) ensure(a.storyPage === -1 && knocks.every(v => v.until < .7), 'Signal survived skip');
    } else if (kind === 'dojo' || index === 3) {
      ensure(a.finished, label + ' missing coda');
    } else if (index === 6) {
      ensure(summit && films.length === 1 && films[0] === 7 && !knocks.length && a.finished, 'Missing Starfall coda');
    } else if (index >= 7) {
      ensure(a.reeds === index - 3 && a.finished, label + ' incomplete reed score');
    }
    const out = await ctx.startRendering();
    KazeStory.stop();
    let max = 0;
    for (let ch = 0; ch < 2; ch++) {
      const samples = out.getChannelData(ch);
      let energy = 0;
      for (const v of samples) { energy += v * v; max = Math.max(max, Math.abs(v)); }
      ensure(energy / samples.length > .00003, label + ' silent or invalid channel');
    }
    ensure(max < 1, label + ' clipped audio');
    results.push({cue: label + (kind === 'story' && cues.length ? ' skip' : ''), peakVoices,
      peakDbFS: +(20 * Math.log10(max)).toFixed(2)});
  }
  for (let page = 0; page < 8; page++) await mix('story', page, KazeStory.duration(page));
  for (let page = 8; page < 12; page++) await mix('story', page, 18);
  await mix('story', 8, 2, [[.3,'stage',7]]);
  await mix('story', 11, 2, [[.3,'stage',9]]);
  await mix('story', 5, 2, [[.3,'stage',5]]);
  await mix('story', 0, 2, [[.46,'stage',0]]);
  await mix('story', 7, 2, [[.46,'stage',0]]);
  for (const [stage,path,events,kind='stage'] of routes) await mix(kind, stage, events.at(-1)[0]+4, events, path);
  return results;
}

async function main() {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    const page = await browser.newPage();
    await page.context().setOffline(true);
    for (const name of ['audio','film-voices','film-score','story']) {
      await page.addScriptTag({path:path.join(__dirname, '..', 'src', name+'.js')});
    }
    const routes = ['neutral','beacon','gale'].flatMap(d => [4,5,6].map(i => [i,d,route(i,d)]));
    for (const i of [7,8,9]) routes.push([i,'wind',route(i,'neutral')]);
    for (let i=0; i<6; i++) routes.push(spar(i));
    routes.push(spar(5, true));
    const cues = [];
    const g = new KazeGame(3, (kind,x,y,value) => cues.push([g.time,kind,value]));
    g.training = 3;
    for (const input of blade.inputs()) g.step(1/120, input);
    routes.push([3,'trained',cues]);
    console.table(await page.evaluate(check, routes));
  } finally {
    await browser.close();
  }
}
main().catch(e => {console.error(e); process.exitCode = 1;});
