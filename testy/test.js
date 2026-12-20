const path='../app/'; global.FLIP=false; global.G=require(path+'geom.js'); global.C=require(path+'cam.js'); global.DATA=require(path+'data.js');
let fails=0; const ok=(c,m)=>{ if(!c) fails++; console.log((c?'ok   ':'BŁĄD ')+m); }, near=(a,b,t=.02)=>Math.abs(a-b)<=t;
const db={tools:DATA.tools(),contours:DATA.contours()}; db.contours[921]={name:'M wyk',els:G.reverse(db.contours[902].els)||[]};
for(const n of [901,902,903,921]){ const r=G.resolve(db.contours[n].els); ok(!r.err&&!r.pend&&!r.need,'kontur '+n+' '+(r.err||'')+(r.need?'need':''));
  const s=G.segs(r); let gap=0; for(let i=1;i<s.length;i++) gap=Math.max(gap,Math.hypot(s[i].r0-s[i-1].r1,s[i].z0-s[i-1].z1)); ok(gap<1e-5,' ciągłość '+gap);
  if(process.argv[2]) s.forEach(q=>console.log('   ',q.t,(2*q.r0).toFixed(3),q.z0.toFixed(3),'->',(2*q.r1).toFixed(3),q.z1.toFixed(3),q.t=='A'?'R'+q.R+' '+q.ccw:'')); }
const progs=DATA.programs(), tcp={x:200,z:100};
for(const n of [901,902,903]){ let st,pos={x:200,z:100}; for(const c of progs[n].cyc){ if(c.type==='blank'){st=new C.Stock(c.p);continue;}
   const t0=Date.now(),p=C.plan(c,db,pos,tcp); if(p.err){ok(false,n+' '+c.type+' '+p.err);continue;} const m=[{t:0,...pos},...p.moves], bad=C.exec(st,db.tools[c.p.T],m); pos=m[m.length-1]; pos={x:pos.x,z:pos.z};
   ok(bad<.05,`${n} ${C.title(c)} ruchów ${m.length} kolizja ${bad.toFixed(3)} ${Date.now()-t0}ms ${p.warn}`); ok((p.warn.length>0)===(n===901&&c.type==='icpZ'&&!c.fin),'  ostrzeżenia zgodne z podręcznikiem'); }
  const k={901:901,902:902,903:903}[n], pl=G.poly(G.segs(G.resolve(db.contours[k].els))); let w=0,wz=0;
  for(const q of pl){ if(n===901&&q.z>-29.5&&q.z<0) continue; if(q.z>-.1||(n===901&&q.z<-69.5)) continue; const a=st.diaAt(q.z-.06),b=st.diaAt(q.z+.06),lo=Math.min(a,b)-.06,hi=Math.max(a,b)+.06; const e=Math.max(lo-2*q.r,2*q.r-hi,0); if(e>w){w=e;wz=q.z;} }
  ok(w<.12,n+' odchyłka detalu '+w.toFixed(3)+' przy Z'+wz); st.p=0; console.log('    Ø:',[-5,-10,-20,-28,-33,-45,-54,-60].map(z=>z+':'+st.diaAt(z).toFixed(3)).join('  ')); }
const r=G.resolve(db.contours[902].els), s=G.segs(r); 
module.exports={ok}; if(typeof DIN==='undefined'&&require('fs').existsSync(__dirname+'/../app/din.js')) require('./test_din.js')(ok,db);
console.log(fails?'NIEPOWODZENIA: '+fails:'WSZYSTKO OK'); process.exitCode=fails?1:0;
