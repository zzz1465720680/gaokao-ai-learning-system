"""Reimplemented eight previously approved mathematics wording clarifications.
Exact upstream old values are guarded; this is not original-byte recovery.
"""
from copy import deepcopy
CLARIFICATIONS = ({'question_id': 'Q-MATH-FUNC-0011-TE-01',
  'knowledge_id': 'MATH-FUNC-0011',
  'previous_prompt': '$y=f(3x+6)$相对原点$(0,5)$的对应点是什么？',
  'prompt': '已知点$(0,5)$在原函数$y=f(x)$的图象上，求它在变换后图象$y=f(3x+6)$上的对应点。',
  'answer': '$3x+6=0$，得$(-2,5)$。',
  'reason': '明确原函数图象上的点，避免把(0,5)误称为坐标原点。'},
 {'question_id': 'Q-MATH-FUNC-0018-TR-03',
  'knowledge_id': 'MATH-FUNC-0018',
  'previous_prompt': '中点恰为零时是否还需继续二分？',
  'prompt': '在二分法寻找函数$f$的零点时，若当前区间中点$c$恰好满足$f(c)=0$，还需要继续二分吗？',
  'answer': '不需要，已经找到精确零点。',
  'reason': '明确为中点处函数值恰好为零，而不是中点横坐标等于零或数值舍入为零。'},
 {'question_id': 'Q-MATH-GEO-0016-TR-03',
  'knowledge_id': 'MATH-GEO-0016',
  'previous_prompt': '动点参数范围是$[0,1]$，解得$t=-1/2$应如何结论？',
  'prompt': '设$A\\ne B$，动点满足$P=A+t(B-A)$，且$t\\in[0,1]$。由其他条件解得候选$t=-1/2$，应如何结论？',
  'answer': '舍去；该候选在延长线上，不在给定线段。',
  'reason': '给出仿射参数与线段的对应关系，才能说明负参数在延长线上。'},
 {'question_id': 'Q-MATH-PROB-0004-TR-03',
  'knowledge_id': 'MATH-PROB-0004',
  'previous_prompt': '已知两枚均匀骰子点数和为$4$，第一枚为$1$的概率是多少？',
  'prompt': '两枚可区分的均匀六面骰子独立投掷，每枚点数为1至6。已知点数和为$4$，第一枚为$1$的条件概率是多少？',
  'answer': '条件结果为$(1,3),(2,2),(3,1)$，故概率$1/3$。',
  'reason': '补明独立、等可能点数和可区分的两枚骰子，条件样本空间才按三个有序结果等可能处理。'},
 {'question_id': 'Q-MATH-PROB-0014-TR-02',
  'knowledge_id': 'MATH-PROB-0014',
  'previous_prompt': '每次独立成功率$1/3$，最多三次，实际尝试三次的概率是多少？',
  'prompt': '每次尝试独立，成功率均为$1/3$；首次成功即停止，最多尝试三次。实际尝试了三次的概率是多少？',
  'answer': '前两次均失败概率$(2/3)^2=4/9$，第三次结果不影响是否已尝试第三次。',
  'reason': '补明首次成功即停止；能否进行第三次由前两次结果决定。'},
 {'question_id': 'Q-MATH-VEC-0005-TE-01',
  'knowledge_id': 'MATH-VEC-0005',
  'previous_prompt': '$\\vec a=(2,0),\\vec b=(1,1)$，求投影向量。',
  'prompt': '已知$\\vec a=(2,0),\\vec b=(1,1)$，求向量$\\vec a$在$\\vec b$方向上的投影向量。',
  'answer': '点积$2$、模平方$2$，投影为$(1,1)$。',
  'reason': '明确被投影向量与投影方向，区分投影向量和数量投影。'},
 {'question_id': 'Q-MATH-AG-0006-TR-02',
  'knowledge_id': 'MATH-AG-0006',
  'previous_prompt': '$x=6$与该圆关系是什么？',
  'prompt': '直线$x=6$与圆$x^2+y^2=25$的位置关系是什么？',
  'answer': '相离，圆心距大于半径。',
  'reason': '让本题独立呈现所讨论圆的完整条件。'},
 {'question_id': 'Q-MATH-AG-0009-TR-03',
  'knowledge_id': 'MATH-AG-0009',
  'previous_prompt': '椭圆横轴长$10$，横坐标最大值多少？',
  'prompt': '椭圆中心在原点，长轴在$x$轴上，长轴长为$10$。椭圆上点的横坐标最大值是多少？',
  'answer': '若横轴为长轴且中心原点，则最大横坐标$a=5$。',
  'reason': '明确中心、轴向及全轴长度，保留原答案中所需的模型条件。'})

def revision(spec):
    return {'version':'math-prompts-recovered-20261001-v1','date':'2026-10-01',
            'previous_prompt':spec['previous_prompt'],'reason':spec['reason'],
            'answers_changed':False,'human_reviewed':False}

def apply_math_question_clarifications(subject,questions):
    if subject!='math':return []
    pending=[]
    for spec in CLARIFICATIONS:
        q=questions.get(spec['question_id']);expected=revision(spec)
        if not isinstance(q,dict) or q.get('id')!=spec['question_id'] or q.get('knowledge_id')!=spec['knowledge_id']:
            raise ValueError(spec['question_id']+': missing or mismatched target')
        if q.get('prompt') not in (spec['previous_prompt'],spec['prompt']) or q.get('answer')!=spec['answer']:
            raise ValueError(spec['question_id']+': unfamiliar prompt or answer; no changes applied')
        changed=q['prompt']==spec['previous_prompt']
        if q.get('content_revision') is not None and (changed or q['content_revision']!=expected):
            raise ValueError(spec['question_id']+': conflicting provenance; no changes applied')
        pending.append((spec,q,changed))
    audit=[]
    for spec,q,changed in pending:
        if changed:q['prompt']=spec['prompt'];q['content_revision']=deepcopy(revision(spec))
        audit.append({'question_id':spec['question_id'],'card_id':spec['knowledge_id'],
                      'field':'question.prompt','previous_prompt':spec['previous_prompt'],
                      'corrected_prompt':spec['prompt'],'applied':changed,'answers_changed':False,
                      'reason':spec['reason'],'human_reviewed':False})
    return audit
