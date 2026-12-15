"""Runtime projection of ten accepted v1 lessons; their frozen bytes stay intact."""
from copy import deepcopy
from pathlib import Path
import hashlib
import json
from content.chemistry_washing_answer_clarification import project_chemistry

ROOT = Path(__file__).resolve().parents[2]
B = json.loads(Path(__file__).with_name('chemistry_ten_baseline.json').read_text())
KIDS = tuple(B['submissions'])
VERSION = 'chemistry-ten-20261004-v1'
# Explicit per-source-lesson contacts. Scope is not inferred from topic overlap.
CROSS = {
 'CHEM-EXPT-0003': {
  'CHEM-EXPT-0001-APPLY-1': ('core-answer', '完全封闭产气或受热体系可升压破裂，应保留相容受控导气及尾气路径；只在概念/图解区出现。'),
  'CHEM-ELEM-0023-APPLY-2': ('partial-answer', '例2迁移指出液体上升不足以确认具体气体身份；未复述喷泉候选题的全部鉴别说明。')},
 'CHEM-EXPT-0004': {
  'CHEM-EXPT-0006-APPLY-2': ('core-answer', '最后相关水相处理后才作相容最终干燥，先干燥后水洗会重新引水，不能保证末端干燥。'),
  'CHEM-EXPT-0001-APPLY-1': ('partial-answer', '封堵产气出口会积气升压，需受控通路；本例固液常温，不覆盖加热体系的完整风险条件。')},
 'CHEM-EXPT-0005': {
  'CHEM-EXPT-0006-APPLY-2': ('partial-answer', '水相收集会使样品带入水蒸气，曾经处理不保证最终干燥；未完整给出原题的处理顺序。')},
 'CHEM-EXPT-0006': {
  'CHEM-ELEM-0023-APPLY-1': ('partial-answer', 'NH3接受质子成为NH4+的1:1依据已出现，未显示0.10 mol数值答案或假定弱碱完全电离。')},
 'CHEM-EXPT-0007': {
  'CHEM-EXPT-0022-APPLY-2': ('core-answer', '失效方法的阴性不能证明不存在，已知阳性用于验证方法有效，空白用于检查背景。'),
  'CHEM-EXPT-0006-APPLY-2': ('partial-answer', '水相处理重新引入水蒸气；此处主要分析原样来源归因，未完整重述最终干燥方案。'),
  'CHEM-EXPT-0005-APPLY-1': ('partial-answer', 'CO2存在物理溶解损失，不能当作零损失；未包含原题对NH3的完整比较。'),
  'CHEM-ELEM-0029-APPLY-2': ('partial-answer', '过量酸性气体可能改变终态现象，初始反应不是全程唯一结果；未给完整的先沉淀再溶解过程。')},
 'CHEM-EXPT-0015': {
  'CHEM-EXPT-0022-APPLY-2': ('core-answer', '有效性必须由已知阳性验证，失效试剂的阴性不能证明不存在，空白不能代替阳性验证。')},
 'CHEM-EXPT-0016': {
  'CHEM-FLOW-0005-APPLY-1': ('partial-answer', '水合晶体质量包括盐与结晶水，产品物态必须一致；未重现五水物理论质量及回收率数值。')},
 'CHEM-FLOW-0005': {
  'CHEM-EXPT-0015-APPLY-2': ('core-answer', '目标有非零溶解度时反复大量洗涤会将目标带走，降低回收，需兼顾去杂与损失。'),
  'CHEM-EXPT-0016-APPLY-2': ('partial-answer', '水合晶体含盐与结晶水并同时移出两类物料，不能混用无水质量；未重做未知水合盐的联立计算。'),
  'CHEM-EXPT-0014-APPLY-2': ('core-answer', '可溶杂质被称入会使结果偏高，恒重不消除夹盐导致的组成偏差。'),
  'CHEM-FLOW-0007-APPLY-2': ('partial-answer', '收率须用纯产品质量，粗质量把杂质算作产品会偏高；未给该候选的75.0%或83.3%计算。')},
}
# Accepted aggregate locators are representative. These actual displayed
# passages repeat additional answer information within the same aggregate set.
EXAMPLE_CONTACT_SUPPLEMENTS = {
 'CHEM-EXPT-0003': {1: ['CHEM-EXPT-0003-APPLY-1']},
 'CHEM-EXPT-0007': {1: ['CHEM-EXPT-0022-APPLY-2']},
 'CHEM-EXPT-0016': {1: ['CHEM-EXPT-0016-APPLY-1']},
 'CHEM-FLOW-0005': {1: ['CHEM-FLOW-0005-APPLY-1', 'CHEM-FLOW-0007-APPLY-2']},
}
PARTIAL_OVERRIDES = {
 ('CHEM-EXPT-0015', 'diagram', 'CHEM-EXPT-0022-APPLY-2'): '图与备用解释只给方法有效前提及失效阴性不能否定，未给已知阳性验证的完整方法。',
 ('CHEM-FLOW-0005', 'example:0', 'CHEM-EXPT-0015-APPLY-2'): '例1迁移仅指出洗涤或母液损失会降低回收，未在该区完整展开逐次溶解链。',
 ('CHEM-FLOW-0005', 'diagram', 'CHEM-EXPT-0014-APPLY-2'): '图与备用解释提示额外质量被称入及恒重不证明纯度；按接纳声明保留为部分答案接触。',
}


def canonical(value):
 return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()


def union(*rows):
 return list(dict.fromkeys(q for row in rows for q in row))


def read_source(kid):
 entry=B['submissions'][kid]
 folder=ROOT/'docs/collaboration/submissions'/entry['batch']/kid
 for name,key in [('lesson.json','lesson_sha256'),('diagram.svg','svg_sha256')]:
  if hashlib.sha256((folder/name).read_bytes()).hexdigest()!=entry[key]:raise ValueError('Accepted source changed: '+kid+'/'+name)
 if hashlib.sha256((ROOT/entry['asset']).read_bytes()).hexdigest()!=entry['svg_sha256']:raise ValueError('SVG differs from accepted source: '+kid)
 return json.loads((folder/'lesson.json').read_text())


def converted_guide(kid):
 s=read_source(kid)
 if (s['knowledge_id'],s['schema'],s['status'],s['human_reviewed'])!=(kid,'content-workflow-1','AUTHOR_DRAFT',False):raise ValueError('Accepted identity changed: '+kid)
 g={k:deepcopy(s[k]) for k in ('knowledge_id','status','human_reviewed','title','scope','pitfalls','recap')}
 g.update(subject='chemistry',source_examples_first=True)
 g['concept_review']=[{k:c[k] for k in ('title','body')} for c in s['concepts']]
 g['scope'] += [c['title']+'：'+c['body'] for c in g['concept_review']]
 g['examples']=[]
 for i,e in enumerate(s['examples']):
  ex={k:deepcopy(e[k]) for k in ('problem','answer','assumptions','checks','transfer')}
  ex.update(id=kid+'-worked-'+str(i+1),title='原题完整示范 '+str(i+1),question_preview='展开后查看原题、前提与完整推导。')
  ex['steps']=[{'title':'步骤 '+str(j+1),'body':st} for j,st in enumerate(e['steps'])]
  ex['problem']+='\n前提与模型：\n'+'\n'.join(ex['assumptions'])
  ex['answer']+='\n自查：\n'+'\n'.join(ex['checks'])
  g['examples'].append(ex)
 if len(g['examples'])!=2:raise ValueError('Only accepted original examples allowed')
 exposure=s['exposure']
 g['concept_review_question_ids']=union(exposure['concepts']['question_ids'],exposure['other_text']['question_ids'])
 g['example_review_question_ids']=[union([r['question_id'] for r in exposure['examples']['reasons'] if r['locator'].startswith('/examples/'+str(i)+'/')]) for i in range(2)]
 if set(union(*g['example_review_question_ids']))!=set(exposure['examples']['question_ids']):raise ValueError('Unlocated example contact: '+kid)
 for index,qids in EXAMPLE_CONTACT_SUPPLEMENTS.get(kid,{}).items():
  if not set(qids)<=set(exposure['examples']['question_ids']):raise ValueError('Supplement exceeds accepted aggregate: '+kid)
  g['example_review_question_ids'][index]=union(g['example_review_question_ids'][index],qids)
 g['diagram']={'title':s['title']+'：实验与物料图','description':s['diagram']['fallback'],'nodes':[],
  'review_question_ids':union(exposure['diagram_svg']['question_ids'],exposure['diagram_fallback']['question_ids']),
  'visual':{'kind':'chemistry-ten','source':'fixed-accepted-chemistry-ten','knowledge_id':kid,'asset':B['submissions'][kid]['asset']}}
 g['review_question_ids']=union(g['concept_review_question_ids'],*g['example_review_question_ids'],g['diagram']['review_question_ids'])
 external=[q for q in g['review_question_ids'] if not q.startswith(kid+'-APPLY-')]
 if set(external)!=set(CROSS.get(kid,{})):raise ValueError('Unaccepted cross contact: '+kid)
 g['cross_question_exposures']=[{'question_id':q,'knowledge_id':q.split('-APPLY-')[0],'scope':CROSS[kid][q][0],'detail':CROSS[kid][q][1]} for q in external]
 def region_edges(region,qids):
  rows=[deepcopy(row) for row in g['cross_question_exposures'] if row['question_id'] in qids]
  for row in rows:
   detail=PARTIAL_OVERRIDES.get((kid,region,row['question_id']))
   if detail:row.update(scope='partial-answer',detail=detail)
  return rows
 g['concept_cross_question_exposures']=region_edges('concept',g['concept_review_question_ids'])
 g['diagram_cross_question_exposures']=region_edges('diagram',g['diagram']['review_question_ids'])
 g['example_cross_question_exposures']=[region_edges('example:'+str(i),qids) for i,qids in enumerate(g['example_review_question_ids'])]
 g['sources']=deepcopy(s['sources'])
 g['source']='原创协作稿，经内容接纳与运行时集成核验。原作者审查状态保留。来源：'+'；'.join(row.get('title',row.get('id','来源'))+' '+row['url'] for row in s['sources'])
 return g


def extend_guides(data,chemistry):
 legacy=project_chemistry(chemistry,after=False)
 if canonical(data)!=B['science_sha256'] or canonical(legacy)!=B['chemistry_sha256']:raise ValueError('Explicit integration baseline changed')
 guides={kid:converted_guide(kid) for kid in KIDS}
 for kid,g in guides.items():
  s=read_source(kid)
  for i,e in enumerate(s['examples']):
   q=legacy['questions'][kid+'-APPLY-'+str(i+1)]
   if e['problem']!=q['prompt'] or s['original_questions'][i]!=q:raise ValueError('Frozen original question changed: '+q['id'])
   current=chemistry['questions'][q['id']]
   if any(current[k]!=q[k] for k in ('id','knowledge_id','prompt','context')):raise ValueError('Question identity changed')
  for row in g['cross_question_exposures']:
   if chemistry['questions'][row['question_id']]['knowledge_id']!=row['knowledge_id']:raise ValueError('Wrong cross target')
 out=deepcopy(data)
 if set(guides)&set(out['guides']):raise ValueError('Cannot replace existing guides')
 out['guides'].update(guides)
 examples=sum(len(g['examples']) for g in guides.values());steps=sum(len(e['steps']) for g in guides.values() for e in g['examples'])
 out['version']+='+'+VERSION
 out['meta']['lessons']+=len(KIDS);out['meta']['worked_examples']+=examples;out['meta']['worked_steps']+=steps
 out['meta']['static_svg_diagrams']+=len(KIDS);out['meta']['outline_deepened_ids']+=list(KIDS)
 out['meta']['recovery_scope']+=' Ten accepted gas-apparatus and experiment-foundations/crystals lessons add 20 original-question demonstrations, '+str(steps)+' steps and ten unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts. The prior 121 guides remain unchanged; one chloride-test reference answer has an independently recorded versioned correction with old values preserved.'
 edges=[r for g in guides.values() for r in g['cross_question_exposures']]
 out['chemistry_ten_extension']={'version':VERSION,'knowledge_ids':list(KIDS),'new_questions':0,'new_knowledge_points':0,'worked_examples':examples,'worked_steps':steps,'static_svg_diagrams':len(KIDS),'human_reviewed':False,'accepted_baseline_commit':B['baseline_commit'],'accepted_package_commits':['6224e0c99ff2a018db0863aec61859250787065d','c2c4b67b049a262377c678657bac92d42614584a'],'cross_question_exposures':len(edges),'core_answer_edges':sum(r['scope']=='core-answer' for r in edges),'partial_answer_edges':sum(r['scope']=='partial-answer' for r in edges),'question_answer_corrections':['CHEM-EXPT-0015-APPLY-1']}
 out['sources'].append({'id':VERSION,'supports':list(KIDS),'scope':'Accepted v1 packet projection; frozen source, author evidence and original review fields preserved. One separately versioned live negative-test answer correction.'})
 return out
