// ENGINE chars/lipsync: STUDIO V5 real lip sync (opt-in; nothing registered = the old random talk shapes, so older Shorts are unchanged).
// audio.cmd writes src/videos/<id>/mouth.ts (Rhubarb Lip Sync on the finished voice); the video's cast.ts registers it once:
//   import {setMouthCues} from '../../engine/chars/lipsync'; import {MOUTH} from './mouth'; import {realOf} from '../../engine/core/clock';
//   setMouthCues(MOUTH, realOf);
// Every character with `talk: true` then shows the mouth of the real word at that moment (closed on M / B / P and in every pause,
// round on O / W, open on vowels) instead of a random shape every 3 frames. Pure function of the frame.
import type {Vis} from './charparts';

export type MouthCue = [number, number, string, string?];   // [start s, end s, viseme M|E|A|O, Rhubarb shape] on the real voice clock
let CUES: MouthCue[] = [];
let TO_REAL: (storySeconds: number) => number = (s) => s;
let TO_STORY: (realSeconds: number) => number = (s) => s;
let PHRASES: number[] | null = null;
let JAW: number[] = [], JAW_AT = 0;   // voice loudness 0..1 per 1/30 s (mouth.ts JAW), starting at JAW_AT real seconds
/** register this video's mouth cues (+ the story <-> voice clock maps, core/clock realOf / warp). Empty list = lip sync off. */
export function setMouthCues(cues: MouthCue[], toReal?: (storySeconds: number) => number, toStory?: (realSeconds: number) => number, jaw?: number[], jawAtS = 0) {
  JAW = jaw ?? []; JAW_AT = jawAtS;
  CUES = cues.slice().sort((a, b) => a[0] - b[0]); PHRASES = null;
  if (toReal) TO_REAL = toReal; if (toStory) TO_STORY = toStory;
}
/** STUDIO V5 listeners: story frames where a spoken phrase ends (a pause 'X', or a held closed mouth >= 0.08 s), at least 1.6 s apart.
 *  Empty when no cues are registered (listeners then nod on their own seeded rhythm). */
export function phraseEnds(): number[] {
  if (PHRASES) return PHRASES;
  const out: number[] = []; let last = -1e9;
  for (const c of CUES) {
    const end = c[3] === 'X' || (c[2] === 'M' && c[1] - c[0] >= 0.08);
    if (end && c[0] - last >= 1.6) { out.push(TO_STORY(c[0]) * 30); last = c[0]; }
  }
  return (PHRASES = out);
}
export const lipSyncOn = () => CUES.length > 0;
/** the voice's mouth at story frame f ('M' in pauses / after the voice), or null when no cues are registered */
export function lipVis(f: number): Vis | null {
  if (!CUES.length) return null;
  const t = TO_REAL(f / 30);
  let lo = 0, hi = CUES.length - 1;
  if (t < CUES[0][0] || t >= CUES[hi][1]) return 'M';
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (CUES[m][0] <= t) lo = m; else hi = m - 1; }
  const c = CUES[lo];
  return t < c[1] ? (c[2] as Vis) : 'M';
}
/** NOODLE / CLERK: the raw Rhubarb shape at story frame f ('A'..'H', 'X' = rest; 'X' outside the voice), or null when no cues are registered.
 *  Bodies with a full mouth set (characters/mouths.ts) draw it; the others keep the 4-way lipVis. */
export function lipShape(f: number): string | null {
  if (!CUES.length) return null;
  const t = TO_REAL(f / 30); let lo = 0, hi = CUES.length - 1;
  if (t < CUES[0][0] || t >= CUES[hi][1]) return 'X';
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (CUES[m][0] <= t) lo = m; else hi = m - 1; }
  const c = CUES[lo]; if (t >= c[1]) return 'X';
  return c[3] ?? ({M: 'A', E: 'B', A: 'D', O: 'F'} as Record<string, string>)[c[2]] ?? 'X';
}
/** how open the voice is at story frame f (0..1 loudness; 0.5 when mouth.ts has no JAW list): scales the open mouth shapes, so a long
 *  held shape still moves with the syllables */
export function jawAt(f: number): number {
  if (!JAW.length) return 0.5;
  const x = (TO_REAL(f / 30) - JAW_AT) * 30, i = Math.floor(x), u = x - i, g = (k: number) => JAW[k] ?? 0;
  return g(i) + (g(i + 1) - g(i)) * u;
}
/** true while the voice is actually sounding (not a pause): drives the talk head-bob so it stops in the gaps */
export function voiceActive(f: number): boolean {
  if (!CUES.length) return true;
  const t = TO_REAL(f / 30); let lo = 0, hi = CUES.length - 1;
  if (t < CUES[0][0] || t >= CUES[hi][1]) return false;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (CUES[m][0] <= t) lo = m; else hi = m - 1; }
  return CUES[lo][3] !== 'X';
}
