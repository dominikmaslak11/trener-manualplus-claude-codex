#!/usr/bin/python3
"""Próby zapisu bez okna, bez sesji D-Bus i bez dostępu do zasilania komputera."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import MagicMock, patch

base = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(base/'linux'))
import trener4110 as app


class PowerTest(unittest.TestCase):
    def setUp(self):
        (base/'.work').mkdir(exist_ok=True)
        folder = tempfile.TemporaryDirectory(dir=base/'.work')
        self.addCleanup(folder.cleanup)
        for key, value in [('SAVE', Path(folder.name)/'trener4110'/'stan.json'),
                           ('Gio', MagicMock()), ('request_poweroff', MagicMock())]:
            change = patch.object(app, key, value)
            change.start()
            self.addCleanup(change.stop)
        self.ui = MagicMock(power_busy=False, save_error=False)
        self.ui.web.get_uri.return_value = app.PAGE.as_uri()
        self.ui.confirm_poweroff.return_value = True
        self.result = MagicMock()
        profile = dict(id=1, programs={'1': {'name':'Część pierwsza'}}, tools={},
                       db={}, setup={}, done={}, progress={})
        self.state = json.dumps(dict(profile, lathe='620', second=profile), ensure_ascii=False)
        self.work = json.dumps(dict(version=1, profiles={'620':dict(stock=None,idx=0,step=1,
                               speed=100,contourId=1)}, drafts={}))
        self.packet = dict(state=self.state, work=self.work)

    def click(self):
        self.result.get_js_value().to_string.return_value = json.dumps(self.packet)
        app.Trainer.on_power(self.ui, None, self.result)

    def assert_blocked(self):
        self.click()
        self.ui.error.assert_called_once()
        self.assertTrue(self.ui.save_error)
        self.assertFalse(self.ui.power_busy)
        self.ui.confirm_poweroff.assert_not_called()
        app.request_poweroff.assert_not_called()
        self.ui.window.close.assert_not_called()
        self.ui.web.evaluate_javascript.assert_called_once()

    def test_confirm_after_readback(self):
        order = []
        def check():
            self.assertEqual(app.read_state(app.SAVE), self.state)
            self.assertEqual(app.read_work(self.state), self.work)
            order.append('confirmation')
            return True
        self.ui.confirm_poweroff.side_effect = check
        app.request_poweroff.side_effect = lambda: order.append('request')
        with patch.object(app.os, 'fsync', wraps=app.os.fsync) as sync:
            self.click()
        self.assertEqual(sync.call_count, 4)
        self.assertEqual(order, ['confirmation', 'request'])
        self.ui.window.close.assert_called_once()
        self.assertIsNone(app.read_work(self.state.replace('pierwsza', 'druga')))

    def test_cancel_keeps_files_and_window(self):
        self.ui.confirm_poweroff.return_value = False
        self.click()
        app.request_poweroff.assert_not_called()
        self.ui.window.close.assert_not_called()
        self.assertEqual(app.read_work(app.read_state(app.SAVE)), self.work)

    def test_bad_profile(self):
        self.packet['state'] = json.dumps(dict(json.loads(self.state), second={}))
        self.assert_blocked()
        self.assertFalse(app.SAVE.exists())

    def test_incomplete_packet(self):
        self.packet['work'] = '{}'
        self.assert_blocked()

    def test_no_space_keeps_previous_file(self):
        app.write_state(app.SAVE, self.state)
        self.packet['state'] = self.state.replace('pierwsza', 'druga')
        with patch.object(app.os, 'fsync', side_effect=OSError(28, 'Brak miejsca na dysku')):
            self.assert_blocked()
        self.assertEqual(app.read_state(app.SAVE), self.state)
        self.assertEqual(list(app.SAVE.parent.iterdir()), [app.SAVE])

    def test_cannot_replace(self):
        with patch.object(app.os, 'replace', side_effect=PermissionError()):
            self.assert_blocked()
        self.assertFalse(app.SAVE.exists())

    def test_cannot_write_workshop(self):
        with patch.object(app.gzip, 'compress', side_effect=OSError()):
            self.assert_blocked()
        self.assertEqual(app.read_state(app.SAVE), self.state)
        self.assertIsNone(app.read_work(self.state))

    def test_different_readback(self):
        with patch.object(Path, 'read_bytes', return_value=b''):
            self.assert_blocked()

    def test_denial_keeps_work_and_window(self):
        app.request_poweroff.side_effect = app.GLib.Error('Odmowa')
        self.click()
        self.ui.window.close.assert_not_called()
        self.ui.error.assert_called_once()
        self.assertFalse(self.ui.power_busy or self.ui.save_error)
        self.assertEqual(app.read_work(app.read_state(app.SAVE)), self.work)

    def test_busy_or_wrong_page(self):
        self.ui.power_busy = True
        self.click()
        self.ui.power_busy = False
        self.ui.web.get_uri.return_value = 'about:blank'
        self.click()
        self.ui.confirm_poweroff.assert_not_called()
        app.request_poweroff.assert_not_called()
        self.assertFalse(app.SAVE.exists())


class LoginTest(unittest.TestCase):
    def test_login1_parameters(self):
        with patch.object(app, 'Gio', MagicMock()) as gio:
            app.request_poweroff()
            gio.bus_get_sync.assert_called_once_with(gio.BusType.SYSTEM, None)
            call = gio.bus_get_sync.return_value.call_sync
            call.assert_called_once()
            args = call.call_args.args
            self.assertEqual(args[:4], ('org.freedesktop.login1', '/org/freedesktop/login1',
                                        'org.freedesktop.login1.Manager', 'PowerOff'))
            self.assertEqual(args[4].unpack(), (True,))
            self.assertEqual(args[6], gio.DBusCallFlags.ALLOW_INTERACTIVE_AUTHORIZATION)


if __name__ == '__main__':
    unittest.main(verbosity=2)
