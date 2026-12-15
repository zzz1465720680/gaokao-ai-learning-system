#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
server/ai_proxy.py — Chat Completions 上游协议代理、图片能力校验、脱敏、用量统计与请求去重
"""

import base64
import collections
import json
import math
import re
import socket
import ssl
import threading
import time
import urllib.error
import urllib.parse
import urllib.request


def _set_resp_socket_timeout(resp, remaining):
    """动态收紧底层 socket 读超时，防止慢速滴流突破整次请求截止时间。"""
    t = max(0.05, float(remaining))
    for attr_chain in (('fp', 'raw', '_sock'), ('fp', '_sock'), ('_sock',)):
        obj = resp
        for name in attr_chain:
            obj = getattr(obj, name, None)
            if obj is None:
                break
        if obj is not None and hasattr(obj, 'settimeout'):
            try:
                obj.settimeout(t)
                return
            except Exception:                                     # noqa: BLE001
                pass


def read_response_with_deadline(resp, deadline, max_bytes=16 * 1024 * 1024):
    """按统一 monotonic 截止时间分块读取完整响应体，优先用 read1 单次底层读，防止慢速滴流绕过总时限。"""
    chunks = []
    total = 0
    read_chunk = getattr(resp, 'read1', None) or resp.read
    while True:
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError('response read deadline exceeded')
        _set_resp_socket_timeout(resp, remaining)
        try:
            part = read_chunk(16384)
        except TypeError:
            # 兼容单测中仅实现无参 read() 的模拟响应对象
            part = resp.read()
            if time.monotonic() > deadline:
                raise TimeoutError('response read deadline exceeded')
            return part[:max_bytes] if (max_bytes and part and len(part) > max_bytes) else (part or b'')
        if not part:
            break
        chunks.append(part)
        total += len(part)
        if time.monotonic() > deadline:
            raise TimeoutError('response read deadline exceeded')
        if max_bytes and total > max_bytes:
            break
    return b''.join(chunks)


def _readline_with_deadline(resp, deadline):
    remaining = deadline - time.monotonic()
    if remaining <= 0:
        raise TimeoutError('stream readline deadline exceeded')
    _set_resp_socket_timeout(resp, remaining)
    line = resp.readline()
    if time.monotonic() > deadline:
        raise TimeoutError('stream readline deadline exceeded')
    return line


def normalize_chat_url(base: str) -> str:
    """把用户填写的基础地址规范化为 chat/completions 完整地址。"""
    b = (base or '').strip()
    if not b:
        return ''
    p = urllib.parse.urlsplit(b)
    path = p.path.rstrip('/')
    if path.endswith('/chat/completions'):
        full_path = path
    elif path.endswith('/v1'):
        full_path = path + '/chat/completions'
    elif path == '':
        full_path = '/v1/chat/completions'
    else:
        full_path = path + '/chat/completions'
    return urllib.parse.urlunsplit((p.scheme, p.netloc, full_path, '', ''))


class NoCrossHostRedirect(urllib.request.HTTPRedirectHandler):
    """拒绝跨主机、跨协议或降级重定向，防止密钥被转发到未配置的主机。"""

    def __init__(self, allowed_host):
        self.allowed_host = (allowed_host or '').lower()

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        try:
            old_p = urllib.parse.urlsplit(req.full_url)
            new_p = urllib.parse.urlsplit(newurl)
        except ValueError:
            raise urllib.error.HTTPError(newurl, code, '拒绝非法重定向地址', headers, fp)
        new_scheme = new_p.scheme.lower()
        new_host = new_p.netloc.lower()
        if (
            new_scheme not in ('http', 'https')
            or new_p.username is not None
            or new_p.password is not None
            or new_host != self.allowed_host
            or (old_p.scheme.lower() == 'https' and new_scheme != 'https')
        ):
            raise urllib.error.HTTPError(newurl, code, '拒绝跨主机重定向（%s → %s）' % (self.allowed_host, new_host),
                                         headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_SSL_CONTEXT_LOCK = threading.Lock()
_SSL_CONTEXT = None


def _get_ssl_context():
    global _SSL_CONTEXT
    ctx = _SSL_CONTEXT
    if ctx is None:
        with _SSL_CONTEXT_LOCK:
            if _SSL_CONTEXT is None:
                _SSL_CONTEXT = ssl.create_default_context()
            ctx = _SSL_CONTEXT
    return ctx


def scrub(text, key):
    """脱敏：把密钥（支持单密钥或密钥列表）与 Bearer 头替换掉，绝不回传明文密钥。"""
    if not text:
        return text
    s = text
    if isinstance(key, (list, tuple, set)):
        for item in key:
            if isinstance(item, str) and item:
                s = s.replace(item, '***')
    elif isinstance(key, str) and key:
        s = s.replace(key, '***')
    s = re.sub(r'(?i)(authorization\s*[:=]\s*)(bearer\s+)?[A-Za-z0-9\-_\.]{8,}', r'\1***', s)
    s = re.sub(r'(?i)(api[_-]?key"\s*:\s*")[^"]+', r'\1***', s)
    return s


def classify_http_error(code, body, model, key, base=None):
    """把上游错误归类，便于前端给出明确提示（§6 区分错误类型）"""
    b = scrub(body or '', key)[:400]
    if code in (401, 403):
        return 'auth', '鉴权失败（HTTP %d）：密钥无效或无权限。' % code, b
    if code == 404:
        return 'protocol', ('接口路径不存在（HTTP 404）。当前请求 %s，'
                            '请核对「接口地址」是否包含正确的前缀（常见为 https://主机/v1）。'
                            % normalize_chat_url(base or '')), b
    if code == 429:
        return 'rate_limit', '触发限流（HTTP 429）：请稍后重试或降低请求频率。', b
    if code in (400, 422):
        return 'model', ('请求被拒（HTTP %d）：常见原因是模型名「%s」不存在，'
                         '或该模型不支持某个参数（如 temperature / max_tokens / response_format）。'
                         % (code, model)), b
    if code >= 500:
        return 'provider', '上游服务错误（HTTP %d）。' % code, b
    return 'provider', '上游返回 HTTP %d。' % code, b


def compatibility_adjustment(body, code, raw):
    """仅参数被明确拒绝时重试。鉴权/限流/超时/服务错误绝不自动重发。"""
    if code not in (400, 422):
        return ''
    text = raw.lower()
    rejected = any(word in text for word in (
        'unsupported', 'not supported', 'not support', 'unknown parameter',
        'unrecognized', 'only the default', 'not allowed', 'not permitted'))
    if not rejected:
        return ''
    if 'max_tokens' in body and 'max_tokens' in text:
        body['max_completion_tokens'] = body.pop('max_tokens')
        return '接口不支持 max_tokens，已改用 max_completion_tokens。'
    if 'temperature' in body and 'temperature' in text:
        del body['temperature']
        return '接口不支持所设 temperature，本次使用模型默认温度。'
    if 'response_format' in body and 'response_format' in text:
        del body['response_format']
        return '接口不支持 response_format，已移除该参数重试。'
    if 'reasoning_effort' in body and 'reasoning_effort' in text:
        del body['reasoning_effort']
        return '接口不支持 reasoning_effort，已移除该参数重试。'
    if 'thinking' in body and 'thinking' in text:
        del body['thinking']
        return '接口不支持 thinking，已移除该参数重试。'
    return ''


MAX_IMAGE_BYTES = 2 * 1024 * 1024
MAX_MULTI_IMAGES = 4
IMAGE_MIMES = ('image/png', 'image/jpeg', 'image/webp')


def image_capabilities(config):
    cfg = config if isinstance(config, dict) else {}
    verified = False
    verified_multi = False
    opt_in_ready = False
    try:
        raw_base = cfg.get('base_url') if isinstance(cfg.get('base_url'), str) else ''
        raw_model = cfg.get('model') if isinstance(cfg.get('model'), str) else ''
        p = urllib.parse.urlsplit(raw_base)
        port = p.port
        scheme = p.scheme.lower()
        hostname = (p.hostname or '').lower()
        default_port = 443 if scheme == 'https' else (80 if scheme == 'http' else None)
        origin = (scheme, hostname, default_port if port is None else port)
        safe_url = (p.username is None and p.password is None
                    and not (p.query or p.fragment)
                    and (port is None or 1 <= port <= 65535))
        norm_path = p.path.rstrip('/')
        official = (origin == ('https', 'api.deepseek.com', 443)
                    and norm_path in ('', '/v1', '/chat/completions', '/v1/chat/completions'))
        # 注：公开版已因隐私考虑剥离私有中转站及个人本地网关白名单，仅保留官方接口与用户显式开启的自定义多模态选项。
        verified_deepseek = (safe_url and official
                             and raw_model == 'deepseek-flash')
        verified_multi = False
        verified = verified_deepseek or verified_multi
        valid_custom = (
            safe_url
            and scheme in ('http', 'https')
            and bool(hostname)
            and bool(raw_model.strip())
        )
        opt_in_ready = (not verified) and (cfg.get('allow_unverified_vision') is True) and valid_custom
    except ValueError:
        verified = False
        verified_multi = False
        opt_in_ready = False

    if verified:
        image_input = True
        image_source = 'verified'
        image_reason = ''
    elif opt_in_ready:
        image_input = True
        image_source = 'user_opt_in'
        image_reason = ''
    else:
        image_input = False
        image_source = 'disabled'
        image_reason = '当前服务商与模型组合尚未核验图片能力；请改用文字，不会自动切换模型。'

    return {
        'image_input': image_input,
        'image_source': image_source,
        'max_images': MAX_MULTI_IMAGES if verified_multi else 1,
        'max_image_bytes': MAX_IMAGE_BYTES,
        'image_mimes': list(IMAGE_MIMES),
        'image_reason': image_reason,
    }


def validate_message_content(messages, config):
    """Fail closed before constructing any upstream request; no remote image fetches."""
    caps = None
    image_count = 0
    image_user_msgs = 0
    for message in messages:
        content = message.get('content')
        if isinstance(content, str):
            continue
        if not isinstance(content, list) or not content:
            raise ValueError('消息内容必须是文字或非空内容块。')
        msg_has_image = False
        for part in content:
            if not isinstance(part, dict):
                raise ValueError('非法消息内容块。')
            if part.get('type') == 'text' and isinstance(part.get('text'), str):
                continue
            if part.get('type') != 'image_url' or message.get('role') != 'user':
                raise ValueError('仅支持用户消息中的文字和主动选择的内联图片。')
            if caps is None:
                caps = image_capabilities(config)
            if not caps['image_input']:
                raise ValueError(caps['image_reason'])
            if not msg_has_image:
                msg_has_image = True
                image_user_msgs += 1
                if image_user_msgs > 1:
                    raise ValueError('旧图片不会随追问重复发送。')
            image_count += 1
            max_imgs = caps.get('max_images', 1)
            if image_count > max_imgs:
                if max_imgs <= 1:
                    raise ValueError('每次最多发送一张图片；旧图片不会随追问重复发送。')
                raise ValueError('单次最多发送 %d 张答卷图片。' % max_imgs)
            image = part.get('image_url')
            url = image.get('url') if isinstance(image, dict) else None
            if not isinstance(url, str):
                raise ValueError('图片地址必须是内联文字。')
            match = re.fullmatch(r'data:(image/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)', url or '')
            if not match or len(match[2]) > ((MAX_IMAGE_BYTES + 2) // 3) * 4:
                raise ValueError('图片须为不超过 2 MiB 的 PNG、JPEG 或 WebP 内联图片。')
            try:
                raw = base64.b64decode(match[2], validate=True)
            except (ValueError, base64.binascii.Error):
                raise ValueError('图片编码无效。')
            mime = match[1]
            valid = ((mime == 'image/png' and raw.startswith(b'\x89PNG\r\n\x1a\n'))
                     or (mime == 'image/jpeg' and raw.startswith(b'\xff\xd8\xff'))
                     or (mime == 'image/webp' and raw.startswith(b'RIFF') and raw[8:12] == b'WEBP'))
            if not valid or len(raw) > MAX_IMAGE_BYTES:
                raise ValueError('图片内容与格式不符，或超过 2 MiB。')


REASONING_EFFORTS = ('none', 'minimal', 'low', 'medium', 'high')
TASK_TIERS = ('default', 'fast')

COOLDOWN_SECONDS = 60.0
_COOLDOWN_LOCK = threading.Lock()
_RATE_LIMIT_COOLDOWN = {}


def reset_cooldown_cache():
    with _COOLDOWN_LOCK:
        _RATE_LIMIT_COOLDOWN.clear()


def _cooldown_key(base_url, model):
    return ((base_url or '').strip().rstrip('/').lower(), (model or '').strip())


def _is_model_cooling(base_url, model, now=None):
    t = time.monotonic() if now is None else now
    key = _cooldown_key(base_url, model)
    with _COOLDOWN_LOCK:
        until = _RATE_LIMIT_COOLDOWN.get(key, 0.0)
        if until <= t:
            if key in _RATE_LIMIT_COOLDOWN:
                _RATE_LIMIT_COOLDOWN.pop(key, None)
            return False
        return True


def _mark_model_cooling(base_url, model, seconds=COOLDOWN_SECONDS):
    key = _cooldown_key(base_url, model)
    if not key[0] or not key[1]:
        return
    until = time.monotonic() + max(1.0, float(seconds))
    with _COOLDOWN_LOCK:
        _RATE_LIMIT_COOLDOWN[key] = until


def _messages_image_count(messages):
    count = 0
    for message in messages or ():
        content = message.get('content') if isinstance(message, dict) else None
        if not isinstance(content, list):
            continue
        for part in content:
            if isinstance(part, dict) and part.get('type') == 'image_url':
                count += 1
    return count


def _candidate_supports_images(cand_cfg, img_count):
    if img_count <= 0:
        return True
    caps = image_capabilities(cand_cfg)
    return bool(caps.get('image_input')) and img_count <= int(caps.get('max_images') or 1)


def _should_failover(err, task_tier):
    if not isinstance(err, dict):
        return False
    kind = err.get('kind')
    if kind in ('rate_limit', 'connection', 'timeout'):
        return True
    if kind == 'provider' and int(err.get('http') or 0) >= 500:
        return True
    if task_tier == 'fast' and kind == 'truncated':
        return True
    return False


def _reasoning_fast_floor(model_name, req_max_tokens):
    low = (model_name or '').lower()
    if ('deepseek' in low) or ('-r1' in low):
        if req_max_tokens is not None and req_max_tokens <= 1024:
            return 1536
        if req_max_tokens is not None and req_max_tokens < 2560:
            return 2560
    return 0


def _build_route_plan(config, task_tier='default', img_count=0, allow_fallback=True, req_max_tokens=None):
    """按「轻重分流 → 网关内替补 → 外部备用接口」构造有序候选列表，并把冷却中的模型移到队尾。"""
    cfg = config if isinstance(config, dict) else {}
    primary_base = (cfg.get('base_url') or '').strip()
    primary_key = (cfg.get('api_key') or '').strip()
    primary_model = (cfg.get('model') or '').strip()

    def _make_cfg(base_url, api_key, model_name, is_primary=False):
        c = dict(cfg)
        c['base_url'] = base_url
        c['api_key'] = api_key
        c['model'] = model_name
        # 安全红线：allow_unverified_vision 仅授权主模型，绝不向替补/备用候选传染
        if not is_primary:
            c['allow_unverified_vision'] = False
        return c

    if not allow_fallback:
        return [{'cfg': _make_cfg(primary_base, primary_key, primary_model, is_primary=True), 'route_tag': 'primary', 'max_tokens_floor': 0}]

    raw_plan = []
    seen = set()

    def _add(base_url, api_key, model_name, route_tag, check_fast_floor=False, is_primary=False):
        b = (base_url or '').strip()
        k = (api_key or '').strip()
        m = (model_name or '').strip()
        if not (b and k and m):
            return
        dedup_k = (b.rstrip('/').lower(), m)
        if dedup_k in seen:
            return
        cand_cfg = _make_cfg(b, k, m, is_primary=is_primary)
        if img_count > 0 and not _candidate_supports_images(cand_cfg, img_count):
            return
        seen.add(dedup_k)
        floor = _reasoning_fast_floor(m, req_max_tokens) if check_fast_floor else 0
        raw_plan.append({'cfg': cand_cfg, 'route_tag': route_tag, 'max_tokens_floor': floor})

    backup_base = (cfg.get('backup_base_url') or '').strip()
    backup_key = (cfg.get('backup_api_key') or '').strip()
    backup_model = (cfg.get('backup_model') or '').strip()
    backup_fast = (cfg.get('backup_fast_model') or '').strip()

    if task_tier == 'fast' and img_count == 0:
        fast_primary = (cfg.get('fast_model') or '').strip()
        if fast_primary:
            _add(primary_base, primary_key, fast_primary, 'fast', check_fast_floor=True)
        else:
            _add(primary_base, primary_key, primary_model, 'primary', check_fast_floor=False, is_primary=True)
        for fm in (cfg.get('fast_fallback_models') or ()):
            _add(primary_base, primary_key, fm, 'fast-fallback', check_fast_floor=True)
        if fast_primary and primary_model and primary_model != fast_primary:
            _add(primary_base, primary_key, primary_model, 'fast-fallback', check_fast_floor=False)
        if backup_base and backup_key and (backup_fast or backup_model):
            _add(backup_base, backup_key, backup_fast or backup_model, 'backup-fast', check_fast_floor=True)
    else:
        _add(primary_base, primary_key, primary_model, 'primary', is_primary=True)
        for fm in (cfg.get('fallback_models') or ()):
            _add(primary_base, primary_key, fm, 'hub-fallback', is_primary=False)
        if backup_base and backup_key and backup_model:
            _add(backup_base, backup_key, backup_model, 'backup-provider', is_primary=False)

    if not raw_plan:
        return [{'cfg': _make_cfg(primary_base, primary_key, primary_model, is_primary=True), 'route_tag': 'primary', 'max_tokens_floor': 0}]

    if len(raw_plan) <= 1:
        return raw_plan

    now = time.monotonic()
    fresh = []
    cooling = []
    for item in raw_plan:
        if _is_model_cooling(item['cfg']['base_url'], item['cfg']['model'], now=now):
            cooling.append(item)
        else:
            fresh.append(item)
    return fresh + cooling


def _hop_timeout_ms(idx, total_hops, remaining_ms):
    """多候选接力时为后续替补/备用预留超时预算，防止首跳超时吃光 100% 窗口。"""
    if idx + 1 >= total_hops or remaining_ms < 12000:
        return max(3000, int(remaining_ms))
    return max(5000, int(remaining_ms * 0.65))


def chinese_thinking(config):
    """公开版已因隐私考虑剥离私有中转站专属思考参数白名单；通用兼容接口由 fast_thinking 回退到标准 reasoning_effort。"""
    return None


USAGE_MAX_RECENT = 100
_USAGE_LOCK = threading.Lock()
_USAGE_RECENT = collections.deque(maxlen=USAGE_MAX_RECENT)
_USAGE_SUMMARY = {
    'total_calls': 0,
    'ok_calls': 0,
    'failed_calls': 0,
    'prompt_tokens': 0,
    'completion_tokens': 0,
    'total_tokens': 0,
}


def _sanitize_usage(raw_usage):
    if not isinstance(raw_usage, dict):
        return None
    def _tok(key):
        val = raw_usage.get(key)
        if isinstance(val, bool) or not isinstance(val, (int, float)) or not math.isfinite(val):
            return None
        return max(0, int(val))
    pt = _tok('prompt_tokens')
    ct = _tok('completion_tokens')
    tt = _tok('total_tokens')
    if pt is None and ct is None and tt is None:
        return None
    p_val = pt or 0
    c_val = ct or 0
    t_val = tt if tt is not None else (p_val + c_val)
    return {
        'prompt_tokens': p_val,
        'completion_tokens': c_val,
        'total_tokens': t_val,
    }


def _record_usage(ok, result, config, elapsed_ms_fallback):
    res = result if isinstance(result, dict) else {}
    cfg = config if isinstance(config, dict) else {}
    usage = _sanitize_usage(res.get('usage'))
    elapsed_ms = res.get('elapsed_ms')
    if isinstance(elapsed_ms, bool) or not isinstance(elapsed_ms, (int, float)):
        elapsed_ms = elapsed_ms_fallback
    entry = {
        'ts': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'model': str(res.get('model') or cfg.get('model') or ''),
        'route': str(res.get('route_tag') or 'primary'),
        'ok': bool(ok),
        'error_kind': '' if ok else str(res.get('kind') or 'unknown'),
        'finish_reason': str(res.get('finish_reason') or ''),
        'elapsed_ms': max(0, int(elapsed_ms)),
        'usage': usage,
    }
    with _USAGE_LOCK:
        _USAGE_RECENT.append(entry)
        _USAGE_SUMMARY['total_calls'] += 1
        if ok:
            _USAGE_SUMMARY['ok_calls'] += 1
        else:
            _USAGE_SUMMARY['failed_calls'] += 1
        if usage:
            _USAGE_SUMMARY['prompt_tokens'] += usage['prompt_tokens']
            _USAGE_SUMMARY['completion_tokens'] += usage['completion_tokens']
            _USAGE_SUMMARY['total_tokens'] += usage['total_tokens']


def get_usage_snapshot():
    with _USAGE_LOCK:
        return {
            'summary': dict(_USAGE_SUMMARY),
            'recent': list(reversed(_USAGE_RECENT)),
        }


def reset_usage_stats():
    with _USAGE_LOCK:
        _USAGE_RECENT.clear()
        for k in _USAGE_SUMMARY:
            _USAGE_SUMMARY[k] = 0


REQUEST_ID_RE = re.compile(r'^[A-Za-z0-9_-]{1,120}$')
DEDUP_TTL_SECONDS = 600
DEDUP_MAX_ENTRIES = 200
_DEDUP_LOCK = threading.Lock()
_DEDUP_TABLE = collections.OrderedDict()


def _prune_dedup_locked(now):
    expired = [
        rid for rid, ent in _DEDUP_TABLE.items()
        if ent.get('state') == 'done' and (now - ent.get('ts', 0)) >= DEDUP_TTL_SECONDS
    ]
    for rid in expired:
        _DEDUP_TABLE.pop(rid, None)


def _evict_dedup_if_full_locked():
    while len(_DEDUP_TABLE) >= DEDUP_MAX_ENTRIES:
        victim = None
        for rid, ent in _DEDUP_TABLE.items():
            if ent.get('state') == 'done':
                victim = rid
                break
        if victim is None:
            victim = next(iter(_DEDUP_TABLE))
        _DEDUP_TABLE.pop(victim, None)


def reset_dedup_cache():
    with _DEDUP_LOCK:
        _DEDUP_TABLE.clear()


def _scrub_error_dict(err, keys):
    if not isinstance(err, dict):
        return err
    out = dict(err)
    for field in ('message', 'detail', 'note', 'hint'):
        if isinstance(out.get(field), str) and out[field]:
            out[field] = scrub(out[field], keys)
    return out


def _call_chat_single(messages, max_tokens=None, temperature=None, response_format=None, timeout_ms=None, config=None, retry_compatibility=True, thinking=None, reasoning_effort=None, fast_thinking=False, omit_max_tokens=False, scrub_keys=None):
    base, key, model = config['base_url'], config['api_key'], config['model']
    keys = scrub_keys if scrub_keys else [key]
    tmo = (config['timeout_ms'] if timeout_ms is None else timeout_ms) / 1000.0
    mt = None if omit_max_tokens else (config['max_tokens'] if max_tokens is None else max_tokens)
    tp = config['temperature'] if temperature is None else temperature
    if not base or not model or not key:
        return False, {'kind': 'config', 'message': 'AI 配置不完整（需要接口地址、密钥、模型名）。'}
    url = normalize_chat_url(base)
    host = urllib.parse.urlparse(url).netloc
    body = {'model': model, 'messages': messages}
    if not omit_max_tokens:
        body['max_tokens'] = mt
    verified_thinking = chinese_thinking(config)
    if thinking is not None:
        if thinking != {'type': 'disabled'} or verified_thinking is None:
            return False, {'kind': 'bad_request', 'message': '该思考选项未在此接口和模型上验证，未发送。'}
        body['thinking'] = dict(thinking)
    if fast_thinking:
        if verified_thinking is not None:
            if 'thinking' not in body:
                body['thinking'] = dict(verified_thinking)
        else:
            body['reasoning_effort'] = reasoning_effort if reasoning_effort is not None else 'low'
    elif reasoning_effort is not None:
        body['reasoning_effort'] = reasoning_effort
    if tp is not None:
        body['temperature'] = tp
    if response_format:
        body['response_format'] = response_format
    opener = urllib.request.build_opener(
        NoCrossHostRedirect(host),
        urllib.request.HTTPSHandler(context=_get_ssl_context()),
    )
    started = time.monotonic()
    deadline = started + tmo
    notes = []
    for attempt in range(3 if retry_compatibility else 1):
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            return False, {'kind': 'timeout', 'message': '请求超时：已用完配置的请求时限。'}
        req = urllib.request.Request(url, data=json.dumps(body, ensure_ascii=False).encode('utf-8'), method='POST')
        req.add_header('Content-Type', 'application/json')
        req.add_header('Authorization', 'Bearer ' + key)
        req.add_header('Accept', 'application/json')
        try:
            with opener.open(req, timeout=remaining) as resp:
                raw = read_response_with_deadline(resp, deadline).decode('utf-8', 'replace')
            break
        except urllib.error.HTTPError as e:
            raw = ''
            try:
                err_deadline = min(deadline, time.monotonic() + 3.0)
                raw = read_response_with_deadline(e, err_deadline, max_bytes=256 * 1024).decode('utf-8', 'replace')
            except Exception:
                pass
            finally:
                try:
                    e.close()
                except Exception:
                    pass
            note = compatibility_adjustment(body, e.code, raw) if retry_compatibility and attempt < 2 else ''
            if note:
                notes.append(note)
                continue
            kind, msg, detail = classify_http_error(e.code, raw, model, keys, base)
            return False, _scrub_error_dict({'kind': kind, 'message': msg, 'detail': detail, 'http': e.code, 'model': model}, keys)
        except (socket.timeout, TimeoutError):
            return False, {'kind': 'timeout', 'message': '请求超时（%.0f 秒）。' % tmo,
                           'detail': '可提高请求超时或减少每批任务数后重试。', 'model': model}
        except urllib.error.URLError as e:
            reason = str(getattr(e, 'reason', e))
            if isinstance(getattr(e, 'reason', None), (socket.timeout, TimeoutError)) or 'timeout' in reason.lower() or 'timed out' in reason.lower():
                return False, {'kind': 'timeout', 'message': '请求超时（%.0f 秒）。' % tmo, 'model': model}
            return False, {'kind': 'connection', 'message': '无法连接接口地址：' + scrub(reason, keys), 'model': model}
        except Exception as e:
            return False, {'kind': 'connection', 'message': '请求失败：' + scrub(str(e), keys), 'model': model}
    elapsed = int((time.monotonic() - started) * 1000)
    try:
        payload = json.loads(scrub(raw, keys))
    except ValueError:
        return False, {'kind': 'invalid_json', 'message': '接口返回的不是 JSON（可能不是 Chat Completions 兼容协议）。',
                       'detail': scrub(raw, keys)[:400], 'model': model}
    choices = payload.get('choices') if isinstance(payload, dict) else None
    choice = choices[0] if isinstance(choices, list) and choices and isinstance(choices[0], dict) else {}
    message = choice.get('message') if isinstance(choice.get('message'), dict) else {}
    content = message.get('content')
    if isinstance(content, list):
        content = ''.join(part['text'] for part in content if isinstance(part, dict) and
                          part.get('type') == 'text' and isinstance(part.get('text'), str))
    finish = choice.get('finish_reason') or ''
    metadata = {
        'finish_reason': finish,
        'usage': payload.get('usage') if isinstance(payload, dict) else None,
        'model': payload.get('model') if isinstance(payload, dict) else None,
        'elapsed_ms': elapsed,
        'effective_parameters': {
            'token_field': ('max_completion_tokens' if 'max_completion_tokens' in body
                            else ('max_tokens' if 'max_tokens' in body else None)),
            'max_tokens': mt, 'temperature': body.get('temperature'), 'timeout_ms': int(tmo * 1000),
            **({'response_format': body['response_format']} if 'response_format' in body else {}),
            **({'thinking': body['thinking']} if 'thinking' in body else {}),
            **({'reasoning_effort': body['reasoning_effort']} if 'reasoning_effort' in body else {})}}
    if not isinstance(content, str) or not content.strip():
        if finish == 'length':
            kind, msg = 'truncated', '模型耗尽输出预算，未返回可读内容。本次可能已产生费用，请查看调用记录。'
        elif message.get('refusal') or finish == 'content_filter':
            kind, msg = 'provider', '模型拒绝响应或内容被过滤，未返回可读内容。'
        else:
            kind, msg = 'empty_response', '接口未返回非空的 choices[0].message.content，不能确认模型可用。'
        return False, {'kind': kind, 'message': msg, **metadata, 'model': metadata['model'] or model}
    return True, {'content': content, 'note': ' '.join(notes),
                  **metadata, 'model': metadata['model'] or model}


def _call_chat_impl(messages, max_tokens=None, temperature=None, response_format=None, timeout_ms=None, config=None, retry_compatibility=True, thinking=None, reasoning_effort=None, fast_thinking=False, omit_max_tokens=False, task_tier='default', allow_fallback=True):
    if reasoning_effort is not None and (not isinstance(reasoning_effort, str) or reasoning_effort not in REASONING_EFFORTS):
        return False, {'kind': 'bad_request', 'message': 'reasoning_effort 须为 none、minimal、low、medium 或 high。'}
    if not isinstance(fast_thinking, bool):
        return False, {'kind': 'bad_request', 'message': 'fast_thinking 必须是布尔值。'}
    if task_tier not in TASK_TIERS:
        return False, {'kind': 'bad_request', 'message': 'task_tier 须为 default 或 fast。'}
    try:
        validate_message_content(messages, config)
    except ValueError as e:
        return False, {'kind': 'bad_request', 'message': str(e)}
    if not config.get('base_url') or not config.get('model') or not config.get('api_key'):
        return False, {'kind': 'config', 'message': 'AI 配置不完整（需要接口地址、密钥、模型名）。'}

    img_count = _messages_image_count(messages)
    req_mt = None if omit_max_tokens else (config['max_tokens'] if max_tokens is None else max_tokens)
    plan = _build_route_plan(config, task_tier=task_tier, img_count=img_count, allow_fallback=allow_fallback, req_max_tokens=req_mt)
    all_keys = [k for k in (config.get('api_key'), config.get('backup_api_key')) if isinstance(k, str) and k]
    base_tmo_ms = config['timeout_ms'] if timeout_ms is None else timeout_ms
    total_tmo = base_tmo_ms / 1000.0
    deadline = time.monotonic() + total_tmo
    last_err = None
    first_model = plan[0]['cfg']['model'] if plan else config.get('model', '')

    for idx, cand in enumerate(plan):
        remaining_ms = int((deadline - time.monotonic()) * 1000)
        if idx > 0 and remaining_ms < 3000:
            break
        attempt_tmo_ms = base_tmo_ms if (idx == 0 and len(plan) == 1) else _hop_timeout_ms(idx, len(plan), remaining_ms)
        attempt_mt = max_tokens
        if not omit_max_tokens and cand.get('max_tokens_floor'):
            base_mt = config['max_tokens'] if max_tokens is None else max_tokens
            if base_mt is not None and base_mt < cand['max_tokens_floor']:
                attempt_mt = cand['max_tokens_floor']
        # 非主候选不强传仅为主模型核验的 thinking 参数，避免覆盖原 429 并阻断兜底链
        attempt_thinking = thinking
        if cand.get('route_tag') != 'primary' and attempt_thinking is not None and chinese_thinking(cand['cfg']) is None:
            attempt_thinking = None
        ok, res = _call_chat_single(
            messages,
            max_tokens=attempt_mt,
            temperature=temperature,
            response_format=response_format,
            timeout_ms=attempt_tmo_ms,
            config=cand['cfg'],
            retry_compatibility=retry_compatibility,
            thinking=attempt_thinking,
            reasoning_effort=reasoning_effort,
            fast_thinking=fast_thinking,
            omit_max_tokens=omit_max_tokens,
            scrub_keys=all_keys,
        )
        if ok:
            res['route_tag'] = cand['route_tag']
            if idx > 0:
                res['fallback_from'] = first_model
            return True, res
        last_err = _scrub_error_dict(res, all_keys)
        last_err['route_tag'] = cand['route_tag']
        if last_err.get('kind') == 'rate_limit':
            _mark_model_cooling(cand['cfg']['base_url'], cand['cfg']['model'])
        if idx + 1 >= len(plan) or not _should_failover(last_err, task_tier):
            return False, last_err
    return False, last_err or {'kind': 'provider', 'message': '未获得上游响应。'}


def _stream_chat_single(messages, max_tokens=None, temperature=None, response_format=None, timeout_ms=None, config=None, retry_compatibility=True, thinking=None, reasoning_effort=None, fast_thinking=False, omit_max_tokens=False, scrub_keys=None):
    base, key, model = config['base_url'], config['api_key'], config['model']
    keys = scrub_keys if scrub_keys else [key]
    tmo = (config['timeout_ms'] if timeout_ms is None else timeout_ms) / 1000.0
    mt = None if omit_max_tokens else (config['max_tokens'] if max_tokens is None else max_tokens)
    tp = config['temperature'] if temperature is None else temperature
    if not base or not model or not key:
        yield 'error', {'kind': 'config', 'message': 'AI 配置不完整（需要接口地址、密钥、模型名）。'}
        return
    url = normalize_chat_url(base)
    host = urllib.parse.urlparse(url).netloc
    body = {'model': model, 'messages': messages, 'stream': True}
    if not omit_max_tokens:
        body['max_tokens'] = mt
    verified_thinking = chinese_thinking(config)
    if thinking is not None:
        if thinking != {'type': 'disabled'} or verified_thinking is None:
            yield 'error', {'kind': 'bad_request', 'message': '该思考选项未在此接口和模型上验证，未发送。'}
            return
        body['thinking'] = dict(thinking)
    if fast_thinking:
        if verified_thinking is not None:
            if 'thinking' not in body:
                body['thinking'] = dict(verified_thinking)
        else:
            body['reasoning_effort'] = reasoning_effort if reasoning_effort is not None else 'low'
    elif reasoning_effort is not None:
        body['reasoning_effort'] = reasoning_effort
    if tp is not None:
        body['temperature'] = tp
    if response_format:
        body['response_format'] = response_format

    opener = urllib.request.build_opener(
        NoCrossHostRedirect(host),
        urllib.request.HTTPSHandler(context=_get_ssl_context()),
    )
    started = time.monotonic()
    deadline = started + tmo
    notes = []
    resp = None
    for attempt in range(3 if retry_compatibility else 1):
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            yield 'error', {'kind': 'timeout', 'message': '请求超时：已用完配置的请求时限。', 'model': model}
            return
        req = urllib.request.Request(url, data=json.dumps(body, ensure_ascii=False).encode('utf-8'), method='POST')
        req.add_header('Content-Type', 'application/json')
        req.add_header('Authorization', 'Bearer ' + key)
        req.add_header('Accept', 'text/event-stream, application/json')
        try:
            resp = opener.open(req, timeout=remaining)
            break
        except urllib.error.HTTPError as e:
            raw = ''
            try:
                err_deadline = min(deadline, time.monotonic() + 3.0)
                raw = read_response_with_deadline(e, err_deadline, max_bytes=256 * 1024).decode('utf-8', 'replace')
            except Exception:
                pass
            finally:
                try:
                    e.close()
                except Exception:
                    pass
            note = compatibility_adjustment(body, e.code, raw) if retry_compatibility and attempt < 2 else ''
            if note:
                notes.append(note)
                continue
            kind, msg, detail = classify_http_error(e.code, raw, model, keys, base)
            yield 'error', _scrub_error_dict({'kind': kind, 'message': msg, 'detail': detail, 'http': e.code, 'model': model}, keys)
            return
        except (socket.timeout, TimeoutError):
            yield 'error', {'kind': 'timeout', 'message': '请求超时（%.0f 秒）。' % tmo, 'model': model}
            return
        except urllib.error.URLError as e:
            reason = str(getattr(e, 'reason', e))
            if isinstance(getattr(e, 'reason', None), (socket.timeout, TimeoutError)) or 'timeout' in reason.lower() or 'timed out' in reason.lower():
                yield 'error', {'kind': 'timeout', 'message': '请求超时（%.0f 秒）。' % tmo, 'model': model}
                return
            yield 'error', {'kind': 'connection', 'message': '无法连接接口地址：' + scrub(reason, keys), 'model': model}
            return
        except Exception as e:
            yield 'error', {'kind': 'connection', 'message': '请求失败：' + scrub(str(e), keys), 'model': model}
            return

    if resp is None:
        yield 'error', {'kind': 'connection', 'message': '未获得上游流式响应。', 'model': model}
        return

    chunks = []
    finish = ''
    usage = None
    resp_model = None
    is_sse = False
    saw_done_marker = False
    try:
        ctype = (resp.headers.get('Content-Type') or '').lower() if hasattr(resp, 'headers') and resp.headers else ''
        is_sse = 'text/event-stream' in ctype
        if not is_sse:
            raw = read_response_with_deadline(resp, deadline).decode('utf-8', 'replace')
            try:
                payload = json.loads(scrub(raw, keys))
            except ValueError:
                yield 'error', {'kind': 'invalid_json', 'message': '接口返回的不是 JSON 或 SSE 流。', 'detail': scrub(raw, keys)[:400], 'model': model}
                return
            choices = payload.get('choices') if isinstance(payload, dict) else None
            choice = choices[0] if isinstance(choices, list) and choices and isinstance(choices[0], dict) else {}
            message = choice.get('message') if isinstance(choice.get('message'), dict) else {}
            content = message.get('content')
            if isinstance(content, list):
                content = ''.join(p['text'] for p in content if isinstance(p, dict) and p.get('type') == 'text' and isinstance(p.get('text'), str))
            finish = choice.get('finish_reason') or ''
            usage = payload.get('usage') if isinstance(payload, dict) else None
            resp_model = payload.get('model') if isinstance(payload, dict) else None
            if isinstance(content, str) and content:
                chunks.append(content)
                yield 'delta', content
        else:
            while True:
                line_bytes = _readline_with_deadline(resp, deadline)
                if not line_bytes:
                    break
                line = line_bytes.decode('utf-8', 'replace').strip()
                if not line or line.startswith(':'):
                    continue
                if not line.startswith('data:'):
                    continue
                data_str = line[5:].strip()
                if data_str == '[DONE]':
                    saw_done_marker = True
                    break
                try:
                    evt = json.loads(data_str)
                except ValueError:
                    continue
                if not isinstance(evt, dict):
                    continue
                if evt.get('model') and not resp_model:
                    resp_model = evt.get('model')
                if isinstance(evt.get('usage'), dict):
                    usage = evt.get('usage')
                choices = evt.get('choices')
                if not isinstance(choices, list) or not choices or not isinstance(choices[0], dict):
                    continue
                c0 = choices[0]
                if c0.get('finish_reason'):
                    finish = str(c0.get('finish_reason'))
                delta = c0.get('delta') if isinstance(c0.get('delta'), dict) else {}
                piece = delta.get('content')
                if isinstance(piece, list):
                    piece = ''.join(p['text'] for p in piece if isinstance(p, dict) and p.get('type') == 'text' and isinstance(p.get('text'), str))
                if isinstance(piece, str) and piece:
                    clean_piece = scrub(piece, keys)
                    chunks.append(clean_piece)
                    yield 'delta', clean_piece
    except (socket.timeout, TimeoutError):
        yield 'error', {'kind': 'timeout', 'message': '流式读取超时（%.0f 秒）。' % tmo, 'model': model}
        return
    except Exception as e:
        yield 'error', {'kind': 'connection', 'message': '流式读取中断：' + scrub(str(e), keys), 'model': model}
        return
    finally:
        try:
            resp.close()
        except Exception:
            pass

    elapsed = int((time.monotonic() - started) * 1000)
    full_content = ''.join(chunks)
    metadata = {
        'finish_reason': finish,
        'usage': usage,
        'model': resp_model or model,
        'elapsed_ms': elapsed,
        'note': ' '.join(notes),
        'effective_parameters': {
            'token_field': ('max_completion_tokens' if 'max_completion_tokens' in body
                            else ('max_tokens' if 'max_tokens' in body else None)),
            'max_tokens': mt, 'temperature': body.get('temperature'), 'timeout_ms': int(tmo * 1000),
            'stream': True,
            **({'response_format': body['response_format']} if 'response_format' in body else {}),
            **({'thinking': body['thinking']} if 'thinking' in body else {}),
            **({'reasoning_effort': body['reasoning_effort']} if 'reasoning_effort' in body else {}),
        },
    }
    if is_sse and not saw_done_marker and not finish:
        yield 'error', {'kind': 'connection', 'message': '流式输出中途断开，回答可能不完整。', **metadata}
        return
    if not full_content.strip():
        if finish == 'length':
            kind, msg = 'truncated', '模型耗尽输出预算，未返回可读内容。本次可能已产生费用，请查看调用记录。'
        elif finish == 'content_filter':
            kind, msg = 'provider', '模型拒绝响应或内容被过滤，未返回可读内容。'
        else:
            kind, msg = 'empty_response', '接口未返回可见回答，请重试或检查模型配置。'
        yield 'error', {'kind': kind, 'message': msg, **metadata}
        return
    yield 'done', {'content': full_content, **metadata}


def _stream_chat_impl(messages, max_tokens=None, temperature=None, response_format=None, timeout_ms=None, config=None, retry_compatibility=True, thinking=None, reasoning_effort=None, fast_thinking=False, omit_max_tokens=False, task_tier='default', allow_fallback=True):
    """流式 Chat Completions 生成器：首字前遇 429/断连自动按三层策略无缝切备用通道；首字后绝不中途拼接。"""
    if reasoning_effort is not None and (not isinstance(reasoning_effort, str) or reasoning_effort not in REASONING_EFFORTS):
        yield 'error', {'kind': 'bad_request', 'message': 'reasoning_effort 须为 none、minimal、low、medium 或 high。'}
        return
    if not isinstance(fast_thinking, bool):
        yield 'error', {'kind': 'bad_request', 'message': 'fast_thinking 必须是布尔值。'}
        return
    if task_tier not in TASK_TIERS:
        yield 'error', {'kind': 'bad_request', 'message': 'task_tier 须为 default 或 fast。'}
        return
    try:
        validate_message_content(messages, config)
    except ValueError as e:
        yield 'error', {'kind': 'bad_request', 'message': str(e)}
        return
    if not config.get('base_url') or not config.get('model') or not config.get('api_key'):
        yield 'error', {'kind': 'config', 'message': 'AI 配置不完整（需要接口地址、密钥、模型名）。'}
        return

    img_count = _messages_image_count(messages)
    req_mt = None if omit_max_tokens else (config['max_tokens'] if max_tokens is None else max_tokens)
    plan = _build_route_plan(config, task_tier=task_tier, img_count=img_count, allow_fallback=allow_fallback, req_max_tokens=req_mt)
    all_keys = [k for k in (config.get('api_key'), config.get('backup_api_key')) if isinstance(k, str) and k]
    base_tmo_ms = config['timeout_ms'] if timeout_ms is None else timeout_ms
    total_tmo = base_tmo_ms / 1000.0
    deadline = time.monotonic() + total_tmo
    first_model = plan[0]['cfg']['model'] if plan else config.get('model', '')
    last_err = None

    for idx, cand in enumerate(plan):
        remaining_ms = int((deadline - time.monotonic()) * 1000)
        if idx > 0 and remaining_ms < 3000:
            break
        attempt_tmo_ms = base_tmo_ms if (idx == 0 and len(plan) == 1) else _hop_timeout_ms(idx, len(plan), remaining_ms)
        attempt_mt = max_tokens
        if not omit_max_tokens and cand.get('max_tokens_floor'):
            base_mt = config['max_tokens'] if max_tokens is None else max_tokens
            if base_mt is not None and base_mt < cand['max_tokens_floor']:
                attempt_mt = cand['max_tokens_floor']
        attempt_thinking = thinking
        if cand.get('route_tag') != 'primary' and attempt_thinking is not None and chinese_thinking(cand['cfg']) is None:
            attempt_thinking = None
        emitted_delta = False
        attempt_err = None
        gen = _stream_chat_single(
            messages,
            max_tokens=attempt_mt,
            temperature=temperature,
            response_format=response_format,
            timeout_ms=attempt_tmo_ms,
            config=cand['cfg'],
            retry_compatibility=retry_compatibility,
            thinking=attempt_thinking,
            reasoning_effort=reasoning_effort,
            fast_thinking=fast_thinking,
            omit_max_tokens=omit_max_tokens,
            scrub_keys=all_keys,
        )
        try:
            for kind, data in gen:
                if kind == 'delta':
                    emitted_delta = True
                    yield 'delta', data
                elif kind == 'done':
                    data['route_tag'] = cand['route_tag']
                    if idx > 0:
                        data['fallback_from'] = first_model
                    yield 'done', data
                    return
                elif kind == 'error':
                    attempt_err = _scrub_error_dict(data, all_keys)
                    attempt_err['route_tag'] = cand['route_tag']
                    break
        finally:
            gen.close()
        if attempt_err is None:
            return
        last_err = attempt_err
        if attempt_err.get('kind') == 'rate_limit':
            _mark_model_cooling(cand['cfg']['base_url'], cand['cfg']['model'])
        if emitted_delta or idx + 1 >= len(plan) or not _should_failover(attempt_err, task_tier):
            yield 'error', attempt_err
            return
    if last_err is not None:
        yield 'error', last_err
