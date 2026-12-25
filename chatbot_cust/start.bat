@echo off
setlocal
cd /d "%~dp0"

set "VENV_PY="
if exist ".venv\Scripts\python.exe" set "VENV_PY=.venv\Scripts\python.exe"
if exist ".venv\bin\python.exe" set "VENV_PY=.venv\bin\python.exe"

if "%VENV_PY%"=="" (
    echo Creating Python virtual environment...
    python -m venv .venv
    if exist ".venv\Scripts\python.exe" set "VENV_PY=.venv\Scripts\python.exe"
    if exist ".venv\bin\python.exe" set "VENV_PY=.venv\bin\python.exe"
    "%VENV_PY%" -m pip install -r requirements.txt
)

echo Syncing chunks and TF-IDF vectors from info.txt...
"%VENV_PY%" pipeline.py --sync-only

echo Starting Black Drip Customer Care RAG API on http://127.0.0.1:8000 (Press Ctrl+C to stop)...
"%VENV_PY%" app.py
