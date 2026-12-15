$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$VenvDir = Join-Path $Root ".venv"

function Get-VenvPython {
    $scriptsPy = Join-Path $VenvDir "Scripts\python.exe"
    $binPy = Join-Path $VenvDir "bin\python.exe"
    if (Test-Path $scriptsPy) { return $scriptsPy }
    if (Test-Path $binPy) { return $binPy }
    return $null
}

$VenvPython = Get-VenvPython
if (-not $VenvPython) {
    Write-Host "Creating Python virtual environment..."
    python -m venv $VenvDir
    $VenvPython = Get-VenvPython
    & $VenvPython -m pip install -r (Join-Path $Root "requirements.txt")
}

Write-Host "Generating chunks from info.txt..."
& $VenvPython (Join-Path $Root "chunker.py")

Write-Host "Starting Black Drip Customer Care RAG API on http://127.0.0.1:8000 ..."
& $VenvPython -m uvicorn app:app --app-dir $Root --host 127.0.0.1 --port 8000
