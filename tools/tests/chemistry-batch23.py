from pathlib import Path
import json,re,hashlib,sys,copy
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content.chemistry_batch23 import B,R,KIDS,read_source,converted_guide,canonical

def data(path):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/path).read_text(),maxsplit=1)[1].strip().rstrip(';'))
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
science=data('js/data/scienceGuides.js');chem=data('js/data/chemistry.js');assert canonical(chem)==B['chemistry_sha256']
for kid,sha in B['previous_guides'].items():assert canonical(science['guides'][kid])==sha,kid
for row in B['accepted_files']:assert blob((ROOT/row['path']).read_bytes())==row['sha'],row['path']
for p,sha in B['protected_blobs'].items():assert blob((ROOT/p).read_bytes())==sha,p
for kid in KIDS:
 s=read_source(kid);assert science['guides'][kid]==converted_guide(kid);assert s['original_questions']==[chem['questions'][kid+'-APPLY-'+str(i)] for i in (1,2)]
 regs=R['lessons'][kid]['regions'];assert regs['concept']['author_reason_locators']==s['exposure']['concepts']['reasons']+s['exposure']['other_text']['reasons'];assert regs['diagram']['author_reason_locators']==s['exposure']['diagram_svg']['reasons']+s['exposure']['diagram_fallback']['reasons']
 for i in range(2):assert regs['example'+str(i)]['author_reason_locators']==[x for x in s['exposure']['examples']['reasons'] if x['locator'].startswith('/examples/'+str(i)+'/')]
assert json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())['science']==science['meta']
assert len(science['guides'])==len(set(science['guides']))
assert (ROOT/'tools/content/chemistry_batch23_visual.js').read_text().strip() in (ROOT/'js/ui/teaching-diagrams.js').read_text()
assert {kid for kid,g in science['guides'].items() if g['subject']=='chemistry'}==set(chem['order']), 'Final chemistry outline ID inventory mismatch'
print(json.dumps({'passed':True,'chemistry_outline_complete':True,'preserved_previous_guides':len(B['previous_guides']),'accepted_files_exact':len(B['accepted_files']),'new_lessons':len(KIDS),'total':len(science['guides']),'chemistry':sum(x['subject']=='chemistry' for x in science['guides'].values()),'boundary':'Source/region/inventory fidelity and protected-file test, not scientific review or native browser QA'},indent=2))
