// Short #8 light. Preset: engine 'noxbit' look (amber key #ffdfa8 + navy fill). The speakeasy is lit by its own amber pendants (sets.tsx) on top of a
// warm 'indoor' sun; the mid-video shift to 'golden' lands at LIGHT_SHIFT.frame (s16, Chunk 3 may retime it).
import {todShift, moodShift} from '../../engine/look/studio';
import {LIGHT_SHIFT} from './timeline';
export const LOOK_PRESET = 'noxbit';
/** Chunk 2: the shift is the engine blue mood (MOOD below) + a sickly green-blue fill (LIGHT_FX); the sun preset stays 'indoor' so the pub's amber pendants keep their colour */
export const TOD = todShift(0, 'indoor', 'indoor');
/** Chunk 1 cleanup: no automatic 'breaker' + 'spark' stings at LIGHT_SHIFT (engine/tools/mix.py reads this); only sfxSync.ts auto-SFX + set.tsx SFX_EVENTS play */
export const LIGHT_SNAP_SFX = false;
/** per-shot shadow tuning (tight shadow camera + bias against acne in the closed room) and a warm balanced fill so faces never go black */
const NOIR = (shot: string) => /^s\d\d$/.test(shot) && shot >= 's09';   // 1933 amber (s01-s08) -> eerie green-blue noir (s09+)
export const LIGHT_FX = (shot: string) => ({aoRadius: 0.7, shadows: true, extent: 12, bias: -0.0012, normalBias: 0.09, fill: NOIR(shot) ? 0.75 : 0.42,
  fillSky: NOIR(shot) ? '#6fffd0' : '#fff0d8', fillGround: NOIR(shot) ? '#1c4a5e' : '#cdb48e'});
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
export const MOOD = moodShift(LIGHT_SHIFT.frame, 0.7);   // hard step on the cut into s09
