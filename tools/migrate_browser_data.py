#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
migrate_browser_data.py — 从浏览器 (Edge/Chrome) 安全迁移高考英语学习数据至桌面端专属存储目录。

功能：
  1. 探测 Edge / Chrome 中保存的 127.0.0.1:8899 IndexedDB 与 LocalStorage
  2. 执行安全冷备份（只读备份至 server/data/backups/）
  3. 将数据注入到桌面端 WebView2 profile 目录，实现无缝继承
"""

import os
import shutil
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, 'server', 'data')
BACKUP_DIR = os.path.join(DATA_DIR, 'backups', 'edge_pre_migration')
DEFAULT_PROFILE_DIR = os.path.join(DATA_DIR, 'desktop_profile')


def find_browser_sources():
    """查找浏览器中 127.0.0.1:8899 的存储路径"""
    local_app_data = os.environ.get('LOCALAPPDATA', '')
    if not local_app_data:
        return None

    edge_base = os.path.join(local_app_data, 'Microsoft', 'Edge', 'User Data', 'Default')
    chrome_base = os.path.join(local_app_data, 'Google', 'Chrome', 'User Data', 'Default')

    sources = []
    for browser_name, base_path in [('Edge', edge_base), ('Chrome', chrome_base)]:
        idb_leveldb = os.path.join(base_path, 'IndexedDB', 'http_127.0.0.1_8899.indexeddb.leveldb')
        idb_blob = os.path.join(base_path, 'IndexedDB', 'http_127.0.0.1_8899.indexeddb.blob')
        local_storage = os.path.join(base_path, 'Local Storage', 'leveldb')

        if os.path.exists(idb_leveldb):
            sources.append({
                'browser': browser_name,
                'idb_leveldb': idb_leveldb,
                'idb_blob': idb_blob if os.path.exists(idb_blob) else None,
                'local_storage': local_storage if os.path.exists(local_storage) else None
            })

    return sources


def safe_copy_dir(src_dir, dst_dir, skip_names=('LOCK',)):
    """安全拷贝目录，即使源文件被打开也可读入（跳过 LOCK 文件）"""
    if not os.path.exists(src_dir):
        return 0, 0
    os.makedirs(dst_dir, exist_ok=True)
    copied_files = 0
    total_bytes = 0
    for root, dirs, files in os.walk(src_dir):
        rel_path = os.path.relpath(root, src_dir)
        target_root = dst_dir if rel_path == '.' else os.path.join(dst_dir, rel_path)
        os.makedirs(target_root, exist_ok=True)
        for f in files:
            if f in skip_names:
                continue
            s_file = os.path.join(root, f)
            t_file = os.path.join(target_root, f)
            try:
                shutil.copy2(s_file, t_file)
                copied_files += 1
                total_bytes += os.path.getsize(t_file)
            except Exception as e:
                print(f"  [警告] 拷贝文件失败 {s_file}: {e}")
    return copied_files, total_bytes


def backup_browser_data():
    """备份浏览器数据到本地项目备份目录"""
    sources = find_browser_sources()
    if not sources:
        print("[提示] 未在系统中发现 Edge 或 Chrome 的学习记录存储。")
        return None

    src = sources[0]  # 优先使用首选（如 Edge）
    print(f"[备份] 发现 {src['browser']} 历史学习记录...")
    os.makedirs(BACKUP_DIR, exist_ok=True)

    # 1. 备份 LevelDB
    dst_ldb = os.path.join(BACKUP_DIR, 'http_127.0.0.1_8899.indexeddb.leveldb')
    f_cnt, b_cnt = safe_copy_dir(src['idb_leveldb'], dst_ldb)
    print(f"  - IndexedDB 数据库: 已备份 {f_cnt} 个文件 ({b_cnt // 1024} KB)")

    # 2. 备份 Blob
    if src['idb_blob']:
        dst_blob = os.path.join(BACKUP_DIR, 'http_127.0.0.1_8899.indexeddb.blob')
        f_cnt, b_cnt = safe_copy_dir(src['idb_blob'], dst_blob)
        print(f"  - IndexedDB 数据包(Blob): 已备份 {f_cnt} 个文件 ({b_cnt // 1024} KB)")

    # 3. 备份 LocalStorage (若有)
    if src['local_storage']:
        dst_ls = os.path.join(BACKUP_DIR, 'LocalStorage_leveldb')
        f_cnt, b_cnt = safe_copy_dir(src['local_storage'], dst_ls)
        print(f"  - LocalStorage: 已备份 {f_cnt} 个文件 ({b_cnt // 1024} KB)")

    print(f"[备份完成] 安全副本保存在: {BACKUP_DIR}")
    return BACKUP_DIR


def desktop_profile_has_data(profile_dir):
    """Never replace an existing desktop database, including a partially migrated one."""
    if os.path.exists(os.path.join(profile_dir, '.learning-data-migrated')):
        return True
    for relative in [('EBWebView', 'Default'), ('Default',)]:
        base = os.path.join(profile_dir, *relative)
        paths = [
            os.path.join(base, 'IndexedDB', 'http_127.0.0.1_8899.indexeddb.leveldb'),
            os.path.join(base, 'IndexedDB', 'http_127.0.0.1_8899.indexeddb.blob'),
            os.path.join(base, 'Local Storage', 'leveldb'),
        ]
        for path in paths:
            if os.path.isdir(path) and any(
                files for _, _, files in os.walk(path)
            ):
                return True
    return False


def migrate_to_desktop_profile(target_profile_dir=None):
    """将备份好的或浏览器中的数据注入到桌面端的专属 profile 目录"""
    if not target_profile_dir:
        target_profile_dir = DEFAULT_PROFILE_DIR

    # Check BEFORE backing up or copying: browser snapshots may be older than
    # the learner's desktop progress. This also protects a currently open profile.
    if desktop_profile_has_data(target_profile_dir):
        print('[数据保护] 已有客户端学习记录，跳过浏览器迁移。')
        return False

    sources = find_browser_sources()
    if not sources and not os.path.exists(BACKUP_DIR):
        print("[提示] 无待迁移的浏览器数据。")
        return False

    # 必须先做备份
    backup_browser_data()

    # WebView2 可能存放 IndexedDB 的两个典型相对路径：
    # 路径 1: <profile_dir>/EBWebView/Default/IndexedDB/
    # 路径 2: <profile_dir>/Default/IndexedDB/
    sub_profiles = [
        os.path.join(target_profile_dir, 'EBWebView', 'Default'),
        os.path.join(target_profile_dir, 'Default'),
    ]

    src_ldb = os.path.join(BACKUP_DIR, 'http_127.0.0.1_8899.indexeddb.leveldb')
    src_blob = os.path.join(BACKUP_DIR, 'http_127.0.0.1_8899.indexeddb.blob')
    src_ls = os.path.join(BACKUP_DIR, 'LocalStorage_leveldb')

    for sub_default in sub_profiles:
        dst_idb_base = os.path.join(sub_default, 'IndexedDB')
        target_ldb = os.path.join(dst_idb_base, 'http_127.0.0.1_8899.indexeddb.leveldb')
        target_blob = os.path.join(dst_idb_base, 'http_127.0.0.1_8899.indexeddb.blob')

        if os.path.exists(src_ldb):
            safe_copy_dir(src_ldb, target_ldb)
        if os.path.exists(src_blob):
            safe_copy_dir(src_blob, target_blob)
        if os.path.exists(src_ls):
            target_ls = os.path.join(sub_default, 'Local Storage', 'leveldb')
            safe_copy_dir(src_ls, target_ls)

    if not desktop_profile_has_data(target_profile_dir):
        return False
    with open(os.path.join(target_profile_dir, '.learning-data-migrated'), 'w', encoding='utf-8') as marker:
        marker.write('Browser import completed; never overwrite desktop progress.\n')
    print(f"[迁移成功] 数据已注入至桌面端数据目录: {target_profile_dir}")
    return True


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else '--migrate'
    if mode == '--backup':
        backup_browser_data()
    elif mode == '--status':
        s = find_browser_sources()
        print("探测到的数据源:", s)
    else:
        migrate_to_desktop_profile()
