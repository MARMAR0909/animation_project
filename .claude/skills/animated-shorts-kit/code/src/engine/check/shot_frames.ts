// Prints one JSON line {total, shots: [[name, first real frame], ...]} for the video behind @story. Real frames = what `remotion still --frame`
// and a render use (the story clock is warped onto them). Used by tools/black_check.mjs.
//   npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/check/shot_frames.ts
import {TOTAL, shotAt, warp} from '../core/clock';
const shots: [string, number][] = [];
for (let r = 0; r < TOTAL; r++) {
  const n = shotAt(warp(r / 30) * 30).name;
  if (!shots.length || shots[shots.length - 1][0] !== n) shots.push([n, r]);
}
console.log(JSON.stringify({total: TOTAL, shots}));
