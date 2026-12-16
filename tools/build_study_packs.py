#!/usr/bin/env python3
"""从正式课程、旧理科模块与五科题库投影首屏索引与按课数据；不编辑教学内容。"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'js' / 'data'
OUT = DATA / 'study-packs'
BOOT = DATA / 'studyCatalog.js'
ID = re.compile(r'^[A-Z][A-Z0-9-]{1,54}$')
COURSE_HEADER = ('id', 'subject', 'title', 'chapter', 'section', 'prerequisites',
                 'estimated_minutes', 'practice', 'practice_version')
GUIDE_HEADER = ('subject', 'knowledge_id', 'content_package', 'reference_examples_contract',
                'persist_source_concepts', 'title')
BANNER = '/* 由 tools/build_study_packs.py 生成；请勿手改。 */\n'


def read_object(path: Path, token: str) -> dict:
    contents = path.read_text(encoding='utf-8')
    start = contents.index(token) + len(token)
    result, _ = json.JSONDecoder().raw_decode(contents[start:].lstrip())
    if not isinstance(result, dict):
        raise ValueError(f'运行数据不是对象：{path}')
    return result


def dump(data: object) -> str:
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'))


def header(body: dict, fields: tuple[str, ...]) -> dict:
    return {k: body[k] for k in fields if k in body}


def science_sources() -> tuple[dict, dict]:
    seed = read_object(DATA / 'scienceGuideSeed.js', 'window.SCIENCE_GUIDES =')
    base_rows = read_object(DATA / 'scienceBaseModuleManifest.js',
                            'window.SCIENCE_BASE_MODULE_MANIFEST =')
    ext_rows = read_object(DATA / 'scienceModuleManifest.js',
                           'window.SCIENCE_MODULE_MANIFEST =')
    guides = {}
    for row in base_rows['modules']:
        item = read_object(ROOT / row['path'], '.registerBase(')
        if item['id'] != row['id'] or list(item['guides']) != row['knowledge_ids']:
            raise ValueError(f'旧理科底稿顺序或 ID 不符：{row["id"]}')
        if guides.keys() & item['guides'].keys():
            raise ValueError(f'旧理科底稿知识点冲突：{row["id"]}')
        guides.update(item['guides'])
    # 权威是客户端原先执行的有序模块，不是另外留档的旧合并文件。
    ident = {'version': seed['version'], 'meta': seed['meta'],
             'sources': seed['sources'], 'guide_ids': list(guides)}
    canon = json.dumps(ident, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    raw = canon.encode('utf-16-le', 'surrogatepass')
    h = 2166136261
    for i in range(0, len(raw), 2):
        h = ((h ^ (raw[i] | (raw[i+1] << 8))) * 16777619) & 0xffffffff
    if len(guides) != base_rows['guide_count'] or f'{len(raw)//2}:{h:08x}' != ext_rows['baseline_identity']:
        raise ValueError('旧理科有序底稿与冻结清单不一致')
    for row in ext_rows['modules']:
        item = read_object(ROOT / row['path'], '.register(')
        if (item['id'] != row['id'] or list(item['guides']) != row['knowledge_ids']
                or row['extension'] != item['extension'] or guides.keys() & item['guides'].keys()):
            raise ValueError(f'理科插件声明或 ID 不符：{row["id"]}')
        guides.update(item['guides'])
        seed['meta'].update(item['meta'])
        seed['version'] = item['version']
        seed['sources'].extend(item['sources'])
        seed[item['extension']] = item['extension_value']
    return seed, guides


def write_or_check(output: Path, text: str, check: bool) -> bool:
    raw = text.encode('utf-8')
    if output.is_file() and output.read_bytes() == raw:
        return True
    if check:
        print(f'[不同步] {output.relative_to(ROOT).as_posix()}')
        return False
    output.parent.mkdir(parents=True, exist_ok=True)
    stage = output.with_suffix('.js.tmp')
    stage.write_bytes(raw)
    stage.replace(output)
    return True


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--check', action='store_true', help='只验证生成物，不写文件')
    args = ap.parse_args(argv)
    unified = read_object(DATA / 'unifiedLessons.js', 'window.UNIFIED_LESSONS =')
    whole_bank = read_object(DATA / 'questionBank5.js', 'var QUESTION_BANK5 =')
    seed, guides = science_sources()
    qb_rows = whole_bank.get('by_id') or {q['id']: q for q in whole_bank['questions']}
    qb_i = whole_bank.get('indexes') or {}
    by_knowledge = qb_i.get('by_knowledge') or {}
    by_unlock = qb_i.get('by_unlock') or {}
    lessons = unified['lessons']
    wanted = set()
    packets = {}
    ok = True
    kids = sorted(set(lessons) | set(guides) | set(by_knowledge) | set(by_unlock))
    for kid in kids:
        if not ID.fullmatch(kid):
            raise ValueError(f'不能用作本地资源 ID：{kid}')
        # 题目 ID、顺序、包装、来源及题干与整库保持一致；同课跨考点同时保留。
        linked = by_knowledge.get(kid, [])
        unlocked = by_unlock.get(kid, [])
        qb = [qb_rows[qid] for qid in dict.fromkeys(linked + unlocked)]
        payload = {
            'lesson': lessons.get(kid),
            'guide': guides.get(kid),
            'bank': qb,
            'linked': linked,
            'unlocked': unlocked,
        }
        body = dump(payload)
        signature = hashlib.sha256(body.encode('utf-8')).hexdigest()[:20]
        packets[kid] = signature
        f = OUT / (kid + '.js')
        wanted.add(f.name)
        js = BANNER + 'window.StudyPacks.register(' + dump(kid) + ',' + dump(signature) + ',' + body + ');\n'
        ok = write_or_check(f, js, args.check) and ok
    if OUT.exists():
        # 本工具只管理这一个生成目录里具有正式课号的 JS。
        for item in OUT.iterdir():
            if item.is_file() and item.suffix == '.js' and ID.fullmatch(item.stem) and item.name not in wanted:
                if args.check:
                    print(f'[过期] {item.relative_to(ROOT).as_posix()}')
                    ok = False
                else:
                    item.unlink()
    unified['lessons'] = {k: header(v, COURSE_HEADER) for k, v in lessons.items()}
    seed['guides'] = {k: header(v, GUIDE_HEADER) for k, v in guides.items()}
    manifest = {'versions': packets, 'bank': {'version': whole_bank['version'],
                'count': len(qb_rows)}}
    boot = (BANNER + 'window.UNIFIED_LESSONS=' + dump(unified) + ';\n'
            + 'window.SCIENCE_GUIDES=' + dump(seed) + ';\n'
            + 'window.STUDY_PACK_INDEX=' + dump(manifest) + ';\n')
    ok = write_or_check(BOOT, boot, args.check) and ok
    # 本地 HTTP 为带版本的静态文件使用 immutable；发布索引的缓存键自动随内容变化。
    index = ROOT / 'index.html'
    html = index.read_text(encoding='utf8')
    version = hashlib.sha256(boot.encode('utf8')).hexdigest()[:20]
    new_html, count = re.subn(r'(js/data/studyCatalog\.js\?v=)[^"]+', r'\g<1>study-' + version, html)
    if count != 1:
        raise ValueError('首屏课程索引声明缺失或重复')
    ok = write_or_check(index, new_html, args.check) and ok
    print(f'[按课数据] 首屏索引 {len(boot.encode("utf-8")):,} 字节；{len(packets)} 个分包。')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
