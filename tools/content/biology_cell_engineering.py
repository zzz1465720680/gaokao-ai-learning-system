"""Append the accepted BIO-TECH-0009/BIO-TECH-0010/BIO-TECH-0011/BIO-TECH-0012/BIO-TECH-0013 packet without rewriting current guides or source.

Only the frozen five-lesson source boundary is checked. The original six-panel
SVG is retained as evidence; runtime resources contain one selected stage only.
Region exposure tracks what the existing durable panels actually render.
"""
from copy import deepcopy
from pathlib import Path
import json,re,xml.etree.ElementTree as ET
HERE=Path(__file__).parent
ROOT=HERE.parents[1]
B=json.loads((HERE/'biology_cell_engineering_baseline.json').read_text())
KIDS=tuple(B['knowledge_ids'])
VERSION='biology-cell-engineering-five-20261006-v1'
CONTRACT='biology-cell-engineering-five-v1'
AUTHOR='docs/collaboration/submissions/biology-cell-engineering-five'


def load(path):return json.loads((ROOT/path).read_text())
def dataset(path):
    path=Path(path)
    if path.name=='scienceGuides.js' and (path.resolve().parents[2]/'content/science-module-registry.json').exists():
        from content_plugins.science_modules import read_science
        return read_science(path.resolve().parents[2])
    return json.loads(re.split(r'window\.\w+\s*=\s*',path.read_text(),1)[1].strip().rstrip(';'))
def union(*rows):return list(dict.fromkeys(q for row in rows for q in row))
def counts(guides):return [len(guides),sum(len(g['examples']) for g in guides.values()),sum(len(e['steps']) for g in guides.values() for e in g['examples'])]
def strongest(rows):
    out={}
    for r in rows:
        q=r['question_id']
        if q not in out:out[q]=deepcopy(r)
        else:
            if r['scope']=='core-answer':out[q]['scope']='core-answer'
            if r['detail'] not in out[q]['detail']:out[q]['detail']+='；'+r['detail']
    return list(out.values())

def edge(biology,qid,scope,detail):
    return {'question_id':qid,'knowledge_id':biology['questions'][qid]['knowledge_id'],'scope':scope,'detail':detail}

def region(biology,kid,rows):
    rows=strongest(rows)
    return {'question_ids':[r['question_id'] for r in rows],
        'same_question_exposures':[r for r in rows if r['knowledge_id']==kid],
        'cross_question_exposures':[r for r in rows if r['knowledge_id']!=kid]}

def author_edges(s,biology,area,index=None):
    rows=[]
    for r in s['exposure'][area]['reasons']:
        if index is not None and not r['locator'].startswith('/examples/'+str(index)+'/'):continue
        # Full worked example supplies its own answer. All other authored contacts
        # remain partial; a common concept or a key hint is not a full solution.
        scope='core-answer' if index is not None and r['question_id']==s['examples'][index]['question_id'] else 'partial-answer'
        rows.append(edge(biology,r['question_id'],scope,r['locator']+'：'+r['excerpt']+'；'+r['reason']))
    return rows

def visual(kid,index,stage,s,stage_rows):
    key=f'e{index+1}-{stage}';row=next(r for r in stage_rows if r['id']==key)
    fallback=row['summary']
    return {'kind':'biology-cell-engineering-stage','source':CONTRACT,'knowledge_id':kid,'example_index':index,'stage':stage,
        'asset':f'assets/diagrams/biology-cell-engineering-{kid}-{key}.svg','title':f'示范 {index+1} · '+{'question':'题设','analysis':'分析','conclusion':'结论'}[stage],
        'description':fallback,'source_stage':row['id'],'width':900}

def proposal_targets(r,qid):
    if 'target' in r:return qid+'.' in r['target']
    for key in ('locator','location'):
        if key in r:return r[key].startswith('original_questions/'+qid+'/')
    raise ValueError('Unrecognized correction proposal locator')

def converted_guide(kid,biology):
    s=load(f'{AUTHOR}/{kid}/lesson.json');review=load(AUTHOR+'/review.json')['lessons'][kid]
    stages=load(B['stage_manifest'])['lessons'][kid]
    if (s['knowledge_id'],s['status'],s['human_reviewed'])!=(kid,'AUTHOR_DRAFT',False):raise ValueError('Author identity changed')
    g={k:deepcopy(s[k]) for k in ('knowledge_id','title','status','human_reviewed','scope','pitfalls','recap','sources')}
    g.update(subject='biology',source_examples_first=True,persist_source_concepts=True,show_recap=True,
        neutral_stage_recap='先核对当前题的条件，再按自己的节奏看讲解或自愿练习。',
        concept_review=deepcopy(s['concepts']),source_boundary_proposals=deepcopy(review['correction_proposals']))
    g['scope']+=['来源边界：'+r['limits'] for r in s['sources']]
    g['scope']+=['原文修订建议（原题未改）：'+r['issue']+' '+r['proposal'] for r in review['correction_proposals']]
    regions={'concept':region(biology,kid,author_edges(s,biology,'concepts')+author_edges(s,biology,'other_text')),
        'diagram':region(biology,kid,[])}
    g['diagram']={'title':'图解跟随当前示范','description':'在“看怎么用”中先看当前题的题设图。保存该示范的实际接触后，再显示其分析与结论分图及对应文字。所有图均为原创教学示意，非显微照片，不按真实比例。','nodes':[],'review_question_ids':[]}
    g['examples']=[]
    for i,e in enumerate(s['examples']):
        q=biology['questions'][e['question_id']]
        if s['original_questions'][i]!=q or e['problem']!=q['prompt']:raise ValueError('Original question changed: '+q['id'])
        ex={k:deepcopy(e[k]) for k in ('question_id','problem','answer','assumptions','checks','transfer')}
        ex['original_question_context']=q.get('context','')
        ex.update(id=kid+'-worked-'+str(i+1),title='原题完整示范 '+str(i+1),question_preview=e['problem'])
        ex['steps']=[{'title':'前提与条件','body':'\n'.join(e['assumptions'])}]+[{'title':'步骤 '+str(j+1),'body':st} for j,st in enumerate(e['steps'])]
        ex['answer']+='\n自查：\n'+'\n'.join(e['checks'])
        ex['persist_question_preview']=any(r['question_id']!=q['id'] or r['kind']!='question-only' for r in stages[i*3]['exposures'])
        ex['biology_question_diagram']=visual(kid,i,'question',s,stages)
        ex['biology_analysis_diagram']=visual(kid,i,'analysis',s,stages)
        ex['biology_conclusion_diagram']=visual(kid,i,'conclusion',s,stages)
        ex['source_boundary_proposals']=[deepcopy(r) for r in review['correction_proposals'] if proposal_targets(r,e['question_id'])]
        rows=author_edges(s,biology,'examples',i)
        if q.get('context'):
            rows.append(edge(biology,s['original_questions'][1]['id'],'partial-answer','完整保留APPLY原context：同课基础情境，与迁移题部分条件相同，不展示其完整解答。'))
        for stage in stages[i*3:i*3+3]:
            for channel in ('exposures',):
                for r in stage[channel]:
                    rows.append(edge(biology,r['question_id'],'core-answer' if r['question_id']==q['id'] else 'partial-answer',stage['id']+'/'+channel+'：'+r['reason']))
        regions['example'+str(i)]=region(biology,kid,rows)
        g['examples'].append(ex)
    # Keep the legacy source worked example accessible at its existing identity.
    # It is not one of the two bank questions: contact with its shared context
    # or method is partial, and does not reveal either bank answer automatically.
    original=next(l for l in biology['lessons'] if l['id']==kid)['worked_examples']
    if len(original)!=1:raise ValueError('Legacy source example inventory changed')
    source_rows=[edge(biology,q['id'],'partial-answer','保留源例 source:0 的原文与解析，只提示本题背景/部分方法，不自动展示该题完整参考答案。') for q in s['original_questions']]
    regions['source0']=region(biology,kid,source_rows)
    g['source_example_snapshots']={'0':deepcopy(original[0]),'2':deepcopy(next(c for c in biology['cards'] if c['id']==kid)['examples'][1])}
    regions['source2']=region(biology,kid,[edge(biology,s['original_questions'][0]['id'],'core-answer','保留源卡第二例及原解析，为本课APPLY完整原参考。')])
    # Bounded display-derived supplement: source0 explicitly names the nuclear
    # donor genome and oocyte mitochondrial source; e1-analysis/conclusion show
    # the same complete T01 basis. Frozen author/stage declarations stay intact.
    # This applies only to these fully saved regions, never the question preview.
    if kid=='BIO-TECH-0013':
        target='Q-BIO-TECH-0013-T01'
        for name in ('source0','example0'):
            current=regions[name]
            rows=current['same_question_exposures']+current['cross_question_exposures']
            rows.append(edge(biology,target,'core-answer','实际完整展示来源：source:0 明确甲主要贡献核基因组、乙贡献细胞质及通常主要线粒体；整例0分析/结论原图明确甲核、乙主要线粒体。覆盖T01两问核心依据，仅这两个保存后区域升级；原题设阶段声明不改。'))
            regions[name]=region(biology,kid,rows)
    for prefix in ('concept','diagram'):
        r=regions[prefix]
        if prefix=='concept':g['concept_review_question_ids']=r['question_ids']
        for kind in ('same','cross'):g[prefix+'_'+kind+'_question_exposures']=r[kind+'_question_exposures']
    for prefix,n in (('example',2),):
        g[prefix+'_review_question_ids']=[regions[prefix+str(i)]['question_ids'] for i in range(n)]
        for kind in ('same','cross'):g[prefix+'_'+kind+'_question_exposures']=[regions[prefix+str(i)][kind+'_question_exposures'] for i in range(n)]
    g['source_review_question_ids']={i:regions['source'+i]['question_ids'] for i in ('0','2')}
    for kind in ('same','cross'):g['source_'+kind+'_question_exposures']={i:regions['source'+i][kind+'_question_exposures'] for i in ('0','2')}
    for i,e in enumerate(g['examples']):e['same_question_exposures']=deepcopy(g['example_same_question_exposures'][i])
    g['review_question_ids']=union(*(r['question_ids'] for r in regions.values()))
    for kind in ('same','cross'):g[kind+'_question_exposures']=strongest([e for r in regions.values() for e in r[kind+'_question_exposures']])
    g['source']='项目原创生物题，经作者独立内容复核及本批运行时接入；AUTHOR_DRAFT、人审未完成、原题修订建议保留。作者提交 '+B['author_head']+'。'+'；'.join(r['url'] for r in s['sources'])
    return g,regions

def validate(biology):
    source=load(B['source_snapshot']);cards={c['id']:c for c in biology['cards']};lessons={l['id']:l for l in biology['lessons']}
    for kid in KIDS:
        if source['lessons'][kid]['source_object']!={'card':cards[kid],'lesson':lessons[kid]}:raise ValueError('Frozen source changed: '+kid)
    for qid,q in source['questions'].items():
        if biology['questions'].get(qid)!=q:raise ValueError('Bounded exposure pool question changed: '+qid)

def extend_guides(data,biology):
    validate(biology)
    if counts(data['guides'])!=[data['meta'][k] for k in ('lessons','worked_examples','worked_steps')]:raise ValueError('Input metadata mismatch')
    if set(KIDS)&set(data['guides']):raise ValueError('Never replace a guide or apply twice')
    ready=set(data['guides']);cards={c['id']:c for c in biology['cards']}
    if not set(KIDS)<=set(biology['order']):raise ValueError('Accepted batch IDs missing from original order')
    for kid in KIDS:
        if not set(cards[kid]['prereq'])<=ready:raise ValueError('Unready prerequisite: '+kid)
        ready.add(kid)
    guides={kid:converted_guide(kid,biology)[0] for kid in KIDS};out=deepcopy(data);out['guides'].update(guides)
    out['version']+='+'+VERSION
    delta=counts(guides)
    for key,n in zip(('lessons','worked_examples','worked_steps'),delta):out['meta'][key]+=n
    out['meta']['outline_deepened_ids']+=list(KIDS)
    out['meta']['static_svg_diagrams']+=30
    out['meta']['recovery_scope']+=' 5 biology lessons append ten full original-question demonstrations and thirty single-stage SVG resources. Every input guide and the frozen original source remain; given diagrams never contain another stage, and example analysis/conclusion and fallback wait for durable exposure. Five legacy source demonstrations remain accessible and receive partial scoped receipts, not bank-answer disclosure.'
    out['biology_cell_engineering_extension']={'version':VERSION,'knowledge_ids':list(KIDS),'new_questions':0,'new_knowledge_points':0,'worked_examples':10,'worked_steps':delta[2],'preserved_source_examples':5,'static_svg_diagrams':30,'author_head':B['author_head'],'accepted_baseline_commit':B['baseline_commit'],'human_reviewed':False,'question_answer_corrections':[]}
    out['sources'].append({'id':VERSION,'supports':list(KIDS),'scope':'Frozen original questions, author files, review states and boundary proposals remain. Contact is not correctness, mastery or an independent attempt.'})
    return out

def build_assets(root=ROOT):
    ns='http://www.w3.org/2000/svg';ET.register_namespace('',ns)
    biology=dataset(root/'js/data/biology.js')
    for kid in KIDS:
        g,_=converted_guide(kid,biology);original=ET.parse(root/f'{AUTHOR}/{kid}/diagram.svg').getroot()
        for ex in g['examples']:
            for key in ('biology_question_diagram','biology_analysis_diagram','biology_conclusion_diagram'):
                v=ex[key];panel=original.find(f".//{{{ns}}}g[@id='{v['source_stage']}']")
                if panel is None:raise ValueError('Missing stage panel')
                rect=panel.find('{'+ns+'}rect');y=float(rect.attrib['y'])-8;height=float(rect.attrib['height'])+16
                svg=ET.Element('{'+ns+'}svg',{'viewBox':f'0 {y:g} 900 {height:g}','width':'900','height':f'{height:g}','role':'img','aria-labelledby':'title desc','font-family':'Noto Sans CJK SC, sans-serif','data-biology-stage':v['stage']})
                ET.SubElement(svg,'{'+ns+'}title',{'id':'title'}).text=v['title']
                ET.SubElement(svg,'{'+ns+'}desc',{'id':'desc'}).text=v['description']
                defs=original.find('{'+ns+'}defs')
                if defs is not None:svg.append(deepcopy(defs))
                svg.append(deepcopy(panel));dest=root/v['asset'];dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(ET.tostring(svg,encoding='utf-8')+b'\n')

def apply_current(root=ROOT):
    if (root/'content/science-module-registry.json').exists():
        from content_plugins.science_modules import apply_registered
        return apply_registered(root,'biology-cell-engineering-five')
    biology=dataset(root/'js/data/biology.js');before=dataset(root/'js/data/scienceGuides.js');out=extend_guides(before,biology)
    build_assets(root)
    (root/'js/data/scienceGuides.js').write_text('/* Generated by tools/build_teaching_guides.py; recovery scope is explicit. */\nwindow.SCIENCE_GUIDES = '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
    report=json.loads((root/'docs/recovery/teaching-build.json').read_text());report['science']=out['meta'];(root/'docs/recovery/teaching-build.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    (root/'tools/content/biology_cell_engineering_regions.json').write_text(json.dumps({'knowledge_ids':list(KIDS),'lessons':{kid:{'regions':converted_guide(kid,biology)[1]} for kid in KIDS}},ensure_ascii=False,indent=2)+'\n')
    return out

if __name__=='__main__':
    out=apply_current();print(json.dumps({'lessons':out['meta']['lessons'],'biology':sum(g['subject']=='biology' for g in out['guides'].values()),'new_steps':out['biology_cell_engineering_extension']['worked_steps']},indent=2))
