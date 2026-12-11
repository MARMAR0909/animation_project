# usage (from code/):  .\chunk.ps1 [-Video 07_my_story] [-Frames 0,60,1100] [-Tag c1] [-Mp4 out\x.mp4] [-NoStills]
# One command per chunk: gates (+ chars/ divergence) -> Full-light stills -> contact sheet -> loudness -> 1-screen summary to paste into PROGRESS.md.
# Outputs: out\<Tag>\ (stills f####.png, sheet.jpg, summary.md). Defaults: Video = package.json gates target, Frames = 0,60,300,600,900,1200,1500, Tag = chunk.
param([string]$Video, [int[]]$Frames = @(0, 60, 300, 600, 900, 1200, 1500), [string]$Tag = 'chunk', [string]$Mp4, [switch]$NoStills)
$ErrorActionPreference = 'Continue'
# temp files on D: (C: is tight); clean up with: npm.cmd run clean-tmp
$env:TEMP = $env:TMP = 'D:\youtube-shorts\.tmp'; New-Item -ItemType Directory -Force $env:TEMP | Out-Null
Set-Location $PSScriptRoot
$utf8 = New-Object Text.UTF8Encoding $false
if (-not $Video) { $Video = ([regex]::Match((Get-Content package.json -Raw), 'src/videos/([^/]+)/tsconfig\.json')).Groups[1].Value }
$env:VIDEO = $Video; $env:REMOTION_LOOK = 'full'; $env:PYTHONUTF8 = '1'
$out = "out\$Tag"; New-Item -ItemType Directory -Force $out | Out-Null
$S = [Collections.Generic.List[string]]::new()
$S.Add("## $Video / $Tag ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))")

# 1. gates
$g = & node_modules\.bin\tsx.cmd --tsconfig "src/videos/$Video/tsconfig.json" src/engine/check/gates.ts 2>&1 | ForEach-Object { "$_" }
$gl = ($g | Where-Object { $_ -match '^GATES:' } | Select-Object -Last 1); if (-not $gl) { $gl = 'GATES: did not finish (see out\gates_raw.txt)'; }
$g | Set-Content "$out\gates_raw.txt" -Encoding UTF8
$warn = $g | Where-Object { $_ -match '^warn ' } | ForEach-Object { ($_ -split '\s+')[1] } | Group-Object | ForEach-Object { "$($_.Name) x$($_.Count)" }
$S.Add("- $gl$(if ($warn) { '  [' + ($warn -join ', ') + ']' })")
$fails = $g | Where-Object { $_ -match '^(FAIL|WAIVED)' }; foreach ($x in ($fails | Select-Object -First 6)) { $S.Add("  - $x") }
$cs = & node src\engine\tools\chars_sync.mjs 2>&1 | ForEach-Object { "$_" }
$S.Add("- $($cs | Select-Object -Last 1)"); foreach ($x in ($cs | Where-Object { $_ -match '^(warn|FAIL)' })) { $S.Add("  - $x") }

# 2. determinism grep
$bad = Select-String -Path "src\videos\$Video\*.ts", "src\videos\$Video\*.tsx" -Pattern 'Math\.random|useFrame\(|THREE\.Clock|Date\.now|performance\.now|setTimeout|requestAnimationFrame' -ErrorAction SilentlyContinue | Where-Object { $_.Line -notmatch '^\s*(//|\*)' }
$S.Add("- determinism grep: $(if ($bad) { $bad.Count.ToString() + ' hit(s): ' + (($bad | Select-Object -First 3 | ForEach-Object { $_.Filename + ':' + $_.LineNumber }) -join ', ') } else { 'clean' })")

# 3. stills + contact sheet
if (-not $NoStills) {
  $ok = @()
  foreach ($f in $Frames) {
    $png = "$out\f$('{0:D4}' -f $f).png"
    & npx.cmd remotion still src/index.ts Preview $png --frame=$f --gl=angle 2>&1 | Out-Null
    if (Test-Path $png) { $ok += $png }
  }
  if ($ok.Count -gt 0) { & python src\engine\tools\grid.py "$out\sheet.jpg" @ok 2>&1 | Out-Null }
  $S.Add("- stills: $($ok.Count)/$($Frames.Count) (frames $($Frames -join ',')) -> $out\; sheet $out\sheet.jpg  (open it: roofs, clipping, dark faces, floating props, frame-0 badge, no caption on f0)")
}

# 4. loudness (ffmpeg ebur128): the mp4 if given, else the video's voice + bed in public\<Video>\
$ff = (Get-Command ffmpeg -ErrorAction SilentlyContinue).Source
if (-not $ff) { $ff = (Get-ChildItem node_modules\@remotion -Recurse -Filter ffmpeg.exe -ErrorAction SilentlyContinue | Select-Object -First 1).FullName }
$files = @(); if ($Mp4) { $files += $Mp4 } else { $files += Get-ChildItem "public\$Video\*" -Include voice*, bed* -File -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName } }
if (-not $ff) { $S.Add('- loudness: no ffmpeg found') }
elseif (-not $files) { $S.Add("- loudness: no audio in public\$Video\ and no -Mp4") }
else { foreach ($a in $files) {
  $psi = New-Object Diagnostics.ProcessStartInfo $ff, "-hide_banner -nostats -i `"$a`" -af ebur128=peak=true -f null -"
  $psi.RedirectStandardError = $true; $psi.RedirectStandardOutput = $true; $psi.UseShellExecute = $false
  $pr = [Diagnostics.Process]::Start($psi); $r = $pr.StandardError.ReadToEnd(); $pr.WaitForExit()
  $sum = $r.Substring([Math]::Max(0, $r.LastIndexOf('Summary:'))); $i = [regex]::Match($sum, 'I:\s+(-?[\d\.]+) LUFS'); $p = [regex]::Match($sum, 'Peak:\s+(-?[\d\.]+) dBFS'); $d = [regex]::Match($r, 'Duration: ([\d:\.]+)')
  $S.Add("- loudness $(Split-Path $a -Leaf): $(if ($i.Success) { $i.Groups[1].Value + ' LUFS' } else { 'n/a' }), true peak $(if ($p.Success) { $p.Groups[1].Value + ' dBFS' } else { 'n/a' }), $($d.Groups[1].Value)")
} }

$S.Add('- NOT checked by this script: real-time playback, audio by ear, 1080x1920 render. Do not claim them.')
[IO.File]::WriteAllText((Join-Path $PWD "$out\summary.md"), ($S -join "`n") + "`n", $utf8)
Write-Host ''; $S | ForEach-Object { Write-Host $_ }
Write-Host "`n(saved to $out\summary.md: paste into PROGRESS.md)"
