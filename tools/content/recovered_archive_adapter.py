"""Add verified e92460d teaching sources to the current, independently corrected guides.

The archive is immutable. Current same-ID guides and example overlays win in
full; no question, course, runtime, audio or progress data is imported here.
"""
from copy import deepcopy
import hashlib
import importlib
import json
import re
from pathlib import Path

ARCHIVE = Path(__file__).with_name('archive_e92460d')
ROOT = Path(__file__).resolve().parents[2]
SUPPORTED_VISUALS = {'conic-line-intersections', 'linkage-phase-products'}


def canonical_sha(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True,
                                    separators=(',', ':')).encode('utf-8')).hexdigest()


def read_archive():
    manifest = json.loads((ARCHIVE / 'manifest.json').read_text(encoding='utf-8'))
    # Check every source before importing any module, including relative helpers.
    for module in manifest['modules']:
        path = ROOT / module['archive_path']
        if hashlib.sha256(path.read_bytes()).hexdigest() != module['sha256']:
            raise ValueError('Archived teaching source changed: ' + module['archive_path'])
    groups = {'english': {}, 'science': {}}
    sources = {'english': [], 'science': []}
    origins = {'english': {}, 'science': {}}
    modules = sorted(manifest['modules'], key=lambda m: (
        m['kind'] == 'science', m['kind'] == 'science' and m['guide_variable'] != 'SCIENCE_GUIDES'))
    for module in modules:
        imported = importlib.import_module('content.archive_e92460d.' + Path(module['path']).stem)
        guides = deepcopy(getattr(imported, module['guide_variable']))
        kind = module['kind']
        if groups[kind].keys() & guides.keys():
            raise ValueError('Duplicate archived guide ID')
        groups[kind].update(guides)
        sources[kind].extend(deepcopy(getattr(imported, module['source_variable'])))
        origins[kind].update({kid: module['archive_path'] for kid in guides})
    for kind, guides in groups.items():
        expected = manifest['archived_guides'][kind]
        if len(guides) != expected['count'] or canonical_sha(guides) != expected['canonical_sha256']:
            raise ValueError('Archived guide objects no longer match the recovered delivery: ' + kind)
    return groups, sources, origins, manifest


def merge_english(current, supplements):
    groups, sources, origins, manifest = read_archive()
    guides = groups['english']
    inactive = manifest['inactive_english_ids']
    if sorted(k for k in guides if k.startswith('LISTEN-')) != inactive:
        raise ValueError('Paused listening archive IDs drifted')
    for kid in inactive:
        del guides[kid]
    if not set(current) <= set(guides):
        raise ValueError('A current guide has no recovered counterpart')
    guides.update(deepcopy(current))
    remaining = deepcopy(supplements)
    promoted = []
    for kid, examples in supplements.items():
        if kid in guides:
            if kid in current:
                raise ValueError('Current guide and supplement overlap: ' + kid)
            guides[kid]['examples'] = deepcopy(examples)
            del remaining[kid]
            promoted.append(kid)
    anatomy_adapters = []
    for kid, guide in guides.items():
        anatomy = guide.get('anatomy')
        if anatomy and all(isinstance(p, dict) and 'text' in p and 'parts' not in p for p in anatomy):
            # Schema-only conversion: every original segment is copied unchanged.
            # READ-0016 is the sole explicit exception to current-guide equality.
            if kid in current and kid != 'READ-0016':
                raise ValueError('Unreviewed current-guide anatomy conversion: ' + kid)
            guide['anatomy'] = [{'parts': deepcopy(anatomy)}]
            anatomy_adapters.append(kid)
    report = {'archive_commit': manifest['source_commit'], 'archived_guides': 110,
              'anatomy_adapter_ids': sorted(anatomy_adapters),
              'current_schema_only_exceptions': ['READ-0016'],
              'inactive_listening_ids': inactive, 'preserved_current_ids': sorted(current),
              'promoted_supplement_ids': sorted(promoted),
              'restored_guide_ids': sorted(set(guides) - set(current)),
              'guide_source_paths': origins['english']}
    return guides, remaining, sources['english'], report


def merge_science(current):
    groups, sources, origins, manifest = read_archive()
    guides = groups['science']
    restored_ids = sorted(guides)
    original_guide_sha = {kid: canonical_sha(g) for kid, g in guides.items()}
    if set(current) & set(guides):
        raise ValueError('Current and recovered science guides unexpectedly overlap')
    scope_origins = {}
    for kid, guide in guides.items():
        if guide.get('scope'):
            scope_origins[kid] = {'field': 'scope', 'source_path': origins['science'][kid]}
            continue
        supporting = [s for s in sources['science'] if kid in s.get('supports', []) and s.get('scope')]
        if supporting:
            guide['scope'] = [s['scope'] for s in supporting]
            scope_origins[kid] = {'field': 'source.scope', 'source_urls': [s['url'] for s in supporting]}
        else:
            guide['scope'] = [guide['diagram']['description']]
            scope_origins[kid] = {'field': 'diagram.description', 'source_path': origins['science'][kid]}
    # Require the complete reviewed matrix, including explicit empty decisions.
    # Verify exact current question wording and every source evidence excerpt
    # before adding a declaration. Drift fails before either output is written.
    link_path = Path(__file__).with_name('recovered_science_review_links.json')
    links = json.loads(link_path.read_text(encoding='utf-8'))['guides']
    if set(links) != set(guides):
        raise ValueError('Reviewed science mapping must cover exactly the restored guides')
    datasets = {}
    for kid, record in links.items():
        guide = guides[kid]
        if original_guide_sha[kid] != record['guide_sha256']:
            raise ValueError('Reviewed science guide fingerprint changed: ' + kid)
        sid = guide['subject']
        if sid not in datasets:
            raw = (ROOT / 'js/data' / (sid + '.js')).read_text(encoding='utf-8')
            datasets[sid] = json.loads(re.split(r'window\.\w+\s*=\s*', raw, maxsplit=1)[1].strip().rstrip(';'))
        qids = record['review_question_ids']
        evidence = record['evidence']
        if len(qids) != len(set(qids)) or [e['question_id'] for e in evidence] != qids:
            raise ValueError('Review declarations do not match exact evidence: ' + kid)
        for item in evidence:
            q = datasets[sid]['questions'].get(item['question_id'])
            if not q or q['knowledge_id'] != kid or q['prompt'] != item['question_prompt'] or q['answer'] != item['question_answer'] or canonical_sha(q) != item['question_sha256']:
                raise ValueError('Reviewed science question changed: ' + item['question_id'])
            if not item['passages']:
                raise ValueError('Review declaration has no source passages: ' + kid)
            for passage in item['passages']:
                value = guide
                for field in passage['field'].split('.'):
                    value = value[int(field)] if isinstance(value, list) else value[field]
                if not passage['quote'] or passage['quote'] not in value or Path(passage['source']).name != Path(origins['science'][kid]).name:
                    raise ValueError('Reviewed science passage changed: ' + kid)
        if qids:
            guide['review_question_ids'] = list(qids)
    guides.update(deepcopy(current))
    unsupported = {kid: g['diagram']['visual']['kind'] for kid, g in guides.items()
                   if g.get('diagram', {}).get('visual') and
                   g['diagram']['visual']['kind'] not in SUPPORTED_VISUALS}
    native = [kid for kid, g in guides.items() if g.get('diagram', {}).get('kind') == 'velocity-time'
              or g.get('diagram', {}).get('visual', {}).get('kind') in SUPPORTED_VISUALS]
    report = {'archive_commit': manifest['source_commit'], 'restored_guide_ids': restored_ids,
              'preserved_current_ids': sorted(current), 'scope_adapters': scope_origins,
              'guide_source_paths': origins['science'], 'native_diagram_ids': sorted(native),
              'unsupported_native_visuals': unsupported,
              'unsupported_display': 'Archived visual data is preserved; current UI renders its existing text/node/point fallback.'}
    return guides, sources['science'], report
