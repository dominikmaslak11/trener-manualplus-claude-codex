(()=>{const o=[],ok=(n,c,x='')=>o.push((c?'OK  ':'ŹLE ')+n+(x!==''?' | '+x:'')),P={x:200,z:100},J=JSON.stringify;
ok('profil 620',is620&&KEY==='mp620'&&!FLIP);
// programy z 4110 -> 620
const z=(p,k)=>({format:'trener-mp4110',wersja:1,programy:p,kontury:k||{},narzedzia:{}});
const stary={10:{name:'stary',cyc:[{type:'blank',p:{X:60,Z:80,K:1,B:20,J:1}},{type:'linX',p:{X:62,Z:2,Z1:0,X2:-1.6,T:1,S:200,F:.2}},{type:'rec',p:{X:62,Z:2,X2:50,Z1:-15,Z2:-25,T:10,S:120,F:.1}},{type:'rapid',p:{X:70,Z:5,T:10}},{type:'part',p:{X:62,Z:2,Z1:-50,X2:20,T:12,S:100,F:.08}}]}};
IO.load(J(z(stary)));const c=DB.programs[UI.curProg].cyc;ok('import 4110 przelicza cykle',c[1].ret===1&&c[2].ext===1&&c[2].p.X1===62&&c[3].p.X2===70&&c[4].p.XE===20,J(c.map(x=>x.type)));
let pos=P;const er=c.filter(x=>x.type!=='blank').map(x=>{const r=C.plan(x,DB,pos,P);return r.err||0}).filter(Boolean);ok('przeliczone cykle liczą się bez błędów',!er.length,er.join());
// eksport i powrót
DB.programs[20]={name:'e',cyc:[{type:'blank',p:{X:60,Z:80,K:1,B:20,J:1}},{type:'cutZ',ext:1,fin:1,p:{X:62,Z:2,X1:30,Z1:0,X2:56,Z2:-45,A:5,T:6,S:200,F:.1,G14:0}},{type:'arc',ret:1,ccw:1,p:{X:62,Z:2,X1:56,Z1:0,X2:60,Z2:-2,R:2,T:6,S:200,F:.1}}]};const so=a=>J(a.map(x=>Object.entries(x).sort((m,n)=>m[0]<n[0]?-1:1).map(([k,v])=>[k,k==='p'?Object.entries(v).sort():v]))),e=J(IO.program(20)),w=so(DB.programs[20].cyc);ok('plik ma znacznik 620',JSON.parse(e).sterowanie==='620');delete DB.programs[20];IO.load(e);ok('eksport i import 620 bez strat',so(DB.programs[20].cyc)===w,so(DB.programs[20].cyc)===w?'':so(DB.programs[20].cyc)+' <> '+w);
// zadania cyklami 620
const run=(t,ops)=>{LEARN.startTask(t);const s=M.stock;let p=P;for(const x of ops){const r=C.plan(x,DB,p,P);if(r.err){o.push('ŹLE '+t.id+' '+r.err);continue}C.exec(s,DB.tools[x.p.T],[{t:0,...p},...r.moves]);p=r.moves.at(-1)}return LEARN.grade(t)},T=LEARN.tasks;
const face={type:'linX',ret:1,p:{X:54,Z:2,Z1:0,X2:-1.6,T:1,S:200,F:.2}},cz=(q,t)=>[{type:'cutZ',ext:1,p:{X:54,Z:2,P:3,I:.4,K:.1,T:1,S:200,F:.3,...q}},{type:'cutZ',ext:1,fin:1,p:{X:54,Z:2,T:6,S:200,F:.1,...q}}];
let g=run(T[0],[face,...cz({X1:42,Z1:0,X2:50,Z2:-45}),...cz({X1:30,Z1:0,X2:42,Z2:-20,B1:-1.5})]);ok('zadanie 1 cyklami rozszerzonymi',g.pct>=97,g.pct+'% '+J([g.worst,g.wz]));
g=run(T[3],[{type:'rec',p:{X:45,Z:-15,X2:33,Z2:-25,T:10,S:120,F:.1}},{type:'rec',fin:1,p:{X:45,Z:-15,X2:33,Z2:-25,T:10,S:120,F:.1}}]);ok('zadanie 4 zwykłym rowkiem',g.pct>=97,g.pct+'%');
g=run(T[5],[{type:'drill',p:{X:0,Z:2,Z1:0,Z2:-40,T:4,S:1000,F:.1}},{type:'cutZ',p:{X:15,Z:2,X1:24,Z2:-20,P:1,T:5,S:150,F:.1}}]);ok('zadanie 6 otwór',g.pct>=97,g.pct+'%');
LEARN.task=null;
// przełącznik suportu, formularz, zapis osobno
M620.sup(true);ok('suport za osią: X w górę',FLIP);M620.sup(false);ok('suport przed osią: X w dół',!FLIP);setMode('masz');push(cycForm({type:'icpZ',p:{}},{isNew:true}));render();ok('etykieta FK',/>FK</.test($('#right').innerHTML));back();push(cycForm({type:'rec',p:{}},{isNew:true}));render();ok('etykieta Qn',/>Qn</.test($('#right').innerHTML));home();
for(const t in C.CYC)for(const x of[{},{ext:1},{fin:1},{ret:1},{int:1}]){push(cycForm({type:t,p:{},...x},{isNew:true}));for(const f of cur().form.f){cur().form.focus(f[0]);try{render()}catch(e){ok('rysunek '+t+' '+f[0],0,e.message)}if(/NaN|undefined/.test($('#left').innerHTML))ok('rysunek '+t+' '+f[0],0,'NaN/undefined')}back()}ok('wszystkie rysunki pomocnicze',1);
// nowe cykle: eksport, dane po aktualizacji, widok 3D
DB.programs[21]=DATA.programs()[906];DB.programs[22]=DATA.programs()[907];for(const n of[21,22]){const a=so(DB.programs[n].cyc),q=J(IO.program(n));delete DB.programs[n];IO.load(q);ok('eksport i import programu '+n,so(DB.programs[n].cyc)===a)}
{const k={tools:DB.tools,programs:DB.programs,texts:DB.texts,phys:DB.phys};Object.assign(DB,cp(k));for(const T of[3,9,11])delete DB.tools[T];delete DB.programs[906];delete DB.v13;DB.texts[8]='moje';DB.programs[300]={name:'x',cyc:[]};M620.init();ok('stare dane dostają noże T3 T9 T11',DB.tools[11]?.typ==='czolo'&&DB.texts[8]==='moje'&&DB.texts[DB.tools[3].Q].startsWith('Nóż neutralny')&&!!DB.programs[906]&&!!DB.programs[300]);delete DB.tools[3];M620.init();ok('usunięty nóż nie wraca',!DB.tools[3]);Object.assign(DB,k)}
{const was=ISO.on;ISO.on=true;M.mount({X:60,Z:60,K:0,B:15,J:1});for(const f of[true,false]){M620.sup(f);for(const T of Object.keys(DB.tools)){M.T=+T;M.setDisp(30,5);drawIso($('#mv'),355,178)}}ok('widok 3D z każdym nożem',true);ISO.on=was}
save();ok('dane 620 osobno',!!localStorage.getItem('mp620')&&!localStorage.getItem('mp4110'));
return o.join('\n')})()
