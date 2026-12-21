"""Osobna robocza strona dla przeglądarki z pustym profilem."""
from pathlib import Path
import json
base=Path(__file__).resolve().parent.parent
samples=[]
for part in ('Proba','ProbaGwint'):
    folder=base/'detal/wyniki'/part
    samples.append([(folder/f).read_text() for f in ('zadanie.json','przyklad-program.json')])
page=(base/'Trener4110-Linux.html').read_text()
script='window.testData='+json.dumps(samples).replace('<',r'\u003c')+';\n'
script+='\n'.join((base/'test'/s).read_text() for s in ('profile-ui.js','files-ui.js'))
(base/'.work').mkdir(exist_ok=True)
(base/'.work/test.html').write_text(page.replace('</body>','<script>'+script+'</script></body>'))
