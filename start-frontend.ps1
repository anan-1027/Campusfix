# Starts the Vite frontend dev server on http://localhost:5173
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

function Test-Frontend {
    try {
        $r = Invoke-WebRequest "http://localhost:5173" -UseBasicParsing -TimeoutSec 2
        return ($r.StatusCode -eq 200)
    } catch { return $false }
}

if (Test-Frontend) {
    Write-Host "Frontend already running at http://localhost:5173"
    return
}

if (-not (Test-Path (Join-Path $root "node_modules"))) {
    Write-Host "Installing frontend dependencies..."
    Push-Location $root
    npm install --no-audit --no-fund
    Pop-Location
}

Push-Location $root
try {
    Start-Process -FilePath "cmd" -ArgumentList "/c", "npm run dev > dev.log 2>&1" -WindowStyle Hidden
} finally { Pop-Location }

for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Seconds 1
    if (Test-Frontend) {
        Write-Host "Frontend ready: http://localhost:5173"
        return
    }
}
Write-Host "Frontend failed to start. Check dev.log"
exit 1
