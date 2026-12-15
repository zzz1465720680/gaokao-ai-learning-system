#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
fetch_lesson_figures.py — 课程配图检索与本地化落盘工具。

用途：
  1. 从 Wikimedia Commons 等公开教学图库检索高清科学插图/实验图：
       python -X utf8 tools/fetch_lesson_figures.py --search "Cellular respiration"
  2. 将指定网图下载并落盘到 assets/figures/<subject>/<filename>，以保证离线环境（file:// 或本地服务）100% 可用：
       python -X utf8 tools/fetch_lesson_figures.py --download <url> --out assets/figures/biology/BIO-CELL-0021-fig1.png
  3. 校验当前所有 content/lessons/<subject>/*.json 中引用的 figures[].asset 本地文件完整性：
       python -X utf8 tools/fetch_lesson_figures.py --verify
"""

import argparse
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LESSONS_DIR = ROOT / 'content' / 'lessons'

HEADERS = {
    'User-Agent': (
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
        'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
    )
}


def search_commons(query, limit=8):
    url = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({
        'action': 'query',
        'generator': 'search',
        'gsrsearch': query,
        'gsrnamespace': 6,
        'gsrlimit': limit,
        'prop': 'imageinfo',
        'iiprop': 'url|size|mime',
        'iiurlwidth': 1280,
        'format': 'json',
    })
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode('utf-8'))
    pages = data.get('query', {}).get('pages', {})
    results = []
    for _, p in pages.items():
        ii = (p.get('imageinfo') or [{}])[0]
        results.append({
            'title': p.get('title'),
            'mime': ii.get('mime'),
            'size': ii.get('size'),
            'url': ii.get('url'),
            'thumburl': ii.get('thumburl'),
        })
    return results


def download_figure(url, out_rel):
    dest = (ROOT / out_rel).resolve()
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as resp:
        content = resp.read()
    if not content:
        raise RuntimeError(f'下载内容为空: {url}')
    dest.write_bytes(content)
    print(f'[下载成功] {dest.relative_to(ROOT)} ({len(content)} bytes)')


def verify_all_lesson_figures():
    missing = []
    count = 0
    for fpath in sorted(LESSONS_DIR.glob('*/*.json')):
        data = json.loads(fpath.read_text(encoding='utf-8'))
        all_figs = list(data.get('figures') or [])
        for sec in (data.get('sections') or []):
            if isinstance(sec, dict):
                all_figs.extend(sec.get('figures') or [])
        for ex in (data.get('examples') or []):
            if isinstance(ex, dict):
                all_figs.extend(ex.get('figures') or [])
        for fg in all_figs:
            if isinstance(fg, dict) and fg.get('asset'):
                count += 1
                ap = ROOT / fg['asset']
                if not ap.is_file() or ap.stat().st_size == 0:
                    missing.append(f'{fpath.name}: {fg["asset"]}')
    if missing:
        print(f'[失败] 发现 {len(missing)} 处缺失或空配图文件:')
        for m in missing:
            print('  -', m)
        return 1
    print(f'[通过] 共核验 {count} 处课程内嵌配图文件，全部在本地真实存在且非空。')
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description='课程配图检索与本地化工具')
    parser.add_argument('--search', help='在 Wikimedia Commons 检索教学配图关键词')
    parser.add_argument('--limit', type=int, default=8, help='检索返回条数')
    parser.add_argument('--download', help='下载指定 URL 的配图')
    parser.add_argument('--out', help='保存相对路径（如 assets/figures/biology/xxx.svg）')
    parser.add_argument('--verify', action='store_true', help='核验全部课程 JSON 引用的本地配图')
    args = parser.parse_args(argv)

    if args.search:
        items = search_commons(args.search, limit=args.limit)
        print(json.dumps(items, ensure_ascii=False, indent=2))
        return 0
    if args.download:
        if not args.out:
            print('[错误] 使用 --download 时必须通过 --out 指定保存路径')
            return 1
        download_figure(args.download, args.out)
        return 0
    if args.verify:
        return verify_all_lesson_figures()

    parser.print_help()
    return 0


if __name__ == '__main__':
    sys.exit(main())
