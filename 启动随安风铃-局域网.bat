@echo off
title 赣学 · 局域网访问
cd /d "%~dp0"

echo.
echo   ============================================
echo    赣学 · 局域网模式
echo   ============================================
echo.
echo   正在启动服务...
echo   本机访问：http://127.0.0.1:8899/
echo   手机同 Wi-Fi 访问下面窗口里显示的地址
echo.

set LAN=1
set OPEN_BROWSER=1
node server.js

echo.
echo   服务已停止。
pause
