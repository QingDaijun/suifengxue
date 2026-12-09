@echo off
title 赣学 · Cloudflare Tunnel 启动器
cd /d "%~dp0"

echo.
echo   ============================================
echo    赣学 · Cloudflare Tunnel
echo   ============================================
echo.
echo   正在启动本地服务与隧道...
echo   隧道起来后浏览器会自动打开公网地址。
echo.
echo   * 这个窗口要一直开着，关掉隧道就断了
echo   * 正式域名请用「启动隧道-正式域名.bat」
echo.

node tunnel.js

echo.
echo   隧道已停止。
pause
