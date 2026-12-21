#!/usr/bin/python3
"""Komunikacja z atrapą login1 w osobnym procesie dbus-daemon. Bez magistrali systemowej."""
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
from types import SimpleNamespace
from unittest.mock import patch

base = Path(__file__).resolve().parent.parent
installed = '--installed' in sys.argv
sys.path.insert(0, '/usr/share/trener4110' if installed else str(base/'linux'))
import trener4110 as app
from gi.repository import Gio, GLib


def check(address):
    flags = Gio.DBusConnectionFlags.AUTHENTICATION_CLIENT | Gio.DBusConnectionFlags.MESSAGE_BUS_CONNECTION
    service, client = [Gio.DBusConnection.new_for_address_sync(address, flags, None, None) for _ in range(2)]
    name = 'org.freedesktop.login1'
    owner = service.call_sync('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus',
                              'RequestName', GLib.Variant('(su)', (name, 4)), None, 0, 3000, None)
    if owner.unpack() != (1,):
        raise RuntimeError('Brak prywatnej atrapy login1')
    iface = Gio.DBusNodeInfo.new_for_xml("""
        <node><interface name="org.freedesktop.login1.Manager">
        <method name="PowerOff"><arg type="b" direction="in"/></method>
        </interface></node>""")
    received = []
    def reply(conn, sender, path, interface, method, parameters, invocation):
        received.append((method, parameters.unpack()))
        invocation.return_value(GLib.Variant('()', ()))
    service.register_object('/org/freedesktop/login1', iface.interfaces[0], reply, None, None)
    loop = GLib.MainLoop()
    thread = threading.Thread(target=loop.run, daemon=True)
    thread.start()
    # Test przekazuje tylko swoje połączenie z prywatną magistralą.
    fake = SimpleNamespace(BusType=Gio.BusType, DBusCallFlags=Gio.DBusCallFlags,
                           bus_get_sync=lambda kind, cancel: client)
    try:
        with patch.object(app, 'Gio', fake):
            app.request_poweroff()
        if received != [('PowerOff', (True,))]:
            raise RuntimeError('Nie otrzymano pojedynczego żądania PowerOff')
        print('OK · prywatny D-Bus i atrapa login1 odebrały jedno PowerOff(true)')
    finally:
        loop.quit()
        thread.join(timeout=2)
        for conn in [client, service]:
            conn.close_sync(None)


if __name__ == '__main__':
    folder = None if installed else base/'.work'
    if folder:
        folder.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        path = 'unix:path=' + temp + '/bus'
        proc = subprocess.Popen(['dbus-daemon', '--session', '--nofork', '--print-address=1',
                                 '--address='+path], stdout=subprocess.PIPE, text=True)
        try:
            address = proc.stdout.readline().strip()
            if not address.startswith(path+',guid='):
                sys.exit('Nie uruchomiono prywatnej magistrali D-Bus.')
            check(address)
        finally:
            proc.terminate()
            proc.wait(timeout=5)
