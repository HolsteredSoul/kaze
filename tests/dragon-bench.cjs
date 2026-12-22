'use strict';

// node tests/dragon-bench.cjs [outputs/KAZE.html] with Playwright on NODE_PATH.
// Real-time, offline, adaptive quality. Run separately from other timing tests.
const { chromium } = require('playwright');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));
const round = n => +n.toFixed(2);

function cadence(intervals) {
  const sorted = intervals.slice().sort((a, b) => a - b);
  const n = sorted.length;
  if (!n || sorted[0] <= 0) throw Error('Missing or invalid game frame intervals');
  const sum = values => values.reduce((a, b) => a + b, 0);
  const elapsed = sum(sorted);
  const percentile = p => sorted[Math.ceil(n * p) - 1];
  const fps = p => round(1000 / sorted[n - Math.ceil(n * p)]);
  const slow = sorted.slice(-Math.ceil(n / 100));
  const over25ms = sorted.filter(ms => ms > 25).length;
  return {
    intervals: n, seconds: round(elapsed / 1000), meanFps: round(1000 * n / elapsed),
    p50Fps: fps(.50), p95Fps: fps(.95),
    p50Ms: round(percentile(.50)), p95Ms: round(percentile(.95)), p99Ms: round(percentile(.99)),
    slowest1PctFps: round(1000 * slow.length / sum(slow)),
    over25ms, over25pct: round(100 * over25ms / n),
  };
}

// Installed before starting the chapter, so even the first simulation tick gets its
// recorded input. Leave the game's own clock, animation loop and budget intact.
function instrument(route) {
  const run = window.dragonRun = { tick: 0, frames: [], events: [], finished: false };
  const step = KazeGame.prototype.step, draw = KazeWorld.prototype.draw;
  KazeGame.prototype.step = function (dt, input) {
    if (this.stage !== 3 || dt !== 1 / 120) throw Error('Expected stage 3 at 120 Hz');
    if (!run.tick) {
      const emit = this.onEvent;
      this.onEvent = function (type, ...args) {
        run.events.push({ type, tick: run.tick });
        return emit.call(this, type, ...args);
      };
    }
    if (run.tick < route.length) input = route[run.tick++];
    return step.call(this, dt, input);
  };
  KazeWorld.prototype.draw = function () {
    const result = draw.apply(this, arguments);
    if (!run.tick || run.finished || this.g.stage !== 3) return result;
    // A buffer change can draw twice in one animation frame. Keep its last
    // draw, using the same time origin and timestamp as requestAnimationFrame.
    const time = document.timeline.currentTime;
    const last = run.frames.at(-1);
    if (last?.time === time) run.frames.pop();
    run.frames.push({ time, tick: run.tick, width: this.canvas.width,
      height: this.canvas.height, enhanced: this.enhance });
    if (this.g.done || run.tick === route.length) {
      run.finished = true;
      run.completed = this.g.done;
      run.deaths = this.g.deaths;
    }
    return result;
  };
}

function sample(run, route) {
  // Center on a confirmed hit, clamping to the replay ends. Use wall time
  // because the simulation caps catch-up during long frames.
  const { frames, events } = run;
  const eventTicks = {};
  const required = {thunder: 2, counter: 2, freedom: 1, launch: 1, goal: 1};
  for (const [type, expected] of Object.entries(required)) {
    const ticks = events.filter(e => e.type === type).map(e => e.tick);
    if (ticks.length !== expected) throw Error('Expected ' + expected + ' ' + type + ' events, saw ' + ticks.length);
    eventTicks[type] = ticks;
  }
  const hits = events.filter(e => e.type === 'strike');
  if (!hits.length) throw Error('No dragon strike in replay. Check the game build and input route.');
  const middle = hits[Math.floor(hits.length / 2)].tick;
  const center = frames.find(f => f.tick >= middle).time;
  const start = Math.max(frames[0].time, Math.min(center - 15000, frames.at(-1).time - 30000));
  const segment = frames.filter(f => f.time >= start && f.time <= start + 30000);
  const first = segment[0], last = segment.at(-1);
  const intervals = segment.slice(1).map((f, i) => f.time - segment[i].time);
  const counts = {};
  for (const { type, tick } of events) {
    if (tick > first.tick && tick <= last.tick) counts[type] = (counts[type] || 0) + 1;
  }
  const attackTicks = route.slice(first.tick, last.tick).filter(cmd => cmd.attack).length;
  if (!attackTicks || !counts.strike) throw Error('Timed segment missed the attack or strike');
  function qualityChanges(section) {
    const quality = [];
    for (const {time, width, height, enhanced} of section) {
      const prev = quality.at(-1);
      if (!prev || prev.width !== width || prev.height !== height || prev.enhanced !== enhanced)
        quality.push({seconds: round((time - section[0].time) / 1000), width, height, enhanced});
    }
    return quality;
  }
  const measure = section => cadence(section.slice(1).map((f, i) => f.time - section[i].time));
  function summary(section) {
    const {meanFps, p95Ms, over25ms} = measure(section);
    return {meanFps, p95Ms, over25ms, frames: section.length};
  }
  const duels = hits.map(hit => {
    const enter = events.findLast(e => e.type === 'roar' && e.tick < hit.tick);
    return summary(frames.filter(f => f.tick >= enter.tick && f.tick <= hit.tick + 60));
  });
  if (duels.length !== 3 || !run.completed || run.deaths) throw Error('Incomplete dragon route');

  // Include the first presented frame showing freedom and the one showing
  // the goal, even if its simulation tick falls between rendered frames.
  const begin = frames.findIndex(f => f.tick >= eventTicks.freedom[0]);
  const end = frames.findIndex(f => f.tick >= eventTicks.goal[0]);
  if (begin < 0 || end <= begin || eventTicks.launch[0] <= eventTicks.freedom[0] ||
      eventTicks.launch[0] >= eventTicks.goal[0]) throw Error('Incomplete flight segment');
  const flight = summary(frames.slice(begin, end + 1));
  return {
    ...cadence(intervals), full: {...measure(frames), frames: frames.length}, duels, flight,
    ticks: [first.tick, last.tick], attackTicks, events: counts, eventTicks,
    quality: qualityChanges(segment), fullQuality: qualityChanges(frames),
    replayTicks: run.tick, completed: run.completed, deaths: run.deaths
  };
}

async function replay(browser, viewport, route) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => errors.push(r.failure()?.errorText + ' ' + r.url().slice(0, 120)));
  try {
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await page.goto(url.href);
    await page.bringToFront();
    await page.waitForFunction(() => document.hasFocus() && !document.hidden);
    if (errors.length) throw Error(errors.join('\n'));
    await page.locator('#menu [data-action=chapters]').click();
    await page.locator('#ahead').click();
    await page.evaluate(instrument, route);
    await page.locator('#wake').click({ timeout: 8000 });
    await page.locator('#skip').click({ timeout: 8000 });
    const wait = tick => page.waitForFunction(t => {
      if (document.querySelector('#frame').dataset.mode === 'pause') throw Error('Game paused during replay');
      return window.dragonRun.finished || window.dragonRun.tick >= t;
    }, tick, { polling: 250, timeout: 15000 + 2000 * route.length / 120 });
    await wait(Math.floor(route.length / 2));
    const heap = await session.send('Runtime.getHeapUsage');
    await wait(route.length);
    const run = await page.evaluate(() => window.dragonRun);
    if (errors.length) throw Error(errors.join('\n'));
    return { ...sample(run, route), activeJsHeapMiB: round(heap.usedSize / 1048576) };
  } finally {
    await page.close();
  }
}

async function main() {
  const route = require('./counter.cjs').inputs();
  if (!route.some(cmd => cmd.attack)) throw Error('Dragon replay has no attack inputs');
  // Reproduce a mid-campaign fallback without changing the user's GPU settings.
  const args = process.argv.includes('--software') ? ['--disable-gpu'] : [];
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args });
  try {
    const session = await browser.newBrowserCDPSession();
    const { gpu } = await session.send('SystemInfo.getInfo');
    console.log(JSON.stringify({ file: url.href, chrome: browser.version(), targetFps: 60,
      renderer: gpu.auxAttributes.glRenderer, canvas: gpu.featureStatus['2d_canvas'],
      compositing: gpu.featureStatus.gpu_compositing, devices: gpu.devices }));
    for (const viewport of [{width: 1280, height: 720}, {width: 1920, height: 1080}]) {
      const result = await replay(browser, viewport, route);
      if (result.seconds < 20) throw Error('Replay ended before 20 seconds of gameplay');
      console.log(JSON.stringify({ viewport, ...result }));
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
