// STORY light for Short #3. Night mood per set (MOOD blends the engine rig to blue night and dims the sun); every room is lit by its own
// point lights (sets.tsx). LIGHT_FX tunes the sun shadow (tight shadow camera, stronger bias + normalBias against shadow acne) and adds a
// balanced hemisphere fill so Full mode shows soft contrast with no black blotches.
import type {Tod} from '../../engine/look/look';
import {shotAt} from '../../engine/core/clock';
export const TOD: [number, Tod][] = [[0, 'indoor']];
export const NO_SHADOW_SHOTS: string[] = [];
const SET_OF: Record<string, 'A' | 'B' | 'C' | 'D'> = {s01: 'A', s02: 'A', s03: 'B', s04: 'B', s05: 'A', s06: 'A', s07: 'A', s08: 'A', s09: 'A', s10: 'A',
  s11: 'C', s12: 'C', s13: 'C', s14: 'C', s15: 'C', s16: 'C', s17: 'D', s18: 'D', s19: 'D'};
export const setOf = (shot: string) => SET_OF[shot];
const NIGHT = {A: 0.82, B: 0.4, C: 0.62, D: 0.3};
export const LIGHT_FX = (shot: string) => { const k = SET_OF[shot]; return {
  aoRadius: k === 'A' ? 0.5 : 0.7,
  shadows: true, extent: 12, bias: -0.0012, normalBias: 0.09,
  fill: k === 'A' ? 0.42 : k === 'B' ? 0.3 : k === 'D' ? 0.42 : 0.42, fillSky: k === 'A' ? '#b9cdf5' : '#fff0d8', fillGround: k === 'A' ? '#46506a' : '#cdb48e',
}; };
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
/** night mood 0..1 (0 = none) */
export const MOOD = (f: number) => NIGHT[SET_OF[shotAt(f).name] ?? 'A'];
