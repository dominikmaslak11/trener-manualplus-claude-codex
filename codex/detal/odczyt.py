#!/usr/bin/env python3
"""Rozmowa o szkicu. Samo otwarcie programu nie wytwarza plików."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import shutil
import sys
import detal as cad


def ask(question):
    return input(question+' [tak / nie] ').strip().lower() == 'tak'


def review(path):
    spec=json.loads(path.read_text(encoding='utf-8-sig'),object_pairs_hook=cad.unique)
    print('\n'+spec['nazwa'])
    print(spec.get('uwagi',''))
    print('Propozycja do sprawdzenia. Wymiary w mm, X jako średnica.')
    print('Pręt Ø',spec['srednica'],' długość',spec['dlugosc'],' chwyt',spec['chwyt'])
    print('Na czole X',spec['start'],' Z0')
    offset=0
    for part in spec['odcinki']:
        if not isinstance(part.get('L'),(float,int)):
            raise ValueError('Brak długości. Uzupełnij opis przed zatwierdzeniem.')
        offset-=part['L']
        kind=f"Łuk G{part['G']} R{part['R']}" if 'R' in part else 'Linia'
        print(f"{kind:14}  L {part['L']}  X {part['X']}  Z {offset:g}")
    if 'gwint' in spec:
        t=spec['gwint']
        print(f"Gwint zewnętrzny M{t['M']}×{t['P']} do Z{t['Z']}. Model bez helisy.")
    for question in spec['pytania']:
        if not ask(question):
            print('Wstrzymano. Popraw opis i ponownie zweryfikuj wymiary.')
            return None
    if input('Jeżeli zatwierdzasz powyższe wymiary i założenia, wpisz ZATWIERDZAM: ').strip()!='ZATWIERDZAM':
        print('Anulowano. Nie zapisano żadnych plików.')
        return None
    spec['pytania']=[]
    spec['nazwa']=spec['nazwa'].removesuffix(' · wariant do decyzji')
    task,profile=cad.validate(spec)
    raw=(json.dumps(spec,ensure_ascii=False,indent=2)+'\n').encode()
    code=hashlib.sha256(raw).hexdigest()[:12]
    folder=cad.HERE/'wyniki'/path.stem
    cad.WORK.mkdir(exist_ok=True)
    report=cad.generate(folder,task,profile,code)
    (folder/'zatwierdzony.json').write_bytes(raw)
    print('Pliki zapisane w',folder)
    print('Sprawdzono STEP i DXF. Objętość w mm³',round(report['objetosc_STEP_mm3'],5))
    if shutil.which('node') and ask('Utworzyć też osobny przykładowy program szkoleniowy z ostrzem R0?'):
        subprocess.run(['node',cad.HERE/'przyklad.cjs',folder],check=True)
    return folder


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('rysunek',choices=['A','B','Proba','ProbaGwint'])
    args=parser.parse_args()
    try:
        review(cad.HERE/'opisy'/(args.rysunek+'.json'))
    except (EOFError,KeyboardInterrupt):
        sys.exit('Przerwano.')
    except (OSError,ValueError,KeyError,subprocess.SubprocessError) as error:
        sys.exit(f'Przerwano. {error}')
