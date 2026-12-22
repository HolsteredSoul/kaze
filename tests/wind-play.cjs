'use strict';

// Run with Playwright and local Chrome. The main story can be waiting for
// Ren's crossing throughout Act III, including after unlocking the finale.
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {inputs}=require('./wind.cjs');
require('../src/paths.js');
require('../src/journeys.js');
const file=process.argv.slice(2).find(a=>a!=='--shots') || 'index.html';
const url=pathToFileURL(resolve(file)).href+'#test';
const {KazePaths:P,KazeJourneys:J}=globalThis;

async function play(browser,width,height){
  const phone=width<1000;
  const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:phone,isMobile:phone,
    reducedMotion:width===568?'reduce':'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url().slice(0,100)));
  page.setDefaultTimeout(15000);
  const mode=m=>page.waitForFunction(m=>window.qa?.mode===m,m);
  const action=id=>page.locator('[data-action="'+id+'"]:visible')[phone?'tap':'click']();
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kaze.v1')));
  const shot=n=>process.argv.includes('--shots')&&page.screenshot({path:'work/p13/'+width+'-'+n+'.jpg',
    quality:92,animations:'disabled'});
  const old=J.load(null);
  old.mute=true; old.clock=true;
  const seed=phone?J.finish(old,4,{time:54,seals:3,motes:52,world:{signal:true}}):old;
  await page.addInitScript(raw=>{
    Object.defineProperty(document,'fullscreenEnabled',{value:false});
    if(!localStorage.getItem('kaze.v1'))localStorage.setItem('kaze.v1',JSON.stringify(raw));
    window.lost=[];
    document.addEventListener('contextlost',e=>lost.push(e.target.id),true);
  },seed);
  async function layout(){
    const errors=await page.evaluate(()=>{
      const frame=document.querySelector('#frame').getBoundingClientRect(),bad=[];
      const active=document.querySelectorAll('#paper,#paper button,#paper p,#menu button,#objectives i,#hint,#caption,#skip');
      let end=0;
      for(const el of active){
        const r=el.getBoundingClientRect();
        if(!r.width||!r.height)continue;
        if(r.left<frame.left-1||r.right>frame.right+1||r.top<frame.top-1||r.bottom>frame.bottom+1)
          bad.push([qa.mode,el.id||el.dataset.action,r.toJSON()]);
        if(el.matches('#objectives i')){
          if(r.left<end)bad.push('overlapping reeds');
          end=r.right;
        }
        if(el.matches('#paper')){
          const tools=document.querySelector('#tools').getBoundingClientRect();
          if(r.right>tools.left&&r.bottom>tools.top&&r.top<tools.bottom)bad.push('corner controls');
        }
      }
      return bad;
    });
    assert.deepEqual(errors,[]);
  }
  async function film(i,exit=true){
    await mode('story');
    assert.deepEqual(await page.evaluate(()=>[qa.movie.i,qa.movie.duration,qa.movie.reduced]),[8+i,18,width===568]);
    await action('filmPause');
    const lines=new Set();
    for(const t of [i===3?16.5:15.3,2.25,6.7,11.25]){
      await page.evaluate(t=>qa.seekStory(t),t);
      assert.ok(await page.evaluate(()=>qa.movie.paused));
      const caption=await page.locator('#caption').textContent();
      assert.ok(caption);
      lines.add(caption);
      await layout();
    }
    assert.equal(lines.size,4);
    if(exit)await action('skip');
    else await page.evaluate(()=>qa.seekStory(qa.movie.duration));
  }
  await page.goto(url);
  await mode('title');
  await layout();
  await action('chapters');await action('ahead');
  await action('wind');
  await mode('wind');
  await layout();
  assert.equal(await page.locator('#paper .stage:disabled').count(),2);
  await action('reel');
  assert.equal(await page.locator('#paper .stage:enabled').count(),1);
  await action('wind');
  await action('continue-wind');
  for(let i=0;i<3;i++){
    const stage=i+7;
    await film(i,i!==1);
    await mode('play');
    assert.equal(await page.evaluate(()=>qa.game.stage),stage);
    assert.equal(await page.locator('#objectives i').count(),4+i);
    assert.equal(await page.locator('#attack').isVisible(),phone);
    await layout();
    await action('pause');
    await action('guide');
    assert.match(await page.locator('#paper .instructions').innerText(),/singing reed/);
    await layout();
    await action('back');
    await action('resume');
    const frames=inputs(stage);
    if(!i){
      // Delay the dash until after the reed. The next attempt should
      // be at the first lantern, with a useful instruction.
      const result=await page.evaluate(frames=>{
        let edge=0;
        for(let n=0;n<frames.length&&!qa.game.dead;n+=8){
          const batch=frames.slice(n,n+8).map((f,k)=>{
            if(f.jump&&!frames[n+k-1]?.jump)edge++;
            return edge===3?{move:1}:f;
          });
          qa.advance(batch);
        }
        qa.advance(Array.from({length:55},()=>({})));
        return [qa.game.deaths,qa.game.song,document.getElementById('notice').textContent];
      },frames.slice(0,750));
      assert.equal(result[0],1);
      assert.equal(result[1],0);
      assert.match(result[2],/dash right through the reed/i);
      await action('pause');await action('restart');
    }
    const data=await page.evaluate(frames=>{
      let before=0;
      const states=[];
      for(let n=0;n<frames.length;n+=24){
        qa.advance(frames.slice(n,n+24));
        if(before!==qa.game.song){
          before=qa.game.song;
          states.push([before,document.querySelectorAll('#objectives .on').length]);
        }
      }
      return [states,qa.game.motes,qa.game.seals,qa.game.deaths,qa.game.done];
    },frames);
    assert.deepEqual(data,[Array.from({length:i+4},(_,j)=>[j+1,j+1]),[72,82,80][i],3,0,true]);
    if(i===2)await film(3);
    await mode(i===2?'win':'clear');
    await layout();await shot('clear-'+i);
    const prefs=await save();
    assert.equal(prefs.wind.length,i+1);
    assert.equal(prefs.windClears,(1<<(i+1))-1);
    assert.deepEqual({...prefs,wind:[],windClears:0},seed);
    assert.deepEqual(await page.evaluate(()=>lost),[]);
    if(i===0){
      await page.reload();await mode('title');await action('chapters');await action('wind');
      assert.equal(await page.locator('#paper .stage:enabled').count(),2);
      if(phone)await action('continue-wind');
      else await page.keyboard.press('Enter');
    }else if(i===1)await action('next');
  }
  const won=await save();
  await action('finale');await film(3,false);
  await mode('win');
  await action('wind');await layout();await shot('all-wind');
  assert.match(await page.locator('.eyebrow').textContent(),/9 \/ 9/);
  await action('reel');await mode('reel');await layout();await shot('all-reel');
  assert.equal(await page.locator('#paper .stage:enabled').count(),4);
  for(let i=0;i<4;i++){
    await action('scene-'+(8+i));await film(i);await mode('reel');
  }
  await action('wind');
  for(let j=0;j<3;j++){
    await action('wind-'+j);await action('skip');await mode('play');
    assert.deepEqual(await page.evaluate(()=>[qa.game.ghost.available,qa.game.song,qa.game.stage]),[true,0,7+j]);
    await page.evaluate(()=>qa.advance([{move:1}]));
    await action('pause');await action('title');await action('chapters');await action('wind');
  }
  await action('title');
  assert.deepEqual(await save(),won);
  assert.equal(await page.locator('#begin').textContent(),phone?'Continue as Ren':'Continue · I');
  if(phone){
    assert.equal(P.renPending(won.paths),true);
    await action('begin');await mode('ren');
  }
  assert.deepEqual(await page.evaluate(()=>lost),[]);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width+'×'+height+' passed all 3 courses, 15 reeds, 4 films, retry, unlocks, records, ghosts and '+(phone?'pending Ren':'fresh journey'));
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    await play(browser,568,320);
    await play(browser,1280,720);
    await play(browser,844,390);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
