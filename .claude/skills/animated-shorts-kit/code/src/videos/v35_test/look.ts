// v3.5 showcase light: 'noxbit' preset + moodSequence golden (s01) -> chaosRed 0.45 (s02).
import {todShift, moodSequence} from '../../engine/look/studio';
import {LIGHT_SHIFT} from './timeline';
export const LOOK_PRESET = 'noxbit';
export const LIGHT_SNAP_SFX = false;
export const TOD = todShift(0, 'indoor', 'indoor');
export const LIGHT_FX = (_shot: string) => ({aoRadius: 0.7, shadows: true, extent: 12, bias: -0.0012, normalBias: 0.09, fill: 0.5, fillSky: '#fff0d8', fillGround: '#cdb48e'});
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
/** golden starts before frame 0 so it is already full on the thumbnail */
export const MOOD = moodSequence([{at: -8, preset: 'golden'}, {at: LIGHT_SHIFT.frame, preset: 'chaosRed', amount: 0.45}], {ramp: 8});
