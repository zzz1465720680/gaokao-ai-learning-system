"""Finite content, region, preservation and exact-arithmetic checks for four algebra guides."""
import hashlib
import json
from fractions import Fraction as F
from pathlib import Path
import re
import sys
import unittest
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_algebra_foundations import B,D,KIDS,canonical,validate

def data(path):
    return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/path).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):
    return len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])
def q(n,s):return 'Q-MATH-ALG-'+str(n).zfill(4)+'-'+s

def expected_regions():
    return {
      KIDS[0]:[[q(2,'TE-02')],[],[],[]],
      KIDS[1]:[[q(3,'TR-02'),'Q-MATH-FUNC-0017-TR-02',q(10,'TE-02'),'Q-MATH-DER-0006-TR-01'],[],[q(3,'TR-02')],[q(3,'TR-02')]],
      KIDS[2]:[[q(5,'TE-02'),q(8,'TE-02'),'Q-MATH-FUNC-0001-TR-01'],[],[],[]],
      KIDS[3]:[[],[],[q(6,'TE-02')],[]]}

class MathAlgebraFoundations(unittest.TestCase):
    def test_protected_corpus_and_learning_code(self):
        for path,digest in B['protected_files'].items():
            with self.subTest(path=path):self.assertEqual(hashlib.sha256((ROOT/path).read_bytes()).hexdigest(),digest)
        m=data('js/data/math.js')
        self.assertEqual((len(m['cards']),len(m['questions'])),(162,810));self.assertEqual(canonical(m),B['math_sha256'])

    def test_only_declared_shared_runtime_changes(self):
        for path,edits in B['shared_edits'].items():
            text=(ROOT/path).read_text()
            for before,after in reversed(edits):
                self.assertEqual(text.count(after),1);text=text.replace(after,before)
            self.assertEqual(hashlib.sha256(text.encode()).hexdigest(),B['subjects_before_sha256'])
        text=(ROOT/'tools/build_teaching_guides.py').read_text()
        self.assertEqual(text.count(B['build_addition']),1)
        self.assertEqual(hashlib.sha256(text.replace(B['build_addition'],'').encode()).hexdigest(),B['build_before_sha256'])

    def test_no_prior_guides_changed(self):
        s=data('js/data/scienceGuides.js');prior={k:g for k,g in s['guides'].items() if k not in KIDS}
        self.assertEqual(len(prior),86);self.assertEqual(canonical(prior),B['prior_guides_sha256'])
        self.assertEqual(set(s['guides'])-set(prior),set(KIDS))

    def test_original_examples_and_expanded_steps(self):
        m=data('js/data/math.js');validate(m)
        s=data('js/data/scienceGuides.js')
        self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
        for kid,g in D['guides'].items():
            for i,e in enumerate(g['examples']):
                old=B['original_examples'][kid][i]
                self.assertEqual(e['problem'],old['zh']);self.assertEqual(e['answer'],old['analysis'])
                self.assertEqual(len(e['steps']),8)
                self.assertTrue(all(len(st['body'])>30 for st in e['steps']))
            self.assertTrue(g['concept_review']);self.assertTrue(g['scope']);self.assertTrue(g['pitfalls']);self.assertTrue(g['recap'])
            self.assertTrue(g['diagram']['nodes']);self.assertNotIn('visual',g['diagram'])
            for c in g['concept_review']:self.assertIn(c['title']+'：'+c['body'],g['scope'])

    def test_actual_order_and_prerequisite_gaps(self):
        m=data('js/data/math.js');s=data('js/data/scienceGuides.js');before=set(s['guides'])-set(KIDS)
        self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
        for kid in KIDS:
            card=next(c for c in m['cards'] if c['id']==kid)
            self.assertTrue(all(p in before or p in KIDS[:KIDS.index(kid)] for p in card['prereq']))
        self.assertIn('MATH-ALG-0004',before);self.assertIn('MATH-ALG-0007',before)

    def test_counts_and_current_metadata(self):
        s=data('js/data/scienceGuides.js');gs=list(s['guides'].values())
        self.assertEqual(counts([s['guides'][k] for k in KIDS]),(4,8,64))
        self.assertEqual(counts(gs),(90,180,1016));self.assertEqual(counts([g for g in gs if g['subject']=='math']),(25,50,317))
        self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),(46,92,493))
        self.assertEqual(tuple(s['meta'][k] for k in ['lessons','worked_examples','worked_steps']),counts(gs))
        e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),(141,331,1582))
        report=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())
        self.assertEqual(report['science'],s['meta']);self.assertEqual(report['english'],e['meta'])
        self.assertEqual(s['math_algebra_foundations_extension']['worked_steps'],64)

    def test_discriminant_vieta_and_positive_root_criteria(self):
        vals=sorted({F(n,d) for d in [1,2,3,5] for n in range(-25,26)})
        self.assertEqual((-5)**2-4*3,13);self.assertEqual(F(5,3),F(1,3)*5)
        for a in vals:
            delta=4*a*a-4*(a+2)
            self.assertEqual(delta,4*(a-2)*(a+1))
            self.assertEqual(delta>0,a<-1 or a>2)
            self.assertEqual(delta>0 and 2*a>0 and a+2>0,a>2)
        # The real-root sign lemma, including zero and opposite-sign boundaries.
        for u in vals:
            for v in vals:
                self.assertEqual(u>0 and v>0,u+v>0 and u*v>0)
                if u*v:
                    self.assertEqual(1/u+1/v,(u+v)/(u*v))
        for x in vals:
            self.assertEqual(x*x-4*x+4,(x-2)**2) # a=2 is a repeated positive root
            self.assertEqual(x*x+2*x+1,(x+1)**2) # a=-1 is a repeated negative root
            self.assertEqual(x*x-6*x+5,(x-1)*(x-5)) # a=3 is feasible
        self.assertEqual((-1)+1,0) # A=0 branch of A*x²+x+1
        self.assertEqual(-2+3,1);self.assertLess((-2)*3,0)

    def test_quadratic_signs_strictness_and_full_domain(self):
        vals=sorted({F(n,d) for d in [1,2,3,5] for n in range(-25,26)})
        for x in vals:
            self.assertEqual(x*x-3*x-4,(x-4)*(x+1))
            self.assertEqual(-x*x+3*x+4>=0,-1<=x<=4)
            self.assertEqual(-x*x+3*x+4>0,-1<x<4)
            self.assertGreaterEqual((x-1)**2,0)
            self.assertFalse((x-1)**2<0)
            self.assertGreater(x*x+1,0)
            for a in vals:
                self.assertEqual(x*x-2*x+a,(x-1)**2+a-1)
                if a>1:self.assertGreater(x*x-2*x+a,0)
                if a>=1:self.assertGreaterEqual(x*x-2*x+a,0)
        for a in vals:
            self.assertEqual((1-2+a)>0,a>1)
            self.assertEqual((1-2+a)>=0,a>=1)
            self.assertEqual(4*(1-a)<0,a>1)
        # General nonzero leading coefficient: complete-square identity.
        for A in [F(-2),F(-1),F(1,2),F(1),F(3)]:
            for Bc in [-3,0,2]:
                for C in [-2,0,5]:
                    for x in vals:
                        delta=Bc*Bc-4*A*C
                        self.assertEqual(A*x*x+Bc*x+C,A*(x+F(Bc)/(2*A))**2-delta/(4*A))
        self.assertEqual(1-2+1,0);self.assertLess(0**2-1,0)

    def test_absolute_distance_branches_and_complete_equality_set(self):
        vals=sorted({F(n,d) for d in [1,2,3,5] for n in range(-25,26)})
        for x in vals:
            self.assertEqual(abs(2*x-1)<=3,-1<=x<=2)
            self.assertEqual(abs(2*x-1),2*abs(x-F(1,2)))
            value=abs(x+1)+abs(x-2)
            self.assertGreaterEqual(value,3);self.assertEqual(value==3,-1<=x<=2)
            branch=1-2*x if x<-1 else 3 if x<=2 else 2*x-1
            self.assertEqual(value,branch)
            if x<0:self.assertEqual(abs(x)/x,-1)
            for radius in [-2,0,3]:
                self.assertEqual(abs(x)<=radius,(-radius<=x<=radius) if radius>=0 else False)
        self.assertNotEqual(abs(-1),-1)
        # Generic distance sum, including coincident endpoints.
        for a,b in [(-3,-3),(-2,1),(0,2),(1,5)]:
            for x in vals:
                self.assertGreaterEqual(abs(x-a)+abs(x-b),b-a)
                self.assertEqual(abs(x-a)+abs(x-b)==b-a,a<=x<=b)

    def test_amgm_exact_differences_and_excluded_equalities(self):
        vals=sorted({F(n,d) for d in [1,2,3,5] for n in range(1,51)})
        # Prove AM-GM in nonnegative square-root coordinates with exact arithmetic.
        for u in [F(n,3) for n in range(11)]:
            for v in [F(n,4) for n in range(11)]:
                self.assertEqual(u*u+v*v-2*u*v,(u-v)**2)
                self.assertGreaterEqual(u*u+v*v,2*u*v)
                self.assertEqual(u*u+v*v==2*u*v,u==v)
        for x in vals:
            self.assertEqual(2*x+8/x-8,2*(x-2)**2/x)
            self.assertGreaterEqual(2*x+8/x,8);self.assertEqual(2*x+8/x==8,x==2)
            self.assertEqual(x+4/x-F(13,3),(x-3)*(3*x-4)/(3*x))
            if x>=3:
                self.assertGreaterEqual(x+4/x,F(13,3));self.assertEqual(x+4/x==F(13,3),x==3)
            if x>2:self.assertGreater(x+4/x,4)
        self.assertEqual(2*(-2)+F(8,-2),-8);self.assertEqual((-2)*(-8),16);self.assertLess((-2)+(-8),8)
        # Construct arbitrarily close legal values using t=1/n; positive differences approach zero.
        for n in range(1,101):
            t=F(1,n);diff=(2+t)+4/(2+t)-4
            self.assertEqual(diff,t*t/(2+t));self.assertGreater(diff,0);self.assertLess(diff,F(1,2*n*n))
        # Every tested y>2 has an explicitly smaller legal value closer to 2.
        for y in [x for x in vals if x>2]:
            z=2+(y-2)/2
            self.assertTrue(2<z<y);self.assertLess(z+4/z,y+4/y)

    def test_exact_region_union_and_cross_scope(self):
        validate(data('js/data/math.js'))
        for kid,g in D['guides'].items():
            rows=[g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']]
            self.assertEqual(rows,expected_regions()[kid])
        self.assertEqual([(e['question_id'],e['scope']) for e in D['guides'][KIDS[1]]['cross_question_exposures']],
                         [('Q-MATH-FUNC-0017-TR-02','core-answer'),(q(10,'TE-02'),'partial-answer'),('Q-MATH-DER-0006-TR-01','partial-answer')])
        self.assertEqual([(e['question_id'],e['scope']) for e in D['guides'][KIDS[2]]['cross_question_exposures']],
                         [(q(8,'TE-02'),'core-answer'),('Q-MATH-FUNC-0001-TR-01','core-answer')])
        self.assertEqual(D['guides'][KIDS[0]]['cross_question_exposures'],[])
        self.assertEqual(D['guides'][KIDS[3]]['cross_question_exposures'],[])

if __name__=='__main__':unittest.main(verbosity=2)
