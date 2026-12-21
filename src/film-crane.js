// Ren's letter. A folded paper model in nose-to-tail units. X points at the bill,
// Y is up and Z points towards the right wing. Each hinge turns about a local X axis.
(() => {
  'use strict';
  const {sin,cos,abs,min,max,hypot,round,floor,ceil,PI}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=x=>max(0,min(1,x));

  // Fibres, plant fragments and hammer marks are stationary in the paper,
  // including when a wing is nearly edge-on. One sheet serves both films.
  let grain;
  function paper(){
    const a=new Float32Array(512*512);
    let seed=401;
    const n=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<a.length;i++)a[i]=9*(n()+n()-1);
    for(let i=0;i<2450;i++){
      const x=512*n(),y=512*n(),radius=1+14*n()**2;
      const pigment=(n()-.59)*16;
      for(let v=-radius;v<radius;v++)for(let u=-radius;u<radius;u++){
        const k=1-(u*u+v*v)/(radius*radius);
        if(k>0)a[((round(y+v)&511)<<9)+(round(x+u)&511)]+=pigment*k;
      }
    }
    for(let i=0;i<11000;i++){
      const x=512*n(),y=512*n(),theta=PI*n(),len=2+25*n()**5;
      const ink=(n()-.54)*(n()<.045?164:38);
      for(let j=0;j<len;j++){
        const u=round(x+j*cos(theta)),v=round(y+j*sin(theta)+.26*sin(j*.7));
        a[((v&511)<<9)+(u&511)]+=ink*(1-j/len);
      }
    }
    grain=a;
  }

  // Rasterise the handful of overlapping paper folds in a small local depth
  // buffer. A painter's sort flips the long wing through the neck in a bank.
  let tile,pixels,depth,stride=0;
  function surface(c,w,h){
    if(w>stride||h>tile.height||stride*tile.height>max(90000,w*h*3)){
      stride=ceil(w/128)*128;
      const rows=ceil(h/128)*128;
      tile=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(stride,rows):
        typeof document!=='undefined'?document.createElement('canvas'):new c.canvas.constructor(stride,rows);
      tile.width=stride;tile.height=rows;
      pixels=tile.getContext('2d').createImageData(stride,rows);
      depth=new Float32Array(stride*rows);
    }
    depth.fill(-10,0,h*stride);
    // Filtering can sample beyond the source rectangle. Clear the whole
    // reused tile so a larger bird cannot bleed into the next shot on seek.
    pixels.data.fill(0);
    if(!grain)paper();
  }

  function draw(c,{x,y,span,yaw=0,pitch=0,roll=0,flap=0,light=1,time=0}){
    if(!(span>0))return;
    const matrix=c.getTransform(),scale=hypot(matrix.a,matrix.b);
    const unit=round(min(1100,max(80,span*scale*1.28)));
    const sy=sin(yaw),cy=cos(yaw),sp=sin(pitch),cp=cos(pitch),sr=sin(roll),cr=cos(roll);
    const eye=.206,ce=cos(eye),se=sin(eye);
    const paperLight=clamp(light),grainStrength=min(1,unit/580),faces=[],vertices=[];
    const sunX=-.46+.06*sin(time*1.32),sunY=.83;
    // The projected model carries its own ink coordinates. The camera looks
    // down slightly so that folded shoulders read even in the side view.
    function v(a,b,z=0,u=a,t=b+.45*z){
      const h=b*cr-z*sr,d=b*sr+z*cr;
      const forward=a*cp-h*sp,up=a*sp+h*cp;
      const across=forward*cy-d*sy,near=forward*sy+d*cy;
      const high=up*ce-near*se,deep=up*se+near*ce;
      const f=unit/(1-deep/5.8);
      const point={x:f*across,y:-f*high,z:deep,u,t};
      vertices.push(point);
      return point;
    }

    // Edge bits mark the creased sides opposite each vertex. A split across
    // the interior of a flat quadrilateral leaves no false diagonal mark.
    const face=(...args)=>faces.push(args);
    function raster(a,b,d,bias=0,edges=7,material=''){
      const dx=b.x-a.x,dy=b.y-a.y,ex=d.x-a.x,ey=d.y-a.y;
      const area=dx*ey-dy*ex;
      if(abs(area)<.05)return;
      const ix=ey/area,iy=-ex/area,jx=-dy/area,jy=dx/area;
      const da=b.z-a.z,db=d.z-a.z;
      const nx=-unit*(ix*da+jx*db),ny=unit*(iy*da+jy*db),norm=hypot(nx,ny,1);
      const lit=clamp(.52+.48*(sunX*nx+sunY*ny+.15)/norm+bias);
      const hot=clamp((lit-.52)*1.95);
      const shade=clamp(lit*1.84);
      const r0=104+128*shade+23*hot,g0=77+106*shade+68*hot,b0=103+33*shade+90*hot;
      const ai=edges&1?1/hypot(ix+jx,iy+jy):1e6;
      const bi=edges&2?1/hypot(ix,iy):1e6;
      const di=edges&4?1/hypot(jx,jy):1e6;
      const left=max(0,floor(min(a.x,b.x,d.x))),right=min(w,ceil(max(a.x,b.x,d.x)));
      const top=max(0,floor(min(a.y,b.y,d.y))),bottom=min(h,ceil(max(a.y,b.y,d.y)));
      const line=max(.65,unit*.00138);
      for(let row=top;row<bottom;row++){
        let i=(left+.5-a.x)*ix+(row+.5-a.y)*iy,j=(left+.5-a.x)*jx+(row+.5-a.y)*jy;
        let p=row*stride+left;
        for(let col=left;col<right;col++,p++,i+=ix,j+=jx){
          const k=1-i-j;
          if(i<0||j<0||k<0)continue;
          const z=a.z+da*i+db*j;
          if(z<depth[p])continue;
          depth[p]=z;
          const u=a.u*k+b.u*i+d.u*j,t=a.t*k+b.t*i+d.t*j;
          const fibre=grain[((floor(t*824)&511)<<9)+(floor(u*824)&511)]*grainStrength;
          const edge=min(ai*k,bi*i,di*j)/line;
          const cast=clamp(1-1.49*t-1.88*abs(u));
          const occlusion=clamp(1-edge*.093)*clamp(1-.95*t);
          const pigment=fibre+17-cast*40-occlusion*23;
          let r=r0+pigment+12*cast,g=g0+pigment,bv=b0+pigment-13*cast;
          let vermilion=material==='bill'||material==='tip',gilt=false;
          if(material==='seal'){
            const r2=u*u+(t+.012)**2;
            if(r2<.00036){
              vermilion=true;
              gilt=(r2>.00023&&r2<.000285)||abs(u)<.011&&abs(t+.008+.0035*sin(u*290))<.0014;
            }
          }
          if(material==='wing'||material==='tip'){
            const band=abs(t-.41);
            gilt=band<.0028||band>.006&&band<.008;
            // Scallops of a gold wave motif just before the folded red corner.
            if(t>.364&&t<.4){
              const dist=hypot(abs(u*25-round(u*25))/25,t-.396);
              if(dist<.027&&dist>.006&&dist%.0065<.0028)gilt=true;
            }
            if(t>.24&&edge>3&&edge<4.22)gilt=true;
          }
          if(vermilion){
            r=145+lit*114+fibre;g=16+lit*42+fibre*.8;bv=21+lit*8+fibre*.6;
          }
          if(gilt||fibre>39){
            r=213+lit*39+fibre;g=101+lit*71+fibre;bv=17+lit*47+fibre;
          }
          const ink=clamp(1.24-edge+.009*fibre)*.82;
          const rim=clamp(1.22-abs(edge-1.52))*(.19+.6*lit);
          const base=.66+.34*paperLight;
          const off=p*4;
          out[off]=mix(mix(r,255,rim),76,ink)*base;
          out[off+1]=mix(mix(g,244,rim),39,ink)*base;
          out[off+2]=mix(mix(bv,172,rim),41,ink)*base+20*(1-paperLight);
          out[off+3]=255;
        }
      }
    }

    const tail=v(-.5,.24),crest=v(.312,.338),bill=v(.5,.179),chin=v(.349,.259);
    const top=v(-.019,.125),belly=v(0,-.075),stern=v(-.177,.016),chest=v(.174,.016);
    const front=v(.067,.034),rear=v(-.057,.027);
    for(const side of [-1,1]){
      const fold=v(-.128,.03,.031*side);
      face(rear,fold,tail,.11);
      face(fold,stern,tail,-.1);
      const neck=v(.133,.01,.036*side),joint=v(.33,.295,.016*side);
      face(front,neck,joint,.08,5);
      face(front,joint,crest,.08,3);
      face(neck,chest,chin,-.13,5);
      face(neck,chin,joint,-.13,3);
      face(crest,joint,bill,.06);
      face(joint,chin,bill,0,7,'bill');

      const left=v(-.101,.016,.068*side,-.101,.016),right=v(.101,.016,.068*side,.101,.016);
      face(stern,top,left,-.13);
      face(left,top,right,.04);
      face(right,top,chest,.11);
      face(stern,left,belly,-.18);
      face(left,right,belly,.06,7,'seal');
      face(right,chest,belly,-.14);

      // Four fan pleats, one hinge at the body and a second at the dog-ear.
      const angle=.489+.906*max(-1,min(1,flap))+.031*side;
      const bend=side>0?.774:.947;
      const dx=-.154-.017*side,reach=.522;
      const bases=[[-.177,.016,0],[-.101,.016,.068],[-.026,.041,.066],[.101,.016,.068],[.174,.016,0]];
      let lastRoot,lastCorner;
      const tipAngle=angle+(side>0?.36:.04);
      const tip=v(dx-(side>0?.022:0),
        .016+reach*(sin(angle)*bend+sin(tipAngle)*(1-bend)),
        side*(.068+reach*(cos(angle)*bend+cos(tipAngle)*(1-bend))),dx,.545);
      for(let n=0;n<bases.length;n++){
        const [a,b,z]=bases[n];
        const root=v(a,b,side*z,a,0);
        const cornerX=mix(a,dx,bend);
        const corner=v(cornerX,mix(b,.016+reach*sin(angle),bend),
          side*mix(z,.068+reach*cos(angle),bend),cornerX,bend*.545);
        if(n){
          const shadow=[0,-.175,.065,-.042,.14][n];
          face(lastRoot,root,corner,shadow,5,'wing');
          face(lastRoot,corner,lastCorner,shadow,3,'wing');
          face(lastCorner,corner,tip,shadow,7,side>0?'tip':'');
        }
        lastRoot=root;lastCorner=corner;
      }
    }
    // Keep the transferred area close to the silhouette, even for distant birds.
    const xs=vertices.map(q=>q.x),ys=vertices.map(q=>q.y);
    const x0=floor(min(...xs))-2,y0=floor(min(...ys))-2;
    const w=ceil(max(...xs))-x0+2,h=ceil(max(...ys))-y0+2;
    surface(c,w,h);
    const out=pixels.data;
    for(const q of vertices){q.x-=x0;q.y-=y0}
    for(const args of faces)raster(...args);
    tile.getContext('2d').putImageData(pixels,0,0);
    const s=span/unit;
    c.drawImage(tile,0,0,w,h,x+x0*s,y+y0*s,w*s,h*s);
  }
  globalThis.KazePaper={draw};
})();
