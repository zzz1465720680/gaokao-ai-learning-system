"""Focused original-source, percentiles, correlation, least squares, and transformed regression reasoning, additive build and region checks."""
from copy import deepcopy
from fractions import Fraction as F
import json,math,re,sys,unittest
from itertools import permutations,combinations,product
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_statistics_regression import B,D,KIDS,validate,extend_guides

def data(p):return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/p).read_text(),1)[1].strip().rstrip(';'))
def percentile(x,p):
 if not x or not 0<p<1:raise ValueError('finite nonempty sample and internal proportion required')
 x=sorted(map(F,x));h=len(x)*p
 if h.denominator==1:return (x[int(h)-1]+x[int(h)])/2
 return x[math.ceil(h)-1]
def moments(points):
 xs,ys=zip(*points);xm=sum(map(F,xs))/len(xs);ym=sum(map(F,ys))/len(ys)
 xx=sum((F(x)-xm)**2 for x in xs);yy=sum((F(y)-ym)**2 for y in ys);xy=sum((F(x)-xm)*(F(y)-ym) for x,y in points)
 return xm,ym,xx,yy,xy
def ols(points):
 xm,ym,xx,yy,xy=moments(points)
 if not xx:raise ValueError('slope requires nonconstant x')
 b=xy/xx;a=ym-b*xm;e=[F(y)-a-b*x for x,y in points]
 return a,b,e
def counts(gs):return [len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])]
class MathStatisticsRegression(unittest.TestCase):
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
  self.assertEqual(len(before),252);self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
  self.assertEqual(list(KIDS),['MATH-STAT-0006','MATH-STAT-0007','MATH-STAT-0008','MATH-STAT-0009'])
  self.assertTrue(all(f'MATH-PROB-{n:04}' in before for n in range(1,15)))
  self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][4],'MATH-STAT-0010')
  for i,kid in enumerate(KIDS):self.assertTrue(set(next(c for c in m['cards'] if c['id']==kid)['prereq'])<=before|set(KIDS[:i]))
 def test_counts_and_generated_metadata(self):
  s=data('js/data/scienceGuides.js');gs=list(s['guides'].values());self.assertEqual(counts([s['guides'][k] for k in KIDS]),[4,8,64])
  self.assertEqual(counts(gs),[256,512,3513]);self.assertEqual(counts([g for g in gs if g['subject']=='math']),[157,314,2429]);self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),[80,160,878])
  self.assertEqual([s['meta'][k] for k in ['lessons','worked_examples','worked_steps']],counts(gs))
  e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),[141,331,1582])
  b=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text());self.assertEqual(b['science'],s['meta']);self.assertEqual(b['english'],e['meta'])
 def test_adapter_preserves_input_objects_and_old_guides(self):
  s=data('js/data/scienceGuides.js');prior=deepcopy(s)
  for kid in KIDS:del prior['guides'][kid]
  prior['version']=B['science_version'];prior['meta']=deepcopy(B['science_meta']);del prior['math_statistics_regression_extension'];prior['sources'].pop();before=deepcopy(prior)
  out=extend_guides(prior,data('js/data/math.js'));self.assertEqual(out,s);self.assertEqual(prior,before)
  self.assertEqual({k:v for k,v in out['guides'].items() if k not in KIDS},before['guides'])
  out['guides'][KIDS[0]]['scope'].append('test-only');self.assertNotIn('test-only',D['guides'][KIDS[0]]['scope'])
  with self.assertRaises(ValueError):extend_guides(s,data('js/data/math.js'))
 def test_percentile_original_quartiles_and_integer_branch(self):
  x=list(range(1,9));q=[percentile(x,p) for p in [F(1,4),F(1,2),F(3,4)]]
  self.assertEqual(q,[F(5,2),F(9,2),F(13,2)]);self.assertEqual(q[2]-q[0],4)
  self.assertEqual(percentile([10,20,30,40,50],F(3,5)),35);self.assertEqual(percentile([10,20,30,40,50],F(1,4)),20)
 def test_percentile_sorting_repeats_and_allowed_positions(self):
  x=[5,1,5,2,5,7];self.assertEqual(percentile(x,F(1,2)),5)
  for n in range(1,12):
   for k in range(1,100):
    p=F(k,100);h=n*p;self.assertTrue(0<h<n);q=percentile(list(range(n)),p);self.assertTrue(0<=q<=n-1)
    if h.denominator==1:self.assertTrue(1<=h<=n-1)
  for p in [F(0),F(1),F(-1,2),F(3,2)]:
   with self.assertRaises(ValueError):percentile([1,2],p)
  with self.assertRaises(ValueError):percentile([],F(1,2))
 def test_percentile_convention_is_not_unique(self):
  x=[10,20,30,40,50];self.assertEqual(percentile(x,F(1,4)),20)
  # Median of lower half with the center excluded is a different convention.
  self.assertEqual(F(x[0]+x[1],2),15);self.assertNotEqual(15,percentile(x,F(1,4)))
  self.assertEqual(percentile([2,3,8,9],F(1,2)),F(11,2))
 def test_percentile_affine_symmetry_and_box_fences(self):
  x=[1,2,2,4,6,7,10,50]
  for p,a,b in product([F(1,4),F(1,2),F(3,4)],[-2,0,3],[-4,0,7]):
   expected=a*percentile(x,p if a>=0 else 1-p)+b
   self.assertEqual(percentile([a*t+b for t in x],p),expected)
  q1=percentile(x,F(1,4));q3=percentile(x,F(3,4));iqr=q3-q1;lo=q1-F(3,2)*iqr;hi=q3+F(3,2)*iqr
  self.assertEqual((q1,q3,iqr),(2,F(17,2),F(13,2)));self.assertGreater(50,hi)
  admitted=[t for t in x if lo<=t<=hi];self.assertEqual((min(admitted),max(admitted)),(1,10));self.assertNotEqual(max(admitted),hi)
 def test_correlation_original_linear_and_nonlinear_examples(self):
  xm,ym,xx,yy,xy=moments([(1,2),(2,4),(3,6)])
  self.assertEqual((xx,yy,xy),(2,8,4));self.assertEqual(xy/math.sqrt(xx*yy),1)
  xm,ym,xx,yy,xy=moments([(-1,1),(0,0),(1,1)])
  self.assertEqual((xm,ym,xx,yy,xy),(0,F(2,3),2,F(2,3),0));self.assertGreater(xx*yy,0)
  self.assertTrue(all(y==x*x for x,y in [(-1,1),(0,0),(1,1)]))
  pairs=[(-1,1),(0,0),(1,1)];py0=F(sum(y==0 for x,y in pairs),len(pairs));pcond=F(sum(x==0 and y==0 for x,y in pairs),sum(x==0 for x,y in pairs))
  self.assertEqual((py0,pcond),(F(1,3),1));self.assertNotEqual(py0,pcond)
 def test_correlation_degenerate_bound_and_equality(self):
  for pts in [[(1,2),(1,3)],[(1,2),(3,2)]]:self.assertEqual(moments(pts)[2]*moments(pts)[3],0)
  for ys in product([-2,0,1],repeat=3):
   xx,yy,xy=moments(list(zip([-1,0,2],ys)))[2:];self.assertLessEqual(xy*xy,xx*yy)
  for slope in [-3,2]:
   xx,yy,xy=moments([(x,slope*x+7) for x in [-3,1,2,6]])[2:];self.assertEqual(xy*xy,xx*yy);self.assertEqual(xy>0,slope>0)
 def test_correlation_units_translation_and_negative_scale(self):
  pts=[(1,2),(2,1),(4,7)];xx,yy,xy=moments(pts)[2:];r=float(xy)/math.sqrt(xx*yy)
  for ax,ay,bx,by in product([-3,2],[-2,4],[-5,7],[-1,9]):
   u,v,w=moments([(ax*x+bx,ay*y+by) for x,y in pts])[2:]
   self.assertAlmostEqual(float(w)/math.sqrt(u*v),(1 if ax*ay>0 else -1)*r)
  # With just two nonconstant pairs, |r| is automatically one.
  xx,yy,xy=moments([(1,7),(8,2)])[2:];self.assertEqual(xy*xy,xx*yy)
 def test_ols_original_coefficients_and_residual_sign(self):
  pts=[(1,1),(2,2),(3,2)];a,b,e=ols(pts)
  self.assertEqual((a,b),(F(2,3),F(1,2)));self.assertEqual(e,[F(-1,6),F(1,3),F(-1,6)])
  self.assertEqual(2*3+1,7);self.assertEqual(8-(2*3+1),1);self.assertEqual(F(3,1)*b+a,F(13,6))
 def test_ols_orthogonality_centroid_and_minimum(self):
  pts=[(1,1),(2,2),(3,2)];a,b,e=ols(pts);xm,ym,xx,yy,xy=moments(pts)
  self.assertEqual(sum(e),0);self.assertEqual(sum(F(x)*v for (x,y),v in zip(pts,e)),0);self.assertEqual(a+b*xm,ym)
  minimum=sum(v*v for v in e)
  for da,db in product([F(-1),F(0),F(1,2)],repeat=2):
   loss=sum((F(y)-(a+da)-(b+db)*x)**2 for x,y in pts)
   extra=len(pts)*(da+db*xm)**2+db*db*xx;self.assertEqual(loss,minimum+extra)
   self.assertEqual(loss==minimum,da==0 and db==0)
 def test_ols_constant_columns_and_model_specific_residual_sums(self):
  with self.assertRaises(ValueError):ols([(2,1),(2,3)])
  a,b,e=ols([(1,4),(2,4),(3,4)]);self.assertEqual((a,b,sum(e)),(4,0,0))
  self.assertEqual(sum(y-(2*x+1) for x,y in [(1,1),(2,2),(3,2)]),-10)
  # A supplied line is not guaranteed to be this sample's fitted OLS line.
  self.assertNotEqual(sum(y-(2*x+1) for x,y in [(1,1),(2,2),(3,2)]),0)
 def test_ols_fit_is_directional_and_sample_prediction_not_certainty(self):
  pts=[(1,1),(2,2),(3,2)];a,b,_=ols(pts);ar,br,_=ols([(y,x) for x,y in pts])
  self.assertNotEqual(br,1/b);self.assertNotEqual(ar,-a/b)
  # An added point at a repeated x can have nonzero residual; fitting is not interpolation.
  _,_,e=ols([(0,0),(1,0),(1,2)]);self.assertTrue(any(v for v in e))
 def test_log_retransform_and_mean_distinction(self):
  self.assertAlmostEqual(math.exp(math.log(2)+0.3*0),2)
  self.assertAlmostEqual(math.exp(math.log(2)+0.3*4),2*math.exp(1.2))
  self.assertAlmostEqual(math.exp((math.log(1)+math.log(9))/2),3);self.assertNotEqual(3,F(1+9,2))
  self.assertAlmostEqual(math.exp(math.log(2)+0.3*2)/math.exp(math.log(2)+0.3),math.exp(0.3))
  for y in [0,-1]:
   with self.assertRaises(ValueError):math.log(y)
 def test_r_squared_original_ols_decomposition_and_r_relation(self):
  self.assertEqual(1-F(10,50),F(4,5))
  for pts in [[(1,1),(2,2),(3,2)],[(-1,1),(0,0),(1,1)],[(1,2),(2,4),(3,6)]]:
   a,b,e=ols(pts);xm,ym,xx,yy,xy=moments(pts);sse=sum(v*v for v in e);ssr=sum((a+b*x-ym)**2 for x,y in pts)
   self.assertEqual(yy,sse+ssr);r2=1-sse/yy;self.assertEqual(r2,xy*xy/(xx*yy));self.assertTrue(0<=r2<=1)
 def test_r_squared_conditions_scale_and_non_ols_negative(self):
  pts=[(1,1),(2,2),(3,3)];a,b,e=ols(pts);sst=moments(pts)[3];bad_sse=sum(F(y)**2 for x,y in pts)
  self.assertEqual(1-bad_sse/sst,-6);self.assertEqual(moments([(1,4),(2,4),(3,4)])[3],0)
  pts=[(1,1),(2,2),(3,2)];a,b,e=ols(pts);r2=1-sum(t*t for t in e)/moments(pts)[3]
  for c,d in product([-2,3],[-4,7]):
   transformed=[(x,c*y+d) for x,y in pts];_,_,u=ols(transformed);self.assertEqual(1-sum(t*t for t in u)/moments(transformed)[3],r2)
  # A nonlinear response transform changes the loss and comparison scale.
  ys=[1,2,9];logys=list(map(math.log,ys));self.assertNotAlmostEqual(sum((x-sum(ys)/3)**2 for x in ys),sum((x-sum(logys)/3)**2 for x in logys))
 def test_reviewed_region_scopes_and_text_integrity(self):
  matrix=json.loads((ROOT/'docs/reviews/math-statistics-regression-four-20261004/region-matrix.json').read_text())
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
