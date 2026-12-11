# usage (from code/):  .\new-short.ps1 07_my_story "Title of the Short"   [-NoSwitch]
# Copies src/videos/_template -> src/videos/<id>, writes TITLE, creates public/<id>/ and registers the id:
#   - src/Root.tsx            VIDEO_IDS list (between the markers)
#   - package.json            "gates" -> this video's tsconfig (unless -NoSwitch)
#   - remotion.config.ts      default VIDEO -> this id (unless -NoSwitch)
# The template is pre-wired with the Studio v3 helpers (CAM_FX crashZoom / whipTo / irisWipe / handheldDrift, povProp, ProceduralMaterials,
# SpeedLines / RadialStarburst / VolumetricSunbeam / XRayShell); the script warns if they went missing from _template.
# Videos are selected by the VIDEO env var (remotion.config.ts alias @story), so Root.tsx only keeps the list; render.command picks up src/videos/[0-9]* by itself.
param([Parameter(Mandatory = $true, Position = 0)][string]$Id, [Parameter(Mandatory = $true, Position = 1)][string]$Title, [switch]$NoSwitch)
$ErrorActionPreference = 'Stop'
# temp files on D: (C: is tight); clean up with: npm.cmd run clean-tmp
$env:TEMP = $env:TMP = 'D:\youtube-shorts\.tmp'; New-Item -ItemType Directory -Force $env:TEMP | Out-Null
$code = $PSScriptRoot
if ($Id -notmatch '^(\d{2}|lab)_[a-z0-9_]+$') { throw "id must look like 07_my_story (two digits, lowercase, underscores) or lab_my_test (look-lab test videos, not for upload)" }
$dst = Join-Path $code "src\videos\$Id"
if (Test-Path $dst) { throw "$dst already exists" }
Copy-Item (Join-Path $code 'src\videos\_template') $dst -Recurse
$utf8 = New-Object Text.UTF8Encoding $false
[IO.File]::WriteAllText("$dst\TITLE", "$Title`n", $utf8)
New-Item -ItemType Directory -Force (Join-Path $code "public\$Id") | Out-Null

# Root.tsx registry
$root = Join-Path $code 'src\Root.tsx'; $r = [IO.File]::ReadAllText($root)
if ($r -notmatch '// VIDEO_IDS:begin') {
  $r = $r.TrimEnd() + "`n// Registry of videos under src/videos (maintained by new-short.ps1). Selection at render time = the VIDEO env var, not this list.`n// VIDEO_IDS:begin`nexport const VIDEO_IDS: string[] = [];`n// VIDEO_IDS:end`n"
}
$r = [regex]::Replace($r, '(?s)(// VIDEO_IDS:begin\r?\nexport const VIDEO_IDS: string\[\] = )\[(.*?)\];', {
  param($m) $ids = @([regex]::Matches($m.Groups[2].Value, "'([^']+)'") | ForEach-Object { $_.Groups[1].Value }) + $Id | Select-Object -Unique
  $m.Groups[1].Value + '[' + (($ids | ForEach-Object { "'$_'" }) -join ', ') + '];' })
[IO.File]::WriteAllText($root, $r, $utf8)

if (-not $NoSwitch) {
  $pj = Join-Path $code 'package.json'; $p = [IO.File]::ReadAllText($pj)
  [IO.File]::WriteAllText($pj, [regex]::Replace($p, 'src/videos/[0-9A-Za-z_]+/tsconfig\.json', "src/videos/$Id/tsconfig.json"), $utf8)
  $rc = Join-Path $code 'remotion.config.ts'; $c = [IO.File]::ReadAllText($rc)
  [IO.File]::WriteAllText($rc, [regex]::Replace($c, "process\.env\.VIDEO \|\| '[^']+'", "process.env.VIDEO || '$Id'"), $utf8)
}
# Studio v3 (Chunk 4): the template ships pre-wired with the v3 helpers. Refuse a scaffold whose template lost them.
# Locked look (CLAUDE.md s13): the scaffold must start cinematic + Noodle + set kits.
$need = @{
  'look.ts'  = @("LOOK_PRESET = 'cinematic'")
  'cast.ts'  = @("setCharModel('noodle')", 'setNoodleOutfit', 'tallCoat')
  'layout.ts' = @('engine/kits/cine/data')
  'takes.ts' = @('crashZoom', 'whipPan as whipTo', 'irisWipe', 'handheldDrift', 'povProp', 'export const CAM_FX')
  'set.tsx'  = @('CINE_KITS', 'SpeedLines', 'RadialStarburst', 'VolumetricSunbeam', 'XRayShell', 'brickWall', 'woodPlank', 'cobblestone', 'carpetPattern', 'plasterWall', 'metalRivet')
}
$missing = foreach ($k in $need.Keys) { $t = [IO.File]::ReadAllText("$dst\$k"); foreach ($w in $need[$k]) { if (-not $t.Contains($w)) { "$k`: $w" } } }
if ($missing) { Write-Warning ("_template is missing Studio v3 helpers (fix src\videos\_template): " + ($missing -join ', ')) }
Write-Host "Created src\videos\$Id ('$Title'), public\$Id\, registered in src\Root.tsx$(if ($NoSwitch) {''} else {'; gates + default VIDEO now point to it'})."
Write-Host "Studio v3 pre-wired (CLAUDE.md s10, gate V3): hopWalk + handheld ON | CAM_FX 3 crashZoom (takes.ts PUNCH) + reactionPunch s16 | povProp s04 | ProceduralMaterials plaza | SpeedLines + RadialStarburst."
Write-Host "  Reusing a shared set? <BankLobby v3 /> etc. (engine/noxbit/environments.ts V3_READY). Retime PUNCH on the real voice."
Write-Host "Next: write script.txt, generate voice + words.json, run src/engine/tools/timeline.py, then .\chunk.ps1 -Video $Id"
