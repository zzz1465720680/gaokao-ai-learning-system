#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_app.py — 使用 PyInstaller 打包高考英语 AI 学习系统为独立 Windows 桌面程序 (.exe)
"""

import os
import sys
import subprocess
import shutil

ROOT = os.path.dirname(os.path.abspath(__file__))


def check_and_install_pyinstaller():
    try:
        import PyInstaller
        print("[环境检查] PyInstaller 已安装。")
        return True
    except ImportError:
        print("[环境检查] 正在安装 pyinstaller...")
        ret = subprocess.call([sys.executable, '-m', 'pip', 'install', 'pyinstaller'])
        return ret == 0


def build():
    if not check_and_install_pyinstaller():
        print("[错误] PyInstaller 安装失败，请手动执行 pip install pyinstaller")
        return

    icon_path = os.path.join(ROOT, 'assets', 'icon.ico')
    
    # 待打包入 exe 内部的静态与代码资源（严禁打包 server/data 下的密钥、Profile、备份与截图）
    add_datas = [
        ('index.html', '.'),
        ('css', 'css'),
        ('js', 'js'),
        ('assets', 'assets'),
    ]
    server_hidden_imports = []
    server_dir = os.path.join(ROOT, 'server')
    if os.path.isdir(server_dir):
        for name in sorted(os.listdir(server_dir)):
            full = os.path.join(server_dir, name)
            if name.endswith('.py') and os.path.isfile(full):
                add_datas.append((os.path.join('server', name), 'server'))
                stem = name[:-3]
                if stem not in ('__init__', 'mock_ai_server'):
                    server_hidden_imports.append('--hidden-import=server.' + stem)
                    server_hidden_imports.append('--hidden-import=' + stem)
    for tool_rel in (
        os.path.join('tools', '__init__.py'),
        os.path.join('tools', 'migrate_browser_data.py'),
    ):
        if os.path.isfile(os.path.join(ROOT, tool_rel)):
            add_datas.append((tool_rel, 'tools'))

    cmd = [
        sys.executable, '-m', 'PyInstaller',
        '--noconfirm',
        '--windowed',                 # 无黑色控制台
        '--name=高考英语AI学习系统',
        *server_hidden_imports,
        '--hidden-import=PIL.Image',
        '--hidden-import=PIL.ImageGrab',
    ]

    if os.path.exists(icon_path):
        cmd.extend(['--icon', icon_path])

    for src, dst in add_datas:
        abs_src = os.path.join(ROOT, src)
        if os.path.exists(abs_src):
            cmd.extend(['--add-data', f'{abs_src}{os.pathsep}{dst}'])

    cmd.append(os.path.join(ROOT, 'desktop_launcher.py'))

    print("==================================================")
    print("  开始打包桌面程序...")
    print("  命令:", " ".join(cmd))
    print("==================================================")

    res = subprocess.call(cmd, cwd=ROOT)
    if res == 0:
        print("\n==================================================")
        print("  打包完成！可执行程序输出目录：")
        print(f"  {os.path.join(ROOT, 'dist', '高考英语AI学习系统')}")
        print("==================================================")
    else:
        print("\n[错误] 打包过程出现异常，返回码:", res)


if __name__ == '__main__':
    build()
