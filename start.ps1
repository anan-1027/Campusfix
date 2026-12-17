# Starts the full CampusFix stack (backend + frontend) for local development.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

& (Join-Path $root "start-backend.ps1")
if ($LASTEXITCODE -eq 1) { exit 1 }

& (Join-Path $root "start-frontend.ps1")
if ($LASTEXITCODE -eq 1) { exit 1 }

Write-Host ""
Write-Host "=============================================="
Write-Host " CampusFix is running"
Write-Host "   App:      http://localhost:5173"
Write-Host "   API:      http://localhost:8000/api"
Write-Host "   Health:   http://localhost:8000/api/health"
Write-Host "=============================================="
Write-Host " Demo accounts (password in parentheses):"
Write-Host "   admin@campusfix.local       (admin123)"
Write-Host "   manager@campusfix.local     (manager123)"
Write-Host "   technician@campusfix.local  (tech123)"
Write-Host "   student@campusfix.local     (student123)"
Write-Host "=============================================="
