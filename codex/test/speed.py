#!/usr/bin/python3
"""Czas pracy kodu w WebKitGTK na tym samym sztucznym detalu. Nie mierzy odświeżania monitora."""
from pathlib import Path
import sys
import tempfile
import time

base=Path(__file__).resolve().parent.parent
installed='--installed' in sys.argv
sys.path.insert(0,'/usr/share/trener4110' if installed else str(base/'linux'))
import trener4110 as app
if not installed:
    app.PAGE=base/'Trener4110-Linux.html'
app.request_poweroff=None
BENCH="""
(()=>{
  const report=text=>window.webkit.messageHandlers.desktop.postMessage('BENCH '+text);
  const bench=(name,n,run)=>{
    const times=[];
    for (let i=0;i<n;i++) {
      const t=performance.now();run(i);times.push(performance.now()-t);
    }
    const avg=times.reduce((a,b)=>a+b)/n;
    report(name+' n='+n+' avg_ms='+avg.toFixed(2)+' max_ms='+Math.max(...times).toFixed(2));
  };
  chooseLathe('4110');
  bench('tryby',4,()=>{act('teach');act('home')});
  act('teach');act('add');act('c-blank');
  const g=$('graph');
  bench('cyfra',12,i=>act(i%2?'del':'4'));
  report('ten_sam_canvas='+($('graph')===g));
  act('home');
  model=M.stock();manual=true;
  const s=setup(),t=tool();
  bench('plan_walca',1,()=>M.plan(model,{kind:'long',x:64,z:2,x2:44,z2:-47,p:3},t,D.db,s));
  const move=i=>({type:'cut',t:1,path:[G.pt(-i*3,27),G.pt(-i*3-3,27)]});
  bench('skrawanie',10,i=>M.execute(model,move(i),t,s));
  prog().cycles=[{kind:'din',t:1,path:move(0).path,f:.4}];
  act('run');startJob('run',true);job.current=prog().cycles[0];
  job.done=false;job.running=true;spin=true;job.i=1;
  job.moves=Array.from({length:18},(_,i)=>move(i+1));
  render();
  const old=$('graph');
  bench('ruch_2D',8,()=>{advance();render()});
  report('ruch_ten_sam_canvas='+($('graph')===old));
  if(job.failed)throw Error(msg);
  prefer3D=true;render();
  bench('ruch_3D',4,()=>{advance();render()});
  if(job.failed)throw Error(msg);
  pause();render();
  bench('bez_zmian_3D',8,()=>render());
  M.execute(model,{type:'thread',pitch:1.5,depth:.8,path:[G.pt(0,27),G.pt(-28,27)]},D.tools[8],s);
  bench('gwint_3D',2,()=>{model.revision++;render()});
  const profile=M.measure(model,-15);
  if(profile.x!==52.4)throw Error('Profil '+profile.x);
  act('home');
  return 'OK średnica '+profile.x;
})()
"""

class Check(app.Trainer):
    def on_message(self,manager,result):
        raw=result.get_js_value().to_string()
        if raw.startswith('BENCH '):
            print(raw,flush=True)
        else:
            super().on_message(manager,result)
    def do_activate(self):
        self.t0=time.perf_counter()
        super().do_activate()
        self.web.connect('load-changed',self.loaded)
    def loaded(self,web,event):
        if event==app.WebKit2.LoadEvent.FINISHED:
            print('BENCH start_ms=%.2f'%((time.perf_counter()-self.t0)*1000),flush=True)
            web.evaluate_javascript(BENCH,-1,None,None,None,self.done)
    def done(self,web,result):
        try:
            print('BENCH',web.evaluate_javascript_finish(result).to_string(),flush=True)
            self.passed=True
        finally:
            self.quit()

with tempfile.TemporaryDirectory(dir=None if installed else base/'.work') as folder:
    app.SAVE=Path(folder)/'stan.json'
    check=Check()
    check.set_application_id(None)
    check.passed=False
    app.GLib.timeout_add_seconds(330,check.quit)
    check.run([sys.argv[0]])
    if not check.passed:
        sys.exit('BENCH FAIL')
