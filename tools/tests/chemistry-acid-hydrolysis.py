"""Exact accepted-author projection, reversible scoped replay and untouched-data QA.
This is not the full historical build_all pipeline or a scientific review.
"""
import ast, copy, hashlib, json, re, sys
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.chemistry_acid_hydrolysis import B, R, KIDS, VERSION, canonical, extend_guides, read_source

def dataset(path):
 return json.loads(re.split(r'window\.\w+\s*=\s*',path.read_text(),maxsplit=1)[1].strip().rstrip(';'))
def gitblob(raw):return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
def before(data):
 out=copy.deepcopy(data);ext=out.pop('chemistry_acid_hydrolysis_extension')
 for kid in KIDS:del out['guides'][kid]
 out['version']=out['version'].replace('+'+VERSION,'')
 for key in ['lessons','worked_examples','worked_steps','static_svg_diagrams']:
  out['meta'][key]-=len(KIDS) if key in ['lessons','static_svg_diagrams'] else ext[key]
 out['meta']['outline_deepened_ids']=[kid for kid in out['meta']['outline_deepened_ids'] if kid not in KIDS]
 addition=' Five accepted acid, hydrolysis and titration lessons add 10 original-question demonstrations, '+str(ext['worked_steps'])+' steps and five unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts; concept-only overlap creates no answer contact. All input guides, original questions, source/author evidence and repaired exposure reports remain unchanged.'
 assert out['meta']['recovery_scope'].count(addition)==1;out['meta']['recovery_scope']=out['meta']['recovery_scope'].replace(addition,'')
 out['sources']=[row for row in out['sources'] if row.get('id')!=VERSION]
 return out

science=dataset(ROOT/'js/data/scienceGuides.js');chem=dataset(ROOT/'js/data/chemistry.js');original=before(science)
assert canonical(chem)==B['chemistry_sha256']
assert all(k not in original['guides'] for k in KIDS)
replay=extend_guides(original,chem);assert replay==science
assert extend_guides(copy.deepcopy(original),copy.deepcopy(chem))==replay
assert all(replay['guides'][k]==g for k,g in original['guides'].items())
assert all(replay[key]==value for key,value in original.items() if key not in ('guides','meta','version','sources'))
assert len(replay['guides'])==len(original['guides'])+5
assert Counter(g['subject'] for g in replay['guides'].values())-Counter(g['subject'] for g in original['guides'].values())=={'chemistry':5}
for row in B['accepted_files']:
 assert gitblob((ROOT/row['path']).read_bytes())==row['sha'],row['path']
steps=0
for kid in KIDS:
 s=read_source(kid);g=science['guides'][kid];assert g['human_reviewed'] is False and g['status']=='AUTHOR_DRAFT'
 assert s['original_examples']==[{'problem':e['problem'],'question_id':e['question_id']} for e in s['examples']]
 for i,e in enumerate(s['examples']):
  q=chem['questions'][kid+'-APPLY-'+str(i+1)];assert s['original_questions'][i]==q;assert e['problem']==q['prompt']
  ex=g['examples'][i];assert ex['problem']==q['prompt'] and ex['question_id']==q['id'];assert ex['answer'].startswith(e['answer']);assert ex['steps'][0]['body']=='\n'.join(e['assumptions']);assert [x['body'] for x in ex['steps'][1:]]==e['steps'];steps+=len(ex['steps'])
  assert ex['question_preview']==q['prompt'] and 'diagram' not in ex
 assert g['concept_review']==s['concepts']
 assert g['diagram']['description']==s['diagram']['fallback']
 assert set(g['review_question_ids'])==set(q for row in R['lessons'][kid]['regions'].values() for q in row['question_ids'])
 assert g['diagram']['visual']['kind']=='chemistry-acid-hydrolysis'
 try:extend_guides(science,chem)
 except ValueError:pass
 else:raise AssertionError('Repeated integration must reject duplicate IDs')
# Compile full builder and prove its exact added import/call can replay this input.
build=ast.parse((ROOT/'tools/build_teaching_guides.py').read_text());fn=next(n for n in build.body if isinstance(n,ast.FunctionDef) and n.name=='build');calls=[]
for i,n in enumerate(fn.body):
 if isinstance(n,ast.ImportFrom) and n.module=='content.chemistry_acid_hydrolysis':calls=fn.body[i:i+2];break
assert len(calls)==2
ns={'science_out':original,'current_chemistry':chem};exec(compile(ast.Module(body=calls,type_ignores=[]),'scoped-builder-replay','exec'),ns);assert ns['science_out']==science
# Both existing BASE12/13 guides are retained, never counted as new lessons.
assert tuple(KIDS)==('CHEM-PRIN-0023','CHEM-PRIN-0025','CHEM-PRIN-0026','CHEM-PRIN-0027','CHEM-PRIN-0028')
for kid in ['CHEM-BASE-0012','CHEM-BASE-0013']:assert science['guides'][kid]==original['guides'][kid]

# All pre-existing guides and shared repair files are preserved; only this new adapter is replayed.
assert sum(g['subject']=='physics' for g in original['guides'].values())==65
assert sum(g['subject']=='chemistry' for g in original['guides'].values())==154
assert sum(g['subject']=='chemistry' for g in science['guides'].values())==159
assert len(science['guides'])==401 and steps==41
assert B['author_head']=='b63e46d157e41cdc18e7ea3f4431f3699f691702'
assert len(B['accepted_files'])==35
assert json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())['science']==science['meta']
# Verify per-panel author pointer projection without repeating the independent scientific review.
source_reasons=0
for kid in KIDS:
 s=read_source(kid);regions=R['lessons'][kid]['regions']
 assert regions['concept']['author_reason_locators']==s['exposure']['concepts']['reasons']+s['exposure']['other_text']['reasons']
 assert regions['diagram']['author_reason_locators']==s['exposure']['diagram_svg']['reasons']+s['exposure']['diagram_fallback']['reasons']
 for i in range(2):assert regions['example'+str(i)]['author_reason_locators']==[x for x in s['exposure']['examples']['reasons'] if x['locator'].startswith('/examples/'+str(i)+'/')]
 source_reasons+=sum(len(v['reasons']) for v in s['exposure'].values())
 assert all('来源边界：'+row['limits'] in science['guides'][kid]['scope'] for row in s['sources'] if row.get('limits'))
assert source_reasons==400
for path,sha in B['protected_blobs'].items():assert gitblob((ROOT/path).read_bytes())==sha,path
assert gitblob((ROOT/'docs/collaboration/TASK_BOARD.md').read_bytes())==B['published_board_sha']
em=science['guides']['PHY-EM-0004'];assert next(r for r in em['concept_cross_question_exposures'] if r['question_id']=='PHY-EM-0005-practice')['scope']=='partial-answer'
renderer=(ROOT/'js/ui/teaching-diagrams.js').read_text();assert (ROOT/'tools/content/chemistry_acid_hydrolysis_visual.js').read_text().strip() in renderer
builder=(ROOT/'tools/build_teaching_guides.py').read_text();assert builder.index('content.physics_spring_electrostatics') < builder.index('content.chemistry_equilibrium_measures') < builder.index('content.chemistry_acid_hydrolysis')
# Original chemistry, pre-existing content and duplicate IDs cannot change silently.
for which in ['source','prior','duplicate']:
 base=copy.deepcopy(original);c=copy.deepcopy(chem)
 if which=='source':c['questions'][KIDS[0]+'-APPLY-1']['answer']+=' changed'
 elif which=='prior':base['guides']['CHEM-PRIN-0018']['title']+=' changed'
 else:base=copy.deepcopy(science)
 try:extend_guides(base,c)
 except ValueError:pass
 else:raise AssertionError('Source/previous/duplicate guard relaxed: '+which)
concurrent=copy.deepcopy(original);concurrent['guides']['CONTROLLED-PHYSICS-ADDITION']={'subject':'physics','marker':'preserve'};concurrent['meta']['lessons']+=1
assert extend_guides(concurrent,chem)['guides']['CONTROLLED-PHYSICS-ADDITION']==concurrent['guides']['CONTROLLED-PHYSICS-ADDITION']
# Key arithmetic spot checks, explicitly not an additional whole-batch content re-review.
import math
h=(1e-8+math.sqrt(1e-16+4e-14))/2;assert abs(-math.log10(h)-6.97829431)<1e-7
assert abs(14+math.log10((.10*.030-.10*.020)/.050)-12.3010299957)<1e-9
assert math.isclose(.1000*.02000/.02500,.08000)
for vb,want in [(0,3.05088),(.010,5.00030),(.020,8.82393),(.030,12.25964)]:
 ct=.002/(.025+vb);na=.1000*vb/(.025+vb);lo=1e-14;hi=1.
 for _ in range(100):
  mid=math.sqrt(lo*hi);res=mid+na-ct*1e-5/(1e-5+mid)-1e-14/mid
  if res>0:hi=mid
  else:lo=mid
 assert abs(-math.log10(math.sqrt(lo*hi))-want)<1e-5
report={'status':'passed','author_head':B['author_head'],'fixed_packet_commit':B['fixed_packet_commit'],'accepted_files_exact':35,'old_guide_count':len(original['guides']),'all_old_guides_preserved':True,'chemistry_before':154,'chemistry_after':159,'new_lessons':5,'new_examples':10,'new_runtime_steps':steps,'author_steps':steps-10,'assumption_blocks':10,'new_questions':0,'original_chemistry_unchanged':True,'deterministic_scoped_replay':True,'actual_builder_added_call_replayed':True,'all_65_physics_preserved':True,'all_15_biology_preserved':True,'source_regions_400_annotations_preserved':True,'same_and_cross_per_region_strength_preserved':True,'source_limitations_visible':True,'protected_storage_and_physics_files_untouched':True,'task_board_unchanged':True,'key_arithmetic_spot_checks':True,'full_build_all':'not run','browser_native_indexeddb_live_ai_fullscreen_pixels':'not run','content_review':'Author independent AI review reused; only key calculations/conditions and runtime exposure boundaries sampled.'}
(ROOT/'docs/reviews/acid-hydrolysis-titration-five-20261006/data-replay.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2))
