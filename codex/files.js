'use strict';
// Wszystkie teksty, w tym nazwy pochodzące z pliku, trafiają do textContent.
const Files = (() => {
  const box=$('files'), native=window.webkit?.messageHandlers?.documents;
  let proposal, file, busy=false, restoring=false, pendingSave;
  const status=(s,error=false)=>{
    $('fileStatus').textContent=s;
    $('fileStatus').className=error?'error':'';
  };
  function lock(value) {
    busy=value;
    box.querySelectorAll('button').forEach(b=>b.disabled=value);
  }
  function clear() {
    proposal=file=null;
    restoring=false;
    $('changes').textContent='';
    $('fileApply').hidden=$('fileRestore').hidden=true;
  }
  function fail(e) {
    lock(false); clear(); pendingSave=null;
    status(e.message || 'Nie udało się otworzyć pliku.',true);
  }
  function open() {
    if (lesson || job?.running) return;
    clear(); lock(false);
    $('fileTitle').textContent='Pliki · MANUALplus '+machineId;
    $('fileExport').textContent='Eksport C'+homeData.id;
    status('Wybierz program przed eksportem. Kopia zawiera też ustawienia i lekcje.');
    box.showModal();
  }
  function preview(restore) {
    restoring=restore;
    proposal=Exchange.plan(homeData,file,restore,machineId);
    $('changes').textContent=proposal.notes.join('\n');
    $('changes').scrollTop=0;
    $('fileApply').hidden=!proposal.changed;
    $('fileApply').textContent=restore?'Tak, zastąp wszystkie dane':'Zastosuj zmiany';
    $('fileRestore').hidden=file.kind!=='backup';
    $('fileRestore').textContent=restore?'Wróć do scalania':'Przywróć całą kopię…';
    status(!proposal.changed?'Dane już są w trenerze. Nie ma zmian.':restore?
      'Uwaga! Utracisz bieżące programy, narzędzia, zadania i postępy.':'Podgląd importu · jeszcze nic nie zapisano.',restore);
  }
  function receive(bytes) {
    let source;
    try { source=new TextDecoder('utf-8',{fatal:true}).decode(bytes) }
    catch { throw Error('Plik musi zawierać tekst UTF-8.') }
    file=Exchange.decode(source);
    preview(false);
  }
  function finish() {
    window.trenerWorkshop?.forgetDraft();
    D=homeData=proposal.data;
    const target=proposal.taskIndex;
    storage=true;
    goHome();
    model=M.stock(); manual=spin=false;
    clipboard=null; idx=ci=ti=task=0; contourId=1; hintStep=-1;
    if (target!=null) { task=Examples.length+target; taskBack='home'; view='task' }
    else if (file.kind==='program') view='teach';
    say('Import zakończony.'); lock(false); box.close(); clear(); render();
  }
  function commit() {
    if (!proposal?.changed) return;
    if (unreadable) throw Error('Nie można odczytać starego zapisu. Nie zmieniono danych.');
    const raw=packed(proposal.data);
    if (native) {
      lock(true); pendingSave=raw;
      native.postMessage(JSON.stringify({action:'commit',raw}));
    } else {
      try { localStorage.setItem(saveKey,raw) }
      catch { throw Error('Brak miejsca na zapis. Dotychczasowe dane pozostały bez zmian.') }
      finish();
    }
  }
  function reply(result,body='') {
    try {
      lock(false);
      if (result==='committed' && pendingSave) {
        window.trenerStore.last=pendingSave; pendingSave=null;
        finish();
      } else if (result==='read') {
        receive(Uint8Array.from(atob(body), c=>c.charCodeAt(0)));
      } else if (result==='cancel') status('Anulowano. Dane pozostały bez zmian.');
      else if (result==='saved') status('Zapisano plik.');
      else throw Error(body || 'Nie udało się zapisać pliku.');
    } catch (e) { fail(e) }
  }
  function send(action) {
    clear();
    const reading=action==='read';
    const raw=reading?'':Exchange.encode(action,homeData,machineId);
    const name=action==='program'?'C'+homeData.id+'.json':'Trener'+machineId+'-kopia.json';
    if (native || window.TrenerDocuments) {
      lock(true);
      status('Wybierz plik w oknie systemowym.');
      if (native) native.postMessage(JSON.stringify({action,name,raw}));
      else window.TrenerDocuments.choose(action,name,raw);
    } else if (reading) {
      const input=$('fileInput');
      input.value=''; input.click();
      status('Wybierz plik JSON.');
    } else {
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      a.download=name; a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      status('Przekazano do pobrania · '+name);
    }
  }
  if (box?.showModal) {
    box.addEventListener('cancel',e=>{ if (busy) e.preventDefault() });
    box.addEventListener('click',e=>{
      e.stopPropagation();
      if (busy) return;
      try {
        const action=e.target.closest('button')?.dataset.action;
        if (action==='close') box.close();
        else if (action==='apply') commit();
        else if (action==='restore') preview(!restoring);
        else if (action) send(action);
      } catch (err) { fail(err) }
    });
    $('fileInput').onchange=async e=>{
      const chosen=e.target.files[0];
      if (!chosen) return;
      lock(true);
      try {
        if (chosen.size>Exchange.limit) throw Error('Plik przekracza 1 MiB.');
        receive(new Uint8Array(await chosen.arrayBuffer()));
      } catch (err) { fail(err) }
      finally { lock(false) }
    };
  }
  return {open,reply};
})();
