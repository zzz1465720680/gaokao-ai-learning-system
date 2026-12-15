#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
handwriting_recognizer.py — 本机离线手写识别引擎（Windows 原生 Microsoft Ink）

说明：
  - 优先复用 Windows 自带 `Microsoft.Ink.dll`（Microsoft 中文(简体)手写识别器），
    实现纯离线、零 Token 消耗、毫秒级整句中文/中英混写识别与多候选输出。
  - 所有 COM / .NET Ink 调用集中在单个专用工作线程串行执行，避免多线程跨 COM 套间异常。
  - 在非 Windows 环境或未安装 `pythonnet` / `Microsoft.Ink.dll` 时自动优雅降级为不可用，
    不影响主服务启动与其余 AI 功能。
"""

import math
import os
import queue
import threading
import time

INK_DLL_CANDIDATES = (
    r'C:\Program Files\Common Files\Microsoft Shared\ink\Microsoft.Ink.dll',
    r'C:\Program Files (x86)\Common Files\Microsoft Shared\ink\Microsoft.Ink.dll',
)

MAX_STROKES = 512
MAX_TOTAL_POINTS = 32000
MAX_ALTERNATES = 8
DEFAULT_HIMETRIC_PER_PX = 26.0
RECOGNIZE_TIMEOUT_SEC = 8.0


def _stroke_bbox(pts):
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    x0, x1 = min(xs), max(xs)
    y0, y1 = min(ys), max(ys)
    return (x0, y0, x1, y1, (x0 + x1) * 0.5, (y0 + y1) * 0.5)


def _median(vals):
    if not vals:
        return 0.0
    s = sorted(vals)
    n = len(s)
    mid = n // 2
    if n % 2 == 1:
        return float(s[mid])
    return (float(s[mid - 1]) + float(s[mid])) * 0.5


def _join_line_texts(parts):
    """按自然阅读顺序拼接多行识别文本；仅在英文/数字词界补空格，中文无缝连接。"""
    out = ''
    for raw in parts:
        seg = str(raw or '').strip()
        if not seg:
            continue
        if not out:
            out = seg
            continue
        prev_ch = out[-1]
        next_ch = seg[0]
        if prev_ch.isascii() and prev_ch.isalnum() and next_ch.isascii() and next_ch.isalnum():
            out += ' ' + seg
        else:
            out += seg
    return out


def _combine_line_candidates(line_cands_list, max_alts):
    """由每行候选词生成整段多行候选词（优先替换末行，兼顾前序行）。"""
    valid = [c for c in line_cands_list if c]
    if not valid:
        return '', []
    base = [c[0] for c in valid]
    top_text = _join_line_texts(base)
    results = []
    seen = set()
    if top_text:
        results.append(top_text)
        seen.add(top_text)
    if len(valid) == 1:
        for alt in valid[0]:
            if alt and alt not in seen:
                results.append(alt)
                seen.add(alt)
            if len(results) >= max_alts:
                break
        return top_text, results[:max_alts]
    # 从最后一行往前依次替换候选，方便用户原地纠错刚写完的句子
    for line_idx in range(len(valid) - 1, -1, -1):
        cands = valid[line_idx]
        for alt in cands[1:]:
            combo = list(base)
            combo[line_idx] = alt
            joined = _join_line_texts(combo)
            if joined and joined not in seen:
                results.append(joined)
                seen.add(joined)
            if len(results) >= max_alts:
                return top_text, results[:max_alts]
    return top_text, results[:max_alts]


def segment_stroke_lines(clean_strokes, line_height=None):
    """将多行手写笔画切分为自上而下的单行笔画组，避免 Microsoft Ink 把多行误合并成单个生僻字。

    策略：
      1. 单笔或整体高度不超过单行容差时直接返回单行，零误切；
      2. 若前端传入横线行高 line_height 且未检测到跨行巨字，按行带分桶并做跨界微调；
      3. 否则先聚合局部 X 重叠且垂直相邻的字内笔画（保护「三 / 意 / 花」等上下结构字），
         再按字符框中心 Y 与垂向留白谷底聚类成行。
    """
    if not clean_strokes or len(clean_strokes) <= 1:
        return [clean_strokes] if clean_strokes else []

    infos = []
    all_y0 = None
    all_y1 = None
    max_stroke_h = 0.0
    for idx, pts in enumerate(clean_strokes):
        x0, y0, x1, y1, xm, ym = _stroke_bbox(pts)
        sh = y1 - y0
        sw = x1 - x0
        if all_y0 is None or y0 < all_y0:
            all_y0 = y0
        if all_y1 is None or y1 > all_y1:
            all_y1 = y1
        if sh > max_stroke_h:
            max_stroke_h = sh
        infos.append({
            'idx': idx,
            'pts': pts,
            'x0': x0,
            'y0': y0,
            'x1': x1,
            'y1': y1,
            'xm': xm,
            'ym': ym,
            'w': sw,
            'h': sh,
        })

    total_h = (all_y1 - all_y0) if (all_y0 is not None and all_y1 is not None) else 0.0

    # 校验可选 line_height（来自前端横线行距）
    lh = None
    if line_height is not None and not isinstance(line_height, bool):
        try:
            lh_val = float(line_height)
            if math.isfinite(lh_val) and 24.0 <= lh_val <= 220.0:
                lh = lh_val
        except (TypeError, ValueError):
            lh = None

    # 若单笔竖跨度明显大于行高，说明用户在跨行写大字，退回无横线聚类防止腰斩单字
    use_ruled = (lh is not None) and (max_stroke_h <= lh * 1.18)

    if use_ruled:
        if total_h <= lh * 1.15:
            return [clean_strokes]
        row_map = {}
        for item in infos:
            r = max(0, int(item['ym'] // lh))
            item['row'] = r
            row_map.setdefault(r, []).append(item)

        # 边界微调：紧贴行线（±0.16*lh）且与邻行笔画在 X 上高度重叠的小笔画归入邻行
        for item in infos:
            r = item['row']
            pos_in_row = item['ym'] - r * lh
            near_top = pos_in_row < lh * 0.16 and r > 0 and (r - 1) in row_map
            near_bot = pos_in_row > lh * 0.84 and (r + 1) in row_map
            if not (near_top or near_bot) or item['h'] > lh * 0.45:
                continue
            adj_r = (r - 1) if near_top else (r + 1)
            cur_x_ov = any(
                o is not item and min(item['x1'], o['x1']) - max(item['x0'], o['x0']) > -6.0
                and abs(item['ym'] - o['ym']) < lh * 0.42
                for o in row_map.get(r, [])
            )
            if cur_x_ov:
                continue
            adj_x_ov = any(
                min(item['x1'], o['x1']) - max(item['x0'], o['x0']) > 0.0
                and abs(item['ym'] - o['ym']) < lh * 0.48
                for o in row_map.get(adj_r, [])
            )
            if adj_x_ov:
                row_map[r].remove(item)
                item['row'] = adj_r
                row_map[adj_r].append(item)

        non_empty_keys = sorted(k for k, v in row_map.items() if v)
        if len(non_empty_keys) <= 1:
            return [clean_strokes]

        # 合并实际中心间距过近的伪分桶（防止一个跨横线大字被拆成两行）
        merged_groups = [row_map[non_empty_keys[0]]]
        for k in non_empty_keys[1:]:
            prev_g = merged_groups[-1]
            cur_g = row_map[k]
            prev_ym = _median([x['ym'] for x in prev_g])
            cur_ym = _median([x['ym'] for x in cur_g])
            prev_y1 = max(x['y1'] for x in prev_g)
            cur_y0 = min(x['y0'] for x in cur_g)
            comb_h = max(x['y1'] for x in cur_g) - min(x['y0'] for x in prev_g)
            has_sep = (cur_ym - prev_ym) >= lh * 0.56 and (cur_y0 >= prev_y1 - lh * 0.25 or comb_h >= lh * 1.25)
            if has_sep:
                merged_groups.append(cur_g)
            else:
                prev_g.extend(cur_g)

        if len(merged_groups) <= 1:
            return [clean_strokes]
        result = []
        for g in merged_groups:
            g.sort(key=lambda x: x['idx'])
            result.append([x['pts'] for x in g])
        return result

    # 无行高模式：先按书写顺序聚合字内局部部件，再按行中心聚类
    spans = [max(it['h'], it['w']) for it in infos if max(it['h'], it['w']) >= 10.0]
    ref_h = _median(spans) if spans else 44.0
    ref_h = max(28.0, min(110.0, ref_h))
    if total_h <= ref_h * 1.35:
        return [clean_strokes]

    # Step 1: 聚合空间紧邻且 X 重叠的字内部件（防止把「三 / 二 / 意」拆开）
    char_clusters = []
    for item in infos:
        matched = None
        for cl in reversed(char_clusters[-6:]):
            x_overlap = min(item['x1'], cl['x1']) - max(item['x0'], cl['x0'])
            y_gap = max(0.0, max(item['y0'] - cl['y1'], cl['y0'] - item['y1']))
            new_h = max(item['y1'], cl['y1']) - min(item['y0'], cl['y0'])
            if x_overlap >= -0.15 * ref_h and y_gap <= 0.45 * ref_h and new_h <= 1.35 * ref_h:
                matched = cl
                break
        if matched is not None:
            matched['items'].append(item)
            matched['x0'] = min(matched['x0'], item['x0'])
            matched['y0'] = min(matched['y0'], item['y0'])
            matched['x1'] = max(matched['x1'], item['x1'])
            matched['y1'] = max(matched['y1'], item['y1'])
            matched['ym'] = (matched['y0'] + matched['y1']) * 0.5
        else:
            char_clusters.append({
                'items': [item],
                'x0': item['x0'],
                'y0': item['y0'],
                'x1': item['x1'],
                'y1': item['y1'],
                'ym': item['ym'],
            })

    char_heights = [c['y1'] - c['y0'] for c in char_clusters if (c['y1'] - c['y0']) >= 14.0]
    char_h = _median(char_heights) if char_heights else ref_h
    char_h = max(28.0, min(120.0, char_h))
    if total_h <= char_h * 1.35:
        return [clean_strokes]

    # Step 2: 将字符框按中心 Y 排序并按明显垂向间隔分成行
    char_clusters.sort(key=lambda c: c['ym'])
    line_groups = [[char_clusters[0]]]
    for cl in char_clusters[1:]:
        cur_line = line_groups[-1]
        line_ym = _median([c['ym'] for c in cur_line])
        line_y1 = max(c['y1'] for c in cur_line)
        if (cl['ym'] - line_ym) >= char_h * 0.72 and cl['y0'] >= line_y1 - char_h * 0.22:
            line_groups.append([cl])
        else:
            cur_line.append(cl)

    if len(line_groups) <= 1:
        return [clean_strokes]

    result = []
    for lg in line_groups:
        items = []
        for cl in lg:
            items.extend(cl['items'])
        items.sort(key=lambda x: x['idx'])
        result.append([x['pts'] for x in items])
    return result


def _find_ink_dll():
    if os.name != 'nt':
        return ''
    for path in INK_DLL_CANDIDATES:
        if os.path.isfile(path):
            return path
    return ''


def validate_strokes(raw_strokes):
    """严格校验前端传入的笔画数组，返回归一化后的浮点点列列表。"""
    if not isinstance(raw_strokes, list) or not raw_strokes:
        raise ValueError('缺少有效的手写笔画数据。')
    if len(raw_strokes) > MAX_STROKES:
        raise ValueError('单次手写笔画过多（上限 %d 笔），请分句上屏。' % MAX_STROKES)
    clean_strokes = []
    total_pts = 0
    min_x = None
    min_y = None
    for stroke in raw_strokes:
        if isinstance(stroke, dict):
            pts_raw = stroke.get('points')
        else:
            pts_raw = stroke
        if not isinstance(pts_raw, list) or not pts_raw:
            continue
        pts = []
        for pt in pts_raw:
            if isinstance(pt, (list, tuple)) and len(pt) >= 2:
                x, y = pt[0], pt[1]
            elif isinstance(pt, dict) and 'x' in pt and 'y' in pt:
                x, y = pt['x'], pt['y']
            else:
                raise ValueError('手写点坐标格式无效。')
            if isinstance(x, bool) or isinstance(y, bool):
                raise ValueError('手写点坐标必须是数字。')
            try:
                fx = float(x)
                fy = float(y)
            except (TypeError, ValueError):
                raise ValueError('手写点坐标必须是数字。')
            if not (math.isfinite(fx) and math.isfinite(fy)):
                raise ValueError('手写点坐标包含非法数值。')
            if abs(fx) > 100000 or abs(fy) > 100000:
                raise ValueError('手写点坐标超出允许范围。')
            pts.append((fx, fy))
            if min_x is None or fx < min_x:
                min_x = fx
            if min_y is None or fy < min_y:
                min_y = fy
            total_pts += 1
            if total_pts > MAX_TOTAL_POINTS:
                raise ValueError('单次手写采样点过多，请分句识别。')
        if pts:
            # 单点笔画补一个微偏移点，保证 Ink 引擎能稳定创建笔画
            if len(pts) == 1:
                pts.append((pts[0][0] + 1.0, pts[0][1] + 1.0))
            clean_strokes.append(pts)
    if not clean_strokes:
        raise ValueError('手写画布为空，请先落笔书写。')
    return clean_strokes, (min_x or 0.0), (min_y or 0.0)


class _WindowsInkWorker:
    """单线程 STA 工作者：封装 Microsoft.Ink 生命周期与识别调用。"""

    def __init__(self):
        self._init_lock = threading.Lock()
        self._started = False
        self._ready_evt = threading.Event()
        self._jobs = queue.Queue(maxsize=32)
        self._thread = None
        self._status = {
            'available': False,
            'engine': 'none',
            'recognizer': '',
            'recognizers': [],
            'reason': '尚未初始化本机手写识别引擎。',
        }

    def _ensure_started(self):
        if self._started:
            self._ready_evt.wait(timeout=RECOGNIZE_TIMEOUT_SEC)
            return
        with self._init_lock:
            if not self._started:
                self._started = True
                self._thread = threading.Thread(
                    target=self._run_loop,
                    name='WindowsInkRecognizerThread',
                    daemon=True,
                )
                self._thread.start()
        self._ready_evt.wait(timeout=RECOGNIZE_TIMEOUT_SEC)

    def _run_loop(self):
        com_inited = False
        ole32 = None
        clean_stop = False
        try:
            if os.name == 'nt':
                try:
                    import ctypes
                    ole32 = ctypes.WinDLL('ole32')
                    ole32.CoInitializeEx.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
                    ole32.CoInitializeEx.restype = ctypes.c_long
                    ole32.CoUninitialize.argtypes = []
                    ole32.CoUninitialize.restype = None
                    # COINIT_APARTMENTTHREADED = 0x2
                    hr = ole32.CoInitializeEx(None, 0x2)
                    com_inited = hr in (0, 1)
                except Exception:                               # noqa: BLE001
                    com_inited = False

            dll_path = _find_ink_dll()
            if not dll_path:
                self._status = {
                    'available': False,
                    'engine': 'none',
                    'recognizer': '',
                    'recognizers': [],
                    'reason': '当前系统未检测到 Microsoft.Ink.dll，将自动改用在线 AI 识图。',
                }
                self._ready_evt.set()
                return

            try:
                import clr
                clr.AddReference(dll_path)
                from Microsoft.Ink import Recognizers, Ink, RecognitionModes  # type: ignore
                from System.Drawing import Point                # type: ignore
                from System import Array                        # type: ignore
            except Exception as exc:                            # noqa: BLE001
                self._status = {
                    'available': False,
                    'engine': 'none',
                    'recognizer': '',
                    'recognizers': [],
                    'reason': '无法加载本机 Windows Ink 识别组件（%s），将自动改用在线 AI 识图。' % type(exc).__name__,
                }
                self._ready_evt.set()
                return

            try:
                recs = Recognizers()
                zh_rec = None
                en_rec = None
                names = []
                for r in recs:
                    name = str(getattr(r, 'Name', '') or '')
                    if not name:
                        continue
                    names.append(name)
                    langs = []
                    try:
                        langs = [int(x) for x in r.Languages]
                    except Exception:                           # noqa: BLE001
                        langs = []
                    if zh_rec is None and ('中文' in name or 'Chinese' in name or 2052 in langs or 4 in langs):
                        zh_rec = r
                    if en_rec is None and ('English' in name or '英语' in name or 1033 in langs or 9 in langs):
                        en_rec = r
            except Exception as exc:                            # noqa: BLE001
                self._status = {
                    'available': False,
                    'engine': 'none',
                    'recognizer': '',
                    'recognizers': [],
                    'reason': '枚举本机 Windows Ink 识别器失败（%s），将自动改用在线 AI 识图。' % type(exc).__name__,
                }
                self._ready_evt.set()
                return

            default_rec = zh_rec or en_rec
            if default_rec is None:
                self._status = {
                    'available': False,
                    'engine': 'none',
                    'recognizer': '',
                    'recognizers': names,
                    'reason': '本机未安装中文或英文手写识别包，请在 Windows 语言设置中添加中文手写或改用在线 AI 识图。',
                }
                self._ready_evt.set()
                return

            self._status = {
                'available': True,
                'engine': 'windows-ink',
                'recognizer': str(getattr(default_rec, 'Name', '') or ''),
                'recognizers': names,
                'has_zh': zh_rec is not None,
                'has_en': en_rec is not None,
                'reason': '',
            }
            self._ready_evt.set()

            while True:
                job = self._jobs.get()
                if job is None:
                    clean_stop = True
                    break
                strokes, min_x, min_y, lang, max_alts, scale, line_height, deadline, done_evt, holder = job
                if deadline is not None and time.monotonic() >= deadline:
                    holder['ok'] = False
                    holder['error'] = {'kind': 'timeout', 'message': '本机手写识别超时。'}
                    done_evt.set()
                    continue
                t0 = time.perf_counter()
                try:
                    rec = zh_rec or default_rec
                    if lang in ('en', 'en-US') and en_rec is not None:
                        rec = en_rec
                    elif lang in ('zh', 'zh-CN') and zh_rec is not None:
                        rec = zh_rec

                    stroke_lines = segment_stroke_lines(strokes, line_height=line_height)
                    is_multi_line = len(stroke_lines) > 1
                    line_cands_list = []

                    for line_strokes in stroke_lines:
                        if not line_strokes:
                            continue
                        l_min_x = min(px for pts in line_strokes for px, _ in pts)
                        l_min_y = min(py for pts in line_strokes for _, py in pts)
                        ink = None
                        ctx = None
                        try:
                            ink = Ink()
                            for pts in line_strokes:
                                pt_arr = Array[Point]([
                                    Point(
                                        int(round((px - l_min_x) * scale)) + 200,
                                        int(round((py - l_min_y) * scale)) + 200,
                                    )
                                    for px, py in pts
                                ])
                                ink.CreateStroke(pt_arr)

                            ctx = rec.CreateRecognizerContext()
                            if is_multi_line:
                                try:
                                    ctx.RecognitionFlags = RecognitionModes.LineMode
                                except Exception:               # noqa: BLE001
                                    pass
                            ctx.Strokes = ink.Strokes
                            ctx.EndInkInput()
                            rec_result, _status_code = ctx.Recognize()
                            l_cands = []
                            l_seen = set()
                            if rec_result is not None:
                                l_top = str(rec_result.TopString or '').strip()
                                if l_top:
                                    l_cands.append(l_top)
                                    l_seen.add(l_top)
                                try:
                                    per_line_alts = max_alts if not is_multi_line else min(max_alts, 4)
                                    alts = rec_result.GetAlternatesFromSelection(0, -1, per_line_alts)
                                    if alts is not None:
                                        for alt in alts:
                                            s = str(alt.ToString() or '').strip()
                                            if s and s not in l_seen:
                                                l_cands.append(s)
                                                l_seen.add(s)
                                except Exception:               # noqa: BLE001
                                    pass
                            if l_cands:
                                line_cands_list.append(l_cands)
                        finally:
                            if ctx is not None:
                                try:
                                    ctx.Dispose()
                                except Exception:               # noqa: BLE001
                                    pass
                            if ink is not None:
                                try:
                                    ink.Dispose()
                                except Exception:               # noqa: BLE001
                                    pass

                    top_text, candidates = _combine_line_candidates(line_cands_list, max_alts)
                    elapsed_ms = max(0, int(round((time.perf_counter() - t0) * 1000)))
                    holder['ok'] = True
                    holder['data'] = {
                        'text': top_text,
                        'candidates': candidates[:max_alts],
                        'lines': len(stroke_lines),
                        'engine': 'windows-ink',
                        'recognizer': str(getattr(rec, 'Name', '') or ''),
                        'elapsed_ms': elapsed_ms,
                    }
                except Exception as exc:                        # noqa: BLE001
                    holder['ok'] = False
                    holder['error'] = {
                        'kind': 'recognize_failed',
                        'message': '本机手写识别失败：%s' % str(exc),
                    }
                finally:
                    done_evt.set()
        finally:
            if not clean_stop and self._status.get('available'):
                self._status = dict(
                    self._status,
                    available=False,
                    reason='本机手写识别工作线程已异常停止，将自动改用在线 AI 识图。',
                )
            if not self._ready_evt.is_set():
                self._ready_evt.set()
            if com_inited and ole32 is not None:
                try:
                    ole32.CoUninitialize()
                except Exception:                               # noqa: BLE001
                    pass

    def status(self):
        self._ensure_started()
        st = dict(self._status)
        if st.get('available') and (self._thread is None or not self._thread.is_alive()):
            st['available'] = False
            st['reason'] = '本机手写识别工作线程未运行，将自动改用在线 AI 识图。'
        return st

    def recognize(self, raw_strokes, lang='zh-CN', max_alternates=6, scale=DEFAULT_HIMETRIC_PER_PX, line_height=None):
        clean_strokes, min_x, min_y = validate_strokes(raw_strokes)
        st = self.status()
        if not st.get('available'):
            return False, {
                'kind': 'unavailable',
                'message': st.get('reason') or '本机离线手写识别引擎不可用。',
            }
        lang_norm = str(lang or 'zh-CN').strip()
        if lang_norm not in ('zh', 'zh-CN', 'en', 'en-US', 'auto'):
            lang_norm = 'zh-CN'
        if isinstance(max_alternates, bool):
            n_alts = 6
        else:
            try:
                n_alts = int(max_alternates)
            except (TypeError, ValueError):
                n_alts = 6
        n_alts = max(1, min(MAX_ALTERNATES, n_alts))
        if isinstance(scale, bool):
            sc = DEFAULT_HIMETRIC_PER_PX
        else:
            try:
                sc = float(scale)
            except (TypeError, ValueError):
                sc = DEFAULT_HIMETRIC_PER_PX
        if not math.isfinite(sc) or sc < 4.0 or sc > 120.0:
            sc = DEFAULT_HIMETRIC_PER_PX

        lh_norm = None
        if line_height is not None and not isinstance(line_height, bool):
            try:
                lh_f = float(line_height)
                if math.isfinite(lh_f) and 24.0 <= lh_f <= 220.0:
                    lh_norm = lh_f
            except (TypeError, ValueError):
                lh_norm = None

        done_evt = threading.Event()
        holder = {}
        deadline = time.monotonic() + RECOGNIZE_TIMEOUT_SEC
        try:
            self._jobs.put(
                (clean_strokes, min_x, min_y, lang_norm, n_alts, sc, lh_norm, deadline, done_evt, holder),
                timeout=1.5,
            )
        except queue.Full:
            return False, {'kind': 'busy', 'message': '手写识别繁忙，请稍候重试。'}

        if not done_evt.wait(timeout=RECOGNIZE_TIMEOUT_SEC):
            return False, {'kind': 'timeout', 'message': '本机手写识别超时。'}
        if holder.get('ok'):
            return True, holder['data']
        return False, holder.get('error') or {'kind': 'recognize_failed', 'message': '手写识别未返回结果。'}


_WORKER = _WindowsInkWorker()


def get_status():
    return _WORKER.status()


def recognize(raw_strokes, lang='zh-CN', max_alternates=6, scale=DEFAULT_HIMETRIC_PER_PX, line_height=None):
    return _WORKER.recognize(raw_strokes, lang=lang, max_alternates=max_alternates, scale=scale, line_height=line_height)
