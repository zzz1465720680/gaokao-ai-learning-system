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
from content.math_logic_foundations import B,D,KIDS,canonical,validate

def data(path):
    return json.loads(re.split(r'window\.\w+\s*=\s*',(ROOT/path).read_text(),1)[1].strip().rstrip(';'))
def counts(gs):
    return len(gs),sum(len(g['examples']) for g in gs),sum(len(e['steps']) for g in gs for e in g['examples'])

class MathFoundations(unittest.TestCase):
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
            key='subjects_before_sha256' if path.endswith('subjects.js') else 'pages_physics_before_sha256'
            self.assertEqual(hashlib.sha256(text.encode()).hexdigest(),B[key])
        text=(ROOT/'tools/build_teaching_guides.py').read_text()
        self.assertEqual(text.count(B['build_addition']),1)
        self.assertEqual(hashlib.sha256(text.replace(B['build_addition'],'').encode()).hexdigest(),B['build_before_sha256'])

    def test_no_prior_guides_changed(self):
        s=data('js/data/scienceGuides.js');prior={k:g for k,g in s['guides'].items() if k not in KIDS}
        self.assertEqual(len(prior),78);self.assertEqual(canonical(prior),B['prior_guides_sha256'])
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
        self.assertEqual(counts([s['guides'][k] for k in KIDS]),(4,8,51))
        self.assertEqual(counts(gs),(82,164,896));self.assertEqual(counts([g for g in gs if g['subject']=='math']),(17,34,197))
        self.assertEqual(counts([g for g in gs if g['subject']=='chemistry']),(46,92,493))
        self.assertEqual(tuple(s['meta'][k] for k in ['lessons','worked_examples','worked_steps']),counts(gs))
        e=data('js/data/teachingGuides.js');self.assertEqual(counts(list(e['guides'].values())),(141,331,1582))
        report=json.loads((ROOT/'docs/recovery/teaching-build.json').read_text())
        self.assertEqual(report['science'],s['meta']);self.assertEqual(report['english'],e['meta'])

    def test_exact_set_models_and_empty_boundaries(self):
        inputs={-1,1};self.assertEqual({x*x for x in inputs},{1})
        for a in [Fraction(n,d) for d in [1,2,3] for n in range(-12,13)]:
            self.assertEqual(len({1,a,a*a})==3,a not in {-1,0,1})
        for n in range(6):
            subsets={frozenset(i for i,v in enumerate(bits) if v) for bits in itertools.product([False,True],repeat=n)}
            self.assertEqual(len(subsets),2**n)
            nonemptyproper={v for v in subsets if v and len(v)<n}
            self.assertEqual(len(nonemptyproper),2**n-2 if n else 0)
        self.assertEqual({a for a in range(-5,6) if len({1,a})==2 and {1,a}<={1,2,3}},{2,3})

    def test_parameter_midpoint_and_quantifier_witnesses(self):
        for a in [Fraction(n,d) for d in [1,2,3] for n in range(-12,13)]:
            if a<2:
                x=(a+2)/2;self.assertTrue(x>a and x<2)
            if a>2:
                x=(a+2)/2;self.assertTrue(x>2 and x<a)
            for x in [Fraction(n,d) for d in [1,2,3] for n in range(-12,13)]:
                if a>=2 and x>a:self.assertGreater(x,2)
                if a<=2 and x>2:self.assertGreater(x,a)
                if 0<x<1:self.assertLess(x*x,x)
                if a>0:self.assertGreater(x*x+a,0)
            if a<=0:self.assertLessEqual(a,0)  # x=0 is the exact original-domain witness.
            if a<0:self.assertLess(Fraction(3,4)*a,0)  # positive-domain x=sqrt(-a)/2.
        self.assertEqual(Fraction(1,2)**2,Fraction(1,4))
        # Existence variant chooses x^2=1-a for a<=0, hence value exactly 1.
        for a in range(-12,1):self.assertEqual((1-a)+a,1)

if __name__=='__main__':unittest.main(verbosity=2)
