// Cinematic plates share a 1672 × 941 gate. Each take is a pure function of its clock.
// The Grease Pencil exposure sheet is packed in twelve columns of 276 × 328 cells.
(() => {
'use strict';
function createCanvas(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas;
}
function ink(g,f){
  const i=f-72;
  g.drawImage(A.faces,i%12*276,Math.floor(i/12)*328,276,328,707,198,276,328);
}
const leaf=(()=>{
  // A palmate leaf in local units, folded along seven ribs. The caller supplies drift.
  'use strict';

  const {sin,cos,PI,pow}=Math;

  // Autumn pigments, from the petiole through the sunlit belly to the taper.
  const inks=[
    ['#65142a','#ba1916','#ee3214','#f14a16','#93151b'],
    ['#80121a','#d5210a','#fa4211','#ff781e','#b3250b'],
    ['#671421','#a71218','#cf1610','#ed2910','#86171e'],
    ['#9b2611','#eb420a','#ff790f','#ffb82e','#ca3708']
  ];

  function paint(c,x,y,r,t,seed) {
    let state=(Math.imul(seed,0x129fdd45)+0x31b14db3)>>>0;
    const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    const phase=rand()*2*PI, tempo=.78+.46*rand(), wind=t*tempo;
    const spin=(rand()-.5)*2*PI+wind*(rand()-.5)*2.4+.42*sin(2.5*wind+phase);
    const tumble=phase+wind*(1.76+rand())+.62*sin(wind*3.8+phase)+.12*sin(wind*8.7+phase);
    const pitch=.71*sin(wind*2.7-phase)+.18*sin(wind*5.7+phase);
    const ct=cos(tumble),st=sin(tumble),cp=cos(pitch),sp=sin(pitch),cr=cos(spin),sr=sin(spin);
    const cup=.15+.08*sin(wind*4.6+phase), twist=.15*sin(3.3*wind+phase);
    const pigment=inks[Math.floor(rand()*inks.length)];
    const glint=pow(Math.max(0,cos(tumble+.85)*.76-.24*sin(pitch)),3);
    function project(u,v,bend=0) {
      const z=cup*(u*u+v*v)+twist*u*v+bend;
      const a=u*ct+z*st, b=z*ct-u*st;
      const h=v*cp-b*sp, depth=v*sp+b*cp, k=r/(1-.09*depth);
      return [(a*cr-h*sr)*k,(a*sr+h*cr)*k,depth];
    }
    const oldFill=c.fillStyle,oldStroke=c.strokeStyle;
    c.save(); c.translate(x,y); c.lineJoin='round'; c.lineCap='round';
    function path(p,fill,stroke,width) {
      c.beginPath();c.moveTo(p[0][0],p[0][1]);
      for(let i=1;i<p.length;i++) c.lineTo(p[i][0],p[i][1]);
      if(fill){c.closePath();c.fillStyle=fill;c.fill()}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
    }
    const root=project(0,.235);
    const stem=Array.from({length:10},(_,i)=>{
      const u=i/9;
      return project(.17*u*u-.05*u,.235+.713*u,.08*sin(u*PI));
    });
    path(stem,null,'#561424',Math.max(.75,.027*r));
    path(stem,null,'#cf491a',Math.max(.38,.014*r));
    const lobes=[];
    for(let n=-3;n<=3;n++){
      const j=Math.abs(n),a=n*.716+.07*(rand()-.5),s=sin(a),q=cos(a);
      const length=[1.225,1.085,.89,.512][j]*(.97+.06*rand());
      const bow=(rand()-.5)*.20, flick=.07*sin(5*wind+phase+n)+.15*(rand()-.5);
      const breadth=[.193,.182,.145,.086][j]*(.94+.12*rand());
      function point(u,w=0) {
        const cross=bow*u*u+w;
        return project(length*s*u+q*cross,.235-length*q*u+s*cross,
          flick*u*u*u+.056*sin(PI*u)-.26*Math.abs(w));
      }
      const spine=Array.from({length:12},(_,i)=>point(i/11));
      const sides=[];
      for(const sign of [-1,1]){
        const valley=n+sign*.5;
        const inset=[.345,.293,.20,.084][Math.abs(valley)-.5];
        const v=valley*.716;
        const side=[root,project(inset*sin(v),.235-inset*cos(v),-.012)];
        const teeth=[];
        const count=j===3?4:7;
        const width=u=>breadth*pow(Math.max(0,sin(PI*pow(u,1.08))),.91)*(1.12-.37*u);
        for(let i=0;i<count;i++){
          const u=.337+.535*(i+.27*rand())/count;
          const w=sign*width(u)*(.9+.18*rand());
          const tooth=point(u+.044,w*1.09);
          side.push(point(u,w*.96),tooth,point(u+.03,w*.82));
          teeth.push([point(u-.15),point(u-.07,w*.57),tooth]);
        }
        side.push(point(.88,sign*width(.88)*.71),point(.94,sign*width(.94)*.51),point(1));
        // Dry-brush streaks follow the rib rather than the screen.
        const strokes=[];
        for(let k=0;k<13;k++){
          const u=.25+rand()*.58, w=sign*width(u)*(.12+.63*rand());
          const end=u+.018+.07*rand();
          if(r>=22)strokes.push([point(u,w),point(end,w*1.06),point(u+.01,w+.01*sign)]);
        }
        sides.push({side,sign,teeth,strokes,depth:point(.5,sign*breadth).at(-1)});
      }
      lobes.push({spine,sides,depth:spine[7][2]});
    }
    const byDepth=(a,b)=>a.depth-b.depth;
    lobes.sort(byDepth);
    for(const {spine,sides} of lobes){
      const tip=spine.at(-1);
      const wash=c.createLinearGradient(root[0],root[1],tip[0],tip[1]);
      pigment.forEach((color,i)=>wash.addColorStop([0,.28,.53,.80,1][i],color));
      const border=sides[0].side.concat(sides[1].side.slice(1,-1).reverse());
      path(border,wash,'#681521b8',Math.max(.4,r*.009));
      for(const {side,sign,teeth,strokes} of sides.sort(byDepth)){
        const edge=side[11], middle=spine[6];
        const light=Math.tanh(5*(edge[2]-middle[2]+(.55*(middle[1]-edge[1])+.22*(middle[0]-edge[0]))/r));
        const glaze=light>0?`rgba(255,176,44,${.36*light})`:`rgba(102,13,32,${-.28*light})`;
        path(side.concat(spine.slice(1,-1).reverse()),glaze);
        if(r>=22){
          for(const vein of teeth){
            path(vein,null,'#8b11185c',r*.005);
            path(vein.slice(1),null,'#ffc04a51',r*.0037);
          }
          strokes.forEach((p,i)=>path(p,i%3?'#8c122138':'#fff19a6b'));
        }
        if(glint>.03)for(let i=2;i<side.length-1;i++){
          if(side[i][1]<spine[5][1] && (side[i+1][0]-side[i][0])*sign>0)
            path([side[i],side[i+1]],null,`rgba(255,223,118,${glint})`,Math.max(1,.018*r));
        }
      }
      path(spine,null,'#75131cb8',Math.max(.38,.013*r));
      if(r>=12)path(spine.slice(1,-2),null,'#ffad34ad',Math.max(.33,.006*r));
    }
    // Keep napi's JS style getters in step with the restored native paint.
    c.fillStyle=oldFill;c.strokeStyle=oldStroke;c.restore();
  }

  return function maple(c,x,y,r,t,seed,blur=0) {
    if(!(r>0))return;
    if(blur<=0)return paint(c,x,y,r,t,seed);
    // Blur a composite once. Filtering each vein would muddy the silhouette.
    const pad=Math.ceil(1.27*r+3*blur+2);
    const sprite=createCanvas(2*pad,2*pad);
    paint(sprite.getContext('2d'),pad,pad,r,t,seed);
    c.save(); c.filter=`blur(${blur}px)`; c.drawImage(sprite,x-pad,y-pad); c.restore();
  };
})();
const mask=(()=>{
  // Cut lines follow the open air between the original silk cords and the porcelain.
  // Overlap each pivot under the knot so the outlines stay joined at subpixel scale.
  const body=new Path2D('M0 0H1024V1536H0V890H309L317 829L364 788Q337 732 324 675L321.5 654L318 644L315 623L313 601L315 583L327 576L317 565L290 570L282 579H0Z');
  const rear=new Path2D('M305 572L314 574Q311 604 313.5 626L315 641L321 654L322 667Q333 721 364 786L326 823L290 813Q281 734 286 683L284 655L293 617Z');
  const front=new Path2D('M190 578L290 578L296 567L311 574L296 610L285 648L284 675Q293 686 288 700C294 732 289 778 298 813L312 876L268 888H190Z');
  const knot=new Path2D('M264 523H342V571Q318 596 278 578L264 577Z');
  const gilding=new Path2D('M530 450C582 519 654 481 707 534C730 554 737 588 750 604C692 488 602 554 530 450Z');

  function drawPiece(c,art,clip) {
    c.save(); c.clip(clip); c.drawImage(art,0,0); c.restore();
  }

  function cord(c,art,clip,px,angle) {
    c.save();
    c.translate(px,575); c.rotate(angle); c.translate(-px,-575);
    drawPiece(c,art,clip);
    c.restore();
  }

  function response(t) {
    // The lateral pull drives the first arc. The catch at the wrist reverses it.
    const pulse=(at,width)=>Math.exp(-(((t-at)/width)**2));
    return .02*Math.sin(5*t-.42)+.154*pulse(.92,.28)-.126*pulse(1.48,.24)+.054*pulse(1.92,.23);
  }

  function glaze(c,t,angle) {
    const intensity=Math.exp(-(((t-1.39)/.24)**2));
    if(intensity<.004)return;
    const center=609+295*(t-1.39)+164*(angle+.04);
    const sun=c.createLinearGradient(center-60,494,center+60,517);
    sun.addColorStop(0,'#ff9f2200'); sun.addColorStop(.39,'#ffba5f56');
    sun.addColorStop(.49,'#fffbbbcb'); sun.addColorStop(.56,'#ffe994b8');
    sun.addColorStop(.68,'#ffc44b35'); sun.addColorStop(1,'#ff9f2200');
    c.save();
    c.globalCompositeOperation='screen'; c.globalAlpha*=.83*intensity;
    c.fillStyle=sun; c.fill(gilding);
    c.globalAlpha*=.55;
    c.beginPath(); c.moveTo(566,533); c.bezierCurveTo(603,583,651,571,693,584);
    c.strokeStyle=sun; c.lineWidth=2.4; c.stroke();
    c.restore();
  }

  return function maskMotion(c,art,t,{x,y,scale,angle}) {
    c.save();
    c.translate(x,y); c.rotate(angle); c.scale(scale,scale); c.translate(-648,-537);
    drawPiece(c,art,body);
    // The shorter tie responds first. Both hang under gravity as the mask turns.
    const plumb=-.71*angle-.025;
    const short=plumb+response(t);
    const long=plumb+response(t-.038)-.023+.006*Math.cos(7.2*t);
    cord(c,art,rear,307,short);
    cord(c,art,front,298,long);
    drawPiece(c,art,knot);
    glaze(c,t,angle);
    c.restore();
  };
})();
const breeze=(()=>{
  'use strict';
  // Wind through the two portraits. All coordinates are on the painted 1672×941 plates.
  const {sin,cos,exp,hypot,PI}=Math;
  const ink  =['#1a1116ed','#3f2018cc','#c55821a0','#ffb04cd8'];
  const gilt =['#5c2412ee','#bd5518ee','#ffbc3bee','#fff2a4ff'];
  const silk =['#4f0910ff','#9e0b10ff','#df280ee6','#ffae38dc'];
  const navy =['#0d0b20fa','#1b1a35ff','#464062ac','#e4b586c7'];

  // Arc length keeps the travel time of a gust independent of the bends along a curl.
  function lock(paint,width,dx,dy,phase,points) {
    const pts=[];
    let length=0;
    for(let i=0;i<points.length-2;i+=6) {
      const [x,y,a,b,d,e,u,v]=points.slice(i,i+8);
      const n=Math.ceil((hypot(a-x,b-y)+hypot(d-a,e-b)+hypot(u-d,v-e))/3);
      for(let j=i?1:0;j<=n;j++) {
        const s=j/n,q=1-s;
        const X=q*q*q*x+3*q*q*s*a+3*q*s*s*d+s*s*s*u;
        const Y=q*q*q*y+3*q*q*s*b+3*q*s*s*e+s*s*s*v;
        if(pts.length)length+=hypot(X-pts.at(-1).x,Y-pts.at(-1).y);
        pts.push({x:X,y:Y,l:length});
      }
    }
    for(const p of pts){
      p.u=p.l/length;
      p.r=.5*width*Math.pow(Math.max(0,sin(PI*p.u)),.62)*(1.4-.93*p.u)
        *(1+.15*sin(.057*p.l+phase)+.08*cos(.278*p.l)+.04*cos(.85*p.l+phase));
    }
    return {paint,dx,dy,phase,pts,length};
  }

  function sweep(c,t,{paint,dx,dy,phase,pts,length}) {
    const wave=pts.map(({x,y,l,u,r})=>{
      const local=t-l/620;
      const gust=exp(-((local-1.39)**2)/.32);
      const a=.64*sin(local*3.7+phase)+.25*cos(local*6.4+phase*.55)-.49*gust;
      const b=.34*sin(local*4.8+phase-.8);
      const f=u*(.68+.32*u);
      return {x:x+f*dx*(a+b),y:y+f*dy*a,r:r*(1+.14*b),l};
    });
    // Pigment follows the local normal and fans out into a few dry brush hairs.
    for(let i=0;i<wave.length;i++){
      const a=wave[Math.max(i-1,0)],b=wave[Math.min(i+1,wave.length-1)];
      const r=1/(hypot(b.x-a.x,b.y-a.y)||1);
      wave[i].nx=(a.y-b.y)*r; wave[i].ny=(b.x-a.x)*r;
    }
    function band(lo,hi,pigment,edge,shine=false) {
      const end=length*hi;
      let i=0;
      while(wave[i].l<length*lo)i++;
      const start=i;
      c.beginPath();
      for(;i<wave.length && wave[i].l<=end;i++){
        const p=wave[i],d=p.r*edge;
        c.lineTo(p.x+d*p.nx,p.y+d*p.ny);
      }
      for(i--;i>=start;i--) {
        const p=wave[i];
        const factor=shine ? .53+.29*sin(.15*p.l+phase)+.18*sin(.68*p.l) : 1;
        const d=p.r*(edge+factor*(pigment===0?-2:pigment===1?-1.69:pigment===2?-.46:-.58));
        c.lineTo(p.x+d*p.nx,p.y+d*p.ny);
      }
      c.closePath();c.fillStyle=paint[pigment];c.fill();
    }
    band(0,1,0,1);
    band(0,1,1,.92);
    band(.07,.91,2,.88,true);
    const hit=.49+.19*sin(3*t-phase);
    band(hit-.084,hit+.042,3,.95,true);
    band(hit+.06,hit+.073,3,.97,true);
    band(.68,.96,2,-.62,true);
    if(paint===silk){
      for(let stitch=.36;stitch<.8;stitch+=.045){
        band(stitch,stitch+.033,3,.22,true);
      }
    }
  }

  const ponytail=[
    lock(ink,5,17,31,.3,[418,83,379,5,258,4,189,51,142,83,101,96,59,82]),
    lock(gilt,2,26,38,.47,[383,62,302,3,220,22,148,95,87,159,49,141,22,110]),
    lock(ink,10,-23,46,.63,[342,106,218,92,219,239,114,237,55,236,24,206,-58,165]),
    lock(ink,4,-32,52,.82,[336,125,258,118,193,258,107,245,63,238,23,207,-23,201]),
    lock(ink,6,18,51,1.15,[368,185,306,329,231,454,108,463,50,468,15,424,-82,467]),
    lock(ink,13,28,64,1.44,[355,313,299,416,270,540,129,527,48,519,58,590,-39,594]),
    lock(gilt,3,28,66,1.52,[341,348,290,433,271,531,137,521,53,514,62,570,-45,585]),
    lock(ink,4,22,79,1.8,[346,309,261,505,227,511,157,550,87,589,59,637,-21,615]),
    lock(silk,11,38,67,.7,[346,211,312,282,283,417,174,410,83,405,18,342,-73,400]),
    lock(silk,4,28,53,.95,[339,217,298,338,257,421,173,409,120,401,59,386,17,383]),
    lock(ink,4,18,32,2.13,[562,468,499,534,391,505,343,545,313,570,323,616,281,624]),
    lock(ink,2,11,28,2.25,[556,464,503,515,414,517,365,543,323,565,343,618,290,634]),
    lock(ink,5,19,22,2.63,[711,118,644,228,557,204,513,263,477,311,442,319,385,340]),
    lock(gilt,2,15,17,.9,[809,113,810,44,698,8,632,52,575,90,522,76,489,118]),
    lock(ink,3,11,8,1.9,[857,138,921,162,936,206,926,236,921,260,931,278,951,268]),
  ];
  const headband=[
    lock(ink,6,-13,17,3.25,[1185,94,1266,100,1311,56,1352,58,1394,60,1401,106,1457,87]),
    lock(ink,3,-12,19,3.5,[1199,89,1262,112,1311,60,1352,65,1393,70,1404,119,1460,98]),
    lock(ink,5,19,23,3.1,[1213,87,1328,78,1330,165,1405,139,1436,127,1453,145,1450,169]),
    lock(ink,3,19,24,3.35,[1271,126,1340,157,1341,184,1382,176,1419,169,1426,199,1451,172]),
    lock(navy,14,0,10,1.6,[1378,228,1418,194,1443,202,1486,109,1520,52,1560,28,1708,75]),
    lock(navy,13,0,12,1.81,[1388,247,1458,248,1508,324,1570,343,1617,358,1653,348,1700,404]),
    lock(ink,7,19,25,3.6,[1241,315,1318,343,1370,323,1422,353,1467,378,1455,399,1503,386]),
    lock(ink,3,22,32,3.8,[1324,345,1362,367,1417,343,1451,393,1469,417,1497,421,1515,404]),
    lock(ink,4,12,17,4.1,[1251,315,1337,399,1354,465,1391,462,1411,460,1434,441,1457,467]),
    lock(ink,4,10,18,4.15,[1180,331,1203,385,1242,373,1234,429,1233,438,1229,453,1217,460]),
    lock(gilt,3,-7,14,4.4,[789,154,690,170,659,107,680,86,685,81,697,79,700,68]),
    lock(gilt,4,16,15,4.3,[745,159,645,185,662,260,596,266,576,267,554,274,557,296]),
    lock(ink,3,19,17,4.8,[744,200,670,231,624,324,667,347,690,359,716,403,679,432]),
    lock(gilt,2,16,21,4.61,[735,235,668,298,665,334,696,371,720,401,683,464,645,438]),
  ];

  // Sun catches the facets of the flower and then passes down its three hanging chains.
  const facets=[
    [448,121],[431,118],[419,135],[393,146],[404,163],
    [404,198],[377,239],[356,269],[394,243],[377,277],[378,303],
    [425,190],[417,230],[411,271],
  ];
  function pin(c,t) {
    c.globalCompositeOperation='screen';
    for(const [x,y] of facets) {
      const t0=1.58+.003*(y-118)+.002*(440-x);
      const sparkle=exp(-(((t-t0)/.115)**2))+.54*exp(-(((t-t0-.88)/.15)**2));
      c.globalAlpha=.12+.09*sin(t*4+.07*x-.04*y)+.74*sparkle;
      const cx=x+1.65*sin(3.5*t+.05*y);
      const halo=c.createRadialGradient(cx,y,.35,cx,y,13);
      halo.addColorStop(0,'#fffbd0');halo.addColorStop(.19,'#ffd25acf');
      halo.addColorStop(.54,'#f992253b');halo.addColorStop(1,'#fd631200');
      c.fillStyle=halo;c.fillRect(cx-13,y-13,26,26);
      c.fillStyle='#fff7c2';c.beginPath();c.ellipse(cx,y,1.15,2+sparkle,-.46,0,2*PI);c.fill();
    }
  }
  function kaze(c,t) {
    c.save();
    for(const hair of ponytail)sweep(c,t,hair);
    pin(c,t);
    c.restore();
  }
  function ren(c,t) {
    c.save();
    for(const hair of headband)sweep(c,t+.25,hair);
    c.restore();
  }
  return {kaze,ren};
})();
const portraits=(()=>{
  // The portrait stand. The near shoulder, head, mask, foreground and distance
  // live on separate planes. Rotations are about the neck or wrist, never the gate.
  'use strict';


  const {sin,cos,exp,min,max}=Math;
  const clamp=x=>max(0,min(1,x)),s=x=>(x=clamp(x),x*x*(3-2*x));
  const ease=(t,a,b)=>s((t-a)/(b-a));
  const bell=(t,peak,width)=>exp(-(((t-peak)/width)**2));
  const plate=createCanvas(1672,941),g=plate.getContext('2d');
  const scarf=new Path2D('M0 785 L280 722 Q328 688 351 629 C363 592 404 598 413 582 L414 565 Q429 553 466 553 C582 548 673 590 731 656 C759 687 816 705 834 740 L877 802 L943 974 H0Z');
  function shoulder(c,art,path,dy,fadeAt,fadeTo){
    const edge=g.createLinearGradient(fadeAt,0,fadeTo,0);
    edge.addColorStop(0,'#000');edge.addColorStop(1,'#0000');
    g.clearRect(0,0,1672,941);
    g.save();g.translate(0,dy);g.clip(path);g.drawImage(art,0,0);
    g.globalCompositeOperation='destination-in';g.fillStyle=edge;
    g.fillRect(0,360,1672,635);g.restore();
    c.drawImage(plate,0,0);
  }
  function rig(c,x,y,px,py,roll){
    c.translate(x+px,y+py);c.rotate(roll);c.translate(-px,-py);
  }
  function head(c,art,f,t,k,x,y,roll){
    const px=k?665:1018,py=k?582:587;
    const q=k?1:-1;
    g.clearRect(0,0,1672,941);g.save();
    g.lineCap='round';g.lineJoin='round';
    rig(g,x,y,px,py,roll);
    g.drawImage(art,0,0);
    ink(g,f);
    (k?breeze.kaze:breeze.ren)(g,t);
    g.restore();
    g.save();
    // Feather through the depth-of-field falloff, outside the silhouette.
    const m=k?990:545;
    const wash=g.createLinearGradient(m,0,m+q*(k?147:77),0);
    wash.addColorStop(0,'#000');wash.addColorStop(1,'#0000');
    g.globalCompositeOperation='destination-in';g.fillStyle=wash;g.fillRect(0,0,1672,941);
    g.restore();
    c.drawImage(plate,0,0);
  }
  function kaze(c,A,t){
    const raise=ease(t,.81,1.8),relax=ease(t,1.92,2.59),smile=ease(t,2.24,3.35);
    const hitch=bell(t,.535,.172),breath=bell(t,1.74,.47);
    const roll=.023+.012*hitch-.061*raise+.026*relax-.008*smile;
    const dx=-2.7*hitch+4.6*raise+2*smile,dy=6+2*hitch-10*raise+3.3*relax;
    c.drawImage(A.kaze,0,0);
    head(c,A.kaze,72+min(83,Math.round(t*24)),t,true,dx,dy,roll);
    shoulder(c,A.kaze,scarf,-5.6*breath+2.6*relax,625,756);
    // Held for a breath, then rotated out from her cheek and lowered at the elbow.
    const pull=ease(t,.39,1.37),lower=ease(t,1.01,2.64);
    const reach=pull*228+lower*66+22*bell(t,1.53,.44);
    const fall=lower*1046-28*bell(t,.89,.266);
    const x=849+reach+2*sin(t*3.3)+4*hitch,y=262+fall+26*pull+2*cos(3*t)-2*hitch;
    const angle=-.12-.046*bell(t,.83,.29)+.073*pull+.34*lower+.04*bell(t,1.72,.31);
    return {x,y,angle,scale:.722+.045*pull,shade:1-.91*pull};
  }
  function ren(c,A,t){
    // His gaze settles before he dips his head. The shoulder drops on the exhale.
    const first=ease(t,.05,.4),answer=ease(t,.4,.9),release=ease(t,.92,1.78);
    const breathe=ease(t,.84,1.95);
    const roll=.013-.009*first-.068*answer+.061*release;
    const x=4-6*first-4*answer+3*release,y=-1+1.2*first+5*answer-4.2*release+3*breathe;
    c.drawImage(A.ren,0,0);
    head(c,A.ren,156+min(59,Math.round(t*24)),t,false,x,y,roll);
  }
  return {kaze,ren,mask,head,shoulder,scarf};
})();
let c,A;
const {sin,cos,PI,exp,sqrt,pow,abs,max,min}=Math;
const W=1672,H=941,CX=W/2,CY=H/2;
const clamp=x=>min(1,max(x,0)),lerp=(a,b,k)=>a+(b-a)*k;
function s(x){x=clamp(x);return x*x*(3-2*x)}
const ease=(t,a,b)=>s((t-a)/(b-a));
let seed=1997;
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const flecks=Array.from({length:2200},()=>[rnd(),rnd(),rnd(),rnd(),rnd()]);
function camera(x,y,scale,angle=0){
  c.save();c.translate(CX,CY);c.rotate(angle);c.scale(scale,scale);c.translate(-x,-y);
}
function plate(a,x,y,z,roll=0,ax=0,ay=0){
  c.save();c.translate(x,y);c.rotate(roll);c.scale(z,z);c.drawImage(A[a],-ax,-ay);c.restore();
}
function tint(x,y,w,h,color){
  const grad=c.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,color);grad.addColorStop(1,'rgba(255,165,50,0)');
  c.save();c.translate(x,y);c.scale(w,h);c.fillStyle=grad;c.beginPath();c.arc(0,0,1,0,2*PI);c.fill();c.restore();
}
function curve(pts,color,width){
  c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=6)c.bezierCurveTo(...pts.slice(i,i+6));
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
// Airborne particles sit at different depths. Keep an unobstructed line between eyes.
function air(t,strength=1){
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<84;i++){
    const [u,v,p,j]=flecks[i],z=1+3*j;
    const x=(u*2200+2200-38*z*t+26*sin(t*1.15+24*p))%2200-160;
    const y=v*1150-96+28*sin(t*1.2+i)+13*t;
    c.globalAlpha=strength*(.09+.31*p)*(.5+.5*sin(i+t*2));
    c.fillStyle='#ffdf83';c.beginPath();c.arc(x,y,z*.53,0,PI*2);c.fill();
  }
  c.restore();
}
// Project passing wave crests and specular flashes over the painted base.
function sunpath(t,horizon,foot,sunx,width,soft=false){
  c.save();c.beginPath();c.rect(0,horizon,W,foot-horizon);c.clip();
  c.globalCompositeOperation='screen';
  for(let i=0;i<(soft?550:2100);i++){
    const [ux,uy,phase,light,size]=flecks[i],d=uy*.9+.1;
    const x=ux*W+12*d*sin(1.8*t+phase*31),y=lerp(horizon,foot,uy)+3*d*sin(t*3.3-uy*34+phase*7);
    const slope=sin(uy*41+ux*14+t*3.15+phase*13)+.57*sin(ux*13-uy*87+t*6.41);
    const spec=pow(max(0,1-abs(slope-.27)),4);
    const falloff=exp(-(((x-sunx)/(width*(.66+d)))**2));
    const a=(.07+.93*falloff)*spec*(.22+.78*light);
    if(a<.025)continue;
    const l=(.7+size)*(.5+d)*(soft?7:10);
    c.globalAlpha=a*.87;
    if(soft){
      tint(x,y,l*1.7,l*1.45,'#ffdf82');
    }else{
      c.fillStyle=i%3?'#ffde78':'#fff6cc';
      c.beginPath();c.moveTo(x-l,y+.6);c.lineTo(x-l*.25,y-1.3);c.lineTo(x+l,y-1);c.lineTo(x+l*.28,y+1.7);c.fill();
      if(a>.38){tint(x,y,2*l,l,'#ffab3999');c.fillStyle='#ffe59b';c.fillRect(x-.65,y-7*a,1.3,14*a)}
    }
  }
  c.restore();
}
function drift(t,spec){
  for(const [x,y,dx,dy,r,phase,blur] of spec){
    const a=sin(t*2.7+phase),b=sin(phase+t*1.65);
    leaf(c,x+t*dx+r*1.4*a,y+t*dy+r*1.15*b,r,t,phase,blur);
  }
}
function fade(t){
  const v=c.createRadialGradient(CX,407,240,CX,435,1040);
  v.addColorStop(0,'rgba(0,0,10,0)');v.addColorStop(.69,'rgba(18,0,18,.039)');v.addColorStop(1,'rgba(28,7,13,.22)');
  c.fillStyle=v;c.fillRect(0,0,W,H);
  c.globalAlpha=1-ease(t,0,.48)*(1-ease(t,43.10,43.96));
  c.fillStyle='#0b0e16';c.fillRect(0,0,W,H);c.globalAlpha=1;
}
function rail(t){
  const u=t/3;
  camera(800+u*43,450+28*u,1.14+.075*u,.009*sin(1.7*t));
  // Shore stays still as the hull rocks up and down underneath the camera.
  c.save();c.beginPath();c.rect(0,0,W,646);c.clip();
  c.translate(-17*t,9*sin(1.9*t));c.drawImage(A.rail,0,0);
  sunpath(t,372,645,248,303,true);c.restore();
  c.drawImage(A.rail,0,631,W,310,0,631,W,310);
  // Break the join in the defocused water above the rail.
  c.save();for(let y=594;y<631;y++){c.globalAlpha=(y-594)/37;c.drawImage(A.rail,0,y,W,1,0,y,W,1)}c.restore();
  const arrive=1-ease(t,.38,1.38);
  const r1=t-1.75,r2=t-2.25;
  const fall=(t,start,end,h)=>h*(1-clamp((t-start)/(end-start))**2);
  const rebound=(t,at,end,h)=>h*(1-(1-clamp((t-at)/(end-at)))**2);
  let lift;
  if(t<1.75)lift=635*arrive+fall(t,1.49,1.75,120);
  else if(t<2.25)lift=rebound(t,1.75,2.01,99)*fall(t,2.04,2.25,1);
  else lift=rebound(t,2.25,2.39,27)-23*ease(t,2.39,2.69);
  const sway=11*sin(3*t)+arrive*420;
  const x=780+sway+.2*lift,y=669-lift;
  c.save();c.beginPath();c.rect(0,649,W,H);c.clip();
  c.globalAlpha=.09+.8*exp(-lift/54);
  tint(x+80,665,377,45,'#28101a');tint(x+9,664,161,17,'#1a0711');c.restore();
  const rot=.00106*min(lift,200)-.021+.13*arrive;
  // Anchor the revised fist at the low point of the curled knuckles.
  plate('fist',x,y,.845,rot,378,926);
  c.save();c.globalCompositeOperation='screen';
  tint(157,110,700,780,'#ff943342');
  for(const impact of [r1,r2])if(impact>=0&&impact<.31){
    for(let i=0;i<13;i++){
      const [d,f,k]=flecks[i],a=impact;
      c.globalAlpha=(1-a/.31)*.62;
      c.fillStyle='#ffeb9f';c.beginPath();c.arc(x+320*(d-.5)+a*(d-.5)*460,656-310*a*f+890*a*a,1+1.3*k,0,6.29);c.fill();
    }
  }
  c.restore();air(t,.6);c.restore();
}

function courier(t){
  const u=ease(t,0,3.5);
  camera(794+58*u,391-14*u,1.29+.139*u,-.006+.003*u);
  const pose=portraits.kaze(c,A,t);
  c.save();c.beginPath();c.rect(940,560,740,420);c.clip();sunpath(t+3,560,940,1225,200,true);c.restore();
  c.save();c.globalCompositeOperation='screen';
  tint(1192,302,365,327,'#ffb53949');
  c.restore();
  c.save();c.globalAlpha=pose.shade;
  tint(pose.x-69,pose.y+92,273,399,'#42142b9c');c.restore();
  portraits.mask(c,A.mask,t,pose);
  air(t+6,.55);
  drift(t,[[1650,185,-218,141,15,9,1.7],[1370,0,-93,111,9,7,1.3],[479,284,-277,250,61,8,7]]);
  c.restore();
}
function brother(t){
  const u=ease(t,0,2.5);
  camera(873+19*u,404-15*u,1.298+.125*u,.003*sin(2.25*t));
  portraits.ren(c,A,t);
  c.save();c.globalCompositeOperation='screen';
  tint(335,178,612,688,'rgba(255,173,62,'+(.17+.06*cos(2.9*t))+')');c.restore();
  air(t+11,.55);
  drift(t,[[460,85,-164,218,20,14,2],[1745,316,-152,160,25,8,2.5],[1328,1071,-436,-68,62,17,7]]);
  c.restore();
}
function seabirds(t){
  for(let i=0;i<7;i++){
    const x=468+t*66-i*41,y=212+15*i-44*sin(i*2)-18*t;
    const wing=10*sin(6*t+i*2),W=12+5*cos(i);
    curve([x-W,y-wing,x-W*.7,y-wing-3,x-2,y+wing*.3-2,x,y+2,x+3,y-4,x+W*.64,y-wing*.94-4,x+W,y-wing*.94], '#573230c4',1.8);
  }
}
function harbor(t){
  const u=t/4,settle=1-(1-u)**2;
  camera(854-22*settle,442+25*settle,1.157-.119*settle);
  c.drawImage(A.bay,0,0);
  sunpath(t+9,478,940,707,245);seabirds(t);
  c.save();c.globalCompositeOperation='screen';tint(737,245,316,275,'#ffc3575c');c.restore();
  drift(t,[[1001,126,-72,54,11,3,.5],[1467,165,-153,98,12,6,.7],[1000,262,-130,68,6,7,.4],[810,156,-92,113,8,8,.3]]);
  // The hull settles on an incoming wave. The foreground courier is planted on the dock.
  const bow=1370-107*settle+8*cos(t*2.4),yy=279-28*settle+13*sin(t*2.35);
  plate('boat',bow,yy,.762-.065*settle,.019*sin(t*1.62)-.026,425,409);
  plate('back',373+49*settle,378+8*sin(t*1.3)+67*settle,.744-.236*settle,-.022+.023*ease(t,.15,1.9),894,166);
  c.save();c.globalCompositeOperation='screen';tint(702,291,748,652,'#ff932221');c.restore();
  drift(t,[[1160,111,-195,140,16,15,1.4],[623,-221,-225,243,39,4,3],[1638,-92,-194,148,23,23,1.4],
    [1945,520,-312,221,48,34,4],[2331,-440,-472,269,64,13,6],[942,-128,-135,112,15,18,.8],[1890,242,-217,135,19,29,1]]);
  air(t+15,.77);
  c.restore();
}

function set(ctx,art){
  c=ctx; A=art;
  c.scale(1280/W,720/H);c.lineCap='round';c.lineJoin='round';
  c.fillStyle='#10101a';c.fillRect(0,0,W,H);
}
const assets=["fist","rail","mask","kaze","ren","boat","back","bay","ship","tempest","watch","offer","reach","send","bell","embrace","together","cloud","faces","eyes"];
globalThis.KazeFilm={assets,set,createCanvas,ink,portraits,breeze,leaf,camera,plate,tint,curve,air,sunpath,drift,fade,rail,courier,brother,harbor,seabirds,ease,clamp,lerp,flecks};
})();
