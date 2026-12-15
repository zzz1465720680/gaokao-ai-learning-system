from pathlib import Path
from copy import deepcopy
from unittest.mock import patch
import unittest,json,re,sys,subprocess
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import math_question_mirrors as M
from math_mirror_scope import canonical,baseline_math

def load():return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data/math.js').read_text(),maxsplit=1)[1].strip().rstrip(';'))
class Mirrors(unittest.TestCase):
 def test_only_eight_card_strings_and_documented_provenance_change(self):
  d=load();self.assertEqual(canonical(baseline_math(d)),M.D['baseline_canonical_sha256']);self.assertEqual(len(M.D['revisions']),8)
  self.assertEqual(canonical(d['questions']),M.D['questions_sha256']);self.assertEqual((len(d['cards']),len(d['questions'])),(162,810))
 def test_all_card_mirrors_match_current_prompt_and_keep_exact_answers(self):
  d=load()
  for c,r in M.targets(d,True):
   q=d['questions'][r['question_id']];prefix='【'+q['id']+'】';answer='\n【答案与解析；作答后显示】'+q['answer']
   self.assertEqual(c[r['field']][r['index']],prefix+q['prompt']+answer)
   self.assertEqual(r['previous_text'],prefix+q['content_revision']['previous_prompt']+answer)
 def test_repeated_sync_is_idempotent_and_does_not_mutate_input(self):
  old=baseline_math(load());before=deepcopy(old);new=M.finish_output(old);self.assertEqual(old,before);self.assertEqual(new,load());again=M.finish_output(new);self.assertEqual(again,new)
 def test_last_target_or_current_question_drift_fails_atomically(self):
  for mode in ['text','question','missing','duplicate','revision']:
   d=baseline_math(load());r=M.D['revisions'][-1];c=next(x for x in d['cards'] if x['id']==r['knowledge_id'])
   if mode=='text':c[r['field']][r['index']]+=' unknown'
   elif mode=='question':d['questions'][r['question_id']]['answer']+=' unknown'
   elif mode=='missing':d['cards'].remove(c)
   elif mode=='duplicate':d['cards'].append(deepcopy(c))
   else:d[M.KEY]={'unknown':True}
   before=deepcopy(d)
   with self.assertRaises(ValueError):M.finish_output(d)
   self.assertEqual(d,before)
 def test_inverse_rejects_unrelated_or_target_drift(self):
  for mode in ['original','target','provenance','version']:
   d=load()
   if mode=='original':d['cards'][0]['what']+=' drift'
   elif mode=='target':M.targets(d,True)[0][0][M.D['revisions'][0]['field']][M.D['revisions'][0]['index']]+=' drift'
   elif mode=='provenance':d[M.KEY]['answers_changed']=True
   else:d['version']='unknown'
   with self.assertRaises(ValueError):baseline_math(d)
 def test_builder_late_mirror_conflict_does_not_publish_any_subject(self):
  import build_sciences
  paths=['js/data/math.js','js/data/chemistry.js','js/data/biology.js','js/data/subjectConnections.js','docs/subjects/five-subject-build.json'];before={p:(ROOT/p).read_bytes() for p in paths}
  def reject(data):raise ValueError('Injected last mirror conflict')
  with patch.object(M,'finish_output',reject):
   with self.assertRaises(ValueError):build_sciences.build()
  self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
 def test_nonmath_noop_and_rebuild_byte_reproducible(self):
  d={'subject':'biology','unrelated':'preserve'};self.assertIs(M.finish_output(d),d)
  paths=['js/data/math.js','js/data/chemistry.js','js/data/biology.js','js/data/subjectConnections.js','docs/subjects/five-subject-build.json'];before={p:(ROOT/p).read_bytes() for p in paths}
  subprocess.run([sys.executable,'-B','tools/build_sciences.py'],cwd=ROOT,check=True,capture_output=True);self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
if __name__=='__main__':unittest.main(verbosity=2)
