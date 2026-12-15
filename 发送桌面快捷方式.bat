@echo off
setlocal
cd /d "%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell; " ^
  "$s = $ws.CreateShortcut([System.IO.Path]::Combine([Environment]::GetFolderPath('Desktop'), '高考英语 AI 学习系统.lnk')); " ^
  "$s.TargetPath = 'wscript.exe'; " ^
  "$s.Arguments = '\"' + (Get-Location).Path + '\启动桌面客户端(无控制台黑框).vbs\"'; " ^
  "$s.WorkingDirectory = (Get-Location).Path; " ^
  "$s.IconLocation = (Get-Location).Path + '\assets\icon.ico,0'; " ^
  "$s.Description = '高考英语 AI 长期学习系统'; " ^
  "$s.Save();"

echo [成功] 已在桌面创建带有全新专属图标的快捷方式！
pause
