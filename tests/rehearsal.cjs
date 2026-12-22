'use strict';

// Offline IV → V → Ren practice from Free Play, with separate map lock checks.
// NODE_PATH with Playwright, then node tests/rehearsal.cjs [outputs/KAZE.html]
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const crossing = require('./crossing.cjs');
const ren = require('./ren.cjs');
require('../src/paths.js');
const paths = globalThis.KazePaths;
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));
url.hash = 'test';
const routes = {bb:'stairs', gb:'pennant', bg:'smoke', gg:'shutters'};
const choice = ch => ch === 'b' ? 'beacon' : 'gale';

async function check(browser, seed, branches) {
  const context = await browser.newContext({offline:true, viewport:{width:1280,height:720}});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', req => errors.push(req.url().slice(0, 120)));
  page.setDefaultTimeout(12000);
  const mode = name => page.waitForFunction(want => window.qa?.mode === want, name);
  const click = action => page.locator('[data-action="' + action + '"]:visible').click();
  const storage = () => page.evaluate(() => Object.entries(localStorage).sort(([a],[b]) => a.localeCompare(b)));
  const locks = () => page.locator('#levels button').evaluateAll(els => els.map(el => el.disabled));
  try {
    await page.goto(url.href);
    await mode('title');
    if (seed !== 'fresh') {
      await page.evaluate(kind => {
        const stats = {time:75, motes:24, seals:2, bestStreak:11};
        const j = KazeJourneys;
        let prefs = j.finish(j.load(null), 0, stats);
        prefs = j.choose(prefs, 0, 'gale');
        prefs = j.finish(prefs, 3, stats);
        if (kind === 'pending') {
          prefs = j.finish(prefs, 4, stats);
          if (!KazePaths.renPending(prefs.paths)) throw Error('Invalid pending Ren fixture');
        } else {
          // Four-chapter releases lack a choice history and a Bellwater record.
          prefs = {unlocked:1, bests:prefs.bests.slice(0,4), clock:true};
        }
        localStorage.setItem('kaze.v1', JSON.stringify(prefs));
        // Slower valid tracks would be replaced by a leaked campaign finish.
        for (const stage of kind === 'pending' ? [3,4] : [3]) {
          const ghost = new KazeGhost(stage);
          ghost.tick({x:250,y:525,vx:0,grounded:true,facing:1}, stats.time, false, false);
          if (!ghost.save() || !new KazeGhost(stage, stats.time).available) throw Error('Invalid ghost fixture');
        }
      }, seed);
      await page.reload();
      await mode('title');
    }
    const before = await storage();
    if (seed === 'fresh') assert.deepEqual(before, []);
    const unchanged = async where => assert.deepEqual(await storage(), before, seed + ' save or ghost changed ' + where);
    await click('chapters');
    await mode('chapters');
    const original = await locks();
    assert.equal(original.length, 7);
    assert.ok(original[2] && original[6], 'Rehearsal needs a locked summit and finale for this check');
    await click('title');
    async function start(id) {
      await click('free');
      await mode('free');
      await click('rehearse');
      await mode('paths');
      for (const key of Object.keys(routes)) {
        assert.ok(await page.locator('[data-action="try-' + key + '"]').isEnabled(), 'Locked rehearsal ' + key);
      }
      await click('try-' + id);
      await mode('play');
    }
    for (const id of branches) {
      await start(id);
      const sash = choice(id[0]), aid = choice(id[1]);
      let state = paths.choose(paths.finish(null,0),0,sash);
      state = paths.choose(paths.finish(state,2),2,aid);
      for (const stage of [3,4]) {
        const world = paths.world(state,stage);
        const run = await page.evaluate(frames => {
          const g = qa.game;
          qa.advance(frames);
          return {stage:g.stage, route:g.crossing.route, done:g.done, deaths:g.deaths,
            helped:g.crossing.helped, signal:g.crossing.signal};
        }, crossing.inputs(stage,world));
        const expected = stage === 3 ? routes[id] : aid === 'beacon' ? 'ferry' : 'mist';
        assert.deepEqual([run.stage, run.route, run.done, run.deaths], [stage,expected,true,0], id);
        assert.ok(stage === 3 ? run.helped : run.signal, 'Missed intervention ' + id + '/' + stage);
        state = paths.finish(state, stage, {world:run});
        await unchanged('after ' + id + '/' + stage);
        if (stage === 3) {
          await mode('trial');
          await click('trial-next');
          await mode('play');
        }
      }
      await mode('ren');
      const voyage = await page.evaluate(frames => {
        const g = qa.ren;
        qa.advance(frames);
        return {world:g.world, echo:g.echo, done:g.done, rescued:g.rescued, answered:g.answered, knocks:g.knocks};
      }, ren.inputs(paths.world(state,5)));
      assert.deepEqual(voyage, {world:{sash,aid,helped:true,signal:true}, echo:aid, done:true,
        rescued:true, answered:true, knocks:2});
      await mode('trial');
      await unchanged('after Ren ' + id);
      await click('free');
      await mode('free');
      await click('title');
      await click('chapters');
      await mode('chapters');
      assert.deepEqual(await locks(), original, 'Practice changed chapter locks');
      await click('title');
    }
    await start('gg');
    await page.evaluate(() => qa.advance(Array(120).fill({move:1})));
    await page.keyboard.press('Escape');
    await mode('pause');
    await click('title');
    await mode('title');
    await unchanged('after abandoning practice');
    // Check in-memory progress as well as persisted bytes before reloading.
    await click('begin');
    if (seed === 'pending') await mode('ren');
    else {
      await mode('story');
      assert.equal(await page.evaluate(() => qa.movie.i), seed === 'fresh' ? 0 : 1);
    }
    await unchanged('on returning to the campaign');
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    await check(browser, 'fresh', ['bb','gg']);
    await check(browser, 'legacy', ['gb']);
    await check(browser, 'pending', ['bg']);
    console.log('All four rehearsals, Ren rescue and knocks, pause exit, locks, progress and ghost isolation passed.');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
