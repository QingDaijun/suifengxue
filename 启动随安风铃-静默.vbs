' 赣学随安风铃 · 静默启动
' 开机自启时由 Windows 自动运行（也可手动双击），不显示任何窗口。
' 注意：本文件会被复制到「启动」文件夹，因此项目路径必须写死。
'
' 端口占用不在这里判断：server.js 自身已处理 EADDRINUSE，
' 若服务已在运行会自行退出并提示，不会重复启动。
Option Explicit
Dim sh

Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = "D:\App\benben\zsb-study"
sh.Run "node server.js", 0, False
