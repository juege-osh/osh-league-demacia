param(
  [string]$Version
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not $Version) {
  $package = Get-Content -Path 'package.json' -Raw | ConvertFrom-Json
  $Version = $package.version
}

$releaseDir = Join-Path $root 'apps/desktop/release'
$unpackedDir = Join-Path $releaseDir 'win-unpacked'
$zipName = "League-Demacia-$Version-win-x64.zip"
$zipPath = Join-Path $releaseDir $zipName

npm run build
npx electron-builder --projectDir apps/desktop --win nsis portable --x64 "-c.extraMetadata.version=$Version"

if (-not (Test-Path $unpackedDir)) {
  throw "Missing unpacked build output: $unpackedDir"
}

if (Test-Path $zipPath) {
  Remove-Item $zipPath -Force
}

Compress-Archive -Path (Join-Path $unpackedDir '*') -DestinationPath $zipPath -Force

Write-Host ''
Write-Host 'Release artifacts:'
Get-ChildItem -Path $releaseDir -File |
  Where-Object { $_.Name -match [regex]::Escape($Version) -or $_.Name -eq $zipName } |
  Select-Object Name, Length, LastWriteTime
