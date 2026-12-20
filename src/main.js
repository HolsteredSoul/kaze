// Input, progression, menus and fixed-step clock. No external runtime.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const frame=$('frame'),canvas=$('world'),paper=$('paper'),veil=$('veil');
  const names=['Jade Ascent','Ember Citadel','Moonlit Summit','Dragon’s Wake'];
  const numeral=['I','II','III','IV'],finalStage=3,step=1/120,testing=location.hash==='#test';
  const audio=new KazeAudio(),images={},pressed=new Map(),taps=new Map(),fingers=new Map();
  const icon=(id,cls='')=>'<svg class="'+cls+'"><use href="#i-'+id+'"/></svg>';
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  const button=(id,label,css='link')=>'<button class="'+css+'" data-action="'+id+'">'+label+'</button>';
  const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')+'.'+String(Math.floor(t*100)%100).padStart(2,'0');
  const prefs={unlocked:0,bests:names.map(()=>null),mute:false,clock:false,slow:false,ghost:true};
  try{
    const p=JSON.parse(localStorage.getItem('kaze.v1'));
    if(p&&Array.isArray(p.bests)&&[3,4].includes(p.bests.length)&&[0,1,2,3].includes(p.unlocked)){
      prefs.unlocked=p.unlocked;
      p.bests.forEach((r,i)=>{
        if(r&&Number.isFinite(r.time)&&Number.isInteger(r.motes)&&Number.isInteger(r.seals))prefs.bests[i]=r;
      });
      // Old saves capped progress at III, even after clearing the summit.
      if(p.bests.length===3&&prefs.bests[2])prefs.unlocked=finalStage;
      for(const k of ['mute','clock','slow','ghost'])prefs[k]=p[k]===true;
    }
  }catch{}
  const journeyComplete=()=>prefs.unlocked===finalStage&&!!prefs.bests[finalStage];
  const locked=i=>i!==finalStage&&i>prefs.unlocked;
  function store(){try{localStorage.setItem('kaze.v1',JSON.stringify(prefs))}catch{}}
  let mode='title',game,scene,fromGuide='title',lastTime=0,acc=0,raf=0;
  let touch=matchMedia('(pointer:coarse)').matches,notifyUntil=0,lastHint='',lastSeals=-1;
  let gamepad={},padOld={},previous={},ready=false,queued=null,hasPad=false;
  const canFullscreen=!!document.documentElement.requestFullscreen&&document.fullscreenEnabled!==false;
  // Keep overlays at display resolution. Only the scene buffer scales under load.
  let ceiling=1.5,windowStart=0,frames=0,late=0,good=0;
  function budget(now,dt){
    if(!windowStart)windowStart=now;
    if(dt>.025)late++;
    frames++;
    if(now-windowStart<1950)return;
    const fps=(frames-1)*1000/(now-windowStart);
    if(fps<54||late>frames*.1){
      good=0;
      if(canvas.width>1280){ceiling=1;resize()}
      else if(scene.enhance)scene.enhance=false;
      else if(fps<46&&canvas.width>1024){ceiling=.8;resize()}
    }else if(fps>58&&late<frames*.04&&++good>=2){
      if(!scene.reduced)scene.enhance=true;
      if(ceiling<1){ceiling=1;resize()}
      good=0;
    }
    frames=late=windowStart=0;
  }
  function resize(){
    const box=frame.getBoundingClientRect();
    $('ui').style.transform='scale('+box.width/1280+')';
    // Cap the back buffer to 1080p even on a 4K or high-DPI display.
    const factor=Math.max(.625,Math.min(ceiling,Math.round(box.width*devicePixelRatio/16)/80));
    const w=Math.round(1280*factor);
    if(canvas.width!==w){
      canvas.width=w;canvas.height=Math.round(720*factor);
      if(scene)scene.draw();
    }
  }
  resize();window.addEventListener('resize',()=>{ceiling=1.5;resize()});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    frame.addEventListener('pointermove',e=>{
      if(mode!=='title'||e.pointerType!=='mouse')return;
      const px=e.clientX/innerWidth-.5,py=e.clientY/innerHeight-.5;
      $('painting').style.transform='translate('+px*-12+'px,'+py*-8+'px) scale(1.022)';
    });
  }
  for(let i=0;i<19;i++){
    const el=document.createElement('b');
    el.className='leaf';
    el.style.cssText='left:'+(i*79.51%135)+'%;animation-duration:'+(10+i*17%11)+'s;animation-delay:-'+(i*11.33%19)+'s;opacity:'+(i%2?.83:.6)+';width:'+(i%4*.34+.6)+'%;background:'+['#a72810','#d13f12','#fa5e1b'][i%3];
    $('titleLeaves').append(el);
  }
  function settings(){
    $('sound').innerHTML=icon(prefs.mute?'quiet':'sound');
    $('sound').title=(prefs.mute?'Unmute':'Mute')+' (M)';
    $('sound').setAttribute('aria-label',prefs.mute?'Unmute':'Mute');
    $('full').hidden=!canFullscreen;$('full').innerHTML=icon(document.fullscreenElement?'shrink':'full');
    $('full').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen');
    $('timer').hidden=!prefs.clock;
    audio.mute(prefs.mute);
  }
  settings();document.addEventListener('fullscreenchange',()=>{resize();settings()});
  function clearInput(){
    pressed.clear();taps.clear();fingers.clear();gamepad={};
    for(const el of document.querySelectorAll('#touch .down'))el.classList.remove('down');
    document.activeElement?.blur();
  }
  function setMode(next){
    clearInput();mode=next;
    const inLevel=!['title','chapters'].includes(next)&&(next!=='guide'||fromGuide==='pause');
    frame.dataset.mode=next;frame.classList.toggle('playing',inLevel);
    $('tools').style.paddingRight=inLevel&&next!=='play'?'52px':'';
    $('hud').hidden=!inLevel;$('title').hidden=next!=='title';$('pause').hidden=next!=='play';
    veil.hidden=next==='play'||next==='title';
    $('touch').hidden=!touch||mode!=='play';
    $('begin').textContent=journeyComplete()?'Play Again':prefs.unlocked?'Continue':'Begin Journey';
    if(next==='play'){disconnected=false;lastTime=acc=frames=late=windowStart=0;requestFrame()}
    audio.pause(document.hidden||next==='pause'||(next==='guide'&&fromGuide==='pause'));
    if(veil.hidden)paper.replaceChildren();
    if(hasPad&&next!=='play')menuMove(1);
  }
  function dialog(type,tag,title,inside){
    paper.innerHTML='<div class="eyebrow">'+tag+'</div><h2 id="heading">'+title+'</h2>'+inside;
    setMode(type);
  }
  function showGuide(){
    if(mode!=='guide')fromGuide=mode;
    const screen=touch&&!hasPad;
    const key=s=>'<kbd>'+s+'</kbd>';
    const jump=screen?icon('jump'):key(hasPad?labels.jump:'Space');
    const attack=screen?icon('blade'):key(hasPad?labels.attack:'X or J');
    const run=screen?'← →':hasPad?key('Stick'):key('A')+key('D');
    dialog('guide',hasPad?controllerName+' controls':'Field guide','How to Play',
      '<p class="instructions">Lanterns save your place. Collect five motes in a row to summon a fox. Keep the streak going for extra tails at 15 and 30.</p>'+
      '<div class="guide">'+
      '<div><b>'+run+'</b>'+(hasPad?'Tilt to move or use the D-pad':'Run left or right'+(screen?'':' · or ← →'))+'</div>'+
      '<div><b>'+jump+'</b>Hold to jump higher</div>'+
      '<div><b>'+jump+(hasPad?key(labels.dash):'')+'</b>'+(hasPad?'Tap '+labels.jump+' at the jump’s peak or press '+labels.dash+' to dash.':'Press again in midair to wind dash.')+'</div>'+
      '<div><b>'+icon('wind')+'</b>Land or touch a blue crystal to refill your dash</div>'+
      '<div><b>'+(screen?icon('pause'):key(hasPad?labels.start:'Esc'))+'</b>Pause or change pace</div>'+
      (screen?'<div><b>'+icon('star')+'</b>Ride the updrafts to high ledges</div>':'<div><b>'+key(hasPad?labels.retry:'R')+'</b>Retry from the last lantern</div>')+
      '<h3>'+icon('dragon')+'Dragon’s Wake</h3>'+
      '<div><b>→</b>Hold right to run up walls. Jump over waves of fire.</div>'+
      '<div><b>'+attack+'</b>Cut the glowing seals with your wind blade.</div>'+
      '<p class="counter"><strong>Risky counter</strong> '+(hasPad?'Dash right through fire just before impact for double damage. Tap '+key(labels.dash)+' or jump and tap '+jump+' again while low.':'Jump just before impact, then tap '+jump+' again while low. Dash right through fire for double damage.')+'</p></div>'+
      button('back',(hasPad?key(labels.back):icon('back'))+' Back','back'));
  }
  function showChapters(){
    const row=names.map((name,i)=>{
      const r=prefs.bests[i];
      const status=locked(i)?icon('lock')+' Clear chapter '+numeral[i-1]:r?icon('seal')+r.seals+'/3 &nbsp; '+icon('star')+r.motes+' &nbsp; '+stamp(r.time):i===finalStage?icon('blade')+' Free the dragon':'Play chapter';
      return '<button class="stage" '+(locked(i)?'disabled':'')+' data-action="stage-'+i+'"><img alt="" src="'+images[['day','dusk','moon','storm'][i]].src+'"><b>'+numeral[i]+' · '+name+'</b><small>'+status+'</small></button>'
    }).join('');
    dialog('chapters','Path of the Fox','Chapters','<div id="levels">'+row+'</div>'+button('title',icon('back')+' Back','back'));
  }
  function pause(){
    const restore=mode==='pause'&&hasPad&&document.activeElement?.dataset.action;
    dialog('pause',disconnected?'Controller disconnected':'Chapter '+numeral[game.stage]+' · '+names[game.stage],'Paused',
      button('resume','Resume','brush')+button('restart','Restart Chapter')+button('guide','How to Play')+button('title','Title Screen')+
      (game.ghost?.available?button('ghost','Best ghost '+(prefs.ghost?'on':'off'),'alt'):'')+
      '<div class="options"><button data-action="clock" aria-pressed="'+prefs.clock+'">Timer '+(prefs.clock?'on':'off')+'</button>'+
      '<button data-action="slow" aria-pressed="'+prefs.slow+'">Pace '+(prefs.slow?'75%':'100%')+'</button>'+
      '<button data-action="sound" aria-pressed="'+!prefs.mute+'">Sound '+(prefs.mute?'off':'on')+'</button></div>');
    if(restore)paper.querySelector('[data-action="'+restore+'"]')?.focus();
  }
  function finish(){
    const {stage:i,seals,motes,deaths}=game,old=prefs.bests[i];
    const last=i===finalStage;
    // Best times include the real play time spent in assisted pace.
    const elapsed=game.clock;
    if(!old||elapsed<old.time)game.ghost?.save();
    const streak=Math.max(game.bestStreak,Number.isInteger(old?.streak)?old.streak:0);
    prefs.bests[i]={seals:Math.max(seals,old?.seals||0),motes:Math.max(motes,old?.motes||0),time:Math.min(elapsed,old?.time||Infinity),streak};
    // A standalone victory records the fight without skipping any story chapters.
    if(!last)prefs.unlocked=Math.max(prefs.unlocked,i+1);
    store();
    const sealsTotal=prefs.bests.reduce((n,r)=>n+(r?.seals||0),0);
    const list=[['Time',stamp(elapsed)],['Motes',motes+'/'+game.level.motes],[last?'Bindings':'Seals',seals+'/3'],['Retries',deaths]];
    const tag=last&&journeyComplete()?'Journey complete':'Chapter '+numeral[i]+' complete';
    dialog(last?'win':'clear',tag,last?'The Dragon Is Free':names[i],
      '<div class="results">'+list.map(([label,n])=>'<div><small>'+label+'</small>'+n+'</div>').join('')+'</div>'+
      '<p class="instructions">'+(game.bestStreak===game.level.motes?'Perfect trail': 'Mote streak '+game.bestStreak+' · Best '+streak)+
      (last?' · '+(sealsTotal===12?'All 12 seals restored.':sealsTotal+' of 12 seals restored.'):'')+'</p>'+
      button(last?'title':'next',last?'Title Screen':'Next Chapter','brush')+button('restart','Replay Chapter')+button('chapters','Chapters'));
  }
  function notice(msg,duration=1.35){
    text($('notice'),msg);notifyUntil=game.time+duration;
  }
  function event(type,x,y,v){
    scene.event(type,x,y,v);
    audio.sfx(type==='goal'&&game.stage===finalStage?'win':type,v);
    if(type==='seal')notice('Wind seal  ·  '+v+' / 3');
    if(type==='block')notice('Wait for the seal to glow',.8);
    if(type==='chip')notice(v+(v===1?' cut':' cuts')+' left',.8);
    if(type==='strike')notice('Binding cut  ·  '+v+' / 3');
    if(type==='freedom')notice('The dragon is free',2);
    if(type==='checkpoint')notice('Lantern lit');
    if(type==='crystal')notice('Wind dash ready',.68);
    if(type==='counter')notice('Counter  ·  Double damage',1.2);
    if(type==='foxfire')notice('Foxfire  ·  '+v+' in a row',1.35);
    if(type==='respawn'){notifyUntil=0;lastHint=''}
  }
  function start(i){
    if(locked(i))return;
    game=new KazeGame(i,event);game.clock=0;
    previous={};
    game.ghost=new KazeGhost(i,prefs.bests[i]?.time||null);game.ghostOn=prefs.ghost&&game.ghost.available;
    scene=new KazeWorld(canvas,images,game);
    lastHint='';lastSeals=-1;notifyUntil=0;
    $('attack').hidden=$('bindings').hidden=i!==finalStage;
    if(i===finalStage)notice('Free the dragon',3.5);
    $('chapter').textContent=numeral[i]+'  ·  '+names[i];
    $('pins').innerHTML=[game.level.start,...game.level.checkpoints,game.level.goal].map(p=>'<i style="left:'+progress(p.x)*100+'%"></i>').join('');
    audio.stage(i);setMode('play');audio.sfx('start');render();
  }
  function progress(x){
    const L=game.level;
    return Math.max(0,Math.min(1,(x-L.start.x)/(L.goal.x-L.start.x)));
  }
  function doAction(key){
    if(!ready&&key!=='sound'&&key!=='full'){queued=key;return}
    if(key.startsWith('stage-')){start(Number(key.slice(-1)));return}
    switch(key){
      case 'begin':start(journeyComplete()?0:prefs.unlocked);break;
      case 'restart':start(game.stage);break;
      case 'next':start(game.stage+1);break;
      case 'title':if(scene)audio.stage(0);scene=game=null;setMode('title');break;
      case 'chapters':showChapters();break;
      case 'back':if(fromGuide==='pause')pause();else setMode('title');break;
      case 'guide':showGuide();break;
      case 'pause':pause();break;
      case 'resume':setMode('play');break;
      case 'ghost':prefs.ghost=!prefs.ghost;game.ghostOn=prefs.ghost;store();pause();break;
      case 'slow':case 'clock':prefs[key]=!prefs[key];store();settings();pause();break;
      case 'sound':
        prefs.mute=!prefs.mute;store();settings();
        if(mode==='pause')pause();
        else document.activeElement?.blur();break;
      case 'full':
        if(canFullscreen)(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});
        document.activeElement?.blur();break;
    }
  }
  function hint(){
    const {player:p,level:L}=game;
    let kind='';
    for(const h of L.hints){
      const span=h.kind==='jump'?535:h.kind==='crystal'?1120:h.kind==='wall'?470:910;
      if(p.x>=h.x-8&&p.x<h.x+span)kind=h.kind;
    }
    if(game.boss?.hint)kind=game.boss.hint;
    if(!kind&&L.pickups.some(obj=>obj.kind==='crystal'&&obj.x>p.x-100&&obj.x<p.x+670))kind='chain';
    const id=kind+'/'+touch+hasPad;
    if(id===lastHint)return;
    lastHint=id;
    const key=s=>'<kbd>'+s+'</kbd>';
    const jump=key(touch?'↑':hasPad?labels.jump:'Space');
    const attack=touch?icon('blade'):key(hasPad?labels.attack:'X');
    const right=key(touch?'→':hasPad?'Stick →':'D');
    const wind=hasPad?jump+' again in air or '+key(labels.dash):jump+' again in midair';
    const prompts={
      jump:hasPad?key('Stick')+' Run <i></i> '+jump+' Jump <i></i> '+wind+' to dash':(touch?'← →':key('A')+key('D')+' or '+key('←')+key('→'))+' Run <i></i> Hold '+jump+' to jump at the edge',
      spikes:'Jump over the red spikes',
      dash:jump+' Jump <i></i> '+wind+' to wind dash',
      spring:'Run into the updraft to ride the wind',
      moving:'Moving ledges <i></i> Keep running as you jump',
      falling:'Cracked ledges crumble <i></i> Jump again quickly',
      crystal:'Dash to the blue crystal <i></i> Tap '+jump+' to dash again',
      chain:'Blue crystals refill wind <i></i> Tap '+jump+' to dash again',
      ward:attack+' Wind blade <i></i> Cut the glowing seal on foot or in the air',
      wall:'Hold '+right+' to run up the wall',
      bolt:'Lightning <i></i> Move out of the marked column',
      fire:jump+' Jump over fire <i></i> '+(hasPad?'Counter · '+key('→')+key(labels.dash)+' just before impact':'Counter · tap '+jump+' again while low'),
      roof:'The rooftops crumble <i></i> Keep jumping'
    };
    $('hint').hidden=!prompts[kind];$('hint').innerHTML=prompts[kind]||'';
  }
  function render(){
    scene.draw();
    const p=game.player;
    hint();$('notice').hidden=game.time>=notifyUntil;
    text($('count'),String(game.motes));
    if(lastSeals!==game.seals){
      lastSeals=game.seals;
      $('seals').innerHTML=[1,2,3].map(n=>icon('seal',n<=game.seals?'':'empty')).join('');
    }
    $('charge').classList.toggle('spent',!p.canDash);
    $('fill').style.transform='scaleX('+progress(p.x).toFixed(4)+')';
    $('track').classList.toggle('dim',p.y<138);
    if(prefs.clock)text($('timer'),stamp(game.clock));
    const pins=$('pins').children;
    pins[0].classList.add('on');
    game.level.checkpoints.forEach((pin,i)=>pins[i+1].classList.toggle('on',pin.active));
    if(mode==='play'&&game.done){pins[pins.length-1].classList.add('on');finish()}
  }
  const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'jump',ArrowUp:'jump',KeyW:'jump',KeyZ:'jump',KeyX:'attack',KeyJ:'attack'};
  // Keep even two short taps between frames. A re-press since the previous
  // tick needs one released tick before its rising edge reaches the game.
  function tap(k){
    taps.set(k,Math.min(k==='jump'||k==='attack'?2:1,(taps.get(k)||0)+1));
  }
  function held(k){
    const count=taps.get(k);
    if(count){
      if(previous[k])return false;
      taps.set(k,count-1);
      return true;
    }
    if(gamepad[k])return true;
    for(const value of pressed.values())if(value===k)return true;
    for(const value of fingers.values())if(value===k)return true;
    return false;
  }
  function input(){
    const right=held('right'),left=held('left');
    const move=right||left?Number(right)-Number(left):gamepad.move||0;
    const cmd={move,jump:held('jump'),dash:held('dash')};
    if(game.stage===finalStage)cmd.attack=held('attack');
    previous=cmd;
    return cmd;
  }
  function menuMove(offset){
    const els=[...(veil.hidden?$('menu'):paper).querySelectorAll('button:not(:disabled)')];
    const i=els.indexOf(document.activeElement);
    if(els.length)els[i<0?(offset>0?0:els.length-1):(i+offset+els.length)%els.length].focus();
  }
  function enter(){
    const el=document.activeElement;
    if(el?.tagName==='BUTTON'&&!el.hidden){el.click();return}
    const first=(veil.hidden?$('menu'):paper).querySelector('button:not(:disabled)');
    first?.click();
  }
  function back(){
    if(mode==='play')pause();
    else if(mode==='pause')doAction('resume');
    else if(mode==='guide')doAction('back');
    else if(mode!=='title')doAction('title');
  }
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    const code=e.code;
    if(!e.repeat){audio.unlock();controllerUI(false);if(touch&&code in keys){touch=false;$('touch').hidden=true}}
    if(['Tab','F5','F11','F12'].includes(code))return;
    if(code in keys||['Escape','Enter','KeyP','KeyM','KeyR','KeyF','ArrowDown'].includes(code))e.preventDefault();
    if(e.repeat)return;
    if(code==='KeyM')return doAction('sound');
    if(code==='KeyF')return doAction('full');
    if(code==='Escape'||code==='KeyP')return back();
    if(mode==='play'){
      if(code==='KeyR'){game.respawn();render();return}
      if(code==='Enter'&&document.activeElement.tagName==='BUTTON')document.activeElement.click();
      const k=keys[code];
      if(k){pressed.set(code,k);tap(k)}
    }else{
      if(code==='Enter'||code==='Space')enter();
      if(code==='ArrowUp'||code==='ArrowLeft'||code==='KeyW'||code==='KeyA')menuMove(-1);
      if(code==='ArrowDown'||code==='ArrowRight'||code==='KeyS'||code==='KeyD')menuMove(1);
    }
  });
  window.addEventListener('keyup',e=>pressed.delete(e.code));
  document.addEventListener('pointerdown',e=>{
    audio.unlock();
    if(e.pointerType==='touch'){touch=true;controllerUI(false);$('touch').hidden=mode!=='play'}
    const el=e.target.closest('[data-press]');
    if(!el||mode!=='play')return;
    e.preventDefault();el.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,el.dataset.press);tap(el.dataset.press);el.classList.add('down');
  });
  function fingerUp(e){fingers.delete(e.pointerId);e.target.closest('[data-press]')?.classList.remove('down')}
  document.addEventListener('pointerup',fingerUp);document.addEventListener('pointercancel',fingerUp);
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');
    if(el&&!el.disabled)doAction(el.dataset.action);
  });
  window.addEventListener('blur',()=>{clearInput();if(mode==='play'&&!testing)pause()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&mode==='play')pause();
    audio.pause(document.hidden||mode==='pause'||(mode==='guide'&&fromGuide==='pause'));
  });
  // Discover controllers already exposed at boot and ones that connect
  // later. With no controller present the title screen needs no frame loop.
  const standard={jump:'A',back:'B',attack:'X',retry:'Y',dash:'RB',start:'Menu'};
  const joystick={jump:'1',back:'2',attack:'3',retry:'4',dash:'6',start:'10'};
  let labels=standard,controllerName='',padSlot=-1,disconnected=false;
  function controllerUI(active){
    if(hasPad===active)return;
    hasPad=active;
    frame.classList.toggle('pad',active);
    if(active){
      touch=false;$('touch').hidden=true;
      if(mode!=='play'&&!document.activeElement?.matches('#menu button,#paper button'))menuMove(1);
    }
    if(mode==='guide')showGuide();
  }
  function pads(){
    try{return navigator.getGamepads?.()||[]}catch{return []}
  }
  function losePad(){
    if(padSlot<0)return;
    padSlot=-1;gamepad={};padOld={};
    $('controller').hidden=true;
    controllerUI(false);
    if(mode==='play'){disconnected=true;pause()}
  }
  function discover(){
    const list=pads();
    if(padSlot>=0){
      if(list[padSlot]&&list[padSlot].connected!==false)return;
      losePad();
    }
    for(let i=0;i<list.length;i++){
      const pad=list[i];
      if(!pad||pad.connected===false)continue;
      padSlot=i;
      const xbox=/x[ -]?box|xinput|045e/i.test(pad.id);
      labels=xbox||pad.mapping==='standard'?standard:joystick;
      controllerName=xbox?'Xbox':labels===standard?'Controller':'Joystick';
      text($('padName'),controllerName+' connected');
      text($('padSelect'),labels.jump);
      $('controller').hidden=false;
      controllerUI(true);
      if(disconnected&&mode==='pause')pause();
      disconnected=false;
      requestFrame();return;
    }
  }
  function analog(raw){
    const magnitude=Math.abs(raw);
    return magnitude<=.18?0:Math.sign(raw)*Math.min(1,(magnitude-.18)/.72);
  }
  function poll(){
    const pad=pads()[padSlot];
    if(!pad||pad.connected===false){losePad();discover();return}
    const b=i=>!!pad.buttons[i]?.pressed;
    const x=pad.axes[0]||0,y=pad.axes[1]||0;
    const move=b(14)||b(15)?Number(b(15))-Number(b(14)):analog(x);
    // Lower the release threshold to keep a tilted stick from flickering
    // between menu entries. Gameplay uses the full analog range.
    const s={left:b(14)||x<-(padOld.left ? .34 : .58),right:b(15)||x>(padOld.right ? .34 : .58),
      up:b(12)||y<-(padOld.up ? .34 : .58),down:b(13)||y>(padOld.down ? .34 : .58),
      jump:b(0),attack:b(2),dash:b(5),undo:b(1),retry:b(3),start:b(9),move};
    const fresh=k=>s[k]&&!padOld[k];
    if(fresh('jump')||fresh('attack')||fresh('dash')||fresh('undo')||fresh('retry')||fresh('start')||
       fresh('left')||fresh('right')||fresh('up')||fresh('down')||fresh('move')){
      audio.unlock();controllerUI(true);
    }
    if(mode==='play'){
      if(fresh('start'))pause();
      else if(fresh('retry'))game.respawn();
      else{
        gamepad.move=move;
        // Latch only action buttons first pressed in gameplay. A menu
        // confirmation held into the next mode must never launch a jump.
        for(const k of ['jump','attack','dash']){
          if(fresh(k)){gamepad[k]=true;tap(k)}
          else if(!s[k])gamepad[k]=false;
        }
      }
    }else{
      if(fresh('start')||fresh('jump'))enter();
      else if(fresh('undo'))back();
      else if(fresh('up')||fresh('left'))menuMove(-1);
      else if(fresh('down')||fresh('right'))menuMove(1);
    }
    padOld=s;
  }
  window.addEventListener('gamepadconnected',discover);
  window.addEventListener('gamepaddisconnected',e=>{
    if(!e.gamepad||e.gamepad.index===padSlot){losePad();discover()}
  });
  window.addEventListener('focus',discover);
  function tick(cmd){
    if(game.done)return;
    game.step(step,cmd);scene.tick(step);
    game.clock+=step/(prefs.slow?.75:1);
    game.ghost.tick(game.player,game.clock,game.dead,game.boss&&game.time-game.boss.cut<.32);
  }
  function requestFrame(){if(!raf&&!testing)raf=requestAnimationFrame(update)}
  function update(now){
    raf=0;
    if(ready&&padSlot>=0)poll();
    if(mode==='play'){
      const dt=lastTime?Math.min(.075,Math.max(0,(now-lastTime)/1000)):0;
      budget(now,dt);lastTime=now;acc+=dt*(prefs.slow?.75:1);
      while(acc>=step){tick(input());acc-=step}
      render();
    }
    if(mode==='play'||padSlot>=0)requestFrame();
  }
  Promise.all(['day','dusk','moon','cliff','tree','storm','dragon','ward','sunrise','guardian'].map(async key=>{
    const img=new Image();
    img.src=window.KAZE_ART?.[key]||'art/'+key+'.webp';
    await img.decode();images[key]=img;
  })).then(()=>{
    ready=true;setMode('title');discover();
    if(testing)window.qa={get game(){return game},get mode(){return mode},advance(batch){
      if(mode!=='play')return;
      for(const cmd of batch)tick(cmd);
      render();
    }};
    if(queued)doAction(queued);
  }).catch(error=>{
    $('error').hidden=false;$('error').textContent='Could not load the game. Open the complete KAZE.html file.';
    console.error(error);
  });
})();
