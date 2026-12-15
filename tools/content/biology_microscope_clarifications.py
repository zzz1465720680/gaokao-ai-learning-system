"""Recovered microscope conditions, reimplemented after volume loss.
Not asserted byte-identical to the old helper. Source packages remain untouched.
"""
from copy import deepcopy
CARD='BIO-EXPT-0001'
CHECK='Q-BIO-EXPT-0001-T01'
APPLY='BIO-EXPT-0001-APPLY'
OLD_RULE='同一显微镜条件下视野直径近似与总倍率成反比，面积近似与倍率平方成反比'
NEW_RULE='同一目镜和视场条件保持、仅更换物镜时，视野直径近似与总倍率成反比，面积近似与倍率平方成反比；同一设备上任意更换目镜不等于视场条件保持'
OLD_EXAMPLE='同一设备100倍下视野均匀分布160个小细胞，400倍下预期约几个？'
NEW_EXAMPLE='同一目镜和视场条件保持，仅更换物镜。同一设备总倍率100倍下视野均匀分布160个小细胞，总倍率400倍下预期约几个？'
OLD_CHECK='总倍率从200升到400，原视野直径为1毫米，新的直径和面积相对值是多少？'
NEW_CHECK='同一目镜和视场条件保持，仅更换物镜使总倍率从200升到400，原视野直径为1毫米，新的直径和面积相对值是多少？'
EXAMPLE_ANSWER='倍率增加4倍，面积缩为十六分之一，预期约10个。需以均匀分布和同区域比较为条件，不能作为精确实测保证。'
CHECK_ANSWER='新直径约0.5毫米，面积为原四分之一；不能把直径减半和面积减半混为一谈。'
APPLY_PROMPT='低倍物像位于视野左下方，要移至中央，装片向哪移动？为何？'
APPLY_ANSWER='装片向左下方移动，物像相对向右上方移动回中央。应按倒像关系解释，不靠背“向反方向”后混淆对象。'
REASON='同一设备不能保证目镜视场条件不变；明确保持同一目镜和视场条件、仅更换物镜，使直径反比与面积平方反比的模型前提在解题前可见。原数值及方向判断保持。'

def notice(previous,kind='prompt'):
    out={'version':'biology-microscope-conditions-recovered-20261001-v1','date':'2026-10-01',
         'kind':kind,'reason':REASON,'answers_changed':False,'human_reviewed':False}
    out['previous_rule' if kind=='rule' else 'previous_prompt']=previous
    if kind=='context':out['previous_context']='同课基础情境：'+OLD_EXAMPLE
    return out

def apply_biology_microscope_clarifications(subject,cards,questions):
    if subject!='biology':return []
    owners=[c for c in cards if c.get('id')==CARD]
    if len(owners)!=1:raise ValueError('Microscope card missing or duplicated')
    card=owners[0];q=questions.get(CHECK);a=questions.get(APPLY)
    if any(not isinstance(x,dict) or x.get('knowledge_id')!=CARD for x in (q,a)):
        raise ValueError('Microscope questions missing or mismatched')
    if q.get('id')!=CHECK or a.get('id')!=APPLY:raise ValueError('Microscope question identities changed')
    rules,examples,items=card.get('rules'),card.get('examples'),card.get('testItems')
    if not isinstance(rules,list) or len(rules)<2 or not isinstance(examples,list) or len(examples)!=2 or not isinstance(items,list) or len(items)!=2:
        raise ValueError('Microscope source structure changed')
    e=examples[0]
    if not isinstance(e,dict) or not isinstance(examples[1],dict):raise ValueError('Microscope example shape changed')
    if rules[1] not in (OLD_RULE,NEW_RULE) or e.get('zh') not in (OLD_EXAMPLE,NEW_EXAMPLE) or q.get('prompt') not in (OLD_CHECK,NEW_CHECK):
        raise ValueError('Unfamiliar microscope wording; no changes applied')
    if e.get('analysis')!=EXAMPLE_ANSWER or q.get('answer')!=CHECK_ANSWER or items!=[CHECK+'：'+q['prompt'],'判分依据：'+CHECK_ANSWER]:
        raise ValueError('Microscope numeric answer or source check changed')
    if examples[1].get('zh')!=APPLY_PROMPT or examples[1].get('analysis')!=APPLY_ANSWER or a.get('prompt')!=APPLY_PROMPT or a.get('answer')!=APPLY_ANSWER or a.get('context') not in ('同课基础情境：'+OLD_EXAMPLE,'同课基础情境：'+NEW_EXAMPLE):
        raise ValueError('Microscope transfer question changed')
    edits=[
        (card,'model_revision',rules[1]==OLD_RULE,notice(OLD_RULE,'rule')),
        (e,'content_revision',e['zh']==OLD_EXAMPLE,notice(OLD_EXAMPLE)),
        (q,'content_revision',q['prompt']==OLD_CHECK,notice(OLD_CHECK)),
        (a,'content_revision',a['context']=='同课基础情境：'+OLD_EXAMPLE,notice(APPLY_PROMPT,'context')),
    ]
    for owner,key,changed,expected in edits:
        if owner.get(key) is not None and (changed or owner[key]!=expected):
            raise ValueError('Conflicting microscope revision; no changes applied')
    for owner,key,changed,expected in edits:
        if changed:owner[key]=deepcopy(expected)
    rules[1]=NEW_RULE;e['zh']=NEW_EXAMPLE;q['prompt']=NEW_CHECK
    items[0]=CHECK+'：'+NEW_CHECK;a['context']='同课基础情境：'+NEW_EXAMPLE
    return [{'card_id':CARD,'question_ids':[CHECK,APPLY],'applied':any(x[2] for x in edits),
             'reason':REASON,'answers_changed':False,'human_reviewed':False}]
