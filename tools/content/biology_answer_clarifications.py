"""Clarify source biology check explanations, without changing questions or history.

Reconstructed from the completed authoring tool text after the cloud volume loss.
The original package remains untouched; every target validates before mutation.
"""
from copy import deepcopy

CLARIFICATIONS = (
    {
        'knowledge_id': 'BIO-TECH-0016',
        'question_id': 'Q-BIO-TECH-0016-T01',
        'prompt': '两个不同受精卵移植到同一受体，是否因此成为起始核基因型相同的克隆个体？',
        'previous_answer': '不是。同一妊娠环境不消除两个受精卵原有的遗传差异；应根据其精卵来源和受精过程判断。',
        'answer': '不是。共同妊娠环境不改变各自的核遗传来源，也不能作为两个胚胎属于同一克隆的证据；应根据其精卵来源和受精过程判断。不同受精卵并不意味着核基因型必然不同。',
        'reason': '共同妊娠环境不建立克隆关系；原解析中的“原有的遗传差异”可能使人误以为不同受精卵必有不同核基因型。保留主判断，明确遗传来源与环境的区别。',
    },
    {
        'knowledge_id': 'BIO-TECH-0024',
        'question_id': 'Q-BIO-TECH-0024-T01',
        'prompt': '某改造使蛋白表达量增加两倍，但单位质量蛋白的催化活性不变。能否认定单个蛋白分子的催化性能提高？',
        'previous_answer': '不能。总体系活性可因蛋白更多而增加，单位蛋白性能未变；应明确是表达优化而非单分子催化性能提高。',
        'answer': '不能。单位质量蛋白的催化活性未提高；分子量和有活性的蛋白所占比例等信息不足，不能据此断言单个蛋白分子的催化性能提高或保持不变。总体系活性可能因蛋白表达量增加而升高。',
        'reason': '单位质量活性与单分子催化性能不能直接等同。保留“不能认定提高”的主判断，删去信息不足时对单分子性能未变的断言，并区分总活性、单位质量活性与单分子性能。',
    },
)


def revision(spec):
    return {'version': 'biology-reference-explanations-20261001-v1', 'date': '2026-10-01',
            'previous_answer': spec['previous_answer'], 'reason': spec['reason'],
            'explanation_changed': True, 'judgment_changed': False, 'human_reviewed': False}


def apply_biology_answer_clarifications(subject, cards, questions):
    if subject != 'biology':
        return []
    pending = []
    for spec in CLARIFICATIONS:
        kid, qid = spec['knowledge_id'], spec['question_id']
        owners = [c for c in cards if c.get('id') == kid]
        q = questions.get(qid)
        if len(owners) != 1 or not isinstance(q, dict) or q.get('id') != qid or q.get('knowledge_id') != kid:
            raise ValueError(qid + ': missing, duplicated or mismatched clarification target')
        card, expected = owners[0], revision(spec)
        items = card.get('testItems')
        if (not isinstance(items, list) or len(items) != 2
                or items[0] != qid + '：' + spec['prompt'] or q.get('prompt') != spec['prompt']
                or q.get('answer') not in (spec['previous_answer'], spec['answer'])
                or items[1] != '判分依据：' + q['answer']):
            raise ValueError(qid + ': unfamiliar or inconsistent source prompt/answer; no changes applied')
        old = q['answer'] == spec['previous_answer']
        if q.get('answer_revision') is not None and (old or q['answer_revision'] != expected):
            raise ValueError(qid + ': conflicting explanation provenance; no changes applied')
        pending.append((card, q, spec, old))
    audit = []
    for card, q, spec, changed in pending:
        previous = q['answer']
        if changed:
            card['testItems'][1] = '判分依据：' + spec['answer']
            q['answer'] = spec['answer']
            q['answer_revision'] = deepcopy(revision(spec))
        audit.append({'id': spec['question_id'] + '-EXPLANATION-v1',
                      'question_id': spec['question_id'], 'card_id': spec['knowledge_id'],
                      'field': 'testItems[1] / question.answer', 'method': 'post_load_exact_match',
                      'original_value': previous, 'corrected_value': spec['answer'], 'applied': changed,
                      'reason': spec['reason'], 'explanation_changed': changed,
                      'judgment_changed': False, 'human_reviewed': False})
    return audit

