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
    }else if(index===1){
      for(let i=0;i<12;i++){
        const x=wrap(i*247.5+sin(i+t*.48)*21-cam*.337,1490)-95;
        const y=wrap(125*i+282-t*(14+i%4*2.8),905)-88;
        const s=.28+i%4*.09;
        c.save();c.translate(x,y);c.rotate(.12*sin(i+t*1.45));
        c.globalAlpha=.74+.15*sin(t*4.55+i);
        c.drawImage(lamp,-64*s,-64*s,128*s,154*s);c.restore();
      }
    }else{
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
  const tints=['#e6ab3e','#e4562c','#d6faff'];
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
    for(const {x,y,w} of L.springs)if(visible(x,cam)){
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
  // Camera motion, trails and transient particles advance on simulation ticks.
  class Landscape {
    constructor(canvas,art,game){
      this.canvas=canvas;this.art=art;this.g=game;this.c=canvas.getContext('2d',{alpha:false});
      this.cam=0;this.land=0;this.stride=0;this.shake=0;this.flash=0;
      this.bits=[];this.ghosts=[];this.nextTrail=0;this.nextDust=0;
      this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.pose={};
      this.enhance=!this.reduced;
      this.bg=[art.day,art.dusk,art.moon,art.storm][game.stage];
      this.dragon=game.stage===3?new KazeDragon(art,{ice,gold,red}):null;
      this.rush={time:-1,x:0,y:0,dir:1};
      this.fox={x:game.player.x-92,y:game.player.y-12,alpha:0,rank:1,dir:1};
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
        case 'jump':this.burst(x,y-2,10,cream,108);break;
        case 'land':this.land=min(v/750,1);this.burst(x,y-3,Math.ceil(this.land*13),cream,140*this.land);break;
        case 'dash':
          Object.assign(this.rush,{time:this.g.time,x,y,dir:v});
          this.burst(x,y-26,17,sky,223,1);break;
        case 'launch':this.burst(x,y,32,cream,325,1);break;
        case 'foxfire':
          if(v===5){this.fox.x=x;this.fox.y=y-29}
          this.fox.rank=v>=30?5:v>=15?3:1;
          this.burst(this.fox.x,this.fox.y-25,26,sky,182,1);break;
        case 'thunder':this.burst(x,y,29,sky,365,1);this.shake=6;break;
        case 'counter':this.burst(x,y,43,sky,373,1);this.shake=8;break;
        case 'wall':this.burst(x,y,11,sky,205,1);break;
        case 'roar':this.shake=5;break;
        case 'block':this.burst(x,y,14,'#ff4510',180,1);break;
        case 'chip':this.burst(x,y,21,sky,230,1);this.shake=3;break;
        case 'flame':this.burst(x,y,31,'#ff8c1c',335,1);this.shake=4;break;
        case 'strike':this.burst(x,y,65,cream,490,1);this.shake=9;this.flash=.20;break;
        case 'freedom':this.burst(x,y,44,'#ffe563',420,1);this.flash=.30;break;
        case 'spring':this.burst(x,y-12,20,sky,320,1);break;
        case 'checkpoint':case 'seal':case 'goal':this.burst(x,type==='seal'?y:y-48,38,'#ffca5b',280,1);break;
        case 'mote':this.burst(x,y,7,'#ffbd32',108,1);break;
        case 'crystal':this.burst(x,y,23,sky,190,1);break;
        case 'fall':this.burst(x,y,28,'#362b31',245,2);break;
        case 'death':this.burst(x,y-29,36,'#fa3219',250);this.shake=9;this.flash=.24;break;
        case 'respawn':this.rush.time=-1;this.cam=this.target();this.bits.length=this.ghosts.length=0;this.shake=0;this.flash=.11;this.land=1;this.burst(x,y-8,15,cream,145);break;
      }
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
      const fox=this.fox;
      const active=this.g.streak>=5;
      fox.alpha=clamp(fox.alpha+dt*(active?4:-6),0,1);
      if(active){
        fox.dir=p.facing;
        fox.x+=(p.x-84*fox.dir-fox.x)*(1-Math.exp(-dt*10));
        fox.y+=(p.y-12+6*sin(t*4.3)-fox.y)*(1-Math.exp(-dt*9));
        if(this.enhance&&t>=(fox.next||0)){
          this.burst(fox.x-28*fox.dir,fox.y-17,1,'#c2fffd',52,1);
          fox.next=t+.065;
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
      const bits=this.bits;
      for(let i=bits.length-1;i>=0;i--){
        const a=bits[i];
        if((a.life-=dt)<0){bits[i]=bits[bits.length-1];bits.pop();continue}
        a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=dt*(a.kind===2?1500:a.kind?184:390);
      }
    }
    sky(c,t,cam){
      const {stage,level}=this.g;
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
      if(this.dragon){
        this.dragon.sky(c,this.g,cam,offset,this.enhance);
        return;
      }
      // No second full-screen color pass. Each landscape already carries its own palette.
      // Narrow ribbons of wind in the middle distance.
      for(let k=0;k<(this.enhance?8:4);k++){
        const x=wrap(671*k-cam*.25-t*(40+3*k),1950)-470,y=wrap(k*193,440)+120;
        c.globalAlpha=.4;c.drawImage(fog,x,y,420,56);
        line(c,'#fff8e5',1.2,x+140,y+36,x+329,y+35,x+387,y+33);
      }
      c.globalAlpha=1;
      if(this.enhance)atmosphere(c,t,cam,stage);
      if(stage!==2)for(let i=0;i<7;i++){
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
    }
    wind(c,t,cam,front){
      if(this.dragon)return;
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
          c.fillStyle=i%3?i%2?'#e33b14':'#a51d13':tints[stage];c.fill(leaf);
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
      if(this.dragon)this.dragon.behind(c,g,cam,this.enhance);
      if(cam<585){
        if(!this.dragon)c.drawImage(art.tree,-123,152,635,392);
        c.save();c.translate(106,L.start.y+1);c.scale(.74,.74);
        KazeShrine.gate(c,0,0,t,false);c.restore();
      }
      if(visible(L.goal.x,cam,510)){
        c.save();c.translate(L.goal.x+438,L.goal.y+23);c.scale(-1,1);
        c.drawImage(art.tree,-80,-406,878,426);c.restore();
        KazeShrine.gate(c,L.goal.x,L.goal.y,t);
      }
      for(let i=0;i<L.platforms.length;i++){
        const s=L.platforms[i];
        if(i>1 && s.kind==='cliff'&&s.w>240 && s.w<510 && (i%5===1||i%7===0)&&visible(s.x,cam,590)){
          c.save();c.translate(s.x+s.w*.72,s.y+13);
          c.scale(i%2?-1:1,1);c.drawImage(art.tree,-86,-169,354,182);c.restore();
        }
        if(s.x+s.w>cam-130&&s.x<cam+1410)platform(c,s,t,art,g.stage,i);
      }
      if(this.dragon)for(const wall of L.walls){
        if(visible(wall.x,cam))KazeRoofs.wall(c,wall.x,wall.top,wall.bottom,t,g.boss.wall===wall);
      }
      for(const a of L.checkpoints)if(visible(a.x,cam,135))KazeShrine.lantern(c,a.x,a.y,t,a.active);
      hazards(c,L,cam,t);pickups(c,L,cam,t,p.x);
      if(this.dragon)this.dragon.front(c,g,cam,this.enhance);
      const pose=this.pose;
      pose.time=t;pose.vx=p.vx;pose.vy=p.vy;pose.facing=p.facing;pose.grounded=p.grounded;
      pose.wall=p.wall;pose.land=this.land;pose.stride=this.stride;pose.ready=p.canDash;
      const age=t-this.rush.time;
      pose.dash=p.dashing;
      pose.slash=g.boss&&t-g.boss.cut<.32?(t-g.boss.cut)/.32:null;
      if(age<.39&&!g.dead)windRush(c,p,this.rush,age,this.enhance);
      if(this.ghosts.length){
        for(const ghost of this.ghosts){
          c.save();c.translate(ghost.x,ghost.y);c.globalAlpha=.22*(1-(t-ghost.t)/.2);
          KazeHero.draw(c,{...pose,dash:true,facing:ghost.facing,slash:null});c.restore();
        }
      }
      if(g.ghostOn)g.ghost.draw(c,g.clock,p);
      const fox=this.fox;
      if(fox.alpha>0&&!g.dead){
        c.save();c.translate(fox.x,fox.y);
        c.globalAlpha=fox.alpha*clamp((abs(fox.x-p.x)-25)/60,0,1);
        c.scale(fox.dir*.88,.88);
        KazeFox.draw(c,t,min(1,abs(p.vx)/400),fox.rank,!p.grounded||p.dashing);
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
    }
  }
  globalThis.KazeWorld=Landscape;
})();
