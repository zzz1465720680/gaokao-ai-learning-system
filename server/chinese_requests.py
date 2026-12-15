"""Local training-request journal. No keys or original prompts are persisted.
Results may contain private learner text. Cache is outside the static web root;
clearing expires content but retains metadata tombstones to prevent replay.
"""
from contextlib import contextmanager
import hashlib
import json
import os
import re
import sqlite3
import threading
import time


def cache_path():
    base = os.environ.get('LOCALAPPDATA') if os.name == 'nt' else os.path.join(os.path.expanduser('~'), '.local', 'share')
    return os.path.join(base or os.path.expanduser('~'), 'gaokao-ai-learning-system', 'chinese-requests.sqlite3')


def error(kind, message, request_id=None):
    result = {'ok': False, 'error': {'kind': kind, 'message': message}}
    if request_id:
        result['request_id'] = request_id
    return result


class RequestJournal:
    def __init__(self, path, ttl=7 * 86400):
        self.path, self.ttl = path, ttl
        self.condition = threading.Condition(threading.RLock())
        self.active = set()
        parent = os.path.dirname(path)
        os.makedirs(parent, mode=0o700, exist_ok=True)
        if not os.path.exists(path):
            try:
                fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
                os.close(fd)
            except FileExistsError:
                pass
        self._lock_fd = os.open(path + '.lock', os.O_CREAT | os.O_RDWR, 0o600)
        try:
            if os.name == 'nt':
                import msvcrt
                if os.fstat(self._lock_fd).st_size == 0:
                    os.write(self._lock_fd, b'0')
                os.lseek(self._lock_fd, 0, os.SEEK_SET)
                msvcrt.locking(self._lock_fd, msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(self._lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except Exception:
            os.close(self._lock_fd)
            self._lock_fd = None
            raise RuntimeError('Training journal already owned by another service instance')
        try:
            with self.db() as db:
                db.execute('CREATE TABLE IF NOT EXISTS requests (request_id TEXT PRIMARY KEY, session_id TEXT NOT NULL, fingerprint TEXT NOT NULL, status TEXT NOT NULL, response TEXT, created REAL NOT NULL, updated REAL NOT NULL, UNIQUE(session_id,fingerprint))')
                # Previous process may have sent a request. Never automatically resend it.
                db.execute("UPDATE requests SET status='unknown', updated=? WHERE status='running'", (time.time(),))
        except Exception:
            self.close()
            raise

    def close(self):
        with self.condition:
            if self.active:
                raise RuntimeError('Cannot close a journal with active requests')
            if self._lock_fd is not None:
                os.close(self._lock_fd)
                self._lock_fd = None

    @contextmanager
    def db(self):
        if self._lock_fd is None:
            raise RuntimeError('Journal is closed')
        db = sqlite3.connect(self.path, timeout=10)
        try:
            db.row_factory = sqlite3.Row
            db.execute('PRAGMA synchronous=FULL')
            db.execute('PRAGMA secure_delete=ON')
            yield db
            db.commit()
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def _result(self, row):
        if row['status'] == 'done' and row['response']:
            result = json.loads(row['response'])
            result['request_id'] = row['request_id']
            result['cached'] = True
            return result
        messages = {'running': '同一请求正在处理，请使用相同请求编号查询或重试，不要创建新请求。',
                    'unknown': '此请求的上游结果未知，可能已产生费用；为避免重复，系统不会自动重发。',
                    'cleared': '此请求结果已清除，去重记录保留，系统不会自动重发。',
                    'expired': '此请求结果缓存已过期，去重记录保留，系统不会自动重发。'}
        return error('request_' + row['status'], messages.get(row['status'], '请求状态不可用。'), row['request_id'])

    def _expire(self, db):
        db.execute("UPDATE requests SET response=NULL,status='expired' WHERE status='done' AND updated<?", (time.time()-self.ttl,))

    def status(self, session_id, request_id):
        with self.condition, self.db() as db:
            self._expire(db)
            row = db.execute('SELECT * FROM requests WHERE request_id=? AND session_id=?', (request_id, session_id)).fetchone()
            return self._result(row) if row else error('request_missing', '请求编号不存在；不会自动生成新请求。')

    def clear(self, session_id):
        with self.condition, self.db() as db:
            if db.execute("SELECT 1 FROM requests WHERE session_id=? AND status='running'", (session_id,)).fetchone():
                return error('request_running', '仍有请求运行，请等待结果后再清除缓存。')
            db.execute("UPDATE requests SET response=NULL,status='cleared',updated=? WHERE session_id=?", (time.time(), session_id))
            return {'ok': True, 'data': {'cleared': True, 'note': '返回文本缓存已清除；去重元数据保留，防止旧请求再次计费。'}}

    def run(self, session_id, request_id, fingerprint, invoke, wait_seconds=310):
        owner = False
        with self.condition:
            with self.db() as db:
                self._expire(db)
                db.execute('BEGIN IMMEDIATE') if not db.in_transaction else None
                row = db.execute('SELECT * FROM requests WHERE request_id=?', (request_id,)).fetchone()
                if row and (row['session_id'] != session_id or row['fingerprint'] != fingerprint):
                    return error('request_conflict', '请求编号已绑定其他内容，未发送上游请求。')
                if not row:
                    row = db.execute('SELECT * FROM requests WHERE session_id=? AND fingerprint=?', (session_id, fingerprint)).fetchone()
                if not row:
                    now = time.time()
                    db.execute('INSERT INTO requests VALUES (?,?,?,?,?,?,?)', (request_id, session_id, fingerprint, 'running', None, now, now))
                    owner = True
                else:
                    request_id = row['request_id']
            if owner:
                self.active.add(request_id)
            if not owner:
                deadline = time.monotonic() + wait_seconds
                while request_id in self.active and time.monotonic() < deadline:
                    self.condition.wait(max(0.01, deadline-time.monotonic()))
                return self.status(session_id, request_id)
        try:
            result = invoke()
            if not isinstance(result, dict) or 'ok' not in result:
                raise ValueError('Provider callback returned invalid result')
            # This includes provider errors: a known failed result must not cause an automatic resend.
            encoded = json.dumps(result, ensure_ascii=False, allow_nan=False)
            with self.condition, self.db() as db:
                changed = db.execute("UPDATE requests SET status='done',response=?,updated=? WHERE request_id=? AND status='running'", (encoded, time.time(), request_id)).rowcount
            if not changed:
                return self.status(session_id, request_id)
            result = dict(result, request_id=request_id, cached=False)
            return result
        except Exception:
            try:
                with self.condition, self.db() as db:
                    db.execute("UPDATE requests SET status='unknown',updated=? WHERE request_id=? AND status='running'", (time.time(), request_id))
            except Exception:
                pass
            return error('request_unknown', '请求可能已发送，但结果无法可靠保存。请勿重复提交；先检查调用记录。', request_id)
        finally:
            with self.condition:
                self.active.discard(request_id)
                self.condition.notify_all()


_ID = re.compile(r'^[A-Za-z0-9_-]{1,120}$')
_JOURNAL = None
_JOURNAL_LOCK = threading.Lock()


def dispatch(path, body, config, call, number, validate_messages, thinking=None):
    """Called only after the existing Handler's origin/JSON gate. Never logs data."""
    global _JOURNAL
    sid, rid = body.get('session_id'), body.get('request_id')
    if not isinstance(sid, str) or not _ID.fullmatch(sid):
        return error('bad_request', '缺少合法练习编号。')
    if path != '/api/ai/chinese/clear' and (not isinstance(rid, str) or not _ID.fullmatch(rid)):
        return error('bad_request', '缺少合法请求编号。')
    try:
        with _JOURNAL_LOCK:
            if _JOURNAL is None:
                _JOURNAL = RequestJournal(cache_path())
        if path == '/api/ai/chinese/status':
            return _JOURNAL.status(sid, rid)
        if path == '/api/ai/chinese/clear':
            return _JOURNAL.clear(sid)
        if path != '/api/ai/chinese/generate':
            return error('bad_request', '未知训练接口。')
        if len(json.dumps(body, ensure_ascii=False, separators=(',', ':'))) > 60000:
            return error('context_budget', '完整训练请求超过60000字符预算，未发送。')
        messages = body.get('messages')
        if not isinstance(messages, list) or not messages or any(not isinstance(m, dict) or m.get('role') not in ('system','user','assistant') or not isinstance(m.get('content'), str) for m in messages):
            return error('bad_request', '训练第一版仅支持合法文字消息。')
        validate_messages(messages, config)
        mt = number(body.get('max_tokens', 3000), 'max_tokens', 1, 32000, True)
        tp = number(body.get('temperature', 0.3), 'temperature', 0, 2)
        tmo = number(body.get('timeout_ms', 180000), 'timeout_ms', 5000, 300000, True)
        if not config.get('api_key') or not config.get('base_url') or not config.get('model'):
            return error('config', 'AI配置未就绪，未记录或发送上游请求。')
        intent = body.get('operation', '')
        if not isinstance(intent, str) or len(intent) > 160:
            return error('bad_request', '请求意图格式无效。')
        canonical = {'messages': messages, 'max_tokens': mt, 'temperature': tp, 'timeout_ms': tmo,
                     'model': config['model'], 'base_url': config['base_url'], 'operation': intent}
        if thinking is not None:
            canonical['thinking'] = thinking
        fingerprint = hashlib.sha256(json.dumps(canonical, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode('utf-8')).hexdigest()
        def invoke():
            options = {'thinking': thinking} if thinking is not None else {}
            ok, data = call(messages, max_tokens=mt, temperature=tp, timeout_ms=tmo, config=config, retry_compatibility=False, **options)
            if ok and data.get('finish_reason') == 'length':
                data['truncated'] = True
            return {'ok': True, 'data': data} if ok else {'ok': False, 'error': data}
        return _JOURNAL.run(sid, rid, fingerprint, invoke, wait_seconds=tmo/1000+5)
    except (ValueError, TypeError):
        return error('bad_request', '训练请求结构或参数无效，未自动重试。')
    except Exception:
        return error('journal_unavailable', '本地训练请求日志不可用；为避免重复计费，未自动重试。')
