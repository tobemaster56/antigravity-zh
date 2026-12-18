@echo off
chcp 65001 >nul
"%~dp0antigravity-zh.exe" --debug
set "result=%errorlevel%"
pause
exit /b %result%
