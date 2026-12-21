'use strict';
// Profil szkoleniowy NC 548431-18. Punkty silnika (Z, promień), formularze (X jako Ø, Z).
const Plus = (() => {
  const G=typeof require==='function'?require('./geometry'):Geo;
  const {pt}=G, tan=a=>Math.tan(a*Math.PI/180);
  function ok(value,msg) { if (!value) throw Error(msg) }
  const names={
    shaft:'Skrawanie wzdłuż', plane:'Skrawanie plan', radial:'Przecięcie radialnie',
    axial:'Przecięcie osiowo', icpAx:'ICP osiowo', plunge:'Wcięcie plan',
    screw:'Cykl gwintu', taper:'Gwint stożkowy', api:'API-gwint',
    relief:'Podcięcie DIN 76', cutE:'DIN 509 E', cutF:'DIN 509 F',
    cutH:'Podcięcie H', cutK:'Podcięcie K', cutU:'Podcięcie U'
  };
  const has=k=>Object.prototype.hasOwnProperty.call(names,k);
  const thread=k=>['screw','taper','api'].includes(k);
  const axial=k=>['axial','icpAx','plunge'].includes(k);
  const extended=k=>['shaft','plane','axial','radial','plunge','screw'].includes(k);
  const finish=k=>['shaft','plane','radial','axial','icpAx','plunge'].includes(k);
  const titles={x1:'X1 · Ø',z1:'Z1',w:'W · kąt',b1:'B1 · −C/+R',b2:'B2 · −C/+R',
    et:'ET · wcięcie',qn:'Qn · liczba',dx:'DX · odstęp',dz:'DZ · odstęp',n:'FK · ICP',
    i:'I · X',k:'K · Z',fp:'FP · skok',gv:'GV · dosuw',ic:'IC · przejść',we:'WE · wybieg',
    p2:'P2 · plan',h:'H · wygł.',d:'D · zwoje',gk:'GK · wybieg',q:'Q · puste',b:'B · −C/+R'};
  function labels(k) {
    if (thread(k)) return {...titles,f:'F1 · skok',i:'I · dosuw'};
    if (k==='cutU') return {...titles,i:'I · Ø dna',k:'K · szer.'};
    if (k==='relief' || k.startsWith('cut')) return {...titles,i:'I · głęb.',k:'K · dł.'};
    return titles;
  }
  function fields({kind:k,ext,finish:fin}) {
    const shape=' x1 z1 x2 z2', bevel=' b1 b2 a w r', step=fin?'':' p h',
        stock=fin?'':' i k', many=' qn dx dz';
    let body;
    if (k==='shaft'||k==='plane')
      body=ext?shape+step+stock+bevel:(k==='shaft'?' x1 z2':' z1 x2')+step;
    else if (k==='axial'||k==='radial')
      body=(ext?shape+bevel+stock:' x2 z2')+(fin?'':ext?' p et':' p')+many;
    else if (k==='icpAx') body=' n'+(fin?'':' p et i k')+many;
    else if (k==='plunge') body=shape+step+(ext?stock+bevel:' a w');
    else if (thread(k))
      body=(k==='screw'?' z2':shape+' w')+(k==='api'?' we':'')+' f u i gv'+
           (k==='screw'&&!ext?'':' d ic q gk');
    else body=({relief:shape+' fp i k r w',cutE:shape+' i k r w',cutF:shape+' i k r w p2 a',
                cutH:' x1 z1 k r w',cutK:' x1 z1 i',cutU:' x1 z1 x2 i k b'})[k];
    return ('x z'+body+' t s'+(thread(k)?'':' f')).split(' ');
  }
  function tools(base) {
    base[16]={...base[10],t:16,name:'Przecinak czołowy',type:6,w:2,r:0};
    base[18]={...base[10],t:18,name:'Nóż do podcięć',w:.6,r:.1};
    base[20]={...base[8],t:20,name:'Gwint wewnętrzny',type:7};
    return base;
  }
  function initial(k,m,tab,n=1) {
    const t=tab[thread(k)?8:axial(k)?16:k==='radial'?10:k.startsWith('cut')||k==='relief'?18:6];
    const c={kind:k,x:m.x+2,z:2,x1:30,z1:0,x2:30,z2:-20,p:2,i:0,k:0,b1:0,b2:0,
      a:0,w:0,r:0,h:1,qn:1,dx:0,dz:0,et:null,t:t.t,s:t.s,f:t.f,css:+!thread(k),n};
    if (k==='plane') Object.assign(c,{x1:m.x,x2:0,z2:0});
    if (axial(k)||k==='radial') Object.assign(c,{x:20,x1:20,x2:32,z2:-5,p:null});
    if (k==='plunge') c.p=1;
    if (k==='radial') Object.assign(c,{x:m.x,z:-8,x1:m.x,z1:-8,x2:m.x-6,z2:-16});
    if (thread(k)) Object.assign(c,{x:k==='screw'?30:m.x+2,z:k==='screw'?0:2,x2:31.25,
      w:null,we:15,f:1.5,u:null,i:null,gv:0,ic:null,q:0,d:1,gk:0});
    if (k==='relief'||k.startsWith('cut')) Object.assign(c,{x2:m.x,fp:1.5,i:null,k:null,r:null,w:null,a:null,p2:null});
    if (k==='cutH'||k==='cutK'||k==='cutU') c.z1=-20;
    if (k==='cutH') Object.assign(c,{k:3,r:.4,w:15});
    if (k==='cutK') c.i=.8;
    if (k==='cutU') Object.assign(c,{i:27,k:4,b:0});
    return c;
  }
  function clean(c) {
    const keys=['kind','css',...fields(c)];
    if (extended(c.kind)) keys.push('ext');
    if (finish(c.kind)) keys.push('finish');
    if (thread(c.kind)) keys.push('inner');
    return Object.fromEntries(Object.entries(c).filter(([k])=>keys.includes(k)));
  }
  function note(c) {
    if (thread(c.kind)) return c.kind==='screw'?'F1 w mm/obr. GV 0 stały przekrój, 1 stały dosuw.':
      'X2 lub W. Założenie trenera: +W zwiększa Ø od Z1 do Z2. 1:16 ≈ 1,79°.';
    if (c.kind==='icpAx') return 'FK · kontur od jednej krawędzi rowka do drugiej. T16.';
    if (c.kind==='cutF'||c.kind==='cutK') return 'Wąskie ostrze T18. Uproszczony zarys szkoleniowy. Sprawdź resztkę.';
    if (c.kind==='relief'||c.kind.startsWith('cut')) return 'Puste I, K, R, W w DIN → tabela s. 789–790. Model szkoleniowy.';
    if (c.ext) return 'B ujemne · fazka, dodatnie · promień. A i W w stopniach.';
    return axial(c.kind)?'T16 · od ØX do ØX2. Dno na Z2. Powrót najpierw w Z.':'F6 · rozszerzenie. X jako średnica.';
  }
  // Dane liczbowe wg s. 789–790. Dla DIN 76 I to różnica średnic.
  const pitches=[.2,.25,.3,.35,.4,.45,.5,.6,.7,.75,.8,1,1.25,1.5,1.75,2,2.5,3,3.5,4,4.5,5,5.5,6];
  const diam=[.3,.4,.5,.6,.7,.7,.8,1,1.1,1.2,1.3,1.6,2,2.3,2.6,3,3.6,4.4,5,5.7,6.4,7,7.7,8.3];
  const length=[.7,.9,1.05,1.2,1.4,1.6,1.75,2.1,2.45,2.6,2.8,3.5,4.4,5.2,6.1,7,8.7,10.5,12,14,16,17.5,19,21];
  const radii=[.1,.12,.16,.16,.2,.2,.2,.4,.4,.4,.4,.6,.6,.8,1,1,1.2,1.6,1.6,2,2,2.5,3.2,3.2];
  function norm(c) {
    if (c.kind==='relief') {
      const i=pitches.indexOf(c.fp);
      ok(i>=0 || c.i && c.k && c.r && c.w,'Brak FP w tabeli. Podaj I, K, R i W.');
      return {i:c.i??diam[i],k:c.k??length[i],r:c.r??radii[i],w:c.w??30};
    }
    const j=[1.6,3,10,18,80,Infinity].findIndex(x=>c.x1<=x);
    return {i:c.i??[.1,.1,.2,.2,.3,.4][j], k:c.k??[.5,1,2,2,2.5,4][j],
      r:c.r??[.1,.2,.2,.6,.6,1][j], w:c.w??15, p2:c.p2??[.1,.1,.1,.1,.2,.3][j],a:c.a??8};
  }
  function screw(c) {
    const straight=c.kind==='screw', x1=straight?c.x:c.x1, z1=straight?c.z:c.z1, l=z1-c.z2;
    ok(l>0 && c.f>0 && c.f<=100 && x1>0,'Sprawdź długość i skok gwintu.');
    if (!straight) ok((c.x2==null)!==(c.w==null) && Math.abs(c.w??0)<60,'Podaj albo X2, albo W od −60° do 60°. Drugie pole wyczyść CE.');
    let x2=straight?x1:c.x2??x1+2*l*tan(c.w);
    const u=Math.abs(c.u??((c.inner?-.5413:.6134)*c.f)), d=c.d??1;
    ok(x2>0 && x2<=2000 && u>0 && (c.inner || 2*u<Math.min(x1,x2)),'Sprawdź głębokość gwintu i średnice.');
    ok(c.u==null || (c.inner?c.u<0:c.u>0),'U wewnątrz ujemne, na zewnątrz dodatnie. Puste pole oblicza U.');
    ok(c.kind!=='api'||c.we>0 && c.we<90 && u/tan(c.we)<=l,'WE wybiegu API między 0° a 90°.');
    ok([0,1,2,3,4,5,6].includes(c.gv) && (c.i==null||c.i>0) && (!c.ic||c.gv<=1),'Sprawdź GV, I i IC.');
    ok(Number.isInteger(d)&&d>0&&d<=16 && Math.abs(c.gk||0)<l,'Sprawdź D oraz długość wybiegu.');
    const step=c.i??u/3, n=c.ic??Math.max(1,Math.ceil((u/step)**(c.gv===0?2:1)-1e-10));
    ok(Number.isInteger(n)&&n>=1&&n<=250 && Number.isInteger(c.q??0)&&(c.q??0)>=0&&(c.q??0)<=20,'Sprawdź liczbę przejść. Limit trenera 250 i do 20 pustych.');
    const depths=[];
    for (let j=1;j<=n;j++) {
      if (c.gv===0) depths.push(u*Math.sqrt(j/n));
      else if (c.gv===1) depths.push(u*j/n);
      else if (c.gv===4) {
        const v=Math.min(u,j===1?step:2*step*Math.sqrt(j-1));
        depths.push(v);
        if (v===u) break;
      } else {
        const v=u-step*(n-j);
        if ((c.gv===2||c.gv===6) && j===n) {
          const rem=u-(depths.at(-1)||0);
          depths.push(u-rem/2,u-rem/4,u-rem/8);
        }
        depths.push(v);
      }
    }
    if (depths.at(-1)<u) depths.push(u);
    for(let i=0;i<c.q;i++) depths.push(u);
    return {x1,x2,z1,l,u,depths,pitch:c.f/d,exit:c.kind==='api'?u/tan(c.we):(c.gk||0)};
  }
  function validate(c,t,db) {
    const k=c.kind, allowed=clean(c);
    ok(Object.keys(allowed).length===Object.keys(c).length,'Nadmiarowe pola cyklu 620.');
    for (const f of ['finish','inner','ext']) if (f in c) ok(typeof c[f]==='boolean','Niewłaściwy przełącznik.');
    ok([0,1].includes(c.css)&&t&&t.t===c.t&&c.s>0&&c.f>0,'Sprawdź T, S, F.');
    for (const f of fields(c)) {
      if (c[f]===null && (thread(k)&&['x2','w','u','i','ic'].includes(f) ||
          ['relief','cutF','cutE'].includes(k)&&['i','k','w','r','p2','a'].includes(f) ||
          ['p','et'].includes(f)&&['axial','radial','icpAx'].includes(k))) continue;
      ok(Number.isFinite(c[f])&&Math.abs(c[f])<=100000,'Sprawdź pole '+f.toUpperCase()+'.');
    }
    if (thread(k)) {
      ok(t.type===(c.inner?7:2),c.inner?'Wybierz nóż do gwintu wewnętrznego T20.':'Wybierz T8 do gwintu zewnętrznego.');
      screw(c); return;
    }
    if (axial(k)) ok(t.type===6&&t.w>0&&t.w<=300&&t.r>=0&&t.r<=t.w/2,'Wybierz przecinak czołowy, np. T16.');
    else if (k==='radial'||k==='cutU') ok(t.type===3,'Wybierz przecinak radialny.');
    else ok([1,3,5].includes(t.type),'Sprawdź rodzaj noża.');
    if (c.qn!=null) ok(Number.isInteger(c.qn)&&c.qn>=1&&c.qn<=40&&
       (c.qn===1||c.dx||c.dz),'Sprawdź Qn i odstęp DX lub DZ.');
    if (c.n!=null) {
      ok(Number.isInteger(c.n)&&db[c.n],'Brak konturu ICP.');
      const g=G.solve(db[c.n].items,db[c.n].rev);
      ok(!g.error&&!g.pending&&g.segments.length,'Dokończ kontur ICP.');
    }
    for (const a of ['a','w']) if (c[a]!=null) ok(c[a]>=0 && c[a]<90,'Kąt od 0 do poniżej 90°.');
    for (const a of ['i','k','r','p2']) if (c[a]!=null) ok(c[a]>=0,'Ujemne pole '+a.toUpperCase());
    for (const a of ['p','et']) if (c[a]!=null) ok(c[a]>=.01,'Za mały dosuw '+a.toUpperCase());
    if ('h' in c) ok([0,1,2].includes(c.h),'H od 0 do 2.');
    if (k==='relief') { ok(c.fp>0,'Podaj FP.'); norm(c) }
    if (k==='axial'||k==='radial'||k==='plunge') {
      const path=grooveShape(c);
      ok(Math.abs(path.at(-1).z-path[0].z)>=t.w-1e-8,'Sprawdź szerokość noża i granice rowka.');
    }
    if(k.startsWith('cut')||k==='relief') reliefPath(c);
  }
  function shaped(points,forms) {
    let segs=[], prev=G.line(points[0],points[1]);
    for (let i=2;i<points.length;i++) {
      const next=G.line(points[i-1],points[i]), b=forms[i-2];
      if (b) {
        let [a,mid,last]=G.corner(prev,next,{k:b>0?'R':'C',b:Math.abs(b)});
        segs.push(a,mid); prev=last;
      } else { segs.push(prev); prev=next }
    }
    return G.points([...segs,prev],.0001);
  }
  // Rowek w lokalnych osiach (położenie na czole, współrzędna dna).
  function grooveShape(c) {
    const radial=c.kind==='radial', ext=c.ext||c.kind==='plunge',
          r1=(ext?c.x1:c.x)/2,r2=c.x2/2,z1=ext?c.z1:c.z;
    let [u,v,top,bottom]=radial?[z1,c.z2,r1,r2]:[r1,r2,z1,c.z2];
    let dir=Math.sign(v-u), h=top-bottom, a=h*tan(c.a||0),w=h*tan(c.w||0);
    ok(h>0&&Math.abs(v-u)>a+w && Math.min(r1,r2)>=0,'Sprawdź szerokość, głębokość i kąty rowka.');
    const lead=Math.max(Math.abs(c.b1||0),Math.abs(c.b2||0),1)+1;
    let path=shaped([pt(u-dir*lead,top),pt(u,top),pt(u+dir*a,bottom),pt(v-dir*w,bottom),
      pt(v,top),pt(v+dir*lead,top)],[c.b1,c.r,c.r,c.b2]);
    // Odrzuć pomocnicze odcinki poza łukiem lub fazą.
    return path.slice(1,-1);
  }
  function reliefPath(c) {
    const x=c.x1/2, z=c.z2, k=c.kind;
    if (k==='cutH'||k==='cutK'||k==='cutU') {
      const left=c.z1, len=k==='cutK'?c.i:c.k, bottom=k==='cutU'?c.i/2:x-(k==='cutH'?len*tan(c.w):c.i);
      ok(len>0 && bottom>0 && bottom<x && (k!=='cutU'||c.x2>c.x1),'Sprawdź wymiary podcięcia.');
      if (k==='cutU') return shaped([pt(left+len+Math.abs(c.b)+1,x),pt(left+len,x),pt(left+len,bottom),pt(left,bottom),pt(left,c.x2/2)],[c.b,0,0]);
      return shaped([pt(left+len,x),pt(left,bottom),pt(left,x+Math.max(1,c.r||0))],[c.r]);
    }
    const v=norm(c), deep=k==='relief'?v.i/2:v.i, bottom=x-deep, end=z+v.k-deep/tan(v.w);
    ok(c.x2>c.x1 && bottom>0 && deep>0 && v.w>0 && end>z && z+v.k<c.z1,'Podcięcie nie mieści się na walcu.');
    return shaped([pt(c.z1,x),pt(z+v.k,x),pt(end,bottom),pt(z,bottom),pt(z,c.x2/2)],[0,v.r,v.r]);
  }
  function turnPath(c,m) {
    const d=Math.sign(c.x2-c.x1)||1, a=c.a||0,w=c.w||0, r1=c.x1/2,r2=c.x2/2;
    if(c.kind==='plane') {
      const high=Math.max(c.z,c.z1+1,c.z2+1);
      return shaped([pt(high,r1+d*(high-c.z1)*tan(a)),pt(c.z1,r1),pt(c.z2,r2),
        pt(high,r2-d*(high-c.z2)*tan(w))],[c.b1,c.b2||c.r]);
    }
    const top=m.x/2+1;
    return shaped([pt(c.z1+(top-r1)*tan(a),top),pt(c.z1,r1),pt(c.z2,r2),
      pt(c.z2-(top-r2)*tan(w),top)],[c.b1,c.b2||c.r]);
  }
  // Wyznacz najgłębsze dostępne Z dla płaskiego ostrza o niezerowej szerokości.
  function axialCuts(c,t,path,m,move) {
    if(path[0].z>path.at(-1).z) path.reverse();
    const low=path[0].z+(c.i||0)/2,high=path.at(-1).z-(c.i||0)/2;
    const front=Math.max(m.k+2,c.z), start=path[0].r;
    ok(high-low>=t.w-1e-8 && low>=0 && high<=m.x/2+.001,'Sprawdź szerokość noża i granice na czole.');
    ok(path.every((p,i)=>!i||path[i-1].z<=p.z+.00001),'ICP osiowo wymaga monotonicznego X.');
    const shaped=path.length>4 || path.some((v,i)=>i && path[i-1].r!==v.r && path[i-1].z!==v.z);
    const step=Math.min(c.kind==='plunge'?t.w*.8:c.p||t.w*.8,t.w,shaped?.05:t.w);
    const n=Math.max(1,Math.ceil((high-low-t.w)/step));
    ok(n<2500,'Za dużo przejść. Zwiększ P.');
    for (let j=0;j<=n;j++) {
      if(j && high-low<=t.w+1e-9) break;
      const r=low+j*(high-low-t.w)/n;
      let end=-Infinity;
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],span=b.z-a.z;
        if(span<=0 || b.z<r+1e-9 || a.z>r+t.w-1e-9) continue;
        const h=v=>a.r+(b.r-a.r)*(v-a.z)/span;
        end=Math.max(end,h(Math.max(r,a.z)),h(Math.min(r+t.w,b.z)));
      }
      ok(Number.isFinite(end),'Nieciągły rowek na czole.');
      end+=c.k||0;
      if (end>=start-1e-8) continue;
      const et=(c.kind==='plunge'?c.p:c.et)||start-end;
      const passes=Math.ceil((start-end)/et-1e-10);
      ok(passes<=1000,'Za dużo wcięć ET.');
      move('rapid',pt(front,r));
      for(let i=1;i<=passes;i++){
        move('axial',pt(Math.max(end,start-i*et),r),{width:t.w});
        move('return',pt(front,r));
      }
    }
  }
  function plan(m,c,t,db,setup,start,M,move,moves) {
    validate(c,t,db);
    const k=c.kind, front=Math.max(m.k+2,c.z), safe=m.x/2+3;
    if (thread(k)) {
      const v=screw(c), sign=c.inner?-1:1;
      let clear=Math.max(safe,v.x1/2+1,v.x2/2+1);
      if (c.inner) {
        clear=Infinity;
        for(let i=Math.max(0,M.ix(c.z2)-m.lo);i<m.n;i++) if(m.out[i]>m.inside[i]) clear=Math.min(clear,m.inside[i]-1);
        ok(Number.isFinite(clear)&&clear>0,'Najpierw wykonaj otwór pod gwint.');
      }
      move('rapid',pt(front,clear),{bore:!!c.inner});
      for (const depth of v.depths) {
        move('rapid',pt(v.z1,clear),{bore:!!c.inner});
        move('return',pt(v.z1,v.x1/2-sign*depth));
        move('thread',pt(c.z2,v.x2/2-sign*depth),{cone:v,depth,inner:!!c.inner,pitch:v.pitch});
        move('return',pt(c.z2,clear));
      }
      move('return',pt(front,clear));
      return moves;
    }
    function common(o) {
      const chain=M.plan(m,{...c,...o},t,db,setup,moves.at(-1)?.path.at(-1)||start);
      ok(moves.length+chain.length<20000,'Zbyt wiele ruchów w cyklu.');
      for(const item of chain) moves.push(item);
    }
    if (axial(k)) {
      let base=k==='icpAx'?M.contour(c,db).map(p=>pt(p.r,p.z)):grooveShape(c);
      if(!c.ext&&k==='axial') {
        base[0].r=base.at(-1).r=m.k;
        ok(c.z2<m.k,'Dno rowka musi leżeć w materiale.');
      }
      for(let i=0;i<(c.qn||1);i++) axialCuts(c,t,base.map(p=>pt(p.z+i*(c.dx||0)/2,p.r+i*(c.dz||0))),m,move);
      return moves;
    }
    if (k==='radial') {
      const base=grooveShape(c);
      for(let i=0;i<c.qn;i++){
        const depth=base[0].r-Math.min(...base.map(p=>p.r));
        const count=c.et?Math.ceil(depth/c.et):1;
        ok(count<=1000,'Sprawdź ET.');
        for(let j=1;j<=count;j++) {
          const path=base.map(p=>pt(p.z+c.dz*i,Math.max(p.r,base[0].r-j*(c.et||depth))+c.dx*i/2));
          common({kind:'icpG',path});
        }
      }
    } else if (k==='shaft'||k==='plane') {
      if (!c.ext) common({kind:k==='shaft'?'long':'face',x2:k==='shaft'?c.x1:c.x2,z2:k==='plane'?c.z1:c.z2});
      else if(k==='plane'&&c.z1===c.z2&&!c.b1&&!c.b2&&!c.a&&!c.w&&!c.r)
        common({kind:'face'});
      else {
        const path=t.type===5?shaped([pt(c.z1,c.x1/2),pt(c.z2,c.x2/2),pt(c.z2,0)],[c.b2]):turnPath(c,m);
        common({kind:k==='shaft'?'icp':'icpF',path});
      }
    } else {
      const path=reliefPath(c);
      const side=k==='cutF'||k==='cutK', gap=k==='cutF'?norm(c).p2:c.i;
      const narrow=t.type===3&&t.w<=1.5&&t.r<=.2;
      if (k!=='cutK'||!narrow) common({kind:'icp',path,finish:true});
      if(side){
        const z=k==='cutF'?c.z2:c.z1, r=c.x1/2;
        if (!narrow) {
          moves.at(-1).residue={z,delta:gap*2};
        } else {
          const height=k==='cutF'?Math.min((c.x2-c.x1)/2,gap/tan(norm(c).a)):gap;
          const depth=k==='cutF'?norm(c).i:gap;
          // Ostrze wchodzi pod ściankę po obróbce walca. Najpierw powrót osiowy.
          const isK=k==='cutK', entry=isK?z:z+1;
          move('rapid',pt(entry,safe));
          move('return',pt(entry,r));
          move('flank',pt(z-gap,r-depth),{wall:z,root:r,depth,height,gap,isK});
          move('return',pt(z+1,r-depth));
          move('return',pt(z+1,safe));
        }
      }
    }
    return moves;
  }
  function execute(m,mv,t,dz,dr,min,max,M) {
    if (mv.type==='axial') {
      const lo=mv.path.at(-1).r+dr, hi=lo+mv.width;
      ok(lo>=0,'Przecinak przekroczył oś.');
      // Krawędzie zaokrąglone aproksymujemy paskami. Przy R0 jeden pełny przedział.
      const r=t.r;
      if (hi-lo>2*r) M.slot(m,min,lo+r,hi-r);
      if (r) for(let j=0;j<12;j++){
        const a=j*r/12,b=a+r/12,z=min+r-Math.sqrt(r*r-(r-(a+b)/2)**2);
        M.slot(m,z,lo+a,lo+b); M.slot(m,z,hi-b,hi-a);
      }
    } else if (mv.type==='flank') {
      // Czubek T18 wchodzi pod 45° w formie K. Druga krawędź leży o W dalej w Z.
      const wall=mv.wall+dz, low=wall-mv.gap;
      const end=wall+(mv.isK?t.w:Math.min(t.w,mv.depth));
      for(let i=Math.max(0,M.ix(low)-m.lo);i<m.n && i<=M.ix(end)-m.lo;i++){
        const z=(m.lo+i)*M.H, delta=wall-z;
        let v=mv.isK?Math.max(-mv.depth,-delta-t.w):
          delta<0?-mv.depth: -mv.depth+(mv.height+mv.depth)*delta/mv.gap;
        m.out[i]=Math.min(m.out[i],mv.root+dr+v);
      }
    } else if (mv.type==='thread'&&mv.cone) {
      const {x1,x2,z1,l,exit}=mv.cone, sign=mv.inner?-1:1;
      for(let j=Math.max(0,M.ix(min)-m.lo);j<m.n&&j<=M.ix(max)-m.lo;j++){
        const dist=z1+dz-(m.lo+j)*M.H, radius=(x1+(x2-x1)*dist/l)/2+dr;
        const phase=Math.abs(dist/mv.pitch-Math.round(dist/mv.pitch))*mv.pitch;
        const run=exit?Math.max(0,Math.min(1,(exit>0?l-dist:dist)/Math.abs(exit))):1;
        const h=mv.depth*run-Math.max(0,phase-mv.pitch/16)/tan(t.b/2);
        if(h<=0) continue;
        const v=radius-sign*h;
        if(mv.inner) m.inside[j]=Math.max(m.inside[j],v);
        else m.out[j]=Math.min(m.out[j],Math.max(0,v));
      }
    } else return false;
    return true;
  }
  return {has,names,tools,initial,fields,clean,labels,note,extended,finish,thread,axial,validate,plan,execute,norm,screw};
})();
if(typeof module!=='undefined') module.exports=Plus;
