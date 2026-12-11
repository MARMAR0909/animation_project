// 13_garbage_barge CUES: story frames of spoken words, so every beat / FX follows the real voice (WORDS come from timeline.ts: estimated until
// audio.cmd runs locally, then the real Whisper times). Pure functions, no clocks.
import {WORDS, SHOT_START, END_REAL} from './timeline';
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
const ORDER = Object.entries(SHOT_START as Record<string, number>).sort((a, b) => a[1] - b[1]);
/** story frame where shot `shot` ends */
export const shotEnd = (shot: string): number => { const i = ORDER.findIndex(([n]) => n === shot); return i >= 0 && i + 1 < ORDER.length ? ORDER[i + 1][1] : Math.round(END_REAL * 30); };
/** story frame at which the nth (0-based) occurrence of `word` starts inside `shot`; falls back to a spot inside the shot if the word is not there (e.g. a rewritten line) */
export const wordF = (shot: string, word: string, nth = 0): number => {
  const a = SHOT_START[shot], b = shotEnd(shot);
  let n = 0;
  for (const [w, s] of WORDS) { const fr = Math.round(s * 30); if (fr < a - 1 || fr >= b) continue; if (norm(w) === norm(word)) { if (n === nth) return fr; n++; } }
  return Math.min(b - 6, a + 24 * (nth + 1));
};
/** PORTS THAT SAID NO: the scoreboard count at story frame f. NC 1, LA 2 (s05); "Six states" -> 6, "Three countries" -> 8, "Belize" -> 9 (s06) */
export const boardCount = (f: number): number => {
  const t: number[] = [wordF('s05', 'no', 0), wordF('s05', 'no', 1)];
  const st = wordF('s06', 'states'), tc = wordF('s06', 'countries'), bz = wordF('s06', 'belize');
  [3, 4, 5, 6].forEach((_, i) => t.push(st - 12 + i * 4));            // 3,4,5,6 land by "states"
  t.push(tc - 2, tc + 6, bz + 2);                                     // 7 and 8 over "countries", 9 on "Belize"
  return t.filter((x) => f >= x).length;
};
/** the story frames at which the count changes (for the tick sound + the pop) */
export const boardTicks = (): number[] => { const out: number[] = []; for (let i = 1; i <= 9; i++) { let lo = 0; while (lo < 3000 && boardCount(lo) < i) lo++; out.push(lo); } return out; };
