"""Exact accepted-author projection, reversible scoped replay and untouched-data QA.
This is not the full historical build_all pipeline or a scientific review.
"""
import ast, copy, hashlib, json, re, sys
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.chemistry_equilibrium_measures import B, R, KIDS, VERSION, canonical, extend_guides, read_source

def dataset(path):
 return json.loads(re.split(r'window\.\w+\s*=\s*',path.read_text(),maxsplit=1)[1].strip().rstrip(';'))
def gitblob(raw):return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
def before(data):
 out=copy.deepcopy(data);ext=out.pop('chemistry_equilibrium_measures_extension')
 for kid in KIDS:del out['guides'][kid]
 out['version']=out['version'].replace('+'+VERSION,'')
 for key in ['lessons','worked_examples','worked_steps','static_svg_diagrams']:
  out['meta'][key]-=len(KIDS) if key in ['lessons','static_svg_diagrams'] else ext[key]
 out['meta']['outline_deepened_ids']=[kid for kid in out['meta']['outline_deepened_ids'] if kid not in KIDS]
 addition=' Five accepted equilibrium measures and ionization lessons add 10 original-question demonstrations, '+str(ext['worked_steps'])+' steps and five unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts; concept-only overlap creates no answer contact. All input guides, original questions, source/author evidence and repaired exposure reports remain unchanged.'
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
 assert g['diagram']['visual']['kind']=='chemistry-equilibrium-measures'
 try:extend_guides(science,chem)
 except ValueError:pass
 else:raise AssertionError('Repeated integration must reject duplicate IDs')
# Compile full builder and prove its exact added import/call can replay this input.
build=ast.parse((ROOT/'tools/build_teaching_guides.py').read_text());fn=next(n for n in build.body if isinstance(n,ast.FunctionDef) and n.name=='build');calls=[]
for i,n in enumerate(fn.body):
 if isinstance(n,ast.ImportFrom) and n.module=='content.chemistry_equilibrium_measures':calls=fn.body[i:i+2];break
assert len(calls)==2
ns={'science_out':original,'current_chemistry':chem};exec(compile(ast.Module(body=calls,type_ignores=[]),'scoped-builder-replay','exec'),ns);assert ns['science_out']==science
# Both existing BASE12/13 guides are retained, never counted as new lessons.
assert tuple(KIDS)==('CHEM-PRIN-0018','CHEM-PRIN-0019','CHEM-PRIN-0020','CHEM-PRIN-0021','CHEM-PRIN-0022')
for kid in ['CHEM-BASE-0012','CHEM-BASE-0013']:assert science['guides'][kid]==original['guides'][kid]
# Replay the exact published interleaving; physics order/source locks are unchanged.
import importlib
physics=dataset(ROOT/'js/data/physics.js')
spec=[('chemistry_matter_particles', 'matter and particle foundations'), ('chemistry_molar_concentration', 'molar, gas and concentration foundations'), ('chemistry_solution_ionic', 'solution and ionic evidence foundations'), ('chemistry_conservation_redox', 'conservation and redox methods'), ('chemistry_composition_sodium', 'composition, counting and sodium methods'), ('chemistry_carbonate_aluminium', 'carbonate, magnesium and aluminium methods'), ('chemistry_iron_copper', 'iron states and copper methods'), ('chemistry_halogens_sulfur', 'halogens and sulfur states'), ('chemistry_sulfur_nitrogen', 'sulfur and nitrogen reaction stages'), ('chemistry_ammonia_nitric_silicon', 'ammonia, nitric acid and silicon'), ('chemistry_silica_carbon_metallurgy', 'silica, carbon and metallurgy'), ('chemistry_reaction_energy', 'reaction energy models'), ('chemistry_reaction_rates', 'reaction rates and catalysis'), ('chemistry_equilibrium_foundations', 'equilibrium foundations')]
labels=dict(spec);prior_order=[name for name,label in spec[:11]]+['physics_energy_orbits']+[name for name,label in spec[11:13]]+['physics_momentum_collisions']+[name for name,label in spec[13:]]+['physics_spring_electrostatics']
pre=copy.deepcopy(original);physics_inputs={}
for module_name in reversed(prior_order):
 module=importlib.import_module('content.'+module_name);after_stage=copy.deepcopy(pre);ext=pre.pop(module_name+'_extension')
 for kid in module.KIDS:del pre['guides'][kid]
 pre['version']=pre['version'].replace('+'+module.VERSION,'')
 if module_name in ('physics_energy_orbits','physics_momentum_collisions','physics_spring_electrostatics'):
  assert [len(module.KIDS),ext['worked_examples'],ext['worked_steps']]==[5,10,80]
  for key,n in zip(['lessons','worked_examples','worked_steps'],[5,10,80]):pre['meta'][key]-=n
  suffix={'physics_energy_orbits':' Five next physics energy/orbit/power guides add ten unchanged original-question demonstrations and twenty separate given/solution SVGs. Existing current guides, source questions and storage APIs are retained; rendered regions keep their own exposure strengths.','physics_momentum_collisions':' Five next physics momentum/collision/recoil guides append ten unchanged original-question demonstrations and twenty separate given/solution SVGs. Same-question, cross-question and material-only mother contacts retain per-region strength; original sources, current guides and storage APIs remain.','physics_spring_electrostatics':' Five next physics spring/electrostatics guides append ten unchanged original-question demonstrations and twenty separate given/solution SVGs. Same-question, cross-question and material-only mother contacts retain per-region strength; original sources, current guides and storage APIs remain.'}[module_name]
 else:
  for key in ['lessons','worked_examples','worked_steps','static_svg_diagrams']:pre['meta'][key]-=len(module.KIDS) if key in ['lessons','static_svg_diagrams'] else ext[key]
  count_word='Four' if len(module.KIDS)==4 else 'Five'
  suffix=' '+count_word+' accepted '+labels[module_name]+' lessons add '+str(ext['worked_examples'])+' original-question demonstrations, '+str(ext['worked_steps'])+' steps and '+count_word.lower()+' unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts; concept-only overlap creates no answer contact. All input guides, original questions, source/author evidence and repaired exposure reports remain unchanged.'
 pre['meta']['outline_deepened_ids']=[kid for kid in pre['meta']['outline_deepened_ids'] if kid not in module.KIDS]
 assert pre['meta']['recovery_scope'].count(suffix)==1;pre['meta']['recovery_scope']=pre['meta']['recovery_scope'].replace(suffix,'');pre['sources']=[r for r in pre['sources'] if r.get('id')!=module.VERSION]
 assert module.extend_guides(copy.deepcopy(pre),copy.deepcopy(physics if module_name.startswith('physics_') else chem))==after_stage
 if module_name in ('physics_energy_orbits','physics_momentum_collisions','physics_spring_electrostatics'):physics_inputs[module_name]=copy.deepcopy(pre)
for module_name,physics_input in physics_inputs.items():
 orbit=importlib.import_module('content.'+module_name)
 for kind in ['source','order','metadata','duplicate']:
  data0=copy.deepcopy(physics_input);phys0=copy.deepcopy(physics)
  if kind=='source':phys0['questions'][orbit.KIDS[0]+'-practice']['answer']+=' changed'
  elif kind=='order':i=phys0['order'].index(orbit.KIDS[0]);j=phys0['order'].index(orbit.KIDS[1]);phys0['order'][i],phys0['order'][j]=phys0['order'][j],phys0['order'][i]
  elif kind=='metadata':data0['meta']['lessons']+=1
  else:data0=copy.deepcopy(original)
  try:orbit.extend_guides(data0,phys0)
  except ValueError:pass
  else:raise AssertionError('Published physics lock relaxed: '+module_name+'/'+kind)
modules=[];chain=[];expected_modules=['content.'+x for x in prior_order]+['content.chemistry_equilibrium_measures']
for i,n in enumerate(fn.body):
 if isinstance(n,ast.ImportFrom) and n.module in expected_modules:modules.append(n.module);chain+=fn.body[i:i+2]
assert modules==expected_modules
assert (ROOT/'tools/build_teaching_guides.py').read_text().index('content.physics_satellite_energy') < (ROOT/'tools/build_teaching_guides.py').read_text().index('content.chemistry_matter_particles')
ns={'science_out':pre,'current_chemistry':chem,'dataset':dataset,'ROOT':ROOT};exec(compile(ast.Module(body=chain,type_ignores=[]),'fifteen-chemistry-plus-published-physics-builder-calls','exec'),ns);assert ns['science_out']==science
# Exact current input: all physics60 and chemistry149 guides survive unchanged.
assert sum(g['subject']=='physics' for g in original['guides'].values())==60
assert sum(g['subject']=='chemistry' for g in original['guides'].values())==149
assert sum(g['subject']=='chemistry' for g in science['guides'].values())==154
assert B['author_head']=='35f7b37ec1ae201788e6825bcf15464cc06ca617'
assert B['author_delivery_count']==13 and B['fixed_contract_count']==22 and len(B['accepted_files'])==35
assert json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())['science']==science['meta']
dissociation=science['guides']['CHEM-PRIN-0018'];combination=science['guides']['CHEM-PRIN-0019'];curve=science['guides']['CHEM-PRIN-0020'];acid=science['guides']['CHEM-PRIN-0021'];water=science['guides']['CHEM-PRIN-0022']
assert '不是K=4p°' in dissociation['examples'][1]['answer']
assert '本问独立给某反应K9' in combination['examples'][1]['steps'][0]['body']
assert '9不是题1的正确合并常数20' in combination['concept_review'][2]['body']
assert '非严格动力学或实测' in curve['concept_review'][4]['body']
assert '未给浓度等条件，不能直接判断哪杯pH更低' in acid['examples'][0]['answer']
assert '不能借10⁻³' in acid['examples'][1]['answer']
assert '中性，即使教材近似pH6' in water['concept_review'][1]['body']
assert '不是总H10⁻²' in water['concept_review'][3]['body']
# One concentration counterexample and stated dimensionless constants sampled.
import math
x=(math.sqrt(61)-7)/6;assert 0<x<1 and abs((1+2*x)**2/((2-x)*(1-x))-1)<1e-12 and 2-x>1
assert (2**2)/1==4 and math.sqrt(1/9)==1/3
# Latest EM4->EM5 partial repair survives unchanged, including the concept record.
em=science['guides']['PHY-EM-0004'];assert next(r for r in em['concept_cross_question_exposures'] if r['question_id']=='PHY-EM-0005-practice')['scope']=='partial-answer'
# Preserve author annotations in all five source fields, projected into actual four panels.
source_reasons=0
for kid in KIDS:
 s=read_source(kid);regions=R['lessons'][kid]['regions']
 assert regions['concept']['author_reason_locators']==s['exposure']['concepts']['reasons']+s['exposure']['other_text']['reasons']
 assert regions['diagram']['author_reason_locators']==s['exposure']['diagram_svg']['reasons']+s['exposure']['diagram_fallback']['reasons']
 for i in range(2):assert regions['example'+str(i)]['author_reason_locators']==[x for x in s['exposure']['examples']['reasons'] if x['locator'].startswith('/examples/'+str(i)+'/')]
 source_reasons+=sum(len(v['reasons']) for v in s['exposure'].values())
assert source_reasons==482
# Safely accepts unrelated additive guides and preserves them byte-for-byte.
concurrent=copy.deepcopy(original);concurrent['guides']['CONTROLLED-PHYSICS-ADDITION']={'subject':'physics','marker':'preserve'};concurrent['version']+='+controlled-physics-addition';concurrent['meta']['lessons']+=1
merged=extend_guides(concurrent,chem);assert merged['guides']['CONTROLLED-PHYSICS-ADDITION']==concurrent['guides']['CONTROLLED-PHYSICS-ADDITION'];assert merged['meta']['lessons']==science['meta']['lessons']+1
# No edits to the shared stable three-stage UI, review, AI, fullscreen or plot surfaces.
for path,sha in B['protected_blobs'].items():assert gitblob((ROOT/path).read_bytes())==sha,path
renderer=(ROOT/'js/ui/teaching-diagrams.js').read_text();assert (ROOT/'tools/content/chemistry_equilibrium_measures_visual.js').read_text().strip() in renderer
report={'status':'passed','author_head':B['author_head'],'fixed_packet_commit':B['fixed_packet_commit'],'accepted_files_exact':len(B['accepted_files']),'old_guide_count':len(original['guides']),'all_old_guides_preserved':True,'chemistry_before':sum(g['subject']=='chemistry' for g in original['guides'].values()),'chemistry_after':sum(g['subject']=='chemistry' for g in science['guides'].values()),'new_lessons':5,'new_examples':10,'new_runtime_steps':steps,'author_steps':steps-10,'assumption_blocks':10,'new_questions':0,'original_chemistry_unchanged':True,'deterministic_scoped_replay':True,'actual_builder_added_call_replayed':True,'fifteen_chemistry_and_input_physics_builder_calls_replayed_in_order':True,'existing_BASE12_BASE13_preserved':True,'all_60_physics_preserved':True,'original_questions_contexts_and_model_values_preserved':True,'key_equilibrium_conditions_and_counterexamples_sampled':True,'five_source_fields_482_annotations_preserved':True,'unverified_direct_experiments_boundaries_rendered':True,'same_cross_question_per_region_strength_preserved':True,'unrelated_additive_guides_preserved':True,'input_physics_adapters_replayed_and_locks_retained':True,'physics_then_new_chemistry_builder_order_preserved':True,'latest_storage_and_physics_files_untouched':True,'full_build_all':'not run: unrelated historical dependencies are intentionally not restored','browser_native_indexeddb_live_ai_fullscreen_pixels':'not run','content_review':'Previously accepted author delivery; this test does not re-certify scientific correctness'}
(ROOT/'docs/reviews/equilibrium-measures-ionization-five-20261006/data-replay.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2))
