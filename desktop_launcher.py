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

from concurrent.futures import Future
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


# 注：公开版已因隐私考虑剥离个人本地网关自动拉起逻辑。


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
        self._saved_state = None
        self._saved_style = None
        self._saved_size = None
        self._saved_location = None

    def _native(self):
        return getattr(self._window, 'native', None)

    def has_native(self):
        return sys.platform == 'win32' and self._native() is not None

    def attach(self):
        if self._hooked or not self.has_native():
            return False
        native = self._native()
        try:
            from System import Action
            import System.Windows.Forms as WinForms

            def _bind():
                if self._hooked:
                    return
                self._hooked = True
                # 首次建立前记录 pywebview 预先保存的还原尺寸
                self._snapshot_from_native(native, WinForms)
                native.Activated += self._on_activated
                native.SizeChanged += self._on_size_changed
                native.Disposed += self._on_disposed
                if self._desired:
                    self._apply_ui(True, force=True)

            native.Invoke(Action(_bind))
            return True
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
        if self._recheck_timer is not None:
            try:
                self._recheck_timer.Stop()
                self._recheck_timer.Dispose()
            except Exception:
                pass
            self._recheck_timer = None

    def _on_activated(self, _sender, _args):
        if not self._desired or self._applying:
            return
        native = self._native()
        if native is not None:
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
        if native is None:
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
        if native is None:
            return
        try:
            import System.Windows.Forms as WinForms
            if self._recheck_timer is None:
                timer = WinForms.Timer()
                timer.Tick += self._on_recheck_tick
                self._recheck_timer = timer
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
        if native is not None:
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
        result = [self._desired]
        try:
            from System import Action
            import System.Windows.Forms as WinForms

            def _check():
                result[0] = self._matches_screen_fullscreen(native, WinForms)

            if getattr(native, 'InvokeRequired', False):
                native.Invoke(Action(_check))
            else:
                _check()
        except Exception:
            pass
        return result[0]

    def set_fullscreen(self, enabled, force=False):
        target = bool(enabled)
        self._desired = target
        native = self._native()
        if native is None:
            return False
        try:
            from System import Action

            def _run():
                self._apply_ui(target, force=force)

            if getattr(native, 'InvokeRequired', False):
                native.Invoke(Action(_run))
            else:
                _run()
            return True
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
            return
        native = self._native()
        if native is None:
            return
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
                        return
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
                user32.SetWindowPos(wintypes.HWND(hwnd), wintypes.HWND(0), b.X, b.Y, b.Width, b.Height, flags)
        except Exception:
            pass
        finally:
            self._applying = False


class DesktopApi:
    """供前端调用的原生桌面接口"""
    def __init__(self, fullscreen=True):
        self._window = None
        self._fullscreen = bool(fullscreen)
        self._fullscreen_lock = threading.Lock()
        self._win32_fs = None

    def bind_window(self, window):
        self._window = window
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
            try:
                if self._has_win32_helper():
                    helper = self._ensure_win32_helper()
                    actual = helper.is_actually_fullscreen()
                    # 若当前逻辑全屏但 Win 键已打断原生全屏，优先恢复全屏而非反向退出
                    if self._fullscreen and not actual:
                        target = True
                    else:
                        target = not self._fullscreen
                    if helper.set_fullscreen(target, force=True):
                        self._fullscreen = target
                        return {'ok': True, 'fullscreen': self._fullscreen}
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
            if self._has_win32_helper():
                helper = self._ensure_win32_helper()
                actual = helper.is_actually_fullscreen()
                if target == self._fullscreen and actual == target:
                    return {'ok': True, 'fullscreen': self._fullscreen}
                try:
                    if helper.set_fullscreen(target, force=True):
                        self._fullscreen = target
                        return {'ok': True, 'fullscreen': self._fullscreen}
                except Exception:
                    return {'ok': False, 'error': '全屏切换失败，请稍后重试'}
            if target == self._fullscreen:
                return {'ok': True, 'fullscreen': self._fullscreen}
            try:
                self._window.toggle_fullscreen()
                self._fullscreen = target
                return {'ok': True, 'fullscreen': self._fullscreen}
            except Exception:
                return {'ok': False, 'error': '全屏切换失败，请稍后重试'}

    def close_app(self):
        if self._window is None:
            return {'ok': False, 'error': '桌面窗口尚未就绪'}
        try:
            self._window.destroy()
            return {'ok': True}
        except Exception as e:
            return {'ok': False, 'error': str(e) or '关闭窗口失败，请稍后重试'}

    def get_system_info(self):
        fs = self._fullscreen
        if self._has_win32_helper() and self._win32_fs is not None:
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

        native = self._window.native
        png_bytes = None
        method = ''

        # 通道 A：WebView2 CoreWebView2.CapturePreviewAsync（零窗口遮挡、无 DPI 错位）
        try:
            from System import Action
            from System.IO import MemoryStream

            done_ev = threading.Event()
            holder = {'bytes': None, 'error': None}

            def _start_capture():
                ms = None
                transferred = False
                try:
                    browser = getattr(native, 'browser', None)
                    control = getattr(browser, 'webview', None)
                    core = getattr(control, 'CoreWebView2', None)
                    if core is None:
                        holder['error'] = 'CoreWebView2 尚未初始化'
                        done_ev.set()
                        return
                    from Microsoft.Web.WebView2.Core import CoreWebView2CapturePreviewImageFormat
                    ms = MemoryStream()
                    task = core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, ms)
                    awaiter = task.GetAwaiter()

                    def _on_complete():
                        try:
                            awaiter.GetResult()
                            ms.Position = 0
                            holder['bytes'] = bytes(ms.ToArray())
                        except Exception as inner_exc:
                            holder['error'] = str(inner_exc)
                        finally:
                            try:
                                ms.Dispose()
                            except Exception:
                                pass
                            done_ev.set()

                    if awaiter.IsCompleted:
                        transferred = True
                        _on_complete()
                    else:
                        awaiter.OnCompleted(Action(_on_complete))
                        transferred = True
                except Exception as inner_exc:
                    if ms is not None and not transferred:
                        try:
                            ms.Dispose()
                        except Exception:
                            pass
                    holder['error'] = str(inner_exc)
                    done_ev.set()

            if getattr(native, 'InvokeRequired', False):
                native.Invoke(Action(_start_capture))
            else:
                _start_capture()

            if done_ev.wait(3.5) and holder['bytes']:
                png_bytes = holder['bytes']
                method = 'webview2'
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
            try:
                from System import Action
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

                if getattr(native, 'InvokeRequired', False):
                    native.Invoke(Action(_read_geom))
                else:
                    _read_geom()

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
    """收到本次保存成功的回执后，才允许桌面窗口关闭。"""
    def __init__(self, window, timeout=8.0):
        self.window = window
        self.timeout = timeout
        self._lock = threading.Lock()
        self.saving = False
        self.ready = False

    def on_closing(self):
        with self._lock:
            if self.ready or not self.window.events.loaded.is_set():
                return True
            should_start = not self.saving
            if should_start:
                self.saving = True
        if should_start:
            threading.Thread(target=self._flush, daemon=True).start()
        # 原生界面线程需要继续处理脚本和数据库的回调。
        return False

    def _flush(self):
        # 脚本派发返回时，草稿和学习记录可能仍在写入。每次关窗只等自己的回执。
        receipt = Future()
        notice = '学习记录尚未确认保存，窗口已保留。请稍后重试关闭，或在设置中导出待保存数据。'

        def receive(value):
            if not receipt.done():
                receipt.set_result(value)

        try:
            self.window.evaluate_js(
                "(async function(){"
                "var dr={ok:true};"
                "if(window.PageLifecycle&&typeof PageLifecycle.flushAllDraftsAsync==='function'){dr=await PageLifecycle.flushAllDraftsAsync();}"
                "else if(window.PageLifecycle&&typeof PageLifecycle.flushAllDrafts==='function'){dr=PageLifecycle.flushAllDrafts();}"
                "else{"
                "try{if(window.FocusMode&&typeof FocusMode.flushNotes==='function')FocusMode.flushNotes();}catch(e){}"
                "try{if(window.Scratchpad&&typeof Scratchpad.flushSave==='function')Scratchpad.flushSave();}catch(e){}"
                "}"
                "if(dr&&dr.ok===false)return {ok:false,pending:true,error:dr.error||'草稿落盘失败'};"
                "if(!window.Store)return {ok:true,pending:false};"
                "try{return await Store.flush({waitMobileSync:true,reason:'close'});}catch(e){return {ok:false,pending:true,error:String(e)};}})()",
                callback=receive,
            )
            saved = receipt.result(timeout=self.timeout)
            if isinstance(saved, dict) and saved.get('ok') is True and not saved.get('pending'):
                with self._lock:
                    self.ready = True
                notice = '学习记录已保存，但窗口未能关闭。请稍后重试。'
                self.window.destroy()
                return
        except Exception as exc:
            # 原生关窗失败时，用户还会继续编辑，不能沿用上一次的放行状态。
            with self._lock:
                self.ready = False
            print(f'[退出保存] {notice}（{type(exc).__name__}）')
        finally:
            with self._lock:
                self.saving = False

        try:
            self.window.evaluate_js(f"if(window.UI) UI.toast('{notice}');")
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
            if getattr(native, 'InvokeRequired', False):
                from System import Action
                native.Invoke(Action(_apply))
            else:
                _apply()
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
        if self._init_bound_control is not None and self._init_delegate is not None:
            try:
                self._init_bound_control.CoreWebView2InitializationCompleted -= self._init_delegate
            except Exception:
                pass
        self._init_bound_control = None
        self._init_delegate = None

    def _on_core_init_completed(self, _sender, args):
        self._detach_init_completed()
        if args is not None and not getattr(args, 'IsSuccess', True):
            return
        native = self._native
        if native is not None and not getattr(native, 'IsDisposed', False):
            try:
                self._apply_on_ui_thread(native)
            except Exception:
                pass

    def _detach_accelerator(self):
        if self._accel_bound_controller is not None and self._accel_delegate is not None:
            try:
                self._accel_bound_controller.AcceleratorKeyPressed -= self._accel_delegate
            except Exception:
                pass
        self._accel_bound_controller = None
        self._accel_delegate = None

    def _detach_control_keydown(self):
        if self._keydown_bound_control is not None and self._keydown_delegate is not None:
            try:
                self._keydown_bound_control.KeyDown -= self._keydown_delegate
            except Exception:
                pass
        self._keydown_bound_control = None
        self._keydown_delegate = None

    def _detach_context_menu(self):
        if self._ctx_bound_core is not None and self._ctx_delegate is not None:
            try:
                self._ctx_bound_core.ContextMenuRequested -= self._ctx_delegate
            except Exception:
                pass
        self._ctx_bound_core = None
        self._ctx_delegate = None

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
        self._bind_disposed(native)

        browser = getattr(native, 'browser', None)
        control = getattr(browser, 'webview', None)
        if control is None:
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

    def _on_disposed(self, _sender, _args):
        self.detach()

    def detach(self):
        self._detach_accelerator()
        self._detach_control_keydown()
        self._detach_context_menu()
        self._detach_init_completed()
        if self._disposed_bound_native is not None and self._disposed_delegate is not None:
            try:
                self._disposed_bound_native.Disposed -= self._disposed_delegate
            except Exception:
                pass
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

    # 注：公开版已因隐私考虑剥离个人本地网关自动拉起逻辑。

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
        restore_desktop_shortcuts(window)

    if hasattr(window.events, 'shown'):
        window.events.shown += _on_window_ready
    window.events.loaded += _on_window_ready

    cleanup_lock = threading.Lock()
    cleaned_up = {'done': False}

    def _cleanup_resources():
        with cleanup_lock:
            if cleaned_up['done']:
                return
            cleaned_up['done'] = True
        with _SHORTCUT_GUARDS_LOCK:
            guard = _SHORTCUT_GUARDS.pop(id(window), None)
        if guard is not None:
            try:
                guard.detach()
            except Exception:
                pass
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
        print("\n[退出处理] 窗口已关闭，正在清理后台资源...")
        _cleanup_resources()

    close_save_guard = CloseSaveGuard(window)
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
        _cleanup_resources()


if __name__ == '__main__':
    main()
