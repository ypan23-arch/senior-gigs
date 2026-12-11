$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$previewUrl = 'http://127.0.0.1:3100/app-preview.html'
function Test-Preview {
  try { return (Invoke-WebRequest $previewUrl -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200 }
  catch { return $false }
}
if (-not (Test-Preview)) {
  Start-Process -FilePath 'cmd.exe' -ArgumentList '/c npm run dev' -WorkingDirectory (Get-Location).Path -WindowStyle Hidden
  $previewReady = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    if (Test-Preview) { $previewReady = $true; break }
    Start-Sleep -Seconds 1
  }
  if (-not $previewReady) { throw 'Preview did not start. Run npm run dev to inspect the error.' }
}
Start-Process $previewUrl
