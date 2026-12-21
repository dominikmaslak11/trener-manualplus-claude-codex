#!/usr/bin/python3
"""Ruch ze zwykłym zegarem WebKitu. Sprawdza zatrzymanie i odczyt po obróbce."""
from pathlib import Path
import sys
import tempfile

base=Path(__file__).resolve().parent.parent
installed='--installed' in sys.argv
sys.path.insert(0,'/usr/share/trener4110' if installed else str(base/'linux'))
import trener4110 as app
app.request_poweroff=None
if not installed:
    app.PAGE=base/'Trener4110-Linux.html'
SCRIPT="""
(async ()=>{
 const log=s=>window.webkit.messageHandlers.desktop.postMessage('MOTION '+s);
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 const check=(v,s)=>{if(!v)throw Error(s)};
 try {
  chooseLathe('4110');
  window.addEventListener('error',e=>log('BŁĄD '+e.message));
  for(const mode of [false,true]) {
   act('home');
   if (mode!==prefer3D) act('solid');
   prog().cycles=[{kind:'din',t:1,path:[G.pt(0,27),G.pt(-60,27)],f:.4}];
   act('run');
   act('start');
   check(job.running,'Nie ruszyła symulacja '+msg);
   let count=0, last=null, worst=0, active=0, mark=performance.now(), prev=mark;
   while(!job.done && count<100) {
    await frame();
    if (job.failed)throw Error(msg);
    if (last===job.pos) {
      check(job.done||job.running,'Zatrzymanie bez polecenia '+msg);
      check(performance.now()-prev<10000,'Brak przesuwu '+msg);
      continue;
    }
    const now=performance.now();
    worst=Math.max(worst,now-prev);prev=now;
    last=job.pos;count++;
    const values=$('dro').firstElementChild.querySelectorAll('b');
    check(values[0].textContent==='X'+fmt(setup().x)&&values[1].textContent==='Z'+fmt(setup().z),'Niezgodne liczniki');
    if(count===3) {
      active+=now-mark;
      const t=performance.now();
      act('stop');
      check(!job.running && !spin,'STOP');
      log((mode?'3D':'2D')+' stop_handler_ms='+(performance.now()-t));
      await new Promise(resolve=>setTimeout(resolve,300));
      check(last===job.pos,'Ruch mimo STOP');
      prev=mark=performance.now();
      act('start');
      log('wznowienie '+job.running+' '+job.pos.z);
    }
   }
   active+=performance.now()-mark;
   check(job.done && !job.failed && !spin,'Koniec programu');
   const diameter=M.measure(model,-44).x;
   check(Math.abs(diameter-54)<1e-6,'Obróbka '+diameter);
   log((mode?'3D':'2D')+' pozycji='+count+' czas_ms='+active+' max_odstep_ms='+worst+' X='+diameter);
  }
  log('OK');
 } catch(e) {log('BŁĄD '+e.message+' '+e.stack)}
})();
true
"""
class Check(app.Trainer):
    def on_message(self,manager,result):
        raw=result.get_js_value().to_string()
        if raw.startswith('MOTION '):
            print(raw,flush=True)
            if raw=='MOTION OK' or raw.startswith('MOTION BŁĄD'):
                self.passed=raw=='MOTION OK'
                self.quit()
        else:
            super().on_message(manager,result)
    def do_activate(self):
        super().do_activate()
        self.web.connect('load-changed',self.loaded)
    def loaded(self,web,event):
        if event==app.WebKit2.LoadEvent.FINISHED:
            web.evaluate_javascript(SCRIPT,-1,None,None,None)

with tempfile.TemporaryDirectory(dir=None if installed else base/'.work') as folder:
    app.SAVE=Path(folder)/'stan.json'
    check=Check()
    check.set_application_id(None)
    check.passed=False
    app.GLib.timeout_add_seconds(180,check.quit)
    check.run([sys.argv[0]])
    if not check.passed:
        sys.exit('MOTION FAIL')
