import os
import shutil
import sys
import tempfile
import subprocess
import ctypes
from PIL import Image

def rebuild_full_size_icon():
    src_png = os.path.abspath('assets/icon.png')
    im = Image.open(src_png).convert('RGBA')

    # 1. 取得非透明区域边界
    bbox = im.getbbox()
    print(f"[核对] 原始非透明有效内容边界: {bbox}")
    cropped = im.crop(bbox)
    cw, ch = cropped.size

    # 2. 按照 Windows 桌面标准大图标比例（94% 画布填充度，留 3% 呼吸边距）
    target_size = 1024
    max_content_dim = int(target_size * 0.94)  # 962px

    scale = max_content_dim / max(cw, ch)
    new_w = int(cw * scale)
    new_h = int(ch * scale)

    resized_content = cropped.resize((new_w, new_h), Image.Resampling.LANCZOS)

    # 3. 居中贴入新画布
    full_im = Image.new('RGBA', (target_size, target_size), (0, 0, 0, 0))
    offset_x = (target_size - new_w) // 2
    offset_y = (target_size - new_h) // 2
    full_im.paste(resized_content, (offset_x, offset_y), resized_content)

    new_bbox = full_im.getbbox()
    nbw = new_bbox[2] - new_bbox[0]
    nbh = new_bbox[3] - new_bbox[1]
    print(f"[核对] 重新缩放居中后有效区域: {nbw}x{nbh} (填充率 {nbw/target_size:.1%} x {nbh/target_size:.1%})")

    # 4. 保存 PNG
    full_im.save(src_png, format='PNG')
    print(f"[保存] 已更新 assets/icon.png")

    # 5. 保存多分辨率 ICO
    dst_ico = os.path.abspath('assets/icon.ico')
    icon_sizes = [(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)]
    full_im.save(dst_ico, format='ICO', sizes=icon_sizes)
    print(f"[保存] 已更新 assets/icon.ico")

    # 6. 保存至安全路径并采用版本号文件名强制击穿 Windows 图标缓存
    app_data = os.environ.get('LOCALAPPDATA') or os.path.join(os.path.expanduser('~'), 'AppData', 'Local') or tempfile.gettempdir()
    safe_dir = os.path.join(app_data, 'GkEnglishAiApp')
    os.makedirs(safe_dir, exist_ok=True)
    safe_ico = os.path.join(safe_dir, 'app_v2.ico')
    full_im.save(safe_ico, format='ICO', sizes=icon_sizes)
    full_im.save(os.path.join(safe_dir, 'app.ico'), format='ICO', sizes=icon_sizes)
    print(f"[保存] 安全路径已更新: {safe_ico}")

    # 7. 更新桌面快捷方式
    desktop = os.path.join(os.environ['USERPROFILE'], 'Desktop')
    lnk_path = os.path.join(desktop, '高考英语 AI 学习系统.lnk')
    project_dir = os.path.abspath('.')
    pythonw_path = shutil.which('pythonw') or os.path.join(os.path.dirname(sys.executable), 'pythonw.exe')
    launcher_path = os.path.join(project_dir, 'desktop_launcher.py')

    ps_command = f'''
    $ws = New-Object -ComObject WScript.Shell;
    $s = $ws.CreateShortcut('{lnk_path}');
    $s.TargetPath = '{pythonw_path}';
    $s.Arguments = '"{launcher_path}"';
    $s.WorkingDirectory = '{project_dir}';
    $s.IconLocation = '{safe_ico},0';
    $s.Description = '高考英语 AI 长期学习系统';
    $s.Save();
    '''

    res = subprocess.run(['powershell', '-NoProfile', '-Command', ps_command], capture_output=True, text=True)
    if res.returncode == 0:
        print(f"[快捷方式] 桌面快捷方式已更新并指向新尺寸图标: {safe_ico}")
    else:
        print(f"[快捷方式错误] {res.stderr}")

    # 8. 强制刷新 Windows 桌面图标缓存
    try:
        ctypes.windll.shell32.SHChangeNotify(0x08000000, 0, None, None)
        print("[系统刷新] 已向 Windows 发送桌面图标刷新通知。")
    except Exception as e:
        print(f"[系统刷新异常] {e}")

if __name__ == '__main__':
    rebuild_full_size_icon()
