'use strict';

// Play a complete story in one tab. Keep the regular clock, audio, effects
// budget and scene changes intact. Run by itself, without screen capture.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {inputs} = require('./route.cjs');

function instrument(routes) {
  const step = KazeGame.prototype.step, draw = KazeWorld.prototype.draw;
  const runs = routes.map(() => ({tick:0, frames:[], quality:[], drawMs:0}));
  window.journey = runs;
  KazeGame.prototype.step = function (dt) {
    const run = runs[this.stage], input = routes[this.stage][run.tick++];
    if (!input || dt !== 1/120) throw Error('Invalid real-time replay');
    return step.call(this, dt, input);
  };
  KazeWorld.prototype.draw = function () {
    const before = performance.now();
    const result = draw.apply(this, arguments);
    const g = this.g, run = runs[g.stage], time = document.timeline.currentTime;
    if (run.tick && run.frames.at(-1) !== time) {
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
  const url = pathToFileURL(resolve(process.argv[2] || 'index.html'));
  const routes = [inputs(0), inputs(1), inputs(2), require('./counter.cjs').inputs()];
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
    await page.evaluate(instrument, routes);
    for (let i=0; i<4; i++) {
      await page.click(i ? '[data-action=next]' : '#begin');
      await page.waitForFunction(stage=>window.journey[stage].total>0, i, {polling:200, timeout:80000});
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
    assert.equal(await page.locator('#frame').getAttribute('data-mode'), 'win');
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
