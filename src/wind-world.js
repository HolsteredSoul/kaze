// The forgotten wind. Films, chapter cards and live runs all look through
// the same 1280 × 720 window. Only the course draws solid platforms.
(() => {
  'use strict';
  const {PI, sin, cos, abs, min, max, floor, round}=Math, tau=PI*2;
  const ink='#14192d', gilt='#f7bb59', paper='#fff3bc', jade='#6ffff0';
  const wrap=(x,n)=>x-n*floor(x/n),sat=n=>min(1,max(0,n));
  const grain=i=>wrap(sin(i*43.57+4)*31415.93,1);
  function plate(w,h,draw){
    const tile=document.createElement('canvas');
    tile.width=w;tile.height=h;
    const c=tile.getContext('2d',{willReadFrequently:true});
    c.lineJoin=c.lineCap='round';draw(c);
    return tile;
  }
  function hue(c,x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  function halo(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color+'cf');g.addColorStop(.33,color+'70');g.addColorStop(1,color+'00');
    box(c,g,x-r,y-r,r*2,r*2);
  }
  function box(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function paint(c,shape,color,edge,w=1){
    const p=typeof shape==='string'?new Path2D(shape):shape;
    if(color){c.fillStyle=color;c.fill(p)}
    if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}
  }
  function line(c,color,w,x,y,...pts){
    c.beginPath();c.moveTo(x,y);
    for(let k=0;k<pts.length;k+=2)c.lineTo(pts[k],pts[k+1]);
    c.lineWidth=w;c.strokeStyle=color;c.stroke();
  }
  function dot(c,x,y,r,color,edge,w=1){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(color){c.fillStyle=color;c.fill()}
    if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
  }
  function stamp(c,img,x,y,s=1,a=0){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
    c.drawImage(img,-img.width/2,-img.height/2);c.restore();
  }
  function fray(c,w,h,n){
    c.save();c.globalCompositeOperation='source-atop';
    for(let i=1;i<=n;i++)box(c,i%2?'#ffe3aa25':'#0a113736',w*grain(i),h*grain(-i),1+4*grain(i*.58),1.4);
    c.restore();
  }

  // The family seal on the glass chime, letters, supper bowl and Aya's tag.
  function plum(c,x,y,z){
    c.save();c.translate(x,y);c.scale(z,z);
    for(let j=0;j<5;j++){
      c.rotate(tau/5);
      paint(c,'M0 2C-16 -3 -14 -19 -6 -22L0 -19L6 -22C14 -19 16 -3 0 2Z','#c43019','#8b2129');
      dot(c,0,-9,1.8,gilt);
    }
    dot(c,0,0,5,paper);c.restore();
  }

  function aya(){
    return plate(126,58,c=>{
      paint(c,'M3 9L10 3H99L122 24V34L99 55H10L3 48Z',
        hue(c,0,0,108,43,'#f1ac62','#fff9d8','#ffc765'),ink,5);
      paint(c,'M10 11H97L115 29L97 47H10Z',null,'#a8422b',2);
      plum(c,30,29,.72);
      c.fillStyle=ink;c.font='italic bold 31px Georgia, serif';
      c.fillText('Aya',48,37,49);
      dot(c,111,29,4,ink);
    });
  }

  // Each lit reed in the last phrase unravels one strand. Only the last
  // lets the tag rise. A retry retains exactly the threads still attached.
  function tether(c,g,image,reduced){
    const {player:p,song,level,time}=g;
    const reeds=level.reeds,first=reeds.length-3,last=reeds.at(-1);
    const free=song===reeds.length,age=time-last.at;
    if(g.dead||free&&age>1.45)return;
    const u=free?(reduced?1:sat(age/1.45)):0;
    const phase=reduced?0:time*4;
    const near=sat((p.x-reeds[first].x+604)/366);
    const z=.38+.17*near+.25*sin(PI*u);
    const angle=.14+.09*sin(phase)-.91*u;
    const x=p.x-108*p.facing,y=p.y-105+5*sin(phase);
    c.save();c.lineCap='round';
    for(let j=0;j<3;j++){
      const r=reeds[first+j],loose=song>first+j;
      const q=loose?(reduced?1:sat((time-r.at)/.22)):0;
      if(q===1)continue;
      const X=x+48*z*cos(angle),Y=y+48*z*sin(angle);
      const root=p.x-8*p.facing,h=p.y-37;
      c.globalAlpha=1-q;
      c.beginPath();c.moveTo(X,Y);
      c.quadraticCurveTo((X+root)*.5,(Y+h)*.5+33*(j-1)+7*sin(phase+j)-82*q,
        root+(X-root)*q,h+(Y-h)*q-67*q);
      c.lineWidth=5;c.strokeStyle='#59112b';c.stroke();
      c.lineWidth=3;c.strokeStyle=loose?'#fff293':'#ff4730';c.stroke();
    }
    c.globalAlpha=free&&!reduced?sat((1-u)*4):1;
    // Drift above the flight path, away from the notices at the left.
    // After the initial lift the tag flies independently of the runner.
    const lift=sat(u*6);
    const dx=x+(last.x+(reduced?237:1330*u-188)-x)*lift;
    const dy=y+(last.y-(reduced?152:70+130*u+226*u**5)-y)*lift;
    if(free)halo(c,dx,dy,60,'#ffd066');
    stamp(c,image,dx,dy,z,angle);c.restore();
  }

  // One paper tag is the small scale of the Archive's hanging scrolls.
  function tag(){
    return plate(46,112,c=>{
      paint(c,'M5 4H40V102L32 100L25 106L10 101L5 103Z',
        hue(c,0,0,45,0,'#b25727',paper,'#ffd67d','#ce652a'),'#572637',2);
      for(const x of [10,35])box(c,'#bf6335',x,11,1,86);
      line(c,ink,2,22,16,22,75);
      for(let i=0;i<9;i++){
        const y=21+i*6;
        line(c,'#542235',2,14+grain(i)*5,y,25+grain(-i)*5,y-3,20,y+5);
      }
      box(c,'#be2c1d',18,81,11,11);box(c,paper,21,83,3,5);
      for(const y of [4,104]){
        box(c,ink,1,y-3,44,6);box(c,gilt,4,y-2,38,2);
      }
    });
  }
  function reedBed(){
    return plate(560,192,c=>{
      for(let i=0;i<140;i++){
        const x=59+391*grain(i),h=27+140*grain(-i)*sin(PI*(x-32)/466),lean=grain(18*i+3);
        c.save();c.translate(x,197);c.rotate(.43*lean-.17);c.scale(h/154,h/154);
        paint(c,'M0 0Q-34 -87 -53 -86Q-20 -46 0 0Q17 -79 47 -107Q19 -50 0 0',
          i>67?'#133236':i%2?'#753426':'#b67832');
        line(c,i>67?'#244344':'#fad171',2,0,0,5,-105,8,-144);
        if(i%3===0){
          line(c,i>67?'#c6682a':'#ffd07a',7,7,-126,12,-158);
          line(c,paper,2,5,-138,10,-159);
        }
        c.restore();
      }
      box(c,hue(c,0,137,0,192,'#10334200','#0b2636'),51,135,404,57);
    });
  }
  function mill(){
    const tower=plate(240,330,c=>{
      c.translate(120,0);
      paint(c,'M-39 41H39L85 324H-85Z',hue(c,-77,0,79,0,'#733324','#e5883e','#774036','#293243','#202738'),ink,5);
      for(let j=0;j<16;j++)line(c,'#ffe2a563',1,-33-j*3,57+j*17,33+j*3,57+j*17);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        line(c,ink,9,28,45,68,321);line(c,gilt,2,25,44,65,301);
        line(c,ink,7,31,63,-45,175,69,315);
        line(c,ink,9,-50,135,51,135);
        for(const y of [94,160,247]){
          box(c,ink,12,y,18,28);box(c,'#fd9654',16,y+3,11,20);box(c,paper,17,y+4,4,16);
        }
        c.restore();
      }
      for(const y of [64,208]){
        c.save();c.translate(0,y);c.scale(y>100?1.18:1,1);
        paint(c,'M-92 -18Q-58 5 0 -58Q59 5 92 -18L65 6Q0 14 -65 6Z',
          hue(c,0,-42,0,8,'#124551','#43847e','#0d2336'),ink,4);
        paint(c,'M-90 -18Q0 12 90 -18',null,gilt,3);
        line(c,'#992322',6,-61,10,61,10);c.restore();
      }
      fray(c,94,325,600);
    });
    const rotor=plate(366,366,c=>{
      c.translate(183,183);
      for(let i=0;i<4;i++){
        paint(c,'M11 -40L62 -170Q49 -102 59 -47L17 -17Z',
          hue(c,5,-118,52,-58,'#b83126','#fa9850','#ffe6a4','#f4bd63'),ink,3);
        for(let j=0;j<6;j++){
          const a=j*19;line(c,'#833920',2,53-a*.4,a-155,59,a-155);
        }
        line(c,ink,8,0,0,64,-169);line(c,'#ffd992',2,0,0,64,-169);
        line(c,ink,2,63,-169,53,-46,0,0);c.rotate(PI/2);
      }
      dot(c,0,0,18,ink,gilt,3);dot(c,0,0,8,'#bc3527',paper,2);
    });
    return {tower,rotor};
  }
  function delta(c,a){
    c.drawImage(a.sunrise,0,-18,1860,770);
    box(c,hue(c,0,0,0,488,'#217b9a30','#ffb5663d','#ffd59af0'),0,0,1860,488);
    const sea=a.tide;
    c.drawImage(sea,0,sea.height*.573,sea.width,sea.height*.427,0,476,1860,260);
    box(c,hue(c,0,476,0,720,'#ffcf81d9','#df69479e','#0725359e'),0,476,1860,244);
    halo(c,448,405,323,'#ffba58');
    for(let i=0;i<680;i++){
      const v=grain(-i),x=445+(grain(i)-.5)*(78+v*432);
      box(c,i%4?'#ffe4a57c':'#fff8c7',x,479+241*v,3+52*grain(.3*i),.7+1.7*v);
    }
    // Low trees and stilt houses share a single reed bank, reflected in
    // the copper water. Keep the opening under the sun clear for Ren.
    const grove=plate(220,108,m=>{
      m.drawImage(a.tree,0,0,220,108);
      m.globalCompositeOperation='source-atop';box(m,'#663d3eb7',0,0,220,108);
    });
    c.save();c.globalAlpha=.54;
    for(let i=0;i<43;i++){
      const x=1860*grain(i);
      if(x>145&&x<750)continue;
      const h=34+49*grain(i*3)+16*sin(x*.03);
      c.drawImage(grove,x-h,478-h,h*2,h);
    }
    c.globalAlpha=.63;
    for(let i=0;i<34;i++){
      const x=grain(i)*1850;
      if(x>266&&x<670)continue;
      const h=4+34*grain(i*12),w=20+grain(-i)*79;
      box(c,'#574548b0',x,478-h,w,h);
      line(c,'#4b3647',7,x-5,478-h,x+w*.4,465-h,x+w+5,478-h);
      for(let j=0;j<6;j++)box(c,'#ffd18c',x+4+j*w/6,482-h,4,h*.48);
    }
    for(let i=0;i<1470;i++){
      const x=1860*grain(i),h=(4+16*grain(i*.43))*sat((abs(x-448)-139)/92);
      if(h===0)continue;
      line(c,i%3?'#59363c':'#cf6c33',2,x-15,480-h/2,x+17,480-h*.48);
      line(c,i%2?'#ffe0a1':'#b9745b',1,x-12,481+h,x+14,481+h);
    }
    c.restore();
    box(c,hue(c,0,431,0,521,'#ffbb7500','#ffbb754c','#ffbb7500'),0,431,1860,90);
    fray(c,1860,720,2700);
  }
  function deltaScene(c,b,t,p,awake){
    for(let j=-1;j<4;j++){
      const x=wrap(934-2420*(p-.45)+j*792,3960)-240;
      if(x>1520)continue;
      const s=j%2?.61:.95,y=484+15*s;
      c.save();c.globalAlpha=.31+.49*s;
      c.save();c.translate(x,y+4);c.scale(s,-s*.4);c.globalAlpha=.3;
      c.drawImage(b.tower,-120,-330);c.restore();
      c.drawImage(b.tower,x-120*s,y-330*s,240*s,330*s);
      stamp(c,b.rotor,x,y-258*s,s,.37*t+awake*1.4+j);
      if(awake>0){
        c.globalAlpha=.8*awake;
        c.drawImage(b.light,x-82*s,y-340*s,164*s,164*s);
      }
      c.globalAlpha=.84;
      stamp(c,b.bed,x,y-41*s,.5*s);
      for(let i=-2;i<=2;i++){
        const h=y+5*i+3*sin(i+t*2);
        line(c,'#ffde96',1.9,x-(115+6*i)*s,h,x+(74+21*i)*s,h+2);
      }
      c.restore();
    }
    for(let j=0;j<13;j++){
      const x=wrap(334+t*34-j*38-953*p,1740)-60,y=161+abs(j-6)*16+sin(t+j*.4)*14+13*sin(.87*j);
      const wing=11*sin(4.5*t+j*1.36);
      line(c,'#332839',2.4,x-17,y+wing,x-8,y-2+wing*.5,x,y,x+9,y-3+wing*.55,x+16,y+wing-4);
    }
    for(let j=0;j<4;j++){
      const x=wrap(335+j*465-4123*p,1860)-285;
      stamp(c,b.bed,x,687+20*sin(6*j),1.08,.05*sin(2*t+j));
    }
  }

  function archive(){
    return plate(372,472,c=>{
      c.translate(186,371);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        line(c,ink,9,0,85,142,-6,28,-329);
        line(c,gilt,2,0,83,138,-6,24,-329);c.restore();
      }
      for(let j=0;j<3;j++){
        c.save();c.translate(0,-j*98);c.scale(1-.195*j,1);
        box(c,'#392038',-123,-56,246,57);
        const wood=hue(c,0,-51,0,0,'#582638','#b24923','#72303e');
        for(let k=-3;k<=3;k++){
          const x=k*31;
          box(c,wood,x-13,-56,27,49);
          for(let m=-1;m<=1;m++){
            box(c,m?'#ff983e':'#ffcf68',x+7*m-2,-45,4,32);
          }
          box(c,ink,x-14,-28,29,3);
        }
        box(c,ink,-146,-6,292,12);box(c,gilt,-142,-5,284,3);
        for(let k=-6;k<=6;k++)box(c,'#5e1834',k*23,-20,5,16);
        line(c,'#dd621e',4,-145,-19,145,-19);
        paint(c,'M-170 -76Q-82 -51 -18 -126H18Q82 -51 170 -76L132 -48Q0 -29 -132 -48Z',
          hue(c,0,-99,0,-36,'#293551','#344553','#091d36'),ink,4);
        for(let j=-7;j<=7;j++)line(c,'#b3a17261',2,j*9,-82,j*19,-55);
        paint(c,'M-170 -78Q-146 -58 0 -62Q146 -58 170 -78',null,gilt,4);
        for(const x of [-133,133]){
          line(c,ink,3,x,-53,x,-3);dot(c,x,-32,11,'#c82c20',gilt,2);
          box(c,'#ffd76d',x-4,-36,6,11);
        }
        c.restore();
      }
      line(c,ink,6,0,-297,0,-364);dot(c,0,-335,10,gilt,ink,3);
      for(let k=0;k<5;k++){
        box(c,ink,-118+k*17,8+k*9,236-k*34,7);box(c,gilt,-113+k*17,9+k*9,226-k*34,2);
      }
      dot(c,0,67,20,ink,gilt,5);dot(c,0,67,9,gilt);
    });
  }
  function wheel(){
    return plate(310,310,c=>{
      c.translate(155,155);
      dot(c,0,0,143,null,ink,13);dot(c,0,0,147,null,gilt,3);
      for(let j=0;j<20;j++){
        c.rotate(tau/20);
        line(c,ink,10,0,0,42,-126);line(c,gilt,2,0,0,42,-126);
        line(c,ink,11,0,-151,0,-133);line(c,'#cf8948',3,0,-151,0,-136);
        if(j%2)dot(c,0,-110,13,'#85372e',ink,4);
      }
      for(const r of [121,71,55,17])dot(c,0,0,r,r===55?ink:null,gilt,4);
      for(let j=0;j<8;j++){c.rotate(PI/4);line(c,paper,4,-5,-26,1,-44,8,-38)}
    });
  }
  function archiveScene(c,b,t,p,awake){
    const hx=840-(p-.45)*616;
    c.save();c.globalAlpha=.38;
    // Spool hung from the ceiling of the Archive. Awakened pages
    // unroll beneath it as the player retrieves each name.
    for(const side of [-1,1]){
      line(c,ink,8,hx+side*216,-20,hx+side*144,243);
      line(c,ink,4,hx+side*73,294,hx+side*71,437);
      stamp(c,b.tag,hx+side*71,447,.85+.43*awake);
    }
    stamp(c,b.wheel,hx,239,.99,.09*t+awake*.8);
    if(awake>0){
      c.globalAlpha=awake;
      c.drawImage(b.light,hx-120,119,240,240);
    }
    c.restore();
    for(let i=-1;i<3;i++){
      const x=wrap(649+i*868-(p-.45)*3435,3472)-456;
      if(x>1710)continue;
      const s=.6+.25*grain(i),y=222+93*grain(-i);
      c.save();c.globalAlpha=.72;
      for(const side of [-1,1]){
        line(c,'#3e2334',4,x+side*s*138,y+137*s,x+side*327,-92);
        line(c,'#ffe9a6',1,x+side*s*135,y+137*s,x+side*324,-92);
      }
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+422,y+159,x+868,222+93*grain(-i-1));
      c.strokeStyle='#51283b';c.lineWidth=3;c.stroke();
      for(let j=0;j<8;j++){
        const u=(j+.5)/8,X=x+868*u,Y=y+318*u*(1-u)+(222+93*grain(-i-1)-y)*u*u;
        stamp(c,b.tag,X,Y+22,.34,.2*sin(t*2+i+j));
      }
      stamp(c,b.temple,x,y,s);
      if(awake>0){
        c.globalAlpha=.68*awake;
        for(const k of [-1,0,1])c.drawImage(b.light,x-180*s,y+(k*99-35)*s,360*s,97*s);
        c.globalAlpha=.72;
      }
      for(const j of [-1,0,1])stamp(c,b.tag,x+j*58,y+256*s,.64+.27*!j,sin(t*2.1+j)*.09);
      c.restore();
    }
    for(let j=0;j<4;j++){
      const x=wrap(460*j-6543*p,1840)-230;
      c.drawImage(b.tree,x-275,621+24*sin(j),512,247);
    }
  }
  function night(c,a){
    box(c,hue(c,0,0,0,720,'#080a32','#1b2065','#245284','#15203e'),0,0,1860,720);
    // Only the nebula and the snowfields. Leave both moons in their
    // original chapters. The lower range hides the feet of the loom.
    const {stars,moon}=a;
    c.save();c.globalAlpha=.68;
    c.drawImage(stars,0,0,stars.width*.52,stars.height*.73,0,0,1860,720);
    c.restore();
    for(let i=0;i<1330;i++){
      const x=1860*grain(i),y=500*grain(-i),r=grain(i*3)*1.35;
      dot(c,x,y,r,i%2?'#fff6decc':'#a9f6ff99');
      if(!(i%76)){line(c,paper,1,x-4,y,x+4,y);line(c,paper,1,x,y-7,x,y+7)}
    }
    c.drawImage(plate(1860,490,m=>{
      m.drawImage(moon,0,moon.height*.47,moon.width,moon.height*.53,0,0,1860,490);
      m.globalCompositeOperation='destination-in';
      box(m,hue(m,0,0,0,260,'#0000','#0006','#000'),0,0,1860,490);
    }),0,230);
    box(c,hue(c,0,211,0,720,'#12549900','#233a8791','#3a79a442'),0,211,1860,509);
    halo(c,1006,391,339,'#2aceee');
    fray(c,1860,720,4000);
  }
  function curtain(){
    return plate(2020,438,c=>{
      for(let x=0;x<2020;x+=2){
        const k=.47+.23*cos(x*.015)+.18*sin(x*.029);
        const y=267+80*cos(x*.009)+39*sin(x*.013)+16*sin(x*.037);
        const h=150+130*grain(x)+90*sin(.015*x)**2;
        c.globalAlpha=.38+.41*grain(-x)+.21*k;
        box(c,hue(c,x,y-h,x,y+58,'#7d68fc00','#693dff4d','#7570ff6f','#08ffadb5','#8dffebed','#64efd000'),x,y-h,2,h+58);
        box(c,'#d6fff4b8',x,y-13,2,1+3*k);
      }
    });
  }
  function loom(){
    return plate(560,590,c=>{
      c.translate(280,0);
      for(const d of [-1,1]){
        c.save();c.scale(d,1);
        paint(c,'M210 5Q209 111 151 123L129 165L160 160L108 495L42 581H268L230 496L194 137L227 97Z',
          hue(c,114,0,241,0,'#1a5168','#172041','#071533','#16627a'),ink,7);
        paint(c,'M210 5L221 98L191 138L162 135Q210 86 210 5M142 450L176 219L184 466Z','#86ecfe80');
        line(c,'#61fff0',3,209,9,210,88,177,128,153,422);
        line(c,gilt,4,198,140,229,462,263,573);
        for(let j=0;j<9;j++){
          const y=174+j*34;
          line(c,'#568ba7',4,161-j*3,y,179,y+14,195+j*3,y);
        }
        c.restore();
      }
      for(const y of [122,382,437]){
        const w=y===122?225:249;
        box(c,hue(c,0,y-12,0,y+22,ink,'#385672',ink),-w,y-14,w*2,35);
        box(c,gilt,-w,y-10,w*2,3);box(c,'#62ffef',-w,y+13,w*2,2);
        for(let j=-10;j<=10;j++)line(c,'#71c1dc',2,19*j-5,y-3,j*19,y+4,j*19+6,y-3);
        for(const x of [-w,w])dot(c,x,y,17,ink,gilt,4);
      }
    });
  }
  function iceArch(){
    return plate(600,608,c=>{
      for(let i=0;i<2;i++){
        c.save();c.translate(300,0);c.scale(i?-1:1,1);
        paint(c,'M-2 12Q133 117 182 90L166 133Q231 235 214 394L274 599H126L159 375Q176 128 -2 104Z',
          hue(c,0,0,154,518,'#a8fff5','#3876be','#202957','#5cd7ec'),ink,5);
        paint(c,'M1 15Q98 90 179 91L153 104L213 376L162 155L109 119ZM174 356L247 580L158 440Z','#9ffeff80');
        paint(c,'M1 105Q180 132 157 392L130 514',null,'#bdffff',6);
        for(let j=0;j<8;j++){
          const x=12+j*14,y=94+x*.38;
          line(c,'#7fd6fa',5,x,y,x+3,y+21+grain(j)*81);
        }
        c.restore();
      }
    });
  }
  function winterScene(c,b,t,p,awake,release){
    const x=789-(p-.45)*383,y=304;
    const open=sat(release*2.25),u=.52+.33*awake+.15*open;
    c.save();c.globalAlpha=u;
    c.globalCompositeOperation='screen';
    c.drawImage(b.curtain,-196-326*p+116*sin(t*.23),-69+48*sin(.4*t)+65*release);
    c.save();c.translate(1280,-45);c.scale(-1,.88);
    c.drawImage(b.curtain,-261-196*sin(.14*t),0);c.restore();c.restore();
    c.save();c.globalAlpha=.61;
    for(let i=0;i<3;i++){
      const X=wrap(919*i-2396*(p-.45)+332,2757)-331;
      stamp(c,b.arch,X,455,.93+.18*sin(i));
    }
    c.restore();
    c.save();c.translate(x,y);c.scale(.94+.39*p,.94+.39*p);
    c.globalAlpha=.66-.63*open;
    stamp(c,b.wheel,0,0,1.46,t*.087);
    c.drawImage(b.loom,-280,-262);
    for(let j=-8;j<=8;j++){
      const X=14*j,Y=124-sin(PI*j/9)*17;
      c.beginPath();c.moveTo(X*3,-515);
      c.quadraticCurveTo(X,-284+22*sin(t+j),X,-140);
      c.lineTo(X+open*j*11,Y-open*531);c.strokeStyle=j%2?'#85fff7bf':'#dbbcffb8';
      c.lineWidth=j%3?1.7:4;c.stroke();
    }
    stamp(c,b.wheel,-190,139,.39,-.34*t);
    stamp(c,b.wheel,190,139,.39,.34*t);
    c.globalAlpha*=.74;
    c.drawImage(b.glow,-127,-127,254,254);
    c.restore();
    c.drawImage(b.drift,-18-361*p,462);
    if(release>0){
      c.save();c.globalAlpha=open;
      c.drawImage(b.glow,x-425,y-323,850,646);
      for(let j=0;j<29;j++){
        const d=(j-14)*.105,v=sat(1.37*release-.37*grain(j));
        const r=v*(320+461*grain(j+11)),X=x+r*sin(d),Y=y+39-r*cos(d)+25*sin(t*2+j);
        if(v<.87){
          c.globalAlpha=(1-v/.87)*open;
          c.beginPath();c.moveTo(x,y+74);
          c.bezierCurveTo(x-34*sin(j),y+3,X+76*cos(t+j),y-103,X,Y);
          c.strokeStyle=j%2?'#dbfff9bf':'#ffeba9cf';c.lineWidth=2;c.stroke();
        }
        c.globalAlpha=open;
        c.drawImage(b.glow,X-52,Y-64,104,128);stamp(c,b.tag,X,Y,.41,d+.26*sin(4*t+j));
      }
      c.restore();
    }
  }

  const library=[];
  function prepare(a,stage){
    const b={tag:tag()};
    b.back=plate(1860,720,c=>{
      if(stage===7)delta(c,a);
      else if(stage===8){
        c.drawImage(a.dusk,0,0,1860,720);
        box(c,hue(c,0,0,0,720,'#faad363d','#ffc6598c','#8c215563'),0,0,1860,720);
      }else night(c,a);
    });
    if(stage<9)b.light=plate(162,162,c=>halo(c,81,81,81,'#ffba43'));
    if(stage===7)Object.assign(b,mill(),{bed:reedBed()});
    else if(stage===8)Object.assign(b,{tree:a.tree,wheel:wheel(),temple:archive()});
    else Object.assign(b,{wheel:wheel(),arch:iceArch(),loom:loom(),curtain:curtain(),aya:aya(),
      glow:plate(254,254,c=>halo(c,127,127,127,'#78fffe')),
      drift:plate(1670,280,c=>{
        for(let j=0;j<5;j++)c.drawImage(a.cloud,j*408-413,24+31*sin(j*3),981,259);
        c.globalCompositeOperation='source-atop';box(c,'#137397af',0,0,1670,280);
      })});
    return library[stage]=b;
  }
  function scene(c,a,stage,t,p=0,extra=true,reduced=false,awake=0){
    const b=library[stage]||prepare(a,stage);
    t=reduced?0:t;
    const release=sat((awake-.84)/.16);
    c.save();c.lineJoin='round';
    c.drawImage(b.back,-580*p,0);
    if(stage===7)deltaScene(c,b,t,p,awake);
    else if(stage===8)archiveScene(c,b,t,p,awake);
    else winterScene(c,b,t,p,awake,release);
    // Names rise one by one, then the whole sky carries them.
    if(awake>0){
      const count=round(awake*8+release*(extra?19:8));
      c.save();c.globalAlpha=.84;
      for(let j=0;j<count;j++){
        const x=wrap(grain(j+11)*1580-1716*p+36*t,1540)-130;
        const y=wrap(348*j-96*t+42*sin(j+t),835)-62;
        const s=.17+.23*grain(-j);
        stamp(c,b.tag,x,y,s,.36+.44*sin(t*2+j));
      }
      c.restore();
    }
    c.restore();
  }
  const colors=[
    ['#237271','#132938','#ef9350','#7a432d'],
    ['#bc4b27','#381b36','#ffbd64','#943e2b'],
    ['#2e80af','#16204b','#9feffd','#376abe']
  ];
  function plinth(stage){
    const [rim,deep,light,wood]=colors[stage-7];
    return plate(126,77,c=>{
      box(c,hue(c,0,0,0,54,wood,deep,ink),0,1,126,44);
      for(let k=0;k<11;k++){
        const x=k*13;
        line(c,'#ffc89640',2,x,8,x,41);
        line(c,'#171229',1,x+2,7,x+2,42);
      }
      box(c,deep,0,40,126,7);box(c,light,0,42,126,2);
      if(stage===7){
        paint(c,'M0 9Q63 48 126 9L109 41Q63 74 17 41Z',
          hue(c,0,12,0,59,rim,deep,ink),light,2);
        paint(c,'M6 16Q63 64 120 16M16 29Q63 69 110 29',null,'#5dbeb1',1.8);
        for(const x of [13,113])dot(c,x,21,4,gilt,ink,2);
        dot(c,63,30,15,deep,gilt,3);
        paint(c,'M54 34Q56 25 65 19V32L73 30L68 37Z',paper);
      }else if(stage===8){
        for(let j=0;j<7;j++){
          const x=6+j*17;
          box(c,j%2?wood:'#74212c',x,10,14,30);
          box(c,j%3?'#dc8150':paper,x+3,13,9,17);
          box(c,deep,x+7,15,2,11);box(c,gilt,x+2,35,10,2);
        }
        paint(c,'M0 41L23 46L41 69L51 61L24 41ZM126 41L103 46L85 69L75 61L102 41Z',deep,gilt,2);
      }else{
        paint(c,'M1 9L63 32L125 9L110 38L63 51L16 38Z',
          hue(c,0,10,0,54,rim,deep,ink),light,2);
        paint(c,'M41 19L63 6L85 19L63 62Z',deep,light,2);
        paint(c,'M51 24L63 11L75 24L63 45Z',rim,gilt,2);
        paint(c,'M59 22L63 15L67 23L63 31Z',paper);
        for(const x of [17,109])dot(c,x,21,4,light,ink,2);
      }
      if(stage===9){
        for(let i=0;i<5;i++){
          const x=4+i*26,y=50+26*grain(i+3);
          paint(c,'M'+x+' 45l10 0L'+(x+3)+' '+y+'Z',hue(c,0,48,0,y,'#2961b8','#baffff'));
        }
      }
      fray(c,126,52,220);
    });
  }
  function mast(stage){
    const [rim,deep,light,wood]=colors[stage-7];
    return plate(100,494,c=>{
      paint(c,'M1 12H99L65 116L57 494H32L28 116Z',
        hue(c,18,0,84,0,ink,wood,rim,deep,ink),ink,4);
      paint(c,'M7 21L35 119L42 482L32 125L7 45Z',light);
      for(let i=0;i<4;i++){
        const y=56+110*i,w=i?18:35;
        box(c,ink,49-w,y,w*2,22);box(c,light,49-w,y+4,w*2,2);
        line(c,light,2,49-w,y+18,49+w,y+18);
        dot(c,49,y+10,6,wood,gilt,2);
      }
    });
  }
  function pipe(){
    return plate(144,242,c=>{
      c.translate(72,118);
      for(let i=-2;i<=2;i++){
        const h=56-15*abs(i),x=i*16;
        const body=hue(c,x-7,0,x+7,0,ink,'#fdaa42','#523431',ink);
        box(c,body,x-8,-h,16,h*2+27);
        for(const y of [-h,h+20]){
          box(c,ink,x-9,y-2,18,9);box(c,gilt,x-8,y,16,3);
        }
        for(let y=-9;y<h;y+=17)dot(c,x,y,3.7,ink,gilt);
      }
      for(const j of [-1,1,0]){
        c.save();c.translate(j*13,-48);c.rotate(.68*j);
        if(j)c.scale(.82,.81);
        paint(c,'M0 7Q-24 -30 0 -67Q20 -39 0 7Z',hue(c,0,0,0,-66,'#176e65',jade,paper),ink,3);
        for(let k=0;k<5;k++){
          const y=-11-k*8;
          line(c,'#174a48',1.7,-10,y-12,0,y,11,y-14);
        }
        line(c,gilt,4,0,1,0,-59);line(c,paper,2,-1,1,-1,-59);c.restore();
      }
      paint(c,'M-57 -13L-32 -30H32L58 -13V13L32 29H-32L-57 13Z',ink,gilt,3);
      paint(c,'M-42 0L0 -5L-12 -19L23 0L-12 19L0 5ZM9 -20L43 0L9 20L26 0Z',
        jade,paper,2);
      line(c,gilt,3,0,80,0,95);
      paint(c,'M-7 95L0 88L7 95L0 117Z','#bd271a','#ffcb62',2);
    });
  }

  // The lacquered vane counts down the current state. Keep the signal
  // and the width of the strike readable with extra motion disabled.
  function squall(c,s,t,motion){
    const left=KazeWind.windowLeft(s,t),closed=left<=0,warning=left>0&&left<KazeWind.warning;
    const color=closed?'#ff503a':warning?'#ffb334':jade;
    const fill=closed?'#981533':warning?'#89421e':'#075d62';
    const remain=closed?1+left/s.closed:left/s.open;
    const half=s.w/2;
    c.save();c.translate(s.x,s.y);c.lineJoin='round';
    if(closed||warning){
      box(c,closed?'#be132baf':'#ffb13344',-half,-s.h,s.w,s.h);
      if(warning)c.setLineDash([13,10]);
      for(const d of [-1,1]){
        line(c,ink,6,d*half,0,d*half,-s.h);
        line(c,color,3,d*half,0,d*half,-s.h);
      }
      c.setLineDash([]);
    }
    if(closed){
      const phase=motion?t*10:0;
      for(const d of [-1,0,1]){
        const x=d*26;
        c.beginPath();c.moveTo(x,-s.h);
        for(let j=1;j<=8;j++)c.lineTo(x+12*sin(j*2.1+phase+d),s.h*(j/8-1));
        c.lineWidth=d?5:12;c.strokeStyle=color;c.stroke();
        c.lineWidth=d?2:5;c.strokeStyle=paper;c.stroke();
      }
    }
    box(c,ink,-half-5,-6,s.w+10,19);
    box(c,color,-half,-2,s.w,6);
    for(const d of [-1,1]){
      const x=d*half;
      line(c,ink,10,x,-21,x,10);
      line(c,color,5,x,-19,x,6);
    }
    c.translate(0,-101);
    dot(c,0,0,35,fill,ink,8);dot(c,0,0,33,null,color,4);
    if(closed){
      for(const d of [-1,1])line(c,paper,9,-14,14*d,14,-14*d);
    }else if(warning){
      line(c,paper,9,0,-21,0,5);dot(c,0,16,5,paper);
    }else{
      for(const x of [-18,0])line(c,jade,8,x,-16,x+15,0,x,16);
    }
    box(c,ink,-44,42,88,15);box(c,color,-40,46,80*sat(remain),7);
    c.restore();
  }

  class Realm{
    constructor(g,a,fx,reduced){
      this.g=g;this.art=a;this.fx=fx;this.reduced=reduced;
      this.b=library[g.stage]||prepare(a,g.stage);
      this.trim=plinth(g.stage);this.post=mast(g.stage);this.note=pipe();
    }
    sky(c,t,cam,extra){
      const {level,song,stage}=this.g,last=level.reeds[song-1];
      const duration=stage===9&&song===level.reeds.length?2.07:.72;
      const rise=last?(this.reduced?1:sat((t-last.at)/duration)):0;
      const awake=last?(song-1+rise)/level.reeds.length:0;
      scene(c,this.art,stage,t,cam/(level.width-1280),extra,this.reduced,awake);
    }
    platform(c,p,t,i,extra){
      const {stage}=this.g,{w,kind}=p;
      if(!p.active&&kind!=='weave')return;
      c.save();c.lineJoin='round';
      if(kind==='moving'){
        const x=p.baseX+w*.5,y=p.baseY+25;
        c.setLineDash([6,7]);
        line(c,ink,5,x-p.dx,y-p.dy,x+p.dx,y+p.dy);
        line(c,jade,2,x-p.dx,y-p.dy,x+p.dx,y+p.dy);c.setLineDash([]);
        for(const d of [-1,1])dot(c,x+p.dx*d,y+p.dy*d,6,jade,ink,3);
      }
      c.translate(p.x+(this.reduced?0:3*p.shake*sin(t*72)),p.y);
      if(!p.active){
        c.setLineDash([6,11]);line(c,ink,4,0,0,w,0);line(c,'#ffdcac',2,0,0,w,0);
        c.restore();return;
      }
      if(kind==='deck'){
        if(stage===8){
          for(const x of [34,w-34]){
            line(c,ink,6,x,2,x,-700);line(c,'#ffb355',2,x-1,2,x-1,-700);
            stamp(c,this.b.tag,x,86,.66,.13*sin(this.reduced?0:t*2+i));
          }
        }else{
          for(const x of [43,w-43])c.drawImage(this.post,x-50,10);
        }
      }
      const n=max(1,round(w/126)),u=w/n;
      for(let k=0;k<n;k++)c.drawImage(this.trim,k*u,0,u+.5,77);
      const tint=kind==='falling'?'#ff7132':kind==='moving'||kind==='weave'?jade:colors[stage-7][2];
      box(c,ink,0,0,w,10);box(c,tint,0,0,w,4);box(c,'#fff9da',0,0,w,1.5);
      box(c,tint,2,7,w-4,1);
      if(kind==='moving'){
        c.translate(w/2,26);if(!p.dx)c.rotate(Math.PI/2);
        for(const k of [-1,1]){
          line(c,ink,9,13*k,-9,k*25,0,k*13,9);
          line(c,tint,4,13*k,-9,k*25,0,k*13,9);
        }
      }
      if(kind==='falling')for(let j=0;j<3;j++){
        const x=w*(.17+j*.32);
        line(c,ink,8,x,0,x+7,19,x-8,28,x+7,44);
        line(c,tint,4,x,0,x+7,19,x-8,28,x+7,44);
      }
      if(kind==='weave'){
        c.drawImage(this.fx.ice,0,-24,w,89);
        for(let k=1;k<5;k++)line(c,gilt,2,k*w/5-15,43,k*w/5,56,k*w/5+15,43);
      }
      c.restore();
    }
    hazards(c,t,cam,extra){
      const {level}=this.g;
      if(this.g.stage===9)tether(c,this.g,this.b.aya,this.reduced);
      for(const s of level.squalls){
        if(s.x>cam-72&&s.x<cam+1352)squall(c,s,this.g.time,extra&&!this.reduced);
      }
      for(const r of level.reeds){
        if(r.x>cam+1390||r.x<cam-330)continue;
        const time=this.reduced?0:t,age=this.reduced?4:t-r.at;
        c.save();c.translate(r.x,r.y);
        if(r.lit){
          const q=sat(age/1.1);
          c.globalAlpha=.92-.52*q;
          dot(c,0,0,r.r,null,jade,3);
          for(let j=0;j<3;j++)stamp(c,this.b.tag,j*27-27+q*(35+40*j),-q*(103+j*94),.54,.28*sin(j+q*8));
          if(age<.71){
            c.globalAlpha=1-age/.71;
            dot(c,0,0,r.r+age*155,null,paper,4);
            c.drawImage(this.fx.gold,-137,-137,274,274);
          }
        }else{
          c.drawImage(this.fx.gold,-139,-139,278,278);
          dot(c,0,0,r.r,'#105056cc',ink,7);
          dot(c,0,0,r.r,null,gilt,4);
          dot(c,0,0,r.r-6,null,jade,2);
          if(extra){
            c.save();c.rotate(.29*time);
            c.setLineDash([42,10,3,9]);
            dot(c,0,0,r.r+8,null,'#fff4afbd',2.8);c.restore();
          }
          c.drawImage(this.note,-72,-118+sin(time*4)*3);
        }
        c.restore();
      }
    }
    near(c,t,cam,extra){
      const {stage,player}=this.g;
      if(this.reduced)t=0;
      c.save();
      if(stage===7){
        for(let j=0;j<3;j++){
          const x=wrap(633*j-cam*1.13,1899)-284;
          stamp(c,this.b.bed,x,733+39*sin(j),.83,.07*sin(t*2+j));
        }
      }
      for(let i=0;i<(extra?34:12);i++){
        const x=wrap(i*231.7-cam*(i%2?.65:1.15)-t*43,1360)-40;
        const y=wrap(i*193.4+17*cos(t*2+i)+t*(stage===7?-25:36),786)-37;
        if(abs(x+cam-player.x)<68&&abs(y-player.y+27)<72)continue;
        const h=2+2*sin(i*525);
        c.globalAlpha=.6+.24*sin(i+t);
        if(stage===8)line(c,i%3?'#ffb638':'#ff5621',h,x,y,x+8*sin(t+i),y+5);
        else dot(c,x,y,h*.72,stage===9?'#d6ffff':paper);
      }
      c.restore();
    }
  }
  globalThis.KazeWindWorld={scene,Realm,plum};
})();
