@echo off
setlocal enabledelayedexpansion
title 高考英语AI课程生成 - 本地服务
cd /d "%~dp0"
set PORT=8899
set SERVER=%~dp0server\ai_server.py

if not exist "%SERVER%" (
  echo.
  echo [错误] 找不到服务脚本：
  echo   %SERVER%
  echo   请确认项目内 server\ai_server.py 存在。
  echo.
  pause
  exit /b 1
)

where python >nul 2>nul
if errorlevel 1 (
  echo.
  echo [错误] 未找到 python 命令。
  echo   请先安装 Python 3，安装时务必勾选 Add Python to PATH：
  echo     https://www.python.org/downloads/
  echo   安装完成后重新双击本文件。
  echo.
  pause
  exit /b 1
)

echo ============================================================
echo   高考英语AI长期学习系统 - 本地 AI 课程服务
echo ============================================================
echo   端口 %PORT%，仅监听 127.0.0.1（不对外网开放）
echo   就绪后会自动打开 http://127.0.0.1:%PORT%/
echo   停止服务：运行「停止AI服务.bat」
echo ------------------------------------------------------------

netstat -ano | findstr ":%PORT%" | findstr LISTENING >nul 2>nul
if not errorlevel 1 (
  echo [提示] 端口 %PORT% 已在监听，服务可能已在运行，直接打开网页。
  start "" "http://127.0.0.1:%PORT%/"
  echo.
  pause
  exit /b 0
)

echo 正在后台启动服务...
start "gk-en-ai-server" /min cmd /k python "%SERVER%" --port %PORT% --open-browser

rem 等待服务就绪（用 ping 计时，避免依赖外部 timeout 命令）
set READY=0
for /l %%I in (1,1,12) do (
  if "!READY!"=="0" (
    ping -n 2 127.0.0.1 >nul
    netstat -ano | findstr ":%PORT%" | findstr LISTENING >nul 2>nul
    if not errorlevel 1 set READY=1
  )
)

if "!READY!"=="1" (
  echo 服务已就绪： http://127.0.0.1:%PORT%/
) else (
  echo [警告] 后台启动未成功，改为在当前窗口前台运行，便于查看错误信息。
  echo        按 Ctrl+C 可停止服务。
  echo.
  python "%SERVER%" --port %PORT% --open-browser
  goto :eof
)

echo.
echo 请在网页中进行配置：
echo   1) Settings - AI 课程生成设置 - 生成模式选「AI 课程」
echo   2) 接口地址填基础地址，例如 https://api.example.com/v1
echo   3) 填 API Key（密码框）与模型名称
echo   4) 点「测试连接」；通过后到 Today 点「准备今日课程」
echo.
echo 密钥只保存在本机服务中；网页、localStorage 与备份文件都不会写入密钥。
echo.
pause
