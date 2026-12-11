// STORY light for Short #5, chunk 1: warm VIP gold in both sets (indoor rig + each set's own gold key / navy rim lights).
// From SNAP (inside "Over") the engine's blue mood, a cold fill and the overlay grade turn the picture corporate fluorescent.
import type {Tod} from '../../engine/look/look';
import {SHOT_START} from './timeline';
import {SNAP} from './timing4';
export const TOD: [number, Tod][] = [[0, 'indoor']];
export const FACE_CAST = 0.12;
const COLD = ['s09', 's10', 's11', 's12'];
export const LIGHT_FX = (shot: string) => ({
  aoRadius: 0.3, shadows: true, extent: 12, bias: -0.0009, normalBias: 0.07,
  ...(COLD.includes(shot) ? {fill: shot === 's12' ? 0.08 : 0.22, fillSky: '#f0f2f8', fillGround: '#243f78'} : {fill: 0.12, fillSky: '#ffd79a', fillGround: '#3b5998'}),
});
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
/** the grocery store's ceiling-lamp glows and light shafts do not belong in these sets */
export const NO_STORE_FX = true;
/** engine blue mood 0..1: 0 in the warm half, snaps on at SNAP; deeper under the lone spotlight of s12 */
export const MOOD = (f: number) => f < SNAP ? 0 : f < SHOT_START.s12 ? 0.3 : 0.66;
