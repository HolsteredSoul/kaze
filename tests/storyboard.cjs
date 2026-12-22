'use strict';

// node tests/storyboard.cjs [outputs/KAZE.html]
// Compare the painted area above the captions on the app's fixed film clock.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const {inputs} = require('./route.cjs');
const url = pathToFileURL(resolve(process.argv[2] || 'index.html'));
url.hash = 'test';

// Local WebP files taint the game canvas on file URLs. Sample a screenshot
// of the area between the playback controls and the subtitle gradient.
async function sample(jpeg) {
  const source = new Image();
  source.src = 'data:image/jpeg;base64,' + jpeg;
  await source.decode();
  const thumb = document.createElement('canvas');
  thumb.width = 80;
  thumb.height = 24;
  const c = thumb.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(source, 0, 0, 80, 24);
  return Array.from(c.getImageData(0, 0, 80, 24).data).filter((_, i) => i % 4 !== 3);
}

// Mean per-channel change on a 0–255 scale. Allow small rasterization noise.
function change(a, b) {
  return a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
}

async function check(browser, reduced) {
  const page = await browser.newPage({offline:true, hasTouch:reduced,
    viewport:reduced ? {width:844,height:390} : {width:1280,height:720},
    reducedMotion:reduced ? 'reduce' : 'no-preference'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', req => errors.push(req.url().slice(0, 120)));
  page.setDefaultTimeout(9000);
  const mode = name => page.waitForFunction(name => window.qa?.mode === name, name);
  const open = key => page.locator('[data-action="' + key + '"]:visible').click();
  async function gallery() {
    await mode('title');
    await open('chapters');
    await open('gallery');
    await mode('gallery');
  }
  async function frames(i, times) {
    await open('scene-' + i);
    await mode('story');
    assert.deepEqual(await page.evaluate(() => [qa.movie.i, qa.movie.reduced, qa.movie.duration]), [i, reduced, 11]);
    const {x,y,width,height} = await page.locator('#world').boundingBox();
    const clip = {x, y:y + height * .2, width, height:height * .54};
    const pixels = [];
    for (const t of times) {
      await page.evaluate(t => qa.seekStory(t), t);
      const jpeg = await page.screenshot({clip, type:'jpeg', quality:80});
      pixels.push(await page.evaluate(sample, jpeg.toString('base64')));
    }
    await page.evaluate(() => qa.seekStory(qa.movie.duration));
    await mode('gallery');
    return pixels;
  }

  await page.addInitScript(() => {
    if (!localStorage.getItem('kaze.v1')) localStorage.setItem('kaze.v1', JSON.stringify({
      mute:true, bests:Array.from({length:7}, () => ({time:59,seals:3,motes:51}))
    }));
  });
  await page.goto(url.href);
  await gallery();
  let signal;
  for (const skipped of [false, true]) {
    if (skipped) {
      await page.evaluate(() => {
        const save = JSON.parse(localStorage.getItem('kaze.v1'));
        save.paths = KazePaths.ren(KazePaths.finish(null, 4), {answered:false,rescued:false});
        localStorage.setItem('kaze.v1', JSON.stringify(save));
      });
      await page.reload();
      await gallery();
    }
    const scenes = skipped ? [5] : [1,2,3,4,5,6], first = [];
    for (const i of scenes) {
      const [a, b, lateA, lateB] = await frames(i, [2.1, 7.25, 3.4, 8.35]);
      first[i] = [a, b];
      assert.ok(change(a, b) > 8, 'No change of composition between lines in scene ' + i);
      for (const delta of [change(a, lateA), change(b, lateB)]) {
        assert.ok(reduced ? delta < 1 : delta > 1, 'Unexpected motion in scene ' + i + ' at ' + delta);
      }
    }
    // Return from a different gallery page, then seek backwards.
    if (skipped) await frames(6, [8]);
    for (const i of scenes) {
      const [b, a] = await frames(i, [7.25, 2.1]);
      assert.ok(change(a, first[i][0]) < 1 && change(b, first[i][1]) < 1, 'Seek changed scene ' + i);
    }
    if (skipped) assert.ok(change(signal, first[5][0]) > 2, 'The crane and bell look identical');
    else signal = first[5][0];
  }
  // Return to an unfinished first choice. Hold its short animation on the
  // first frame until we sample it, even on a slow software canvas.
  await page.evaluate(() => {
    const save = KazeJourneys.finish(KazeJourneys.load(null), 0,
      {time:35, seals:2, motes:44, deaths:0, bestStreak:18});
    localStorage.setItem('kaze.v1', JSON.stringify({...save, mute:true}));
  });
  await page.reload();
  await mode('title');
  await page.evaluate(() => {
    const raf = window.requestAnimationFrame, queued = [];
    window.requestAnimationFrame = draw => queued.push(draw);
    try { document.querySelector('#begin').click(); }
    finally { window.requestAnimationFrame = raf; }
    window.finishKnot = () => queued.forEach(draw => draw(performance.now() + 2000));
  });
  await mode('choice');
  const memory = page.locator('.memory canvas');
  const wrist = async () => {
    const jpeg = await memory.screenshot({type:'jpeg', animations:'disabled'});
    const pixels = await page.evaluate(sample, jpeg.toString('base64'));
    assert.ok(Math.max(...pixels) - Math.min(...pixels) > 120, 'Missing sash illustration');
    return pixels;
  };
  const start = await wrist();
  await page.evaluate(() => window.finishKnot());
  const movement = change(start, await wrist());
  assert.ok(reduced ? movement < 1 : movement > 1, 'Unexpected sash movement ' + movement);
  await open('title');
  await mode('title');
  assert.deepEqual(errors, []);
  await page.close();
}

// A rotated leaf took down the accelerated canvas for a single frame on
// the last approach to the summit. Check for loss even after it recovers.
async function summit(browser) {
  const page = await browser.newPage({offline:true, isMobile:true, hasTouch:true,
    viewport:{width:568,height:320}, reducedMotion:'no-preference'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(document, 'fullscreenEnabled', {value:false});
    const bests = [0,1,2].map(() => ({time:60,seals:2,motes:10}));
    localStorage.setItem('kaze.v1', JSON.stringify({bests,mute:true,ghost:false,
      paths:{v:1,choices:['gale'],marks:[1,1,1]}}));
    window.lostAt = [];
    document.addEventListener('contextlost', e => {
      if (e.target.id === 'world') lostAt.push(window.qa?.game?.time);
    }, true);
  });
  await page.goto(url.href);
  await page.waitForFunction(() => window.qa?.mode === 'title');
  for (const id of ['chapters','stage-2','skip']) await page.locator('[data-action="' + id + '"]:visible').tap();
  assert.deepEqual(await page.evaluate(() => [qa.mode,qa.game.path.route]), ['play','gale']);
  const frames = inputs(2);
  let start = 0;
  for (const tick of [4782,4800,4830,4836,4838,4855,frames.length]) {
    await page.evaluate(batch => qa.advance(batch), frames.slice(start,tick));
    await page.screenshot();
    start = tick;
  }
  assert.deepEqual(await page.evaluate(() => [lostAt,qa.game.done,qa.game.deaths,qa.game.motes,qa.game.seals]),
    [[],true,0,61,3]);
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    await check(browser, false);
    await check(browser, true);
    await summit(browser);
    console.log('Sash, six interludes, both signals, seek, reduced motion, gallery exit and phone summit passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
