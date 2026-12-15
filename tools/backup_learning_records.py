#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
backup_learning_records.py — P0 冻结与盘点：导出学习记录备份（存储层冷备份）。

用途：把桌面端 WebView2 沙盒里的学习记录只读复制到 server/data/backups/，
生成带 SHA256 的清单，供 P2 迁移前回滚。同类做法见 tools/migrate_browser_data.py。

重要边界（如实标注，不要当成应用级导出）：
  - 这是 IndexedDB / LocalStorage 的二进制冷备份，不是应用内
    Store.exportJSON() 那种可直接「替换恢复」的 JSON 导出。要应用级导出，
    请在运行中的客户端点「导出 JSON」（js/ui/pages-plan.js:703）。
  - 只读来源目录；不改 js/data 生成物、不改任何 knowledge_id / 题目 ID、不碰 git。
  - 来源 server/data/desktop_profile/ 与备份 server/data/backups/ 都被
    .gitignore 忽略，备份不进入版本控制。
  - 只复制下列三个明确目录；不复制 ai_config.bin（DPAPI 密钥在
    server/data/ 根，不在这三个目录内）。
  - 客户端运行时 leveldb 文件可能被占用，按仓库既有做法跳过 LOCK 文件。

用法（仓库根目录，Windows 一律加 -X utf8）：
  python -X utf8 tools/backup_learning_records.py                    # 生成备份
  python -X utf8 tools/backup_learning_records.py --verify <备份目录> # 只校验
  python -X utf8 tools/backup_learning_records.py --out <备份目录>     # 指定目标

可重复运行：目标目录已存在时不覆盖，自动转为校验模式并打印 VERIFY=OK；
换 --out 可另存一份快照。清单里的哈希是核对依据，不含时间戳校验。
"""
import argparse
import datetime
import hashlib
import json
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROFILE_DEFAULT = os.path.join(
    ROOT, 'server', 'data', 'desktop_profile', 'EBWebView', 'Default'
)
BACKUP_BASE = os.path.join(ROOT, 'server', 'data', 'backups')

# 只复制这三个明确的存储目录；相对路径写进清单，便于核对
SOURCE_DIRS = (
    ('IndexedDB/http_127.0.0.1_8899.indexeddb.leveldb', 'idb_leveldb'),
    ('IndexedDB/http_127.0.0.1_8899.indexeddb.blob', 'idb_blob'),
    ('Local Storage/leveldb', 'local_storage'),
)
SKIP_NAMES = frozenset(('LOCK',))  # 客户端运行时占用，仓库既有做法即跳过


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def collect(root):
    """返回 [(仓库相对路径, 绝对路径, 字节数)]，按路径排序，含密钥名则跳过。"""
    items = []
    for rel, _label in SOURCE_DIRS:
        base = os.path.join(root, *rel.split('/'))
        if not os.path.isdir(base):
            print('[提示] 目录不存在，跳过：' + rel)
            continue
        for dirpath, _dirs, files in os.walk(base):
            for name in sorted(files):
                if name in SKIP_NAMES:
                    continue
                if 'ai_config' in name:  # 绝不把密钥带进备份
                    print('[警告] 跳过疑似密钥文件：' + name)
                    continue
                src = os.path.join(dirpath, name)
                rel_src = os.path.relpath(src, ROOT).replace(os.sep, '/')
                items.append((rel_src, src, os.path.getsize(src)))
    items.sort(key=lambda t: t[0])
    return items


def write_manifest(out_dir, items, copied):
    manifest = {
        'schema_version': '1.0',
        'kind': 'p0-learning-records-cold-backup',
        'created_at': datetime.datetime.now().isoformat(timespec='seconds'),
        'source_root': 'server/data/desktop_profile/EBWebView/Default',
        'source_dirs': [rel for rel, _ in SOURCE_DIRS],
        'skip_names': sorted(SKIP_NAMES),
        'boundary': (
            '存储层二进制冷备份，不是应用内 Store.exportJSON() 的可导入 JSON 导出；'
            '不含 server/data/ai_config.bin；未被 git 跟踪，不进入版本控制。'
        ),
        'file_count': len(copied),
        'total_bytes': sum(size for _rel, _src, size in items),
        'files': [
            {
                'path': os.path.relpath(dst, out_dir).replace(os.sep, '/'),
                'source': rel_src,
                'bytes': size,
                'sha256': sha256(dst),
            }
            for (rel_src, _src, size), dst in copied
        ],
    }
    with open(os.path.join(out_dir, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write('\n')
    return manifest


def verify(out_dir, items):
    """逐文件比对源与目标 SHA256，返回不一致数。"""
    mf_path = os.path.join(out_dir, 'manifest.json')
    if not os.path.isfile(mf_path):
        print('[失败] 缺少 manifest.json：' + mf_path)
        return -1
    with open(mf_path, encoding='utf-8') as f:
        mf = json.load(f)
    declared = {row['path']: row for row in mf['files']}
    mismatches = 0
    checked = set()
    for row in mf['files']:
        rel_dst = row['path']
        dst = os.path.join(out_dir, *rel_dst.split('/'))
        checked.add(rel_dst)
        src = os.path.join(ROOT, *row['source'].split('/'))
        if not os.path.isfile(dst) or not os.path.isfile(src):
            print('[不一致] 文件缺失：' + rel_dst)
            mismatches += 1
            continue
        if sha256(dst) != row['sha256'] or sha256(src) != row['sha256']:
            print('[不一致] 哈希不符：' + rel_dst)
            mismatches += 1
    for rel_src, _src, _size in items:
        rel_dst = os.path.relpath(_src, PROFILE_DEFAULT).replace(os.sep, '/')
        if rel_dst not in checked:
            print('[不一致] 清单缺文件：' + rel_dst)
            mismatches += 1
    return mismatches


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=None, help='备份目标目录（默认按日期生成）')
    ap.add_argument('--verify', default=None, help='只校验指定备份目录')
    ap.add_argument('--profile', default=PROFILE_DEFAULT, help='来源 profile 目录')
    args = ap.parse_args()

    if not os.path.isdir(args.profile):
        print('[失败] 未找到桌面端学习记录目录：' + args.profile)
        print('       若记录保存在浏览器而非桌面端，请另用 tools/migrate_browser_data.py。')
        return 2

    items = collect(args.profile)
    if not items:
        print('[失败] 来源目录里没有可备份的存储文件，未生成备份。')
        return 2

    if args.verify:
        bad = verify(args.verify, items)
        print('FILES=%d' % len(items))
        print('MISMATCHES=%d' % bad)
        print('VERIFY=%s' % ('OK' if bad == 0 else 'FAIL'))
        return 0 if bad == 0 else 1

    day = datetime.date.today().isoformat().replace('-', '')
    out_dir = args.out or os.path.join(BACKUP_BASE, 'p0-learning-records-' + day)
    out_dir = os.path.abspath(out_dir)

    if os.path.isdir(out_dir) and os.listdir(out_dir):
        print('[提示] 目标已存在，转为校验模式（不覆盖）：' + out_dir)
        bad = verify(out_dir, items)
        print('FILES=%d' % len(items))
        print('MISMATCHES=%d' % bad)
        print('VERIFY=%s' % ('OK' if bad == 0 else 'FAIL'))
        return 0 if bad == 0 else 1

    os.makedirs(out_dir, exist_ok=True)
    copied = []
    for rel_src, src, _size in items:
        dst = os.path.join(out_dir, os.path.relpath(src, args.profile).replace(os.sep, '/'))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        try:
            shutil.copy2(src, dst)
        except OSError as exc:
            print('[失败] 复制出错 %s: %s' % (rel_src, exc))
            return 2
        copied.append(((rel_src, src, _size), dst))

    mf = write_manifest(out_dir, items, copied)
    # 自检：写清单后再按清单比对一次
    bad = verify(out_dir, items)
    print('BACKUP_DIR=%s' % os.path.relpath(out_dir, ROOT).replace(os.sep, '/'))
    print('FILES=%d' % mf['file_count'])
    print('BYTES=%d' % mf['total_bytes'])
    print('MISMATCHES=%d' % bad)
    print('BACKUP=%s' % ('OK' if bad == 0 else 'FAIL'))
    return 0 if bad == 0 else 1


if __name__ == '__main__':
    sys.exit(main())
