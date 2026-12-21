// Evidence on the road to the guardian. Positions are camera distances on
// the original courses. Neither a film nor a saved choice is needed to see it.
(() => {
  'use strict';
  const {sin,cos,PI,min,max}=Math;
  function ease(q) {
    q=max(0,min(1,q));
    return q*q*(3-2*q);
  }
  function texture(w,h,draw) {
    const a=document.createElement('canvas');
    a.width=w;a.height=h;
    const c=a.getContext('2d',{willReadFrequently:true});
    c.lineJoin=c.lineCap='round';
    draw(c);
    return a;
  }
  function paint(c,d,fill,stroke,width=1) {
    const p=typeof d==='string'?new Path2D(d):d;
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  // Ren's sail, as stamped on the letter and painted on the ribs of the lamp.
  const dye='#992b25',wood='#452236',trim='#ffd274';
  function stamp(c,x,y,s) {
    c.save();c.translate(x,y);c.scale(s,s);
    KazeAscentFilm.emblem(c);
    c.restore();
  }
  function lantern(c) {
    c.translate(55,130);
    paint(c,'M0 -138V-74M-23 -52L0 -78L23 -52M0 47V60',null,wood,4);
    paint(c,'M-4 -86L6 -78L-4 -70L-10 -76Z M-5 60H5L12 93L4 88L2 98L-3 83L-8 94Z',dye,wood,1.6);
    paint(c,'M-1 63L-1 84M-7 -77L3 -75',null,trim,2);
    const g=c.createLinearGradient(-45,0,45,0);
    ['#71222b','#dc5830','#ffa04b','#c33c24','#572134'].forEach((v,i)=>g.addColorStop(i/4,v));
    paint(c,'M-24 -47C-51 -41 -49 36 -24 44H24C49 36 51 -41 24 -47Z',g,wood,3);
    for(let i=-4;i<=4;i++) {
      const y=i*9,w=43-i*i*.45;
      c.beginPath();c.moveTo(-w,y);c.quadraticCurveTo(0,y+6,w,y);
      c.strokeStyle='#722127b0';c.lineWidth=2;c.stroke();
    }
    for(const y of [-56,41]) {
      c.fillStyle=wood;c.fillRect(-28,y,56,12);
      c.fillStyle=trim;c.fillRect(-26,y+3,52,2);
    }
    stamp(c,0,-2,.7);
  }
  function letter(c) {
    c.translate(61,52);
    paint(c,'M-54 -37L51 -37L51 19L40 15L40 31L22 23L16 29L-8 18L-21 36L-34 29L-40 33L-55 25Z','#efd0a0',wood,2.6);
    paint(c,'M-54 -37L-3 5L51 -37M-52 25L-23 -9M41 19L24 -12',null,'#754032',2);
    paint(c,'M-53 -35H49L-3 1Z','#ffedbe');
    paint(c,'M-44 -21L-36 -15M-44 -12L-30 -6M-44 -3L-40 0M28 -28L-1 -7',null,'#a07357',2);
    stamp(c,0,1,.29);
    paint(c,'M-11 -43L3 -36L-8 -29M-15 -39L6 -37',null,dye,4);
  }
  const cord=new Path2D('M-167 -15Q-79 67 0 53Q139 97 211 -14M141 45V104 M-107 23V82L-119 94M-107 67L-98 87');
  const thread=new Path2D('M-191 4C-146 18 -101 -11 -61 -4Q-18 5 0 0Q-26 14 -63 0C-120 -10 -138 25 -191 4M-102 13Q-63 1 -30 11Q-73 6 -102 13');
  const fleck=new Path2D('M-47 4Q-13 -2 -9 -21Q-10 -3 14 -3Q-9 2 -8 16Q-14 4 -47 4Z');
  let lamp,fold;
  // The letter's spark advances with the camera. Its long trail stays high
  // above the motes and points towards the painted palace roof.
  function citadel(c,cam,t,roof,gold) {
    lamp??=texture(110,234,lantern);
    fold??=texture(122,103,letter);
    for(const start of [0,4040,9100,11880]) {
      const d=cam-start,x=665-.79*d,side=start===4040||start===11880?-1:1;
      if(x<-225||x>1505)continue;
      c.save();c.translate(x,0);c.globalAlpha=.9;
      c.scale(side,1);
      paint(c,cord,null,wood,4);paint(c,cord,null,trim,1);
      c.scale(side,1);
      c.drawImage(lamp,-55,0);
      if(start===4040)c.drawImage(lamp,76,0,62,132);
      if(start===11880)c.drawImage(fold,63,70,85,72);
      c.translate(side*141,139);c.rotate(-.24*side);
      c.drawImage(fold,-61,-52);
      c.restore();
    }
    for(const start of [0,4040,9100,13800]) {
      const u=(cam-start)/1490;
      if(u<0||u>1)continue;
      const q=ease(u),x=640+(roof-640)*q,y=161-55*sin(PI*u)+6*sin(3*t)+9*q;
      c.save();c.translate(x,y);c.rotate(-.22*cos(PI*u));
      c.globalAlpha=ease(u*4)*ease((1-u)*4);
      c.drawImage(gold,-84,-69,138,138);
      paint(c,thread,'#fff7bc','#ffc858',1.1);
      paint(c,fleck,'#fffbc7','#f7ad1a',2.4);
      c.restore();
    }
  }
  const ink='#132340',snow='#b0d8e8',fire='#ff9f52';
  function roof(c) {
    c.translate(228,58);
    const light=c.createLinearGradient(0,68,0,219);
    light.addColorStop(0,'#642938');light.addColorStop(1,ink);
    c.fillStyle=light;c.fillRect(-145,73,290,190);
    for(let x=-130;x<130;x+=39) {
      c.fillStyle=fire;c.fillRect(x,95,25,55);
      c.fillStyle=ink;c.fillRect(x,108,25,4);c.fillRect(x+11,95,3,61);
    }
    paint(c,'M-221 42Q-170 72 -91 12L-99 -3Q0 10 99 -3L91 12Q170 72 221 42L170 85Q0 101 -170 85Z',ink,'#638fb6',3);
    paint(c,'M-218 43Q-156 64 -87 8Q-124 55 -183 63L0 71L180 62Q117 51 89 8Q154 64 218 43L171 75Q0 92 -171 75Z','#416787');
    paint(c,'M-221 42Q-162 67 -91 12M-99 -3Q0 10 99 -3M91 12Q162 67 221 42',null,snow,5);
    for(let i=-12;i<=12;i++) {
      const x=i*14,y=71-i*i*.07;
      c.beginPath();c.moveTo(i*7,12);c.quadraticCurveTo(i*9,52,x,y);
      c.strokeStyle='#385b7b';c.lineWidth=5;c.stroke();
      c.strokeStyle='#7199ab';c.lineWidth=1.6;c.stroke();
      c.beginPath();c.arc(x,y,4,0,2*PI);c.fillStyle='#a36b4e';c.fill();
      c.strokeStyle=ink;c.lineWidth=2;c.stroke();
    }
    paint(c,'M-167 86Q0 103 167 86M-143 164H142',null,'#e48d53',3);
    const fog=c.createLinearGradient(0,123,0,235);
    fog.addColorStop(0,'#83c2df00');fog.addColorStop(1,'#83c2df');
    c.globalCompositeOperation='destination-out';c.fillStyle=fog;c.fillRect(-160,123,320,151);
  }
  function family(c) {
    // Carry the family from the summit film onto the roofs. The child
    // points up the pass while the foremost adult shields their eyes.
    c.translate(99,-386);
    KazeAscentFilm.resident(c,8.9,-46,.55,'#188783',.69,false);
    KazeAscentFilm.resident(c,8.9,0,.39,'#e85029',.31,true);
    KazeAscentFilm.resident(c,8.9,47,.61,'#365b86',-.97,false);
  }
  let house,people,smoke;
  function plume(c,x,y,t,span) {
    c.save();
    for(let i=0;i<6;i++) {
      const u=(i+t*.81)%6/6,r=(105+162*u)*span;
      c.globalAlpha=.79*sin(PI*u);
      c.drawImage(smoke,x+span*(27*sin(u*11+t*.91)-u*121)-r,y-230*u*span-r*.34,2*r,r*.68);
    }
    c.restore();
  }
  // Slip roofs into the deep crossings, well beneath both lines of travel.
  // Their slight parallax keeps them behind the edges of the playable cliffs.
  function village(c,cam,t,red) {
    for(const x of [2725,6195,10265,17980]) {
      const a=(x-cam-640)*.84+640;
      if(a<-560||a>1840)continue;
      house??=texture(456,325,roof);
      people??=texture(196,105,family);
      const far=x===10265||x===2725;
      c.save();c.translate(a,far?573:537);
      const s=far?.74:1;
      c.scale(x===17980?-s:s,s);
      c.drawImage(red,-360,-128,460,348);
      plume(c,-99,75,t,1.1);
      c.globalAlpha=.9;
      c.drawImage(house,-228,-58);
      if(x===10265)c.drawImage(people,0,0,126,105,-57,-102,126,105);
      else if(x!==2725)c.drawImage(people,-98,-102);
      plume(c,187,126,t+2,.67);
      c.restore();
    }
  }

  // Bake a full run of forged links. The ends stay fixed in the cloud while
  // the three lengths rotate with the guardian's straining collar.
  let chain,guardian;
  function iron(c) {
    for(let x=0;x<492;x+=28) {
      c.beginPath();c.roundRect(x,5,20,10,5);
      c.strokeStyle=ink;c.lineWidth=5;c.stroke();
      c.strokeStyle='#d5c4a0';c.lineWidth=1.5;c.stroke();
      c.fillStyle=ink;c.fillRect(x+14,7,21,6);
      c.fillStyle='#d0a867';c.fillRect(x+15,8,18,1.5);
    }
    const fade=c.createLinearGradient(275,0,490,0);
    fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
    c.globalCompositeOperation='destination-out';c.fillStyle=fade;c.fillRect(272,0,229,20);
  }
  function tether(c,x,y,dx,dy) {
    c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
    c.drawImage(chain,0,-9,Math.hypot(dx,dy),18);
    c.restore();
  }
  function summit(c,cam,t,moon,art,red) {
    smoke??=texture(390,130,b=>{
      b.drawImage(art.cloud,0,0,390,130);
      const g=b.createLinearGradient(0,0,0,130);
      g.addColorStop(0,'#1d2245aa');g.addColorStop(.50,'#211c38f5');g.addColorStop(1,'#8e3e33cc');
      b.globalCompositeOperation='source-atop';b.fillStyle=g;b.fillRect(0,0,390,130);
    });
    if(cam>3600) {
      chain??=texture(500,20,iron);
      guardian??=texture(532,223,b=>{
        // Use the flight rig's spine with the bound head. Paint it once,
        // then turn the profile against the fixed ends of the chains.
        new KazeDragon({guardian:art.dragon}).fly(b,199,110,.27,0,1.2);
        b.globalCompositeOperation='source-atop';b.fillStyle='#101d426d';b.fillRect(0,0,532,223);
        const fade=b.createLinearGradient(249,0,526,0);
        fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
        b.globalCompositeOperation='destination-out';b.fillStyle=fade;b.fillRect(249,0,285,223);
      });
      // Pull back at the two high seal crossings. Keep the last claw and
      // cable above the crystal line as the double dash approaches.
      const high=ease((cam-6530)/650)-ease((cam-9980)/640)
        +ease((cam-12100)/650)-ease((cam-14350)/650);
      const near=ease((cam-11200)/3050),pull=((1-sin(2.46*t))/2)**3;
      const x=114-27*pull,y=4-20*pull+4*sin(2*t);
      const scale=.78+.17*near-.14*high;
      c.save();c.translate(moon,172-26*ease((cam-16350)/550));
      c.globalAlpha=ease((cam-3600)/1350)*(.63+.3*near)*(1-.71*high);
      c.scale(scale,scale);
      tether(c,x,y,-330-x,-225-y);
      tether(c,x,y,511-x,-270-y);
      c.save();c.translate(x,y);c.rotate(.03+.145*pull);
      c.drawImage(guardian,-223,-110);
      c.drawImage(red,-155,-45,72,60);
      c.restore();
      tether(c,x,y,559-x,39-y);
      const frame=Math.floor(t*12)%24;
      c.drawImage(art.ward,frame%6*256,Math.floor(frame/6)*256,256,256,x-37,y-37,74,74);
      c.globalAlpha*=.55-.28*near;
      c.drawImage(smoke,-210+31*sin(t),-63+25*sin(2*t),492,164);
      c.restore();
    }
    village(c,cam,t,red);
  }
  globalThis.KazeTraces={citadel,summit};
})();
