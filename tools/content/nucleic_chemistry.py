"""Add one source-authored chemistry card; preserve the supplied original package."""
from pathlib import Path
from copy import deepcopy
import json
HERE=Path(__file__).parent
D=json.loads((HERE/'nucleic_chemistry_revision.json').read_text())
B=json.loads((HERE/'nucleic_chemistry_baseline.json').read_text())
KID=D['proposed_knowledge_id'];VERSION=D['version'];KEY='nucleic_chemistry_extension'
QIDS=[KID+'-APPLY-1',KID+'-APPLY-2']

def append_card(cards):
    if any(c.get('id')==KID for c in cards):raise ValueError('New nucleic chemistry ID already exists')
    anchors=[i for i,c in enumerate(cards) if c.get('id')=='CHEM-ORGC-0026']
    if len(anchors)!=1:raise ValueError('Missing/duplicate protein chapter insertion anchor')
    result=deepcopy(cards);result.insert(anchors[0]+1,deepcopy(D['card']));return result

def clean(text):
    import re
    return re.sub(r'^【[^】]+】','',text).strip()

def reference_questions():
    return {qid:{'id':qid,'knowledge_id':KID,'subject':'chemistry','type':'open','stage':'practice',
      'prompt':clean(e['zh']),'context':'','answer':e['analysis'],
      'rubric':['说明依据与适用条件，再对照参考过程检查。'],
      'source':'2025课标范围内原创讲解例的复述与巩固，不是未见检测题',
      'review_status':D['card']['verification_status']} for qid,e in zip(QIDS,D['card']['examples'])}

def extension_record():
    return {'version':VERSION,'source':'tools/content/nucleic_chemistry_revision.json','knowledge_ids':[KID],
      'reference_question_ids':QIDS,'source_refs':deepcopy(D['sources']),
      'original_package_preserved':True,'original_cards':192,'original_questions':384,
      'new_independent_assessment_questions':0,'human_reviewed':False}

def finish_output(data):
    if data.get('subject')!='chemistry':return data
    if data.get('version')!=B['chemistry_version'] or KEY in data:raise ValueError('Unexpected chemistry extension state')
    matches=[c for c in data['cards'] if c['id']==KID]
    if matches!=[D['card']]:raise ValueError('Nucleic source card drift')
    if [c['id'] for c in data['cards'] if c['id']!=KID]!=B['original_card_ids']:raise ValueError('Original chemistry IDs/order changed')
    if [q for q in data['questions'] if q not in QIDS]!=B['original_question_ids']:raise ValueError('Original chemistry question IDs/order changed')
    if set(data['order'])!=set(B['original_order'])|{KID}:raise ValueError('Unexpected prerequisite graph identities')
    # Inserting a card must not reorder the original learning queue. The main
    # graph validator already rejects cycles; insert after all new prerequisites
    # and the protein chapter while preserving every existing relative position.
    stable_order=list(B['original_order'])
    anchors=D['card']['prereq']+['CHEM-ORGC-0026']
    position=max(stable_order.index(k) for k in anchors)+1
    stable_order.insert(position,KID)
    ranks={k:i for i,k in enumerate(stable_order)}
    if any(ranks[p]>=ranks[c['id']] for c in data['cards'] for p in c['prereq']):
        raise ValueError('Stable queue violates a prerequisite')
    if len(data['cards'])!=193 or len(data['questions'])!=386:raise ValueError('Unexpected chemistry additions')
    questions=reference_questions()
    for i,qid in enumerate(QIDS):
        expected=deepcopy(questions[qid]);expected['source']='化学知识库原创例题转练习'
        expected['context']='同课基础情境：'+clean(D['card']['examples'][0]['zh']) if i else ''
        if data['questions'].get(qid)!=expected:raise ValueError('Unexpected source-derived nucleic question')
    lessons=[l for l in data['lessons'] if l['id']==KID]
    if len(lessons)!=1 or lessons[0]['question_ids']!=QIDS:raise ValueError('Missing/duplicate nucleic lesson')
    result=deepcopy(data);result['order']=stable_order;result['questions'].update(questions);lesson=next(l for l in result['lessons'] if l['id']==KID)
    lesson['objectives']=deepcopy(D['card']['learning_objectives'])
    lesson['minutes']=20;lesson['tasks']=[{'title':'辨清结构与连接','minutes':6,'goal':D['card']['learning_objectives'][0]},
      {'title':'跟着两则示范推导','minutes':11,'goal':'按图解释键型、计数对象与模型边界；已讲示范再次作答记为复习。'},
      {'title':'记录理解与疑惑','minutes':3,'goal':'只记录自评与需要回看的关系，不自动增加独立掌握分。'}]
    lesson['completion']='可先只读讲解并记录自评；两道配套题均为已讲示范的巩固，不代表未见检测。'
    result[KEY]=extension_record();result['version']=B['chemistry_version']+'+'+VERSION
    return result

def extend_guides(data):
    if KID in data['guides'] or data.get('version')!=B['science_guide_version'] or data.get('meta')!=B['science_guide_meta']:
        raise ValueError('Unexpected science guide extension baseline')
    result=deepcopy(data);result['guides'][KID]=deepcopy(D['guide']);result['version']+='+'+VERSION
    result['sources']+=deepcopy(D['sources']);m=result['meta'];m['lessons']+=1;m['worked_examples']+=2;m['worked_steps']+=11;m['native_diagrams']+=1;m['outline_added_ids']=[KID]
    m['recovery_scope']+=' Later outline addition: one authored chemistry nucleic-acid lesson, not historical recovery.'
    result[KEY]=extension_record();return result
