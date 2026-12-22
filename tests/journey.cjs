'use strict';

// Play a complete story in one tab. Keep the regular clock, audio, effects
// budget and scene changes intact. Skip interludes before measuring. Run by itself, without screen capture.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {inputs} = require('./route.cjs');
const {inputs: tides} = require('./tides.cjs');
const {inputs: sail} = require('./ren.cjs');
const {inputs: wind} = require('./wind.cjs');

function instrument({routes, voyage}) {
  const step = KazeGame.prototype.step, draw = KazeWorld.prototype.draw;
  const runs = routes.map(() => ({tick:0, frames:[], quality:[], drawMs:0}));
  window.journey = runs;
  // Play the crossing on the regular clock too. Keep its time separate
  // from Bellwater's record and the chapter cadence reports.
  const helm = KazeRen.prototype.step;
  let tick = 0;
  KazeRen.prototype.step = function (dt) {
    const input = voyage[tick++];
    if (!input || dt !== 1/120) throw Error('Invalid Ren replay');
    helm.call(this, dt, input);
    if (this.done) window.voyage = {tick, knocks:this.knocks, answered:this.answered,
      rescued:this.rescued, deaths:this.deaths};
  };
  KazeGame.prototype.step = function (dt) {
    const run = runs[this.stage], input = routes[this.stage][run.tick++];
    if (!input || dt !== 1/120) throw Error('Invalid real-time replay');
    return step.call(this, dt, input);
  };
  KazeWorld.prototype.draw = function () {
    const before = performance.now();
    const result = draw.apply(this, arguments);
    const g = this.g, run = runs[g.stage], time = document.timeline.currentTime;
    if (run.tick && !run.total && run.frames.at(-1) !== time) {
      run.drawMs += performance.now() - before;
      run.frames.push(time);
      const mode = this.canvas.width + 'x' + this.canvas.height + (this.enhance ? ' enhanced' : ' light');
      if (run.quality.at(-1)?.mode !== mode) run.quality.push({tick:run.tick, mode});
      if (g.done) Object.assign(run, {motes:g.motes, total:g.level.motes, deaths:g.deaths, seals:g.seals});
    }
    return result;
  };
}

function cadence(frames) {
  const ms = frames.slice(1).map((t,i) => t - frames[i]).sort((a,b) => a-b);
  assert.ok(ms.length && ms[0] > 0);
  return {fps:+(ms.length*1000/(frames.at(-1)-frames[0])).toFixed(2),
    p95Ms:+ms[Math.ceil(ms.length*.95)-1].toFixed(2), over25ms:ms.filter(t=>t>25).length, intervals:ms.length};
}

async function main() {
  const url = pathToFileURL(resolve(process.argv.slice(2).find(arg=>!arg.startsWith('--')) || 'index.html'));
  const routes = [inputs(0), inputs(1), inputs(2), require('./counter.cjs').inputs(),
    ...[4,5,6].map(stage=>tides(stage)), ...[7,8,9].map(stage=>wind(stage))];
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    const info = await browser.newBrowserCDPSession();
    const gpuInfo = async () => {
      const {gpu} = await info.send('SystemInfo.getInfo');
      return {renderer:gpu.auxAttributes.glRenderer, canvas:gpu.featureStatus['2d_canvas'],
        compositing:gpu.featureStatus.gpu_compositing};
    };
    console.log(JSON.stringify({start:true, ...await gpuInfo()}));
    const page = await browser.newPage({viewport:{width:1920,height:1080}, deviceScaleFactor:1, offline:true});
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setFocusEmulationEnabled', {enabled:true});
    await page.goto(url.href);
    await page.waitForFunction(()=>document.hasFocus() && !document.hidden && window.KazeGame);
    // Use the map shortcuts to measure either expansion on a fresh profile.
    const first = process.argv.includes('--act3') ? 7 : process.argv.includes('--act2') ? 4 : 0;
    if(first){
      await page.locator('#menu [data-action=chapters]').click();
      await page.locator('#ahead').click();
    }
    const voyage = sail(first ? {} : {sash:'gale',aid:'beacon'});
    await page.evaluate(instrument, {routes, voyage});
    for (let i=first; i<routes.length; i++) {
      if (i === 7) {
        if (first !== 7) {
          await page.click('[data-action=skip]');
          assert.equal(await page.locator('#frame').getAttribute('data-mode'), 'win');
        }
        await page.click('[data-action=wind]:visible');
        await page.click('[data-action=continue-wind]');
      } else await page.click(i === first ? (first ? '#act2' : '#begin') : '[data-action=next]');
      if(i!==5)await page.click('[data-action=skip]');
      assert.equal(await page.locator('#frame').getAttribute('data-mode'), 'play');
      await page.waitForFunction(stage=>window.journey[stage].total>0, i, {polling:200, timeout:80000});
      if (i === 4) {
        await page.waitForSelector('#frame[data-mode=ren]');
        await page.waitForFunction(()=>window.voyage, null, {polling:200, timeout:80000});
        assert.deepEqual(await page.evaluate(()=>window.voyage),
          {tick:voyage.length, knocks:2, answered:true, rescued:true, deaths:0});
        assert.equal(await page.locator('#sceneName').textContent(), 'The signal');
        await page.click('[data-action=skip]');
      }
      if ([0,2,4].includes(i)) await page.click('[data-choice='+(i===2?'beacon':'gale')+']');
      const {frames, drawMs, ...result} = await page.evaluate(stage=>window.journey[stage], i);
      assert.deepEqual(errors, []);
      assert.equal(result.tick, routes[i].length);
      assert.equal(result.deaths, 0);
      assert.equal(result.seals, 3);
      assert.equal(result.motes, result.total);
      const opening = frames.filter(t=>t-frames[0]<=8000);
      console.log(JSON.stringify({stage:i+1, ...result, full:cadence(frames), first8s:cadence(opening),
        meanSubmitMs:+(drawMs / frames.length).toFixed(3), ...await gpuInfo()}));
    }
    await page.click('[data-action=skip]');
    assert.deepEqual(errors, []);
    assert.equal(await page.locator('#frame').getAttribute('data-mode'), 'win');
    const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('kaze.v1')));
    assert.equal(save.wind.length,3);
    assert.equal(save.clears,({0:127,4:112,7:0})[first]);
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
