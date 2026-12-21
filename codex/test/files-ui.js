// Dołączane jedynie do roboczej strony testowej. Wymaga pustego profilu.
(async function checkTransfers() {
  const marker=document.createElement('div');
  marker.style.cssText='position:fixed;left:0;top:0;padding:7px;background:#a00;color:white;z-index:5000';
  document.body.appendChild(marker);
  function check(v,label) { if (!v) throw Error(label+' '+msg+' '+$('fileStatus').textContent) }
  async function upload(raw, reject=false) {
    act('home');
    const before=JSON.stringify(homeData), disk=localStorage.getItem(saveKey);
    document.querySelector('[data-id=files]').click();
    const dt=new DataTransfer();
    dt.items.add(new File([raw],'test.json',{type:'application/json'}));
    $('fileInput').files=dt.files;
    await $('fileInput').onchange({target:$('fileInput')});
    check(before===JSON.stringify(homeData) && disk===localStorage.getItem(saveKey),'Przed zatwierdzeniem');
    if (reject) {
      check($('fileApply').hidden && $('fileStatus').className==='error','Odrzucenie');
      $('files').close();
      return;
    }
    if ($('fileApply').hidden) {
      check($('fileStatus').textContent.startsWith('Dane już'), 'Duplikat');
      $('files').close();
    } else $('fileApply').click();
    check(!$('files').open && packed()===localStorage.getItem(saveKey),'Zapis');
  }
  try {
    check(!localStorage.getItem(saveKey),'Użyj pustego profilu!');
    if ($('selector').open) document.querySelector('[data-lathe="4110"]').click();
    let n=0;
    for (const [taskRaw,programRaw] of window.testData) {
      marker.textContent='Plik '+(n+1);
      await upload(taskRaw);
      check(view==='task' && $('graph') && task===3+n,'Rysunek');
      act('hintNext'); check(hintStep===0,'Podpowiedź');
      act('dimensions');
      await upload(taskRaw);
      check(homeData.tasks.length===1+n,'Zduplikowano zadanie');
      await upload(programRaw);
      const id=D.id;
      check(view==='teach','Program');
      await upload(programRaw);
      check(D.id===id && Object.keys(D.programs).length===2+n,'Zduplikowano program');
      act('home');act('run');act('graphics');
      check(job?.done && !job.failed,'Grafika');
      act('home');act('tasks');act('assignment'+(3+n));act('grade');
      check(msg.startsWith('Zaliczone'),'Ocena');
      await upload(taskRaw.substring(1),true);
      await upload(programRaw.replace('"name":','"__proto__":{},"name":'),true);
      n++;
    }
    check(Exchange.decode(Exchange.encode('backup',homeData)).data.tasks.length===n,'Kopia');
    act('home');act('tasks');act('assignment3');
    const steps=typeof testProfileUI==='function'?await testProfileUI():0;
    marker.style.background='#006834';
    marker.textContent=document.title='TEST OK · '+n+' zadania, programy i ocena · 620 kroków '+steps;
  } catch(e) { marker.textContent=document.title='BŁĄD '+e.message }
})();
