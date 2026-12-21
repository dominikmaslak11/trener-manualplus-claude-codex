#!/usr/bin/python3
"""Próba GTK bez wyłączania komputera. Systemowe żądanie zastępuje funkcja testowa."""
import json
from pathlib import Path
import sys
import subprocess
import tempfile

base=Path(__file__).resolve().parent.parent
installed='--installed' in sys.argv
sys.path.insert(0,'/usr/share/trener4110' if installed else str(base/'linux'))
import trener4110 as app

if not installed:
    app.PAGE=base/'Trener4110-Linux.html'

PREPARE="""
chooseLathe('4110');
act('learn');act('restart');act('show');act('show');
if(!off||lesson.at!==2||window.trenerWorkshop.busy) throw Error('Wyłącz w lekcji');
act('show');act('exitLesson');act('home');
prog().name='Wałek 4110'; D.tools[6].dx=.123; prog().din='N10 G1 X44 Z-15';
model=M.stock({x:44,l:80,k:0,b:12});manual=true;model.out[100]=17.125;
act('teach');act('add');act('c-icp');act('editContour');act('insert');
act('3');act('7');act('home');
act('teach');act('programs');act('2');act('store');act('home');
act('tools');act('editTool');act('field2');act('9');act('8');act('home');
act('teach');act('programs');act('1');act('store');act('home');
chooseLathe('620');
const b={kind:'blank',x:60,l:80,k:0,i:6,b:15,j:1};
const c=Plus.clean(Plus.initial('axial',b,D.tools));
prog().cycles=[b,c]; prog().name='Próba 620';
act('run');act('graphics');
if(!job.done||job.failed)throw Error(msg);
act('home');act('teach');act('add');act('threadMenu');act('c-taper');
act('4');act('5');act('home');
if(!window.trenerWorkshop.canResume())throw Error('Brak szkicu');
document.querySelector('[data-id=shutdown]').click();
"""
CHECK="""
if(!on620() || prog().name!=='Próba 620' || !manual||job||spin) throw Error('Stan 620');
if(JSON.stringify(M.measure(model,-3).sections)!=='[[3,10],[16,30]]') throw Error('Materiał 620');
if(!window.trenerWorkshop.canResume())throw Error('Nie wczytano szkicu');
document.querySelector('[data-id=resumeDraft]').click();
if(form.kind!=='taper'||buffer!=='45'||freshInput)throw Error('Szkic gwintu');
act('home');
chooseLathe('4110');
if(prog().name!=='Wałek 4110'||D.progress[0]!==3||D.tools[6].dx!==.123||
   prog().din!=='N10 G1 X44 Z-15'||model.out[100]!==17.125)throw Error('Stan 4110');
act('resumeDraft');
if (form?.kind!=='S'||buffer!=='37'||freshInput||contourId!==1)throw Error('Szkic ICP');
act('enter');act('0');act('store');act('back');act('back');
if (cn().items[0]?.x!==37 || form?.kind!=='icp')throw Error('Powrót do cyklu ICP');
act('home');act('teach');act('programs');act('2');act('store');act('home');
act('resumeDraft');
if (form?.kind!=='tool'||form.at!==2||buffer!=='98'||freshInput)throw Error('Szkic T w C2');
act('home');
act('F1');
"""

class Test(app.Trainer):
    def __init__(self):
        super().__init__()
        self.set_application_id(None)
        self.stage=int('--restore' in sys.argv)
        self.dialogs=0
        self.result_ok=False
        self.calls=0
        self.errors=[]
        # Żadna ścieżka tego testu nie powinna wysłać żądania do systemu.
        app.request_poweroff=self.fake_power

    def fake_power(self):
        self.calls+=1
        if self.stage==1:
            raise app.GLib.Error('Test odmowy systemu')
        assert self.stage==2 and self.calls==2
        assert app.read_work(app.read_state(app.SAVE))
        self.window.connect('destroy', self.closed)
        print('OK · zgoda dopiero po zapisie i odczycie, wywołanie testowe',flush=True)

    def closed(self, window):
        self.result_ok=True

    def error(self,title,details):
        print('KOMUNIKAT',title,details,flush=True)
        self.errors.append(title)
        if 'System nie potwierdził' not in title:
            self.quit()

    def do_activate(self):
        super().do_activate()
        self.web.connect('load-changed',self.loaded)

    def loaded(self,web,event):
        if event==app.WebKit2.LoadEvent.FINISHED:
            app.GLib.timeout_add(450,self.execute,PREPARE if self.stage==0 else CHECK)

    def execute(self,script):
        code='(()=>{try{'+script+';return "OK"}catch(e){return "BŁĄD "+e.message+" "+e.stack}})()'
        self.web.evaluate_javascript(code,-1,None,None,None,self.checked)
        return False

    def checked(self,web,response):
        try:
            result=web.evaluate_javascript_finish(response).to_string()
            print('JS',self.stage,result,flush=True)
            if result!='OK':
                self.quit()
        except Exception as exc:
            print('BŁĄD',exc,flush=True)
            self.quit()

    def confirm_poweroff(self):
        self.dialogs+=1
        state=app.read_state(app.SAVE)
        assert json.loads(app.read_work(state))['profiles']['620']['stock']['slots']
        assert self.dialogs==max(1,self.stage)
        def respond():
            for dlg in app.Gtk.Window.list_toplevels():
                if isinstance(dlg,app.Gtk.MessageDialog) and dlg.get_visible():
                    if dlg.get_default_widget()!=dlg.get_widget_for_response(app.Gtk.ResponseType.CANCEL):
                        print('BŁĄD ustawienia domyślnego',flush=True)
                        dlg.response(app.Gtk.ResponseType.CANCEL)
                        self.quit()
                        return False
                    if self.stage==0:
                        dlg.activate_default()
                    else:
                        dlg.response(app.Gtk.ResponseType.ACCEPT)
                    return False
            return True
        app.GLib.timeout_add(350,respond)
        return super().confirm_poweroff()

    def on_power(self,manager,result):
        super().on_power(manager,result)
        if self.stage==0 and self.dialogs==1 and not self.calls:
            print('OK · anulowanie, lekcja bez żądania systemowego',flush=True)
            app.GLib.timeout_add(1000,self.close_first)
        elif self.stage==1 and self.calls==1 and len(self.errors)==1:
            print('OK · odtworzenie obu profili, materiału, ICP, T i gwintu w C1 i C2, odmowa systemu',flush=True)
            self.stage=2
            app.GLib.timeout_add(750,self.execute,
                "if (window.trenerWorkshop.busy||!storage||off) throw Error('Blokada'); act('F1')")

    def close_first(self):
        self.result_ok=True
        self.window.close()
        return False


def run(folder):
    app.SAVE=Path(folder)/'stan.json'
    test=Test()
    app.GLib.timeout_add_seconds(180,test.quit)
    test.run([sys.argv[0]])
    if not test.result_ok or test.dialogs!=(2 if '--restore' in sys.argv else 1):
        sys.exit('BŁĄD próby wyłączenia')


if __name__=='__main__':
    if '--restore' in sys.argv:
        run(sys.argv[-1])
    else:
        with tempfile.TemporaryDirectory(dir=None if installed else base/'.work') as folder:
            run(folder)
            # Odczyt w nowym procesie GTK z tym samym katalogiem danych.
            subprocess.run([sys.executable,*sys.argv,'--restore',folder],check=True)
        print('GTK_POWER_OK',flush=True)
