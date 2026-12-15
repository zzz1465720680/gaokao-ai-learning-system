"""Focused preservation, source, arithmetic and region checks for the next four math guides."""
import hashlib,json,re,sys,unittest
from pathlib import Path
from fractions import Fraction as F
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_powers_roots_complex import B,D,KIDS,canonical,validate

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])
class MathPowersRootsComplex(unittest.TestCase):
 def test_original_corpus_code_and_prior_guides_preserved(self):
  for p,digest in B['protected_files'].items():
   with self.subTest(path=p):self.assertEqual(hashlib.sha256((ROOT/p).read_bytes()).hexdigest(),digest)
  m=data('js/data/math.js');self.assertEqual((len(m['cards']),len(m['questions'])),(162,810));validate(m)
  s=data('js/data/scienceGuides.js');prior={k:g for k,g in s['guides'].items() if k not in KIDS}
  self.assertEqual(len(prior),101);self.assertEqual(canonical(prior),B['prior_guides_sha256'])
 def test_only_narrow_runtime_and_build_changes(self):
  for p,edits in B['shared_edits'].items():
   text=(ROOT/p).read_text()
   for before,after in reversed(edits):self.assertEqual(text.count(after),1);text=text.replace(after,before)
   self.assertEqual(hashlib.sha256(text.encode()).hexdigest(),B['subjects_before_sha256'])
  text=(ROOT/'tools/build_teaching_guides.py').read_text();self.assertEqual(text.count(B['build_addition']),1)
  self.assertEqual(hashlib.sha256(text.replace(B['build_addition'],'').encode()).hexdigest(),B['build_before_sha256'])
 def test_first_missing_ids_and_covered_prerequisites(self):
  m=data('js/data/math.js');s=data('js/data/scienceGuides.js');before=set(s['guides'])-set(KIDS)
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_original_examples_and_substantial_static_guides(self):
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  for kid,g in D['guides'].items():
   for i,e in enumerate(g['examples']):
    self.assertEqual(e['problem'],B['original_examples'][kid][i]['zh']);self.assertEqual(e['answer'],B['original_examples'][kid][i]['analysis'])
    self.assertEqual(len(e['steps']),8);self.assertTrue(all(len(st['body'])>30 for st in e['steps']))
   self.assertTrue(g['pitfalls']);self.assertTrue(g['recap']);self.assertTrue(g['diagram']['nodes']);self.assertNotIn('visual',g['diagram'])
   for c in g['concept_review']:self.assertIn(c['title']+'：'+c['body'],g['scope'])
 def test_counts_and_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values())
  self.assertEqual(counts([s['guides'][k] for k in KIDS]),(4,8,64));self.assertEqual(counts(gs),(105,210,1201))
  self.assertEqual(counts([g for g in gs if g['subject']=='math']),(29,58,381));self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),(57,114,614))
  self.assertEqual(tuple(s['meta'][k] for k in ['lessons','worked_examples','worked_steps']),counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),(141,331,1582))
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_exponent_radical_and_real_domain_identities(self):
  values=sorted({F(n,d) for d in [1,2,3,5] for n in range(-30,31)})
  for x in values:
   self.assertEqual(abs(x-2),x-2 if x>=2 else 2-x);self.assertEqual(abs(x-2)**2,(x-2)**2)
   self.assertGreaterEqual(abs(x),0);self.assertEqual(abs(x*x),x*x)
   if x<0:self.assertEqual(abs(x)/x,-1)
  # a=t^2, t>0 gives exact rational witnesses for half powers.
  for t in [F(n,d) for n in range(1,20) for d in [1,2,3]]:
   a=t*t;self.assertEqual((t**3/t)/(1/a),a*a)
  self.assertEqual(abs(F(-4)),4);self.assertEqual(abs(F(-4))**2,16);self.assertNotEqual(abs(F(-4)),-4) # unique nonnegative root
 def test_log_domain_and_converted_equations(self):
  for x in [F(n,d) for n in range(-30,31) for d in [1,2,3]]:
   self.assertEqual(x-1>0 and x+1>0,x>1)
   self.assertEqual(x*x-1==8,abs(x)==3)
   self.assertEqual((x-1>0 and x+1>0 and x*x-1==8),x==3)
  self.assertEqual(F(2)**3,8);self.assertEqual(F(4)**3,8**2);self.assertEqual(9,3**2);self.assertEqual(F(3,2)+F(1,2),2)
  self.assertGreater((-2)**2,0);self.assertLess(-2,0)
 def test_root_location_necessity_sufficiency_and_endpoints(self):
  vals=sorted({F(n,d) for d in [1,2,3,5] for n in range(-25,26)})
  for m in vals:
   self.assertEqual(4-4*m>0 and m>0,0<m<1)
   self.assertEqual(4-4*m>=0 and m>=0,0<=m<=1)
   self.assertEqual(m-2<0,m<2)
   if m<2:self.assertGreater(9-4*m,1)
  # Parametrize exact roots by t=sqrt(1-m), rather than rounded root tests.
  for t in [F(n,d) for n in range(0,30) for d in [1,2,3,5]]:
   m=1-t*t;r1,r2=1-t,1+t
   self.assertEqual(0<r1<r2<2,0<m<1)
   self.assertEqual(0<=r1<=r2<=2,0<=m<=1)
   self.assertEqual(r1*r1-2*r1+m,0);self.assertEqual(r2*r2-2*r2+m,0)
  for x in vals:
   self.assertEqual(x*x-3*x+2,(x-1)*(x-2))
   self.assertEqual(x*x-2*x+F(3,4),(x-F(1,2))*(x-F(3,2)))
  self.assertEqual((0-3)*(0-4),12);self.assertEqual((2-3)*(2-4),2)
 def test_complex_arithmetic_and_pure_imaginary_constraints(self):
  def mul(z,w):a,b=z;c,d=w;return a*c-b*d,a*d+b*c
  self.assertEqual(mul((1,-1),(1,1)),(2,0));self.assertEqual(mul((1,2),(1,1)),(-1,3))
  self.assertEqual(mul((F(-1,2),F(3,2)),(1,-1)),(1,2))
  for a in [F(n,d) for n in range(-20,21) for d in [1,2,3]]:
   self.assertEqual(a*a-1,(a-1)*(a+1));self.assertFalse(a-1==0 and a*a-1!=0)
  self.assertEqual((1-1,1**2-1),(0,0));self.assertEqual((-1-1,(-1)**2-1),(-2,0))
 def test_reviewed_region_and_cross_scopes(self):
  expected=json.loads((ROOT/'docs/reviews/math-powers-roots-complex-four-20261004/region-matrix.json').read_text())
  for kid,g in D['guides'].items():
   rows=[g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']]
   self.assertEqual(rows,expected[kid]['regions'])
   self.assertEqual([[e['question_id'],e['knowledge_id'],e['scope']] for e in g['cross_question_exposures']],expected[kid]['cross'])
if __name__=='__main__':unittest.main(verbosity=2)
