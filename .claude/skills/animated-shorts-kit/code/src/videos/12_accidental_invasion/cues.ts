// real frames from the voice (words.json via timeline.ts). Shared by stage.ts, takes.ts and set.tsx.
import {SHOT_REAL as R, WORDS} from './timeline';
export const rf = (sec: number) => Math.round(sec * 30);
const word = (w: string, from = 0) => { const x = WORDS.find((q) => q[1] >= from && q[0].startsWith(w)); if (!x) throw new Error(`no word '${w}'`); return rf(x[1]); };
export const PUNCH = {
  // s01-s07
  hook: word('invaded'), accident: word('accident'), army: word('army'), black: word('pitch'), confident: word('confident'), man: word('man.'),
  shortcut: word('shortcut'), same: word('same'), turn: word('turn'), right: word('right.'), faster: word('faster'), lost: word('lost'),
  // s08-s12
  fence: word('fence'), wall: word('wall'), sign: word('sign'), see: word('see.'), across: word('across'), houses: word('houses'),
  flag: word('flag'), wrong: word('wrong', R.s11 + 0.5), noArmy: word('army', R.s12),
  // s13-s14
  walking: word('walking'), neighbor: word("neighbor's"), every: word('every', R.s13), dark: word('dark'),
  until: word('until'), couch: word("stranger's"), couchEnd: word('couch'),
  // s15-s20
  around: word('around'), swiss: word('Switzerland'), apology: word('apologized'), shrug: word('shrugged'), its: word('Its'), year: word('1868'), enjoy: word('enjoying'),
  shots: word('shots'), harm: word('harm'), like: word('like', R.s18), checks: word('checks'), map: word('map.', R.s19),
} as const;
