"""Sync eight stale card prompt mirrors to already-reviewed question wording."""
from pathlib import Path
from copy import deepcopy
import json
D=json.loads((Path(__file__).parent/'math_question_mirrors_revision.json').read_text())
VERSION=D['version'];KEY='math_question_mirror_revision'
def record():
 return {'version':VERSION,'reason':D['reason'],'answers_changed':False,'human_reviewed':False,'revisions':[ {k:r[k] for k in ['knowledge_id','question_id','field','index','previous_text','text']} for r in D['revisions']]}
def targets(data,already):
 rows=[]
 for r in D['revisions']:
  cards=[c for c in data['cards'] if c.get('id')==r['knowledge_id']]
  if len(cards)!=1 or data['questions'].get(r['question_id'])!=r['question']:raise ValueError('Math mirror target/current question drift: '+r['question_id'])
  card=cards[0];items=card.get(r['field']);expected=r['text'] if already else r['previous_text']
  if not isinstance(items,list) or len(items)<=r['index'] or items[r['index']]!=expected:raise ValueError('Math mirror text drift: '+r['question_id'])
  rows.append((card,r))
 return rows

def finish_output(data):
 if data.get('subject')!='math':return data
 already=KEY in data
 if data.get('version')!=D['baseline_version']+('+'+VERSION if already else '') or already and data[KEY]!=record():raise ValueError('Unknown math mirror version/provenance')
 targets(data,already) # Validate every target before even preparing the output.
 if already:return deepcopy(data)
 out=deepcopy(data)
 for card,r in targets(out,False):card[r['field']][r['index']]=r['text']
 out[KEY]=record();out['version']+='+'+VERSION;return out
