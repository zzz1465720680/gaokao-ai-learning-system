"""Exact accepted-author projection, reversible scoped replay and untouched-data QA.
This is not the full historical build_all pipeline or a scientific review.
"""
import ast, copy, hashlib, json, re, sys
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.chemistry_composition_sodium import B, R, KIDS, VERSION, canonical, extend_guides, read_source

def dataset(path):
 return json.loads(re.split(r'window\.\w+\s*=\s*',path.read_text(),maxsplit=1)[1].strip().rstrip(';'))
def gitblob(raw):return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
def before(data):
 out=copy.deepcopy(data);ext=out.pop('chemistry_composition_sodium_extension')
 for kid in KIDS:del out['guides'][kid]
 out['version']=out['version'].replace('+'+VERSION,'')
 for key in ['lessons','worked_examples','worked_steps','static_svg_diagrams']:
  out['meta'][key]-=len(KIDS) if key in ['lessons','static_svg_diagrams'] else ext[key]
 out['meta']['outline_deepened_ids']=[kid for kid in out['meta']['outline_deepened_ids'] if kid not in KIDS]
 addition=' Five accepted composition, counting and sodium methods lessons add 10 original-question demonstrations, '+str(ext['worked_steps'])+' steps and five unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts; concept-only overlap creates no answer contact. All input guides, original questions, source/author evidence and repaired exposure reports remain unchanged.'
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
 assert g['diagram']['visual']['kind']=='chemistry-composition-sodium'
 try:extend_guides(science,chem)
 except ValueError:pass
 else:raise AssertionError('Repeated integration must reject duplicate IDs')
# Compile full builder and prove its exact added import/call can replay this input.
build=ast.parse((ROOT/'tools/build_teaching_guides.py').read_text());fn=next(n for n in build.body if isinstance(n,ast.FunctionDef) and n.name=='build');calls=[]
for i,n in enumerate(fn.body):
 if isinstance(n,ast.ImportFrom) and n.module=='content.chemistry_composition_sodium':calls=fn.body[i:i+2];break
assert len(calls)==2
ns={'science_out':original,'current_chemistry':chem};exec(compile(ast.Module(body=calls,type_ignores=[]),'scoped-builder-replay','exec'),ns);assert ns['science_out']==science
# Both existing BASE12/13 guides are retained, never counted as new lessons.
assert tuple(KIDS)==('CHEM-BASE-0022','CHEM-BASE-0023','CHEM-BASE-0024','CHEM-ELEM-0001','CHEM-ELEM-0002')
for kid in ['CHEM-BASE-0012','CHEM-BASE-0013']:assert science['guides'][kid]==original['guides'][kid]
# Replay all five actual builder calls, keeping any earlier unrelated physics.
import importlib
pre=copy.deepcopy(original)
spec=[('chemistry_matter_particles','matter and particle foundations'),('chemistry_molar_concentration','molar, gas and concentration foundations'),('chemistry_solution_ionic','solution and ionic evidence foundations'),('chemistry_conservation_redox','conservation and redox methods')]
for module_name,label in reversed(spec):
 module=importlib.import_module('content.'+module_name);ext=pre.pop(module_name+'_extension')
 for kid in module.KIDS:del pre['guides'][kid]
 pre['version']=pre['version'].replace('+'+module.VERSION,'')
 for key in ['lessons','worked_examples','worked_steps','static_svg_diagrams']:pre['meta'][key]-=len(module.KIDS) if key in ['lessons','static_svg_diagrams'] else ext[key]
 pre['meta']['outline_deepened_ids']=[kid for kid in pre['meta']['outline_deepened_ids'] if kid not in module.KIDS]
 count_word='Four' if len(module.KIDS)==4 else 'Five'
 suffix=' '+count_word+' accepted '+label+' lessons add '+str(ext['worked_examples'])+' original-question demonstrations, '+str(ext['worked_steps'])+' steps and '+count_word.lower()+' unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts; concept-only overlap creates no answer contact. All input guides, original questions, source/author evidence and repaired exposure reports remain unchanged.'
 assert pre['meta']['recovery_scope'].count(suffix)==1;pre['meta']['recovery_scope']=pre['meta']['recovery_scope'].replace(suffix,'');pre['sources']=[r for r in pre['sources'] if r.get('id')!=module.VERSION]
modules=[];chain=[];expected_modules=['content.'+x[0] for x in spec]+['content.chemistry_composition_sodium']
for i,n in enumerate(fn.body):
 if isinstance(n,ast.ImportFrom) and n.module in expected_modules:modules.append(n.module);chain+=fn.body[i:i+2]
assert modules==expected_modules
assert (ROOT/'tools/build_teaching_guides.py').read_text().index('content.physics_satellite_energy') < (ROOT/'tools/build_teaching_guides.py').read_text().index('content.chemistry_matter_particles')
ns={'science_out':pre,'current_chemistry':chem};exec(compile(ast.Module(body=chain,type_ignores=[]),'five-chemistry-builder-calls','exec'),ns);assert ns['science_out']==science
# All existing physics45 and chemistry99 guides remain exact; no source corrections.
assert sum(g['subject']=='physics' for g in original['guides'].values())==45
assert sum(g['subject']=='chemistry' for g in original['guides'].values())==99
assert sum(g['subject']=='chemistry' for g in science['guides'].values())==104
assert B['author_delivery_count']==13 and B['fixed_contract_count']==22 and len(B['accepted_files'])==35
assert json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())['science']==science['meta']
review=json.loads((ROOT/'docs/collaboration/submissions/composition-counting-sodium-five/review.json').read_text())
for kid,qid in [('CHEM-BASE-0023','CHEM-BASE-0023-APPLY-2'),('CHEM-ELEM-0002','CHEM-ELEM-0002-APPLY-2')]:assert review['lessons'][kid]['correction_proposals'][0]['question_id']==qid
assert '0.010' in chem['questions']['CHEM-BASE-0023-APPLY-2']['answer']
assert chem['questions']['CHEM-ELEM-0002-APPLY-2']['prompt']=='1摩尔过氧化钠与水反应转移多少摩尔电子？'
# Limits must survive into rendered concept text, worked assumptions and explanation.
peroxide=science['guides']['CHEM-ELEM-0002'];hydrate=science['guides']['CHEM-BASE-0023']
assert '题给理论模型' in peroxide['concept_review'][1]['body'] and '未直接核证CO₂净反应发生条件' in peroxide['concept_review'][1]['body']
assert 'H₂O₂不积存' in peroxide['examples'][1]['steps'][0]['body']
assert '所有时刻' in peroxide['examples'][1]['steps'][-1]['body']
assert '0.0100mol' in hydrate['concept_review'][3]['body'] and '无分解/损失' in hydrate['examples'][1]['steps'][0]['body']
g=peroxide;qid='CHEM-BASE-0019-APPLY-1'
assert next(x for x in g['concept_cross_question_exposures'] if x['question_id']==qid)['scope']=='core-answer'
assert next(x for x in g['example_cross_question_exposures'][1] if x['question_id']==qid)['scope']=='partial-answer'
assert next(x for x in g['diagram_cross_question_exposures'] if x['question_id']==qid)['scope']=='partial-answer'
# Safely accepts unrelated additive guides and preserves them byte-for-byte.
concurrent=copy.deepcopy(original);concurrent['guides']['CONTROLLED-PHYSICS-ADDITION']={'subject':'physics','marker':'preserve'};concurrent['version']+='+controlled-physics-addition';concurrent['meta']['lessons']+=1
merged=extend_guides(concurrent,chem);assert merged['guides']['CONTROLLED-PHYSICS-ADDITION']==concurrent['guides']['CONTROLLED-PHYSICS-ADDITION'];assert merged['meta']['lessons']==science['meta']['lessons']+1
# No edits to the shared stable three-stage UI, review, AI, fullscreen or plot surfaces.
for path,sha in B['protected_blobs'].items():assert gitblob((ROOT/path).read_bytes())==sha,path
renderer=(ROOT/'js/ui/teaching-diagrams.js').read_text();assert (ROOT/'tools/content/chemistry_composition_sodium_visual.js').read_text().strip() in renderer
report={'status':'passed','author_head':B['author_head'],'fixed_packet_commit':B['fixed_packet_commit'],'accepted_files_exact':len(B['accepted_files']),'old_guide_count':len(original['guides']),'all_old_guides_preserved':True,'chemistry_before':sum(g['subject']=='chemistry' for g in original['guides'].values()),'chemistry_after':sum(g['subject']=='chemistry' for g in science['guides'].values()),'new_lessons':5,'new_examples':10,'new_runtime_steps':steps,'author_steps':steps-10,'assumption_blocks':10,'new_questions':0,'original_chemistry_unchanged':True,'deterministic_scoped_replay':True,'actual_builder_added_call_replayed':True,'five_chemistry_builder_calls_replayed_in_order':True,'existing_BASE12_BASE13_preserved':True,'all_45_physics_preserved':True,'original_precision_proposal_preserved':True,'peroxide_theoretical_model_and_hydrate_precision_limits_retained':True,'same_cross_question_per_region_strength_preserved':True,'unrelated_additive_guides_preserved':True,'protected_blobs':B['protected_blobs'],'full_build_all':'not run: unrelated historical dependencies are intentionally not restored','browser_native_indexeddb_live_ai_fullscreen_pixels':'not run','content_review':'Previously accepted author delivery; this test does not re-certify scientific correctness'}
(ROOT/'docs/reviews/composition-counting-sodium-five-20261005/data-replay.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2))
