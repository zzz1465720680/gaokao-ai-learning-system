"""Create exact before/after runtime hunks after review; never refresh old module baselines."""
from pathlib import Path
import difflib,hashlib,json
ROOT=Path(__file__).resolve().parents[2]
files={}
for name in ['js/core/store.js','js/ui/pages-teaching.js','js/ui/app.js','index.html','tools/build_all.py']:
 before=(ROOT/'tools/tests/fixtures/speech-output-before'/name.replace('/','__')).read_bytes()
 after=(ROOT/name).read_bytes()
 a=before.decode().splitlines(keepends=True);b=after.decode().splitlines(keepends=True)
 hunks=[{'before_start':i,'before_end':j,'after_start':k,'after_end':l,'before':a[i:j],'after':b[k:l]} for op,i,j,k,l in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes() if op!='equal']
 files[name]={'before_sha256':hashlib.sha256(before).hexdigest(),'after_sha256':hashlib.sha256(after).hexdigest(),'hunks':hunks}
path=ROOT/'tools/tests/fixtures/speech-output-scope.json'
path.write_text(json.dumps({'base_commit':'9473dee31f641991181c660dccd29af2dcf87eca','files':files,'additions':{p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in ['js/core/speech_output.js','js/ui/pages-speech-output.js','js/data/speechOutput.js']}},ensure_ascii=False,indent=2)+'\n')
print(hashlib.sha256(path.read_bytes()).hexdigest())
