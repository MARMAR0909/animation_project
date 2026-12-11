# noxbit-thriller — progress

## Channel scaffold (2026-12-08)
- Kit: `Downloads\noxbit-animation-kit_2.zip` (the version with `camera.ts` + `CameraDemo` = `camera-moves-demo.mp4`) extracted here; `npm install` done.
- Tools: `tools/make_voice_edge.py` (Ryan +5% default, outputs kit-format words.json), `tools/transcribe.py` (openai-whisper, `--script` exact-word swap, min word length 60 ms), `tools/make_sfx.py` (+ rain-bed, wind-rush, thunder; kit sounds unchanged), `tools/gates.mjs`.
- Kit edits (optional props, defaults unchanged): `palettes.ts` era `thriller`; `Witness` skin/cheek/stripe; `Investigator` skin; `Archivist` `hold="raised"`; `CaseFile` `night`.
- Thriller layer: `src/thriller/rules.ts`, `ArchiveHost.tsx`, `props.tsx` (Plane727, ParachutePack, CashBundle, Cooper, PaperCat, StormCloud, Label).

## Case 001 "The Man Who Jumped" — `Case001Thriller`
- Voice: Ryan +5%, 57.10 s, 160 words (the approved Short #11 script), copied from the shorts kit; "airliner's" mojibake fixed in captions.
- 22 shots from `src/thriller/case001/shots.json`, average 2.6 s. Archive host s01 / s20 / s22, case file UNSOLVED s21.
- Moves: pushIn ×10, pullBack ×3, slide ×4, tilt ×2 (s10 takeoff up, s14 fall down), revealCut ×2 (s05 bomb, s17 cash).
- **Dark blue cat: shot s07, 15.50–17.37 s**, sitting on the left parachute pack (pin in the comment).
- Amber clue = the ransom money (s06 bundles, s08 bag, s13/s14 Cooper's bag, s17 found cash). Caption clue word: "cash".
- Serial numbers on the s18 bill / FBI list are masked dots, not real serials.
- Gates: PASS hard=0 warn=0. Stills: `out/stills/sheet.png`, cat check `out/stills/cat_pair.png`.
- Render: `out/case_001_thriller.mp4`.
