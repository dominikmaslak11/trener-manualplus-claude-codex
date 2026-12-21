'use strict';
const assert=require('node:assert/strict'),P=require('../plus'),M=require('../machine'),X=require('../exchange');
const t=P.tools(M.tools()),b={kind:'blank',x:60,l:80,k:0,b:20,i:0,j:1};
const base=(k,o={})=>P.clean({...P.initial(k,b,t),...o});
const run=(c,blank=b,db={})=>M.run([blank,c],db,t);
const near=(x,w,tol=1e-5)=>assert(Math.abs(x-w)<tol,x+' ≠ '+w);
const at=(m,z)=>M.measure(m,z);
assert(!P.fields(base('axial')).includes('et'));
assert(P.fields(base('axial',{ext:true})).includes('et'));
assert(!P.fields(base('axial',{ext:true,finish:true})).includes('et'));
assert.throws(()=>P.validate({...base('axial'),et:1},t[16],{}));
assert.throws(()=>run(base('axial',{x2:22})),/szerokość/);
assert.throws(()=>run(base('axial',{t:10})),/czołowy/);
const ac=base('axial',{ext:true,et:1.6,qn:2,dx:16,dz:1});
let {m,results}=run(ac);
assert.deepEqual(at(m,-3).sections,[[0,10],[16,18],[24,30]]);
assert.deepEqual(at(m,-4.5).sections,[[0,10],[16,30]]);
assert.deepEqual(at(m,-5.1).sections,[[0,30]]);
let moves=results[0].moves;
for(let i=0;i<moves.length;i++) if(moves[i].type==='axial'){
  const ret=moves[i+1];
  assert.equal(ret.type,'return');
  assert.equal(ret.path[0].r,ret.path[1].r);
  assert(ret.path[1].z>0);
}
const db={1:{name:'Czoło',items:[{k:'S',x:20,z:0},{k:'L',d:4,z:-7},{k:'L',d:2,x:32},{k:'L',d:6,z:0}]}};
const icp=base('icpAx',{et:2});
m=run(icp,b,db).m;
assert.deepEqual(at(m,-7).sections,[[0,10],[16,30]]);
assert.deepEqual(at(m,-7.01).sections,[[0,30]]);
m=run(base('plunge',{a:10,w:10})).m;
assert(at(m,-4).sections[0][1]>10);
m=run(base('axial',{ext:true,b1:-1,b2:.5,r:.2})).m;
assert(at(m,-.1).sections[0][1]<10);
assert(at(m,-4).sections[0][1]>=10);
console.log('OK · rowki osiowe, ICP, ET, Qn, faza, promień, wcięcie plan, powrót w Z');
for (const k of ['taper','api']) for(const inner of [false,true]){
  const o={inner,t:inner?20:8,x2:null,w:Math.atan(1/32)*180/Math.PI};
  const c=base(k,o);
  near(P.screw(c).x2,31.25);
  const a=run(c,{...b,i:inner?30:0}).m;
  const d=run({...c,w:null,x2:31.25},{...b,i:inner?30:0}).m;
  const field=inner?'i':'x';
  for (const z of [-3,-9,-18,-19.5]) near(at(a,z)[field],at(d,z)[field]);
  near(at(a,-9)[field],30+9/16+(inner?1:-1)*3*(inner?.5413:.6134));
  if(k==='api') near(at(a,-19.5)[field],30+19.5/16+(inner?1:-1)*Math.tan(Math.PI/12));
}
assert.throws(()=>run(base('taper',{w:1.79})),/albo/);
assert.throws(()=>run(base('taper',{inner:true,t:20})),/otwór/);
for(let gv=0;gv<=6;gv++){
  const {depths,u}=P.screw(base('taper',{gv,i:.2}));
  assert(depths.every((v,i)=>v>0&&(!i||v>=depths[i-1])));
  near(depths.at(-1),u);
}
console.log('OK · stożki i API zewnętrzne i wewnętrzne, W i X2, GV 0–6');
near(at(run(base('relief')).m,-18.5).x,27.7);
for (const k of ['cutE','cutF']) near(at(run(base(k)).m,-19.1).x,29.4,.001);
for (const k of ['cutF','cutK']) {
  const broad=run(base(k,{t:1}));
  assert(broad.results[0].residue);
  const narrow=run(base(k));
  assert(at(narrow.m,-20.1).x<60);
  assert(at(narrow.m,-21).x===60);
}
assert(at(run(base('cutH')).m,-19).x<30);
near(at(run(base('cutU')).m,-18).x,27);
console.log('OK · DIN 76, DIN 509 E/F, H/K/U, resztka i właściwa strona ścianki');
// Odsadzenie w półwyrobie Ø60. Każde przejście może zdjąć najwyżej P z promienia.
for(const c of [base('shaft',{p:2.1}),base('shaft',{ext:true,x1:28,x2:34,b2:1,p:2.1})]){
  const work=M.stock(b);
  const plan=M.plan(work,c,t[6],{},M.defaults());
  for(const mv of plan){
    const before=work.out.slice();
    M.execute(work,mv,t[6],M.defaults());
    for(let i=0;i<work.n;i++) if(before[i]-work.out[i]>c.p+1e-6) assert.fail('Dosuw przy '+(i+work.lo)*M.H);
  }
}
const data={programs:{1:{name:'ICP',cycles:[b,icp],din:''}},id:1,db,tools:t,setup:M.defaults(),done:{},progress:{}};
const file=X.decode(X.encode('program',data,'620'));
const target=structuredClone(data);
target.tools[16].w=3;target.db[1]={name:'Moje',items:[]};target.programs[1].cycles=[];
const loaded=X.plan(target,file,false,'620').data;
const c=loaded.programs[loaded.id].cycles[1];
assert(c.n!==1&&c.t!==16&&loaded.tools[c.t].w===2);
assert.throws(()=>X.plan(target,file,false,'4110'));
const bad=structuredClone(file);
bad.data.programs[1].cycles[1].et=-5;
assert.throws(()=>X.plan(target,bad,false,'620'));
console.log('OK · dosuw przy odsadzeniu, konflikt FK/T, blokada importu między tokarkami');
