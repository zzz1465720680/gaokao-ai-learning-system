"""Focused original-source, sequence and trigonometric foundations reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_sequence_trig_foundations import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathSequenceTrigFoundations(unittest.TestCase):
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
  self.assertEqual(len(before),155);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-SEQ-0012','MATH-TRIG-0001','MATH-TRIG-0002','MATH-TRIG-0003'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,12)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[159,318,2024]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[73,146,1085]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[67,134,733])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_sequence_trig_foundations_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_discrete_ratios_equal_maxima_and_integer_indices(self):
  values=[F(n,2**n) for n in range(1,31)]
  self.assertEqual([i+1 for i,v in enumerate(values) if v==max(values)],[1,2]);self.assertEqual(max(values),F(1,2))
  for n in range(1,30):
   self.assertEqual(values[n]/values[n-1],F(n+1,2*n))
   self.assertEqual(values[n]-values[n-1],F(1-n,2**(n+1)))
   if n>1:self.assertLess(values[n],values[n-1])
   self.assertLess(-2**(n+1),-2**n);self.assertGreater(F(-2**(n+1),-2**n),1)
  for vertex in [F(7,2),F(21,5),F(4)]:
   points={n:-(F(n)-vertex)**2 for n in range(1,11)};candidates={math.floor(vertex),math.ceil(vertex)}
   self.assertTrue({n for n,v in points.items() if v==max(points.values())}<=candidates)
 def test_sequence_bound_nonattainment_and_partial_sum_identity(self):
  for n in range(1,50):
   current,nxt=F(n,n+1),F(n+1,n+2)
   self.assertEqual(nxt-current,F(1,(n+1)*(n+2)));self.assertLess(current,nxt);self.assertLess(current,1)
   self.assertEqual(1-current,F(1,n+1));self.assertGreater(F(1,n),F(1,n+1))
   partial=sum(F(k,2**k) for k in range(1,n+1));later=partial+F(n+1,2**(n+1))
   self.assertEqual(later-partial,F(n+1,2**(n+1)));self.assertGreater(later,partial)
  self.assertEqual(F(1,2),F(2,4));self.assertGreater(F(1,2)+F(2,4),F(1,2))
 def test_radian_degree_conversion_and_sector_example(self):
  self.assertEqual(F(120,180),F(2,3));theta=2*math.pi/3;r=6
  self.assertAlmostEqual(r*theta,4*math.pi);self.assertAlmostEqual(r*r*theta/2,12*math.pi)
  self.assertAlmostEqual(theta/(2*math.pi),F(1,3));self.assertAlmostEqual((math.pi*r*r)/3,12*math.pi)
  for degrees in [-450,-210,0,60,120,360,450]:
   angle=degrees*math.pi/180;self.assertAlmostEqual(angle*180/math.pi,degrees)
   self.assertGreaterEqual(3*abs(angle),0)
  self.assertAlmostEqual(-7*math.pi/6+2*math.pi,5*math.pi/6)
 def test_sector_perimeter_radius_range_and_excluded_endpoints(self):
  low=6/(1+math.pi);high=6
  for r in [low+0.01,2,3,5,high-0.01]:
   arc=12-2*r;theta=arc/r;self.assertGreater(theta,0);self.assertLess(theta,2*math.pi)
   self.assertAlmostEqual(arc+2*r,12);self.assertAlmostEqual(r*arc/2,6*r-r*r)
  self.assertAlmostEqual((12-2*low)/low,2*math.pi);self.assertEqual((12-2*high)/high,0)
  for r in [low/2,7]:self.assertFalse(0<(12-2*r)/r<2*math.pi)
 def test_unit_circle_normalization_quadrants_axes_and_coterminality(self):
  x,y=-3,4;r=math.hypot(x,y);self.assertEqual(r,5);self.assertEqual((F(y,5),F(x,5),F(y,x)),(F(4,5),F(-3,5),F(-4,3)))
  self.assertEqual(F(x*x,25)+F(y*y,25),1)
  for scale in [F(1,2),F(2),F(5)]:self.assertEqual((scale*x)/(5*scale),F(-3,5));self.assertEqual((scale*y)/(5*scale),F(4,5))
  alpha=-7*math.pi/6;beta=alpha+2*math.pi;self.assertTrue(math.pi/2<beta<math.pi)
  self.assertAlmostEqual(math.sin(alpha),F(1,2));self.assertAlmostEqual(math.sin(alpha),math.sin(beta))
  for x,y in [(0,1),(0,-2)]:self.assertEqual(x,0);self.assertNotEqual(math.hypot(x,y),0)
  self.assertEqual(F(-2,-3)>0,True);self.assertAlmostEqual(math.sin(math.pi),0);self.assertAlmostEqual(math.cos(math.pi),-1)
 def test_same_angle_square_root_sign_and_quotient_denominators(self):
  sine=F(5,13);cosine=F(-12,13);self.assertEqual(sine*sine+cosine*cosine,1);self.assertLess(cosine,0);self.assertEqual(sine/cosine,F(-5,12))
  self.assertAlmostEqual(math.sqrt(1-float(sine*sine)),abs(float(cosine)))
  for sign in [-1,1]:
   c=sign/math.sqrt(5);s=2*c;self.assertAlmostEqual(s*s+c*c,1);self.assertNotEqual(c,0);self.assertNotEqual(s-c,0)
   self.assertAlmostEqual((s+c)/(s-c),3);self.assertAlmostEqual(s/c,2)
  self.assertEqual(F(2+1,2-1),3)
  with self.assertRaises(ZeroDivisionError):F(1+1,1-1)
  self.assertEqual(1-F(1)**2,0)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-sequence-trig-foundations-four-20261004/region-matrix.json').read_text())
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
