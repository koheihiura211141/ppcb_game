@echo off
setlocal
title PPCB - Local Server
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\serve.ps1" -OpenBrowser
if errorlevel 1 pause
