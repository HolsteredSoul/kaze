// Painted mountain layers and game objects. Distances are in 1280 x 720 world units.
(() => {
  'use strict';
  const {sin,cos,PI,min,max,abs}=Math, TAU=PI*2;
  const visible=(x,cam,pad=70)=>x>cam-pad && x<cam+1280+pad;
  const clamp=(x,a,b)=>max(a,min(b,x));
  const wrap=(x,n)=>x-n*Math.floor(x/n);
  const leaf=new Path2D('M0 12L-1 5 -7 6 -5 4 -11 0 -5 0 -8 -7 -2 -3 0 -11 2 -3 8 -7 6 0 11 0 6 4 8 6 1 5Z');
  const spark=new Path2D('M0 -12Q1 -2 10 0Q1 1 0 12Q-1 2 -10 0Q-2 -2 0 -12Z');
  function poly(c,fill,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function line(c,color,w,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
    c.lineWidth=w;c.strokeStyle=color;c.stroke();
  }
  function texture(w,h,fn){
    const canvas=document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    fn(canvas.getContext('2d',{willReadFrequently:true}));
    return canvas;
  }
  function glow(color,centre){
    return texture(128,128,c=>{
      const g=c.createRadialGradient(64,64,1,64,64,63);
      g.addColorStop(0,centre);g.addColorStop(.28,color+'88');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
  }
  const gold=glow('#ffab12','#fff8ba'),ice=glow('#27f7ff','#ebffff'),red=glow('#ff4221','#ffb21a');
  const fog=glow('#fffbef','#fff8efac');
  const mote=texture(128,128,c=>{
    c.translate(64,64);c.scale(2,2);c.drawImage(gold,-32,-32,64,64);
    c.rotate(PI*.25);
    c.fillStyle='#6e330e';c.fillRect(-7,-7,14,14);
    c.fillStyle='#ffec8a';c.fillRect(-6,-6,12,12);
    c.fillStyle='#ec8108';c.fillRect(-4.5,-4.5,9,9);
    c.rotate(-PI*.25);
    c.fillStyle='#fffcd7';c.scale(.51,.69);c.fill(spark);
  });
  // Paint light shafts and lanterns once, then animate only their placement.
  const beam=texture(420,512,c=>{
    const fade=c.createLinearGradient(0,0,0,512);
    fade.addColorStop(0,'#fffce0bc');fade.addColorStop(.52,'#ffedaa51');fade.addColorStop(1,'#fffce000');
    c.fillStyle=fade;
    for(const [x,w] of [[0,102],[114,13],[133,23],[180,56],[266,147]]){
      c.beginPath();c.moveTo(x*.72,0);c.lineTo((x+w)*.72,0);
      c.lineTo(x+w,512);c.lineTo(x,512);c.fill();
    }
  });
  const lamp=texture(128,154,c=>{
    c.drawImage(red,0,0,128,128);
    c.translate(64,64);
    c.fillStyle='#942a1b';c.fillRect(-11,-23,22,46);
    const g=c.createLinearGradient(-16,0,16,0);
    g.addColorStop(0,'#b72f1b');g.addColorStop(.46,'#fff3a6');g.addColorStop(1,'#f95323');
    c.fillStyle=g;c.beginPath();c.roundRect(-17,-20,34,40,13);c.fill();
    for(let i=-4;i<=4;i++)line(c,'#a824134d',1,-16,i*4,16,i*4);
    line(c,'#6e2217',2,0,22,0,28);poly(c,'#be3217',0,26,-3,42,3,42);
  });
  function atmosphere(c,t,cam,index){
    if(index===0){
      c.save();c.globalAlpha=.22+.045*sin(t*.9);
      c.transform(1,0,-.58,1,0,0);
      c.drawImage(beam,659-cam*.019+sin(t*.21)*28,-12,412,581);
      c.restore();
    }else if(index===2){
      for(let i=0;i<26;i++){
        const x=wrap(i*823-cam*.093,1360)-35,y=37+wrap(i*135,216);
        const s=max(0,cos(t*1.68+i)*.84);
        c.save();c.translate(x,y);c.scale(.46*s,.75*s);
        c.fillStyle='#e8ffff';c.fill(spark);c.restore();
      }
      const q=wrap(t,6);
      if(q<1){
        const x=1070-400*q,y=15+q*168;
        c.save();c.globalAlpha=sin(q*PI);c.drawImage(ice,x-22,y-22,44,44);
        poly(c,'#ddffffdd',x+1,y+1,x+177,y-74,x-1,y-1);c.restore();
      }
    }
  }
  // Ink streamers curl back toward the launch point. The trailing fox runs
  // through a short, fixed take-off cycle independent of the runner's pose.
  const windMask=new Path2D('M-22 -8L-43 -42Q-17 -36 -5 -23L0 -42L11 -17Q17 -11 35 -8L40 -4Q30 8 14 9L-15 25L-12 11L-39 18L-25 5L-43 -4Z');
  const windEye=new Path2D('M-9 -15Q0 -6 17 -5Q2 2 -9 -15 M-14 -10L-36 -31L-22 -11Z');
  const brushWave=texture(384,176,c=>{
    c.translate(332,88);
    const tint=c.createLinearGradient(-329,0,36,0);
    tint.addColorStop(0,'#1abfdf00');tint.addColorStop(.42,'#2ffbff9a');
    tint.addColorStop(.81,'#c7ffff');tint.addColorStop(1,'#ffffff');
    for(const side of [1,-1]){
      c.save();c.scale(1,side);
      c.fillStyle=tint;
      c.fill(new Path2D('M28 -2Q-13 -56 -135 -36Q-222 -20 -329 -72 Q-227 -13 -137 -25Q-26 -38 28 -2 M20 -11Q-24 -52 -151 -44Q-14 -59 20 -11 M-39 -14L-292 -2L-98 -12 L-238 -12Z'));
      c.fillStyle='#e6ffff';
      c.fill(new Path2D('M33 -1Q13 -37 -45 -39Q-1 -28 33 -1M-93 -25Q-149 -23 -200 -28Q-154 -19 -93 -25'));
      c.restore();
    }
  });
  function windRush(c,p,origin,age,extra){
    const q=age/.39,dir=origin.dir;
    const distance=clamp((p.x-origin.x)*dir,0,245);
    c.save();c.translate(origin.x,origin.y-26);c.scale(dir,1);
    c.globalAlpha=clamp((1-q)*1.36,0,1);
    c.drawImage(ice,distance-226,-49,307,96);
    if(extra){
      c.save();c.translate(4+q*42,0);c.scale(.32,.98);
      c.lineWidth=5*(1-q)+1;c.strokeStyle='#cbffff';
      c.beginPath();c.arc(0,0,31+57*q,.24,5.72);c.stroke();
      c.restore();
      c.drawImage(brushWave,distance-304,-78,371,156);
      c.save();c.translate(distance*.76-44,4-27*sin(q*PI));
      c.globalAlpha*=.92*sin(q*PI);
      c.fillStyle='#efffff';c.strokeStyle='#00a6c3';c.lineWidth=2.2;
      c.stroke(windMask);c.fill(windMask);c.fillStyle='#065073';c.fill(windEye);
      poly(c,'#21c9e3',-15,0,1,3,-25,12,-8,4);
      c.restore();
    }else c.drawImage(brushWave,distance-200,-49,244,98);
    c.restore();
  }
  const floatColors={stone:'#e8b76f',moving:'#90f9ff',falling:'#ff6843'};
  // Filling the rotating leaf path at phone scale can lose the accelerated
  // canvas on Iris Xe. Keep the shape and tint on the same CPU cache as motes.
  const leaves=['#a51d13','#e33b14','#e6ab3e','#d6faff'].map(color=>texture(32,32,c=>{
    c.translate(16,16);c.fillStyle=color;c.fill(leaf);
  }));
  function platform(c,p,t,art,stage,num){
    let {x,y,w,kind,shake}=p;
    if(stage===3){
      KazeRoofs.draw(c,p,t,num);
      return;
    }
    const m=x+w/2;
    if(kind==='moving'){
      const cx=p.baseX+w/2,cy=p.baseY+24;
      c.setLineDash([3,8]);
      line(c,'#101d31aa',4,cx-p.dx,cy-p.dy,cx+p.dx,cy+p.dy);c.setLineDash([]);
      for(const sign of [-1,1]){
        const a=cx+p.dx*sign,b=cy+p.dy*sign;
        poly(c,'#172237',a-7,b,a,b-7,a+7,b,a,b+7);
        poly(c,'#99ffff',a-3,b,a,b-3,a+3,b,a,b+3);
      }
    }
    if(!p.active)return;
    if(kind==='cliff'){
      // Keep the grass line consistent even when a cliff is very narrow.
      const h=max(740-y,w*.54),sx=w*1.02;
      c.save();
      c.translate(m,y);
      if(num%2)c.scale(-1,1);
      c.drawImage(art.cliff,0,0,1100,125,-sx/2,-51,sx,53);
      c.drawImage(art.cliff,0,124,1100,609,-sx/2,1,sx,h);
      c.restore();
      return;
    }
    const tint=floatColors[kind];
    c.save();
    c.translate(x+sin(t*94)*shake*5,y+shake*6);
    // Basalt voussoirs with an inlaid, gilt edge.
    c.save();
    c.beginPath(); c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w-6,29);
    for(let i=8;i>=0;i--) c.lineTo(9+(w-18)*i/8,36+sin(i*14+num)*7+(4-abs(i-4))*3.5);
    c.closePath();c.clip();
    c.drawImage(art.cliff,80,145+num%4*95,760,190,0,0,w,65);
    c.fillStyle='#06132869';c.fillRect(0,0,w,65);
    c.restore();
    c.fillStyle='#181c29';c.fillRect(0,-1,w,13);
    c.fillStyle=tint;c.fillRect(1,-1,w-2,3);c.fillRect(2,10,w-4,1);
    for(const edge of [9,w-14]){c.fillRect(edge,0,5,18);c.fillRect(edge-3,0,1,15)}
    if(kind==='falling'){
      for(let i=0;i<3;i++){
        const a=w*(.18+.3*i);
        line(c,tint,2+shake*2,a,0,a+10,14,a+5,17,a+21,38);
      }
    } else if(kind==='moving'){
      for(const side of [-1,1])for(let i=0;i<2;i++){
        const a=w/2+side*(12+i*9);
        line(c,tint,2,a,17,a+side*6,23,a,29);
      }
      c.drawImage(ice,w/2-45,29,90,24);
    } else {
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(w/2,13);c.quadraticCurveTo(w/2+side*w*.18,55,w/2+side*(w/2-12),13);
        c.strokeStyle='#bd884b';c.lineWidth=2;c.stroke();
        const a=w/2+side*w*.22;
        poly(c,'#fbe2ab',a-3,32,a+4,32,a+1,39,a+5,41,a,48,a-3,43,a-5,42);
      }
    }
    c.restore();
  }
  // Folded hunting kites. The bar and both margins are present at every
  // quality level. A dashed line is the warning, a solid core the strike.
  function hunters(c,g,cam,reduced){
    const {time:t,blade:b,player:p}=g;
    for(const k of g.kites){
      if(!k.hp||!visible(k.x,cam,120))continue;
      const age=k.awake===null?-1:t-k.awake;
      c.save();c.translate(k.x,k.y);
      if(age>=0){
        c.fillStyle=k.live?'#d22718bb':'#a4132845';
        c.fillRect(-22,-270,44,275);
        for(const sign of [-1,1])line(c,'#831522',3,sign*22,0,sign*22,-270);
        if(k.live){
          line(c,'#f63c1e',24,0,-270,0,0);
          line(c,'#ffe9a5',7,0,-270,0,0);
        }else{
          c.setLineDash([9,8]);
          line(c,'#ffdf86',5,0,-270,0,-3);
          c.setLineDash([]);
        }
        const f=k.live?(2.7-age)/1.85:age/.85;
        for(const d of [-1,1]){
          line(c,'#301628',9,0,-3,d*41,-3);
          line(c,k.live?'#ff753d':'#fff1a6',5,0,-3,d*41*f,-3);
        }
      }
      c.translate(0,-240+(reduced?0:6*sin(t*4)));
      const ink='#291932',paper=t-k.hit<.13?'#fffbe0':'#f2542b';
      for(const sign of [-1,1]){
        c.save();c.scale(sign,1);
        c.rotate(reduced?0:.11*sin(t*7));
        poly(c,ink,0,0,34,-28,79,-43,56,-4,28,14,38,37);
        poly(c,paper,8,0,39,-23,71,-37,33,10);
        poly(c,'#ffd576',13,0,69,-35,36,-10);
        poly(c,'#a12026',26,8,51,2,36,20);
        c.restore();
      }
      poly(c,ink,-28,-17,0,-9,28,-17,19,16,0,42,-19,16);
      poly(c,'#fff0be',-22,-10,0,3,22,-10,12,10,0,15,-12,10);
      poly(c,paper,-5,12,0,6,5,12,0,29);
      for(let i=0;i<k.armor;i++){
        const x=(i-(k.armor-1)*.5)*24;
        poly(c,ink,x,-58,x+12,-46,x,-34,x-12,-46);
        poly(c,i<k.hp?'#ffde68':'#785871',x,-54,x+8,-46,x,-38,x-8,-46);
      }
      c.restore();
    }
    if(b.strike&&t-b.cut<.18){
      c.save();c.globalAlpha=1-(t-b.cut)/.18;
      const cord=[p.x+16,p.y-35,(p.x+b.strike.x)/2,p.y-102,b.strike.x,b.strike.y-240];
      line(c,'#259cad',10,...cord);line(c,'#ffffde',4,...cord);
      c.restore();
    }
    if(b.target&&b.guard){
      poly(c,'#32182a',p.x,-102+p.y,p.x+16,p.y-84,p.x,p.y-66,p.x-16,p.y-84);
      poly(c,'#ffdc4d',p.x,-98+p.y,p.x+11,p.y-84,p.x,p.y-70,p.x-11,p.y-84);
    }
  }
  function hazards(c,L,cam,t){
    for(const s of L.spikes){
      if(!visible(s.x,cam,200))continue;
      const y=s.y;
      c.drawImage(red,s.x-25,y-42,s.w+50,64);
      for(let x=s.x;x<s.x+s.w-1;x+=28){
        poly(c,'#220e20',x-2,y+3,x+15,y-s.h-3,x+30,y+3);
        poly(c,'#fb482c',x+2,y,x+15,y-s.h,x+16,y-8);
        poly(c,'#ffe1b1',x+7,y-11,x+15,y-s.h,x+13,y-16);
        poly(c,'#ae1628',x+24,y-1,x+16,y-7,x+15,y-s.h);
      }
      line(c,'#e63122',4,s.x-3,y+1,s.x+s.w+3,y+1);
    }
    for(const {x,y,w,reed} of L.springs)if(visible(x,cam)&&(!reed||reed.lit)){
      const a=w/2;
      poly(c,'#172231',x-a-4,y+3,x-a+2,y-11,x+a-2,y-11,x+a+4,y+3);
      line(c,'#8cffff',3,x-a+6,y-9,x+a-6,y-9);
      c.drawImage(ice,x-79,y-89,158,135);
      for(let j=0;j<3;j++){
        const z=wrap(j*17+t*43,51),q=y-z-16;
        c.globalAlpha=1-z/57;
        line(c,'#076674',8,x-16,q,x,q-9,x+16,q);
        line(c,'#afffff',4,x-16,q,x,q-9,x+16,q);
      }
      c.globalAlpha=1;
      for(let j=0;j<11;j++){
        const z=wrap(j*89+t*132,120),a=x+sin(j*14+z*.027)*38;
        line(c,'#f7ffffc5',1.6,a,y-z,a+2,y-z-11);
      }
    }
  }
  function pickups(c,L,cam,t,playerX){
    for(const p of L.pickups){
      if(!visible(p.x,cam))continue;
      if(!p.active){
        if(p.kind==='mote'&&p.x>playerX-48){
          // A missed jump keeps the trail's outline on subsequent tries.
          c.save();c.translate(p.x,p.y);c.rotate(PI/4);
          c.lineWidth=3;c.strokeStyle='#45372163';c.strokeRect(-4,-4,8,8);
          c.lineWidth=1.5;c.strokeStyle='#ffe6a3c9';c.strokeRect(-4,-4,8,8);c.restore();
        }
        continue;
      }
      const wave=sin(t*3+p.x*.022);
      const x=p.x,y=p.y+wave*(p.kind==='mote'?3:5);
      if(p.kind==='mote'){
        const r=35+wave*1.6;
        c.drawImage(mote,x-r,y-r,2*r,2*r);continue;
      }
      c.save();c.translate(x,y);
      if(p.kind==='crystal'){
        c.drawImage(ice,-63,-63,126,126);
        poly(c,'#052941',0,-26,17,0,0,26,-17,0);
        poly(c,'#afffff',0,-23,14,0,0,23,-14,0);
        poly(c,'#0fadbe',0,-18,10,0,0,18,-10,0);
        poly(c,'#0a566c',-10,0,0,0,0,18);
        c.fillStyle='white';c.fill(spark);
        for(const k of [-1,1]){
          c.rotate(t*1.3+PI);
          line(c,'#bfffff',2,-6,-25,0,-31,6,-25);
          c.rotate(-t*1.3);
        }
      }else{
        c.drawImage(gold,-68,-68,136,136);
        c.rotate(.12*wave);
        poly(c,'#68240d',0,-28,24,0,0,28,-24,0);
        poly(c,'#ffda76',0,-26,21,0,0,26,-21,0);
        poly(c,'#9b230d',0,-21,17,0,0,21,-17,0);
        c.scale(1.2,1.3);c.fillStyle='#fff4a5';c.fill(spark);
        c.rotate(t*2);c.scale(.4,.4);
        c.translate(58,0);c.fill(spark);c.translate(-116,0);c.fill(spark);
      }
      c.restore();
    }
  }
  // Mark the alternate landings with warm light and the wind cuts in jade.
  const ink='#101b2d', brass='#ffbc56', silk='#fff1ad', jade='#75fff2';
  const streamer=new Path2D('M0 1 Q20 -7 43 4 T90 3 L69 14 L86 27 Q63 35 42 24 T0 23Z');
  const plume=new Path2D('M0 0 C-19 -6 -6 -19 -9 -29 L-3 -23 Q6 -30 2 -47 C20 -27 13 -24 13 -18 Q23 -23 17 -30 Q25 -7 0 0');
  const tip=new Path2D('M-14 -11 L1 0 -14 11 -7 0 Z M1 -11 L17 0 1 11 8 0 Z');
  function arrow(c,x,y,angle,color){
    c.save();c.translate(x,y);c.rotate(angle);
    c.strokeStyle=ink;c.lineWidth=4;c.stroke(tip);
    c.fillStyle=color;c.fill(tip);c.restore();
  }
  function flag(c,x,y,t,raised=true){
    c.save();c.translate(x,y);
    line(c,ink,6,0,1,0,-95);line(c,brass,2,-1,-6,-1,-97);
    c.translate(0,raised?-91:-44);c.transform(1,.12*sin(5*t),0,1,0,0);
    c.fillStyle='#d52a19';c.fill(streamer);
    c.lineWidth=1.8;c.strokeStyle=brass;c.stroke(streamer);
    poly(c,silk,8,9,16,3,24,9,16,16);
    line(c,silk,1.7,28,10,51,18,62,17);c.restore();
  }
  function resident(c,x,y,size,t,coat,step){
    c.save();c.translate(x,y);c.scale(size,size);
    for(const dir of [-1,1]){
      const foot=dir*(6+step*5);
      line(c,ink,5,dir*5,-18,foot,-1,foot-4,-1);
    }
    c.translate(0,-abs(step)*2);
    poly(c,ink,-11,-39,6,-39,16,-8,-16,-9);
    poly(c,coat,-10,-37,5,-37,13,-13,-13,-11);
    line(c,brass,2,-10,-36,6,-18);line(c,ink,5,-12,-24,8,-24);
    poly(c,'#efab72',-11,-49,-7,-36,2,-37,6,-50);
    poly(c,ink,-9,-51,7,-52,7,-34,-2,-37,-5,-48);
    poly(c,ink,-21,-45,-2,-58,18,-46);
    poly(c,brass,-18,-47,-2,-60,16,-48);
    line(c,'#b07740',1.5,-1,-57,-9,-48,2,-49,-1,-56);
    line(c,ink,6,0,-33,-11,-26,-21,-32);
    line(c,coat,4,0,-33,-10,-26,-19,-31);
    line(c,ink,2,-21,-34,-21,-22);
    c.translate(-21,-16);c.rotate(.15*sin(4*t));c.drawImage(lamp,-24,-24,48,58);
    c.restore();
  }
  function walkway(c,p,aqua){
    const w=p.w,color=aqua?jade:brass;
    c.save();c.translate(p.x,p.y);
    poly(c,ink,-1,0,w+1,0,w-6,15,w-24,25,24,25,6,15);
    const timber=c.createLinearGradient(0,3,0,17);
    timber.addColorStop(0,aqua?'#65c7bd':'#de6728');
    timber.addColorStop(1,aqua?'#135362':'#70192a');
    poly(c,timber,5,5,w-5,5,w-12,15,14,15);
    for(let x=19;x<w-13;x+=26){
      poly(c,ink,x-10,6,x+10,6,x,15);
      line(c,color,1,x-8,6,x,12,x+8,6);
    }
    line(c,color,2,18,18,w-18,18);
    line(c,color,4,0,1,w,1);line(c,'#fffddd',1.5,0,0,w,0);
    for(const x of [23,w-23]){
      poly(c,ink,x-9,0,x+9,0,x+6,21,x,31,x-6,21);
      poly(c,color,x-6,3,x+6,3,x,22);
      poly(c,ink,x,5,x+3,9,x,13,x-3,9);
    }
    c.restore();
  }
  function wick(c,lit,t){
    c.drawImage(lit?gold:red,-58,-62,116,116);
    line(c,ink,9,0,30,0,-2);line(c,brass,3,-1,24,-1,6);
    poly(c,ink,-27,-5,27,-5,14,12,-14,12);
    poly(c,'#be3623',-20,-4,20,-4,11,7,-11,7);
    line(c,brass,3,-25,-4,25,-4);line(c,silk,2,-18,30,18,30);
    if(lit){
      c.translate(-2,-5);c.scale(1,.96+.1*sin(t*7));c.fillStyle='#ff7a17';c.fill(plume);
      c.scale(.63,.79);c.fillStyle='#fffed4';c.fill(plume);
    }else{
      line(c,ink,4,0,-4,0,-14);
      c.translate(0,-15);c.fillStyle=silk;c.fill(spark);
    }
  }
  // Tall shutter leaves part to either side of the dash. The smoke vents
  // have a circular throat instead, with a diamond at the gust refill.
  function shutter(c,vent,recharge,open){
    c.drawImage(ice,-83,-85,166,170);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      if(vent){
        c.beginPath();c.arc(0,0,48,-PI*.5,PI*.5);
        c.strokeStyle=ink;c.lineWidth=12;c.stroke();
        c.strokeStyle=jade;c.lineWidth=4;c.stroke();
        c.strokeStyle=brass;c.lineWidth=3;c.beginPath();c.arc(0,0,56,-.9,.9);c.stroke();
        poly(c,ink,0,-55,8,-45,0,-35,-8,-45);
        poly(c,jade,0,-51,5,-45,0,-39,-5,-45);
      }else{
        c.translate(35*open,0);
        poly(c,ink,1,-48,34,-54,34,54,1,48);
        poly(c,'#0e595d',4,-43,31,-47,31,47,4,43);
        for(let y=-40;y<43;y+=10)line(c,'#57cab6',1.5,6,y,29,y-1);
        line(c,brass,2,3,-46,3,46);
        poly(c,ink,3,-17,20,0,3,17);
        line(c,brass,2,4,-12,15,0,4,12);
        line(c,jade,2,6,-5,10,0,6,5);
        poly(c,ink,-1,-52,46,-67,35,-46,-1,-43);
        line(c,jade,3,1,-49,39,-60);
      }
      c.restore();
    }
    if(recharge){
      poly(c,ink,0,-31,18,0,0,31,-18,0);
      poly(c,jade,0,-26,14,0,0,26,-14,0);
      poly(c,'#0092ac',0,0,14,0,0,23);
      poly(c,'#ffffff',0,-23,1,8,-11,-2);
    }
  }
  // The same bronze casting that appears in the story, on a short yoke.
  function chime(c,lit,age,t,deck){
    c.drawImage(lit?gold:ice,-76,-76,152,152);
    if(deck)for(const side of [-1,1]){
      const x=side*32;
      line(c,ink,7,x,-57,x,30);
      line(c,'#bd4329',4,x,-57,x,30);
      line(c,brass,3,x-5,26,x+5,26);
      // A matched pair of blue ribbons, unlike the red rising lifts.
      c.save();c.translate(x,-57);c.scale(side,1);
      c.rotate(-.12-.09*sin(t*4+side)-(lit?.56:0));
      poly(c,ink,-7,1,7,1,11,54,3,47,-4,57);
      poly(c,'#1373ca',-5,2,5,2,9,49,3,44,-2,52);
      line(c,'#9ffffc',2,3,3,6,37);
      poly(c,silk,0,14,5,21,1,28,-3,21);
      c.restore();
    }
    c.save();c.translate(0,-59);
    c.rotate(.04*sin(t*3)+.37*sin(19*age)*max(0,1-age/.7));
    const size=deck ? .148 : .117;
    c.translate(0,54);c.scale(size,size);KazeBell.draw(c,0,true);c.restore();
    poly(c,ink,-46,-68,0,-62,46,-68,35,-54,-35,-54);
    line(c,brass,2,-43,-65,0,-60,43,-65);line(c,'#c8371a',3,-35,-56,35,-56);
    if(lit)c.drawImage(gold,-44,-32,88,74);
  }
  // The second signal reaches the distant ship. The pennant answers
  // without granting Ren's rescue or sounding his later two knocks.
  const pennant=['#103d91','#167dde','#64eaff'];
  function distantSail(c,art,g,reduced){
    const age=g.time-g.crossing.at;
    if(age>=4.1)return;
    const rise=reduced?1:clamp((age-.12)/.66,0,1);
    const t=reduced?1:g.time;
    c.save();c.globalAlpha=rise*clamp((4.1-age)*1.45,0,1);
    c.translate(reduced?798:942-68*age,312+4*sin(2*t));c.scale(.78,.78);
    c.drawImage(fog,-262,-28,495,155);
    c.drawImage(art.ship,-131,-174,255,255);
    const mast=-71-88*rise;
    c.drawImage(ice,-78,mast-72,158,146);
    KazeSea.silk(c,3,mast,t,144,15,.12,pennant);
    c.drawImage(gold,-21,mast-24,49,49);
    c.drawImage(fog,-190,5,414,95);
    c.restore();
  }
  function stairway(c,state,t,age){
    // A family on the far side of the broken roof waits for the last light.
    c.save();c.translate(4570,343);
    for(let j=0;j<17;j++){
      const x=j*24,y=max(0,j-4)*11;
      line(c,'#181829',13,x,y,x+25,y);
      line(c,'#c78c52',2,x,y-6,x+25,y-6);
      if(j%3===0){
        line(c,'#17182d',5,x,y-23,x,y+14);
        line(c,brass,2,x-3,y-22,x+3,y-22);
      }
    }
    line(c,ink,4,0,-19,96,-19,395,118);
    line(c,'#db8748',1.4,0,-21,96,-21,395,116);
    for(let i=0;i<3;i++){
      const q=state.helped?clamp(age-i*.14,0,1.84)/1.84:0;
      const x=89-i*34+q*300,y=max(0,Math.floor(x/24)-4)*11;
      c.save();c.translate(x,y-6);
      if(state.helped)c.scale(-1,1);
      resident(c,0,0,i===1?.62:.93,t,i===1?'#df4d25':'#298388',q>0&&q<1?sin(16*t+i):0);
      c.restore();
    }
    c.restore();
  }
  // Follow the animated jaw rather than the camera. The veil pulls apart
  // above the dragon's muzzle as the last vent or shutter opens.
  function clearSmoke(c,g,dragon,reduced){
    const {helped,at}=g.crossing;
    const x=g.player.x,fade=clamp(min((x-3280)/270,(5600-x)/520),0,1);
    const q=helped?(reduced?1:clamp((g.time-at)/.82,0,1)):0;
    if(!fade||q===1)return;
    const t=reduced?0:g.time;
    c.save();c.translate(dragon.mx+39,dragon.my-61);
    c.globalAlpha=.67*fade*(1-q);
    for(let i=0;i<6;i++){
      const side=i%2?1:-1;
      const u=side*(13*i+q*333)+sin(t*1.9+i)*36,v=-29+10*i+9*cos(t+i);
      c.drawImage(fog,u-169,v-60,338,120);
    }
    c.restore();
  }
  function crossingArt(c,g,cam,realm,reduced,companions){
    const state=g.crossing,wake=g.stage===3;
    if(wake&&(!g.seals||cam<2090||cam>5180))return;
    if(!wake&&(cam<1700||cam>4130))return;
    const {targets,platforms,progress,route}=state;
    const t=reduced?0:g.time, age=reduced?3:g.time-state.at;
    c.save();c.lineJoin='round';
    if(wake){
      // Mark an early takeoff, far enough from the lip to land on the
      // wooden walk. The ordinary gold arc at the edge remains playable.
      if(!state.engaged){
        c.drawImage(gold,3400,478,200,104);
        line(c,brass,4,3415,535,3575,535);
        arrow(c,3500,499+4*sin(5*t),-PI/2,silk);
      }
      if(state.aid!=='gale')stairway(c,state,t,age);
      else if(route==='smoke'&&progress){
        // White streamers curl out of the lit brazier through both openings.
        for(let j=0;j<19;j++){
          const u=wrap(j/19+t*.39,1),x=3740+583*u,y=359-166*(1-(1-u)**3)+9*sin(18*u+t);
          c.globalAlpha=.54*(state.helped?max(0,1-age):1);
          c.drawImage(fog,x-64,y-25,128,55);
        }
        c.globalAlpha=1;
      }
      for(const s of platforms)if(s.active)walkway(c,s,state.aid==='gale');
    }else{
      if(!progress)arrow(c,3133,288+3*sin(4*t),route==='mist'?-.76:.86,route==='mist'?jade:silk);
      for(const s of platforms)realm.platform(c,s,t);
      if(route==='ferry')companions?.haul(c);
    }
    for(let i=0;i<targets.length;i++){
      const {x,y,kind,action,deck}=targets[i];
      if(!visible(x,cam,164)||deck&&!deck.active)continue;
      if(wake&&!state.engaged&&i>0)continue;
      const lit=i<progress,elapsed=i===progress-1?age:10;
      c.save();c.translate(x,y);
      if(i>progress)c.globalAlpha=.7;
      if(kind==='wick')wick(c,lit,t);
      else if(kind==='pennant')flag(c,0,32,t,lit);
      else if(kind==='bell')chime(c,lit,elapsed,t,deck);
      else shutter(c,kind==='vent',kind==='vent'&&i===1,lit?min(1,elapsed*5):0);
      c.restore();
      if(!lit&&action==='dash')arrow(c,x-47+4*sin(t*5),y,0,jade);
      if(elapsed<.86){
        c.save();
        for(let k=0;k<3;k++){
          const u=(elapsed-k*.11)/.64;
          if(u<0||u>1)continue;
          c.globalAlpha=1-u;c.beginPath();c.arc(x,y,22+u*(state.signal?270:132),0,TAU);
          c.lineWidth=4-3*u;c.strokeStyle=k===1?jade:silk;c.stroke();
        }
        c.restore();
      }
    }
    c.restore();
  }
  // Camera motion, trails and transient particles advance on simulation ticks.
  class Landscape {
    constructor(canvas,art,game){
      this.canvas=canvas;this.art=art;this.g=game;this.c=canvas.getContext('2d',{alpha:false});
      this.cam=0;this.land=0;this.stride=0;this.shake=0;this.flash=0;
      this.bits=[];this.ghosts=[];this.nextTrail=0;this.nextDust=0;
      this.pulls=[];
      this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.pose={};
      this.enhance=!this.reduced;
      this.bg=[art.day,art.dusk,art.moon,art.storm,art.tide,art.forge,art.stars][game.stage];
      this.realm=game.stage>=7?new KazeWindWorld.Realm(game,art,{ice,gold},this.reduced):
        game.stage>=4?new KazeRealms(game,{ice,gold,red,fog,lamp,ship:art.ship}):null;
      this.dragon=game.stage===3?new KazeDragon(art,{ice,gold,red}):null;
      this.companions=this.realm&&game.stage<7?KazeCompanions.create(game,art,{ice,gold,red,fog},this.reduced):null;
      this.rush={time:-1,x:0,y:0,dir:1};
      this.flock={x:game.player.x-92,y:game.player.y-12,alpha:0,rank:1,dir:1};
    }
    burst(x,y,n,color,force,kind=0){
      for(let j=0;j<n && this.bits.length<105;j++){
        const life=.28+Math.random()*.47;
        this.bits.push({x,y,vx:(Math.random()-.5)*force*2,vy:-(Math.random()-.08)*force,
          size:1.2+Math.random()*3.1,life,total:life,color,kind});
      }
    }
    event(type,x,y,v){
      const cream='#ffdfa3',sky='#a0fffa';
      switch(type){
        case 'reed':case 'song':
          if(!this.reduced)this.burst(x,y,type==='song'?42:29,type==='song'?cream:sky,258,1);
          break;
        case 'chime':case 'allies':case 'signal':
          if(!this.reduced)this.burst(x,y,type==='chime'?16:34,type==='allies'?cream:sky,206,1);
          break;
        case 'escort':case 'rescue':case 'gale':
          if(this.enhance&&!this.reduced)
            this.burst(x,y,type==='escort'?12:24,type==='gale'?'#7dffda':cream,208,1);
          break;
        case 'ward':this.pull(x,y,cream);break;
        case 'jump':this.burst(x,y-2,10,cream,108);break;
        case 'land':this.land=min(v/750,1);this.burst(x,y-3,Math.ceil(this.land*13),cream,140*this.land);break;
        case 'dash':
          Object.assign(this.rush,{time:this.g.time,x,y,dir:v});
          this.burst(x,y-26,17,sky,223,1);break;
        case 'launch':this.burst(x,y,32,cream,325,1);break;
        case 'flock':
          if(v===5){this.flock.x=x;this.flock.y=y-29}
          this.flock.rank=v>=30?5:v>=15?3:1;
          this.burst(this.flock.x,this.flock.y-25,26,sky,182,1);break;
        case 'bell':this.burst(x,y,21,sky,178,1);break;
        case 'vent':this.burst(x,y-6,9,'#ff9b32',254,1);break;
        case 'ring':this.burst(x,y,32,sky,245,1);break;
        case 'nova':this.burst(x,y,42,cream,440,1);this.flash=.17;break;
        case 'thunder':this.burst(x,y,29,sky,365,1);this.shake=6;break;
        case 'counter':this.burst(x,y,43,sky,373,1);this.shake=8;break;
        case 'twin':case 'parry':case 'splitter':
          if(!this.reduced)this.burst(x,y,type==='twin'?12:29,type==='splitter'?sky:cream,254,1);
          break;
        case 'wall':this.burst(x,y,11,sky,205,1);break;
        case 'roar':this.shake=5;break;
        case 'block':this.burst(x,y,14,'#ff4510',180,1);break;
        case 'cutThread':this.burst(x,y,23,cream,222,1);break;
        case 'chip':this.burst(x,y,21,sky,230,1);this.shake=3;break;
        case 'flame':this.burst(x,y,31,'#ff8c1c',335,1);this.shake=4;break;
        case 'strike':this.burst(x,y,65,cream,490,1);this.shake=9;this.flash=.20;break;
        case 'freedom':this.burst(x,y,44,'#ffe563',420,1);this.flash=.30;break;
        case 'spring':this.burst(x,y-12,20,sky,320,1);break;
        case 'checkpoint':case 'seal':case 'goal':this.burst(x,type==='seal'?y:y-48,38,'#ffca5b',280,1);break;
        case 'mote':
          if(this.g.path?.until>this.g.time)this.pull(x,y,'#7dffda');
          this.burst(x,y,7,'#ffbd32',108,1);break;
        case 'crystal':this.burst(x,y,23,sky,190,1);break;
        case 'fall':this.burst(x,y,28,'#362b31',245,2);break;
        case 'death':this.pulls.length=0;this.burst(x,y-29,36,'#fa3219',250);this.shake=9;this.flash=.24;break;
        case 'respawn':this.rush.time=-1;this.cam=this.target();this.bits.length=this.ghosts.length=0;this.shake=0;this.flash=.11;this.land=1;this.burst(x,y-8,15,cream,145);break;
      }
    }
    pull(x,y,color){
      if(this.enhance&&!this.reduced&&this.pulls.length<6)
        this.pulls.push({x,y,color,t:this.g.time});
    }
    target(){
      const g=this.g,b=g.boss;
      if(b?.arena)return b.arena.x;
      const x=clamp(g.player.x-376,0,g.level.width-1280);
      // Ease into each duel while the player crosses the last gap.
      const a=b&&g.level.arenas[g.seals];
      if(a&&x>a.x-800)return min(a.x,x+(x-a.x+800)*.50);
      return x;
    }
    tick(dt){
      const p=this.g.player,t=this.g.time;
      this.cam+=(this.target()-this.cam)*(1-Math.exp(-dt*12));
      const flock=this.flock;
      const active=this.g.streak>=5;
      flock.alpha=clamp(flock.alpha+dt*(active?4:-6),0,1);
      if(active){
        flock.dir=p.facing;
        flock.x+=(p.x-84*flock.dir-flock.x)*(1-Math.exp(-dt*10));
        flock.y+=(p.y-12+6*sin(t*4.3)-flock.y)*(1-Math.exp(-dt*9));
        if(this.enhance&&t>=(flock.next||0)){
          this.burst(flock.x-25*flock.dir,flock.y-29,1,this.g.goldPaper?'#ffe598':'#c2fffd',52,1);
          flock.next=t+.065;
        }
      }
      this.land=max(0,this.land-dt/.22);this.shake=max(0,this.shake-dt*45);this.flash=max(0,this.flash-dt);
      if(p.grounded){
        this.stride+=abs(p.vx)*dt;
        if(abs(p.vx)>225&&t>=this.nextDust&&!this.g.dead){
          this.burst(p.x-p.facing*11,p.y-4,2,'#ffde91',84);this.nextDust=t+.064;
        }
      }
      if(p.dashing && t>=this.nextTrail && !this.g.dead && this.enhance){
        this.ghosts.push({x:p.x,y:p.y,t,facing:p.facing});this.nextTrail=t+.042;
      }
      while(this.ghosts.length&&this.ghosts[0].t<t-.19)this.ghosts.shift();
      while(this.pulls.length&&this.pulls[0].t<t-.16)this.pulls.shift();
      const bits=this.bits;
      for(let i=bits.length-1;i>=0;i--){
        const a=bits[i];
        if((a.life-=dt)<0){bits[i]=bits[bits.length-1];bits.pop();continue}
        a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=dt*(a.kind===2?1500:a.kind?184:390);
      }
    }
    sky(c,t,cam){
      const {stage,level}=this.g;
      if(stage>=7)return this.realm.sky(c,t,cam,this.enhance);
      const w=this.bg.width*733/this.bg.height;
      const offset=(w-1280)*(.13+.87*cam/(level.width-1280));
      const freed=this.g.boss?.free;
      const dawn=freed>=0?clamp((t-freed)*1.32,0,1):0;
      if(dawn<1)c.drawImage(this.bg,-offset,-6,w,733);
      if(dawn>0){
        c.globalAlpha=dawn;
        c.drawImage(this.art.sunrise,-max(0,cam-level.arenas[2].x)*.068,-6,w,733);
        c.globalAlpha=1;
      }
      if(this.realm){
        this.realm.sky(c,t,cam,this.enhance,offset,w);
        if(stage===4&&this.g.crossing?.signal)distantSail(c,this.art,this.g,this.reduced);
        return;
      }
      if(this.dragon){
        this.dragon.sky(c,this.g,cam,offset,this.enhance);
        return;
      }
      // No second full-screen color pass. Each landscape already carries its own palette.
      // The ropes and letters in the citadel hang in dead air.
      if(stage!==1)for(let k=0;k<(this.enhance?8:4);k++){
        const x=wrap(671*k-cam*.25-t*(40+3*k),1950)-470,y=wrap(k*193,440)+120;
        c.globalAlpha=.4;c.drawImage(fog,x,y,420,56);
        line(c,'#fff8e5',1.2,x+140,y+36,x+329,y+35,x+387,y+33);
      }
      c.globalAlpha=1;
      if(this.enhance)atmosphere(c,t,cam,stage);
      if(stage===0)for(let i=0;i<7;i++){
        const x=wrap(355+t*38+i*35-cam*.106,1640)-145,y=186+sin(i*13)*32+sin(i*17+t*.82)*16;
        const d=sin(t*4+i)*7;
        poly(c,'#211e27ba',x-10,y-d,x-4,y-d*.6-1,x,y,x+4,y-d*.6-1,x+11,y-d-2,x+6,y-d*.4,x,y+3,x-3,y-d*.3);
      }
      // Partially obscured maple crowns move faster than the distant mountains.
      const img=this.art.tree;
      for(let j=0;j<3;j++){
        const x=wrap(815*j-90-cam*.49,2445)-895,y=596+sin(j*35)*55;
        c.globalAlpha=stage===2?.25:.46;
        c.drawImage(img,x,y,665,320);
        c.globalAlpha=.74;c.drawImage(fog,x-160,y+8,870,280);
      }
      c.globalAlpha=1;
      const time=this.reduced?0:t;
      if(stage===1)KazeTraces.citadel(c,cam,time,.775*w-offset,gold);
      if(stage===2)KazeTraces.summit(c,cam,time,.585*w-offset,this.art,red);
    }
    wind(c,t,cam,front){
      if(this.dragon||this.g.stage===1)return;
      if(this.realm){
        if(front)this.realm.near(c,t,cam,this.enhance);
        return;
      }
      const n=this.enhance?(front?13:40):(front?5:17),stage=this.g.stage;
      const night=stage===2;
      for(let i=0;i<n;i++){
        const k=(front?i+49:i),scale=(front?.66:.29)+.2*sin(k*173);
        const x=wrap(716.13*k-cam*(front?1.27:.57)-t*(46+scale*136)+35*sin(t*1.3+k),1410)-60;
        const y=wrap(k*115.73+t*(22+37*scale)+21*cos(t*1.9+k),816)-42;
        if(front&&abs(x+cam-this.g.player.x)<75&&abs(y-this.g.player.y+32)<80)continue;
        c.save();c.translate(x,y);
        if(night&&i%4){
          c.fillStyle='#edffffc4';c.beginPath();c.arc(0,0,3*scale,0,TAU);c.fill();
        }else{
          c.rotate(k*56+t*(1+scale));c.scale(scale,scale*(.2+.8*sin(9*k+t*2.6)));
          c.drawImage(leaves[i%3?i%2:night?3:2],-16,-16);
        }
        c.restore();
      }
    }
    draw(){
      const {c,g,art,cam}=this,L=g.level,t=g.time,p=g.player;
      const scale=this.canvas.width/1280;
      c.setTransform(scale,0,0,scale,0,0);
      this.sky(c,t,cam);
      this.wind(c,t,cam,false);
      c.save();
      const shake=this.reduced?0:this.shake;
      // The player remains controllable through the opening camera move.
      if(this.enhance&&t<1.2&&!this.dragon){
        const zoom=1+.27*(1-t/1.2)**3;
        c.translate(250,505);c.scale(zoom,zoom);c.translate(-250,-505);
      }
      c.translate(-cam+shake*cos(t*182),shake*sin(t*136));
      if(this.dragon){
        this.dragon.behind(c,g,cam,this.enhance);
        if(g.seals===1&&g.crossing.aid==='gale')clearSmoke(c,g,this.dragon,this.reduced);
      }
      this.companions?.behind(c,cam);
      if(cam<585){
        if(!this.dragon&&!this.realm)c.drawImage(art.tree,-123,152,635,392);
        c.save();c.translate(106,L.start.y+1);c.scale(.74,.74);
        KazeShrine.gate(c,0,0,t,false);c.restore();
      }
      if(visible(L.goal.x,cam,510)){
        if(!this.realm){
          c.save();c.translate(L.goal.x+438,L.goal.y+23);c.scale(-1,1);
          c.drawImage(art.tree,-80,-406,878,426);c.restore();
        }
        KazeShrine.gate(c,L.goal.x,L.goal.y,t);
      }
      for(let i=0;i<L.platforms.length;i++){
        const s=L.platforms[i];
        if(i>1 && s.kind==='cliff'&&s.w>240 && s.w<510 && (i%5===1||i%7===0)&&visible(s.x,cam,590)){
          c.save();c.translate(s.x+s.w*.72,s.y+13);
          c.scale(i%2?-1:1,1);c.drawImage(art.tree,-86,-169,354,182);c.restore();
        }
        if(s.x+s.w>cam-130&&s.x<cam+1410){
          if(this.realm)this.realm.platform(c,s,t,i,this.enhance);
          else platform(c,s,t,art,g.stage,i);
        }
      }
      if(this.dragon)for(const wall of L.walls){
        if(visible(wall.x,cam))KazeRoofs.wall(c,wall.x,wall.top,wall.bottom,t,g.boss.wall===wall);
      }
      for(const a of L.checkpoints)if(visible(a.x,cam,135))KazeShrine.lantern(c,a.x,a.y,t,a.active);
      if(g.crossing)crossingArt(c,g,cam,this.realm,this.reduced,this.companions);
      if(g.path)KazeRouteArt.draw(c,g,cam,this.enhance,this.reduced);
      hazards(c,L,cam,t);
      if(g.kites.length)hunters(c,g,cam,this.reduced);
      if(this.realm)this.realm.hazards(c,t,cam,this.enhance);
      if(g.escort)KazeEscort.draw(c,g,cam,this.reduced);
      if(g.stage===5||g.stage===6)KazeEmber.draw(c,g,cam,this.reduced,this.enhance,red,gold);
      pickups(c,L,cam,t,p.x);
      // Only the drawing travels. Simulation and sound award the mote on contact.
      for(const a of this.pulls){
        const u=(t-a.t)/.16,tail=max(0,u-.32);
        const dx=p.x-a.x,dy=p.y-32-a.y;
        const x=a.x+u*dx,y=a.y+u*dy-80*u*(1-u);
        line(c,a.color,2,a.x+tail*dx,a.y+tail*dy-80*tail*(1-tail),x,y);
        c.drawImage(mote,x-23,y-23,46,46);
      }
      if(this.dragon)this.dragon.front(c,g,cam,this.enhance);
      const pose=this.pose;
      pose.time=t;pose.vx=p.vx;pose.vy=p.vy;pose.facing=p.facing;pose.grounded=p.grounded;
      pose.wall=p.wall;pose.land=this.land;pose.stride=this.stride;pose.ready=p.canDash;
      const age=t-this.rush.time;
      pose.dash=p.dashing;
      const cut=t-(g.boss||g.blade).cut;
      pose.slash=cut<.32?cut/.32:null;
      if(age<.39&&!g.dead){
        windRush(c,p,this.rush,age,this.enhance);
        if(g.windSeals>=9&&!this.reduced){
          c.save();c.globalAlpha=.85*(1-age/.39);
          for(const [i,color] of ['#91ffe1','#ffe591','#ff9cbc'].entries()){
            const tail=p.x-p.facing*min(220,age*1230),y=p.y-31;
            line(c,color,4,tail,y+13*(i-1),(tail+p.x)*.5,y+8*sin(age*14+i),p.x,y);
          }
          c.restore();
        }
      }
      if(this.ghosts.length){
        for(const ghost of this.ghosts){
          c.save();c.translate(ghost.x,ghost.y);c.globalAlpha=.22*(1-(t-ghost.t)/.2);
          KazeHero.draw(c,{...pose,dash:true,facing:ghost.facing,slash:null});c.restore();
        }
      }
      if(g.ghostOn)g.ghost.draw(c,g.clock,p);
      const flock=this.flock;
      if(flock.alpha>0&&!g.dead){
        c.save();c.translate(flock.x,flock.y-28);
        c.globalAlpha=flock.alpha*clamp((abs(flock.x-p.x)-25)/60,0,1);
        c.scale(flock.dir,1);
        KazeCrane.draw(c,t,.32,g.goldPaper);
        for(let i=1;i<flock.rank;i++){
          const row=(i+1)>>1,side=i%2?-1:1;
          c.save();
          c.translate(-13-row*36,side*row*17+3*sin(5*t+i));
          KazeCrane.draw(c,t-.12*row+.036*side,.17,g.goldPaper);
          c.restore();
        }
        c.restore();
      }
      if(!g.dead){
        c.save();c.translate(p.x,p.y);
        if(p.grounded){c.beginPath();c.ellipse(0,0,26,4,0,0,TAU);c.fillStyle='#1f12249c';c.fill()}
        if(p.dashing)c.drawImage(ice,-54,-72,108,102);
        KazeHero.draw(c,pose);c.restore();
      }
      for(const a of this.bits){
        c.globalAlpha=clamp(a.life*4,0,1);
        c.fillStyle=a.color;
        if(a.kind===1){
          c.save();c.translate(a.x,a.y);c.scale(a.size/8,a.size/6);c.fill(spark);c.restore();
        }else c.fillRect(a.x,a.y,a.size*(a.kind===2?3:1.6),a.size);
      }
      c.restore();
      this.wind(c,t,cam,true);
      if(this.flash>0&&!this.reduced){
        c.fillStyle=g.dead?'#ad1d12':'#fff4d8';c.globalAlpha=this.flash;c.fillRect(0,0,1280,720);c.globalAlpha=1;
      }
      if(g.path)KazeRouteArt.hud(c,g);
    }
  }
  globalThis.KazeWorld=Landscape;
})();
