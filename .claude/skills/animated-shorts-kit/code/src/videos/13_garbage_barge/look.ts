// TEMPLATE light = the LOCKED LOOK (CLAUDE.md s13): LOOK_PRESET 'cinematic' (engine/render/cinematic). Each set kit brings its own light;
// a story changes mood by changing the kit (layout.ts KIT_OF) or by editing the returned CineLook here (exposure, grade, extra lights).
// QUALITY is chosen at render time, not here: .\render.ps1 <id> (preview 540x960) | .\render.ps1 <id> -Quality final (upload, 1080x1920).
import {todShift} from '../../engine/look/studio';
import {contactAO} from '../../engine/environment/AmbientLife';
import type {CineLook} from '../../engine/render/cinematic/cine';
import {cosyTalkLook} from '../../engine/kits/cine/looks';
import {CINE_KITS} from '../../engine/kits/cine';
import {LIGHT_SHIFT} from './timeline';
import {kitOf} from './layout';
export const LOOK_PRESET = 'cinematic';
export const CONTACT_AO = contactAO({strength: 1.15});
/** mix.py: no automatic breaker + spark at LIGHT_SHIFT. Set true only if the story has an electrical snap. */
export const LIGHT_SNAP_SFX = false;
export const TOD = todShift(LIGHT_SHIFT.frame, 'day', 'golden');   // not used by the cinematic path (shared engine code reads it)
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
export const CINE = (shot: string, f: number): CineLook => {
  const kit = kitOf(f < 0.5 ? 's01' : shot);
  const C = kit === 'cosyInterior' ? cosyTalkLook() : CINE_KITS[kit].look();
  // frame 0 = the thumbnail: lifted hard (gate FRAME0: mean luminance >= 85)
  if (f < 0.5) return {...C, exposure: (C.exposure ?? 1) * 1.45, pool: {i: 9, kelvin: 4600, radius: 1.3}, grade: {...C.grade, vignette: 0.08}, dof: {range: 5, bokeh: 1}};
  return C;
};
/** one white word at a time */
export const CAPTION_STYLE = 'single';
/** caption centre (fraction of the height): under the two-shot's hands (belly height), still above the Shorts title overlay */
export const CAPTION_Y = 0.77;
