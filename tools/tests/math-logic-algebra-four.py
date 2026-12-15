"""Finite content, scope and arithmetic checks for four added math guides."""
import hashlib
import itertools
import json
from fractions import Fraction
from pathlib import Path
import re
import sys
import unittest
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.math_logic_algebra import B,D,KIDS,canonical,validate

def data(path):
    return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/path).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):
    return len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])

class MathLogicAlgebra(unittest.TestCase):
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
            key='subjects_before_sha256'
            self.assertEqual(hashlib.sha256(text.encode()).hexdigest(),B[key])
        text=(ROOT/'tools/build_teaching_guides.py').read_text()
        self.assertEqual(text.count(B['build_addition']),1)
        self.assertEqual(hashlib.sha256(text.replace(B['build_addition'],'').encode()).hexdigest(),B['build_before_sha256'])

    def test_no_prior_guides_changed(self):
        s=data('js/data/scienceGuides.js');prior={k:g for k,g in s['guides'].items() if k not in KIDS}
        self.assertEqual(len(prior),82);self.assertEqual(canonical(prior),B['prior_guides_sha256'])
        self.assertEqual(set(s['guides'])-set(prior),set(KIDS))

    def test_original_examples_and_expanded_steps(self):
        m=data('js/data/math.js');validate(m)
        s=data('js/data/scienceGuides.js')
        self.assertEqual({k:s['guides'][k] for k in KIDS},D['guides'])
        for kid,g in D['guides'].items():
            for i,e in enumerate(g['examples']):
                old=B['original_examples'][kid][i]
                self.assertEqual(e['problem'],old['zh']);self.assertEqual(e['answer'],old['analysis'])
                self.assertGreaterEqual(len(e['steps']),6)
                self.assertTrue(all(len(st['body'])>30 for st in e['steps']))
            self.assertTrue(g['concept_review']);self.assertTrue(g['scope']);self.assertTrue(g['pitfalls']);self.assertTrue(g['recap'])
            self.assertTrue(g['diagram']['nodes']);self.assertNotIn('visual',g['diagram'])

    def test_actual_order_and_prerequisite_gaps(self):
        m=data('js/data/math.js');s=data('js/data/scienceGuides.js');before=set(s['guides'])-set(KIDS)
        self.assertEqual([c['id'] for c in m['cards'] if c['id'] not in before][:4],list(KIDS))
        for kid in KIDS:
            card=next(c for c in m['cards'] if c['id']==kid)
            self.assertTrue(all(p in before or p in KIDS[:KIDS.index(kid)] for p in card['prereq']))

    def test_counts_and_current_metadata(self):
        s=data('js/data/scienceGuides.js');gs=list(s['guides'].values())
        self.assertEqual(counts([s['guides'][k] for k in KIDS]),(4,8,56))
        self.assertEqual(counts(gs),(86,172,952));self.assertEqual(counts([g for g in gs if g['subject']=='math']),(21,42,253))
        self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),(46,92,493))
        self.assertEqual(tuple(s['meta'][k] for k in ['lessons','worked_examples','worked_steps']),counts(gs))
        e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),(141,331,1582))
        report=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())
        self.assertEqual(report['science'],s['meta']);self.assertEqual(report['english'],e['meta'])

    def test_exact_interval_containment_and_endpoints(self):
        vals=[Fraction(n,d) for d in [1,2,3,5] for n in range(-18,22)]
        for a in vals:
            # Symbolic interval criteria with separate empty and nonempty branches.
            self.assertEqual(a<=1 or (a>1 and a<=3),a<=3)
            if a>3:
                x=(3+a)/2;self.assertTrue(1<x<a);self.assertFalse(0<x<3)
            for x in vals:
                if a<=3 and 1<x<a:self.assertTrue(0<x<3)
                if 0<a<2 and a<=x<=a+1:self.assertTrue(0<x<3)
            if a<=0:self.assertFalse(0<a<3)  # closed left endpoint witnesses failure
            if a>=2:self.assertFalse(0<a+1<3)
        self.assertFalse(1<1);self.assertTrue(1<=1)  # open empty versus closed singleton
        self.assertFalse(0<0<3);self.assertFalse(0<3<3)

    def test_truth_table_negation_and_exclusive_condition(self):
        for p,q in itertools.product([False,True],repeat=2):
            self.assertEqual(not(p and q),(not p) or (not q))
            self.assertEqual(not(p or q),(not p) and (not q))
            self.assertEqual((p or q) and not(p and q),p!=q)
        for x in [Fraction(n,2) for n in range(-10,11)]:
            self.assertEqual(not(x>1 and x<3),x<=1 or x>=3)
        self.assertEqual([(p,q) for p,q in itertools.product([False,True],repeat=2) if (p or q) and not(p and q)],[(False,True),(True,False)])

    def test_parity_and_valid_counterexamples(self):
        for n in range(-30,31):
            self.assertEqual(n*n%2,n%2)
            if n%2==0:
                k=n//2;self.assertEqual(n*n,2*(2*k*k))
        for a,b in [(-1,-2),(1,-1)]:self.assertTrue(a>b and a*a<=b*b)
        for a in range(-10,11):self.assertFalse(a>a)  # equality cannot be a counterexample
        self.assertEqual(1**2,(-1)**2);self.assertNotEqual(1,-1)

    def test_sign_cases_reciprocal_and_radical_candidates(self):
        vals=[Fraction(n,d) for d in [1,2,3] for n in range(-12,13)]
        for a in vals:
            for x in vals:
                wanted=(a>0 and x>1) or (a<0 and x<1)
                self.assertEqual(a*x>a,wanted)
            for b in vals:
                if a<b and a*b>0:self.assertGreater(1/a,1/b)
        candidates=[x for x in range(-10,11) if x+1==(x-1)**2]
        self.assertEqual(candidates,[0,3]);self.assertEqual([x for x in candidates if x>=1],[3])
        self.assertEqual(3+1,(3-1)**2);self.assertEqual(3-1,2)
        self.assertEqual(0+1,(0-1)**2);self.assertLess(0-1,0)

    def test_exact_region_union_and_cross_scope(self):
        m=data('js/data/math.js');validate(m)
        expected={
          KIDS[0]:[['Q-MATH-LOGIC-0006-TR-01'],[],[],[]],
          KIDS[1]:[['Q-MATH-LOGIC-0007-TE-01'],[],[],[]],
          KIDS[2]:[['Q-MATH-LOGIC-0008-TE-02'],[],['Q-MATH-LOGIC-0008-TE-02','Q-MATH-LOGIC-0004-TR-03'],['Q-MATH-LOGIC-0008-TE-02']],
          KIDS[3]:[['Q-MATH-ALG-0001-TE-02'],[],['Q-MATH-AG-0019-TR-02','Q-MATH-LOGIC-0007-TE-02','Q-MATH-LOGIC-0004-TR-03'],['Q-MATH-AG-0019-TR-02']]}
        for kid in KIDS:
            g=D['guides'][kid]
            rows=[g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids']]
            self.assertEqual(rows,expected[kid])
        cross=D['guides'][KIDS[3]]['cross_question_exposures']
        self.assertEqual([e['scope'] for e in cross],['core-answer','partial-answer','core-answer'])

if __name__=='__main__':unittest.main(verbosity=2)
