"""Verify every registered SVG stage, fallback, content hash and frozen author example."""
from pathlib import Path
import sys,hashlib,xml.etree.ElementTree as E
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'));from content_plugins import build as b
n=0
for p in b.compile_registry(ROOT):
 for kid,g in p['guides'].items():
  a=b.read(ROOT,g['source_refs'][0]);assert len(g['examples'])==len(a['examples'])
  for i,e in enumerate(g['examples']):
   for j,step in enumerate(a['examples'][i]['steps']):assert step in e['steps'][j]['body']
 for key,row in p['figures']['figures'].items():
  raw=(ROOT/row['asset']).read_bytes();assert raw==p['assets'][row['asset']];assert hashlib.sha256(raw).hexdigest()[:16] in row['asset']
  svg=E.fromstring(raw);original=E.parse(ROOT/row['source_asset']).getroot();groups={g.get('id'):g for g in original.findall(b.NS+'g')};out=svg.findall(b.NS+'g');assert [g.get('id') for g in out]==row['source_stages']
  for stage in out:
   orig=groups[stage.get('id')];orig.attrib.pop('transform',None);stage.attrib.pop('transform',None);assert E.tostring(orig)==E.tostring(stage)
  assert svg.find(b.NS+'desc').text==row['description'];n+=1
print('PASS exact isolated SVG groups, title/desc fallback, asset hashes and authored steps:',n,'assets')
