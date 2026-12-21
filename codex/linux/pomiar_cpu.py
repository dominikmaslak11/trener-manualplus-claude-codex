#!/usr/bin/env python3
"""Obciążenie procesu wskazanego okna i jego potomków WebKit. Bez uprawnień administratora."""
import argparse
import os
from pathlib import Path
import time

PROC=Path('/proc')


def sample(pid):
    ticks={}
    queue=[pid]
    seen=set()
    while queue:
        child=queue.pop()
        if child in seen:
            continue
        seen.add(child)
        folder=PROC/str(child)
        try:
            row=(folder/'stat').read_text().rsplit(')',1)[1].split()
            # Po nazwie procesu indeks 0 oznacza pole 3 (stan).
            ticks[child,int(row[19])]=int(row[11])+int(row[12])
            for children in (folder/'task').glob('*/children'):
                try:
                    queue.extend(map(int,children.read_text().split()))
                except ProcessLookupError:
                    pass
                except FileNotFoundError:
                    pass
        except (FileNotFoundError,ProcessLookupError):
            if child==pid:
                raise RuntimeError('Okno zostało zamknięte.')
    return ticks


def measure(pid,seconds):
    previous=sample(pid)
    root=next(k for k in previous if k[0]==pid)
    start=time.monotonic()
    work=0
    peak=len(previous)
    while True:
        elapsed=time.monotonic()-start
        if elapsed>=seconds:
            break
        time.sleep(min(.25,seconds-elapsed))
        now=sample(pid)
        if root not in now:
            raise RuntimeError('Proces główny uległ zmianie.')
        peak=max(peak,len(now))
        work+=sum(max(0,tick-previous.get(key,0)) for key,tick in now.items())
        previous=now
    elapsed=time.monotonic()-start
    return 100*work/os.sysconf('SC_CLK_TCK')/elapsed,peak,elapsed


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('pid',type=int,help='PID głównego okna Trener 4110')
    args.add_argument('sekundy',type=int,nargs='?',default=15)
    a=args.parse_args()
    if a.pid<=1 or not 1<=a.sekundy<=120:
        args.error('Podaj PID okna trenera i czas od 1 do 120 sekund.')
    try:
        # Nazwa skryptu jest parametrem interpretera Python w pakiecie GTK.
        cmd=(PROC/str(a.pid)/'cmdline').read_bytes().split(b'\x00')
        if not any(Path(os.fsdecode(path)).name in ('trener4110','trener4110.py') for path in cmd[:3]):
            raise RuntimeError('To nie jest proces głównego okna trenera.')
        cpu,peak,duration=measure(a.pid,a.sekundy)
        print(f'{cpu:.1f}% CPU (100% = jeden rdzeń), czas {duration:.1f} s, maks. {peak} procesów')
    except (OSError,RuntimeError) as error:
        raise SystemExit('Brak wyniku. '+str(error))
