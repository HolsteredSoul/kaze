'use strict';

// Run offline with a disposable profile. Earn VII normally and return to
// the same result through both exits of the reunion player.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const {journey} = require('./consequences.cjs');
const {inputs} = require('./tides.cjs');
const {KazePaths:P} = globalThis;
const file = process.argv.slice(2).find(a=>a!=='--shots') || 'index.html';
const url = pathToFileURL(resolve(file)).href+'#test';

async function run(browser,width,height,aid,helped) {
  const phone = width < 1000;
  const page = await browser.newPage({viewport:{width,height},offline:true,isMobile:phone,hasTouch:phone,
    reducedMotion:phone?'reduce':'no-preference'});
  const errors = [];
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url().slice(0,100)));
  const mode = want=>page.waitForFunction(x=>window.qa?.mode===x,want);
  const action = name=>page.locator('[data-action="'+name+'"]:visible')[phone?'tap':'click']();
  const saved = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kaze.v1')));
  const shot = name=>process.argv.includes('--shots') &&
    page.screenshot({path:'work/p12/'+width+'-'+name+'.jpg',animations:'disabled'});
  async function layout() {
    const issue = await page.evaluate(()=>{
      const box = el=>el.getBoundingClientRect();
      const frame = box(document.querySelector('#frame'));
      const paper = document.querySelector('#paper');
      const tools = box(document.querySelector('#tools'));
      const r = box(paper);
      if (r.right > tools.left && r.bottom > tools.top) return [qa.mode,'tools',r.toJSON(),tools.toJSON()];
      for (const el of [paper,...paper.querySelectorAll('button, canvas, .epilogue, .homecoming')]) {
        const b = box(el);
        if (!b.width || b.left < frame.left-1 || b.right > frame.right+1 || b.top < frame.top-1 || b.bottom > frame.bottom+1)
          return [qa.mode,el.className,b.toJSON()];
      }
      return null;
    });
    assert.equal(issue,null);
  }
  const paths = journey({sash:aid,aid,harbor:aid==='gale'?'beacon':'gale',
    helped,signal:helped,answered:true,rescued:helped,feats:63});
  await page.addInitScript(raw=>{
    Object.defineProperty(document,'fullscreenEnabled',{value:false});
    if (!localStorage.getItem('kaze.v1')) localStorage.setItem('kaze.v1',JSON.stringify(raw));
    window.losses = [];
    document.addEventListener('contextlost',e=>losses.push(e.target.id),true);
  },{bests:Array.from({length:7},(_,i)=>i===6?null:{time:75,motes:32,seals:2}),
    unlocked:6,paths,mute:true,ghost:false});
  await page.goto(url);
  await mode('title');
  await action('chapters');
  await action('stage-6');
  await mode('story');
  assert.equal(await page.evaluate(()=>qa.movie.i),6);
  await action('skip');
  await mode('play');
  assert.deepEqual(await page.evaluate(()=>qa.game.memory),P.memory(paths,6));
  await page.evaluate(sequence=>{
    for(let j=0;j<sequence.length;j+=360)qa.advance(sequence.slice(j,j+360));
  },inputs(6));
  await mode('story');
  const completed = await saved(), ending = P.outcome(completed.paths);
  assert.equal(completed.clears,127);
  assert.equal(ending.memory.helped,helped);
  assert.equal(ending.memory.rescued,helped);
  for(const t of [42.2,36.1]){
    assert.equal(await page.evaluate(()=>qa.movie.i),7);
    assert.deepEqual(await page.evaluate(()=>qa.movie.outcome),ending);
    await action('filmPause');
    await page.evaluate(s=>qa.seekStory(s),t);
    assert.equal(await page.evaluate(()=>qa.movie.paused),true);
    await shot('frame-'+t);
    if(t===42.2) await action('skip');
    else await page.evaluate(()=>qa.seekStory(qa.movie.duration));
    await mode('win');
    assert.equal(await page.locator('#heading').textContent(),ending.title);
    assert.equal(await page.locator('.epilogue').textContent(),ending.summary);
    assert.deepEqual(await saved(),completed);
    if(t===42.2){
      await shot('ending');
      await layout();
      await action('reunion');
      await mode('story');
    }
  }
  assert.deepEqual(await page.evaluate(()=>losses),[]);
  await page.reload();
  await mode('title');
  await action('chapters');
  await action('gallery');
  await mode('gallery');
  const tile = page.locator('[data-action="scene-7"]');
  assert.equal(await page.locator('#paper .stage canvas').count(),8);
  assert.ok((await tile.textContent()).includes(ending.title));
  const still = ()=>tile.locator('canvas').screenshot({animations:'disabled'});
  const earned = await still();
  for(const i of [1,4,5,7]){
    await action('scene-'+i);
    await mode('story');
    assert.deepEqual(await page.evaluate(()=>qa.movie.outcome.memory),P.memory(completed.paths,i));
    await action('skip');
    await mode('gallery');
    await layout();
  }
  await shot('gallery');
  assert.equal(await page.locator('.homecoming p').textContent(),ending.summary);
  assert.deepEqual(await saved(),completed);
  await action('chapters');
  await action('renew');
  await action('reset');
  await mode('story');
  await page.reload();
  await mode('title');
  await action('chapters');
  await action('gallery');
  assert.ok((await tile.textContent()).includes('Epilogue'));
  assert.ok(!earned.equals(await still()),'Old ending persisted after reset');
  await action('scene-7');
  assert.deepEqual(await page.evaluate(()=>qa.movie.outcome),P.outcome(null));
  await action('skip');
  assert.equal(await page.locator('.homecoming').count(),0);
  assert.deepEqual(await page.evaluate(()=>losses),[]);
  assert.deepEqual(errors,[]);
  console.log(width+'×'+height,ending.id,helped?'assisted':'unassisted','clear, replay, gallery and reset passed');
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    await run(browser,844,390,'gale',true);
    await run(browser,568,320,'beacon',false);
    await run(browser,1280,720,'beacon',true);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
