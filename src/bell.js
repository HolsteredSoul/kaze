// The Lost Fleet. A low view of the bell, lit by the moon and the water.
(() => {
  'use strict';
  const {PI, sin, cos, exp} = Math;
  const tau = 2 * PI, ink = '#071727', gilt = '#edb95c', light = '#ffefad';
  const plateX = -24, plateY = 52;
  const widthScale = .965; // Leave room inside ±185 for the swinging lip.
  let body, rope, tassel, glow;

  function tile(x, y, w, h, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = w * 2;
    canvas.height = h * 2;
    const c = canvas.getContext('2d', {willReadFrequently:true});
    c.scale(2, 2);
    c.translate(-x, -y);
    c.lineJoin = c.lineCap = 'round';
    paint(c);
    return ctx => ctx.drawImage(canvas, x, y, w, h);
  }

  function shape(c, d, fill, edge, width = 1) {
    const p = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(p); }
  }
  function oval(c, x, y, w, h, fill, edge, width) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, 0, 0, tau);
    shape(c, p, fill, edge, width);
  }
  function wash(c, x, y, u, v, ...colors) {
    const g = c.createLinearGradient(x, y, u, v);
    colors.forEach((s,i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  }
  function grain(c, x, y, w, h, count) {
    let seed = 879;
    const rand = () => ((seed = Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296;
    c.save();
    c.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < count; i++) {
      c.fillStyle = i%2 ? '#10142657' : '#ffe7a943';
      c.fillRect(x+w*rand(), y+h*rand(), .3+1.6*rand(), .35+1.2*rand());
    }
    c.restore();
  }

  // Each turn tucks under the next. The binding holds the two legs of
  // the loop together just above the cast handle.
  function hawser(c) {
    const hemp = wash(c,-30,0,30,0,'#835332','#ffdc8c','#c78a45','#86512c','#472327','#bc733a');
    for (let y=-490; y<=-246; y+=22) {
      c.save();
      c.translate(0,y);
      shape(c,'M-27 -10 Q-14 -18 1 -6 Q10 1 26 2 Q34 5 27 23 Q13 27 -6 16 Q-17 10 -28 12 Q-33 0 -27 -10Z',hemp,ink,3);
      shape(c,'M-29 -3 Q-17 -10 -3 0 Q11 9 24 8 L29 4 Q19 7 2 -6 Q-16 -18 -29 -9Z','#ffe59488');
      shape(c,'M-29 8 Q-15 3 -4 11 Q13 22 29 16 L27 23 Q13 26 -3 16 Q-20 7 -28 12Z','#4f2428a8');
      for (let k=0;k<5;k++) {
        c.translate(0,k ? 3.2 : 0);
        shape(c,'M-30 -7 Q-17 -13 -2 -3 T28 5',null,k%2?'#512326a9':'#fff4b994',1);
      }
      c.restore();
    }
    shape(c,'M-28 -419 Q-39 -434 -36 -454 M28 -323 Q37 -328 39 -348 M-29 -306 Q-43 -315 -36 -332 M-26 -290 Q-32 -292 -38 -290',null,'#ffe8a9',1.1);
    shape(c,'M-29 -224 Q-34 -150 -3 -155 Q36 -149 29 -224Z',hemp,ink,3);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      shape(c,'M4 -233 Q8 -200 0 -168 M17 -230 Q22 -190 13 -167',null,'#4b2527',3);
      shape(c,'M11 -220 Q13 -191 7 -170 M24 -218 Q26 -197 21 -179',null,'#ffc76e',2);
      c.restore();
    }
    const silk = wash(c,-36,0,36,0,'#6c1c20','#ff6630','#cd2218','#7f1222','#361225','#bf3020');
    for (let i=0;i<7;i++) {
      c.save();
      c.translate(0,-262+7*i);
      c.rotate(i%2?.053:-.055);
      shape(c,'M-33 -5 Q-7 -11 33 -6 Q38 -3 34 5 Q2 -1 -34 6 Q-38 1 -33 -5Z',silk,ink,1.8);
      shape(c,'M-33 -4 Q-9 -10 33 -5',null,i%3?'#ff8950':light,1.5);
      c.restore();
    }
    shape(c,'M-31 -264 Q-8 -253 16 -219 M-21 -217 Q-2 -249 31 -262',null,'#47151e',6);
    shape(c,'M-31 -265 Q-8 -254 16 -220 M-21 -218 Q-2 -250 31 -263',null,gilt,2.4);
    grain(c,-35,-470,70,315,1400);
  }

  function handle(c) {
    // Paired dragon heads facing out from the suspension eye.
    const brass = wash(c,-60,-192,65,-162,'#e4a753',light,'#a87235','#643b27','#b58a47','#6c4129');
    shape(c,'M-38 -145 C-60 -207 54 -217 38 -145 L19 -149 C35 -190 -34 -190 -19 -149Z',brass,ink,3);
    shape(c,'M-38 -166 C-31 -203 29 -204 39 -166',null,light,2.5);
    // Front half of the loop crosses over the bronze and rolls into the eye.
    shape(c,'M-17 -198 Q0 -195 17 -198 Q20 -188 12 -170 Q0 -163 -12 -170 Q-20 -189 -17 -198Z',
      wash(c,-16,0,17,0,'#6b3928','#e29e53','#ffde8d','#9d642e','#502a22'),ink,2.3);
    shape(c,'M-13 -197 L-11 -177 L-9 -170 M-6 -196 L-3 -170 M4 -196 L3 -169 M12 -197 L9 -171',null,'#703e2f',1.6);
    shape(c,'M-16 -190 Q-6 -196 -2 -195 L-5 -191 Q1 -196 4 -196 L0 -190 Q9 -195 16 -194 L16 -198 Q0 -195 -16 -198Z M-12 -174 Q2 -179 14 -175 L12 -169 Q0 -165 -12 -170Z','#2a161e83');
    shape(c,'M-9 -191 L-6 -174 M-2 -188 L-2 -181 M7 -198 L7 -180',null,light,1);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      shape(c,'M22 -153 Q42 -172 20 -187 L40 -178 L36 -191 L51 -174 L61 -177 L59 -168 L76 -161 Q83 -155 71 -148 L61 -148 L52 -139 L25 -143 L12 -157Z','#183436',ink,3);
      shape(c,'M16 -155 Q39 -158 35 -173 L30 -182 L44 -172 L43 -183 L50 -170 L61 -172 L58 -166 L70 -158 L74 -161 L77 -156 L72 -151 Q53 -159 49 -147 Q39 -155 31 -147 L38 -156Z',brass,ink,1.4);
      shape(c,'M30 -157 Q44 -164 38 -172 Q45 -167 41 -161 L49 -164 L44 -167 L56 -167 L57 -162 L67 -157 L54 -158 Q39 -151 36 -153Z',ink);
      shape(c,'M47 -166 L55 -165 Q54 -159 47 -166 M71 -156 L74 -158 L73 -155Z',light);
      shape(c,'M55 -151 Q86 -144 91 -166 Q94 -176 87 -172 Q83 -168 89 -167 Q84 -151 65 -154Z',gilt,ink,1);
      c.restore();
    }
  }

  // Front edge of each rolled band is above the back edge. Use the
  // same elliptical section to place the studs on the curved wall.
  function band(c, y, r, depth, height, color) {
    const p = new Path2D();
    p.ellipse(0,y+depth,r,depth,0,PI,tau);
    p.ellipse(0,y+height+depth,r,depth,0,0,-PI,true);
    p.closePath();
    shape(c,p,color,ink,2);
    const ridge = new Path2D();
    ridge.ellipse(0,y+depth+1.7,r-.6,depth,0,PI,tau);
    shape(c,ridge,null,'#fff2aece',1.2);
  }

  function studs(c) {
    for (let group=-2;group<=1;group++) {
      for (let j=0;j<5;j++) {
        const a = -.16 + group*PI/3 + (j+1)*PI/18;
        if (Math.abs(a)>1.42) continue;
        const u = sin(a), v = cos(a);
        for (let row=0;row<4;row++) {
          c.save();
          c.translate((141+row*2.2)*u,-91+row*21+(1-v)*20);
          oval(c,1,2,8*v+1,8.4,'#071625cd');
          oval(c,0,0,7*v+1,7.5,'#212f2d','#cf9957',.9);
          c.translate(3*u,-1);
          const metal = wash(c,-3,-5,2,6,'#ffec9c','#d58a37','#6e4933','#172934','#477871');
          c.scale(.5+.5*v,1);
          oval(c,0,0,5.8,6.1,metal,ink,1.1);
          shape(c,'M-5 0 Q-4 -6 2 -5 Q-2 -3 -5 0',light);
          c.restore();
        }
      }
    }
  }

  function chrysanthemum(c) {
    c.save();
    c.translate(plateX,plateY);
    const face = wash(c,-24,-26,22,28,light,'#deb268','#805330','#583622','#d39445');
    oval(c,2,4,36,36,'#081a27a8');
    oval(c,0,0,34,34,face,ink,2.7);
    oval(c,0,0,30,30,'#17282b',ink,1.8);
    for (let i=0;i<16;i++) {
      c.rotate(tau/16);
      shape(c,'M0 -13 Q-10 -27 0 -30 Q10 -27 0 -13',i>4&&i<11?'#ac7337':gilt,ink,1.1);
      shape(c,'M0 -16 Q-5 -25 0 -28 Q-1 -24 0 -16',light);
      shape(c,'M0 -18 L.6 -26 Q5 -25 0 -18','#744031');
    }
    oval(c,0,0,18,18,face,ink,1.8);
    oval(c,0,0,14.7,14.7,'#583224',light,1.2);
    oval(c,-1,-1,12.8,12.8,wash(c,-11,-10,10,12,light,gilt,'#9d5a2e','#67402a'),ink,1.4);
    shape(c,'M-12 -2 Q-10 -13 0 -12 L-8 -6 L-3 -8Z',light);
    c.restore();
  }

  function relief(c) {
    // A boat on one panel, moonrise on the other. The crest of each
    // wave breaks back over the ribs of the wave below it.
    oval(c,-84,43,16,17,wash(c,-93,26,-83,60,light,gilt,'#a96534'),ink,1.8);
    shape(c,'M-115 40 H-96 Q-94 36 -89 40 H-78 Q-77 44 -82 44 H-111 M-95 50 H-80 Q-74 45 -72 50 H-57 L-83 53Z','#587d6c',ink,1);
    c.save();
    c.translate(-1,1);
    c.scale(.98,.82);
    shape(c,'M26 61 L95 61 Q89 72 68 72 H44Z M58 15 H61 V63 H58Z',gilt,ink,2);
    shape(c,'M54 25 Q43 51 29 56 L56 53Z M63 19 Q88 29 83 54 Q72 49 63 56Z M63 13 L83 10 L77 15 L91 17 L64 18Z',
      wash(c,37,20,83,57,'#a77640',light,'#cc8d41'),ink,1.5);
    shape(c,'M65 24 L72 25 M65 30 L77 30 M65 36 L80 36 M65 42 L81 42 M65 48 L82 47 M35 54 L53 48 M41 49 L54 44 M44 66 L85 65',null,'#78402e',1.1);
    shape(c,'M18 26 Q25 25 28 29 Q33 23 40 24 L29 33Z M9 39 Q14 37 18 40 L24 36 L19 44Z M91 32 L97 34 L103 29 L98 38Z',gilt,ink,1);
    c.restore();
    for (const side of [-1,1]) {
      c.save();
      c.translate(side===1?114:-134,side===1?103:108);
      c.scale(side===1?-1:.74,side===1?.73:1);
      shape(c,'M0 12 Q2 -41 28 -56 Q53 -69 61 -45 Q65 -32 53 -29 Q61 -43 46 -43 Q29 -41 37 -29 Q46 -15 78 -26 Q98 -29 103 -11 L98 8Z',
        wash(c,0,-60,8,4,'#83bda0','#165453','#0b2232'),ink,3);
      shape(c,'M0 2 Q27 -60 45 -47 M10 6 Q23 -31 35 -37 Q12 0 62 -8 M16 6 L24 -9 Q36 4 71 -4 M32 -37 Q28 -8 68 -17 T101 -8 M42 -19 Q52 -14 79 -21 Q88 -22 96 -13',null,'#deac58',2);
      shape(c,'M1 -30 Q7 -32 11 -46 L15 -39 Q15 -52 30 -62 L29 -56 Q40 -68 56 -61 L49 -59 Q65 -61 72 -46 L65 -49 Q73 -42 64 -33 Q67 -47 58 -44 Q68 -34 51 -27 Q57 -39 46 -40 Q36 -41 37 -33 Q28 -41 38 -47 Q25 -44 20 -29 L18 -34 L3 -11 L8 -29Z',
        wash(c,42,-65,29,-18,light,'#dfa24f','#946636'),ink,1.6);
      shape(c,'M15 -35 Q25 -52 43 -52 L38 -48 Q50 -55 60 -48 Q48 -61 32 -54 L35 -57Z','#74432a');
      shape(c,'M56 -7 Q70 -33 97 -28 Q81 -20 77 -12 Q85 -15 90 -10 Q66 -8 58 2Z','#23504b',ink,2);
      shape(c,'M54 -4 Q65 -28 77 -29 L76 -25 Q85 -37 96 -29 L92 -27 Q102 -29 104 -19 Q99 -23 92 -20 Q97 -17 90 -14 Q93 -23 80 -16 L85 -21 Q77 -22 72 -13 L72 -19Z',gilt,ink,1);
      for (const [x,y,r] of [[67,-55,1.5],[73,-51,2],[10,-53,2],[39,-65,1],[6,-43,1.3],[82,-33,1.2],[51,-50,1]]) {
        oval(c,x,y,r,r,light);
      }
      c.restore();
    }
  }

  function ribs(c) {
    for (const a of [-1.21,-.16,.89]) {
      c.save();
      c.translate(144*sin(a),20*(1-cos(a)));
      c.transform(cos(a),sin(a)*.13,sin(a)*.081,1,0,0);
      shape(c,'M-11 -110 H11 V109 H-11Z',wash(c,-11,0,11,0,'#dcb468','#27504b',ink,'#285354','#081a21'),ink,1.7);
      shape(c,'M-7 -110 V108 M7 -110 V108',null,'#e0a54f',1.5);
      for (let i=-101;i<95;i+=20) {
        c.save();
        c.translate(0,i);
        shape(c,'M0 -10 L5 0 L0 10 L-5 0Z',null,'#c99248',1.1);
        shape(c,'M0 -5 L2 0 L0 5 L-2 0Z',gilt);
        c.restore();
      }
      c.restore();
    }
  }

  function verdigris(c) {
    let seed = 659;
    const rand = () => ((seed = Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i=0;i<320;i++) {
      const x = rand()*340-170, y = rand()*320-160;
      c.fillStyle = ['#06143333','#81c89e38','#daa75f23','#07162740'][i%4];
      for (let j=0;j<10;j++) {
        c.beginPath();
        c.ellipse(x+rand()*15,y+rand()*24,.25+rand()*2,.3+rand()*4,.25,0,tau);
        c.fill();
      }
      if (i%3===0) c.fillRect(x,y,.3+rand(),rand()*42);
    }
  }

  function casting(c) {
    const teal = wash(c,-160,0,160,0,'#edc67a','#27524f','#4e9383','#215e59','#113c40','#102d39','#0b2030','#133d44','#6caf96');
    const bronze = wash(c,-166,0,166,0,'#ffc967','#8b512f',light,'#cb9047','#8d5e38','#c89143','#6e442b','#3d342b','#f9b65c');
    const mouth = wash(c,0,139,0,198,'#010b1c','#040d1a','#071223','#1b5158','#37c0a4');
    // The rear face of the lip and the ink-dark throat remain visible.
    oval(c,0,169,181,28,bronze,ink,3.5);
    oval(c,0,168,171,23,mouth,ink,3.5);
    shape(c,'M-153 178 Q-48 201 147 179 Q14 198 -110 186Z','#78b4a1');
    handle(c);
    const shell = new Path2D('M-181 169 L-181 153 Q-168 144 -162 112 Q-148 35 -139 -92 Q-112 -149 -42 -155 Q-4 -162 42 -155 Q112 -149 139 -92 Q148 35 162 112 Q168 144 181 153 L181 169 C181 132 -181 132 -181 169Z');
    shape(c,shell,teal,ink,4.5);
    c.save();
    c.clip(shell);
    shape(c,shell,wash(c,0,-153,0,142,'#040f1be0','#11282a42','#12303d00','#07142658','#46867533','#5cbfac3a'));
    shape(c,'M-172 139 Q-158 103 -136 -93 L-100 -122 L-125 12 L-128 -19 L-145 121Z M-104 128 L-83 -138 L-61 -152 L-94 136Z','#ffe69e20');
    shape(c,'M-168 156 L-141 -109 L-131 -98 L-145 86Z M130 -77 L144 -90 L170 153 L155 123Z','#79ecbf69');
    verdigris(c);
    // Lotus petals climbing the shoulder.
    for (let j=-7;j<=7;j++) {
      const a = j*.2;
      c.save();
      c.translate(132*sin(a),-111+19*(1-cos(a)));
      c.transform(cos(a),.15*sin(a),.52*sin(a),.54+.46*cos(a),0,0);
      shape(c,'M-14 0 Q-13 -18 0 -32 Q14 -17 14 0Z',teal,ink,2);
      shape(c,'M-12 -2 Q-9 -18 0 -29 Q10 -17 12 -2 L0 -13Z',null,gilt,1.4);
      shape(c,'M-5 -10 L0 -25 L5 -10 L0 -16Z M-8 -1 L0 -9 L8 -1Z',bronze);
      c.restore();
    }
    shape(c,'M-88 -142 Q-2 -161 88 -142 L90 -137 Q-5 -151 -90 -137Z',bronze,ink,2);
    studs(c);
    relief(c);
    ribs(c);
    shape(c,shell,wash(c,-153,0,162,0,'#0727319c','#ffc77513','#ffe89915','#0b152511','#09122244','#02102494','#8ad3ad55'));
    // Seigaiha along the skirt, compressed at the turning edges.
    for (let j=-11;j<=11;j++) {
      const a = j*.14;
      c.save();
      c.translate(163*sin(a),128+24*(1-cos(a)));
      c.transform(cos(a),.15*sin(a),.1*sin(a),1,0,0);
      for (let k=0;k<4;k++) {
        c.beginPath();
        c.arc(0,0,3+k*2.9,PI,tau);
        c.strokeStyle = k%2 ? gilt : '#916434';
        c.lineWidth = 1.5;
        c.stroke();
      }
      c.restore();
    }
    c.restore();
    for (const [y,r,d,h,color] of [
      [-118,139,21,7,bronze],[-110,142,20,7,teal],[-104,142,20,3,bronze],
      [-14,149,20,4,bronze],[-9,151,20,9,teal],[0,151,20,4,bronze],
      [101,166,22,8,teal],[109,169,23,5,bronze],[127,179,25,5,bronze],
      [132,181,26,8,teal],[139,182,28,4,bronze]
    ]) band(c,y,r,d,h,color);
    chrysanthemum(c);
    shape(c,'M-137 -100 Q-119 -135 -65 -147 L-92 -136 Q-119 -123 -137 -100 M-141 -76 L-140 -76 L-144 -18 L-148 -2Z M-148 23 L-150 62 L-160 116Z M-158 150 Q-115 139 -68 140Z',light);
    grain(c,-184,-200,368,347,11400);
  }

  function fringe(c) {
    const silk=wash(c,-16,0,17,0,'#771025','#ff5622','#dc2014','#84101c','#4c1225','#c43019');
    const bronze=wash(c,-12,0,12,0,'#996536',light,'#bc7e33','#623729','#f9ca65');
    oval(c,0,0,8,9,bronze,ink,1.8);
    oval(c,0,1,5,6,ink);
    const knot='M0 54 C-17 44 17 31 0 23 C-18 11 -22 37 0 39 C22 38 19 10 0 23 C-17 32 17 42 0 54Z M0 25 V3';
    for (const [color,w] of [[ink,8],['#cd2715',5.5],['#ff9551',1]]) shape(c,knot,null,color,w);
    oval(c,0,31,4.8,4.8,bronze,ink,1.3);
    shape(c,'M-8 78 Q-10 111 -24 157 L-18 151 L-19 168 L-9 161 L-9 172 L0 166 L3 174 L8 164 L14 170 L14 159 L22 163 Q10 114 9 78Z',
      silk,ink,2.2);
    for (let i=-9;i<=9;i++) {
      const end = 161+6*cos(i*5);
      c.beginPath();
      c.moveTo(i*.82,80);
      c.quadraticCurveTo(i,121,i*2.25,end);
      c.strokeStyle = i%3===0 ? '#591428' : '#ff8651a9';
      c.lineWidth = i%3===0 ? 1.3 : .8;
      c.stroke();
    }
    shape(c,'M-5 54 Q-20 78 -7 84 H7 Q21 77 5 54Z',silk,ink,2.5);
    shape(c,'M-6 50 Q0 47 6 50 L7 57 Q0 54 -7 57Z M-10 78 Q0 74 10 78 V86 Q0 82 -10 86Z',bronze,ink,1.5);
    shape(c,'M-8 75 Q-8 64 -4 60 L-5 72Z M-8 82 Q0 78 10 82',null,'#ffcd75',1.1);
    grain(c,-22,-8,44,181,550);
  }

  function halo(c) {
    const g=c.createRadialGradient(0,0,0,0,0,68);
    g.addColorStop(0,'#fffed4');
    g.addColorStop(.24,'#ffe790d9');
    g.addColorStop(.54,'#ffa2255c');
    g.addColorStop(1,'#ff872300');
    c.fillStyle=g;
    c.fillRect(-68,-68,136,136);
  }

  const knocks = [.7,1.05];
  function sway(t) {
    let angle=.004*sin(t*1.85);
    for (const at of knocks) {
      const s=t-at;
      if (s>0) angle-=.014*sin(4.5*s)*exp(-s*.92);
    }
    return angle;
  }

  // A wave leaves the position the plate occupied at the instant of
  // impact. The hanging body continues to move independently.
  function strike(c,t,at,reduced) {
    const age=t-at;
    if (age<0 || age>=1.75) return;
    c.save();
    const alpha=c.globalAlpha;
    const angle=reduced ? 0 : sway(at);
    c.translate(plateX*widthScale*cos(angle)-(470+plateY)*sin(angle),
      plateX*widthScale*sin(angle)+(470+plateY)*cos(angle)-470);
    c.globalAlpha=alpha*exp(-age*5)*(reduced ? .56 : 1);
    glow(c);
    const f=age/1.75, fade=(1-f)**2;
    c.globalAlpha=alpha*fade;
    const r=reduced ? (at===knocks[0]?45:36) : 25+460*f*(1.45-.45*f);
    c.scale(.978,1);
    c.beginPath();
    c.arc(0,0,r,0,tau);
    for (const [color,width] of [['#ff962522',19],['#ffb22263',8],['#ffcc57',3],['#fffcd9',1.35]]) {
      c.lineWidth=width;
      c.strokeStyle=color;
      c.stroke();
    }
    if (!reduced) {
      for (let i=0;i<7;i++) {
        const a=i*tau/7+at+.17*f;
        c.beginPath();
        c.arc(0,0,r+(i%2?5:-6),a,a+.31+.16*sin(i*2));
        c.strokeStyle=light;
        c.lineWidth=1.2;
        c.stroke();
      }
      for (let i=0;i<24;i++) {
        const a=i*2.4+at, d=r*(.83+.27*sin(16*i));
        const x=cos(a)*d, y=sin(a)*d;
        c.beginPath();
        c.moveTo(x,y);
        c.lineTo(x+cos(a)*8,y+sin(a)*8);
        c.strokeStyle=i%3?gilt:light;
        c.lineWidth=i%3?1.5:2.5;
        c.stroke();
      }
    }
    c.restore();
  }

  function draw(c,t,reduced) {
    if (!body) {
      body=tile(-186,-202,372,404,casting);
      rope=tile(-44,-470,88,322,hawser);
      tassel=tile(-28,-12,56,190,fringe);
      glow=tile(-68,-68,136,136,halo);
    }
    c.save();
    const angle=reduced ? 0 : sway(t);
    c.translate(0,-470);
    c.rotate(angle);
    c.translate(0,470);
    c.scale(widthScale,1);
    rope(c);
    body(c);
    for (const side of [-1,1]) {
      c.save();
      c.translate(153*side,133);
      if (!reduced) c.rotate(.055*sin(t*2.7+side*.58)-4*sway(t-.16));
      tassel(c);
      c.restore();
    }
    c.restore();
    for (const at of knocks) strike(c,t,at,reduced);
    if (reduced) return;
    c.save();
    const alpha=c.globalAlpha;
    for (let i=0;i<38;i++) {
      const f=(.38197*i+t*(.06+.002*(i%8)))%1;
      const x=257*sin(i*25.34)+14*sin(3*t+i), y=280-f*520;
      const size=1.2+sin(3*t+i*4);
      c.globalAlpha=alpha*sin(PI*f)*.85;
      c.fillStyle=i%2?gilt:light;
      c.fillRect(x,y,size,size*1.55);
      if (i%4===0) {
        c.fillRect(x-2*size,y+.5*size,5*size,.65);
        c.fillRect(x+.5*size,y-3*size,.65,7*size);
      }
    }
    c.restore();
  }
  globalThis.KazeBell={draw};
})();
