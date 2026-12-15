@echo off
setlocal
title 高考英语 AI 学习系统 · 打包独立程序
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo.
  echo [错误] 未找到 python 环境，请先安装 Python 3 并勾选 Add Python to PATH。
  echo.
  pause
  exit /b 1
)

python build_app.py
pause
