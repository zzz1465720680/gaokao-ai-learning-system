"""Focused original-source, trigonometric induction, graphs and identities reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_trig_graphs_identities import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathTrigGraphsIdentities(unittest.TestCase):
 def test_original_source_and_guide_structure(self):
  m=data('js/data/math.js');validate(m);self.assertEqual([len(m['cards']),len(m['questions'])],[162,810])
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  for kid,g in D['guides'].items():
   for i,e in enumerate(g['examples']):
    self.assertEqual(e['problem'],B['original_examples'][kid][i]['zh']);self.assertEqual(e['answer'],B['original_examples'][kid][i]['analysis'])
    self.assertEqual(len(e['steps']),8);self.assertTrue(all(len(st['body'])>30 for st in e['steps']))
   for c in g['concept_review']:self.assertIn(c['title']+'：'+c['body'],g['scope'])
   regions=[g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']]
   for row in regions:self.assertEqual(len(row),len(set(row)));self.assertTrue(set(row)<=set(m['questions']))
   self.assertEqual(set(g['review_question_ids']),set(q for row in regions for q in row))
   self.assertEqual(len(g['review_question_ids']),len(set(g['review_question_ids'])))
   for node in g['diagram']['nodes']:self.assertNotIn('\\\\',node['detail'],'diagram TeX must use single command backslashes')
   self.assertTrue(g['pitfalls']);self.assertTrue(g['recap']);self.assertTrue(g['diagram']['nodes']);self.assertNotIn('visual',g['diagram'])
 def test_first_missing_ids_and_ready_prerequisites(self):
  m=data('js/data/math.js');s=data('js/data/scienceGuides.js');before=set(s['guides'])-set(KIDS)
  self.assertEqual(len(before),159);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-TRIG-0004','MATH-TRIG-0005','MATH-TRIG-0006','MATH-TRIG-0007'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[163,326,2088]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[77,154,1149]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[67,134,733])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_trig_graphs_identities_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_induction_signs_names_and_special_values(self):
  for x in [-4.2,-math.pi,-0.7,0,0.5,math.pi/2,2.8,6.9]:
   self.assertAlmostEqual(math.sin(math.pi+x),-math.sin(x));self.assertAlmostEqual(math.cos(math.pi/2+x),-math.sin(x))
   self.assertAlmostEqual(math.sin(math.pi+x)+math.cos(math.pi/2+x),-2*math.sin(x))
   self.assertAlmostEqual(math.sin(2*math.pi-x),-math.sin(x));self.assertAlmostEqual(math.cos(math.pi/2-x),math.sin(x))
   self.assertAlmostEqual(math.cos(math.pi-x),-math.cos(x));self.assertAlmostEqual(math.sin(-x),-math.sin(x))
   if abs(math.cos(x))>1e-9:self.assertAlmostEqual(math.tan(math.pi+x),math.tan(x))
  self.assertAlmostEqual(math.cos(13*math.pi/6),math.sqrt(3)/2);self.assertAlmostEqual(math.sin(-5*math.pi/6),-0.5)
  self.assertAlmostEqual(math.sin(19*math.pi/6),-0.5)
 def test_sine_interval_monotonicity_extrema_and_period(self):
  points=[i*math.pi/200 for i in range(301)]
  values=[math.sin(x) for x in points]
  self.assertTrue(all(values[i]<values[i+1] for i in range(100)));self.assertTrue(all(values[i]>values[i+1] for i in range(100,300)))
  self.assertAlmostEqual(max(values),1);self.assertAlmostEqual(min(values),-1)
  self.assertEqual(values.index(max(values)),100);self.assertEqual(values.index(min(values)),300)
  for k in range(-3,4):
   self.assertAlmostEqual(math.sin(math.pi/2+2*k*math.pi),1);self.assertAlmostEqual(math.cos(math.pi+2*k*math.pi),-1)
   self.assertAlmostEqual(math.sin(0.37+2*k*math.pi),math.sin(0.37))
  self.assertNotAlmostEqual(math.sin(math.pi/2+math.pi),math.sin(math.pi/2))
 def test_cosine_comparison_and_internal_extremum(self):
  first,second=2*math.pi/5,3*math.pi/5;self.assertTrue(0<first<second<math.pi)
  self.assertGreater(math.cos(first),math.cos(second));self.assertAlmostEqual(math.cos(first),-math.cos(second))
  self.assertGreater(math.cos(first),0);self.assertLess(math.cos(second),0)
  xs=[math.pi/3+i*math.pi/300 for i in range(301)];ys=[math.cos(x) for x in xs]
  self.assertAlmostEqual(min(ys),-1);self.assertAlmostEqual(max(ys),0.5)
  self.assertAlmostEqual(math.cos(4*math.pi/3),-0.5)
 def test_tangent_double_angle_domain_period_and_minimality(self):
  for k in range(-5,6):
   excluded=math.pi/4+k*math.pi/2;self.assertAlmostEqual(math.cos(2*excluded),0)
   zero=k*math.pi/2;self.assertAlmostEqual(math.tan(2*zero),0)
  for x in [-0.32,0,0.3,1.0,2.2]:self.assertAlmostEqual(math.tan(2*(x+math.pi/2)),math.tan(2*x))
  for fraction in [F(1,8),F(1,4),F(3,8)]:
   t=float(fraction)*math.pi
   if abs(math.cos(2*t))>1e-9:self.assertNotAlmostEqual(math.tan(2*t),0)
   else:self.assertAlmostEqual(math.cos(2*t),0)
  # If T is a period, f(T)=f(0)=0 forces T=m*pi/2; m=1 is the least positive candidate.
  for m in range(1,8):self.assertGreaterEqual(m*math.pi/2,math.pi/2)
 def test_tangent_branch_inequality_and_excluded_endpoints(self):
  for i in range(-199,200):
   x=i*math.pi/400
   self.assertEqual(math.tan(x)>1+1e-12,x>math.pi/4+1e-12)
  self.assertAlmostEqual(math.tan(math.pi/4),1);self.assertAlmostEqual(math.cos(math.pi/2),0)
  self.assertGreater(math.tan(math.pi/4),math.tan(3*math.pi/4))
  for eps in [0.1,0.01,0.001]:self.assertGreater(math.tan(math.pi/2-eps),1/eps-1)
  self.assertAlmostEqual(-math.pi/2+math.pi/3,-math.pi/6);self.assertAlmostEqual(math.pi/2+math.pi/3,5*math.pi/6)
 def test_angle_sum_original_radical_and_acute_sign_choices(self):
  result=(math.sqrt(6)+math.sqrt(2))/4
  self.assertAlmostEqual(math.sin(math.radians(75)),result);self.assertAlmostEqual(math.cos(math.radians(15)),result)
  sa,ca,sb,cb=F(3,5),F(4,5),F(5,13),F(12,13)
  self.assertEqual(sa*sa+ca*ca,1);self.assertEqual(sb*sb+cb*cb,1)
  cosine=ca*cb-sa*sb;sine=sa*cb+ca*sb
  self.assertEqual(cosine,F(33,65));self.assertEqual(sine,F(56,65));self.assertEqual(cosine*cosine+sine*sine,1)
  self.assertEqual(ca*cb+sa*sb,F(63,65));self.assertNotEqual(cosine,F(63,65))
  self.assertTrue(0<math.asin(float(sa))+math.acos(float(cb))<math.pi/2)
  self.assertGreater(2*math.radians(60),math.pi/2)
 def test_sum_difference_formulas_and_tangent_denominators(self):
  for a,b in [(-0.4,0.2),(0.3,0.5),(1.2,-0.7),(2.1,1.1)]:
   self.assertAlmostEqual(math.sin(a+b),math.sin(a)*math.cos(b)+math.cos(a)*math.sin(b))
   self.assertAlmostEqual(math.cos(a-b),math.cos(a)*math.cos(b)+math.sin(a)*math.sin(b))
   ta,tb=math.tan(a),math.tan(b)
   self.assertAlmostEqual(math.tan(a+b),(ta+tb)/(1-ta*tb));self.assertAlmostEqual(math.tan(a-b),(ta-tb)/(1+ta*tb))
   self.assertAlmostEqual(math.cos(a+b),math.cos(a)*math.cos(b)*(1-ta*tb))
  self.assertEqual((F(1,2)+F(1,3))/(1-F(1,2)*F(1,3)),1)
  self.assertAlmostEqual(math.tan(math.radians(15)),2-math.sqrt(3))
  self.assertEqual(1-F(1)*F(1),0);self.assertAlmostEqual(math.cos(math.pi/4+math.pi/4),0)
  self.assertAlmostEqual(math.cos(math.pi/2),0);self.assertAlmostEqual(math.tan(math.pi/2+math.pi/4),-1)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-trig-graphs-identities-four-20261004/region-matrix.json').read_text())
  for kid,g in D['guides'].items():
   self.assertEqual([g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']],matrix[kid]['regions'])
   self.assertEqual([[e['question_id'],e['knowledge_id'],e['scope']] for e in g['cross_question_exposures']],matrix[kid]['cross'])
  def check(v):
   if isinstance(v,str):self.assertEqual(v.count('$')%2,0,v);self.assertFalse(any(ord(c)<32 and c not in '\n\t\r' for c in v))
   elif isinstance(v,list):
    for x in v:check(x)
   elif isinstance(v,dict):
    for x in v.values():check(x)
  check(D['guides'])
if __name__=='__main__':unittest.main(verbosity=2)
