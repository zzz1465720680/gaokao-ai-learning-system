"""Read-only catalog completeness audit; not mathematical/teacher certification."""
import argparse,collections,datetime,hashlib,json,re
from pathlib import Path

def data(p):
    return json.loads(re.split(r'window\.\w+\s*=\s*',p.read_text(encoding='utf-8'),maxsplit=1)[1].strip().rstrip(';'))
def text(v):
    return bool(v.strip()) if isinstance(v,str) else bool(v)
def main(root,out):
    out.mkdir(parents=True,exist_ok=True);course=data(root/'js/data/courseContent.js');teaching=data(root/'js/data/teachingGuides.js');science=data(root/'js/data/scienceGuides.js')
    rows=[];fingerprints={}
    for sid,name in [('english','knowledgeBase'),('math','math'),('physics','physics'),('chemistry','chemistry'),('biology','biology')]:
        p=root/f'js/data/{name}.js';d=data(p);fingerprints[str(p.relative_to(root))]=hashlib.sha256(p.read_bytes()).hexdigest();cards=d.get('cards',d.get('entries',[]));cards=list(cards.values()) if isinstance(cards,dict) else cards;lessons={x['id']:x for x in (course['lessons'] if sid=='english' else d['lessons'])};qs=course['questions'] if sid=='english' else d['questions'];guides=teaching['guides'] if sid=='english' else science['guides'];ids={c['id'] for c in cards}
        for c in cards:
            kid=c['id'];l=lessons.get(kid);paused=sid=='english' and kid.split('-')[0] in ('VOC','LISTEN');issues=[]
            for field in ['what','why','rules','conditions']:
                if not text(c.get(field)):issues.append('empty_card_'+field)
                if isinstance(c.get(field),list) and any(not text(v) for v in c[field]):issues.append('blank_item_in_'+field)
            examples=c.get('examples',[])
            if not examples:issues.append('no_source_examples')
            for i,e in enumerate(examples):
                if not text(e.get('en')) and not text(e.get('zh')):issues.append(f'example_{i}_no_prompt')
                if not text(e.get('analysis')):issues.append(f'example_{i}_no_explanation')
            if not l:issues.append('no_lesson')
            else:
                for f in ['title','objectives']:
                    if not text(l.get(f)):issues.append('empty_lesson_'+f)
                for dep in l.get('prerequisites',[]):
                    if dep not in ids:issues.append('unresolved_prerequisite:'+dep)
                for qid in l.get('question_ids',[])+l.get('extension_ids',[]):
                    q=qs.get(qid)
                    if not q:issues.append('unresolved_question:'+qid);continue
                    if not text(q.get('prompt',q.get('stem'))):issues.append('empty_question_prompt:'+qid)
                    if not text(q.get('answer')):issues.append('empty_question_answer:'+qid)
                if sid=='english':
                    for mid in l.get('material_ids',[])+l.get('extension_material_ids',[]):
                        if mid not in course['materials']:issues.append('unresolved_material:'+mid)
            g=guides.get(kid);level=int(c.get('level',1));rows.append({'subject':sid,'id':kid,'title':c['nameCn'],'module':c['module'],'level':level,'paused_by_user':paused,'basic_structural_issues':issues,'source_example_count':len(examples),'has_deep_guide':bool(g),'deep_example_count':len(g.get('examples',[])) if g else 0,'depth_status':'paused' if paused else 'deep_guide' if g else 'basic_review_sufficient_candidate' if level<=1 else 'deeper_explanation_review_queue','content_correctness_review':'not_assessed_by_this_structural_audit'})
    summary={}
    for sid in ['english','math','physics','chemistry','biology']:
        r=[x for x in rows if x['subject']==sid];active=[x for x in r if not x['paused_by_user']];summary[sid]={'all_points':len(r),'active_points':len(active),'paused_points':len(r)-len(active),'active_points_with_structural_issues':sum(bool(x['basic_structural_issues']) for x in active),'deep_guides':sum(x['has_deep_guide'] for x in active),'medium_hard_without_deep_guide':sum(x['depth_status']=='deeper_explanation_review_queue' for x in active),'basic_without_deep_guide':sum(x['depth_status']=='basic_review_sufficient_candidate' for x in active)}
    report={'as_of_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'root':str(root),'scope':'Current catalog field and relationship validation only; no substantive content correctness, actual render, browser or teacher certification. Missing deep guides are not empty lessons. Paused VOC/LISTEN points are inventoried but excluded from active gaps. PDF/assets are outside this check.','summary':summary,'source_hashes':fingerprints,'rows':rows}
    (out/'catalog-completeness.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n', encoding='utf-8');print(json.dumps(summary,ensure_ascii=False,indent=2));print('issues',[(x['id'],x['basic_structural_issues']) for x in rows if not x['paused_by_user'] and x['basic_structural_issues']][:30])
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('out',type=Path);a=p.parse_args();main(a.root,a.out)
