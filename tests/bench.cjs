'use strict';

// Optional. Use Node with Playwright on NODE_PATH and a local Chrome install.
// node tests/bench.cjs [path/to/KAZE.html]   (~25 s, two fresh offline runs)
const { chromium } = require('playwright');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));

const round = n => +n.toFixed(2);
function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  return round(sorted[Math.ceil(p * sorted.length) - 1]);
}

// rAF cadence and game draws may differ. Neither measures display scanout.
function cadence(times) {
  if (times.length < 2) throw Error('No frame intervals recorded');
  const dt = times.slice(1).map((t, i) => t - times[i]);
  const fps = dt.map(ms => 1000 / ms);
  const slow = dt.filter(ms => ms > 25).length;
  return { intervals: dt.length, meanFps: round(1000 * dt.length / (times.at(-1) - times[0])),
    p05Fps: percentile(fps, .05), p50Fps: percentile(fps, .5), p95Fps: percentile(fps, .95),
    p50Ms: percentile(dt, .5), p95Ms: percentile(dt, .95), over25ms: slow, over25pct: round(100 * slow / dt.length) };
}

async function measure(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', error => errors.push(error));
  await page.context().setOffline(true);
  await page.goto(url.href);
  await page.waitForFunction(() => window.KazeWorld && !document.querySelector('#begin').disabled);
  await page.keyboard.press('Enter');
  await page.click('[data-action=skip]');
  await page.locator('#frame[data-mode="play"]').waitFor();
  await page.keyboard.down('ArrowRight');
  const result = await page.evaluate(async () => {
    // Warm up the opening scene, then sample ordinary gameplay including retries.
    await new Promise(resolve => setTimeout(resolve, 1000));
    const raf = [], drawn = [], costs = [];
    const proto = KazeWorld.prototype, draw = proto.draw;
    let seen = 0, game, furthest = 0;
    proto.draw = function () {
      const start = performance.now();
      const result = draw.apply(this, arguments);
      costs.push(performance.now() - start);
      game = this.g;
      furthest = Math.max(furthest, game.player.x);
      return result;
    };
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('Animation stopped')), 16000);
      requestAnimationFrame(function frame(t) {
        raf.push(t);
        if (costs.length !== seen) drawn.push(t);
        seen = costs.length;
        if (t - raf[0] < 10000) requestAnimationFrame(frame);
        else { clearTimeout(timeout); resolve(); }
      });
    });
    proto.draw = draw;
    if (!game || furthest <= game.level.start.x) throw Error('Player did not run');
    const canvas = document.querySelector('#world');
    return { raf, drawn, costs, buffer: [canvas.width, canvas.height], retries: game.deaths };
  });
  await page.keyboard.up('ArrowRight');
  const session = await page.context().newCDPSession(page);
  const heap = await session.send('Runtime.getHeapUsage').catch(() => null);
  await page.close();
  if (errors.length) throw errors[0];
  const { raf, drawn, costs, buffer, retries } = result;
  console.log({ viewport: [width, height], buffer, retries,
    browserRaf: cadence(raf), gameDraws: cadence(drawn),
    // Wall time around Canvas calls, including JS and any blocking, not GPU completion.
    drawSubmissionMs: { p50: percentile(costs, .5), p95: percentile(costs, .95) },
    endJsHeapMiB: heap ? round(heap.usedSize / 1048576) : null });
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const session = await browser.newBrowserCDPSession();
    const { gpu } = await session.send('SystemInfo.getInfo');
    const renderer = gpu.auxAttributes.glRenderer;
    const canvas = gpu.featureStatus['2d_canvas'];
    const software = /software|swiftshader|llvmpipe|softpipe|warp|basic render/i.test(renderer + ' ' + canvas);
    console.log({ file: url.href, headlessChrome: browser.version(), renderer, canvas,
      acceleration: software ? 'software' : canvas === 'enabled' ? 'hardware available' : 'unknown' });
    await measure(browser, 1280, 720);
    await measure(browser, 1920, 1080);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
