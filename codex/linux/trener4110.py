#!/usr/bin/python3
"""Okno GTK dla lokalnego trenera. Aplikacja nie wymaga serwera."""
import base64
import gzip
import json
import os
from pathlib import Path
import sys
import tempfile
import zlib

# Na emulowanym Core 2 Duo WebKit kończył proces przy rysowaniu bryły (SIGILL).
# Ograniczenie dotyczy tylko uruchomionego przez nas WebKitGTK.
os.environ.setdefault('JSC_useDFGJIT', 'false')

try:
    import gi
    gi.require_version('Gdk', '3.0')
    gi.require_version('Gtk', '3.0')
    gi.require_version('WebKit2', '4.1')
    from gi.repository import Gdk, Gio, GLib, Gtk, WebKit2
except (ValueError, ImportError) as exc:
    sys.exit(f'{exc}\nZainstaluj python3-gi, gir1.2-gtk-3.0 i gir1.2-webkit2-4.1.')

PAGE = Path(__file__).resolve().with_name('Trener4110.html')
SAVE = Path(GLib.get_user_data_dir()) / 'trener4110' / 'stan.json'


def read_state(path):
    if not path.exists():
        return None
    content = path.read_text(encoding='utf-8')
    validate_state(content)
    return content


def validate_state(content):
    data = json.loads(content)
    if not isinstance(data, dict):
        raise ValueError('Nieprawidłowy zapis')
    second = data.get('second')
    if data.get('lathe', '4110') not in ('4110', '620') or (data.get('lathe') == '620' and second is None):
        raise ValueError('Brak profilu tokarki')
    for profile in ([data, second] if second is not None else [data]):
        if (not isinstance(profile, dict) or
                not all(isinstance(profile.get(k), dict) for k in
                        ('programs', 'db', 'tools', 'setup', 'done', 'progress')) or
                str(profile.get('id')) not in profile['programs']):
            raise ValueError('Nieprawidłowy format zapisu')
    return data.get('lathe', '4110')


def write_bytes(path, content, durable=False):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        try:
            tmp.write(content)
            tmp.flush()
            if durable:
                os.fsync(tmp.fileno())
            os.replace(tmp.name, path)
        finally:
            Path(tmp.name).unlink(missing_ok=True)
    if durable:
        fd = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)
        if path.read_bytes() != content:
            raise OSError('Odczytane dane różnią się od zapisu.')


def write_state(path, content):
    write_bytes(path, content.encode('utf-8'))


def work_file():
    return SAVE.with_name('warsztat.json.gz')


def read_work(state):
    # Nie łącz starszego materiału z nowszą wersją programów.
    if state is None or not work_file().exists():
        return None
    with gzip.open(work_file(), 'rt', encoding='utf-8') as stream:
        packet = json.load(stream)
    if not isinstance(packet, dict) or not isinstance(packet.get('work'), str):
        raise ValueError('Nieprawidłowy zapis warsztatu')
    return packet['work'] if packet.get('state') == state else None


def checkpoint(raw):
    packet = json.loads(raw)
    if (not isinstance(packet, dict) or not isinstance(packet.get('state'), str)
            or not isinstance(packet.get('work'), str)):
        raise ValueError('Niekompletny zapis')
    state = packet['state']
    active = validate_state(state)
    work = json.loads(packet['work'])
    if (not isinstance(work, dict) or work.get('version') != 1
            or not isinstance(work.get('profiles'), dict)
            or not isinstance(work['profiles'].get(active), dict)
            or not isinstance(work.get('drafts'), dict)):
        raise ValueError('Nieprawidłowy zapis warsztatu')
    write_bytes(SAVE, state.encode('utf-8'), durable=True)
    write_bytes(work_file(), gzip.compress(raw.encode('utf-8'), compresslevel=1), durable=True)
    return state


def request_poweroff():
    # Normalne zamknięcie przez logind, z autoryzacją bieżącej sesji.
    # Nie podnosimy uprawnień, nie wymuszamy zamknięcia ani nie ponawiamy go.
    bus = Gio.bus_get_sync(Gio.BusType.SYSTEM, None)
    bus.call_sync('org.freedesktop.login1', '/org/freedesktop/login1',
                  'org.freedesktop.login1.Manager', 'PowerOff', GLib.Variant('(b)', (True,)),
                  GLib.VariantType.new('()'), Gio.DBusCallFlags.ALLOW_INTERACTIVE_AUTHORIZATION,
                  90000, None)


class Trainer(Gtk.Application):
    def __init__(self):
        super().__init__(application_id='pl.trener4110.Desktop')
        self.window = None
        self.full = False
        self.power_busy = False
        self.save_error = False

    def error(self, title, details):
        dialog = Gtk.MessageDialog(transient_for=self.window, modal=True,
                                   message_type=Gtk.MessageType.ERROR,
                                   buttons=Gtk.ButtonsType.CLOSE, text=title)
        dialog.format_secondary_text(details)
        dialog.run()
        dialog.destroy()

    def do_activate(self):
        if self.window:
            self.window.present()
            return
        try:
            self.saved = read_state(SAVE)
        except (OSError, ValueError) as exc:
            self.error('Nie można otworzyć zapisu', f'{SAVE}\n{exc}\nPlik pozostawiono bez zmian.')
            return
        try:
            work = read_work(self.saved)
        except (OSError, EOFError, ValueError, zlib.error) as exc:
            self.error('Nie udało się odtworzyć materiału', f'Programy wczytano. Sprawdź zapis warsztatu.\n{exc}')
            work = None
        self.window = Gtk.ApplicationWindow(application=self, title='Trener 4110')
        self.window.set_icon_name('trener4110')
        self.window.set_default_size(1096, 726)
        self.window.fullscreen()
        self.window.connect('window-state-event', self.on_state)
        self.window.connect('key-press-event', self.on_key)
        manager = WebKit2.UserContentManager()
        manager.connect('script-message-received::desktop', self.on_message)
        manager.register_script_message_handler('desktop')
        manager.connect('script-message-received::documents', self.on_document)
        manager.register_script_message_handler('documents')
        manager.connect('script-message-received::poweroff', self.on_power)
        manager.register_script_message_handler('poweroff')
        # Dane są literałem JSON w skrypcie startowym, poza kodem HTML.
        bridge = """
            window.savedWorkshop = %s;
            window.trenerStore = {
                getItem() { return %s; },
                setItem(key, text) {
                    if (text === this.last) return;
                    window.webkit.messageHandlers.desktop.postMessage(text);
                    this.last = text;
                }
            };
        """ % (json.dumps(work), json.dumps(self.saved))
        manager.add_script(WebKit2.UserScript.new(
            bridge, WebKit2.UserContentInjectedFrames.TOP_FRAME,
            WebKit2.UserScriptInjectionTime.START, None, None))
        self.web = WebKit2.WebView(user_content_manager=manager, is_ephemeral=True)
        settings = self.web.get_settings()
        settings.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.NEVER)
        settings.set_enable_webgl(False)
        settings.set_enable_html5_local_storage(False)
        self.web.connect('context-menu', lambda *args: True)
        self.web.connect('decide-policy', self.on_navigation)
        self.web.connect('web-process-terminated', self.on_crash)
        self.web.connect('load-changed', self.on_load)
        self.window.add(self.web)
        self.web.load_uri(PAGE.as_uri())
        self.window.show_all()
        self.web.grab_focus()

    def document_result(self, status, value=''):
        args = json.dumps([status, value])
        self.web.evaluate_javascript(f'Files.reply(...{args})', -1, None, None, None)

    def choose_document(self, reading, name):
        action = Gtk.FileChooserAction.OPEN if reading else Gtk.FileChooserAction.SAVE
        picker = Gtk.FileChooserDialog(title='Importuj plik' if reading else 'Eksportuj plik',
                                       transient_for=self.window, modal=True, action=action)
        picker.add_buttons('Anuluj', Gtk.ResponseType.CANCEL,
                           'Otwórz' if reading else 'Zapisz', Gtk.ResponseType.OK)
        picker.set_default_response(Gtk.ResponseType.OK)
        picker.set_local_only(True)
        if not reading:
            picker.set_do_overwrite_confirmation(True)
            picker.set_current_name(name)
        try:
            if picker.run() == Gtk.ResponseType.OK:
                return picker.get_filename()
        finally:
            picker.destroy()

    def on_document(self, manager, result):
        try:
            packet = json.loads(result.get_js_value().to_string())
            action = packet['action']
            if action == 'commit':
                write_state(SAVE, packet['raw'])
                self.saved = packet['raw']
                self.save_error = False
                self.document_result('committed')
                return
            if action not in ('read', 'program', 'backup'):
                raise ValueError()
            path = self.choose_document(action == 'read', packet['name'])
            if not path:
                self.document_result('cancel')
            elif action == 'read':
                with open(path, 'rb') as f:
                    data = f.read(1024 * 1024 + 1)
                if len(data) > 1024 * 1024:
                    self.document_result('error', 'Plik przekracza 1 MiB.')
                else:
                    self.document_result('read', base64.b64encode(data).decode('ascii'))
            elif Path(path).resolve() in (SAVE.resolve(), work_file().resolve()):
                self.document_result('error', 'Wybierz inny plik niż aktywny zapis trenera.')
            else:
                write_state(Path(path), packet['raw'])
                self.document_result('saved')
        except (OSError, ValueError, KeyError):
            self.document_result('error', 'Nie udało się odczytać lub zapisać dokumentu.')

    def on_navigation(self, web, decision, kind):
        if kind in (WebKit2.PolicyDecisionType.NAVIGATION_ACTION,
                    WebKit2.PolicyDecisionType.NEW_WINDOW_ACTION):
            uri = decision.get_navigation_action().get_request().get_uri()
            if kind == WebKit2.PolicyDecisionType.NEW_WINDOW_ACTION or uri != PAGE.as_uri():
                decision.ignore()
                return True
        return False

    def on_crash(self, web, reason):
        self.error('Przerwano pracę symulatora', 'Uruchom aplikację ponownie. Odczyta ostatni zapis.')
        self.window.close()

    def on_message(self, manager, result):
        content = result.get_js_value().to_string()
        if content == 'fullscreen':
            self.toggle_fullscreen()
        elif content != self.saved:
            try:
                write_state(SAVE, content)
                self.saved = content
                if self.save_error:
                    self.web.evaluate_javascript(
                        "storage=true; $('status')._html=null; $('status').textContent='Zapis przywrócony'", -1, None, None, None)
                self.save_error = False
            except OSError as exc:
                self.web.evaluate_javascript(
                    "storage=false; trenerStore.last=null; $('status')._html=null; $('status').textContent='Brak zapisu lokalnego'",
                    -1, None, None, None)
                if not self.save_error:
                    self.save_error = True
                    self.error('Nie udało się zapisać danych', f'{SAVE}\n{exc}')

    def confirm_poweroff(self):
        dialog = Gtk.MessageDialog(transient_for=self.window, modal=True,
                                   message_type=Gtk.MessageType.QUESTION,
                                   buttons=Gtk.ButtonsType.NONE, text='Wyłączyć komputer?')
        dialog.format_secondary_text(
            'Praca w trenerze została zapisana. Wyłączenie zakończy także inne aplikacje. '
            'Upewnij się, że ich dokumenty są zapisane.')
        dialog.add_button('Anuluj', Gtk.ResponseType.CANCEL)
        dialog.add_button('Wyłącz komputer', Gtk.ResponseType.ACCEPT)
        dialog.set_default_response(Gtk.ResponseType.CANCEL)
        dialog.get_widget_for_response(Gtk.ResponseType.CANCEL).grab_focus()
        try:
            return dialog.run() == Gtk.ResponseType.ACCEPT
        finally:
            dialog.destroy()

    def on_power(self, manager, result):
        if self.power_busy or self.web.get_uri() != PAGE.as_uri():
            return
        self.power_busy = True
        status = 'Zapisano pracę. Anulowano wyłączenie komputera.'
        failed = False
        try:
            try:
                self.saved = checkpoint(result.get_js_value().to_string())
                self.save_error = False
            except (OSError, ValueError, TypeError, RecursionError, MemoryError, zlib.error) as exc:
                self.saved = None  # Następny zapis ma ponowić próbę, również przy identycznym tekście.
                self.save_error = failed = True
                status = 'Błąd zapisu. Komputer pozostaje włączony.'
                self.error(status, f'Sprawdź wolne miejsce i dostęp do katalogu zapisu.\n{exc}')
                return
            if not self.confirm_poweroff():
                return
            try:
                request_poweroff()
            except GLib.Error as exc:
                failed = True
                status = 'Praca zapisana. System nie potwierdził wyłączenia.'
                self.error(status, f'Sprawdź uprawnienia sesji i komunikaty systemu.\n{exc.message}')
                return
            self.window.close()
            status = None
        finally:
            self.power_busy = False
            if status:
                args = json.dumps([status, failed, self.save_error])
                self.web.evaluate_javascript(f'window.trenerWorkshop.reply(...{args})', -1, None, None, None)

    def on_key(self, window, event):
        if ((event.state & Gdk.ModifierType.CONTROL_MASK and event.keyval == Gdk.KEY_q)
                or (event.state & Gdk.ModifierType.MOD1_MASK and event.keyval == Gdk.KEY_F4)):
            window.close()
            return True
        if event.state & (Gdk.ModifierType.CONTROL_MASK | Gdk.ModifierType.MOD1_MASK):
            return False
        if event.keyval == Gdk.KEY_F11:
            self.toggle_fullscreen()
            return True
        # F10 bywa przejmowane przez menu GTK jeszcze przed zdarzeniem w dokumencie.
        command = {Gdk.KEY_F9: 'keys', Gdk.KEY_F10: 'start'}.get(event.keyval)
        if command:
            self.web.evaluate_javascript(
                f"if (!document.querySelector('dialog[open]')) document.querySelector('#pcBar [data-cmd={command}]')?.click()",
                -1, None, None, None)
            return True
        return False

    def toggle_fullscreen(self):
        if self.full:
            self.window.unfullscreen()
        else:
            self.window.fullscreen()

    def on_state(self, window, event):
        self.full = bool(event.new_window_state & Gdk.WindowState.FULLSCREEN)
        self.sync_fullscreen()

    def on_load(self, web, event):
        if event == WebKit2.LoadEvent.FINISHED:
            self.sync_fullscreen()

    def sync_fullscreen(self):
        state = 'true' if self.full else 'false'
        self.web.evaluate_javascript(f'window.trenerFullscreen?.({state})', -1, None, None, None)


if __name__ == '__main__':
    GLib.set_application_name('Trener 4110')
    sys.exit(Trainer().run(sys.argv))
