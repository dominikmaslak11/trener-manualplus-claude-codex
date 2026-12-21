#!/usr/bin/env python3
"""Modele kontrolne niezależne od niezatwierdzonych szkiców."""
from pathlib import Path
import tempfile
import json
import sys
import unittest
root=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(root/'detal'))
import detal as cad


def spec(name):
    return json.loads((root/'detal/opisy'/(name+'.json')).read_text(encoding='utf-8'))


class ProfileTests(unittest.TestCase):
    def test_conflicts(self):
        for name,change in [
            ('Proba',lambda s:s.update(dlugosc=81)),
            ('Proba',lambda s:s['odcinki'][2].update(R=.1)),
            ('Proba',lambda s:s['odcinki'][2].update(G=9)),
            ('Proba',lambda s:s['odcinki'][0].update(X=None)),
            ('Proba',lambda s:s.update(start=False)),
            ('Proba',lambda s:s.update(pytania=['Potwierdź wymiar'])),
            ('Proba',lambda s:s.update(chwyt=70)),
            ('ProbaGwint',lambda s:s['gwint'].update(M=18)),
            ('ProbaGwint',lambda s:s['gwint'].update(P=-1)),
            ('ProbaGwint',lambda s:s['gwint'].update(Z=-27)),
            ('ProbaGwint',lambda s:s.update(start=20)),
            ('ProbaGwint',lambda s:s['odcinki'][3].update(X=19))
        ]:
            with self.subTest(name=name,change=change):
                obj=spec(name)
                change(obj)
                with self.assertRaises(ValueError):
                    cad.validate(obj)

    def test_step_and_dxf(self):
        for name in ('Proba','ProbaGwint','G2'):
            obj=spec('Proba' if name=='G2' else name)
            if name=='G2':
                obj['odcinki'][2]['G']=2
            task,profile=cad.validate(obj)
            with tempfile.TemporaryDirectory(dir=cad.WORK) as tmp:
                folder=Path(tmp)/'próba 01'
                report=cad.generate(folder,task,profile,'test')
                self.assertAlmostEqual(report['objetosc_STEP_mm3'],cad.volume(profile),places=4)
                file=folder/'kontur.dxf'
                self.assertEqual(len(profile),cad.check_dxf(file,profile))
                file.write_bytes(file.read_bytes().replace(b'KONTUR',b'WYMIARY'))
                with self.assertRaises(ValueError):
                    cad.check_dxf(file,profile)
                with self.assertRaises(ValueError):
                    cad.generate(folder,task,profile,'test')


if __name__=='__main__':
    cad.WORK.mkdir(exist_ok=True)
    unittest.main()
