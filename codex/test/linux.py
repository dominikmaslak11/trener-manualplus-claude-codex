#!/usr/bin/python3
"""Test okna i trwałości danych w osobnym katalogu. Wymaga sesji graficznej."""
import json
from pathlib import Path
import sys
import tempfile

base = Path(__file__).resolve().parent.parent
installed = '--installed' in sys.argv
sys.path.insert(0, '/usr/share/trener4110' if installed else str(base / 'linux'))
import trener4110 as app

if not installed:
    app.PAGE = base / 'Trener4110-Linux.html'
if not app.PAGE.exists():
    sys.exit('Najpierw wykonaj python3 linux/build.py')

RUN = """
(() => {
  function check(ok, label) { if (!ok) throw Error(label + ' ' + msg) }
  const key = (key, target=document, ctrlKey=false) =>
    target.dispatchEvent(new KeyboardEvent('keydown',{key,ctrlKey,bubbles:true,cancelable:true}));
  if ($('selector').open) document.querySelector('[data-lathe="4110"]').click();
  const panel = $('panel').getBoundingClientRect();
  check(panel.left >= -1 && panel.top >= 39 && panel.bottom <= innerHeight+1, 'Rozmiar panelu');
  check(storage && view === 'home' && courses.length === 14, 'Uruchomienie');
  const normal = $('graph').clientWidth;
  key('F9');
  check($('graph').clientWidth > normal && !$('keys').offsetWidth, 'F9');
  key('F9');
  check($('graph').clientWidth === normal && $('keys').offsetWidth, 'Powrót F9');
  key('F2'); key('F1'); key('9'); key('Enter');
  check(D.id == 9 && view === 'teach', 'Wybór C9');
  key('Home'); key('F3'); key('F3');
  check(view === 'din' && prog().din === DIN.demo && prog().din.length, 'Edytor DIN');
  check(key(' ', $('editor')), 'Spacja w edytorze');
  key('Enter', $('editor'), true);
  check(view === 'home', 'Store');
  key('F3'); key('F10');
  check(view === 'sim' && job.running, 'START');
  key(' ');
  check(!job.running && !job.failed, 'STOP');
  act('home'); act('learn'); act('restart'); act('show');
  check(lesson.at === 1 && homeData.progress[0] === 1, 'Lekcja');
  act('exitLesson'); act('home');
  D.tools[6].dx = .123;
  D.db[998] = copy(Examples[0]);
  prog().name = 'Zażółć <trener> "4110"';
  persist();
  return 'OK ' + innerWidth + '×' + innerHeight + ' · F9, C9, DIN, Ctrl+Enter, START, STOP, lekcja';
})()
"""
RESTORE = """
(() => {
  if (D.id != 9 || D.tools[6].dx !== .123 || !D.db[998]?.items.length ||
      prog().name !== 'Zażółć <trener> "4110"' || prog().din !== DIN.demo ||
      D.progress[0] !== 1) throw Error('Błąd odtworzenia zapisu');
  act('learn'); act('begin');
  if (lesson.at !== 1) throw Error('Wznowienie lekcji');
  return 'OK po ponownym otwarciu · program, DIN, T6, kontur, wznowienie lekcji';
})()
"""


class Check(app.Trainer):
    def __init__(self):
        super().__init__()
        self.set_application_id(None)
        self.restoring = False
        self.passed = False

    def do_activate(self):
        super().do_activate()
        self.web.connect('load-changed', self.loaded)
        app.GLib.timeout_add_seconds(120, self.quit)

    def loaded(self, web, event):
        if event == app.WebKit2.LoadEvent.FINISHED:
            web.evaluate_javascript(RESTORE if self.restoring else RUN, -1, None, None, None,
                                    self.result)

    def result(self, web, response):
        try:
            print(web.evaluate_javascript_finish(response).to_string(), flush=True)
            if self.restoring:
                self.passed = True
                self.quit()
            else:
                app.GLib.timeout_add(300, self.reopen)
        except Exception as exc:
            print('BŁĄD', exc, flush=True)
            self.quit()

    def reopen(self):
        try:
            if json.loads(app.read_state(app.SAVE))['id'] != 9:
                raise ValueError('Brak programu C9 w pliku')
            self.restoring = True
            old = self.window
            self.window = None
            self.do_activate()
            old.destroy()
        except Exception as exc:
            print('BŁĄD', exc, flush=True)
            self.quit()
        return False


work = Path(tempfile.gettempdir()) if installed else base / '.work'
with tempfile.TemporaryDirectory(dir=work) as folder:
    app.SAVE = Path(folder) / 'stan.json'
    check = Check()
    check.run([sys.argv[0]])
    if not check.passed:
        sys.exit('Nie ukończono testu okna')
