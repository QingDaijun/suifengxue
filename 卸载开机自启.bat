@echo off
title 卸载开机自启 · 赣学随安风铃
cd /d "%~dp0"

set "TARGET=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\赣学随安风铃.vbs"

echo.
echo   正在移除开机自启...
echo.

if exist "%TARGET%" (
  del "%TARGET%" >nul 2>&1
  if exist "%TARGET%" (
    echo   [失败] 未能删除，请手动删除：
    echo   %TARGET%
  ) else (
    echo   [完成] 已卸载。下次开机不会再自动启动。
  )
) else (
  echo   [跳过] 未找到开机自启脚本，本来就没装。
)

echo.
pause
