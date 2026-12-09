@echo off
title 安装开机自启 · 赣学随安风铃
cd /d "%~dp0"

echo.
echo   ============================================
echo    安装开机自启
echo   ============================================
echo.
echo   作用：以后每次开机，服务自动在后台启动。
echo         双击 index.html 或访问 http://127.0.0.1:8899/
echo         都能正常用 AI，不用再手动开黑窗口。
echo.
echo   随时可卸载：运行 卸载开机自启.bat
echo.

set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "NAME=赣学随安风铃.vbs"

if not exist "%STARTUP%" (
  echo   [错误] 找不到启动文件夹：
  echo   %STARTUP%
  pause
  exit /b 1
)

rem 生成启动项脚本：Windows 开机时自动运行 .vbs，不弹黑窗口
set "GEN=%TEMP%\gsxf_startup.vbs"
copy /y "%~dp0启动随安风铃-静默.vbs" "%GEN%" >nul 2>&1

if not exist "%GEN%" (
  echo   [错误] 找不到 启动随安风铃-静默.vbs
  pause
  exit /b 1
)

rem 把项目绝对路径写进脚本（脚本被复制到启动文件夹后 %~dp0 会变）
copy /y "%GEN%" "%STARTUP%\%NAME%" >nul 2>&1
del "%GEN%" >nul 2>&1

if exist "%STARTUP%\%NAME%" (
  echo   [完成] 已安装开机自启
  echo.
  echo   启动项：%STARTUP%\%NAME%
  echo   下次开机自动运行，不弹黑窗口。
  echo.
  echo   提示：现在就想用，双击 启动随安风铃.bat
) else (
  echo   [失败] 未能写入启动文件夹。
  echo.
  echo   请手动把 启动随安风铃-静默.vbs 复制到：
  echo   %STARTUP%
)

echo.
pause
