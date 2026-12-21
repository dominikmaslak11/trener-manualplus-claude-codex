#!/usr/bin/env python3
"""Zbuduj przenośny HTML i pakiet Debiana w katalogu projektu."""
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

LINUX = Path(__file__).resolve().parent
BASE = LINUX.parent
WORK = BASE / '.work'
VERSION = '1.2.2'
HTML = BASE / 'Trener4110-Linux.html'
DEB = BASE / f'trener4110_{VERSION}_all.deb'
ZIP = BASE / 'Trener4110-Linux.zip'


def page():
    source = (BASE / 'index.html').read_text(encoding='utf-8')
    def inline(match):
        return '<script>\n' + (BASE / match[1]).read_text(encoding='utf-8') + '\n</script>'
    source, n = re.subn(r'<script src="([a-z]+\.js)"></script>', inline, source)
    if n != 13 or '<script src=' in source:
        raise ValueError('Sprawdź listę skryptów w index.html')
    css = (BASE / 'panel.css').read_text(encoding='utf-8') + (LINUX / 'desktop.css').read_text(encoding='utf-8')
    policy = """<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">"""
    source = source.replace('<link rel="stylesheet" href="panel.css">', policy + '\n<style>\n' + css + '</style>')
    source = source.replace('<body>', '<body>\n' + (LINUX / 'bar.html').read_text(encoding='utf-8'))
    script = (LINUX / 'desktop.js').read_text(encoding='utf-8') + '\n' + (LINUX / 'workshop.js').read_text(encoding='utf-8')
    return source.replace('</body>', '<script id="desktop-controls">\n' + script + '</script>\n</body>')


def package(root):
    share = root / 'usr/share'
    app = share / 'trener4110'
    for folder in (app, share / 'applications', share / 'icons/hicolor/scalable/apps',
                   root / 'DEBIAN', root / 'usr/bin'):
        folder.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(HTML, app / 'Trener4110.html')
    shutil.copyfile(LINUX / 'trener4110.py', app / 'trener4110.py')
    (app / 'trener4110.py').chmod(0o755)
    (root / 'usr/bin/trener4110').symlink_to('../share/trener4110/trener4110.py')
    shutil.copyfile(LINUX / 'trener4110.desktop', share / 'applications/trener4110.desktop')
    shutil.copyfile(LINUX / 'trener4110.svg', share / 'icons/hicolor/scalable/apps/trener4110.svg')
    size = sum((p.stat().st_size + 1023) // 1024 for p in share.rglob('*') if p.is_file())
    (root / 'DEBIAN/control').write_text(f"""Package: trener4110
Version: {VERSION}
Architecture: all
Section: education
Priority: optional
Maintainer: Trener 4110 <trener4110@localhost>
Installed-Size: {size}
Depends: python3 (>= 3.9), python3-gi, gir1.2-gtk-3.0, gir1.2-webkit2-4.1 (>= 2.40)
Recommends: fonts-liberation
Description: Polski symulator tokarki MANUALplus 4110 i 620 do nauki offline
 Lekcje, edytor DIN i symulacja obróbki. Wyłącznie do nauki.
""", encoding='utf-8')
    env = dict(os.environ)
    env.setdefault('SOURCE_DATE_EPOCH', '1704067200')
    subprocess.run(['dpkg-deb', '--root-owner-group', '-Zgzip', '--build', root, DEB], check=True, env=env)


def bundle():
    intro = (LINUX / 'START.txt').read_text(encoding='utf-8').format(deb=DEB.name)
    guide = (BASE / 'LINUX.md').read_text(encoding='utf-8')
    guide = guide.replace('README.md#pierwsze-ćwiczenie-na-4110', 'CWICZENIA.md')
    manual = (BASE / 'README.md').read_text(encoding='utf-8')
    manual = manual[manual.index('## Zmiana tokarki'):].split('Szczegóły, testy')[0].strip()
    manual = manual.split('[Jak utworzyć kolejny detal]')[0] + '\n\n' + manual[manual.index('Plik wymiany to JSON'):]
    files = {'START.txt': intro, HTML.name: HTML.read_bytes(), DEB.name: DEB.read_bytes(),
             'LINUX.md': guide, 'CWICZENIA.md': manual + '\n'}
    for part in ('Proba', 'ProbaGwint'):
        for name in ('zadanie.json', 'przyklad-program.json'):
            path = Path('detal/wyniki') / part / name
            files[str(path)] = (BASE / path).read_bytes()
    with ZipFile(ZIP, 'w') as archive:
        for name, content in files.items():
            entry = ZipInfo('Trener4110-Linux/' + name, (2026, 12, 20, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, content, compress_type=ZIP_DEFLATED)


if __name__ == '__main__':
    os.umask(0o022)
    WORK.mkdir(exist_ok=True)
    HTML.write_text(page(), encoding='utf-8')
    with tempfile.TemporaryDirectory(dir=WORK) as tmp:
        package(Path(tmp) / 'trener4110')
    bundle()
    for file in (HTML, DEB, ZIP):
        print(file.name, file.stat().st_size)
