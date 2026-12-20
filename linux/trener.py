#!/usr/bin/env python3
"""Trener MANUALplus na komputerze z Linuksem: pełny ekran, a "Wyłączyć" w symulatorze wyłącza komputer.
Alt+F4 zamyka symulator i odsłania pulpit.

Serwer słucha tylko na 127.0.0.1. Wyłączenie wymaga jednorazowego klucza, który zna tylko okno symulatora.
Test bez wyłączania: TRENER_PROBA=1 ./trener.py
"""
import functools, hmac, http.server, os, pathlib, secrets, shutil, subprocess, sys, threading

PORT = 8750
APP = pathlib.Path(__file__).resolve().parent.parent / 'app'
PROFIL = pathlib.Path.home() / '.local/share/trener-manualplus/przegladarka'
KLUCZ, HOST = secrets.token_hex(16), f'127.0.0.1:{PORT}'
wylacz = threading.Event()


class Serwer(http.server.SimpleHTTPRequestHandler):
    def moj(self):
        if self.headers.get('Host') == HOST:
            return True
        self.send_error(403)
        return False

    def do_GET(self):
        if self.moj():
            super().do_GET()

    def do_POST(self):
        if not self.moj():
            return
        if self.path != '/wylacz' or not hmac.compare_digest(self.headers.get('X-Klucz', ''), KLUCZ):
            return self.send_error(403)
        self.send_response(204)
        self.end_headers()
        wylacz.set()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *a):
        pass


def main():
    chrom = shutil.which('chromium') or shutil.which('google-chrome') or sys.exit('Brak przeglądarki chromium')
    try:
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Serwer, directory=APP))
    except OSError:
        sys.exit('Symulator już działa.')
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    PROFIL.mkdir(parents=True, exist_ok=True)
    p = subprocess.Popen([chrom, f'--user-data-dir={PROFIL}', f'--app=http://{HOST}/index.html#klucz={KLUCZ}', '--kiosk', '--no-first-run',
                          '--no-default-browser-check', '--password-store=basic', '--disable-session-crashed-bubble', '--hide-crash-restore-bubble', *sys.argv[1:]])
    while p.poll() is None and not wylacz.wait(.5):
        pass
    if not wylacz.is_set():
        return
    if p.poll() is None:  # zwykłe zamknięcie: przeglądarka zdąży zapisać programy i postępy
        p.terminate()
        try:
            p.wait(15)
        except subprocess.TimeoutExpired:
            p.kill()
    if os.environ.get('TRENER_PROBA'):
        return print('PROBA: tu komputer by się wyłączył')
    os.sync()
    subprocess.run(['sudo', '-n', 'systemctl', 'poweroff'])


if __name__ == '__main__':
    main()
