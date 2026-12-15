"""Trusted, appendable registration for accepted biology authoring projections.

Existing packages and first-publication batches retain their accepted converter.
Only maintainer-owned static adapters can project content. JSON packages have
no code imports, storage, grading, mastery, unlock or output-path capabilities.
"""
from pathlib import Path
from functools import partial
from types import SimpleNamespace
import hashlib
import json
import argparse
from content_plugins.build import read, dataset, require, fingerprint
from content_workflow.v2 import workflow
from content_plugins.biology_adapters import TRUSTED

ROOT = Path(__file__).resolve().parents[2]
CONTRACT = 'biology-content-runtime-v1'
# Compatibility aliases for the first pilot's existing build/test call sites.
ID = TRUSTED[0]['id']
ADAPTER = TRUSTED[0]['adapter']
legacy = TRUSTED[0]['legacy']
KIDS, VERSION = legacy.KIDS, legacy.VERSION
PATH = 'content/packages/' + ID + '/manifest.json'


def trusted_profiles():
    ids=set();kids=set();adapters=set()
    for spec in TRUSTED:
        require(set(spec)=={'id','adapter','stage_kind','legacy'}, 'Unknown trusted adapter capability')
        module=spec['legacy'];selection=list(module.KIDS)
        require(spec['id'] not in ids and spec['adapter'] not in adapters, 'Conflicting trusted package/adapter')
        require(selection and len(selection)==len(set(selection)) and not kids.intersection(selection), 'Conflicting trusted lesson identity')
        require(module.AUTHOR=='docs/collaboration/submissions/'+spec['id'], 'Trusted submission identity changed')
        ids.add(spec['id']);adapters.add(spec['adapter']);kids.update(selection)
    return TRUSTED


def trusted_profile(package_id):
    profiles=[spec for spec in trusted_profiles() if spec['id']==package_id]
    require(len(profiles)==1, 'Unsupported biology package identity')
    return profiles[0]


def runtime_inventory():
    return [{'id':s['id'],'adapter':s['adapter'],'contract':s['legacy'].CONTRACT,
             'author_head':s['legacy'].B['author_head'],'knowledge_ids':list(s['legacy'].KIDS)}
            for s in trusted_profiles()]


def generated_sections():
    dumps=lambda value:json.dumps(value,ensure_ascii=False,separators=(',',':'))
    rows=runtime_inventory();kids=[kid for row in rows for kid in row['knowledge_ids']]
    visuals=[{'kind':s['stage_kind'],'source':s['legacy'].CONTRACT} for s in trusted_profiles()]
    return {
        'js/core/subjects.js':('BIOLOGY TRUSTED INVENTORY', '  var biologyTrustedPackages = '+dumps(rows)+';'),
        'js/ui/pages-physics.js':('BIOLOGY REQUIRED INVENTORY', '  var biologyRequiredIds = '+dumps(kids)+';'),
        'js/ui/teaching-diagrams.js':('BIOLOGY VISUAL INVENTORY', '  var biologyRegisteredVisuals = '+dumps(visuals)+';'),
    }


def inventory_sources(root=ROOT):
    require(Path(root).resolve()==ROOT, 'Adapter must use its repository root')
    sources={}
    for path,(label,body) in generated_sections().items():
        text=(root/path).read_text();start='  // BEGIN GENERATED '+label;end='  // END GENERATED '+label
        require(text.count(start)==1 and text.count(end)==1 and text.index(start)<text.index(end), 'Missing/duplicate runtime inventory markers: '+path)
        before,rest=text.split(start);_,after=rest.split(end)
        sources[path]=before+start+'\n'+body+'\n'+end+after
    return sources


def verify_runtime_inventory(root=ROOT):
    for path,expected in inventory_sources(root).items():
        require((root/path).read_text()==expected, 'Stale trusted runtime inventory: '+path)


def refresh_runtime_inventory(root=ROOT):
    # Prepare every replacement before writing any file; no automatic repair
    # during ordinary validation/build. This command only refreshes data blocks.
    sources=inventory_sources(root)
    for path,text in sources.items():(root/path).write_text(text)


def compile_package(root, m, spec):
    module=spec['legacy'];kid_list=list(module.KIDS);package_id=spec['id']
    fields={'schema','id','adapter','author_head','packet_url','packet','submission','knowledge_ids','stage_manifest','bindings'}
    require(set(m)==fields, 'Unknown biology package capability/field')
    require(m['schema']=='gaokao-biology-content-package-1' and m['id']==package_id and m['adapter']==spec['adapter'], 'Unsupported biology package adapter/identity')
    require(m['author_head']==module.B['author_head'] and m['knowledge_ids']==kid_list, 'Frozen biology identity changed')
    require(m['packet']=='docs/collaboration/packets/'+package_id and m['submission']==module.AUTHOR and m['stage_manifest']==module.B['stage_manifest'], 'Noncanonical biology source path')
    url='https://github.com/zzz1465720680/gaokao-ai-learning-system/tree/'+module.B['fixed_packet_commit']+'/'+m['packet']
    require(m['packet_url']==url, 'Frozen packet URL changed')
    stem=module.__name__.split('.')[-1]
    expected={f'tools/content/{stem}{suffix}' for suffix in ['.py','_baseline.json','_regions.json']}
    expected.update([module.B['source_snapshot'],module.B['stage_manifest']])
    for prefix in [m['packet'],m['submission']]:expected.update(str(p.relative_to(root)) for p in (root/prefix).rglob('*') if p.is_file())
    biology=dataset(root,'js/data/biology.js')
    for kid in kid_list:
        for example in module.converted_guide(kid,biology)[0]['examples']:
            expected.update(example['biology_'+stage+'_diagram']['asset'] for stage in ['question','analysis','conclusion'])
    require(isinstance(m['bindings'],dict) and set(m['bindings'])==expected, 'Incomplete biology input binding')
    for path,digest in m['bindings'].items():
        file=(root/path).resolve()
        require(file.is_relative_to(root) and not (root/path).is_symlink(), 'Unsafe biology input path')
        require(hashlib.sha256(file.read_bytes()).hexdigest()==digest, 'Frozen biology input changed: '+path)
    check=workflow.evaluate(root/m['packet'],root/m['submission'],m['packet_url'])
    require(check['status']=='final_candidate', 'Existing v2 acceptance failed: '+str(check['errors']))
    module.validate(biology)
    return m


def compile_registry(root=ROOT):
    root=Path(root).resolve();require(root==ROOT, 'Adapter must use its repository root')
    profiles=trusted_profiles();registry=read(root,'content/biology-registry.json')
    paths=['content/packages/'+spec['id']+'/manifest.json' for spec in profiles]
    require(registry=={'schema':'gaokao-biology-content-registry-1','packages':paths}, 'Unsupported biology registry; explicit migration required')
    verify_runtime_inventory(root)
    return [compile_package(root,read(root,path),spec) for path,spec in zip(paths,profiles)]


def source_bundle(biology,kid,guide):
    return {'card':next(c for c in biology['cards'] if c['id']==kid),
            'lesson':next(l for l in biology['lessons'] if l['id']==kid),
            'questions':{qid:biology['questions'][qid] for qid in guide['review_question_ids']}}


def runtime_registry(root=ROOT):
    manifests=compile_registry(root);biology=dataset(root,'js/data/biology.js');packages={}
    for spec,m in zip(trusted_profiles(),manifests):
        module=spec['legacy'];guides={kid:module.converted_guide(kid,biology)[0] for kid in module.KIDS}
        packages[spec['id']]={'adapter':spec['adapter'],'contract':module.CONTRACT,
            'author_head':m['author_head'],'knowledge_ids':list(module.KIDS),
            'guide_fingerprints':{kid:fingerprint(g) for kid,g in guides.items()},
            'source_fingerprints':{kid:fingerprint(source_bundle(biology,kid,g)) for kid,g in guides.items()}}
    return {'schema':CONTRACT,'packages':packages}


def verify_current(root=ROOT):
    registry=runtime_registry(root);science=dataset(root,'js/data/scienceGuides.js');biology=dataset(root,'js/data/biology.js')
    for spec in trusted_profiles():
        for kid in spec['legacy'].KIDS:
            require(science['guides'].get(kid)==spec['legacy'].converted_guide(kid,biology)[0], 'Existing biology guide drift: '+kid)
    return registry


def extend_package(science,biology,package_id):
    spec=trusted_profile(package_id);compile_registry()
    return spec['legacy'].extend_guides(science,biology)


def extend_guides(science,biology):
    return extend_package(science,biology,ID)


def write_registry(root=ROOT):
    value=runtime_registry(root)
    (root/'js/data/biologyContentPlugins.js').write_text('/* Generated by tools/content_plugins/biology.py; fixed trusted adapter. */\nwindow.BIOLOGY_CONTENT_PLUGINS = '+json.dumps(value,ensure_ascii=False,separators=(',',':'))+';\n')


def build_package_assets(root,package_id):
    spec=trusted_profile(package_id);compile_registry(root);spec['legacy'].build_assets(root);write_registry(root)


def build_assets(root=ROOT):
    build_package_assets(root,ID)


def adapter_for(package_id):
    """Bounded test/build facade; never imports a name supplied by JSON."""
    spec=trusted_profile(package_id);module=spec['legacy']
    return SimpleNamespace(KIDS=module.KIDS,VERSION=module.VERSION,
        extend_guides=partial(extend_package,package_id=package_id),legacy_name=module.__name__.split('.')[-1])


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--apply',action='store_true');parser.add_argument('--refresh-runtime-inventory',action='store_true');args=parser.parse_args()
    if args.refresh_runtime_inventory:refresh_runtime_inventory()
    value=verify_current()
    if args.apply:
        for spec in trusted_profiles():spec['legacy'].build_assets(ROOT)
        write_registry()
    print(json.dumps({'packages':list(value['packages']),'lessons':sum(len(s['legacy'].KIDS) for s in trusted_profiles()),'applied':args.apply}))
