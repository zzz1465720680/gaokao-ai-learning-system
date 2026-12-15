import os
import shutil
import sys
import tempfile
import subprocess
import ctypes

desktop = os.path.join(os.environ['USERPROFILE'], 'Desktop')
lnk_path = os.path.join(desktop, '高考英语 AI 学习系统.lnk')
project_dir = os.path.abspath('.')
pythonw_path = shutil.which('pythonw') or os.path.join(os.path.dirname(sys.executable), 'pythonw.exe')
launcher_path = os.path.join(project_dir, 'desktop_launcher.py')

# Use safe ASCII icon path
app_data = os.environ.get('LOCALAPPDATA') or os.path.join(os.path.expanduser('~'), 'AppData', 'Local') or tempfile.gettempdir()
safe_ico = os.path.join(app_data, 'GkEnglishAiApp', 'app.ico')

# If safe_ico doesn't exist, fallback to assets/icon.ico
if not os.path.exists(safe_ico):
    safe_ico = os.path.join(project_dir, 'assets', 'icon.ico')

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
    print('SUCCESS: Updated shortcut at', lnk_path)
    print('Icon set to:', safe_ico)
else:
    print('ERROR:', res.stderr)

# Tell Windows Explorer to refresh icon cache immediately
try:
    ctypes.windll.shell32.SHChangeNotify(0x08000000, 0, None, None)
    print('Notified shell icon cache.')
except Exception as e:
    print('Notify exception:', e)
