#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
desktop_launcher.py — 高考英语 AI 学习系统 · 桌面独立客户端启动器

架构：
  1. 检查并自动执行历史数据迁移（Edge/Chrome IndexedDB -> 桌面端专属数据目录）
  2. 启动/复用后台本地 HTTP 服务（127.0.0.1:8899）
  3. 创建原生应用窗口（Edge WebView2 内核，无多余浏览器标签与地址栏）
  4. 绑定生命周期：窗口关闭时自动释放后台服务端口
"""

from concurrent.futures import Future, TimeoutError as FutureTimeout
import json
import math
import os
import sys
import time
import socket
import threading
import urllib.request
import urllib.error

# 确定根路径（兼容 PyInstaller frozen 打包目录结构，与 server/ai_server.py 保持一致）
if getattr(sys, 'frozen', False):
    _EXE_DIR = os.path.dirname(sys.executable)
    ROOT = getattr(sys, '_MEIPASS', _EXE_DIR)
    SERVER_DIR = os.path.join(ROOT, 'server')
    DATA_DIR = os.path.join(_EXE_DIR, 'server', 'data')
else:
    ROOT = os.path.dirname(os.path.abspath(__file__))
    SERVER_DIR = os.path.join(ROOT, 'server')
    DATA_DIR = os.path.join(SERVER_DIR, 'data')
PROFILE_DIR = os.path.join(DATA_DIR, 'desktop_profile')
ICON_ICO = os.path.join(ROOT, 'assets', 'icon.ico')
ICON_PNG = os.path.join(ROOT, 'assets', 'icon.png')

sys.path.insert(0, ROOT)
sys.path.insert(0, SERVER_DIR)

# 本地服务与窗口壳按需在 main() 中并行加载（避免顶层串行 import 拖慢冷启动与单测导入）
ai_server = None
webview = None


def _load_ai_server():
    global ai_server
    if ai_server is None:
        import server.ai_server as _mod
        ai_server = _mod
    return ai_server


def _load_webview():
    global webview
    if webview is None:
        import webview as _wv
        webview = _wv
    return webview


def _maybe_run_initial_migration(profile_dir):
    """快速短路已完成迁移的桌面端；仅在首次启动或未标记迁移时导入迁移模块。"""
    if os.path.exists(os.path.join(profile_dir, '.learning-data-migrated')):
        return
    from tools.migrate_browser_data import migrate_to_desktop_profile
    migrate_to_desktop_profile(profile_dir)


def is_port_in_use(port, host='127.0.0.1'):
    """检测指定端口是否已有监听服务"""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.15)
        return s.connect_ex((host, port)) == 0


def is_app_server_healthy(url, timeout=1.5):
    """确认目标端口响应的是本系统的本地 HTTP 服务而非其他无关程序（显式绕过系统代理）"""
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'GkDesktopLauncher/1.0'})
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with opener.open(req, timeout=timeout) as resp:
            if resp.status != 200:
                return False
            raw = resp.read().decode('utf-8', 'replace')
            return '"ok": true' in raw or '"ok":true' in raw
    except Exception:
        return False


def wait_for_server(url, timeout=5.0):
    """轮询等待本地服务就绪"""
    start_time = time.time()
    while time.time() - start_time < timeout:
        if is_app_server_healthy(url, timeout=0.5):
            return True
        time.sleep(0.1)
    return False


class _Win32FullscreenController:
    """Windows 原生无边框全屏守卫：防止 Win 键 / 切窗 / 任务栏抢层后全屏退化。"""
    SWP_NOZORDER = 0x0004
    SWP_NOACTIVATE = 0x0010
    SWP_FRAMECHANGED = 0x0020
    SWP_SHOWWINDOW = 0x0040
    DWMWA_WINDOW_CORNER_PREFERENCE = 33
    DWMWA_BORDER_COLOR = 34
    DWMWCP_DEFAULT = 0
    DWMWCP_DONOTROUND = 1
    DWMWA_COLOR_NONE = 0xFFFFFFFE
    DWMWA_COLOR_DEFAULT = 0xFFFFFFFF

    def __init__(self, window, initial_fullscreen=True):
        self._window = window
        self._desired = bool(initial_fullscreen)
        self._applying = False
        self._hooked = False
        self._recheck_timer = None
        self._recheck_tick_delegate = None
        self._bound_native = None
        self._ui_thread_id = None
        self._activated_delegate = None
        self._size_changed_delegate = None
        self._disposed_delegate = None
        self._saved_state = None
        self._saved_style = None
        self._saved_size = None
        self._saved_location = None

    def _native(self):
        return getattr(self._window, 'native', None)

    def has_native(self):
        return sys.platform == 'win32' and self._native() is not None

    @staticmethod
    def _make_event_handler(target_obj, fn):
        if target_obj is None or not hasattr(target_obj, 'GetType'):
            return fn
        try:
            from System import EventHandler
            return EventHandler(fn)
        except Exception:
            return fn

    def attach(self):
        if self._hooked or not self.has_native():
            return False
        native = self._native()
        if getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
            return False
        try:
            import System.Windows.Forms as WinForms
            attached = [False]

            def _bind():
                if self._hooked or getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
                    return
                self._hooked = True
                self._bound_native = native
                self._ui_thread_id = threading.get_ident()
                # 首次建立前记录 pywebview 预先保存的还原尺寸
                self._snapshot_from_native(native, WinForms)
                self._activated_delegate = self._make_event_handler(native, self._on_activated)
                self._size_changed_delegate = self._make_event_handler(native, self._on_size_changed)
                self._disposed_delegate = self._make_event_handler(native, self._on_disposed)
                native.Activated += self._activated_delegate
                native.SizeChanged += self._size_changed_delegate
                native.Disposed += self._disposed_delegate
                if self._desired:
                    self._apply_ui(True, force=True)
                attached[0] = True

            if not _invoke_ui_control(native, _bind, ui_thread_id=self._ui_thread_id):
                return False
            return attached[0]
        except Exception:
            return False

    def _snapshot_from_native(self, native, WinForms):
        if self._saved_size is not None:
            return
        old_style = getattr(native, 'old_style', None)
        old_state = getattr(native, 'old_state', None)
        old_size = getattr(native, 'old_size', None)
        old_loc = getattr(native, 'old_location', None)
        if old_style is not None and old_size is not None and old_loc is not None:
            self._saved_style = old_style
            self._saved_state = old_state if old_state != WinForms.FormWindowState.Minimized else WinForms.FormWindowState.Normal
            self._saved_size = old_size
            self._saved_location = old_loc
        else:
            self._saved_style = WinForms.FormBorderStyle.Sizable
            self._saved_state = WinForms.FormWindowState.Normal
            self._saved_size = native.Size
            self._saved_location = native.Location

    def _on_disposed(self, _sender, _args):
        self._hooked = False
        native = self._bound_native or self._native()
        ui_tid = self._ui_thread_id
        act_dlg = self._activated_delegate
        sz_dlg = self._size_changed_delegate
        disp_dlg = self._disposed_delegate
        timer = self._recheck_timer
        tick_dlg = self._recheck_tick_delegate
        self._bound_native = None
        self._ui_thread_id = None
        self._activated_delegate = None
        self._size_changed_delegate = None
        self._disposed_delegate = None
        self._recheck_timer = None
        self._recheck_tick_delegate = None

        on_ui_thread = (
            (ui_tid is None or threading.get_ident() == ui_tid)
            and (native is None or not getattr(native, 'InvokeRequired', False))
        )
        if native is not None and on_ui_thread:
            for attr, dlg in (
                ('Activated', act_dlg),
                ('SizeChanged', sz_dlg),
                ('Disposed', disp_dlg),
            ):
                if dlg is None:
                    continue
                try:
                    if attr == 'Activated':
                        native.Activated -= dlg
                    elif attr == 'SizeChanged':
                        native.SizeChanged -= dlg
                    elif attr == 'Disposed':
                        native.Disposed -= dlg
                except Exception:
                    pass
        if timer is not None and on_ui_thread:
            try:
                if tick_dlg is not None:
                    timer.Tick -= tick_dlg
            except Exception:
                pass
            try:
                timer.Stop()
                timer.Dispose()
            except Exception:
                pass

    def _on_activated(self, _sender, _args):
        if not self._desired or self._applying:
            return
        native = self._native()
        if native is None or getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
            return
        try:
            import System.Windows.Forms as WinForms
            if getattr(native, 'is_fullscreen', False) and self._matches_screen_fullscreen(native, WinForms):
                return
        except Exception:
            pass
        self._apply_ui(True, force=True)
        self._schedule_recheck()

    def _on_size_changed(self, _sender, _args):
        if not self._desired or self._applying:
            return
        native = self._native()
        if native is None or getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
            return
        try:
            import System.Windows.Forms as WinForms
            if native.WindowState == WinForms.FormWindowState.Minimized:
                return
            if not self._matches_screen_fullscreen(native, WinForms):
                self._schedule_recheck(delay_ms=40)
        except Exception:
            pass

    def _schedule_recheck(self, delay_ms=110):
        native = self._native()
        if native is None or getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
            return
        try:
            import System.Windows.Forms as WinForms
            if self._recheck_timer is None:
                timer = WinForms.Timer()
                tick_dlg = self._make_event_handler(timer, self._on_recheck_tick)
                timer.Tick += tick_dlg
                self._recheck_timer = timer
                self._recheck_tick_delegate = tick_dlg
            else:
                self._recheck_timer.Stop()
            self._recheck_timer.Interval = int(delay_ms)
            self._recheck_timer.Start()
        except Exception:
            pass

    def _on_recheck_tick(self, sender, _args):
        try:
            sender.Stop()
        except Exception:
            pass
        if not self._desired or self._applying:
            return
        native = self._native()
        if native is None or getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
            return
        try:
            import System.Windows.Forms as WinForms
            if getattr(native, 'is_fullscreen', False) and self._matches_screen_fullscreen(native, WinForms):
                return
        except Exception:
            pass
        self._apply_ui(True, force=True)

    def _screen_bounds(self, native, WinForms):
        screen = getattr(native, 'old_screen', None)
        try:
            screen = WinForms.Screen.FromControl(native) or screen or WinForms.Screen.PrimaryScreen
        except Exception:
            screen = screen or WinForms.Screen.PrimaryScreen
        return screen.Bounds

    def _matches_screen_fullscreen(self, native, WinForms):
        if native.FormBorderStyle != getattr(WinForms.FormBorderStyle, 'None'):
            return False
        if native.WindowState != WinForms.FormWindowState.Normal:
            return False
        bounds = self._screen_bounds(native, WinForms)
        cur = native.Bounds
        return (
            abs(cur.X - bounds.X) <= 2
            and abs(cur.Y - bounds.Y) <= 2
            and abs(cur.Width - bounds.Width) <= 2
            and abs(cur.Height - bounds.Height) <= 2
        )

    def is_actually_fullscreen(self):
        if not self.has_native():
            return self._desired
        native = self._native()
        if getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
            return self._desired
        result = [self._desired]
        try:
            import System.Windows.Forms as WinForms

            def _check():
                if getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
                    return
                self._ui_thread_id = threading.get_ident()
                result[0] = self._matches_screen_fullscreen(native, WinForms)

            _invoke_ui_control(native, _check, ui_thread_id=self._ui_thread_id)
        except Exception:
            pass
        return result[0]

    def set_fullscreen(self, enabled, force=False):
        target = bool(enabled)
        self._desired = target
        native = self._native()
        if native is None or getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
            return False
        try:
            applied = [False]

            def _run():
                if getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
                    return
                self._ui_thread_id = threading.get_ident()
                applied[0] = bool(self._apply_ui(target, force=force))

            if not _invoke_ui_control(native, _run, ui_thread_id=self._ui_thread_id):
                return False
            return applied[0]
        except Exception:
            return False

    def ensure_fullscreen(self):
        """在页面重载（如硬刷新）后校验并补正期望的原生无边框全屏状态。"""
        if not self._desired or not self.has_native():
            return False
        if not self._hooked:
            return self.attach()
        if self.is_actually_fullscreen():
            return True
        return self.set_fullscreen(True, force=True)

    def _apply_dwm_and_taskbar(self, hwnd, fullscreen):
        import ctypes
        from ctypes import wintypes

        class MARGINS(ctypes.Structure):
            _fields_ = [
                ('cxLeftWidth', ctypes.c_int),
                ('cxRightWidth', ctypes.c_int),
                ('cyTopHeight', ctypes.c_int),
                ('cyBottomHeight', ctypes.c_int),
            ]

        try:
            dwmapi = ctypes.windll.dwmapi
            m = MARGINS(0, 0, 0, 0) if fullscreen else MARGINS(1, 1, 1, 1)
            dwmapi.DwmExtendFrameIntoClientArea(wintypes.HWND(hwnd), ctypes.byref(m))
            corner = ctypes.c_int(self.DWMWCP_DONOTROUND if fullscreen else self.DWMWCP_DEFAULT)
            dwmapi.DwmSetWindowAttribute(
                wintypes.HWND(hwnd), self.DWMWA_WINDOW_CORNER_PREFERENCE, ctypes.byref(corner), 4
            )
            border = ctypes.c_uint32(self.DWMWA_COLOR_NONE if fullscreen else self.DWMWA_COLOR_DEFAULT)
            dwmapi.DwmSetWindowAttribute(
                wintypes.HWND(hwnd), self.DWMWA_BORDER_COLOR, ctypes.byref(border), 4
            )
        except Exception:
            pass

        try:
            self._mark_taskbar_fullscreen(hwnd, fullscreen)
        except Exception:
            pass

    @staticmethod
    def _mark_taskbar_fullscreen(hwnd, fullscreen):
        import ctypes
        from ctypes import wintypes

        class GUID(ctypes.Structure):
            _fields_ = [
                ('Data1', ctypes.c_uint32),
                ('Data2', ctypes.c_uint16),
                ('Data3', ctypes.c_uint16),
                ('Data4', ctypes.c_ubyte * 8),
            ]

        def _guid(s):
            import uuid
            u = uuid.UUID(s)
            d4 = (ctypes.c_ubyte * 8)(*u.bytes[8:])
            return GUID(u.time_low, u.time_mid, u.time_hi_version, d4)

        ole32 = ctypes.windll.ole32
        ole32.CoInitializeEx.restype = ctypes.c_long
        ole32.CoCreateInstance.restype = ctypes.c_long
        hr_co = ole32.CoInitializeEx(None, 2)
        need_uninit = hr_co in (0, 1)  # S_OK / S_FALSE
        try:
            clsid = _guid('{56FDF344-FD6D-11d0-958A-006097C9A090}')
            iid = _guid('{602D4995-B13A-429b-A66E-1935E44F4317}')
            ptr = ctypes.c_void_p()
            hr = ole32.CoCreateInstance(
                ctypes.byref(clsid), None, 1, ctypes.byref(iid), ctypes.byref(ptr)
            )
            if hr != 0 or not ptr.value:
                return
            try:
                vtbl = ctypes.cast(ptr, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p))).contents
                hr_init_fn = ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p)(vtbl[3])
                if hr_init_fn(ptr) >= 0:
                    mark_fn = ctypes.WINFUNCTYPE(
                        ctypes.c_long, ctypes.c_void_p, wintypes.HWND, wintypes.BOOL
                    )(vtbl[8])
                    mark_fn(ptr, wintypes.HWND(hwnd), 1 if fullscreen else 0)
            finally:
                release_fn = ctypes.WINFUNCTYPE(ctypes.c_ulong, ctypes.c_void_p)(vtbl[2])
                release_fn(ptr)
        finally:
            if need_uninit:
                ole32.CoUninitialize()

    def _apply_ui(self, target, force=False):
        if self._applying:
            return False
        native = self._native()
        if native is None or getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
            return False
        self._applying = True
        try:
            import ctypes
            from ctypes import wintypes
            import System.Windows.Forms as WinForms

            hwnd = native.Handle.ToInt64()
            user32 = ctypes.WinDLL('user32')
            user32.GetForegroundWindow.restype = wintypes.HWND
            user32.SetWindowPos.argtypes = [
                wintypes.HWND, wintypes.HWND,
                ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_uint
            ]
            fg = user32.GetForegroundWindow()
            fg_val = fg.value if hasattr(fg, 'value') else fg
            is_foreground = (int(fg_val or 0) == hwnd) or bool(getattr(native, 'ContainsFocus', False))

            if target:
                if native.WindowState == WinForms.FormWindowState.Minimized:
                    if not is_foreground:
                        return False
                    native.WindowState = WinForms.FormWindowState.Normal

                if not getattr(native, 'is_fullscreen', False):
                    if native.FormBorderStyle != getattr(WinForms.FormBorderStyle, 'None'):
                        self._saved_style = native.FormBorderStyle
                        self._saved_state = (
                            native.WindowState
                            if native.WindowState != WinForms.FormWindowState.Minimized
                            else WinForms.FormWindowState.Normal
                        )
                        self._saved_size = native.Size
                        self._saved_location = native.Location
                    else:
                        self._snapshot_from_native(native, WinForms)
                    native.is_fullscreen = True

                bounds = self._screen_bounds(native, WinForms)
                need_geom = force or not self._matches_screen_fullscreen(native, WinForms)
                if need_geom:
                    # 必须先切回 Normal + 无边框再设 Screen.Bounds，避免 Maximized 无边框被 DWM 锁在 WorkingArea
                    if native.FormBorderStyle != getattr(WinForms.FormBorderStyle, 'None'):
                        native.FormBorderStyle = getattr(WinForms.FormBorderStyle, 'None')
                    if native.WindowState != WinForms.FormWindowState.Normal:
                        native.WindowState = WinForms.FormWindowState.Normal
                    self._apply_dwm_and_taskbar(hwnd, True)
                    native.Bounds = bounds
                    flags = self.SWP_NOACTIVATE | self.SWP_FRAMECHANGED | self.SWP_SHOWWINDOW
                    if not is_foreground:
                        flags |= self.SWP_NOZORDER
                    user32.SetWindowPos(
                        wintypes.HWND(hwnd), wintypes.HWND(0), bounds.X, bounds.Y, bounds.Width, bounds.Height, flags
                    )
                elif force:
                    self._apply_dwm_and_taskbar(hwnd, True)
            else:
                if self._recheck_timer is not None:
                    try:
                        self._recheck_timer.Stop()
                    except Exception:
                        pass
                self._snapshot_from_native(native, WinForms)
                self._apply_dwm_and_taskbar(hwnd, False)
                style = self._saved_style if self._saved_style is not None else WinForms.FormBorderStyle.Sizable
                state = self._saved_state if self._saved_state is not None else WinForms.FormWindowState.Normal
                native.FormBorderStyle = style
                native.WindowState = state
                if state == WinForms.FormWindowState.Normal and self._saved_size is not None and self._saved_location is not None:
                    native.Size = self._saved_size
                    native.Location = self._saved_location
                native.is_fullscreen = False
                flags = self.SWP_NOZORDER | self.SWP_NOACTIVATE | self.SWP_FRAMECHANGED | self.SWP_SHOWWINDOW
                b = native.Bounds
                hwnd = native.Handle.ToInt64()
                user32.SetWindowPos(wintypes.HWND(hwnd), wintypes.HWND(0), b.X, b.Y, b.Width, b.Height, flags)
            return True
        except Exception:
            return False
        finally:
            self._applying = False


def _invoke_ui_control(control, fn, ui_thread_id=None, abort_check=None, timeout=2.5):
    """安全地在 WinForms UI 线程执行回调，避免销毁期 InvokeRequired=False 误判与同步 Invoke 永久阻塞。"""
    if control is None:
        return False
    if getattr(control, 'IsDisposed', False) or getattr(control, 'Disposing', False):
        return False
    if abort_check is not None and abort_check():
        return False
    try:
        if getattr(control, 'InvokeRequired', False):
            from System import Action
            if hasattr(control, 'BeginInvoke'):
                done = threading.Event()
                failed = [False]

                def _trampoline():
                    try:
                        if (
                            getattr(control, 'IsDisposed', False)
                            or getattr(control, 'Disposing', False)
                            or (abort_check is not None and abort_check())
                        ):
                            failed[0] = True
                            return
                        fn()
                    except Exception:
                        failed[0] = True
                    finally:
                        done.set()

                control.BeginInvoke(Action(_trampoline))
                deadline = (time.monotonic() + float(timeout)) if timeout is not None else None
                step = 0.005
                while not done.wait(step):
                    if (
                        getattr(control, 'IsDisposed', False)
                        or getattr(control, 'Disposing', False)
                        or (abort_check is not None and abort_check())
                    ):
                        return False
                    if deadline is not None and time.monotonic() >= deadline:
                        return False
                    if step < 0.04:
                        step = min(0.04, step * 2.0)
                return not failed[0]
            control.Invoke(Action(fn))
            return True

        # WinForms 控件句柄销毁后 InvokeRequired 会在任意线程返回 False；
        # 仅当确在已记录的 UI 线程且句柄有效时才允许直接执行。
        if ui_thread_id is not None and threading.get_ident() != ui_thread_id:
            return False
        if not getattr(control, 'IsHandleCreated', True):
            return False
        if getattr(control, 'IsDisposed', False) or getattr(control, 'Disposing', False):
            return False
        if abort_check is not None and abort_check():
            return False
        fn()
        return True
    except Exception:
        return False


class DesktopApi:
    """供前端调用的原生桌面接口"""
    def __init__(self, fullscreen=True):
        self._window = None
        self._fullscreen = bool(fullscreen)
        self._fullscreen_lock = threading.Lock()
        self._win32_fs = None

    def _is_native_closing(self):
        native = getattr(self._window, 'native', None) if self._window is not None else None
        return bool(
            native is not None
            and (getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False))
        )

    def _is_closing_or_disposing(self):
        if self._is_native_closing():
            return True
        guard = getattr(self, '_close_guard', None)
        return bool(guard is not None and (getattr(guard, 'saving', False) or getattr(guard, 'ready', False)))

    def bind_window(self, window):
        self._window = window
        if self._is_closing_or_disposing():
            return
        if sys.platform == 'win32' and getattr(window, 'native', None) is not None:
            if self._win32_fs is None or self._win32_fs._window is not window:
                self._win32_fs = _Win32FullscreenController(window, initial_fullscreen=self._fullscreen)
            self._win32_fs.attach()
            if self._fullscreen:
                self._win32_fs.ensure_fullscreen()

    def _has_win32_helper(self):
        return (
            sys.platform == 'win32'
            and self._window is not None
            and getattr(self._window, 'native', None) is not None
        )

    def _ensure_win32_helper(self):
        if self._win32_fs is None and self._has_win32_helper():
            self._win32_fs = _Win32FullscreenController(self._window, initial_fullscreen=self._fullscreen)
            self._win32_fs.attach()
        return self._win32_fs

    def toggle_fullscreen(self):
        with self._fullscreen_lock:
            if self._window is None:
                return {'ok': False, 'error': '桌面窗口尚未就绪'}
            if self._is_closing_or_disposing():
                return {'ok': False, 'error': '桌面窗口正在关闭'}
            try:
                if self._has_win32_helper():
                    helper = self._ensure_win32_helper()
                    actual = helper.is_actually_fullscreen()
                    if self._is_closing_or_disposing():
                        return {'ok': False, 'error': '桌面窗口正在关闭'}
                    # 若当前逻辑全屏但 Win 键已打断原生全屏，优先恢复全屏而非反向退出
                    if self._fullscreen and not actual:
                        target = True
                    else:
                        target = not self._fullscreen
                    if helper.set_fullscreen(target, force=True):
                        self._fullscreen = target
                        return {'ok': True, 'fullscreen': self._fullscreen}
                    return {
                        'ok': False,
                        'error': '桌面窗口正在关闭' if self._is_closing_or_disposing() else '全屏切换失败，请稍后重试',
                    }
                self._window.toggle_fullscreen()
                self._fullscreen = not self._fullscreen
                return {'ok': True, 'fullscreen': self._fullscreen}
            except Exception:
                return {'ok': False, 'error': '全屏切换失败，请稍后重试'}

    def set_fullscreen(self, enabled):
        target = bool(enabled)
        with self._fullscreen_lock:
            if self._window is None:
                return {'ok': False, 'error': '桌面窗口尚未就绪'}
            if self._is_closing_or_disposing():
                return {'ok': False, 'error': '桌面窗口正在关闭'}
            if self._has_win32_helper():
                helper = self._ensure_win32_helper()
                actual = helper.is_actually_fullscreen()
                if self._is_closing_or_disposing():
                    return {'ok': False, 'error': '桌面窗口正在关闭'}
                if target == self._fullscreen and actual == target:
                    return {'ok': True, 'fullscreen': self._fullscreen}
                try:
                    if helper.set_fullscreen(target, force=True):
                        self._fullscreen = target
                        return {'ok': True, 'fullscreen': self._fullscreen}
                except Exception:
                    return {'ok': False, 'error': '全屏切换失败，请稍后重试'}
                return {
                    'ok': False,
                    'error': '桌面窗口正在关闭' if self._is_closing_or_disposing() else '全屏切换失败，请稍后重试',
                }
            if target == self._fullscreen:
                return {'ok': True, 'fullscreen': self._fullscreen}
            try:
                self._window.toggle_fullscreen()
                self._fullscreen = target
                return {'ok': True, 'fullscreen': self._fullscreen}
            except Exception:
                return {'ok': False, 'error': '全屏切换失败，请稍后重试'}

    def request_close_app(self):
        guard = getattr(self, '_close_guard', None)
        if guard is None:
            return {'ok': False, 'error': '桌面退出功能尚未就绪，请稍后重试。'}
        # 立即向 JS 确认收到请求。原生窗口不在 pywebview API 调用线程内关闭。
        return guard.request_close()

    def close_app(self):
        # 向尚未刷新脚本的客户端保留旧桥接名称，不允许它绕过保存保护。
        return self.request_close_app()

    def get_system_info(self):
        fs = self._fullscreen
        if not self._is_closing_or_disposing() and self._has_win32_helper() and self._win32_fs is not None:
            fs = self._win32_fs.is_actually_fullscreen()
        return {
            'is_desktop': True,
            'fullscreen': fs,
            'platform': sys.platform,
            'version': '1.1.0'
        }

    def open_backup_folder(self):
        backup_path = os.path.join(DATA_DIR, 'backups')
        try:
            os.makedirs(backup_path, exist_ok=True)
            if hasattr(os, 'startfile'):
                os.startfile(backup_path)
                return True
            return False
        except OSError:
            return False

    def create_instant_backup(self):
        try:
            from tools.migrate_browser_data import backup_browser_data
            path = backup_browser_data()
            return {'ok': True, 'path': path}
        except Exception as e:
            return {'ok': False, 'error': str(e)}

    def capture_viewport_rect(self, x, y, width, height, viewport_w=0, viewport_h=0):
        """原生截取当前桌面窗口视口中的指定矩形区域（含 DOM、KaTeX 公式、插图与原题手绘批注）。"""
        if self._window is None:
            return {'ok': False, 'error': '桌面窗口尚未就绪'}
        try:
            rx = float(x or 0)
            ry = float(y or 0)
            rw = float(width or 0)
            rh = float(height or 0)
            vw = float(viewport_w or 0)
            vh = float(viewport_h or 0)
        except (TypeError, ValueError):
            return {'ok': False, 'error': '截屏坐标无效'}
        if not all(math.isfinite(v) for v in (rx, ry, rw, rh, vw, vh)):
            return {'ok': False, 'error': '截屏坐标无效'}
        if rw < 4 or rh < 4:
            return {'ok': False, 'error': '圈选区域过小'}
        if sys.platform != 'win32' or getattr(self._window, 'native', None) is None:
            return {'ok': False, 'error': '当前运行环境不支持原生截屏'}

        try:
            import io
            import base64
            from PIL import Image
        except Exception as exc:
            return {'ok': False, 'error': '缺少图像处理模块：' + str(exc)}

        if self._is_closing_or_disposing():
            return {'ok': False, 'error': '桌面窗口正在关闭'}

        native = self._window.native
        ui_tid = getattr(self._win32_fs, '_ui_thread_id', None) if self._win32_fs is not None else None
        png_bytes = None
        method = ''

        # 通道 A：WebView2 CoreWebView2.CapturePreviewAsync（零窗口遮挡、无 DPI 错位；
        # 纯轮询 Task.IsCompleted，不向 .NET ThreadPool 暴露 Python 委托，杜绝关窗期间 0xE0434352 崩溃）
        try:
            from System.IO import MemoryStream

            holder = {'task': None, 'ms': None, 'error': None}

            def _start_capture():
                ms = None
                try:
                    browser = getattr(native, 'browser', None)
                    control = getattr(browser, 'webview', None)
                    core = getattr(control, 'CoreWebView2', None)
                    if core is None:
                        holder['error'] = 'CoreWebView2 尚未初始化'
                        return
                    from Microsoft.Web.WebView2.Core import CoreWebView2CapturePreviewImageFormat
                    ms = MemoryStream()
                    holder['task'] = core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, ms)
                    holder['ms'] = ms
                except Exception as inner_exc:
                    if ms is not None:
                        try:
                            ms.Dispose()
                        except Exception:
                            pass
                    holder['error'] = str(inner_exc)

            if self._is_closing_or_disposing():
                return {'ok': False, 'error': '桌面窗口正在关闭'}
            dispatched = _invoke_ui_control(
                native,
                _start_capture,
                ui_thread_id=ui_tid,
                abort_check=self._is_closing_or_disposing,
                timeout=1.5,
            )
            task = holder['task'] if dispatched else None
            ms = holder['ms'] if dispatched else None
            if task is not None and ms is not None:
                deadline = time.monotonic() + 3.5
                step = 0.005
                while not getattr(task, 'IsCompleted', False):
                    if self._is_closing_or_disposing() or time.monotonic() >= deadline:
                        break
                    time.sleep(step)
                    if step < 0.02:
                        step = min(0.02, step * 2.0)
                if getattr(task, 'IsCompleted', False):
                    try:
                        if getattr(task, 'IsFaulted', False):
                            _ = getattr(task, 'Exception', None)
                        elif not getattr(task, 'IsCanceled', False):
                            ms.Position = 0
                            png_bytes = bytes(ms.ToArray())
                            method = 'webview2'
                    except Exception:
                        png_bytes = None
                    finally:
                        try:
                            ms.Dispose()
                        except Exception:
                            pass
        except Exception:
            png_bytes = None

        # 通道 B：WinForms 客户区屏幕坐标 + PIL ImageGrab 兜底
        full_img = None
        if png_bytes:
            try:
                with Image.open(io.BytesIO(png_bytes)) as opened:
                    full_img = opened.convert('RGB')
            except Exception:
                full_img = None
            finally:
                png_bytes = None

        if full_img is None:
            if self._is_closing_or_disposing():
                return {'ok': False, 'error': '桌面窗口正在关闭'}
            try:
                from System.Drawing import Point
                from PIL import ImageGrab

                geom = {}

                def _read_geom():
                    browser = getattr(native, 'browser', None)
                    control = getattr(browser, 'webview', None) or native
                    pt = control.PointToScreen(Point(0, 0))
                    sz = control.ClientSize
                    geom['left'] = int(pt.X)
                    geom['top'] = int(pt.Y)
                    geom['width'] = int(sz.Width)
                    geom['height'] = int(sz.Height)

                if not _invoke_ui_control(
                    native,
                    _read_geom,
                    ui_thread_id=ui_tid,
                    abort_check=self._is_closing_or_disposing,
                    timeout=1.5,
                ):
                    return {'ok': False, 'error': '桌面窗口正在关闭'}

                if geom.get('width', 0) > 0 and geom.get('height', 0) > 0:
                    bbox = (
                        geom['left'],
                        geom['top'],
                        geom['left'] + geom['width'],
                        geom['top'] + geom['height'],
                    )
                    grabbed = ImageGrab.grab(bbox=bbox, all_screens=True)
                    try:
                        full_img = grabbed.convert('RGB')
                    finally:
                        try:
                            grabbed.close()
                        except Exception:
                            pass
                    method = 'imagegrab'
            except Exception as exc:
                return {'ok': False, 'error': '截屏失败：' + str(exc)}

        if full_img is None:
            return {'ok': False, 'error': '未能获取窗口画面'}

        cropped = None
        try:
            img_w, img_h = full_img.size
            if img_w < 1 or img_h < 1:
                return {'ok': False, 'error': '窗口画面尺寸无效'}
            sx = (img_w / vw) if vw > 0 else 1.0
            sy = (img_h / vh) if vh > 0 else 1.0
            pad_x = 4.0 * sx
            pad_y = 4.0 * sy
            left = max(0, min(img_w - 1, int(round(rx * sx - pad_x))))
            top = max(0, min(img_h - 1, int(round(ry * sy - pad_y))))
            right = max(left + 1, min(img_w, int(round((rx + rw) * sx + pad_x))))
            bottom = max(top + 1, min(img_h, int(round((ry + rh) * sy + pad_y))))
            cropped = full_img.crop((left, top, right, bottom))

            max_side = 1600
            if max(cropped.width, cropped.height) > max_side:
                ratio = max_side / float(max(cropped.width, cropped.height))
                new_size = (max(1, int(round(cropped.width * ratio))), max(1, int(round(cropped.height * ratio))))
                resample = getattr(getattr(Image, 'Resampling', Image), 'LANCZOS', Image.LANCZOS)
                resized = cropped.resize(new_size, resample)
                cropped.close()
                cropped = resized

            out_w, out_h = cropped.width, cropped.height
            out = io.BytesIO()
            cropped.save(out, format='PNG', optimize=True)
            b64 = base64.b64encode(out.getvalue()).decode('ascii')
            return {
                'ok': True,
                'dataUrl': 'data:image/png;base64,' + b64,
                'width': out_w,
                'height': out_h,
                'method': method,
            }
        finally:
            if cropped is not None:
                try:
                    cropped.close()
                except Exception:
                    pass
            try:
                full_img.close()
            except Exception:
                pass


class CloseSaveGuard:
    """网页关闭键和系统关窗共用一个保存与关窗事务。"""
    def __init__(self, window, timeout=8.0):
        self.window = window
        self.timeout = timeout
        self._lock = threading.Lock()
        self._seq = 0
        self._receipt = None
        self._dispatching = False
        self.saving = False
        self.ready = False

    def on_closing(self):
        with self._lock:
            if self.ready or not self.window.events.loaded.is_set():
                return True
        self.request_close()
        # 原生界面线程必须继续处理脚本和 IndexedDB 回调。
        return False

    def request_close(self):
        with self._lock:
            if self.saving or self.ready:
                return {'ok': True, 'pending': True}
            if not self.window.events.loaded.is_set():
                return {'ok': False, 'error': '学习页面尚未就绪，请稍后重试。'}
            if self._dispatching:
                return {'ok': False, 'error': '学习页面还在处理上一次保存，请稍后重试。'}
            self._seq += 1
            token = self._seq
            receipt = self._receipt = Future()
            self.saving = True
            self._dispatching = True
        # 先开始限时等候，再向 WebView 派发；其同步派发本身也可能不返回。
        threading.Thread(target=self._finish, args=(token, receipt), daemon=True).start()
        threading.Thread(target=self._dispatch, args=(token, receipt), daemon=True).start()
        return {'ok': True, 'pending': True}

    def _dispatch(self, token, receipt):
        def receive(value):
            with self._lock:
                if self._receipt is receipt and not receipt.done():
                    receipt.set_result(value)

        try:
            self.window.evaluate_js(
                "(window.DesktopWindow && typeof window.DesktopWindow.flushForClose === 'function'"
                f" ? window.DesktopWindow.flushForClose({token})"
                " : Promise.resolve({ok:false,error:'退出脚本尚未载入，请刷新页面后重试。'}))",
                callback=receive,
            )
        except Exception as exc:
            print(f'[退出保存] 无法派发保存（{type(exc).__name__}）')
            receive({'ok': False, 'error': '无法与学习页面通信，请稍后重试。'})
        finally:
            with self._lock:
                self._dispatching = False

    def _finish(self, token, receipt):
        message = None
        try:
            saved = receipt.result(timeout=self.timeout)
            if not isinstance(saved, dict) or saved.get('ok') is not True or saved.get('pending'):
                reason = saved.get('error') if isinstance(saved, dict) else None
                message = '窗口已保留：' + (str(reason) if reason else '本次学习记录尚未确认保存，请稍后重试。')
                return
            with self._lock:
                self.ready = True
            # 原生事件重新进入 on_closing 时只放行，不二次刷新草稿。
            self.window.destroy()
            closed = getattr(self.window.events, 'closed', None)
            if closed is not None and not closed.wait(1.0):
                raise RuntimeError('native close did not complete')
        except FutureTimeout:
            message = '退出保存超时，窗口已保留。请稍后重试，或在设置中导出待保存数据。'
        except Exception as exc:
            print(f'[退出保存] 退出未完成（{type(exc).__name__}）')
            message = '学习记录已保存，但窗口未能关闭。请稍后重试。'
        finally:
            with self._lock:
                self._receipt = None
                self.saving = False
                if message is not None:
                    self.ready = False
            if message is not None:
                self._show_failure(token, message)

    def _show_failure(self, token, message):
        # 不在锁内等待 WebView。旧回执迟到时不得改变新一轮状态。
        try:
            self.window.evaluate_js(
                "if(window.DesktopWindow&&DesktopWindow.showCloseFailure)"
                f" DesktopWindow.showCloseFailure({token},{json.dumps(message)});"
                f"else if(window.UI) UI.toast({json.dumps(message)});"
            )
        except Exception:
            pass


_VK_0 = 0x30
_VK_R = 0x52
_VK_NUMPAD0 = 0x60
_VK_ADD = 0x6B
_VK_SUBTRACT = 0x6D
_VK_F5 = 0x74
_VK_F12 = 0x7B
_VK_OEM_PLUS = 0xBB
_VK_OEM_MINUS = 0xBD
_ZOOM_MIN = 0.5
_ZOOM_MAX = 2.5
_ZOOM_STEP = 0.1
_KEY_EVENT_DOWN_KINDS = (0, 2)  # CoreWebView2KeyEventKind.KeyDown / SystemKeyDown
_EDITABLE_CONTEXT_MENU_ALLOWLIST = frozenset({
    'undo',
    'redo',
    'cut',
    'copy',
    'paste',
    'pasteandmatchstyle',
    'delete',
    'selectall',
})

_SHORTCUT_GUARDS_LOCK = threading.Lock()
_SHORTCUT_GUARDS = {}


def _classify_desktop_shortcut(vk, ctrl, alt, shift, dev_tools_enabled=False):
    """判定虚拟键是否属于需要显式保留的桌面浏览器快捷键白名单。

    其余所有按键（特别是数位板/手写笔用的 F6/F7/F8/F9、Alt+D/E/A/T/N/S/Enter、
    Alt+Left/Right、Ctrl+Z/Y 等）一律返回 None，绝不设 Handled=True，
    在 AreBrowserAcceleratorKeysEnabled=False 下 100% 直达网页 DOM。
    """
    try:
        key = int(vk)
    except (TypeError, ValueError):
        return None
    c = bool(ctrl)
    a = bool(alt)
    s = bool(shift)
    if a:
        return None
    if c:
        if key in (_VK_OEM_PLUS, _VK_ADD):
            return 'zoom_in'
        if key in (_VK_OEM_MINUS, _VK_SUBTRACT):
            return 'zoom_out'
        if not s and key in (_VK_0, _VK_NUMPAD0):
            return 'zoom_reset'
        if key == _VK_R:
            return 'hard_reload' if s else 'reload'
        if key == _VK_F5:
            return 'hard_reload'
        return None
    if key == _VK_F5:
        return 'hard_reload' if s else 'reload'
    if key == _VK_F12 and not s and bool(dev_tools_enabled):
        return 'devtools'
    return None


def _compute_next_zoom(current, action):
    """计算手动降级路径下的目标缩放倍率，严格钳制在 [0.5, 2.5]。"""
    try:
        cur = float(current)
    except (TypeError, ValueError):
        cur = 1.0
    if not math.isfinite(cur) or cur <= 0:
        cur = 1.0
    if action == 'zoom_reset':
        return 1.0
    if action == 'zoom_in':
        return min(_ZOOM_MAX, round(cur + _ZOOM_STEP, 2))
    if action == 'zoom_out':
        return max(_ZOOM_MIN, round(cur - _ZOOM_STEP, 2))
    return cur


def _get_webview2_controller(control):
    """从 WinForms.WebView2 控件提取底层 CoreWebView2Controller。"""
    if control is None:
        return None
    controller = getattr(control, 'CoreWebView2Controller', None)
    if controller is not None:
        return controller
    try:
        from System.Reflection import BindingFlags
        clr_type = control.GetType()
        field = clr_type.GetField(
            '_coreWebView2Controller',
            BindingFlags.NonPublic | BindingFlags.Instance,
        )
        if field is not None:
            return field.GetValue(control)
    except Exception:
        pass
    return None


def _read_win32_modifiers(args=None):
    """读取当前 Ctrl / Alt / Shift 修饰键状态（优先 WinForms，回退 user32.GetKeyState）。"""
    ctrl = False
    alt = False
    shift = False
    read_ok = False
    try:
        import System.Windows.Forms as WinForms
        mods = int(WinForms.Control.ModifierKeys)
        ctrl = bool(mods & int(WinForms.Keys.Control))
        alt = bool(mods & int(WinForms.Keys.Alt))
        shift = bool(mods & int(WinForms.Keys.Shift))
        read_ok = True
    except Exception:
        pass
    if not read_ok and sys.platform == 'win32':
        try:
            import ctypes
            user32 = ctypes.windll.user32
            ctrl = bool(user32.GetKeyState(0x11) & 0x8000)
            alt = bool(user32.GetKeyState(0x12) & 0x8000)
            shift = bool(user32.GetKeyState(0x10) & 0x8000)
        except Exception:
            pass
    if args is not None:
        try:
            phys = getattr(args, 'PhysicalKeyStatus', None)
            if phys is not None and bool(getattr(phys, 'IsMenuKeyDown', 0)):
                alt = True
        except Exception:
            pass
    return (ctrl, alt, shift)


class _WebView2ShortcutGuard:
    """WebView2 快捷键白名单与浏览器手势/右键隔离守卫。

    核心策略：
    1. 全局关闭 AreBrowserAcceleratorKeysEnabled 与 IsSwipeNavigationEnabled，
       彻底根治 F7 光标浏览弹窗、F6/Alt+D 抢焦点、Alt+E 助记符菜单、
       Alt+Left/Right 与边缘滑动前进后退对数位板/笔快捷键的劫持。
    2. 在 CoreWebView2Controller.AcceleratorKeyPressed 中仅对显式白名单
       （Ctrl+=/-/0、F5/Ctrl+F5/Shift+F5、Ctrl+R/Ctrl+Shift+R、调试态 F12）
       按单键放行 IsBrowserAcceleratorKeyEnabled=True（保持 Handled=False），
       使专注模式 F5 落盘重载与草稿纸 Ctrl+0/+- 仍能先于浏览器经 DOM preventDefault() 拦截；
       旧版 Runtime 不支持单键属性时，自动降级为手动 ZoomFactor/Reload 并设 Handled=True。
    3. 右键菜单采用 CoreWebView2.ContextMenuRequested 分区策略：非可编辑区全部拦截，
       仅在输入框/文本域保留纯编辑项（撤销/重做/剪切/复制/粘贴/删除/全选），
       既不破坏输入框粘贴，也杜绝笔下键/误右键弹出 Edge 浏览器菜单；
       若事件不可用则安全降级为 AreDefaultContextMenusEnabled=False。
    """

    def __init__(self, window, modifier_getter=None):
        self._window = window
        self._modifier_getter = modifier_getter or _read_win32_modifiers
        self._ui_thread_id = None
        self._native = None
        self._control = None
        self._controller = None
        self._core = None
        self._accel_bound_controller = None
        self._accel_delegate = None
        self._keydown_bound_control = None
        self._keydown_delegate = None
        self._ctx_bound_core = None
        self._ctx_delegate = None
        self._init_bound_control = None
        self._init_delegate = None
        self._disposed_bound_native = None
        self._disposed_delegate = None
        self._degraded_logged = False

    def attach(self):
        native = getattr(self._window, 'native', None)
        if native is None:
            return False
        if getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
            return False
        self._native = native
        result = [False]

        def _apply():
            result[0] = self._apply_on_ui_thread(native)

        try:
            if not _invoke_ui_control(native, _apply, ui_thread_id=self._ui_thread_id):
                return False
        except Exception as exc:
            print(f'[桌面快捷键] 应用 WebView2 快捷键守卫失败: {exc}')
            return False
        return result[0]

    def _make_delegate(self, target_obj, fn, clr_type_name=None):
        """对真实 .NET CLR 对象构造显式委托以保证 -= 精确解绑；纯 Python 桩对象直接返回原回调。"""
        if not clr_type_name or target_obj is None or not hasattr(target_obj, 'GetType'):
            return fn
        try:
            if clr_type_name == 'EventHandler':
                from System import EventHandler
                return EventHandler(fn)
            if clr_type_name == 'KeyEventHandler':
                import System.Windows.Forms as WinForms
                return WinForms.KeyEventHandler(fn)
            from System import EventHandler
            import Microsoft.Web.WebView2.Core as WV2Core
            arg_cls = getattr(WV2Core, clr_type_name, None)
            if arg_cls is not None:
                return EventHandler[arg_cls](fn)
        except Exception:
            pass
        return fn

    def _bind_disposed(self, native):
        if self._disposed_bound_native is native:
            return
        if self._disposed_bound_native is not None and self._disposed_delegate is not None:
            try:
                self._disposed_bound_native.Disposed -= self._disposed_delegate
            except Exception:
                pass
            self._disposed_bound_native = None
            self._disposed_delegate = None
        if not hasattr(native, 'Disposed'):
            return
        try:
            delegate = self._make_delegate(native, self._on_disposed, 'EventHandler')
            native.Disposed += delegate
            self._disposed_bound_native = native
            self._disposed_delegate = delegate
        except Exception:
            pass

    def _bind_init_completed(self, control):
        if self._init_bound_control is control:
            return
        self._detach_init_completed()
        if not hasattr(control, 'CoreWebView2InitializationCompleted'):
            return
        try:
            delegate = self._make_delegate(
                control,
                self._on_core_init_completed,
                'CoreWebView2InitializationCompletedEventArgs',
            )
            control.CoreWebView2InitializationCompleted += delegate
            self._init_bound_control = control
            self._init_delegate = delegate
        except Exception:
            pass

    def _detach_init_completed(self):
        ctrl, dlg = self._init_bound_control, self._init_delegate
        self._init_bound_control = None
        self._init_delegate = None
        if ctrl is not None and dlg is not None:
            try:
                ctrl.CoreWebView2InitializationCompleted -= dlg
            except Exception:
                pass

    def _on_core_init_completed(self, _sender, args):
        self._detach_init_completed()
        if args is not None and not getattr(args, 'IsSuccess', True):
            return
        native = self._native
        if native is not None and not getattr(native, 'IsDisposed', False) and not getattr(native, 'Disposing', False):
            try:
                self._apply_on_ui_thread(native)
            except Exception:
                pass

    def _detach_accelerator(self):
        ctrl, dlg = self._accel_bound_controller, self._accel_delegate
        self._accel_bound_controller = None
        self._accel_delegate = None
        if ctrl is not None and dlg is not None:
            try:
                ctrl.AcceleratorKeyPressed -= dlg
            except Exception:
                pass

    def _detach_control_keydown(self):
        ctrl, dlg = self._keydown_bound_control, self._keydown_delegate
        self._keydown_bound_control = None
        self._keydown_delegate = None
        if ctrl is not None and dlg is not None:
            try:
                ctrl.KeyDown -= dlg
            except Exception:
                pass

    def _detach_context_menu(self):
        core, dlg = self._ctx_bound_core, self._ctx_delegate
        self._ctx_bound_core = None
        self._ctx_delegate = None
        if core is not None and dlg is not None:
            try:
                core.ContextMenuRequested -= dlg
            except Exception:
                pass

    def _apply_context_menu_policy(self, core, settings):
        """非输入区完全禁止浏览器右键菜单，仅输入框保留纯文本编辑菜单；不可用时直接禁用默认右键。"""
        if self._ctx_bound_core is core:
            try:
                settings.AreDefaultContextMenusEnabled = True
            except Exception:
                pass
            return True
        self._detach_context_menu()
        if hasattr(core, 'ContextMenuRequested'):
            try:
                delegate = self._make_delegate(
                    core,
                    self._on_context_menu_requested,
                    'CoreWebView2ContextMenuRequestedEventArgs',
                )
                core.ContextMenuRequested += delegate
                self._ctx_bound_core = core
                self._ctx_delegate = delegate
                settings.AreDefaultContextMenusEnabled = True
                return True
            except Exception:
                self._detach_context_menu()
        try:
            settings.AreDefaultContextMenusEnabled = False
        except Exception:
            pass
        return False

    def _apply_on_ui_thread(self, native):
        if native is None or getattr(native, 'IsDisposed', False) or getattr(native, 'Disposing', False):
            return False
        self._ui_thread_id = threading.get_ident()
        self._bind_disposed(native)

        browser = getattr(native, 'browser', None)
        control = getattr(browser, 'webview', None)
        if control is None or getattr(control, 'IsDisposed', False) or getattr(control, 'Disposing', False):
            return False
        self._control = control

        core = getattr(control, 'CoreWebView2', None)
        if core is None:
            self._bind_init_completed(control)
            return False
        self._detach_init_completed()
        self._core = core

        settings = getattr(core, 'Settings', None)
        if settings is not None:
            try:
                settings.AreBrowserAcceleratorKeysEnabled = False
            except Exception:
                pass
            try:
                settings.IsZoomControlEnabled = True
            except Exception:
                pass
            try:
                settings.IsSwipeNavigationEnabled = False
            except Exception:
                pass
            self._apply_context_menu_policy(core, settings)

        controller = _get_webview2_controller(control)
        self._controller = controller
        if controller is not None and hasattr(controller, 'AcceleratorKeyPressed'):
            self._detach_control_keydown()
            if self._accel_bound_controller is not controller:
                self._detach_accelerator()
                try:
                    delegate = self._make_delegate(
                        controller,
                        self._on_accelerator_key_pressed,
                        'CoreWebView2AcceleratorKeyPressedEventArgs',
                    )
                    controller.AcceleratorKeyPressed += delegate
                    self._accel_bound_controller = controller
                    self._accel_delegate = delegate
                    return True
                except Exception as exc:
                    self._detach_accelerator()
                    if not self._degraded_logged:
                        self._degraded_logged = True
                        print(f'[桌面快捷键] 绑定 AcceleratorKeyPressed 失败，转入降级模式: {exc}')
            else:
                return True

        # 降级路径：未拿到 CoreWebView2Controller 时保持浏览器加速键关闭（不劫持数位板键），
        # 并挂接 WinForms.WebView2 公开 KeyDown 事件手动恢复缩放/刷新快捷键。
        self._detach_accelerator()
        if hasattr(control, 'KeyDown'):
            if self._keydown_bound_control is not control:
                self._detach_control_keydown()
                try:
                    delegate = self._make_delegate(control, self._on_control_key_down, 'KeyEventHandler')
                    control.KeyDown += delegate
                    self._keydown_bound_control = control
                    self._keydown_delegate = delegate
                    if not self._degraded_logged:
                        self._degraded_logged = True
                        print('[桌面快捷键] 未能读取 CoreWebView2Controller，已启用 WinForms KeyDown 降级守卫。')
                    return True
                except Exception as exc:
                    self._detach_control_keydown()
                    if not self._degraded_logged:
                        self._degraded_logged = True
                        print(f'[桌面快捷键] 降级绑定失败（数位板按键隔离仍已生效）: {exc}')
                    return False
            return True

        if not self._degraded_logged:
            self._degraded_logged = True
            print('[桌面快捷键] 当前宿主不支持控制器快捷键钩子，已保持默认加速键关闭以防劫持数位板按键。')
        return False

    def _is_devtools_allowed(self):
        core = self._core
        settings = getattr(core, 'Settings', None) if core is not None else None
        return bool(getattr(settings, 'AreDevToolsEnabled', False))

    def _execute_manual_shortcut(self, action):
        """手动执行缩放/刷新/调试工具（仅用于旧版 Runtime 或降级路径）。"""
        if action in ('zoom_in', 'zoom_out', 'zoom_reset'):
            target = self._controller if self._controller is not None else self._control
            if target is None:
                return False
            try:
                cur = getattr(target, 'ZoomFactor', 1.0)
                target.ZoomFactor = _compute_next_zoom(cur, action)
                return True
            except Exception:
                if target is not self._control and self._control is not None:
                    try:
                        cur = getattr(self._control, 'ZoomFactor', 1.0)
                        self._control.ZoomFactor = _compute_next_zoom(cur, action)
                        return True
                    except Exception:
                        return False
                return False

        core = self._core
        if core is None:
            return False
        if action == 'hard_reload':
            try:
                if hasattr(core, 'CallDevToolsProtocolMethodAsync'):
                    core.CallDevToolsProtocolMethodAsync('Page.reload', '{"ignoreCache":true}')
                    return True
            except Exception:
                pass
            try:
                core.Reload()
                return True
            except Exception:
                return False
        if action == 'reload':
            try:
                core.Reload()
                return True
            except Exception:
                return False
        if action == 'devtools':
            if not self._is_devtools_allowed():
                return False
            try:
                core.OpenDevToolsWindow()
                return True
            except Exception:
                return False
        return False

    def _on_accelerator_key_pressed(self, _sender, args):
        try:
            if getattr(args, 'Handled', False):
                return
            vk = int(getattr(args, 'VirtualKey', 0))
            kind = int(getattr(args, 'KeyEventKind', 0))
            ctrl, alt, shift = self._modifier_getter(args)
            action = _classify_desktop_shortcut(
                vk,
                ctrl,
                alt,
                shift,
                dev_tools_enabled=self._is_devtools_allowed(),
            )
            if action is None:
                # 严禁设 Handled=True，确保所有数位板/笔按键与普通按键 100% 直达 DOM
                if hasattr(args, 'IsBrowserAcceleratorKeyEnabled'):
                    try:
                        args.IsBrowserAcceleratorKeyEnabled = False
                    except Exception:
                        pass
                return

            # 主路径（WebView2 Core >= 1.0.1518）：单键开启浏览器加速键，保持 Handled=False，
            # 让网页 DOM（专注模式 F5 安全刷新、草稿纸 Ctrl+0/+-）仍可优先 preventDefault()。
            if hasattr(args, 'IsBrowserAcceleratorKeyEnabled'):
                try:
                    args.IsBrowserAcceleratorKeyEnabled = True
                    return
                except Exception:
                    pass

            # 兼容降级（旧版 Runtime 不支持单键属性）：仅在 KeyDown 手动执行并设 Handled=True。
            if kind in _KEY_EVENT_DOWN_KINDS:
                if self._execute_manual_shortcut(action):
                    args.Handled = True
        except Exception:
            pass

    def _on_control_key_down(self, _sender, args):
        try:
            if getattr(args, 'Handled', False):
                return
            vk = int(getattr(args, 'KeyCode', 0)) & 0xFFFF
            ctrl = bool(getattr(args, 'Control', False))
            alt = bool(getattr(args, 'Alt', False))
            shift = bool(getattr(args, 'Shift', False))
            action = _classify_desktop_shortcut(
                vk,
                ctrl,
                alt,
                shift,
                dev_tools_enabled=self._is_devtools_allowed(),
            )
            if action is None:
                return
            if self._execute_manual_shortcut(action):
                args.Handled = True
        except Exception:
            pass

    def _on_context_menu_requested(self, _sender, args):
        try:
            if self._is_devtools_allowed():
                return
            target = getattr(args, 'ContextMenuTarget', None)
            if not bool(getattr(target, 'IsEditable', False)):
                args.Handled = True
                return
            menu_items = getattr(args, 'MenuItems', None)
            if menu_items is None:
                args.Handled = True
                return
            count = int(getattr(menu_items, 'Count', 0))
            kept = 0
            for idx in range(count - 1, -1, -1):
                item = menu_items[idx]
                name = str(getattr(item, 'Name', '') or '').strip().lower()
                if name in _EDITABLE_CONTEXT_MENU_ALLOWLIST:
                    kept += 1
                else:
                    menu_items.RemoveAt(idx)
            if kept == 0:
                args.Handled = True
        except Exception:
            try:
                args.Handled = True
            except Exception:
                pass

    def _can_touch_ui_objects(self):
        """仅在绑定时的 WinForms UI STA 线程且 InvokeRequired=False 时才允许解绑 COM/WinForms 委托。

        注意：WinForms Form/Control 在 Dispose 销毁 HWND 后，InvokeRequired 会在任意线程返回 False；
        因此必须先校验精确的 UI 线程 ID（_ui_thread_id），杜绝后台线程/MainThread 误触 COM `-=`。"""
        if self._ui_thread_id is not None and threading.get_ident() != self._ui_thread_id:
            return False
        for obj in (
            self._native,
            self._disposed_bound_native,
            self._control,
            self._keydown_bound_control,
            self._init_bound_control,
        ):
            if obj is None:
                continue
            try:
                if getattr(obj, 'InvokeRequired', False):
                    return False
            except Exception:
                return False
        return True

    def _clear_references(self):
        self._ui_thread_id = None
        self._accel_bound_controller = None
        self._accel_delegate = None
        self._keydown_bound_control = None
        self._keydown_delegate = None
        self._ctx_bound_core = None
        self._ctx_delegate = None
        self._init_bound_control = None
        self._init_delegate = None
        self._disposed_bound_native = None
        self._disposed_delegate = None
        self._native = None
        self._control = None
        self._controller = None
        self._core = None
        win = self._window
        self._window = None
        if win is not None:
            with _SHORTCUT_GUARDS_LOCK:
                if _SHORTCUT_GUARDS.get(id(win)) is self:
                    _SHORTCUT_GUARDS.pop(id(win), None)

    def _on_disposed(self, _sender, _args):
        self.detach()

    def detach(self):
        if not self._can_touch_ui_objects():
            # 绝不在非 UI 线程调用 COM/WinForms `-=`；仅清空 Python 引用并注销登记。
            self._clear_references()
            return
        self._detach_accelerator()
        self._detach_control_keydown()
        self._detach_context_menu()
        self._detach_init_completed()
        disp_native, disp_dlg = self._disposed_bound_native, self._disposed_delegate
        self._disposed_bound_native = None
        self._disposed_delegate = None
        if disp_native is not None and disp_dlg is not None:
            try:
                disp_native.Disposed -= disp_dlg
            except Exception:
                pass
        self._clear_references()


def restore_desktop_shortcuts(window):
    """隔离 WebView2 内置浏览器加速键劫持，并按白名单恢复缩放/刷新等桌面快捷键。"""
    if sys.platform != 'win32' or window is None:
        return False
    try:
        key = id(window)
        with _SHORTCUT_GUARDS_LOCK:
            guard = _SHORTCUT_GUARDS.get(key)
            if guard is None or guard._window is not window:
                guard = _WebView2ShortcutGuard(window)
                _SHORTCUT_GUARDS[key] = guard
        return guard.attach()
    except Exception:
        print('[桌面快捷键] 本次未能启用快捷键白名单守卫，其他桌面功能仍可使用。')
        return False


_EVAL_GUARDS_LOCK = threading.Lock()
_EVAL_GUARDS = {}


class _EdgeChromeEvalGuard:
    """加固 pywebview EdgeChrome.evaluate_js，杜绝关窗瞬间非守护线程卡死在 semaphore.acquire()。

    上游 pywebview 6.2.1 存在两处退出挂起风险：
      1. EdgeChrome.evaluate_js 每次新建局部 Semaphore(0)，BrowserForm.on_close 释放的
         self.browser.js_result_semaphore 从未被 evaluate_js 等待；
      2. ContinueWith 直接读 task.Result 且绑在 syncContextTaskScheduler，一旦窗口关闭导致
         Task 取消/异常或 WinForms 消息循环提前退出，semaphore 永不释放，js_bridge_call 的
         非守护线程会永久阻塞并卡死 Python 进程退出（threading._shutdown）。
    """

    def __init__(self, window, native, browser, webview_ctrl):
        self._window = window
        self._form = native
        self._browser = browser
        self._webview = webview_ctrl
        self._lock = threading.Lock()
        self._pending = set()
        self._closed = False
        self._ui_thread_id = None

    def _is_disposing(self):
        for obj in (self._form, self._webview):
            if obj is None:
                continue
            try:
                if getattr(obj, 'IsDisposed', False) or getattr(obj, 'Disposing', False):
                    return True
            except Exception:
                return True
        return False

    def cancel_pending(self):
        with self._lock:
            self._closed = True
            waiters = list(self._pending)
        for ev in waiters:
            try:
                ev.set()
            except Exception:
                pass

    def evaluate_js(self, script, parse_json):
        if self._closed or self._is_disposing():
            return None
        dispatched = threading.Event()
        cancel_ev = threading.Event()
        holder = {'task': None}
        with self._lock:
            if self._closed:
                return None
            self._pending.add(dispatched)
            self._pending.add(cancel_ev)
        try:
            def _dispatch_on_ui():
                self._ui_thread_id = threading.get_ident()
                try:
                    if self._closed or self._is_disposing():
                        return
                    if getattr(self._webview, 'CoreWebView2', None) is None:
                        return
                    # 不向 Task.ContinueWith 传递 Python 委托：窗口关闭进入 Py_FinalizeEx 时，
                    # .NET ThreadPool 回调 Python 委托会引发 0xE0434352 未处理 CLR 异常或退出死锁。
                    holder['task'] = self._webview.ExecuteScriptAsync(script)
                except Exception:
                    holder['task'] = None
                finally:
                    dispatched.set()

            if self._closed or self._is_disposing():
                return None
            if getattr(self._webview, 'InvokeRequired', False):
                from System import Action
                if hasattr(self._webview, 'BeginInvoke'):
                    self._webview.BeginInvoke(Action(_dispatch_on_ui))
                    step = 0.002
                    while not dispatched.wait(step):
                        if self._closed or self._is_disposing():
                            return None
                        if step < 0.02:
                            step = min(0.02, step * 2.0)
                else:
                    self._webview.Invoke(Action(_dispatch_on_ui))
            else:
                # 句柄已销毁时 InvokeRequired 也会在后台线程返回 False；仅当确实在 UI 线程或句柄存在时直接执行
                if self._ui_thread_id is not None and threading.get_ident() != self._ui_thread_id:
                    return None
                if not getattr(self._webview, 'IsHandleCreated', True):
                    return None
                _dispatch_on_ui()

            if self._closed or self._is_disposing():
                return None
            task = holder['task']
            if task is None:
                return None

            step = 0.002
            while not getattr(task, 'IsCompleted', False):
                if self._closed or self._is_disposing():
                    return None
                if cancel_ev.wait(step):
                    return None
                if step < 0.02:
                    step = min(0.02, step * 2.0)

            if self._closed or self._is_disposing():
                return None
            if getattr(task, 'IsFaulted', False):
                _ = getattr(task, 'Exception', None)
                return None
            if getattr(task, 'IsCanceled', False):
                return None

            raw = task.Result
            if raw is None:
                return None
            decoded = json.loads(raw)
            if parse_json and decoded is not None:
                try:
                    return json.loads(decoded)
                except Exception:
                    return decoded
            return decoded
        except Exception:
            return None
        finally:
            with self._lock:
                self._pending.discard(dispatched)
                self._pending.discard(cancel_ev)


def harden_edgechrome_evaluate_js(window):
    """幂等加固 EdgeChrome.evaluate_js，使窗口关闭时在途脚本调用立刻安全返回而不阻塞退出。"""
    if sys.platform != 'win32' or window is None:
        return None
    native = getattr(window, 'native', None)
    browser = getattr(native, 'browser', None) if native is not None else None
    webview_ctrl = getattr(browser, 'webview', None) if browser is not None else None
    if browser is None or webview_ctrl is None:
        return None
    if not hasattr(webview_ctrl, 'ExecuteScriptAsync') or not hasattr(browser, 'evaluate_js'):
        return None
    key = id(window)
    with _EVAL_GUARDS_LOCK:
        existing = _EVAL_GUARDS.get(key)
        if existing is not None and existing._browser is browser:
            return existing
        guard = _EdgeChromeEvalGuard(window, native, browser, webview_ctrl)
        browser.evaluate_js = guard.evaluate_js
        _EVAL_GUARDS[key] = guard
        return guard


def cancel_pending_evals(window):
    """在窗口已关闭后唤醒所有在途 evaluate_js 等待者并注销登记（纯 Python，不触碰 COM/WinForms）。"""
    if window is None:
        return
    with _EVAL_GUARDS_LOCK:
        guard = _EVAL_GUARDS.pop(id(window), None)
    if guard is not None:
        guard.cancel_pending()


def main():
    print("==================================================")
    print("  高考英语 AI 学习系统 · 桌面客户端启动中...")
    print("==================================================")

    # 1. 执行历史数据平滑迁移（已迁移时 O(1) 短路跳过目录扫描）
    try:
        _maybe_run_initial_migration(PROFILE_DIR)
    except Exception as e:
        print(f"[数据迁移提示] 自动迁移出现跳过项: {e}")

    # 2. 并行启动本地 HTTP 服务与加载 WebView2 壳（消除 import ai_server 与 import webview 的串行等待）
    port = 8899
    host = '127.0.0.1'
    bind_host = '0.0.0.0'
    app_url = f'http://{host}:{port}/'
    health_url = f'http://{host}:{port}/api/health'

    server_holder = {'instance': None}
    server_ready = threading.Event()

    def _boot_local_server():
        try:
            srv_mod = _load_ai_server()
            if not is_port_in_use(port, host):
                print(f"[后台服务] 正在初始化本地服务 0.0.0.0:{port}（桌面端仅限本机访问，局域网仅开放只读手机同步）...")
                srv_mod.CFG.load_saved()
                inst = None
                for candidate_host in (bind_host, host):
                    try:
                        inst = srv_mod.ThreadingHTTPServer((candidate_host, port), srv_mod.Handler)
                        inst.daemon_threads = True
                        if candidate_host != bind_host:
                            print(f"[后台服务] 局域网监听 0.0.0.0:{port} 不可用，已自动回退为仅本机回环 {candidate_host}:{port}。")
                        break
                    except OSError as bind_err:
                        if is_app_server_healthy(health_url, timeout=1.0):
                            print(f"[后台服务] 检测到并发启动的本机服务: {app_url}，将直接复用。")
                            inst = None
                            break
                        if candidate_host == host:
                            print(f"[错误] 绑定端口 {port} 失败: {bind_err}")
                if inst is not None:
                    server_holder['instance'] = inst
                    server_thread = threading.Thread(target=inst.serve_forever, kwargs={'poll_interval': 0.25}, daemon=True)
                    server_thread.start()
            else:
                if is_app_server_healthy(health_url, timeout=1.5):
                    print(f"[后台服务] 检测到已存在运行中的本地服务: {app_url}，将直接复用。")
                else:
                    print(f"[警告] 端口 {port} 已被其他程序占用（未通过本系统 /api/health 校验），页面可能无法正常载入，请先释放端口 {port} 后重试。")
        finally:
            server_ready.set()

    threading.Thread(target=_boot_local_server, name='local-http-boot', daemon=True).start()

    # 主线程同时加载 pywebview（与后台导入/绑定 HTTP 服务重叠执行）
    wv = _load_webview()
    server_ready.wait(timeout=4.0)
    server_instance = server_holder['instance']

    # 3. 创建桌面端原生应用窗口（山岚晴空底色对齐开屏首帧，避免启动瞬间的白屏/黑屏闪烁）
    api = DesktopApi(fullscreen=True)
    window = wv.create_window(
        title='高考 AI 备考系统',
        url=app_url,
        js_api=api,
        width=1320,
        height=880,
        min_size=(1024, 680),
        fullscreen=True,
        background_color='#e2e9e7',
        text_select=True,
        zoomable=True
    )
    api._window = window
    api._fullscreen = True

    def _on_window_ready():
        api.bind_window(window)
        harden_edgechrome_evaluate_js(window)
        restore_desktop_shortcuts(window)

    if hasattr(window.events, 'shown'):
        window.events.shown += _on_window_ready
    window.events.loaded += _on_window_ready

    cleanup_lock = threading.Lock()
    cleaned_up = {'done': False}

    def _cleanup_shortcut_guard():
        with _SHORTCUT_GUARDS_LOCK:
            guard = _SHORTCUT_GUARDS.pop(id(window), None)
        if guard is not None:
            try:
                guard.detach()
            except Exception:
                pass

    def _cleanup_resources():
        with cleanup_lock:
            if cleaned_up['done']:
                return
            cleaned_up['done'] = True
        if server_instance is not None:
            try:
                server_instance.shutdown()
                server_instance.server_close()
                print("[后台服务] 服务端口已安全释放。")
            except Exception as e:
                print(f"[退出异常] {e}")
        for mod_name in ('chinese_requests', 'server.chinese_requests'):
            mod = sys.modules.get(mod_name)
            journal = getattr(mod, '_JOURNAL', None) if mod is not None else None
            if journal is not None:
                try:
                    journal.close()
                except Exception:
                    pass

    def on_closed():
        # 注意：on_closed 在 pywebview 后台线程执行，与 UI 线程 FormClosed/_shutdown/Disposed 并发，
        # 严禁在此跨线程解绑 WebView2/WinForms 委托；快捷键守卫由 UI 线程 native.Disposed 解绑，
        # 并在 wv.start() 返回后的 finally 中兜底清理引用。
        cancel_pending_evals(window)
        print("\n[退出处理] 窗口已关闭，正在清理后台资源...")
        _cleanup_resources()

    close_save_guard = CloseSaveGuard(window)
    api._close_guard = close_save_guard
    window.events.closing += close_save_guard.on_closing
    window.events.closed += on_closed

    # 4. 启动 pywebview 运行时（禁用 private_mode 保证数据持续存盘）
    icon_to_use = ICON_ICO if os.path.exists(ICON_ICO) else (ICON_PNG if os.path.exists(ICON_PNG) else None)
    
    try:
        wv.start(
            storage_path=PROFILE_DIR,
            private_mode=False,
            icon=icon_to_use
        )
    finally:
        cancel_pending_evals(window)
        _cleanup_shortcut_guard()
        _cleanup_resources()


if __name__ == '__main__':
    main()
