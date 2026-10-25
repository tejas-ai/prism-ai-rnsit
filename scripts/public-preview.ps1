param(
  [ValidateSet('Start', 'Stop', 'Update')]
  [string]$Action = 'Start',
  [int]$Port = 4312
)

$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$runtimeDirectory = Join-Path $projectRoot '.local-preview'
$statePath = Join-Path $runtimeDirectory 'public.json'
$tunnelExecutable = Join-Path $env:LOCALAPPDATA 'PRISM\tools\cloudflared.exe'

function Stop-PreviewProcess($ProcessId, $ExpectedCommand) {
  $process = Get-CimInstance Win32_Process -Filter "ProcessId = $ProcessId" -ErrorAction SilentlyContinue
  if ($process -and $process.CommandLine.Contains($ExpectedCommand)) {
    Stop-Process -Id $ProcessId -ErrorAction SilentlyContinue
  }
}

if ($Action -eq 'Stop') {
  if (Test-Path -LiteralPath $statePath) {
    $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
    Stop-PreviewProcess $state.tunnelPid $tunnelExecutable
    Stop-PreviewProcess $state.serverPid (Join-Path $projectRoot 'server\index.mjs')
    Remove-Item -LiteralPath $statePath
    Write-Output 'The public preview has stopped.'
  }
  exit
}

# Update the app while retaining the existing tunnel URL.
if ($Action -eq 'Update') {
  if (!(Test-Path -LiteralPath $statePath)) { throw 'Start the public preview before updating it.' }
  $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
  $serverEntry = Join-Path $projectRoot 'server\index.mjs'
  $tunnel = Get-CimInstance Win32_Process -Filter "ProcessId = $($state.tunnelPid)" -ErrorAction SilentlyContinue
  if (!$tunnel -or !$tunnel.CommandLine.Contains($tunnelExecutable)) { throw 'The managed tunnel is no longer running. Start a fresh preview.' }
  $existing = Get-CimInstance Win32_Process -Filter "ProcessId = $($state.serverPid)" -ErrorAction SilentlyContinue
  if ($existing -and !$existing.CommandLine.Contains($serverEntry)) { throw 'The saved server PID belongs to another process.' }
  if ($state.url -notmatch '^https://[a-z0-9-]+\.trycloudflare\.com$') { throw 'The saved preview origin is invalid.' }
  Stop-PreviewProcess $state.serverPid $serverEntry
  Start-Sleep -Milliseconds 500
  $env:NODE_ENV = 'production'
  $env:HOST = '127.0.0.1'
  $env:PORT = "$($state.port)"
  $env:APP_ORIGIN = $state.url
  $env:TRUST_PROXY = '1'
  $server = Start-Process -FilePath (Get-Command node).Source -ArgumentList @("`"$serverEntry`"") `
    -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $runtimeDirectory 'server-output.log') `
    -RedirectStandardError (Join-Path $runtimeDirectory 'server-error.log')
  $ready = $false
  for ($attempt = 0; $attempt -lt 20; $attempt++) {
    if ($server.HasExited) { throw 'The updated server exited. Check the private server log.' }
    try { $response = Invoke-WebRequest "http://127.0.0.1:$($state.port)/api/health" -UseBasicParsing -TimeoutSec 2; if ($response.StatusCode -eq 200) { $ready=$true; break } } catch {}
    Start-Sleep -Milliseconds 500
  }
  if (!$ready) { throw 'The updated app did not become ready.' }
  $state.serverPid = $server.Id
  $state | ConvertTo-Json | Set-Content -LiteralPath $statePath
  Write-Output "Updated public preview: $($state.url)"
  exit
}

if (!(Test-Path -LiteralPath (Join-Path $projectRoot 'dist\index.html'))) {
  throw 'Run npm run build before starting the public preview.'
}
if (!(Test-Path -LiteralPath $tunnelExecutable)) {
  throw "Install the official cloudflared executable at $tunnelExecutable."
}
if (Test-Path -LiteralPath $statePath) {
  $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
  $existingTunnel = Get-CimInstance Win32_Process -Filter "ProcessId = $($state.tunnelPid)" -ErrorAction SilentlyContinue
  $existingServer = Get-CimInstance Win32_Process -Filter "ProcessId = $($state.serverPid)" -ErrorAction SilentlyContinue
  if ($existingTunnel -or $existingServer) {
    throw "A previous preview may still be running at $($state.url). Stop it with this script's -Action Stop before restarting."
  }
}
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) {
  throw "Port $Port is already in use. Choose another -Port."
}
New-Item -ItemType Directory -Path $runtimeDirectory -Force | Out-Null
$tunnelLog = Join-Path $runtimeDirectory 'tunnel-error.log'
$server = $null
$tunnel = $null
try {
  $tunnel = Start-Process -FilePath $tunnelExecutable `
    -ArgumentList @('tunnel', '--no-autoupdate', '--url', "http://127.0.0.1:$Port") `
    -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $runtimeDirectory 'tunnel-output.log') `
    -RedirectStandardError $tunnelLog

  $publicUrl = $null
  $deadline = [DateTime]::UtcNow.AddSeconds(45)
  while ([DateTime]::UtcNow -lt $deadline) {
    if ($tunnel.HasExited) { throw 'Cloudflare Tunnel exited. Check .local-preview/tunnel-error.log.' }
    if (Test-Path -LiteralPath $tunnelLog) {
      $logText = Get-Content -LiteralPath $tunnelLog -Raw
      if ($logText -and $logText -match 'https://[a-z0-9-]+\.trycloudflare\.com') {
        $publicUrl = $Matches[0]
        break
      }
    }
    Start-Sleep -Milliseconds 500
  }
  if (!$publicUrl) { throw 'Cloudflare did not return a public hostname within 45 seconds.' }
  $serverEntry = Join-Path $projectRoot 'server\index.mjs'
  $env:NODE_ENV = 'production'
  $env:HOST = '127.0.0.1'
  $env:PORT = "$Port"
  $env:APP_ORIGIN = $publicUrl
  $env:TRUST_PROXY = '1'
  $server = Start-Process -FilePath (Get-Command node).Source `
    -ArgumentList @("`"$serverEntry`"") `
    -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $runtimeDirectory 'server-output.log') `
    -RedirectStandardError (Join-Path $runtimeDirectory 'server-error.log')

  $ready = $false
  for ($attempt = 0; $attempt -lt 20; $attempt++) {
    if ($server.HasExited) { throw 'The app exited. Check .local-preview/server-error.log.' }
    try {
      $response = Invoke-WebRequest "http://127.0.0.1:$Port/api/content" -UseBasicParsing -TimeoutSec 2
      if ($response.StatusCode -eq 200) { $ready = $true; break }
    } catch {}
    Start-Sleep -Milliseconds 500
  }
  if (!$ready) { throw 'The application did not become ready.' }
  @{
    url = $publicUrl
    port = $Port
    tunnelPid = $tunnel.Id
    serverPid = $server.Id
    startedAt = [DateTime]::UtcNow.ToString('o')
  } | ConvertTo-Json | Set-Content -LiteralPath $statePath
  Write-Output "Public preview: $publicUrl"
  Write-Output 'Temporary link: keep this computer online and the D: drive connected.'
} catch {
  if ($tunnel) { Stop-Process -Id $tunnel.Id -ErrorAction SilentlyContinue }
  if ($server) { Stop-Process -Id $server.Id -ErrorAction SilentlyContinue }
  throw
}
