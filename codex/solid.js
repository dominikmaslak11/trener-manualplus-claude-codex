'use strict';
// Rzut równoległy z własnym buforem głębokości. Bez WebGL i bez zegara w spoczynku.
const Solid=(()=>{
  let yaw=.56, tilt=.23, drag=null, cached=null, repaint=null, last=0, frames=0;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  let buffer=null, surface=null, mesh=null;
  const little=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
  function raster(ctx,w,h,opt,scale) {
    const {m}=opt, R=m.x/2, L=m.l, jaw=Math.min(8,R*.28),
      sy=Math.sin(yaw),cy=Math.cos(yaw),st=Math.sin(tilt),ct=Math.cos(tilt),
      k=Math.min((w-54*scale)/(Math.abs(cy)*(L+11)+2*(R+jaw)*Math.abs(sy)),
                 (h-64*scale)/(2*(R+jaw)+(L+11)*Math.abs(sy*st)))*(opt.zoom||1),
      center=m.k-(L+7)/2-(opt.dx||0),
      live=scale<1;
    if (!buffer||buffer.w!==w||buffer.h!==h) {
      const data=ctx.createImageData(w,h);
      buffer={w,h,data,color:new Uint32Array(data.data.buffer),zbuf:new Float32Array(w*h)};
    }
    const {color,data,zbuf}=buffer;
    color.fill(0);zbuf.fill(-Infinity);
    function project(z,u,v) {
      z-=center;
      const d=z*sy-u*cy;
      return [w/2+k*(z*cy+u*sy),h/2+k*(v*ct+d*st+(opt.dy||0)),d*ct-v*st];
    }
    function triangle(a,b,c,rgb) {
      const ax=a[0],ay=a[1],bx=b[0]-ax,by=b[1]-ay,cx=c[0]-ax,cy=c[1]-ay,
          det=bx*cy-cx*by;
      if (Math.abs(det)<.00001) return;
      // Wypełniaj odcinki między krawędziami, bez sprawdzania pustych pikseli
      // prostokąta otaczającego długi, wąski trójkąt.
      const dz=b[2]-a[2],ez=c[2]-a[2],sx=(cy*dz-by*ez)/det,sy=(bx*ez-cx*dz)/det;
      const r=clamp(Math.round(rgb[0]),0,255),g=clamp(Math.round(rgb[1]),0,255),blue=clamp(Math.round(rgb[2]),0,255);
      const pixel=little ? (255<<24)|(blue<<16)|(g<<8)|r : (r<<24)|(g<<16)|(blue<<8)|255;
      if (a[1]>b[1]) {const tmp=a;a=b;b=tmp}
      if (b[1]>c[1]) {const tmp=b;b=c;c=tmp}
      if (a[1]>b[1]) {const tmp=a;a=b;b=tmp}
      const top=Math.max(0,Math.ceil(a[1])),bottom=Math.min(h-1,Math.floor(c[1]));
      if (bottom<top) return;
      const ac=(c[0]-a[0])/(c[1]-a[1]),ab=(b[0]-a[0])/(b[1]-a[1]||1),
            bc=(c[0]-b[0])/(c[1]-b[1]||1);
      for(let y=top;y<=bottom;y++){
        const x1=a[0]+(y-a[1])*ac;
        const x2=y<b[1]||c[1]===b[1]?a[0]+(y-a[1])*ab:b[0]+(y-b[1])*bc;
        const left=Math.max(0,Math.ceil(Math.min(x1,x2)-1e-6)),right=Math.min(w-1,Math.floor(Math.max(x1,x2)+1e-6));
        let depth=a[2]+(left-a[0])*sx+(y-a[1])*sy;
        for(let i=y*w+left,end=y*w+right;i<=end;i++,depth+=sx) {
          if (depth>=zbuf[i]) {zbuf[i]=depth;color[i]=pixel}
        }
      }
    }
    function quad(a,b,c,d,color) { triangle(a,b,c,color); triangle(a,c,d,color) }
    const N=live?24:48, angles=Array.from({length:N+1},(_,i)=>(i/N-.5)*Math.PI*1.5),
      cos=angles.map(Math.cos),sin=angles.map(Math.sin);
    const point=(z,r,j)=>project(z,r*cos[j],r*sin[j]);
    const metal=(q,f=1)=>[f*q*.87,f*q,f*(q+16)];
    const shade=angles.map((a,i)=>{
      const b=(a+(angles[i+1]||a))/2, light=-.65*Math.cos(b)-.76*Math.sin(b);
      return metal(115+60*light+75*Math.max(0,light)**12);
    });
    function cap(z,a,b,which=1) {
      if(b<=a) return;
      for(let j=0;j<N;j++){
        const color=metal(170+25*Math.sin(2*angles[j])+(j%2?2:-2),which);
        quad(point(z,a,j),point(z,b,j),point(z,b,j+1),point(z,a,j+1),color);
      }
    }
    function sweep(a,b,one,two) {
      for(let side=0;side<2;side++) {
        const p=one[side],q=two[side];
        if(!p&&!q) continue;
        const slope=(q-p)/(b-a);
        for(let j=0;j<N;j++){
          const color=side===0?metal(80+38*sin[j]):Math.abs(slope)>.04?
            metal(139+45*(slope-cos[j]-sin[j])/Math.hypot(1,slope)):shade[j];
          quad(point(a,p,j),point(a,p,j+1),point(b,q,j+1),point(b,q,j),color);
        }
      }
      for(const j of [0,N]) quad(point(a,one[0],j),point(a,one[1],j),
        point(b,two[1],j),point(b,two[0],j),j?[128,182,193]:[188,224,225]);
    }
    // Chwyt z trzema szczękami. W części uchwytu pozostawiamy pełny korpus.
    const left=m.k-L;
    for(let i=0;i<60;i++){
      const angle=i*Math.PI/30, next=(i+1)*Math.PI/30;
      const p=(z,r,a)=>project(z,r*Math.cos(a),r*Math.sin(a));
      const radius=R+1.6*jaw;
      quad(p(left-8,radius,angle),p(left-8,radius,next),p(left,radius,next),p(left,radius,angle),metal(74-33*Math.sin(angle)));
      for(const z of [left-8,left]) triangle(project(z,0,0),p(z,radius,angle),p(z,radius,next),metal(78));
    }
    for(let a=0;a<3;a++){
      const j=a*Math.PI*2/3-.16;
      const v=[];
      for(let z of [left,m.chuck]) for(let r of [R,R+jaw]) for(let u of [-jaw*.72,jaw*.72])
        v.push(project(z,r*Math.cos(j)-u*Math.sin(j),r*Math.sin(j)+u*Math.cos(j)));
      for(let [i,l,n,p,g] of [[0,1,3,2,114],[0,2,6,4,91],[1,3,7,5,104],[2,3,7,6,153],[4,5,7,6,126]])
        quad(v[i],v[l],v[n],v[p],metal(g));
    }
    // Dokładne granice rowków, rzadsza siatka na łukach, pojedynczy pas na walcu.
    const step=Math.max(1,Math.floor(m.n/(live?180:Math.max(230,Math.min(w,560)))));
    if (!mesh||mesh.m!==m||mesh.rev!==m.revision||mesh.step!==step) {
      const ids=new Set([0,m.n-1]);
      for(let j=0;j<m.n;j+=step) ids.add(j);
      for(const slot of m.slots) {
        const j=Lathe.ix(slot.z)-m.lo;
        if(j>0&&j<m.n){ids.add(j-1);ids.add(j)}
      }
      for(let j=0;j<m.n;j+=step) {
        const end=Math.min(m.n-1,j+step);
        if ((m.out[j]<=m.inside[j])===(m.out[end]<=m.inside[end])) continue;
        for(let i=j;i<end;i++) if ((m.out[i]<=m.inside[i])!==(m.out[i+1]<=m.inside[i+1])) {
          ids.add(i);ids.add(i+1);
        }
      }
      const rows=[];
      for (const i of [...ids].sort((a,b)=>a-b)) {
        const spans=Lathe.bands(m,i), z=(m.lo+i)*Lathe.H;
        const same=r=>r&&spans.length===r.spans.length&&spans.every(([a,b],n)=>a===r.spans[n][0]&&b===r.spans[n][1]);
        if(same(rows.at(-2))&&same(rows.at(-1))) rows.pop();
        rows.push({spans,z});
      }
      mesh={m,rev:m.revision,step,rows};
    }
    const rows=mesh.rows;
    function exposed(z,face,against){
      for(const [a,b] of face) {
        let start=a;
        for(const [u,v] of against){
          if(v<=start||u>=b) continue;
          cap(z,start,Math.min(u,b));
          start=Math.max(start,v);
        }
        cap(z,start,b);
      }
    }
    let prev={spans:[],z:left};
    for (const row of rows) {
      if(row.spans.length===prev.spans.length){
        row.spans.forEach((span,i)=>sweep(prev.z,row.z,prev.spans[i],span));
      } else {
        exposed(prev.z,prev.spans,row.spans);
        exposed(row.z,row.spans,prev.spans);
      }
      prev=row;
    }
    exposed(prev.z,prev.spans,[]);
    frames++;
    return {data,project,k};
  }
  function draw(canvas,opt) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return;
    if(canvas.width!==w) canvas.width=w;
    if(canvas.height!==h) canvas.height=h;
    const scale=(opt.live||drag)&&typeof document!=='undefined'?Math.min(.76,Math.sqrt(60000/(w*h))):1;
    const W=Math.round(w*scale),H=Math.round(h*scale);
    const ctx=canvas.getContext('2d'),key=[w,h,scale,opt.m.revision,yaw,tilt,opt.zoom,opt.dx,opt.dy].join('/');
    const stamp=[key,opt.tip?.z,opt.tip?.r,opt.tool?.type,opt.tool?.t].join('/');
    if(canvas._solid?.m===opt.m&&canvas._solid.stamp===stamp) return;
    canvas._plot=null;
    if(cached?.m!==opt.m || cached.key!==key) {
      cached={m:opt.m,key,...raster(ctx,W,H,opt,scale)};
      last=performance.now();
    }
    if (scale===1) ctx.putImageData(cached.data,0,0);
    else {
      surface??=document.createElement('canvas');
      if(surface.width!==W) surface.width=W;
      if(surface.height!==H) surface.height=H;
      surface.getContext('2d').putImageData(cached.data,0,0);
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(surface,0,0,w,h);
    }
    canvas._solid={m:opt.m,stamp};
    if(opt.tip&&opt.tool) {
      const t=opt.tool,p=opt.tip;
      const [x,y]=cached.project(p.z,0,p.r);
      const u=clamp(cached.k/scale,1.3,6);
      ctx.save();ctx.translate(x/scale,y/scale);
      ctx.rotate(t.type===6?-1.35:[5,7].includes(t.type)?-2.7:-.27);
      ctx.scale(u,u);
      ctx.fillStyle='#445766';ctx.fillRect(1,3,6,18);
      ctx.fillStyle='#7d93a3';ctx.fillRect(1,3,1.5,18);
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(7,1.5);ctx.lineTo(7.5,8);ctx.lineTo(1,6.5);ctx.closePath();
      ctx.fillStyle='#f8ba44';ctx.fill();ctx.lineWidth=.25;ctx.strokeStyle='#604514';ctx.stroke();
      ctx.beginPath();ctx.arc(4,4,1.1,0,7);ctx.fillStyle='#684919';ctx.fill();ctx.restore();
    }
    ctx.font='bold 12px monospace';ctx.fillStyle='#9fbdce';
    ctx.fillText('PRZEKRÓJ ¾    ·    przeciągnij, aby obrócić',12,h-11);
    if(opt.tool) ctx.fillText('T'+opt.tool.t,12,22);
  }
  function refresh(){
    if(repaint!=null) return;
    repaint=setTimeout(()=>{
      repaint=null;
      if(paint?.solid && $('graph')) draw($('graph'),paint);
    },Math.max(0,30-performance.now()+last));
  }
  function bind(work) {
    work.addEventListener?.('pointerdown',e=>{
      if(!paint?.solid || e.target.id!=='graph'||drag || e.button!==0) return;
      e.preventDefault();
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw,tilt};
      work.setPointerCapture(e.pointerId);
    });
    work.addEventListener?.('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId||!paint?.solid) return;
      yaw=drag.yaw+(e.clientX-drag.x)*.011;
      tilt=clamp(drag.tilt+(e.clientY-drag.y)*.009,-1.34,1.34);
      refresh();
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])
      work.addEventListener?.(event,e=>{if(e.pointerId===drag?.id) {drag=null;refresh()}});
  }
  return {draw,bind,get frames(){return frames},get angle(){return [yaw,tilt]}};
})();
