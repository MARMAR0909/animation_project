// STORY light for Short #4. Crisp day s01-s08 (the drafting room s04 is warm indoor), factory s09 (cool slate walls, amber lamps), golden hour s10 and
// s12-s15, indoor dentist s11. LIGHT_FX tunes the sun shadow and turns it off for the aerials (s03, s12).
import type {Tod} from '../../engine/look/look';
import {SHOT_START} from './timeline';
/** light changes exactly on the staging cut (frame based; SHOT_REAL seconds can land one frame after it) */
const R: Record<string, number> = Object.fromEntries(Object.entries(SHOT_START).map(([n, f]) => [n, f / 30]));
export const TOD: [number, Tod][] = [[0, 'day'], [R.s04, 'indoor'], [R.s05, 'day'], [R.s09, 'indoor'], [R.s10, 'golden'], [R.s11, 'indoor'], [R.s12, 'golden']];
export type SetId = 'A' | 'AB' | 'C' | 'D';
export const SET_OF: Record<string, SetId> = {s01: 'A', s02: 'A', s03: 'A', s04: 'C', s05: 'A', s06: 'A', s07: 'A', s08: 'A', s09: 'AB', s10: 'A', s11: 'D', s12: 'A', s13: 'AB', s14: 'A', s15: 'A'};
export const AERIALS = ['s03', 's12'];

/** clear air: the engine's day haze starts 16 m away, which turned every high view of the roof milky */
const AIR: Record<string, {near: number; far: number}> = {s02: {near: 70, far: 300}, s03: {near: 90, far: 340}, s05: {near: 45, far: 230}, s09: {near: 70, far: 300}, s12: {near: 90, far: 340}, s13: {near: 70, far: 300}};
export const LIGHT_FX = (shot: string) => { const k = SET_OF[shot], room = k === 'C' || k === 'D'; return {
  fog: AIR[shot] ?? (k === 'A' ? {near: 28, far: 180} : undefined),
  ink: AIR[shot] ? {farOpacity: 0.8, fadeNear: 40, fadeFar: 110} : undefined,
  aoRadius: AERIALS.includes(shot) ? 0.2 : 0.55,
  shadows: !AERIALS.includes(shot), extent: 12, bias: -0.0012, normalBias: 0.09,
  fill: k === 'D' ? 0.2 : room ? 0.4 : k === 'AB' ? 0.2 : 0.12, fillSky: k === 'AB' ? '#cfdcf8' : k === 'D' ? '#eef8ff' : '#fff1d8', fillGround: k === 'AB' ? '#586478' : '#c8b494',
}; };
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
/** the grocery store's ceiling-lamp glows and light shafts (engine FX at x = 0) do not belong in these sets */
export const NO_STORE_FX = true;
/** night mood 0..1 (0 = none) */
export const MOOD = (_f: number) => 0;
