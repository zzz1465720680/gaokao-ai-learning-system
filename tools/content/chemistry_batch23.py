"""Runtime projection of four accepted unitcell-packing-materials-four-native-20261006 v2 lessons; frozen author bytes stay intact.

Region maps describe the actual displayed panels, including repeated original
references. They never infer whole-lesson contact from shared subject matter.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
B = json.loads(Path(__file__).with_name('chemistry_batch23_baseline.json').read_text())
R = json.loads(Path(__file__).with_name('chemistry_batch23_regions.json').read_text())
KIDS = tuple(B['submissions'])
VERSION = 'chemistry-batch23-five-20261006-v1'
REGIONS = ('concept', 'example0', 'example1', 'diagram')


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def union(*rows):
    return list(dict.fromkeys(q for row in rows for q in row))


def read_source(kid):
    entry = B['submissions'][kid]
    folder = ROOT / 'docs/collaboration/submissions' / entry['batch'] / kid
    for name, key in [('lesson.json', 'lesson_sha256'), ('diagram.svg', 'svg_sha256')]:
        if hashlib.sha256((folder / name).read_bytes()).hexdigest() != entry[key]:
            raise ValueError('Accepted source changed: ' + kid + '/' + name)
    if hashlib.sha256((ROOT / entry['asset']).read_bytes()).hexdigest() != entry['svg_sha256']:
        raise ValueError('SVG differs from accepted source: ' + kid)
    return json.loads((folder / 'lesson.json').read_text())


def converted_guide(kid):
    s = read_source(kid)
    if (s['knowledge_id'], s['schema'], s['status'], s['human_reviewed']) != (kid, 'content-workflow-2', 'AUTHOR_DRAFT', False):
        raise ValueError('Accepted identity changed: ' + kid)
    g = {k: deepcopy(s[k]) for k in ('knowledge_id', 'status', 'human_reviewed', 'title', 'scope', 'pitfalls', 'recap')}
    g.update(subject='chemistry', source_examples_first=True)
    g['concept_review'] = [{k: c[k] for k in ('title', 'body')} for c in s['concepts']]
    g['scope'] += ['回顾：' + item for item in s['recap']]
    g['scope'] += ['来源边界：' + row['limits'] for row in s['sources'] if row.get('limits')]
    g['examples'] = []
    for i, e in enumerate(s['examples']):
        ex = {k: deepcopy(e[k]) for k in ('problem', 'answer', 'assumptions', 'checks', 'transfer')}
        ex.update(id=kid + '-worked-' + str(i + 1), title='原题完整示范 ' + str(i + 1), question_id=e['question_id'], question_preview=e['problem'])
        ex['steps'] = [{'title': '步骤 ' + str(j + 1), 'body': st} for j, st in enumerate(e['steps'])]
        ex['steps'].insert(0, {'title': '前提与模型', 'body': '\n'.join(ex['assumptions'])})
        ex['answer'] += '\n自查：\n' + '\n'.join(ex['checks'])
        g['examples'].append(ex)
    if len(g['examples']) != 2:
        raise ValueError('Only accepted original examples allowed')
    regions = R['lessons'][kid]['regions']
    if set(regions) != set(REGIONS):
        raise ValueError('Four displayed regions required: ' + kid)
    for name in REGIONS:
        region = regions[name]
        ids = region['question_ids']
        edges = region['cross_question_exposures']
        if len(ids) != len(set(ids)) or len(edges) != len({e['question_id'] for e in edges}):
            raise ValueError('Duplicate region contact: ' + kid + '/' + name)
        external = {q for q in ids if not q.startswith(kid + '-APPLY-')}
        if external != {e['question_id'] for e in edges}:
            raise ValueError('Missing or extra cross-contact: ' + kid + '/' + name)
        for e in edges:
            if e['knowledge_id'] != e['question_id'].split('-APPLY-')[0] or e['scope'] not in ('partial-answer', 'core-answer') or not e['detail'].strip():
                raise ValueError('Invalid region strength: ' + kid + '/' + name)
    g['concept_review_question_ids'] = deepcopy(regions['concept']['question_ids'])
    g['example_review_question_ids'] = [deepcopy(regions['example' + str(i)]['question_ids']) for i in range(2)]
    g['diagram'] = {'title': s['title'] + '：完整讲解图', 'description': s['diagram']['fallback'], 'nodes': [],
        'review_question_ids': deepcopy(regions['diagram']['question_ids']),
        'visual': {'kind': 'chemistry-batch23', 'source': 'fixed-accepted-chemistry-batch23', 'knowledge_id': kid, 'asset': B['submissions'][kid]['asset']}}
    g['review_question_ids'] = union(*(regions[name]['question_ids'] for name in REGIONS))
    g['concept_cross_question_exposures'] = deepcopy(regions['concept']['cross_question_exposures'])
    g['example_cross_question_exposures'] = [deepcopy(regions['example' + str(i)]['cross_question_exposures']) for i in range(2)]
    g['diagram_cross_question_exposures'] = deepcopy(regions['diagram']['cross_question_exposures'])
    # Aggregate is exactly the strongest displayed region. No partial region is
    # upgraded merely because another panel gives the target's core answer.
    strongest = {}
    for name in REGIONS:
        for edge in regions[name]['cross_question_exposures']:
            previous = strongest.get(edge['question_id'])
            if previous is None or previous['scope'] == 'partial-answer' and edge['scope'] == 'core-answer':
                strongest[edge['question_id']] = deepcopy(edge)
    g['cross_question_exposures'] = list(strongest.values())
    g['concept_same_question_exposures'] = deepcopy(regions['concept']['same_question_exposures'])
    g['diagram_same_question_exposures'] = deepcopy(regions['diagram']['same_question_exposures'])
    g['example_same_question_exposures'] = [deepcopy(regions['example' + str(i)]['same_question_exposures']) for i in range(2)]
    same = {}
    for name in REGIONS:
        for edge in regions[name]['same_question_exposures']:
            if edge['question_id'] not in same or edge['scope'] == 'core-answer':
                same[edge['question_id']] = deepcopy(edge)
    g['same_question_exposures'] = list(same.values())
    for i, e in enumerate(g['examples']):
        e['same_question_exposures'] = deepcopy(g['example_same_question_exposures'][i])
    g['sources'] = deepcopy(s['sources'])
    g['source'] = '原创协作稿，经内容接纳与运行时集成核验。原作者审查状态保留。来源：' + '；'.join(row.get('title', row.get('id', '来源')) + ' ' + row['url'] for row in s['sources'])
    return g


def extend_guides(data, chemistry):
    if canonical(chemistry) != B['chemistry_sha256']:
        raise ValueError('Original chemistry source dataset changed')
    for kid, fingerprint in B['previous_chemistry_guides'].items():
        if kid not in data['guides'] or canonical(data['guides'][kid]) != fingerprint:
            raise ValueError('Previously accepted chemistry guide changed: ' + kid)
    if set(R['lessons']) != set(KIDS):
        raise ValueError('Region mapping lesson inventory changed')
    guides = {kid: converted_guide(kid) for kid in KIDS}
    for kid, g in guides.items():
        s = read_source(kid)
        for i, e in enumerate(s['examples']):
            q = chemistry['questions'][kid + '-APPLY-' + str(i + 1)]
            if e['problem'] != q['prompt'] or s['original_questions'][i] != q or e['question_id'] != q['id']:
                raise ValueError('Frozen original question changed: ' + q['id'])
        for qid in g['review_question_ids']:
            if qid not in chemistry['questions']:
                raise ValueError('Unknown question: ' + qid)
        for row in g['cross_question_exposures']:
            if chemistry['questions'][row['question_id']]['knowledge_id'] != row['knowledge_id']:
                raise ValueError('Wrong cross target')
    out = deepcopy(data)
    if set(guides) & set(out['guides']):
        raise ValueError('Cannot replace existing guides')
    out['guides'].update(guides)
    examples = sum(len(g['examples']) for g in guides.values())
    steps = sum(len(e['steps']) for g in guides.values() for e in g['examples'])
    out['version'] += '+' + VERSION
    out['meta']['lessons'] += len(KIDS)
    out['meta']['worked_examples'] += examples
    out['meta']['worked_steps'] += steps
    out['meta']['static_svg_diagrams'] += len(KIDS)
    out['meta']['outline_deepened_ids'] += list(KIDS)
    out['meta']['recovery_scope'] += ' Accepted unitcell-packing-materials-four-native-20261006 lessons add 8 original-question demonstrations, ' + str(steps) + ' steps and unchanged static SVGs. Each displayed concept, example and diagram/fallback has explicit scoped contacts; concept-only overlap creates no answer contact. All input guides, original questions, source/author evidence and repaired exposure reports remain unchanged.'
    edges = [r for g in guides.values() for r in g['cross_question_exposures']]
    out['chemistry_batch23_extension'] = {'version': VERSION, 'knowledge_ids': list(KIDS), 'new_questions': 0, 'new_knowledge_points': 0,
        'worked_examples': examples, 'worked_steps': steps, 'static_svg_diagrams': len(KIDS), 'human_reviewed': False,
        'accepted_baseline_commit': B['baseline_commit'], 'author_head': B['author_head'], 'cross_question_exposures': len(edges),
        'core_answer_edges': sum(r['scope'] == 'core-answer' for r in edges), 'partial_answer_edges': sum(r['scope'] == 'partial-answer' for r in edges),
        'question_answer_corrections': []}
    out['sources'].append({'id': VERSION, 'supports': list(KIDS), 'scope': 'Accepted v2 packet runtime projection; frozen source, author evidence, repaired mappings and original review fields preserved. No new source questions or answer corrections.'})
    # The trusted registry stays the final build seam. During bounded replay
    # its guides already exist, so insert only this new batch's metadata before
    # that exact suffix. Preserve every registered guide/figure and unknown field.
    packages = out.get('content_plugins', {}).get('packages', {})
    if packages:
        suffix = ''.join('+' + package_id for package_id in packages)
        prior_version = data['version']
        registered_kids = [kid for package in packages.values() for kid in package['knowledge_ids']]
        prior_ids = data['meta']['outline_deepened_ids']
        prior_sources = data['sources']
        if (not prior_version.endswith(suffix)
                or prior_ids[-len(registered_kids):] != registered_kids
                or [row.get('id') for row in prior_sources[-len(packages):]] != list(packages)):
            raise ValueError('Registered build suffix changed; explicit rebase required')
        out['version'] = prior_version[:-len(suffix)] + '+' + VERSION + suffix
        out['meta']['outline_deepened_ids'] = prior_ids[:-len(registered_kids)] + list(KIDS) + registered_kids
        out['sources'] = deepcopy(prior_sources[:-len(packages)]) + [out['sources'][-1]] + deepcopy(prior_sources[-len(packages):])
    return out

