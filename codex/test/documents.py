#!/usr/bin/python3
"""Dwa prawdziwe okna GTK. Test używa osobnego katalogu i kopii danych."""
from pathlib import Path
import tempfile
import sys
import json
base = Path(__file__).resolve().parent.parent
installed = '--installed' in sys.argv
sys.path.insert(0, '/usr/share/trener4110' if installed else str(base / 'linux'))
import trener4110 as app
from gi.repository import Gtk, GLib
if not installed:
    app.PAGE = base / 'Trener4110-Linux.html'


class Documents(app.Trainer):
    def __init__(self):
        super().__init__()
        self.set_application_id(None)
        self.passed = False
        self.step = 0

    def do_activate(self):
        super().do_activate()
        self.web.connect('load-changed', self.loaded)
        self.web.get_settings().set_enable_write_console_messages_to_stdout(True)
        GLib.timeout_add_seconds(150, self.quit)

    def choose_document(self, reading, name):
        def choose():
            dialog = next((w for w in Gtk.Window.list_toplevels()
                           if isinstance(w, Gtk.FileChooserDialog) and w.get_visible()), None)
            if not dialog:
                return True
            if reading:
                dialog.set_filename(str(folder / 'C1.json'))
            else:
                dialog.set_current_folder(str(folder))
                dialog.set_current_name('C1.json')

            def accept():
                print('WYBÓR', dialog.get_filename(), flush=True)
                dialog.response(Gtk.ResponseType.OK)
                return False
            GLib.timeout_add(1800, accept)
            return False
        GLib.timeout_add(500, choose)
        return super().choose_document(reading, name)

    def loaded(self, web, event):
        if event == app.WebKit2.LoadEvent.FINISHED:
            web.evaluate_javascript("""
              if ($('selector').open) document.querySelector('[data-lathe="4110"]').click();
              D.db[5]={items:Examples[0].items,name:'Wałek'};
              prog().cycles=[{kind:'blank',x:60,l:100,k:1,i:0,b:20,j:1},
                {kind:'icp',x:60,z:4,n:5,t:6,s:220,f:.25,finish:true}];
              prog().name='Część ąęć';
              window.original=Exchange.encode('program',D);
              document.querySelector('[data-id=files]').click();
              $('fileExport').click();
            """, -1, None, None, None, self.check_js)

    def check_js(self, web, result):
        try:
            web.evaluate_javascript_finish(result)
        except Exception as exc:
            print('JS ERROR', exc, flush=True)
            self.quit()

    def document_result(self, status, value=''):
        print('DOKUMENT', status, flush=True)
        super().document_result(status,value)
        if status == 'saved':
            self.web.evaluate_javascript("""
              D=homeData=fresh(); D.programs={7:D.programs[1]}; D.id=7;
              document.querySelector('[data-action=read]').click()
            """, -1, None, None, None, self.check_js)
        elif status == 'read':
            self.web.evaluate_javascript("""
              if ($('fileApply').hidden) throw Error($('fileStatus').textContent);
              $('fileApply').click()
            """, -1, None, None, None, self.check_js)
        elif status == 'committed':
            self.web.evaluate_javascript(
                "Exchange.encode('program',D)===window.original && !$('files').open",
                -1, None, None, None, self.done)
        else:
            self.quit()

    def done(self, web, result):
        self.quit()
        identical = web.evaluate_javascript_finish(result).to_boolean()
        state = json.loads(app.SAVE.read_text())
        assert state['programs']['1']['name'] == 'Część ąęć'
        assert state['db']['5']['name'] == 'Wałek'
        self.passed = identical


with tempfile.TemporaryDirectory(dir=None if installed else base / '.work') as tmp:
    folder = Path(tmp)
    app.SAVE = folder / 'stan.json'
    test = Documents()
    test.run([sys.argv[0]])
    if not test.passed:
        sys.exit('BŁĄD testu okien GTK')
    print('GTK dokumenty OK · program, półwyrób, ICP, T, odczyt i zapis')
