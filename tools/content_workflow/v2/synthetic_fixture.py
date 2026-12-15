#!/usr/bin/env python3
"""Deterministic, explicitly fictional workflow fixtures. No network or real lessons.

Import ``make_fixture`` to prepare an incomplete checkpoint and populate a fresh
synthetic author directory. Run this file with --out DIR --count {3,5} for a
complete prepare -> incomplete check -> author -> final check -> deliver demo.
All files are confined to a NEW output directory; no Git writes are performed.
"""
import argparse
import json
from pathlib import Path
import shutil

import workflow


SYNTHETIC_BASE = '1' * 40


def dump(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(workflow.canonical(value))


def populate_author(fixture):
    """Replace placeholders with fictional structure-only content, never teaching."""
    author = fixture['author']
    ids = fixture['ids']
    for kid in ids:
        path = author / kid / 'lesson.json'
        lesson = workflow.load(path)
        qid = lesson['original_examples'][0]['question_id']
        marker = 'SYNTHETIC TOKEN ' + qid
        lesson.update({
            'title': 'SYNTHETIC TEST ONLY: ' + kid,
            'scope': ['Fictional schema exercise; not educational content.'],
            'concepts': [{'title': 'Fictional test concept', 'body': 'A made-up token has no subject-matter meaning.'}],
            'examples': [{
                'question_id': qid,
                'problem': lesson['original_examples'][0]['problem'],
                'assumptions': ['This is a fictional fixture only.'],
                'steps': ['Read the synthetic token.', 'Copy the synthetic token.', 'Compare the synthetic token.'],
                'answer': marker,
                'checks': ['The token matches the fictional source object.'],
                'transfer': 'No real learning outcome is asserted.',
            }],
            'diagram': {'file': 'diagram.svg', 'fallback': 'A labeled test rectangle: ' + marker},
            'pitfalls': ['Do not interpret this fixture as validated teaching material.'],
            'recap': ['This batch demonstrates file and evidence structure only.'],
            'sources': [{
                'id': 'synthetic-source',
                'url': 'https://example.invalid/synthetic-fixture',
                'locator': 'Fictional test declaration, section 1; no network source was read.',
                'supports': ['Synthetic schema coverage only.'],
                'limits': 'The read flag is test data, not a claim of actual independent research.',
                'read': True,
            }],
        })
        exposure = {}
        for area in workflow.AREAS:
            exposure[area] = {
                'question_ids': [], 'reasons': [],
                'note': 'Synthetic fixture declaration; semantic completeness is unverified.',
            }
        for area, locator in (
            ('examples', '/examples/0/answer'),
            ('diagram_svg', 'svg:text'),
            ('diagram_fallback', '/diagram/fallback'),
        ):
            exposure[area]['question_ids'] = [qid]
            exposure[area]['reasons'] = [{
                'question_id': qid,
                'locator': locator,
                'excerpt': marker,
                'reason': 'This fictional token explicitly names the synthetic question.',
            }]
        lesson['exposure'] = exposure
        dump(path, lesson)
        svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 400">'
               '<title>SYNTHETIC TEST ONLY</title>'
               '<desc>Fictional labeled rectangle for mechanical testing.</desc>'
               '<rect x="20" y="20" width="860" height="360" fill="none" stroke="black"/>'
               '<text x="40" y="80" font-size="28">' + marker + '</text></svg>\n')
        (author / kid / 'diagram.svg').write_text(svg, encoding='utf-8')
    dump(author / 'review.json', {
        'schema': workflow.VERSION,
        'lessons': {kid: {
            'self_review_complete': True,
            'evidence_refs': ['synthetic-source'],
            'limitations': ['SYNTHETIC TEST ONLY; no independent or human review performed.'],
            'correction_proposals': [],
        } for kid in ids},
        'unverified': ['Scientific, exposure, runtime/device and visual review are unverified.'],
    })
    return fixture


def make_fixture(tmp, count=3, base_commit=SYNTHETIC_BASE):
    """Create a prepared packet, failed incomplete checkpoint, and filled author.

    ``tmp`` must be absent or empty. Returns Paths under tmp, the fixed packet link,
    lesson IDs, config, prepare result and incomplete-check result. The populated
    author is suitable for ``workflow.check``; nothing is delivered implicitly.
    """
    if count not in (3, 5):
        raise ValueError('synthetic demos intentionally support only 3 or 5 lessons')
    root = Path(tmp)
    root.mkdir(parents=True, exist_ok=True)
    if any(root.iterdir()):
        raise ValueError('fixture output must be empty')
    source = root / 'source'
    source.mkdir()
    ids = ['synthetic-%02d' % (i + 1) for i in range(count)]
    snapshot_rel = 'docs/synthetic/source.snapshot.json'
    snapshot = {'base_commit': base_commit, 'lessons': {}, 'questions': {}}
    for kid in ids:
        qid = 'question-' + kid
        problem = 'SYNTHETIC PROBLEM: echo the fictional token for ' + qid + '.'
        question = {'id': qid, 'kind': 'synthetic-test-only', 'problem': problem,
                    'metadata': {'fixture': True, 'original_order': len(snapshot['questions'])}}
        snapshot['questions'][qid] = question
        snapshot['lessons'][kid] = {
            'original_examples': [{'question_id': qid, 'problem': problem}],
            'source_object': {'knowledge_id': kid, 'synthetic': True, 'original_field': 'retained'},
        }
    dump(source / snapshot_rel, snapshot)
    policy_rel = 'docs/synthetic/source-note.txt'
    (source / policy_rel).write_text('SYNTHETIC TEST ONLY. No real teaching content.\n', encoding='utf-8')
    config = {
        'schema': workflow.VERSION,
        'task_id': 'synthetic-%d-lesson-batch' % count,
        'base_commit': base_commit,
        'subject': 'Fictional structural test only',
        'synthetic': True,
        'lessons': [{'id': kid, 'goals': ['Exercise deterministic file validation only.'],
                     'special_diagram': 'A labeled synthetic rectangle.'} for kid in ids],
        'snapshot': snapshot_rel,
        'source_refs': [snapshot_rel, policy_rel],
        'submission_prefix': 'docs/collaboration/submissions/synthetic-batch',
        'extra_allowlist': [],
    }
    config_path = root / 'config.json'
    dump(config_path, config)
    packet = root / 'packet'
    prepared = workflow.prepare(config_path, source, packet)
    packet_url = 'https://github.com/example/synthetic/tree/' + base_commit + '/docs/collaboration/packets/synthetic'
    author = root / 'author'
    shutil.copytree(packet / 'templates', author)
    incomplete = workflow.check(packet, author, packet_url, root / 'incomplete-check')
    if incomplete['status'] != 'checkpoint' or incomplete['mechanical_checks'] != 'failed':
        raise AssertionError('unfilled templates must produce an incomplete checkpoint')
    fixture = {
        'root': root, 'source': source, 'config_path': config_path, 'config': config,
        'snapshot_path': source / snapshot_rel, 'packet': packet, 'author': author,
        'packet_url': packet_url, 'ids': ids, 'prepared': prepared, 'incomplete': incomplete,
    }
    return populate_author(fixture)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, required=True, help='new empty synthetic demo directory')
    parser.add_argument('--count', type=int, choices=(3, 5), default=3)
    args = parser.parse_args(argv)
    fixture = make_fixture(args.out, args.count)
    result = workflow.check(fixture['packet'], fixture['author'], fixture['packet_url'], args.out / 'final-check')
    bundle = workflow.deliver(fixture['packet'], fixture['author'], fixture['packet_url'],
                              args.out / 'final-check/check.json', args.out / 'bundle')
    summary = {
        'synthetic': True,
        'lessons': args.count,
        'prepared': fixture['prepared']['status'],
        'incomplete_checkpoint': fixture['incomplete']['status'],
        'final_check': result['status'],
        'delivery': bundle['status'],
        'bundle': bundle['bundle'],
        'scope': bundle['scope']['status'],
        'render': result['render']['status'],
        'packet_url': fixture['packet_url'],
        'note': 'Fictional mechanical demo only; all independent/human review remains unverified.',
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
