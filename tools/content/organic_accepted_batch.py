"""Pinned, data-only whitelist adapter for twelve previously accepted lessons.

No submission code is imported/executed. Original status and question corpus stay
unchanged. Region unions describe content actually displayed together by the
existing guarded science renderer, not whole-lesson visits.
"""
from copy import deepcopy
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
B = json.loads((Path(__file__).with_name('organic_accepted_batch_baseline.json')).read_text())
KIDS = tuple(B['submissions'])
VERSION = 'organic-accepted-batch-20261003-v1'
# Concepts, scope, recap and pitfalls are displayed together. Only concrete
# answer-bearing text is mapped; general naming rules do not expose example 2.
HYDRO_CONCEPT = {
    '0002': [1], '0006': [1, 2], '0007': [1, 2], '0008': [1, 2],
    '0009': [1, 2], '0010': [1, 2], '0011': [1, 2], '0012': [1, 2],
}
CROSS = {
    '0006': ['CHEM-ORGC-0004-APPLY-1'],
    '0008': ['CHEM-ORGC-0006-APPLY-2', 'CHEM-ORGC-0004-APPLY-1'],
    '0011': ['CHEM-ORGC-0003-APPLY-1'],
    '0023': ['CHEM-ORGC-0018-APPLY-1', 'CHEM-ORGC-0018-APPLY-2'],
    '0024': ['CHEM-ORGC-0023-APPLY-2'],
}


def canonical(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def union(*rows):
    return list(dict.fromkeys(q for row in rows for q in row))


def read_source(kid):
    entry = B['submissions'][kid]
    directory = ROOT / 'docs/collaboration/submissions' / entry['package'] / kid
    for name, key in [('lesson.json', 'lesson_sha256'), ('diagram.svg', 'svg_sha256')]:
        if hashlib.sha256((directory / name).read_bytes()).hexdigest() != entry[key]:
            raise ValueError('Accepted source changed: ' + kid + '/' + name)
    if hashlib.sha256((ROOT / entry['asset']).read_bytes()).hexdigest() != entry['svg_sha256']:
        raise ValueError('Runtime SVG differs from accepted source: ' + kid)
    return json.loads((directory / 'lesson.json').read_text())


def converted_guide(kid):
    s = read_source(kid)
    if s['knowledge_id'] != kid or s['status'] != 'AUTHOR_DRAFT' or s['human_reviewed'] is not False:
        raise ValueError('Identity or review status changed: ' + kid)
    hydro = B['submissions'][kid]['package'] == 'organic-hydrocarbon-evidence'
    if (s.get('schema_version') if hydro else s.get('schema')) != ('gaokao-content-handoff-1' if hydro else 'content-workflow-1'):
        raise ValueError('Unaccepted schema')
    # Explicit projection, never copy unknown author fields into runtime.
    g = {key: deepcopy(s[key]) for key in ('knowledge_id', 'status', 'human_reviewed', 'title', 'scope', 'pitfalls', 'recap')}
    g.update(subject='chemistry', source_examples_first=True)
    concepts = s['concept_review'] if hydro else s['concepts']
    g['concept_review'] = [{key: c[key] for key in ('title', 'body')} for c in concepts]
    g['scope'] += [c['title'] + '：' + c['body'] for c in g['concept_review']]
    g['examples'] = []
    for i, e in enumerate(s['examples']):
        ex = {key: deepcopy(e[key]) for key in ('problem', 'answer', 'assumptions', 'checks', 'transfer')}
        ex.update(id=kid + '-worked-' + str(i + 1), title=e['title'] if hydro else '原题完整示范 ' + str(i + 1),
                  question_preview='展开后查看原题、前提与完整推导。')
        ex['steps'] = ([{key: st[key] for key in ('title', 'body')} for st in e['steps']] if hydro else
                       [{'title': '步骤 ' + str(j + 1), 'body': st} for j, st in enumerate(e['steps'])])
        ex['problem'] += '\n前提与模型：\n' + '\n'.join(ex['assumptions'])
        ex['answer'] += '\n自查：\n' + '\n'.join(ex['checks'])
        g['examples'].append(ex)
    if len(g['examples']) != 2:
        raise ValueError('Only two frozen examples are allowed')
    if hydro:
        g['example_review_question_ids'] = deepcopy(s['example_review_question_ids'])
        g['concept_review_question_ids'] = [kid + '-APPLY-' + str(i) for i in HYDRO_CONCEPT[kid[-4:]]]
        if kid.endswith('0011'):
            g['concept_review_question_ids'].append('CHEM-ORGC-0003-APPLY-1')
        g['diagram'] = {key: deepcopy(s['diagram'][key]) for key in ('title', 'description', 'nodes', 'review_question_ids')}
        reasons = s['exposure_reasons']
    else:
        exposure = s['exposure']
        g['concept_review_question_ids'] = union(exposure['concepts']['question_ids'], exposure['other_text']['question_ids'])
        g['example_review_question_ids'] = []
        for i in range(2):
            rows = [r['question_id'] for r in exposure['examples']['reasons'] if r['locator'].startswith('/examples/' + str(i) + '/')]
            g['example_review_question_ids'].append(union(rows))
        if set(union(*g['example_review_question_ids'])) != set(exposure['examples']['question_ids']):
            raise ValueError('Example reason cannot be located: ' + kid)
        g['diagram'] = {'title': s['title'] + '：结构与证据图', 'description': s['diagram']['fallback'], 'nodes': [],
                        'review_question_ids': union(exposure['diagram_svg']['question_ids'], exposure['diagram_fallback']['question_ids'])}
        reasons = [r for region in exposure.values() for r in region['reasons']]
    g['diagram']['visual'] = {'kind': 'organic-accepted-batch', 'source': 'fixed-accepted-organic-batch',
                              'knowledge_id': kid, 'asset': B['submissions'][kid]['asset']}
    g['review_question_ids'] = union(g['concept_review_question_ids'], *g['example_review_question_ids'], g['diagram']['review_question_ids'])
    edges = []
    for qid in CROSS.get(kid[-4:], []):
        reason = next(r['reason'] for r in reasons if r['question_id'] == qid)
        edges.append({'question_id': qid, 'knowledge_id': qid.split('-APPLY-')[0], 'scope': 'partial-answer', 'detail': reason})
    if edges:
        g['cross_question_exposures'] = edges
    # Sources are informational and text-rendered; no arbitrary URL is fetched.
    g['sources'] = deepcopy(s['sources'])
    g['source'] = '原创协作稿，经内容接纳与集成核验；未经独立教师审校。来源：' + '；'.join(
        row.get('title', row.get('id', '来源')) + ' ' + row['url'] for row in s['sources'])
    return g


def extend_guides(data, chemistry):
    if canonical(data) != B['science_sha256'] or canonical(chemistry) != B['chemistry_sha256']:
        raise ValueError('Baseline corpus changed; explicit integration review required')
    guides = {kid: converted_guide(kid) for kid in KIDS}
    for kid, g in guides.items():
        s = read_source(kid)
        for i, e in enumerate(s['examples']):
            q = chemistry['questions'][kid + '-APPLY-' + str(i + 1)]
            if e['problem'] != q['prompt']:
                raise ValueError('Original question changed: ' + q['id'])
            if 'original_questions' in s and s['original_questions'][i] != q:
                raise ValueError('Workflow original question snapshot changed: ' + q['id'])
        declared = {e['question_id']: e for e in g.get('cross_question_exposures', [])}
        actual = set()
        for qid in g['review_question_ids']:
            q = chemistry['questions'][qid]
            if q['knowledge_id'] != kid:
                actual.add(qid)
                if qid not in declared or declared[qid]['knowledge_id'] != q['knowledge_id']:
                    raise ValueError('Undeclared cross-question exposure: ' + qid)
        if actual != set(declared):
            raise ValueError('Unused cross-question declaration')
    out = deepcopy(data)
    if set(guides) & set(out['guides']):
        raise ValueError('Cannot replace an existing guide')
    out['guides'].update(guides)
    steps = sum(len(e['steps']) for g in guides.values() for e in g['examples'])
    out['version'] += '+' + VERSION
    out['meta']['lessons'] += 12
    out['meta']['worked_examples'] += 24
    out['meta']['worked_steps'] += steps
    out['meta']['static_svg_diagrams'] = out['meta'].get('static_svg_diagrams', 0) + 12
    out['meta']['outline_deepened_ids'] += list(KIDS)
    out['meta']['recovery_scope'] += ' Twelve accepted organic lessons add 24 source-question demonstrations and 12 fixed SVGs with simultaneous readable text; seven bounded partial-answer cross-topic edges. Prior 58 science guides and all original question objects remain unchanged.'
    out['organic_accepted_batch_extension'] = {'version': VERSION, 'knowledge_ids': list(KIDS), 'new_questions': 0, 'new_knowledge_points': 0,
        'worked_examples': 24, 'worked_steps': steps, 'static_svg_diagrams': 12, 'human_reviewed': False,
        'submission_commits': ['c8028df3c625d5f7cfca949d1b5fd642d9763a53', '407021a69fdbf42cdfbae22782ea8f60030b2f77'],
        'accepted_biomolecules_maintainer_revision': '62cf2a', 'cross_question_exposures': 7, 'partial_answer_exposures': 7}
    out['sources'].append({'id': VERSION, 'supports': list(KIDS), 'scope': 'Previously accepted hydrocarbon8 and maintained biomolecule4, data-only whitelist conversion; not teacher certification.'})
    return out
