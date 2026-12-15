"""Use real SHA-bound prior publications, not output-derived expectations.
Usage: python tools/tests/content-plugin-interleaved.py BEFORE_BIO_ROOT AFTER_BIO_ROOT
"""
from pathlib import Path
import sys,json,hashlib
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content_plugins import build as b
from content.biology_organelles_transport import extend_guides as bio
before_root,after_root=map(Path,sys.argv[1:3])
for root,sha in [(before_root,'4f571e92202bb77cff0526e3304ead510c5e85cf'),(after_root,'902e21c21551809b6218c8e7b85901b7712e033d')]:
 raw=(root/'js/data/scienceGuides.js').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==sha
before=b.dataset(before_root,'js/data/scienceGuides.js');after=b.dataset(after_root,'js/data/scienceGuides.js');biology=b.dataset(ROOT,'js/data/biology.js');figures=b.dataset(ROOT,'js/data/physicsKinematicsFigures.js');actual=b.dataset(ROOT,'js/data/scienceGuides.js')
assert bio(before,biology)==after,'Real prior biology append must reproduce its publication'
entry=(ROOT/'tools/build_teaching_guides.py').read_text();assert entry.index('science_out=extend_registered_content(ROOT,science_out)')<entry.index('science_out=extend_biology_organelles_transport(science_out,')
tail=__import__('runpy').run_path(str(ROOT/'tools/tests/content-plugin-build-tail.py'))
modules=tail['biology_modules'](ROOT)
assert modules[0][0]=='biology_organelles_transport'
canonical=b.project(ROOT,before,figures)[0]
for name,module in modules:canonical=module.extend_guides(canonical,biology)
expected_prior=after
for name,module in modules[1:]:expected_prior=module.extend_guides(expected_prior,biology)
assert actual==canonical,'Complete actual tail rebuild equality including metadata, all guides and fingerprints'
assert json.dumps(actual,ensure_ascii=False,separators=(',',':'))==json.dumps(canonical,ensure_ascii=False,separators=(',',':')),'Serialized deterministic order'
assert b.project(ROOT,actual,figures)[:2]==(actual,figures),'Repeat projection must not change output'
sequential=b.project(ROOT,expected_prior,figures)[0]
def diff(a,z,p=''):
 if a==z:return []
 if isinstance(a,dict) and isinstance(z,dict):return sum((diff(a.get(k),z.get(k),p+'/'+k) for k in a.keys()|z.keys()),[])
 return [p]
assert set(diff(sequential,canonical))=={'/version','/sources','/meta/outline_deepened_ids'}
assert all(actual['guides'][k]==v for k,v in after['guides'].items())
assert all(actual['content_plugins']['packages'][k]==v for k,v in after['content_plugins']['packages'].items())
# Derive additions relative to the immutable historical registry, not one package name.
new=set(actual['content_plugins']['packages'])-set(after['content_plugins']['packages'])
assert new and set(after['content_plugins']['packages'])<=set(actual['content_plugins']['packages'])
plans={p['manifest']['id']:p for p in b.compile_registry(ROOT)}
kids={k for package in new for k in plans[package]['manifest']['knowledge_ids']}
version=actual['version']
for package in new:
 assert version.split('+').count(package)==1
 version=version.replace('+'+package,'')
 assert sum(r.get('id')==package for r in actual['sources'])==1
assert version==expected_prior['version']
assert [r for r in actual['sources'] if r.get('id') not in new]==expected_prior['sources']
assert [k for k in actual['meta']['outline_deepened_ids'] if k not in kids]==expected_prior['meta']['outline_deepened_ids']
print('PASS SHA-bound real pre/post biology publications; actual registry→biology tail exact object/serialized rebuild; repeat projection; only 3 order fields differ; all prior guides/fingerprints and old relative order exact.')
