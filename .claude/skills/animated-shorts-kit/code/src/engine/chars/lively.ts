// LIVELINESS (from Short #14 via _template; proven on Short #13): pose-to-pose keys hold too still on their own. lively(keys):
//  - every key drifts more in its hold (drift 3) and a NAMED pose snaps with a bit more anticipation (ant 0.17), unless the key sets them;
//  - wherever two keys sit > 40 frames apart, 1-2 slow weight shifts (tilt + lean + head yaw, smooth) are inserted, alternating sides,
//    so nobody freezes like a statue between beats. Keys before the shot start (t <= 0) are left alone.
// Opt-in only: a story wraps its beats() calls (see _template stage.ts). Old Shorts do not import this file.
import {beats as rawBeats, type Beat, type BeatTrack} from './acting';

export function lively(b: Beat[]): Beat[] {
  const k = [...b].sort((x, y) => x[0] - y[0]).map(([t, p, o]): Beat => [t, p, {drift: 3, ...(typeof p === 'string' && o?.ant === undefined ? {ant: 0.17} : {}), ...o}]);
  const out: Beat[] = []; let side = 1;
  k.forEach((e, i) => {
    out.push(e);
    const nx = k[i + 1];
    if (nx && nx[0] - e[0] > 40 && e[0] > 0) {
      const gap = nx[0] - e[0], n = gap > 90 ? 2 : 1;
      for (let j = 1; j <= n; j++) { side = -side; out.push([e[0] + Math.round((gap * j) / (n + 1)) - 6, {tilt: 0.12 * side, lean: 0.07 * side, hy: 0.035 * side}, {ease: 'smooth', d: 22, drift: 2}]); }
    }
  });
  return out;
}
/** beats() with lively() applied: a drop-in replacement */
export const livelyBeats = (at: number, keys: Beat[]): BeatTrack => rawBeats(at, lively(keys));
