// TEMPLATE light story. Presets live in engine/look/studio.ts + the engine's 'noxbit' look preset (amber key #ffdfa8 + navy fill).
// SLOT 5: MID-VIDEO LIGHTING SHIFT = todShift (crisp 'day' -> 'golden' on the cut at LIGHT_SHIFT.frame) + moodShift (engine blue mood 0..1).
// For a cold twist instead keep TOD and raise the mood: `moodShift(LIGHT_SHIFT.frame, 0.3)` (like 06_infinite_ticket, no overlay hack needed).
import {todShift, moodShift} from '../../engine/look/studio';
import {LIGHT_SHIFT, SHOT_START} from './timeline';
export const LOOK_PRESET = 'noxbit';
export const TOD = todShift(LIGHT_SHIFT.frame, 'day', 'golden');
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
/** engine blue mood 0..1 (0 = none). Raise the first argument's mood (e.g. 0.3) for a cold twist; ramp = frames to ease in (0 = step on the cut). */
// Short #7: harsh midday (day) -> amber heat-haze fever dream at s11 (TOD golden + 0.25 mood, eased 8 frames; the 2D haze overlay lives in set.tsx),
// deeper at the carry (s16) so the climax reads as delirium.
export const MOOD = moodShift(LIGHT_SHIFT.frame, 0.25, {ramp: 8, deep: [[SHOT_START.s16, 0.38]]});
