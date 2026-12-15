#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
server/ai_config.py — 本地 AI 配置校验与 Windows DPAPI 加密持久化

职责（高内聚单一模块）：
  1) Windows DPAPI（CryptProtectData / CryptUnprotectData）加密/解密
  2) Windows 抗共享读/杀软占用的原子文件替换（_atomic_replace）
  3) 运行期配置容器 AiConfig 与请求级参数校验（request_config / number / provider_origin）
"""

import json
import math
import os
import tempfile
import threading
import time
import urllib.parse

PROMPT_VERSION = 'lesson-prompt-v2'
SCHEMA_VERSION = 'lesson-content-1'
SERVICE_VERSION = '1.1'


class DpapiUnavailable(Exception):
    pass


def _dpapi(protect: bool, data: bytes) -> bytes:
    """用 Windows DPAPI 加密/解密（绑定当前用户账户）。非 Windows 或无 API 时抛错。"""
    if os.name != 'nt':
        raise DpapiUnavailable('DPAPI 仅在 Windows 可用')
    import ctypes
    from ctypes import wintypes

    class DATA_BLOB(ctypes.Structure):
        _fields_ = [('cbData', wintypes.DWORD), ('pbData', ctypes.POINTER(ctypes.c_char))]

    crypt32 = ctypes.WinDLL('crypt32', use_last_error=True)
    kernel32 = ctypes.WinDLL('kernel32', use_last_error=True)
    blob_ptr = ctypes.POINTER(DATA_BLOB)
    crypt32.CryptProtectData.argtypes = [
        blob_ptr, wintypes.LPCWSTR, blob_ptr, ctypes.c_void_p,
        ctypes.c_void_p, wintypes.DWORD, blob_ptr,
    ]
    crypt32.CryptProtectData.restype = wintypes.BOOL
    crypt32.CryptUnprotectData.argtypes = [
        blob_ptr, ctypes.POINTER(wintypes.LPWSTR), blob_ptr, ctypes.c_void_p,
        ctypes.c_void_p, wintypes.DWORD, blob_ptr,
    ]
    crypt32.CryptUnprotectData.restype = wintypes.BOOL
    kernel32.LocalFree.argtypes = [ctypes.c_void_p]
    kernel32.LocalFree.restype = ctypes.c_void_p

    buf = ctypes.create_string_buffer(data, len(data)) if data else None
    in_ptr = ctypes.cast(buf, ctypes.POINTER(ctypes.c_char)) if buf is not None else ctypes.POINTER(ctypes.c_char)()
    blob_in = DATA_BLOB(len(data), in_ptr)
    blob_out = DATA_BLOB()
    fn = crypt32.CryptProtectData if protect else crypt32.CryptUnprotectData
    args = [ctypes.byref(blob_in), None, None, None, None,
            (0x01 if protect else 0), ctypes.byref(blob_out)]
    if not fn(*args):
        raise DpapiUnavailable('DPAPI 调用失败（错误码 %d）' % ctypes.get_last_error())
    try:
        return ctypes.string_at(blob_out.pbData, blob_out.cbData)
    finally:
        if blob_out.pbData:
            kernel32.LocalFree(ctypes.cast(blob_out.pbData, ctypes.c_void_p))


def _atomic_replace(src: str, dst: str, retries: int = 6):
    """Windows 下抗短暂共享读/杀软占用的原子替换。"""
    for attempt in range(retries):
        try:
            os.replace(src, dst)
            return
        except PermissionError:
            if attempt >= retries - 1:
                raise
            time.sleep(0.02 * (attempt + 1))


def save_encrypted_config(cfg: dict, data_dir: str, config_file: str, dpapi_fn=None) -> str:
    """先加密并写临时文件，再原子替换；失败时旧配置和运行态都保持不变。"""
    payload = json.dumps(cfg, ensure_ascii=False).encode('utf-8')
    enc = (dpapi_fn or _dpapi)(True, payload)
    os.makedirs(data_dir, exist_ok=True)
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(dir=data_dir, delete=False) as f:
            temp_path = f.name
            f.write(b'DPAPI1' + enc)
            f.flush()
            os.fsync(f.fileno())
        _atomic_replace(temp_path, config_file)
    finally:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except OSError:
                pass
    return 'dpapi'


def load_encrypted_config(config_file: str, dpapi_fn=None):
    if not os.path.exists(config_file):
        return None
    try:
        with open(config_file, 'rb') as f:
            raw = f.read()
        if not raw.startswith(b'DPAPI1'):
            return None
        return json.loads((dpapi_fn or _dpapi)(False, raw[6:]).decode('utf-8'))
    except Exception:                                         # noqa: BLE001
        return None


def delete_encrypted_config(config_file: str):
    try:
        os.remove(config_file)
    except FileNotFoundError:
        pass


class AiConfig:
    _default_load_fn = None
    _default_capabilities_fn = None

    def __init__(self, load_fn=None, capabilities_fn=None):
        self._load_fn = load_fn
        self._capabilities_fn = capabilities_fn
        self.mode = 'local'          # 'local' = 本地课程；'ai' = AI 课程
        self.base_url = ''
        self.api_key = ''
        self.model = ''
        self.timeout_ms = 180000
        self.max_tokens = 8000
        self.temperature = 0.3
        self.batch_size = 1
        self.remember = False
        self.allow_unverified_vision = False
        self.fast_model = ''
        self.fast_fallback_models = []
        self.fallback_models = []
        self.backup_base_url = ''
        self.backup_api_key = ''
        self.backup_model = ''
        self.backup_fast_model = ''
        self.key_store = 'memory'
        self.lock = threading.Lock()

    def load_saved(self):
        fn = self._load_fn if callable(self._load_fn) else type(self)._default_load_fn
        cfg = fn() if callable(fn) else None
        if not isinstance(cfg, dict) or not cfg:
            return False
        mode = cfg.get('mode', 'ai')
        self.mode = mode if mode in ('local', 'ai') else 'local'
        self.base_url = cfg.get('base_url', '') if isinstance(cfg.get('base_url'), str) else ''
        self.api_key = cfg.get('api_key', '') if isinstance(cfg.get('api_key'), str) else ''
        self.model = cfg.get('model', '') if isinstance(cfg.get('model'), str) else ''
        try:
            self.timeout_ms = max(5000, min(300000, int(cfg.get('timeout_ms', 180000))))
        except (TypeError, ValueError):
            self.timeout_ms = 180000
        try:
            self.max_tokens = max(256, min(32000, int(cfg.get('max_tokens', 8000))))
        except (TypeError, ValueError):
            self.max_tokens = 8000
        try:
            t_val = float(cfg.get('temperature', 0.3))
            self.temperature = t_val if math.isfinite(t_val) and 0 <= t_val <= 2 else 0.3
        except (TypeError, ValueError):
            self.temperature = 0.3
        try:
            self.batch_size = max(1, min(3, int(cfg.get('batch_size', 1))))
        except (TypeError, ValueError):
            self.batch_size = 1
        self.remember = True
        self.allow_unverified_vision = cfg.get('allow_unverified_vision') is True
        self.fast_model = cfg.get('fast_model', '').strip() if isinstance(cfg.get('fast_model'), str) else ''
        try:
            self.fast_fallback_models = _normalize_model_list(cfg.get('fast_fallback_models') or [], 'fast_fallback_models')
        except ValueError:
            self.fast_fallback_models = []
        try:
            self.fallback_models = _normalize_model_list(cfg.get('fallback_models') or [], 'fallback_models')
        except ValueError:
            self.fallback_models = []
        self.backup_base_url = cfg.get('backup_base_url', '').strip() if isinstance(cfg.get('backup_base_url'), str) else ''
        self.backup_api_key = (cfg.get('backup_api_key', '').strip() if isinstance(cfg.get('backup_api_key'), str) else '') if self.backup_base_url else ''
        self.backup_model = cfg.get('backup_model', '').strip() if isinstance(cfg.get('backup_model'), str) else ''
        self.backup_fast_model = cfg.get('backup_fast_model', '').strip() if isinstance(cfg.get('backup_fast_model'), str) else ''
        self.key_store = 'dpapi'
        return True

    def snapshot(self):
        """对外可见的状态：绝不包含完整密钥"""
        host = ''
        try:
            host = urllib.parse.urlparse(self.base_url).netloc
        except Exception:                                     # noqa: BLE001
            host = ''
        cap_fn = self._capabilities_fn if callable(self._capabilities_fn) else type(self)._default_capabilities_fn
        caps = cap_fn({
            'base_url': self.base_url,
            'model': self.model,
            'allow_unverified_vision': self.allow_unverified_vision,
        }) if callable(cap_fn) else {}
        backup_host = ''
        try:
            backup_host = urllib.parse.urlparse(self.backup_base_url).netloc if self.backup_base_url else ''
        except Exception:                                     # noqa: BLE001
            backup_host = ''
        return {
            'service': True,
            'service_version': SERVICE_VERSION,
            'mode': self.mode,
            'configured': bool(self.base_url and self.model and self.api_key),
            'has_key': bool(self.api_key),
            'key_length': len(self.api_key),
            'base_url': self.base_url,
            'provider_host': host,
            'model': self.model,
            'fast_model': self.fast_model,
            'fast_fallback_models': list(self.fast_fallback_models),
            'fallback_models': list(self.fallback_models),
            'backup_base_url': self.backup_base_url,
            'backup_provider_host': backup_host,
            'backup_has_key': bool(self.backup_api_key),
            'backup_key_length': len(self.backup_api_key),
            'backup_model': self.backup_model,
            'backup_fast_model': self.backup_fast_model,
            'timeout_ms': self.timeout_ms,
            'max_tokens': self.max_tokens,
            'temperature': self.temperature,
            'batch_size': self.batch_size,
            'remember': self.remember,
            'allow_unverified_vision': bool(self.allow_unverified_vision),
            'key_store': self.key_store,
            'prompt_version': PROMPT_VERSION,
            'schema_version': SCHEMA_VERSION,
            'capabilities': caps,
        }

    def runtime(self):
        """内部不可变请求快照；调用者持锁，绝不直接返回给浏览器。"""
        out = {name: getattr(self, name) for name in (
            'mode', 'base_url', 'api_key', 'model', 'timeout_ms', 'max_tokens',
            'temperature', 'batch_size', 'remember', 'allow_unverified_vision',
            'fast_model', 'backup_base_url', 'backup_api_key', 'backup_model', 'backup_fast_model')}
        out['fast_fallback_models'] = list(self.fast_fallback_models)
        out['fallback_models'] = list(self.fallback_models)
        return out


def number(value, name, low, high, integer=False):
    if isinstance(value, bool):
        raise ValueError(name + ' 必须是数字。')
    try:
        v = float(value)
    except (TypeError, ValueError, OverflowError):
        raise ValueError(name + ' 必须是数字。')
    if not math.isfinite(v) or not low <= v <= high or (integer and v != int(v)):
        raise ValueError('%s 必须在 %s–%s 范围内%s。' % (name, low, high, '且为整数' if integer else ''))
    return int(v) if integer else v


def provider_origin(base):
    try:
        p = urllib.parse.urlsplit(base)
        port = p.port
    except ValueError:
        raise ValueError('接口地址或端口无效。')
    if port is not None and not (1 <= port <= 65535):
        raise ValueError('接口地址或端口无效。')
    scheme = p.scheme.lower()
    default_port = 443 if scheme == 'https' else 80
    return (scheme, (p.hostname or '').lower(), port if port is not None else default_port)


def _validate_base_url(base, label='接口地址'):
    if not base:
        return
    try:
        p = urllib.parse.urlsplit(base)
    except ValueError:
        raise ValueError(label + '无效。')
    if p.scheme not in ('http', 'https') or not p.hostname or p.username or p.password or p.query or p.fragment:
        raise ValueError(label + '须为 http/https 基础地址，不可含账号、密码、查询参数或片段。')
    provider_origin(base)  # 同时验证端口。


def _normalize_model_name(raw, label):
    if not isinstance(raw, str):
        raise ValueError(label + ' 必须是文字。')
    s = raw.strip()
    if len(s) > 120 or any(ord(ch) < 32 or ord(ch) == 127 for ch in s):
        raise ValueError(label + ' 包含非法字符或过长。')
    return s


def _normalize_model_list(raw, label, limit=4):
    if raw is None or raw == '':
        return []
    if isinstance(raw, str):
        parts = [x.strip() for x in raw.replace('\n', ',').replace('，', ',').split(',')]
    elif isinstance(raw, list):
        parts = []
        for item in raw:
            if not isinstance(item, str):
                raise ValueError(label + ' 必须是模型名数组。')
            parts.append(item.strip())
    else:
        raise ValueError(label + ' 必须是模型名数组或逗号分隔文本。')
    out = []
    seen = set()
    for p in parts:
        if not p:
            continue
        clean = _normalize_model_name(p, label)
        if clean not in seen:
            seen.add(clean)
            out.append(clean)
        if len(out) >= limit:
            break
    return out


def request_config(body, current, require_model=True):
    """先完整校验再提交。测试/模型列表也复用该逻辑，但不修改运行态。"""
    if not isinstance(body, dict):
        raise ValueError('配置必须是 JSON 对象。')
    candidate = dict(current)
    candidate['fast_fallback_models'] = list(current.get('fast_fallback_models') or [])
    candidate['fallback_models'] = list(current.get('fallback_models') or [])
    for k in ('fast_model', 'backup_base_url', 'backup_api_key', 'backup_model', 'backup_fast_model'):
        candidate.setdefault(k, '')
    for name in ('mode', 'base_url', 'model'):
        if name in body:
            if not isinstance(body[name], str):
                raise ValueError(name + ' 必须是文字。')
            candidate[name] = body[name].strip()
    if candidate['mode'] not in ('local', 'ai'):
        raise ValueError('生成模式必须是 local 或 ai。')
    base = candidate['base_url']
    _validate_base_url(base, '接口地址')
    supplied_key = body.get('api_key', '')
    if not isinstance(supplied_key, str):
        raise ValueError('API Key 必须是文字。')
    clean_key = supplied_key.strip()
    if clean_key:
        if any(ord(ch) < 32 or ord(ch) == 127 for ch in clean_key):
            raise ValueError('API Key 不可包含换行或控制字符。')
        candidate['api_key'] = clean_key
    elif candidate['api_key'] and provider_origin(base) != provider_origin(current['base_url']):
        raise ValueError('接口主机已改变，请重新填写该接口的 API Key；不会向新主机发送原密钥。')
    for name in ('fast_model', 'backup_model', 'backup_fast_model'):
        if name in body:
            candidate[name] = _normalize_model_name(body[name], name)
    for name in ('fast_fallback_models', 'fallback_models'):
        if name in body:
            candidate[name] = _normalize_model_list(body[name], name)
    if 'backup_base_url' in body:
        if not isinstance(body['backup_base_url'], str):
            raise ValueError('backup_base_url 必须是文字。')
        candidate['backup_base_url'] = body['backup_base_url'].strip()
    backup_base = candidate['backup_base_url']
    _validate_base_url(backup_base, '备用接口地址')
    clear_backup = body.get('clear_backup_key') is True
    supplied_backup_key = body.get('backup_api_key', '')
    if not isinstance(supplied_backup_key, str):
        raise ValueError('备用 API Key 必须是文字。')
    clean_backup_key = supplied_backup_key.strip()
    if clear_backup or not backup_base:
        if clean_backup_key and not backup_base:
            raise ValueError('填写备用 API Key 时必须同时填写备用接口地址。')
        candidate['backup_api_key'] = ''
    elif clean_backup_key:
        if any(ord(ch) < 32 or ord(ch) == 127 for ch in clean_backup_key):
            raise ValueError('备用 API Key 不可包含换行或控制字符。')
        candidate['backup_api_key'] = clean_backup_key
    elif candidate['backup_api_key'] and provider_origin(backup_base) != provider_origin(current.get('backup_base_url', '')):
        raise ValueError('备用接口主机已改变，请重新填写备用 API Key；不会向新主机发送原备用密钥。')
    for name, low, high, integer in (
        ('timeout_ms', 5000, 300000, True), ('max_tokens', 256, 32000, True),
        ('temperature', 0, 2, False), ('batch_size', 1, 3, True)):
        if name in body:
            candidate[name] = number(body[name], name, low, high, integer)
    candidate.setdefault('allow_unverified_vision', False)
    if 'remember' in body:
        if not isinstance(body['remember'], bool):
            raise ValueError('remember 必须是布尔值。')
        candidate['remember'] = body['remember']
    if 'allow_unverified_vision' in body:
        if not isinstance(body['allow_unverified_vision'], bool):
            raise ValueError('allow_unverified_vision 必须是布尔值。')
        candidate['allow_unverified_vision'] = body['allow_unverified_vision']
    if require_model and candidate['mode'] == 'ai' and (not base or not candidate['model']):
        raise ValueError('AI 模式需要接口地址与模型名。')
    return candidate
