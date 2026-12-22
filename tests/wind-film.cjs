'use strict';
// node tests/wind-film.cjs [outputs/KAZE.html]
// Compare the same four shots on the app's own fixed-step viewer clock.
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(resolve(process.argv[2]||'index.html'));
url.hash='test';

// Local art may taint the canvas on file URLs. Use the visible picture
// between the heading and subtitles and tolerate minor raster differences.
async function downsample(jpeg){
  const img=new Image();
  img.src='data:image/jpeg;base64,'+jpeg;
  await img.decode();
  const el=document.createElement('canvas');
  el.width=80;el.height=24;
  const g=el.getContext('2d');
  g.imageSmoothingQuality='high';g.drawImage(img,0,0,80,24);
  return Array.from(g.getImageData(0,0,80,24).data);
}
const difference=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/(a.length*.75);

async function check(browser,reduced){
  const page=await browser.newPage({offline:true,hasTouch:reduced,
    reducedMotion:reduced?'reduce':'no-preference',
    viewport:reduced?{width:844,height:390}:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',req=>errors.push(req.url().slice(0,110)));
  page.setDefaultTimeout(10000);
  await page.addInitScript(()=>{
    const run={time:84,motes:31,seals:1};
    localStorage.setItem('kaze.v1',JSON.stringify({bests:Array(7).fill(null),wind:Array(3).fill(run),mute:false}));
  });
  await page.goto(url.href);
  const mode=m=>page.waitForFunction(m=>window.qa?.mode===m,m);
  const open=id=>page.locator('[data-action="'+id+'"]:visible').click();
  await mode('title');await open('chapters');await open('wind');await open('reel');await mode('reel');
  // The film mixer is tested separately. Check that the viewer actually
  // drives it on both devices, including after a pause or backward seek.
  await page.evaluate(()=>{
    const {sync,stop}=KazeStory;
    KazeStory.sync=(ctx,master,i,t,outcome)=>{
      window.spoken=ctx&&master?[i,t]:null;
      return sync(ctx,master,i,t,outcome);
    };
    KazeStory.stop=()=>{window.spoken=null;stop()};
  });
  const captions=new Set();
  for(let i=0;i<4;i++){
    await open('scene-'+(i+8));await mode('story');
    assert.deepEqual(await page.evaluate(()=>[qa.movie.i,qa.movie.duration,qa.movie.reduced]),[8+i,18,reduced]);
    assert.deepEqual(await page.evaluate(()=>spoken),[8+i,0]);
    await page.locator('#filmPause').click();
    await page.evaluate(()=>qa.seekStory(10));
    assert.equal(await page.evaluate(()=>spoken),null,'Speech restarted during a paused seek');
    await page.locator('#filmPause').click();
    assert.deepEqual(await page.evaluate(()=>spoken),[8+i,10]);
    const {x,y,width,height}=await page.locator('#world').boundingBox();
    // The caption background starts at 61% and disappears during the taps.
    // Compare the picture above that overlay on both sides of the answer.
    const clip={x,y:y+height*.21,width,height:height*(i===3?.39:.49)};
    async function frame(time){
      const info=await page.evaluate(t=>{
        qa.seekStory(t);
        const line=document.querySelector('#caption');
        return [line.textContent,line.scrollWidth<=line.clientWidth,
          line.textContent===KazeWindFilm.caption(qa.movie.i-8,t),
          spoken?.[0]===qa.movie.i&&spoken[1]===t];
      },time);
      assert.ok(info.slice(1).every(Boolean),'Caption or sync mismatch at '+i+' / '+time);
      if(i===3&&time>=13.5&&time<15.9){
        assert.equal(info[0],'','Answer appeared before the third tap finished');
      }else{
        assert.ok(info[0],'Missing caption at '+i+' / '+time);
        captions.add(info[0]);
      }
      const jpeg=await page.screenshot({clip,type:'jpeg',quality:86});
      return page.evaluate(downsample,jpeg.toString('base64'));
    }
    const shots=[];
    for(let j=0;j<4;j++){
      const early=await frame(4.5*j+1.45),late=await frame(4.5*j+3.25);
      const change=difference(early,late);
      assert.ok(reduced?change<1:change>1,'Unexpected motion in '+i+' / '+j+' at '+change);
      if(j)assert.ok(difference(shots[j-1],early)>7,'Missing cut in '+i+' / '+j);
      shots.push(early);
    }
    if(i===3){
      // The answer starts just ahead of speech. Seeking back hides it again.
      await frame(15.9);
      for(const time of [13.5,14.75,15.25,15.75,15.89])await frame(time);
    }
    assert.ok(difference(await frame(1.45),shots[0])<1,'Backward seek changed film '+i);
    await page.evaluate(()=>qa.seekStory(qa.movie.duration));await mode('reel');
    assert.equal(await page.evaluate(()=>spoken),null,'Speech survived exit');
  }
  assert.equal(captions.size,16);
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    await check(browser,false);await check(browser,true);
    console.log('Four Act III films, 16 shots, captions, speech, pause, seek and reduced motion passed offline.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
