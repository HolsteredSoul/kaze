// The Forgotten Wind. Four 18-second films share a 1672 x 941 gate.
// Each exposure is computed from the shot clock, including the shuttle,
// loose yarn and the flight of the names. Seeking needs no simulation.
(() => {
  'use strict';
  const names=['The third knock','The hanging names','The last thread','A place at the table'];
  // Let the final three taps finish before revealing Kaze's answer.
  function caption(i,time){
    if(i===3&&time>=3*length&&time<15.9)return '';
    const [,,speaker,text]=KazeLines[i+8][index(time)];
    return speaker+'  ·  '+text;
  }
  const {PI,sin,cos,exp,min,max,floor}=Math,tau=PI*2;
  const {camera,plate,tint,ease,clamp,air,flecks,curve,portraits,sunpath}=KazeFilm;
  const {crane,silk,red,driftHair,lock,mist}=KazeSea;
  const {plum}=KazeWindWorld;
  const ink='#251523',gold='#f8b35b',paper='#fff2c6',scarlet='#c43019',jade='#98ffdf';
  const peak=(t,v,w)=>exp(-(((t-v)/w)**2));
  const paths=new Map();
  function shape(c,d,col,edge,w=2){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const p=paths.get(d);
    if(col){c.fillStyle=col;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p)}
  }
  function oval(c,x,y,w,h,col,stroke,width=2){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
    if(col){c.fillStyle=col;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function pigment(c,x,y,X,Y,...colors){
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  function wash(c,color){
    c.fillStyle=color;c.fillRect(-100,-100,1872,1141);
  }
  function view(c,a,stage,t,p,awake,reduced){
    c.save();c.scale(1672/1280,941/720);
    KazeWindWorld.scene(c,a,stage,t,p,true,reduced,awake);
    c.restore();
  }
  // Strands carry a packet of light. Separate lines lag behind the centre.
  function thread(c,t,x,y,X,Y,depth,bright=false,thick=1){
    const points=[],bob=sin(3.12*t)*33;
    for(let i=0;i<=46;i++){
      const u=i/46,d=sin(PI*u);
      points.push([x+(X-x)*u+d*depth*.56*sin(7*u+t),y+(Y-y)*u+d*(depth+bob+42*cos(7*u-t*2))]);
    }
    for(const [w,col,offset] of bright?
      [[18,'#ffe07e47',0],[7,'#ffa443',0],[3,'#ffffdb',0],[1.4,'#fff7a7',1]]:
      [[12,'#500f27',0],[9,scarlet,0],[3,'#ff7950',0],[1.8,gold,1]]){
      c.beginPath();c.strokeStyle=col;c.lineWidth=w*thick;
      points.forEach(([a,b],i)=>c.lineTo(a,b+offset*21*sin(i/46*PI)*sin(i*.22+t*2)));
      c.stroke();
    }
    const [a,b]=points[floor(46*(t*1.25%1))];
    tint(a,b,44*thick,38*thick,'#ffbf46e6');
  }
  function ripple(c,t,x,y,life=.69){
    const u=t/life;
    if(u<0||u>=1)return;
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=1-u;
    tint(x,y,177+191*u,92+82*u,'#ffd175');
    for(const d of [0,.18,.36])if(u>=d){
      const r=8+436*(u-d);
      oval(c,x,y,r,.23*r,null,'#ffdb8e',8*(1-u));oval(c,x,y,r*.97,.22*r,null,paper,2);
    }
    c.restore();
  }
  // The light Ren keeps burning. The same plum is inked on the rice paper.
  function lamp(c,t,x,y,z){
    c.save();c.translate(x,y);c.scale(z,z);c.rotate(.035*sin(2*t));
    tint(0,0,305,307,'#ff8d2b94');
    curve([0,-114,0,-247,0,-433,0,-910],ink,11);
    curve([-1,-114,-1,-247,-1,-433,-1,-910],gold,3);
    const silk=pigment(c,-87,0,87,0,'#821925','#ff922b','#fff6a9','#ffbc46','#841824');
    shape(c,'M-61 -110Q-136 1 -61 110H61Q136 1 61 -110Z',silk,ink,6);
    for(let i=-4;i<=4;i++){
      const d=96-i*i*1.66;
      curve([-d,24*i, -57,26*i,57,26*i,d,24*i],'#91302483',3);
    }
    for(const d of [-1,1]){
      c.save();c.scale(1,d);
      shape(c,'M-69 97Q0 113 69 97L62 120Q0 137 -62 120Z',ink,gold,3);
      c.restore();
    }
    oval(c,0,0,48,59,'#ffed98','#f39822',4);
    plum(c,0,0,1.63);
    tint(0,-31,114,174,'rgba(255,247,167,'+(.18+.12*sin(7*t))+')');
    oval(c,0,134,11,13,scarlet,gold,4);
    const sway=15*sin(t*2+.4);
    for(let i=-4;i<=4;i++)lock(c,[0,143,2*i,168,4*i+sway,185,3*i+sway,217-i*i],i%3?scarlet:gold,7);
    c.restore();
  }
  function offer(c,x,y,z,angle){
    plate('offer',x,y,z,angle,1012,400);
    c.save();c.translate(x,y);c.rotate(angle);c.scale(z,z);
    plum(c,-624,282,2.22);c.restore();
  }
  // Printed names are marks on a physical object. Aya's red plum stamp
  // is repeated on her bowl even when the player has disabled captions.
  const sailors=['Aya','Nao','Kai','Mio','Jun','Aki','Rei','Yui','Sora','Tori','Eri','Rin'];
  function tag(c,t,x,y,z,roll,j,light=0){
    c.save();c.translate(x,y);c.rotate(roll);c.scale(z,z);
    if(light)tint(0,0,349,180,'rgba(255,177,55,'+light+')');
    const g=pigment(c,-137,-61,148,79,'#a75934','#f8cd78','#fff4c6','#f2c478','#c46c3b');
    shape(c,'M-156 -47L-139 -64H119L162 -24V25L119 65H-139L-156 46Z','#79312c',ink,5);
    shape(c,'M-156 -53L-139 -70H119L162 -30V19L119 59H-139L-156 40Z',g,ink,3);
    shape(c,'M-146 -49L-135 -61H114L151 -27V15L114 50H-135L-146 37Z',null,'#97342a',2.5);
    c.fillStyle='#a94c251d';
    for(let k=0;k<22;k++){
      const [a,b,w]=flecks[k];
      c.fillRect(-140+201*a,-53+96*b,19+34*w,1.5);
    }
    c.fillStyle=ink;c.font='italic bold 83px Georgia, serif';c.textAlign='center';
    c.fillText(sailors[j],-3,18,157);
    if(j===0)plum(c,-103,-3,1.26);
    else oval(c,-106,-5,16,16,null,'#a52b27',4);
    oval(c,123,-5,12,12,ink,gold,4);
    const loop=[122,-4,134,-26,184,-23,174,0,170,17,139,11,126,-5];
    curve(loop,ink,10);curve(loop,scarlet,7);curve(loop,gold,1.1);
    if(light)tint(-156+288*((t*.58)%1),-9,57,86,'rgba(255,245,191,'+.55*light+')');
    c.restore();
  }

  // The two familiar impacts retain Ren's original fist rig. A third,
  // lighter impact lands to his left on the same strip of wet timber.
  function knocks(c,a,t,u,m){
    KazeFilm.rail(t<2.8?t:2.8+(t-2.8)*.26);
    const enter=ease(t,2.14,3.4),bounce=peak(t,3.69,.135);
    if(enter>0){
      const x=-205+518*enter,y=36+593*enter-37*bounce;
      const tap=peak(t,3.51,.095);
      tint(x,y,259,194,'#ffcc6b9a');
      thread(c,t,-83,411+92*enter,x,y+43*tap,87,false,.84);
      crane(c,t,x,y+43*tap,431,.22+.34*enter,.14-.45*tap,-.11,.56+.36*sin(t*8),1.15,enter);
      ripple(c,t-3.5,339,702);
    }
    if(m.answered)KazeHarbor.answer(c,t);
  }
  function portrait(c,a,t,u,ren,winter){
    camera(ren?900-85*u:758+101*u,399-17*u,1.19+.193*u,.011*sin(t));
    if(ren)portraits.ren(c,a,t*.58);
    else portraits.kaze(c,a,.69+t*.32);
    c.restore();
    if(winter){
      wash(c,'#09174473');
      tint(1270,223,958,920,'#377dc699');mist(c,t,124);
    }
    tint(ren?260:1417,93,822,668,winter?'#52e5ed52':'#ffa02a61');air(t+2,.76);
  }
  function remember(c,a,t,u){
    portrait(c,a,t,u,true,false);
    // Ren remembers the hot bowl. Match its glaze and steam at supper.
    const warm=ease(t,.23,1.68),x=266+79*u,y=578-39*u;
    c.save();c.globalAlpha=warm*.88;
    tint(x,y,477,419,'#ffd57e');
    c.save();c.beginPath();c.moveTo(-20,y+94);c.lineTo(x+209,y+94);
    c.lineTo(x+349,y+183);c.lineTo(x+349,961);c.lineTo(-20,961);c.closePath();c.clip();
    c.drawImage(a.rail,0,666,836,275,-20,y+94,836,378);c.restore();
    bowl(c,t,x,y,1.3,true);c.restore();
    const h=324-110*u+18*sin(t*2);
    thread(c,t,-211,331,x,h,35);
    crane(c,t,x,h,398,.07,.14,-.22,.34+.4*sin(t*6.1),1.14);
  }
  function read(c,a,t,u){
    c.drawImage(a.rail,0,0,1672,587,0,0,1672,941);
    sunpath(t,385,941,570,256,true);
    const settle=ease(t,.12,2.04),x=795+42*sin(2*t),y=21+417*settle+16*sin(t*4);
    const hand=964-387*ease(t,0,2.17);
    offer(c,651,hand,.875,.07-.11*settle);
    const roll=-.23+.21*settle+.058*sin(t*3);
    thread(c,t,x+317*cos(roll),y+317*sin(roll),1731,-171,174);
    tag(c,t,x,y,1.86,roll,0,.81);
    tint(727,459,522,344,'#ffb83935');air(t,.54);
  }

  // A singing reed pivots from the root. Its feathers lag behind the stem
  // and open outward when the pulse travelling up the pipe reaches them.
  function reed(c,t,x,y,z,angle,lit){
    c.save();c.translate(x,y);c.scale(z,z);c.rotate(angle+.052*sin(2*t+x));
    const pipe=pigment(c,-22,0,22,0,ink,'#6c3a37','#deb16c','#24444b','#0e152a');
    const band=pigment(c,-28,0,28,0,'#74321f',gold,paper,'#b4683c','#5c282b');
    shape(c,'M-21 888L-16 14H16L21 888Z',pipe,ink,4);
    for(let i=0;i<4;i++){
      c.save();c.translate(0,35+193*i);
      shape(c,'M-27 -12Q0 -5 27 -12V14Q0 20 -27 14Z',band,ink,3);
      oval(c,0,32,7,8,'#151728',gold,2);
      c.restore();
    }
    c.save();c.translate(-6,217);c.rotate(-.17+.139*sin(3*t));
    shape(c,'M0 53Q-144 20 -219 -184Q-128 -68 0 17Z','#1f5352',ink,3);
    shape(c,'M0 31Q-134 -16 -219 -184',null,'#d0b36f',3);c.restore();
    silk(c,-12,42,t,191,13,-.6,red);
    if(lit)tint(0,-63,199,278,'rgba(95,255,220,'+lit+')');
    for(let j=-1;j<=1;j++){
      c.save();c.rotate(j*(.22+.31*lit)+.11*cos(4*t+j)*lit);
      const col=pigment(c,0,-233,0,33,lit>.44?paper:'#8996a3',lit>.44?'#b4ffde':'#6a989b','#13766b','#2a1b28');
      const h=j===0?241:171;
      for(let i=0;i<12;i++){
        const side=i%2===0?1:-1,d=(1-i/12)*36;
        lock(c,[0,-i*8,10*side,-h*.42,side*d*1.7,-h*.66,side*d,-h+i*6],col,13);
      }
      lock(c,[0,0,-3,-31,7,-190,0,-h],lit>.44?paper:gold,6);
      c.restore();
    }
    shape(c,'M-34 -25Q0 -6 34 -25L18 30H-18Z',band,ink,3);
    shape(c,'M0 -24L13 0L0 26L-13 0Z',lit>.44?jade:'#24555d',ink,3);
    if(lit)tint(0,-4,61,73,'rgba(225,255,193,'+lit+')');
    c.restore();
  }
  function delta(c,a,t,u,m,r){
    view(c,a,7,t,.27+.26*u,0,r);
    const y=668+5*sin(t*1.09);
    if(m.rescued)KazeSea.ship(c,t,796-79*t,y,.149,.053*sin(t*2));
    plate('back',267-125*u,352+12*sin(t*1.7),1.08+.14*u,-.026,894,166);
    reed(c,t,1527,480,1.2,.24,.4);reed(c,t,1166,422,1.03,-.126,.63+.22*sin(4*t));
    const x=594+t*167,h=431-49*t+63*sin(1.42*t);
    thread(c,t,269-125*u,554,x,h,82);
    crane(c,t,x,h,354-36*t,-.59,.32,.28,.79*sin(7*t),1.16);
    mist(c,t,93,true);
  }
  function dash(c,a,t,u,m,r){
    view(c,a,7,t+7,.39+.36*u,u,r);
    const d=ease(t,.37,3.72),x=-283+2269*d,y=522-78*d;
    for(let i=0;i<4;i++){
      const b=464+343*i-169*u;
      const w=ease(x,b-124,b+70);
      reed(c,t,b,453-14*i,.85+.18*cos(i),.11+.31*peak(x,b+197,279),.16+.84*w);
      if(w>0)tag(c,t+i,b+96*w,418-557*ease(x,b-160,b+827),.52+.18*w,.42*sin(4*t+i),i+1,w);
    }
    c.save();c.globalAlpha=ease(d,0,.42)*(1-ease(d,.83,.99));
    for(let i=0;i<4;i++)thread(c,t+i,-130,541+i*23,x,y-44,32-37*i,true,1.09);
    c.restore();
    c.save();c.translate(x,y+97);c.scale(6.2,6.2);c.rotate(-.106);
    KazeHero.draw(c,{time:t,vx:934,vy:-64,dash:true});c.restore();
    ripple(c,t-1.98,791,417,.9);
    mist(c,t,277,true);
  }
  function archive(c,a,t,u,m,r){
    // Only the ships pass through the light. The names remain behind.
    view(c,a,8,t,.29+.29*u,0,r);
    for(let j=0;j<5;j++){
      KazeSea.ship(c,t,339+243*j+237*u,679-81*u+31*cos(t*1.3+j),.22-.013*j,.03*sin(t+j),false);
    }
    const frost=ease(t,.81,3.8);
    wash(c,'rgba(11,37,91,'+.64*frost+')');
    for(let j=0;j<8;j++){
      const x=211+j*256-375*u,y=19+73*sin(j*4+t*.7),z=.71+.16*cos(j);
      c.save();c.translate(x,y);c.rotate(.19*sin(t*2+j*2)-.09);
      thread(c,t+j,0,-340,0,181,0,false,.66);
      tag(c,t,0,181+157*z,z,-1.57+.088*sin(j+t*4),j+1,.21*(1-frost));
      c.restore();
    }
    mist(c,t,155);
  }
  // Two bronze winding wheels, suspended warp and a double-pointed shuttle.
  // The spokes decelerate together as the first crust closes on the thread.
  function wheel(c,x,y,z,roll){
    c.save();c.translate(x,y);c.scale(z,z);
    const brass=pigment(c,-325,-305,324,296,'#693337','#f0b35e','#7e3730','#ffd175','#742f28');
    oval(c,0,0,307,307,'#151827cf',ink,21);
    for(const [r,w,col] of [[303,27,brass],[280,5,gold],[264,16,'#1e4548'],[252,5,paper],[232,3,gold],[177,4,brass]]){
      oval(c,0,0,r,r,null,col,w);
    }
    c.rotate(roll);
    for(let i=0;i<12;i++){
      c.rotate(tau/12);
      shape(c,'M-36 -64L-24 -195L-49 -232L0 -274L49 -232L24 -195L36 -64Z',brass,ink,5);
      shape(c,'M0 -94L-15 -225L0 -254L16 -225Z','#4c252e',gold,2);
      shape(c,'M0 -158L-7 -219L0 -238L8 -219Z','#236f70','#9cebc0',2);
      for(const d of [-.116,0,.116]){
        oval(c,294*sin(d),-294*cos(d),5,5,gold,ink,2);
      }
    }
    oval(c,0,0,106,106,brass,ink,8);
    oval(c,0,0,78,78,'#153838',paper,4);
    for(let j=0;j<5;j++){
      c.rotate(tau/5);shape(c,'M-9 -31L0 -71L10 -31L0 -19Z',brass,ink);
    }
    oval(c,0,0,19,19,gold,ink,4);
    tint(-3,-5,36,35,'#fff0bb');
    c.restore();
  }
  function shuttle(c,t,x,y,z,tilt,frost){
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(z,z);
    const body=pigment(c,0,-69,0,75,'#fba04c','#8f201d','#5d1630','#e8481e','#4b1b22');
    shape(c,'M-387 0Q-76 -157 267 -47L381 0Q41 160 -297 39Z',body,ink,6);
    shape(c,'M-364 0Q-90 -129 267 -39L356 0Q4 137 -287 32Z',null,gold,5);
    shape(c,'M-189 -27Q0 -62 178 -28L219 0L178 28Q0 63 -189 27L-224 0Z',ink,'#f6943f',4);
    for(let j=-16;j<=16;j++){
      const h=41-9*(j/16)**2;
      curve([j*11-6,-h,j*11+11,-h*.66,j*11-8,8,j*11+5,h],j%3===0?'#a84022':'#f2b96d',12);
      curve([j*11-6,-h,j*11+11,-h*.66,j*11-8,8,j*11+5,h],paper,3);
    }
    for(const side of [-1,1]){
      oval(c,side*268,0,18,18,'#461725',gold,5);
      oval(c,side*267,-4,9,11,'#86ffe1');
    }
    if(frost>0){
      c.save();c.globalAlpha=frost;
      for(let i=0;i<31;i++){
        const [a,b,w]=flecks[i+41],f=ease(frost,a*.5,.6+.37*a);
        c.save();c.translate(-298+597*a,54*cos((a-.5)*PI));c.rotate(.55*(w-.5));c.scale(.37+.93*w,(.32+.91*b)*f);
        shape(c,'M-35 -33L-12 -61L32 -35L0 180Z','#4088b6d7','#99e1fb',3);
        shape(c,'M-32 -28L-6 -43L0 177Z','#c6ffffda');
        c.restore();
      }
      c.restore();
    }
    c.restore();
  }
  function scroll(c){
    const cloth=pigment(c,0,21,0,748,'#914a26','#ffeaac','#d89a4f','#edbf72','#763828');
    c.fillStyle=cloth;c.fillRect(98,29,1474,728);
    for(let i=0;i<174;i++){
      const [a,b,w]=flecks[411+i];
      c.fillStyle=i%2?'#a04b3522':'#ffffdf32';c.fillRect(123+1184*a,56+663*b,57+167*w,1.5);
    }
    for(const x of [112,1542]){
      c.fillStyle='#682423';c.fillRect(x,40,17,702);
      for(let i=0;i<28;i++)oval(c,x+8,79+i*23,4,4,gold);
    }
    for(const y of [39,741]){
      c.fillStyle=pigment(c,0,y-22,0,y+22,'#2e191f','#91442a','#fdbe61','#733222','#191627');
      c.fillRect(34,y-22,1604,44);
      for(const x of [56,104,1568,1616]){
        c.fillStyle=gold;c.fillRect(x-5,y-26,10,52);
      }
    }
    for(let j=0;j<20;j++){
      const x=147+70*j;
      for(let k=0;k<4;k++)oval(c,x,689,35-k*7,35-k*7,null,'#8d442c73',2);
    }
    plum(c,1508,95,1.45);
  }
  function loom(c,a,t,u,m,r,freeze=false,free=false){
    const ice=freeze?ease(t,.4,3.17):free?1-ease(t,.21,1.55):0;
    const spin=freeze?(1-ice)*t*.26+ice*.37:free?t*.93*ease(t,.18,2.19):t*.39;
    view(c,a,free||freeze?9:8,t,.45,free?u:.08,r);
    wash(c,'#1b102b63');
    const record=!free&&!freeze;
    if(record){
      c.save();c.translate(0,115*(1-ease(t,0,.78)));scroll(c);
      c.beginPath();c.rect(130,60,1412,657);c.clip();
    }
    const step=free?1.27-.47*u:freeze?1.07+.41*u:.82+.19*u;
    camera(835,record?510:423+51*u,step,-.05+.066*u);
    const y=462;
    wheel(c,229,y,1.04,spin);
    wheel(c,1437,y,1.04,-spin);
    for(let k=0;k<35;k++){
      const x=457+k*22.6,shift=39*sin(spin*5.1+k*.67);
      const h=y-63+32*sin(k*.41);
      curve([x-170,-547,x-85,-275,x+shift,h-71,x,h,x+67,h+31,x-17,941,x-41,1371],k%4?'#ffdb8fa5':'#e18752',k%4?2.5:7);
    }
    const x=834+323*sin(spin*5);
    if(freeze){
      // The dragon's painted knot is where the chains bite in chapter IV.
      const dx=422-76*ice,dy=4+76*ice+9*cos(t*3);
      const X=dx+580,Y=dy+290;
      thread(c,t,X,Y,207,461,98-91*ice,false,1.45);
      c.drawImage(a.dragon,dx,dy,930,547);
      for(const [end,h] of [[1441,461],[1033,-81],[1260,718]]){
        thread(c,t,X,Y,end,h,98-91*ice,false,1.45);
      }
      tint(X,Y,110,110,'#ff5b1977');
      shuttle(c,t,x,548+28*cos(spin*5),.91,.1*cos(spin*6),ice);
    }else{
      thread(c,t,220,y,1442,y,-189,true);
      thread(c,t,220,y,1442,y,155,true);
      shuttle(c,t,x,384+28*cos(spin*5),1.09,.1*cos(spin*6),ice);
    }
    if(free){
      tint(837,384,998,697,'rgba(255,211,93,'+peak(t,1.46,.62)+')');
      for(let i=0;i<sailors.length;i++){
        const lane=i%4,d=(t-.31-.084*lane-.9*floor(i/4))/1.92;
        if(d<=0||d>=1)continue;
        const x=832+(lane-1.5)*(147+247*ease(d,0,.37))+43*sin(t*2+i);
        const y=394+47*cos(i+t*3)-701*d*d;
        tag(c,i+t,x,y,.96*sin(d*PI),.46*sin(i*3+d*4),i,1);
      }
    }else if(record){
      for(let i=0;i<4;i++){
        const px=493+i*232+64*sin(spin*4+i*.33),py=562+38*sin(spin*4+i);
        thread(c,t+i,x,429,px+88,py,31,true,.53);
        tag(c,t,px,py,.64,.16*sin(i+spin*4),i+2,.24);
      }
    }
    c.restore();
    if(record)c.restore();
    if(ice>0)wash(c,'rgba(17,68,143,'+ice*.34+')');
    mist(c,t,73,!ice);
  }

  // The three red strands stay under tension right through the cut to play.
  // The same three notes can only come loose on the last flight in X.
  function bound(c,t,x,y,z,roll,X,Y,pulse=0){
    const eyeX=x+170*z*cos(roll),eyeY=y+170*z*sin(roll);
    for(let j=-1;j<=1;j++){
      const d=j*63+7*sin(4*t+j),h=Y-eyeY;
      const path=[eyeX,eyeY,eyeX+(X-eyeX)*.26,eyeY+h*.26+d,
        eyeX+(X-eyeX)*.72,eyeY+h*.72+d,X,Y];
      curve(path,'#500f27',11);curve(path,scarlet,8);curve(path,gold,1.9);
      const v=(t*.55+.22*j+1)%1;
      tint(X+(eyeX-X)*v,Y-h*v+3*d*v*(1-v),26,26,'#ffd461ed');
    }
    tag(c,t,x,y,z,roll,0,.51+.36*pulse);
    tint(x-103*z*cos(roll),y-103*z*sin(roll),112,111,'rgba(255,235,143,'+pulse+')');
  }
  function listen(c,a,t,u,m,r){
    view(c,a,9,t,.26+.21*u,0,r);
    wash(c,'#08193440');
    const x=558-71*u,y=574-98*u+12*sin(t*2);
    offer(c,x,y,.94,.138);
    const voice=peak(t,1.39,.21)+peak(t,1.89,.21)+peak(t,2.39,.21);
    bound(c,t,x+72,y-84,1.11+.45*u,-.19+.06*sin(t*3),1105-107*u,411,voice);
    mist(c,t,142);
  }
  function caught(c,a,t,u,m,r){
    view(c,a,9,t,.57,0,r);wash(c,'#17254f8a');
    const x=1199-44*u,y=289+16*sin(t*1.7);
    wheel(c,x+102,y,1.03+.17*u,.095*sin(t*2));
    for(let j=0;j<3;j++){
      const X=x-159+j*166,Y=y+242+34*cos(j+t*1.7);
      thread(c,t+j,X,y,X,Y,13,false,.58);
      tag(c,t,X,Y+112,.7,-1.57+.09*cos(t+j),j+1);
    }
    shuttle(c,t,x,y,1.03,.07,1);
    const hx=421+33*sin(t),hy=518+51*u;
    offer(c,hx,hy,.97,.03);
    bound(c,t,hx+55,hy-82,1.23,-.19+.03*sin(3*t),x-276,y-18);
    mist(c,t,159);
  }
  function afraid(c,a,t,u){
    portrait(c,a,t,u,false,true);
    const x=1398-138*u,y=525-81*u+16*sin(t*2);
    offer(c,x-19,y+79,.76,-.53);
    bound(c,t,x,y,1.02+.21*u,-.61+.055*sin(t*3),1750,37);
  }
  function winter(c,a,t,u,m,r){
    view(c,a,9,t,.39+.17*u,.35,r);
    plate('back',204-74*u,397+12*cos(t),.91+.071*u,-.07,894,166);
    wash(c,'#11366540');
    for(let i=2;i>=0;i--){
      const x=601+369*i-69*u,y=561-i*66;
      reed(c,t,x,y,.82-.1*i,-.13,.37+.31*sin(t*2.21-i*1.8));
    }
    const x=386+1170*u,y=355-103*u+44*sin(t*3);
    const hx=352+40*u,hy=632-52*u+6*sin(t*2);
    offer(c,hx,hy,.51,-.12);
    bound(c,t,hx,hy-40,.69,-.17,1049-85*u,389);
    crane(c,t,x,y,352-119*u,-.62,.18,.43*cos(t*2),.77*sin(6.4*t),1.13);
    mist(c,t,132);
  }
  // A name comes to rest at each door. Its glow reveals the silhouettes
  // behind the paper screens, then the child lifts an arm in reply.
  function household(c,t,x,y,z,arrive,name){
    const age=t-arrive,lit=ease(age,-.16,.45),wave=ease(age,.11,.74);
    c.save();c.translate(x,y);c.scale(z,z);
    const wood=pigment(c,0,-174,0,312,'#130e26','#823429','#33152a','#141227');
    shape(c,'M-336 279V-163H336V279',wood,ink,11);
    shape(c,'M-367 -117L-425 -206Q-205 -160 -23 -319H23Q193 -171 425 -206L367 -117Z',
      pigment(c,0,-306,0,-117,'#19324c','#2a5066','#0e1836'),ink,9);
    for(let j=-7;j<=7;j++){
      const h=Math.abs(j);
      curve([j*8,-281+h*9,j*18,-206+h*7,j*37,-201+h*5,j*50,-145],'#6ea8a2a6',5);
    }
    shape(c,'M-422 -202Q-303 -161 0 -165Q303 -161 422 -202L382 -132Q0 -89 -382 -132Z',wood,ink,8);
    shape(c,'M-413 -191Q-268 -143 0 -154Q268 -143 413 -191M-352 -108H352',null,gold,4);
    c.fillStyle='#172244';c.fillRect(-274,-70,548,328);
    c.save();c.globalAlpha=lit;
    tint(0,98,529,453,'#ff992e9c');
    c.fillStyle=pigment(c,0,-70,0,258,'#d74d24','#ffd470','#fff3a5','#ea682b');
    c.fillRect(-274,-70,548,328);
    if(name===2)c.scale(-1,1);
    const shadow='#33152b';
    c.save();c.translate(-104+37*wave,258);
    shape(c,'M-98 2L-78 -103Q-69 -141 -16 -154L14 -151Q56 -132 68 -71L94 2Z',shadow);
    oval(c,0,-182,42,51,shadow);oval(c,-28,-224,24,22,shadow);
    shape(c,'M20 -198L50 -174L29 -168Z',shadow);c.restore();
    c.save();c.translate(74+32*wave,258);
    shape(c,'M-59 2L-46 -53Q-38 -88 -12 -89H20L48 -68L62 2Z',shadow);
    oval(c,4,-114,34,35,shadow);
    c.translate(32,-65);c.rotate(.64-1.38*wave+.15*wave*sin(t*10));
    shape(c,'M-17 -17L62 -13V9L3 19Z',shadow);oval(c,65,-4,13,11,shadow);c.restore();
    c.restore();
    for(let j=-4;j<=4;j++){
      c.fillStyle=j?'#53252d':'#281329';c.fillRect(68*j-5,-73,10,337);
    }
    for(let j=0;j<6;j++){c.fillStyle='#411829';c.fillRect(-278,-70+j*65,556,6)}
    for(const d of [-1,1]){
      c.fillStyle=ink;c.fillRect(278*d-15,-118,30,532);
      c.fillStyle='#b76838';c.fillRect(278*d-10,-101,4,504);
      shape(c,d>0?'M278 405L119 283':'M-278 405L-119 283',null,ink,18);
    }
    shape(c,'M-350 258H350V289H-350Z',wood,ink,5);
    shape(c,'M-348 262H348',null,gold,4);
    for(let j=0;j<35;j++){
      const [a,b,w]=flecks[50+j];
      c.fillStyle=lit>.5?'#ffb34392':'#1322357e';
      c.fillRect(a*634-345+11*sin(t*4+j),415+151*b,26+77*w,3+5*w);
    }
    c.restore();
    const v=ease(t,arrive-1.87,arrive);
    const X=x+313*z+(1-v)*(1623-x),Y=y+210*z-(1-v)*399-133*sin(v*PI);
    const scale=z*(.62+.54*(1-v));
    const angle=.22*(1-v)+.16*sin(4*t+name);
    if(v<1)thread(c,t+name,X+163*scale*cos(angle),Y+163*scale*sin(angle),
      X+scale*(172+648*(1-v)),Y-98*(1-v),-65,true,scale*(1-v));
    tag(c,t,X,Y,scale,angle,name,.62);
    if(age>0)ripple(c,age,X,Y,.83);
  }
  function namesHome(c,a,t,u){
    camera(872-53*u,471-22*u,1.08+.04*u);
    c.drawImage(a.bay,0,0);sunpath(t,475,940,707,259);KazeFilm.seabirds(t);
    wash(c,'#16234989');
    household(c,t,1445,532,.32,3.15,3);
    household(c,t,1013,558,.58,2.57,2);
    household(c,t,329,477,1.03,1.91,1);
    c.restore();
    const x=1775-1261*u,y=219+63*sin(t*2);
    crane(c,t,x,y,311-97*u,2.81,.23,.21,.58+.39*sin(6.6*t),1.21);
    mist(c,t,92,true);
  }
  function hear(c,a,t,u){
    // Match Ren's earlier glance. Here the name comes close enough to read.
    portrait(c,a,t,1-u,true,false);
    lamp(c,t,266+37*u,284,1.18);
    const x=-149+552*ease(t,.17,2.95),y=596+27*sin(t*2);
    const angle=.24-.34*u+.12*sin(2*t),z=.88+.27*u;
    thread(c,t,x+166*z*cos(angle),y+166*z*sin(angle),-41,877,-64,true,.52);
    tag(c,t,x,y,z,angle,0,.82);
  }
  function bowl(c,t,x,y,z,marked){
    c.save();c.translate(x,y);c.scale(z,z);
    const glaze=marked?
      pigment(c,-159,0,170,62,'#a77d55','#fffcdf','#edd295','#9e5a43','#502738'):
      pigment(c,-143,0,142,36,'#422535','#10918d','#206c72','#1b3042','#101427');
    oval(c,11,139,193,22,'#2a0f28ab');
    oval(c,0,126,62,18,glaze,ink,5);
    shape(c,'M-162 0Q-149 145 0 133Q137 139 162 0Z',glaze,ink,6);
    shape(c,'M-153 45C-91 82 92 82 152 45M-149 57C-90 89 80 89 146 57',null,marked?'#bf6743':gold,3);
    oval(c,0,0,161,42,glaze,ink,6);oval(c,0,1,153,36,'#7d3225',gold,4);
    oval(c,0,8,143,28,'#ba5927');
    for(let j=0;j<36;j++){
      const [a,b,s]=flecks[j];
      oval(c,(a-.5)*202,(b-.5)*29+8,4+s*9,1+s*3,j%3===0?'#304535':'#f3c47d');
    }
    if(marked)plum(c,0,89,1.5);
    for(let i=0;i<3;i++){
      const x=-72+51*i+11*cos(3*t+i),waft=52*sin(t*1.9+i);
      lock(c,[x,21,x+47,-82,x-86+waft,-86,x+waft,-172-i*21],'#ffefe479',14);
    }
    c.restore();
  }
  function supper(c,a,t,u){
    camera(842,507-22*u,1.176-.105*u);
    c.drawImage(a.bay,0,0);sunpath(t,475,940,707,259);
    KazeFilm.seabirds(t);wash(c,'#71272833');
    c.save();c.translate(-35,188);c.scale(.52,.52);
    c.drawImage(a.together,0,0);
    driftHair(c,t,608,233,-527,141,6);driftHair(c,t,1162,91,126,67,3);
    silk(c,1166,266,t,292,10,PI+.39,KazeSea.indigo,.42);c.restore();
    c.drawImage(a.rail,0,666,1672,275,0,585,1672,379);
    const taps=[1.25,1.75,2.25],hop=taps.reduce((h,k)=>h+peak(t,k,.097),0);
    bowl(c,t,1141,544,1.04,true);
    tint(1141,636,128,109,'rgba(255,224,116,'+.67*peak(t,2.5,.26)+')');
    bowl(c,t+2,570,664,1.19,false);
    bowl(c,t+1,1511,673,1.21,false);
    const x=854+59*ease(t,.12,1),y=462+109*hop+18*ease(t,2.43,3.2);
    crane(c,t,x,y,347,.18,.23-.54*hop,.07,.43+.28*sin(t*5),1.14,hop);
    for(const k of taps)ripple(c,t-k,968,593,k===2.25?1.65:.48);
    c.restore();air(t,.65);
  }

  const takes=[
    [knocks,remember,read,delta],
    [dash,loom,(...p)=>loom(...p,true),archive],
    [listen,caught,afraid,winter],
    [(...p)=>loom(...p,false,true),namesHome,hear,supper]
  ];
  const stills=[[3.5,2.63,3.11,2.75],[2.06,2.9,3.45,3.25],[2.39,1.89,2.87,2.97],[2.05,3.57,2.8,2.25]];
  const length=4.5;
  const index=t=>max(0,min(3,floor(t/length)));
  function draw(canvas,art,i,time,reduced,memory={}){
    const c=canvas.getContext('2d',{alpha:false}),shot=index(time);
    const t=reduced?stills[i][shot]:min(length,max(0,floor((time-shot*length)*24+.0001)/24));
    c.save();c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
    KazeFilm.set(c,art);
    c.save();takes[i][shot](c,art,t,ease(t,0,length),memory||{},reduced);c.restore();
    const vignette=c.createRadialGradient(836,397,283,836,397,1037);
    vignette.addColorStop(0,'#26132f00');vignette.addColorStop(1,'#120c26a6');
    wash(c,vignette);
    if(!reduced){
      c.globalAlpha=1-ease(t,0,shot===0?.46:.17)*(1-ease(t,shot===3?3.92:4.31,length));
      wash(c,'#101120');
    }
    c.restore();
  }
  globalThis.KazeWindFilm={names,duration:()=>4*length,caption,draw,lamp,offer};
})();
