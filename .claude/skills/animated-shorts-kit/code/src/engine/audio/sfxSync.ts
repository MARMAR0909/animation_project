// Day 2 / Studio v3: auto-synced cartoon SFX. Pure (no React, no clocks): builds a cue list from the story's Studio v3 events,
// so every Short that uses them gets frame-accurate hits without touching the audio mix.
//   CAM_FX crashZoom  -> 'crash_hit' (0.18 s air pull into a low thud; anchor lands on the snap)
//   CAM_FX whipPan/whipTo -> 'whoosh'          CAM_FX irisWipe -> 'zip' (on the close for 'out', on the open for 'in')
//   CAM_FX camShake   -> 'thud'                PersonP.punch (reactionPunch) -> 'pop'
//   PersonP.fx shockLines (with `at`) -> 'sting'
//   STUDIO V5 PersonP.beats: every NAMED pose snap -> a quiet 'whoosh' on the middle of the move; keys with opts.sfx -> that sound when
//     the move lands (REACT.knock = knuckle 'thud's, REACT.tapShoulder = 'pop'). opts.sfx: false = silent key. set.tsx POSE_SFX = false = off.
//   SpeedLines live in the story's 2D Overlay (not scannable): declare them with `speedLinesSfx(frame)` in set.tsx `SFX_EVENTS`.
// Story hooks (set.tsx, both optional): `export const SFX_EVENTS: SfxCue[]` (extra cues, real frames) and `export const AUTO_SFX = false`
// (opt out). Shorts 01-07 use none of these events, so they get no extra audio. All frames here are REAL frames (useCurrentFrame()).
import type {CamFx} from '../camera/punch';

export type SfxName = 'pop' | 'crash_hit' | 'thud' | 'whoosh' | 'sting' | 'zip' | 'stamp' | 'riser' | 'stampSlam' | 'slideWhistle' | 'recordScratch' | 'knock';
export type SfxCue = {frame: number; sound: SfxName; gainDb?: number; src?: string};
/** file, anchor (s into the file where the hit lands), default gain (dB), length in frames to keep */
export const SFX_BANK: Record<SfxName, {file: string; anchor: number; gainDb: number; frames: number}> = {
  pop:       {file: '_sfx/pop.wav',       anchor: 0,    gainDb: -8,  frames: 9},
  crash_hit: {file: '_sfx/crash_hit.wav', anchor: 0.18, gainDb: -7,  frames: 23},
  thud:      {file: '_sfx/thud.wav',      anchor: 0,    gainDb: -5,  frames: 16},
  whoosh:    {file: '_sfx/whoosh.wav',    anchor: 0.22, gainDb: -9,  frames: 20},   // whoosh peaks ~0.22 s in: line the peak up with the whip's middle
  sting:     {file: '_sfx/sting.wav',     anchor: 0,    gainDb: -12, frames: 28},
  zip:       {file: '_sfx/zip.wav',       anchor: 0,    gainDb: -9,  frames: 10},
  stamp:     {file: '_sfx/stamp.wav',     anchor: 0,    gainDb: -6,  frames: 15},
  riser:     {file: '_sfx/riser.wav',     anchor: 1.6,  gainDb: -11, frames: 49},
  stampSlam:     {file: '_sfx/stampSlam.wav',     anchor: 0, gainDb: -11, frames: 18},
  slideWhistle:  {file: '_sfx/slideWhistle.wav',  anchor: 0, gainDb: -16, frames: 17},
  recordScratch: {file: '_sfx/recordScratch.wav', anchor: 0, gainDb: -14, frames: 12},
  knock:         {file: '_sfx/toy_thunk.wav',     anchor: 0, gainDb: -10, frames: 7},   // STUDIO V5: short wooden knuckle knock (REACT.knock)
};
export const speedLinesSfx = (frame: number, gainDb?: number): SfxCue => ({frame, sound: 'sting', gainDb});
export const stampSfx = (frame: number): SfxCue[] => [{frame, sound: 'thud'}, {frame, sound: 'stamp', gainDb: -9}];

// v3.5 cartoon accents: never auto-triggered (older Shorts sound the same). Put them in set.tsx `SFX_EVENTS`; `pop` / `whoosh` are the other two.
export const popSfx = (frame: number, gainDb?: number): SfxCue => ({frame, sound: 'pop', gainDb});            // callouts, sweat drops
export const whooshSfx = (frame: number, gainDb?: number): SfxCue => ({frame, sound: 'whoosh', gainDb});      // sprint / whip transition (frame = the peak)
export const stampSlamSfx = (frame: number, gainDb?: number): SfxCue => ({frame, sound: 'stampSlam', gainDb});  // "DEFEAT" / "JAMMED!" stamps (instead of stampSfx)
export const slideWhistleSfx = (frame: number, gainDb?: number): SfxCue => ({frame, sound: 'slideWhistle', gainDb});   // fails, twists
export const recordScratchSfx = (frame: number, gainDb?: number): SfxCue => ({frame, sound: 'recordScratch', gainDb});  // freeze / tension break

type PersonLike = {punch?: number | number[]; jump?: number | number[]; impact?: number | number[]; fx?: unknown; who?: string; beats?: {at: number; keys: [number, unknown, {d?: number; ease?: string; sfx?: string | false; sfxDb?: number}?][]}};
/** STUDIO V5 pose sounds: story frame -> cue (dedup key `${who}@${frame}:${sound}`) */
type PoseCue = {f: number; who: string; sound: SfxName; gainDb: number};
/** story-frame triggers of reactionPunch / shockLines on one person */
/** STUDIO V5: only big REACTION poses swish on their own; talking gestures (palmsOut, pointAt, shrug, handOnChest, ...) stay silent
 *  unless a key asks for a sound with opts.sfx (a whoosh on every gesture change gets tiring fast). */
const LOUD_POSES = new Set(['recoil', 'handsUp', 'clutchHead', 'coverMouth', 'facepalm', 'headInHands', 'fistsUp', 'armsWide', 'pointUp', 'salute', 'wave', 'laughing', 'crouch', 'takeBack']);
/** STUDIO V5: pose snaps (named poses, 'snap' ease, not on the first 2 frames of the track = a camera cut) -> quiet whoosh mid-move;
 *  keys with opts.sfx -> that sound when the move lands. Deterministic +-1.5 dB variation so repeats do not sound copy-pasted. */
function beatTriggers(p: PersonLike, out: Map<string, PoseCue>) {
  const tr = p.beats; if (!tr || !Array.isArray(tr.keys)) return;
  for (const [t, pose, o] of tr.keys) {
    const d = Math.max(1, o?.d ?? 8), ease = o?.ease ?? 'snap', who = p.who ?? '?';
    const v = (Math.sin((tr.at + t) * 12.9898 + who.length * 78.233) * 43758.5453) % 1, vary = 3 * (Math.abs(v) - 0.5);
    if (o?.sfx === false) continue;
    if (o?.sfx) { const f = tr.at + t + d; out.set(`${who}@${f}:${o.sfx}`, {f, who, sound: o.sfx as SfxName, gainDb: (o.sfxDb ?? SFX_BANK[o.sfx as SfxName]?.gainDb ?? -12) + vary}); continue; }
    if (typeof pose !== 'string' || ease !== 'snap' || t <= 2 || !LOUD_POSES.has(pose)) continue;
    const f = tr.at + t + Math.round(0.45 * d);
    out.set(`${who}@${f}:whoosh`, {f, who, sound: 'whoosh', gainDb: -18 + vary});
  }
}
/** ACTION SFX (opt-in: set.tsx `export const ACTION_SFX = true`; _template + Short #13 on): every body action gets its sound.
 *  jump = a quiet whoosh on take-off + a thud on the landing squash (trigger + 20); impact = thud + pop on the hit;
 *  comic head overlays bang / question / sweatDrop / redFace = a soft pop when they appear. */
function actionTriggers(p: PersonLike, out: {f: number; sound: SfxName; gainDb: number}[]) {
  const arr = (v: number | number[] | undefined) => v === undefined ? [] : Array.isArray(v) ? v : [v];
  for (const t of arr(p.jump)) { out.push({f: t, sound: 'whoosh', gainDb: -17}); out.push({f: t + 20, sound: 'thud', gainDb: -10}); }
  for (const t of arr(p.impact)) { out.push({f: t, sound: 'thud', gainDb: -7}); out.push({f: t, sound: 'pop', gainDb: -12}); }
  const fx = p.fx === undefined ? [] : Array.isArray(p.fx) ? p.fx : [p.fx];
  for (const r of fx) if (r && typeof r === 'object' && ['bang', 'question', 'sweatDrop', 'redFace'].includes((r as any).k) && typeof (r as any).at === 'number') out.push({f: (r as any).at, sound: 'pop', gainDb: -15});
}
function personTriggers(p: PersonLike, out: {pop: Set<number>; sting: Set<number>}) {
  if (p.punch !== undefined) for (const t of Array.isArray(p.punch) ? p.punch : [p.punch]) out.pop.add(t);
  const fx = p.fx === undefined ? [] : Array.isArray(p.fx) ? p.fx : [p.fx];
  for (const r of fx) if (r && typeof r === 'object' && (r as any).k === 'shockLines' && typeof (r as any).at === 'number') out.sting.add((r as any).at);
}

/** Build the cue list. `stage(f)` = story stage at story frame f; `storyF(r)` = story frame at real frame r; `total` = real frames. */
export function collectSfx(o: {camFx: readonly CamFx[]; total: number; storyF: (r: number) => number; stage?: (f: number) => {people: PersonLike[]};
  extra?: readonly SfxCue[]; poseSfx?: boolean; actionSfx?: boolean}): SfxCue[] {
  const cues: SfxCue[] = [];
  for (const e of o.camFx) {
    if (e.k === 'crash') cues.push({frame: e.at, sound: 'crash_hit'});
    else if (e.k === 'whip') cues.push({frame: e.at + Math.round(e.dur / 2), sound: 'whoosh'});
    else if (e.k === 'iris') cues.push({frame: e.mode === 'in' ? e.at : e.at - e.dur, sound: 'zip'});
    else if (e.k === 'shake') cues.push({frame: e.at, sound: 'thud'});
  }
  if (o.stage) {
    const trig = {pop: new Set<number>(), sting: new Set<number>()}, pose = new Map<string, PoseCue>(), act: {f: number; sound: SfxName; gainDb: number}[] = [];
    const fs: number[] = [];
    for (let r = 1; r < o.total; r++) { const f = o.storyF(r); fs.push(f); for (const p of o.stage(f).people) { personTriggers(p, trig); if (o.poseSfx) beatTriggers(p, pose); if (o.actionSfx) actionTriggers(p, act); } }   // r = 0 is the thumbnail
    const toReal = (t: number) => { for (let i = 0; i < fs.length; i++) if (fs[i] >= t - 1e-6) return i + 1; return -1; };
    for (const t of trig.pop) { const r = toReal(t); if (r > 0) cues.push({frame: r, sound: 'pop'}); }
    for (const t of trig.sting) { const r = toReal(t); if (r > 0) cues.push({frame: r, sound: 'sting'}); }
    for (const c of act) { const r = toReal(c.f); if (r > 0) cues.push({frame: r, sound: c.sound, gainDb: c.gainDb}); }
    // pose whooshes: at most one per character every 10 frames, and none within 4 frames of a camera whoosh / crash / punch pop (no doubling)
    const loud = cues.map((c) => c.frame), last = new Map<string, number>();
    for (const c of [...pose.values()].sort((a, b) => a.f - b.f)) {
      const r = toReal(c.f); if (r <= 0) continue;
      if (c.sound === 'whoosh') { if (r - (last.get(c.who) ?? -99) < 10 || loud.some((x) => Math.abs(x - r) <= 4)) continue; last.set(c.who, r); }
      cues.push({frame: r, sound: c.sound, gainDb: c.gainDb});
    }
  }
  for (const c of o.extra ?? []) cues.push(c);
  // one cue per (sound, frame); never on the thumbnail frame
  const seen = new Set<string>();
  return cues.filter((c) => { const k = c.sound + '@' + c.frame; if (c.frame < 1 || c.frame >= o.total || seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.frame - b.frame);
}
/** placement of a cue: first real frame of the clip and frames to trim from the file start (anchor alignment) */
export function cueWindow(c: SfxCue, fps = 30) {
  const b = SFX_BANK[c.sound], start = c.frame - Math.round(b.anchor * fps);
  return {from: Math.max(1, start), trim: Math.max(0, 1 - start), frames: b.frames, volume: Math.pow(10, (c.gainDb ?? b.gainDb) / 20), file: c.src ?? b.file};
}
