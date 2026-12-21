#!/usr/bin/env python3
"""Paczka dla użytkownika bez kluczy, prywatnego stanu, instrukcji producenta i plików roboczych."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT=Path(__file__).resolve().parent
VERSION='1.2.2'
NAME=f'Trener-MANUALplus-{VERSION}'
parts=['Proba','ProbaGwint']
files=[
    'README.md','RAPORT.md','ODCZYT.md','LINUX.md',
    'Trener4110.apk','Trener4110-Linux.html','Trener4110-Linux.zip',
    f'trener4110_{VERSION}_all.deb','detal/README.md','detal/occt.cpp',
    'detal/detal.py','detal/odczyt.py','detal/przyklad.cjs',
    'index.html','panel.css','build.sh','pakuj.py',
    'android/Main.java','android/AndroidManifest.xml','android/res/drawable/icon.xml',
]
files += [n+'.js' for n in 'machine geometry grading examples exchange files plus profiles training drawing solid din panel'.split()]
files += ['linux/'+n for n in 'START.txt build.py pomiar_cpu.py desktop.css desktop.js workshop.js bar.html trener4110.py trener4110.desktop trener4110.svg'.split()]
files += ['test/'+n for n in ('browser-files.py browser.js cad.py check.js documents.py exchange.cjs files-ui.js '
                              'lessons.cjs linux.py motion.py speed.py performance.cjs plus.cjs power.py power_ui.py power_bus.py profile-ui.js profiles.py solid.cjs ui.js').split()]
files += ['wyniki/'+n for n in ('620-3d.png 620-dell-1.2.2.png 620-firefox.png wybor-tokarki.png lekcja.png linux-duzy.png linux.png obliczenia.txt pulpit.png '
                                'rolka.png tablet.txt zadanie-plik.png testy-1.2.txt testy-1.2.1.txt testy-1.2.2.txt').split()]
files += ['detal/opisy/'+n+'.json' for n in ['A','B',*parts]]
for part in parts:
    for name in ['przyklad-program.json','zadanie.json','kontur.dxf','detal.step','sprawdzenie.json']:
        files.append('detal/wyniki/'+part+'/'+name)

start='''TRENER MANUALplus 4110 i 620   /   Linux 1.2.2 i Android 1.2   /   WYŁĄCZNIE DO NAUKI

Najpierw rozpakuj archiwum.

Na komputerze otwórz Trener4110-Linux.html. Wersję instalowaną z menu
opisuje LINUX.md. Na tablecie instalatorem aktualizacji jest Trener4110.apk.
Nie usuwaj poprzedniej aplikacji i nie czyść jej danych.

Zainstalowany pakiet Debiana umożliwia wyłączenie komputera poza lekcją.
Menu → Wyłącz zapisuje obie tokarki. Potem wybierz „Wyłącz komputer”
lub „Anuluj”. Alt+F4 zamyka sam trener. W HTML „Wyłącz” to ćwiczenie.

Dotychczasowe programy są przy 4110. Dla każdej tokarki zrób osobną kopię
przez Menu → Pliki. Przeniesienie programu na inne urządzenie wymaga eksportu.

Na 620 wybierz Nauka → Rowek na czole. Przycisk 2D / 3D przełącza rysunek.
Na 4110 wybierz Pliki → Importuj plik → detal/wyniki/Proba/zadanie.json.
Drugi przykład jest w ProbaGwint. Programy z rozwiązaniami leżą osobno.

README.md opisuje obsługę. RAPORT.md zawiera testy, założenia i ograniczenia.
ODCZYT.md omawia dwa niezatwierdzone szkice. Nie przenoś ćwiczeń na tokarkę.
'''

if __name__=='__main__':
    dest=ROOT/(NAME+'.zip')
    for name in files:
        p=ROOT/name
        if not p.is_file() or p.resolve()!=p:
            raise ValueError(name)
    with ZipFile(dest,'w',compression=ZIP_DEFLATED) as z:
        z.writestr(NAME+'/START.txt',start)
        for name in files:
            z.write(ROOT/name,NAME+'/'+name)
    with ZipFile(dest) as z:
        assert z.testzip() is None
        assert len(set(z.namelist()))==len(files)+1
        print(dest.name,len(z.namelist()),'plików',dest.stat().st_size,'B')
