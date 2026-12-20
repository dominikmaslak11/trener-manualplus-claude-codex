// cykle czołowe, gwint stożkowy i podcięcia 620: node test620x.js
const vm=require('vm'),fs=require('fs');
const ctx=vm.createContext({console,localStorage:{getItem:k=>k==='tokarka'?'620':null,setItem(){}},document:{body:{classList:{add(){}}},createElement:()=>({getContext:()=>({})})},module:undefined,Math,JSON,addEventListener(){} });
const src=['ctl','geom','cam','din','data','icons','machine','sim','ui','m620','m620x'].map(f=>fs.readFileSync(__dirname+'/../app/'+f+'.js','utf8').replace("'use strict';",'')).join('\n;');
vm.runInContext(src+`\n;(${body.toString()})()`,ctx);
function body(){
 let F=0;const ok=(c,n,x='')=>{console.log((c?'ok   ':'ŹLE  ')+n+(x!==''?'  '+x:''));if(!c)F=globalThis.F=F+1},P={x:200,z:100},db={tools:DATA.tools(),contours:{}},st=(X,Z,o)=>({X,Z,K:0,B:15,J:1,...o}),tg=a=>Math.tan(a*Math.PI/180),J=JSON.stringify;
 db.tools[13]={...db.tools[3],WO:7};db.tools[14]={...db.tools[10],WO:7,K:3};
 const c=(type,p,o)=>({type,p:{S:200,F:.1,...p},...o});
 const go=(L,s)=>{s=s instanceof C.Stock?s:new C.Stock(s);let pos=P,bad=0,w=[],r;for(const x of L){r=C.plan(x,db,pos,P);if(r.err)return{err:r.err+' ['+r.field+']',s};if(r.moves.some(m=>!isFinite(m.x)||!isFinite(m.z)))return{err:'NaN',s};w.push(...r.warn);bad=Math.max(bad,C.exec(s,db.tools[x.p.T],[{t:0,...pos},...r.moves]));const l=r.moves.at(-1);pos={x:l.x,z:l.z}}return{s,bad,w,end:pos,r}};
 const at=(s,z)=>s.mat(Math.floor((z-s.z0)/s.dz)).flat().map(v=>+(2*v).toFixed(2));
 const chk=(n,r,ch,e=.1)=>{if(r.err)return ok(0,n,r.err);const q=ch.map(([z,...d])=>[z,d,at(r.s,z)]);ok(r.bad<.03&&q.every(([z,d,m])=>d.length===m.length&&d.every((v,i)=>Math.abs(v-m[i])<=e)),n,'kol '+r.bad.toFixed(3)+' '+J(q)+' '+r.w)};
 const raw=st(80,60);
 chk('osiowo zwykły, od zewnątrz',go([c('recA',{X:60,Z:0,X2:40,Z2:-8,T:11})],raw),[[-.2,0,40,60,80],[-4,0,40,60,80],[-7.7,0,40,60,80],[-8.3,0,80]]);
 chk('osiowo zwykły, od środka',go([c('recA',{X:40,Z:0,X2:60,Z2:-8,T:11})],raw),[[-4,0,40,60,80],[-8.3,0,80]]);
 {const a=C.plan(c('recA',{X:40,Z:0,X2:60,Z2:-8,T:11}),db,P,P).moves.find(m=>m.t).x,b=C.plan(c('recA',{X:60,Z:0,X2:40,Z2:-8,T:11}),db,P,P).moves.find(m=>m.t).x;ok(Math.abs(a-40)<.1&&Math.abs(b-52)<.1,'pierwsze wcięcie przy punkcie startu',a+' / '+b)}
 chk('osiowo na całą głębokość do osi',go([c('recA',{X:30,Z:0,X2:0,Z2:-5,T:11})],raw),[[-2,30,80],[-5.2,0,80]]);
 {const n=C.plan(c('recA',{X:60,Z:0,X1:60,Z1:0,X2:40,Z2:-8,T:11,ET:3},{ext:1}),db,P,P).moves.filter(m=>m.t).length,k=C.plan(c('recA',{X:60,Z:0,X2:40,Z2:-8,T:11}),db,P,P).moves.filter(m=>m.t).length;ok(n===3*k,'ET dzieli wcięcie',n+' / '+k);chk('osiowo z ET',go([c('recA',{X:60,Z:0,X1:60,Z1:0,X2:40,Z2:-8,T:11,ET:3},{ext:1})],raw),[[-4,0,40,60,80],[-8.3,0,80]])}
 const ext={X:64,Z:2,X1:60,Z1:0,X2:40,Z2:-10,A:10,W:5,B1:-1,B2:1,R:1,T:11},h=3,S2=(a,b)=>{const s=step(a,-29.9);for(let i=0;i<s.n;i++)if(s.ro[i]>29)s.ro[i]=b/2;return s};
 for(const[n,q]of[['X1 zewn.',ext],['X1 wewn.',{...ext,X:36,X1:40,X2:60,A:5,W:10,B1:1,B2:-1}]]){chk('osiowo rozszerzony, zgrubnie+gotowo, '+n,go([c('recA',{...q,I:.4,K:.1},{ext:1}),c('recA',q,{ext:1,fin:1})],raw),[[-h,0,40+2*h*tg(5),60-2*h*tg(10),80],[-.2,0,39.45,61.5,80],[-12,0,80]],.15);
  const z=go([c('recA',{...q,I:.4,K:.1},{ext:1})],raw);const m=at(z.s,-5);ok((Math.abs(60-10*tg(10)-.4-m[2]))<9&&m[2]>56&&m[2]<57.9&&m[1]<43.5&&m[1]>41.2,'  naddatek I zostaje',J(m))}
 chk('Qn 2 rowki',go([c('recA',{X:70,Z:0,X2:58,Z2:-4,T:11,Q:2,DX:-30,DZ:0})],raw),[[-2,0,28,40,58,70,80]]);
 db.contours[5]={els:[{k:'L',dir:4,XS:60,ZS:0,Z:-6},{k:'R',B:1},{k:'L',dir:8,X:40},{k:'R',B:1},{k:'L',dir:6,Z:0}]};
 chk('ICP osiowo',go([c('icpA',{X:64,Z:2,N:5,I:.3,K:.1,T:11}),c('icpA',{X:64,Z:2,N:5,T:11},{fin:1})],raw),[[-3,0,40,60,80],[-6.3,0,80]],.15);
 for(const w of[{},{W:30}])chk('wcięcie plan '+J(w),go([c('pX',{X:62,Z:2,X1:60,Z1:0,X2:20,Z2:-6,P:1.5,A:70,I:.3,K:.1,T:3,...w},{ext:1}),c('pX',{X:62,Z:2,X1:60,Z1:0,X2:20,Z2:-6,A:70,T:3,...w},{fin:1})],raw),[[-2,0,20+4*tg(w.W||0),60-4*tg(70),80],[-6.2,0,80]],.2);
 {const r=go([c('cutZ',{X:82,Z:2,X1:70,Z2:-5,P:3,T:1}),c('drill',{X:0,Z:2,Z1:0,Z2:-20,T:4})],go([c('recA',{X:60,Z:0,X2:12,Z2:-8,T:11})],raw).s);chk('toczenie i wiercenie przez czoło z rowkiem',r,[[-3,60,70],[-7,60,80],[-10,16,80]])}
 {const s=go([c('recA',{X:60,Z:0,X2:40,Z2:-8,T:11})],raw).s,k=s.clone();C.exec(k,db.tools[11],[{t:0,x:66,z:2},{t:0,x:66,z:-5}]);ok(at(s,-4).length===4&&at(k,-4)[2]!==60,'kopia półwyrobu jest niezależna');ok(C.exec(s.clone(),db.tools[11],[{t:0,x:66,z:2},{t:0,x:66,z:-5}])>.5,'G0 w ściankę rowka = kolizja')}
 // gwint stożkowy
 const cone=(x1,x2,z,int)=>{x2+=(x2-x1)/z*(-4);z-=4;const s=new C.Stock(st(60,70,int?{I:10}:{}));for(let i=0;i<s.n;i++){const q=s.z0+(i+.5)*s.dz;if(q>z){const r=(x1+(x2-x1)*q/z)/2;if(int)s.ri[i]=r;else s.ro[i]=r}}return s};
 const th=(o,f,q={})=>c('cone',{X:50,Z:8,Z1:5,Z2:-25,F1:2,T:8,S:500,F:undefined,...o},q),W=Math.atan(1/32)*180/Math.PI;
 const val=(s,a,b,i)=>{let m=i?0:1e9;for(let z=a;z<b;z+=.05){const q=at(s,z);m=i?Math.max(m,q[0]):Math.min(m,q.at(-1))}return m};
 {const r=go([th({X1:30-5/16,X2:30+25/16,I:.3})],cone(30,30+25/16,-25));ok(!r.err&&r.bad<.02,'stożkowy zewn. bez kolizji',r.err||r.bad);if(r.s)for(const z of[-5,-15]){const d=val(r.s,z-1,z+1);ok(Math.abs(d-(30+(-z-1)/16-2*.6134*2))<.1,'  dno zwoju przy Z'+z,d)}
  for(const q of[{X1:30-5/16,W},{X2:30+25/16,W},{X1:30-5/16,X2:30+25/16,W}]){const a=C.plan(th(q),db,P,P),b=C.plan(th({X1:30-5/16,X2:30+25/16}),db,P,P);ok(!a.err&&a.moves.every((m,i)=>Math.abs(m.x-b.moves[i].x)<.01),'  zestaw parametrów '+Object.keys(q),a.err||'')}
  const l=C.plan(th({X1:30,W}),db,P,P).moves.at(-1);ok(l.x===50&&l.z===8,'  powrót do punktu startu')}
 {const r=go([th({X:20,X1:40+5/16,X2:40-25/16,T:9},0,{int:1})],cone(40,40-25/16,-25,1));ok(!r.err&&r.bad<.02,'stożkowy wewn. bez kolizji',r.err||r.bad);if(r.s){const d=val(r.s,-11,-9,1);ok(Math.abs(d-(40-10/16+2*.5413*2))<.1,'  dno zwoju',d)}}
 {const r=go([th({X1:30,X2:30,GK:5})],st(30,70)),a=val(r.s,-15,-12),b=val(r.s,-24.5,-23);ok(Math.abs(a-(30-2.4536))<.1&&b>a+1,'wybieg GK wychodzi z materiału',a+' '+b);const q=C.plan(c('api',{X:50,Z:8,X1:30,X2:30,Z1:5,Z2:-25,F1:2,WE:30,T:8,S:500}),db,P,P);ok(!q.err&&q.moves.filter(m=>m.t===2).length>6,'API z WE',q.err||'')}
 {const a=C.plan({type:'thr',p:{X:30,Z:5,Z2:-25,F1:2,T:8,S:500}},db,P,P).moves,b=C.plan(th({X:30,Z:5,X1:30,X2:30}),db,P,P).moves;ok(J(a)===J(b),'stożek 0° = zwykły gwint')}
 // podcięcia
 const step=(d,z,D=60)=>{const s=new C.Stock(st(D,70));for(let i=0;i<s.n;i++)if(s.z0+(i+.5)*s.dz>z)s.ro[i]=d/2;return s},bore=(d,z,I=14)=>{const s=new C.Stock(st(60,70,{I}));for(let i=0;i<s.n;i++)if(s.z0+(i+.5)*s.dz>z)s.ri[i]=d/2;return s};
 for(const ret of[0,1]){const r=go([c('u76',{X:62,Z:2,X1:30,Z1:0,X2:50,Z2:-30,FP:1.5,B:1.5,P1:.3,E:.05,T:6},{ret})],step(30.4,-29.8));chk('DIN 76 zewn. ret '+ret,r,[[-.3,0,30-2*1.2],[-10,0,30],[-24,0,30],[-28,0,27.7],[-30.2,0,60]]);if(r.s)ok(ret?r.end.x===62&&r.end.z===2:Math.abs(r.end.x-50)<1,'  '+(ret?'powrót do startu':'zostaje przy X2'),J(r.end))}
 chk('DIN 509 E zewn.',go([c('uE',{X:62,Z:2,X1:30,Z1:0,X2:50,Z2:-30,T:6},{ret:1})],step(30.4,-29.8)),[[-10,0,30],[-28.8,0,29.4],[-30.2,0,60]]);
 chk('DIN 509 E z naddatkiem U',go([c('uE',{X:62,Z:2,X1:30,Z1:0,X2:50,Z2:-30,U:.2,T:6},{ret:1})],step(31,-29.8)),[[-10,0,30.4],[-28.8,0,29.4]]);
 {const r=go([c('uF',{X:62,Z:2,X1:30,Z1:0,X2:50,Z2:-30,T:3},{ret:1})],S2(30.4,50));chk('DIN 509 F zewn.',r,[[-10,0,30],[-28.8,0,29.4],[-30.3,0,50]]);if(r.s)ok(at(r.s,-30.08).length===4,'  odsadzenie podcięte',J(at(r.s,-30.08)))}
 chk('DIN 76 wewn.',go([c('u76',{X:16,Z:2,X1:28.4,Z1:0,X2:18,Z2:-30,FP:1.5,T:5},{ret:1})],bore(28,-29.8)),[[-10,28.4,60],[-28,28.4+1.0825*1.5+.5,60],[-30.3,14,60]]);
 chk('DIN 509 E wewn.',go([c('uE',{X:16,Z:2,X1:30,Z1:0,X2:18,Z2:-30,T:5},{ret:1})],bore(29.6,-29.8)),[[-10,30,60],[-28.8,30.6,60]]);
 chk('forma H',go([c('uH',{X:62,Z:2,X1:30,Z1:-30,K:4,R:.8,T:6})],step(30,-30)),[[-25,0,30],[-29.2,0,28.4],[-30.2,0,60]]);
 {const r=go([c('uK',{X:62,Z:2,X1:30,Z1:-30,I:1,T:3})],step(30,-30));chk('forma K',r,[[-25,0,30]]);ok(r.s&&at(r.s,-29.5).at(-1)<29.5&&at(r.s,-30.5).length===4,'  wcięte 45° w narożu',r.s?J([at(r.s,-29.5),at(r.s,-30.5)]):'')}
 for(const K of[undefined,5,9])chk('forma U K'+K,go([c('uU',{X:62,Z:2,X1:30,Z1:-30,X2:50,I:26,K,B:-.5,T:10})],S2(30,50)),[[-29.5,0,26],[-30+(K||5)-.3,0,26],[-30+(K||5)+.25,0,29.5],[-30+(K||5)+1,0,30],[-30.1,0,50]]);
 chk('forma U wewn.',go([c('uU',{X:16,Z:2,X1:30,Z1:-30,I:34,B:.5,T:14})],bore(30,-30)),[[-29,34,60],[-25,30,60]]);
 // błędy
 for(const[x,f]of[[c('recA',{X:60,Z:0,X2:40,Z2:-8,T:10}),'T'],[c('recA',{X:60,Z:0,X2:40,Z2:8,T:11}),'Z2'],[c('recA',{X:46,Z:0,X2:40,Z2:-8,T:11}),'T'],[c('recA',{...ext,A:50,W:50},{ext:1}),'A'],[c('recA',{...ext,Z:-2},{ext:1}),'Z'],[th({X1:30}),'X2'],[th({W:2}),'X1'],[th({X1:30,X2:40,W:2}),'W'],[th({X1:30,W:2,T:9}),'T'],[th({X1:30,W:2},0,{int:1}),'T'],[c('uE',{X:62,Z:2,X1:30,Z1:0,X2:50,Z2:-30,T:1}),'T'],[c('uE',{X:62,Z:2,X1:8,Z1:0,X2:50,Z2:-30,T:6}),'T'],[c('uF',{X:62,Z:2,X1:30,Z1:0,X2:50,Z2:-30,T:6}),'T'],[c('uE',{X:62,Z:2,X1:30,Z1:0,X2:20,Z2:-30,T:6}),'X2'],[c('u76',{X:62,Z:2,X1:30,Z1:0,X2:50,Z2:-30,T:6}),'FP'],[c('u76',{X:62,Z:2,X1:30,Z1:-28,X2:50,Z2:-30,FP:1.5,T:6}),'Z1'],[c('uK',{X:62,Z:2,X1:30,Z1:-30,I:1,T:6}),'T'],[c('uU',{X:62,Z:2,X1:30,Z1:-30,I:26,K:3,T:10}),'K'],[c('uH',{X:62,Z:2,X1:30,Z1:-30,T:6}),'K']]){const r=C.plan(x,db,P,P);ok(r.field===f,'błąd '+x.type+' wskazuje '+f,r.err||'brak błędu')}
 // DIN
 {const prog={cyc:[{type:'blank',p:st(60,70)},c('cutZ',{X:62,Z:2,X1:30,Z2:-30,P:3,T:1}),c('u76',{X:62,Z:2,X1:30,Z1:0,X2:50,Z2:-30,FP:2,T:6,G14:0}),th({X:62,X1:30,X2:30,Z2:-26}),c('recA',{X:50,Z:-30,X2:38,Z2:-33,T:11,G14:0}),c('uF',{X:62,Z:2,X1:29,Z1:0,X2:50,Z2:-30,E:.03,T:3})]};const r=go(prog.cyc.slice(1),prog.cyc[0].p),t=DIN.fromCycles(prog,db),q=DIN.compile(t,db,P),s=new C.Stock(prog.cyc[0].p);let pos={t:0,...P},bad=0;for(const o of q.ops)if(o.op==='moves'){if(o.T)bad=Math.max(bad,C.exec(s,db.tools[o.T],[pos,...o.moves]));const l=o.moves.at(-1);pos={t:0,x:l.x,z:l.z}}let d=0;if(r.s)for(let z=-.5;z>-40;z-=.25)if(Math.abs(s.diaAt(z)-r.s.diaAt(z))>d)d=Math.abs(s.diaAt(z)-r.s.diaAt(z));ok(!r.err&&r.bad<.05&&!q.errs.length&&bad<.05&&d<.1,'DIN daje ten sam detal',(r.err||'')+J(q.errs)+' '+bad+' '+d);ok(t.split('\n').filter(x=>x[0]==='[').length===3,'  uwagi w programie',t.split('\n').filter(x=>x[0]==='[').join(' '));ok(/G31 .*\nN\d+ G0 X30 Z5\nN\d+ G1 X30? ?Z-26|G31/.test(t),'  G31 z konturem')}
 console.log(F?'NIEPOWODZENIA: '+F:'WSZYSTKO OK');
}
process.exitCode=ctx.F?1:0;
