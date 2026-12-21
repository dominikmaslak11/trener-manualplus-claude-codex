'use strict';
// Wyłącznie lokalny WebKitGTK. Przeglądarka, Android i lekcje nie wyłączają komputera.
(() => {
  const host=window.webkit?.messageHandlers?.poweroff;
  if (!host || !window.trenerStore) return;
  const benches={}, drafts={};
  let busy=false;
  // Długie, niezmienne walce przechowujemy jako pojedyncze serie.
  // Pojedyncze próbki łuków i gwintów zachowują pełną precyzję.
  function pack(values) {
    const out=[];
    for (let i=0;i<values.length;) {
      const v=values[i];
      if (!Number.isFinite(v)) throw Error('Sprawdź profil materiału.');
      let j=i+1;
      while(j<values.length && values[j]===v) j++;
      out.push(j===i+1 ? v : [j-i,v]);
      i=j;
    }
    return out;
  }
  function unpack(values,out) {
    let pos=0;
    for (const item of values) {
      const [count,v]=Array.isArray(item)?item:[1,item];
      if (!Number.isInteger(count)||count<=0||pos+count>out.length||!Number.isFinite(v))
        throw Error('Błąd długości profilu.');
      if (count===1) out[pos]=v;
      else out.fill(v,pos,pos+count);
      pos+=count;
    }
    if(pos!==out.length) throw Error('Niekompletny profil.');
  }
  function encode(m) {
    const {x,l,k,b,i,slots}=m;
    return {x,l,k,b,i,slots,out:pack(m.out),inside:pack(m.inside)};
  }
  function decode(v) {
    const m=M.stock(v);
    unpack(v.out,m.out);
    unpack(v.inside,m.inside);
    if (!Array.isArray(v.slots)||v.slots.length>10000 ||
        v.slots.some(s=>![s.lo,s.hi,s.z].every(Number.isFinite)||s.hi<=s.lo))
      throw Error('Błąd rowków czołowych.');
    m.slots=v.slots;
    return m;
  }
  function park() {
    if (lesson) return;
    benches[machineId]={stock:manual?model:null,speed,step,idx,contourId};
  }
  function restore() {
    const v=benches[machineId];
    if (!v) return;
    if(v.stock) {model=v.stock; manual=true}
    speed=v.speed;
    step=v.step;
    idx=Math.max(0,Math.min(v.idx,prog().cycles.length-1));
    contourId=v.contourId;
  }
  // Jeden ostatni wpis na każdy program C. Nie dopisujemy niepełnych cykli do programu.
  const settings=['tech','measure','correct','zone','changePos'];
  const contourKinds=['S','L','A','U','C','R'];
  const draft=()=>drafts[machineId]?.[D.id];
  function saveDraft() {
    if (lesson || !form) return;
    const {kind,o,fields,at}=form;
    const isTool=kind==='tool', isElement=contourKinds.includes(kind);
    if (!isTool&&!o.kind&&!isElement&&!settings.includes(kind)) return;
    const toolData=isTool||kind==='measure'||kind==='correct';
    const original=toolData?D.tools[targetT]:isElement?cn()?.items:prog().cycles[idx];
    const d={idx,kind,o:copy(o),field:fields[at],targetT,
      buffer:view==='form'&&!freshInput?buffer:null,original:copy(original??null),
      editing:isTool?editingTool:!!o.kind&&editing};
    if (isElement) {
      const parent=formStack.at(-1)?.form;
      Object.assign(d,{ci,editIndex,contourId,insert:formStack.at(-1)?.view==='insert',center:fields.includes('i'),
        parent:parent?.o.kind?copy(parent.o):null,editing});
    }
    (drafts[machineId]??={})[D.id]=d;
  }
  function canResume() {
    return !!draft() && !lesson && view==='home' && !off;
  }
  function resume() {
    if (!canResume()) return;
    const d=draft(), toolData=['tool','measure','correct'].includes(d.kind);
    const isElement=contourKinds.includes(d.kind);
    const current=toolData?D.tools[d.targetT]:isElement?D.db[d.contourId]?.items:prog().cycles[d.idx];
    if ((isElement||d.editing||['measure','correct'].includes(d.kind)) &&
        JSON.stringify(current)!==JSON.stringify(d.original))
      throw Error('Dane zmieniły się od czasu rozpoczęcia wpisu. Nie zastąpiono ich szkicem.');
    if (d.kind==='tool') {
      editingTool=d.editing; targetT=d.targetT;
      view='tools'; toolBack='home';
      openForm('tool',copy(d.o));
    } else if (settings.includes(d.kind)) {
      targetT=d.targetT;
      openForm(d.kind,copy(d.o));
    } else {
      idx=Math.max(0,Math.min(d.idx,prog().cycles.length-1));
      editing=d.editing;
      const c=isElement?d.parent:d.o;
      if (c) {
        view='teach'; origin='teach';
        cycle(c.kind,c);
        if(c.finish&&!Plus.has(c.kind))
          form.fields=form.fields.filter(k=>!['p','i','k'].includes(k));
      }
      if (isElement) {
        openICP(d.contourId);
        ci=d.ci; editIndex=d.editIndex;
        if (d.insert) view='insert';
        element(d.kind==='A'&&d.center?'e-center'+d.o.g:'e-'+d.kind,d.o);
      }
    }
    form.at=Math.max(0,form.fields.indexOf(d.field));
    freshInput=d.buffer==null;
    buffer=d.buffer??'';
    delete drafts[machineId][D.id];
  }
  function saveAndAsk() {
    if (busy||lesson||view!=='home'||off||$('files').open||$('selector').open) return;
    pause();
    if (unreadable) {
      say('Nie udało się odczytać starego zapisu. Komputer pozostaje włączony.',true);
      render();return;
    }
    busy=true;
    try {
      park();
      const profiles={};
      for (const [id,v] of Object.entries(benches))
        profiles[id]={...v,stock:v.stock?encode(v.stock):null};
      const state=packed(), work=JSON.stringify({version:1,profiles,drafts});
      say('Zapisuję i sprawdzam obie tokarki…');
      render();
      host.postMessage(JSON.stringify({state,work}));
    } catch (e) {
      busy=false;
      say('Nie zapisano pracy. Komputer pozostaje włączony.',true);
      render();
    }
  }
  function reply(status,failed,saveError) {
    busy=false;
    storage=!saveError;
    window.trenerStore.last=saveError?null:packed();
    say(status,failed);
    render();
  }
  window.trenerWorkshop={park,restore,saveAndAsk,saveDraft,resume,canResume,reply,
    forgetDraft(kind){
      if (!kind) delete drafts[machineId];
      else if (draft()?.kind===kind) delete drafts[machineId][D.id];
    },
    get busy(){return busy}};
  if(window.savedWorkshop) {
    try {
      const w=JSON.parse(window.savedWorkshop);
      if(w.version!==1) throw Error('Nieobsługiwana wersja warsztatu.');
      for (const id of ['4110','620']) {
        const v=w.profiles[id], d=w.drafts[id];
        if(v) {
          if(![v.speed,v.step,v.idx,v.contourId].every(Number.isFinite)) throw Error('Błąd nastaw.');
          benches[id]={...v,stock:v.stock?decode(v.stock):null};
        }
        if (d) {
          drafts[id]={};
          for (const [program,entry] of Object.entries(d))
            if (/^[1-9]\d*$/.test(program) && entry.o &&
                (Object.hasOwn(specs,entry.kind)||Plus.has(entry.kind)||contourKinds.includes(entry.kind)))
              drafts[id][program]=entry;
        }
      }
      restore();
      say('Odtworzono pracę. Napędy są zatrzymane.');
    } catch {
      say('Wczytano programy. Nie udało się odtworzyć materiału.',true);
    }
    delete window.savedWorkshop;
    render();
  }
})();
