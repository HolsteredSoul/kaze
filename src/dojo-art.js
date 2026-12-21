// Wind Dojo. All motion, including the attack cues, follows the bout clock.
(() => {
  'use strict';
  const { PI, sin, cos, abs, min, max } = Math, TAU = PI*2, floor = 500;
  const ink = '#171424', gold = '#ffcb63', silk = '#fff7d0';
  const clamp = t => min(1, max(0, t));
  const mix = (a,b,t) => a+(b-a)*t;
  const ease = t => (t=clamp(t))*t*(3-2*t);
  const paths = new Map();
  function shape(c,color,d,edge,w=2) {
    if(!paths.has(d)) paths.set(d,new Path2D(d));
    const p=paths.get(d);
    if(color){c.fillStyle=color;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p)}
  }
  function line(c,color,w,x,y,u,v) {
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function dot(c,color,x,y,r,h=r) {
    c.beginPath();c.ellipse(x,y,r,h,0,0,TAU);c.fillStyle=color;c.fill();
  }
  function rect(c,color,x,y,w,h) {
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function wash(c,y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function glow(c,x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    rect(c,g,x-r,y-r,2*r,2*r);
  }
  const flash='M0 -16Q1 -2 13 0Q2 1 0 16Q-1 2 -13 0Q-2 -1 0 -16';
  const leaf='M-1 5L-7 6L-5 4L-11 0L-5 0L-8 -7L-2 -4L0 -13L2 -4L8 -7L5 0L11 0L5 4L7 6L1 5L0 12Z';
  const palettes=[
    {sky:'day',paper:'#fff4d9',wood:'#965134',deep:'#391c22',light:'#ffc776',flag:'#106968',trim:'#59f1d1'},
    {sky:'dusk',paper:'#ffdbb0',wood:'#8e3932',deep:'#35101f',light:'#ffaa5a',flag:'#ac1f1e',trim:'#ffab35'},
    {sky:'moon',paper:'#99edff',wood:'#415371',deep:'#131b3c',light:'#66cfff',flag:'#543677',trim:'#ef99ff'}
  ];

  // The ring is foreshortened on a plane through the soles of both fighters.
  function ring(c,color) {
    c.save();c.translate(640,512);c.scale(1,.157);
    for(const [r,w] of [[425,13],[398,4],[235,5],[220,12]]) {
      c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle=color;c.lineWidth=w;c.stroke();
    }
    for(let i=0;i<12;i++){
      c.rotate(PI/6);
      shape(c,color,'M262 0L313 -14L370 0L313 14Z M301 0L313 6L326 0L313 -6Z');
      if(i%4===0)shape(c,color,'M0 0C-60 -106 158 -95 96 -178C197 -121 125 72 0 0Q102 18 103 -80Q92 -39 42 -35Q12 -27 0 0');
    }
    c.restore();
  }
  function lamp(c,x,y,s,kind,anchor=0) {
    c.save();c.translate(x,y);c.scale(s,s);
    const cold=kind===2;
    line(c,ink,3,0,(anchor-y)/s,0,0);
    glow(c,0,0,96,cold?'#57d4ffb8':'#ff8c22ad');
    line(c,ink,3,0,35,0,73);
    shape(c,cold?'#6bb8f9':'#dd3d18','M0 52L-6 83L2 81L2 73L4 83L8 82Z',ink,1);
    rect(c,ink,-15,-39,30,78);
    rect(c,gold,-14,35,28,2);
    const grad=c.createLinearGradient(-28,0,28,0);
    for(const [t,v] of [[0,cold?'#194786':'#a2161a'],[.23,cold?'#41cbff':'#ff742a'],[.56,silk],[1,cold?'#224881':'#d32016']]) grad.addColorStop(t,v);
    shape(c,grad,'M-14 -34C-34 -26 -36 22 -14 34H14C36 22 34 -26 14 -34Z',ink,2);
    for(let j=-6;j<=6;j++){
      const w=28-j*j*.21;
      line(c,'#30132948',1.6,-w,j*5,w,j*5);
    }
    shape(c,'#60132da8','M0 -18L12 0L0 18L-12 0Z M0 -13L-7 0L0 13L7 0Z');
    shape(c,silk,flash);
    c.restore();
  }
  function rail(c,p,kind) {
    for(let x=0;x<320;x+=33) {
      const y=356+x*.196;
      rect(c,p.deep,x,y,7,495-y);
      rect(c,p.wood,x,y,4,495-y);
    }
    for(let j=0;j<2;j++){
      const y=356+j*47;
      line(c,p.deep,16,0,y,349,y+69);
      line(c,'#aa321d',8,0,y-4,349,y+65);
      line(c,kind===2?'#deffff':p.light,kind===2?6:2,0,y-9,349,y+60);
    }
    for(const x of [318,209,43]) {
      const y=313+x*.215;
      rect(c,p.deep,x-9,y,18,490-y);
      rect(c,p.wood,x-7,y,9,490-y);
      rect(c,p.light,x-7,y,2,490-y);
      dot(c,p.deep,x,y-8,14);
      dot(c,p.light,x-3,y-12,9,7);
      rect(c,p.light,x-10,y+2,20,4);
    }
    // Lacquered pillars and a split pennant frame each open side of the hall.
    rect(c,ink,12,0,65,510);
    rect(c,p.wood,23,0,38,504);
    rect(c,'#230e245d',27,0,13,501);
    rect(c,p.light,60,0,3,496);
    for(const y of [124,326,448]){
      rect(c,ink,6,y,77,23);
      rect(c,'#a9692b',6,y,77,5);
      rect(c,p.light,6,y,77,2);
      for(let x=15;x<80;x+=19) dot(c,gold,x,y+13,2.8);
    }
    c.save();c.translate(86,107);
    shape(c,p.flag,'M0 0H65V161L32 141L0 161Z',ink);
    shape(c,null,pennant,p.light,2);
    shape(c,'#2315355f','M3 0H24L9 128ZM60 0L58 152L34 137Z');
    c.translate(32,82);c.rotate(-.5);
    shape(c,silk,'M-24 5Q3 -11 22 0Q-2 -4 -24 5M-18 10Q-4 1 18 5Q-3 7 -18 10M-20 -2Q-9 -3 -4 -9Q3 -22 12 -8Q3 -17 -3 -4Z');
    c.restore();
    lamp(c,187,201,.68,kind);lamp(c,43,233,1,kind);
  }
  const pennant='M4 0V154L32 136L60 154V0 M30 45L52 83L30 118L9 83Z';

  function scenery(c,art,kind) {
    const p=palettes[kind], night=kind===2;
    const sky=art[p.sky];
    c.drawImage(sky,[-343,-213,-403][kind],-8,1800,1800*sky.height/sky.width);
    // A bright bank of mist separates the sparring silhouettes from the valley.
    rect(c,wash(c,238,223,p.paper+'00',p.paper+'5a',p.paper+'c8'),0,238,1280,223);
    c.save();
    if(kind===1){c.translate(1280,0);c.scale(-1,1)}
    if(!night)c.drawImage(art.tree,-227,56,710,362);
    c.restore();
    for(let side=0;side<2;side++){
      c.save();
      if(side){c.translate(1280,0);c.scale(-1,1)}
      rail(c,p,kind);
      c.restore();
    }
    if(kind===1){
      shape(c,null,'M0 164Q154 58 324 158Q640 -90 956 158Q1126 58 1280 164',ink,3);
      for(const [x,y] of [[249,124],[324,158],[390,110]]) {
        lamp(c,x,y+23,.4,kind,y);lamp(c,1280-x,y+23,.4,kind,y);
      }
    }
    // Timber boards, tapered joins and the low sun reflected along the grain.
    let seed=412;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    rect(c,p.deep,0,443,1280,277);
    for(const y of [447,463,484,511,548,597,661]){
      const h=(y-401)*.34;
      rect(c,wash(c,y,h,p.wood,p.deep),0,y,1280,h);
      rect(c,p.light+'b8',0,y,1280,1.7);
      for(let i=0;i<230;i++){
        const x=1400*random()-130, v=y+h*random();
        rect(c,i%3?p.light+'24':'#17071e47',x,v,12+random()*147,random()*2);
      }
      for(let x=random()*320;x<1300;x+=376){
        line(c,p.deep,2.5,x,y,x+(x-640)*.13,y+h);
        dot(c,'#1a0d21',x+10,y+4,3,1.6);
      }
    }
    const gleam=c.createRadialGradient(640,417,24,640,417,572);
    gleam.addColorStop(0,p.light+'8e');gleam.addColorStop(1,p.light+'00');
    rect(c,gleam,0,444,1280,276);
    ring(c,p.light+'84');
    for(let i=0;i<86;i++){
      c.save();c.translate(1280*random(),457+246*random());
      c.scale(.36+random()*.74,.13+random()*.28);c.rotate(random()*TAU);
      shape(c,night?'#a9ecffbd':i%2?'#fb4714cd':'#ffac26ce',leaf);
      c.restore();
    }
    rect(c,wash(c,0,172,'#0f0a1cd9','#190e2400'),0,0,1280,172);
    rect(c,wash(c,539,181,'#140c2300','#0a0918f6'),0,539,1280,181);
  }

  function watchers(c,t,kind,cheer) {
    c.save();
    c.beginPath();c.rect(0,288,1280,155);c.clip();
    for(let i=0;i<8;i++){
      const j=i%4,side=i<4?1:-1,bob=sin(t*2.7+i*7.3);
      c.save();c.translate((side===1?0:1280)+side*(101+j*46),374+j*11+bob*2-cheer*6);
      c.scale(side*(1-j*.065),1-j*.065);
      shape(c,['#4d3446','#236261','#673338','#172645'][j],'M-26 88L-21 21Q-20 0 0 0Q20 0 24 21L26 88Z',ink);
      shape(c,'#efab62','M-8 4L9 25L5 28ZM16 7L-3 30L-1 21ZM-19 33L20 32L20 38L-19 35Z');
      shape(c,'#160f2777','M-19 15L-13 27L-11 11L-3 31L-16 45L-20 57ZM23 25L17 31L14 24L7 32L18 45Z');
      c.rotate(.06*bob+.17*cheer);
      dot(c,ink,0,-8,16);
      shape(c,j%2?'#e9ce93':'#fff3d3','M-6 -13L-9 -30L2 -23L11 -25L15 -16L20 -10L12 1L0 0Z',ink);
      shape(c,'#8c2122','M-4 -19L12 -11L6 -10ZM-1 -11L11 -7L6 -5Z');
      dot(c,ink,7,-12,3,1.5);
      if(!(i%3)){
        c.rotate(.07*bob);
        shape(c,kind===2?'#90b0c3':'#c58a4c','M-24 -17L-2 -32L25 -19Q0 -14 -24 -17Z',ink);
      }
      c.restore();
    }
    for(let j=0;j<2;j++){
      c.save();
      if(j){c.translate(1280,0);c.scale(-1,1)}
      line(c,ink,16,77,404,300,455);
      line(c,'#af381e',9,77,400,300,451);
      line(c,palettes[kind].light,3,77,396,300,447);
      c.restore();
    }
    c.restore();
  }
  function drift(c,t,kind) {
    for(let i=0;i<43;i++){
      const z=i%4,x=((i*771+t*(26+z*13))%1450)-85,y=((i*139+t*(kind===1?-31:28)+7200)%690+690)%690+16*sin(t*1.5+i);
      c.save();c.translate(x,y);c.rotate(t*1.9+i);
      if(!kind){
        c.scale(.23+z*.23,.59*sin(i*47+t*3.3));
        shape(c,i%2?'#fa5e21be':'#c429125f',leaf);
      }else{
        c.scale(.12+z*.08,.24+z*.12);
        shape(c,kind===1?'#fff597d9':'#e3ffffeb',flash);
      }
      c.restore();
    }
  }
  // Each mask faces right in its own frame. The eye sits at (13,-3).
  function mask(c,k,t) {
    if(!k){
      shape(c,'#0c3947','M-7 -15Q-42 -12 -63 -47Q-54 -17 -34 -9L-52 -13Q-38 -3 -15 2L-46 4Q-22 14 -7 7Z',ink);
      shape(c,'#f6f5df','M-11 -13Q-43 -16 -57 -40Q-44 -13 -11 -10M-8 -9Q-38 -13 -48 -19Q-37 -8 -8 -6');
      shape(c,'#eefdf2','M-25 -1Q-12 -33 12 -21L26 -4L39 2L18 13L5 29L-5 17L-2 24L-19 13Z',ink,3);
      shape(c,'#83bcc1','M-22 -3L5 2L-16 4L0 11L-9 9L5 25L6 16L16 11L7 11L22 6L-2 -1L-8 -8L-20 -6Z');
      shape(c,'#ef4224','M-18 -11Q-5 -36 13 -21L24 -7Q6 -16 -6 -13L0 -17Z',ink);
      shape(c,gold,'M-6 -20Q5 -26 13 -19L19 -12L9 -19L-6 -18Z');
      shape(c,'#306475','M-12 -8Q-4 -10 1 -8L16 0Q4 1 -12 -8');
      shape(c,'#ffcc60','M15 2L27 -4L63 11L21 10L3 15Z',ink,2.6);
      shape(c,'#aa591e','M10 13L26 5L57 10L25 9Z');
      shape(c,silk,'M20 2L27 -2L49 6L26 1Z');
      shape(c,ink,'M-6 -12Q4 -13 22 -2Q8 4 -6 -12');
      dot(c,'#42ffee',12,-4,3,2.2);
    }else if(k===1){
      shape(c,gold,'M6 -17Q28 -29 27 -55Q38 -37 29 -12Z',ink,3);
      shape(c,'#151525','M-32 1L-52 -17L-24 -12Q-5 -38 25 -19L31 -2L40 11L35 27L15 35L7 28L-5 35L-4 27L-27 19Z',ink,3);
      shape(c,'#752b2b','M-26 -4L-14 -19L23 -17L24 -5L14 -8L7 5L-15 10ZM-20 13L4 10L10 24L0 21L-2 27Z');
      shape(c,'#ba572c','M-36 -12L-16 -26L24 -22L32 -11L12 -14L1 -9L-9 -16L-18 -10Z',ink);
      shape(c,gold,'M-21 -20L-36 -29L-8 -25L4 -17L12 -30L28 -21L13 -23L5 -12L-10 -21Z');
      shape(c,'#ec972b','M-18 -4Q-55 -14 -53 -53Q-38 -25 -9 -27Q3 -11 -18 -4Z',ink,3);
      shape(c,silk,'M-51 -48Q-40 -26 -10 -26L-9 -20Q-39 -18 -51 -48');
      shape(c,'#934323','M-42 -24Q-30 -13 -12 -13L-18 -5Z');
      shape(c,'#c15329','M6 9L29 2L40 12L34 23L12 21Z',ink);
      shape(c,'#ffd370','M11 11L27 6L36 11L28 10ZM-4 9L-16 14L4 15L15 31L5 15Z');
      dot(c,ink,28,14,5,3);
      shape(c,'#ffb333','M-2 -7L24 -1Q10 4 -2 -7');
      dot(c,silk,14,-2,3,2);
      c.save();c.translate(29,21);c.rotate(.09*sin(t*4));
      shape(c,null,'M-4 -5C-16 10 15 12 6 -4',ink,7);
      shape(c,null,'M-4 -5C-16 10 15 12 6 -4',gold,4);c.restore();
    }else{
      shape(c,'#54defb','M7 -14L21 -47L25 -8Z',ink,3);
      shape(c,'#3d2458','M-15 2L-46 -21L-22 -18L-36 -45L-1 -22L16 -18L25 -2L41 3L26 17L10 24L-9 12L-18 21L-19 11L-34 6Z',ink,3);
      shape(c,'#ea87ff','M-30 -37L-1 -17L-18 -9Z M-33 -15L-12 -13L-20 -9Z');
      shape(c,'#a1e5ff','M-15 -7Q-14 3 8 4L16 -4L16 -13L23 -4L25 0L40 4L27 15L12 10L14 19L-9 7L-26 7Z');
      shape(c,'#f2ffff','M1 5Q17 6 21 -6L25 1L36 3L25 4L18 1L19 5ZM-15 -9L-24 -25L-16 -18L-19 -25L-11 -16Z');
      shape(c,ink,'M-8 -16L20 -2Q8 4 -8 -16M5 6L27 7L37 4Q28 13 20 10Z M35 3L43 3L39 8Z');
      shape(c,'#bc37c1','M-9 -3L7 2L-17 1L0 3L12 7L-13 4Z M15 3L25 -1L21 5Z');
      shape(c,gold,'M-4 -18L6 -25L14 -10L6 -16L1 -13L5 -20Z M-15 -6L-24 -12L-23 -4Z');
      dot(c,'#fffccb',12,-4,3.7,2);
    }
    // Brass ear plate and a small swinging red cord.
    c.save();c.translate(-17,3);c.rotate(.1+.15*sin(t*5));
    line(c,gold,2,0,0,-3,24);
    shape(c,'#eb3e28','M-4 17L-10 36L-4 34L-2 29L0 34L1 20Z',ink,1.2);
    dot(c,ink,0,0,7);dot(c,gold,0,0,5);dot(c,ink,0,0,2);
    dot(c,gold,-3,20,3);c.restore();
  }

  // Shoulders, elbows, wrists, knees and ankles are joined in floor space.
  function limb(c,a,b,width,color,trim) {
    const [x,y]=a,dx=b[0]-x,dy=b[1]-y;
    c.save();c.translate(x,y);c.rotate(Math.atan2(-dx,dy));c.scale(width,Math.hypot(dx,dy)/36);
    shape(c,color,'M-10 -3Q1 -10 10 -3L15 28L9 39L-11 39L-14 25L-11 27Z',ink,2.8);
    shape(c,'#0d102782','M-9 -2L-5 22L2 9L-1 26L9 17L4 36L-9 38L-13 27L-8 29Z');
    shape(c,trim,'M-12 28Q-2 25 14 26L12 30Q-3 28 -11 31ZM-10 34L11 31L9 33L-9 36Z');
    shape(c,'#fff6cb80','M-5 -3L9 -2L11 20L4 2Z');
    c.restore();
  }
  function leg(c,k,side,hip,phase,walk,pressure) {
    const p=palettes[k],heavy=k===1,footX=side*(heavy?51:39)+side*walk*sin(phase)*28+pressure*18;
    const footY=-8-walk*max(0,side*cos(phase))*19;
    const knee=[mix(hip[0],footX,.63)+15, hip[1]*.52+footY*.55];
    c.save();c.translate(footX,footY);
    shape(c,ink,'M-10 -6L8 -6L13 1L23 3L24 8H-10Z');
    shape(c,gold,'M-9 5L23 5L22 7L-9 7Z M8 -4L14 1L8 1Z');c.restore();
    limb(c,knee,[footX,footY],heavy?.93:.64,'#393147',p.light);
    limb(c,hip,knee,heavy?1.65:1.26,side===1?p.flag:'#2f293c',p.trim);
  }
  function weapon(c,k) {
    // Feather spear, studded club and hooked thunder blade.
    const back=k===0?-63:-32;
    rect(c,ink,back,-5,back*-1+62,10);rect(c,'#964124',back,-3,55-back,5);
    rect(c,gold,back,-4,5,8);
    for(let x=-23;x<23;x+=7)line(c,gold,2,x,-4,x+4,4);
    if(!k){
      shape(c,'#baece7','M33 -5Q72 -4 109 -35Q99 5 32 8Z',ink,3);
      shape(c,'#25787e','M34 2Q84 -9 102 -27Q80 4 34 5Z');
      shape(c,silk,'M40 -4Q85 -11 109 -35Q89 -10 40 0Z');
      shape(c,gold,'M23 -12L31 -6L57 -9L44 -3L31 -1L29 10L23 16Z',ink,1.8);
    }else if(k===1){
      shape(c,'#402c3b','M20 -13L85 -23L97 -13L97 13L85 23L20 13Z',ink,3);
      shape(c,'#a24b33','M22 -12L85 -21L95 -12L22 -5Z');
      shape(c,'#241727','M22 6L95 12L85 21L22 13Z');
      for(const x of [39,57,75]){
        const l=x*.16+9;
        for(const side of [-1,1]){
          line(c,ink,8,x,side*l,x+3,side*(l+4));
          dot(c,gold,x+4,side*(l+4),2.7);
        }
        dot(c,ink,x,0,6);dot(c,gold,x,0,4);dot(c,silk,x-1,-1,2);
      }
      line(c,gold,6,23,-16,23,16);line(c,gold,6,87,-22,87,22);
    }else{
      shape(c,'#c395ed','M15 -6L62 -16L44 -6Q79 -13 112 -42Q96 -11 57 8L66 0L20 7Z',ink,3);
      shape(c,'#fbffff','M19 5L72 -4L62 3Q98 -17 112 -42Q99 -22 79 -14L82 -12L23 -1Z');
      shape(c,'#6639ac','M26 -5L48 -10L39 -5L96 -23L58 -9L32 2Z');
      shape(c,gold,'M13 14L18 -2L14 -22L23 -9L39 -8L22 2Z',ink);
    }
  }
  function cloak(c,k,t,lean) {
    const p=palettes[k];
    c.save();c.rotate(lean*.4);
    if(k===2){
      // Three tails lift at different phases of the same gust.
      for(let j=0;j<3;j++){
        c.save();c.translate(-7,9);c.rotate(-.14+.44*j+.11*sin(t*3+j));
        shape(c,j===1?'#452766':'#653887','M0 0C-59 32 -81 -15 -103 -5L-90 0Q-110 3 -130 -7Q-110 30 -75 36L-84 40Q-20 48 0 0Z',ink,3);
        shape(c,'#b6ebf2','M-80 7L-99 10L-94 7L-124 -2Q-109 19 -79 30L-91 20L-58 30L-85 11Z');
        shape(c,p.trim,'M-67 11Q-31 20 -10 10Q-40 28 -67 11');
        c.restore();
      }
    }
    c.rotate(.05*sin(t*4));
    shape(c,p.flag,'M-9 -45Q-59 -18 -70 28L-51 22L-55 33Q-16 27 17 8L14 -36Z',ink,3);
    shape(c,'#100c2782','M-7 -37Q-41 -18 -66 24L-44 15L-49 28L-27 11L-34 13Z');
    shape(c,gold,'M-11 -4L-49 23L-28 12L-55 32L-26 19Z');
    if(!k){
      for(let j=0;j<3;j++){
        c.save();c.translate(-5,-36);c.rotate(-.46+.34*j+.09*sin(t*3+j));
        shape(c,j===1?'#fffddf':'#80dacc','M0 -1Q-57 5 -95 -25Q-80 4 -45 6L-57 12Q-24 18 0 -1',ink,2.6);
        shape(c,'#287482','M-83 -15Q-60 1 -18 2Q-57 5 -83 -15');
        c.restore();
      }
    }
    c.restore();
  }
  function robe(c,k) {
    const p=palettes[k];
    if(k===1)c.scale(1.32,1);
    shape(c,p.flag,'M-22 -44L-7 -53L24 -44L29 -22L14 -8L36 21L0 13L-33 24L-23 -5L-30 -27Z',ink,3);
    shape(c,'#2017328f','M-16 -49L15 -28L1 -24L-21 -37L-16 -22L12 -12L-27 18L-21 -8L-26 -26Z');
    shape(c,p.trim,'M8 -47L22 -44L-9 -8L-18 -10Z M-30 17L2 4L-14 12L-1 10L-29 21Z M7 5L27 13L24 10L32 17Z');
    shape(c,k===1?'#322030':'#222038','M-29 -18L24 -16L18 4L-25 1Z',ink);
    shape(c,gold,'M-27 -14L22 -9L-25 -10Z M-24 -6L20 -8L17 0Z');
    shape(c,'#b92c17','M-19 -51Q2 -57 19 -48L22 -39L4 -41L-25 -34Z',ink);
    shape(c,gold,'M-19 -49L-6 -50L20 -44L0 -46L-21 -42Z');
    if(k===1){
      for(let j=0;j<3;j++){
        c.translate(0,8);
        shape(c,'#592931','M-30 -47L-2 -44L-5 -32L-35 -35Z',ink);
        shape(c,gold,'M-32 -42L-8 -37L-33 -39ZM-23 -45L-20 -43L-24 -42Z');
      }
    }
  }
  function cue(c,x,y,twin) {
    c.save();c.translate(x,y);
    glow(c,0,0,80,'#ffb51d');
    if(twin){
      for(const r of [15,27]){
        c.beginPath();c.arc(0,0,r,0,TAU);
        c.strokeStyle='#623215';c.lineWidth=9;c.stroke();
        c.strokeStyle='#ffd332';c.lineWidth=5;c.stroke();
        c.strokeStyle='#fff9c0';c.lineWidth=2;c.stroke();
      }
    }else{
      shape(c,'#fff8a7','M0 -37L31 0L0 37L-31 0Z','#441728',4);
      shape(c,'#f99709','M0 -32L26 0L0 32L-26 0Z');
      shape(c,'#713013','M0 -23L16 0L0 23L-16 0Z');
    }
    shape(c,'#fff9dd',flash);
    c.restore();
  }
  function rival(c,r,k,time,t,gap=504) {
    const p=palettes[k],s=r.state,ox=k===1;
    const progress=r.duration?1-r.left/r.duration:0;
    const strike=s==='strike',recover=s==='recover';
    const drive=s==='windup'?.32*ease(1-r.left/.08):0;
    const power=strike?1:recover?1-ease(progress):drive;
    const charge=s==='windup'?ease(progress*1.7)-drive:0;
    const low=r.move==='sweep',attack=charge+power;
    const recoil=1-ease((time-r.hit)/.26),block=1-ease((time-r.block)/.2);
    const stun=s==='stun'?sin(PI*progress):0, down=s==='down'?ease(progress*1.7):0;
    const walk=s==='step'||s==='wait'&&r.vx?1:0;
    const phase=r.x*.037*r.face,breath=sin(3.9*t);
    const lean=.13+.17*walk-.39*charge+.53*power+.3*stun-.5*recoil+.58*down;
    const hip=[-7*charge+power*13-recoil*9,
      -63+breath*2+walk*(3+3*sin(phase*2))+attack*(low?23:8)+stun*12+31*down];
    const neck=[hip[0]+46*sin(lean),hip[1]-46*cos(lean)];
    const wrist=[39+18*charge+38*power-14*stun,
      -72+breath*2+attack*(low?47:0)-charge*(low?26:57)+power*4+32*down+23*stun-17*block];
    const close=clamp((178-gap)/46)*(1-attack);
    const angle=-.46-(r.open?.02:.28)+breath*.04-charge*(low?.55:1.18)+power*(low?.73:.63)+.84*down+.72*stun-.6*block-.18*close;
    c.save();c.translate(r.x,r.y);c.scale(r.face,1);
    c.save();c.translate(...hip);cloak(c,k,t,lean);c.restore();
    leg(c,k,1,hip,phase,walk,power);leg(c,k,-1,hip,phase,walk,power);
    const far=[neck[0]+24,neck[1]+25];
    limb(c,neck,far,.91,p.flag,p.light);
    limb(c,far,[wrist[0]-14*cos(angle),wrist[1]-14*sin(angle)],.7,p.deep,p.light);
    c.save();c.translate(...hip);c.rotate(lean);robe(c,k);c.restore();
    c.save();c.translate(neck[0]+5,neck[1]-16);
    c.rotate(.21*lean+.31*(stun+down)-.27*recoil+.025*breath);
    mask(c,k,t);c.restore();
    c.save();c.translate(...wrist);c.rotate(angle);
    // Shorten the drawn profile as a partner turns the weapon inward in close quarters.
    c.scale(1-.32*close+(low?power*.54:0),1-.13*close);
    weapon(c,k);c.restore();
    const shoulder=[neck[0]-12,neck[1]+11];
    const elbow=[(wrist[0]+shoulder[0])*.5-10*charge,(wrist[1]+shoulder[1])*.5+16-13*power];
    limb(c,shoulder,elbow,ox?1.53:1.04,p.flag,gold);
    limb(c,elbow,wrist,ox?.99:.66,'#30293c',p.trim);
    dot(c,ink,...wrist,10);dot(c,p.light,wrist[0]+1,wrist[1]-3,7,2);
    if(charge>0){
      const x=wrist[0]+cos(angle)*72,y=wrist[1]+sin(angle)*72;
      glow(c,x,y,24+19*charge,'#ff4a18dd');
      c.save();c.translate(x,y);shape(c,'#fff5bb',flash);c.restore();
      if(r.parry)cue(c,x,y,false);
    }
    c.restore();
  }
  function hero(c,d,t,land) {
    const p=d.player,age=d.time-p.cut,guard=p.blade==='guard',split=p.blade==='split';
    const hurt=1-ease((d.time-p.hit)/.26);
    let slash=null;
    if(p.guard)slash=.34;
    else if(guard && age<.39)slash=.34+.66*ease((age-.2)/.19);
    else if(d.first>0)slash=.48+.15*ease(age/.2);
    else if(age<(split?.37:.25))slash=.45+.55*ease(age/(split?.37:.25));
    c.save();c.translate(p.x,p.y);c.scale(p.face,1);
    if(p.dashing){
      shape(c,'#51e7ffb0','M42 -30Q-42 -130 -259 -46L-134 -58L-215 -22L-91 -39L-176 -5Q-31 -10 42 -30Z');
      shape(c,'#e6ffff','M24 -28Q-14 -100 -237 -49Q-51 -72 24 -28M24 -28Q-46 -16 -177 -9Q-56 -14 19 -21');
    }
    if(d.focus===2)glow(c,1,-77,112,'#ffc835ce');
    if(p.invuln>0 && !hurt)c.globalAlpha=.77;
    c.save();c.rotate(-.21*hurt);c.scale(2.17,2.17*(1-.16*hurt-.06*!!p.guard));
    KazeHero.draw(c,{time:t,grounded:p.ground,dash:p.dashing,ready:p.canDash,slash,
      stride:p.x*.46,vx:p.vx,vy:p.vy,land});
    c.restore();
    if(p.guard){
      glow(c,65,-76,73,'#ffca45');
      shape(c,'#ffdf7559','M26 -156Q101 -94 56 -15Q77 -86 26 -156');
      shape(c,null,'M26 -156Q101 -94 56 -15',silk,4);
    }
    if(d.twin)cue(c,79,-73,true);
    c.restore();
  }
  function warning(c,r) {
    if(r.state!=='windup')return;
    const low=r.move==='sweep',rush=r.move==='lunge',span=(r.target-r.x)*r.face+r.reach;
    const progress=1-r.left/r.duration,bright=r.parry?'#ffdc5b':'#ff6743';
    c.save();c.translate(r.x,floor+18);c.scale(r.face,1);
    const h=low?76:162;
    rect(c,wash(c,-h,h,'#ff260000','#ff2a1844'),0,-h,span,h);
    line(c,'#54101a',18,0,0,span-3,0);
    line(c,'#d54128',11,0,0,span-3,0);
    line(c,bright,9,0,0,(span-3)*progress,0);
    line(c,'#fff4b7',3,0,-2,(span-3)*progress,-2);
    c.translate(span,0);
    if(low){
      line(c,'#e93221',4,0,-76,0,5);
      shape(c,'#e53019','M-42 10Q-26 -56 16 -57Q-13 -38 -27 10Z','#651622',3);
      shape(c,silk,'M-36 4Q-21 -45 12 -54Q-19 -38 -30 4Z');
    }else{
      for(let i=0;i<=(rush?1:0);i++){
        shape(c,bright,'M-14 -18L7 0L-14 18H-25L-11 0L-25 -18Z','#50102a',3);
        shape(c,silk,'M-14 -15L4 0L-14 15L-2 0Z');
        c.translate(-21,0);
      }
    }
    c.restore();
  }
  function stroke(c,age,reach,low,hostile,twin) {
    const f=clamp(age/.22);
    c.save();c.globalAlpha*=1-f*f;
    c.scale(reach/155,low?.36:twin?-1:1);
    c.rotate((f-.45)*(low?.18:.84));
    shape(c,hostile?'#ff461ac4':twin?'#ffbe34c9':'#2be6ffd4',
      'M-22 -112C136 -147 230 10 77 82Q137 39 109 -30L112 -14Q77 -96 -22 -112Z');
    shape(c,hostile?'#fff4bf':'#faffff',
      'M7 -115C151 -134 215 16 70 89C190 9 119 -115 7 -115M115 -97Q171 -62 158 9Q160 -56 115 -97M44 -75Q96 -69 113 -15Q95 -52 44 -75');
    c.restore();
  }
  function sparks(c,age,color,reduced,large) {
    const f=clamp(age/.35);
    c.save();c.globalAlpha*=1-f;
    glow(c,0,0,large?100:71,color);
    if(!reduced)for(let i=0;i<(large?26:15);i++){
      const angle=i*2.4,x=cos(angle),y=sin(angle);
      const r=(large?152:100)*(.15+f)*(.61+.38*sin(i*6.77)),drop=f*f*62;
      line(c,i%2?color:silk,1+i%5,x*r,y*r+drop,x*(r+28),y*(r+28)+drop);
    }
    c.rotate(.43);c.scale(2,large&&!reduced?5:2);
    shape(c,'#fffde9',flash);c.restore();
  }
  function effect(c,e,now,reduced) {
    const age=now-e.t;
    if(age<0 || age>.4)return;
    c.save();c.translate(e.x,e.y);
    if(e.type==='slash'||e.type==='strike'){
      const hostile=e.type==='strike',twin=e.blade==='twin',split=e.blade==='split';
      const sweep=hostile && e.v==='sweep';
      c.scale(e.face,1);
      if(sweep)c.translate(0,69);
      if(split && !hostile){
        const dy=floor-e.y-85;
        c.rotate(Math.atan2(dy,e.reach));
        c.scale(Math.hypot(dy,e.reach)/155,1);
        c.globalAlpha=1-ease(age/.35);
        shape(c,'#4ebfff93','M0 -26Q75 -61 178 -3Q120 54 -12 29Q92 35 146 0Z');
        shape(c,silk,'M0 -26Q102 -39 161 8L114 0L134 -2L78 -12L92 -12Z');
        stroke(c,age*.7,155,false,false,false);
      }else stroke(c,age,e.reach,sweep,hostile,twin);
    }else if(e.type==='land'||e.type==='jump'){
      if(!reduced){
        c.globalAlpha=.65*(1-age/.4);c.scale(1+age*4,1+age*3);
        shape(c,silk,'M-3 0Q-48 7 -65 -10L-47 -6L-60 -16Q-42 1 -3 0 M4 1Q50 5 65 -12Q36 -2 4 1');
      }
    }else{
      const parry=e.type==='guard';
      const color=e.type==='hurt'?'#ff5e37':e.type==='block'?'#58ddff':gold;
      if(e.type==='block'||parry){
        c.globalAlpha=1-ease(age/.35);
        c.beginPath();c.arc(0,0,48+(reduced?0:130*age),0,TAU);
        c.strokeStyle=color;c.lineWidth=7;c.stroke();
        c.strokeStyle=silk;c.lineWidth=2;c.stroke();
      }
      sparks(c,age,color,reduced,parry||e.v>1);
    }
    c.restore();
  }
  class KazeDojoArt {
    constructor(canvas,art,game,reduced) {
      this.canvas=canvas;
      this.game=game;
      this.kind=game.index%3;
      this.reduced=reduced;
      this.events=[];
      this.land=this.cheer=-10;
      this.stage=document.createElement('canvas');
      this.stage.width=1280;this.stage.height=720;
      const c=this.stage.getContext('2d',{willReadFrequently:true});
      c.lineJoin='round';scenery(c,art,this.kind);
    }
    static preview(c,art,index) {
      const k=index%3;
      c.save();c.lineJoin='round';
      scenery(c,art,k);
      drift(c,4,k);
      c.translate(724,787);c.scale(3.9,3.9);
      rival(c,{x:0,y:0,face:-1,state:'wait',vx:0,hit:-10,block:-10,open:true},k,0,k+1);
      c.restore();
    }
    event(type,x,y,v) {
      const {time:t,player:p,rival:r}=this.game;
      if(type==='land')this.land=t;
      if(type==='hit'||type==='guard')this.cheer=t;
      if(!['hit','hurt','guard','block','slash','strike','jump','land'].includes(type))return;
      const face=type==='strike'?r.face:p.face;
      const reach=type==='strike'?r.reach:p.blade==='split'?min(230,this.game.gap):p.blade==='twin'?180:155;
      if(type==='hurt' && r.move==='sweep')y=floor-26;
      // A successful parry cancels the incoming cut on this tick.
      if(type==='guard' && this.events.at(-1)?.type==='strike')this.events.pop();
      this.events.push({type,x,y,v,t,face,reach,blade:p.blade});
    }
    draw() {
      const d=this.game,c=this.canvas.getContext('2d'),k=this.kind;
      const t=this.reduced?0:d.time;
      c.save();c.setTransform(this.canvas.width/1280,0,0,this.canvas.height/720,0,0);
      c.lineJoin='round';c.drawImage(this.stage,0,0);
      const cheer=this.reduced?0:sin(clamp((d.time-this.cheer)*3)*PI);
      watchers(c,t,k,cheer);
      drift(c,t,k);
      for(const f of [d.player,d.rival]){
        const size=(f===d.player?61:85)*(1-(floor-f.y)/420);
        dot(c,'#130e2366',f.x,floor-1,size,10);
        dot(c,'#12081f99',f.x,floor,size*.73,5);
      }
      warning(c,d.rival);
      rival(c,d.rival,k,d.time,t,d.gap);
      hero(c,d,t,1-ease((d.time-this.land)/.19));
      while(this.events.length && this.events[0].t<d.time-.4)this.events.shift();
      for(const e of this.events)effect(c,e,d.time,this.reduced);
      c.restore();
    }
  }
  KazeDojoArt.cue=cue;
  globalThis.KazeDojoArt=KazeDojoArt;
})();
