'use strict';

// Offline, using both the fixed-step route clock and ordinary input handlers.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const {inputs} = require('./dojo.cjs');
const blade = require('./blade.cjs');
require('../src/paths.js');
require('../src/journeys.js');

const url = pathToFileURL(resolve(process.argv.slice(2).find(a=>a!=='--shots') || 'index.html')).href;
const J = globalThis.KazeJourneys;
const errors = [];

async function open(browser,width,height,pad=false) {
  const touch=width<1000;
  const page=await browser.newPage({offline:true,viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:width===568?'reduce':'no-preference'});
  page.setDefaultTimeout(16000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url().slice(0,100)));
  const prefs=J.load(null);
  prefs.mute=true; prefs.clock=true;
  const seed=touch?J.finish(prefs,4,{time:54,seals:3,motes:52,world:{signal:true}}):prefs;
  await page.addInitScript(({seed,pad})=>{
    Object.defineProperty(document,'fullscreenEnabled',{value:false});
    if(!localStorage.getItem('kaze.v1'))localStorage.setItem('kaze.v1',JSON.stringify(seed));
    window.lost=[];
    document.addEventListener('contextlost',e=>lost.push(e.target.id),true);
    if(pad){
      window.pad={id:'Xbox Wireless Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],
        buttons:Array.from({length:17},()=>({pressed:false}))};
      navigator.getGamepads=()=>[window.pad.connected?window.pad:null];
    }
  },{seed,pad});
  return {page,seed,touch};
}

async function layout(page){
  const bad=await page.evaluate(()=>{
    const box=selector=>document.querySelector(selector).getBoundingClientRect();
    const frame=box('#frame'),tools=box('#tools'),problems=[];
    function overlaps(a,b){
      return b.width&&b.height&&a.right>b.left&&a.left<b.right&&a.top<b.bottom&&a.bottom>b.top;
    }
    for(const el of document.querySelectorAll('#menu button,#paper,#paper button,#paper p,.dojoBars,#boutPrompt,#coach,#boutKeys,#bladeCue')){
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height)continue;
      if(r.left<frame.left-1||r.right>frame.right+1||r.top<frame.top-1||r.bottom>frame.bottom+1||overlaps(r,tools))
        problems.push([qa.mode,el.id||el.dataset.action,r.toJSON()]);
      if(el.id==='boutPrompt'||el.id==='boutKeys'||el.id==='coach'){
        for(const btn of document.querySelectorAll('#touch button')){
          if(overlaps(r,btn.getBoundingClientRect()))problems.push([el.id,btn.dataset.press]);
        }
      }
    }
    return problems;
  });
  assert.deepEqual(bad,[]);
}

async function check(browser,width,height){
  const {page,seed,touch}=await open(browser,width,height);
  const mode=m=>page.waitForFunction(m=>window.qa?.mode===m,m);
  const click=selector=>page.locator(selector)[touch?'tap':'click']();
  const action=a=>click('#paper [data-action="'+a+'"]');
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kaze.v1')));
  const advance=frames=>page.evaluate(frames=>qa.advance(frames),frames);
  const shot=name=>process.argv.includes('--shots')&&page.screenshot({path:'work/p14/'+width+'-'+name+'.jpg',
    quality:93,animations:'disabled'});
  await page.goto(url+'#test');
  await mode('title');
  await shot('title');
  await layout(page);
  await click('#dojo');
  await mode('dojo');
  await shot('start');
  await layout(page);
  assert.equal(await page.locator('.boutTile:disabled').count(),5);
  await action('guide');
  await shot('guide');
  await layout(page);
  await action('back');
  await mode('dojo');
  await action('bout-0');
  await click('#pause');
  await layout(page);
  await action('guide');
  await action('back');
  await mode('pause');
  await action('slow');
  await action('resume');
  await mode('bout');
  await advance(Array(120).fill({}));
  assert.ok(await page.evaluate(()=>Math.abs(qa.bout.clock-4/3)<.001));
  await click('#pause');
  await action('slow');
  await action('restart');
  await advance([{attack:true},...Array(35).fill({}),{attack:true}]);
  assert.ok(await page.evaluate(()=>qa.bout.won&&!qa.bout.done));
  await click('#pause');
  await action('dojo');
  const early=(await save()).dojo;
  assert.equal(early.length,1);
  assert.ok(Math.abs(early[0].time-37/120)<1e-6);
  await action('bout-0');
  for(let i=0;i<6;i++){
    await mode('bout');
    assert.equal(await page.evaluate(()=>qa.bout.index),i);
    if(i===3){
      const before=await save();
      await advance(Array(3600).fill({}));
      await mode('boutEnd');
      await shot('lost');
      await layout(page);
      assert.equal(await page.locator('#heading').innerText(),'Duel lost');
      assert.deepEqual(await save(),before);
      await action('restart');
    }
    const frames=inputs(i,touch);
    await advance(frames.slice(0,90));
    await shot('bout'+i);
    await layout(page);
    await advance(frames.slice(90));
    await mode('boutEnd');
    await shot('result'+i);
    await layout(page);
    const prefs=await save();
    assert.equal(prefs.dojo.length,i+1);
    assert.equal(prefs.dojo[i].honors,i>=3?3:0);
    assert.deepEqual({...prefs,dojo:[]},seed);
    if(i===1){
      await action('dojo');
      await action('stage-3');
      await mode('story');
      assert.equal(await page.evaluate(()=>qa.movie.i),3);
      await click('#skip');
      await mode('play');
      assert.equal(await page.evaluate(()=>qa.game.training),2);
      await click('#pause');
      await action('title');
      await click('#dojo');
    }
    if(i<5)await action('bout-'+(i+1));
  }
  const finished=await save();
  await action('dojo');
  await shot('master');
  assert.match(await page.locator('#paper').innerText(),/9\s*\/\s*9/);
  assert.equal(await page.locator('.boutTile:disabled').count(),0);
  await action('bout-5');
  await advance(Array(3600).fill({}));
  await mode('boutEnd');
  assert.deepEqual(await save(),finished);
  assert.deepEqual(await page.evaluate(()=>lost),[]);
  await page.reload();
  await mode('title');
  await click('#menu [data-action=chapters]');
  await click('#ahead');
  await click('#wake');
  await mode('story');
  assert.equal(await page.evaluate(()=>qa.movie.i),3);
  await click('#skip');
  await mode('play');
  assert.equal(await page.evaluate(()=>qa.game.training),3);
  const frames=blade.inputs();
  const probe=new KazeGame(3);
  probe.training=3;
  const cue=frames.findIndex(input=>{probe.step(1/120,input);return probe.boss.guardWave});
  assert.ok(cue>0);
  await advance(frames.slice(0,cue+1));
  assert.match(await page.locator('#bladeCue').innerText(),/Still Guard/);
  assert.ok(await page.isVisible('#bladeCue'));
  await layout(page);
  await click('#pause');
  await action('restart');
  await advance(frames);
  assert.deepEqual(await page.evaluate(()=>[qa.game.done,qa.game.deaths,qa.game.motes]),[true,0,92]);
  assert.deepEqual((await save()).dojo,finished.dojo);
  assert.deepEqual(await page.evaluate(()=>lost),[]);
  await page.close();
  assert.deepEqual(errors,[]);
  console.log(width+'×'+height+' · six bouts, nine marks, loss, replay, save, trained chapter IV and menu layouts passed.');
}

// Run all three lessons at the ordinary URL. Chrome's clock controls when
// each press reaches requestAnimationFrame. Never write to the simulation.
async function controls(browser,kind){
  const pad=kind==='gamepad';
  const {page,touch}=await open(browser,...(kind==='touch'?[568,320]:[1280,720]),pad);
  const start=new Date('2026-01-01T00:00:00Z');
  await page.clock.install({time:start});
  await page.goto(url);
  if(touch)await page.tap('#dojo');
  else await page.click('#dojo');
  await page.locator('[data-action=bout-0]').waitFor();
  await page.clock.pauseAt(new Date(+start+60000));
  const wait=t=>page.clock.runFor(t);
  await page.evaluate(()=>{
    const draw=KazeDojoArt.prototype.draw;
    KazeDojoArt.prototype.draw=function(){window.fight=this.game;return draw.call(this)};
  });
  const mode=async expected=>assert.equal(await page.locator('#frame').getAttribute('data-mode'),expected,kind+' '+expected);
  const cdp=touch&&await page.context().newCDPSession(page);
  async function point(selector,id=1){
    const b=await page.locator(selector).boundingBox();
    assert.ok(b,selector);
    return {id,x:b.x+b.width/2,y:b.y+b.height/2};
  }
  async function buttons(...ids){
    await page.evaluate(ids=>pad.buttons.forEach((b,i)=>b.pressed=ids.includes(i)),ids);
    await wait(32);
  }
  async function press(key,id,selector){
    if(pad){await buttons(id);await buttons()}
    else{
      if(touch){
        const {x,y}=await point(selector);
        await page.touchscreen.tap(x,y);
      }else await page.keyboard.press(key);
      await wait(64);
    }
  }
  const cut=()=>press('x',2,'#attack');
  async function begin(i){
    await press('Enter',0,'#paper [data-action=bout-'+i+']');
    await mode('bout');
    assert.deepEqual(await page.evaluate(()=>[fight.index,fight.player.ground]),[i,true]);
  }
  async function twin(){
    await cut();
    await wait(256);
    assert.ok(await page.evaluate(()=>fight.twin));
    await cut();
    await wait(560);
  }
  if(pad){
    await press('ArrowDown',13);
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'title');
    await press('ArrowUp',12);
  }
  await begin(0);
  await press('Escape',9,'#pause');
  await mode('pause');
  await press('Escape',9,'#paper [data-action=resume]');
  await twin();
  await mode('boutEnd');
  await begin(1);
  await wait(2176);
  assert.ok(await page.evaluate(()=>fight.rival.parry));
  await cut();
  await wait(800);
  await mode('boutEnd');
  await begin(2);
  await twin();
  await twin();
  assert.equal(await page.evaluate(()=>fight.focus),2);
  if(touch){
    const jump=await point('[data-press=jump]'),attack=await point('#attack',2);
    const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',jump);
    await wait(112);
    await send('touchStart',jump,attack);
    await wait(48);
    await send('touchEnd');
  }else if(pad){
    await buttons(0);
    await wait(80);
    await buttons(0,2);
    await buttons();
  }else{
    await page.keyboard.down('Space');
    await wait(112);
    await page.keyboard.press('j');
    await page.keyboard.up('Space');
  }
  await wait(640);
  await mode('boutEnd');
  assert.deepEqual(await page.evaluate(()=>[fight.splits,JSON.parse(localStorage.getItem('kaze.v1')).dojo.length]),[1,3]);
  await begin(3);
  if(pad){
    await page.evaluate(()=>{pad.connected=false;window.dispatchEvent(new Event('gamepaddisconnected'))});
    await mode('pause');
  }
  await page.close();
  assert.deepEqual(errors,[]);
  console.log('Ordinary URL · '+kind+' learned all three techniques.');
}

async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const kind of ['keyboard','touch','gamepad'])await controls(browser,kind);
    for(const size of [[568,320],[1280,720],[844,390]])await check(browser,...size);
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
