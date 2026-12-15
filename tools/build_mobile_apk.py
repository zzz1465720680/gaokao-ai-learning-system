#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_mobile_apk.py — 一键构建并签名手机端只读伴侣 Android APK。

步骤：
  1. 调用 build_mobile_catalog.py 生成最新轻量课程目录 mobile/www/js/mobileCatalog.js
  2. 检查本机 JDK 17 + Android SDK (platforms;android-34 + build-tools;34.0.0)；
     若缺失则在 .dsh-tmp/android-toolchain/ 自动配置便携版，不污染系统与仓库
  3. 使用 aapt2 -> javac -> d8 -> zipalign -> apksigner 编译并签名生成：
     dist/高考备考伴侣-v1.0.apk

用法（仓库根目录，Windows 一律加 -X utf8）：
  python -X utf8 tools/build_mobile_apk.py
"""

import json
import os
import shutil
import subprocess
import sys
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MOBILE_DIR = ROOT / 'mobile'
WWW_DIR = MOBILE_DIR / 'www'
ANDROID_DIR = MOBILE_DIR / 'android'
TOOLCHAIN_DIR = ROOT / '.dsh-tmp' / 'android-toolchain'
BUILD_DIR = ROOT / '.dsh-tmp' / 'android-build'
DIST_DIR = ROOT / 'dist'
APK_OUT = DIST_DIR / '高考备考伴侣-v1.0.apk'

ADOPTIUM_API = 'https://api.adoptium.net/v3/assets/latest/17/hotspot?os=windows&architecture=x64&image_type=jdk'
CMDLINE_TOOLS_URL = 'https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip'

sys.path.insert(0, str(ROOT / 'tools'))
import build_mobile_catalog  # noqa: E402


def _download(url, dest: Path):
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.is_file() and dest.stat().st_size > 1024 * 1024:
        return
    print('[下载] %s -> %s' % (url, dest.name))
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=120) as resp, open(dest, 'wb') as f:
        while True:
            chunk = resp.read(256 * 1024)
            if not chunk:
                break
            f.write(chunk)


def _find_or_install_jdk() -> Path:
    for env_key in ('JAVA_HOME', 'JDK_HOME'):
        val = os.environ.get(env_key)
        if val and (Path(val) / 'bin' / 'javac.exe').is_file():
            return Path(val)
    javac_in_path = shutil.which('javac')
    if javac_in_path:
        return Path(javac_in_path).resolve().parent.parent

    jdk_root = TOOLCHAIN_DIR / 'jdk17'
    for cand in sorted(jdk_root.glob('*')) if jdk_root.is_dir() else []:
        if (cand / 'bin' / 'javac.exe').is_file():
            return cand

    print('[工具链] 未检测到 JDK，正在获取便携版 OpenJDK 17…')
    req = urllib.request.Request(ADOPTIUM_API, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=30) as resp:
        assets = json.loads(resp.read().decode('utf-8'))
    pkg = assets[0]['binary']['package']
    zip_path = TOOLCHAIN_DIR / pkg['name']
    _download(pkg['link'], zip_path)
    print('[解压] %s' % zip_path.name)
    jdk_root.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path, 'r') as zf:
        zf.extractall(jdk_root)
    for cand in sorted(jdk_root.glob('*')):
        if (cand / 'bin' / 'javac.exe').is_file():
            return cand
    raise RuntimeError('未能找到解压后的 javac.exe')


def _find_or_install_sdk(jdk_home: Path) -> Path:
    for env_key in ('ANDROID_HOME', 'ANDROID_SDK_ROOT'):
        val = os.environ.get(env_key)
        if val and (Path(val) / 'platforms' / 'android-34' / 'android.jar').is_file():
            return Path(val)

    sdk_root = TOOLCHAIN_DIR / 'android-sdk'
    android_jar = sdk_root / 'platforms' / 'android-34' / 'android.jar'
    build_tools_dir = sdk_root / 'build-tools' / '34.0.0'
    if android_jar.is_file() and (build_tools_dir / 'aapt2.exe').is_file():
        return sdk_root

    cmdline_latest = sdk_root / 'cmdline-tools' / 'latest'
    sdkmanager = cmdline_latest / 'bin' / 'sdkmanager.bat'
    if not sdkmanager.is_file():
        print('[工具链] 正在获取 Android Command-Line Tools…')
        zip_path = TOOLCHAIN_DIR / 'commandlinetools-win.zip'
        _download(CMDLINE_TOOLS_URL, zip_path)
        extract_tmp = TOOLCHAIN_DIR / 'cmdline-extract'
        if extract_tmp.exists():
            shutil.rmtree(extract_tmp)
        with zipfile.ZipFile(zip_path, 'r') as zf:
            zf.extractall(extract_tmp)
        cmdline_latest.parent.mkdir(parents=True, exist_ok=True)
        if cmdline_latest.exists():
            shutil.rmtree(cmdline_latest)
        shutil.move(str(extract_tmp / 'cmdline-tools'), str(cmdline_latest))
        shutil.rmtree(extract_tmp, ignore_errors=True)

    print('[SDK] 正在安装 platforms;android-34 与 build-tools;34.0.0…')
    env = os.environ.copy()
    env['JAVA_HOME'] = str(jdk_home)
    env['PATH'] = str(jdk_home / 'bin') + os.pathsep + env.get('PATH', '')
    env['ANDROID_SDK_HOME'] = str(TOOLCHAIN_DIR / 'android-home')

    # Accept licenses first
    yes_input = ('y\n' * 30).encode('ascii')
    subprocess.run(
        [str(sdkmanager), '--sdk_root=' + str(sdk_root), '--licenses'],
        input=yes_input,
        env=env,
        check=False,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    res = subprocess.run(
        [str(sdkmanager), '--sdk_root=' + str(sdk_root), 'platforms;android-34', 'build-tools;34.0.0'],
        input=yes_input,
        env=env,
        check=True,
    )
    if res.returncode != 0 or not android_jar.is_file():
        raise RuntimeError('Android SDK 组件安装失败')
    return sdk_root


def _run(cmd, env=None, cwd=None):
    res = subprocess.run(
        [str(c) for c in cmd],
        env=env,
        cwd=str(cwd) if cwd else None,
        capture_output=True,
        text=True,
        encoding='utf-8',
        errors='replace',
    )
    if res.returncode != 0:
        raise RuntimeError(
            '命令执行失败 (%d): %s\nSTDOUT:\n%s\nSTDERR:\n%s'
            % (res.returncode, ' '.join(str(c) for c in cmd), res.stdout, res.stderr)
        )
    return res


def build_apk():
    print('=' * 68)
    print('构建手机端只读状态伴侣 Android APK')
    print('=' * 68)

    # 1. 构建最新课程目录
    build_mobile_catalog.main()

    # 2. 准备图标与工具链
    icon_src = ROOT / 'assets' / 'icon.png'
    icon_dst = ANDROID_DIR / 'res' / 'drawable' / 'ic_launcher.png'
    icon_dst.parent.mkdir(parents=True, exist_ok=True)
    if icon_src.is_file():
        shutil.copy2(icon_src, icon_dst)

    jdk_home = _find_or_install_jdk()
    sdk_root = _find_or_install_sdk(jdk_home)
    bt = sdk_root / 'build-tools' / '34.0.0'
    android_jar = sdk_root / 'platforms' / 'android-34' / 'android.jar'
    aapt2 = bt / 'aapt2.exe'
    d8 = bt / 'd8.bat'
    zipalign = bt / 'zipalign.exe'
    apksigner = bt / 'apksigner.bat'
    javac = jdk_home / 'bin' / 'javac.exe'
    keytool = jdk_home / 'bin' / 'keytool.exe'

    env = os.environ.copy()
    env['JAVA_HOME'] = str(jdk_home)
    env['PATH'] = str(jdk_home / 'bin') + os.pathsep + env.get('PATH', '')

    # 3. 清理并准备中间构建目录
    if BUILD_DIR.exists():
        shutil.rmtree(BUILD_DIR)
    gen_dir = BUILD_DIR / 'gen'
    obj_dir = BUILD_DIR / 'obj'
    res_zip = BUILD_DIR / 'res.zip'
    assets_dir = BUILD_DIR / 'assets'
    classes_dir = BUILD_DIR / 'classes'
    dex_dir = BUILD_DIR / 'dex'
    for d in (gen_dir, obj_dir, assets_dir, classes_dir, dex_dir):
        d.mkdir(parents=True, exist_ok=True)

    shutil.copytree(WWW_DIR, assets_dir / 'www')

    print('[1/5] aapt2 编译资源…')
    res_rel = os.path.relpath(ANDROID_DIR / 'res', ROOT)
    res_zip_rel = os.path.relpath(res_zip, ROOT)
    android_jar_rel = os.path.relpath(android_jar, ROOT)
    manifest_rel = os.path.relpath(ANDROID_DIR / 'AndroidManifest.xml', ROOT)
    assets_rel = os.path.relpath(assets_dir, ROOT)
    gen_rel = os.path.relpath(gen_dir, ROOT)
    unaligned_rel = os.path.relpath(BUILD_DIR / 'unaligned.apk', ROOT)
    aligned_rel = os.path.relpath(BUILD_DIR / 'aligned.apk', ROOT)
    signed_rel = os.path.relpath(BUILD_DIR / 'signed.apk', ROOT)

    _run([aapt2, 'compile', '--dir', res_rel, '-o', res_zip_rel], env=env, cwd=ROOT)

    print('[2/5] aapt2 链接资源与 assets…')
    _run([
        aapt2, 'link',
        '-o', unaligned_rel,
        '-I', android_jar_rel,
        '--manifest', manifest_rel,
        '-A', assets_rel,
        '--java', gen_rel,
        '--min-sdk-version', '24',
        '--target-sdk-version', '34',
        '-R', res_zip_rel,
        '--auto-add-overlay',
    ], env=env, cwd=ROOT)

    print('[3/5] javac 编译 Java 源码…')
    java_files = [
        os.path.relpath(p, ROOT)
        for p in list((ANDROID_DIR / 'src').rglob('*.java')) + list(gen_dir.rglob('*.java'))
    ]
    _run([
        javac,
        '-encoding', 'UTF-8',
        '-source', '8',
        '-target', '8',
        '-Xlint:-options',
        '-bootclasspath', android_jar_rel,
        '-d', os.path.relpath(classes_dir, ROOT),
    ] + java_files, env=env, cwd=ROOT)

    print('[4/5] d8 生成 classes.dex 并打包…')
    class_files = [os.path.relpath(p, ROOT) for p in classes_dir.rglob('*.class')]
    _run([d8, '--min-api', '24', '--lib', android_jar_rel, '--output', os.path.relpath(dex_dir, ROOT)] + class_files, env=env, cwd=ROOT)
    with zipfile.ZipFile(BUILD_DIR / 'unaligned.apk', 'a', compression=zipfile.ZIP_DEFLATED) as zf:
        zf.write(dex_dir / 'classes.dex', 'classes.dex')

    print('[5/5] zipalign 对齐并签名 APK…')
    _run([zipalign, '-p', '-f', '4', unaligned_rel, aligned_rel], env=env, cwd=ROOT)

    keystore = TOOLCHAIN_DIR / 'debug.keystore'
    keystore_rel = os.path.relpath(keystore, ROOT)
    if not keystore.is_file():
        _run([
            keytool, '-genkeypair',
            '-keystore', keystore_rel,
            '-storepass', 'android',
            '-keypass', 'android',
            '-alias', 'androiddebugkey',
            '-keyalg', 'RSA',
            '-keysize', '2048',
            '-validity', '10000',
            '-dname', 'CN=GaokaoStudyCompanion,O=Gaokao,C=CN',
        ], env=env, cwd=ROOT)

    DIST_DIR.mkdir(parents=True, exist_ok=True)
    _run([
        apksigner, 'sign',
        '--ks', keystore_rel,
        '--ks-pass', 'pass:android',
        '--ks-key-alias', 'androiddebugkey',
        '--key-pass', 'pass:android',
        '--out', signed_rel,
        aligned_rel,
    ], env=env, cwd=ROOT)

    _run([apksigner, 'verify', '--verbose', signed_rel], env=env, cwd=ROOT)
    shutil.copy2(BUILD_DIR / 'signed.apk', APK_OUT)
    size_mb = APK_OUT.stat().st_size / (1024.0 * 1024.0)
    print('[完成] 已生成签名 APK: %s (%.2f MB)' % (APK_OUT.relative_to(ROOT), size_mb))
    return 0


if __name__ == '__main__':
    sys.exit(build_apk())
