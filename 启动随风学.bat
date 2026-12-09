@echo off
title 随风学 · 江西专升本学习助手（随安风铃 AI）
cd /d "%~dp0"

echo.
echo   ============================================
echo    随风学 · 随安风铃 AI 本地服务
echo   ============================================
echo.
echo   正在启动服务...
echo   启动后浏览器会自动打开 http://127.0.0.1:8899/
echo.
echo   * 这个窗口要一直开着，关掉服务就停了
echo   * 之后用浏览器收藏的网址访问即可
echo.

rem 服务就绪后由 server.js 自动打开浏览器
set OPEN_BROWSER=1
node server.js

echo.
echo   服务已停止。
pause
