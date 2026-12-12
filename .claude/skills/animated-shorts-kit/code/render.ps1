# usage (from code/):  .\render.ps1 13_my_story                  QUALITY preview: 540x960, for checking
#                      .\render.ps1 13_my_story -Quality final   the upload render: 1080x1920, mastered to -14 LUFS (+-0.5), TP <= -1
# Temp files go to D: (C: is tight). Concurrency is low on purpose: the set kits' models fail to load with many render tabs.
param([Parameter(Mandatory = $true, Position = 0)][string]$Video, [ValidateSet('preview', 'final')][string]$Quality = 'preview')
$ErrorActionPreference = 'Stop'
$env:TEMP = $env:TMP = 'D:\youtube-shorts\.tmp'; New-Item -ItemType Directory -Force $env:TEMP | Out-Null
Set-Location $PSScriptRoot
if (-not (Test-Path "src\videos\$Video")) { throw "unknown video $Video" }
$env:VIDEO = $Video; $env:REMOTION_LOOK = 'full'
$final = $Quality -eq 'final'
$comp = if ($final) { 'Video' } else { 'Preview' }
$conc = if ($final) { 1 } else { 2 }
$out = if ($final) { "out\${Video}_raw.mp4" } else { "out\${Video}_preview.mp4" }
$ErrorActionPreference = 'Continue'
$ff = 'node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe'
# cross-dissolves (Ricks Clips grammar): only when takes.ts uses crossDissolve(); every other video renders exactly as before
$dis = Select-String -Quiet -Pattern 'crossDissolve\(' -Path "src\videos\$Video\takes.ts"
if ($dis) {
  $disJson = "out\${Video}_dissolves.json"
  & npx.cmd tsx --tsconfig "src\videos\$Video\tsconfig.json" src\engine\tools\dissolves.ts $disJson
  if ($LASTEXITCODE -ne 0) { throw 'dissolve list failed (see the message above)' }
  $dis = (Get-Content $disJson -Raw).Trim() -ne '[]'
}
$cut = if ($dis) { $out -replace '\.mp4$', '_cuts.mp4' } else { $out }
& npx.cmd remotion render src/index.ts $comp $cut --gl=angle --concurrency=$conc --timeout=240000
if ($LASTEXITCODE -ne 0) { throw 'render failed' }
if ($dis) {
  $crf = if ($final) { 12 } else { 17 }
  & python src\engine\tools\dissolve.py $cut $out $disJson $ff --crf $crf
  if ($LASTEXITCODE -ne 0) { throw "dissolve blend failed (the render without dissolves is $cut)" }
}
if (-not $final) { Write-Host "`nPreview: $out"; exit 0 }
$master = "out\${Video}_FINAL.mp4"
function Measure-Mix($file) {
  $psi = New-Object Diagnostics.ProcessStartInfo (Resolve-Path $ff).Path, "-hide_banner -nostats -i `"$((Resolve-Path $file).Path)`" -vn -af loudnorm=I=-14:TP=-1:print_format=json -f null -"
  $psi.RedirectStandardError = $true; $psi.UseShellExecute = $false
  $pr = [Diagnostics.Process]::Start($psi); $t = $pr.StandardError.ReadToEnd(); $pr.WaitForExit()
  $g = { param($k) [double]([regex]::Match($t, "`"$k`"\s*:\s*`"(-?[\d\.]+)`"").Groups[1].Value) }
  @{i = (& $g 'input_i'); tp = (& $g 'input_tp'); lra = (& $g 'input_lra'); th = (& $g 'input_thresh'); off = (& $g 'target_offset')}
}
$m = Measure-Mix $out
$af = "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$($m.i):measured_TP=$($m.tp):measured_LRA=$($m.lra):measured_thresh=$($m.th):offset=$($m.off):linear=true"
& $ff -y -hide_banner -loglevel error -i $out -c:v copy -af $af -ar 48000 -c:a aac -b:a 192k $master
if ($LASTEXITCODE -ne 0) { throw 'audio master failed' }
$r = Measure-Mix $master
Write-Host "`nUpload file: $master   $($r.i) LUFS, true peak $($r.tp) dBTP"
if ([math]::Abs($r.i + 14) -gt 0.5 -or $r.tp -gt -1) { throw "final mix off target: $($r.i) LUFS / $($r.tp) dBTP (need -14 +-0.5, <= -1)" }
