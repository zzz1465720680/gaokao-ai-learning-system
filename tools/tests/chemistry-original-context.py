from pathlib import Path
import json,re,sys
ROOT=Path(__file__).resolve().parents[2]
def data(path):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/path).read_text(),maxsplit=1)[1].strip().rstrip(';'))
c=data('js/data/chemistry.js');g=data('js/data/scienceGuides.js');contract=json.loads((ROOT/'tools/content/chemistry_original_context_contract.json').read_text());rows=contract['rows'];assert len(rows)==34
line=next(x for x in (ROOT/'js/core/subjects.js').read_text().splitlines() if x.strip().startswith('var chemistryOriginalContextRegistry = '));assert json.loads(line.split(' = ',1)[1].rstrip(';'))==rows
edges=[]
for kid,r in rows.items():
 assert r['question_id']==kid+'-APPLY-2';assert r['context']==c['questions'][r['question_id']]['context']=='同课基础情境：'+c['questions'][kid+'-APPLY-1']['prompt'];assert r['same_question_answer_contact_added'] is False
 for edge in r['cross_question_exposures']:
  assert edge['question_id'] in r['finite_question_pool'];assert edge['knowledge_id']==c['questions'][edge['question_id']]['knowledge_id'];assert edge['scope'] in ['core-answer','partial-answer'];edges.append(edge)
 if kid in g['guides']:assert all('original_question_context' not in e and 'original_context_verified' not in e and 'context_cross_question_exposures' not in e for e in g['guides'][kid]['examples'])
assert len(edges)==5 and sum(e['scope']=='core-answer' for e in edges)==1
assert next(e for e in edges if e['scope']=='core-answer')['question_id']=='CHEM-STRC-0021-APPLY-2'
print(json.dumps({'passed':True,'context_contracts':34,'raw_guide_fields_unchanged':True,'compiler_registry_exact':True,'core_edges':1,'partial_edges':4,'boundary':'Targeted context fidelity and display receipt contract, not a new full content audit'},indent=2))
