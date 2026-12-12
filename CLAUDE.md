# Noxbit — Animated Shorts Production Bible

Channel: **@noxbit** (3D-animated bizarre true stories, real-life loopholes, & secret engineering).
Kit root: `.claude/skills/animated-shorts-kit/` | Code root: `.claude/skills/animated-shorts-kit/code/`

---

## 1. Core Workflow & Token Discipline
- Always read this file, `QUICKSTART.md` (commands + file roles) and `PROGRESS.md` (current state only) before starting or resuming any video. Old Shorts live in `archive/`; read them only on request.
- New Short: `.\new-short.ps1 <id> "<title>"`. End of every chunk: `.\chunk.ps1` (run from `code/`) and paste its summary into `PROGRESS.md`.
- Follow `.claude/skills/animated-shorts-kit/01_WORKFLOW.md` and `02_STORY_FORMULA.md`.
- **Script target:** 160–185 words (~48–55s). Structure: 0–5s cold-open action hook → quick setup → everyday analogy twist around 0:30 → punchy callback closer.
- **Stop for approval** after Step 2 (script + shot plan + `PROGRESS.md` update) before generating audio or writing scene code.
- Build in small chunks (Sets/Props → Shots 1–7 → Shots 8–14 → Shots 15–20) so the user can `/clear` between chunks.
- Run `npm.cmd run gates` (Windows PowerShell) after every chunk and update `PROGRESS.md`.

---

## 2. Noxbit Visual Signature (Full Lighting Mode)
- **From Short #13 Section 13 (locked look) wins over anything below that disagrees** (stickman cast, night-toon rig, `MOOD` / `PRACTICALS` / `SET_PAINT` belong to Short #12 and older).
- Always design for `REMOTION_LOOK=full` (`08_PREMIUM_LIGHT.md`).
- **Palette:** Warm golden/amber key light (`#ffdfa8`) vs. cool deep-navy/slate shadows & fill (`#1e3a5f`–`#3b5998`), crisp rim highlights on foreground subjects, and subtle `<fog>` for background depth.
- **Studio v5 Stickman style (default from Short #12; Section 12):** stickman cast (`setCharModel('stick')`) in moody night-lit sets (`nightToon` + `nightLamp` + `PRACTICALS` + `SUBJECT_POOL`), one-word white captions (`CAPTION_STYLE = 'single'`). The palette and cyan rules below still apply to badges, HUD pills and FX.
- **Noxbit Cyan brand standard (Studio v3.5):** `#38BDF8` is the channel accent. Captions highlight the spoken word in Noxbit Cyan with a 1.0 → 1.12 → 1.0 pop (engine `Video.tsx`, automatic; from v5 only when a Short keeps `CAPTION_STYLE = 'kinetic'`); the frame-0 badge is the shared `TH.Badge` (dark navy slab, white uppercase, cyan bar + underline). Keep the screen clean: never add a channel watermark.
- **Mid-video mood presets (v3.5):** `look.ts` `MOOD = moodShift(LIGHT_SHIFT.frame, 'noirBlue' | 'chaosRed' | 'golden', {amount, ramp})` (cool noir / warm sunset tension haze / bright sunlit energy); `moodSequence()` for preset → preset. No overlay hacks for a mood change.
- **The hero (from Short #13): the TOON CAST hero (s15 point 1).** The user scratched Noodle (Shorts #13 and later never use his cowlick / scarf / cyan shoes); the engine's Noodle model and `setNoodleOutfit` stay as the renderer and for older Shorts. His look is fixed except the hoodie colour (cast.ts `NOODLE_TOP`; never cyan, never the previous Short's).
- **Fresh cast every Short (everyone except the hero):** Never reuse the same supporting-cast outfit/colors across consecutive videos. Use distinct outfits/accessories in `rig.tsx` / `charparts.ts` and leverage the kit's 16 facial expressions + gaze tracking (`CHARACTERS.md`). v3.5: opt every new Short into the face polish in cast.ts (`setFaceStyle({shine: true, crisp: true})`: glossy eye catch-lights + crisp mouths; `_template` already does) and start from the era presets `slouchHat`, `suitTie`, `trenchCoat`, `uniformCap` in `chars/outfits.ts` (QUICKSTART "Cast presets").
- **Backward compatibility:** Any shared edits to `rig.tsx`, `look.ts`, or `charparts.ts` MUST use optional props with safe defaults so older videos (`02_pudding_guy`, `03_dollar_coin`, `04_atm_glitch`) keep passing `npm.cmd run gates`.

---

## 3. Smooth Motion & Camera Grammar (`03_CAMERA_GRAMMAR.md`)
- **Strict determinism:** Drive 100% of animation with `useCurrentFrame()` and Remotion `spring()` / smooth easing. NEVER use `useFrame()` delta, `THREE.Clock`, or `Math.random()`.
- **Camera travel over hard cuts:** Follow `takes.ts` grammar—keep the camera moving ~75%+ of the time (push-in, pull-back, slow drift between subjects, ~3.5–5s average shot length) instead of choppy 1–2s hard cuts.
- **Editing style = Ricks Clips (chosen 2026-12-12, measured in `09_REFERENCE_SCORECARD.md`):** one camera travels through each place for 5-7 s; every change of PLACE or TIME is a 5-frame `crossDissolve(rf(R.sNN))` in `takes.ts` CAM_FX (it must sit on a take boundary, gate TIMING; `render.ps1` blends it after the render with `tools/dissolve.py`; the studio preview still shows a cut). Hard cuts only for a punchline or mood switch (target 0-2 a minute). A camera move every ~2 s, moving ≥ 65 % of the time. Borrow Celyxi's look only (shallow depth of field, warm practicals, big reaction close-ups), never its fast cutting. Never copy either channel's characters, sets or gags.
- **Natural staging:** Angle seats, vehicles, and characters at natural 3/4 views—never flat front-facing toward the camera unless intentional for a comedic beat.

---

## 4. Non-Negotiable 3D Quality Guardrails
Before marking any chunk complete, verify every scene obeys these rules:
1. **Enclosed roofs & ceilings:** Every interior and exterior building MUST have a solid roof/ceiling (no open sky voids).
2. **Grounded props:** All tables, drink trays, crates, and furniture MUST have visible legs/bases resting flush on the floor (no floating surfaces).
3. **Clear glass windshields:** Vehicles must have framed, low-opacity transparent glass windshields (`opacity ~0.22–0.3`).
4. **Visible seated legs:** Whenever a character sits on a chair or sofa, thighs rest on top of the cushion with knees bent and lower legs/shoes clearly visible in front (never clipped inside cushions).
5. **No z-fighting or flickering accessories:** Lock each character to ONE consistent head accessory per shot, offset cleanly outward (`0.01–0.02` units) from the head/hair mesh, and set `frustumCulled={false}` on close-up rigs.
6. **Clean IK & upright text:** Keep hand IK grip targets safely clear of shoulder dead-zones, and orient all coin/screen/sign text upright facing the camera.
7. **Clean shadows:** Tune `shadow-bias` / `shadow-normalBias` to prevent patchy character shadow acne; disable shadows on sky/aerial shots where floating shadows look unnatural.

---

## 5. Audio, SFX & Visual Self-Check (`06_CHECKS.md`)
- **Voice:** `edge-tts` (`en-US-AndrewNeural` or `en-US-ChristopherNeural`) + Whisper `words.json` / `timeline.ts` with zero-duration words fixed.
- **Mix target:** Continuous subtle music/ambience bed 10–15 dB under voice (-14 LUFS) plus punchy micro-SFX on key visual beats when available in `public/_sfx/`.
- **Visual self-check before finishing:** Run `src/engine/tools/sheet.py` to generate a contact sheet and inspect it for missing roofs, clipping, dark faces, or floating props before handing off to the user.

---

## 6. Cinematic Polish & Story Beats (Reverse-Engineered)
1. **Mid-video lighting shift:** Shift `TOD` / lighting mood on the story turn (e.g. crisp daylight for setup → golden-hour amber or moody overcast for the twist). Give hero props lower `roughness` (0.2–0.35) for crisp specular highlights.
2. **X-ray & in-world info:** For engineering/loophole beats, use glowing wireframe/cutaway highlights, sleek top progress/status pills (e.g. `GRIP ✓/✗`, step tracker), or in-world 3D stat signboards instead of plain text.
3. **Smooth transitions & FX:** Use 4–6 frame fog/flash wipes or whip-pans for time jumps, and add deterministic `useCurrentFrame()` particle FX (sparks, steam, dust, rain) on action beats.
4. **0:35 visual analogy cutaway:** Include one 5–8s everyday visual analogy cutaway around 0:35 to explain the twist, then return to the climax.
- **FX kit** (`code/src/engine/noxbit/NoxbitFX.tsx`): `<XRayCutaway revealFrame={n} accent="amber|cyan">` wraps only the shell/roof (3D; interior stays outside as a sibling).
- `<NoxbitPillHUD label state="active|pass|fail" enterFrame exitFrame steps={{total: 3, current: 1}}/>` is 2D DOM: render it from an optional `export const Overlay` in the video's `set.tsx` (props `f, rt, width, height`), never inside `SetBefore`/`SetAfter`.
- `<StatBoard3D title counter={{to}} | compare={{before, after}} mount="legs|wall|none" revealFrame/>` (3D). In sets that cue on the warped story `f`, pass `frame={f}`.

---

## 7. Noxbit Creator Fingerprint, Retention & Assets
1. **Win the first second:** Start mid-action with a visual contradiction (no fade-from-black, no empty room) and no dead silence >0.35s. For Short #7 onward, frame 0 is the dedicated thumbnail (Section 8) and the mid-action opening starts at frame 1. The thumbnail replaces the earlier "hero frame in the first 3s" rule.
2. **Value + fast & hype:** Every Short teaches 1 real takeaway principle (psychology, physics, or engineering) AND includes 1–2 high-energy "delayed-fuse" jokes (clever blink-and-you-miss-it asides, delivered without pausing). At Step 2 approval, always flag 2 lines for the user to tweak in their own voice.
3. **Recurring hidden prop:** Hide a dark blue cat subtly in the background of 1 shot per video (Noxbit Easter egg); never obstruct the main action. From v3.5 always use the official `<NoxbitCat position={[x, y, z]} rotationY={...} scale={1} />` (`engine/props/NoxbitCat.tsx`; royal / midnight blue `#1E3A8A` with the characters' black toon outline, blinking Noxbit Cyan eyes, tail swish, ear twitch; origin on the floor, 0.5 m tall at scale 1, use 0.6-0.8 beside a character). Never hand-build a new cat.
4. **Dynamic `edge-tts` tone:** Default to fast, punchy pacing (`--rate=+8%` to `+12%`). Per-beat rate/pitch shifts are allowed (faster/higher on hooks & jokes, slightly slower/lower on big reveals), stitched cleanly via FFmpeg.
5. **Mobile safe zone:** Keep key faces, `<StatBoard3D>`, and hero props inside the center-left 65% safe box (avoid the bottom 22% for captions and the right 15% for YouTube buttons). Anchor `<NoxbitPillHUD>` at `top: 12%`. Gate `SAFE` projects each take's faces / props for `_template` and Short #13+ (FAIL if a shot is outside on half its sampled frames or more, warn if less); older Shorts get the HUD check only.
6. **Reusable sets:** On Reuse Days, reuse/reskin existing sets (`US Mint`, `Marble Bank & Vault`, `Curved First-Class Cabin`, `ATM Vestibule`, `Pub/Bar`, `Luxury Penthouse`, `Police Interview Room`, `Airline HQ office / gate`) and our 4 custom Noxbit characters, always with the `v3` prop (Section 10).
7. **Windows PowerShell:** Always use PowerShell syntax (`npm.cmd`, `npx.cmd`, `;` instead of `&&`), render with `--gl=angle --concurrency=4`, and use the Remotion-bundled `ffmpeg.exe`.

---

## 8. Mandatory 1-Frame Shorts Thumbnail (Short #7 and all future Shorts)
1. **Dedicated frame 0:** Render a separate hero composition on `frame === 0` only (1 frame, 33ms at 30fps). It is its own staging, not a reused moment from shot 1.
2. **No captions:** Explicitly hide all word-by-word captions/subtitles on frame 0. Do not rely on the first word starting after frame 0.
3. **Framing:** Frame tightly on the main character + the key hero prop, with high-contrast lighting and a clear silhouette.
4. **Badge text:** Optional; if used, 2–4 bold words max across all badge text, placed in the upper or lower safe zone, never overlapping the hero prop or the character's face. The mobile safe zone (Section 7.5) still applies.
5. **Visual verification:** Render a frame-0 still and inspect it during **Step 4 Chunk 1** and again during **Step 5 polish**, checking rules 1–4. Do not mark either step complete without this check.

---

## 9. Analytics-Driven Hook & Retention Rules
Data from Shorts #1–3: APV 54.2% → 66.1% → 83.1%, but Stayed to Watch only 57–64% (target 70%+) and 0 shares.
1. **Frame 0 visual shock:** Never open on a dark, static, or empty establishing shot. Frame 0 (the Section 8 thumbnail) MUST show a brightly lit, high-contrast, visually absurd hero prop or mid-action chaos (e.g. the 12,000-pudding-cup tower).
2. **0:00–0:08 retention lock:** No throat-clearing or backstory. The first 2 sentences carry pure stakes/conflict, with a camera move or visual payoff within 3s (70% intensity hook). Delay setup/context until after 0:08.
3. **Preserve mid-to-end pacing (keep 83%+ APV):** 51–53s runtime, 160–175 words at `+10%` to `+12%` edge-tts, no pauses ≥0.35s. Keep the ~0:35 visual analogy cutaway and the mid-video lighting shift.
4. **Shares & subs:** End with one sharp, quotable real takeaway in the final 4s. Log the exact timestamp/shot of the dark blue cat Easter egg in `PROGRESS.md` for the pinned comment.

---

## 10. Studio v3 Motion & Texture Rules (mandatory from Short #8 / video `08_...`; gate `V3`)
Every new Short (New Set AND Reuse Set) ships with Studio v3. `new-short.ps1` copies a `_template` that already satisfies all four rules; keep them while staging for real. Gate `V3` in `npm.cmd run gates` FAILS the template and videos `08_` onward; videos 01-07 only get warnings.
1. **`hopWalk` + `handheldDrift` (default ON):** every `act: 'walk'` uses the default hop (never `walkStyle: 'classic'`); never export `HANDHELD = 0` or `handheldDrift(0)`. Raise it (`handheldDrift(1.6, from, to)`) for nervous beats.
2. **At least 3 `crashZoom` / `reactionPunch` beats per Short:** `CAM_FX` in `takes.ts` (`PUNCH` real frames, retimed on the real voice) and/or `punch: frame` on a `PersonP`. Crash from FS/MS at 1.2-1.25x with `{hold: ~24}`: a tighter base or a longer hold crops the head (CROP gate).
3. **At least 1 `povProp` close-up or `XRayShell` cutaway per Short.** OTS needs the prop >= ~1 m from the viewer's head; give the PROPS box the prop's real half-size (v3.1: the camera no longer backs off on small boxes; `close` 1.6x, 2.5 deg Dutch `roll`, 6 % `creep` are the defaults).
4. **`ProceduralMaterials` on all major walls/floors** (`woodPlank`, `brickWall`, `plasterWall`, `carpetPattern`, `cobblestone`, `metalRivet`), **plus 2+ `NoxbitFX` comic accents** (`SpeedLines` on a crash, `RadialStarburst` behind a reaction, `VolumetricSunbeam` indoors / in shade).
- **Reuse Sets:** always pass `v3` (`<BankLobby v3 />`, `<MintHall v3 />`, `<FirstClassCabin v3 />` / `<Cabin v3 />`, `<SetA|SetB|SetC|SetD v3 />` = ATM street / pub / penthouse / interview room, `<AirlineHQ v3 />` = office, `+ gate`/`war`). That swaps in the textures and the sunbeams (`engine/noxbit/reuseSkins.tsx`, list in `environments.ts` `V3_READY`); omitting it keeps the old flat look, which is how Shorts #1-#7 stay unchanged. There is no courtroom set yet.


---

## 11. @noxbit Viral Story & Monetization Rules
- **Topic filter:** Never pitch overdone famous stories. Prioritize curiosity gaps: (a) an ordinary object causing huge chaos, (b) an underestimated person proven right, or (c) a clever loophole.
- **6-step looping script (35-54s):** (1) Frame 0 visual shock + the most surprising fact in second 1 (no intro, no year-first opener); (2) who/stakes in 1 sentence; (3) escalating problem; (4) twist; (5) payoff at the end; (6) **seamless loop**: the final clause flows directly back into word 1 (pushes APV >100%). Weave the 1 real takeaway naturally into the closing beat, never a bolted-on preachy lesson.
- **Mute-proof visuals:** Every shot must tell the story with sound off (clear props, bold readable signs, expressive reactions).
- **Monetization shield (Noxbit fingerprint):** Always differ from stock templates: Studio v3 motion/textures/SFX (Section 10), 2 custom delayed-fuse jokes, ~0:35 visual analogy cutaway, mid-video lighting shift, and the hidden dark blue cat Easter egg.
- **Captions:** `audio.cmd` writes `voiceover/<id>/<id>.srt` from `words.json`; upload it as English captions in YouTube Studio for every Short.
---

## 12. Studio v5 Stickman Style (Short #12; from #13 only its acting rules apply, see Section 13)
Short #12 is built on this. From #13 keep points 4-4e, 4b, 5, 6, 7 and 8 (acting, contact, listeners, lip sync, camera, captions); the stickman cast and the night rig (points 1, 3, 3b) are replaced by Section 13.
0. **From Short #13 the hero is the TOON CAST hero (s15; Noodle was scratched), drawn by the Noodle renderer** (s2): `setCharModel('noodle')` for an all-Noodle-style cast, or keep `'stick'` for the extras and opt the hero in with `setNoodleHero(HERO)`. Same rig and `computePose`, so beats, REACT, faces, autoListen, lip sync, CROP / framing gates and the scarf all work. Everything below still applies to him.
1. **Cast = stickmen:** `setCharModel('stick')` in cast.ts (round white head + heavy ink outline, slim garment torso in the outfit colours, ink stick limbs, ball hands, tiny dark shoes). Same rig as the Capsule Hero, so every act, expression, brow, hat, held prop, `jump` / `impact` / `punch` and the CROP / framing gates work unchanged. Proportions: `Object.assign(STICK, {...})` in cast.ts; per Look `stickCol` / `stickShoe`.
2. **Costume is the silhouette:** every role gets its own hat or uniform so a viewer can tell who is who at phone size with no caption (police cap, chef hat, helmet, trench + fedora...). Never two characters in one shot with the same head shape + colour.
3. **Moody light, one source:** night / interior shots use `TOON_LIGHT = toonLight('nightToon')`, `MOOD = moodShift(1, 'nightLamp', ...)`, `SUBJECT_POOL` and 1-2 warm `PRACTICALS` per shot placed near the subject (street lamp, torch, lantern, desk lamp, TV). Every shot has a time of day and ONE main light. Day stories may keep the v4 rig (template comments say which 3 lines to swap). Frame 0 stays bright (every night hook starts at frame 1; gate FRAME0 >= 85 luminance).
3b. **Night paint:** look.ts `SET_PAINT = (shot, f) => (f < 0.5 ? null : 0.65)` darkens, cools and desaturates every SET surface (walls fade darker toward the ceiling) while characters, crowds, lamps, glowing screens and the sky stay as they are, so the practicals' pools carry the picture. 0 = off .. 1 = strong (0.6-0.8 for night interiors); lift it for the analogy cutaway; keep frame 0 at null. The engine applies it to the story's own custom materials too (or call `paintNight(mat)` from look/premium.ts).
4. **Pose-to-pose acting (gate `V5`, Short #12+):** reactions and gestures are KEY POSES from `engine/chars/acting.ts`, set with `PersonP.beats` = `beats(f - lf, [[frame, pose, opts], ...])` or a phrase (`REACT.ohNo / shock / gasp / doubleTake / nervous / facepalm / defeated / determined / smug / idea / scheme / explain`). Each key snaps in (anticipation -> move -> ~12 % overshoot -> settle, eyes lead and hands trail) and then HOLDS (breathing + a slow head drift only). Never `act: 'panic'` or `tremble` (gate FAIL): a held `recoil` / `clutchHead` sells fear, looping flails read as a glitch. Prefer `REACT.explain` + `talk: true` over the random `act: 'talk'` (gate warns). At least 3 `beats(...)` tracks per Short. One strong pose per caption line, held at least ~0.7 s; let the face (expr / brows) and the narration carry the joke.
   Characters look at each other / at the prop, not at the lens (`gaze` = partner or prop; `'cam'` only for a deliberate aside); give every line a verb on screen (a pose, `holdProp` / `held`, `jump`, `impact`, `fx`). No line plays over an idle loop.
4a. **Smear frames (automatic with beats):** on the fastest 1-2 frames of a pose snap the arm stretches along its path and leaves 1-2 fading forearm + hand ghosts behind the body (never over the face). Slow (`ease: 'smooth'`) and `'cut'` keys never smear; one key: `{smear: false}`; one track: `beats(...)` then `.smear = 0` or a value up to ~1.5; whole Short: `SMEAR.amount = 0` in cast.ts.
4c. **Hands touch the world:** a beat key can put a hand ON a world point from layout.ts (`{reach: DOOR_P}`, `{reachR: ..., grab: true}`) or point a straight arm AT one (`{aim: SUSPECT_P}`); the arm is solved every frame (auto hand side, stretch up to 1.45x, depth toward the camera), the eyes look at it. Phrases: `REACT.knock(t, door, me)`, `REACT.tapShoulder(t, other, me)`, `REACT.grab`, `REACT.handOver`, `REACT.pointTo`. A prop that must follow a hand reads `charPts(person, f, cam).handR` (engine/camera). Use contact on every prop beat instead of a hand floating near the prop.
4d. **Listeners:** call `autoListen(P)` before `autoGaze(P, Mt)` in stage() (template does): everyone within 6 m of a `talk: true` character looks at the speaker's face, tilts the head toward them, nods just after each spoken phrase (from the voice pauses, with a blink) and glances away every few seconds. Never a loop. Add a reaction on the punchline with beats: `REACT.laugh`, `REACT.skeptical`, `REACT.nodYes`, `REACT.headShake`, `REACT.shock`. `listen: false` opts one person out. Beat keys: a NAMED pose is a whole new pose; an object key (`{y: 0.02}`) keeps the previous pose and changes only what it names.
4e. **Pose sounds (automatic):** big reaction poses (recoil, handsUp, clutchHead, coverMouth, facepalm, headInHands, fistsUp, armsWide, pointUp, salute, wave, laughing, crouch) get a quiet whoosh on the middle of their snap; talking gestures stay silent; contact keys make their own sound when the hand lands (`REACT.knock` = knuckle knocks, `REACT.tapShoulder` = soft pops). Never more than one swish per character per 10 frames, and none within 4 frames of a camera crash / whip / punch sound. Any key: `{sfx: 'pop' | 'thud' | 'knock' | 'stamp' | 'slideWhistle' | ..., sfxDb}` (sound when the move lands) or `{sfx: false}`. Off for a Short: set.tsx `export const POSE_SFX = false`.
4b. **Real lip sync:** `audio.cmd <id>` now runs Rhubarb Lip Sync on the finished voice and writes `src/videos/<id>/mouth.ts` (step `lipsync`; re-run alone with `--from lipsync`). Set `talk: true` only on the character SAYING the line (a quote, an aside to camera): the mouth follows the real words and shuts in every pause. One-time install on this PC: `python src/engine/tools/lipsync.py --install`. Gate `V5` warns when characters talk but `mouth.ts` is empty.
5. **Camera inside the world:** per Short at least 2 prop close-ups / POV (`povProp`), 1 low or high angle, 1 over-the-shoulder; and 1 crowd / scale shot (many extras `bg: true`) when the story has a crowd.
   Crowds: `<StickCrowd>` (engine/environment/StickCrowd.tsx) in set.tsx draws hundreds of stickman extras in 9 instanced meshes: layouts `area` / `line` / `points`, actions `idle` / `watch` / `cheer` / `march` / `sway`, `react={frame}` = a staggered startle wave, `face` = what they look at. Keep ~1 m between extras when their arms must read (denser = heads hide the arms).
6. **Facts live in the world:** at most ONE placard / sign card per Short (refines s11 "bold readable signs"); show numbers on in-world objects instead (a counter board, a flip clock, a stamped document, a scoreboard on a wall). Keep the ~0:35 analogy cutaway.
7. **Captions:** `CAPTION_STYLE = 'single'` (one white word at a time, small pop, outline + shadow, `CAPTION_Y` default 0.70). Keep the cyan `TH.Badge` on frame 0.
8. **Own the style:** this look is spreading fast; never copy another channel's characters, sets or gags. The Noxbit fingerprint (s11) still applies: dark blue cat, deadpan narrator, delayed-fuse jokes, analogy cutaway, lighting shift.

---

## 13. LOCKED LOOK: cinematic + Noodle (hard rules, default from Short #13)
`_template` is wired for all of this; Shorts #1-#12 are unchanged. Never swap the look or restyle the hero without the user asking. Gate names in brackets run for `_template` and `13_`+.

**Look [NOODLE]**
- look.ts `LOOK_PRESET = 'cinematic'`; light comes from the set kits (`engine/kits/cine`): `wetStreetNight`, `cosyInterior`, `autumnPark`, `backStreetNight`, picked per shot in layout.ts `KIT_OF`.
- Render with `.\render.ps1 <id>` (QUALITY `preview`, 540x960) and `.\render.ps1 <id> -Quality final` (the upload file, 1080x1920). Temp files stay on D:.

**Hero [NOODLE, CAST]**
- The hero is the TOON CAST hero (s15 point 1): cyan beanie with a pom-pom over dark hair tufts, a hoodie in this Short's colour (`NOODLE_TOP`), navy jeans, white sneakers, lopsided deadpan squint. He walks with `walkStyle: 'stride'`.
- Only his hoodie colour changes per Short (cast.ts `NOODLE_TOP`; never cyan or navy, never the previous Short's).
- Supporting cast is fresh every Short in colours and outfit (cast.ts `SUPPORT_COLOURS`), each with its own `setToon()` look (hat or hair, face, costume). Nobody shares the hero's beanie or hoodie.

**Staging**
- Dialogue [TALK]: the default framing is a **3/4 two-shot**: both turned ~3/4 toward each other (never side by side facing the camera), MS-wide (**knees up**, no feet after the scene's first second), with a **slow push-in**. A single close shot (knees out of frame) is **only for the punchline or a big reaction**, with a `crashZoom` / `reactionPunch` on it. Shot lengths stay at 3.5-5 s average: one two-shot take runs over several lines, never a cut on every line. `_template` s09-s12 is the example (`twoShot` / `single` in takes.ts; partners 0.75 m apart across the frame, `partnerOf` in layout.ts; bodies turned ~30 deg to each other with `PersonP.bodyYaw` = +`TALK_YAW` screen left, -`TALK_YAW` screen right; compact arm poses, never `palmsOut` / `shrug` / hanging arms; captions under the hands, look.ts `CAPTION_Y` 0.77). The gate also needs the two-shot on >= 50 % of each dialogue scene.
- No dead holds [ALIVE]: every character does something (reaction, look, small move) at least every 2 s. A prop held out gets taken or reacted to.
- The prop or object a line refers to is in frame on that line [LINE]: list each one in takes.ts `LINE_PROPS`. The gate checks only what is listed, so list them all at Step 2.
- Expressions match the line's emotion (a reveal gets shock / `REACT.doubleTake`, never sad) [EMOTE checks only the `REVEAL` shot; every other line is checked by eye on the stills].

**Sound [LOUD]**
- Final mix -14 LUFS (+/-0.5), true peak <= -1 dBTP. `mix.py` and the gate hold voice + bed to it; `render.ps1 -Quality final` masters and re-measures the upload file.

**After the gates pass, still look at the contact sheet:** the gates cannot see a washed-out face, a prop hiding the hero, or an expression that is wrong for its line.

---

## 14. FLAT CARTOON LOOK (default from Short #14; learned on Short #13)
Competitor Shorts in this style read as ONE drawn world: inked characters in flat, simple, cartoon-coloured sets. Real photo textures and
photographic 3D models next to the inked Noodle make a video look cheap. `_template` is wired for all of this; Shorts #1-#13 are unchanged.
1. **Cel-shade every 3D model:** cast.ts `MODEL_STYLE.toon = {shade: 0.62, sat: 1.0}` (engine `render/cinematic/CineFX`). One model can
   override with its own `toon` prop. Real models that are black or glossy in life (bin bags, tyres, rubber) get a flat colour with
   `tune={[{match: /./, color, noMap: true}]}`: pure black reads as a blob, not an object.
2. **No photo floors outdoors:** `<FlatGround at={here} color=.../>` (engine `environment/FlatGround`) over a kit's cobbles / leaf lawn /
   wet asphalt (template set.tsx does it for the outdoor kits via `FLAT_GROUND_COLOURS`). Story sets use flat colours, not `usePBRMaterial`.
3. **Muted, believable palette:** garbage = slate, dark green, white; cardboard = dull tan. Never pinks / bright orange for dirt or junk:
   the warm key light (`#ffdfa8`) pushes pale colours to pink and greens to mustard, so pick cooler, darker bases and CHECK A STILL first.
4. **Characters big:** the hero fills 40-80 % of the frame height in most shots (close / wide-lens, low angles), like the s09 T-shirt shot
   of Short #13. A held prop goes at the character's SIDE, never in front of the face.
5. **No statues:** stage.ts uses `livelyBeats` (engine `chars/lively`) as `beats`: more hold drift, more anticipation, and slow weight
   shifts inserted between keys more than 40 frames apart.
6. **Check stills before a full render:** render 2-3 dev stills of any changed set (a full preview takes ~5 min); look for black blobs,
   candy colours, empty ground filling >35 % of the frame, props hiding faces.
7. **A sound on every action:** set.tsx `export const ACTION_SFX = true` (template does): jumps, impacts and comic head overlays get their
   whoosh / thud / pop automatically. Give every line a physical action (`jump`, `impact`, a walk, `fx`), not only an arm pose.

---

## 15. DIRECTING KIT (default from Short #14; built on Short #13 from the competitor reference sheets)
The reference Shorts barely move their characters' bodies. The life comes from the CAMERA (it never stops), the FACE (changes about every
second), big chunky characters filling the frame, and 1-2 full-screen hits. `_template` is wired for all of this; Shorts #1-#12 are unchanged.
1. **TOON CAST (from Short #13; the user: "scratch noodle, just make a new design like the references"):** everyone is built the
   reference-cartoon way: a big round head (~45 % of the height) sitting OVER the top of an upright egg body (no neck), thin ink arms and
   legs, short legs (cast.ts `setNoodleBuild(NOODLE_CARTOON)` = the shared skeleton). WHO someone is comes from the costume, set per person
   with `setToon(who, {...})` (engine `characters/toonStyle.ts`): `hat` beanie / cap / party / bowler, `hair` tufts / slick / spiky / bob,
   `costume` hoodie / shirt / suit / vest (+ `shirt`, `tie`), `eyes` squint / round, `tache`, `specs`, skin, top, bottom, shoe colours.
   **Eyes like the user's reference:** no white catch-light dots (every look sets `glint: null`; that also drops the small second
   sparkle) and resting eyes half-lidded: cast.ts `setToonEyes({rest: 0.45})` (engine `toonStyle`, opt-in; per person `lidRest`).
   Surprise keeps wide-open eyes, happy keeps closed arcs.
   Inspired by the reference construction, never their characters (no copied caps, fringes, outfits, tool belts). The hero's look is in
   `_template` cast.ts; only his hoodie colour changes. Every person on stage needs a toon look (gate NOODLE). A new build changes the
   framing: re-run the gates (CAMIN / CROP / EDGE); two-shots use `fov` 44. Shorts #12 and older are unchanged (all opt-in).
2. **Camera presets** (engine `camera/directing.ts`, all wrap `U()`): `closeWide` (wide-lens 62 deg close orbit with roll + handheld,
   the default single), `lowHero` (low 3/4 hero push, el -4: lower puts the camera under the floor, gate CAMIN), `flyIn` (high swoop
   down onto the subject), `topDown` (overhead slow spin), `chase` (side tracking arc), `insert` (prop close-up = povProp with creep).
   Every take moves; a static hold is a bug. Keep dialogue two-shots (s13 TALK) as they are.
3. **Face track:** stage.ts appends `faceTrack(WORDS, shotStart, shotEnd, mood)` to the hero's / partner's beats via `mergeFaces()`
   (engine `chars/faceTrack`): the expression changes on stressed words (long words, numbers, before a comma), cycling the mood palette
   (`smug` / `worried` / `shock` / `happy` / `angry` / `tired`). Pick the mood per shot in stage.ts `FACE_MOOD`. Scripted expressions win:
   no face key lands within 20 frames after an authored `expr`.
4. **Burst hit:** `<BurstHit startFrame frame/>` (engine `noxbit/BurstHit`, 2D, set.tsx Overlay, REAL frames) on the 1-2 biggest beats
   only: ~7 frames of coloured rays on the screen edges around a see-through window on the subject, with `burstSfx(frame)` in set.tsx
   `SFX_EVENTS`. Pair it with the crashZoom on the same frame.
5. **Check stills, render in batches:** the user renders only when a big batch is done. Verify changes on 2-4 dev stills here first.
6. **3D clothes + outlines (opt-in, from Short #13):** cast.ts `setToonCloth({shade: 0.6, weave: 0.55, stitch: true})` gives every toon
   top and hat rounded shading, a fabric weave, stitched seams and a shoulder shadow; `setToon(who, {cloth: {print: {kind: 'dots' |
   'stripes' | 'check', col}}})` adds a print. Check a still: glossy black models still read as blobs. Any `<Model>` or
   instanced heap takes `ink={{w}}` = a navy outline shell, so bags and boxes read as separate objects.
7. **Toon close-ups in dialogue:** with `NOODLE_CARTOON` a toon single needs the head at ~90 % of the frame width before the knees leave
   the frame (gate TALK), so frame a punchline close-up as a CLOSE two-shot (hero's head ~55 %, the partner's head at the frame edge) instead.
8. **Face-off two-shot (from the user's reference, Short #13):** two characters either side of the frame, turned to each other, the camera
   dead centre at eye level looking DOWN the set (a hall, a runner, a gangway), so its lines and a bright doorway / the hero prop sit in the
   gap between the faces, extras lining both sides. Camera preset `faceOff` (engine `camera/directing.ts`); stage the pair across the set's
   long axis at the same depth (~0.86 m apart), keep the gap clear (props at the side or low). The bodies show whole: list the takes in
   takes.ts `FACE_OFF` (gate TALK then allows feet). Use the long-body build `setNoodleBuild(NOODLE_CARTOON_TALL)` so the pair fills the
   height; keep the right cheek inside the safe box (x <= 85 %).
9. **Clean edits (learned on Short #13's render):** a take's in-take hard cut is `{lead: 0, dur: 0.001}` (0.04 s leaves a half-way frame);
   an `irisWipe` shorter than ~12 frames reads as a black glitch frame (use a plain cut); never stack a `PersonP.punch` (reactionPunch) on a
   CAM_FX `crashZoom` frame, and keep `impact` / `jump` off a `BurstHit`'s 7 frames (the spring throws the head out of the window). Centre
   `BurstHit` on the face (screen fractions from the top-left) and check 2 stills inside its window. Mount `<ActionFX>` ONCE.
   Subject smoothing: keep `track` ~6 (never 0: the lens then follows every hop and landing squash = frame POPs); toon hops ~0.5 m.
   Near-white props under a strong warm key clip to glowing blobs: use light grey (~#979b93) for 'white' garbage, not off-white.
   `BurstHit` takes `fade={4}` (it snapped off in 1-2 frames). Script trims: never cut a word the code keys on (grep `ws(` / `wordF(`);
   gate TIMING counts Whisper words (~13 fewer than script words on Short #13), and a cut first word of a sentence keeps its pause.