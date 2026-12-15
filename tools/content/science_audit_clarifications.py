"""Reimplemented previously reviewed BASE and HOME clarifications after volume loss.
These words preserve reviewed meaning but are not asserted old-file byte identity.
"""
from copy import deepcopy
SPECS = ({'subject': 'chemistry',
  'knowledge_id': 'CHEM-BASE-0002',
  'kind': 'answer',
  'index': 0,
  'question_id': 'CHEM-BASE-0002-APPLY-1',
  'previous_value': '选渗析，利用胶粒与小离子的透膜差异。更换外液后取外液样品检验氯离子；不能直接向原胶体大量加电解质，以免引发聚沉。检验应使用独立取样并设置试剂空白。',
  'value': '选渗析，利用胶粒与小离子的透膜差异。更换外液后独立取外液样品，用稀硝酸酸化后加入硝酸银溶液；在排除相关干扰且浓度可检出的条件下，生成白色氯化银沉淀支持样品中有氯离子，离子方程式为$\\mathrm{Ag^++Cl^-\\rightarrow '
           'AgCl\\downarrow}$。不能用盐酸酸化，否则会引入待检氯离子；应设置试剂空白，不能直接向原胶体大量加电解质，以免引发聚沉。还应考虑其他可与银离子反应的物质等干扰；一次外液检验阴性不等于胶体内氯离子已经严格为零。',
  'reason': '补齐氯离子检验的试剂、现象、方程式与干扰/检出边界；保留渗析判断及独立取样原则。',
  'source_prompt': '【原创母题】为除去氢氧化铁胶体中的氯离子，选普通过滤还是渗析？怎样检验外液中可透膜离子？',
  'source_answer': None,
  'question_prompt': '为除去氢氧化铁胶体中的氯离子，选普通过滤还是渗析？怎样检验外液中可透膜离子？',
  'question_answer': '选渗析，利用胶粒与小离子的透膜差异。更换外液后取外液样品检验氯离子；不能直接向原胶体大量加电解质，以免引发聚沉。检验应使用独立取样并设置试剂空白。',
  'previous_context': None},
 {'subject': 'chemistry',
  'knowledge_id': 'CHEM-BASE-0005',
  'kind': 'rule',
  'index': 2,
  'question_id': None,
  'previous_value': '多原子分子中某元素原子的量等于分子量乘该原子下标。',
  'value': '多原子分子中某元素原子的物质的量，等于分子的物质的量乘以一个分子中该元素原子的个数（化学式下标）。',
  'reason': '修正将物质的量误写成分子量的术语；原例题计量结果保持。',
  'source_prompt': None,
  'source_answer': None,
  'question_prompt': None,
  'question_answer': None,
  'previous_context': None},
 {'subject': 'biology',
  'knowledge_id': 'BIO-HOME-0014',
  'kind': 'context',
  'index': 0,
  'question_id': 'BIO-HOME-0014-APPLY',
  'previous_value': '正常个体短时失水，预测渗透压、抗利尿激素及尿量方向。',
  'value': '正常个体短时失水，细胞外液水量减少而有效溶质的量近似不变。按本课肾功能及受体正常的简化模型，预测初始有效渗透压、随后抗利尿激素及尿量的变化方向。',
  'reason': '明确原推导使用的水与有效溶质变化模型，并区分初始刺激与随后调节；不把任何形式的失水都无条件视作同一渗透压变化。',
  'source_prompt': None,
  'source_answer': '在其他条件相同下渗透压升高，促进抗利尿激素释放与口渴，肾水重吸收增强，尿量减少；各变化有时间顺序，不能把调节后结果当作初始刺激。',
  'question_prompt': '某模型中抗利尿激素高但集合管水通透性不增加，可提出什么候选原因？',
  'question_answer': '可考虑受体、信号转导或水通道转位等响应环节缺陷；激素高并不能保证效应正常，需要逐层检测，不能只判下丘脑不分泌。',
  'previous_context': '同课基础情境：正常个体短时失水，预测渗透压、抗利尿激素及尿量方向。'},
 {'subject': 'biology',
  'knowledge_id': 'BIO-HOME-0026',
  'kind': 'answer',
  'index': 1,
  'question_id': 'BIO-HOME-0026-APPLY',
  'previous_value': '不能，尚未观察到相对对照的抑制；同时不应盲目无限提高浓度，应在安全规范范围内依研究目标细化并记录边界。',
  'value': '不能。已给出的证据只是最高浓度组相对对照仍显著促进生根；其他浓度组结果没有给出，不能由此断言整组实验均未出现抑制。判断促进与抑制的两重性，需在可比条件、相同指标和合适对照下分别提供促进和抑制证据。同时不应盲目无限提高浓度，应在安全规范范围内依研究目标细化并记录边界。',
  'reason': '限定证据只支持已给出的单个最高浓度组，不把未知其他浓度结果当已观察到；保留不能据此断言两重性的主判断。',
  'source_prompt': '预实验最高浓度组仍显著促进生根，能否断言已发现浓度两重性？',
  'source_answer': None,
  'question_prompt': '预实验最高浓度组仍显著促进生根，能否断言已发现浓度两重性？',
  'question_answer': '不能，尚未观察到相对对照的抑制；同时不应盲目无限提高浓度，应在安全规范范围内依研究目标细化并记录边界。',
  'previous_context': None})

def revision(spec,context=False):
    key='previous_rule' if spec['kind']=='rule' else 'previous_answer' if spec['kind']=='answer' else 'previous_prompt'
    out={'version':'science-audit-clarifications-recovered-20261001-v1','date':'2026-10-01',
         key:spec['previous_value'],'reason':spec['reason'],'human_reviewed':False}
    if spec['kind']=='answer':out.update(explanation_changed=True,judgment_changed=False)
    else:out['answers_changed']=False
    if context:out.update(kind='context',previous_prompt=spec['question_prompt'],previous_context=spec['previous_context'])
    return out

def apply_science_audit_clarifications(subject,cards,questions):
    pending=[]
    for spec in SPECS:
        if spec['subject']!=subject:continue
        owners=[c for c in cards if c.get('id')==spec['knowledge_id']]
        if len(owners)!=1:raise ValueError(spec['knowledge_id']+': missing or duplicated card')
        c=owners[0];kind=spec['kind'];i=spec['index'];q=None;example=None
        if kind=='rule':
            if not isinstance(c.get('rules'),list) or len(c['rules'])<=i:raise ValueError('Missing target rule')
            value=c['rules'][i];checks=[(c,'rule_revision',revision(spec))]
        else:
            if not isinstance(c.get('examples'),list) or len(c['examples'])<=i or not isinstance(c['examples'][i],dict):raise ValueError('Missing target example')
            example=c['examples'][i];q=questions.get(spec['question_id'])
            if not isinstance(q,dict) or q.get('id')!=spec['question_id'] or q.get('knowledge_id')!=spec['knowledge_id'] or q.get('prompt')!=spec['question_prompt']:
                raise ValueError('Changed question identity or prompt')
            value=example.get('analysis' if kind=='answer' else 'zh')
            if kind=='answer':
                if example.get('zh')!=spec['source_prompt'] or q.get('answer')!=value:raise ValueError('Changed example prompt or inconsistent reference')
                checks=[(example,'answer_revision',revision(spec)),(q,'answer_revision',revision(spec))]
                if example.get('answer_revision')!=q.get('answer_revision'):raise ValueError('Inconsistent answer provenance')
            else:
                if example.get('analysis')!=spec['source_answer'] or q.get('answer')!=spec['question_answer'] or q.get('context')!='同课基础情境：'+value:
                    raise ValueError('Changed example answer or inherited context')
                checks=[(example,'content_revision',revision(spec)),(q,'content_revision',revision(spec,True))]
        if value not in (spec['previous_value'],spec['value']):raise ValueError('Unfamiliar content; no changes applied')
        changed=value==spec['previous_value']
        for owner,key,expected in checks:
            if owner.get(key) is not None and (changed or owner[key]!=expected):raise ValueError('Conflicting revision; no changes applied')
        pending.append((spec,c,example,q,checks,changed))
    audit=[]
    for spec,c,e,q,checks,changed in pending:
        if changed:
            for owner,key,expected in checks:owner[key]=deepcopy(expected)
            if spec['kind']=='rule':c['rules'][spec['index']]=spec['value']
            elif spec['kind']=='answer':e['analysis']=spec['value'];q['answer']=spec['value']
            else:e['zh']=spec['value'];q['context']='同课基础情境：'+spec['value']
        audit.append({'card_id':spec['knowledge_id'],'question_id':spec['question_id'],
                      'field':spec['kind'],'previous_value':spec['previous_value'],
                      'corrected_value':spec['value'],'applied':changed,'reason':spec['reason'],'human_reviewed':False})
    return audit
