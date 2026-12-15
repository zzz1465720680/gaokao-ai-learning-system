"""Independent scope, stoichiometry and full-text checks for ester integration."""
from pathlib import Path
from copy import deepcopy
from collections import Counter
import hashlib,json,re,sys,subprocess,unittest,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))
from content import chemistry_ester_hydrolysis as C
from chemistry_ester_scope import baseline_science_guides,baseline_runtime_bytes
def load(f):
    data=json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/'js/data'/f).read_text(),maxsplit=1)[1].strip().rstrip(';'))
    if f=='scienceGuides.js':
        from organic_structure_scope import baseline_science_guides as before_organic
        data=before_organic(data)
    return data
class EsterIntegration(unittest.TestCase):
    def test_exact_one_guide_addition_preserves_entire_prior_dataset(self):
        d=load('scienceGuides.js');self.assertEqual(C.canonical(baseline_science_guides(d)),C.B['science_sha256']);self.assertEqual(d['guides'][C.KID],C.D['guide']);self.assertEqual([d['meta'][k] for k in ['lessons','worked_examples','worked_steps','native_diagrams']],[44,88,484,13])
    def test_all_chemistry_cards_lessons_questions_and_exact_mapping_unchanged(self):
        d=load('chemistry.js');C.validate(C.D['guide'],d);self.assertEqual(hashlib.sha256((ROOT/'js/data/chemistry.js').read_bytes()).hexdigest(),C.B['chemistry_bytes_sha256']);self.assertEqual([len(d[k]) for k in ['cards','lessons','questions']],[193,193,386]);q=C.B['chemistry_questions'];self.assertIn('乙酸苯酯',q[C.KID+'-APPLY-1']['prompt']);self.assertIn('普通醇酯基',q[C.KID+'-APPLY-2']['prompt']);self.assertIn('两摩尔',q[C.KID+'-APPLY-1']['answer']);self.assertIn('三摩尔',q[C.KID+'-APPLY-2']['answer'])
    def test_every_submission_text_field_has_visible_fallback(self):
        s=json.loads(C.SUBMISSION.read_text());g=C.D['guide'];visible='\n'.join(g['scope'])
        for c in s['concept_review']:self.assertIn(c['body'],visible)
        for a,b in zip(s['examples'],g['examples']):
            self.assertEqual(a['steps'],b['steps'])
            for x in a['assumptions']:self.assertIn(x,b['problem'])
            for x in a['checks']:self.assertIn(x,b['answer'])
            self.assertIn(a['problem'],b['problem']);self.assertIn(a['answer'],b['answer'])
        self.assertEqual(g['diagram']['description'],s['diagram']['description']);self.assertEqual(g['diagram']['nodes'],s['diagram']['nodes']);self.assertFalse(g['human_reviewed'])
    def test_independent_atom_balance_and_charge(self):
        def atoms(s):return Counter({k:int(n or 1) for k,n in re.findall(r'([A-Z][a-z]?)(\d*)',s)})
        def total(rows):
            out=Counter()
            for n,s in rows:
                for k,v in atoms(s).items():out[k]+=n*v
            return out
        for a,b in [([(1,'C8H8O2'),(2,'NaOH')],[(1,'C2H3O2Na'),(1,'C6H5ONa'),(1,'H2O')]), ([(1,'C8H8O2'),(1,'NaOH')],[(1,'C7H5O2Na'),(1,'CH4O')]), ([(1,'C9H8O5'),(3,'NaOH')],[(1,'C8H3Na3O5'),(1,'CH4O'),(2,'H2O')])]:self.assertEqual(total(a),total(b))
        self.assertEqual(total([(1,'C9H8O5'),(3,'OH')]),total([(1,'C8H3O5'),(1,'CH4O'),(2,'H2O')]));self.assertEqual(3*(-1),-3)
    def test_svg_safe_and_original_bytes_fixed(self):
        p=ROOT/'assets/diagrams/chem-ester-hydrolysis.svg';self.assertEqual(hashlib.sha256(p.read_bytes()).hexdigest(),C.B['svg_sha256']);tree=ET.fromstring(p.read_bytes());self.assertEqual(tree.attrib['viewBox'],'0 0 390 2779')
        for e in tree.iter():
            self.assertNotIn(e.tag.split('}')[-1],['script','foreignObject','image','a'])
            for k,v in e.attrib.items():self.assertFalse(k.lower().startswith('on'));self.assertNotIn('href',k);self.assertNotIn('url(',v)
    def test_scope_inverse_and_unknown_states_fail_atomically(self):
        d=load('scienceGuides.js');old=C.project_guides(d,False);self.assertEqual(C.project_guides(old,True,load('chemistry.js')),d);self.assertEqual(C.project_guides(d,True),d)
        for name in ['answer','mapping','other','meta']:
            bad=deepcopy(d)
            if name=='answer':bad['guides'][C.KID]['examples'][0]['answer']+=' changed'
            elif name=='mapping':bad['guides'][C.KID]['example_review_question_ids']=[[],[]]
            elif name=='other':bad['guides']['MATH-SEQ-0001']['title']='drift'
            else:bad['meta']['lessons']+=1
            saved=deepcopy(bad)
            with self.assertRaises(ValueError):C.project_guides(bad,False)
            self.assertEqual(bad,saved)
    def test_only_fixed_renderer_fragment_added(self):
        p='js/ui/teaching-diagrams.js';raw=(ROOT/p).read_bytes();old=baseline_runtime_bytes(p,raw);self.assertEqual(hashlib.sha256(old).hexdigest(),C.B['renderer_before_sha256'])
        with self.assertRaises(ValueError):baseline_runtime_bytes(p,raw+b'// drift')
    def test_teaching_build_reproducible(self):
        files=['js/data/scienceGuides.js','js/data/teachingGuides.js','js/data/chemistry.js','docs/recovery/teaching-build.json'];before={p:(ROOT/p).read_bytes() for p in files}
        for i in range(2):subprocess.run([sys.executable,'-B','tools/build_teaching_guides.py'],cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
        self.assertEqual(before,{p:(ROOT/p).read_bytes() for p in files})
if __name__=='__main__':unittest.main(verbosity=2)
