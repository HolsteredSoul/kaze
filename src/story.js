// The Lost Fleet. The page clock never advances the platform simulation.
(() => {
  'use strict';
  const pages=[
  [
    "The paper crane",
    "Seven nights after the wind died, a paper crane landed in Kaze’s palm.",
    "Her brother Ren had folded it. His ship had been missing for a year."
  ],
  [
    "The lost fleet",
    "Inside, six words in Ren’s hand. “Kaze, the sky swallowed our fleet.”",
    "A fleck of gold lifted off the page and flew toward the citadel."
  ],
  [
    "A chain of stars",
    "From the summit, Kaze heard iron scraping across the sky.",
    "Three chains stretched over the moon. At the far end, something breathed."
  ],
  [
    "The dragon’s bargain",
    "“Cut the three bindings,” the dragon said. “I’ll take you to the fleet.”",
    "Its throat glowed red. “When the chains pull tight, I can’t stop the fire.”"
  ],
  [
    "The sea of bells",
    "With its first free breath, the dragon swept Kaze down to the Bellwater.",
    "“Ring the bells. If your brother is out there, he’ll answer.”"
  ],
  [
    "The signal",
    "Two knocks. The signal Ren used to tap through their bedroom wall.",
    "His voice came through the bronze. “The sky gates are frozen. Bring a coal from the peak.”"
  ],
  [
    "The last crossing",
    "Kaze slipped an ember into the folds of Ren’s letter. The crane took flight.",
    "Three rings glowed above the clouds. Beyond the last, she saw a familiar red pennant."
  ],
  [
    "Home waters",
    "Two knocks on the rail. Kaze lowered her mask. Ren was home.",
    "At sunrise, the siblings held a new crane between them and let it go together."
  ]
];
  const {PI,cos,sin,min,max}=Math, tau=PI*2;
  const clamp=x=>max(0,min(1,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  function poly(c,fill,...xy){
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);
    c.closePath();c.fillStyle=fill;c.fill();c.stroke();
  }
  function glow(c,x,y,size,color='#ffc45a'){
    const g=c.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,color+'cb');g.addColorStop(.26,color+'64');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2);
  }
  // Folded paper. The two hinges lift with a shallow phase offset.
  function crane(c,t,s,gold=false){
    const white=gold?'#fff284':'#fff9df', edge=gold?'#ffc02e':'#9dd9e7';
    const shadow=gold?'#bc4819':'#446695',ink=gold?'#762918':'#142444';
    const wing=sin(t*8),y=69*wing;
    c.save();c.scale(s,s);c.lineJoin='round';c.lineWidth=1.65;c.strokeStyle=ink;
    poly(c,shadow,-18,4,-58,7-62*sin(t*8+.7),22,0);
    poly(c,edge,-85,-24,-19,-1,18,11,-12,15);
    poly(c,white,-85,-24,5,6,-27,5);
    poly(c,white,12,9,58,-40,85,-18,60,-25,26,10);
    poly(c,edge,21,6,58,-40,60,-25,26,10);
    poly(c,'#c62a1a',58,-40,85,-18,60,-25);
    poly(c,white,-34,0,2,-15,38,4,-4,22);
    poly(c,edge,-34,0,-4,22,-10,0);
    poly(c,white,-26,4,-48+wing*18,y-8,12,5);
    poly(c,edge,12,5,-48+wing*18,y-8,24,3);
    c.fillStyle='#be261c';c.beginPath();c.arc(3,10,4.8,0,tau);c.fill();
    c.restore();
  }
  function bird(c,t,x,y,s,gold=false,turn=0){
    c.save();c.translate(x,y);c.rotate(turn);
    glow(c,0,0,s*120,gold?'#ff9725':'#64edff');crane(c,t,s,gold);c.restore();
  }
  function cover(c,img,z,u,v){
    const s=max(1280/img.width,720/img.height)*z,w=img.width*s,h=img.height*s;
    c.drawImage(img,(1280-w)*u,(720-h)*v,w,h);
  }
  function chains(c,t,reveal){
    for(let j=0;j<3;j++){
      c.save();c.translate(645,303);c.rotate([-2.73,-.49,1.46][j]+.033*sin(t*2+j));
      const n=Math.ceil(17*reveal);
      for(let k=n;k>0;k--){
        const x=k*48-8,y=sin(k*.36+t*1.5)*7;
        c.save();c.translate(x,y);c.rotate(.04*cos(k*.36+t*1.5));
        c.beginPath();c.ellipse(0,0,32,k%2===0?13:4,0,0,tau);
        c.lineWidth=14;c.strokeStyle='#231222';c.stroke();
        c.lineWidth=10;c.strokeStyle='#b55229';c.stroke();
        c.lineWidth=4;c.strokeStyle='#ffce68';c.stroke();
        c.restore();
      }
      c.restore();
    }
  }
  function hoops(c,t,x,y,r){
    c.save();c.translate(x,y);c.rotate(t*.45);
    c.strokeStyle='#f6b649';c.lineWidth=5;c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
    c.strokeStyle='#ffffce';c.lineWidth=1.7;c.stroke();
    c.beginPath();c.arc(0,0,r*.89,0,tau);c.stroke();
    for(let k=0;k<16;k++){
      c.rotate(tau/16);poly(c,k%4?'#fbd962':'#ff692a',r-8,0,r,-5,r+(k%4?7:22),0,r,5);
    }
    c.restore();
  }
  function lanterns(c,t){
    for(let j=0;j<22;j++){
      const x=10+(j*173)%1290+42*sin(j+t*.87),y=800-((j*175+t*55)%980);
      const scale=.15+(j%6)*.14;
      c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(.13*sin(t+j*2));
      glow(c,0,0,109,'#ff9b24');
      c.fillStyle='#5c1917';c.fillRect(-16,-32,32,66);
      c.fillStyle='#ff6328';c.beginPath();c.roundRect(-24,-28,48,56,12);c.fill();
      c.fillStyle='#ffdd6b';c.beginPath();c.roundRect(-18,-28,36,56,11);c.fill();
      c.fillStyle='#ffeeb4';c.fillRect(-9,-27,18,54);
      c.fillStyle='#9639256b';for(let i=-20;i<=20;i+=8)c.fillRect(-23,i,46,1.6);
      c.restore();
    }
  }
  function dust(c,t,warm,leaves){
    c.save();
    for(let j=0;j<54;j++){
      const d=.2+(j%8)*.114;
      const x=(j*571.4+1800+t*100*d)%1440-80, y=730-((j*371.8+25*t*d+32*sin(j+t*.73))%795);
      c.globalAlpha=.56+.37*cos(t*2.3+j);
      if(leaves&&j%3===0){
        c.save();c.translate(x,y);c.scale(d,d);c.rotate(j+t*1.8);
        c.fillStyle=j%2?'#e63917':'#a6190c';
        c.beginPath();c.moveTo(-17,-2);c.quadraticCurveTo(1,10,21,-2);c.quadraticCurveTo(1,2,-17,-2);c.fill();c.restore();
      }else{
        c.fillStyle=warm?'#ffde71':'#a2f8ff';c.fillRect(x-1,y-1,3*d,3*d);
        if(j%5===0){c.fillStyle='#fffee3';c.fillRect(x-6*d,y,12*d,1);c.fillRect(x,y-9*d,1,18*d)}
      }
    }
    c.restore();
  }
  function onHand(c,a,t,u){
    const w=962+30*u,x=1280-w,y=21+10*u;
    c.drawImage(a.courier,x,y,w,.75*w);
    const p=ease(u*1.18-.15);
    const bx=x+w*.153-548*p,by=y+w*.395-186*p+sin(u*PI*2)*p*72;
    c.save();c.translate(bx,by);c.scale(-1,1);
    bird(c,.85*t,0,0,.93+p*.51,true,-.23*p);
    c.restore();
  }
  function dragon(c,a,t,u,calm){
    const img=calm?a.guardian:a.dragon;
    const w=(calm?1000:1080)+85*sin(u*PI*.7);
    const x=(calm?411:259)-140*u, y=4+17*cos(t*1.4)-(calm?45:0);
    c.drawImage(img,x,y,w,w*.588);
    glow(c,x+w*.294,y+w*.233,62+6*sin(t*3),calm?'#44deff':'#ff9221');
    if(!calm)glow(c,x+w*.22,y+w*.363,138+55*sin(t*2.25),'#ff901c');
  }
  // Only an explicit skip replaces the signal. Older journeys have no
  // crossing result and keep the original bell, dialogue and two knocks.
  const byCrane=(i,outcome)=>i===5&&outcome?.skippedRen===true;
  function message(c,a,t,later,u){
    // The same letter as in the opening comes in from sea, then leads
    // Kaze up toward the forge. Both shots can be scrubbed independently.
    const x=later?215+800*u:1150-830*u;
    const y=(later?430-240*u:327+60*cos(2*PI*u))+18*sin(t*3);
    const span=later?390-220*u:156+235*ease(u);
    if(!later){
      c.save();c.globalAlpha=.63;
      c.drawImage(a.cloud,715-880*u,124,995,340);c.restore();
    }
    glow(c,x,y,span*.84,later?'#ffad43':'#8de7fa');
    KazePaper.draw(c,{time:t,x,y,span,yaw:(later?0:PI)-.42*cos(t*1.2),
      pitch:later?.2:.06*cos(t*1.6),roll:.26*sin(2*t),flap:.8*sin(t*7.4)});
  }
  function shot(c,a,i,t,later,u,reduced,outcome){
    switch(i){
      case 1:
        cover(c,later?a.dusk:a.fleet,1.05+.045*u,.78-u*.46,.67);
        if(later)bird(c,t,45+1170*u,335+91*cos(u*5),.79+.36*sin(PI*u),true,.22*sin(t));
        break;
      case 2:
        cover(c,later?a.storm:a.moon,1.06,.5,.5);
        chains(c,t,ease(t/3));glow(c,645,303,228,'#f57828');
        {
          const k=Math.floor(t*24)%24;
          c.drawImage(a.ward,k%6*256,Math.floor(k/6)*256,256,256,482,140,326,326);
        }
        break;
      case 3:
        cover(c,a.storm,1.12,.8-u*.6,.4);
        dragon(c,a,t,u,false);
        if(later){
          for(let k=0;k<12;k++)glow(c,311+cos(t*4+k)*128,360+sin(t*4+k)*64,20,'#ff4f14');
        }
        break;
      case 4:
        cover(c,a.tide,1.08,.12+.58*u,.6);
        if(!later)dragon(c,a,t,u,true);
        else {lanterns(c,t);bird(c,t,90+1050*u,276+126*cos(4.5*u),.83,false,-.09)}
        break;
      case 5:
        cover(c,later?a.forge:a.tide,1.14,.24+.34*u,.6);
        if(byCrane(i,outcome)){
          message(c,a,t,later,u);
          break;
        }
        c.save();c.translate(later?929:803+18*u,301);
        if(later)c.scale(.91,.91);
        KazeBell.draw(c,t,reduced);
        c.restore();
        if(later)bird(c,t,105+568*u,390-197*u,.85,true,-.1);
        break;
      case 6:
        cover(c,later?a.fleet:a.stars,1.07,.14+.6*u,.37);
        if(!later)onHand(c,a,t,u);
        else{
          for(let k=2;k>=0;k--){
            const r=112-25*k,x=156+k*206,y=375-k*67;
            glow(c,x,y,r*1.48,'#ffa024');hoops(c,t+k,x,y,r);
          }
          bird(c,t,30+742*u,427-258*u,1.23-.78*u,true,-.32);
        }
        break;
    }
    dust(c,t,i!==1&&i!==4,i===3);
  }
  // A partial rescue takes priority over the route. Shortcuts can have no route.
  function full(outcome){
    if(!outcome||outcome.full===false)return false;
    if(outcome.total>0)return outcome.rescued>=outcome.total;
    // The current three route endings resolve the fleet. If no ending was
    // supplied, leave the light burning without assuming everyone returned.
    return outcome.full===true||['beacon','gale','neutral'].includes(outcome.route);
  }
  function duration(index){return index===0||index===7?44:11}
  function draw(canvas,art,index,time,reduced,outcome){
    const c=canvas.getContext('2d',{alpha:false}),later=time>=5.3;
    c.save();c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
    if(index===0)KazeIntro(c,art,time,reduced,outcome);
    else if(index===7)KazeHome(c,art,time,reduced,{...outcome,full:full(outcome)});
    else{
      const t=reduced?(later?8:3.35):time;
      const u=index===3?t/11:later?(t-5.3)/5.7:t/5.3;
      shot(c,art,index,t,later,u,reduced,outcome);
      if(!reduced){
        const wipe=1-clamp(Math.abs(time-5.3)*3.9);
        const alpha=max(1-clamp(time*3.1),clamp((time-10.58)*2.38),index===3?0:wipe);
        if(alpha>0){c.globalAlpha=alpha;c.fillStyle='#080f21';c.fillRect(0,0,1280,720)}
      }
    }
    c.restore();
  }

  // Only the six chapter transitions contain dialogue.
  function dialogue(i,outcome){
    return byCrane(i,outcome)?KazeLines[i].slice(1):KazeLines[i];
  }
  function caption(i,t,outcome){
    if(byCrane(i,outcome)&&t<5.3)return 'A paper crane carried Ren’s words through the fog.';
    if(i===5&&t<1.35)return '[Two knocks]';
    const cues=dialogue(i,outcome);
    for(let j=0;j<cues.length;j++){
      const [id,at,speaker,text]=cues[j];
      const end=min(cues[j+1]?.[1]??duration(i),at+max(3.05,(KazeVoices[id]?.duration??4)+.65));
      if(t>=at-.12&&t<end)return speaker+'  ·  '+text;
    }
    return '';
  }
  function mouth(i,t,speaker,o){
    for(const [id,at,name] of dialogue(i,o)){
      if(name!==speaker||t<at)continue;
      const lip=KazeVoices[id]?.mouth,frame=(t-at)*24;
      const k=Math.floor(frame);
      if(lip && k<lip.length){
        const a=parseInt(lip[k],16),b=parseInt(lip[k+1]||'0',16);
        return (a+(b-a)*(frame-k))/15;
      }
    }
    return 0;
  }
  // [time, sample, level, pan, playback rate]. The score owns the signal.
  const effects=[
    [],
    [[.1,'fold',.13],[5.4,'glass',.096,.3,1.5],[8.3,'gust',.064]],
    [[.2,'creak',.1],[2.4,'creak',.084,.2,.7],[8.7,'thunder',.13,-.1,1.5]],
    [[0,'thunder',.11],[5.4,'gust',.085],[8.6,'thunder',.096]],
    [[0,'gust',.11],[5.5,'surf',.095],[7.8,'glass',.081,.3,.8]],
    [[3.86,'glass',.09,.1,.68],[5.5,'gust',.048]],
    [[2.9,'fold',.18],[4.2,'gust',.11],[5.55,'glass',.092],[7.1,'glass',.082,.2,1.25],
      [8.58,'glass',.073,.4,1.5]],
    []
  ];
  // Short mono samples with deterministic noise, resonances and envelopes.
  // Only make the samples needed by the scene, then reuse them on replays.
  const samples=new Map();
  function foley(ctx,name){
    if(samples.has(name))return samples.get(name);
    const seconds={thunder:3.6,creak:.84,surf:4,gust:1.78,fold:.35,
      step:.21,glass:2.2,knock:.24}[name];
    const rate=24000,b=ctx.createBuffer(1,Math.round(seconds*rate),rate),data=b.getChannelData(0);
    let seed=737,rumble=0,hiss=0,wave=0,peak=.001;
    for(let j=0;j<data.length;j++){
      const t=j/rate,x=t/seconds;
      seed=Math.imul(1664525,seed)+1013904223|0;
      const n=seed/2147483648;
      rumble+=.027*(n-rumble);
      hiss+=.35*(n-hiss);
      wave+=.095*(hiss-wave);
      const s=t*tau;
      let v;
      switch(name){
        case 'thunder':
          v=(wave*Math.exp(-7*t)+rumble*(1.4+sin(s*2.71)*.44)+
            .09*sin(s*(81-12*t)))*Math.exp(-1.29*t);break;
        case 'creak':
          v=sin(PI*x)*(.24*hiss+sin(s*(209+105*x)+.7*sin(s*51))*(.6+.4*sin(s*32))+
            .33*sin(s*706+1.8*sin(s*37)));break;
        case 'surf':
          v=(rumble*2.2+wave+.25*hiss)*sin(PI*x)*(.65+.19*sin(s*.5)+.14*sin(s*1.2));break;
        case 'gust':
          v=(wave+rumble+.51*(hiss-wave)*sin(PI*x))*Math.pow(sin(PI*x),2.3);break;
        case 'fold':
          v=(n-hiss)*(.44+.52*sin(s*34))*(Math.exp(-29*t)+.64*Math.exp(-34*Math.abs(t-.14))+
            .48*Math.exp(-52*Math.abs(t-.206)));break;
        case 'step':
          v=(sin(s*(172-350*t))+.4*sin(s*356)+1.9*hiss)*Math.exp(-25*t);break;
        case 'knock':
          v=(sin(s*296)+.86*sin(s*623)+.61*sin(s*951)+.79*n*Math.exp(-95*t))*Math.exp(-27*t);break;
        case 'glass':
          v=(sin(s*784)+.47*sin(s*787)+.37*sin(s*1568)+.16*sin(s*3281))*Math.exp(-2.6*t);
      }
      data[j]=v*min(1,j/32,(data.length-j)/120);
      peak=max(peak,Math.abs(data[j]));
    }
    for(let j=0;j<data.length;j++)data[j]/=peak;
    samples.set(name,b);
    return b;
  }
  let playing;
  const decoded=new Map();
  function recording(ctx,id,base64){
    if(!decoded.has(id)){
      const bytes=Uint8Array.from(atob(base64),x=>x.charCodeAt(0));
      decoded.set(id,ctx.decodeAudioData(bytes.buffer).catch(error=>{
        // Keep captions and the rest of the soundtrack on codec failure.
        console.warn('Unable to decode KAZE audio',id,error);
        return null;
      }));
    }
    return decoded.get(id);
  }
  function stop(){
    if(!playing)return;
    const {ctx,bus,nodes}=playing;
    playing=null;
    const now=ctx.currentTime;
    const fade=ctx.state==='running'?.012:0;
    bus.gain.setTargetAtTime(0,now,.002);
    for(const node of nodes)node.stop(now+fade);
    if(!fade)bus.disconnect();
  }
  function sync(ctx,master,i,t,outcome){
    if(!ctx||!master||t>=duration(i))return stop();
    const key=byCrane(i,outcome)?'letter':i,zero=ctx.currentTime-t;
    if(playing && playing.ctx===ctx && playing.key===key &&
       Math.abs(playing.zero-zero)<.16)return playing.ready;
    stop();
    const bus=ctx.createGain();
    bus.connect(master);
    const session=playing={ctx,key,zero,bus,nodes:new Set()};
    function play(buffer,at,volume,pan=0,rate=1){
      if(!buffer||playing!==session)return;
      const start=zero+at,now=ctx.currentTime,offset=max(0,now-start)*rate;
      if(offset>=buffer.duration)return;
      const src=ctx.createBufferSource(),level=ctx.createGain();
      src.buffer=buffer;
      src.playbackRate.value=rate;
      level.gain.value=volume;
      src.connect(level);
      if(pan){
        const p=ctx.createStereoPanner();
        p.pan.value=pan;
        level.connect(p).connect(bus);
      }else level.connect(bus);
      session.nodes.add(src);
      src.onended=()=>session.nodes.delete(src);
      src.start(max(now,start),offset);
    }
    if(i===0||i===7){
      // Score and ambience are one stereo recording. Use the same clock and
      // cancellation path as speech, even if the player seeks during decode.
      session.ready=recording(ctx,i,KazeScore[i]).then(buffer=>play(buffer,0,1));
      return session.ready;
    }
    session.ready=Promise.all(dialogue(i,outcome).map(async ([id,at])=>{
      const clip=KazeVoices[id];
      if(clip && at+clip.duration>t)play(await recording(ctx,id,clip.data),at,.84);
    }));
    for(const [at,name,gain,pan,rate] of effects[i]){
      if(at+6>t)play(foley(ctx,name),at,gain,pan,rate);
    }
    return session.ready;
  }
  globalThis.KazeCrane={draw:crane};
  globalThis.KazeStory={pages,draw,duration,caption,mouth,sync,stop};
})();
