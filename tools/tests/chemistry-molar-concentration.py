"""Exact accepted-author projection, reversible scoped replay and untouched-data QA.
This is not the full historical build_all pipeline or a scientific review.
"""
import ast, copy, hashlib, json, re, sys
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.chemistry_molar_concentration import B, R, KIDS, VERSION, canonical, extend_guides, read_source

def dataset(path):
 return json.loads(re.split(r'window\.\w+\s*=\s*',path.read_text(),maxsplit=1)[1].strip().rstrip(';'))
def gitblob(raw):return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
def before(data):
 out=copy.deepcopy(data);ext=out.pop('chemistry_molar_concentration_extension')
 for kid in KIDS:del out['guides'][kid]
 out['version']=out['version'].replace('+'+VERSION,'')
 for key in ['lessons','worked_examples','worked_steps','static_svg_diagrams']:
  out['meta'][key]-=len(KIDS) if key in ['lessons','static_svg_diagrams'] else ext[key]
 out['meta']['outline_deepened_ids']=[kid for kid in out['meta']['outline_deepened_ids'] if kid not in KIDS]
 addition=' Five accepted molar, gas and concentration foundations lessons add 10 original-question demonstrations, '+str(ext['worked_steps'])+' steps and five unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts; concept-only overlap creates no answer contact. All input guides, original questions, source/author evidence and repaired exposure reports remain unchanged.'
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
 assert g['diagram']['visual']['kind']=='chemistry-molar-concentration'
 try:extend_guides(science,chem)
 except ValueError:pass
 else:raise AssertionError('Repeated integration must reject duplicate IDs')
# Compile full builder and prove its exact added import/call can replay this input.
build=ast.parse((ROOT/'tools/build_teaching_guides.py').read_text());fn=next(n for n in build.body if isinstance(n,ast.FunctionDef) and n.name=='build');calls=[]
for i,n in enumerate(fn.body):
 if isinstance(n,ast.ImportFrom) and n.module=='content.chemistry_molar_concentration':calls=fn.body[i:i+2];break
assert len(calls)==2
ns={'science_out':original,'current_chemistry':chem};exec(compile(ast.Module(body=calls,type_ignores=[]),'scoped-builder-replay','exec'),ns);assert ns['science_out']==science
# Replay both chemistry calls from the pre-chemistry input in actual builder order.
from content.chemistry_matter_particles import VERSION as FIRST_VERSION, KIDS as FIRST_KIDS
pre_first=copy.deepcopy(original);first_ext=pre_first.pop('chemistry_matter_particles_extension')
for kid in FIRST_KIDS:del pre_first['guides'][kid]
pre_first['version']=pre_first['version'].replace('+'+FIRST_VERSION,'')
for key in ['lessons','worked_examples','worked_steps','static_svg_diagrams']:
 pre_first['meta'][key]-=len(FIRST_KIDS) if key in ['lessons','static_svg_diagrams'] else first_ext[key]
pre_first['meta']['outline_deepened_ids']=[kid for kid in pre_first['meta']['outline_deepened_ids'] if kid not in FIRST_KIDS]
first_scope=' Five accepted matter and particle foundations lessons add 10 original-question demonstrations, '+str(first_ext['worked_steps'])+' steps and five unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts; concept-only overlap creates no answer contact. All input guides, original questions, source/author evidence and repaired exposure reports remain unchanged.'
assert pre_first['meta']['recovery_scope'].count(first_scope)==1;pre_first['meta']['recovery_scope']=pre_first['meta']['recovery_scope'].replace(first_scope,'');pre_first['sources']=[row for row in pre_first['sources'] if row.get('id')!=FIRST_VERSION]
chain=[];modules=[]
for i,n in enumerate(fn.body):
 if isinstance(n,ast.ImportFrom) and n.module in ('content.chemistry_matter_particles','content.chemistry_molar_concentration'):
  modules.append(n.module);chain+=fn.body[i:i+2]
assert modules==['content.chemistry_matter_particles','content.chemistry_molar_concentration']
ns={'science_out':pre_first,'current_chemistry':chem};exec(compile(ast.Module(body=chain,type_ignores=[]),'ordered-chemistry-builder-replay','exec'),ns);assert ns['science_out']==science
# Keep the author precision proposal in its versioned review; never modify frozen source.
review=json.loads((ROOT/'docs/collaboration/submissions/molar-gas-concentration-five/review.json').read_text());proposal=review['lessons']['CHEM-BASE-0006']['correction_proposals'][0]
assert proposal['question_id']=='CHEM-BASE-0006-APPLY-2' and proposal['preserved']=='25.0g'
assert '25.0' in chem['questions']['CHEM-BASE-0006-APPLY-2']['answer']
# Safely accepts unrelated additive guides and preserves them byte-for-byte.
concurrent=copy.deepcopy(original);concurrent['guides']['CONTROLLED-PHYSICS-ADDITION']={'subject':'physics','marker':'preserve'};concurrent['version']+='+controlled-physics-addition';concurrent['meta']['lessons']+=1
merged=extend_guides(concurrent,chem);assert merged['guides']['CONTROLLED-PHYSICS-ADDITION']==concurrent['guides']['CONTROLLED-PHYSICS-ADDITION'];assert merged['meta']['lessons']==science['meta']['lessons']+1
# No edits to the shared stable three-stage UI, review, AI, fullscreen or plot surfaces.
for path,sha in B['protected_blobs'].items():assert gitblob((ROOT/path).read_bytes())==sha,path
renderer=(ROOT/'js/ui/teaching-diagrams.js').read_text();assert (ROOT/'tools/content/chemistry_molar_concentration_visual.js').read_text().strip() in renderer
report={'status':'passed','author_head':B['author_head'],'fixed_packet_commit':B['fixed_packet_commit'],'accepted_files_exact':len(B['accepted_files']),'old_guide_count':len(original['guides']),'all_old_guides_preserved':True,'chemistry_before':sum(g['subject']=='chemistry' for g in original['guides'].values()),'chemistry_after':sum(g['subject']=='chemistry' for g in science['guides'].values()),'new_lessons':5,'new_examples':10,'new_runtime_steps':steps,'author_steps':steps-10,'assumption_blocks':10,'new_questions':0,'original_chemistry_unchanged':True,'deterministic_scoped_replay':True,'actual_builder_added_call_replayed':True,'both_chemistry_builder_calls_replayed_in_order':True,'crystal_precision_proposal_preserved_without_source_edit':True,'unrelated_additive_guides_preserved':True,'protected_blobs':B['protected_blobs'],'full_build_all':'not run: unrelated historical dependencies are intentionally not restored','browser_native_indexeddb_live_ai_fullscreen_pixels':'not run','content_review':'Previously accepted author delivery; this test does not re-certify scientific correctness'}
(ROOT/'docs/reviews/molar-gas-concentration-five-20261005/data-replay.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2))
