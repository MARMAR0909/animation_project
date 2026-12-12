// FACE TRACK (DIRECTING KIT, CLAUDE.md s15). In the reference Shorts the FACE does most of the acting: it changes about once a second
// (brows, squint, teeth, red face) while the body barely moves. faceTrack() turns a line's word timings into object beat keys
// ({expr} only: arms / body stay where the pose keys put them) on the STRESSED words: long words, numbers, words before a comma /
// full stop. Expressions cycle through a mood palette so the face never repeats itself twice in a row.
// Deterministic: pure function of the words. Use: beats keys = [...poseKeys, ...faceTrack(WORDS, startFrame, endFrame, 'worried')].
import type {Beat} from './acting';
import type {Expr} from './charparts';

export type FaceMood = 'smug' | 'worried' | 'shock' | 'happy' | 'angry' | 'tired';
export const FACE_PALETTES: Record<FaceMood, Expr[]> = {
  smug: ['smug', 'grin', 'smirk', 'proud', 'wink'],
  worried: ['worried', 'surprised', 'fake', 'shock', 'tired'],
  shock: ['shock', 'surprised', 'worried', 'rage', 'shock'],
  happy: ['happy', 'grin', 'proud', 'wink', 'smug'],
  angry: ['angry', 'rage', 'smirk', 'angry', 'tired'],
  tired: ['tired', 'sad', 'worried', 'closed', 'fake'],
};
const stressed = (w: string, dur: number) => /[0-9]/.test(w) || /[,.!?:;]$/.test(w) || w.replace(/[^a-z]/gi, '').length >= 6 || dur >= 0.32;

/** words = [text, startSec, endSec] (story time); [from, to) = story frames of the shot; keys come out in frames relative to `from`
 *  (the shot start, like every beats() track). minGap = frames between face changes (default 22, ~0.7 s). */
export function faceTrack(words: readonly [string, number, number][], from: number, to: number, mood: FaceMood, minGap = 22): Beat[] {
  const pal = FACE_PALETTES[mood], out: Beat[] = []; let last = -1e9, i = 0;
  for (const [w, s, e] of words) {
    const fr = Math.round(s * 30); if (fr < from || fr >= to - 6) continue;
    if (!stressed(w, e - s) || fr - last < minGap) continue;
    out.push([fr - from, {expr: pal[i % pal.length]}, {d: 3, ease: 'snap', ant: 0.06, sfx: false}]); last = fr; i++;
  }
  return out;
}

/** merge face keys into a pose track: a face key never lands within `guard` frames after an authored key that sets an expression
 *  (the scripted reaction on a reveal / a "no" always wins), and none sit before the track's first key. Keys stay sorted. */
export function mergeFaces(keys: Beat[], face: Beat[], guard = 20): Beat[] {
  const authored = keys.filter((k) => (k[1] as {expr?: unknown})?.expr !== undefined || (k[2] as {expr?: unknown} | undefined)?.expr !== undefined).map((k) => k[0]);
  const first = keys.length ? keys[0][0] : 0;
  const ok = face.filter(([t]) => t > first && !authored.some((a) => t >= a && t < a + guard));
  return [...keys, ...ok].sort((x, y) => x[0] - y[0]);
}
