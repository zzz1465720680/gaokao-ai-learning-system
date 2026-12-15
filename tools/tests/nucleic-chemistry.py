"""One new outline gap, exact original preservation and author-model checks."""
from pathlib import Path
from copy import deepcopy
import hashlib,json,re,sys,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import nucleic_chemistry as N
from nucleic_scope import baseline_chemistry,baseline_science_guides,baseline_ui_bytes,canonical

def load(n):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/n).read_text(),maxsplit=1)[1].strip().rstrip(';'))
C=load('chemistry.js');G=load('scienceGuides.js')
class NucleicChemistry(unittest.TestCase):
 def test_all_original_cards_questions_lessons_order_and_metadata_unchanged(self):
  self.assertEqual(canonical(baseline_chemistry(C)),N.B['chemistry_sha256'])
  self.assertEqual((len(C['cards']),len(C['questions'])),(193,386))
  self.assertEqual(hashlib.sha256((ROOT/C['source']).read_bytes()).hexdigest(),N.B['original_source_sha256'])
 def test_one_new_deep_lesson_two_examples_and_no_independent_tests_invented(self):
  self.assertEqual(canonical(baseline_science_guides(G)),N.B['science_guides_sha256'])
  from math_venn_scope import baseline_science_guides as before_venn
  previous=before_venn(G)['meta']
  self.assertEqual(tuple(previous[k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']),(34,68,348,4))
  self.assertEqual(G['guides'][N.KID]['review_question_ids'],N.QIDS)
  self.assertEqual(C[N.KEY]['new_independent_assessment_questions'],0)
  for q in N.reference_questions().values():self.assertEqual(q['type'],'open');self.assertIn('不是未见检测题',q['source'])
 def test_primary_page_map_and_scientific_scope_are_explicit(self):
  source=N.D['sources'][0];self.assertEqual(source['printed_pages'],[49,51]);self.assertEqual(source['pdf_pages'],[52,54]);self.assertEqual(source['original_standard_term'],'磷酯键')
  self.assertTrue(source['url'].startswith('https://www.scmlzx.net/uploadfile/2025/1110/'))
  text=json.dumps(N.D,ensure_ascii=False)
  for phrase in ['2′','3′','5′','磷酸二酯','羧酸酯','线性','完全标准配对','不是数所有P','不作指定','活化核苷酸']:self.assertIn(phrase,text)
  self.assertFalse(N.D['card']['human_reviewed']);self.assertFalse(N.D['guide']['human_reviewed'])
 def test_independent_pairing_and_connection_calculation(self):
  upper=N.D['guide']['diagram']['visual']['upper'];lower=N.D['guide']['diagram']['visual']['lower'];comp={'A':'T','T':'A','G':'C','C':'G'}
  self.assertEqual(''.join(comp[x] for x in upper),lower)
  self.assertEqual(len(upper)+len(lower),8);self.assertEqual(sum(len(x)-1 for x in [upper,lower]),6)
  self.assertEqual(sum({'A':2,'T':2,'G':3,'C':3}[x] for x in upper),10)
  pieces=[upper[:2],upper[2:],lower];self.assertEqual((len(pieces),sum(map(len,pieces)),sum(len(x)-1 for x in pieces)),(3,8,5))
 def test_new_prerequisites_are_met_without_reordering_old_queue(self):
  self.assertEqual([k for k in C['order'] if k!=N.KID],N.B['original_order'])
  ranks={k:i for i,k in enumerate(C['order'])}
  for c in C['cards']:
   self.assertTrue(all(ranks[p]<ranks[c['id']] for p in c['prereq']),c['id'])
  lesson=next(l for l in C['lessons'] if l['id']==N.KID)
  self.assertEqual(sum(t['minutes'] for t in lesson['tasks']),20);self.assertEqual(lesson['minutes'],20)
 def test_source_addition_fails_on_collisions_and_keeps_input_unchanged(self):
  original=baseline_chemistry(C)['cards'];before=deepcopy(original);new=N.append_card(original);self.assertEqual(original,before);self.assertEqual(len(new),193)
  for mode in ['duplicate','missing_anchor']:
   x=deepcopy(original)
   if mode=='duplicate':x.append(deepcopy(N.D['card']))
   else:x=[c for c in x if c['id']!='CHEM-ORGC-0026']
   before=deepcopy(x)
   with self.assertRaises(ValueError):N.append_card(x)
   self.assertEqual(x,before)
 def test_strict_inverse_rejects_missing_duplicate_changed_new_records(self):
  for mode in ['card','lesson','question','missing','duplicate','record','version']:
   x=deepcopy(C)
   if mode=='card':next(c for c in x['cards'] if c['id']==N.KID)['what']+=' drift'
   elif mode=='lesson':next(l for l in x['lessons'] if l['id']==N.KID)['minutes']=1
   elif mode=='question':x['questions'][N.QIDS[-1]]['answer']+=' drift'
   elif mode=='missing':x['cards']=[c for c in x['cards'] if c['id']!=N.KID]
   elif mode=='duplicate':x['cards'].append(deepcopy(N.D['card']))
   elif mode=='record':x[N.KEY]['version']='future'
   else:x['version']='future'
   before=deepcopy(x)
   with self.assertRaises(ValueError,msg=mode):baseline_chemistry(x)
   self.assertEqual(x,before)
 def test_diagram_changes_are_bounded_and_old_renderers_restore_exactly(self):
  path='js/ui/teaching-diagrams.js';raw=(ROOT/path).read_bytes();old=baseline_ui_bytes(path,raw)
  self.assertEqual(hashlib.sha256(old).hexdigest(),N.B['ui_before_sha256'])
  with self.assertRaises(ValueError):baseline_ui_bytes(path,raw+b'\n// unexpected drift')
  self.assertIn('不可用本图统计总P/O原子',raw.decode());self.assertIn('data-terminal-phosphate',raw.decode())
 def test_generators_are_byte_reproducible_without_audio_or_runtime_changes(self):
  paths=['js/data/chemistry.js','js/data/math.js','js/data/biology.js','js/data/subjectConnections.js','js/data/scienceGuides.js','js/data/teachingGuides.js','docs/subjects/five-subject-build.json','docs/recovery/teaching-build.json']
  before={p:(ROOT/p).read_bytes() for p in paths}
  for script in ['tools/build_sciences.py','tools/build_teaching_guides.py']:subprocess.run([sys.executable,'-B',script],cwd=ROOT,check=True,capture_output=True)
  self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in paths})
if __name__=='__main__':unittest.main(verbosity=2)
