'use strict';
const assert=require('node:assert/strict'), X=require('../exchange'), M=require('../machine');
const state=()=>({programs:{1:{name:'',cycles:[],din:''}},id:1,db:{},tools:M.tools(),
  setup:M.defaults(),done:{},progress:{}});
const input=state();
input.programs[1]={name:'Próba 1 ąć',din:'N7 T6 G1 X32 Z0 ; T6\nN8 T 6 G1 Z-3 (T6)',
  cycles:[{kind:'blank',x:60,l:100,k:1,i:0,b:20,j:1},
    {kind:'icp',n:1,x:60,z:4,t:6,s:220,f:.25,finish:true}]};
input.db[1]={items:JSON.parse(JSON.stringify(require('../examples')[0].items)),name:'Detal',rev:false};
input.tools[6].dx=.23;
input.done[2]=true; input.progress[5]=20;
const target=state();
target.db[1]={items:[],name:'Mój'};
const before=structuredClone(target);
const raw=X.encode('program',input), file=X.decode(raw);
assert.deepEqual(Object.keys(file.data.tools),['1','6']);
const {data,notes}=X.plan(target,file);
assert.deepEqual(target,before);
assert.equal(data.id,2);
assert.equal(data.programs[2].cycles[1].n,2);
const t=data.programs[2].cycles[1].t;
assert.notEqual(t,6);
assert.equal(data.tools[t].dx,.23);
assert.equal(data.tools[6].dx,0);
assert.deepEqual(data.db[2],file.data.db[1]);
assert.equal(data.programs[2].din,'N7 T'+t+' G1 X32 Z0 ; T6\nN8 T '+t+' G1 Z-3 (T6)');
assert.equal(X.plan(data,file).changed,false);
const afterRun=structuredClone(data);
afterRun.setup.t=8;
assert(!X.plan(afterRun,file).changed);
assert.deepEqual(X.plan(state(),X.decode(X.encode('backup',input)),true).data,input);
const original=X.plan({...state(),programs:{},tools:{}},file).data;
assert.equal(X.encode('program',original),raw);
const merged=X.plan(target,X.decode(X.encode('backup',input))).data;
assert.deepEqual(merged.progress,{});
assert.deepEqual(merged.tools[6],target.tools[6]);
assert.equal(X.plan(merged,X.decode(X.encode('backup',input))).changed,false);
const implicit=structuredClone(file);
implicit.data.programs[1].din='G1 X32 Z-2 F0.3';
implicit.data.setup.t=6;
const initial=X.plan(target,implicit).data.programs[2];
assert.equal(initial.initialT,t);
assert.equal(initial.din,implicit.data.programs[1].din);
let count=0;
function reject(s) {
  assert.throws(()=>X.decode(s));
  assert.deepEqual(target,before);
  count++;
}
for (const s of ['',raw.slice(0,-1),'[]','null','{}',raw.replace('"version":1','"version":2'),
  raw.replace('"version":1','"version":2,"vers\\u0069on":1'),
  raw.replace('"format":','"__proto__":{},"format":'),raw.replace('"name":','"constructor":{},"name":'),
  raw.replace('Próba 1 ąć','<img src=x onerror=alert(1)>'),raw.replace('Próba 1 ąć','<script>alert(1)</script>'),
  raw.replace('"dx":0','"dx":1e999'),' '.repeat(1048577)]) reject(s);
for (const mutate of [
  d=>delete d.tools[6],d=>delete d.db[1],d=>d.tools[6].r=-1,d=>d.setup.t=99,d=>d.programs[1].cycles[1].n=7,
  d=>d.programs[1].cycles[0].l=-1,d=>d.programs[1].cycles[0].x='60',d=>d.programs[1].din='T111 G1 X0',
  d=>d.db[1].items[0].k='X',d=>d.programs[1].cycles.push({kind:'bad'}),d=>d.tools[6].t=2,
  d=>d.db[1].items[1].b=-5,d=>d.db[1].items[0].extra=0,d=>d.setup.css='1']) {
  const damaged=structuredClone(file);
  mutate(damaged.data);
  reject(JSON.stringify(damaged));
}
console.log('OK · C/N/T, komentarze DIN, kopia, scalenie, powtórny import, odrzucone pliki:',count);
