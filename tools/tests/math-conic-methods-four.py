"""Focused original-source, eccentricity ranges, conic areas, reversible loci and conic invariants reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_conic_methods import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathConicMethods(unittest.TestCase):
 def test_original_source_and_guide_structure(self):
  m=data('js/data/math.js');validate(m);self.assertEqual([len(m['cards']),len(m['questions'])],[162,810])
  s=data('js/data/scienceGuides.js');self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
  for kid,g in D['guides'].items():
   self.assertEqual(len(g['concept_review']),8);self.assertEqual(len(g['diagram']['nodes']),8);self.assertFalse(g['human_reviewed'])
   self.assertTrue(all(len(section['body'])>45 for section in g['concept_review']))
   self.assertTrue(all(len(node['detail'])>30 for node in g['diagram']['nodes']))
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
  self.assertEqual(len(before),224);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],['MATH-AG-0017','MATH-AG-0018','MATH-AG-0019','MATH-AG-0020']);self.assertIn('MATH-AG-0014',before)
  self.assertEqual(list(KIDS),['MATH-AG-0017','MATH-AG-0018','MATH-AG-0019','MATH-AG-0020'])
  self.assertTrue(all(f'MATH-SEQ-{n:04}' in before for n in range(1,13)));self.assertTrue(all(f'MATH-DER-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-TRIG-{n:04}' in before for n in range(1,15)))
  self.assertTrue(all(f'MATH-VEC-{n:04}' in before for n in range(1,9)));self.assertIn('MATH-GEO-0001',before);self.assertTrue(all(f'MATH-GEO-{n:04}' in before for n in range(1,19)));self.assertNotIn('MATH-AG-0017',before)
  self.assertTrue(all(f'MATH-AG-{n:04}' in before for n in range(1,17)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-COUNT-0001')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[228,456,3065]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[129,258,1981]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_conic_methods_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_eccentricity_equilateral_and_right_angle_converse(self):
  for a in [1,2,5]:
   c=a/2;b=math.sqrt(a*a-c*c)
   self.assertAlmostEqual(math.hypot(c,b),2*c)
   self.assertAlmostEqual(math.hypot(c,-b),2*c)
   self.assertGreater(b,0)
   c=a/math.sqrt(2);b=math.sqrt(a*a-c*c)
   self.assertAlmostEqual(c*c-b*b,0) # dot product of the two focal rays at a minor vertex
   self.assertAlmostEqual(math.hypot(c,b),a)
  self.assertEqual(F(4,5)**2+F(3,5)**2,1)
 def test_ratio_existence_sufficiency_and_attainable_boundary(self):
  for a in [1,3,5]:
   for e in [0.1,0.49,0.5,0.6,0.8,0.99]:
    c=e*a;b=math.sqrt(a*a-c*c);x=a/(2*e)
    feasible=x<=a
    self.assertEqual(feasible,e>=0.5)
    self.assertEqual(a-c<=a/2,e>=0.5)
    if feasible:
     y=b*math.sqrt(max(0,1-x*x/(a*a)))
     self.assertAlmostEqual(math.hypot(x+c,y),3*math.hypot(x-c,y))
     self.assertEqual(y>0,e>0.5)
     if e==0.5:self.assertAlmostEqual(x,a);self.assertAlmostEqual(y,0)
  # e=1 forces b=0, so the limiting object is not a true ellipse.
  self.assertEqual(1-1**2,0)
 def test_focal_angle_relation_and_half_axis_ranges(self):
  for theta in [0.1,math.pi/3,math.pi/2,2.5,3]:
   a=3;e=math.sin(theta/2);c=e*a;b=a*math.sqrt(1-e*e)
   self.assertTrue(0<e<1);self.assertTrue(0<b<a)
   self.assertAlmostEqual((b*b-c*c)/(a*a),math.cos(theta))
   self.assertAlmostEqual(math.hypot(c,b),a)
  for e in [0.1,0.3,0.5,0.7,0.99]:
   self.assertAlmostEqual(math.sqrt(1-e*e)**2+e*e,1)
  self.assertAlmostEqual(math.sqrt(1+math.sqrt(3)**2),2)
 def test_area_chord_discriminant_distance_and_vertical_lines(self):
  for t in [-1.2,-1,-0.5,0,0.5,1,1.2]:
   delta=16*(1-t*t)
   count=2 if delta>0 else 1 if delta==0 else 0
   self.assertEqual(count,2 if abs(t)<1 else 1 if abs(t)==1 else 0)
   if abs(t)<1:
    x=2*math.sqrt(1-t*t);area=2*abs(t)*math.sqrt(1-t*t)
    self.assertAlmostEqual(0.5*abs((-x)*t-t*x),area)
    self.assertEqual(area>0,t!=0)
  self.assertAlmostEqual(2*0.5*math.sqrt(0.75),math.sqrt(3)/2)
  for k,b in [(1,0.5),(-2,-0.4),(0,0.25)]:
   A=1+4*k*k;B=8*k*b;C=4*b*b-4;delta=B*B-4*A*C
   self.assertGreater(delta,0);D=math.sqrt(delta)/A
   self.assertAlmostEqual(0.5*math.sqrt(1+k*k)*D*abs(b)/math.sqrt(1+k*k),abs(b)*D/2)
  for h in [-1.5,-1,0,1,1.5]:
   y=math.sqrt(1-h*h/4)
   self.assertAlmostEqual(0.5*(2*y)*abs(h),abs(h)*y)
 def test_area_maximum_is_attained_only_in_legal_domain(self):
  for t in [-0.99,-0.75,-1/math.sqrt(2),-0.4,0,0.2,1/math.sqrt(2),0.9,0.99]:
   u=t*t;S=2*abs(t)*math.sqrt(1-u)
   self.assertAlmostEqual(S*S,1-(2*u-1)**2)
   self.assertLessEqual(S,1+1e-12)
   if math.isclose(u,0.5):self.assertAlmostEqual(S,1);self.assertTrue(0<abs(t)<1)
  for t in [-1,0,1]:self.assertEqual(2*abs(t)*math.sqrt(1-t*t),0)
  self.assertAlmostEqual(abs(1/math.sqrt(2))*math.sqrt(0.5),0.5)
  for area in [0.01,0.1,0.3,0.7,0.99,1]:
   u=(1-math.sqrt(1-area*area))/2;t=math.sqrt(u)
   self.assertTrue(0<t<1);self.assertAlmostEqual(2*t*math.sqrt(1-t*t),area)
  for a,b in [(1,1),(2,1),(3,2)]:
   t=b/math.sqrt(2)
   self.assertAlmostEqual(a*t*math.sqrt(1-t*t/(b*b)),a*b/2)

 def test_midpoint_mapping_is_reversible_and_retains_removed_points(self):
  for theta in [0,0.3,math.pi/2,math.pi,5]:
   px,py=math.cos(theta),math.sin(theta);x,y=(px+2)/2,py/2
   self.assertAlmostEqual((x-1)**2+y*y,0.25)
   self.assertAlmostEqual(2*x-2,px);self.assertAlmostEqual(2*y,py)
  for phi in [0,0.7,math.pi,4.5]:
   x,y=1+0.5*math.cos(phi),0.5*math.sin(phi)
   self.assertAlmostEqual((2*x-2)**2+(2*y)**2,1)
  self.assertEqual(((1+2)/2,0),(1.5,0))
  self.assertEqual(((1+2),0),(3,0))
  for px in [0,0.2,1,2]:
   x,y=px/2,1;self.assertTrue(0<=x<=1);self.assertEqual(2*x,px)
 def test_locus_squaring_preserves_sign_and_selects_right_branch(self):
  for t in [0,0.5,1,2]:
   for sign in [-1,1]:
    x=-1/3+sign*(2/3)*math.cosh(t);y=(2/math.sqrt(3))*math.sinh(t)
    self.assertAlmostEqual(3*x*x+2*x-y*y-1,0)
    self.assertAlmostEqual(math.hypot(x-1,y),2*abs(x))
    self.assertEqual(x>0,sign>0)
    self.assertEqual(math.isclose(math.hypot(x-1,y),2*x),sign>0)
  self.assertAlmostEqual(3*(1/3)**2+2*(1/3)-1,0)
  self.assertEqual(3*(-1)**2+2*(-1)-1,0)
  self.assertNotEqual(math.hypot(-1-1,0),2*(-1))
  # Target diagnostic keeps the analogous x>=0 restriction and excludes its left branch.
  for x in [0.5,1,2]:
   y=math.sqrt(8*x*x+4*x-4);self.assertAlmostEqual(math.hypot(x-2,y),3*x)
  self.assertEqual(8*(-1)**2+4*(-1)-4,0);self.assertNotEqual(abs(-1-2),3*(-1))
 def test_ellipse_invariant_all_legal_parameters_and_excluded_endpoints(self):
  for a,b in [(2,1),(3,2),(5,4)]:
   for t in [0.1,0.7,math.pi/2,2.5,4,5.7]:
    x,y=a*math.cos(t),b*math.sin(t)
    product=(y/(x-a))*(-y/(-x-a))
    self.assertAlmostEqual(product,-b*b/(a*a))
    self.assertAlmostEqual(y*y/(x*x-a*a),-b*b/(a*a))
   for x in [-a,a]:
    self.assertEqual(b*b*(1-x*x/(a*a)),0)
    self.assertEqual(x*x-a*a,0)
  self.assertEqual(F(-1,4),-F(1,2)**2);self.assertEqual(-F(2,3)**2,F(-4,9))
 def test_focal_chord_invariant_discriminant_and_axis_exception(self):
  for p in [0.5,1,2,4]:
   for m in [-5,-1,0,0.5,3]:
    delta=4*p*p*(m*m+1);root=math.sqrt(delta)
    y1,y2=p*m-root/2,p*m+root/2
    self.assertGreater(delta,0);self.assertLess(y1,0);self.assertGreater(y2,0)
    self.assertAlmostEqual(y1*y2,-p*p)
    for y in [y1,y2]:self.assertAlmostEqual(y*y,2*p*(m*y+p/2))
    if m==0:self.assertAlmostEqual(y1,-p);self.assertAlmostEqual(y2,p)
  # y=0 gives 0=4x: one finite point, so it is excluded from a two-point focal chord.
  self.assertEqual(4*0,0)
  self.assertEqual((-2)*2,-4)
 def test_fixed_points_coefficient_separation_and_all_parameter_check(self):
  for k in [-100,-1,0,1,3.5,50]:
   self.assertEqual((k+1)*(-2)+(2*k-1)*1+3,0)
   self.assertEqual(k*((-2)+2)-3,-3)
   self.assertEqual(k*(1-1)+2,2)
   self.assertFalse(k+1==0 and 2*k-1==0)
  # A factor cancellation does not define the original ratio at its zero.
  for t in [-3,-1,0,2,4]:
   if t!=1:self.assertEqual(2*(t-1)/(t-1),2)
  with self.assertRaises(ZeroDivisionError):2*(1-1)/(1-1)
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-conic-methods-four-20261004/region-matrix.json').read_text())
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
