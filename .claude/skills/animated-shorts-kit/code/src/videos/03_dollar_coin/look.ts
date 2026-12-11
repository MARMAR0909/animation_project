// STORY light: [start seconds, 'day' | 'golden' | 'workshop' | 'indoor'] (changes only on cuts) and the practical-lit interior.
// the den (home), the bank lobby and the cabin are 'indoor' (daylight rig) lit by their own point lights (no practical-lamp interior).
import type {Tod} from '../../engine/look/look';
import {SHOT_REAL as R} from './timeline';
// s01-s10 den + Mint hall (indoor), s11-s12 street (day), s13-s19 Mint hall, bank, cabin, Mint hall, cabin (indoor)
export const TOD: [number, Tod][] = [[0, 'indoor'], [R.s11, 'day'], [R.s13, 'indoor']];
/** shots drawn with NO shadows at all: sun shadow map off, and every mesh castShadow / receiveShadow = false (set.tsx ShadowCtx) */
export const NO_SHADOW_SHOTS = ['s16', 's19'];
/** faces ignore most of the sun shadow map (it made patchy self-shadow blotches on the head cards); the analytic hat-brim shadow and the soft face ramp stay */
export const FACE_CAST = 0.12;
/** Polish pass 1 lighting, read by engine/render/Video.tsx `Lights` (optional hook: other stories do not define it).
 *  tight shadow camera (+-12 m instead of +-26 m: more texels per metre, no acne or floating blobs), stronger bias, plus a balanced hemisphere fill. */
export const LIGHT_FX = (shot: string) => ({
  aoRadius: ['s05', 's06'].includes(shot) ? 0.16 : undefined,   // laptop close-ups: a 0.9 m AO radius swallowed the whole screen in a navy band
  shadows: !NO_SHADOW_SHOTS.includes(shot), extent: 12, bias: -0.0009, normalBias: 0.07, fill: shot === 's16' ? 0.7 : 0.55, fillSky: '#fff3dc', fillGround: '#d8c3a0',
});
export const INTERIOR = {shots: [] as string[], centre: [12, 1] as [number, number], pool: [12, 0, 0.8] as [number, number, number],
  lamp: [11.6, 2.9, 2.6] as [number, number, number], lampPt: [11.7, 2.25, -0.4] as [number, number, number], cool: [13.4, 2.2, 3.0] as [number, number, number], warm: [12, 2.7, 1.5] as [number, number, number]};
/** night mood 0..1 (0 = none) */
export const MOOD = (_f: number) => 0;
