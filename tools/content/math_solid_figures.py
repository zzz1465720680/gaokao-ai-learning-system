"""Add reviewed, fixed spatial SVGs without changing original mathematics or evidence maps."""
import json
from copy import deepcopy
from pathlib import Path
D = json.loads(Path(__file__).with_name('math_solid_figures.json').read_text(encoding='utf-8'))

def extend_guides(data, math):
    out = deepcopy(data)
    cards = {card['id']: card for card in math['cards']}
    for item in D['examples']:
        kid, index = item['knowledge_id'], item['index']
        original = cards[kid]['examples'][index]
        ex = out['guides'][kid]['examples'][index]
        if ex['problem'] != item['problem'] or original['zh'] != item['problem'] or ex['answer'] != original['analysis']:
            raise ValueError('Spatial figure original example changed: ' + kid + ':' + str(index))
        for field, stage in [('problem_diagram', 'given'), ('diagram', 'solution')]:
            key = item.get(stage)
            if key:
                figure = D['figures'][key]
                if figure['stage'] != stage:
                    raise ValueError('Spatial figure stage mismatch: ' + key)
                ex[field] = {'title': figure['title'], 'description': figure['description'],
                    'visual': {'kind': 'solid-geometry', 'source': 'fixed-solid-geometry', 'key': key}}
    for item in D['questions']:
        if math['questions'][item['question_id']]['prompt'] != item['prompt']:
            raise ValueError('Spatial figure original question changed: ' + item['question_id'])
    for kid in D['knowledge_ids']:
        keys = [item['solution'] for item in D['examples'] if item['knowledge_id'] == kid and item.get('solution')]
        if not keys:
            continue
        diagram = out['guides'][kid]['diagram']
        diagram['title'] = out['guides'][kid]['title'] + '：空间图与完整文字说明'
        diagram['description'] = '先用空间示意图定位题设对象，再对照原有逐项说明。题设图与带辅助构造的讲解图分阶段展示；透视示意不按比例，不能把图上等长、角度或相交观感当成附加条件。'
        if kid == 'MATH-GEO-0018':
            diagram['description'] = '原平面图与斜二测图使用同一长度单位，明确展示轴夹角45°、x方向长度不变和y方向长度减半的作图规则；不能把原图直角直接转移到斜二测图。计算辅助线与面积结论留在讲解阶段。'
        diagram['visual'] = {'kind': 'solid-geometry-gallery', 'source': 'fixed-solid-geometry', 'knowledge_id': kid}
    out['math_solid_figures'] = {'version': D['version'], 'knowledge_ids': D['knowledge_ids'],
        'figures': len(D['figures']), 'originals_unchanged': True, 'evidence_mappings_unchanged': True,
        'human_reviewed': False}
    return out

def write_registry(root):
    # Fixed authored registry only. No caller URL, SVG markup or dynamic asset path is accepted.
    (root / 'js/data/solidGeometryFigures.js').write_text(
        '/* Generated from tools/content/math_solid_figures.json. Fixed spatial assets only. */\n'
        + 'window.SOLID_GEOMETRY_FIGURES = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
