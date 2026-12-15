"""Narrow, source-backed condition corrections applied after loading raw cards.

Supplied files are never rewritten. Validate every applicable field before any
mutation, and report the actual input value even when it was already corrected.
These checks do not constitute independent teacher review.
"""

CORRECTIONS = (
    {
        'id': 'BIO-CELL-0018-ENDPOINT-CONDITIONS-v1',
        'subject': 'biology', 'card_id': 'BIO-CELL-0018',
        'key': 'conditions', 'index': 0, 'field': 'conditions[0]',
        'original_value': '比较终点产量时应给足反应时间且排除底物耗尽、酶失活或副反应。',
        'corrected_value': '比较终点产量时应保持起始底物等条件可比、给足反应时间，并排除酶失活或副反应的干扰；底物耗尽可形成终点平台，比较初始速率时则需避免底物显著消耗。',
        'reason': '底物耗尽可使产物进程曲线达到平台；初始速率测量才要求底物消耗足够小。比较终点产量还需保持起始条件可比并排除失活和副反应干扰。',
        'references': ['https://www.ncbi.nlm.nih.gov/books/NBK92007/?report=reader'],
    },
    {
        'id': 'PHY-EM-0031-CIRCULAR-MOTION-CONDITIONS-v1',
        'subject': 'physics', 'card_id': 'PHY-EM-0031',
        'key': 'what', 'index': None, 'field': 'what',
        'original_value': '有界匀强磁场中粒子的场内轨迹是圆弧，入射点、出射点和边界几何确定圆心角，再由圆心角比例求运动时间。',
        'corrected_value': '当带电粒子以垂直磁场的速度射入有界匀强磁场且只受磁力时，场内轨迹是圆弧；入射点、出射点和边界几何确定实际圆心角，再由圆心角比例求运动时间。',
        'reason': '只受匀强磁场作用且速度垂直磁场时，磁力提供平面圆周运动的向心力；边界决定实际走过的圆弧。',
        'references': ['https://openstax.org/books/university-physics-volume-2/pages/11-3-motion-of-a-charged-particle-in-a-magnetic-field'],
    },
    {
        'id': 'PHY-EM-0031-VELOCITY-CONDITIONS-v1',
        'subject': 'physics', 'card_id': 'PHY-EM-0031',
        'key': 'conditions', 'index': 1, 'field': 'conditions[1]',
        'original_value': '无其他力，入射速度和电荷符号给定。',
        'corrected_value': '无其他力，入射速度垂直磁场且远低于光速，电荷符号给定；若有平行磁场的速度分量，应同时计入轴向匀速运动，实际轨迹一般不再是平面圆弧。',
        'reason': '非相对论圆周运动关系需限定速度范围；平行磁场的速度分量保持不变，与横向圆周运动合成后通常为螺旋运动。',
        'references': ['https://openstax.org/books/university-physics-volume-2/pages/11-3-motion-of-a-charged-particle-in-a-magnetic-field'],
    },
    {
        'id': 'PHY-EM-0048-MUTUAL-INDUCTANCE-ENERGY-CONDITIONS-v1',
        'subject': 'physics', 'card_id': 'PHY-EM-0048',
        'key': 'formula', 'index': None, 'field': 'formula',
        'original_value': r'互感关系$\mathcal E_2=-M\,\mathrm dI_1/\mathrm dt$（线性模型）；能量核算$W_{\text{输入}}=\Delta E_{\text{机械}}+Q$。',
        'corrected_value': r'互感关系$\mathcal E_2=-M\,\mathrm dI_1/\mathrm dt$（线性模型且互感系数$M$不随时间变化）；所选系统的电磁场储能变化可忽略且无其他能量通道时，$W_{\text{输入}}=\Delta E_{\text{机械}}+Q$。',
        'reason': '由磁通链求导得到感应电动势；只有互感系数不随时间变化时才可写成-M dI/dt。完整能量守恒还包含电磁场储能及其他能量通道，忽略它们需明确条件。',
        'references': [
            'https://openstax.org/books/university-physics-volume-2/pages/14-1-mutual-inductance',
            'https://openstax.org/books/university-physics-volume-2/pages/14-3-energy-in-a-magnetic-field',
        ],
    },
)


def apply_science_boundary_corrections(subject, cards):
    """Reject missing, duplicate or unfamiliar targets before changing a field."""
    pending = []
    for correction in CORRECTIONS:
        if correction['subject'] != subject:
            continue
        kid, key, index = correction['card_id'], correction['key'], correction['index']
        targets = [card for card in cards if card.get('id') == kid]
        if len(targets) != 1:
            raise ValueError(f'{kid}: expected exactly one card for the condition correction')
        target = targets[0]
        label = f"{kid}.{correction['field']}"
        if key not in target:
            raise ValueError(f'{label}: missing correction target')
        if index is not None:
            values = target[key]
            if not isinstance(values, list) or len(values) <= index:
                raise ValueError(f'{label}: missing correction target')
            value = values[index]
        else:
            value = target[key]
        if not isinstance(value, str) or value not in (correction['original_value'], correction['corrected_value']):
            raise ValueError(f'{label}: correction precondition failed; input left unchanged')
        pending.append((target, correction, value))

    provenance = []
    for target, correction, value in pending:
        key, index, corrected = correction['key'], correction['index'], correction['corrected_value']
        if index is None:
            target[key] = corrected
        else:
            target[key][index] = corrected
        provenance.append({
            'id': correction['id'], 'card_id': correction['card_id'],
            'field': correction['field'], 'method': 'post_load_exact_match',
            'original_value': value, 'corrected_value': corrected,
            'applied': value != corrected,
            'reason': correction['reason'], 'references': list(correction['references']),
            'human_reviewed': False,
        })
    return provenance
