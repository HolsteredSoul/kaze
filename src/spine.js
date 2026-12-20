// The head is the root of a tapered chain. Advance the bend in body space,
// so a shoulder, a scale and its dorsal crest stay on the same vertebra.
(() => {
  'use strict';
  const {PI, sin, cos, min, max}=Math;
  const clamp=x=>max(0,min(x,1));
  const smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const TILE=184,HEIGHT=384,STRIDE=46;
  const dark='#071523';
  function paint(c,path,fill,edge,width=1){
    const p=typeof path==='string'?new Path2D(path):path;
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p)}
  }
  function gradient(c,y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  // Dorsal mane, horn, scutes and belly are lit at different angles.
  // The rounded tips of every scale point toward the tail (+X).
  function column(c,i){
    c.save();
    c.translate(35,242);
    if(i===0||i===2){
      paint(c,'M-15 -94 Q12 -125 18 -149 Q23 -173 90 -207 Q65 -181 62 -145 Q58 -106 31 -90Z',
        gradient(c,-196,104,'#fff6b9','#c88936','#892d19','#261927'),dark,3);
      paint(c,'M6 -112 Q34 -150 31 -161 Q45 -180 80 -199 L44 -166 Q36 -129 6 -112','#fff6bd');
    }
    const tuft=i%2 ? 19 : 4;
    c.save();c.translate(0,tuft);
    paint(c,'M-24 -95 Q3 -151 40 -153 Q85 -147 113 -186 C107 -137 74 -144 61 -125 Q102 -136 136 -149 Q108 -104 57 -97 L4 -80Z',
      gradient(c,-170,78,'#ffffdf','#9dd7bf','#478581','#103549'),dark,3);
    paint(c,'M-9 -112 Q24 -151 57 -149 Q85 -147 108 -177 Q96 -145 59 -138 Q18 -141 -9 -112','#fff9d6');
    paint(c,'M2 -109 C41 -161 57 -119 122 -144 Q86 -110 56 -115 Q29 -119 2 -109','#d9fff4');
    paint(c,'M1 -110 Q39 -137 67 -126 Q40 -125 1 -110','#37777b');
    c.restore();
    paint(c,'M-32 -102 Q12 -128 48 -104 L29 -86 L20 60 L48 97 Q20 118 -32 92Z',
      gradient(c,-120,232,'#ffd285','#234858','#07464c','#073040','#100f1a','#dab067'));
    paint(c,'M-31 57 Q30 61 64 54 Q75 99 38 112 Q10 122 -28 98Z',
      gradient(c,54,62,'#774724','#c68336','#eed196','#fff2be','#ba763e'),dark,3);
    paint(c,'M16 65 Q74 64 58 99 Q57 72 16 65 M21 112 Q54 110 62 88 Q57 113 21 112','#705234');
    paint(c,'M18 96 Q42 96 57 83 Q55 98 18 96','#fffadc');
    // Foreshortened rows at the two silhouettes give the skin a round section.
    const rowY=[-105,-90,-69,-43,-14,16,43,64],ink=['#114956','#236168','#268682','#137272','#145057','#114454','#123044','#0b202e'];
    for(let r=7;r>=0;r--){
      c.save();
      c.translate(r%2?9:-12,rowY[r]);c.scale(1, .57+.46*sin((r+.25)*PI/8));
      paint(c,'M-3 -18 Q35 -26 57 -14 L76 0 Q48 26 -3 18Z',
        gradient(c,-19,39,ink[r],r<5?'#165667':'#0b293a','#092238','#040e1d'),dark,2.5);
      paint(c,'M3 -18 Q33 -25 57 -14 L76 0 Q54 22 14 19 Q46 16 69 0 Q44 -22 3 -18',
        r===0||r===7||((i*7+r)%5===0)?'#f3bb60':'#7f9f91');
      paint(c,'M18 -12 Q44 -17 63 -1 L38 -8 L49 -1 Q35 -2 18 -12',
        r===0||r===2?'#90dcca':'#37828a');
      paint(c,'M35 13 Q57 8 69 0 Q57 13 35 13',r<4?'#ffdc92':'#bc8548');
      c.restore();
    }
    paint(c,'M-19 -109 Q14 -124 55 -109 Q26 -112 6 -106Z','#ffda87');
    c.restore();
  }
  function tail(c){
    c.save();c.translate(24,160);
    for(let i=-2;i<=2;i++){
      c.save();c.rotate(i*.205);c.scale(1-.1*Math.abs(i),1);
      paint(c,'M-10 -7 Q50 -58 101 -21 Q176 10 254 -41 Q192 35 117 22 Q64 13 -10 14Z',
        gradient(c,-45,75,'#ffffdf','#f0dda5','#90cbb8','#31747b','#0c303b'),dark,3);
      paint(c,'M-1 -7 Q29 -45 97 -21 Q190 6 240 -32 Q190 18 93 -8 Q56 -21 -1 -7','#fffcdb');
      paint(c,'M18 2 Q86 -8 166 13 Q126 9 18 2','#c57c24');
      c.restore();
    }
    c.restore();
  }
  let atlas;
  function bake(){
    if(atlas)return atlas;
    atlas=document.createElement('canvas');atlas.width=TILE*4+304;atlas.height=HEIGHT;
    const c=atlas.getContext('2d',{willReadFrequently:true});
    c.lineJoin='round';
    for(let i=0;i<4;i++){column(c,i);c.translate(TILE,0)}
    tail(c);
    // Cache successively filtered scales. At the tip of the tail a single
    // screen pixel may span an entire highlight, which otherwise flickers.
    atlas=[atlas];
    for(let i=1;i<=3;i++){
      const src=atlas[i-1],small=document.createElement('canvas');
      small.width=src.width/2;small.height=src.height/2;
      small.getContext('2d',{willReadFrequently:true}).drawImage(src,0,0,small.width,small.height);
      atlas.push(small);
    }
    return atlas;
  }
  const count=86;
  // Arc lengths shorten toward the tail while the diameter tapers. Angles
  // are integrated from the muzzle so no joints separate when the head lunges.
  class Spine {
    constructor(){
      this.skin=bake();
      this.bones=Array.from({length:count},(_,i)=>{
        const u=i/(count-1);
        const width=(.87+.2*sin(PI*min(1,u*3.7)))*(1-.84*u*u);
        return {width,x:0,y:0,tx:1,ty:0};
      });
    }
    pose(rootX,rootY,scale,pitch,t,flight){
      let x=rootX,y=rootY,d=0;
      for(let i=0;i<count;i++){
        const bone=this.bones[i];
        const u=i/(count-1);
        const wave=t*2.47-d*.0042;
        let angle;
        if(flight){
          // A single travelling wave. Lift the leading shoulder before
          // letting the same motion reach the hips and the plume.
          const transition=smooth(d/590);
          angle=pitch*(1-transition)+transition*((.43+.31*u)*sin(wave)+.12*sin(wave*1.66)+.06);
        }else{
          // A broad turn with the dorsal ridge on the outside. Never
          // reverse the texture direction at the bottom of the curve.
          const turn=clamp(d/885);
          angle=pitch*(1-turn)+PI*turn+sin(wave)*(.09+.49*smooth((d-480)/795));
        }
        const tx=cos(angle),ty=sin(angle);
        bone.x=x;bone.y=y;bone.tx=tx;bone.ty=ty;
        const length=STRIDE*bone.width;
        x+=tx*length*scale;y+=ty*length*scale;d+=length;
      }
    }
    draw(c,scale,t,flight,limb,parts,reach){
      const m=c.getTransform(),bones=this.bones,skin=this.skin;
      c.save();
      for(const i of [44,9]){
        const {x,y,tx,ty,width}=bones[i],s=width*scale;
        c.save();c.transform(tx*s,ty*s,-ty*s,tx*s,x,y);
        c.rotate(i===9?-.46:.4);c.scale(.86,.83);
        limb(c,parts,0,49,reach,t*1.86+i+1.5);c.restore();
      }
      for(let i=count-1;i>=0;i--){
        const {x,y,tx,ty,width}=bones[i],s=scale*width;
        const a=tx*s,b=ty*s,ox=m.a*x+m.e,oy=m.d*y+m.f;
        const pad=255*m.d*s;
        if(ox<-pad||oy<-pad||ox>1280*m.d+pad||oy>720*m.d+pad)continue;
        c.setTransform(m.a*a,m.d*b,-m.a*b,m.d*a,ox,oy);
        if(i===count-1)c.drawImage(skin[0],TILE*4,0,304,320,-97,-655,1245,1310);
        const px=m.d*s,lod=px>.55?0:px>.28?1:px>.14?2:3;
        const w=TILE>>lod;
        c.drawImage(skin[lod],(i%4)*w,0,w,HEIGHT>>lod,-35,-242,TILE,HEIGHT);
      }
      c.restore();
      // The wrist is driven from the local tangent at each girdle. Both
      // sets of claws follow the back through the turn and tuck in flight.
      for(const i of [43,8]){
        const {x,y,tx,ty,width}=bones[i],s=width*scale;
        if(x<-180||x>1450||y<-167||y>866)continue;
        c.save();c.transform(tx*s,ty*s,-ty*s,tx*s,x,y);
        if(i===43){c.scale(-1.04,1.04);c.rotate(-.23)}
        if(flight)c.rotate(-.33);
        limb(c,parts,0,62,reach,t*1.86+i);
        c.restore();
      }
    }
  }
  globalThis.KazeSpine=Spine;
})();
