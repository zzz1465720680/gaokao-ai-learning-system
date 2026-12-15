"""Real Chromium/IndexedDB, pending flush and actual native transaction abort QA."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import json
import re
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]) if len(sys.argv)>1 else Path('/tmp/physics-potential-conductors-runtime-five/browser')
OUT.mkdir(parents=True, exist_ok=True)
KIDS = ['PHY-EM-0005','PHY-EM-0006','PHY-EM-0007','PHY-EM-0008','PHY-EM-0009']
report = {'suite':'physics-potential-conductors-native-browser','native_browser':False,'native_indexeddb':False,
          'isolated_profile':True,'checks':[],'page_errors':[],'figures':[],
          'limitations':['Save pending/failure states use explicit controlled flush injection.',
                         'No physical mobile device, Windows/WebView2, live AI or deployment test.']}


class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        if self.path.startswith('/api/status'):
            self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers()
            self.wfile.write(b'{"available":false,"configured":false}');return
        super().do_GET()


def check(name, value):
    assert value, name
    report['checks'].append(name)
    print('PASS '+name,flush=True)


def enter(page, kid, stage='examples', index=0):
    page.evaluate('''({kid,stage,index})=>{
      const a=SubjectLearning.get('physics'),c=a.context(kid);
      c.teaching.stage=stage;
      if(stage==='examples'){const e=a.courseExamples(kid)[index];c.teaching.exampleKey=e.identity;c.teaching.example=e.legacyIndex;}
      LearningUI.openCourse('physics',kid);
    }''',{'kid':kid,'stage':stage,'index':index})


def example_panel(page):
    return page.locator('#view details').filter(has=page.locator('summary').filter(has_text=re.compile('^加载完整推导')))


def hidden(panel):
    return panel.evaluate('(el)=>{const body=el.children[1];return !!body&&body.hidden&&body.textContent===""&&!body.querySelector("img,.worked-steps");}')


server=None
try:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:'+str(server.server_port)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True)
        report['native_browser']=True
        report['browser_version']=browser.version
        context=browser.new_context(viewport={'width':1440,'height':1000})
        context.add_init_script("window.GK_STORAGE_NAMESPACE='potential-conductors-native-20261006';")
        context.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base+'/') else route.abort())
        page=context.new_page();page.set_default_timeout(15000);page.on('pageerror',lambda error:report['page_errors'].append(str(error)))
        page.goto(base,wait_until='load');page.wait_for_function('window.App && window.SubjectLearning && window.StorageDB && StorageDB.active()')
        report['native_indexeddb']=page.evaluate('StorageDB.active()')
        check('real application startup and IndexedDB ready',report['native_indexeddb'])
        counts=page.evaluate('Object.values(SCIENCE_GUIDES.guides).reduce((v,g)=>{v[g.subject]=(v[g.subject]||0)+1;v.total++;return v;},{total:0})')
        baseline=json.loads((ROOT/'tools/content/physics_potential_conductors_baseline.json').read_text())
        expected={'physics':65,'chemistry':149,'total':baseline['science_counts'][0]+5}
        check('current inventory equals latest baseline plus five physics guides',all(counts[k]==v for k,v in expected.items()))
        report['inventory']=counts
        legacy=page.evaluate('''async()=>{
          const a=SubjectLearning.get('physics'),c=a.context('PHY-MECH-0038');
          c.round=4;c.readDone=true;c.completedAt='2026-09-25T08:00:00Z';c.dueDate='2026-10-10';
          c.responses['PHY-MECH-0038-practice']={value:'保留旧作答',correct:null,review:'again'};
          c.drafts['PHY-MECH-0038-check']='保留旧草稿';c.legacyUnrecognized={keep:true};
          c.history=[{round:3,reflection:'保留旧复习',referenceViews:[{source:'legacy-extension',snapshots:{},materialSnapshot:{reference_examples:{keep:true}}}]}];
          const r=await Store.flush();if(!r.ok||r.pending)throw Error('fixture durable save failed');
          return JSON.parse(JSON.stringify(c));
        }''')
        # Hold the original mother gate while its given SVG fully loads.
        page.evaluate('()=>{window.__nativeFlush=Store.flush;Store.flush=()=>new Promise(resolve=>window.__releasePhysicsGate=resolve);}')
        enter(page,KIDS[0]);page.wait_for_function('!!window.__releasePhysicsGate')
        panel=example_panel(page)
        check('pending durable-save gate leaves answer body absent',hidden(panel))
        check('given image is present during pending save',page.locator('[data-physics-stage="given"] img').count()==1)
        check('pending save has no solution image',page.locator('[data-physics-stage="solution"]').count()==0)
        page.evaluate('''async()=>{const r=await window.__nativeFlush();if(!r.ok||r.pending)throw Error('real flush failed');Store.flush=window.__nativeFlush;window.__releasePhysicsGate(r);}''')
        page.wait_for_selector('.worked-example')
        check('real IndexedDB flush permits solution display',page.locator('[data-physics-stage="solution"] img').count()==1)
        # Controlled failure follows the same actual reference panel path.
        page.evaluate("()=>{Store.flush=async()=>({ok:false,error:'Controlled browser save failure'});}")
        enter(page,KIDS[0],index=1);panel=example_panel(page)
        page.wait_for_function("Array.from(document.querySelectorAll('#view .reference-save-state')).some(n=>n.textContent.includes('Controlled browser save failure'))")
        check('failed save leaves answer and solution absent',hidden(panel) and page.locator('[data-physics-stage="solution"]').count()==0)
        page.evaluate('()=>{Store.flush=window.__nativeFlush;}')
        panel.locator('summary').click();page.wait_for_selector('.worked-example')
        check('failed reference can retry through native durable save',page.locator('[data-physics-stage="solution"] img').count()==1)
        # Actual readwrite transactions abort in the native browser. The old
        # durable snapshot must remain intact, and no reference may be shown.
        page.evaluate('''()=>{
          window.__nativeTransaction=IDBDatabase.prototype.transaction;
          IDBDatabase.prototype.transaction=function(...args){
            const tx=window.__nativeTransaction.apply(this,args);
            if(args[1]==='readwrite')queueMicrotask(()=>tx.abort());
            return tx;
          };
        }''')
        enter(page,'PHY-EM-0009',index=1);panel=example_panel(page)
        page.wait_for_function("Array.from(document.querySelectorAll('#view .reference-save-state')).some(n=>n.getAttribute('role')==='alert')")
        check('aborted native IndexedDB transaction keeps answer and solution absent',hidden(panel) and page.locator('[data-physics-stage="solution"]').count()==0)
        durable=page.evaluate('''()=>new Promise((resolve,reject)=>{
          const r=indexedDB.open('potential-conductors-native-20261006.records.v2');
          r.onsuccess=()=>{const db=r.result,tx=db.transaction('state','readonly'),q=tx.objectStore('state').get('current');
            q.onsuccess=()=>{resolve(JSON.parse(q.result));db.close();};q.onerror=()=>reject(q.error);};r.onerror=()=>reject(r.error);
        })''')
        check('aborted write leaves new conductor-grounding answer contact out of the durable snapshot',not durable.get('subjectLearning',{}).get('physics',{}).get('contexts',{}).get('PHY-EM-0009',{}).get('exposures',{}).get('PHY-EM-0009-practice'))
        page.evaluate('()=>{IDBDatabase.prototype.transaction=window.__nativeTransaction;}')
        panel.locator('summary').click();page.wait_for_selector('.worked-example')
        check('native aborted transaction recovers through explicit gate retry',page.locator('[data-physics-stage="solution"]').count()==1)
        # Concept source fields can themselves disclose known answers. This
        # batch keeps them with the authored text inside the same durable gate.
        page.evaluate('()=>{window.__conceptGateResolvers=[];Store.flush=()=>new Promise(resolve=>window.__conceptGateResolvers.push(resolve));}')
        enter(page,'PHY-EM-0005',stage='concepts')
        page.wait_for_function('window.__conceptGateResolvers.length===2')
        gate=page.locator('#view details').filter(has=page.locator('summary').filter(has_text=re.compile('^加载深入讲解')))
        check('pending concept gate omits original formulas and authored reasoning',hidden(gate) and page.locator('.formula-box,.concept-block').count()==0)
        page.evaluate('''async()=>{const r=await window.__nativeFlush();if(!r.ok||r.pending)throw Error('concept durable flush failed');Store.flush=window.__nativeFlush;window.__conceptGateResolvers.forEach(resolve=>resolve(r));}''')
        page.wait_for_selector('.concept-block')
        mother=page.evaluate("SCIENCE_GUIDES.guides['PHY-EM-0005'].concept_reference_examples[0]")
        check('potential concept keeps an explicit partial mother contact',mother['scope']=='partial-answer' and bool(mother['detail']))
        page.evaluate('()=>{window.__requiredFigureResolvers=[];Store.flush=()=>new Promise(resolve=>window.__requiredFigureResolvers.push(resolve));}')
        enter(page,'PHY-EM-0007',index=1);panel=example_panel(page)
        page.wait_for_function('window.__requiredFigureResolvers.length===1 && document.querySelector("[data-physics-key=em07-e2-given] img").naturalWidth===900')
        check('given plate voltage and separation fully render while the answer is pending',hidden(panel) and page.locator('[data-physics-key="em07-e2-given"]').is_visible())
        fallback=page.locator('[data-physics-key="em07-e2-given"] p.hint').text_content()
        check('given fallback contains plate conditions without the field result', '100' in fallback and '0.020' in fallback and '5.0' not in fallback and '5000' not in fallback)
        page.locator('[data-physics-key="em07-e2-given"]').scroll_into_view_if_needed()
        page.screenshot(path=str(OUT/'pending-parallel-plates-given.png'))
        page.evaluate('''async()=>{const r=await window.__nativeFlush();if(!r.ok||r.pending)throw Error('required figure flush failed');Store.flush=window.__nativeFlush;window.__requiredFigureResolvers.forEach(resolve=>resolve(r));}''')
        page.wait_for_selector('.worked-example')
        for kid in KIDS:
            for index in (0,1):
                enter(page,kid,index=index);page.wait_for_selector('.worked-example')
                check(kid+': one complete selected example '+str(index+1),page.locator('.worked-example').count()==1)
                check(kid+': eight complete steps '+str(index+1),page.locator('.worked-steps > li').count()==8)
                check(kid+': three current course stages '+str(index+1),page.locator('nav.science-mode button').all_text_contents()==['01 讲明白','02 看怎么用','03 自己做'])
                page.wait_for_function('Array.from(document.querySelectorAll(".physics-kinematics-figure img")).every(img=>img.complete&&img.naturalWidth>0)')
                figures=page.locator('.physics-kinematics-figure').evaluate_all('''nodes=>nodes.map(n=>({key:n.dataset.physicsKey,stage:n.dataset.physicsStage,
                  naturalWidth:n.querySelector('img').naturalWidth,alt:n.querySelector('img').alt,
                  asset:n.querySelector('img').getAttribute('src'),fallback:n.querySelector('p.hint').textContent}))''')
                check(kid+': exactly matching given and solution '+str(index+1),sorted(f['stage'] for f in figures)==['given','solution'])
                for f in figures:
                    check('actual image rendered with full staged fallback '+f['key'],f['naturalWidth']==900 and f['alt']==f['fallback'])
                    report['figures'].append(f)
                scopes=page.evaluate('''({kid,index})=>{
                  const g=SCIENCE_GUIDES.guides[kid],a=SubjectLearning.get('physics'),view=a.context(kid).referenceViews.find(v=>v.source==='example:guide:'+index);
                  const strip=rows=>rows.map(({sourceLesson,sourceRound,source,...edge})=>edge);
                  return !!view&&JSON.stringify(strip(view.sameQuestionExposures||[]))===JSON.stringify(g.example_same_question_exposures[index])&&JSON.stringify(strip(view.crossQuestionExposures||[]))===JSON.stringify(g.example_cross_question_exposures[index]);
                }''',{'kid':kid,'index':index})
                check(kid+': native same and cross receipts preserve this example’s scopes '+str(index+1),scopes)
                if kid=='PHY-EM-0005' and index==0:
                    page.locator('.worked-construction').scroll_into_view_if_needed();page.screenshot(path=str(OUT/'desktop-potential.png'))
            enter(page,kid,stage='concepts')
            page.wait_for_function('document.querySelectorAll(".concept-block").length===8')
            check(kid+': concurrent concept and diagram saves finish without a spurious retry',page.locator('#view .reference-save-state[role=alert]').count()==0)
            check(kid+': all eight concepts present',page.locator('.concept-block').count()==8)
            check(kid+': authored recap is present after concept save',page.locator('.concept-recap li').count()==page.evaluate('(kid)=>SCIENCE_GUIDES.guides[kid].recap.length',kid))
            enter(page,kid,stage='practice')
            page.wait_for_selector('.physics-question')
            check(kid+': voluntary practice starts with one original question',page.locator('.physics-question').count()==1)
            page.get_by_role('button',name='再展开一道原题',exact=True).click()
            page.wait_for_function('document.querySelectorAll(".physics-question").length===2')
            check(kid+': two unchanged voluntary practice questions',page.locator('.physics-question').count()==2)
            check(kid+': practice contains no solution stage',page.locator('[data-physics-stage="solution"]').count()==0)
        page.evaluate('''()=>{
          const a=SubjectLearning.get('physics'),q=a.question('PHY-EM-0005','PHY-EM-0005-practice');
          const p=Papers.import({subject:'physics',title:'Native synthetic potential/conductors paper',year:2026,kind:'original',source:'Synthetic native QA',minutes:5,total:1,questions:[{...q,points:1}]}).paper;
          const run=Papers.start(p.id).attempt;run.drafts[q.id]='Synthetic written reasoning';const r=Papers.submit(run.id);if(!r.ok)throw Error(r.reason);
          window.__nativePaperId=p.id;window.__nativePaperRun=run.id;window.__paperGateResolvers=[];
          Store.flush=()=>new Promise(resolve=>window.__paperGateResolvers.push(resolve));
          Store.get().ui.paperId=p.id;Store.get().ui.paperAttempt=run.id;App.go('paperStudy');
        }''')
        page.wait_for_function('window.__paperGateResolvers.length===1')
        paper_gate=page.locator('#view details').filter(has=page.locator('summary').filter(has_text=re.compile('^加载本题解析')))
        check('submitted paper omits its answer DOM until native durable save',hidden(paper_gate) and page.locator('[data-physics-key="em05-e2-given"]').count()==1)
        page.evaluate('''async()=>{const r=await window.__nativeFlush();if(!r.ok||r.pending)throw Error('paper answer durable flush failed');Store.flush=window.__nativeFlush;window.__paperGateResolvers.forEach(resolve=>resolve(r));}''')
        page.wait_for_function('document.querySelector("#view .reference-save-state").hidden')
        check('submitted paper saves an explicit core receipt and remains an ungraded open answer',page.evaluate("Papers.state().attempts[window.__nativePaperRun].referenceViews[0].sameQuestionExposures[0].scope==='core-answer' && Papers.state().attempts[window.__nativePaperRun].responses['PHY-EM-0005-practice'].correct===null"))
        page.evaluate('''()=>{
          const a=SubjectLearning.get('physics'),source=a.question('PHY-EM-0005','PHY-EM-0005-check'),q=a.question('PHY-EM-0005','PHY-EM-0005-practice');
          Remediation.ensure('NATIVE-SYNTHETIC-POTENTIAL-CONDUCTORS-REMEDY','physics',source,{kind:'paper',title:'Synthetic native QA',attempt:window.__nativePaperRun,paper:window.__nativePaperId});
          const pool=LearningEvidence.pool;LearningEvidence.pool=()=>[q];const r=Remediation.start('NATIVE-SYNTHETIC-POTENTIAL-CONDUCTORS-REMEDY');LearningEvidence.pool=pool;if(!r.ok)throw Error(r.reason);
          StudyUI.openRemedy('NATIVE-SYNTHETIC-POTENTIAL-CONDUCTORS-REMEDY');window.__remedyGateResolvers=[];Store.flush=()=>new Promise(resolve=>window.__remedyGateResolvers.push(resolve));
        }''')
        remedy_gate=page.locator('#view details').filter(has=page.locator('summary').filter(has_text=re.compile('^查看答案与讲解$'))).last
        remedy_gate.locator('summary').click();page.wait_for_function('window.__remedyGateResolvers.length===1')
        check('active remediation answer stays empty while its native save is pending',hidden(remedy_gate) and page.locator('[data-physics-key="em05-e2-given"]').count()==1)
        page.evaluate('''async()=>{const r=await window.__nativeFlush();if(!r.ok||r.pending)throw Error('remedy answer durable flush failed');Store.flush=window.__nativeFlush;window.__remedyGateResolvers.forEach(resolve=>resolve(r));}''')
        page.wait_for_function('Remediation.state()["NATIVE-SYNTHETIC-POTENTIAL-CONDUCTORS-REMEDY"].referenceViews.length===1 && Array.from(document.querySelectorAll("#view .reference-save-state")).every(n=>n.hidden)')
        check('remediation answer has a durable core receipt',page.evaluate('Remediation.state()["NATIVE-SYNTHETIC-POTENTIAL-CONDUCTORS-REMEDY"].referenceViews[0].sameQuestionExposures[0].scope==="core-answer"'))
        page.set_viewport_size({'width':390,'height':844});enter(page,'PHY-EM-0007',index=0);page.wait_for_selector('.worked-example')
        check('mobile viewport has no document horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        scroll=page.locator('[data-physics-stage="solution"] [role="region"]')
        check('narrow diagram has a contained keyboard-focusable scroll region',scroll.get_attribute('tabindex')=='0' and scroll.evaluate('(n)=>n.scrollWidth>n.clientWidth'))
        scroll.scroll_into_view_if_needed();page.screenshot(path=str(OUT/'mobile-projection.png'))
        scroll.focus()
        for _ in range(25):scroll.press('ArrowRight')
        page.wait_for_function('document.querySelector("[data-physics-stage=solution] [role=region]").scrollLeft>0')
        check('mobile diagram right side is reachable by keyboard without page overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        page.screenshot(path=str(OUT/'mobile-projection-right.png'))
        # Reload the catalog so reopening the active course does not legitimately
        # refresh its teaching.updatedAt before the full stored-state comparison.
        page.evaluate("()=>{App.go('courses');}")
        state=page.evaluate('''async()=>{const r=await Store.flush();if(!r.ok||r.pending)throw Error('final flush failed');return JSON.parse(JSON.stringify(SubjectLearning.get('physics').state()));}''')
        page.reload(wait_until='load');page.wait_for_function('window.StorageDB && StorageDB.active() && window.SubjectLearning')
        restored=page.evaluate('JSON.parse(JSON.stringify(SubjectLearning.get("physics").state()))')
        if restored!=state:
            (OUT/'state-before-reload.json').write_text(json.dumps(state,ensure_ascii=False,indent=2)+'\n')
            (OUT/'state-after-reload.json').write_text(json.dumps(restored,ensure_ascii=False,indent=2)+'\n')
        check('entire physics learning state survives native IndexedDB reload',restored==state)
        check('same and cross scope receipts survive native reload',any(v.get('sameQuestionExposures') for c in restored['contexts'].values() for v in c.get('referenceViews',[])) and any(v.get('crossQuestionExposures') for c in restored['contexts'].values() for v in c.get('referenceViews',[])))
        old=restored['contexts']['PHY-MECH-0038']
        check('old answers drafts history and unknown fields survive new contacts',all(old[key]==value for key,value in legacy.items() if key not in ('exposures','exposureQuestions','referenceViews')))
        check('reference reading creates no objective attempt or mastery',page.evaluate('Store.get().question_attempts.length===0 && Object.keys(Store.get().masteryEvidence).length===0'))
        page.evaluate("()=>{LearningUI.openCourse('physics','PHY-EM-0007');}")
        page.wait_for_selector('.worked-example')
        check('saved example position resumes through the unified course entry',page.locator('[data-physics-stage="given"]').get_attribute('data-physics-key')=='em07-e1-given')
        check('all twenty distinct staged assets were rendered',len({f['key'] for f in report['figures']})==20)
        check('no uncaught application or renderer exception',not report['page_errors'])
        context.close();browser.close()
        report['passed']=True
except Exception as error:
    report['passed']=False;report['error']=str(error)
    report['status']='blocked' if not report['native_browser'] else 'failed'
    raise
finally:
    if server is not None:
        server.shutdown();server.server_close()
    (OUT/'native-browser.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'passed':report.get('passed',False),'checks':len(report['checks']),'report':str(OUT/'native-browser.json')},ensure_ascii=False))
