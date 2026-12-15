@echo off
setlocal
title 停止 高考英语AI课程生成 本地服务
set PORT=8899
echo 正在停止端口 %PORT% 上的本地服务...
set FOUND=0
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":%PORT%" ^| findstr LISTENING') do (
  taskkill /F /PID %%P >nul 2>nul
  if not errorlevel 1 (
    echo   已结束进程 PID %%P
    set FOUND=1
  )
)
if "%FOUND%"=="0" echo   未发现正在运行的服务。
echo.
pause
