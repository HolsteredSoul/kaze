// The boat Ren brought in. A taut hauling line holds the first tall vent shut.
(() => {
  'use strict';
  const ink='#161628', gold='#ffc36a', ivory='#fff2c5', jade='#78ffdf';
  const {sin,cos,PI}=Math;

  function prepare(g,world) {
    if(g.stage!==5 || g.escort || world?.rescued!==true)return;
    const vents=g.level.vents;
    const i=vents.findIndex(v=>v.h>150);
    // This is a fresh course instance. Removing the jet prevents its sound,
    // equipment warning, artwork and collision together, even after a retry.
    if(i>=0)g.escort=vents.splice(i,1)[0];
  }

  // Compile only the static ink shapes, and only on a rescued playthrough.
  const shapes=new Map();
  function paint(c,d,fill,edge,width=1.5) {
    if(typeof d==='string'){
      if(!shapes.has(d))shapes.set(d,new Path2D(d));
      d=shapes.get(d);
    }
    if(fill){c.fillStyle=fill;c.fill(d)}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(d)}
  }
  function disc(c,x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
  }

  function pennant(c,t) {
    // The hoist stays bound to the spar. Wave phase travels toward the fork.
    c.save();c.translate(-65,-126);
    paint(c,'M-3 125V-4H3V125Z','#713630',ink,2);
    paint(c,'M-1 119V0L1 79Z',gold);
    paint(c,'M-8 126L-4 116H4L8 126Z',gold,ink);
    disc(c,0,121,2,ink);
    disc(c,0,-5,5,ink);disc(c,0,-6,3,gold);
    const ripple=x=>x*(.091*sin(.079*x-5*t)+.046*cos(.15*x-6*t));
    const flag=new Path2D();
    flag.moveTo(0,0);
    for(let x=6;x<=96;x+=6)flag.lineTo(x,ripple(x));
    flag.lineTo(68,17+ripple(68));
    for(let x=96;x>=0;x-=6)flag.lineTo(x,35+ripple(x));
    flag.closePath();
    const dye=c.createLinearGradient(0,0,96,0);
    for(let i=0;i<=8;i++)dye.addColorStop(i/8,cos(i*.95-5*t)>.3?'#168788':'#11425d');
    paint(c,flag,dye,ink,4);paint(c,flag,null,gold,1.5);
    paint(c,'M-5 0H6V5H-5Z M-5 29H6V34H-5Z',ivory,ink,1);
    c.translate(32,18+ripple(32));c.rotate(.17*cos(2.53-5*t));
    // A boat beneath a crescent sail, repeated on the valve cap.
    paint(c,'M-15 3Q-4 6 15 3L9 9H-8Z M-1 1V-13Q-6 -6 -12 0Z M1 1V-11L9 0Z',ivory);
    c.restore();
  }

  function winch(c) {
    const brass=c.createLinearGradient(0,-18,0,12);
    brass.addColorStop(0,ivory);brass.addColorStop(.25,gold);
    brass.addColorStop(.54,'#b46532');brass.addColorStop(1,'#4b2631');
    paint(c,'M-53 0L-47 -8H47L53 0V11H-53Z',brass,ink,3);
    paint(c,'M-47 -2H47V6H-47Z','#153943',ink,1);
    for(let i=-4;i<=4;i++) {
      const x=i*10;
      c.fillStyle=jade;c.fillRect(x-3,0,6,3);
      if(i%2===0)disc(c,x,8,1.55,ivory);
    }
    paint(c,'M-21 -4L-12 -18H15L22 -4Z',brass,ink,2);
    disc(c,0,-14,15,ink);disc(c,0,-14,12,gold);disc(c,0,-14,10,'#0b4659');
    paint(c,'M-7 -13Q0 -11 7 -13L4 -9H-4Z M0 -14V-21L-5 -14Z M2 -14V-20L6 -14Z',jade);
    paint(c,'M28 -5L39 -38H44L53 -3H45L41 -22L36 -5Z','#8e4532',ink,2);
    disc(c,41,-32,13,ink);disc(c,41,-32,11,'#c47c42');
    disc(c,41,-32,7,ink);disc(c,41,-32,4,ivory);
    for(let i=0;i<6;i++)disc(c,41+9*cos(i*PI/3),-32+9*sin(i*PI/3),1.2,gold);
    for(const [color,w] of [[ink,6],['#d08843',3.5],[ivory,1.2]])
      paint(c,'M10 -19L33 -41Q36 -44 41 -44H179Q194 -44 194 -27V-24',null,color,w);
  }

  function sailor(c,x,t,coat,trim,mate) {
    c.save();c.translate(x,0);
    c.fillStyle='#170f24bf';c.beginPath();c.ellipse(-6,1,39,3,0,0,2*PI);c.fill();
    // Feet on the girder, leaning against the strain at the waist.
    paint(c,'M2 -30L16 -21L23 -4L20 0H8V-4L11 -5L4 -14L-7 -19Z','#171931',ink,2);
    c.save();
    if(mate)c.scale(.78,1);
    paint(c,'M5 -22L-15 -19L-29 -4L-27 0H-41L-40 -5L-36 -6L-25 -27L-3 -32Z',coat,ink,2);
    paint(c,'M-34 -9L-25 -25L-6 -26L-21 -22Z M-41 -2H-27V0H-41Z',trim);
    paint(c,'M-34 -9L-29 -4 M-31 -13L-25 -9',null,ink,1.8);
    c.restore();
    paint(c,'M9 -2H22V0H9Z M8 -19L15 -20L19 -10Z',trim);
    paint(c,'M-35 -42L-6 -40L6 -49L1 -53L-12 -47L-34 -48Z','#27344e',ink);
    c.save();c.translate(0,-27);c.rotate(.045*sin(t*2.4));
    if(mate)c.transform(1,0,.14,1,0,0);
    c.translate(0,27);
    paint(c,'M-6 -27L0 -51L11 -57L20 -50L11 -30L19 -18L9 -14L-7 -19Z',coat,ink,2);
    paint(c,'M-4 -32L10 -56L14 -54L0 -31Z M12 -26L17 -20L10 -17Z',trim);
    paint(c,'M13 -54L19 -50L14 -37L10 -34L15 -48Z M4 -27L10 -25L14 -18L7 -19Z','#101226bc');
    paint(c,'M-7 -32Q1 -29 13 -34L13 -28L-6 -26Z','#b03b2b',ink,1);
    paint(c,'M-6 -31L11 -33L1 -30Z',gold);
    // Face and tied headcloth.
    paint(c,'M3 -66L18 -63L13 -52L9 -50L7 -54H3L2 -58L0 -59Z','#edb276',ink,1.5);
    paint(c,'M1 -65Q4 -75 16 -71Q26 -69 19 -55L13 -54L12 -63L9 -59L9 -64L2 -61Z M3 -62L8 -61L4 -60Z',ink);
    if(mate){
      disc(c,19,-71,5,ink);
      paint(c,'M15 -69Q19 -74 21 -73L20 -71Z M10 -70L4 -67L5 -69Z',gold);
    }else{
      paint(c,'M2 -57L8 -56L11 -59L9 -53L5 -50L3 -53Z',ink);
    }
    const tail=4*sin(5*t);
    c.beginPath();c.moveTo(16,-66);c.bezierCurveTo(25,-72,30,-59,43,-62+tail);
    c.quadraticCurveTo(32,-58+tail,17,-62);c.fillStyle=trim;c.fill();
    paint(c,'M1 -67L21 -66L20 -62L1 -64Z',trim,ink,1);
    c.restore();
    // The rope passes through the curled gloves. Keep their grip fixed.
    paint(c,'M10 -52Q18 -50 12 -42L-3 -36L-22 -41L-21 -48L-4 -46Z',coat,ink,2);
    paint(c,'M-17 -41L-10 -39L-13 -42L-4 -39L9 -43L-3 -36Z','#0e1927b8');
    paint(c,'M-20 -47L-4 -45L7 -50L-2 -43Z M-21 -48L-17 -47L-18 -40H-23Z',trim);
    paint(c,'M-29 -46L-25 -49L-20 -46L-21 -40L-27 -39Z M-33 -46L-31 -41L-37 -40L-39 -45L-36 -48Z','#c57e44',ink,1.5);
    paint(c,'M-28 -46L-25 -48L-22 -45Z M-38 -45L-36 -47L-33 -45Z',ivory);
    c.restore();
  }

  function draw(c,g,cam,reduced) {
    const v=g.escort;
    if(!v || v.x+250<cam || v.x-80>cam+1280)return;
    const t=reduced?0:g.time;
    c.save();c.translate(v.x,v.y);
    c.lineJoin='round';c.lineCap='round';
    pennant(c,t);
    winch(c);
    sailor(c,116,t,'#26475e','#8ae8d7',false);
    sailor(c,191,t+.87,'#313352','#ffe1a1',true);
    c.restore();
  }
  globalThis.KazeEscort={prepare,draw};
})();
