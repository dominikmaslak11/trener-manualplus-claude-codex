// cykle 620 w silniku: node test620.js
const vm=require('vm'),fs=require('fs');let fails=0;
const ctx=vm.createContext({console,localStorage:{getItem:k=>k==='tokarka'?'620':null,setItem(){}},document:{body:{classList:{add(){}}},createElement:()=>({getContext:()=>({})})},module:undefined,Math,JSON,addEventListener(){} });
const src=['ctl','geom','cam','din','data','icons','machine','sim','ui','m620','m620x'].map(f=>fs.readFileSync(__dirname+'/../app/'+f+'.js','utf8').replace("'use strict';",'')).join('\n;');
vm.runInContext(src+`\n;(${body.toString()})()`,ctx);
function body(){
 const ok=(c,n)=>{console.log((c?'ok   ':'ŹLE  ')+n);if(!c)globalThis.F=(globalThis.F||0)+1}; const db={tools:DATA.tools(),contours:DATA.contours()},P={x:200,z:100},T=t=>db.tools[t];
 const doit=(cyc,st)=>{const s=new C.Stock(st);let pos=P,w=[],bad=0,r;for(const c of cyc){r=C.plan(c,db,pos,P);if(r.err)return{err:r.err};w.push(...r.warn);bad=Math.max(bad,C.exec(s,db.tools[c.p.T],[{t:0,...pos},...r.moves]));const l=r.moves.at(-1);pos={x:l.x,z:l.z}}return{s,w,bad,end:pos,r}};
 const near=(a,b,e=.12)=>Math.abs(a-b)<=e, B=(X,Z,K=0)=>({X,Z,K,B:15,J:1}), ap=(n,r,ch,e)=>{if(r.err)return ok(0,n+' '+r.err);const q=ch.map(([z,d])=>[z,d,+r.s.diaAt(z).toFixed(3)]);ok(q.every(a=>near(a[1],a[2],e))&&r.bad<.05,n+' kolizja '+r.bad.toFixed(3)+' '+JSON.stringify(q)+' '+r.w)};
 const fin=(type,p,t=6)=>[{type,ext:1,p:{P:3,I:.4,K:.1,S:200,F:.3,T:t===6?1:t,...p}},{type,ext:1,fin:1,p:{S:200,F:.1,T:t,...p}}];
 const tg=a=>Math.tan(a*Math.PI/180);
 ap('wzdluz rozszerz. A5 R4 B1 B2',doit(fin('cutZ',{X:62,Z:2,X1:30,Z1:0,X2:56,Z2:-45,A:5,R:4,B1:-2,B2:1.5}),B(60,80)),[[-1,28+2*0+.17],[-10,30+20*tg(5)],[-30,30+60*tg(5)],[-50,60]].map(([z,d],i)=>i?[z,d]:[z,0+30-2*(2*Math.SQRT1_2*0+1)+.0]).slice(1));
 ap('wzdluz W20',doit(fin('cutZ',{X:62,Z:2,X1:30,Z1:0,X2:56,Z2:-45,W:20}),B(60,80)),[[-20,30],[-42.63,43]]);
 ap('plan A10 W3',doit(fin('cutX',{X:62,Z:2,X1:56,Z1:-20,X2:20,Z2:0,A:10,W:3}),B(60,80)),[[-10,21.05]]);
 ap('wciecie wzdluz T6',doit(fin('pZ',{X:62,Z:-5,X1:60,Z1:-10,X2:50,Z2:-40,A:62,W:0}),B(60,80)),[[-25,50],[-30,50],[-45,60]]);
 ap('rowek zwykly Qn2',doit([{type:'rec',p:{X:60,Z:-15,X2:50,Z2:-23,Q:2,DZ:-15,S:100,F:.1,T:10}}],B(60,80)),[[-15.2,50],[-19,50],[-22.8,50],[-34,50],[-27,60],[-41,60],[-14.5,60]]);
 ap('rowek rozszerz. A15 W15',doit(fin('rec',{P:undefined,X:62,Z:-20,X1:60,Z1:-20,X2:44,Z2:-40,A:15,W:15,B1:-1,B2:-1},10),B(60,80)),[[-30,44],[-21,60-2/tg(15)],[-39,60-2/tg(15)],[-15,60],[-19,60],[-45,60]],.4);
 const L=(c,p,o)=>({type:c,p:{S:200,F:.2,T:6,...p},...o});
 let r=doit([L('linZ',{X:56,Z:2,Z2:-20})],B(60,80));ap('liniowo bez powrotu',r,[[-10,56]]);ok(near(r.end.x,56)&&near(r.end.z,-20),'  nóż zostaje na końcu');
 r=doit([L('linZ',{X:62,Z:2,X1:56,Z2:-20,G14:1},{ret:1})],B(60,80));ap('liniowo z powrotem',r,[[-10,56]]);ok(near(r.end.x,200)&&near(r.end.z,100),'  G14 dojechał');
 for(const J of[1,2,3,4])for(const ty of['cham','rnd']){const q=C.plan(L(ty,{X:62,Z:2,X1:60,Z1:0,J,...(ty==='cham'?{K:2}:{R:3})},{ret:1}),db,P,P);ok(!q.err,ty+' J'+J+' '+(q.err||q.moves.filter(m=>m.t).length+' ruchów '+q.warn))}
 ap('fazka J1',doit([L('cham',{X:62,Z:2,X1:60,Z1:0,K:2},{ret:1})],B(60,80)),[[-1,58],[-5,60]]);
 ap('zaokraglenie J1',doit([L('rnd',{X:62,Z:2,X1:60,Z1:0,R:3},{ret:1})],B(60,80)),[[-3.2,60],[-1,60-2*(3-Math.sqrt(9-4))]]);
 ap('luk wypukly',doit([L('arc',{X:62,Z:2,X1:56,Z1:0,X2:60,Z2:-2,R:2},{ret:1,ccw:1})],B(60,80)),[[-3,60],[-1,56+2*Math.sqrt(3)]]);
 db.contours[700]={els:DATA.contours()[904].els};ap('ICP rownolegle',doit([{type:'eqZ',p:{X:65,Z:2,N:700,P:2,J:6,I:.5,K:.1,S:200,F:.3,T:1}},{type:'icpZ',fin:1,p:{X:65,Z:2,N:700,S:200,F:.1,T:6}}],B(60,60)),[[-5,20],[-15,30],[-25,40],[-35,50]]);
 for(const H of[0,1,2]){const q=C.plan({type:'icpZ',p:{X:65,Z:2,N:700,P:5,H,S:200,F:.3,T:1}},db,P,P);ok(!q.err,'H'+H+' ruchów '+q.moves?.length)}
 const n=GV=>C.plan({type:'thr',p:{X:30,Z:5,Z2:-25,F1:1.5,I:.3,GV,T:8,S:500}},db,P,P).moves.filter(m=>m.t===2).length;ok(n(1)===4&&n(0)>n(1)&&n(4)===n(0),'gwint GV1 '+n(1)+' GV0 '+n(0)+' GV4 '+n(4));
 for(const[c,f]of[[{type:'cutZ',ext:1,p:{X:62,Z:2,X1:30,Z1:0,X2:56,Z2:-45,P:3,A:95,T:1,S:1,F:1}},'A'],[{type:'cutZ',p:{X:62,Z:2,X1:30,Z2:-45,P:3,H:7,T:1,S:1,F:1}},'H'],[L('arc',{X:62,Z:2,X1:56,Z1:0,X2:20,Z2:-40,R:2},{ret:1}),'R'],[L('linZ',{X:1,Z:1,Z2:-1,T:99}),'T']]){const q=C.plan(c,db,P,P);ok(q.field===f,'błąd wskazuje '+f+': '+q.err)}
 db.contours[921]={els:G.reverse(DATA.contours()[902].els)};const pr=DATA.programs();for(const k in pr){const r=doit(pr[k].cyc.filter(c=>c.type!=='blank'&&c.type!=='mfun'),pr[k].cyc[0].p);ok(!r.err&&r.bad<.05,'program '+k+' '+(r.err||r.bad.toFixed(3)));const t=DIN.fromCycles(pr[k],{tools:db.tools,contours:db.contours}),q=DIN.compile(t,db,P),s=new C.Stock(pr[k].cyc[0].p);let pos={t:0,...P},bad=0;for(const o of q.ops)if(o.op==='moves'){if(o.T)bad=Math.max(bad,C.exec(s,db.tools[o.T],[pos,...o.moves]));const l=o.moves.at(-1);pos={t:0,x:l.x,z:l.z}}let d=0,at=0;if(r.s)for(let z=-.5;z>-40;z-=.5){const e=Math.abs(s.diaAt(z)-r.s.diaAt(z));if(e>d){d=e;at=z}}ok(!q.errs.length&&bad<.05&&d<.15,'  DIN '+k+' '+JSON.stringify(q.errs)+' kolizja '+bad.toFixed(3)+' różnica '+d.toFixed(3)+' przy Z'+at)}
 console.log(globalThis.F?'NIEPOWODZENIA: '+globalThis.F:'WSZYSTKO OK');
}
process.exitCode=ctx.F?1:0;
