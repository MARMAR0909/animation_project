# Studio v5 Stickman update: copies the 8 changed kit files into .claude\skills\animated-shorts-kit\code.
# Originals: archive\pre-v5-stickman-backup.zip. Run from this folder:  .\apply-v5.ps1
$ErrorActionPreference = 'Stop'
$src = Join-Path $PSScriptRoot 'code'
$dst = Join-Path $PSScriptRoot '..\.claude\skills\animated-shorts-kit\code'
if (-not (Test-Path (Join-Path $dst 'src\engine\render\Video.tsx'))) { throw "Kit not found at $dst" }
Get-ChildItem $src -Recurse -File | ForEach-Object {
  $rel = $_.FullName.Substring($src.Length + 1)
  Copy-Item $_.FullName (Join-Path $dst $rel) -Force
  Write-Host "updated $rel"
}
Write-Host ""
Write-Host "Done. Check it:  cd ..\.claude\skills\animated-shorts-kit\code; npm.cmd run gates -- _template"
