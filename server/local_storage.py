#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
server/local_storage.py — 本地数据存储管理（疑惑批注截图、审阅记录、手机快照与局域网 IP）

通过 set_data_dir_resolver() 动态读取宿主 DATA_DIR，兼容测试 monkey-patch ai_server.DATA_DIR。
"""

import base64
import json
import os
import re
import socket
import tempfile
import threading

try:
    from server.ai_config import _atomic_replace
except ImportError:
    from ai_config import _atomic_replace

MAX_DOUBT_CAPTURE_BYTES = 4 * 1024 * 1024
DOUBT_CAPTURE_ID_RE = re.compile(r'^[A-Za-z0-9_-]{3,80}\Z')
DOUBT_CAPTURE_DATA_URL_RE = re.compile(r'^data:(image/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\r\n]+)\Z', re.IGNORECASE)
SECRET_KEY_RE = re.compile(r'^((?:backup_?)?api_?key|authorization|access_?token|refresh_?token|secret)\Z', re.IGNORECASE)

_DOUBT_CAPTURE_LOCK = threading.RLock()
_SNAPSHOT_LOCK = threading.RLock()
_DOUBT_REVIEWS_LOCK = threading.Lock()
_SNAPSHOT_SUMMARY_CACHE = {'key': None, 'summary': None}

_DATA_DIR_RESOLVER = lambda: os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')


def set_data_dir_resolver(fn):
    global _DATA_DIR_RESOLVER
    if callable(fn):
        _DATA_DIR_RESOLVER = fn


def _data_dir():
    return _DATA_DIR_RESOLVER()


def doubt_captures_dir():
    return os.path.join(_data_dir(), 'doubt_captures')


def resolve_doubt_capture_path(cid: str):
    if not isinstance(cid, str) or not DOUBT_CAPTURE_ID_RE.fullmatch(cid):
        return None
    base_dir = os.path.realpath(doubt_captures_dir())
    full = os.path.realpath(os.path.join(base_dir, cid + '.png'))
    try:
        inside = os.path.commonpath((os.path.normcase(base_dir), os.path.normcase(full))) == os.path.normcase(base_dir)
    except ValueError:
        inside = False
    return full if inside else None


def save_doubt_capture(cid: str, data_url: str):
    full = resolve_doubt_capture_path(cid)
    if not full:
        raise ValueError('无效的批注截图 ID。')
    if not isinstance(data_url, str):
        raise ValueError('截图数据必须为 data URL 字符串。')
    m = DOUBT_CAPTURE_DATA_URL_RE.fullmatch(data_url.strip())
    if not m:
        raise ValueError('仅支持 PNG / JPEG / WebP Base64 图片格式。')
    b64_payload = re.sub(r'[\r\n]+', '', m.group(2))
    try:
        raw = base64.b64decode(b64_payload, validate=True)
    except Exception as exc:
        raise ValueError('截图 Base64 解码失败。') from exc
    if not raw or len(raw) > MAX_DOUBT_CAPTURE_BYTES:
        raise ValueError('截图体积超出上限（最大 4 MB）。')
    is_png = raw.startswith(b'\x89PNG\r\n\x1a\n')
    is_jpg = raw.startswith(b'\xff\xd8\xff')
    is_webp = len(raw) >= 12 and raw[:4] == b'RIFF' and raw[8:12] == b'WEBP'
    if not (is_png or is_jpg or is_webp):
        raise ValueError('截图文件头校验失败，请确认为合法图片。')
    target_dir = doubt_captures_dir()
    with _DOUBT_CAPTURE_LOCK:
        os.makedirs(target_dir, exist_ok=True)
        temp_path = None
        try:
            with tempfile.NamedTemporaryFile(dir=target_dir, delete=False) as f:
                temp_path = f.name
                f.write(raw)
                f.flush()
                os.fsync(f.fileno())
            _atomic_replace(temp_path, full)
        finally:
            if temp_path and os.path.exists(temp_path):
                try:
                    os.remove(temp_path)
                except OSError:
                    pass
    rel_path = 'server/data/doubt_captures/%s.png' % cid
    return {
        'id': cid,
        'url': '/api/doubts/capture/%s.png' % cid,
        'path': rel_path,
        'bytes': len(raw),
    }


def read_doubt_capture(cid: str):
    full = resolve_doubt_capture_path(cid)
    if not full:
        return None, ''
    with _DOUBT_CAPTURE_LOCK:
        if not os.path.isfile(full):
            return None, ''
        with open(full, 'rb') as f:
            raw = f.read()
    if raw.startswith(b'\xff\xd8\xff'):
        ctype = 'image/jpeg'
    elif len(raw) >= 12 and raw[:4] == b'RIFF' and raw[8:12] == b'WEBP':
        ctype = 'image/webp'
    else:
        ctype = 'image/png'
    return raw, ctype


def delete_doubt_capture(cid: str) -> bool:
    full = resolve_doubt_capture_path(cid)
    if not full:
        raise ValueError('无效的批注截图 ID。')
    with _DOUBT_CAPTURE_LOCK:
        if os.path.isfile(full):
            try:
                os.remove(full)
                return True
            except FileNotFoundError:
                return False
        return False


def mobile_snapshot_path():
    return os.path.join(_data_dir(), 'mobile_snapshot.json')


def doubt_reviews_path():
    return os.path.join(_data_dir(), 'doubt_reviews.json')


def load_doubt_reviews():
    path = doubt_reviews_path()
    with _DOUBT_REVIEWS_LOCK:
        if not os.path.isfile(path):
            return {'version': 1, 'updatedAt': '', 'items': {}}
        try:
            with open(path, 'r', encoding='utf-8') as f:
                raw = json.load(f)
        except Exception:                                     # noqa: BLE001
            return {'version': 1, 'updatedAt': '', 'items': {}}
    if not isinstance(raw, dict):
        return {'version': 1, 'updatedAt': '', 'items': {}}
    items = raw.get('items') if isinstance(raw.get('items'), dict) else {}
    return {
        'version': int(raw.get('version') or 1),
        'updatedAt': str(raw.get('updatedAt') or ''),
        'items': items,
    }


def strip_secrets(obj):
    if isinstance(obj, dict):
        return {k: strip_secrets(v) for k, v in obj.items() if not SECRET_KEY_RE.match(str(k))}
    if isinstance(obj, list):
        return [strip_secrets(x) for x in obj]
    return obj


def get_lan_ips():
    ips = []
    def _usable(ip):
        if not ip or ip.startswith('127.') or ip.startswith('169.254.') or ip.endswith('.0'):
            return False
        return True
    try:
        hostname = socket.gethostname()
        for info in socket.getaddrinfo(hostname, None, socket.AF_INET):
            ip = info[4][0]
            if _usable(ip) and ip not in ips:
                ips.append(ip)
    except Exception:                                         # noqa: BLE001
        pass
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('192.0.2.1', 80))
            ip = s.getsockname()[0]
            if _usable(ip):
                if ip in ips:
                    ips.remove(ip)
                ips.insert(0, ip)
    except Exception:                                         # noqa: BLE001
        pass
    ips.sort(key=lambda x: (0 if x.startswith('192.168.') else 1 if x.startswith('10.') else 2))
    return ips


def _extract_snapshot_summary(snap):
    payload = snap.get('payload') if isinstance(snap, dict) and isinstance(snap.get('payload'), dict) else None
    meta = payload.get('meta') if payload is not None and isinstance(payload.get('meta'), dict) else {}
    exported_at = snap.get('_exportedAt', '') if isinstance(snap, dict) else ''
    updated_at = meta.get('updatedAt', '') if isinstance(meta, dict) else ''
    return {
        'has_snapshot': payload is not None,
        'exported_at': exported_at if isinstance(exported_at, str) else '',
        'updated_at': updated_at if isinstance(updated_at, str) else '',
    }


def _snapshot_learning_weight(obj) -> int:
    """估算快照内的实质学情体量（已完成/作答课程与答题条数），用于拦截空浏览器域误覆盖。"""
    if not isinstance(obj, dict):
        return 0
    payload = obj.get('payload')
    if not isinstance(payload, dict):
        return 0
    weight = 0
    en_ctxs = ((payload.get('contentLearning') or {}).get('contexts') or {})
    if isinstance(en_ctxs, dict):
        for c in en_ctxs.values():
            if isinstance(c, dict) and (c.get('completedAt') or c.get('responses') or c.get('history')):
                weight += 1
    sci = payload.get('subjectLearning') or {}
    if isinstance(sci, dict):
        for sub in sci.values():
            ctxs = (sub.get('contexts') or {}) if isinstance(sub, dict) else {}
            if isinstance(ctxs, dict):
                for c in ctxs.values():
                    if isinstance(c, dict) and (c.get('completedAt') or c.get('responses') or c.get('history')):
                        weight += 1
    attempts = payload.get('attempts')
    if isinstance(attempts, list) and attempts:
        weight += min(len(attempts), 5)
    doubts = payload.get('studyDoubts')
    if isinstance(doubts, list) and doubts:
        weight += min(len(doubts), 3)
    return weight


def _parse_iso_ts(val):
    if not isinstance(val, str) or not val.strip():
        return None
    s = val.strip()
    if s.endswith('Z'):
        s = s[:-1] + '+00:00'
    try:
        import datetime
        dt = datetime.datetime.fromisoformat(s)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=datetime.timezone.utc)
        return dt.timestamp()
    except Exception:                                             # noqa: BLE001
        return None


def save_mobile_snapshot(snapshot: dict):
    path = mobile_snapshot_path()
    bak_path = path + '.bak'
    data_dir = _data_dir()
    clean = strip_secrets(snapshot)
    new_weight = _snapshot_learning_weight(clean)
    allow_empty = bool(clean.get('_allowEmptyOverwrite'))
    new_meta = clean.get('_syncMeta') if isinstance(clean.get('_syncMeta'), dict) else {}
    new_source = str(new_meta.get('source') or '')
    new_force_source = bool(new_meta.get('forceSource'))
    new_exported_at = str(clean.get('_exportedAt') or '')
    new_ts = _parse_iso_ts(new_exported_at)
    payload = json.dumps(clean, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    with _SNAPSHOT_LOCK:
        os.makedirs(data_dir, exist_ok=True)
        existing_weight = 0
        existing_raw = None
        existing_obj = None
        existing_exported_at = ''
        if os.path.isfile(path):
            try:
                with open(path, 'rb') as ef:
                    existing_raw = ef.read()
                existing_obj = json.loads(existing_raw.decode('utf-8'))
                existing_weight = _snapshot_learning_weight(existing_obj)
                if isinstance(existing_obj, dict):
                    existing_exported_at = str(existing_obj.get('_exportedAt') or '')
            except Exception:                                     # noqa: BLE001
                existing_weight = 0
                existing_raw = None
                existing_obj = None
                existing_exported_at = ''
        if existing_weight >= 2 and new_weight == 0 and not allow_empty:
            return {
                'saved': False,
                'blocked': 'empty_overwrite',
                'existing_weight': existing_weight,
                'new_weight': new_weight,
                'existing_exported_at': existing_exported_at,
            }
        if existing_weight >= 6 and new_weight <= (existing_weight // 3) and not allow_empty:
            return {
                'saved': False,
                'blocked': 'shrink_overwrite',
                'existing_weight': existing_weight,
                'new_weight': new_weight,
                'existing_exported_at': existing_exported_at,
            }
        if isinstance(existing_obj, dict) and not allow_empty:
            old_meta = existing_obj.get('_syncMeta') if isinstance(existing_obj.get('_syncMeta'), dict) else {}
            old_source = str(old_meta.get('source') or '')
            old_ts = _parse_iso_ts(existing_exported_at)
            # 1) 同一客户端乱序到达：较旧时间戳或同时间戳较小序号不得覆写较新快照
            if old_ts is not None and new_ts is not None and new_ts < old_ts and (not old_source or not new_source or old_source == new_source):
                return {
                    'saved': False,
                    'blocked': 'stale_overwrite',
                    'existing_weight': existing_weight,
                    'new_weight': new_weight,
                    'existing_exported_at': existing_exported_at,
                }
            if old_source and new_source and old_source == new_source:
                old_seq = old_meta.get('seq')
                new_seq = new_meta.get('seq')
                if isinstance(old_seq, int) and isinstance(new_seq, int) and old_ts is not None and new_ts is not None and abs(new_ts - old_ts) < 0.001 and new_seq < old_seq:
                    return {
                        'saved': False,
                        'blocked': 'stale_overwrite',
                        'existing_weight': existing_weight,
                        'new_weight': new_weight,
                        'existing_exported_at': existing_exported_at,
                    }
            # 2) 跨存储域来源切换冲突：若磁盘已有成熟快照且未显式强制覆盖，拒绝静默串域覆盖
            if old_source and new_source and old_source != new_source and existing_weight >= 2 and not new_force_source:
                return {
                    'saved': False,
                    'blocked': 'source_conflict',
                    'existing_weight': existing_weight,
                    'new_weight': new_weight,
                    'existing_exported_at': existing_exported_at,
                    'existing_source': old_source,
                }
        if existing_raw and existing_weight >= 2:
            bak_tmp = None
            try:
                with tempfile.NamedTemporaryFile(dir=data_dir, delete=False) as bf:
                    bak_tmp = bf.name
                    bf.write(existing_raw)
                    bf.flush()
                    os.fsync(bf.fileno())
                _atomic_replace(bak_tmp, bak_path)
            except OSError:
                pass
            finally:
                if bak_tmp and os.path.exists(bak_tmp):
                    try:
                        os.remove(bak_tmp)
                    except OSError:
                        pass
        temp_path = None
        try:
            with tempfile.NamedTemporaryFile(dir=data_dir, delete=False) as f:
                temp_path = f.name
                f.write(payload)
                f.flush()
                os.fsync(f.fileno())
            _atomic_replace(temp_path, path)
            try:
                st = os.stat(path)
                mtime_ns = getattr(st, 'st_mtime_ns', int(st.st_mtime * 1000000000))
                _SNAPSHOT_SUMMARY_CACHE['key'] = (path, mtime_ns, st.st_size)
                _SNAPSHOT_SUMMARY_CACHE['summary'] = _extract_snapshot_summary(clean)
            except OSError:
                _SNAPSHOT_SUMMARY_CACHE['key'] = None
                _SNAPSHOT_SUMMARY_CACHE['summary'] = None
        finally:
            if temp_path and os.path.exists(temp_path):
                try:
                    os.remove(temp_path)
                except OSError:
                    pass
    return {'saved': True, 'blocked': '', 'existing_weight': existing_weight, 'new_weight': new_weight}


def load_mobile_snapshot():
    path = mobile_snapshot_path()
    with _SNAPSHOT_LOCK:
        if not os.path.isfile(path):
            return None
        try:
            with open(path, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:                                     # noqa: BLE001
            return None


def load_mobile_snapshot_summary():
    """按 (path, mtime_ns, size) 缓存手机快照轻量摘要，避免 ping/info 每次解析数 MB JSON。"""
    path = mobile_snapshot_path()
    with _SNAPSHOT_LOCK:
        try:
            st = os.stat(path)
        except OSError:
            _SNAPSHOT_SUMMARY_CACHE['key'] = None
            _SNAPSHOT_SUMMARY_CACHE['summary'] = None
            return {'has_snapshot': False, 'exported_at': '', 'updated_at': ''}
        mtime_ns = getattr(st, 'st_mtime_ns', int(st.st_mtime * 1000000000))
        key = (path, mtime_ns, st.st_size)
        if _SNAPSHOT_SUMMARY_CACHE['key'] == key and _SNAPSHOT_SUMMARY_CACHE['summary'] is not None:
            return dict(_SNAPSHOT_SUMMARY_CACHE['summary'])
        try:
            with open(path, 'r', encoding='utf-8') as f:
                snap = json.load(f)
        except Exception:                                     # noqa: BLE001
            snap = None
        summary = _extract_snapshot_summary(snap)
        _SNAPSHOT_SUMMARY_CACHE['key'] = key
        _SNAPSHOT_SUMMARY_CACHE['summary'] = summary
        return dict(summary)
