"""Run the current recovery suites; known missing assets remain visible failures.
This runner does not reuse counts or results from the lost workspace.
"""
from pathlib import Path
import os,re,json,subprocess,sys,hashlib,datetime
ROOT=Path(__file__).resolve().parents[2]
SUITES=[
 ('writing-inversion-source',['python','tools/tests/writing-inversion.py']),
 ('writing-inversion-scope',['python','tools/tests/writing-inversion-scope.py']),
 ('writing-inversion-runtime',['node','tools/tests/writing-inversion-runtime.cjs']),
 ('writing-noun-clauses-source',['python','tools/tests/writing-noun-clauses.py']),
 ('writing-noun-clauses-scope',['python','tools/tests/writing-noun-clauses-scope.py']),
 ('writing-noun-clauses-runtime',['node','tools/tests/writing-noun-clauses-runtime.cjs']),
 ('full-build-projections',['python','-B','tools/tests/full-build-projections.py']),
 ('writing-adverbial-clauses-source',['python','tools/tests/writing-adverbial-clauses.py']),
 ('writing-adverbial-clauses-scope',['python','tools/tests/writing-adverbial-clauses-scope.py']),
 ('writing-adverbial-clauses-runtime',['node','tools/tests/writing-adverbial-clauses-runtime.cjs']),
 ('writing-relative-clauses-source',['python','tools/tests/writing-relative-clauses.py']),
 ('writing-relative-clauses-scope',['python','tools/tests/writing-relative-clauses-scope.py']),
 ('writing-relative-clauses-runtime',['node','tools/tests/writing-relative-clauses-runtime.cjs']),
 ('writing-opinion-suggestion-source',['python','tools/tests/writing-opinion-suggestion.py']),
 ('writing-opinion-suggestion-scope',['python','tools/tests/writing-opinion-suggestion-scope.py']),
 ('writing-opinion-suggestion-runtime',['node','tools/tests/writing-opinion-suggestion-runtime.cjs']),
 ('writing-logical-relations-source',['python','tools/tests/writing-logical-relations.py']),
 ('writing-logical-relations-scope',['python','tools/tests/writing-logical-relations-scope.py']),
 ('writing-logical-relations-runtime',['node','tools/tests/writing-logical-relations-runtime.cjs']),
 ('writing-cause-comparison-source',['python','tools/tests/writing-cause-comparison.py']),
 ('writing-cause-comparison-scope',['python','tools/tests/writing-cause-comparison-scope.py']),
 ('writing-cause-comparison-runtime',['node','tools/tests/writing-cause-comparison-runtime.cjs']),
 ('organic-functional-source',['python','tools/tests/organic-functional-reactions.py']),
 ('organic-functional-runtime',['node','tools/tests/organic-functional-runtime.cjs']),
 ('speech-output-source',['python','tools/tests/speech-output-source.py']),
 ('speech-output-scope',['python','tools/tests/speech-output-scope.py']),
 ('speech-output-runtime',['node','tools/tests/speech-output-runtime.cjs']),
 ('writing-chart-materials-source',['python','tools/tests/writing-chart-materials.py']),
 ('writing-chart-materials-scope',['python','tools/tests/writing-chart-materials-scope.py']),
 ('writing-chart-materials-runtime',['node','tools/tests/writing-chart-materials-runtime.cjs']),
 ('english-plan-scope',['python','tools/tests/english-plan-scope.py']),
 ('english-plan-supplement',['node','tools/tests/english-plan-supplement.cjs']),
 ('organic-structure-source',['python','tools/tests/organic-structure-evidence.py']),
 ('organic-structure-runtime',['node','tools/tests/organic-structure-runtime.cjs']),
 ('chemistry-ester-source',['python','tools/tests/chemistry-ester-hydrolysis.py']),
 ('chemistry-ester-runtime',['node','tools/tests/chemistry-ester-runtime.cjs']),
 ('math-sequence-representation-source',['python','tools/tests/math-sequence-representation.py']),
 ('math-sequence-representation-runtime',['node','tools/tests/math-sequence-runtime.cjs']),
 ('physics-spring-clarifications-source',['python','tools/tests/physics-spring-clarifications.py']),
 ('physics-spring-clarifications-runtime',['node','tools/tests/physics-spring-clarifications-runtime.cjs']),
 ('physics-spring-process-source',['python','tools/tests/physics-spring-process.py']),
 ('physics-spring-process-runtime',['node','tools/tests/physics-spring-process-runtime.cjs']),
 ('writing-continuation-reading-source',['python','tools/tests/writing-continuation-reading.py']),
 ('writing-continuation-reading-scope',['python','tools/tests/writing-continuation-reading-scope.py']),
 ('writing-continuation-reading-runtime',['node','tools/tests/writing-continuation-reading-runtime.cjs']),
 ('writing-speech-source',['python','tools/tests/writing-speech.py']),
 ('writing-speech-scope',['python','tools/tests/writing-speech-scope.py']),
 ('writing-speech-runtime',['node','tools/tests/writing-speech-runtime.cjs']),
 ('writing-closings-source',['python','tools/tests/writing-closings.py']),
 ('writing-closings-runtime',['node','tools/tests/writing-closings-runtime.cjs']),
 ('writing-body-source',['python','tools/tests/writing-body.py']),
 ('writing-body-runtime',['node','tools/tests/writing-body-runtime.cjs']),
 ('reading-inference-source',['python','tools/tests/reading-inference.py']),
 ('reading-inference-runtime',['node','tools/tests/reading-inference-runtime.cjs']),
 ('math-weighted-source',['python','tools/tests/math-weighted-geometric.py']),
 ('math-weighted-runtime',['node','tools/tests/math-weighted-runtime.cjs']),
 ('math-geometric-source',['python','tools/tests/math-geometric-sum.py']),
 ('math-geometric-runtime',['node','tools/tests/math-geometric-runtime.cjs']),
 ('chemistry-solution-source',['python','tools/tests/chemistry-solution-preparation.py']),
 ('chemistry-solution-runtime',['node','tools/tests/chemistry-solution-runtime.cjs']),
 ('biology-units-source',['python','tools/tests/biology-experimental-units.py']),
 ('biology-units-runtime',['node','tools/tests/biology-units-runtime.cjs']),
 ('diagram-text-fallback',['node','tools/tests/diagram-text-fallback.cjs']),
 ('physics-sensor-source',['python','tools/tests/physics-sensor-control.py']),
 ('physics-sensor-runtime',['node','tools/tests/physics-sensor-runtime.cjs']),
 ('reading-sentence-source',['python','tools/tests/reading-sentence-depth.py']),
 ('reading-sentence-runtime',['node','tools/tests/reading-sentence-runtime.cjs']),
 ('writing-structure-source',['python','tools/tests/writing-structure.py']),
 ('writing-structure-runtime',['node','tools/tests/writing-structure-runtime.cjs']),
 ('writing-openings-source',['python','tools/tests/writing-openings.py']),
 ('writing-openings-runtime',['node','tools/tests/writing-openings-runtime.cjs']),
 ('basic-questions-source',['python','tools/tests/english-basic-questions.py']),
 ('basic-questions-runtime',['node','tools/tests/basic-questions-runtime.cjs']),
 ('question-tags-source',['python','tools/tests/english-question-tags.py']),
 ('question-tags-runtime',['node','tools/tests/question-tags-runtime.cjs']),
 ('natural-tense-candidates-source',['python','tools/tests/natural-tense-candidates.py']),
 ('natural-tense-candidates-runtime',['node','tools/tests/natural-tense-candidates-runtime.cjs']),
 ('future-past-source',['python','tools/tests/english-future-past.py']),
 ('future-past-runtime',['node','tools/tests/future-past-runtime.cjs']),
 ('time-perspective-source',['python','tools/tests/time-perspective-questions.py']),
 ('time-perspective-runtime',['node','tools/tests/time-perspective-runtime.cjs']),
 ('math-bisection-source',['python','tools/tests/math-bisection.py']),
 ('math-bisection-runtime',['node','tools/tests/math-bisection-runtime.cjs']),
 ('math-question-mirrors-source',['python','tools/tests/math-question-mirrors.py']),
 ('math-question-mirrors-runtime',['node','tools/tests/math-question-mirrors-runtime.cjs']),
 ('math-venn-source',['python','tools/tests/math-venn.py']),
 ('math-venn-runtime',['node','tools/tests/math-venn-runtime.cjs']),
 ('nucleic-chemistry-source',['python','tools/tests/nucleic-chemistry.py']),
 ('nucleic-chemistry-runtime',['node','tools/tests/nucleic-chemistry-runtime.cjs']),
 ('eight-patterns-source',['python','tools/tests/english-eight-patterns.py']),
 ('eight-patterns-runtime',['node','tools/tests/eight-patterns-runtime.cjs']),
 ('knowledge-consistency-source',['python','tools/tests/knowledge-consistency.py']),
 ('knowledge-consistency-runtime',['node','tools/tests/knowledge-consistency-runtime.cjs']),
 ('merged-teaching-provenance',['python','tools/tests/merged-teaching-provenance.py']),
 ('merged-teaching-dom',['node','tools/tests/merged-teaching-dom.cjs']),
 ('source-clarifications',['python','tools/tests/recovery-source-clarifications.py']),
 ('regression',['node','tools/tests/regression.cjs']),
 ('five-subjects',['node','tools/tests/five-subjects.cjs']),
 ('learning-flow',['node','tools/tests/learning-flow.cjs']),
 ('course-content',['node','tools/tests/course_content.cjs']),
 ('daily-preferences',['node','tools/tests/daily-preferences.cjs']),
 ('paused-daily-tasks',['node','tools/tests/paused-daily-tasks-recovery.cjs']),
 ('reference-panels',['node','tools/tests/reference-panels-recovery.cjs']),
 ('learning-routes',['node','tools/tests/recovered-learning-routes.cjs']),
 ('hint-feedback-durability',['node','tools/tests/hint-feedback-durability.cjs']),
 ('daily-teaching',['node','tools/tests/daily-teaching-recovery.cjs']),
 ('science-reading',['node','tools/tests/science-reading-recovery.cjs']),
 ('evidence-boundaries',['node','tools/tests/recovered-evidence-boundaries.cjs']),
 ('conic-diagram',['node','tools/tests/conic-diagram.cjs']),
 ('partial-test-scores',['node','tools/tests/partial-test-scores-recovery.cjs']),
 ('model-conditions',['python','tools/tests/model-condition-clarifications.py']),
 ('biology-cell-conditions',['python','tools/tests/biology-cell-model-clarifications.py']),
 ('biology-cell-runtime',['node','tools/tests/biology-cell-model-runtime.cjs']),
 ('linkage-diagram',['node','tools/tests/linkage-diagram-recovery.cjs']),
 ('subject-lifecycle',['node','tools/tests/subjects.cjs']),
 ('english-foundation-conditions',['python','tools/tests/english-foundation-conditions.py']),
 ('foundation-content',['python','tools/tests/foundation-enrichment-content.py']),
 ('foundation-dom',['node','tools/tests/foundation-enrichment-dom.cjs']),
 ('foundation-revisions',['node','tools/tests/english-foundation-revisions.cjs']),
 ('foundation-combined',['node','tools/tests/foundation-combined-runtime.cjs']),
 ('app-boot',['node','tools/tests/recovery-app-boot.cjs']),
 ('nonfinite-scope',['python','tools/tests/nonfinite-recovery-scope.py']),
 ('nonfinite-fixes',['node','tools/tests/nonfinite-question-fixes.cjs']),
 ('nonfinite-history',['node','tools/tests/nonfinite-recovery-history.cjs']),
 ('all-active-catalog-routes',['node','tools/tests/catalog-reading-routes.cjs']),
 ('restored-practice-source',['python','tools/tests/restored-practice-recovery.py']),
 ('restored-grammar-answers',['node','tools/tests/restored-local-grammar-answer-fixes.cjs','--generated']),
 ('restored-filling-answers',['node','tools/tests/restored-filling-answer-fixes.cjs','--generated']),
 ('restored-practice-history',['node','tools/tests/restored-practice-history.cjs']),
]
KNOWN={
 'regression':('Actual PDF word rows retain source and unique identity','assets/materials/basic700-source.pdf','User explicitly deferred this source check; never claimed verified'),
 'course-content':('40 real audio files match build hashes and duration metadata','assets/audio/CL-01-01.mp3','Listening development paused; original audio assets are not in the recovered workspace'),
}

def main():
    out=ROOT/'docs/recovery/aggregate';out.mkdir(parents=True,exist_ok=True)
    (ROOT/'docs/content').mkdir(parents=True,exist_ok=True)
    env=os.environ.copy()
    existing_deps=Path('/tmp/gaokao-test-deps/node_modules')
    if existing_deps.is_dir():env['NODE_PATH']=str(existing_deps)+os.pathsep+env.get('NODE_PATH','')
    results=[]
    for name,command in SUITES:
        run=subprocess.run(command,cwd=ROOT,env=env,text=True,capture_output=True)
        log=run.stdout+run.stderr;(out/(name+'.txt')).write_text(log)
        passed=len(re.findall(r'^PASS ',log,re.M));failed_names=re.findall(r'^FAIL ([^\n]+)',log,re.M)
        if command[0]=='python':
            count=re.search(r'Ran (\d+) tests?',log);total=int(count.group(1)) if count else 0;passed=total if run.returncode==0 else len(re.findall(r' \.\.\. ok$',log,re.M))
        else:total=passed+len(failed_names)
        known=KNOWN.get(name);deferred=bool(known and failed_names==[known[0]] and known[1] in log and 'ENOENT' in log)
        results.append({'suite':name,'command':command,'passed':passed,'total':total,'exit_code':run.returncode,'failed_names':failed_names,'known_unverified_asset':known[2] if deferred else None,'unexpected_failure':bool(run.returncode and not deferred) or total==0})
        print(name+': '+str(passed)+'/'+str(total)+(' known unverified asset' if deferred else ''),flush=True)
    files=[]
    for folder in ['js','css','tools/content']:
        for p in sorted((ROOT/folder).rglob('*')):
            if p.is_file() and '__pycache__' not in p.parts:files.append({'path':str(p.relative_to(ROOT)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
    for name in ['index.html','tools/build_sciences.py','tools/build_physics.py','tools/build_teaching_guides.py']:
        files.append({'path':name,'sha256':hashlib.sha256((ROOT/name).read_bytes()).hexdigest()})
    report={'as_of_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'historical_517_groups_used':False,'scope':'Current source and controlled DOM/storage tests; not real browser, Windows/WebView2, native IndexedDB or content certification','passed':sum(x['passed'] for x in results),'total':sum(x['total'] for x in results),'all_green':all(x['exit_code']==0 and not x['unexpected_failure'] for x in results),'unexpected_failures':sum(x['unexpected_failure'] for x in results),'suites':results,'validated_files':files}
    (ROOT/'docs/recovery/aggregate-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({k:report[k] for k in ['passed','total','all_green','unexpected_failures']},ensure_ascii=False))
    return 0 if report['all_green'] else 1
if __name__=='__main__':sys.exit(main())
