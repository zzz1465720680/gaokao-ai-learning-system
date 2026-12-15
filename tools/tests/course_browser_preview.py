from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,re,base64,shutil,os
ROOT=Path(__file__).resolve().parents[2]
out=ROOT/'docs/content';out.mkdir(parents=True,exist_ok=True);errors=[];report={}
with sync_playwright() as p:
    chromium=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('chromium-browser')
    browser=p.chromium.launch(**({'executable_path':chromium} if chromium else {}),headless=True)
    page=browser.new_page(viewport={'width':1440,'height':1000})
    page.on('pageerror',lambda e:errors.append(str(e)))
    # This container's browser blocks URL navigation. Test only offline DOM via supplied bytes.
    root=ROOT
    html=(root/'index.html').read_text()
    scripts=re.findall(r'<script src="([^"]+)"></script>',html)
    html=re.sub(r'<script src="[^"]+"></script>','',html)
    html=re.sub(r'<link[^>]+>','',html)
    page.set_content(html)
    page.add_style_tag(content=(root/'css/style.css').read_text()+'\n'+(root/'css/course-content.css').read_text())
    page.evaluate("window.__previewStorage={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>window.__previewStorage[k]||null,setItem:(k,v)=>window.__previewStorage[k]=v,removeItem:k=>delete window.__previewStorage[k]}})")
    for src in scripts:
        if src.startswith('js/core/storage_db.js'): continue
        page.add_script_tag(content=(root/src.split('?')[0]).read_text())
    page.evaluate("App.go('courses')")
    report['test_mode']='OFFLINE_DOM: browser URL navigation is blocked by administrator; no real-origin or Windows-launcher E2E test.'
    page.wait_for_selector('.course-tile')
    report['course_tiles']=page.locator('.course-tile').count()
    page.screenshot(path=str(out/'课程库_桌面.png'),full_page=False)
    page.get_by_role('searchbox',name='搜索课程').fill('定语从句')
    report['search_matches']=page.locator('.course-tile').count()
    page.locator('.course-tile').first.get_by_role('button',name='开始学习').click()
    report['study_title']=page.locator('#pageTitle').inner_text()
    report['rendered_practice']=page.locator('.course-question').count()
    page.screenshot(path=str(out/'课程学习_桌面.png'),full_page=False)
    q=page.locator('.course-question').first
    qid=q.get_attribute('data-question-id')
    answer=page.evaluate('(id)=>COURSE_CONTENT.questions[id].answer',qid)
    q.locator('textarea').fill(answer)
    q.get_by_role('button').click()
    report['feedback_correct']='本题答对' in page.locator('.course-question').first.inner_text()
    page.evaluate('Store.load();App.rerender()')
    report['reload_persisted']='本题答对' in page.locator('.course-question').first.inner_text()
    page.evaluate("CourseUI.open('M:CL-01-01')")
    page.wait_for_selector('audio')
    report['transcript_hidden']=not page.locator('.course-audio details').get_attribute('open')
    src=page.locator('audio').get_attribute('src')
    report['audio_relative_file_exists']=(root/src).is_file()
    data='data:audio/mpeg;base64,'+base64.b64encode((root/src).read_bytes()).decode()
    page.locator('audio').evaluate('(a,data)=>{a.src=data;return a.play()}',data)
    page.wait_for_timeout(1000)
    report['audio_playing']=page.locator('audio').evaluate('(a)=>({paused:a.paused,duration:a.duration,time:a.currentTime,error:a.error&&a.error.message})')
    # A real decoder check; not a human listening review.
    page.locator('audio').evaluate('(a)=>{a.currentTime=Math.max(0,a.duration-.2)}')
    page.wait_for_timeout(900)
    report['audio_end_recorded']=page.evaluate("CourseContent.audioState('M:CL-01-01','CL-01-01').ended||0")
    report['audio_src']=src
    page.screenshot(path=str(out/'听力学习_桌面.png'),full_page=False)
    page.evaluate("CourseUI.open('M:CW-01')")
    report['writing_has_rubric']='评价维度' in page.locator('#view').inner_text()
    report['writing_open_question_count']=page.locator('.course-question textarea').count()
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate("Store.get().ui.contentSearch='';Store.get().ui.contentModule='';App.go('courses')")
    page.wait_for_timeout(500)
    page.screenshot(path=str(out/'课程库_手机.png'),full_page=False)
    report['mobile_horizontal_overflow']=page.evaluate('document.documentElement.scrollWidth>innerWidth')
    # Exercise current-day local refresh UI without paid API calls.
    page.set_viewport_size({'width':1280,'height':900})
    page.evaluate("Store.get().settings.todayOverride='9';App.go('today')")
    page.get_by_role('button',name='加载本地补齐内容（保留已作答）').click()
    report['daily_local_opened']=page.locator('#pageTitle').inner_text()
    report['daily_readiness']=page.evaluate("Lesson.getLesson(9).tasks.filter(t=>t.content_revision).map(t=>({id:t.source_task_id,ready:t.readiness,questions:t.question_ids.length}))")
    # Render all actual routes to catch data shape problems, without submit or imported user data.
    report['all_context_render_failures']=page.evaluate("""()=>{const failures=[];for(const id of COURSE_CONTENT.lessons.map(x=>'K:'+x.id).concat(Object.keys(COURSE_CONTENT.materials).map(x=>'M:'+x))){try{Store.get().ui.contentContext=id;const n=Pages.courseStudy.render();if(!n||!n.querySelector('.course-question'))failures.push(id+':no-question');}catch(e){failures.push(id+':'+e.message)}}return failures}""")
    report['errors']=errors
    (out/'browser-test.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps(report,ensure_ascii=False,indent=2))
    browser.close()
