$ErrorActionPreference = "Stop"

$frontendPort = "5174"
$backendPort = "8001"
if (Test-Path ".env") {
    Get-Content ".env" | ForEach-Object {
        if ($_ -match "^\s*FRONTEND_PORT\s*=\s*(\d+)") { $frontendPort = $Matches[1] }
        if ($_ -match "^\s*BACKEND_PORT\s*=\s*(\d+)") { $backendPort = $Matches[1] }
    }
}

docker compose up -d --build --wait

$frontendUrl = "http://localhost:$frontendPort"
$backendUrl = "http://localhost:$backendPort"
$docsUrl = "$backendUrl/docs"

# Verify endpoints are reachable from the host before printing URLs
$null = Invoke-WebRequest -Uri $frontendUrl -UseBasicParsing -TimeoutSec 10
$null = Invoke-WebRequest -Uri "$backendUrl/api/health" -UseBasicParsing -TimeoutSec 10
$null = Invoke-WebRequest -Uri $docsUrl -UseBasicParsing -TimeoutSec 10

Write-Host ""
Write-Host "========================================"
Write-Host "NOTEBOOK WEBSITE STARTED SUCCESSFULLY"
Write-Host "========================================"
Write-Host ""
Write-Host "FRONTEND WEBSITE:"
Write-Host $frontendUrl
Write-Host ""
Write-Host "BACKEND SERVER:"
Write-Host $backendUrl
Write-Host ""
Write-Host "BACKEND API DOCUMENTATION:"
Write-Host $docsUrl
Write-Host ""
Write-Host "========================================"
Write-Host ""
