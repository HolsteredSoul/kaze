// The last five seconds of The Paper Crane. Stage coordinates are 1672 by 941.
// The roof and courier share one world transform, with the toe locked to a tile
// during each support phase. The camera tracks separately from the gait.
(() => {
  'use strict';
  const {sin,cos,hypot,atan2,PI,min,max,floor,pow,exp}=Math;
  const sat=x=>max(0,min(1,x)), mix=(a,b,u)=>a+(b-a)*u;
  const smooth=(u,a,b)=>{const v=sat((u-a)/(b-a));return v*v*(3-2*v)};
  const ink='#140e1b',light='#ffdb8c',gold='#d18d44';
  const step=261, start=.54, period=.33, take=6.6, lift=start+period*take;
  const edge=6*step+154;
  function knot(u,poses){
    let i=1;
    while(i<poses.length-1 && u>poses[i][0])i++;
    const [a,...p]=poses[i-1],[b,...q]=poses[i],v=sat((u-a)/(b-a));
    return p.map((x,j)=>{
      const l=poses[max(0,i-2)],r=poses[min(i+1,poses.length-1)];
      const m=(q[j]-l[j+1])*(b-a)/(b-l[0]);
      const n=(r[j+1]-x)*(b-a)/(r[0]-a);
      return mix(x,q[j],v*v*(3-2*v))+v*(1-v)*((1-v)*m-v*n);
    });
  }
  const stridePhase=t=>t<start?-.627*(1-sat((t-.126)/.414)**2):min(take,(t-start)/period);
  function rig(t){
    const p=stridePhase(t),u=p-floor(p);
    const air=max(0,t-lift),q=.717*(1-exp(-air*2))+.127*air;
    const rise=438*q-245*q*q;
    const x=step*p+424*q;
    let [h]=knot(u,[[0,155],[.21,142],[.36,151],[.6,177],[.73,183],[.90,170],[1,155]]);
    // Compression on the take-off leg and a deep anticipatory crouch.
    h-=20*pow(sin(PI*sat((p-5.91)/.69)),2);
    if(t<start)h=knot(t,[[0,154],[.2,115],[.315,151],[.407,174],[.54,155]])[0];
    const lean=.39+.046*cos((u-.2)*2*PI)+.21*pow(1-smooth(t,.2,1.3),2)
      -.24*(1-smooth(t,.02,.21))-.185*smooth(p,6.21,6.63)+.095*smooth(q,.11,.88);
    const rate=t-air+.65*q;
    // Flight time stretches as the camera eases past the last eave.
    const run=smooth(t,.15,.56),reach=smooth(q,0,.58);
    const track=smooth(t,.12,2.53);
    const scale=1.91-.50*track-.398*smooth(q,-.11,1.09);
    const cx=606+138*track+126*q;
    const cy=821-77*track-.29*rise+((t<start?h:155)-155)*(scale-.94);
    return {p,x,h,lean,run,q,reach,rate,t,cy,cx,scale,rise};
  }

  function toe(p){
    // Coordinates relative to the hip horizontally and the tiles vertically.
    const v=(p+2)%2;
    if(v<.6)return [86-step*v,0,.86*smooth(v,.22,.614)];
    return knot(v,[
      [.58,86-step*.58,0,.83],[.6,86-step*.6,0,.86],
      [.78,-111,58,1.42],[1,-115,102,1.53],[1.2,-65,107,1.44],
      [1.39,17,104,1.13],[1.60,110,76,.57],[1.79,133,31,.16],
      [1.92,106,9,.10],[2,86,0,0]
    ]);
  }
  function legPose(m,near){
    let [x,z,a]=toe(m.p+(near?0:1));
    if(m.t<start){
      if(near){
        x=knot(m.t,[[0,-91],[.205,-91],[.33,-50],[.443,39],[.50,78],[.54,86]])[0]-m.x;
        z=knot(m.t,[[0,0],[.205,0],[.33,57],[.443,40],[.50,10],[.54,0]])[0];
        a=.53*sin(sat((m.t-.21)/.33)*PI);
      }else{
        const u=smooth(m.t,.29,.446);
        x=mix(-204-m.x,x,u);
        z*=u;
        a=mix(.22+.77*smooth(m.t,.17,.35),a,u);
      }
    }
    x-=31*cos(a)-15*sin(a);
    let y=m.h-z-31*sin(a)-15*cos(a);
    if(m.q>0){
      const q=m.q;
      [x,y,a]=near
        ?knot(q,[[0,x,y,a],[.15,-124,96,1.31],[.44,-141,68,1.58],[.72,-131,67,1.59],[1,-119,93,1.37]])
        :knot(q,[[0,x,y,a],[.17,59,40,.94],[.41,45,42,1.16],[.76,77,52,.91],[1,98,67,.6]]);
    }
    // Two-bone solve. The knee bends toward the morning light.
    const d=hypot(x,y),b=atan2(x,y),v=acosSafe(d/168);
    const kx=84*sin(b+v),ky=84*cos(b+v);
    return {x,y,a,kx,ky,b:b+v,f:atan2(x-kx,y-ky)};
  }
  const acosSafe=u=>Math.acos(min(1,max(-1,u)));
  const shapes=new Map();
  function path(d){if(!shapes.has(d))shapes.set(d,new Path2D(d));return shapes.get(d)}
  function paint(c,d,fill,stroke,w=1){
    const p=path(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
    return p;
  }
  function line(c,x,y,s,b,color,w=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(s,b);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function dot(c,x,y,r,col){
    c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=col;c.fill();
  }
  function stroke(c,col,w){
    c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  function blend(c,x,y,x1,y1,pal){
    const g=c.createLinearGradient(x,y,x1,y1);
    for(let i=0;i<pal.length;i++)g.addColorStop(i/(pal.length-1),pal[i]);
    return g;
  }
  function wash(c,x,y,r,col,end='#fff9b600'){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,end);
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  // Use the brocade from the courier portrait as the fabric swatches.
  function cloth(c,img,p,u,v,w,h,x,y,a,b){
    c.save();c.clip(p);c.drawImage(img,u,v,w,h,x,y,a,b);c.restore();
  }
  const ridge='M-19 -8 Q-33 8 -28 24 L-31 31 Q-39 46 -28 69 L-32 79 L-26 83 L-22 91 L-6 92 L8 99 L22 94 L20 89 L30 87 Q36 71 27 49 Q27 29 23 14 L18 0 Q4 -17 -19 -8Z';
  const panel='M-14 -9 Q-33 13 -25 28 L-29 33 Q-33 69 -19 85 Q6 97 27 86 L25 34 L21 7Z';
  function leg(c,img,pos,near){
    const {kx,ky,x,y,b,f,a}=pos;
    c.save();c.translate(kx,ky);c.rotate(-f);
    const shin=paint(c,'M-18 -8 L17 -8 Q19 18 14 39 L10 76 L11 87 L-9 87 L-12 52 Q-18 37 -18 -8Z',
      blend(c,-14,20,14,20,['#1c1525','#695244','#c29866','#f3c888']),ink,2.6);
    cloth(c,img,shin,407,765,90,128,-15,-4,31,90);
    c.save();c.clip(shin);
    for(let n=0;n<6;n++){
      const d=9+11*n,off=n%2?1:-1;
      line(c,-20,d-10*off,20,d+10*off,'#181424',5.3);
      line(c,-20,d-10*off-2.3,20,d+10*off-2.3,'#574333',.98);
    }
    c.restore();
    paint(c,'M-12 65 L10 63 L10 74 L-12 74Z','#1c1620');
    line(c,-11,66,9,64,gold,1.7);
    c.restore();
    c.save();c.translate(x,y);c.rotate(a);
    paint(c,'M-11 -12 L9 -15 Q13 -1 25 2 Q35 2 33 13 L29 15 L-9 15 Q-16 11 -13 5 Z',
      blend(c,-12,10,26,0,['#100c15','#1b1620','#514239','#1b1620']),ink,2);
    paint(c,'M-12 11 Q8 13 33 10 L31 15 Q9 17 -12 14Z','#aa7647',ink,1.25);
    paint(c,'M2 -10 L11 -7 L21 3 L13 2 Z M-11 3 L1 -4 L-5 5 L-13 9Z','#59453d');
    paint(c,'M10 10 Q18 0 22 3 L31 4 L19 5 L16 11 Z','#c28a4d',ink,1.2);
    line(c,15,0,29,3,'#fed387',1);
    c.restore();
    c.save();c.rotate(-b);
    paint(c,ridge,ink,ink,1.9);
    cloth(c,img,path(panel),830,736,236,226,-32,-8,62,99);
    paint(c,'M-20 11 L-14 47 L-5 63 L-20 51 L-12 80 L-25 65 L-19 87 L-27 82 L-32 62 L-26 48 L-28 39 L-24 22Z M21 9 L24 43 L15 27 L24 67 L22 80 L28 66 L28 59 L25 24Z','#16131dd7');
    paint(c,'M-16 17 L-12 46 L2 66 L-9 48 Z M14 7 L16 26 L12 48 L21 34Z M23 89 L13 88 L4 93 L18 91Z','#73655695');
    paint(c,'M-25 75 Q4 93 29 81 L25 88 L10 89 L4 94 L-22 88Z','#15101c',ink,.8);
    paint(c,'M-24 86 L-6 90 L-16 91 L-20 89 M19 77 Q29 61 20 22 L26 37 L30 67Z',gold);
    paint(c,'M21 9 Q28 28 27 47 L31 65 L27 74',null,'#ffc66d',1.65);
    if(!near)paint(c,ridge,'#120e22aa');
    c.restore();
  }
  const sleeve='M-18 0 Q-16 -20 6 -17 Q23 -16 26 5 L31 29 Q16 49 -20 47 L-21 38 L-26 40 L-24 16Z';
  function hand(c,open,grip){
    paint(c,'M-9 -7 L10 -5 L13 12 L8 19 L-9 21 L-13 9Z',
      blend(c,-9,4,12,4,['#100e1a','#493336','#241c27']),ink,1.72);
    paint(c,'M-11 5 Q-4 11 12 4 M-8 -1 Q-2 3 9 -1',null,'#97724e',1.4);
    for(let i=0;i<4;i++){
      const h=[14,17,15,10][i];
      c.save();c.translate(7.6-i*5.16,13+sin(i*.95)*1.6);
      c.rotate((i-1.5)*(.116+.041*grip)*open-.024);
      c.scale(.98,.37+open*h*(1+grip*(1-i)*.11)/17);
      paint(c,'M-2.8 -2 Q.3 -4 2.8 0 L2.5 9 L1.4 15 Q.4 18 -2 16 L-3 10Z',
        blend(c,-3,4,3,5,['#734025','#cf8144','#ffd093']),ink,1.17);
      line(c,-2,8,1,8.3,'#7b442c',.53);
      c.restore();
    }
    c.save();c.translate(10,3);c.rotate(.49-open*(1.23-.18*grip));
    paint(c,'M-3 -3 C2 -6 5 0 4 6 L3 8 Q6 17 -1 16 L-4 9Z','#db8f54',ink,1.3);
    line(c,3,4,3,12,light,1.16);
    c.restore();
  }
  function arm(c,img,m,near){
    const sign=near?1:-1;
    const swing=sign*(-cos(PI*(m.p+.18)));
    const open=smooth(m.q,0,.41);
    let a=mix(-sign*.87-.37,-.42+swing*1.05,m.run);
    let d=a+1.63+.46*swing;
    a=mix(a,near?.81+.49*m.reach:-1.84+.48*m.reach,open);
    d=mix(d,near?2.88-.89*m.reach:-.91+.13*m.reach,open);
    const sx=86*sin(m.lean)+swing*9,sy=-86*cos(m.lean)+(near?3:-3);
    const ex=sx+58*sin(a),ey=sy+58*cos(a);
    c.save();c.translate(sx,sy);c.rotate(-a);
    paint(c,'M-13 0 Q-13 18 -12 57 Q-12 69 1 69 Q15 68 12 51 L11 8Z','#2b1d23',ink,2);
    paint(c,'M-12 54 L5 38 L-9 59 M9 41 Q4 58 -9 65 L6 62Z','#554138');
    c.restore();
    c.save();c.translate(ex,ey);c.rotate(-d);
    const fore=paint(c,'M-11 -6 Q-13 7 -10 20 L-8 53 L9 53 Q14 12 11 0 Q0 -12 -11 -6Z','#ae754e',ink,2);
    cloth(c,img,fore,407,770,93,98,-13,-5,26,53);
    paint(c,'M-11 -3 L-9 31 L-8 43 L-3 44 L-6 16 L-7 4Z','#401a2391');
    line(c,10,0,9,32,light,1.55);
    paint(c,'M-11 35 L11 33 L10 54 L-10 55Z','#211724',ink,1.4);
    line(c,-11,35,11,33,light,2);
    line(c,-10,41,9,39,gold,1);
    c.translate(0,49);c.rotate(near?open*.19:-open*.08);
    c.scale(.91,.94);
    hand(c,open,sin(m.q*PI));
    c.restore();
    c.save();c.translate(sx,sy);c.rotate(-a);
    paint(c,sleeve,'#1b131e',ink,2);
    cloth(c,img,path(sleeve),858,746,223,225,-25,-19,56,67);
    paint(c,'M-17 -1 Q-26 23 -16 41 L-2 31 L-10 41 L7 39 L-18 48 L-26 41 L-20 20Z M-7 -16 L7 -5 L3 4 L18 -3 L13 -14Z','#160f1eb0');
    paint(c,'M-18 44 Q4 44 30 26 L30 31 Q4 48 -19 47Z',gold,ink,.98);
    paint(c,'M-17 45 Q12 41 30 26 M5 -16 Q23 -15 25 5 L30 24',null,'#ffd48b',1.3);
    if(!near)paint(c,sleeve,'#1d0c1d85');
    c.restore();
  }
  function torso(c,img,m){
    c.save();c.rotate(m.lean);
    const robe=paint(c,'M-21 -102 Q-37 -92 -33 -61 L-28 -25 L-33 -8 L-24 -6 L-37 24 Q-7 32 34 24 L28 9 L34 8 L25 -20 L27 -48 Q39 -64 30 -86 Q21 -101 -21 -102Z','#32252a',ink,2.6);
    cloth(c,img,robe,728,785,140,153,-39,-103,76,128);
    paint(c,'M-23 -84 Q-28 -60 -19 -35 L-15 -19 L-23 -29 L-25 17 L-30 22 L-24 -8 L-33 -9 L-29 -21 L-34 -72Z M-23 -30 L21 -56 L-7 -23 L24 -42 L10 -19Z','#151121c9');
    paint(c,'M23 -89 Q19 -51 -14 -17 L-12 -24 Q14 -51 19 -84Z M-29 16 Q-5 26 28 19 L18 24 L-31 22Z',gold);
    paint(c,'M26 -87 Q39 -67 27 -49 L24 -23 L30 -41 L28 -49Z M6 -19 L26 -39 L9 -18Z',light);
    paint(c,'M-30 -19 Q0 -10 29 -22 L31 -9 Q8 4 -32 -3Z','#3c1d21',ink,2);
    for(let j=0;j<3;j++){
      c.save();c.translate(0,j*4);
      paint(c,'M-32 -17 Q6 -11 30 -21',null,'#a85a21',4.1);
      paint(c,'M-32 -18 Q6 -12 30 -22',null,'#f9bc56',1.7);
      c.restore();
    }
    for(let j=0;j<17;j++)line(c,-31+j*3.6,-16-1.5*cos(j*.33),-28+j*3.6,-4-2.9*cos(j*.32),'#77351d',.81);
    c.restore();
    // The tied cord is a second, shorter pendulum below the streaming scarf.
    c.save();c.translate(22,-8);
    for(let i=0;i<2;i++){
      c.save();c.rotate(.36+.67*m.run+.21*i+.09*sin(PI*2*m.p+i)+.25*m.reach);
      paint(c,'M0 0 Q-2 20 6 32 T5 56',null,ink,5.6);
      paint(c,'M0 0 Q-2 20 6 32 T5 56',null,gold,3.8);
      paint(c,'M1 0 Q-1 20 7 32 T6 56',null,'#ffe293',.95);
      c.translate(5,56);c.rotate(.33*sin(14*m.rate+1.3*i));
      paint(c,'M0 0 Q-6 8 -4 20 L0 15 L3 23 L3 18 L7 22 L4 6Z','#af5821',ink,.8);
      for(let j=0;j<4;j++)line(c,j-1,3,3*j-3,19-j%3*2,light,1);
      dot(c,0,1,4,ink);dot(c,1,.5,3,gold);
      c.restore();
    }
    dot(c,0,-1,8,ink);dot(c,0,-2,6,gold);dot(c,1,-4,2.5,light);
    c.restore();
  }

  // A strip is projected from its continuously changing ridge. The signal
  // travels from the knot through the silk; the back fold trails a beat behind.
  function silk(c,x,y,m,part){
    const hair=part>=3;
    const phase=m.rate*8.6-.79*part,air=m.reach;
    const length=[318,265,303,196,201,176,231][part];
    const base=[0,24,-21,-15,4,-38,15][part];
    const swing=[37,44,24,23,48,28,45][part];
    const width=[18,17,7.5,16,4.5,3.2,2.5][part];
    const points=[],N=55;
    for(let i=0;i<=N;i++){
      const u=i/N;
      const lag=phase-7*u+sin(phase*.57-u*5)*.45;
      const dy=base*u+swing*u*sin(lag)+sin(phase-15*u)*u*6
        +u*u*(157*(1-m.run)-7+57*air)+u*(m.run*.7+.3)*(42*pow(sin(m.q*PI),2)-8)
        -(hair?22:0)*sin(PI*u)+9*u*sin(phase*.63-3*u);
      const xx=x-length*u*(.842+.16*m.run)+(hair?7:16)*u*cos(lag);
      const w=width*(.7+.3*sin(lag-.4))*min(1,5*(1-u))*(hair?pow(1-u,.47):1)*(.18+.82*smooth(u,0,.11));
      points.push([xx,y+dy,w]);
    }
    const ribbon=(low,high,color,lo=0,hi=N)=>{
      c.beginPath();
      for(let i=lo;i<=hi;i++){const [a,b,w]=points[i];c.lineTo(a,b+w*low)}
      for(let i=hi;i>=lo;i--){const [a,b,w]=points[i];c.lineTo(a,b+w*high)}
      c.closePath();c.fillStyle=color;c.fill();
    };
    ribbon(-1.1,1.1,hair?'#150e16':'#61131a');
    ribbon(-1,.72,hair?'#24151a':'#bf1611');
    ribbon(-.99,-.82,hair?'#602f1b':'#ff6532');
    for(let i=0;i<29;i++){
      const a=(i*17+part*5)%43,b=min(N,a+6+(i*37)%19);
      const t=.81*sin(i*14.7);
      ribbon(t,t+(i%3?.073:.029),hair?i%2?'#6e391f':'#090812':i%2?'#f02912':'#84121a',a,b);
    }
    if(!hair&&part!==2){
      // Irregular broken strokes follow the weave at the shoulder and the hem.
      for(let i=0;i<125;i++){
        const a=1+(i*19%53),b=min(N-1,a+1+(i%9===0?2:0));
        const u=1.65*hash(i+85)-.81;
        const [x,y,r]=points[a],[xx,yy,w]=points[b];
        line(c,x,y+r*u,mix(x,xx,.31),mix(y+r*u,yy+w*u,.31),i%3?'#440f1d46':'#fff3ad81',.28+.83*hash(i));
      }
      ribbon(-.84,-.76,'#fbc156',6,50);
      for(let j=13;j<43;j+=7){
        for(let i=0;i<3;i++){
          c.beginPath();
          const scale=.45+i*.16;
          for(let q=0;q<=15;q++){
            const u=j+q/3,h=floor(u),[a,b,w]=points[h],p=points[h+1];
            const dy=.3-scale*sin(q*PI/15);
            c.lineTo(mix(a,p[0],u-h),mix(b+dy*w,p[1]+dy*p[2],u-h));
          }
          stroke(c,'#ffb03e',.95);
        }
      }
    }
    ribbon(-1,-.97,hair?'#ffe5ae':'#ffea96',25,53);
  }
  function head(c,img,m,x,y){
    c.save();c.translate(x,y);
    c.rotate(m.lean*.25-.06+.08*sin(m.rate*7.3)*(1-m.run)-.09*m.reach);
    paint(c,'M-21 12 L-18 -25 L12 -25 L16 16Z','#704034',ink,1.65);
    paint(c,'M-29 -15 Q-46 -43 -21 -55 Q-2 -63 20 -44 L21 -14 L-4 0 Q-18 -1 -29 -15Z',
      blend(c,-26,-55,-14,-17,['#7e4d2a','#25121b','#160e1c']),ink,1.55);
    for(let i=0;i<23;i++){
      c.beginPath();c.moveTo(-6+i*.81,-53+i*2.24);
      c.quadraticCurveTo(-31,-62+i*3,-32,-48+i*.41);
      stroke(c,i%4?'#1e1217':'#6a391e',1.06);
    }
    c.save();c.translate(20,-43);c.scale(-.132,.13);c.translate(-765,-266);
    c.clip(path('M596 -10 H967 L920 190 Q944 375 815 530 L762 592 L570 590Z'));
    c.drawImage(img,575,0,375,587,575,0,375,587);
    c.restore();
    paint(c,'M-7 -59 L-39 -45 L-36 -41 L-6 -54Z','#b31f16',ink,1.25);
    paint(c,'M-30 -51 Q-40 -30 -9 -5 Q-29 -14 -31 -21 Q-26 -12 -21 -11 Q-34 -15 -32 -40Z','#23131a');
    paint(c,'M-30 -39 Q-33 -20 -5 -7 M-30 -33 Q-42 -20 -19 -12 M-27 -38 Q-24 -17 3 -12',null,'#61381fa5',.95);
    dot(c,-33,-44,6,ink);dot(c,-33,-45,5,gold);
    for(let j=0;j<6;j++)dot(c,-33+cos(j*PI/3)*4,-45+sin(j*PI/3)*4,1.7,light);
    const swing=sin(m.rate*9.5);
    line(c,-33,-43,-41-4*swing,-26,'#c57924',.96);
    line(c,-34,-43,-44-5*swing,-32,'#e6ab42',.95);
    dot(c,-42-4*swing,-26,2.03,'#ec9b3e');dot(c,-42-4*swing,-27,.94,light);
    dot(c,-44-5*swing,-32,1.28,'#f8c55d');
    paint(c,'M-33 -46 Q-57 -53 -76 -32 L-60 -44 L-74 -31 Q-53 -46 -34 -41Z','#c92517');
    c.restore();
  }
  function runner(c,m,img){
    const neckX=98*sin(m.lean)+8,neckY=-98*cos(m.lean)-2;
    for(const i of [4,3,5,6])silk(c,neckX-29,neckY-47,m,i);
    for(const i of [2,1])silk(c,neckX-16,neckY+7,m,i);
    arm(c,img,m,false);
    leg(c,img,legPose(m,false),false);
    c.save();c.translate(3,-7);c.rotate(-.31+.052*sin(m.rate*11.2));
    paint(c,'M-190 -2 L-187 -6 L67 -5 L68 6 L-186 6Z','#130e17',ink,1.5);
    for(const j of [-184,-180,-44,29,58,64])line(c,j,-5,j,5,gold,2.4);
    line(c,-180,-4,28,-4,'#b55129',1);
    for(let i=0;i<10;i++){
      const x=-168+i*12;
      line(c,x,-3,x+6,3,'#724521',.55);
      line(c,x+6,3,x+12,-3,'#d98831',.67);
      dot(c,x+5.5,.4,.94,gold);
    }
    line(c,27,-15,27,14,ink,6);line(c,27,-14,27,13,gold,3);
    c.restore();
    leg(c,img,legPose(m,true),true);
    torso(c,img,m);
    arm(c,img,m,true);
    head(c,img,m,neckX,neckY);
    silk(c,neckX-9,neckY+6,m,0);
    c.save();c.translate(neckX,neckY+3);c.rotate(.18*m.lean);
    const wrap=paint(c,'M-29 -13 Q-4 2 24 -6 L26 7 L20 9 L19 15 Q-11 24 -34 1 L-30 -2Z','#ac1511',ink,1.75);
    cloth(c,img,wrap,707,574,323,145,-35,-15,65,34);
    paint(c,'M-28 -12 Q-2 -1 23 -6 M-30 1 Q0 22 22 8',null,'#ff8633',1.6);
    c.restore();
  }
  // Japanese barrel tiles, rubbed gilt ridge ends, stacked lacquer beams.
  function crest(c,x,y,r){
    c.save();c.translate(x,y);c.scale(r/17,r/17);
    dot(c,0,0,17.3,ink);
    dot(c,0,0,15.2,blend(c,-9,-11,7,13,['#ffdc85','#a0632b','#523021']));
    dot(c,0,0,13.4,'#291621');
    for(let i=0;i<10;i++){
      c.rotate(PI/5);
      paint(c,'M0 0 C-4 -8 -3 -13 0 -12 C3 -12 4 -8 0 0Z',i%3?gold:light);
      dot(c,0,-8.2,1.1,'#fff3c2');
    }
    dot(c,0,0,4,ink);dot(c,.5,-.5,3,gold);
    c.restore();
  }
  function roof(c,m){
    c.save();c.translate(edge,0);
    const first=max(-80,floor((m.x-edge-m.cx/m.scale-90)/47));
    const last=min(-1,first+floor(1672/(47*m.scale))+6);
    const left=first*47;
    c.fillStyle=blend(c,0,88,0,242,['#211728','#a8491c','#521c19','#150d16']);
    c.fillRect(left,82,-left-63,435);
    // Slatted screen catching the rim light, glimpsed below the roof.
    for(let i=first;i<=last;i++){
      const x=i*47-83;
      c.fillStyle=blend(c,x,0,x+42,0,['#251423','#49241d','#683623','#351624']);
      c.fillRect(x,174,43,270);
      for(let j=0;j<4;j++)line(c,x+j*12,174,x+j*12,427,ink,4);
      for(let j=0;j<10;j++)line(c,x,177+j*19,x+46,177+j*19,ink,3);
    }
    for(let i=0;i<4;i++)line(c,left,128+i*8,-64,128+i*8,'#311118',i%2?4:1);
    for(let i=first;i<=last;i++){
      if(i%3===0){
        const x=47*i-66;
        c.save();c.translate(x,0);
        paint(c,'M-24 122 H26 L22 139 H16 L14 171 L7 175 L4 204 L-7 208 L-14 174 L-17 165 L-22 159Z','#3b2322',ink,2);
        paint(c,'M-19 133 L22 132 L18 145 L4 146 L9 166 L-7 165 L-15 155Z','#7e3e23',ink);
        paint(c,'M-15 138 H19 M-9 154 H8 M-4 188 L-5 164',null,gold,1.4);
        crest(c,1,148,9.5);
        c.restore();
      }
    }
    c.fillStyle='#1f1320';c.fillRect(left-50,58,-left+10,65);
    c.fillStyle=blend(c,0,104,0,126,['#35161a','#922e18','#a43517','#481821']);
    c.fillRect(left-50,98,-left+14,22);
    line(c,left,121,-40,121,gold,1.7);
    const roofShadow=blend(c,0,1,0,94,['#201826','#4a3840','#170f1a','#251729']);
    c.fillStyle=roofShadow;c.fillRect(left-36,4,-left+4,98);
    for(let i=first;i<=last;i++){
      const x=i*47;
      c.save();c.translate(x,0);
      const shine=.5+.5*cos(i*23.9),tile=blend(c,-30,31,20,43,
        ['#171421','#302836',shine>.77?'#8c6450':'#6e5349','#403442','#211827','#0e1020']);
      paint(c,'M-5 4 L26 2 Q21 41 -24 89 Q-40 97 -55 87 Q-23 45 -5 4Z',tile,ink,1.5);
      paint(c,'M-36 85 Q-17 41 -15 37 L-19 71 L-35 89 M-3 78 L17 28 L15 51 L8 59Z','#150e1cab');
      paint(c,'M-54 87 Q-27 57 -9 11 M-28 76 L-19 65 M-24 76 Q-15 78 -9 73',null,'#d4924d',1.05);
      paint(c,'M-9 27 Q8 30 16 41 M-26 51 Q-11 52 0 66',null,ink,2);
      paint(c,'M-9 26 Q5 28 10 34 M-26 50 L-15 52 M-40 86 Q-36 72 -29 65',null,gold,1.1);
      crest(c,-38,87,15.8);
      const glaze=blend(c,0,0,0,23,['#ffecaa','#eab265','#675054','#302433','#201322']);
      paint(c,'M-7 1 L46 1 Q56 5 47 18 L-4 20 Q1 8 -7 1Z',glaze,ink,1.4);
      paint(c,'M-5 .7 L34 .7 M-3 19 L-1 13 M24 5 L30 5',null,'#fff0b7',1.8);
      // Worn glaze. Generate the dashes in two batches along the local slope.
      for(let n=0;n<2;n++){
        c.beginPath();
        for(let j=0;j<73;j++){
          const b=2+hash(i*133+j+618*n)*82,a=hash(i*11+j+n*7)*44-b*.51;
          c.moveTo(a,b);c.lineTo(a+1.6+1.78*sin(j),b-1.23*hash(j));
        }
        stroke(c,n?'#f4b66553':'#0e0913a0',n?.8:1.17);
      }
      c.restore();
    }
    // At the projecting hip the ridge and tile edge curl toward the sky.
    c.save();
    paint(c,'M-48 21 L-15 15 Q0 1 -8 -22 C5 -42 27 -32 23 -2 L-14 83 Q-19 100 -42 96 L-52 84Z',
      blend(c,-20,14,6,25,['#211726','#665052','#b78c57','#52352c','#19121c']),ink,2.2);
    paint(c,'M-68 0 Q-24 3 -10 -18 L-6 -15 Q-17 1 -9 18 L-62 21 Q-53 12 -68 0Z',
      blend(c,0,0,0,24,['#ffdf9d','#51404a','#100f1b']),ink,2.1);
    paint(c,'M-58 2 Q-26 4 -13 -13 M-1 44 Q-14 67 -22 75',null,light,2.2);
    crest(c,7,-14,18.5);crest(c,-34,84,21);
    paint(c,'M-83 108 Q-47 107 -32 94 C-1 75 -10 47 -33 59 C-23 64 -24 73 -39 75 Q-44 96 -83 96Z','#3e1920',ink,3);
    paint(c,'M-95 100 Q-30 104 -29 76 M-72 107 Q-20 104 -15 80',null,'#d18a33',2.2);
    c.translate(-56,111);c.rotate(.12+.22*sin(m.rate*5));
    line(c,0,0,0,33,ink,2.1);
    paint(c,'M-12 47 Q-9 22 0 24 Q9 24 13 47 Q16 53 3 52 H-11 Q-14 51 -12 47Z',
      blend(c,-10,0,12,0,['#482822','#946131','#ffe193','#683729']),ink,1.5);
    line(c,-12,45,11,45,ink,1.8);
    dot(c,0,53,3,gold);line(c,0,52,0,65,gold);
    paint(c,'M-3 64 L3 64 Q-3 83 5 94 L-6 100Z','#b62019',ink);
    c.restore();
    const x=min(m.x-edge,-40);
    c.globalAlpha=.72*exp(-m.rise/48);
    c.translate(x-78,7);c.scale(1,.086);
    wash(c,0,0,195,'#170d17','#170b1400');
    c.restore();
  }
  function scatter(c,m){
    // A few resting leaves are lifted as a foot strikes the ridge. Their
    // velocity is resolved in the same coordinate frame as the planted toe.
    for(let i=0;i<7;i++){
      const since=m.t-(start+period*i);
      if(since>.79)continue;
      const u=max(0,since);
      for(let j=0;j<5;j++){
        const id=i*29+j*7,a=hash(id),b=hash(id+3);
        const x=i*step+63+48*b-u*(40+132*a),y=6-u*(102+146*b)+94*u*u;
        if(x<m.x-645||x>m.x+900)continue;
        const w=(.21+.28*a)*(1-smooth(u,.5,.79));
        if(w>.01)maple(c,x,y,w,1.42+a*.4+12*u*b,1.27+14*u,id);
      }
    }
  }
  const leaf='M1 11 L0 4 L-7 6 L-6 4 L-12 3 L-10 1 L-15 -3 L-6 -2 L-9 -9 L-6 -7 L-5 -10 L-2 -5 L0 -16 L3 -8 L3 -4 L8 -10 L8 -7 L11 -8 L7 -2 L14 -2 L10 1 L12 2 L6 4 L7 6 L1 4Z';
  const colors=['#e9270c','#b11514','#f1500a','#891423','#f88d23'];
  function maple(c,x,y,w,a,p,i){
    c.save();c.translate(x,y);c.rotate(a);
    c.transform(w*cos(p),w*.13*sin(a),w*.34*sin(p),w,0,0);
    paint(c,leaf,colors[i%5],'#5e1712a4',.42);
    if(w>.46){
      paint(c,'M0 4 L-11 -2 L-1 0 L-6 -6 L-1 -3 L0 -11 L3 -3 L9 -6 L4 2Z','#ff7e1a92');
      paint(c,'M1 9 L0 -12 M0 3 L9 -1 M0 2 L-6 -7',null,'#ffcd566b',.65);
    }
    c.restore();
  }
  function hash(i){const n=sin(i*43.23+91.241)*42252;return n-floor(n)}
  function leaves(c,m,front){
    const {q,rate,x,t}=m;
    for(let i=front?1:0;i<52;i+=2){
      const j=hash(i+10),k=hash(i+80),n=hash(i+461);
      const xx=(j*3760+3760-rate*(80+195*k)-x*(front?.82:.24))%3760-90;
      const yy=n*1180+103*sin(i+rate*3*k)-75;
      const w=(.21+k*.72)*(front?1.53:.65);
      if(xx>-65&&xx<1733&&yy>-70&&yy<1014){
        const clear=front?smooth(hypot(xx-m.cx-75,yy-m.cy+238*m.scale+m.rise),94,240):1;
        if(clear>.03)maple(c,xx,yy,w*clear,rate*(3+3*j)+i,rate*(6+2*n)+72*k,i);
      }
    }
    if(!q)return;
    // Fan of leaves pulled into the wake of the last push-off.
    for(let i=front?1:0;i<93;i+=2){
      const a=hash(i+6),b=hash(i+96),r=hash(i+234),f=max(0,q-.16*r);
      const xx=m.cx+(edge-x-69+122*r+f*(480*a-511)+55*f*cos(8*f+i))*m.scale;
      const yy=m.cy+m.scale*(f*(213*f-865*b-64)+64*f*sin(i+7*f)+r*24);
      const w=(.33+r*(front?1.38:.89))*smooth(f,0,.09);if(w<.034)continue;
      maple(c,xx,yy,w,i+12*f,36*b+14*f*(1+b),i);
    }
  }
  function streaks(c,m){
    c.save();
    const strength=smooth(m.t,.33,1.22);
    c.globalAlpha=strength*.87;
    for(let i=0;i<31;i++){
      const u=hash(i+11),k=hash(i+405),r=hash(i+569);
      const a=175+331*k;
      const x=2350-(m.rate*(490+590*u)+k*5420)%2690;
      const y=r*980-m.rise*.36;
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+a*.28,y-9,x+a*.51,y+22,x+a,y-7);
      stroke(c,'#fff4e590',.75+u*.74);
    }
    c.restore();
  }
  function draw(c,art,t){
    const m=rig(max(0,min(5,t))),u=smooth(t,-.27,3.7),q=m.q;
    const size=1.64-.22*u-.247*q;
    const fill=c.fillStyle,strokeColor=c.strokeStyle;
    c.save();c.lineCap=c.lineJoin='round';
    c.drawImage(art.day,-105-.064*(m.x+164)-65*q,-233+91*u+138*q,1860*size,845*size);
    c.save();c.globalCompositeOperation='screen';
    wash(c,990*size-105-.064*(m.x+164)-65*q,230*size-233+91*u+138*q,641,'#ffbe3582');
    c.restore();
    c.drawImage(art.tree,-590-.68*(m.x+164),206+.01*m.x-139*q,1160,590);
    c.save();c.translate(2420-.42*(m.x+164),323-74*q);
    c.scale(-1,1);c.drawImage(art.tree,-615,0,810,413);c.restore();
    leaves(c,m,false);
    streaks(c,m);
    c.save();c.translate(m.cx,m.cy);c.scale(m.scale,m.scale);c.translate(-m.x,0);
    roof(c,m);
    scatter(c,m);
    c.translate(m.x,-m.h-m.rise);
    runner(c,m,art.courier);
    c.restore();
    leaves(c,m,true);
    // Flecks of dust catch the sidelight near the rim of the roof.
    c.save();c.globalCompositeOperation='screen';
    for(let j=0;j<114;j++){
      const x=(hash(j+17)*1807+3600-120*m.rate-.42*m.x)%1807-60;
      const y=hash(j+137)*990+16*sin(j+m.rate*2)-m.rise*.94;
      dot(c,x,y,.5+1.5*hash(j+271),'#ffdb77a1');
    }
    c.restore();
    const v=c.createRadialGradient(819,374,284,834,422,1032);
    v.addColorStop(0,'#20081a00');v.addColorStop(1,'#1d091b63');c.fillStyle=v;c.fillRect(0,0,1672,941);
    c.restore();
    // The offline canvas exporter keeps the last paint in its JS properties.
    c.fillStyle=fill;c.strokeStyle=strokeColor;
  }
  globalThis.KazeRun={draw};
})();
