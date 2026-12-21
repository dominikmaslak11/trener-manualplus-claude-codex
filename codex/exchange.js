'use strict';
// Format trenera. Żaden odczyt ani plan scalania nie modyfikuje aktywnych danych.
const Exchange = (() => {
  const P=typeof require==='function'?require('./plus'):Plus;
  const G = typeof require === 'function' ? require('./geometry') : Geo;
  const limit = 1024 * 1024, format = 'Trener4110', version = 1;
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const clone = o => JSON.parse(JSON.stringify(o));
  function check(ok, msg) { if (!ok) throw Error(msg) }
  const dict = o => o && typeof o === 'object' && !Array.isArray(o);
  function shape(o, required, extra = '') {
    check(dict(o), 'Oczekiwano rekordu danych.');
    const allowed = (required + ' ' + extra).split(' ').filter(Boolean);
    for (const k of Object.keys(o)) check(allowed.includes(k), 'Nieznane pole w pliku.');
    for (const k of required.split(' ').filter(Boolean)) check(own(o,k), 'Brakuje pola ' + k + '.');
  }
  function num(v, name, min = -1000000, max = 1000000) {
    check(Number.isFinite(v) && v >= min && v <= max, 'Nieprawidłowa liczba w polu ' + name + '.');
  }
  function numberId(v, name) {
    check(Number.isSafeInteger(v) && v > 0 && v <= 9999999999, 'Nieprawidłowy numer ' + name + '.');
  }
  function text(v, len, name) {
    check(typeof v === 'string' && v.length <= len &&
        !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]|<\s*[/!a-z?]|javascript\s*:/i.test(v),
        'Niedozwolony lub za długi tekst w polu ' + name + '.');
  }
  function list(v, n) { check(Array.isArray(v) && v.length <= n, 'Nieprawidłowa lub zbyt długa lista.') }
  function table(o, label, each) {
    check(dict(o) && Object.keys(o).length <= 1000, 'Nieprawidłowa tabela ' + label + '.');
    for (const [k,v] of Object.entries(o)) {
      numberId(+k,label);
      check(String(+k) === k, 'Nieprawidłowy klucz ' + label + '.');
      each(v,+k);
    }
  }
  function flags(o, keys) {
    for (const k of keys.split(' ')) if (own(o,k)) check(typeof o[k] === 'boolean','Zła flaga ' + k + '.');
  }
  function fields(o, keys) {
    for (const k of keys.split(' ')) if (k) num(o[k], k);
  }
  function tool(t, id,plus) {
    const keys = 't r b s f type w a dx dz lx lz realX realZ md';
    shape(t,keys+' name');
    fields(t,keys);
    text(t.name,256,'nazwa T');
    check(t.t === id && (plus?[1,2,3,4,5,6,7]:[1,2,3,4,5]).includes(t.type) && [3,4].includes(t.md) &&
      t.a>0 && t.a<180 && t.b>0 && t.b<180 && t.s>0 && t.f>0 &&
      t.r>=0 && t.r<=150 && t.w>=0 && t.w<=2000 && (![3,4,6].includes(t.type) || t.w>0) &&
      (![3,6].includes(t.type) || (t.w<=300 && t.w>=2*t.r)), 'Sprawdź dane narzędzia T'+id+'.');
  }
  const elementFields = {S:'x z',L:'x z a l d',A:'x z i h r g',C:'b',R:'b',U:'x z f i h r a'};
  function contour(c) {
    shape(c,'items','name rev title x l page');
    if (own(c,'title')) text(c.title,100,'nazwa przykładu');
    if (own(c,'page')) text(c.page,50,'strona');
    for (const k of ['x','l']) if (own(c,k)) num(c[k],k,.01,2000);
    flags(c,'rev');
    if (own(c,'name')) text(c.name,256,'nazwa ICP');
    list(c.items,500);
    c.items.forEach((v,i) => {
      check(dict(v) && typeof v.k === 'string' && own(elementFields,v.k) &&
        (i===0) === (v.k==='S'), 'Sprawdź początek i rodzaj elementu ICP.');
      shape(v,'k',elementFields[v.k]+' tan long sol');
      flags(v,'tan long');
      for (const k of elementFields[v.k].split(' ')) if (v[k]!=null) num(v[k],k,-5000,5000);
      if (own(v,'sol')) check([0,1].includes(v.sol),'Błędny wariant ICP.');
      if (v.k==='S') fields(v,'x z');
      if (v.k==='L') check([v.x,v.z,v.a].some(Number.isFinite) &&
        (v.d==null || [1,2,3,4,6,7,8,9].includes(v.d)), 'Sprawdź linię ICP.');
      if (v.k==='A') check(v.r>0 && [2,3].includes(v.g), 'Sprawdź promień i kierunek łuku.');
      if (v.k==='R' || v.k==='C') check(v.b>0,'Sprawdź zaokrąglenie lub fazkę.');
      if (v.k==='U') { fields(v,'x z f'); check(v.f>0,'Sprawdź skok w podcięciu.') }
    });
    if (c.items.length) {
      const g = G.solve(c.items,c.rev);
      check(!g.error, 'Błąd konturu ICP. ' + (g.error || ''));
    }
  }
  const cycles = {
    blank:'x l i k b', long:'x z x2 z2 t s f', face:'x z x2 z2 t s f',
    rapid:'x z q t',change:'q t',groove:'x z x2 w t s f',thread:'x z z2 f t s',
    drill:'z2 t s f',icp:'x z n t s f',icpF:'x z n t s f',icpG:'x z n t s f'
  };
  function cycle(c,d,plus) {
    if(plus && dict(c) && typeof c.kind==='string' && P.has(c.kind)){
      numberId(c.t,'T');
      P.validate(c,d.tools[c.t],d.db);
      return;
    }
    check(dict(c) && typeof c.kind==='string' && own(cycles,c.kind),'Nieznany cykl.');
    const k=c.kind, rough=['icp','icpF','icpG','long','face'].includes(k);
    shape(c,'kind '+cycles[k], (k==='blank'?'j':'css ') + (rough?'p i k finish':k==='thread'?'u last':''));
    fields(c,cycles[k]);
    if (k==='blank') {
      check((!own(c,'j') || c.j===1) && c.x>0 && c.x<=2000 && c.l>0 && c.l<=1000 && c.b>=0 && c.b<c.l &&
        c.i>=0 && c.i<c.x && Math.abs(c.k)<=1000, 'Niewłaściwy półwyrób.');
      return;
    }
    numberId(c.t,'T');
    const t=d.tools[c.t];
    check(t,'Brak narzędzia T'+c.t+'.');
    flags(c,'finish last');
    for (const n of ['p','i','k','u']) if (c[n]!=null) num(c[n],n,0,2000);
    if (own(c,'css')) check([0,1].includes(c.css),'Zły tryb obrotów.');
    if (own(c,'q')) check([0,1,2].includes(c.q),'Zła kolejność Q.');
    if (own(c,'s')) check(c.s>0 && c.f>0,'Sprawdź S i F.');
    if (rough && !c.finish && k!=='icpG') check(c.p>=.01,'Za mały dosuw P.');
    if (k==='groove' || k==='icpG') check(t.type===3,'Wybierz nóż do rowków.');
    if (k==='groove') check(c.w>=t.w,'Szerokość rowka jest mniejsza od szerokości noża.');
    if (k==='thread') check(t.type===2 && c.z2<c.z && c.x>0,'Sprawdź cykl gwintu.');
    if (k==='drill') check(t.type===4,'Brak wiertła w cyklu.');
    if (k.startsWith('icp')) {
      numberId(c.n,'N');
      check(d.db[c.n],'Brak konturu N'+c.n+'.');
      const g=G.solve(d.db[c.n].items,d.db[c.n].rev);
      check(!g.error && !g.pending && g.segments.length,'Nieukończony kontur N'+c.n+' w programie.');
    }
  }
  // Zachowaj dokładną treść oraz komentarze. NS/NE wskazują bloki DIN, nie numery ICP.
  function dinTools(din, map) {
    return din.replace(/\[[^\]\n]*\]|\([^)\n]*\)|[;#][^\n]*|T[ \t]*=?[ \t]*[+-]?(?:\d+(?:\.\d*)?|\.\d+)/gi, word => {
      if (!/^T/i.test(word)) return word;
      return word.replace(/[+-]?[\d.]+$/, digits => {
        const id=+digits;
        numberId(id,'T w DIN');
        const to=map(id);
        return to===id ? digits : String(to);
      });
    });
  }
  function program(p,d,plus) {
    shape(p,'name cycles din','initialT');
    if (own(p,'initialT')) {
      numberId(p.initialT,'T początkowego');
      check(d.tools[p.initialT],'Brak początkowego narzędzia DIN.');
    }
    text(p.name,256,'nazwa programu');
    text(p.din,200000,'DIN');
    dinTools(p.din,id=>{check(d.tools[id],'Brak T'+id+' w DIN.'); return id});
    list(p.cycles,1000);
    p.cycles.forEach(c=>cycle(c,d,plus));
  }
  function task(e) {
    shape(e,'title x l b items','thread');
    text(e.title,80,'nazwa zadania');
    check(e.title.trim(),'Brak nazwy zadania.');
    num(e.x,'Ø',.01,2000); num(e.l,'długość',.01,1000); num(e.b,'chwyt',0,e.l);
    check(e.b<e.l,'Chwyt obejmuje cały detal.');
    list(e.items,150);
    check(e.items.length>=2,'Za krótki kontur zadania.');
    let last=0;
    for (const [i,v] of e.items.entries()) {
      shape(v,'k x z',v.k==='A'?'g r':'');
      check(i ? ['A','L'].includes(v.k) : v.k==='S' && v.z===0,'Zadanie musi zaczynać się na Z0.');
      num(v.x,'średnica',0,e.x);
      num(v.z,'Z',-e.l,last);
      last=v.z;
    }
    contour({name:'',items:e.items});
    const geo=G.solve(e.items);
    check(!geo.pending && geo.segments.length===e.items.length-1,'Nieciągły kontur zadania.');
    for (const [j,s] of geo.segments.entries()) {
      if (s.c) check(Math.abs(s.R-e.items[j+1].r)<.003,'Niezgodny promień.');
      for (let i=0;i<=32;i++) {
        const p=G.at(s,i/32);
        check(p.r>=-1e-7 && 2*p.r<=e.x+.000001 && (p.z>=e.b-e.l-1e-7 || Math.abs(2*p.r-e.x)<1e-7) &&
          p.z>=s.b.z-1e-7 && p.z<=s.a.z+1e-7,'Kontur wychodzi poza pręt, zawraca lub wchodzi w chwyt.');
      }
    }
    const end=e.items.at(-1);
    check(end.z===-e.l && end.x===e.x,'Kontur musi kończyć się na pełnej długości i średnicy pręta.');
    check(e.items.some(v=>v.x<e.x-.02) || own(e,'thread'),'Zadanie nie zawiera obróbki.');
    if (own(e,'thread')) {
      const t=e.thread;
      shape(t,'x f z2'); num(t.x,'M',.1,e.x); num(t.f,'skok',.05,t.x/2); num(t.z2,'koniec gwintu',e.b-e.l,-.01);
      check(e.items.some((p,i)=>i && p.k==='L' && p.x===t.x && e.items[i-1].x===t.x &&
        p.z<=t.z2 && e.items[i-1].z>t.z2),'Gwint nie pasuje do walca.');
    }
  }
  function state(d, single,plus) {
    shape(d,'programs id tools db setup',single?'':'done progress tasks');
    table(d.tools,'T',(t,id)=>tool(t,id,plus));
    if (!single) for (const t of (plus?[1,6,8,10,12,16,18,20]:[1,6,8,10,12]))
      check(d.tools[t], 'W kopii brakuje podstawowego narzędzia T'+t+'.');
    table(d.db,'N',contour);
    table(d.programs,'C',p=>program(p,d,plus));
    numberId(d.id,'C');
    check(d.programs[d.id] && (!single || Object.keys(d.programs).length===1),'Brak wybranego programu.');
    const s=d.setup, keys='cx cz limit zero t s f css x z';
    shape(s,keys+' zone','refX refZ'); fields(s,keys); flags(s,'refX refZ');
    if (s.zone!==null) num(s.zone,'strefa');
    check(d.tools[s.t] && s.s>0 && s.f>0 && s.limit>0 && [0,1].includes(s.css),'Sprawdź nastawy maszyny.');
    if (single) return;
    for (const k of ['done','progress']) {
      check(dict(d[k]),'Brak informacji o lekcjach.');
      for (const [i,v] of Object.entries(d[k])) {
        check((plus?/^[0-5]$/:/^(?:[0-9]|1[0-3])$/).test(i) && (k==='done' ? v===true :
          Number.isInteger(v) && v>=0 && v<(plus?lengths620:lessonLengths)[+i]),'Nieprawidłowy postęp lekcji.');
      }
    }
    if (own(d,'tasks')) { list(d.tasks,100); d.tasks.forEach(task) }
  }
  const lengths620=[42,93,96,65,83,9];
  const lessonLengths = [16,30,17,38,20,167,161,149,13,25,37,9,33,51];
  function validate(file) {
    shape(file,'format version kind data','machine');
    check(!own(file,'machine') || ['4110','620'].includes(file.machine),'Nieznana tokarka.');
    check(file.format===format && file.version===version,'Obcy format lub nieobsługiwana wersja pliku.');
    check(['program','backup','task'].includes(file.kind),'Nieznany rodzaj pliku.');
    if (file.kind==='task') task(file.data);
    else state(file.data,file.kind==='program',file.machine==='620');
    return file;
  }
  function decode(raw) {
    check(typeof raw==='string' && raw.length<=limit && new TextEncoder().encode(raw).length<=limit,'Plik przekracza 1 MiB.');
    const src=raw.replace(/^\uFEFF/,'');
    let file;
    try { file=JSON.parse(src) } catch { throw Error('Uszkodzony lub niepełny plik JSON.') }
    // JSON.parse zachowuje ostatni klucz. Odrzuć również powtórzenia z zapisem Unicode.
    const stack=[];
    for (const m of src.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]]/g)) {
      const v=m[0];
      if (v==='{' || v==='[') { stack.push(new Set()); check(stack.length<=16,'Zbyt głęboko zagnieżdżony plik.') }
      else if (v==='}' || v===']') stack.pop();
      else if (/^\s*:/.test(src.slice(m.index+v.length))) {
        const key=JSON.parse(v), set=stack.at(-1);
        check(!set.has(key),'Powtórzone pole w pliku.');
        set.add(key);
      }
    }
    return validate(file);
  }
  function encode(kind,d,machine='4110') {
    let data=d;
    if (kind==='program') {
      const p=d.programs[d.id], tools={}, db={};
      const use=id=>{tools[id]=d.tools[id]; return id};
      use(d.setup.t);
      if (p.initialT) use(p.initialT);
      dinTools(p.din,use);
      for (const c of p.cycles) {
        if (c.t) use(c.t);
        if (c.kind.startsWith('icp')) db[c.n]=d.db[c.n];
      }
      data={id:d.id,programs:{[d.id]:p},db,tools,setup:d.setup};
    }
    const raw=JSON.stringify({format,version,machine,kind,data});
    decode(raw);
    return raw;
  }
  function stable(v) {
    return JSON.stringify(v,(_,x)=>dict(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
  }
  const same=(a,b)=>stable(a)===stable(b);
  function plan(current,file,restore=false,machine='4110') {
    validate(file);
    const from=file.machine||'4110';
    check(from===machine,'Plik dla MANUALplus '+from+'. Przełącz tokarkę przed importem.');
    const src=file.data, notes=[];
    if (restore) {
      check(file.kind==='backup','Wymagana kopia danych.');
      return {data:clone(src), notes:['Wszystkie obecne dane zostaną zastąpione kopią.'],changed:!same(src,current)};
    }
    const data=clone(current);
    function addTask(item) {
      const tasks=data.tasks ??= [];
      let at=tasks.findIndex(v=>same(v,item));
      if (at<0) { at=tasks.length; tasks.push(clone(item)); notes.push('Nowe zadanie · '+item.title) }
      else notes.push('Zadanie już istnieje · '+item.title);
      return at;
    }
    let taskIndex;
    if (file.kind==='task') taskIndex=addTask(src);
    else {
      function merge(input, output, label, prepare=x=>x, defaultT=null) {
        const mapping={}, reserved=new Set(Object.keys(input));
        const withId=(v,n)=>label==='T'?{...v,t:+n}:v;
        // Zindeksuj wolne odpowiedniki jednokrotnie, także dla długich kopii.
        const equivalents = new Map();
        const signature=v=>{
          if (label==='C' && v.din.trim() && !v.initialT) return stable({...v,initialT:defaultT});
          return stable(withId(v,0));
        };
        for (const [id,v] of Object.entries(output)) if (!reserved.has(id)) {
          const key=signature(v);
          if (!equivalents.has(key)) equivalents.set(key,[]);
          equivalents.get(key).push(id);
        }
        for (const [k,value] of Object.entries(input)) {
          const v=prepare(clone(value));
          let n=k;
          if (output[k] && signature(output[k])!==signature(v)) {
            n=equivalents.get(signature(v))?.shift();
            if (!n) {
              let free=1;
              while (output[free] || reserved.has(String(free))) free++;
              n=String(free);
            }
          }
          if (n!==k) notes.push(label+k+' → '+label+n+(output[n]?' (już istnieje)':' (nowy numer)'));
          else if (!output[n]) notes.push('Dodaj '+label+n);
          if (!output[n]) output[n]=withId(v,n);
          mapping[k]=+n;
        }
        check(Object.keys(output).length<=1000,'Za dużo wpisów w tabeli '+label+'.');
        return mapping;
      }
      const tm=merge(src.tools,data.tools,'T'), nm=merge(src.db,data.db,'N');
      const cm=merge(src.programs,data.programs,'C',p=>{
        for (const c of p.cycles) {
          if (c.t) c.t=tm[c.t];
          if (c.kind.startsWith('icp')) c.n=nm[c.n];
        }
        // DIN może zaczynać się ruchem bez litery T. Zapamiętaj jego początkowe
        // narzędzie, gdy lokalny wybór jest inny. Samego tekstu nie uzupełniamy.
        if (p.initialT) p.initialT=tm[p.initialT];
        else if (p.din.trim() && tm[src.setup.t]!==data.setup.t) p.initialT=tm[src.setup.t];
        p.din=dinTools(p.din,t=>tm[t]);
        return p;
      },tm[src.setup.t]);
      if (file.kind==='program') {
        data.id=cm[src.id];
        notes.unshift('Program C'+data.id+' · '+(src.programs[src.id].name || 'bez nazwy'));
        if (data.programs[data.id].initialT)
          notes.push('Początkowe narzędzie DIN · T'+data.programs[data.id].initialT+'.');
        notes.push('Pozostają lokalne nastawy maszyny.');
      } else {
        for (const e of src.tasks || []) addTask(e);
        notes.unshift('Scalanie zachowuje lokalne nastawy i postępy. Pełny powrót do kopii wymaga osobnego potwierdzenia.');
      }
    }
    check((data.tasks?.length||0)<=100,'Limit 100 własnych zadań.');
    check(new TextEncoder().encode(JSON.stringify(data)).length<=limit-100,'Brak miejsca w kopii. Limit 1 MiB.');
    return {data,notes,taskIndex,changed:!same(data,current)};
  }
  return {decode,encode,plan,limit,validate};
})();
if (typeof module!=='undefined') module.exports=Exchange;
