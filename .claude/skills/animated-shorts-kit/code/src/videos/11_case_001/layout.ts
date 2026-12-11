// Layout + cue frames. Scenes are drawn in the paper kit's units (feet at y 0, characters at z 0) and scaled by M to engine metres.
// Every cue is read from the real word times, so a new voice take re-times the staging by itself.
import {SHOT_START, WORDS_REAL} from './timeline';
export const M = 0.2;
/** frame of the first `word` spoken at or after the start of `shot` */
export const wf = (shot: string, word: string): number => {
  const from = SHOT_START[shot] / 30 - 0.02;
  const hit = WORDS_REAL.find(([w, s]) => s >= from && w.toLowerCase().replace(/[^a-z0-9]/g, '') === word);
  if (!hit) throw new Error(`layout.wf: no word '${word}' after ${shot}`);
  return Math.round(hit[1] * 30);
};
export const CUE = {
  dan: wf('s02', 'dan'), note: wf('s03', 'folded'), bomb: wf('s03', 'bomb'), cash: wf('s04', 'two'), chutes: wf('s05', 'four'),
  takes: wf('s08', 'takes'), ten: wf('s10', 'ten'), lowers: wf('s11', 'lowers'), jumps: wf('s12', 'jumps'),
  matched: wf('s16', 'matched'), unsolved: wf('s18', 'unsolved'),
} as const;
/** s11-s12 tilt-down: the camera aims from TILT_TOP down to TILT_LOW (metres) */
export const TILT_TOP = 2.55, TILT_LOW = 0.85;
