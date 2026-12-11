# Noxbit: project handoff

*Updated 12 Dec 2026. Read this with `CLAUDE.md`, `QUICKSTART.md` and `PROGRESS.md` before you start or resume work.*

## Where things stand

The new style is **locked** in `_template` and is the default from Short #13 on:

- **Look:** detailed, lit 3D worlds (LOOK_PRESET `cinematic`) with 2.5D flat drawn characters.
- **Hero:** **Noodle**, who appears in every Short.

Shorts #1–#12 keep their old looks and still render unchanged.

The setup phase is finished. One small polish job (the two-shot) is left, and then Short #13 starts.

| Area | Status |
| --- | --- |
| Cinematic look + 4 set kits (`wetStreetNight`, `cosyInterior`, `autumnPark`, `backStreetNight`) | ✅ Locked |
| Noodle (design, stride walk, cloth scarf, 9 lip-sync mouths) | ✅ Locked |
| Clerk preset (`tallCoat`) | ✅ Done (not yet seen from side, back or walking) |
| Section-13 rules + gates (hero traits, dialogue, dead holds, line props, reveal reaction, -14 LUFS, safe zone for #13+) | ✅ Done |
| Temp files on `D:\youtube-shorts\.tmp` (`npm.cmd run clean-tmp`) | ✅ Done |
| Random black-frame bug (asset loading race) | ✅ Fixed, BLACK gate added (`--no-black` / `--black-n=3` to shorten) |
| Two-shot staging in `_template` (s09–s12) | ⏳ **Polish pending** (see Next step 1) |
| Short #13 | ⏳ Not created yet (topic chosen, script drafted) |

## Key locations

- **Project:** `D:\youtube-shorts\`
- **Kit:** `D:\youtube-shorts\.claude\skills\animated-shorts-kit\`
  - code in `code\`
  - Shorts in `code\src\videos\`, with `_template` and `01_example` to `12_accidental_invasion`
  - renders and sheets in `code\out\`
- **Noodle reference:** `D:\youtube-shorts\references\noodle2_reference.png` and `.svg`
- **Archive:**
  - `archive\look-lab-2026-12.zip` (the look lab and every Noodle test round)
  - `archive\pre-v5-*.zip`
- **Design canvas** (character directions, 10 build sketches, Noodle refinement): the claude.ai artifact *"Noxbit character directions"*.
- **Playbook skill:** `noxbit-stickman-production`, rewritten 11 Dec with everything below.

## Noodle: fixed traits (never change)

- an egg-shaped head with a curled cowlick
- the squint: one eye half-lidded, a cyan glint in the open pupil
- a short inverted-wedge torso (waist about 0.72 of shoulder width)
- long tapered navy limbs, with the arms just outside the torso
- round white mitt hands and big round cyan shoes
- a cyan cloth scarf

Only the **torso colour or outfit** changes per Short. Supporting cast: same family (navy ink, stick limbs, one cyan item each), with fresh colours every Short.

## How we work

- **One prompt per step.** Every prompt starts with "Read CLAUDE.md, QUICKSTART.md and PROGRESS.md first." Run `/clear` in Claude Code after each step and paste the summary back to the reviewing chat.
- **Which model:**
  - **Opus, high effort:** engine or rig work (`rig.tsx`, `look.ts`, `charparts.ts`, new characters, physics, walk), or any fix that has failed twice.
  - **Sonnet, medium effort:** sets, props, scripts, docs, single gate fixes.
  - **Sonnet, high effort:** number tuning on systems that already exist.
  - Skip max effort.
- **Low-memory laptop:**
  - previews use `--concurrency=2`
  - use `--frames=a-b`, never `--frame-range` (Remotion ignores it)
  - build review sheets from single stills, one at a time
  - keep C: free (temp files already go to D:)
- **Rendering:**
  - Claude Code runs previews with `.\render.ps1 <id>`.
  - **You run the final upload render yourself in PowerShell:** `.\render.ps1 <id> -Quality final` (1080x1920, mastered to -14 LUFS).
- **Reviewing:** when this chat is linked to the desktop app, Claude can pull stills and videos straight from `code\out\` to check them. Claude cannot hear audio, so watch everything once with sound yourself.
- **Shutdown after a long task:** add this line to the end of the prompt (cancel with `shutdown /a`): "When finished and PROGRESS.md is saved, run: shutdown /s /t 120"

## Known open items

- The full template has not been rendered end to end in the new style.
- `render.ps1` has not done a full final run yet (its mastering step works).
- The emotion gate checks only the reveal shot; check other expressions by eye.
- The prop check covers only what is listed in `LINE_PROPS`.
- For each new Short, list any extra models or textures in `ASSETS` in `set.tsx` so they load before the first frame.

---

## Next steps

### 1. Two-shot polish (Sonnet, high effort)

Review of `out\twoshot\twoshot_f700.png` and `twoshot_f880.png` found three problems:

1. Both characters still face the camera square-on.
2. They stand too close (the Clerk's arm crosses Noodle's chest, and Noodle touches the left edge of the frame).
3. Placeholder captions sit on their chests.

```
Read CLAUDE.md, QUICKSTART.md and PROGRESS.md first. Two-shot polish in _template (s09-s12), stills only:
1. Turn both characters ~30 deg toward each other (body yaw + head yaw + gaze), so it reads as a conversation, not two people facing the camera. Check the 2.5D cards still read at that angle.
2. Spacing 0.75 m (not 0.62) so no arm crosses the other character's body in any frame; keep both inside the safe zone, nobody touching the frame edge (Noodle's scarf/arm included). Pull the camera back slightly if needed.
3. Captions: the placeholder labels (w09_6, w11_8) sit mid-chest. Make sure CAPTION_Y puts captions below the characters' hands, in the lower safe area, for all two-shots; hide placeholder labels when the word list is empty.
Re-render the same two stills to out/twoshot/ (overwrite). Gates on _template only. Update PROGRESS.md.
```

Then have the two stills reviewed before you move on.

### 2. Short #13, Step 2: "The Garbage Barge Nobody Wanted" (Sonnet, high effort)

The topic is chosen: the 1987 **Mobro 4000** garbage barge. It carried more than 3,100 tons of Long Island trash, was rejected by 6 states and 3 countries over a hospital-waste rumour, sailed about 6,000 miles for 5 months, and ended up burned in Brooklyn and buried back in Islip.

(Pudding Guy was ruled out because it is already Short #2. Before suggesting topics, always check `code\src\videos\` for existing Shorts.)

The script is drafted and fact-checked: 172 words, and the last two words loop back into the first. It plans only and stops for approval:

```
Read CLAUDE.md, QUICKSTART.md and PROGRESS.md first. Short #13, Step 2 (plan only, no renders). Topic: the 1987 Mobro 4000 garbage barge. Run .\new-short.ps1 13_garbage_barge "The Garbage Barge Nobody Wanted".

SCRIPT (use exactly; 172 words; flag lines 6 and 10 for my rewrite):
1 This barge carried three thousand tons of garbage... and nobody on Earth would take it.
2 March 1987. New York's landfills are full, so a businessman rents a barge called the Mobro 4000, loads it with Long Island trash, and sends it south to North Carolina.
3 Easy, right?
4 Then a rumour spreads: hospital waste on board. North Carolina says no. Louisiana says no. Reporters start following it with helicopters.
5 Six states. Three countries. Even Belize said no.
6 It's like showing up to a party with a bag of trash and asking, "Can I leave this here?"
7 For five months, the barge sails six thousand miles. The garbage cooks in the sun. Someone even sells T-shirts: Garbage Barge World Tour '87.
8 Finally it comes home. The trash is burned in Brooklyn, and the ash is buried back in Islip... the exact landfill it left.
9 Six thousand miles to go nowhere.
10 Here's the thing: there is no "away." Every time you throw something away, it goes somewhere.
11 And sometimes... that somewhere is a barge. This barge.

PLAN, following CLAUDE.md section 13 and the benchmark checklist:
- Cast: Noodle as a fictional deckhand (torso: mustard-yellow rain jacket, not coral; all signature traits unchanged). Supporting: a harbour official from the tallCoat preset (fresh colours, clipboard, stamps "NO"), a reporter crowd via StickCrowd (vary, palette, hats). No real people named or depicted.
- Frame 0 thumbnail: the barge with a towering trash pile, Noodle on top, badge "NOBODY WANTS IT".
- Hook 0-3 s: low camera pushing in on the barge as a gull lands and the pile shifts.
- Sets: harbour at night (adapt wetStreetNight: docks, cranes, wet planks), open sea golden hour, stormy sea for the rejections, a Brooklyn incinerator, the Islip landfill for the loop. List any new CC0 assets needed (water, barge, tugboat, helicopter, gulls) with sources, and add them to ASSETS in set.tsx.
- Mood shift on line 5/6 (storm blue -> golden analogy cutaway -> sunset return).
- Prop cutaway with in-world UI: a rejection scoreboard "PORTS THAT SAID NO" ticking 1 -> 9. Map with the route drawn for line 7.
- Analogy cutaway (line 6): Noodle at a house party door holding a trash bag; host does a doubleTake.
- Crowd/scale: reporters and helicopters on the dock (line 4).
- Wind per shot (sea 0.6-0.8, harbour 0.3, interior 0.15).
- LINE_PROPS for every line (barge, NO stamp, helicopters, scoreboard, T-shirt, incinerator, landfill).
- Cat: sitting on top of the trash pile in one shot; log the timestamp.
- Shot plan: average 3.5-5 s, camera moving in 75%+, 3+ crashZoom/reactionPunch, a povProp (the T-shirt), 2+ NoxbitFX, 3+ beats tracks, no dead holds, expressions matching each line, dialogue (if any) as 3/4 two-shots.
- Last frame matches frame 1 for the loop.
Write the plan into PROGRESS.md and STOP for my approval.
```

**Before approving the plan:**

- Have the plan reviewed against the benchmark checklist.
- Rewrite lines 6 and 10 in your own voice.
- Keep the T-shirt line exactly as written. The souvenir shirt *"L.I. Garbage Barge - World Tour '87"* really existed.

### 3. After approval

Follow the normal workflow:

1. **Step 3:** audio (`audio.cmd`), then gates.
2. **Step 4:** build in chunks (sets/props + frame-0 still, then shots 1–7, 8–14, 15–20), running `.\chunk.ps1` and gates after each chunk.
3. **Step 5:** polish: contact sheet, benchmark checklist, look metrics, and an audio check by ear.
4. **Step 6:** you run the final render, then write 3 title options, a description, 3 hashtags, and upload the `.srt`.

Expect one extra round in Step 4: the new water and boat assets are being used for the first time.
