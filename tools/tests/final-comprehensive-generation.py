"""One batch serial regeneration check; archive current generator reports, preserve historical docs."""
from pathlib import Path
import hashlib,json,subprocess,sys,unittest
ROOT=Path(__file__).resolve().parents[2]
REPORT=ROOT/'docs/curriculum/final-comprehensive-20261003'
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
class BatchGeneration(unittest.TestCase):
    def test_serial_generation_keeps_final_production_exact(self):
        paths=[p for p in (ROOT/'js').rglob('*') if p.is_file()]
        paths += sorted((ROOT/'tools/kb_sample_pack').glob('*.json'))
        before={str(p.relative_to(ROOT)):digest(p) for p in paths}
        manifest=json.loads((REPORT/'input-hashes.json').read_text())['files']
        historical={p:(ROOT/p).read_bytes() for p in manifest if p.startswith('docs/')}
        commands=[]
        try:
            for args in [['tools/build_kb.py'],['tools/build_course_content.py','--refresh-comp-real-paper-only'],['tools/build_teaching_guides.py']]:
                result=subprocess.run([sys.executable,'-B',*args],cwd=ROOT,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
                commands.append({'command':args,'exit_code':result.returncode,'output':result.stdout})
                self.assertEqual(result.returncode,0,result.stdout)
        finally:
            for p,raw in historical.items():
                current=(ROOT/p).read_bytes()
                if current!=raw:
                    dest=REPORT/'generator-output'/Path(p).relative_to('docs');dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(current);(ROOT/p).write_bytes(raw)
            (REPORT/'serial-generation-commands.json').write_text(json.dumps(commands,ensure_ascii=False,indent=2)+'\n')
        self.assertEqual(before,{str(p.relative_to(ROOT)):digest(p) for p in paths})
        for p,raw in historical.items():self.assertEqual((ROOT/p).read_bytes(),raw,p)
        (REPORT/'serial-generation-hashes.json').write_text(json.dumps({'status':'passed','final_before_and_after':before,'historical_docs_restored':True},indent=2)+'\n')
if __name__=='__main__':unittest.main(verbosity=2)
