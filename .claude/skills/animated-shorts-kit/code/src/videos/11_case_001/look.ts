// Cut-paper look: the paper is unlit, so the engine's ink outline, AO and store glows are switched off.
// Story turn: a cool noir grade from the storm over the forest (LIGHT_SHIFT = s09).
import {todShift, moodShift} from '../../engine/look/studio';
import {LIGHT_SHIFT} from './timeline';
export const LOOK_PRESET = 'noxbit';
export const NO_STORE_FX = true;
export const LIGHT_SNAP_SFX = false;
export const TOD = todShift(LIGHT_SHIFT.frame, 'day', 'day');
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
export const MOOD = moodShift(LIGHT_SHIFT.frame, 'noirBlue', {amount: 0.15, ramp: 10});
export const LIGHT_FX = (_shot: string) => ({shadows: false, extent: 6, bias: -0.0004, normalBias: 0.03, fill: 0, fillSky: '#ffffff', fillGround: '#ffffff',
  aoRadius: 0.001, fog: {near: 60, far: 200}, ink: {farOpacity: 0, fadeNear: 0, fadeFar: 0.001}});
/** calmer paper colours (the grade pushes flat navy very hard) */
export const SHOT_LOOK = (_shot: string) => ({chroma: 0.78, key: 1, rim: 1, fill: 1});
/** shrink two-long-word captions to the frame width (engine/render/Video.tsx) */
export const CAPTION_FIT = true;
