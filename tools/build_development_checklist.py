#!/usr/bin/env python3
"""Read-only source inventory. Never equate field presence with teaching/assessment acceptance."""
import argparse, collections, hashlib, json, re
from pathlib import Path
SUBJECTS={'english':('英语','knowledgeBase'),'math':('数学','math'),'physics':('物理','physics'),'chemistry':('化学','chemistry'),'biology':('生物','biology')}
PAUSED=('VOC-','LISTEN-')
HISTORICAL_QA='HISTORICAL_LIMITED_QA_NOT_REVALIDATED'
FOCUSED_QA='FOCUSED_QA_PASSED'
QA_STATUSES=('LIMITED_QA_PASSED',FOCUSED_QA,HISTORICAL_QA)
def evidence_label(e):
    return {HISTORICAL_QA:'历史有限QA（本候选未重验）',FOCUSED_QA:'本候选聚焦QA通过（非全量）','LIMITED_QA_PASSED':'有限QA通过（仍有待核）'}[e['status']]
def evidence_link(e):
    return ('https://github.com/zzz1465720680/gaokao-ai-learning-system/blob/'+e['historical_baseline_commit']+'/'+e['evidence_path']) if e['status']==HISTORICAL_QA else '../../'+e['evidence_path']

def load(root,name):
    p=root/'js/data'/f'{name}.js'
    return json.loads(re.split(r'window\.\w+\s*=\s*',p.read_text(encoding='utf-8'),maxsplit=1)[1].strip().rstrip(';'))
def nonempty(v):return bool(v.strip()) if isinstance(v,str) else bool(v)
def walk(v,path=''):
    if isinstance(v,dict):
        for k,x in v.items():
            p=f'{path}/{k}'
            if k in ('diagram','diagrams','anatomy','sentence_maps') and nonempty(x):yield p
            yield from walk(x,p)
    elif isinstance(v,list):
        for i,x in enumerate(v):yield from walk(x,f'{path}/{i}')
def read_review_evidence(root, relative_path):
    """Import explicit bounded review declarations, fail closed on stale/missing evidence.

    JSON: {"schema_version":"1.0", "entries":[{
      "knowledge_id":"SUBJECT-ID", "status":"LIMITED_QA_PASSED",
      "evidence_path":"docs/reviews/report.md", "evidence_sha256":"...",
      "source_sha256":{"js/data/file.js":"..."},
      "passed_checks":["specific check and result"],
      "pending_checks":["real-browser execution", "teacher review"],
      "boundaries":["Not whole-subject certification or learner mastery"]}]}
    The generator verifies identity/hashes; it does not itself rerun declared QA.
    """
    if not relative_path:return {},{},{}
    def source(path):
        p=(root/path).resolve()
        if not p.is_relative_to(root.resolve()):raise ValueError('Evidence paths must stay within repository')
        return p
    p=source(relative_path);d=json.loads(p.read_text(encoding='utf-8'))
    if d.get('schema_version')!='1.0':raise ValueError('Unsupported evidence schema')
    reviews={};modules={};hashes={relative_path:hashlib.sha256(p.read_bytes()).hexdigest()}
    for e in d.get('entries',[])+d.get('modules',[]):
        is_module='module_id' in e
        kid=e['module_id'] if is_module else e['knowledge_id']
        target=modules if is_module else reviews
        if kid in target or e.get('status') not in QA_STATUSES:raise ValueError('Duplicate ID or unsupported review status')
        if not all(e.get(k) for k in ('evidence_path','evidence_sha256','source_sha256','passed_checks','pending_checks','boundaries')):raise ValueError('Review must specify evidence, checked source hashes, passed checks, pending checks and boundaries')
        checked=[(e['evidence_path'],e['evidence_sha256']),*e['source_sha256'].items()]
        if e['status']==HISTORICAL_QA:
            if not re.fullmatch(r'[0-9a-f]{40}',e.get('historical_baseline_commit','')) or e.get('historical_status') not in ('LIMITED_QA_PASSED',FOCUSED_QA):
                raise ValueError('Historical evidence requires an exact commit and original limited/focused-QA status')
            for path,expected in checked:
                source(path)  # Still reject path escapes; hashes describe the immutable historical commit, not live files.
                if not re.fullmatch(r'[0-9a-f]{64}',expected):raise ValueError('Invalid historical SHA256')
            target[kid]=e
            continue
        for path,expected in checked:
            actual=hashlib.sha256(source(path).read_bytes()).hexdigest()
            if actual!=expected:raise ValueError('Stale review evidence/source hash: '+path)
            hashes[path]=actual
        target[kid]=e
    return reviews,hashes,modules

def build(root,out,base,local_pending,review_evidence=None,integration_baseline=None):
    reviews,review_hashes,modules=read_review_evidence(root,review_evidence)
    if set(local_pending)&set(reviews):raise ValueError("A point cannot be pending and reviewed in the same inventory")
    out.mkdir(parents=True,exist_ok=True)
    co=load(root,'courseContent'); en=load(root,'teachingGuides'); sc=load(root,'scienceGuides'); contracts=load(root,'taskContracts'); materials=load(root,'learningMaterials'); days=load(root,'dailyPlans')['days']
    plan={}; plan_index={}
    for day in days:
        for b in day['blocks']:
            for t in b['tasks']:plan_index[t['id']]={'date':day['date'],'day':day['day'],'title':t['text'],'block_kind':b.get('kind')}
    for tid in plan_index:
        c=contracts.get(tid,{})
        if tid in co['day_bindings']:
            b=co['day_bindings'][tid];ids=list(b.get('knowledge_ids',[])); origin='courseContent.day_bindings'
            if b['kind']=='materials':
                ids=[]
                for mid in b.get('material_ids',[]):
                    m=co['materials'].get(mid,{});ids+=m.get('knowledge_ids',[])
                    ids += [co['questions'][q].get('knowledge_id') for q in m.get('question_ids',[]) if q in co['questions']]
        elif tid in materials and c.get('generation_method') not in ('explicit_word_rows','due_word_review','vocab_probe'):
            ids=materials[tid].get('knowledge_ids',[]);origin='learningMaterials'
        else:ids=c.get('knowledge_ids',[]);origin='taskContracts'
        plan[tid]={'knowledge_ids':sorted(set(k for k in ids if k)),'binding_source':origin,**plan_index[tid]}
    byid=collections.defaultdict(list)
    for tid,p in plan.items():
        for kid in p['knowledge_ids']:byid[kid].append(tid)
    historical=json.loads((root/'docs/curriculum/outline-progress-20261002.json').read_text())
    bounded=collections.defaultdict(list)
    for item in historical.get('completed_bounded_improvements',[]):
        for kid in item.get('point_ids',[]):bounded[kid].append(item)
    rows=[];hashes={}; consumed=['courseContent','teachingGuides','scienceGuides','taskContracts','learningMaterials','dailyPlans']
    for sid,(name,filename) in SUBJECTS.items():
        d=load(root,filename);consumed.append(filename);cards=d.get('cards',d.get('entries',[]));lessons={x['id']:x for x in (co['lessons'] if sid=='english' else d['lessons'])};qs=co['questions'] if sid=='english' else d['questions'];guides=en['guides'] if sid=='english' else sc['guides'];names={m['id']:m['name'] for m in d.get('modules',[])}
        if sid=='english':names={'A':'独立词汇','B':'语法','C':'阅读','D':'完形','E':'语法填空','F':'写作','G':'听力','H':'策略','I':'综合'}
        for card in cards:
            kid=card['id'];lesson=lessons.get(kid,{});guide=guides.get(kid,{});paused=sid=='english' and kid.startswith(PAUSED);issues=[]
            for f in ['what','why','rules','conditions']:
                if not nonempty(card.get(f)):issues.append('empty_card_'+f)
            ex=card.get('examples',[])
            if not ex:issues.append('no_source_examples')
            for i,e in enumerate(ex):
                if not nonempty(e.get('analysis')):issues.append(f'example_{i}_no_analysis')
                if not nonempty(e.get('en')) and not nonempty(e.get('zh')):issues.append(f'example_{i}_no_prompt')
            if not lesson:issues.append('no_lesson')
            qids=list(dict.fromkeys(lesson.get('question_ids',[])+lesson.get('extension_ids',[])))
            for q in qids:
                if q not in qs:issues.append('unresolved_question:'+q)
            qrows=[{'id':q,'stage':qs[q].get('stage'),'purpose':qs[q].get('purpose'),'verification_status':qs[q].get('verification_status'),'review_status':qs[q].get('review_status'),'grading':qs[q].get('grading'),'review':qs[q].get('review')} for q in qids if q in qs]
            # Only explicit independent review evidence + accepted status can pass this inventory gate.
            validated=[q['id'] for q in qrows if q['verification_status'] in ('CONTENT_REVIEWED','PILOT_APPROVED') and q['review'] and (q['purpose'] in ('ASSESSMENT','EXAM_SIMULATION') or q['stage'] in ('assessment','check'))]
            gexamples=guide.get('examples',[]); steps=sum(len(e.get('steps',[])) for e in gexamples);diagram_paths=list(walk(guide)); pointsource=f'js/data/{filename}.js';guidesource='js/data/teachingGuides.js' if sid=='english' else 'js/data/scienceGuides.js'
            rows.append({'subject':sid,'id':kid,'title':card['nameCn'],'module_id':card['module'],'module_name':names.get(card['module'],card['module']),'level':card.get('level'),'development_scope':'paused_external_learning' if paused else 'active','source_acceptance_status':reviews[kid]['status'] if kid in reviews else ('LOCAL_INTEGRATION_PENDING_VALIDATION' if kid in local_pending else 'CURRENT_SOURCE_INVENTORY_ONLY'),'bounded_review_evidence':reviews.get(kid),'basic_card':{'present':True,'structural_issues':issues,'source_example_count':len(ex)},'teaching':{'guide_present':bool(guide),'guide_status':'structured_guide_present_not_adequacy_certified' if guide else 'basic_card_only','worked_example_count':len(gexamples),'worked_step_count':steps,'supplemental_example_count':len(en.get('example_supplements',{}).get(kid,[])) if sid=='english' else 0,'guide_human_reviewed':guide.get('human_reviewed'),'diagram_field_paths':diagram_paths,'diagram_render_acceptance':'not_run_by_this_inventory','independent_content_acceptance':'not_certified_by_this_inventory'},'assessment':{'lesson_question_count':len(qrows),'questions':qrows,'explicitly_reviewed_independent_test_ids':validated,'status':'explicit_metadata_present_requires_exposure_runtime_check' if validated else 'no_accepted_independent_test_evidence_in_lesson_questions','scope':'lesson-linked questions only; separate legacy questionBank and runtime selection require their own gate; test/check labels and self-report are not mastery'},'task_plan':{'daily_plan_task_ids':byid[kid],'daily_plan_applicability':'historical_english_fixed_day_plan' if sid=='english' else 'not_applicable_science_has_own_learning_routes','daily_plan_mapping':('static_binding_present_not_runtime_ready' if byid[kid] else 'no_static_daily_binding') if sid=='english' else 'NOT_APPLICABLE_ENGLISH_ONLY_FIXED_DAY_PLAN','lesson_step_count':len(lesson.get('tasks',[])),'lesson_steps_are_daily_plan':False,'pause_conflict_task_ids':byid[kid] if paused else []},'syllabus':{'current_catalog_entry':True,'official_coverage_certification':False,'historical_bounded_improvements':bounded[kid],'alignment_status':'bounded_prior_evidence_only' if bounded[kid] else 'official_item_mapping_not_established_here'},'source':{'card_file':pointsource,'card_selector':f"{'entries' if sid=='english' else 'cards'}[id={kid}]",'lesson_file':'js/data/courseContent.js' if sid=='english' else pointsource,'lesson_selector':f'lessons[id={kid}]','guide_file':guidesource if guide else None,'guide_selector':f'guides.{kid}' if guide else None},'next_acceptance_steps':([] if paused else (['inspect_teaching_depth'] if not guide else ['independent_teaching_content_review'])+((['verify_daily_runtime_readiness'] if byid[kid] else ['decide_and_bind_daily_plan']) if sid=='english' else ['verify_subject_learning_route'])+['independent_assessment_and_exposure_gate','browser_render_and_progress_regression'])})
    unknown_reviews=set(reviews)-{r['id'] for r in rows}
    if unknown_reviews:raise ValueError('Unknown reviewed IDs: '+','.join(sorted(unknown_reviews)))
    hashes.update(review_hashes)
    for n in sorted(set(consumed)):
        p=root/'js/data'/f'{n}.js';hashes[str(p.relative_to(root))]=hashlib.sha256(p.read_bytes()).hexdigest()
    for runtime in ['js/core/curriculum_runtime.js','js/core/course_content.js','js/ui/teaching-diagrams.js']:
        p=root/runtime;hashes[runtime]=hashlib.sha256(p.read_bytes()).hexdigest()
    p=root/'docs/curriculum/outline-progress-20261002.json';hashes[str(p.relative_to(root))]=hashlib.sha256(p.read_bytes()).hexdigest()
    summary={}
    for sid in SUBJECTS:
        rs=[r for r in rows if r['subject']==sid];active=[r for r in rs if r['development_scope']=='active']
        summary[sid]={'catalog_points':len(rs),'active_points':len(active),'paused_points':len(rs)-len(active),'structural_issue_points':sum(bool(r['basic_card']['structural_issues']) for r in rs),'guides':sum(r['teaching']['guide_present'] for r in active),'worked_examples':sum(r['teaching']['worked_example_count'] for r in active),'worked_steps':sum(r['teaching']['worked_step_count'] for r in active),'points_with_diagram_fields':sum(bool(r['teaching']['diagram_field_paths']) for r in active),'daily_plan_applicability':'historical_english_fixed_day_plan' if sid=='english' else 'not_applicable_science_has_own_learning_routes','active_points_with_daily_binding':sum(bool(r['task_plan']['daily_plan_task_ids']) for r in active) if sid=='english' else None,'active_points_without_daily_binding':[r['id'] for r in active if not r['task_plan']['daily_plan_task_ids']] if sid=='english' else [],'accepted_independent_test_evidence_points':sum(bool(r['assessment']['explicitly_reviewed_independent_test_ids']) for r in active)}
    # Current guide gaps must come from this inventory, never historical outline prose.
    english_module_guide_inventory={}
    for mod in dict.fromkeys(r['module_id'] for r in rows if r['subject']=='english' and r['development_scope']=='active'):
        rs=[r for r in rows if r['subject']=='english' and r['module_id']==mod and r['development_scope']=='active']
        missing=[r['id'] for r in rs if not r['teaching']['guide_present']]
        english_module_guide_inventory[mod]={'module_name':rs[0]['module_name'],'active_points':len(rs),'guides':len(rs)-len(missing),'without_guide_count':len(missing),'without_guide_ids':missing,'worked_examples':sum(r['teaching']['worked_example_count'] for r in rs),'worked_steps':sum(r['teaching']['worked_step_count'] for r in rs),'scope':'Current structured-guide presence only; not adequacy or mastery certification'}
    route=modules.get('english-plan',{}).get('route_evidence',{})
    if route:
        expected=sorted(summary['english']['active_points_without_daily_binding'])
        if sorted(route.get('dynamic_supplemental_knowledge_ids',[]))!=expected:
            raise ValueError('Route evidence IDs do not match current active static-unbound inventory')
        if any(t not in plan or not any(k.startswith('VOC-') for k in plan[t]['knowledge_ids']) for t in route.get('fresh_vocabulary_filter_task_ids',[])):
            raise ValueError('Route evidence task IDs do not match static source')
    for r in rows:
        supplemental=r['id'] in route.get('dynamic_supplemental_knowledge_ids',[])
        r['task_plan']['supplemental_route_status']=(HISTORICAL_QA if modules.get('english-plan',{}).get('status')==HISTORICAL_QA else 'LIMITED_QA_PASSED_DYNAMIC_ROUTE') if supplemental else ('not_applicable_science_has_own_learning_routes' if r['subject']!='english' else 'not_in_this_supplemental_route')
        r['task_plan']['supplemental_route_module_id']='english-plan' if supplemental else None
        r['task_plan']['static_pause_binding_interpretation']='static_source_only_not_a_runtime_defect_verdict'
        if supplemental:
            r['next_acceptance_steps']=[('real_browser_supplemental_route_regression' if x=='decide_and_bind_daily_plan' else x) for x in r['next_acceptance_steps']]
    summary['english']['active_points_with_verified_dynamic_supplemental_route']=len(route.get('dynamic_supplemental_knowledge_ids',[]))
    summary['english']['static_unbound_does_not_mean_unreachable']=bool(route)
    summary['english']['dynamic_route_evidence_status']=modules.get('english-plan',{}).get('status','NOT_IMPORTED')
    ledger=[{'subject':s,'chat_reported_target':t,'status':'unrecovered_chat_report_not_accepted_current_source_delta','exact_ids_and_counts_verified':False,'required_action':'Search and compare baseline teaching and code first; recover exact artifact or rebuild bounded missing depth, then independent review and regression. Existing related cards/guides may already be present.'} for s,t in [('english','续写故事信息/段首（WRITE-0028已另列新编有限QA，不声称恢复遗失原文）；图表材料作文（WRITE-0038已另列新编有限QA，不声称恢复遗失原文）；段落逻辑组织；按对象提出建议（WRITE-0036已另列新编有限QA，不声称恢复遗失原文）'),('math','均值不等式适用条件；正弦定理两解'),('physics','全反射、临界角与光纤'),('chemistry','滴定初末读数、有效实验组、稀释与样品残留'),('biology','水盐平衡、ADH靶细胞与反应'),('app','学习入口从81课到37篇、草稿保存的聊天报告')]]
    report={'schema_version':'1.1','integration_baseline_commit':integration_baseline or modules.get('english-plan',{}).get('baseline_commit'),'module_status':modules,'english_route_evidence':route,'restoration_baseline_commit':base,'inventory_snapshot':'current local source with hashes, may include post-restoration edits; NOT the exact restoration commit tree','local_integration_pending_validation_ids':local_pending,'review_evidence_input':review_evidence,'limited_qa_passed_ids':sorted(k for k,e in reviews.items() if e['status']=='LIMITED_QA_PASSED'),'focused_qa_passed_ids':sorted(k for k,e in reviews.items() if e['status']==FOCUSED_QA),'historical_limited_qa_ids':sorted(k for k,e in reviews.items() if e['status']==HISTORICAL_QA),'current_candidate_full_regression_not_run':any(e.get('current_candidate_full_regression_not_run') for e in list(reviews.values())+list(modules.values())),'scope':'Deterministic current-source inventory, not complete official syllabus certification or learner mastery. All acceptance is evidence-scoped. No runtime tests executed by this generator.','target':{'year':2027,'province':'福建','combination':'物化生','textbooks':'unresolved','basis':'existing approved outline progress record; annual facts not re-verified by generator'},'source_sha256':hashes,'summary':summary,'daily_plan_mapping_method':'courseContent.day_bindings overrides taskContracts; materials bindings union material and linked-question knowledge IDs; otherwise legacy learningMaterials overrides contracts after vocabulary-route precedence. Static mapping does not prove runtime readiness or current-user scheduling.','daily_plan_bindings':plan,'paused_binding_interpretation':'Static source retained for history; consult english_route_evidence and module status for the verified scope/date. Historical filtering evidence is not a current rerun or a defect verdict.','paused_tasks_with_knowledge_bindings':{t:p for t,p in plan.items() if any(k.startswith(PAUSED) for k in p['knowledge_ids'])},'english_module_guide_inventory':english_module_guide_inventory,'historical_outline_remaining_unrecertified':historical.get('remaining',[]),'unrecovered_work_ledger':ledger,'rows':rows}
    (out/'development-checklist.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    lines=['# 五科统一开发与验收清单','','此表从当前源文件生成。知识卡、完整结构导学、独立合格检测、进入日计划、浏览器验收分别记账，不以深讲数量计算“整体完成率”。',f'恢复基线：`{base}`。本表读取当前本地源码（可含恢复后的改动），不是该提交的精确树。具体内容以 JSON 内 SHA-256 为准，后续补丁须重新生成。', ('本地待验收增量：'+', '.join(local_pending)+'。源码计数包含这些条目，但状态为 LOCAL_INTEGRATION_PENDING_VALIDATION。') if local_pending else '本次没有单列待集成状态；仅在下方显式列出的证据范围内记录有限QA通过，其余仍是库存确认。','目标：2027 福建物化生；教材版本未确定。当前目录不等于官方大纲全量认证。官方框架逐条映射仍须原始证据和审校；原记录中的局部改进不会自动关闭整条课标。','','## 当前源码库存','','|科目|目录/活跃/暂停|结构问题点|导学/示范/步骤|含图示字段的点|活跃日计划有/无绑定|课内独立合格检测证据点|','|---|---:|---:|---:|---:|---:|---:|']
    lines.insert(4, f"当前集成源码起点：{report['integration_baseline_commit']}；模块自身历史起点单独保留，当前本地QA不代表已提交到此起点。")
    if report['current_candidate_full_regression_not_run']:
        lines.insert(5,'当前候选未跑全量回归：仅显式标注的聚焦QA属于本候选；历史有限QA保留原提交与SHA，不视为当前重验。')
    for sid,s in summary.items():lines.append(f"|{SUBJECTS[sid][0]}|{s['catalog_points']}/{s['active_points']}/{s['paused_points']}|{s['structural_issue_points']}|{s['guides']}/{s['worked_examples']}/{s['worked_steps']}|{s['points_with_diagram_fields']}|{str(s['active_points_with_daily_binding'])+'/'+str(len(s['active_points_without_daily_binding'])) if sid=='english' else '不适用（学科路径）'}|{s['accepted_independent_test_evidence_points']}|")
    lines += ['','“导学”只确认 guides 对象存在；“图示”包括原生图数据、拆句图/结构字段，未验证实际渲染。基础卡无结构问题不代表内容全部正确。独立检测仅扫描该课 question_ids / extension_ids，未把旧题库自动认证；assessment/check 标签、STRUCTURE_OK、自评、已读都不算合格独立检测。','日计划绑定读取实际日期任务，按运行时优先级解析覆盖关系；不保证任务可运行、不代表用户已做。理科课内 tasks 是学习步骤，不是日期计划；本固定日期计划历史上只用于英语，理科应核各科学习路径，因此不能把理科0绑定解释为719个排课缺陷。词汇与听力暂停开发；静态绑定保留不等于运行时泄漏，已验证过滤与历史保留见下方模块证据。','','## 模块深度与日计划','','|科目/模块|点数|导学|仅基础卡|图示字段点|活跃无日期绑定|','|---|---:|---:|---:|---:|---:|']
    for sid in SUBJECTS:
        for mod in dict.fromkeys(r['module_name'] for r in rows if r['subject']==sid):
            rs=[r for r in rows if r['subject']==sid and r['module_name']==mod];g=sum(r['teaching']['guide_present'] for r in rs)
            lines.append(f"|{SUBJECTS[sid][0]}·{mod}|{len(rs)}|{g}|{len(rs)-g}|{sum(bool(r['teaching']['diagram_field_paths']) for r in rs)}|{str(sum(r['development_scope']=='active' and not r['task_plan']['daily_plan_task_ids'] for r in rs)) if sid=='english' else '不适用'}|")
    if reviews:
        lines += ['','## 有限范围验收（证据导入，本生成器未重跑测试）','']
        for kid,e in reviews.items():
            lines += [f"- {kid}：{evidence_label(e)}；[验收报告]({evidence_link(e)})。",('  - 历史记录（非本轮）：' if e['status']==HISTORICAL_QA else '  - 已通过：')+'；'.join(e['passed_checks']),'  - 仍待核：'+'；'.join(e['pending_checks']),'  - 边界：'+'；'.join(e['boundaries'])]
    if modules:
        lines += ['','## 本地模块完成状态（有限范围）','','以下为源文件哈希约束的已实施与程序QA，不代表独立教师复核、真实浏览器验收、全科完成或学习者掌握。']
        for mid,e in modules.items():
            lines += [f"- {mid}：{evidence_label(e)}；[报告]({evidence_link(e)})。",('  - 历史记录（非本轮）：' if e['status']==HISTORICAL_QA else '  - 已核：')+'；'.join(e['passed_checks']),'  - 待核：'+'；'.join(e['pending_checks']),'  - 边界：'+'；'.join(e['boundaries'])]
        if route:
            if modules.get('english-plan',{}).get('status')==HISTORICAL_QA:lines += ['','以下动态路线/过滤描述仅是原提交的历史验证，本候选未重跑对应套件。']
            lines += ['',f"英语新增动态补充入口覆盖{len(route['dynamic_supplemental_knowledge_ids'])}个活跃知识点；仍无静态日期绑定，不把动态入口计作新增日期任务。按前置条件逐课推荐，15分钟讲解安排不代表整课充分学会。",'暂停词汇的4个源任务已验证新任务过滤：'+', '.join(route['fresh_vocabulary_filter_task_ids'])+'。已开始/完成与草稿/作答历史保留；静态4项VOC与7项LISTEN绑定仍保留，不应据此称运行时泄漏。']
    lines += ['','## 英语计划边界','','活跃知识点无静态日计划绑定（'+str(len(summary['english']['active_points_without_daily_binding']))+'）：'+', '.join(summary['english']['active_points_without_daily_binding'])+'。','保留的静态源绑定（不是未修复运行时泄漏；VOC词汇'+str(sum(any(k.startswith('VOC-') for k in p['knowledge_ids']) for p in report['paused_tasks_with_knowledge_bindings'].values()))+'项；LISTEN听力'+str(sum(any(k.startswith('LISTEN-') for k in p['knowledge_ids']) for p in report['paused_tasks_with_knowledge_bindings'].values()))+'项；以实际下列ID为准）：']
    for tid,p in report['paused_tasks_with_knowledge_bindings'].items():lines.append(f"- {tid}（{p['date']}）：{', '.join(p['knowledge_ids'])}")
    lines += ['','## 大纲与仍待完成的层次','','当前英语导学缺口按本次源码统计；历史框架的其余待核范围未重新认证。导学存在不代表内容充分或独立检测通过。']
    selected=[english_module_guide_inventory[k] for k in ('F','H','I') if k in english_module_guide_inventory]
    lines.append('当前源码：'+'、'.join(f"{m['without_guide_count']}个{m['module_name']}知识点尚无完整结构导学（{m['guides']}/{m['active_points']}点有导学）" for m in selected)+'；这些知识点已有基础内容，不是空课。')
    for x in historical.get('remaining',[]):
        gap=x.get('actual_gap',x.get('state',''))
        if x.get('subject')=='english' and x.get('scope')=='写作与独立检测':
            # Keep the original historical row unchanged in JSON; do not present its old guide counts as current.
            _,separator,assessment=gap.partition('；')
            gap='当前导学数量见上方源码统计；历史独立检测待核（本次未重新认证）：'+(assessment if separator else '见原始框架记录。')
        lines.append(f"- {x.get('subject')} / {x.get('scope')}：{gap}")
    lines += ['','## 10月2日至3日聊天报告的未恢复工作','','这些是待核对的聊天描述，不是确认缺少的全部知识点，也不是已同步完成项。相关基础卡或较早导学可能已在当前基线；不得仅按关键词新建重复课，不沿用无法复核的夜间统计。']
    for x in ledger:lines.append(f"- {x['subject']}：{x['chat_reported_target']}。状态：未恢复增量，具体ID/数量/验收未确认。")
    lines += ['','## 下一位开发者如何接手','','1. 先核本分支最新提交与 JSON source_sha256；源文件变化后重跑本脚本。','2. 选一个明确知识点/界面问题，读 source 路径、旧例、旧题、导学、计划绑定和历史局部审阅记录。','3. 分开记录基础已有内容、真正缺少的讲解/示范/图示、独立检测和运行缺口；不要把缺深讲写成空课。','4. 保留原题ID与作答历史；已批准参考纠错须逐字段留证、升级版本并保留旧快照，不能声称全部答案不变。新增候选题维持待审状态；先独立内容复核，再浏览器与存储回归。','5. 完成状态须附提交、文件哈希、测试命令与结果；未跑/阻塞/延期各自明示。','6. 词汇、听力外部学习继续暂停；不改变既定暂停策略。','','逐知识点表：[development-checklist-inventory.md](development-checklist-inventory.md)。机器可读完整字段与任务编号：[development-checklist.json](development-checklist.json)。','','再生成：`python tools/build_development_checklist.py . docs/curriculum --baseline '+base+''.join(' --local-pending '+x for x in local_pending)+(' --review-evidence '+review_evidence if review_evidence else '')+(' --integration-baseline '+integration_baseline if integration_baseline else '')+'`。此命令仅写清单，不修改教学源码，不推送分支，不部署。']
    (out/'development-checklist.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    detail=['# 逐知识点开发库存','','验收口径见 [总览](development-checklist.md)。本表每行不是“完成”结论；卡/例/图仅表示结构存在。源码与精确selector、题目状态、具体任务ID见同目录JSON。']
    for sid in SUBJECTS:
        detail += ['',f'## {SUBJECTS[sid][0]}','','|ID / 知识点|模块|状态|基础例|导学/示范/步|图示字段|日期任务数|源码验收状态|检测验收|来源|','|---|---|---|---:|---:|---:|---:|---|---|---|']
        for r in [r for r in rows if r['subject']==sid]:
            t=r['teaching'];title=r['title'].replace('|','/');src=r['source']['card_file'];detail.append(f"|{r['id']} {title}|{r['module_name']}|{'暂停' if r['development_scope']!='active' else '活跃'}|{r['basic_card']['source_example_count']}|{int(t['guide_present'])}/{t['worked_example_count']}/{t['worked_step_count']}|{len(t['diagram_field_paths'])}|{str(len(r['task_plan']['daily_plan_task_ids'])) if sid=='english' else '不适用'}|{evidence_label(reviews[r['id']]) if r['id'] in reviews else ('本地增量待验收' if r['id'] in local_pending else '仅库存确认')}|{'有元数据仍待运行核' if r['assessment']['explicitly_reviewed_independent_test_ids'] else '未认证'}|[{src}](../../{src})|")
    (out/'development-checklist-inventory.md').write_text('\n'.join(detail)+'\n',encoding='utf-8')
    print(json.dumps(summary,ensure_ascii=False,indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('out',type=Path);p.add_argument('--baseline',required=True);p.add_argument('--local-pending',action='append',default=[]);p.add_argument('--integration-baseline',help='Current integration source baseline; historical module baselines remain unchanged');p.add_argument('--review-evidence',help='Repository-relative explicit bounded QA evidence JSON; stale hashes fail closed');a=p.parse_args();build(a.root,a.out,a.baseline,a.local_pending,a.review_evidence,a.integration_baseline)
