#!/usr/bin/python3
"""Osobny zapis testowy 1.1, dwa profile, widok 3D i rzeczywiste zdarzenia myszy X11."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
base = Path(__file__).resolve().parent.parent
installed = '--installed' in sys.argv
sys.path.insert(0, '/usr/share/trener4110' if installed else str(base / 'linux'))
import trener4110 as app
if not installed:
    app.PAGE = base / 'Trener4110-Linux.html'

STEPS=[
"""if (!$('selector').open) throw Error('Brak wyboru');
document.querySelector('[data-lathe="620"]').click();
if (D.tools[6].dx || homeData.done[2] || !on620()) throw Error('Migracja');
D.tools[6].dx=.015;
prog().name='Na 620';
document.querySelector('[data-id=solid]').click();
if (!paint.solid || !Solid.frames) throw Error('Brak widoku 3D');
window.initial=Solid.frames;
window.angles=Solid.angle.join();
const rect=$('graph').getBoundingClientRect();
return [rect.x+rect.width/2,rect.y+rect.height/2].map(Math.round).join(' ');""",
"""if (Solid.frames!==window.initial) throw Error('Przeliczenie w spoczynku');
return 'Spoczynek bez nowych klatek';""",
"""if (angles===Solid.angle.join()) throw Error('Brak obrotu');
render();
const f=Solid.frames;
render();
if(Solid.frames!==f) throw Error('Brak pamięci podręcznej');
document.querySelector('[data-id=switchLathe]').click();
document.querySelector('[data-lathe="4110"]').click();
if (!paint.solid || D.tools[6].dx!==.123 || !D.done[2]) throw Error('Zaginęły dane 4110');
chooseLathe('620');
act('learn');act('restart');
while(lesson.at<lesson.steps.length){
 const n=lesson.at;
 act('show');
 if(n===lesson.at || job?.failed) throw Error(n+' '+msg);
}
if(paint.solid || cursor!==-3 || M.measure(model,-3).sections.length!==2) throw Error('Pomiar 2D');
act('exitLesson');act('home');
document.querySelector('[data-cmd=keys]').click();
if ($('keys').offsetWidth) throw Error('F9');
for(const id of ['selector','files']){
 act(id==='selector'?'switchLathe':'files');
 const dialog=$(id),b=dialog.querySelector('button').getBoundingClientRect();
 if(!dialog.open || !dialog.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))) throw Error('Zasłonięte '+id);
 dialog.close();
}
document.querySelector('[data-cmd=keys]').click();
return 'Obrót, oba profile, 3D, pomiar 2D, okna po F9';""",
"""if(!on620() || !prefer3D || $('selector').open || !D.done[0] || D.tools[6].dx!==.015 || prog().name!=='Na 620') throw Error('Zapis 620');
chooseLathe('4110');
if (D.tools[6].dx!==.123 || prog().name!=='Stary C1') throw Error('Zapis 4110');
chooseLathe('620');
return 'Powrót obu profili i 3D po restarcie';"""
]

class ProfileTest(app.Trainer):
    def __init__(self):
        super().__init__()
        self.set_application_id(None)
        self.index=0
        self.passed=False

    def error(self,title,details):
        print('BŁĄD GTK',title,details,flush=True)
        self.quit()

    def on_crash(self,web,reason):
        print('BŁĄD procesu',reason,flush=True)
        self.quit()

    def do_activate(self):
        super().do_activate()
        self.web.connect('load-changed',self.loaded)

    def loaded(self,web,event):
        if event==app.WebKit2.LoadEvent.FINISHED:
            app.GLib.timeout_add(850,self.run_step)

    def run_step(self):
        code='(()=>{try{'+STEPS[self.index]+'}catch(e){return "JS ERROR "+e.message+" "+e.stack}})()'
        self.web.evaluate_javascript(code,-1,None,None,None,self.result)
        return False

    def result(self,web,response):
        try:
            value=web.evaluate_javascript_finish(response).to_string()
            print('PROFIL', self.index, value,flush=True)
            if value.startswith('JS ERROR'):
                raise ValueError(value)
            self.index+=1
            if self.index==1:
                self.point=[int(x) for x in value.split()]
            elif self.index==2:
                x,y=self.point
                subprocess.Popen(['xdotool','mousemove',str(x),str(y),'sleep','.3','mousedown','1',
                   'sleep','.3','mousemove',str(x+18),str(y+12),'sleep','.5','mouseup','1'])
            elif self.index==3:
                app.GLib.timeout_add(800,self.restart)
                return
            elif self.index==4:
                self.passed=True
                app.GLib.timeout_add(1500,self.finish)
                return
            app.GLib.timeout_add(2400,self.run_step)
        except Exception as exc:
            print('BŁĄD',exc,flush=True)
            self.quit()

    def restart(self):
        old=self.window
        self.window=None
        self.do_activate()
        old.destroy()
        return False

    def finish(self):
        if '--screenshot' in sys.argv:
            subprocess.run(['python3','/screen.py'],check=True)
        self.quit()
        return False

with tempfile.TemporaryDirectory(dir=None if installed else base/'.work') as folder:
    app.SAVE=Path(folder)/'stan.json'
    tool=dict(t=6,name='Test',type=1,r=.4,b=55,a=93,w=0,s=220,f=.25,md=3,dx=.123,dz=0,lx=92,lz=62,realX=92,realZ=62)
    app.SAVE.write_text(json.dumps(dict(programs={1:dict(name='Stary C1',cycles=[],din='')},id=1,db={},
        tools={1:dict(tool,t=1),6:tool},setup=dict(t=1,s=200,f=.4,css=1,limit=2000,x=150,z=50),
        done={2:True},progress={})))
    test=ProfileTest()
    app.GLib.timeout_add_seconds(280,test.quit)
    test.run([sys.argv[0]])
    if not test.passed:
        sys.exit('BŁĄD profili lub 3D')
