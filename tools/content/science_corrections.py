"""Explicit, narrowly checked corrections to loaded science source content.

Never write the supplied packages. The raw package checksum remains provenance
for those bytes; each generated correction is reported separately and is not a
claim of independent teacher review.
"""

CARD_ID = 'CHEM-PRIN-0016'
ORIGINAL_PITFALL = '理想恒温下反应商不因等比例浓缩而变。'
CORRECTED_PITFALL = '理想恒温下，气体净计量数$\\Delta n_g=0$时，反应商不因等比例浓缩而变。'
CORRECTION_NOTICE = '生成内容另有明确标注的条件纠错，原始文件保持不变；纠错尚未经独立教师审校。'


def apply_science_corrections(subject, cards):
    """Change only a recognized loaded field and return its honest provenance.

    Reapplying is safe, including with an already-correct input package. An
    absent/ambiguous target or an unfamiliar value is an error, never a license
    to overwrite customized input. Validation precedes any mutation.
    """
    if subject != 'chemistry':
        return []
    targets = [card for card in cards if card.get('id') == CARD_ID]
    if len(targets) != 1:
        raise ValueError(f'{CARD_ID}: expected exactly one card for the condition correction')
    pitfalls = targets[0].get('pitfalls')
    if not isinstance(pitfalls, list) or not pitfalls:
        raise ValueError(f'{CARD_ID}.pitfalls[0]: missing correction target')
    original = pitfalls[0]
    if original not in (ORIGINAL_PITFALL, CORRECTED_PITFALL):
        raise ValueError(f'{CARD_ID}.pitfalls[0]: correction precondition failed; input left unchanged')
    pitfalls[0] = CORRECTED_PITFALL
    return [{
        'id': 'CHEM-PRIN-0016-PITFALL-DELTA-N-G-v1',
        'card_id': CARD_ID,
        'field': 'pitfalls[0]',
        'method': 'post_load_exact_match',
        'original_value': original,
        'corrected_value': CORRECTED_PITFALL,
        'applied': original != CORRECTED_PITFALL,
        'reason': '等比例改变气体浓度时，Q 随 λ^(Δn_g) 缩放；Δn_g=0 时该因子才恒为 1。',
        'reference': 'https://openstax.org/books/chemistry-2e/pages/13-3-shifting-equilibria-le-chateliers-principle',
        'human_reviewed': False,
    }]
