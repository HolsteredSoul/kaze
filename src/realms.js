// Bellwater, Furnace Peak and Starfall. World units are 1280 x 720.
// Each chapter paints a small fixed set of reusable plates on first visit.
(() => {
  'use strict';
  const { max, min, sin, cos, abs, PI, floor, round } = Math;
  const TAU = PI * 2;
  const ink = '#081528', gold = '#ecaa51', pale = '#ffefad', cyan = '#72fffa';
  const wrap = (x,n) => x - n * floor(x/n);
  const sat = x => max(0,min(1,x));
  const visible = (x,cam,pad) => x > cam-pad && x < cam+1280+pad;
  const shimmer = new Path2D('M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10 Z');
  const arrows = new Path2D('M-17 7 L0 -8 L17 7 L0 -1 Z M-15 -6 L0 -19 L15 -6 L0 -12 Z');
  const crack = new Path2D('M-8 0 L1 7 L-6 16 L8 21 L3 27 L7 41 M-3 16 L-14 19 L-18 26');
  function tile(w,h,draw,density=1.5){
    const bitmap=document.createElement('canvas');
    bitmap.width=round(w*density);bitmap.height=round(h*density);
    const c=bitmap.getContext('2d',{willReadFrequently:true});
    c.scale(bitmap.width/w,bitmap.height/h);c.lineJoin='round';
    draw(c,w,h);
    return bitmap;
  }
  function paint(c,d,fill,edge,width=1){
    const p=typeof d==='string'?new Path2D(d):d;
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
  }
  function band(c,color,x,y,w,h){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function hue(c,x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  function disc(c,x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
  }
  function circle(c,x,y,r,color,width=1){
    c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function stroke(c,x,y,u,v,color,w=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function sprite(c,image,x,y,w,h=w,angle=0){
    c.save();c.translate(x,y);if(angle)c.rotate(angle);
    c.drawImage(image,-w*.5,-h*.5,w,h);c.restore();
  }
  function spark(c,x,y,size,color){
    c.save();c.translate(x,y);c.scale(size,size);paint(c,shimmer,color);c.restore();
  }
  function repeat(c,img,w,h,nominal){
    const n=max(1,round(w/nominal)), span=w/n;
    for(let i=0;i<n;i++)c.drawImage(img,i*span,0,span+.4,h);
  }
  function grain(c,w,h,n){
    let state=281;
    const noise=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
    c.save();c.globalCompositeOperation='source-atop';
    for(let i=0;i<n;i++)band(c,i%2?'#ffd78735':'#020c2f4a',w*noise(),h*noise(),noise()*2+.4,noise()*1.5+.4);
    c.restore();
  }
  function edge(c,w,color){
    band(c,ink,0,0,w,8);
    band(c,color,0,0,w,3.8);
    band(c,'#ffffffc9',2,0,w-4,1.2);
    band(c,color,2,6,w-4,1);
  }
  function mirror(c,w,fn){
    fn(c);
    c.save();c.translate(w,0);c.scale(-1,1);fn(c);c.restore();
  }
  function pathway(c,p,t){
    const x=p.baseX+p.w/2, y=p.baseY+23;
    c.setLineDash([5,7]);
    stroke(c,x-p.dx,y-p.dy,x+p.dx,y+p.dy,'#081028cf',5);
    stroke(c,x-p.dx,y-p.dy,x+p.dx,y+p.dy,'#7afdeb',2);
    c.setLineDash([]);
    for(let side=-1;side<=1;side+=2){
      disc(c,x+p.dx*side,y+p.dy*side,7,ink);
      disc(c,x+p.dx*side,y+p.dy*side,4+sin(4*t),cyan);
    }
  }
  // Visual language shared across chapters for previously learned mechanics.
  function cue(c,p,t){
    if(p.kind==='moving'){
      c.save();c.translate(p.w*.5,20);
      if(p.dx)c.rotate(PI/2);
      for(let i=0;i<2;i++){
        c.rotate(PI);
        paint(c,arrows,cyan,'#0a3144',1.2);
      }
      c.restore();
    }
    if(p.kind!=='falling')return;
    edge(c,p.w,'#ff6843');
    for(let j=0;j<3;j++){
      c.save();c.translate((j+.6)*p.w/3,0);
      if(j===1)c.scale(-1,1);
      paint(c,crack,null,'#301226',6);
      paint(c,crack,null,p.shake?'#fff2a8':'#ff5326',2+2*p.shake);
      c.restore();
    }
  }

  // Bellwater — red lacquer landing stages and water-worn wave stones.
  function bellwater(fx,route){
    const railing=tile(116,65,c=>{
      band(c,hue(c,0,0,0,47,'#501621','#d52f20','#9e2421','#16203b'),0,1,116,44);
      band(c,'#310f20',0,12,116,4);
      band(c,'#ed7a39',0,11,116,1.2);
      band(c,'#131633',0,20,116,19);
      band(c,'#9d673d',0,22,116,1.2);
      for(let i=0;i<7;i++){
        const x=i*18+3;
        paint(c,'M'+x+' 19 l8 10 -8 10 -8 -10 Z','#5d221e',gold,.75);
        disc(c,x,29,2.3,pale);
      }
      paint(c,'M-1 36 H117 L109 46 H7 Z M5 47 H111 L102 51 H14 Z','#b2381b','#481628');
      paint(c,'M8 39 Q58 78 108 39',null,'#241429',4);
      paint(c,'M8 38 Q58 77 108 38',null,'#e8af60',2);
      for(const x of [1,107]){
        band(c,ink,x,2,8,43);
        band(c,brass(c),x+1,5,6,34);
        disc(c,x+4,12,2,ink);disc(c,x+4,31,2,ink);
      }
      grain(c,116,48,150);
    },2);
    function brass(c){return hue(c,0,8,0,37,'#cc6431','#ffd779','#af4522')}
    const post=tile(84,278,c=>{
      paint(c,'M2 9 L33 79 H54 L82 9 H72 L43 53 L12 9 Z','#761d25',ink,3);
      paint(c,'M3 7 L35 66 M81 7 L54 57',null,'#da4b1d',2.5);
      band(c,hue(c,26,0,58,0,'#461126','#c6351f','#952320','#401831'),26,0,32,278);
      band(c,'#fa8d3e',32,10,2.1,151);
      for(const y of [6,49,139,201]){
        band(c,ink,23,y,38,15);
        band(c,gold,23,y+2,38,2);
        band(c,'#b56632',23,y+11,38,1);
        disc(c,42,y+7,2,gold);
      }
      band(c,hue(c,0,25,0,258,'#07103400','#10233778','#06182c'),26,15,32,263);
      grain(c,84,260,260);
    });
    const island=tile(248,68,c=>{
      paint(c,'M0 1 H248 L245 23 L222 42 L186 45 Q160 43 124 65 Q90 45 52 46 L25 40 L5 23 Z',
        hue(c,0,0,0,65,'#2c9296','#164767','#07213f','#121432'),ink,2);
      for(let y=0;y<3;y++)for(let i=0;i<6;i++){
        const x=21+i*40+(y%2)*15;
        if((i===0||i===5)&&y===2)continue;
        for(let j=0;j<4;j++){
          c.beginPath();c.arc(x,y*8+27,4+j*3,-PI,0);
          c.strokeStyle=y===0?'#77d4bc':'#2d9092';c.lineWidth=1.45;c.stroke();
        }
      }
      paint(c,'M3 11 Q17 42 57 39 Q91 35 124 57 Q153 37 191 39 Q231 41 245 11 Q239 39 194 42 Q153 39 124 63 Q87 42 57 43 Q9 44 3 11',gold);
      mirror(c,248,c=>{
        paint(c,'M0 1 H24 Q30 20 41 28 L23 22 L27 32 L8 24 Z','#eaffde','#102e42',1.6);
        paint(c,'M2 1 Q42 -5 39 16 Q37 23 31 17 Q39 8 22 6 Q25 11 33 12 L19 11 L25 17 Q4 12 2 1','#aaf6e3');
        paint(c,'M4 5 L21 9 L9 9 L18 16 L8 13 Z','#27939c');
      });
      grain(c,248,68,380);
    },1.75);
    const buoy=tile(106,82,c=>{
      paint(c,'M4 4 H102 L78 32 L64 34 L60 47 H45 L42 34 L28 32 Z','#8b211a',ink,2);
      paint(c,'M6 5 H100 L91 13 H14 Z M18 17 H88 L83 21 H23 Z',gold);
      paint(c,'M51 9 Q24 9 26 37 L20 51 L45 55 H62 L86 51 L80 37 Q83 9 55 9 Z',
        hue(c,22,0,85,0,'#7c371d','#ff9625','#ffeb86','#cc4813','#80231d'),ink,2);
      paint(c,'M30 34 Q52 45 76 34 L80 45 Q52 55 26 45 Z M42 15 H65 V20 H42 Z','#a22f19','#512028');
      paint(c,'M20 49 Q53 59 86 49 V54 Q53 63 20 54 Z',pale,ink);
      disc(c,53,61,7,'#9b331c');disc(c,52,60,4,gold);
      paint(c,'M49 64 L57 64 L64 81 L53 77 L44 81 Z','#d42418',ink);
      grain(c,106,80,130);
    },2);
    const pennant=tile(36,68,c=>{
      stroke(c,18,1,18,12,'#321629',3);
      paint(c,'M17 7 Q5 7 6 21 L2 27 Q18 31 34 27 L30 20 Q30 6 17 7',
        hue(c,4,0,34,0,'#a04b28','#fff699','#c67d20','#64202b'),ink,1.7);
      disc(c,18,30,4,'#ffa224');
      paint(c,'M13 32 L23 32 L21 60 L18 54 L17 66 L14 56 Z','#fff2d1');
      paint(c,'M16 35 L20 35 L20 49 L17 47 Z','#ee3625');
    });
    const ripple=tile(384,80,c=>{
      for(let i=0;i<52;i++){
        const x=wrap(i*217,342),y=wrap(i*13,70);
        const w=7+32*sin(i*33)**2;
        stroke(c,x,y,x+w,y+1,i%5?'#8cfff695':'#ffd58f94',i%3?1:2);
      }
    },1);
    const skiff=tile(286,180,c=>{
      paint(c,'M4 133 Q106 157 278 126 L251 156 L49 159 Z','#102c44','#161d31',2);
      paint(c,'M7 134 Q116 148 277 127 Q206 151 22 141 Z M47 154 L253 151 L247 155 Z','#ceb480');
      for(const [x,h] of [[58,75],[147,118],[222,58]]){
        c.save();c.translate(x,129);c.scale(h/112,h/112);
        paint(c,'M-33 -115 L35 -91 Q56 -73 47 -6 L-36 -6 Q-23 -62 -33 -115 Z',
          hue(c,-35,0,43,0,'#7d3542','#cb6b48','#c98e65','#8a3942'),'#162a41',2);
        for(let i=0;i<7;i++)stroke(c,-34,-109+i*16,40,-86+i*13,'#381f37',1.8);
        stroke(c,-8,-120,-8,13,'#122439',4);
        paint(c,'M-8 -120 L-67 -113 L-38 -107 L-8 -112 Z','#e02c20');
        c.restore();
      }
      band(c,ink,37,123,195,15);
      for(let x=48;x<230;x+=14)band(c,'#ffe2a0',x,126,7,7);
      paint(c,'M8 168 Q136 151 281 163 L206 165 L226 168 L83 167 L105 171 Z','#7ad3cf');
    },1);
    const koi=tile(252,132,c=>{
      paint(c,'M76 68 Q16 69 4 10 Q39 14 57 47 Q33 6 75 4 Q61 30 77 51 M122 47 Q138 4 185 8 Q160 16 167 31 M165 80 Q145 123 92 115 Q141 101 150 74',
        '#73ede0d9','#daffea',2);
      paint(c,'M47 53 Q117 56 136 35 Q194 7 236 39 Q251 54 227 67 Q161 113 47 53',
        hue(c,0,31,0,83,'#ecffdf','#fbdea7','#e79169','#78d9c8'),'#ffeabd',2);
      paint(c,'M85 60 Q134 57 134 39 Q165 25 170 37 Q167 49 156 45 Q135 77 85 60 M175 29 Q189 24 211 30 Q189 45 173 34 M191 66 Q222 43 227 61 L204 69 Z','#e53826');
      paint(c,'M178 54 Q121 78 87 82 Q133 93 170 72 Q155 86 144 88 Q191 84 178 54','#aefff4','#fff3ba',1.6);
      paint(c,'M232 50 Q272 53 206 84 M201 30 Q193 57 218 68',null,'#ffe9ac',1.5);
      disc(c,215,41,6,'#283557');disc(c,217,39,2,'#fffce0');
    },1);
    const swell=tile(680,101,c=>{
      const water=hue(c,0,0,0,98,'#2ce4e4b8','#007da5d2','#07365a','#091c37');
      paint(c,'M0 31 Q82 13 156 33 Q296 51 354 17 Q407 -6 492 22 Q546 43 680 31 V101 H0 Z',water);
      for(let i=0;i<4;i++){
        c.save();c.translate(i*166,0);
        paint(c,'M-6 82 Q78 30 92 61 Q64 43 19 90 M26 66 Q66 45 96 53 Q116 64 167 43 Q134 75 85 57 Q58 52 26 66','#87e6dc42');
        c.restore();
      }
      paint(c,'M0 31 Q82 13 156 33 Q296 51 354 17 Q407 -6 492 22 Q546 43 680 31',null,'#8bfff9a3',1.5);
    },1);

    // The two underpasses sit just above the breaking wave. The family
    // boats meet prow to prow. Unassisted runners get two separate floats.
    function crossing(c,p,t){
      const w=p.w;
      if(route==='mist'){
        c.drawImage(fx.ice,-40,-52,w+80,131);
        c.drawImage(fx.fog,-56,-15,w+112,85);
        c.drawImage(island,0,0,w,37);
        for(let k=0;k<3;k++){
          c.save();c.translate(k*w*.28,20+4*sin(t*2+k));c.scale(w/230,.87);
          paint(c,'M-36 9 Q-18 14 7 -6 C38 -31 64 1 41 6 Q32 7 34 -1 Q34 3 40 1 Q36 -8 27 0 Q12 16 -36 9',
            '#cafff5','#388692',1.6);
          paint(c,'M-25 15 Q24 16 32 5 Q26 18 12 18 L22 21','#88e7e3');
          c.restore();
        }
        edge(c,w,cyan);
      }else if(route==='ferry'){
        c.drawImage(ripple,-10,29,w+20,58);
        c.save();c.scale(w/400,1);
        paint(c,'M0 -8 Q38 3 200 3 Q350 3 400 -8 L350 53 Q195 77 52 53 Z',
          hue(c,0,-5,0,64,'#cf451e','#70232a','#142138','#091835'),ink,4);
        paint(c,'M8 0 Q65 33 198 26 Q326 31 392 0 L370 23 Q252 62 30 26 Z',ink,gold,2);
        paint(c,'M24 11 Q68 38 182 36 Q295 45 381 10 Q315 50 195 44 Q64 43 24 11',gold);
        for(let x=75;x<=325;x+=25){
          const y=18+10*sin(PI*x/400);
          disc(c,x,y,5,ink);disc(c,x,y,3,pale);
        }
        for(let i=0;i<2;i++){
          c.translate(i*400,0);if(i)c.scale(-1,1);
          paint(c,'M1 4 Q-7 -28 11 -19 Q19 -12 6 -11 Q22 6 55 12 Q14 10 1 4',gold,ink,2);
          paint(c,'M24 8 Q18 -7 44 5 L55 18 L44 18 L37 13 L33 16 Z','#f04d21',ink);
        }
        c.restore();
        edge(c,w,'#ffbf46');
      }else{
        for(let x=32;x<w;x+=63)c.drawImage(buoy,x-32,4,64,46);
        repeat(c,railing,w,26,128);
        edge(c,w,pale);
      }
    }

    return {
      sky(c,g,cam,t,extra){
        for(let i=0;i<(extra?2:1);i++){
          const x=wrap(736+i*816-cam*(.104+.059*i)+t*(12+5*i),1640)-246;
          const r=.42+i*.35;
          c.globalAlpha=.46+.19*i;
          c.drawImage(skiff,x,438+i*48+3*sin(t+i),286*r,180*r);
        }
        for(let j=0;j<(extra?18:7);j++){
          const s=.26+j%5*.075;
          const x=wrap(j*223-cam*(.13+s*.26)+42*sin(.75*t+j),1510)-98;
          const y=wrap(739-j*146-t*(12+j%6*3),790)-94;
          c.globalAlpha=.71+.15*sin(j+t*3);
          sprite(c,fx.lamp,x,y,s*116,s*138,.14*sin(1.7*t+j));
        }
        c.globalAlpha=.42;
        for(let j=0;j<5;j++){
          const x=wrap(j*388-cam*.49+t*16,1940)-399;
          c.drawImage(ripple,x,591+8*sin(2*t+j),430,92);
        }
        if(extra){
          // A spirit carp breaks the water behind the route.
          const u=wrap(t+cam*.0015+3,8)/3;
          if(u<1){
            const x=270+720*u, y=744-293*sin(PI*u);
            c.globalAlpha=.68*sin(PI*u);
            c.drawImage(fx.ice,x-150,y-91,300,181);
            sprite(c,koi,x,y,207,109,-.86*cos(PI*u));
            for(let i=0;i<9;i++){
              const a=u-.021*i;
              disc(c,x-70-i*11,756-292*sin(PI*a)+sin(32*a)*20,1+i%3,cyan);
            }
          }
        }
        c.globalAlpha=1;
      },
      platform(c,p,t,i,extra){
        const w=p.w;
        if(p.kind==='crossing')return crossing(c,p,t);
        if(p.kind==='deck'){
          const n=max(2,round(w/200));
          for(let k=0;k<n;k++){
            const x=43+(w-86)*k/(n-1);
            c.drawImage(post,x-42,24,84,max(250,740-p.y));
          }
          repeat(c,railing,w,65,119);
          const bells=round(w/119);
          if(extra)for(let k=0;k<bells;k++){
            c.save();c.translate((k+.5)*w/bells,56);c.rotate(.14*sin(k+2.6*t));
            c.drawImage(pennant,-13,0,26,49);c.restore();
          }
          edge(c,w,'#ffc76e');return;
        }
        if(p.kind==='lift'){
          const mid=w*.5,rise=p.rise||0;
          c.drawImage(fx.ice,mid-w*.51,-69,w*1.02,168);
          c.drawImage(buoy,mid-56,18,112,85);
          for(let side=-1;side<=1;side+=2){
            const x=mid+w*.37*side;
            c.drawImage(buoy,x-31,27,62,52);
            if(extra&&rise>0){
              c.drawImage(fx.ice,x-35,34,70,90+rise*90);
              for(let k=0;k<4;k++){
                const y=wrap(t*193+32*k,134);
                c.globalAlpha=.68*(1-y/134);
                stroke(c,x-20+k*10,y+42,x-21+k*10,y+65,cyan,2);
              }
              c.globalAlpha=1;
            }
          }
          repeat(c,railing,w,49,124);
          disc(c,mid,20,25,ink);circle(c,mid,20,22,gold,2);
          c.save();c.translate(mid,24+sin(6*t)*3);
          paint(c,arrows,cyan);c.restore();
          edge(c,w,cyan);
          return;
        }
        c.drawImage(island,0,0,w,68);
        edge(c,w,p.kind==='moving'?cyan:'#fff2af');
        if(p.kind==='tide'){
          c.drawImage(fx.ice,w*.5-51,21,102,67);
          c.drawImage(pennant,w*.5-11,49,22,44);
          for(let j=-1;j<=1;j+=2){
            c.save();c.translate(w*.5+37*j,28);c.scale(.71,.61);
            if(p.y>p.prevY)c.rotate(PI);
            paint(c,arrows,pale,ink,2.5);c.restore();
          }
        }
      },
      near(c,g,cam,t,extra){
        for(let layer=0;layer<(extra?2:1);layer++){
          const k=wrap(-cam*(1.02+.23*layer)+(layer?38:-23)*t,680);
          c.globalAlpha=layer?.96:.72;
          for(let j=-1;j<2;j++){
            c.drawImage(swell,k+j*680,650+24*layer+6*sin(t*2.1+layer),681,100);
          }
        }
        // Keep foreground lanterns off the runner on the lower decks.
        if(extra&&!(route!=='mist'&&cam>1800&&cam<4200))for(let i=0;i<4;i++){
          const x=wrap(i*491-cam*1.13,1964)-115;
          const y=680+14*sin(1.6*t+i);
          c.globalAlpha=.9;
          sprite(c,fx.lamp,x,y,108,124,.12*sin(2*t+i));
          c.drawImage(fx.gold,x-44,y+23,88,22);
        }
      }
    };
  }

  // Furnace Peak — heavy riveted spans, molten channels and furnace wheels.
  function furnace(fx){
    const girder=tile(118,62,c=>{
      paint(c,'M0 1 H118 V43 L109 54 H9 L0 43 Z',hue(c,0,0,0,54,'#634341','#a65a35','#271931','#161028'),ink,2);
      paint(c,'M4 8 H114 V39 L103 47 H16 L4 39 Z','#161125','#f59248',1.4);
      paint(c,'M11 13 H107 V33 L100 41 H18 L11 34 Z',hue(c,0,18,0,41,'#4c1025','#f03b0f','#ffd039'));
      for(let x=10;x<100;x+=13)paint(c,'M'+x+' 10 h7 l10 33 h-7 Z','#321426','#110c21',1.4);
      paint(c,'M2 5 H30 L51 39 H93 V49 H39 Z M99 5 H114 L95 44 H77 Z','#79412f','#1d1123',2);
      paint(c,'M4 6 H30 L50 37 H39 Z M98 6 H111 L90 39 H81 Z','#bb6836');
      for(const x of [5,15,61,90,110]){
        disc(c,x,43,3.5,ink);disc(c,x,42,2,gold);
      }
      band(c,'#f98235',3,52,112,1);
      band(c,'#322030',17,55,80,3);
      grain(c,118,57,190);
    });
    const engine=tile(146,260,c=>{
      band(c,hue(c,0,0,146,0,'#23152c','#421e27',ink,'#571f2d','#261431'),0,0,146,260);
      for(let k=0;k<6;k++){
        const x=k*26;
        paint(c,'M'+x+' 0 h12 l14 245 h-10 Z','#57243a','#9b472e',2);
      }
      for(const x of [12,90]){
        paint(c,'M'+x+' 0 h40 v260 h-40 Z','#0e0c20','#984321',2);
        band(c,hue(c,x,0,x+40,0,'#801428','#c52815','#fe691a','#e3440e','#7a151a'),x+5,0,30,260);
        band(c,'#ffdf72',x+12,0,2,260);
      }
      for(let j=0;j<3;j++){
        const y=19+84*j;
        paint(c,'M0 '+y+' l146 49 v13 l-146 -48 Z M146 '+y+' l-146 50 v13 l146 -48 Z','#3a1a2d',ink,3);
        stroke(c,0,y,146,y+50,'#a85c35',2);
        stroke(c,146,y,0,y+50,'#a85c35',2);
        band(c,ink,0,y+48,146,14);
        band(c,'#ba683b',0,y+49,146,1.4);
        for(let i=7;i<146;i+=25)disc(c,i,y+55,2.3,'#ad6634');
      }
      band(c,hue(c,0,0,0,240,'#301627d5','#2f142822','#190e2390'),0,0,146,260);
      grain(c,146,260,620);
    },1);
    const cog=tile(188,188,c=>{
      c.translate(94,94);
      for(let i=0;i<20;i++){
        c.rotate(TAU/20);
        paint(c,'M-9 -78 L-7 -91 H7 L10 -77 Z','#693138',ink,2);
        band(c,'#d67d3d',-6,-90,12,3);
        if(i%2)paint(c,'M-12 -71 L-6 -10 H7 L10 -72 Z','#542631',ink,3);
      }
      for(const r of [74,33]){
        circle(c,0,0,r,ink,19);
        circle(c,0,0,r,'#a4502a',14);
        circle(c,0,0,r+5,'#f5ab50',1.9);
        circle(c,0,0,r-2,'#613036',6);
        for(let i=0;i<10;i++){
          c.rotate(TAU/10);disc(c,0,-r,3.6,ink);disc(c,0,-r,2.2,gold);
        }
      }
      disc(c,0,0,25,ink);
      disc(c,0,0,19,'#9d3724');
      paint(c,'M-8 13 Q-15 4 -6 -5 L-4 0 Q1 -5 0 -18 Q19 9 8 13 Z','#ffb228');
      paint(c,'M0 13 L-3 10 L1 3 L3 9 L6 8 L3 13 Z',pale);
      c.translate(-94,-94);grain(c,188,188,480);
    });
    const chain=tile(28,120,c=>{
      for(let i=0;i<4;i++){
        c.save();c.translate(14,30*i);
        const link=new Path2D('M-7 6 Q-7 0 0 0 Q7 0 7 6 V22 Q7 30 0 30 Q-7 30 -7 22 Z');
        paint(c,link,null,'#1d1225',8);paint(c,link,null,'#724339',4);
        stroke(c,-8,4,-8,19,'#d87536',1.8);
        band(c,'#26172b',-3,-4,6,12);band(c,'#c9683b',-3,-4,2,11);
        c.restore();
      }
    },1);
    const lava=tile(560,118,c=>{
      paint(c,'M0 26 Q122 57 209 21 Q273 1 355 21 Q446 38 560 26 V118 H0 Z',
        hue(c,0,17,0,117,'#ffe97f','#fd580f','#b81d19','#622035','#181226'));
      for(let j=0;j<77;j++){
        const x=wrap(j*271,493), y=38+wrap(j*31,73);
        paint(c,'M'+x+' '+y+' l24 -5 39 5 -20 1 5 4 -30 -1 Z',j%4?'#58152c90':'#ffb534b8');
      }
      paint(c,'M0 26 Q122 57 209 21 Q273 1 355 21 Q446 38 560 26',null,'#ffde67',3);
    },1);
    const grate=tile(106,28,c=>{
      paint(c,'M0 23 L10 8 H96 L106 23 Z','#271523',ink,2);
      for(let i=0;i<8;i++){
        band(c,i%2?'#df862f':'#ed3e15',15+i*10,7,6,15);
      }
      paint(c,'M1 12 L6 4 H100 L105 12 Z','#5a3132',gold);
      paint(c,'M45 17 L53 3 L61 17 Z',pale,'#832214',1.2);
      band(c,ink,52,8,2,5);
    },2);
    const fire=tile(116,234,c=>{
      paint(c,'M25 232 Q1 174 20 142 L15 161 Q34 139 22 80 Q43 102 34 120 Q62 83 53 1 Q93 60 69 100 Q87 88 86 62 Q105 105 81 159 L98 142 Q116 185 93 232 Z',
        hue(c,0,0,0,231,'#ffa334','#e2260d','#ff7716','#fa260a'), '#8b161a',2);
      paint(c,'M30 232 Q18 190 33 155 L37 180 Q65 136 48 92 Q71 110 68 149 Q86 128 81 103 Q94 139 80 180 Q98 163 97 156 Q102 210 86 232 Z M63 12 Q79 62 60 87 Q65 45 63 12','#ffba25');
      paint(c,'M40 232 Q48 215 38 181 Q58 201 56 217 Q71 183 62 151 Q85 187 76 210 L86 202 L78 232 Z','#fff5ad');
      paint(c,'M7 130 Q20 100 14 70 Q31 93 7 130 M95 85 Q87 58 97 42 L101 66 Z','#ff7631');
    },1);
    function vent(c,v,t,extra){
      const {w,h,height,warn}=v;
      c.save();c.translate(v.x,v.y);
      if(height>0){
        const jitter=sin(27*t+v.x);
        const width=w*1.18;
        c.drawImage(fx.red,-w,-height*1.2,2*w,height*1.46);
        c.drawImage(fire,-width*.5+3*jitter,-height,width,height+4);
        if(extra){
          c.save();c.scale(-1,1);c.globalAlpha=.69;
          c.drawImage(fire,-width*.4,-height*(.76+.15*jitter),width*.7,height*(.76+.15*jitter)+4);
          c.restore();
        }
        for(let i=0;i<(extra?12:5);i++){
          const k=wrap(t*1.46+i*.618,1);
          c.globalAlpha=1-k;
          band(c,i%2?pale:'#ff6029',w*.57*sin(i*582+k),-height*(.44+k*.86),2,3+i%5);
        }
      }else if(warn>0){
        c.globalAlpha=.46+.11*sin(t*18);
        band(c,'#db241a',-w*.5,-h,w,h);
        c.globalAlpha=1;
        c.setLineDash([5,5]);
        stroke(c,-w*.5,-h,-w*.5,0,'#ffdab4',2);
        stroke(c,w*.5,-h,w*.5,0,'#ffdab4',2);
        c.setLineDash([]);
        for(let i=0;i<3;i++){
          const q=wrap(t*1.35+i/3,1);
          c.globalAlpha=1-q;
          c.save();c.translate(0,-12-(h-20)*q);
          paint(c,arrows,'#ffffb6','#6c101c',2);
          c.restore();
        }
        c.globalAlpha=1;
        band(c,ink,-w*.5,-h-3,w,6);
        band(c,'#ffce5f',-w*.5,-h-2,w*warn,4);
      }
      c.globalAlpha=1;
      c.drawImage(grate,-w*.62,-6,w*1.24,23);
      if(warn||height)c.drawImage(fx.red,-w,-28,2*w,58);
      c.restore();
    }
    return {
      sky(c,g,cam,t,extra,offset,w){
        // The embers erupt at the painted crater, independent of camera travel.
        const x=.373*w-offset;
        c.globalAlpha=.7+.18*sin(4*t);
        c.drawImage(fx.gold,x-173,-36,346,250);
        if(extra)for(let i=0;i<36;i++){
          const u=wrap(i*.618+.79*t,1);
          const xx=x+sin(i*721)*u*290;
          const y=107-u*(207+i%5*68)+u*u*379;
          c.globalAlpha=1-u;
          stroke(c,xx,y,xx+sin(i*721)*5,y-6+16*u,pale,1.6);
        }
        for(let k=0;k<3;k++){
          const r=226+sin(k*31)*50;
          const x=wrap(k*738-cam*.26,2170)-121;
          c.globalAlpha=.5;
          c.drawImage(engine,x-59,539,118,291);
          c.drawImage(fx.red,x-223,354,446,360);
          sprite(c,cog,x,565,r,r,t*(k%2?-.32:.21));
        }
        if(extra)for(let k=0;k<4;k++){
          const x=wrap(k*421+253-cam*.49,1760)-240;
          c.globalAlpha=.53;
          c.drawImage(fx.fog,x,540+sin(k+t)*58,507,116);
        }
      },
      platform(c,p,t,i,extra){
        const w=p.w;
        if(p.kind==='deck'){
          const n=max(1,round((w-45)/149)),a=(w-47)/n;
          for(let j=0;j<n;j++){
            c.drawImage(engine,23+a*j,28,a+.5,max(230,728-p.y));
            if(extra&&(j+i)%2===0){
              const x=23+a*(j+.4);
              c.drawImage(fx.red,x-100,18,200,217);
              sprite(c,cog,x,115,124,124,t*(j%2?.5:-.5));
            }
          }
        }else{
          sprite(c,cog,w*.27,37,64,64,t*1.1);
          sprite(c,cog,w*.73,37,64,64,-t*1.1);
        }
        repeat(c,girder,w,61,118);
        edge(c,w,p.kind==='moving'?cyan:'#ffcb70');
      },
      hazards(c,g,cam,t,extra){
        for(const v of g.level.vents)if(visible(v.x,cam,122))vent(c,v,t,extra);
      },
      near(c,g,cam,t,extra){
        const k=wrap(-cam*1.13+25*t,560);
        for(let i=-1;i<3;i++)c.drawImage(lava,k+i*560,644+5*sin(t*2.7),561,118);
        if(extra){
          c.globalAlpha=.86;
          for(let j=0;j<3;j++){
            const x=wrap(306+j*574-cam*1.28,1770)-190;
            c.save();c.translate(x,760);c.rotate((j%2?.84:-.78)+.05*sin(t));
            c.drawImage(chain,-23,-124,47,186);
            sprite(c,cog,0,-114,85,85,j-t*.51);
            c.restore();
          }
        }
      }
    };
  }


  // Starfall — floating observatories and the last three constellations.
  function starfall(fx){
    const fleet=KazeFleet.create(fx,{tile,paint,hue,grain});
    const sill=tile(148,64,c=>{
      paint(c,'M0 3 H148 V25 L130 33 L112 34 L74 61 L36 34 L18 33 L0 25 Z',
        hue(c,0,0,0,58,'#201c52','#100f30','#403790','#131733'),ink,2);
      band(c,'#6463b3',0,11,148,3);
      band(c,'#ffc781',0,9,148,1);
      const metal=hue(c,0,0,0,54,'#b95a3b','#ffe893','#d18c4c','#fef8bc');
      mirror(c,148,c=>{
        paint(c,'M-1 17 Q20 23 41 16 L67 33 L59 41 Q50 25 39 26 Q13 33 -1 22 Z',metal);
        paint(c,'M0 20 L30 20 L10 23 M25 20 L40 18 L48 23 Z','#973161');
        paint(c,'M-1 4 L15 15 L1 32 L-1 32','#100e33',metal,1.5);
        paint(c,'M-1 10 L9 16 L-1 24','#36c0d3');
        paint(c,'M62 36 Q7 68 3 25 Q19 44 38 37 Q26 50 9 36 Q24 57 62 32 Z','#ffca63');
        paint(c,'M40 29 L51 31 L71 53 L68 53 Z',gold);
      });
      paint(c,'M74 6 L86 17 L97 29 L74 59 L51 29 Z','#140d38',metal,2);
      paint(c,'M74 6 L78 24 L94 28 L79 32 L74 53 L69 32 L54 28 L69 24 Z',pale);
      paint(c,'M74 16 L79 28 L74 42 L69 28 Z','#0778b2');
      disc(c,74,28,3.2,cyan);
      grain(c,148,53,230);
    },2);
    const crystal=tile(130,162,c=>{
      const blue=hue(c,0,33,0,161,'#0a1029','#262678','#5946bc','#69d5e1');
      paint(c,'M4 12 H126 L110 57 L104 54 L96 75 L88 70 L76 112 L72 109 L65 154 L58 109 L54 112 L42 70 L34 75 L26 54 L20 57 Z',blue,ink,1.8);
      mirror(c,130,c=>{
        paint(c,'M0 14 L29 67 L24 37 L48 78 L44 52 L64 99 V17 Z','#080e32');
        paint(c,'M29 21 L42 63 L40 19 L52 34 L59 104 L49 68 L49 85 L35 59','#49379c');
        paint(c,'M42 34 L61 84 L65 154 L52 64','#7be8ff79');
        paint(c,'M12 22 Q9 75 54 61 Q10 84 10 35 Q8 62 29 69 Q-3 65 12 22 Z',gold);
      });
      paint(c,'M65 42 L70 86 L65 111 L59 88 Z','#89fcfc');
      grain(c,130,132,230);
      c.drawImage(fx.ice,34,117,62,49);
      spark(c,65,146,.85,'#e2fdfe');
    });
    const orrery=tile(224,224,c=>{
      c.translate(112,112);
      for(const r of [82,86,98,101])circle(c,0,0,r,r===86?'#ffce7b':'#fff1ba',r===86?2:1);
      for(let k=0;k<72;k++){
        stroke(c,0,88,0,k%3?92:97,pale,k%3?.75:1.8);
        if(k%9===0){
          paint(c,'M0 67 L8 93 L0 111 L-8 93 Z','#281d4c',gold,2);
          spark(c,0,93,1.1,pale);
        }
        c.rotate(TAU/72);
      }
    },1.5);
    const dial=tile(182,182,c=>{
      c.translate(91,91);
      c.drawImage(fx.gold,-91,-91,182,182);
      disc(c,0,0,61,'#140e3da8');
      circle(c,0,0,59,'#562634',10);
      circle(c,0,0,59,'#f8992c',7);
      circle(c,0,0,56,'#fffacc',3);
      circle(c,0,0,51,'#ffc652',1.7);
      c.drawImage(orrery,-83,-83,166,166);
      for(let i=0;i<4;i++){
        c.rotate(PI/2);
        c.drawImage(fx.gold,-20,43,40,40);spark(c,0,63,1.4,'#fffef6');
      }
    },2);
    const frozen=tile(196,222,c=>{
      c.translate(98,98);
      const glass=hue(c,-64,-30,22,96,'#efffff','#588ccf','#a6fcff','#2182d7');
      circle(c,0,0,70,glass,6);
      for(let i=-5;i<=5;i++){
        const x=i*12,y=Math.sqrt(70*70-x*x),length=14+23*sin(i*27+1)**2;
        paint(c,'M'+(x-8)+' '+y+'l9 '+length+'l7 '+(-length-2)+'Z',glass,'#aaf9ff',1.8);
        stroke(c,x-3,y+3,x+1,y+length*.67,'#e9ffff',2);
      }
      paint(c,'M-55 -40L-67 -68L-32 -61L-22 -84L-9 -71L23 -66L37 -76L40 -57L62 -33L48 -49L13 -66L-38 -54Z',glass,'#ccffff',2);
    });
    const meteor=tile(254,38,c=>{
      paint(c,'M11 19 Q153 12 245 18 Q145 20 11 22 Z',hue(c,10,0,243,0,'#fffadb','#ffb53f','#ffa93400'));
      c.drawImage(fx.gold,-7,-5,48,48);spark(c,17,19,1,'white');
    },1);
    const rays=tile(460,460,c=>{
      c.translate(230,230);
      for(let j=0;j<24;j++){
        const len=142+85*sin(j*724)**2;
        const tint=hue(c,0,0,len,0,'#fbfff6','#ffdc826a','#ffaff100');
        c.beginPath();c.moveTo(-2,0);c.lineTo(len,-4-j%4*4);c.lineTo(len,5+j%4*5);c.closePath();
        c.fillStyle=tint;c.fill();c.rotate(TAU/24);
      }
      c.drawImage(fx.gold,-98,-98,196,196);
    },1);
    const cloud=tile(558,155,c=>{
      const haze=hue(c,0,0,0,148,'#f6999d','#533a85','#1b1a53','#0b1034');
      const shape='M0 48 Q52 45 60 25 Q73 -3 111 16 Q140 3 169 38 Q209 34 237 61 Q282 78 313 46 Q327 36 346 40 Q393 -3 443 29 Q476 23 499 39 Q522 47 558 48 V155 H0 Z';
      paint(c,shape,haze);
      paint(c,'M11 49 Q74 41 64 31 Q80 5 107 18 Q70 13 79 36 Q87 43 95 30 Q93 41 84 41 Q67 39 72 27 Q57 49 11 49 M327 37 Q395 15 382 58 Q366 74 357 56 Q367 65 373 53 Q383 31 327 37 M160 43 Q228 45 221 79 Q220 93 202 94 Q224 90 209 67 Q199 49 160 43','#ffda9f6a');
      paint(c,'M1 104 Q145 41 175 91 Q184 118 122 113 Q182 108 146 87 Q116 69 1 104 M241 111 Q348 63 401 87 Q458 118 526 92 Q472 133 390 93 Q349 80 241 111','#b383cc4a');
    },1);
    function finale(c,g,cam,t,extra){
      const x=g.level.goal.x-cam,y=g.level.goal.y-229;
      const age=t-g.novaAt,live=g.novaAt>=0;
      if(live&&extra&&age<2.1){
        const u=age/2.1;
        // The last star spreads across the sky, then coalesces above the shrine.
        const r=g.level.rings[2];
        const x0=r.x-cam+(x-r.x+cam)*u*u;
        const y0=r.y+(y-r.y)*u-122*sin(u*PI);
        const d=340+690*sin(u*PI);
        c.globalAlpha=.78*(1-u);
        sprite(c,rays,x0,y0,d,d,t*.59);
        for(let j=0;j<36;j++){
          const a=j*2.399, v=(310+j%7*41)*u;
          spark(c,x0+cos(a)*v,y0+sin(a)*v*.71+u*u*108,1+j%4*.31,j%2?cyan:pale);
        }
      }
      if(x>1690)return;
      if(live){
        c.globalAlpha=.67;
        sprite(c,rays,x,y+32,740,740,t*.15);
      }
      c.globalAlpha=.8;
      sprite(c,orrery,x,y+37,346,346,-.17*t);
      c.globalAlpha=1;
      for(let i=0;i<3;i++){
        const xx=x+(i-1)*62, yy=y-46+abs(i-1)*22;
        if(i<2)stroke(c,xx,yy,xx+62,y-46+i*22,pale,1.5);
        if(i<g.stars){
          c.drawImage(fx.gold,xx-45,yy-45,90,90);
          spark(c,xx,yy,1.7+.2*sin(t*6+i),pale);
        }else circle(c,xx,yy,6,pale,2);
      }
    }
    return {
      sky(c,g,cam,t,extra,offset,w){
        const moon=.688*w-offset;
        c.globalAlpha=.33;
        sprite(c,orrery,moon,165,490,490,t*.033);
        for(let j=0;j<2;j++){
          c.save();c.translate(moon,165);c.rotate(-.27+j*.12);
          c.scale(1,.15+j*.03);circle(c,0,0,296+j*46,pale,2.2);c.restore();
        }
        if(extra){
          for(let j=0;j<4;j++){
            const u=wrap(.22*t+j*.231,1);
            const x=wrap(j*839-cam*.086,1704)+160-u*755;
            const y=360*u-30;
            c.globalAlpha=.9*sin(u*PI);
            sprite(c,meteor,x,y,263,38,-.445);
          }
        }
        for(let j=0;j<4;j++){
          const x=wrap(j*492-cam*.26,1968)-220;
          const y=580+42*sin(t*.55+j*33);
          const r=176+58*sin(j*141);
          c.globalAlpha=.33;
          sprite(c,orrery,x,y,r,r,t*.38+j);
          c.drawImage(crystal,x-r*.29,y-13,r*.58,r*.73);
          c.drawImage(fx.fog,x-310,y+32,582,150);
        }
        if(g.stars>=2)finale(c,g,cam,t,extra);
        fleet(c,g,cam,t);
      },
      platform(c,p,t,i,extra){
        const w=p.w;
        if(p.kind==='bridge'){
          if(!p.active){
            c.setLineDash([6,8]);
            stroke(c,0,0,w,0,'#171737a9',4);
            stroke(c,0,0,w,0,'#ffe795b8',2);
            c.setLineDash([]);
            for(let j=0;j<=6;j++)spark(c,j*w/6,0,.49+.1*sin(t*4+j),pale);
            return;
          }
          const age=t-p.ring.at;
          c.drawImage(fx.ice,-28,-67,w+56,202);
          repeat(c,sill,w,53,120);
          edge(c,w,cyan);
          if(extra&&age<.8){
            for(let k=0;k<19;k++){
              const u=sat(age*2-k*.034);
              if(!u||u===1)continue;
              c.globalAlpha=1-u;
              const x=k*w/18;
              c.drawImage(fx.ice,x-46,-104,92,214);
              spark(c,x,16-u*(87+38*sin(k)),1.61,pale);
            }
          }
          return;
        }
        if(p.kind==='deck'){
          const n=max(1,round(w/150)), span=w/n;
          for(let j=0;j<n;j++){
            const x=(j+.5)*span, r=118+32*sin(j+i*31);
            if(extra&&j%2===0)sprite(c,orrery,x,63,r,r,t*.36+j);
            c.drawImage(crystal,x-span/2,7,span,r*1.31);
          }
        }
        repeat(c,sill,w,62,150);
        edge(c,w,p.kind==='moving'?cyan:'#ffd573');
      },
      hazards(c,g,cam,t,extra){
        for(const ring of g.level.rings){
          const {x,y,lit}=ring;
          if(!visible(x,cam,159))continue;
          const age=t-ring.at;
          c.save();
          if(lit){
            c.globalAlpha=.8;
            c.drawImage(fx.ice,x-82,y-82,164,164);
            spark(c,x,y,2.2,cyan);
            if(extra&&age<.33){
              c.globalAlpha=sat((.33-age)/.20);
              c.drawImage(frozen,x-98,y-98,196,222);
              c.drawImage(fx.gold,x-85,y-104,104,104);
            }
            if(extra&&age<.62){
              c.globalAlpha=1-age/.62;
              circle(c,x,y,58+159*age,cyan,4);
            }
            c.globalAlpha=.55;
            sprite(c,orrery,x,y,147,147,t*.6);
          }else{
            sprite(c,dial,x,y,182,182,t*.38);
            c.drawImage(frozen,x-98,y-98,196,222);
            // The reward trail runs through the ring's centre.
            c.translate(x-3+sin(6*t)*5,y+20);c.rotate(PI/2);
            paint(c,arrows,cyan,'#181331',2);
          }
          c.restore();
        }
      },
      near(c,g,cam,t,extra){
        const k=wrap(-cam*1.15+t*16,558);
        c.globalAlpha=.79;
        for(let j=-1;j<3;j++)c.drawImage(cloud,k+j*558,654+6*sin(.9*t),559,155);
      }
    };
  }

  class Realms {
    constructor(g,fx){
      this.g=g;
      this.theme=[bellwater,furnace,starfall][g.stage-4](fx,g.crossing?.route);
    }
    sky(c,t,cam,extra,offset,w){
      c.save();
      this.theme.sky(c,this.g,cam,t,extra,offset,w);
      c.restore();
    }
    platform(c,p,t,i,extra){
      // The incoming ferry is visible during the haul, before its deck
      // reaches the surface and can support the player.
      if(!p.active&&p.kind!=='bridge'&&p.kind!=='crossing')return;
      c.save();c.lineJoin='round';
      if(p.kind==='moving')pathway(c,p,t);
      const shake=p.shake*3;
      c.translate(p.x+shake*sin(69*t),p.y+shake*sin(92*t));
      this.theme.platform(c,p,t,i,extra);
      cue(c,p,t);
      c.restore();
    }
    hazards(c,t,cam,extra){
      c.save();
      this.theme.hazards?.(c,this.g,cam,t,extra);
      c.restore();
    }
    near(c,t,cam,extra){
      const g=this.g;
      c.save();
      this.theme.near(c,g,cam,t,extra);
      for(let i=0;i<(extra?31:9);i++){
        const ember=g.stage===5;
        const x=wrap(232*i-cam*(i%2?1.06:.58)+27*sin(i+t),1370)-45;
        const y=wrap(167*i-(ember?77:18)*t+23*cos(i+t),744)-12;
        if(abs(x+cam-g.player.x)<66&&abs(y-g.player.y+27)<60)continue;
        const r=.18+.22*sin(5*i+t*1.72)**2;
        c.globalAlpha=(.42+.56*sin(i+t)**2)*(i%2?1:.78);
        if(ember)stroke(c,x,y,x-sin(i+t)*4,y+r*13,i%2?'#ff682d':pale,r*5);
        else spark(c,x,y,r,g.stage===4?cyan:'#fff0cf');
      }
      c.restore();
    }
  }
  globalThis.KazeRealms=Realms;
})();
