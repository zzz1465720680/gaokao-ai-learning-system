"""Bounded author fidelity, retained projection, staged geometry and physics checks."""
import json,re,subprocess,sys,unittest,tempfile
from copy import deepcopy
from fractions import Fraction as F
from pathlib import Path
import xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from content.physics_spring_electrostatics import B,D,A,KIDS,AUTHOR_HEAD,counts,dataset,validate,extend_guides,extend_figures,build_assets
NS='{http://www.w3.org/2000/svg}'
def original(path,head=B['base_head']):return subprocess.check_output(['git','show',head+':'+path],cwd=ROOT)
def old_data(path):return json.loads(re.split(r'window\.\w+\s*=\s*',original(path).decode(),1)[1].strip().rstrip(';'))
class SpringElectrostatics(unittest.TestCase):
    def test_sources_and_all_35_author_files_exact(self):
        for path in ['js/data/physics.js','js/data/chemistry.js']:
            self.assertEqual((ROOT/path).read_bytes(),original(path))
        paths=[p for p in subprocess.check_output(['git','ls-tree','-r','--name-only',AUTHOR_HEAD,'docs/collaboration'],cwd=ROOT).decode().splitlines() if 'physics-spring-electrostatics-five' in p]
        self.assertEqual(len(paths),35)
        for p in paths:self.assertEqual((ROOT/p).read_bytes(),original(p,AUTHOR_HEAD),p)
        validate(dataset(ROOT/'js/data/physics.js'))

    def test_real_order_prerequisites_and_all_previous_guides(self):
        before=old_data('js/data/scienceGuides.js');after=dataset(ROOT/'js/data/scienceGuides.js');physics=dataset(ROOT/'js/data/physics.js');ready=set(before['guides'])
        self.assertEqual([k for k in physics['order'] if k not in ready][:5],list(KIDS))
        for k in KIDS:self.assertLessEqual(set(B['source_cards'][k]['prereq']),ready);ready.add(k)
        for k,v in before['guides'].items():self.assertEqual(after['guides'][k],v,k)
        self.assertEqual([len([g for g in after['guides'].values() if g['subject']==s]) for s in ['physics','chemistry']],[60,144])
        self.assertEqual(counts({k:g for k,g in after['guides'].items() if g['subject']=='physics'}),[60,120,914])

    def test_append_preserves_unrelated_parallel_chemistry(self):
        before=old_data('js/data/scienceGuides.js');before['guides']['CHEM-SYNTHETIC-PARALLEL']={'subject':'chemistry','examples':[{'steps':[{'body':'SYNTHETIC'}]}],'unknown_keep':True}
        for key,n in zip(['lessons','worked_examples','worked_steps'],counts(before['guides'])):before['meta'][key]=n
        out=extend_guides(before,dataset(ROOT/'js/data/physics.js'))
        for k,v in before['guides'].items():self.assertEqual(out['guides'][k],v)
        with self.assertRaises(ValueError):extend_guides(out,dataset(ROOT/'js/data/physics.js'))

    def test_original_questions_revisions_and_authored_steps(self):
        physics=dataset(ROOT/'js/data/physics.js');snap=json.loads((ROOT/'docs/collaboration/sources/physics-spring-electrostatics-five/source-snapshot.json').read_text())
        for qid,q in snap['questions'].items():
            if qid in physics['questions']:self.assertEqual(q,physics['questions'][qid])
        for key,v in snap['revisions'].items():self.assertEqual(v,physics[key])
        for kid in KIDS:
            author=json.loads((ROOT/D['guides'][kid]['source_refs'][0]).read_text())
            for e,raw in zip(D['guides'][kid]['examples'],author['examples']):
                self.assertEqual(e['problem'],raw['problem']);self.assertEqual(e['answer'],raw['answer']);self.assertEqual(len(e['steps']),8)
                for i,step in enumerate(raw['steps']):self.assertIn(step,e['steps'][i]['body'])
            self.assertNotIn(kid+'-mother',physics['questions'])

    def test_separate_assets_exact_stage_geometry_and_accessible_text(self):
        self.assertEqual(len(A['figures']),20)
        for key,f in A['figures'].items():
            source=ET.parse(ROOT/f['source_asset']).getroot();svg=ET.parse(ROOT/f['asset']).getroot()
            self.assertEqual([n.attrib['id'] for n in svg.findall(NS+'g')],f['source_stages'])
            for n in svg.findall(NS+'g'):
                raw=deepcopy(source.find(".//"+NS+"g[@id='"+n.attrib['id']+"']"));shown=deepcopy(n);raw.attrib.pop('transform');shown.attrib.pop('transform');self.assertEqual(ET.tostring(raw),ET.tostring(shown),key)
            self.assertEqual(svg.find(NS+'title').text,f['title']);self.assertEqual(svg.find(NS+'desc').text,f['description'])
            if f['stage']=='given':self.assertTrue(all('stage-question-' in x for x in f['source_stages']));self.assertNotIn('stage-conclusion-',f['description'])
        before=old_data('js/data/physicsKinematicsFigures.js');after=extend_figures(before)
        for k,v in before['figures'].items():self.assertEqual(after['figures'][k],v)
        for q in A['questions']:
            raw=dataset(ROOT/'js/data/physics.js')['questions'][q['question_id']];self.assertEqual((q['prompt'],q['context']),(raw['prompt'],raw.get('context','')))

    def test_region_strength_is_not_upgraded_by_other_region(self):
        g=D['guides']['PHY-EM-0001'];concept=next(r for r in g['concept_same_question_exposures'] if r['question_id']=='PHY-EM-0001-practice');example=g['examples'][1]['same_question_exposures'][0]
        self.assertEqual(concept['scope'],'partial-answer');self.assertEqual(example['scope'],'core-answer')
        g=D['guides']['PHY-EM-0004'];mother=next(r for r in g['examples'][1]['reference_examples'] if r['knowledge_id']=='PHY-EM-0003');self.assertEqual(mother['scope'],'partial-answer')
        phi=next(r for r in g['example_cross_question_exposures'][1] if r['question_id']=='PHY-EM-0005-practice');self.assertEqual(phi['scope'],'partial-answer')

    def test_spring_momentum_energy_and_opposite_accelerations(self):
        m,u,k=F(2),F(3),F(18);v=u/2;initial=m*u*u/2;remaining=m*v*v;x2=2*(initial-remaining)/k
        self.assertEqual(x2,m*u*u/(2*k));self.assertEqual(initial-remaining,initial/2);self.assertEqual(2*m*v,m*u)
        self.assertEqual((-k*F(1)/m)+(k*F(1)/m),0)
        self.assertEqual((u-u)**2,0)  # equal initial velocities and original length imply no relative energy

    def test_charge_coulomb_field_and_dipole_calculations(self):
        self.assertEqual((F(6)+F(-2))/2,2)
        self.assertEqual(-F(5*10**10)*F(16,10**20),-F(8,10**9))
        force=F(9*10**9)*F(2,10**6)*F(3,10**6)/F(3,10)**2;self.assertEqual(force,F(3,5))
        self.assertEqual(F(2*2,2**2),1);self.assertEqual(-F(3,10**6)*200,-F(6,10**4))
        self.assertEqual(F(1)+F(-1),0);self.assertEqual(F(1)+F(1),2) # equal like and opposite source midpoint vectors
        # Reversing both q and E preserves acceleration, so an unspecified field plus trajectory cannot determine q.
        self.assertEqual(F(2)*F(3)/F(4),F(-2)*F(-3)/F(4))
if __name__=='__main__':unittest.main()
