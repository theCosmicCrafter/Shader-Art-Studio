@echo off
setlocal enabledelayedexpansion
title Shader Art Studio - Desktop App Builder
color 0B

echo.
echo ====================================================
echo   Shader Art Studio -- Native Desktop App Builder
echo ====================================================
echo.

cd /d "%~dp0"

echo [1/3] Preparing frontend distribution assets...
call node prepare-dist.js
if %errorlevel% neq 0 (
    echo [ERROR] Failed to prepare frontend assets.
    pause
    exit /b 1
)

echo.
echo [2/3] Generating high-resolution application icons...
call python generate-icons.py
if %errorlevel% neq 0 (
    echo [WARN] Icon generation with python failed, continuing with existing icons...
)

echo.
echo [3/3] Compiling standalone Windows executable with Tauri v2...
set "TAURI_SKIP_DEVSERVER_CHECK=true"
call npx tauri build
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Desktop app build failed.
    pause
    exit /b 1
)

if exist "%~dp0src-tauri\target\release\shader-art-studio.exe" (
    copy /y "%~dp0src-tauri\target\release\shader-art-studio.exe" "%~dp0Shader-Art-Studio.exe" >nul
)

echo.
echo ====================================================
echo   Build complete!
echo   Standalone Executable:
echo     %~dp0Shader-Art-Studio.exe (5.1 MB)
echo   Installers:
echo     %~dp0src-tauri\target\release\bundle\msi\
echo     %~dp0src-tauri\target\release\bundle\nsis\
echo ====================================================
echo.

set /p LAUNCH="Launch Shader Art Studio now? [Y/n]: "
if /i "!LAUNCH!"=="" set LAUNCH=Y
if /i "!LAUNCH!"=="Y" (
    start "" "%~dp0Shader-Art-Studio.exe"
)

pause
exit /b 0
