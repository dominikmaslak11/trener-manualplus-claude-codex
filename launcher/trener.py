#!/usr/bin/env python3
"""Symulatory tokarki na komputerze z Linuksem: pełny ekran, na starcie wybór symulatora.

Zamknięcie symulatora (Alt+F4) wraca do wyboru, "Pulpit" kończy program, "Wyłączyć" wyłącza komputer.
Drugi symulator to polecenie trener4110 (pakiet Codexa); gdy go nie ma, jego kafelek jest nieaktywny.
Serwer słucha tylko na 127.0.0.1. Polecenia wymagają jednorazowego klucza, który zna tylko okno symulatora.
Test bez wyłączania: TRENER_PROBA=1 ./trener.py
"""
import functools, hmac, http.server, json, os, pathlib, queue, secrets, shutil, subprocess, sys, threading, time

PORT = 8750
TU = pathlib.Path(__file__).resolve().parent
APP = TU.parent / 'claude' / 'app'
PROFIL = pathlib.Path.home() / '.local/share/trener-manualplus/przegladarka'
KLUCZ, HOST = secrets.token_hex(16), f'127.0.0.1:{PORT}'
DRUGI = 'trener4110'
polecenia = queue.Queue()


class Serwer(http.server.SimpleHTTPRequestHandler):
    def moj(self):
        if self.headers.get('Host') == HOST:
            return True
        self.send_error(403)
        return False

    def dane(self, tresc, typ):
        self.send_response(200)
        self.send_header('Content-Type', typ)
        self.send_header('Content-Length', str(len(tresc)))
        self.end_headers()
        self.wfile.write(tresc)

    def do_GET(self):
        if not self.moj():
            return
        if self.path == '/wybor':
            self.dane((TU / 'wybor.html').read_bytes(), 'text/html; charset=utf-8')
        elif self.path == '/stan':
            self.dane(json.dumps({'codex': bool(shutil.which(DRUGI))}).encode(), 'application/json')
        else:
            super().do_GET()

    def do_POST(self):
        if not self.moj():
            return
        if self.path not in ('/wylacz', '/claude', '/codex', '/pulpit') or not hmac.compare_digest(self.headers.get('X-Klucz', ''), KLUCZ):
            return self.send_error(403)
        self.send_response(204)
        self.end_headers()
        polecenia.put(self.path[1:])

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *a):
        pass


def zamknij(p):
    """Zwykłe zamknięcie: przeglądarka zdąży zapisać programy i postępy."""
    if p.poll() is None:
        p.terminate()
        try:
            p.wait(15)
        except subprocess.TimeoutExpired:
            p.kill()
            p.wait()


def okno(chrom, dodatek=''):
    """Pokazuje wybór, a po nim symulator Claude'a w tym samym oknie. Zwraca: wybor, codex, pulpit albo wylacz."""
    while not polecenia.empty():
        polecenia.get()
    p = subprocess.Popen([chrom, f'--user-data-dir={PROFIL}', f'--app=http://{HOST}/wybor#klucz={KLUCZ}{dodatek}', '--kiosk', '--no-first-run', '--no-default-browser-check',
                          '--password-store=basic', '--disable-session-crashed-bubble', '--hide-crash-restore-bubble', *sys.argv[1:]])
    w_symulatorze, start = False, time.monotonic()
    while True:
        try:
            co = polecenia.get(timeout=.3)
        except queue.Empty:
            if p.poll() is None:
                continue
            return 'wybor' if w_symulatorze and time.monotonic() - start > 3 else 'pulpit'
        if co == 'claude':
            w_symulatorze = True
        elif co == 'codex':
            return drugi(p)
        else:
            zamknij(p)
            return co


def drugi(p):
    """Uruchamia trener Codexa i czeka, aż zostanie zamknięty."""
    start, polecenie = time.monotonic(), shutil.which(DRUGI)
    if not polecenie:
        zamknij(p)
        return 'blad'
    q = subprocess.Popen([polecenie])
    time.sleep(1.5)  # nowe okno zdąży się pokazać, zanim zniknie ekran wyboru
    zamknij(p)
    return 'blad' if q.wait() and time.monotonic() - start < 10 else 'wybor'


def main():
    chrom = shutil.which('chromium') or shutil.which('google-chrome') or sys.exit('Brak przeglądarki chromium')
    try:
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Serwer, directory=APP))
    except OSError:
        sys.exit('Symulator już działa.')
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    PROFIL.mkdir(parents=True, exist_ok=True)
    co = 'wybor'
    while co in ('wybor', 'blad'):
        co = okno(chrom, '&blad=1' if co == 'blad' else '')
    if co != 'wylacz':
        return
    if os.environ.get('TRENER_PROBA'):
        return print('PROBA: tu komputer by się wyłączył')
    os.sync()
    subprocess.run(['sudo', '-n', 'systemctl', 'poweroff'])


if __name__ == '__main__':
    main()
