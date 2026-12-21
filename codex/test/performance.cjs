'use strict';
// Porównania bez pomiarów czasu. Wynik ma być taki sam na szybkiej i wolnej maszynie.
const assert=require('node:assert/strict');
const M=require('../machine'),G=require('../geometry');
const tools=M.tools();
let checked=0;
for(const t of [tools[1],tools[6],tools[10],tools[14]]) {
  const edge=M.blade(t);
  for (const plan of [true,false]) {
    const n=edge.length+121;
    const source=Float64Array.from({length:n},(_,i)=>i<20?7:i<139?3:i<901?6:i<n-58?5:1);
    const result=M.envelope(source,edge,plan);
    for(const j of [0,1,16,19,20,22,125,139,145,214,220,900,901,2000,n-175,n-1]) {
      let best=Infinity, sign=plan?-1:1;
      for(let d=0;d<edge.length;d++){
        const i=plan?j+d:j-d;
        if(i>=0&&i<n) best=Math.min(best,sign*source[i]+edge[d]);
      }
      assert.equal(result[j],sign*best);
      checked++;
    }
  }
}
console.log('OK · obwiednia na stopniach, pełne przeszukanie w',checked,'punktach');
let cases=0;
for(const t of [tools[1],tools[6],tools[10],tools[14]]) {
  for(const z of [-3.0001,-3.00025,-2.99965,0,1.0001,2.1])
    for(const offset of [0,.00013,.00025]) for(const dir of [1,-1]){
      const blank={x:60,l:24,k:1,b:5},a=M.stock(blank),b=M.stock(blank);
      const path=[G.pt(z,24.5),G.pt(z+dir*4.10015,24.5)];
      const setup={...M.defaults(),zero:offset};
      M.execute(a,{type:'cut',path},t,setup);
      // Powtórzenie tego samego pierwszego punktu włącza ogólny algorytm profilu.
      M.execute(b,{type:'cut',path:[path[0],...path]},t,setup);
      for(const field of ['out','inside']) {
        assert(Buffer.from(a[field].buffer).equals(Buffer.from(b[field].buffer)),
          JSON.stringify({field,t:t.t,z,offset,dir}));
      }
      cases++;
    }
}
console.log('OK ·',cases,'prostych przejazdów, identyczne wszystkie próbki promienia i otworu');
