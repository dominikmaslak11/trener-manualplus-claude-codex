'use strict';
// Rozwiązanie tylko dla symulatora. Nie generuje kodu NC dla maszyny.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const M=require('../machine'), X=require('../exchange'), grade=require('../grading');
function solution(e) {
  const d={id:501,programs:{},tools:M.tools(),setup:M.defaults(),db:{}};
  const cycles=[{kind:'blank',x:e.x,l:e.l,i:0,k:0,b:e.b,j:1}];
  d.programs[d.id]={name:e.title,cycles,din:''};
  const t=d.tools, thread=e.thread;
  // R0 to wzorzec obliczeniowy. Zachowujemy fizyczne nastawy T6 i T10 użytkownika.
  t[61]={...t[6],t:61,r:0,name:'Wzorzec R0 · tylko symulator'};
  const change=id=>cycles.push({kind:'change',q:0,t:id});
  function finish(items) {
    d.db[1]={name:e.title,items};
    cycles.push({kind:'icp',x:e.x,z:2,n:1,t:61,s:220,f:.25,finish:true});
    change(61);
  }
  if (thread) {
    const {x,z2,f}=thread;
    assert.equal(x,e.x,'Przykład obsługuje gwint na pełnej średnicy');
    if (e.items[0].x<x) finish(e.items.slice(0,2));
    const i=e.items.findIndex(p=>p.z===z2 && p.x<x);
    if (i>=0) {
      const row=e.items[i], end=e.items[i+1], width=row.z-end.z;
      assert(width>0 && end.x===row.x);
      t[62]={...t[10],t:62,w:width,r:0,name:'Rowek R0 · tylko symulator'};
      cycles.push({kind:'groove',x,z:z2,x2:row.x,w:width,t:62,s:120,f:.2});
      change(62);
    }
    cycles.push({kind:'thread',t:8,x,z:2*f,z2,f,s:600});
    change(8);
  } else {
    // Ostatni walec jest częścią pozostającą w uchwycie.
    finish(e.items.slice(0,-1));
  }
  return X.encode('program',d);
}
function exercise(raw, sample) {
  const file=X.decode(raw), e=file.data;
  assert.equal(file.kind,'task');
  const empty={id:1,programs:{1:{name:'',cycles:[],din:''}},tools:M.tools(),setup:M.defaults(),
    db:{},done:{},progress:{}};
  const tasks=X.plan(empty,file).data;
  assert(!X.plan(tasks,file).changed);
  const state=X.plan(tasks,X.decode(sample)).data;
  const p=state.programs[state.id];
  assert(!X.plan(state,X.decode(sample)).changed);
  const blank=M.stock(p.cycles[0]);
  const result=M.run(p.cycles,state.db,state.tools,state.setup);
  const good=grade(result.m,state.tasks[0]), uncut=grade(blank,e);
  assert.match(good,/^Zaliczone/);
  assert.doesNotMatch(uncut,/^Zaliczone/);
  let count=0;
  for(let i=0;i<result.m.n;i++) {
    if (result.m.out[i]<e.x/2-.15) { result.m.out[i]+=.15; count++ }
  }
  assert(count>0);
  const thick=grade(result.m,e);
  assert.doesNotMatch(thick,/^Zaliczone/);
  console.log(e.title,'\n  obróbka ·',good,'\n  pręt ·',uncut,'\n  +0,3 ·',thick);
}
if (require.main===module) {
  for (const dir of process.argv.slice(2)) {
    const raw=fs.readFileSync(path.join(dir,'zadanie.json'),'utf8');
    const sample=solution(X.decode(raw).data);
    exercise(raw,sample);
    const target=path.join(dir,'przyklad-program.json');
    if (!fs.existsSync(target)) fs.writeFileSync(target,sample+'\n',{flag:'wx'});
    else assert.equal(fs.readFileSync(target,'utf8').trim(),sample,'Istnieje inne rozwiązanie');
  }
}
module.exports={exercise,solution};
