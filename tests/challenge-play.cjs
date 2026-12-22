'use strict';
// Offline coverage for a fresh start and an older returning player.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const {inputs} = require('./route.cjs');
const wind = require('./wind.cjs');
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href + '#test';

async function check(browser, width) {
  const phone = width === 568;
  const page = await browser.newPage({offline:true, hasTouch:phone, isMobile:phone,
    viewport:{width,height:phone?320:720}});
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  page.on('requestfailed',r => errors.push(r.url().slice(0,120)));
  await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}));
  page.setDefaultTimeout(15000);
  const action = id => page.locator('[data-action="'+id+'"]:visible')[phone?'tap':'click']();
  const read = () => page.evaluate(()=>JSON.parse(localStorage.getItem('kaze.v1')));
  const mode = m => page.waitForFunction(m => window.qa?.mode===m,m);
  await page.goto(url);
  await mode('title');
  await action('begin');
  await action('skip');
  await mode('play');
  await page.evaluate(batch=>qa.advance(batch),inputs(0).slice(0,145));
  const meters = () => page.evaluate(()=>['count','streak'].map(id=>document.getElementById(id).textContent));
  const [total, streak] = await meters();
  assert.ok(Number(total)>0 && streak.includes(total));
  // Walk into the gap, retry twice. The offer should never change pace.
  await page.keyboard.press('r');
  for(let i=0;i<2;i++)await page.evaluate(()=>qa.advance(Array(260).fill({move:1})));
  assert.deepEqual(await meters(),[total,'×0 streak']);
  assert.match(await page.locator('#notice').innerText(),/75%/);
  await action('pause');
  assert.equal(await page.locator('[data-action=slow]').getAttribute('aria-pressed'),'false');
  await action('slow');
  await action('resume');
  assert.equal(await page.locator('#notice').isVisible(),false);
  await page.keyboard.press('Shift+r');
  assert.deepEqual(await page.evaluate(()=>[qa.game.time,qa.game.motes,qa.game.deaths]),[0,0,0]);
  assert.equal((await read()).slow,true);

  // An old best remains visible, but the first new clear races only
  // the revised course and seeds its first compatible ghost.
  await page.evaluate(()=>{
    const r={time:9,motes:4,seals:2};
    localStorage.setItem('kaze.v1',JSON.stringify({bests:Array(7).fill(r),wind:[r],
      paths:{v:1,marks:[1,1,1,1,1,1,1],choices:['gale','beacon','gale']},mute:true}));
  });
  await page.reload();await mode('title');
  await action('chapters');await action('wind');
  assert.match(await page.locator('[data-action=wind-0]').innerText(),/Old/);
  assert.equal(await page.locator('[data-action=gale]').getAttribute('aria-pressed'),'true');
  await action('beacon');
  await action('wind-0');await action('skip');
  await mode('play');
  assert.deepEqual(await page.evaluate(()=>[qa.game.path.route,qa.game.ghost.available]),['beacon',false]);
  await page.evaluate(frames=>qa.advance(frames),wind.inputs(7));
  await mode('clear');
  const data = await read();
  assert.equal(data.windPath,'beacon');
  assert.equal(data.wind[0].legacyTime,9);
  assert.equal(data.wind[0].sealMask,7);
  assert.ok(data.wind[0].time>9);
  await page.reload();await mode('title');await action('chapters');await action('wind');
  await action('wind-0');await action('skip');
  assert.deepEqual(await page.evaluate(()=>[qa.game.path.route,qa.game.windSeals,qa.game.ghost.available,
    document.querySelectorAll('.banked').length]),['beacon',3,true,3]);
  await action('pause');await action('title');await action('chapters');await action('wind');
  await action('continue-wind');await action('skip');
  assert.equal(await page.locator('.sealPin').count(),3);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width,'streak, opt-in pace, restart, old record, route, reward and ghost passed');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {for (const width of [1280,568])await check(browser,width)}
  finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
