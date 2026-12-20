(()=>{const out=[],P={x:200,z:100},tl=T=>DB.tools[T];
const run=(t,ops,dev)=>{LEARN.startTask(t);for(const T in DB.tools){tl(T).DX=0;tl(T).DZ=0}const s=M.stock;for(const c of ops){const r=C.plan(c,DB,P,P);if(r.err){out.push(t.id+' BŁĄD '+r.err);continue}const mv=dev?r.moves.map(m=>({...m,x:m.x+dev})):r.moves;C.exec(s,tl(c.p.T),mv)}return LEARN.grade(t)};
const icp=(X,fin,T)=>({type:'icpZ',fin,p:{X,Z:4,P:3,I:.3,K:.1,N:990,T,S:200,F:.2}});
for(const t of LEARN.tasks){DB.contours[990]={name:'t',els:JSON.parse(JSON.stringify(t.els))};const X=t.st.X;let ops;
if(t.id==='z4')ops=[{type:'rec',p:{X:X+2,Z:2,X1:X,Z1:-15,X2:33,Z2:-25,I:0,K:0,T:10,S:120,F:.1}},{type:'rec',fin:1,p:{X:X+2,Z:2,X1:X,Z1:-15,X2:33,Z2:-25,T:10,S:120,F:.1}}];
else if(t.id==='z6')ops=[{type:'drill',p:{X:0,Z:2,Z1:0,Z2:-40,T:4,S:1000,F:.1}},{type:'linZ',p:{X:15,Z:2,X1:24,Z2:-20,P:1,T:5,S:150,F:.1}}];
else {ops=[icp(X,0,1),icp(X,1,6)];if(t.thr)ops.push({type:'thr',p:{X:20,Z:4,Z2:-28,F1:1.5,T:8,S:600}})}
const g=run(t,ops),raw=run(t,[]),dev=run(t,ops,.3);out.push([t.id,'dobrze',g.pct,'najgorzej',g.worst?.toFixed?.(3),'przy',g.wz,'| pręt',raw.pct,'| +0,3mm',dev.pct,g.pct>=97&&raw.pct<97&&dev.pct<97?'OK':'ŹLE'].join(' '))}
delete DB.contours[990];return out.join('\n')+'\nrec pola: '+JSON.stringify(C.fields({type:'rec',p:{}}))+JSON.stringify(C.fields({type:'drill',p:{}}))+JSON.stringify(C.fields({type:'linZ',p:{}}))})()
