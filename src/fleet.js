// Starfall. Each ring holds three sky boats. The hulls come from the same
// painting as the reunion, without the film's already flying pennant.
(() => {
  'use strict';
  const {sin,cos,PI,min,max}=Math,groupSize=3;
  const ease=n=>(n=max(0,min(1,n)),n*n*(3-2*n));
  const width=200,white='#eaffff',frost='#a0edff';
  // Positions within the sky at the first, second and third crossings.
  // Each boat holds its place in the formation after a restart at a lantern.
  const formations=[
    [[686,158,146],[1047,191,75],[1205,165,52]],
    [[261,189,91],[697,158,147],[1095,170,89]],
    [[139,192,77],[438,143,94],[845,151,148]]
  ];
  function create(fx,{tile,paint,hue,grain}) {
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const panel=draw=>tile(248,254,c=>{c.translate(124,117);draw(c)},1);
    const draw=(c,plate)=>c.drawImage(plate,-124,-117);
    const base=c=>c.drawImage(fx.ship,-100,-100,width,width);
    const sails=['#e8810b99','#047e8bbe','#ffde7133'];
    const warm=sails.map((dye,i)=>panel(c=>{
      base(c);
      // Sun, waves, then Ren's familiar unmarked cream sails.
      paint(c,'M-51 -77L21 -64L28 19Q-9 14 -61 24Q-38 -36 -51 -77Z',dye);
      if(i===2)return;
      c.translate(-14,-21);c.rotate(.052);
      c.beginPath();c.arc(0,0,21,0,2*PI);
      c.fillStyle=i?'#154964':'#843832';c.fill();
      c.lineWidth=2.8;c.strokeStyle='#ffe8ac';c.stroke();
      if(i)paint(c,'M-16 -5Q-10 -12 -1 -6T16 -5 M-15 4Q-9 -3 0 3T16 4 M-8 11Q-2 7 7 12',null,'#9fffea',3.6);
      else {
        for(let j=0;j<8;j++){paint(c,'M0 -18L4 -5H-4Z','#ffee9a');c.rotate(PI/4)}
        c.beginPath();c.arc(0,0,9,0,2*PI);c.fillStyle='#ffe09b';c.fill();
      }
    }));
    // Separate slabs follow the same fracture lines. Frost grips both sails
    // and the keel so that even a distant frozen boat has a jagged silhouette.
    const panes=[
      'M-114 33L-81 3L-74 -40L-55 -89L-16 -78L5 -108L16 -66L-2 -30L13 -7L-23 20L-49 15L-67 42L-107 60Z',
      'M5 -108L36 -69L56 -67L92 -21L85 12L109 19L100 43L58 27L21 40L-23 20L13 -7L-2 -30L16 -66Z',
      'M-107 60L-67 42L-49 15L-23 20L21 40L58 27L100 43L78 83L57 86L43 112L26 94L-3 125L-22 97L-54 104L-62 83L-92 81Z'
    ].map((path,i)=>panel(c=>{
      const glass=hue(c,-68,-94,34,91,'#efffff42','#75e4ff13','#385bba1e','#7be8ff36');
      paint(c,path,glass,'#bbfbffcd',2.5);
      if(!i){
        paint(c,'M-55 -89L-51 -43L-81 3L-74 -40ZM5 -108L-2 -30L16 -66ZM-107 60L-114 33L-67 42Z','#ccfcffa6');
        paint(c,'M-80 3L-40 -52L-54 -74M-45 11L-22 -27L-29 -56',null,white,2);
      }else if(i===1){
        paint(c,'M5 -108L56 -67L31 -63L13 -10L20 -60ZM56 -67L92 -21L47 2L68 -24Z','#d1ffffa6');
        paint(c,'M22 8L64 -27L56 -46M87 8L70 19L56 16',null,white,2);
      }else{
        paint(c,'M-107 60L-57 53L-54 104L-69 73L-92 81ZM-45 76L-22 97L-3 125L7 66L-8 98L-14 73ZM26 94L58 52L43 112Z','#d7fbffb0');
        paint(c,'M-74 63L-83 102L-89 73M18 83L30 116L38 83M65 78L70 103L84 63',frost);
        paint(c,'M-107 60L-57 64L-16 77L29 69L97 44L74 81L20 97L0 124L-66 87Z','#67d9ff83');
        paint(c,'M-106 61L-57 64L-17 77L29 69L97 44',null,white,3);
      }
      c.globalCompositeOperation='source-atop';
      c.translate(-124,-117);grain(c,248,254,252);
    }));
    // Most frames only need one draw per frozen ship. Separate the panes
    // during the short fracture, when their edges brighten and fall away.
    const cold=warm.map(ship=>panel(c=>{
      draw(c,ship);c.globalCompositeOperation='source-atop';
      c.fillStyle=hue(c,0,-90,0,90,'#cceeff66','#5b9fdb74','#26397991');
      c.fillRect(-100,-100,200,200);
      c.globalCompositeOperation='source-over';c.globalAlpha=.55;
      draw(c,panes[0]);draw(c,panes[1]);
      c.globalAlpha=1;draw(c,panes[2]);
    }));
    const fracture=panel(c=>{
      const split='M-99 56L-67 42L-49 15L-23 20L13 -7L-2 -30L16 -66L5 -108M-23 20L21 40L58 27L100 43M13 -7L31 -14L63 -45M-23 20L-31 50L-4 99M-2 -30L-28 -46L-38 -41L-56 -81';
      paint(c,split,null,'#ffae36af',13);paint(c,split,null,'#ffffc9',4.5);
    });
    const wake=tile(392,80,c=>{
      const brush=hue(c,0,0,384,0,'#92eaff00','#81edffc9','#fff5bd');
      paint(c,'M1 52Q120 29 196 45Q324 67 386 12Q348 70 180 51Q87 39 1 52M74 75Q125 39 224 59T371 32Q345 78 208 63Q139 55 74 75M12 13Q69 36 188 29Q96 38 12 13',brush);
      paint(c,'M195 40Q308 47 367 20Q309 58 195 40M286 74L372 48L344 62Z','#fff5d5b7');
    },1);

    function boat(c,i,j,t,age,x,y,size) {
      const ren=i===2&&j===0;
      const thaw=age-.40-j*.15,heat=ease(thaw/.24),split=ease((thaw-.11)/.67);
      if(thaw<=0){
        const scale=size/width;
        c.drawImage(cold[i],x-124*scale,y-117*scale,248*scale,254*scale);
        return;
      }
      const sail=ease((thaw-.14)/.97),beat=t*1.85+j*2.4+i*1.7;
      const scale=size/width;
      const lift=sin(PI*sail);
      c.save();c.translate(x+8*sail*cos(beat*.61),y+4*sail*sin(beat)-11*lift);
      c.scale(scale,scale);c.rotate(sail*(-.07+.045*cos(beat))-.09*lift);
      const alpha=c.globalAlpha;
      if(sail>0){
        c.globalAlpha=alpha*sail;
        c.drawImage(wake,-290,22,358,70+12*cos(beat));
        c.drawImage(fx.gold,-123,-65,246,222);
        c.globalAlpha=alpha;
      }
      if(heat<1)draw(c,cold[i]);
      c.globalAlpha=alpha*heat;draw(c,warm[i]);
      c.drawImage(fx.gold,56,6,72,64);
      if(split<1){
        c.globalAlpha=alpha*heat*(1-split);
        for(let k=0;k<3;k++){
          const side=k===0?-1:k===1?1:0;
          c.save();c.globalAlpha*=side?.55+.45*heat:1;
          c.translate(side*76*split,split*(side?-24:68));
          c.rotate(side*split*.36);draw(c,panes[k]);c.restore();
        }
        draw(c,fracture);
      }
      if(sail>0&&ren){
        // Only Ren's boat, and only after the third ring.
        c.globalAlpha=alpha*sail;
        KazeSea.silk(c,5,-89,t,191*sail,15,-.12,KazeSea.red);
      }
      c.restore();
    }

    // The ember reaches the upper left of the ring before the crack races
    // across the gap to the nearest hull. Keep this above the landing cues.
    function thawLine(c,ring,cam,age,x,y) {
      const tip=(age-.13)/.32;
      if(tip<=0||tip>=1.75)return;
      const x0=ring.x-cam-33,y0=ring.y-52;
      c.save();
      c.globalAlpha=min(1,(1.75-tip)*1.33);
      c.beginPath();
      let u,v;
      for(let k=0;k<=20;k++){
        const q=max(0,tip-.75)+k/20*(min(1,tip)-max(0,tip-.75));
        u=x0+(x-x0)*q;v=y0+(y-y0)*q-89*sin(PI*q);
        c.lineTo(u,v);
      }
      c.strokeStyle='#ff9f3a9a';c.lineWidth=8;c.stroke();
      c.strokeStyle='#fffad9';c.lineWidth=2.4;c.stroke();
      c.drawImage(fx.gold,u-52,v-52,104,104);
      c.restore();
    }

    return function fleet(c,g,cam,t) {
      const rings=g.level.rings;
      // Let a group sail ahead before the camera catches up. Keep the
      // fleet back from the two high seal paths and the final crystal line.
      const a=ease((cam-rings[0].x-330)/(rings[1].x-rings[0].x-1890));
      const b=ease((cam-rings[1].x-330)/(rings[2].x-rings[1].x-1890));
      const blend=(p,q,r)=>p+(q-p)*a+(r-q)*b;
      const high=ease((cam-5750)/470)-ease((cam-7470)/520)
        +ease((cam-11250)/570)-ease((cam-12590)/650);
      c.save();
      if(reduced)t=0;
      for(let i=2;i>=0;i--){
        const ring=rings[i],lit=ring.lit&&i<g.stars;
        const age=lit?(reduced?10:g.time-(i===2?g.novaAt:ring.at)):-1;
        const p=formations[0][i],q=formations[1][i],r=formations[2][i];
        const away=ease((age-.48)/1.84);
        const closing=i===2?ease((cam-rings[2].x+1740)/760):0;
        const pass=closing*away*ease((cam-rings[2].x-38)/745);
        const approach=i===0?47*ease((ring.x-cam-580)/3200):0;
        const x=blend(p[0],q[0],r[0])+approach+away*(i===2?0:i===1?116*(1-b):102*(1-a))+149*pass;
        const y=blend(p[1],q[1],r[1])-29*high-20*closing+88*pass;
        const size=blend(p[2],q[2],r[2])*(1-.19*high-.22*closing+.37*pass);
        c.globalAlpha=(.58+.4*ease(size/135))*(1-.45*high);
        if(age>0&&g.player.x>=ring.x-100)thawLine(c,ring,cam,age,x,y+size*.25);
        for(let j=groupSize-1;j>=0;j--){
          const side=j===0?0:j===1?-1:1;
          const gap=.87+.12*away;
          boat(c,i,j,t,age,x+side*gap*size,y+(side<0?-.20:side*.09)*size,j?size*.55:size);
        }
      }
      c.restore();
    };
  }
  globalThis.KazeFleet={create,groupSize};
})();
