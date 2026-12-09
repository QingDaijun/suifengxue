@echo off
title 赣学 · Cloudflare Tunnel（正式域名）
cd /d "%~dp0"

echo.
echo   ============================================
echo    赣学 · Cloudflare Tunnel（正式域名）
echo   ============================================
echo.
echo   使用 ~/.cloudflared/config.yml 中配置的隧道与域名。
echo   若还没配置过，先运行：
echo     node cloudflare-setup.js 你的域名
echo.
echo   正在启动...
echo.

node tunnel.js --named

echo.
echo   隧道已停止。
pause
