@echo off
setlocal
pushd "%~dp0" || exit /b 1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\publish-pages.ps1" %*
set "result=%errorlevel%"
popd
echo.
pause
exit /b %result%
