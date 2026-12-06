@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Сначала создайте .venv и установите requirements.txt. Инструкция в README.md.
  pause
  exit /b 1
)
".venv\Scripts\python.exe" launch.py
pause
