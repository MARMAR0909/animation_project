// STORY light: [start seconds, 'day' | 'golden' | 'workshop' | 'indoor'] (changes only on cuts) and the practical-lit interior.
import type {Tod} from '../../engine/look/look';
import {SHOT_REAL as R} from './timeline';
export const TOD: [number, Tod][] = [[0, 'workshop'], [R.s03, 'indoor'], [R.s08, 'day'], [R.s10, 'indoor'], [R.s12, 'workshop'], [R.s14, 'day'], [R.s15, 'workshop'], [R.s17, 'indoor'], [R.s18, 'day'], [R.s19, 'indoor'], [R.s20, 'day']];
export const INTERIOR = {shots: ['s01', 's02', 's12', 's13', 's15', 's16'] as string[], centre: [12, 1] as [number, number], pool: [12, 0, 0.8] as [number, number, number],
  lamp: [11.6, 2.9, 2.6] as [number, number, number], lampPt: [11.7, 2.25, -0.4] as [number, number, number], cool: [13.4, 2.2, 3.0] as [number, number, number], warm: [12, 2.7, 1.5] as [number, number, number]};
/** night mood 0..1 (0 = none) */
export const MOOD = (_f: number) => 0;
