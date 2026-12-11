# Noxbit animation kit

Everything needed to make Noxbit Shorts and long-form episodes in
Remotion + three.js, in the channel's cut-paper, on-twos style.

## Setup

    npm install
    npm run studio          # preview every composition in Remotion Studio

Render (software WebGL works on any machine; drop `--gl=swangle` if your GPU renders fine):

    npx remotion render PilotShort out/pilot.mp4 --gl=swangle
    npx remotion still Thumbnail out/thumbnail.png --gl=swangle

## Compositions

| ID | Size | What it is |
| --- | --- | --- |
| PilotShort | 1080x1920 | Case 001 pilot Short: the template for every Short |
| CameraDemo | 1080x1920 | Every camera preset in src/kit/camera.ts, labelled |
| CastDemo | 1920x1080 | All four rigs cycling expressions and lip-sync. Check rigs here after edits |
| SetsDemo | 1920x1080 | The four backdrops in four era palettes |
| LongFormDemo | 1920x1080 | Case-file open/close, title card, timeline, evidence board, map, end card |
| Thumbnail | 1280x720 | Thumbnail template (edit props in Studio) |

## Folder map

    src/lib/          shapes (SVG-unit helpers, rim, PaperShadow), paper texture, torn PaperCut, onTwos/snap
    src/characters/   Archivist, Investigator, Witness, Culprit + shared Pose and EXPR presets
    src/sets/         Archive set, Sky/Street/Interior/Forest backdrops, era palettes
    src/kit/          Stage (camera + lights), Captions, voice timing + mouth shapes,
                      CaseFile, long-form pieces, Overlays (grain, vignette, rain, case tag)
    src/compositions/ PilotShort, demos, thumbnail
    public/sfx/       sound kit (synthesised, yours to use)
    public/voice/     narration text + timing JSON (+ your recordings)
    tools/            make_sfx.py, fake_timing.py, transcribe.py

## Making a new Short

1. Copy `src/compositions/PilotShort.tsx`, write the narration to `public/voice/<case>.txt`.
2. Rough timing for an animatic: `python3 tools/fake_timing.py public/voice/<case>.txt public/voice/<case>.json --wps 2.6 --start 1.3`
3. Record the voice, then real timing: `pip install faster-whisper` and
   `python3 tools/transcribe.py public/voice/<case>.wav public/voice/<case>.json --script public/voice/<case>.txt`
4. Point the shots at word indices with `at(i)`, enable the `<Audio>` line for the voice, render.

## Camera presets

`src/kit/camera.ts` gives each move as one line, spread into a Stage:

    <Stage dur={90} {...pushIn({ x: 0, height: HEIGHT.archivist }, 'close')}>

| Preset | Use |
| --- | --- |
| pushIn | Default for narration and building tension |
| pullBack | Reveal the surroundings, or a lonely ending |
| slide | Arriving somewhere new; shows the paper parallax |
| tilt | Falls, heights, following something up or down |
| revealCut | Hard cut to a close-up with a short shake; pair with pupils + stinger |
| locked | Rare; stillness as a deadpan punchline |
| rack | Move attention from one character to another |

Framings: close (head), medium (full body), wide (body + set), two (two characters).

## Rules baked into the kit

- Characters animate on twos (`onTwos`), camera on ones. Poses hold, then `snap`.
- Eyes stay blank; `pupils: 1` only when the truth comes out.
- Amber `#F2A93B` is for the one clue per story: `highlight` in Captions, `clueWindow`, `clueOnTable`, the bag.
- Era palettes never contain amber. The Archive is always navy.

## Sound kit

Regenerate or tweak with `python3 tools/make_sfx.py`. All sounds are synthesised
from scratch, so there are no licences or Content ID claims. They are serviceable
placeholders; swap in better recordings any time with the same file names.
