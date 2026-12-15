"""Registry-driven science data; never writes the archived 680-guide baseline.

Checksums detect accidental mixed builds, not signatures. Modules contain data
only; no JSON-supplied imports, paths, adapters or execution capabilities.
"""
from pathlib import Path
from copy import deepcopy
import json,re

BASE_BLOB='605db75ec4f4511a4b356fb4d448a663ab2ce85a'
META=('lessons','worked_examples','worked_steps','recovery_scope','outline_deepened_ids','static_svg_diagrams')
SPECS=(
 ('biology-microbiology-evidence-five','biology_microbiology_evidence',[f'BIO-TECH-{i:04d}' for i in (3,4,5,6,8)]),
 ('biology-cell-engineering-five','biology_cell_engineering',[f'BIO-TECH-{i:04d}' for i in range(9,14)]),
 ('biology-embryos-dna-tools-five','biology_embryos_dna_tools',[f'BIO-TECH-{i:04d}' for i in range(14,19)]),
 ('biology-expression-verification-five','biology_expression_verification',[f'BIO-TECH-{i:04d}' for i in (19,21,22,23,24)]),
 ('biology-biosafety-microscopy-five','biology_biosafety_microscopy',[f'BIO-TECH-{i:04d}' for i in (25,26,27,28)]+['BIO-EXPT-0001']),
 ('biology-observation-controls-five','biology_observation_controls',[f'BIO-EXPT-{i:04d}' for i in range(2,7)]),
 ('biology-quantitative-experiments-five','biology_quantitative_experiments',[f'BIO-EXPT-{i:04d}' for i in range(8,13)]),
 ('biology-calibration-evidence-four','biology_calibration_evidence',[f'BIO-EXPT-{i:04d}' for i in range(13,17)]),
)
PAYLOAD_FIELDS={'schema','id','knowledge_ids','guides','version','meta','sources','extension','extension_value'}
def need(ok,message):
 if not ok:raise ValueError('Science modules: '+message)
def fp(value):
 from content_plugins.build import fingerprint
 return fingerprint(value)
def raw_dataset(path):
 return json.loads(re.split(r'window\.\w+\s*=\s*',Path(path).read_text(),1)[1].strip().rstrip(';'))
def identity(data):
 return {'version':data['version'],'meta':data['meta'],'sources':data['sources'],'guide_ids':list(data['guides'])}
def registry(root):
 value=json.loads((root/'content/science-module-registry.json').read_text())
 need(set(value)=={'schema','baseline_gitblob','baseline_identity','modules'} and value['schema']=='science-guide-module-registry-1' and value['baseline_gitblob']==BASE_BLOB,'unknown registry capability')
 need(isinstance(value['modules'],list) and len(value['modules'])>=len(SPECS),'incomplete module registry')
 seen=set();kids_seen=set();extensions=set()
 for index,row in enumerate(value['modules']):
  need(set(row)=={'id','knowledge_ids','extension','path','recovery_scope_suffix'},'unknown descriptor capability')
  pid=row['id'];kids=row['knowledge_ids'];ext=row['extension']
  need(isinstance(pid,str) and re.fullmatch(r'[a-z][a-z0-9-]*',pid) and pid not in seen,'duplicate/invalid module ID')
  need(row['path']=='js/data/science-modules/'+pid+'.js' and isinstance(kids,list) and kids,'invalid module path/IDs')
  need(isinstance(ext,str) and re.fullmatch(r'[a-z][a-z0-9_]*_extension',ext) and ext not in extensions,'invalid extension')
  for kid in kids:
   need(isinstance(kid,str) and re.fullmatch(r'(BIO|PHY|MATH|CHEM)-[A-Z0-9]+-\d{4}',kid) and kid not in kids_seen,'duplicate/invalid knowledge ID');kids_seen.add(kid)
  seen.add(pid);extensions.add(ext)
  if index<len(SPECS):
   old,stem,oldkids=SPECS[index];need(pid==old and kids==oldkids and ext==stem+'_extension','accepted module order changed')
  need(isinstance(row['recovery_scope_suffix'],str),'invalid metadata suffix')
 return value
def baseline(root):
 root=Path(root)
 reg=json.loads((root/'content/science-base-module-registry.json').read_text())
 need(set(reg)=={'schema','seed_path','guide_count','modules'} and reg['schema']=='science-guide-base-module-registry-1' and reg['seed_path']=='js/data/scienceGuideSeed.js','invalid base registry')
 runtime=raw_dataset(root/'js/data/scienceBaseModuleManifest.js')
 need(runtime=={**reg,'schema':'science-guide-base-module-runtime-1'},'base runtime manifest mismatch')
 data=raw_dataset(root/reg['seed_path']);need(data.get('guides')=={},'seed must contain no guides')
 seen=set()
 for row in reg['modules']:
  need(set(row)=={'id','path','knowledge_ids'} and re.fullmatch(r'legacy-science-\d{3}',row['id']) and row['id'] not in seen and row['path']=='js/data/science-modules/'+row['id']+'.js','invalid base row');seen.add(row['id'])
  text=(root/row['path']).read_text();start=text.find('window.ScienceGuideModules.registerBase(')
  need(start>=0 and text.endswith(');\n'),'invalid base module envelope')
  payload=json.loads(text[start+len('window.ScienceGuideModules.registerBase('):-3])
  need(set(payload)=={'schema','id','knowledge_ids','guides'} and payload['schema']=='science-guide-base-module-1' and payload['id']==row['id'] and payload['knowledge_ids']==row['knowledge_ids'] and list(payload['guides'])==row['knowledge_ids'],'base identity/order mismatch')
  need(not set(data['guides']).intersection(payload['guides']) and all(isinstance(g,dict) and g.get('knowledge_id',k)==k for k,g in payload['guides'].items()),'base duplicate/invalid ID')
  data['guides'].update(payload['guides'])
 need(len(data['guides'])==reg['guide_count'],'base count mismatch')
 need(fp(identity(data))==registry(root)['baseline_identity'],'baseline identity changed')
 return data

def apply_payload(data,p,row,digest):
 need(isinstance(p,dict) and set(p)==PAYLOAD_FIELDS,'unknown module field')
 need(p['schema']=='science-guide-data-module-1' and p['id']==row['id'] and p['knowledge_ids']==row['knowledge_ids'] and p['extension']==row['extension'],'module identity/order mismatch')
 need(fp(p)==digest,'module checksum mismatch')
 need(isinstance(p['guides'],dict) and list(p['guides'])==row['knowledge_ids'] and not set(p['guides']).intersection(data['guides']),'duplicate/missing guide')
 need(p['extension'] not in data and set(p['meta'])==set(META),'overwrite/metadata capability')
 need(isinstance(p['sources'],list) and len(p['sources'])==1,'sources must append one entry')
 ext=p['extension_value'];need(ext['knowledge_ids']==row['knowledge_ids'],'extension identity mismatch')
 need(p['version']==data['version']+'+'+ext['version'],'version order mismatch')
 need(p['meta']['lessons']==data['meta']['lessons']+len(p['guides']),'lesson count mismatch')
 need(p['meta']['worked_examples']==data['meta']['worked_examples']+sum(len(g['examples']) for g in p['guides'].values()),'example count mismatch')
 need(p['meta']['worked_steps']==data['meta']['worked_steps']+sum(len(e['steps']) for g in p['guides'].values() for e in g['examples']),'step count mismatch')
 need(p['meta']['outline_deepened_ids']==data['meta']['outline_deepened_ids']+row['knowledge_ids'],'outline order mismatch')
 need(p['meta']['recovery_scope']==data['meta']['recovery_scope']+row['recovery_scope_suffix'],'recovery scope mismatch')
 need(p['meta']['static_svg_diagrams']==data['meta']['static_svg_diagrams']+ext['static_svg_diagrams'],'figure count mismatch')
 out=dict(data);out['guides']={**data['guides'],**p['guides']};out['meta']={**data['meta'],**p['meta']};out['sources']=data['sources']+p['sources'];out['version']=p['version'];out[p['extension']]=ext
 return out

def prepare(root,desired):
 root=Path(root);base=baseline(root);reg=registry(root);current=base;payloads=[]
 allowed={'version','meta','sources','guides'}|{r['extension'] for r in reg['modules']}
 need(set(desired)==set(base)|{r['extension'] for r in reg['modules']},'unregistered top-level change')
 need(all(desired[k]==v for k,v in base.items() if k not in allowed),'non-whitelisted top-level changed')
 need(all(desired['guides'].get(k)==v for k,v in base['guides'].items()),'old guide changed')
 need(list(desired['guides'])==list(base['guides'])+[k for row in reg['modules'] for k in row['knowledge_ids']],'guide order/identity changed')
 need(all(desired['meta'].get(k)==v for k,v in base['meta'].items() if k not in META) and set(desired['meta'])==set(base['meta']),'non-whitelisted metadata changed')
 need(desired['sources'][:len(base['sources'])]==base['sources'] and len(desired['sources'])==len(base['sources'])+len(reg['modules']),'old source changed')
 for index,row in enumerate(reg['modules']):
  guides={k:desired['guides'][k] for k in row['knowledge_ids']};ext=desired[row['extension']];meta={k:deepcopy(current['meta'][k]) for k in META}
  meta['lessons']+=len(guides);meta['worked_examples']+=sum(len(g['examples']) for g in guides.values());meta['worked_steps']+=sum(len(e['steps']) for g in guides.values() for e in g['examples']);meta['outline_deepened_ids']+=row['knowledge_ids'];meta['static_svg_diagrams']+=ext['static_svg_diagrams'];meta['recovery_scope']+=row['recovery_scope_suffix']
  p={'schema':'science-guide-data-module-1','id':row['id'],'knowledge_ids':row['knowledge_ids'],'guides':guides,'version':current['version']+'+'+ext['version'],'meta':meta,'sources':[desired['sources'][len(base['sources'])+index]],'extension':row['extension'],'extension_value':ext}
  digest=fp(p);current=apply_payload(current,p,row,digest);payloads.append((row,p,digest))
 need(current==desired,'assembled object differs from desired build')
 return reg,payloads

def write_science(root,desired):
 root=Path(root);reg,payloads=prepare(root,desired)
 manifest={'schema':'science-guide-module-runtime-1','baseline_identity':reg['baseline_identity'],'modules':[{**row,'fingerprint':digest} for row,p,digest in payloads]}
 files={'js/data/scienceModuleManifest.js':'/* Generated fixed module inventory. */\nwindow.SCIENCE_MODULE_MANIFEST = '+json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+';\n'}
 for row,p,digest in payloads:files[row['path']]='/* Generated data-only science increment. */\nwindow.ScienceGuideModules.register('+json.dumps(p,ensure_ascii=False,separators=(',',':'))+');\n'
 # Prepare and validate all bytes before writing; no baseline write occurs.
 for rel,text in files.items():
  path=root/rel;path.parent.mkdir(parents=True,exist_ok=True)
  if not path.exists() or path.read_text()!=text:path.write_text(text)
 return desired

def read_science(root):
 root=Path(root);data=baseline(root);reg=registry(root);manifest=raw_dataset(root/'js/data/scienceModuleManifest.js')
 need(manifest['schema']=='science-guide-module-runtime-1' and manifest['baseline_identity']==reg['baseline_identity'],'runtime manifest identity mismatch')
 need(len(manifest['modules'])==len(reg['modules']),'missing runtime modules')
 for row,expected in zip(reg['modules'],manifest['modules']):
  need({k:v for k,v in expected.items() if k!='fingerprint'}==row,'runtime manifest order changed')
  text=(root/row['path']).read_text();prefix='/* Generated data-only science increment. */\nwindow.ScienceGuideModules.register(';need(text.startswith(prefix) and text.endswith(');\n'),'invalid data module envelope')
  p=json.loads(text[len(prefix):-3]);data=apply_payload(data,p,row,expected['fingerprint'])
 return data

def build_modules(root):
 from content_plugins.biology import trusted_profile,compile_registry
 root=Path(root);compile_registry(root);data=baseline(root);bio=raw_dataset(root/'js/data/biology.js')
 for pid,_,_ in SPECS:data=trusted_profile(pid)['legacy'].extend_guides(data,bio)
 # Preserve future registered increments when refreshing historic assets.
 if len(registry(root)['modules'])>len(SPECS):
  current=read_science(root)
  need(all(current['guides'].get(k)==v for k,v in data['guides'].items()),'accepted guide drift')
  data=current
 return write_science(root,data)

def apply_registered(root,package_id):
 """Current 719 state is immutable input; refreshing assets never reapplies IDs."""
 from content_plugins.biology import trusted_profile,compile_registry
 root=Path(root);compile_registry(root);data=read_science(root);module=trusted_profile(package_id)['legacy'];bio=raw_dataset(root/'js/data/biology.js')
 need(all(data['guides'].get(k)==module.converted_guide(k,bio)[0] for k in module.KIDS),'registered guide drift')
 module.build_assets(root);return write_science(root,data)

AUTHOR_FIELDS={'schema','id','version','guides','sources','recovery_scope','static_svg_diagrams'}
def check_author_module(root,source):
 """Validate an accepted additive source without writing files or learner state."""
 root=Path(root);data=read_science(root);reg=registry(root)
 need(isinstance(source,dict) and set(source)==AUTHOR_FIELDS and source['schema']=='science-guide-author-module-1','invalid author module fields')
 pid=source['id'];version=source['version'];guides=source['guides']
 need(isinstance(pid,str) and re.fullmatch(r'[a-z][a-z0-9-]{0,79}',pid) and not pid.startswith('legacy-science-') and pid not in {r['id'] for r in reg['modules']},'duplicate/invalid author module ID')
 need(isinstance(version,str) and version.strip() and len(version)<=100,'missing module version')
 need(isinstance(guides,dict) and guides and not set(guides).intersection(data['guides']),'empty/duplicate accepted guide ID')
 need('TODO' not in json.dumps(source,ensure_ascii=False),'unfinished template')
 catalogs={}
 for kid,g in guides.items():
  need(re.fullmatch(r'(BIO|PHY|MATH|CHEM)-[A-Z]+-[0-9]{4}',kid) and not kid.endswith('-0000') and isinstance(g,dict) and g.get('knowledge_id',kid)==kid,'guide identity mismatch')
  subject={'BIO':'biology','PHY':'physics','MATH':'math','CHEM':'chemistry'}[kid.split('-')[0]]
  need(g.get('subject')==subject,'guide subject mismatch')
  if subject not in catalogs:catalogs[subject]=raw_dataset(root/('js/data/'+subject+'.js'))
  catalog=catalogs[subject];need(kid in catalog.get('cards',{}) and kid in catalog.get('lessons',{}) and kid in catalog.get('order',[]),'knowledge ID is not registered in subject catalog; import its accepted source first')
  need(('title' not in g or isinstance(g['title'],str) and g['title'].strip()) and isinstance(g.get('examples'),list) and g['examples'],'guide needs worked examples and a nonempty title when provided')
  for e in g['examples']:
   need(isinstance(e,dict) and isinstance(e.get('steps'),list) and e['steps'],'worked example needs steps')
 need(isinstance(source['sources'],list) and len(source['sources'])==1 and isinstance(source['sources'][0],dict) and source['sources'][0],'one source record required')
 need(isinstance(source['recovery_scope'],str) and source['recovery_scope'].strip(),'missing recovery scope')
 count=source['static_svg_diagrams'];need(type(count) is int and count>=0,'invalid figure count')
 ext='module_'+pid.replace('-','_')+'_extension';need(ext not in data,'extension collision')
 out=deepcopy(data);out['guides'].update(guides);out['version']+='+'+version
 out['meta']['lessons']+=len(guides);out['meta']['worked_examples']+=sum(len(g['examples']) for g in guides.values());out['meta']['worked_steps']+=sum(len(e['steps']) for g in guides.values() for e in g['examples'])
 out['meta']['outline_deepened_ids']+=list(guides);out['meta']['static_svg_diagrams']+=count;out['meta']['recovery_scope']+=source['recovery_scope'];out['sources']+=source['sources']
 out[ext]={'version':version,'knowledge_ids':list(guides),'static_svg_diagrams':count}
 return out

def apply_author_module(root,source):
 """Register accepted content; a failed validation makes no file changes."""
 root=Path(root);desired=check_author_module(root,source);reg=registry(root);pid=source['id']
 need(not (root/('js/data/science-modules/'+pid+'.js')).exists(),'unregistered module output already exists')
 row={'id':pid,'knowledge_ids':list(source['guides']),'extension':'module_'+pid.replace('-','_')+'_extension','path':'js/data/science-modules/'+pid+'.js','recovery_scope_suffix':source['recovery_scope']}
 reg['modules'].append(row)
 index=root/'index.html';html=index.read_text();marker='<script src="js/core/science-guide-modules-finish.js'
 need(html.count(marker)==1,'missing/duplicate module finish marker')
 html=html.replace(marker,'<script src="'+row['path']+'?v='+pid+'"></script>\n'+marker)
 # Stage the complete change, run the same reader, then publish only its outputs.
 import tempfile,shutil
 with tempfile.TemporaryDirectory() as temp:
  stage=Path(temp)
  for rel in ['content/science-base-module-registry.json','js/data/scienceGuideSeed.js','js/data/scienceBaseModuleManifest.js']+[r['path'] for r in json.loads((root/'content/science-base-module-registry.json').read_text())['modules']]:
   dest=stage/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/rel,dest)
  target=stage/'content/science-module-registry.json';target.parent.mkdir(parents=True,exist_ok=True);target.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
  write_science(stage,desired);need(read_science(stage)==desired,'staged round-trip mismatch')
  author=stage/('content/science-modules/'+pid+'.json');author.parent.mkdir(parents=True,exist_ok=True);author.write_text(json.dumps(source,ensure_ascii=False,indent=2)+'\n')
  (stage/'index.html').write_text(html)
  outputs=['content/science-module-registry.json','content/science-modules/'+pid+'.json','js/data/scienceModuleManifest.js',row['path'],'index.html']
  for rel in outputs:
   dest=root/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(stage/rel,dest)
 return desired
