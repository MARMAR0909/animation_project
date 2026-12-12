# Reference scorecard: Celyxi vs Ricks Clips (measured 2026-12-12)

7 clips from the private `noxbit-refs` repo (`celyxi1-4`, `ricks`, `ricks2`, `ricks3`), 360x640, 30 fps.
Tools: `code/src/engine/tools/refmeasure/` (method as in `03_CAMERA_GRAMMAR.md` §1). Every cut and dissolve below was
**checked by eye** on verify strips; automatic camera numbers exclude ±3 frames around edits.

## 1. Edits

| clip | dur | hard cuts | whip / blur / iris transitions | dissolves (3-6 fr) | shots | **ASL** |
|---|---|---|---|---|---|---|
| celyxi1 (pirate surgeon) | 64.0 s | 32 | 4 whip-blur | 1 | 38 | **1.7 s** |
| celyxi2 (pharaoh thief) | 105.3 s | ~19 | 0 | 2 | ~22 | 4.8 s |
| celyxi3 (neck verse) | 64.4 s | ~29 | 0 | 0 | ~30 | **2.1 s** |
| celyxi4 (temple bell) | 68.0 s | ~25 | 0 | 0 | ~26 | **2.6 s** |
| ricks (pink jail) | 65.2 s | 1 | 0 | 9 | 11 | **5.9 s** |
| ricks2 (horse race) | 64.1 s | 0 | 2 iris-in/out pairs (TV / flashback view) | 6 | 12 | **5.3 s** |
| ricks3 (gunslinger) | 56.1 s | 0 | 0 | 7 | 8 | **7.0 s** |

**They edit in opposite ways.**
* **Celyxi cuts.** 25-32 hard cuts a minute, about one per caption phrase, almost no dissolves. A cut lands on the next
  speaker, a reaction face or a prop. Punch-in cuts on the same subject (MS → CU → ECU) for a reaction. Montage beats chain
  2-4 whip/zoom-blur transitions (celyxi1 48-52 s: heart → ear → eye → ship).
* **Ricks never cuts.** 0-1 hard cuts. One camera runs 5-7 s and travels between subjects. Every change of place or time
  is a 4-6 frame cross-dissolve; the iris is used for a "view through" (TV, flashback, scope).

## 2. Camera (not near an edit)

| clip | moving >10 %/s | drift >2 %/s | fast >60 %/s | a move every | median move | median hold | push / pull / lateral / tilt |
|---|---|---|---|---|---|---|---|
| celyxi1 | 80 % | 92 % | 33 % | 1.6 s | 0.72 s | 0.40 s | 50 / 15 / 17 / 17 % |
| celyxi2 | 60 % | 96 % | 34 % | 2.1 s | 0.90 s | 0.73 s | 30 / 14 / 46 / 10 % |
| celyxi3 | 51 % | 91 % | 20 % | 2.0 s | 0.57 s | 0.57 s | 66 / 9 / 12 / 12 % |
| celyxi4 | 50 % | 93 % | 21 % | 1.8 s | 0.60 s | 0.57 s | 29 / 13 / 53 / 5 % |
| ricks | 63 % | 96 % | 24 % | 2.2 s | 0.80 s | 0.78 s | 66 / 28 / 3 / 3 % |
| ricks2 | 71 % | 94 % | 37 % | 2.3 s | 0.87 s | 0.63 s | 50 / 4 / 32 / 14 % |
| ricks3 | 67 % | 90 % | 31 % | 2.2 s | 1.03 s | 0.60 s | 27 / 42 / 27 / 4 % |

What both share (this is the bar whatever the style):
* **The camera is never still**: drifting 90-96 % of the time, moving >10 %/s 50-80 %.
* **A move every 1.6-2.3 s**, each 0.6-1.0 s long, velocity peak at 35-50 % of the move (soft start, longer settle).
* **Push-in is the default move**; pull-back is the reveal; lateral when a scene has two sides (court, race track).
* Celyxi's moves are shorter (0.6-0.7 s) because the shot itself is short; Ricks' are longer (0.8-1.0 s).

## 3. Look and sound

| | luma (0-255) | contrast (luma std) | saturation (HSV S, 0-255) | loudness | loudness range |
|---|---|---|---|---|---|
| Celyxi (4) | 97-120 | 53-59 | **116-140** | -13.1 to -14.0 LUFS | 2.5-5.7 LU |
| Ricks (3) | 113-136 | 48-51 | 94-122 | -14.0 to -14.2 LUFS | 1.7-2.6 LU |

* **Celyxi:** darker, denser, more saturated. Warm practical lights, strong back/rim light, shallow depth of field
  (background in bokeh), dusk and candle scenes. Faces often fill the frame (ECU reactions with sweat, green-sick,
  bulging eyes). Symbolic inserts (a heart with a sign, an ear, an eye) for abstract lines; 3D text inside the scene once.
* **Ricks:** brighter, cleaner. Hard sun shadows and window light shafts, one accent colour carries the story
  (the pink cell). Top-down prop inserts (paint pour, stopwatch), aerial establishing shots for "the whole country".
  Visual gags drawn into the world (cracks under the heavy inmate, the knitted scarf growing).
* **Both:** word-by-word captions, small, centred in the lower-middle; -14 LUFS (our LOUD gate already matches).

## 4. Where Short #13 stands (from the takes, not yet measured on a render)
* 13 takes plus about 5 in-take cuts → **~18 hard cuts, 2 whips, 0 dissolves** in ~54 s, **ASL ~2.9 s**.
* That is in between the two styles: too many cuts for Ricks (0-1), too few for Celyxi (25-32 a minute).
  Cross-dissolves now exist: `crossDissolve()` (camera/punch.ts), blended after the render by `tools/dissolve.py`.
  Short #13 uses 6 (s02, s04, s05, s08, s10, s11) → about 11 hard cuts left.
* To measure ours the same way: upload the preview mp4 to `noxbit-refs/ours/` and run `refmeasure` on it.

## 5. Targets (pick ONE style per Short; **Noxbit = Ricks style**, chosen 2026-12-12)

| | Ricks-style Short | Celyxi-style Short |
|---|---|---|
| hard cuts / min | 0-2 | 25-32 |
| dissolves / min | 6-10 (at place/time changes) | 0-2 |
| ASL | 5-7 s | 1.7-2.6 s |
| camera moving | ≥ 65 % | ≥ 50 % |
| move every | ~2.2 s | ~1.8 s |
| sets per Short | 3-5 places, travelled through | 6-10 places + inserts |
| look | bright, hard sun, one accent colour | darker, saturated, warm practicals, shallow DOF |
