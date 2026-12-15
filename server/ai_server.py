#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ai_server.py — 高考 AI 备考系统 · 本地 AI 服务（单文件，仅用 Python 标准库）

职责：
  1) 同源托管网页（http://127.0.0.1:8899/），避免 file:// 与 localhost 存储割裂
  2) 代理「Chat Completions 兼容协议」调用，为学习与批改提供本地 AI 网关
  3) 保管 API Key：默认只存进程内存；选择「记住密钥」时用 Windows DPAPI 加密存盘

安全约束（对应 V5 规范 §3）：
  · 默认仅监听 127.0.0.1，不对外网开放
  · 校验 Origin：消耗密钥的接口只接受 127.0.0.1 / localhost 同源页面
  · 不跟随跨主机重定向，绝不把密钥转发给配置之外的主机
  · 密钥不写入日志、不写入 URL 查询参数、不写入提示词、不在响应里回传完整值
  · 错误信息统一脱敏（把密钥替换为 ***）
  · 「记住密钥」使用 Windows DPAPI（CryptProtectData）加密，非简单编码

用法：
  python server/ai_server.py                      # 默认 127.0.0.1:8899
  python server/ai_server.py --port 8899
  python server/ai_server.py --provider-base http://127.0.0.1:8910/v1   # 指向模拟服务
"""

import argparse
import base64
import collections
import copy
import gzip
import hashlib
import json
import math
import os
import re
import socket
import ssl
import sys
import threading
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

if getattr(sys, 'frozen', False):
    HERE = os.path.dirname(sys.executable)
    ROOT = getattr(sys, '_MEIPASS', HERE)
    DATA_DIR = os.path.join(HERE, 'server', 'data')
else:
    HERE = os.path.dirname(os.path.abspath(__file__))
    ROOT = os.path.dirname(HERE)                      # 项目根目录（要托管的静态文件）
    DATA_DIR = os.path.join(HERE, 'data')
CONFIG_FILE = os.path.join(DATA_DIR, 'ai_config.bin')

if HERE not in sys.path:
    sys.path.insert(0, HERE)

try:
    from server import ai_config as _ai_config
    from server import ai_proxy as _ai_proxy
    from server import local_storage as _local_storage
except ImportError:
    import ai_config as _ai_config
    import ai_proxy as _ai_proxy
    import local_storage as _local_storage

PROMPT_VERSION = _ai_config.PROMPT_VERSION
SCHEMA_VERSION = _ai_config.SCHEMA_VERSION
SERVICE_VERSION = _ai_config.SERVICE_VERSION

# --------------------------------------------------------------------------
# 配置、代理与本地存储外观绑定（实际实现已按高内聚拆入 ai_config / ai_proxy / local_storage）
# --------------------------------------------------------------------------
DpapiUnavailable = _ai_config.DpapiUnavailable
_dpapi = _ai_config._dpapi
_atomic_replace = _ai_config._atomic_replace
AiConfig = _ai_config.AiConfig
number = _ai_config.number
provider_origin = _ai_config.provider_origin
request_config = _ai_config.request_config

normalize_chat_url = _ai_proxy.normalize_chat_url
NoCrossHostRedirect = _ai_proxy.NoCrossHostRedirect
_get_ssl_context = _ai_proxy._get_ssl_context
scrub = _ai_proxy.scrub
compatibility_adjustment = _ai_proxy.compatibility_adjustment
MAX_IMAGE_BYTES = _ai_proxy.MAX_IMAGE_BYTES
IMAGE_MIMES = _ai_proxy.IMAGE_MIMES
image_capabilities = _ai_proxy.image_capabilities
validate_message_content = _ai_proxy.validate_message_content
REASONING_EFFORTS = _ai_proxy.REASONING_EFFORTS
TASK_TIERS = _ai_proxy.TASK_TIERS
reset_cooldown_cache = _ai_proxy.reset_cooldown_cache
chinese_thinking = _ai_proxy.chinese_thinking
USAGE_MAX_RECENT = _ai_proxy.USAGE_MAX_RECENT
_sanitize_usage = _ai_proxy._sanitize_usage
_record_usage = _ai_proxy._record_usage
get_usage_snapshot = _ai_proxy.get_usage_snapshot
reset_usage_stats = _ai_proxy.reset_usage_stats
REQUEST_ID_RE = _ai_proxy.REQUEST_ID_RE
DEDUP_TTL_SECONDS = _ai_proxy.DEDUP_TTL_SECONDS
DEDUP_MAX_ENTRIES = _ai_proxy.DEDUP_MAX_ENTRIES
_DEDUP_LOCK = _ai_proxy._DEDUP_LOCK
_DEDUP_TABLE = _ai_proxy._DEDUP_TABLE
_prune_dedup_locked = _ai_proxy._prune_dedup_locked
_evict_dedup_if_full_locked = _ai_proxy._evict_dedup_if_full_locked
reset_dedup_cache = _ai_proxy.reset_dedup_cache
_call_chat_impl = _ai_proxy._call_chat_impl
_stream_chat_impl = _ai_proxy._stream_chat_impl


def save_encrypted_config(cfg: dict) -> str:
    return _ai_config.save_encrypted_config(cfg, DATA_DIR, CONFIG_FILE, dpapi_fn=_dpapi)


def load_encrypted_config():
    return _ai_config.load_encrypted_config(CONFIG_FILE, dpapi_fn=_dpapi)


def delete_encrypted_config():
    return _ai_config.delete_encrypted_config(CONFIG_FILE)


AiConfig._default_load_fn = staticmethod(load_encrypted_config)
AiConfig._default_capabilities_fn = staticmethod(image_capabilities)
CFG = AiConfig()


def classify_http_error(code, body, model, key, base=None):
    return _ai_proxy.classify_http_error(code, body, model, key, base or CFG.base_url)


def call_chat(messages, max_tokens=None, temperature=None, response_format=None, timeout_ms=None, config=None, retry_compatibility=True, thinking=None, reasoning_effort=None, fast_thinking=False, omit_max_tokens=False, task_tier='default', allow_fallback=True):
    """Chat Completions；每次请求用固定配置，兼容重试共享同一个超时预算，并记录脱敏用量摘要。"""
    if config is None:
        with CFG.lock:
            config = CFG.runtime()
    started = time.monotonic()
    ok, res = _call_chat_impl(
        messages,
        max_tokens=max_tokens,
        temperature=temperature,
        response_format=response_format,
        timeout_ms=timeout_ms,
        config=config,
        retry_compatibility=retry_compatibility,
        thinking=thinking,
        reasoning_effort=reasoning_effort,
        fast_thinking=fast_thinking,
        omit_max_tokens=omit_max_tokens,
        task_tier=task_tier,
        allow_fallback=allow_fallback,
    )
    elapsed_fallback = int((time.monotonic() - started) * 1000)
    _record_usage(ok, res, config, elapsed_fallback)
    return ok, res


def stream_chat(messages, max_tokens=None, temperature=None, response_format=None, timeout_ms=None, config=None, retry_compatibility=True, thinking=None, reasoning_effort=None, fast_thinking=False, omit_max_tokens=False, task_tier='default', allow_fallback=True):
    """流式 Chat Completions 包装：透传事件并在结束时记录脱敏用量摘要。"""
    if config is None:
        with CFG.lock:
            config = CFG.runtime()
    started = time.monotonic()
    recorded = False
    for kind, data in _stream_chat_impl(
        messages,
        max_tokens=max_tokens,
        temperature=temperature,
        response_format=response_format,
        timeout_ms=timeout_ms,
        config=config,
        retry_compatibility=retry_compatibility,
        thinking=thinking,
        reasoning_effort=reasoning_effort,
        fast_thinking=fast_thinking,
        omit_max_tokens=omit_max_tokens,
        task_tier=task_tier,
        allow_fallback=allow_fallback,
    ):
        if kind == 'done':
            elapsed_fallback = int((time.monotonic() - started) * 1000)
            _record_usage(True, data, config, elapsed_fallback)
            recorded = True
        elif kind == 'error':
            elapsed_fallback = int((time.monotonic() - started) * 1000)
            _record_usage(False, data, config, elapsed_fallback)
            recorded = True
        yield kind, data
    if not recorded:
        elapsed_fallback = int((time.monotonic() - started) * 1000)
        _record_usage(False, {'kind': 'cancelled'}, config, elapsed_fallback)


# 本地存储动态绑定 DATA_DIR，确保测试 monkey-patch ai_server.DATA_DIR 无缝生效
_local_storage.set_data_dir_resolver(lambda: DATA_DIR)

ALLOWED_ORIGIN_RE = re.compile(r'^http://(127\.0\.0\.1|localhost)(:\d+)?\Z')
LOOPBACK_HOST_RE = re.compile(r'^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?\Z', re.IGNORECASE)
MAX_BODY = 4 * 1024 * 1024
MAX_HANDWRITING_BODY = 512 * 1024
MAX_SNAPSHOT_BODY = 16 * 1024 * 1024
MAX_DOUBT_CAPTURE_BODY = 6 * 1024 * 1024
MAX_DOUBT_CAPTURE_BYTES = _local_storage.MAX_DOUBT_CAPTURE_BYTES
DOUBT_CAPTURE_ID_RE = _local_storage.DOUBT_CAPTURE_ID_RE
DOUBT_CAPTURE_DATA_URL_RE = _local_storage.DOUBT_CAPTURE_DATA_URL_RE
SECRET_KEY_RE = _local_storage.SECRET_KEY_RE

doubt_captures_dir = _local_storage.doubt_captures_dir
resolve_doubt_capture_path = _local_storage.resolve_doubt_capture_path
save_doubt_capture = _local_storage.save_doubt_capture
read_doubt_capture = _local_storage.read_doubt_capture
delete_doubt_capture = _local_storage.delete_doubt_capture
mobile_snapshot_path = _local_storage.mobile_snapshot_path
doubt_reviews_path = _local_storage.doubt_reviews_path
load_doubt_reviews = _local_storage.load_doubt_reviews
strip_secrets = _local_storage.strip_secrets
get_lan_ips = _local_storage.get_lan_ips
_extract_snapshot_summary = _local_storage._extract_snapshot_summary
save_mobile_snapshot = _local_storage.save_mobile_snapshot
load_mobile_snapshot = _local_storage.load_mobile_snapshot
load_mobile_snapshot_summary = _local_storage.load_mobile_snapshot_summary


class Handler(BaseHTTPRequestHandler):
    server_version = 'GkEnAiLesson/' + SERVICE_VERSION
    protocol_version = 'HTTP/1.1'
    timeout = 60

    def handle_one_request(self):
        try:
            super().handle_one_request()
        except ConnectionError:
            self.close_connection = True

    # ---------- 工具 ----------
    def _is_loopback_client(self):
        addr = getattr(self, 'client_address', None)
        if not addr:
            return True
        ip = str(addr[0] or '').strip()
        if ip.lower().startswith('::ffff:'):
            ip = ip[7:]
        return ip.lower() in ('127.0.0.1', '::1', 'localhost')

    def _host_ok(self):
        hdrs = getattr(self, 'headers', None)
        if not hdrs:
            return True
        host = (hdrs.get('Host') or '').strip()
        if not host:
            return True
        return bool(LOOPBACK_HOST_RE.fullmatch(host))

    def _origin(self):
        """取来源：优先 Origin；同源 GET 没有 Origin 时从 Referer 里折算成 origin 形式。"""
        hdrs = getattr(self, 'headers', None)
        if not hdrs:
            return ''
        o = hdrs.get('Origin')
        if o:
            return o
        ref = hdrs.get('Referer') or ''
        if ref:
            p = urllib.parse.urlsplit(ref)
            if p.scheme and p.netloc:
                return urllib.parse.urlunsplit((p.scheme, p.netloc, '', '', ''))
        return ''

    def _origin_ok(self):
        if not self._host_ok():
            return False
        o = self._origin()
        if not o:
            hdrs = getattr(self, 'headers', None)
            sfs = (hdrs.get('Sec-Fetch-Site') or '').strip().lower() if hdrs else ''
            if sfs == 'cross-site':
                return False                 # 拒绝跨站 no-referrer GET 触发敏感接口
            return True                      # 非浏览器请求（如 curl 本机调试）
        if o == 'null':
            return False                     # file:// 或沙箱 iframe：不放行消耗密钥的接口
        return bool(ALLOWED_ORIGIN_RE.fullmatch(o.rstrip('/')))

    @staticmethod
    def _etag_matches(header_val, etag):
        if not header_val or not etag:
            return False
        target = etag.strip()
        if target.startswith('W/'):
            target = target[2:].strip()
        for part in str(header_val).split(','):
            token = part.strip()
            if token == '*':
                return True
            if token.startswith('W/'):
                token = token[2:].strip()
            if token == target:
                return True
        return False

    def _send(self, code, payload, ctype='application/json; charset=utf-8', cors=False,
              cache_control='no-store', etag=None, content_encoding=None):
        body = payload if isinstance(payload, bytes) else json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        if content_encoding:
            self.send_header('Content-Encoding', content_encoding)
            self.send_header('Vary', 'Accept-Encoding')
        if cache_control:
            self.send_header('Cache-Control', cache_control)
        if etag:
            self.send_header('ETag', etag)
        self.send_header('X-Content-Type-Options', 'nosniff')
        if cors:
            self.send_header('Access-Control-Allow-Origin', '*')
        if getattr(self, 'close_connection', False):
            self.send_header('Connection', 'close')
        try:
            self.end_headers()
            self.wfile.write(body)
        except ConnectionError:
            pass

    def _deny(self, msg):
        self._send(403, {'ok': False, 'error': {'kind': 'origin', 'message': msg}})

    def _read_json(self, max_bytes=MAX_BODY):
        if self.headers.get('Transfer-Encoding'):
            self.close_connection = True
            return None
        try:
            n = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            self.close_connection = True
            return None
        if n < 0 or n > max_bytes:
            self.close_connection = True
            return None
        if n == 0:
            return None
        raw = self.rfile.read(n)
        if len(raw) < n:
            self.close_connection = True
            return None
        try:
            return json.loads(raw.decode('utf-8'))
        except Exception:                                     # noqa: BLE001
            return None

    _STATIC_PATH_CACHE = {}
    _STATIC_BODY_CACHE = collections.OrderedDict()
    _STATIC_BODY_CACHE_LOCK = threading.Lock()
    _STATIC_BODY_CACHE_BYTES = 0
    _STATIC_BODY_CACHE_MAX_BYTES = 48 * 1024 * 1024
    _STATIC_BODY_CACHE_MAX_RAW_ITEM = 2 * 1024 * 1024
    _GZIP_MIN_BYTES = 1024
    _GZIP_EXTS = frozenset(('.js', '.css', '.json', '.svg', '.html', '.md'))

    @classmethod
    def _get_cached_static_body(cls, full, mtime_ns, size, want_gzip):
        key = (full, 'gz' if want_gzip else 'raw')
        with cls._STATIC_BODY_CACHE_LOCK:
            entry = cls._STATIC_BODY_CACHE.get(key)
            if entry is not None:
                if entry[0] == mtime_ns and entry[1] == size:
                    cls._STATIC_BODY_CACHE.move_to_end(key, last=True)
                    return entry[2]
                cls._STATIC_BODY_CACHE_BYTES -= len(entry[2])
                cls._STATIC_BODY_CACHE.pop(key, None)
        return None

    @classmethod
    def _put_cached_static_body(cls, full, mtime_ns, size, want_gzip, data):
        data_len = len(data)
        if data_len <= 0 or data_len > cls._STATIC_BODY_CACHE_MAX_BYTES // 2:
            return
        if not want_gzip and data_len > cls._STATIC_BODY_CACHE_MAX_RAW_ITEM:
            return
        key = (full, 'gz' if want_gzip else 'raw')
        with cls._STATIC_BODY_CACHE_LOCK:
            old = cls._STATIC_BODY_CACHE.pop(key, None)
            if old is not None:
                cls._STATIC_BODY_CACHE_BYTES -= len(old[2])
            while cls._STATIC_BODY_CACHE and (cls._STATIC_BODY_CACHE_BYTES + data_len > cls._STATIC_BODY_CACHE_MAX_BYTES):
                _, evicted = cls._STATIC_BODY_CACHE.popitem(last=False)
                cls._STATIC_BODY_CACHE_BYTES -= len(evicted[2])
            cls._STATIC_BODY_CACHE[key] = (mtime_ns, size, data)
            cls._STATIC_BODY_CACHE_BYTES += data_len

    def log_message(self, fmt, *args):
        """默认日志会带上路径；这里统一脱敏，绝不打印密钥，且兼容无控制台（pythonw）。"""
        if fmt == 'Request timed out: %r':
            return
        if len(args) >= 2 and str(args[1]) in ('200', '304'):
            req_line = str(args[0])
            if req_line.startswith('GET ') and not req_line.startswith('GET /api/'):
                return
        err = sys.stderr
        if err is None:
            return
        try:
            msg = fmt % args
        except Exception:                                     # noqa: BLE001
            msg = str(fmt)
        try:
            err.write('[ai-server] %s %s\n' % (self.address_string(), scrub(msg, [CFG.api_key, CFG.backup_api_key])))
        except Exception:                                     # noqa: BLE001
            pass

    # ---------- 静态文件 ----------
    def do_GET(self):
        parsed = urllib.parse.urlsplit(self.path)
        path = urllib.parse.unquote(parsed.path)
        if not self._is_loopback_client():
            if path == '/api/mobile/ping':
                return self._mobile_ping()
            if path == '/api/mobile/sync':
                return self._mobile_sync()
            return self._deny('局域网设备仅允许访问 /api/mobile/sync 只读同步接口。')
        if path in ('/api/mobile/ping', '/api/mobile/sync'):
            return self._mobile_ping() if path == '/api/mobile/ping' else self._mobile_sync()
        if not self._host_ok():
            return self._deny('非法的 Host 请求头，仅允许本机回环访问。')
        if path.startswith('/api/'):
            return self._api_get(path)
        return self._static(path, parsed.query)

    def _static(self, path, query=''):
        if '\x00' in path:
            return self._send(403, {'ok': False, 'error': {'message': '非法路径'}})
        if path in ('', '/'):
            path = '/index.html'
        elif path == '/favicon.ico':
            path = '/assets/icon.ico'
        cache_key = (ROOT, path)
        cached = self._STATIC_PATH_CACHE.get(cache_key)
        if cached is not None:
            full, ctype = cached
            if not os.path.isfile(full):
                self._STATIC_PATH_CACHE.pop(cache_key, None)
                return self._send(404, {'ok': False, 'error': {'message': '未找到 %s' % path}})
        else:
            root = os.path.realpath(ROOT)
            full = os.path.realpath(os.path.join(root, path.replace('\\', '/').lstrip('/')))
            try:
                inside = os.path.commonpath((os.path.normcase(root), os.path.normcase(full))) == os.path.normcase(root)
            except ValueError:  # A drive change is outside this project too.
                inside = False
            relative = os.path.relpath(full, root).replace('\\', '/') if inside else ''
            parts = relative.split('/')
            # Resolve links before checking both the project boundary and private areas.
            private = any(part.startswith('.') for part in parts) or parts[0].lower() == 'server' or any(part.lower() in ('desktop_profile', 'ai_config.bin') for part in parts)
            if not inside or private:
                return self._send(403, {'ok': False, 'error': {'message': '非法路径'}})
            if not os.path.isfile(full):
                return self._send(404, {'ok': False, 'error': {'message': '未找到 %s' % path}})
            ctype = {
                '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
                '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
                '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
                '.webp': 'image/webp', '.ico': 'image/x-icon',
                '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
                '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
                '.md': 'text/markdown; charset=utf-8', '.pdf': 'application/pdf',
                '.bat': 'text/plain; charset=utf-8',
            }.get(os.path.splitext(full)[1].lower(), 'application/octet-stream')
            if len(self._STATIC_PATH_CACHE) < 512:
                self._STATIC_PATH_CACHE[cache_key] = (full, ctype)
        try:
            st = os.stat(full)
        except FileNotFoundError:
            self._STATIC_PATH_CACHE.pop(cache_key, None)
            return self._send(404, {'ok': False, 'error': {'message': '未找到 %s' % path}})
        except OSError:
            return self._send(500, {'ok': False, 'error': {'kind': 'service', 'message': '读取静态资源失败'}})
        mtime_ns = getattr(st, 'st_mtime_ns', None)
        if mtime_ns is None:
            mtime_ns = int(st.st_mtime * 1000000000)
        ext = os.path.splitext(full)[1].lower()
        req_headers = getattr(self, 'headers', None)
        accept_enc = (req_headers.get('Accept-Encoding') or '').lower() if req_headers is not None else ''
        is_default_send = getattr(getattr(self, '_send', None), '__func__', None) is Handler._send
        want_gzip = bool(is_default_send and ('gzip' in accept_enc) and (ext in self._GZIP_EXTS) and (st.st_size >= self._GZIP_MIN_BYTES))
        etag = '"%x-%x%s"' % (mtime_ns, st.st_size, '-gz' if want_gzip else '')
        has_version = bool(query and ('v=' in query) and not full.lower().endswith('.html'))
        cache_ctrl = 'public, max-age=31536000, immutable' if has_version else 'no-cache'
        inm = req_headers.get('If-None-Match') if req_headers is not None else None
        if inm and self._etag_matches(inm, etag) and is_default_send:
            self.send_response(304)
            self.send_header('ETag', etag)
            self.send_header('Cache-Control', cache_ctrl)
            if ext in self._GZIP_EXTS:
                self.send_header('Vary', 'Accept-Encoding')
            self.send_header('X-Content-Type-Options', 'nosniff')
            try:
                self.end_headers()
            except ConnectionError:
                pass
            return
        body = self._get_cached_static_body(full, mtime_ns, st.st_size, want_gzip) if is_default_send else None
        if body is None:
            try:
                with open(full, 'rb') as f:
                    raw_body = f.read()
            except FileNotFoundError:
                self._STATIC_PATH_CACHE.pop(cache_key, None)
                return self._send(404, {'ok': False, 'error': {'message': '未找到 %s' % path}})
            except OSError:
                return self._send(500, {'ok': False, 'error': {'kind': 'service', 'message': '读取静态资源失败'}})
            if want_gzip:
                body = gzip.compress(raw_body, compresslevel=4)
                self._put_cached_static_body(full, mtime_ns, st.st_size, True, body)
            else:
                body = raw_body
                if is_default_send:
                    self._put_cached_static_body(full, mtime_ns, st.st_size, False, body)
        if is_default_send:
            self._send(200, body, ctype, False, cache_ctrl, etag, 'gzip' if want_gzip else None)
        else:
            self._send(200, body, ctype)

    # ---------- API: GET ----------
    def _api_get(self, path):
        if path == '/api/ai/status':
            with CFG.lock:
                st = CFG.snapshot()
            st['opened_from'] = self._origin() or '(direct)'
            st['origin_ok'] = self._origin_ok()
            return self._send(200, {'ok': True, 'data': st})
        if path == '/api/ai/models':
            if not self._origin_ok():
                return self._deny('该来源不被允许访问本地服务（请通过 http://127.0.0.1 打开网页）。')
            return self._models()
        if path == '/api/ai/usage':
            if not self._origin_ok():
                return self._deny('该来源不被允许访问本地服务（请通过 http://127.0.0.1 打开网页）。')
            return self._send(200, {'ok': True, 'data': get_usage_snapshot()})
        if path == '/api/health':
            return self._send(200, {'ok': True, 'data': {'service': SERVICE_VERSION}})
        if path == '/api/handwriting/status':
            if not self._origin_ok():
                return self._deny('该来源不被允许访问本地服务（请通过 http://127.0.0.1 打开网页）。')
            return self._handwriting_status()
        if path == '/api/mobile/ping':
            return self._mobile_ping()
        if path == '/api/mobile/sync':
            return self._mobile_sync()
        if path == '/api/mobile/info':
            if not self._origin_ok():
                return self._deny('该来源不被允许访问本地服务（请通过 http://127.0.0.1 打开网页）。')
            return self._mobile_info()
        if path == '/api/doubts/reviews':
            if not self._is_loopback_client():
                return self._deny('局域网设备仅允许只读同步手机快照。')
            if not self._origin_ok():
                return self._deny('该来源不被允许访问本地服务。')
            return self._send(200, {'ok': True, 'data': load_doubt_reviews()})
        if path.startswith('/api/doubts/capture/'):
            if not self._origin_ok():
                return self._deny('该来源不被允许访问本地服务（请通过 http://127.0.0.1 打开网页）。')
            fname = path[len('/api/doubts/capture/'):]
            cid = fname[:-4] if fname.endswith('.png') else fname
            try:
                raw, ctype = read_doubt_capture(cid)
            except OSError as exc:
                return self._send(500, {'ok': False, 'error': {'kind': 'service', 'message': '读取批注截图失败：' + str(exc)}})
            if raw is None:
                return self._send(404, {'ok': False, 'error': {'message': '未找到对应批注截图'}})
            return self._send(200, raw, ctype, False, 'no-cache')
        # 注：公开版已因隐私考虑剥离个人本地网关状态接口（/api/hub/status）。
        return self._send(404, {'ok': False, 'error': {'message': '未知接口 %s' % path}})

    def _load_handwriting_module(self):
        try:
            import handwriting_recognizer as hwr
            return hwr
        except ImportError:
            try:
                from server import handwriting_recognizer as hwr
                return hwr
            except ImportError:
                return None

    def _handwriting_status(self):
        hwr = self._load_handwriting_module()
        if hwr is None:
            return self._send(200, {
                'ok': True,
                'data': {
                    'available': False,
                    'engine': 'none',
                    'recognizer': '',
                    'recognizers': [],
                    'reason': '未加载本机离线手写识别模块。',
                },
            })
        try:
            st = hwr.get_status()
        except Exception as exc:                              # noqa: BLE001
            st = {
                'available': False,
                'engine': 'none',
                'recognizer': '',
                'recognizers': [],
                'reason': '检测本机手写引擎异常：' + str(exc),
            }
        return self._send(200, {'ok': True, 'data': st})

    def _handwriting_recognize(self, body):
        hwr = self._load_handwriting_module()
        if hwr is None:
            return self._send(200, {
                'ok': False,
                'error': {'kind': 'unavailable', 'message': '本机离线手写识别模块不可用。'},
            })
        strokes = body.get('strokes')
        lang = body.get('lang', 'zh-CN')
        max_alts = body.get('max_alternates', 6)
        scale = body.get('scale', 26.0)
        line_height = body.get('line_height')
        try:
            ok, res = hwr.recognize(strokes, lang=lang, max_alternates=max_alts, scale=scale, line_height=line_height)
        except ValueError as exc:
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': str(exc)}})
        except Exception as exc:                              # noqa: BLE001
            return self._send(500, {'ok': False, 'error': {'kind': 'service', 'message': '手写识别处理异常：' + str(exc)}})
        if not ok:
            return self._send(200, {'ok': False, 'error': res})
        return self._send(200, {'ok': True, 'data': res})

    def _mobile_ping(self):
        summary = load_mobile_snapshot_summary()
        return self._send(200, {
            'ok': True,
            'data': {
                'service': SERVICE_VERSION,
                'app': 'gaokao-study-companion',
                'has_snapshot': summary['has_snapshot'],
                'exported_at': summary['exported_at'],
                'updated_at': summary['updated_at'],
            }
        }, cors=True)

    def _mobile_sync(self):
        snap = load_mobile_snapshot()
        if not isinstance(snap, dict) or not isinstance(snap.get('payload'), dict):
            return self._send(200, {
                'ok': False,
                'error': {
                    'kind': 'no_snapshot',
                    'message': '电脑端尚未生成学习状态快照，请先在电脑上打开学习系统。'
                }
            }, cors=True)
        return self._send(200, {'ok': True, 'data': snap}, cors=True)

    def _mobile_info(self):
        summary = load_mobile_snapshot_summary()
        srv = getattr(self, 'server', None)
        bind_host = srv.server_address[0] if srv and getattr(srv, 'server_address', None) else '127.0.0.1'
        port = srv.server_address[1] if srv and getattr(srv, 'server_address', None) else 8899
        ips = get_lan_ips()
        return self._send(200, {
            'ok': True,
            'data': {
                'lan_enabled': bind_host in ('0.0.0.0', '::'),
                'port': port,
                'lan_ips': ips,
                'urls': ['http://%s:%d' % (ip, port) for ip in ips],
                'has_snapshot': summary['has_snapshot'],
                'exported_at': summary['exported_at'],
                'updated_at': summary['updated_at'],
            }
        })

    def _models(self, body=None):
        try:
            with CFG.lock:
                config = request_config(body or {}, CFG.runtime(), require_model=False)
        except (ValueError, TypeError) as e:
            return self._send(400, {'ok': False, 'error': {'kind': 'config', 'message': str(e)}})
        base, key = config['base_url'], config['api_key']
        if not base or not key:
            return self._send(400, {'ok': False, 'error': {'kind': 'config', 'message': '请填写接口地址与密钥；无需先保存。'}})
        p = urllib.parse.urlsplit(normalize_chat_url(base))
        url = urllib.parse.urlunsplit((p.scheme, p.netloc, p.path[:-len('/chat/completions')] + '/models', '', ''))
        req = urllib.request.Request(url, method='GET')
        req.add_header('Authorization', 'Bearer ' + key)
        opener = urllib.request.build_opener(
            NoCrossHostRedirect(p.netloc),
            urllib.request.HTTPSHandler(context=_get_ssl_context()),
        )
        scrub_keys = [k for k in (key, config.get('backup_api_key')) if k]
        try:
            models_tmo = max(1.0, config['timeout_ms'] / 1000.0)
            models_deadline = time.monotonic() + models_tmo
            with opener.open(req, timeout=models_tmo) as resp:
                raw_bytes = _ai_proxy.read_response_with_deadline(resp, models_deadline, max_bytes=4 * 1024 * 1024)
                data = json.loads(scrub(raw_bytes.decode('utf-8', 'replace'), scrub_keys))
            items = data.get('data') if isinstance(data, dict) and isinstance(data.get('data'), list) else []
            ids = [m.get('id') for m in items if isinstance(m, dict) and isinstance(m.get('id'), str)]
            return self._send(200, {'ok': True, 'data': {'models': ids[:200],
                                                        'note': '已使用当前填写的地址与密钥；未保存配置。部分服务不提供模型列表。'}})
        except urllib.error.HTTPError as e:
            try:
                kind, msg, detail = classify_http_error(e.code, '', config['model'], scrub_keys, base)
            finally:
                try:
                    e.close()
                except Exception:
                    pass
            return self._send(200, {'ok': False, 'error': {'kind': kind, 'message': '无法获取模型列表：' + msg, 'detail': detail}})
        except Exception as e:
            return self._send(200, {'ok': False, 'error': {'kind': 'connection',
                                                           'message': '无法获取模型列表：' + scrub(str(e), scrub_keys)}})

    # ---------- API: POST ----------
    def do_POST(self):
        path = urllib.parse.urlsplit(self.path).path
        if not self._is_loopback_client():
            return self._deny('局域网设备仅允许只读同步，禁止写入或调用 AI 接口。')
        if path == '/api/mobile/snapshot':
            if not self._origin_ok():
                return self._deny('该来源不被允许访问本地服务。请通过启动器用 http://127.0.0.1:端口 打开网页后重试。')
            body = self._read_json(MAX_SNAPSHOT_BODY)
            if not isinstance(body, dict) or not isinstance(body.get('payload'), dict):
                return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': '无效的手机状态快照格式。'}})
            try:
                save_info = save_mobile_snapshot(body) or {}
            except OSError as exc:
                return self._send(500, {'ok': False, 'error': {'kind': 'service', 'message': '保存手机状态快照失败：' + str(exc)}})
            blocked_reason = save_info.get('blocked', '')
            if blocked_reason:
                self.log_message(
                    'snapshot blocked (%s): existing_weight=%s new_weight=%s',
                    blocked_reason,
                    save_info.get('existing_weight'),
                    save_info.get('new_weight'),
                )
            return self._send(200, {'ok': True, 'data': {
                'exported_at': body.get('_exportedAt', ''),
                'saved': bool(save_info.get('saved', True)),
                'blocked': blocked_reason,
                'existing_exported_at': save_info.get('existing_exported_at', ''),
                'existing_weight': save_info.get('existing_weight', 0),
                'new_weight': save_info.get('new_weight', 0),
            }})
        if path == '/api/handwriting/recognize':
            if not self._origin_ok():
                return self._deny('该来源不被允许访问本地服务。请通过启动器用 http://127.0.0.1:端口 打开网页后重试。')
            body = self._read_json(MAX_HANDWRITING_BODY)
            if not isinstance(body, dict):
                return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': '请求体不是合法 JSON 或体积过大。'}})
            return self._handwriting_recognize(body)
        if path == '/api/doubts/capture':
            if not self._origin_ok():
                return self._deny('该来源不被允许访问本地服务。请通过启动器用 http://127.0.0.1:端口 打开网页后重试。')
            body = self._read_json(MAX_DOUBT_CAPTURE_BODY)
            if not isinstance(body, dict):
                return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': '请求体不是合法 JSON 或截图过大。'}})
            cid = body.get('id', '')
            data_url = body.get('dataUrl', '')
            try:
                saved = save_doubt_capture(cid, data_url)
            except ValueError as exc:
                return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': str(exc)}})
            except OSError as exc:
                return self._send(500, {'ok': False, 'error': {'kind': 'service', 'message': '保存批注截图失败：' + str(exc)}})
            return self._send(200, {'ok': True, 'data': saved})
        if path == '/api/doubts/capture/delete':
            if not self._origin_ok():
                return self._deny('该来源不被允许访问本地服务。请通过启动器用 http://127.0.0.1:端口 打开网页后重试。')
            body = self._read_json(64 * 1024)
            if not isinstance(body, dict):
                return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': '请求体不是合法 JSON。'}})
            cid = body.get('id', '')
            try:
                deleted = delete_doubt_capture(cid)
            except ValueError as exc:
                return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': str(exc)}})
            except OSError as exc:
                return self._send(500, {'ok': False, 'error': {'kind': 'service', 'message': '删除批注截图失败：' + str(exc)}})
            return self._send(200, {'ok': True, 'data': {'id': cid, 'deleted': deleted}})
        # 注：公开版已因隐私考虑剥离个人本地网关控制接口（/api/hub/ensure、/api/hub/open-panel）。
        if not path.startswith('/api/ai/'):
            return self._send(404, {'ok': False, 'error': {'message': '未知接口'}})
        if not self._origin_ok():
            return self._deny('该来源不被允许访问本地服务。请通过启动器用 http://127.0.0.1:端口 打开网页后重试。')
        body = self._read_json()
        if not isinstance(body, dict):
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': '请求体不是合法 JSON。'}})

        if path == '/api/ai/config':
            return self._config(body)
        if path == '/api/ai/clear':
            try:
                with CFG.lock:
                    delete_encrypted_config()
                    CFG.api_key = ''
                    CFG.backup_api_key = ''
                    CFG.remember = False
                    CFG.key_store = 'memory'
                    snap = CFG.snapshot()
            except OSError:
                return self._send(500, {'ok': False, 'error': {'kind': 'service', 'message': '无法删除已保存的密钥文件；运行态未改变。'}})
            return self._send(200, {'ok': True, 'data': snap})
        if path == '/api/ai/test':
            return self._test(body)
        if path == '/api/ai/models':
            return self._models(body)
        if path.startswith('/api/ai/chinese/'):
            try:
                from chinese_requests import dispatch
            except ImportError:
                from server.chinese_requests import dispatch
            with CFG.lock:
                config = CFG.runtime()
            return self._send(200, dispatch(path, body, config, call_chat, number, validate_message_content, thinking=chinese_thinking(config)))
        if path == '/api/ai/generate':
            return self._generate(body)
        if path == '/api/ai/generate/stream':
            return self._generate_stream(body)
        return self._send(404, {'ok': False, 'error': {'message': '未知接口'}})

    def _config(self, body):
        try:
            with CFG.lock:
                candidate = request_config(body, CFG.runtime())
                # 磁盘操作成功之后才一次提交运行态，禁止部分配置先行生效。
                if candidate['remember']:
                    save_encrypted_config(candidate)
                    store = 'dpapi'
                else:
                    delete_encrypted_config()
                    store = 'memory'
                for name, value in candidate.items():
                    setattr(CFG, name, value)
                CFG.key_store = store
                snap = CFG.snapshot()
        except (ValueError, TypeError) as e:
            return self._send(400, {'ok': False, 'error': {'kind': 'config', 'message': str(e)}})
        except Exception:
            return self._send(500, {'ok': False, 'error': {'kind': 'service',
                'message': '密钥存储操作失败，配置未改变。DPAPI 仅在 Windows 可用；可取消“保存密钥”后重试。'}})
        snap['note'] = ('已用 Windows DPAPI 加密存盘（绑定当前用户）。' if store == 'dpapi' else
                        '密钥仅存于服务进程内存，重启服务后需重新填写。')
        return self._send(200, {'ok': True, 'data': snap})

    def _test(self, body=None):
        """当前表单的临时快照；真实非空且完整的文本返回才确认成功。"""
        try:
            with CFG.lock:
                config = request_config(body or {}, CFG.runtime())
        except (ValueError, TypeError) as e:
            return self._send(400, {'ok': False, 'error': {'kind': 'config', 'message': str(e)}})
        ok, res = call_chat(
            [{'role': 'user', 'content': 'Reply with exactly the two letters OK.'}],
            config=config,
            allow_fallback=False)
        if not ok:
            res['hint'] = ('请核对当前表单中的接口地址、密钥、模型名与输出长度上限。'
                           '本次测试未保存配置。若响应为空或截断，可提高输出长度上限与超时后重试。')
            return self._send(200, {'ok': False, 'error': res})
        finish = res.get('finish_reason')
        if finish != 'stop':
            return self._send(200, {'ok': False, 'error': {
                'kind': 'truncated' if finish == 'length' else 'protocol',
                'message': ('模型输出达到长度上限，尚未验证完整响应。' if finish == 'length' else
                            '模型未以 stop 结束，不能确认返回内容完整。'),
                'hint': '请检查模型兼容性或提高输出长度上限；本次测试未保存配置。'}})
        return self._send(200, {'ok': True, 'data': {
            'message': '连接成功：已收到非空、完整的模型回复。配置尚未保存。',
            'model': res.get('model'), 'reply': res['content'].strip()[:200], 'elapsed_ms': res['elapsed_ms'],
            'usage': res.get('usage'), 'effective_parameters': res.get('effective_parameters'),
            'note': ('测试使用当前表单的长度、温度与超时，可能产生 API 费用；不会生成课程或改变学习状态。 ' + res.get('note', ''))}})

    def _generate(self, body):
        """通用文本生成；课程校验由课程层负责，划词问答使用独立提示词。"""
        messages = body.get('messages')
        if not isinstance(messages, list) or not messages or any(
                not isinstance(m, dict) or m.get('role') not in ('system', 'user', 'assistant', 'tool', 'developer')
                or not isinstance(m.get('content'), (str, list)) for m in messages):
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': '缺少合法 messages。'}})
        omit_max_tokens = ('max_tokens' in body and body['max_tokens'] is None)
        try:
            mt = None if ('max_tokens' not in body or omit_max_tokens) else number(body['max_tokens'], 'max_tokens', 1, 32000, True)
            tp = number(body['temperature'], 'temperature', 0, 2, False) if body.get('temperature') is not None else None
            tmo = number(body['timeout_ms'], 'timeout_ms', 5000, 300000, True) if body.get('timeout_ms') is not None else None
        except ValueError as e:
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': str(e)}})
        rf = body.get('response_format')
        if rf is not None and not isinstance(rf, dict):
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': 'response_format 必须是字典对象。'}})
        re_effort = body.get('reasoning_effort')
        if re_effort is not None and (not isinstance(re_effort, str) or re_effort not in REASONING_EFFORTS):
            return self._send(400, {'ok': False, 'error': {
                'kind': 'bad_request',
                'message': 'reasoning_effort 须为 none、minimal、low、medium 或 high。'
            }})
        raw_fast = body.get('fast_thinking')
        if raw_fast is not None and not isinstance(raw_fast, bool):
            return self._send(400, {'ok': False, 'error': {
                'kind': 'bad_request',
                'message': 'fast_thinking 必须是布尔值。'
            }})
        fast_thinking = bool(raw_fast) if raw_fast is not None else False
        raw_tier = body.get('task_tier')
        if raw_tier is not None and (not isinstance(raw_tier, str) or raw_tier not in TASK_TIERS):
            return self._send(400, {'ok': False, 'error': {
                'kind': 'bad_request',
                'message': 'task_tier 须为 default 或 fast。'
            }})
        task_tier = raw_tier if raw_tier is not None else 'default'

        req_id = body.get('request_id')
        if req_id is not None:
            if not isinstance(req_id, str) or not REQUEST_ID_RE.fullmatch(req_id):
                return self._send(400, {'ok': False, 'error': {
                    'kind': 'bad_request',
                    'message': 'request_id 须为 1–120 位字母、数字、下划线或连字符。'
                }})
            fp_payload = {
                'messages': messages,
                'max_tokens': mt,
                'omit_max_tokens': omit_max_tokens,
                'temperature': tp,
                'timeout_ms': tmo,
                'response_format': rf,
                'reasoning_effort': re_effort,
                'fast_thinking': fast_thinking,
                'task_tier': task_tier,
            }
            fingerprint = hashlib.sha256(
                json.dumps(fp_payload, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
            ).hexdigest()
            wait_entry = None
            leader_entry = None
            with _DEDUP_LOCK:
                now = time.monotonic()
                _prune_dedup_locked(now)
                existing = _DEDUP_TABLE.get(req_id)
                if existing is not None:
                    if existing.get('fingerprint') != fingerprint:
                        return self._send(400, {'ok': False, 'error': {
                            'kind': 'request_conflict',
                            'message': 'request_id 与原请求参数不一致（请求冲突）。'
                        }})
                    if existing.get('state') == 'done':
                        res_pair = existing.get('result')
                        if res_pair:
                            status_code, cached_payload = res_pair
                            out = copy.deepcopy(cached_payload)
                            if out.get('ok'):
                                out['cached'] = True
                                if isinstance(out.get('data'), dict):
                                    out['data']['cached'] = True
                            return self._send(status_code, out)
                    else:
                        wait_entry = existing
                else:
                    _evict_dedup_if_full_locked()
                    leader_entry = {
                        'fingerprint': fingerprint,
                        'state': 'pending',
                        'ts': now,
                        'event': threading.Event(),
                        'result': None,
                    }
                    _DEDUP_TABLE[req_id] = leader_entry

            if wait_entry is not None:
                if tmo is not None:
                    wait_sec = (tmo / 1000.0) + 5.0
                else:
                    with CFG.lock:
                        wait_sec = (CFG.timeout_ms / 1000.0) + 5.0
                if not wait_entry['event'].wait(wait_sec):
                    return self._send(200, {'ok': False, 'error': {
                        'kind': 'timeout',
                        'message': '等待并发请求结果超时。'
                    }})
                with _DEDUP_LOCK:
                    res_pair = wait_entry.get('result')
                if not res_pair:
                    return self._send(200, {'ok': False, 'error': {
                        'kind': 'service',
                        'message': '并发请求未返回有效结果。'
                    }})
                status_code, cached_payload = res_pair
                out = copy.deepcopy(cached_payload)
                if out.get('ok'):
                    out['cached'] = True
                    if isinstance(out.get('data'), dict):
                        out['data']['cached'] = True
                return self._send(status_code, out)

            http_status = 200
            payload = None
            succeeded = False
            try:
                ok, res = call_chat(messages, max_tokens=mt, temperature=tp,
                                    response_format=rf, timeout_ms=tmo,
                                    reasoning_effort=re_effort, fast_thinking=fast_thinking,
                                    omit_max_tokens=omit_max_tokens, task_tier=task_tier)
                if not ok:
                    payload = {'ok': False, 'error': res}
                else:
                    if res.get('finish_reason') == 'length':
                        res['truncated'] = True
                        trunc_note = ('模型输出已达到该模型自身长度上限被截断，可把问题拆小或继续追问。'
                                      if omit_max_tokens else '模型输出达到长度上限被截断，请减少任务数或提高输出长度上限。')
                        res['note'] = (res.get('note', '') + ' ' + trunc_note).strip()
                    payload = {'ok': True, 'data': res}
                    succeeded = True
            except Exception as exc:                    # noqa: BLE001
                payload = {'ok': False, 'error': {'kind': 'service', 'message': '生成请求处理异常：' + scrub(str(exc), [CFG.api_key, CFG.backup_api_key])}}
            finally:
                try:
                    with _DEDUP_LOCK:
                        leader_entry['result'] = (http_status, copy.deepcopy(payload))
                        if succeeded:
                            leader_entry['state'] = 'done'
                            leader_entry['ts'] = time.monotonic()
                            if _DEDUP_TABLE.get(req_id) is leader_entry:
                                _DEDUP_TABLE.move_to_end(req_id, last=True)
                        else:
                            if _DEDUP_TABLE.get(req_id) is leader_entry:
                                _DEDUP_TABLE.pop(req_id, None)
                finally:
                    leader_entry['event'].set()
            return self._send(http_status, payload)

        ok, res = call_chat(messages, max_tokens=mt, temperature=tp,
                            response_format=rf, timeout_ms=tmo,
                            reasoning_effort=re_effort, fast_thinking=fast_thinking,
                            omit_max_tokens=omit_max_tokens, task_tier=task_tier)
        if not ok:
            return self._send(200, {'ok': False, 'error': res})
        if res.get('finish_reason') == 'length':
            res['truncated'] = True
            trunc_note = ('模型输出已达到该模型自身长度上限被截断，可把问题拆小或继续追问。'
                          if omit_max_tokens else '模型输出达到长度上限被截断，请减少任务数或提高输出长度上限。')
            res['note'] = (res.get('note', '') + ' ' + trunc_note).strip()
        return self._send(200, {'ok': True, 'data': res})

    def _generate_stream(self, body):
        messages = body.get('messages')
        if not isinstance(messages, list) or not messages or len(messages) > 40:
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': 'messages 必须是非空数组（最多 40 条）。'}})
        for m in messages:
            if not isinstance(m, dict) or m.get('role') not in ('system', 'user', 'assistant'):
                return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': '消息角色或内容格式无效。'}})
            c = m.get('content')
            if isinstance(c, str):
                continue
            if not isinstance(c, list) or not c or len(c) > 20:
                return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': '消息角色或内容格式无效。'}})
        omit_max_tokens = ('max_tokens' in body and body['max_tokens'] is None)
        try:
            mt = None if omit_max_tokens else (number(body['max_tokens'], 'max_tokens', 1, 32000, True) if 'max_tokens' in body else None)
            tp = number(body['temperature'], 'temperature', 0, 2, False) if body.get('temperature') is not None else None
            tmo = number(body['timeout_ms'], 'timeout_ms', 5000, 300000, True) if body.get('timeout_ms') is not None else None
        except ValueError as e:
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': str(e)}})
        rf = body.get('response_format')
        if rf is not None and not isinstance(rf, dict):
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': 'response_format 必须是对象。'}})
        re_effort = body.get('reasoning_effort')
        if re_effort is not None and (not isinstance(re_effort, str) or re_effort not in REASONING_EFFORTS):
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': 'reasoning_effort 须为 none、minimal、low、medium 或 high。'}})
        fast_thinking = body.get('fast_thinking', False)
        if not isinstance(fast_thinking, bool):
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': 'fast_thinking 必须是布尔值。'}})
        raw_tier = body.get('task_tier')
        if raw_tier is not None and (not isinstance(raw_tier, str) or raw_tier not in TASK_TIERS):
            return self._send(400, {'ok': False, 'error': {'kind': 'bad_request', 'message': 'task_tier 须为 default 或 fast。'}})
        task_tier = raw_tier if raw_tier is not None else 'default'

        self.close_connection = True
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream; charset=utf-8')
        self.send_header('Cache-Control', 'no-cache, no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Accel-Buffering', 'no')
        self.send_header('Connection', 'close')
        try:
            self.end_headers()
        except ConnectionError:
            return

        def _write_evt(obj):
            line = ('data: ' + json.dumps(obj, ensure_ascii=False) + '\n\n').encode('utf-8')
            self.wfile.write(line)
            self.wfile.flush()

        gen = stream_chat(
            messages,
            max_tokens=mt,
            temperature=tp,
            response_format=rf,
            timeout_ms=tmo,
            reasoning_effort=re_effort,
            fast_thinking=fast_thinking,
            omit_max_tokens=omit_max_tokens,
            task_tier=task_tier,
        )
        try:
            for kind, data in gen:
                if kind == 'delta':
                    _write_evt({'type': 'delta', 'text': data})
                elif kind == 'done':
                    if data.get('finish_reason') == 'length':
                        data['truncated'] = True
                        trunc_note = ('模型输出已达到该模型自身长度上限被截断，可把问题拆小或继续追问。'
                                      if omit_max_tokens else '模型输出达到长度上限被截断，请减少任务数或提高输出长度上限。')
                        data['note'] = (data.get('note', '') + ' ' + trunc_note).strip()
                    _write_evt({'type': 'done', 'data': data})
                elif kind == 'error':
                    _write_evt({'type': 'error', 'error': data})
        except (ConnectionError, BrokenPipeError, OSError):
            pass
        finally:
            try:
                gen.close()
            except Exception:                                     # noqa: BLE001
                pass

    def do_OPTIONS(self):
        # 不提供跨源预检放行；同源使用不需要 CORS
        self._send(405, {'ok': False, 'error': {'message': '不支持的方法'}})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--host', default='127.0.0.1')
    ap.add_argument('--lan', action='store_true', help='允许同局域网手机仅访问 /api/mobile/sync 只读同步接口')
    ap.add_argument('--port', type=int, default=8899)
    ap.add_argument('--provider-base', default='', help='预置接口地址（便于测试，如指向模拟服务）')
    ap.add_argument('--provider-key', default='', help='预置密钥（便于测试；不要写入脚本）')
    ap.add_argument('--provider-model', default='', help='预置模型名')
    ap.add_argument('--open-browser', action='store_true', help='服务就绪后自动打开浏览器')
    args = ap.parse_args()

    loaded = CFG.load_saved()
    if args.provider_base:
        CFG.base_url = args.provider_base
        CFG.mode = 'ai'
    if args.provider_key:
        CFG.api_key = args.provider_key
    if args.provider_model:
        CFG.model = args.provider_model

    bind_host = '0.0.0.0' if args.lan else args.host
    srv = ThreadingHTTPServer((bind_host, args.port), Handler)
    srv.daemon_threads = True
    print('=' * 66)
    print('高考 AI 备考系统 · 本地 AI 服务')
    print('  网页地址： http://127.0.0.1:%d/' % args.port if bind_host == '0.0.0.0' else '  网页地址： http://%s:%d/' % (bind_host, args.port))
    if bind_host == '0.0.0.0':
        print('  局域网同步（只读）： %s' % (', '.join('http://%s:%d' % (ip, args.port) for ip in get_lan_ips()) or '无可用局域网 IP'))
    print('  静态目录： %s' % ROOT)
    print('  密钥存储： %s%s' % (CFG.key_store, '（已载入加密配置）' if loaded and CFG.api_key else ''))
    if CFG.base_url:
        print('  预置接口： %s（模型 %s）' % (normalize_chat_url(CFG.base_url), CFG.model or '(未设置)'))
    print('  协议：Chat Completions 兼容（POST {base}/chat/completions）')
    if bind_host == '0.0.0.0':
        print('  访问策略：桌面端与 AI 接口仅限本机回环，局域网仅开放只读手机同步；按 Ctrl+C 停止')
    else:
        print('  仅监听本机回环地址；按 Ctrl+C 停止')
    print('=' * 66)
    if args.open_browser:
        def _open():
            time.sleep(1.0)
            try:
                webbrowser.open('http://%s:%d/' % (args.host, args.port))
            except Exception:                                 # noqa: BLE001
                pass
        threading.Thread(target=_open, daemon=True).start()

    # 注：公开版已因隐私考虑剥离个人本地网关启动联动逻辑。

    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print('\n已停止。')
    finally:
        srv.server_close()


if __name__ == '__main__':
    main()
