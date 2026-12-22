// Ren's chart and the sound of iron. The playhead also determines the
// previous positions of the spark, so seeking never leaves an old trail.
(() => {
  'use strict';
  const {sin,cos,PI,exp,atan2,hypot}=Math;
  const tau=PI*2;
  const shapes=new Map();
  function paint(c,d,fill,stroke,width=1){
    if(!shapes.has(d))shapes.set(d,new Path2D(d));
    const p=shapes.get(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  function stroke(c,color,width,...xy){
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function oval(c,x,y,w,h,color){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
  }
  function shade(c,x,y,X,Y,...colors){
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((color,j)=>g.addColorStop(j/(colors.length-1),color));
    return g;
  }
  const pulse=(t,at,w)=>exp(-(((t-at)/w)**2));

  // The same strip of red at the wrist, through the lamp and along the
  // road. A cut diamond in the paper reveals the burning end of the wick.
  function lamp(c,t,x,y,s,fx,light=1){
    c.save();c.translate(x,y);c.scale(s,s);
    const ink='#35162a',flicker=light*(.92+.06*sin(t*9)+.02*cos(t*13));
    if(light){
      c.save();c.globalAlpha*=flicker;
      fx.glow(c,0,0,157,'#ff8716');c.restore();
    }
    paint(c,'M-21 -46Q0 -94 21 -46',null,ink,5);
    paint(c,'M-21 -46Q0 -94 21 -46',null,'#ffc26a',1.7);
    const silk=shade(c,-43,0,43,0,'#551026','#df3516',light?'#ffba38':'#ae2421','#e83a14','#7f1520');
    paint(c,'M-25 -44C-51 -36 -46 36 -25 44H25C46 36 51 -36 25 -44Z',silk,ink,3);
    for(let i=-4;i<=4;i++){
      const w=43-.63*i*i,y=9*i;
      c.beginPath();c.moveTo(-w,y);c.quadraticCurveTo(0,y+5,w,y);
      c.strokeStyle='#6d142280';c.lineWidth=2;c.stroke();
    }
    for(const side of [-1,1]){
      c.fillStyle=ink;c.fillRect(-29,side*47-6,58,12);
      c.fillStyle='#f9b84c';c.fillRect(-27,side*47-3,54,3);
      c.fillStyle='#fff7ae';c.fillRect(-13,side*47-3,21,2);
    }
    paint(c,'M0 -36Q5 -22 27 0Q6 20 0 36Q-9 17 -27 0Q-5 -19 0 -36',
      light?'#ffcd58':'#641227',ink,3);
    paint(c,'M-4 29L-7 11Q-1 12 1 5L5 28L0 34Z','#bf2018',ink,1.4);
    if(light){
      c.save();c.globalCompositeOperation='screen';c.globalAlpha*=flicker;
      fx.glow(c,0,0,81,'#ff9d12');
      c.transform(1,0,.16*sin(7*t),flicker,0,0);
      paint(c,'M-1 12C-23 8 -5 -10 0 -27Q0 -16 8 -9L10 -17Q23 13 -1 12','#fffade');
      c.restore();
    }
    c.restore();
  }

  // Threads of one gust, tapering along the same path. Sample from page
  // time so that even the trailing sparks return to their places on seek.
  function wind(c,t,curve,width){
    c.save();c.lineCap='round';
    const track=(f,j)=>{
      const [x,y]=curve(f);
      return [x,y+width*sin(f*PI)*(.36*j+.28*sin(11*f-3*t+j))];
    };
    for(let j=-2;j<=2;j++){
      const start=(.38*t+.41*j+10)%1;
      c.beginPath();
      for(let k=0;k<=112;k++){
        const [x,y]=track(k/112,j);
        c.lineTo(x,y);
      }
      c.strokeStyle='#017f79a8';c.lineWidth=j?4:11;c.stroke();
      c.strokeStyle=j?'#adffebbd':'#8dffe9';c.lineWidth=j?1.9:5;c.stroke();
      for(let k=0;k<5;k++){
        const f=(start+.2*k)%1,[x,y]=track(f,j),[X,Y]=track(f*.962,j);
        stroke(c,'#eeffdc',1+4*sin(f*PI),X,Y,x,y);
      }
    }
    c.restore();
  }

  // A lateen sail over paired waves. The gold fleck is missing from the
  // seal after it lifts. This same crest marks the route in Ember Citadel.
  function emblem(c){
    oval(c,1,4,50,50,'#6e261deb');
    oval(c,0,0,49,49,shade(c,-28,-43,22,48,'#ffea85','#bc5b1b','#ffcc4a','#833022'));
    oval(c,0,0,44,44,'#9d3619');
    oval(c,0,0,41,41,'#ffe49b');
    paint(c,'M9 -31Q-6 -20 -26 6Q-10 0 9 6Z M13 -25L25 4L13 2Z','#bd2a15');
    stroke(c,'#7c2016',2,10,-32,10,7);
    paint(c,'M-29 8Q-19 5 -4 9T29 7Q23 15 -3 13T-29 8M-24 17Q-13 14 1 18T23 16Q15 25 0 22T-24 17','#b32b12');
  }
  function junk(c,x,y,s,angle){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
    const ink='#462635';
    paint(c,'M-69 -16Q-11 -2 67 -20L48 0Q2 12 -43 2Z M-54 -18L-52 -35H-25V-14Z M-61 -35L-42 -44L-18 -36Z',ink);
    stroke(c,ink,3,5,-92,5,-10);
    paint(c,'M3 -86Q-33 -78 -22 -21L5 -24Z M9 -76Q38 -56 39 -25L9 -22Z M43 -52L56 -27L43 -25Z','#99402c',ink,1.6);
    for(let j=0;j<4;j++)stroke(c,'#542134',1.3,-21,-33-12*j,30-3*j,-34-11*j);
    paint(c,'M5 -91Q-10 -99 -27 -89T-73 -85Q-43 -75 -26 -85T5 -87','#b83619');
    paint(c,'M-42 -6Q-2 0 51 -12Q27 -2 -42 -6','#e5a759');
    c.restore();
  }
  // Ink and gold sit on one sheet, with the old diagonal folds still visible.
  let paper;
  function chart(){
    const sheet=KazeFilm.createCanvas(600,346),c=sheet.getContext('2d',{willReadFrequently:true});
    const {flecks}=KazeFilm;
    c.translate(300,173);
    const shape='M-294 -157L-164 -159L-44 -157L62 -161L174 -158L293 -160L291 -59L295 21L292 159L114 158L4 162L-126 157L-291 160L-295 22L-292 -25Z';
    paint(c,shape,shade(c,-236,-110,224,160,'#ffe39d','#fff2c8','#f1c17e','#fff4c8','#db9853'),'#9e4a28',2);
    for(let i=0;i<flecks.length;i++){
      const [x,y,h,d]=flecks[i];
      c.fillStyle=i%3?'#62261b1c':'#fffbe274';
      c.fillRect(x*574-287,y*309-154,.8+5*h,.45+d);
    }
    for(const side of [1,-1]){
      c.save();c.scale(side,1);
      paint(c,'M-1 0L-289 -157L-159 -157L0 -159Z','#ffc78742');
      paint(c,'M0 0L-291 158L-143 157Z','#9446271a');
      stroke(c,'#95432662',1.6,-292,-158,0,0,-290,160);
      stroke(c,'#fff6dfb8',1,-289,-155,0,2,-291,159);
      paint(c,'M-292 -157H-220L-292 -90ZM-292 157L-292 96L-230 157Z','#a72b19');
      stroke(c,'#ffbc4d',3,-284,-108,-240,-151,-284,-151,-284,151,-244,151,-284,113);
      stroke(c,'#b76b31',2,0,-142,-274,-142,-274,142,0,142);
      stroke(c,'#99502992',1,0,-136,-268,-136,-268,136,0,136);
      c.restore();
    }
    // A procession of junks has been caught in a spiral above the waves.
    c.save();c.translate(8,-54);c.rotate(-.24);
    for(let j=0;j<15;j++){
      const w=23+10*j,h=w*.31;
      c.beginPath();c.ellipse(0,0,w,h,0,j*.73,3.4+j*.73);
      c.strokeStyle=j%3?'#843b25bd':'#d88f37';c.lineWidth=1+j%4*.56;c.stroke();
    }
    oval(c,0,0,12,8,'#a9311c');c.restore();
    junk(c,-140,72,1.1,-.12);
    junk(c,-29,47,.72,-.34);junk(c,76,3,.52,-.73);
    for(let j=0;j<6;j++){
      c.save();c.translate(-9*j,5*j);c.scale(1-j*.055,1);
      paint(c,'M-243 93Q-196 77 -164 86T-89 87Q-46 69 -17 77T46 75Q97 52 126 64Q117 60 87 74Q29 95 -9 87T-85 97Q-103 104 -147 95T-243 93',
        j%2?'#ae65342a':'#32293999');
      c.restore();
    }
    for(let i=0;i<82;i++){
      const [p,q,w]=flecks[i];
      oval(c,p*480-240,q*232-120,w*2.8,w*1.6,'#d39635cd');
    }
    c.save();c.translate(197,72);emblem(c);c.restore();
    KazeWindWorld.plum(c,-203,-85,1.27);
    stroke(c,'#a95c3375',2,0,-157,0,160);stroke(c,'#fffadbad',2,2,-157,2,160);
    return sheet;
  }

  function spark(c,t,path,r,fx,trail=1){
    const [x,y]=path(t);
    const {flecks}=KazeFilm;
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=trail;
    for(let j=0;j<3;j++){
      c.beginPath();
      for(let i=0;i<=34;i++){
        const u=i/34,[X,Y]=path(t-u*(.67+.18*j));
        c.lineTo(X,Y+sin(9*u+t*6+j*2)*u*(9+10*j));
      }
      c.lineWidth=j===0?4:1.6;c.strokeStyle=j?'#ffca49b3':'#ff9528ca';c.stroke();
    }
    for(let j=0;j<54;j++){
      const [f,h,w]=flecks[j],u=(f+t*.78)%1,[X,Y]=path(t-u*.91);
      c.globalAlpha=(1-u)*trail;
      oval(c,X+u*(w-.5)*78,Y+u*(h-.6)*108,1+3*w,1+3*w,j%2?'#ffde5e':'#fffdeb');
    }
    c.globalAlpha=1;
    fx.glow(c,x,y,r*5,'#ff7011');
    c.restore();
    c.save();c.translate(x,y);c.rotate(.17*sin(4*t));
    const z=r*(1+.12*sin(9*t));c.scale(z,z);
    paint(c,'M0 -1.55Q.15 -.18 1.19 0Q.13 .18 0 1.55Q-.19 .19 -1.19 0Q-.15 -.18 0 -1.55Z','#fffedb','#ffcc28',.14);
    oval(c,0,0,.27,.27,'white');
    c.restore();
  }

  function letter(c,a,t,u,fx,memory){
    const {ease}=KazeFilm;
    fx.cover(c,a.fleet,1.018+.064*u,.75,.46);
    c.fillStyle=shade(c,0,70,1110,300,'#060821aa','#140d33a0','#39134112');
    c.fillRect(0,0,1280,720);
    c.save();c.globalAlpha=.76;c.drawImage(a.cloud,392-62*t,323+6*sin(t),1141,380);c.restore();
    const arrive=ease(t,.04,1.31),open=ease(t,.06,1.32),lift=ease(t,2.96,4.84);
    const wicks=memory?.sash==='beacon',whole=memory?.sash==='gale';
    const rise=wicks||whole?67:0;
    const x=404+49*arrive-63*lift,y=485-176*arrive+67*lift+4*sin(t*2)-rise*arrive;
    if(wicks){
      // The nearest lamp catches first, then the ones along the cliff.
      for(let j=2;j>=0;j--){
        const z=1.61-.43*j,X=1117-j*110-31*u,Y=238-j*57;
        c.save();c.translate(X,0);c.rotate(.045*sin(2*t+j));
        stroke(c,'#311027',5,0,-12,0,Y-69*z);
        stroke(c,'#ffab46',1.5,0,-12,0,Y-69*z);
        KazeSea.silk(c,0,Y+47*z,t,53*z,8*z,-1.61,KazeSea.red,j);
        lamp(c,t+j,0,Y,z,fx,ease(t,.37+.53*j,1.1+.53*j));
        c.restore();
      }
    }
    c.save();c.translate(x,y);c.rotate(-.211+.134*arrive+.06*lift);
    c.drawImage(a.offer,-652,-70,968,645);
    if(wicks||whole){
      c.save();c.translate(-276,266);c.rotate(-.41);
      paint(c,'M-19 -48Q7 -43 21 -36L12 56Q-4 61 -24 53Q-4 36 -19 -48',
        shade(c,0,-49,0,54,'#ff863a','#c02619','#711322'),'#4e1021',3);
      stroke(c,'#ffcb72',2,15,-34,7,51);
      c.translate(4,26);c.rotate(.41);
      if(whole){
        KazeSea.silk(c,0,0,t,846,43,2.94+.07*sin(1.7*t),KazeSea.red);
      }else{
        for(let j=0;j<3;j++)KazeSea.silk(c,0,0,t,151-31*j,8,3.35+.14*j,KazeSea.red,j);
      }
      paint(c,'M-24 -13L9 -23L25 -3L11 16L-16 24L-28 7Z',
        shade(c,0,-24,9,23,'#ff9639','#d11c16','#671123'),'#570c1f',3);
      stroke(c,'#ffc65d',3,-20,4,9,-14,16,-6,-11,11);
      c.restore();
    }
    c.save();c.translate(1,141);c.scale(1,.22);
    const shadow=c.createRadialGradient(0,0,28,0,0,211);
    shadow.addColorStop(0,'#641116b0');shadow.addColorStop(1,'#4d121600');
    oval(c,0,0,211,211,shadow);c.restore();
    c.scale(1+.09*u,.82+.14*arrive);
    paper??=chart();
    c.drawImage(paper,-300,-173);
    // The flap lifts towards the lens, then lies behind the chart.
    const fold=cos(PI*open);
    if(fold>0){
      c.save();c.translate(0,-156);c.scale(1,fold);
      paint(c,'M-294 0L-13 306L293 0Z','#48192254');
      paint(c,'M-294 0L-8 290L293 0Z',shade(c,0,0,0,286,'#ffedc6','#efb970','#913428'),'#bf7428',2);
      paint(c,'M-270 11L-8 270L270 11L-8 215Z','#aa2014');
      c.restore();
    }
    c.restore();
    const path=s=>{
      const v=ease(s,2.78,5.21),hold=ease(s,.04,1.31),fall=ease(s,2.96,4.84);
      return [404+49*hold-63*fall+202+15*s/5.3+v*(564+50*sin(6*v)),
        485-176*hold+67*fall+4*sin(2*s)+54+12*fall-234*v-117*sin(PI*v)-rise*hold*(1-v)];
    };
    if(t>1.35)spark(c,t,path,2+15*ease(t,1.38,2.99)+12*lift,fx,ease(t,2.78,3.08));
  }
  function citadel(c,a,t,u,fx,memory){
    const {ease,leaf}=KazeFilm;
    const fly=ease(u,.05,.89);
    const scale=.91+.18*fly,left=(1280-1860*scale)*(.32+.68*fly);
    const top=-23-64*fly;
    c.drawImage(a.dusk,left,top,1860*scale,846*scale);
    c.save();c.globalAlpha=.68;c.drawImage(a.cloud,226-441*u,392,1304,433);c.restore();
    // A camera pan leaves Kaze at the pass as the spark finds the pagoda.
    const shift=797*ease(u,.07,.76);
    c.save();c.translate(714-shift,26+7*sin(3*t)-24*u);c.scale(-.68,.68);
    c.drawImage(a.courier,0,0);c.restore();
    const path=s=>{
      const k=ease(s,5.52,10.22);
      return [588+519*k+88*sin(PI*k)*sin(7*k),357-129*k-136*sin(tau*k)-32*cos(5*k)];
    };
    const light=ease(t,9.68,10.39);
    if(light){
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=light;
      fx.glow(c,1105,226,218,'#ff9619');
      for(let i=0;i<4;i++)fx.glow(c,1105,225-52*i,1+48*ease(t,9.65+.15*i,10.09+.15*i),'#ffb020');
      c.restore();
    }
    spark(c,t,path,26-10*fly+13*pulse(t,10.22,.28),fx);
    if(memory?.flock){
      for(let j=2;j>=0;j--){
        const f=ease(u,.04,1),x=-180+1130*f-j*138,y=329+75*sin(6*f)+57*j;
        KazePaper.draw(c,{time:t,x,y,span:225-106*f-20*j,yaw:.3+.5*f,pitch:.18,roll:.21*sin(6*f),
          flap:.76*sin(8*t+j*1.9),light:1});
      }
    }
    for(let j=0;j<5;j++){
      const v=(.141*j+.44*u)%1;
      leaf(c,1331-1514*v,65+416*v+68*cos(t+j*5),10+j%4*8,t,j+3);
    }
  }

  // The chains start slack. The pull arrives in waves, with each link
  // rotating to follow its neighbours and a damped recoil at each catch.
  function cable(c,t,x,y,X,Y,n,slack){
    const dx=X-x,dy=Y-y,span=hypot(dx,dy)/n,angle=atan2(dy,dx);
    c.save();c.translate(x,y);c.rotate(angle);
    const deflection=u=>{
      const pull=t-.41*u;
      const recoil=pull>0?sin(17*pull)*exp(-3*pull):0;
      return sin(PI*u)*(slack+24*recoil+4*sin(2.3*t-u*9));
    };
    for(let j=n;j>=0;j--){
      const u=j/n,d=deflection(u),z=span/54;
      c.save();c.translate(j*span,d);
      c.rotate(atan2(deflection(u+.5/n)-deflection(u-.5/n),span));c.scale(z,z);
      if(j%2){
        paint(c,'M-36 -4Q-35 -9 -21 -7L28 -6Q37 -6 36 0Q36 7 28 7L-27 7Q-37 7 -36 -4Z',
          shade(c,0,-7,0,7,'#ffcc79','#a95939','#50253a','#251832','#ad673c'),'#170e26',2);
        stroke(c,'#ffe9ac',1.6,-31,-4,14,-4);
        stroke(c,'#271930',4,-16,-3,-16,5);
      }else{
        const path='M-17 -15H17A15 15 0 0 1 17 15H-17A15 15 0 0 1 -17 -15Z';
        paint(c,path,null,'#170f24',15);
        paint(c,path,null,shade(c,0,-21,0,18,'#fff2c1','#cf6937','#653046','#40233c','#bb5427'),10);
        paint(c,'M-32 2Q-32 -16 -17 -16H6M18 -16Q27 -16 31 -6M-18 13H19',null,'#ffc26b',2);
      }
      c.restore();
    }
    c.restore();
  }
  function binding(c,a,t,x,y,size,fx){
    const k=Math.floor(t*24)%24;
    fx.glow(c,x,y,size*.75,'#ff5222');
    c.drawImage(a.ward,k%6*256,Math.floor(k/6)*256,256,256,x-size/2,y-size/2,size,size);
  }
  function moon(c,a,t,u,fx,memory){
    const {ease,flecks}=KazeFilm;
    const wide=ease(t,.7,3.7),pull=ease(t,2.17,2.50),hit=pulse(t,2.48,.13);
    const zoom=1.24-.18*wide;
    fx.cover(c,a.moon,zoom,.72-.29*wide,.32);
    c.save();c.globalAlpha=.63;c.drawImage(a.cloud,1004-52*t,30,862,287);c.restore();
    const x=947-228*wide-27*pull,y=401-83*wide-49*pull+3*sin(3*t);
    const slack=76-59*pull;
    c.save();
    c.translate(640,360);c.scale(1.94-.94*wide,1.94-.94*wide);c.translate(-640,-360);
    cable(c,t-.2,x,y,-76,-48,14,-slack);
    cable(c,t-2.4,x,y,1360,-72,13,slack);
    cable(c,t-2.51,x,y,570,801,9,-slack*.4);
    binding(c,a,t,x,y,268-72*wide,fx);
    // The second iron scrape throws a short fan of filings off the hub.
    for(let j=0;j<70;j++){
      const [h,p,d,k]=flecks[j],v=t-2.35-p*.22;
      if(v<0||v>.8)continue;
      const dx=cos(k*tau),dy=sin(k*tau),r=80+v*(80+260*h);
      const px=x+r*dx,py=y+r*dy+130*v*v;
      c.globalAlpha=(1-v/.8)*(.6+.4*d);
      stroke(c,'#ffe388',.7+2*k,px,py,px-12*h*dx,py-12*h*dy);
    }
    c.restore();
    c.save();c.globalAlpha=hit*.5;fx.glow(c,x,y,301,'#ffda62');c.restore();
    if(memory?.gate){
      wind(c,t,f=>[-18+662*f,467-116*f+62*sin(5.8*f-1.02+.32*sin(t*2))],49);
    }
    if(memory?.rescue){
      const f=ease(t,0,5.2),X=-78+682*f,Y=484-137*f+42*cos(5.3*f);
      fx.glow(c,X,Y,124,'#ffb244');
      KazePaper.draw(c,{time:t,x:X,y:Y,span:327-123*f,yaw:.26+.3*f,pitch:.16,
        roll:.25*cos(2*t),flap:.78*sin(t*7.5),light:1});
    }
  }
  // The two adults brace against the gust. The child points as the
  // guardian first becomes visible through the smoke.
  function resident(c,t,x,size,coat,arm,child){
    const ink='#161423',rim='#ffac5e';
    c.save();c.translate(x,490);c.scale(size,size);
    const brace=KazeFilm.ease(t,8.45,9.25);
    const sway=sin(2*t+x),look=KazeFilm.ease(t,6.4,7.8);
    paint(c,'M-20 -58L-10 -8L-2 -3L-1 0H-24L-31 -54ZM-4 -54L17 -10L27 -6L28 0H6L-21 -43Z',ink);
    c.translate(0,-46);c.rotate(-.02*sway-.12*brace);c.translate(0,46);
    paint(c,'M-21 -106L-7 -115L9 -110L17 -90L9 -71Q14 -47 23 -34Q8 -20 -35 -20L-38 -35L-53 -34Q-32 -59 -25 -81Z',
      shade(c,-19,-80,22,-78,'#18152a',coat,'#633330'),ink,3);
    paint(c,'M6 -110L17 -91L10 -72Q16 -50 23 -35L13 -37L4 -68L-3 -82Z',coat);
    paint(c,'M-34 -30Q-9 -28 20 -40L21 -36Q-8 -23 -34 -27ZM-28 -72L-14 -67L-26 -32L-19 -62Z','#d7975185');
    paint(c,'M-26 -34L-27 -55L-29 -33ZM-18 -46L-12 -64L-13 -47ZM-1 -34L3 -64L6 -37Z','#17132891');
    paint(c,'M-25 -82L14 -79V-68L-29 -72Z',shade(c,-29,-80,14,-68,'#672236','#b34323','#f28a35'),ink,2);
    stroke(c,rim,1.6,-23,-82,14,-79);
    c.save();c.translate(-2,-110);c.rotate(-.13-.19*look+.03*sway);
    paint(c,'M-9 1L-10 -14L-15 -23Q-14 -41 6 -37Q15 -32 13 -23L18 -17L14 -16L12 -8L6 -7L6 1Z',shade(c,-9,-14,16,-19,'#74312b','#d07845','#ffc670'),ink,1.8);
    paint(c,'M-11 -7Q-31 -26 -16 -36Q6 -50 14 -29L1 -32L5 -22L-5 -26L-2 -11Z',ink);
    if(!child){
      oval(c,-14,-38,10,9,ink);
      stroke(c,rim,1.6,-17,-32,-10,-40);
      c.save();c.translate(-14,-37);c.rotate(.19*sin(6*t)+.38*brace);
      paint(c,'M0 0Q-25 -9 -30 2T-60 8Q-42 20 -26 6T0 4ZM-12 0Q-38 0 -55 -11Q-36 7 -12 4Z','#802023');
      stroke(c,rim,1,-6,-2,-22,-3,-32,2);c.restore();
    }
    paint(c,'M-16 -34Q-5 -45 7 -37Q-1 -40 -16 -34ZM-15 -29L-12 -19L-18 -27Z','#65403d');
    stroke(c,rim,1.7,10,-33,14,-24,13,-22,18,-17,14,-16,12,-10);
    stroke(c,ink,1.8,6,-25,12,-26);
    stroke(c,ink,2,9,-22,12,-22);stroke(c,ink,1,11,-13,14,-13);
    c.restore();
    c.save();c.translate(-10,-100);c.rotate(arm-.09*sway-(child?.97*look:0));
    paint(c,'M18 -5L48 -9L53 -13L58 -21Q61 -22 59 -14L63 -14L65 -8Q64 -3 59 -3L50 -2L27 8Z','#d4864b',ink,1.7);
    if(child)stroke(c,rim,3,56,-12,71,-16);
    else{
      stroke(c,rim,1.8,56,-12,68,-21);
      stroke(c,rim,1.8,58,-8,68,-13);
      stroke(c,'#f5a153',1.8,61,-6,68,-9);
    }
    paint(c,'M-9 -3Q-1 -14 13 -7L39 -10L41 9L32 25Q6 19 -7 7Z',shade(c,16,-9,13,20,coat,coat,'#1a1a2a'),ink,2.6);
    stroke(c,rim,1.6,-6,-5,3,-9,18,-6,38,-10);
    stroke(c,'#c99559',2,34,-8,36,8,29,20);
    paint(c,'M-4 4L19 8L10 0L29 8L30 18L8 14Z','#120b263f');
    c.restore();c.restore();
  }
  function eaves(c){
    paint(c,'M-80 490H484L914 743H-80Z','#1a172b');
    for(let j=0;j<7;j++){
      const x=j*80;
      stroke(c,'#452333',14,x,558,x,745);
      stroke(c,'#211329',7,x,566,x+75,628);
      c.fillStyle=shade(c,x,566,x,722,'#4a2639','#de6935','#794236');
      c.fillRect(x+9,577,62,165);
      for(let k=1;k<5;k++)stroke(c,'#2f1727',4,x+7+k*13,577,x+7+k*13,725);
    }
    for(let j=0;j<5;j++)stroke(c,'#271632',8,-12,579+36*j,572,579+36*j);
    for(let i=0;i<24;i++){
      const x=i*21;
      stroke(c,'#472539',19,x,491,x-39,555);
      stroke(c,'#8b5255',3,x,491,x-39,555);
      stroke(c,'#ffc576',1.5,x,492,x-15,517);
      oval(c,x-39,555,9,8,'#151125');
      oval(c,x-39,555,6,5,'#6c3e49');
      oval(c,x-39,555,2,2,'#de8351');
    }
    stroke(c,'#df7934',4,-10,492,480,492);
    stroke(c,'#ffe693',1.6,-10,489,480,489);
    for(let i=0;i<18;i++){
      const x=482+i*24,y=496+i*14;
      stroke(c,'#180f26',14,x,y,x+22,y);
      stroke(c,'#ffb04d',2.6,x,y-6,x+23,y-6);
      if(!(i%3))stroke(c,'#311a2d',7,x,y+2,x,y-45);
    }
    stroke(c,'#452333',9,479,450,978,741);
    stroke(c,'#ffa250',2,478,446,977,737);
  }
  let smoke;
  function rooftop(c,a,t,u,fx){
    const {ease,flecks}=KazeFilm;
    fx.cover(c,a.storm,1.09+.04*u,.19+.34*u,.43);
    c.fillStyle='#150f3045';c.fillRect(0,0,1280,720);
    if(!smoke){
      smoke=KazeFilm.createCanvas(782,261);
      const s=smoke.getContext('2d',{willReadFrequently:true});
      s.drawImage(a.cloud,0,0,782,261);s.globalCompositeOperation='source-atop';
      s.fillStyle=shade(s,0,0,0,261,'#101633aa','#1d142ff1','#7a292cb1');s.fillRect(0,0,782,261);
    }
    const breath=ease(t,7.5,8.86)*(1-ease(t,9.2,10.86));
    const tension=pulse(t,8.73,.29),reveal=ease(t,5.39,7.74);
    const x=763-140*reveal+29*breath,y=78-36*breath+9*sin(t*2.1);
    c.save();c.translate(x,y);c.scale(.85,.85);
    c.globalAlpha=.08+.92*reveal;
    c.drawImage(a.dragon,0,0);
    c.globalAlpha=.3+.7*reveal;
    fx.glow(c,295,235,47+24*breath,'#ff7b15');
    fx.glow(c,231,365,92+87*breath,'#ff5a16');
    c.restore();
    const X=1072+17*breath,Y=389-32*breath;
    cable(c,t-8.73,X,Y,525,-68,15,47-40*breath);
    cable(c,t-8.7,X,Y,1456,201,9,25-18*breath);
    cable(c,t-8.82,X,Y,861,740,9,34-23*breath);
    binding(c,a,t,X,Y,175+31*tension,fx);
    c.save();c.globalAlpha=.75-.52*reveal+.16*breath;
    c.drawImage(smoke,x-122-234*u,y+61,1060,359);c.restore();
    // A plume comes out of the open jaw and rolls over the stair.
    const mx=x+190,my=y+301;
    for(let i=0;i<7;i++){
      const v=(.177*i+.56*t)%1;
      const w=99+395*v;
      c.save();c.globalAlpha=(.13+.82*breath)*sin(PI*v);
      c.drawImage(smoke,mx-402*v-w*.5,my+50*v+31*sin(v*6+i)-w*.18,w,w*.35);c.restore();
    }
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=breath*.8;
    fx.glow(c,mx-38,my,184,'#ff6b0a');c.restore();
    for(let i=0;i<85;i++){
      const [p,h,r]=flecks[i],v=(p+t*.52)%1;
      const px=mx-v*(435+142*h),py=my+v*(200*r-77)+v*37*sin(6*v+i);
      c.save();c.globalAlpha=(.24+.76*breath)*sin(PI*v);
      stroke(c,i%3?'#ff8619':'#fffad8',1.3+2*r,px,py,px+8*h,py-2);c.restore();
    }
    c.save();c.translate(25-36*u,12*u);
    fx.glow(c,269,440,225,'#ff8036');
    resident(c,t,171,1.1,'#156166',.69,false);
    resident(c,t,243,.76,'#c13d1c',.31,true);
    resident(c,t,318,1.16,'#264f68',-.31,false);
    eaves(c);
    c.restore();
    for(let j=0;j<3;j++){
      c.save();c.globalAlpha=.69;
      const px=275+170*j-96*u;
      c.drawImage(smoke,px,407+45*j+19*sin(t+j),721,243);c.restore();
    }
  }
  globalThis.KazeAscentFilm=function(c,a,i,t,later,u,reduced,outcome,fx){
    c.lineCap=c.lineJoin='round';
    const shot=i===1?(later?citadel:letter):(later?rooftop:moon);
    shot(c,a,t,u,fx,outcome?.memory);
  };
  // The campaign uses the same crest and residents on the route.
  KazeAscentFilm.emblem=emblem;
  KazeAscentFilm.resident=resident;
  KazeAscentFilm.lamp=lamp;
  KazeAscentFilm.wind=wind;
})();
