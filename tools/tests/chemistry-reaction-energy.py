"""Exact accepted-author projection, reversible scoped replay and untouched-data QA.
This is not the full historical build_all pipeline or a scientific review.
"""
import ast, copy, hashlib, json, re, sys
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.chemistry_reaction_energy import B, R, KIDS, VERSION, canonical, extend_guides, read_source

def dataset(path):
 return json.loads(re.split(r'window\.\w+\s*=\s*',path.read_text(),maxsplit=1)[1].strip().rstrip(';'))
def gitblob(raw):return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
def before(data):
 out=copy.deepcopy(data);ext=out.pop('chemistry_reaction_energy_extension')
 for kid in KIDS:del out['guides'][kid]
 out['version']=out['version'].replace('+'+VERSION,'')
 for key in ['lessons','worked_examples','worked_steps','static_svg_diagrams']:
  out['meta'][key]-=len(KIDS) if key in ['lessons','static_svg_diagrams'] else ext[key]
 out['meta']['outline_deepened_ids']=[kid for kid in out['meta']['outline_deepened_ids'] if kid not in KIDS]
 addition=' Five accepted reaction energy models lessons add 10 original-question demonstrations, '+str(ext['worked_steps'])+' steps and five unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts; concept-only overlap creates no answer contact. All input guides, original questions, source/author evidence and repaired exposure reports remain unchanged.'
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
 assert g['diagram']['visual']['kind']=='chemistry-reaction-energy'
 try:extend_guides(science,chem)
 except ValueError:pass
 else:raise AssertionError('Repeated integration must reject duplicate IDs')
# Compile full builder and prove its exact added import/call can replay this input.
build=ast.parse((ROOT/'tools/build_teaching_guides.py').read_text());fn=next(n for n in build.body if isinstance(n,ast.FunctionDef) and n.name=='build');calls=[]
for i,n in enumerate(fn.body):
 if isinstance(n,ast.ImportFrom) and n.module=='content.chemistry_reaction_energy':calls=fn.body[i:i+2];break
assert len(calls)==2
ns={'science_out':original,'current_chemistry':chem};exec(compile(ast.Module(body=calls,type_ignores=[]),'scoped-builder-replay','exec'),ns);assert ns['science_out']==science
# Both existing BASE12/13 guides are retained, never counted as new lessons.
assert tuple(KIDS)==('CHEM-PRIN-0001','CHEM-PRIN-0002','CHEM-PRIN-0003','CHEM-PRIN-0004','CHEM-PRIN-0005')
for kid in ['CHEM-BASE-0012','CHEM-BASE-0013']:assert science['guides'][kid]==original['guides'][kid]
# Replay all twelve actual builder calls, keeping any earlier unrelated physics.
import importlib
pre=copy.deepcopy(original)
from content import physics_energy_orbits as orbit
physics=dataset(ROOT/'js/data/physics.js')
pex=pre.pop('physics_energy_orbits_extension')
assert pex['knowledge_ids']==list(orbit.KIDS) and [len(orbit.KIDS),pex['worked_examples'],pex['worked_steps']]==[5,10,80]
for kid in orbit.KIDS:del pre['guides'][kid]
pre['version']=pre['version'].replace('+'+orbit.VERSION,'')
for key,n in zip(['lessons','worked_examples','worked_steps'],[5,10,80]):pre['meta'][key]-=n
pre['meta']['outline_deepened_ids']=[kid for kid in pre['meta']['outline_deepened_ids'] if kid not in orbit.KIDS]
psuffix=' Five next physics energy/orbit/power guides add ten unchanged original-question demonstrations and twenty separate given/solution SVGs. Existing current guides, source questions and storage APIs are retained; rendered regions keep their own exposure strengths.'
assert pre['meta']['recovery_scope'].count(psuffix)==1;pre['meta']['recovery_scope']=pre['meta']['recovery_scope'].replace(psuffix,'');pre['sources']=[r for r in pre['sources'] if r.get('id')!=orbit.VERSION]
# Reuse the unmodified published adapter and its original source/order/prerequisite/count guards.
assert orbit.extend_guides(copy.deepcopy(pre),copy.deepcopy(physics))==original
for kind in ['source','order','metadata','duplicate']:
 data0=copy.deepcopy(pre);phys0=copy.deepcopy(physics)
 if kind=='source':phys0['questions'][orbit.KIDS[0]+'-practice']['answer']+=' changed'
 elif kind=='order':i=phys0['order'].index(orbit.KIDS[0]);j=phys0['order'].index(orbit.KIDS[1]);phys0['order'][i],phys0['order'][j]=phys0['order'][j],phys0['order'][i]
 elif kind=='metadata':data0['meta']['lessons']+=1
 else:data0=copy.deepcopy(original)
 try:orbit.extend_guides(data0,phys0)
 except ValueError:pass
 else:raise AssertionError('Published physics lock relaxed: '+kind)

spec=[('chemistry_matter_particles','matter and particle foundations'),('chemistry_molar_concentration','molar, gas and concentration foundations'),('chemistry_solution_ionic','solution and ionic evidence foundations'),('chemistry_conservation_redox','conservation and redox methods'),('chemistry_composition_sodium','composition, counting and sodium methods'),('chemistry_carbonate_aluminium','carbonate, magnesium and aluminium methods'),('chemistry_iron_copper','iron states and copper methods'),('chemistry_halogens_sulfur','halogens and sulfur states'),('chemistry_sulfur_nitrogen','sulfur and nitrogen reaction stages'),('chemistry_ammonia_nitric_silicon','ammonia, nitric acid and silicon'),('chemistry_silica_carbon_metallurgy','silica, carbon and metallurgy')]
for module_name,label in reversed(spec):
 module=importlib.import_module('content.'+module_name);ext=pre.pop(module_name+'_extension')
 for kid in module.KIDS:del pre['guides'][kid]
 pre['version']=pre['version'].replace('+'+module.VERSION,'')
 for key in ['lessons','worked_examples','worked_steps','static_svg_diagrams']:pre['meta'][key]-=len(module.KIDS) if key in ['lessons','static_svg_diagrams'] else ext[key]
 pre['meta']['outline_deepened_ids']=[kid for kid in pre['meta']['outline_deepened_ids'] if kid not in module.KIDS]
 count_word='Four' if len(module.KIDS)==4 else 'Five'
 suffix=' '+count_word+' accepted '+label+' lessons add '+str(ext['worked_examples'])+' original-question demonstrations, '+str(ext['worked_steps'])+' steps and '+count_word.lower()+' unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts; concept-only overlap creates no answer contact. All input guides, original questions, source/author evidence and repaired exposure reports remain unchanged.'
 assert pre['meta']['recovery_scope'].count(suffix)==1;pre['meta']['recovery_scope']=pre['meta']['recovery_scope'].replace(suffix,'');pre['sources']=[r for r in pre['sources'] if r.get('id')!=module.VERSION]
modules=[];chain=[];expected_modules=['content.'+x[0] for x in spec]+['content.physics_energy_orbits','content.chemistry_reaction_energy']
for i,n in enumerate(fn.body):
 if isinstance(n,ast.ImportFrom) and n.module in expected_modules:modules.append(n.module);chain+=fn.body[i:i+2]
assert modules==expected_modules
assert (ROOT/'tools/build_teaching_guides.py').read_text().index('content.physics_satellite_energy') < (ROOT/'tools/build_teaching_guides.py').read_text().index('content.chemistry_matter_particles')
ns={'science_out':pre,'current_chemistry':chem,'dataset':dataset,'ROOT':ROOT};exec(compile(ast.Module(body=chain,type_ignores=[]),'twelve-chemistry-plus-published-physics-builder-calls','exec'),ns);assert ns['science_out']==science
# Exact current input: all physics50 and chemistry134 guides survive unchanged.
assert sum(g['subject']=='physics' for g in original['guides'].values())==50
assert sum(g['subject']=='chemistry' for g in original['guides'].values())==134
assert sum(g['subject']=='chemistry' for g in science['guides'].values())==139
assert B['baseline_commit']=='25d6e596c2d51fc1d80144971427fb67d1bdf944'
assert B['author_delivery_count']==13 and B['fixed_contract_count']==22 and len(B['accepted_files'])==35
assert json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())['science']==science['meta']
thermo=science['guides']['CHEM-PRIN-0001'];hess=science['guides']['CHEM-PRIN-0002'];bonds=science['guides']['CHEM-PRIN-0003'];cal=science['guides']['CHEM-PRIN-0004'];gibbs=science['guides']['CHEM-PRIN-0005']
for g in [thermo,hess,bonds,cal,gibbs]:
 assert any('项目源卡不是官方真题/独立科学实测' in t for t in g['scope'])
assert any('直接热实验未读' in t for t in thermo['scope'])
assert any('无实际校准/散热曲线或本题中和原实验' in t for t in cal['scope'])
assert any('直接实验未读' in t for t in gibbs['scope'])
assert 'mol指新方程式的反应进度' in thermo['examples'][1]['answer']
assert '实际消耗2mol水的过程吸热+572kJ' in thermo['examples'][1]['answer']
assert '不能直接约' in hess['examples'][1]['answer']
assert 'h未给不能算具体修正数' in hess['examples'][1]['steps'][-1]['body']
assert '冻结题给436/243/431' in bonds['examples'][0]['steps'][0]['body']
assert '另一个给定单一路径模型，不沿用第一题的−183' in bonds['concept_review'][2]['body']
assert '气相平均模型' in bonds['examples'][0]['answer']
assert '质量尾零精度未声明' in cal['examples'][0]['steps'][0]['body']
assert '固定反应程度/生成水n' in cal['examples'][1]['steps'][0]['body']
assert '焓变代数值偏大' in cal['examples'][1]['answer']
assert '按题给模型T>400K' in gibbs['examples'][0]['answer']
assert 'Q/K按活度无量纲' in gibbs['examples'][1]['steps'][0]['body']
assert '第一题数值不是第二题已验证标准数据' in gibbs['examples'][1]['answer']
review=json.loads((ROOT/'docs/collaboration/submissions/reaction-energy-models-five/review.json').read_text())
assert any('量热' in v for v in review['unverified'])
# Preserve author annotations in all five source fields, projected into actual four panels.
source_reasons=0
for kid in KIDS:
 s=read_source(kid);regions=R['lessons'][kid]['regions']
 assert regions['concept']['author_reason_locators']==s['exposure']['concepts']['reasons']+s['exposure']['other_text']['reasons']
 assert regions['diagram']['author_reason_locators']==s['exposure']['diagram_svg']['reasons']+s['exposure']['diagram_fallback']['reasons']
 for i in range(2):assert regions['example'+str(i)]['author_reason_locators']==[x for x in s['exposure']['examples']['reasons'] if x['locator'].startswith('/examples/'+str(i)+'/')]
 source_reasons+=sum(len(v['reasons']) for v in s['exposure'].values())
assert source_reasons==244
# Region strengths retain actual method completeness, not the aggregate label.
assert next(x for x in thermo['example_cross_question_exposures'][1] if x['question_id']=='CHEM-PRIN-0002-APPLY-2')['scope']=='partial-answer'
assert next(x for x in thermo['concept_cross_question_exposures'] if x['question_id']=='CHEM-PRIN-0002-APPLY-2')['scope']=='core-answer'
assert science['chemistry_reaction_energy_extension']['core_answer_edges']==5
assert science['chemistry_reaction_energy_extension']['partial_answer_edges']==38
regional=[e for l in R['lessons'].values() for r in l['regions'].values() for e in r['cross_question_exposures']]
assert len(regional)==118 and sum(e['scope']=='core-answer' for e in regional)==12
assert all(e['scope']=='partial-answer' for e in gibbs['cross_question_exposures'])
assert '第一题Q=1、第二题Q=9' in gibbs['concept_cross_question_exposures'][0]['detail']
assert B['protected_blobs']['js/core/learning_checks.js']=='0e7f801492544129d31778db77dd05ffa9ff283f'
# Safely accepts unrelated additive guides and preserves them byte-for-byte.
concurrent=copy.deepcopy(original);concurrent['guides']['CONTROLLED-PHYSICS-ADDITION']={'subject':'physics','marker':'preserve'};concurrent['version']+='+controlled-physics-addition';concurrent['meta']['lessons']+=1
merged=extend_guides(concurrent,chem);assert merged['guides']['CONTROLLED-PHYSICS-ADDITION']==concurrent['guides']['CONTROLLED-PHYSICS-ADDITION'];assert merged['meta']['lessons']==science['meta']['lessons']+1
# No edits to the shared stable three-stage UI, review, AI, fullscreen or plot surfaces.
for path,sha in B['protected_blobs'].items():assert gitblob((ROOT/path).read_bytes())==sha,path
renderer=(ROOT/'js/ui/teaching-diagrams.js').read_text();assert (ROOT/'tools/content/chemistry_reaction_energy_visual.js').read_text().strip() in renderer
report={'status':'passed','author_head':B['author_head'],'fixed_packet_commit':B['fixed_packet_commit'],'accepted_files_exact':len(B['accepted_files']),'old_guide_count':len(original['guides']),'all_old_guides_preserved':True,'chemistry_before':sum(g['subject']=='chemistry' for g in original['guides'].values()),'chemistry_after':sum(g['subject']=='chemistry' for g in science['guides'].values()),'new_lessons':5,'new_examples':10,'new_runtime_steps':steps,'author_steps':steps-10,'assumption_blocks':10,'new_questions':0,'original_chemistry_unchanged':True,'deterministic_scoped_replay':True,'actual_builder_added_call_replayed':True,'twelve_chemistry_and_published_physics_builder_calls_replayed_in_order':True,'existing_BASE12_BASE13_preserved':True,'all_50_physics_preserved':True,'original_questions_contexts_and_model_values_preserved':True,'thermal_extent_calorimetry_and_Gibbs_boundaries_retained':True,'five_source_fields_244_annotations_preserved':True,'unverified_direct_experiments_boundaries_rendered':True,'same_cross_question_per_region_strength_preserved':True,'unrelated_additive_guides_preserved':True,'published_physics_adapter_replayed_and_locks_retained':True,'physics_then_new_chemistry_builder_order_preserved':True,'protected_blobs':B['protected_blobs'],'full_build_all':'not run: unrelated historical dependencies are intentionally not restored','browser_native_indexeddb_live_ai_fullscreen_pixels':'not run','content_review':'Previously accepted author delivery; this test does not re-certify scientific correctness'}
(ROOT/'docs/reviews/reaction-energy-models-five-20261005/data-replay.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2))
