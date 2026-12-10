@echo off
title Seaside Village - Gesture Roam
setlocal enabledelayedexpansion

set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
set "PORT=8124"
set "PROFILE=%LOCALAPPDATA%\SeasideVillageProfile"

if not exist "%ROOT%\index.html" (
  echo [!] index.html not found. Keep this file in the same folder as index.html
  pause
  exit /b
)

set "BROWSER="
for %%P in (
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
) do if not defined BROWSER if exist %%P set "BROWSER=%%~P"

if not defined BROWSER (
  echo [!] Chrome or Edge not found.
  pause
  exit /b
)

rem The webcam needs a secure origin: serve over http://127.0.0.1 instead of file://
where python >nul 2>nul
if %ERRORLEVEL%==0 (
  start "seaside-village-server" /min cmd /c python -m http.server %PORT% --bind 127.0.0.1 --directory "%ROOT%"
  ping -n 3 127.0.0.1 >nul
  set "URL=http://127.0.0.1:%PORT%/index.html"
) else (
  set "FILESPATH=%ROOT%\index.html"
  set "FILESPATH=!FILESPATH:\=/!"
  set "URL=file:///!FILESPATH!"
  echo [!] Python not found. Opening via file:// - the camera will be blocked.
)

start "" "%BROWSER%" --app="%URL%" --user-data-dir="%PROFILE%" --window-size=1620,940 --autoplay-policy=no-user-gesture-required

echo.
echo   Seaside Village - Gesture Roam
echo   %URL%
echo   Keep this window open while playing. Close it to stop the local server.
echo.
pause