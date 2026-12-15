"""Rebuild and test the isolated model patch; record current integration validation."""
from pathlib import Path
import hashlib
import json
import os
import re
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/review/model-clarifications-next'
OUTPUTS=['js/data/math.js','js/data/physics.js','js/data/chemistry.js','js/data/biology.js','js/data/subjectConnections.js','docs/subjects/five-subject-build.json']
SUITES=[('model-condition-contract',['python','tools/tests/model-condition-clarifications.py']),
        ('recovery-source',['python','tools/tests/recovery-source-clarifications.py']),
        ('five-subjects',['node','tools/tests/five-subjects.cjs']),
        ('subjects',['node','tools/tests/subjects.cjs']),
        ('science-reading',['node','tools/tests/science-reading-recovery.cjs']),
        ('reference-panels',['node','tools/tests/reference-panels-recovery.cjs'])]
def hashes():return {p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in OUTPUTS}
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    logdir=OUT/'validation';logdir.mkdir(exist_ok=True)
    passes=[]
    for index in range(2):
        for command in [['python','tools/build_sciences.py'],['python','tools/build_physics.py']]:
            run=subprocess.run(command,cwd=ROOT,capture_output=True,text=True)
            (logdir/('build-'+str(index+1)+'-'+Path(command[1]).stem+'.txt')).write_text(run.stdout+run.stderr)
            if run.returncode:raise RuntimeError('Build failed: '+str(command))
        passes.append(hashes())
    if passes[0]!=passes[1]:raise RuntimeError('Generated output is not byte reproducible')
    env=os.environ.copy();deps=Path('/tmp/gaokao-test-deps/node_modules')
    if deps.is_dir():env['NODE_PATH']=str(deps)+os.pathsep+env.get('NODE_PATH','')
    tests=[]
    for name,command in SUITES:
        run=subprocess.run(command,cwd=ROOT,env=env,capture_output=True,text=True)
        log=run.stdout+run.stderr;(logdir/(name+'.txt')).write_text(log)
        count=re.search(r'Ran (\d+) tests?',log)
        passed=int(count.group(1)) if count and run.returncode==0 else len(re.findall(r'^PASS ',log,re.M))
        tests.append({'suite':name,'command':command,'exit_code':run.returncode,'passed':passed,'log':'validation/'+name+'.txt'})
        print(name+': '+str(passed)+' passed; exit '+str(run.returncode),flush=True)
    report={'scope':'Only this model patch and relevant existing source, learning/history, and controlled DOM suites; not teacher review or a full-system/browser certification',
            'builds_byte_identical':True,'first_build':passes[0],'second_build':passes[1],
            'all_passed':all(t['exit_code']==0 for t in tests),'passed':sum(t['passed'] for t in tests),'suites':tests,
            'human_reviewed':False,'independent_review_status':'content_reviewed_by_independent_ai'}
    (OUT/'validation-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    return 0 if report['all_passed'] else 1
if __name__=='__main__':sys.exit(main())
