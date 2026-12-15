# -*- coding: utf-8 -*-
"""
import_wordlist3500.py — 从真实公开词库 ZIP 提取高考核心词表 → tools/worddata/gaokao3500.json

来源：GitHub kajweb/dict（有道背单词词库导出）《高考必备词汇》GaoZhong_2（正序版，3668 词，
即通常所说的高考 3500 核心词）。保留 ZIP 的 SHA-256、原始 URL、抓取日期，词序 = 原库 wordRank，
逐条保留词性释义与音标。不新增、不删减、不重排词条。

用法：python tools/import_wordlist3500.py
"""
import json
import hashlib
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ZIP_PATH = ROOT / 'tools/worddata/GaoZhong_2.zip'
OUT = ROOT / 'tools/worddata/gaokao3500.json'
SOURCE_URL = 'https://raw.githubusercontent.com/kajweb/dict/master/book/1521164675301_GaoZhong_2.zip'
REPO = 'https://github.com/kajweb/dict（词库源：有道背单词 App 导出，社区维护）'
RETRIEVED_AT = '2026-09-20'


def main():
    raw = ZIP_PATH.read_bytes()
    sha = hashlib.sha256(raw).hexdigest()
    z = zipfile.ZipFile(ZIP_PATH)
    jname = [n for n in z.namelist() if n.endswith('.json')][0]
    lines = [l for l in z.read(jname).decode('utf-8').splitlines() if l.strip()]
    rows = [json.loads(l) for l in lines]

    words = []
    seen = set()
    for r in rows:
        wc = r['content']['word']
        head = wc['wordHead'].strip()
        if head in seen:
            raise SystemExit('重复词头：%s' % head)
        seen.add(head)
        inner = wc.get('content', {})
        trans = inner.get('trans') or []
        meaning = ' '.join('%s. %s' % (t.get('pos', '').strip(), t.get('tranCn', '').strip()) for t in trans if t.get('tranCn'))
        if not meaning:
            raise SystemExit('词条 %s 缺释义' % head)
        words.append({
            'word_id': 'W35-%04d' % int(r.get('wordRank', len(words) + 1)),
            'headword': head,
            'meaning': meaning,
            'pos': [t.get('pos', '') for t in trans],
            'phonetic_us': inner.get('usphone', ''),
            'phonetic_uk': inner.get('ukphone', ''),
            'rank': int(r.get('wordRank', 0)),
            'source_file': 'tools/worddata/GaoZhong_2.zip',
            'source_label': '高考必备词汇词库（GaoZhong_2）第 %d 条 / 共 3668 条；来源 kajweb/dict 公开词库' % int(r.get('wordRank', 0)),
            'source_type': 'PUBLIC_WORD_BOOK',
            'verification_status': 'STRUCTURE_OK',
            'note': '来自公开词库导出，未逐条人工审校；释义为词库原样，非真题语境义项。',
        })

    out = {
        'source_name': '高考必备词汇 3668 词（GaoZhong_2 正序版，即高考 3500 核心词词库）',
        'source_url': SOURCE_URL,
        'source_repo': REPO,
        'source_book_id': 'GaoZhong_2',
        'source_sha256': sha,
        'retrieved_at': RETRIEVED_AT,
        'version': 'W35 v1.0',
        'total_rows': len(words),
        'words': words,
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
    print('词库：%s' % out['source_name'])
    print('词条：%d ｜ ZIP SHA-256：%s' % (len(words), sha[:16] + '...'))
    print('已写出', OUT)


if __name__ == '__main__':
    main()
