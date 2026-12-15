"""Six CELL model-condition clarifications, applied after loading raw packages.

This layer changes no IDs or numeric results. CELL-M05 alone refines an answer's
assumptions; its original conditional conclusion is retained. Every target and
its provenance is preflighted before any mutation. Raw package bytes stay intact.
"""
from copy import deepcopy

VERSION = 'biology-cell-model-conditions-20261001-v1'
REVISION_KEY = 'cell_model_revision'
SPECS = ({'id': 'CELL-M01',
  'card_id': 'BIO-CELL-0011',
  'slot': 'EX2',
  'reason': '并非所有激素均通过膜受体起效；膜制剂缺失下游系统也可无响应。题目必须先限定膜受体型激素及可用检测系统，才能把膜受体列作有依据的优先检查。',
  'references': ['https://pubmed.ncbi.nlm.nih.gov/6061892/'],
  'previous_examples': [{'en': 'Membrane structure and properties: worked example 1',
                         'zh': '融合细胞表面两种荧光由分区分布变为混合，降低温度后混合变慢，可得何结论？',
                         'analysis': '膜上被标记成分能发生移动且该过程受温度影响，支持一定流动性；不能由此直接证明所有物质都可自由通过膜，也不能证明每一种膜蛋白都可同样移动。'},
                        {'en': 'Membrane structure and properties: worked example 2',
                         'zh': '某膜制剂保留完整脂双层却不能响应激素，哪类缺失最值得优先检验？',
                         'analysis': '检验受体及相关膜蛋白是否缺失或失活。双层完整只能说明基本屏障仍在，不能保证信号识别系统完整，仍需结合后续通路排查。'}],
  'previous_test_items': ['Q-BIO-CELL-0011-T01：某药物抑制膜脂运动后胞吞下降，但小分子运输仍部分存在，这是否矛盾？',
                          '判分依据：不矛盾。胞吞需膜形变和囊泡形成，对流动性敏感；不同小分子可经扩散或尚能发挥功能的蛋白运输。两种功能对膜结构变化的依赖程度不完全相同。'],
  'fields': [{'path': 'examples[1].zh',
              'original_value': '某膜制剂保留完整脂双层却不能响应激素，哪类缺失最值得优先检验？',
              'replacement_value': '已知某激素通过细胞膜受体起效。在下游信号检测体系正常的条件下，某膜制剂保留完整脂双层却不能响应该激素，哪类缺失或失活最值得优先检验？'}]},
 {'id': 'CELL-M02',
  'card_id': 'BIO-CELL-0016',
  'slot': 'EX1',
  'reason': '原题没有交代葡萄糖由钠梯度耦联摄取，原答案却直接认定逆梯度共转运。明确题给机制后，延迟才能按梯度尚存推导。',
  'references': ['https://pubmed.ncbi.nlm.nih.gov/616356/'],
  'previous_examples': [{'en': 'Active transport and vesicular transport: worked example 1',
                         'zh': '抑制某钠泵后葡萄糖摄取先正常、随后下降，如何解释延迟？',
                         'analysis': '原有钠梯度短时间仍可驱动协同运输；随着梯度耗散，葡萄糖逆梯度摄取下降。不能因早期不变就断言整个过程与能量无关。'},
                        {'en': 'Active transport and vesicular transport: worked example 2',
                         'zh': '阻断囊泡融合导致胞内分泌蛋白累积但细胞外减少，说明跨膜方式是什么？',
                         'analysis': '支持胞吐依赖囊泡与细胞膜融合。蛋白质积累说明合成与释放可分离，不能将分泌减少等同于蛋白质合成停止。'}],
  'previous_test_items': ['Q-BIO-CELL-0016-T01：人工膜上某蛋白只有在膜外钠浓度较高时才能逆浓度差转运葡萄糖，体系没有ATP。能否称其完全不需要能量？',
                          '判分依据：不能。能量来自预先建立的钠电化学梯度；没有直接加入ATP不等于没有能量来源，梯度耗尽后运输不能持续逆梯度进行。'],
  'fields': [{'path': 'examples[0].zh',
              'original_value': '抑制某钠泵后葡萄糖摄取先正常、随后下降，如何解释延迟？',
              'replacement_value': '已知某细胞利用Na+顺电化学梯度内流的能量，通过同向转运蛋白逆浓度差摄取葡萄糖。抑制维持该Na+梯度的钠泵后，葡萄糖摄取先正常、随后下降，如何解释这一延迟？'}]},
 {'id': 'CELL-M03',
  'card_id': 'BIO-CELL-0019',
  'slot': 'EX1',
  'reason': '“加入双倍酶”可被理解为在原有量上再加2倍，使总量成为3倍；题目需要规定最终有效酶浓度为原2倍，保持体积等条件。',
  'references': [],
  'previous_examples': [{'en': 'Enzyme kinetics temperature and pH: worked example 1',
                         'zh': '底物浓度增大后速率平台为10单位，加入双倍酶后平台约20单位，支持何解释？',
                         'analysis': '原平台主要受酶数量限制，在底物充足及其他条件不变时增加酶提高最大催化能力；这不表示每个酶分子的催化效率提高了一倍。'},
                        {'en': 'Enzyme kinetics temperature and pH: worked example 2',
                         'zh': '研究温度时先将酶和底物混合，再分别放入不同温度水浴，主要问题是什么？',
                         'analysis': '在到达目标温度前反应已发生，且各组升降温过程不同，测得产物包含不受控阶段。应分别预平衡后混合，保持反应时长及取样停止方法一致。'}],
  'previous_test_items': ['Q-BIO-CELL-0019-T01：低温组和高温组反应都慢，转回同一适温后只有低温组恢复。如何解释，并指出结论的限定？',
                          '判分依据：低温主要降低反应速率而未不可逆破坏酶，高温可能导致结构损伤；结论限于该酶、处理温度和时长，不能外推所有酶在任何高温下都不可恢复。'],
  'fields': [{'path': 'examples[0].zh',
              'original_value': '底物浓度增大后速率平台为10单位，加入双倍酶后平台约20单位，支持何解释？',
              'replacement_value': '底物浓度增大后，初始反应速率的平台约为10单位。在保持体系体积及其他条件不变的情况下，将有效酶浓度增至原来的2倍，速率平台约为20单位。这支持何种解释？'}]},
 {'id': 'CELL-M04',
  'card_id': 'BIO-CELL-0025',
  'slot': 'EX1',
  'reason': '“标记二氧化碳”常指碳标记；若比较的是氧的来源，必须明确两组都标记氧元素，才能构成相应追踪对照。',
  'references': ['https://academic.oup.com/plphys/article/177/1/62/6117149'],
  'previous_examples': [{'en': 'Light reactions and photophosphorylation: worked example 1',
                         'zh': '相同光照下，标记水组释放标记氧气，标记二氧化碳组短时不释放相应标记氧气，支持什么？',
                         'analysis': '支持氧气来源于水。实验需控制同位素标记位置和取样时间，避免长期原子交换造成去向复杂化；不说明二氧化碳对光合作用不重要。'},
                        {'en': 'Light reactions and photophosphorylation: worked example 2',
                         'zh': '某物质使类囊体膜质子梯度消散，碳同化速率下降，如何建立因果链？',
                         'analysis': '梯度减弱使ATP合成受限，碳还原与再生等需ATP的过程受阻，进而降低碳同化。还应检测NADPH及膜损伤，避免认定该物质只影响一个环节。'}],
  'previous_test_items': ['Q-BIO-CELL-0025-T01：分离类囊体在有光和适当电子受体等条件下释放氧气，但未形成糖，能否否定光合作用分阶段模型？',
                          '判分依据：不能。类囊体可进行光反应，而糖的形成还需叶绿体基质中的碳固定与还原等酶系及二氧化碳；单一组分不必完成全过程。'],
  'fields': [{'path': 'examples[0].zh',
              'original_value': '相同光照下，标记水组释放标记氧气，标记二氧化碳组短时不释放相应标记氧气，支持什么？',
              'replacement_value': '用氧同位素¹⁸O示踪：相同光照和其他条件下，一组提供H₂¹⁸O及未标记CO₂，另一组提供C¹⁸O₂及未标记水。短时间内前组释放含¹⁸O的氧气，后组未释放相应标记氧气。这支持什么结论？'}]},
 {'id': 'CELL-M05',
  'card_id': 'BIO-CELL-0029',
  'slot': 'T01',
  'reason': '补偿点取决于光下呼吸；只知暗呼吸升高不保证光下呼吸同样升高。原答案遗漏暗呼吸替代光下呼吸的模型前提。',
  'references': ['https://academic.oup.com/plphys/article/177/1/62/6117149'],
  'previous_examples': [{'en': 'Compensation points saturation and limiting factors: worked example 1',
                         'zh': '两叶片暗呼吸相同，低光区总光合斜率甲大于乙，其他条件一致，谁的补偿点更低？',
                         'analysis': '在该低光近似下甲以较小光强即可使总光合等于相同呼吸，补偿点更低。若呼吸不同则需重新比较，不能单凭斜率作普遍判断。'},
                        {'en': 'Compensation points saturation and limiting factors: worked example 2',
                         'zh': '高光下加二氧化碳后净光合增加，加光却无效，能否说二氧化碳是唯一限制？',
                         'analysis': '支持当时碳供应相关限制，但不证明唯一；温度、酶能力等仍可能共同影响。进一步增加碳后也可能出现新的平台和限制因素。'}],
  'previous_test_items': ['Q-BIO-CELL-0029-T01：升温后暗呼吸增加，而低光条件下总光合曲线几乎不变，光补偿点如何变化？说明前提。',
                          '判分依据：在总光合随光强上升且低光曲线基本不变的前提下，需要更强光使总光合抵消更大呼吸，因此补偿点升高；若光合也明显变化则不能照搬。'],
  'fields': [{'path': 'testItems[0]',
              'original_value': 'Q-BIO-CELL-0029-T01：升温后暗呼吸增加，而低光条件下总光合曲线几乎不变，光补偿点如何变化？说明前提。',
              'replacement_value': 'Q-BIO-CELL-0029-T01：升温后暗呼吸增加，而补偿点附近的总光合—光强曲线几乎不变。若光下呼吸与暗呼吸随升温的变化可近似看作相同，光补偿点如何变化？若不采用这一近似，现有信息是否足够？'},
             {'path': 'testItems[1]',
              'original_value': '判分依据：在总光合随光强上升且低光曲线基本不变的前提下，需要更强光使总光合抵消更大呼吸，因此补偿点升高；若光合也明显变化则不能照搬。',
              'replacement_value': '判分依据：在光下呼吸也增加、补偿点附近总光合随光强上升且曲线基本不变的前提下，需要更强光使总光合抵消呼吸，因此光补偿点升高。若只知道暗呼吸增加，却不知道光下呼吸如何变化，现有信息不足以确定补偿点变化；总光合曲线也明显改变时同样需重新比较。'}]},
 {'id': 'CELL-M06',
  'card_id': 'BIO-CELL-0030',
  'slot': 'EX2',
  'reason': '原答案解释为氨基酸碳骨架进入呼吸，必须明确标记碳原子；若标记氨基酸中的氧等，不能直接沿用碳骨架结论。',
  'references': ['https://pubmed.ncbi.nlm.nih.gov/11440898/'],
  'previous_examples': [{'en': 'Metabolic tracing and light-dark apparatus: worked example 1',
                         'zh': '同样材料一装置吸收二氧化碳后气体减少8单位，另一装置不吸收时气体增加2单位，求耗氧与放二氧化碳量。',
                         'analysis': '在所有假设成立且材料代谢可比时，耗氧为8，第二装置满足放碳减耗氧等于2，因此放二氧化碳为10。不能将2直接当作放碳量。'},
                        {'en': 'Metabolic tracing and light-dark apparatus: worked example 2',
                         'zh': '标记氨基酸后来出现在二氧化碳中，能否说核糖体将氨基酸直接转成二氧化碳？',
                         'analysis': '不能。氨基酸可能经代谢分解后碳骨架进入呼吸过程；仅终点标记不能定位直接反应场所，需要时间序列和中间物检测。'}],
  'previous_test_items': ['Q-BIO-CELL-0030-T01：某不吸收二氧化碳的密闭装置体积不变，加入吸收剂的平行装置体积减少5单位，可作什么判断？',
                          '判分依据：在平行可比及物理条件已校正时，耗氧为5单位，不吸收组放二氧化碳也为5单位；仍不能仅凭此排除不产气的其他代谢如乳酸途径。'],
  'fields': [{'path': 'examples[1].zh',
              'original_value': '标记氨基酸后来出现在二氧化碳中，能否说核糖体将氨基酸直接转成二氧化碳？',
              'replacement_value': '给氨基酸的碳原子作同位素标记，随后在二氧化碳中检测到该标记。能否据此说核糖体将氨基酸直接转成二氧化碳？'}]})

def revision(spec):
    return {
        'id': spec['id'], 'version': VERSION, 'date': '2026-10-01',
        'kind': 'model_condition_clarification', 'reason': spec['reason'],
        'previous_values': {f['path']: f['original_value'] for f in spec['fields']},
        'corrected_values': {f['path']: f['replacement_value'] for f in spec['fields']},
        'reference_answer_changed': spec['slot'] == 'T01',
        'conditional_conclusion_changed': False, 'numeric_results_changed': False,
        'references': list(spec['references']), 'human_reviewed': False,
        'independent_review_status': 'content_reviewed_by_independent_ai',
        'independent_review_scope': 'Six specified model conditions only; not whole-card or whole-module certification',
    }


def example_revision(spec):
    out = revision(spec)
    out['previous_prompt'] = spec['fields'][0]['original_value']
    out['answers_changed'] = False
    return out


def expected_source(spec):
    examples = deepcopy(spec['previous_examples'])
    items = list(spec['previous_test_items'])
    if spec['slot'] == 'T01':
        items = [f['replacement_value'] for f in spec['fields']]
    else:
        index = int(spec['slot'][-1]) - 1
        examples[index]['zh'] = spec['fields'][0]['replacement_value']
        examples[index]['content_revision'] = example_revision(spec)
    return examples, items


def apply_biology_cell_model_clarifications(subject, cards):
    """Validate all six targets, then atomically mutate the in-memory source cards."""
    if subject != 'biology':
        return []
    if not isinstance(cards, list):
        raise ValueError('CELL source cards must be a list')
    pending = []
    for spec in SPECS:
        owners = [c for c in cards if isinstance(c, dict) and c.get('id') == spec['card_id']]
        if len(owners) != 1:
            raise ValueError(spec['id'] + ': missing or duplicated source card; no changes applied')
        card = owners[0]
        if card.get('kb') != 'biology' or card.get('module') != 'CELL':
            raise ValueError(spec['id'] + ': changed source identity; no changes applied')
        expected = expected_source(spec)
        old = (card.get('examples') == spec['previous_examples']
               and card.get('testItems') == spec['previous_test_items'])
        new = (card.get('examples'), card.get('testItems')) == expected
        if not old and not new:
            raise ValueError(spec['id'] + ': unfamiliar or partly revised source/answer; no changes applied')
        if (old and REVISION_KEY in card) or (new and card.get(REVISION_KEY) != revision(spec)):
            raise ValueError(spec['id'] + ': missing or conflicting provenance; no changes applied')
        pending.append((card, spec, expected, old))
    audit = []
    for card, spec, (examples, items), changed in pending:
        if changed:
            # Retain all unrelated card fields, including prerequisite and history declarations.
            card['examples'] = examples
            card['testItems'] = items
            card[REVISION_KEY] = revision(spec)
        audit.append(dict(revision(spec), card_id=spec['card_id'],
                          method='post_load_exact_match', applied=changed))
    return audit


def carry_biology_cell_revision(card, questions):
    """Carry old wording to the derived exercise; source correction precedes generation."""
    matches = [s for s in SPECS if s['card_id'] == card.get('id')]
    if not matches:
        return
    spec = matches[0]
    if card.get(REVISION_KEY) != revision(spec) or (card.get('examples'), card.get('testItems')) != expected_source(spec):
        raise ValueError(spec['id'] + ': source must be validated before question generation')
    check = spec['slot'] == 'T01'
    qid = ('Q-' + card['id'] + '-T01') if check else card['id'] + '-APPLY'
    owners = [q for q in questions if isinstance(q, dict) and q.get('id') == qid]
    if len(owners) != 1 or owners[0].get('knowledge_id') != card['id'] or owners[0].get('subject') != 'biology':
        raise ValueError(spec['id'] + ': missing, duplicated or mismatched derived question')
    q = owners[0]
    old_examples = spec['previous_examples']
    expected_prompt = card['testItems'][0].split('：', 1)[1] if check else card['examples'][1]['zh']
    expected_answer = card['testItems'][1].removeprefix('判分依据：') if check else card['examples'][1]['analysis']
    expected_context = '' if check else '同课基础情境：' + card['examples'][0]['zh']
    if (q.get('prompt'), q.get('answer'), q.get('context')) != (expected_prompt, expected_answer, expected_context):
        raise ValueError(spec['id'] + ': derived prompt/answer/context is out of sync')
    content = revision(spec)
    content['previous_prompt'] = spec['previous_test_items'][0].split('：', 1)[1] if check else old_examples[1]['zh']
    content['previous_context'] = '' if check else '同课基础情境：' + old_examples[0]['zh']
    content['answers_changed'] = check
    changes = {'content_revision': content}
    if check:
        answer = revision(spec)
        answer.update(previous_answer=spec['previous_test_items'][1].removeprefix('判分依据：'),
                      explanation_changed=True, judgment_changed=False)
        changes['answer_revision'] = answer
    for key, value in changes.items():
        if key in q and q[key] != value:
            raise ValueError(spec['id'] + ': conflicting derived provenance; no changes applied')
    for key, value in changes.items():
        q[key] = deepcopy(value)
