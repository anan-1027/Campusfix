# Starts the FastAPI backend on http://localhost:8000
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$venvPy = Join-Path $root ".venv\Scripts\python.exe"
$log = Join-Path $root "backend\uvicorn.log"

function Test-Backend {
    try {
        $r = Invoke-WebRequest "http://localhost:8000/api/health" -UseBasicParsing -TimeoutSec 2
        return ($r.StatusCode -eq 200)
    } catch { return $false }
}

if (Test-Backend) {
    Write-Host "Backend already running at http://localhost:8000"
    return
}

if (-not (Test-Path $venvPy)) {
    Write-Host "Creating Python virtual environment..."
    python -m venv (Join-Path $root ".venv")
    & $venvPy -m pip install --quiet --upgrade pip
    & $venvPy -m pip install --quiet -r (Join-Path $root "backend\requirements.txt")
}

Push-Location (Join-Path $root "backend")
try {
    Start-Process -FilePath "cmd" -ArgumentList "/c", "..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 > uvicorn.log 2>&1" -WindowStyle Hidden
} finally { Pop-Location }

for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Seconds 1
    if (Test-Backend) {
        Write-Host "Backend ready:  http://localhost:8000  (health: /api/health)"
        return
    }
}
Write-Host "Backend failed to start. Check backend\uvicorn.log"
exit 1
