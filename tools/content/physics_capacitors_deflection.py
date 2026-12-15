"""Incrementally append five capacitors/deflection guides and staged figures.

Retain every current guide, source question/revision and author file. Mother
IDs are material receipts, while bank same/cross contacts keep region strength.
"""
from copy import deepcopy
from pathlib import Path
import json
import re
import xml.etree.ElementTree as ET

HERE = Path(__file__).parent
ROOT = HERE.parents[1]
B = json.loads((HERE / 'physics_capacitors_deflection_baseline.json').read_text())
D = json.loads((HERE / 'physics_capacitors_deflection_revision.json').read_text())
A = json.loads((HERE / 'physics_capacitors_deflection_figures.json').read_text())
KIDS = tuple(D['knowledge_ids'])
VERSION = D['version']
CONTRACT = 'physics-capacitors-deflection-four-v1'
AUTHOR_HEAD = 'b7ad31b5f7bdcc9bc76708e3b16c9d193e08921d'


def counts(guides):
    return [len(guides), sum(len(g['examples']) for g in guides.values()),
            sum(len(e['steps']) for g in guides.values() for e in g['examples'])]


def dataset(path):
    return json.loads(re.split(r'window\.\w+\s*=\s*', path.read_text(), 1)[1].strip().rstrip(';'))


def validate(physics):
    if [len(physics['cards']), len(physics['lessons']), len(physics['questions'])] != B['physics_counts']:
        raise ValueError('Physics source inventory changed')
    cards = {c['id']: c for c in physics['cards']}
    lessons = {l['id']: l for l in physics['lessons']}
    for kid in KIDS:
        if cards[kid] != B['source_cards'][kid] or lessons[kid] != B['source_lessons'][kid]:
            raise ValueError('Original source or revisions changed: ' + kid)
        g = D['guides'][kid]
        author = json.loads((ROOT / g['source_refs'][0]).read_text())
        if (g['knowledge_id'], g['subject'], g['source_examples_first'], g['human_reviewed']) != (kid, 'physics', True, False):
            raise ValueError('Guide identity changed: ' + kid)
        for key, authored in [('concept_review', 'concepts'), ('scope', 'scope'), ('recap', 'recap'), ('pitfalls', 'pitfalls')]:
            if g[key] != author[authored]:
                raise ValueError('Authored text changed: ' + kid + '/' + key)
        if len(g['examples']) != 2 or len(cards[kid]['examples']) != 1:
            raise ValueError('Expected one original mother and one training demonstration')
        for i, e in enumerate(g['examples']):
            c = cards[kid]
            problem = c['examples'][0]['zh'] if i == 0 else c['trainItems'][0]
            answer = c['examples'][0]['analysis'] if i == 0 else c['trainItems'][1]
            authored = author['examples'][i]
            if (e['problem'], e['question_preview'], e['answer']) != (problem, problem, answer):
                raise ValueError('Original problem or answer replaced: ' + kid)
            if len(e['steps']) != 8 or any(not st['title'].strip() or not st['body'].strip() for st in e['steps']):
                raise ValueError('Incomplete eight-step demonstration: ' + kid)
            if any(st not in e['steps'][j]['body'] for j, st in enumerate(authored['steps'])):
                raise ValueError('Authored reasoning lost or reordered: ' + kid)
            if any(value not in e['steps'][0]['body'] for value in authored['assumptions']) or any(value not in e['steps'][-1]['body'] for value in authored['checks'] + [authored['answer']]):
                raise ValueError('Conditions, explanation or checks lost: ' + kid)
            if e['same_question_exposures'] != g['example_same_question_exposures'][i]:
                raise ValueError('Partial own references must not reveal related answers')
        rows = [g['concept_review_question_ids'], g['diagram']['review_question_ids'], *g['example_review_question_ids']]
        if len(rows) != 4 or any(not isinstance(row, list) or len(row) != len(set(row)) for row in rows):
            raise ValueError('Malformed region matrix: ' + kid)
        if set(g['review_question_ids']) != {q for row in rows for q in row} or any(q not in physics['questions'] for row in rows for q in row):
            raise ValueError('Unknown or omitted bank question: ' + kid)
        for prefix, own in [('cross', False), ('same', True)]:
            aggregate = {r['question_id']: r for r in g[prefix + '_question_exposures']}
            contacts = [g['concept_' + prefix + '_question_exposures'], g['diagram_' + prefix + '_question_exposures'], *g['example_' + prefix + '_question_exposures']]
            expected = {qid for row in rows for qid in row if (physics['questions'][qid]['knowledge_id'] == kid) == own}
            if set(aggregate) != expected:
                raise ValueError('Aggregate contacts differ from rendered regions: ' + kid)
            for row, edges in zip(rows, contacts):
                expected = {qid for qid in row if qid in aggregate}
                if {r['question_id'] for r in edges} != expected or len(edges) != len(expected):
                    raise ValueError('Region contacts changed: ' + kid)
                for edge in edges:
                    if edge['knowledge_id'] != physics['questions'][edge['question_id']]['knowledge_id'] or edge['scope'] not in ('partial-answer', 'core-answer') or not edge['detail'].strip():
                        raise ValueError('Invalid region strength')
            for qid, edge in aggregate.items():
                strongest = 'core-answer' if any(r['scope'] == 'core-answer' for row in contacts for r in row if r['question_id'] == qid) else 'partial-answer'
                if edge['scope'] != strongest:
                    raise ValueError('Aggregate must reflect the strongest actual region')
        mother_rows = [g['reference_examples'], g['concept_reference_examples'], g['diagram_reference_examples'], *(e['reference_examples'] for e in g['examples'])]
        for row in mother_rows:
            for edge in row:
                source = cards[edge['knowledge_id']]['examples'][0]
                if edge['scope'] not in ('partial-answer', 'core-answer') or edge['snapshot']['prompt'] != source['zh'] or edge['snapshot']['answer'] != source['analysis']:
                    raise ValueError('Mother material receipt differs from source')
        if kid != 'PHY-EM-0014' and (g['diagram']['review_question_ids'] or g['diagram_reference_examples']):
            raise ValueError('Generic conditions diagram must not claim solution contact')
    for qid, q in B['source_questions'].items():
        if physics['questions'][qid] != q:
            raise ValueError('Bounded original question/context changed: ' + qid)
    for kid, original in B['source_prerequisites'].items():
        if cards[kid] != original['card'] or lessons[kid] != original['lesson']:
            raise ValueError('Affected prerequisite changed: ' + kid)
    for row in A['examples']:
        c = cards[row['knowledge_id']]
        if row['problem'] != (c['examples'][0]['zh'] if row['index'] == 0 else c['trainItems'][0]):
            raise ValueError('Figure original problem changed')
        for stage in ('given', 'solution'):
            if A['figures'][row[stage]]['stage'] != stage:
                raise ValueError('Figure stage mismatch')
    for row in A['questions']:
        q = physics['questions'][row['question_id']]
        if (row['prompt'], row['context']) != (q['prompt'], q.get('context', '')) or A['figures'][row['given']]['stage'] != 'given':
            raise ValueError('Question figure condition or stage changed')


def extend_guides(data, physics):
    validate(physics)
    if counts(data['guides']) != [data['meta'][key] for key in ('lessons', 'worked_examples', 'worked_steps')]:
        raise ValueError('Current metadata differs from current objects')
    if set(KIDS) & set(data['guides']):
        raise ValueError('Do not replace existing guides or apply twice')
    ready = set(data['guides'])
    if [k for k in physics['order'] if k in ready] != B['prior_physics_ids'] or [k for k in physics['order'] if k not in ready][:len(KIDS)] != list(KIDS):
        raise ValueError('Physics baseline/order changed; check for another published result')
    for kid in KIDS:
        if not set(B['source_cards'][kid]['prereq']) <= ready:
            raise ValueError('Prerequisite is not ready: ' + kid)
        ready.add(kid)
    out = deepcopy(data)
    out['guides'].update(deepcopy(D['guides']))
    out['version'] += '+' + VERSION
    delta = counts(D['guides'])
    for key, n in zip(('lessons', 'worked_examples', 'worked_steps'), delta):
        out['meta'][key] += n
    out['meta']['outline_deepened_ids'] += list(KIDS)
    out['meta']['recovery_scope'] += ' Four new physics capacitors/deflection guides append eight unchanged original-question demonstrations and sixteen separate example given/solution SVGs plus one gated concept-screen SVG. Same-question, cross-question and material-only mother contacts retain per-region strength; original sources, current guides and storage APIs remain.'
    out['physics_capacitors_deflection_extension'] = {'version': VERSION, 'knowledge_ids': list(KIDS),
        'new_knowledge_points': 0, 'new_questions': 0, 'worked_examples': delta[1], 'worked_steps': delta[2],
        'original_mother_examples': 4, 'original_training_demonstrations': 4, 'static_svg_diagrams': 17,
        'native_diagrams_added': 0, 'human_reviewed': False, 'author_head': AUTHOR_HEAD}
    out['sources'].append({'id': VERSION, 'supports': list(KIDS), 'sources': deepcopy(D['sources']),
        'scope': 'Retained original demonstrations; partial/core contact and mother material receipts are exposure, not independent correctness or mastery.'})
    return out


def extend_figures(current):
    if set(current['figures']) & set(A['figures']) or set(current['knowledge_ids']) & set(KIDS):
        raise ValueError('Do not replace current figure mappings')
    out = deepcopy(current)
    out['version'] += '+' + VERSION
    for key in ('knowledge_ids', 'new_knowledge_ids', 'examples', 'questions'):
        out[key] += deepcopy(A[key])
    out['figures'].update(deepcopy(A['figures']))
    return out


def build_assets(root):
    ns = 'http://www.w3.org/2000/svg'
    ET.register_namespace('', ns)
    for item in A['figures'].values():
        original = ET.parse(root / item['source_asset']).getroot()
        svg = ET.Element('{' + ns + '}svg', {'viewBox': f"0 0 {item['width']} {item['height']}",
            'width': str(item['width']), 'height': str(item['height']), 'font-family': original.attrib.get('font-family', 'Noto Sans CJK SC, sans-serif'),
            'role': 'img', 'aria-labelledby': 'title desc', 'data-physics-stage': item['stage']})
        ET.SubElement(svg, '{' + ns + '}title', {'id': 'title'}).text = item['title']
        ET.SubElement(svg, '{' + ns + '}desc', {'id': 'desc'}).text = item['description']
        svg.append(deepcopy(original.find('{' + ns + '}defs')))
        ET.SubElement(svg, '{' + ns + '}rect', {'width': str(item['width']), 'height': str(item['height']), 'fill': '#f4f8fc'})
        ET.SubElement(svg, '{' + ns + '}text', {'x': '32', 'y': '52', 'font-size': '26', 'font-weight': '700', 'fill': '#18283d'}).text = item['title']
        for index, stage in enumerate(item['source_stages']):
            source_panel = original.find(".//{" + ns + "}g[@id='" + stage + "']")
            if source_panel is None:
                raise ValueError('Missing original SVG stage: ' + stage)
            panel = deepcopy(source_panel)
            panel.attrib['transform'] = f'translate(0 {80 + 370 * index})'
            svg.append(panel)
        (root / item['asset']).write_bytes(ET.tostring(svg, encoding='utf-8', xml_declaration=False) + b'\n')


def build_figures(root):
    figures = extend_figures(dataset(root / 'js/data/physicsKinematicsFigures.js'))
    build_assets(root)
    (root / 'js/data/physicsKinematicsFigures.js').write_text('/* Generated by tools/build_teaching_guides.py; fixed physics figures. */\nwindow.PHYSICS_KINEMATICS_FIGURES = ' + json.dumps(figures, ensure_ascii=False, separators=(',', ':')) + ';\n')


def apply_current(root=ROOT):
    """Append this batch to the caller's current snapshot, retaining other subjects."""
    physics = dataset(root / 'js/data/physics.js')
    guides = extend_guides(dataset(root / 'js/data/scienceGuides.js'), physics)
    figures = extend_figures(dataset(root / 'js/data/physicsKinematicsFigures.js'))
    report = json.loads((root / 'docs/recovery/teaching-build.json').read_text())
    build_assets(root)
    for name, global_name, value in [('scienceGuides.js', 'SCIENCE_GUIDES', guides),
                                     ('physicsKinematicsFigures.js', 'PHYSICS_KINEMATICS_FIGURES', figures)]:
        (root / 'js/data' / name).write_text('/* Generated by tools/build_teaching_guides.py; recovery scope is explicit. */\nwindow.' + global_name + ' = ' + json.dumps(value, ensure_ascii=False, separators=(',', ':')) + ';\n')
    report['science'] = guides['meta']
    (root / 'docs/recovery/teaching-build.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    return {'science': counts(guides['guides']),
            'physics': counts({k:g for k,g in guides['guides'].items() if g['subject']=='physics'}),
            'chemistry': len([g for g in guides['guides'].values() if g['subject']=='chemistry'])}


if __name__ == '__main__':
    print(json.dumps(apply_current(), ensure_ascii=False))
