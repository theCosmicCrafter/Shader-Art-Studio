@echo off
title Shader Art Studio
cd /d "%~dp0"

if exist "%~dp0Shader-Art-Studio.exe" (
    start "" "%~dp0Shader-Art-Studio.exe"
    exit /b 0
)

if exist "%~dp0src-tauri\target\release\shader-art-studio.exe" (
    start "" "%~dp0src-tauri\target\release\shader-art-studio.exe"
    exit /b 0
)

echo [!] Desktop executable not found.
echo Building desktop application now...
call "%~dp0BUILD_DESKTOP.bat"
exit /b %errorlevel%
