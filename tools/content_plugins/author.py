"""Small maintainer entrypoint for the existing science-guide module service.

init creates a draft, not a course. check is read-only; apply adds accepted guide
objects. Existing course IDs are never implicitly replaced. No network, hashes,
model calls, commits or deployment are performed here.
"""
import argparse
from copy import deepcopy
import json
from pathlib import Path
import re

TEMPLATE = Path(__file__).with_name('templates') / 'science-module.template.json'
MODULE_ID = re.compile(r'[a-z][a-z0-9]*(?:-[a-z0-9]+)*\Z')
KNOWLEDGE_ID = re.compile(r'(?:MATH|PHY|CHEM|BIO)-[A-Z]+-[0-9]{4}\Z')


def scaffold(module_id, knowledge_ids, version=None):
    if not MODULE_ID.fullmatch(module_id):
        raise ValueError('module ID must use lowercase letters/digits separated by hyphens')
    if not knowledge_ids or len(set(knowledge_ids)) != len(knowledge_ids):
        raise ValueError('provide unique knowledge IDs; duplicate IDs are not replacements')
    if any(not KNOWLEDGE_ID.fullmatch(kid) or kid.endswith('-0000') for kid in knowledge_ids):
        raise ValueError('knowledge IDs must be MATH/PHY/CHEM/BIO-SEGMENT-NNNN with nonzero four-digit number')
    if version is not None and not version.strip():
        raise ValueError('version must not be empty')
    value = deepcopy(json.loads(TEMPLATE.read_text(encoding='utf-8')))
    value.update(id=module_id, version=version or module_id + '-v1',
                 guides=dict.fromkeys(knowledge_ids))
    value['sources'][0]['id'] = module_id
    return value


def write_draft(path, value):
    path = Path(path)
    # Exclusive create protects both existing drafts and symlink destinations.
    with path.open('x', encoding='utf-8') as stream:
        stream.write(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def unique_object(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise ValueError('duplicate JSON key: ' + key)
        value[key] = item
    return value


def load_source(path):
    return json.loads(Path(path).read_text(encoding='utf-8'), object_pairs_hook=unique_object)


def summarize(data, source, applied=False):
    return {'status': 'applied' if applied else 'checked',
            'module_id': source['id'], 'version': source['version'],
            'added_knowledge_ids': list(source['guides']),
            'total_guides': len(data['guides']),
            'content_correctness_verified': False, 'deployed': False}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path.cwd(), help='repository root (default: current directory)')
    commands = parser.add_subparsers(dest='command', required=True)
    init = commands.add_parser('init', help='create a new draft from the one shared template')
    init.add_argument('--id', required=True)
    init.add_argument('--knowledge-id', action='append', required=True)
    init.add_argument('--version')
    init.add_argument('--out', required=True, type=Path)
    for command in ('check', 'apply'):
        child = commands.add_parser(command, help='validate only' if command == 'check' else 'add accepted guides; never replace old IDs')
        child.add_argument('--module', required=True, type=Path)
    args = parser.parse_args(argv)
    try:
        if args.command == 'init':
            draft = scaffold(args.id, args.knowledge_id, args.version)
            write_draft(args.out, draft)
            result = {'status': 'draft', 'path': str(args.out),
                      'next': 'Fill each null guide with its accepted guide object, replace TODO metadata, then run check.'}
        else:
            # The same service owns all content/runtime validation and output.
            # Keep init usable without loading or rebuilding the course library.
            from content_plugins.science_modules import check_author_module, apply_author_module
            source = load_source(args.module)
            operation = apply_author_module if args.command == 'apply' else check_author_module
            data = operation(args.root.resolve(), source)
            result = summarize(data, source, args.command == 'apply')
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except (ValueError, OSError, KeyError, TypeError) as error:
        parser.exit(2, 'Course module: ' + str(error) + '\n')


if __name__ == '__main__':
    raise SystemExit(main())
