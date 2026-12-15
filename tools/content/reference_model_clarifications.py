"""New narrow reference corrections prepared after recovery; pending independent review.
This is not a byte reconstruction of any lost source file.
"""
from copy import deepcopy

SPECS = ({'subject': 'physics',
  'knowledge_id': 'PHY-WAVE-0001',
  'question_id': 'PHY-WAVE-0001-practice',
  'prompt': '某往复运动回复力大小与位移平方成正比，是严格简谐运动吗？',
  'source_prompt': '【原创训练题】某往复运动回复力大小与位移平方成正比，是严格简谐运动吗？',
  'location': 'trainItems',
  'index': 1,
  'prefix': '【答案与解析；作答后显示】',
  'previous_answer': '不是，回复关系不是位移的一次线性反比形式，即使运动可以周期重复。',
  'answer': '不是。严格简谐运动要求回复力与相对平衡位置的位移满足$F=-kx$（$k>0$）：大小与位移大小成正比，方向与位移相反。题给大小与位移平方成正比，不满足这个线性关系；即使能够往复或周期重复，也不因此成为严格简谐运动。',
  'reason': '“反向”不是“反比”。原否定判断正确，修正回复力的线性正比大小关系及相反方向说明。'},
 {'subject': 'chemistry',
  'knowledge_id': 'CHEM-ELEM-0025',
  'question_id': 'CHEM-ELEM-0025-APPLY-2',
  'prompt': '某金属向氮氧化物提供$0.60\\,\\mathrm{mol}$电子，产物含一氧化氮和二氧化氮共$0.40\\,\\mathrm{mol}$，二者各多少？',
  'source_prompt': '【原创变式】某金属向氮氧化物提供$0.60\\,\\mathrm{mol}$电子，产物含一氧化氮和二氧化氮共$0.40\\,\\mathrm{mol}$，二者各多少？',
  'location': 'examples',
  'index': 1,
  'prefix': '',
  'previous_answer': '设一氧化氮$x$、二氧化氮$y$，由$x+y=0.40$、$3x+y=0.60$得$x=0.10,y=0.30$。这只能求被还原酸量为$0.40\\,\\mathrm{mol}$，总酸量还需金属盐信息。',
  'answer': '设一氧化氮$x$、二氧化氮$y$，由$x+y=0.40$、$3x+y=0.60$得$x=0.10,y=0.30$，单位均为$\\mathrm{mol}$。原问的气体组成可由这两式确定。进一步，若限定金属只形成普通硝酸盐、被还原硝酸只生成上述两种氮氧化物，除水外没有其他产物或耗酸过程，则被还原的硝酸为$0.40\\,\\mathrm{mol}$；金属失去$0.60\\,\\mathrm{mol}$电子，对应盐中金属正电荷的物质的量为$0.60\\,\\mathrm{mol}$，因而还需$0.60\\,\\mathrm{mol}$硝酸根成盐，总消耗硝酸为$1.00\\,\\mathrm{mol}$。在这个明确模型内不必另知金属种类或具体价态；超出该模型时应检查其他产物与耗酸。实际消耗量不等于起初加入量，过量硝酸的投料量不能由这些数据确定。',
  'reason': '保留气体组成的原数值解；限定普通硝酸盐与指定还原产物模型后，可由总电子量确定成盐硝酸根量。区分附加模型下的实际耗酸与可能过量的初始投酸。'},
 {'subject': 'biology',
  'knowledge_id': 'BIO-ECO-0003',
  'question_id': 'Q-BIO-ECO-0003-T01',
  'prompt': '首次标记60只，重捕90只，其中18只可识别标记；若标记动物明显回避捕具，基本估计更可能朝哪个方向偏移？',
  'source_prompt': 'Q-BIO-ECO-0003-T01：首次标记60只，重捕90只，其中18只可识别标记；若标记动物明显回避捕具，基本估计更可能朝哪个方向偏移？',
  'location': 'testItems',
  'index': 1,
  'prefix': '判分依据：',
  'previous_answer': '无偏模型估计为300只。回避捕具使标记个体在重捕中比例偏低，其他条件相同下估计偏大；需要改善设计而不是把300视为确定总量。',
  'answer': '按基本标志重捕模型估计为300只。回避捕具使标记个体在重捕中比例偏低，其他条件相同下估计偏大；需要改善设计而不是把300视为确定总量。',
  'reason': '基本比值估计MC/R在有限样本下不保证统计学无偏，删除过强标签；保留300只与回避捕具造成偏大的原判断。'})

def revision(spec):
    return {'version':'reference-model-clarifications-20261001-v1','date':'2026-10-01',
            'previous_answer':spec['previous_answer'],'reason':spec['reason'],
            'explanation_changed':True,'judgment_changed':False,'human_reviewed':False}

def apply_reference_model_clarifications(subject,cards,questions):
    pending=[]
    for spec in SPECS:
        if spec['subject']!=subject:continue
        owners=[c for c in cards if c.get('id')==spec['knowledge_id']]
        q=questions.get(spec['question_id'])
        if len(owners)!=1 or not isinstance(q,dict) or q.get('id')!=spec['question_id'] or q.get('knowledge_id')!=spec['knowledge_id']:
            raise ValueError(spec['question_id']+': missing or duplicated target')
        card=owners[0];values=card.get(spec['location']);expected=revision(spec)
        if not isinstance(values,list) or len(values)<=spec['index']:
            raise ValueError(spec['question_id']+': missing source answer')
        if subject=='chemistry':
            example=values[spec['index']]
            if not isinstance(example,dict) or example.get('zh')!=spec['source_prompt']:
                raise ValueError(spec['question_id']+': changed source prompt')
            source_answer=example.get('analysis');source_revision=example.get('answer_revision')
        else:
            example=None;source_answer=values[spec['index']];source_revision=None
            if values[0]!=spec['source_prompt']:
                raise ValueError(spec['question_id']+': changed source prompt')
        if q.get('prompt')!=spec['prompt'] or q.get('answer') not in (spec['previous_answer'],spec['answer']) or source_answer!=spec['prefix']+q['answer']:
            raise ValueError(spec['question_id']+': unfamiliar or inconsistent answer; no changes applied')
        old=q['answer']==spec['previous_answer']
        for existing in (q.get('answer_revision'),source_revision):
            if existing is not None and (old or existing!=expected):
                raise ValueError(spec['question_id']+': conflicting revision; no changes applied')
        if example is not None and source_revision!=q.get('answer_revision'):
            raise ValueError(spec['question_id']+': inconsistent example and question provenance')
        pending.append((spec,q,values,example,old))
    audit=[]
    for spec,q,values,example,changed in pending:
        if changed:
            q['answer']=spec['answer'];q['answer_revision']=deepcopy(revision(spec))
            if example is None:values[spec['index']]=spec['prefix']+spec['answer']
            else:
                example['analysis']=spec['answer'];example['answer_revision']=deepcopy(revision(spec))
        audit.append({'question_id':spec['question_id'],'card_id':spec['knowledge_id'],
                      'field':spec['location']+'['+str(spec['index'])+'] / question.answer',
                      'previous_answer':spec['previous_answer'],'corrected_answer':spec['answer'],
                      'applied':changed,'reason':spec['reason'],'human_reviewed':False})
    return audit
