// TEMPLATE light = the LOCKED LOOK (CLAUDE.md s13): LOOK_PRESET 'cinematic' (engine/render/cinematic). Each set kit brings its own light;
// a story changes mood by changing the kit (layout.ts KIT_OF) or by editing the returned CineLook here (exposure, grade, extra lights).
// QUALITY is chosen at render time, not here: .\render.ps1 <id> (preview 540x960) | .\render.ps1 <id> -Quality final (upload, 1080x1920).
import {todShift} from '../../engine/look/studio';
import {contactAO} from '../../engine/environment/AmbientLife';
import type {CineLook, CineLight} from '../../engine/render/cinematic/cine';
import {cosyTalkLook} from '../../engine/kits/cine/looks';
import {CINE_KITS} from '../../engine/kits/cine';
import {LIGHT_SHIFT} from './timeline';
import {wordF} from './cues';
import {kitOf, add, HARBOUR_O, SEA_O, PARTY_O, HALL, BOARD_LOCAL, WHEEL_C, TOP_LOCAL, type SetId} from './layout';
import {HDRIS} from '../../engine/kits/cine/assets';
import type {V3} from '../../engine/core/clock';
export const LOOK_PRESET = 'cinematic';
export const CONTACT_AO = contactAO({strength: 1.15});
/** mix.py: no automatic breaker + spark at LIGHT_SHIFT. Set true only if the story has an electrical snap. */
export const LIGHT_SNAP_SFX = false;
export const TOD = todShift(LIGHT_SHIFT.frame, 'day', 'golden');   // not used by the cinematic path (shared engine code reads it)
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};

const GRADE = {warm: 0.6, cool: 1.0, hiTint: [1.08, 1.0, 0.88] as [number, number, number], shadowTint: [0.9, 0.97, 1.12] as [number, number, number], lift: 0.003, shadowSat: 0.7, sat: 1.0, vib: 1.35, vignette: 0.16, grain: 0.03};
const BASE = {envIntensity: 0.4, background: null, toon: {shade: 0.62, bulge: 1.1, soft: true}, tone: 'aces' as const,
  char: {tint: 0.3, lift: 0.98, color: '#f7f4ef', shade: 0.34, sat: 1.15}, ao: {radius: 1.0, intensity: 1.8}, bloom: {threshold: 1.0, intensity: 0.7, radius: 0.75}};
const dirAt = (at: V3, d: V3, i: number, color: string) => ({kind: 'dir' as const, p: add(at, [d[0] * 40, d[1] * 40, d[2] * 40]), target: at, color, i});
/** the harbour at night: dock lamps on the quay, a soft moon, a warm pool at Noodle's spot. Frame 0 + the loop close use this exactly */
const harbourLook = (): CineLook => {
  const O = HARBOUR_O, lampP = (x: number, z: number): V3 => add(O, [x, 4.4, z]);
  const lamp = (x: number, z: number, o: Partial<CineLight> = {}): CineLight => ({kind: 'spot', p: lampP(x, z), target: add(O, [x, 0, z - 1.5]), kelvin: 3050, i: 70, angle: 1.1, penumbra: 0.8, glow: 1.2, cone: {radius: 2.2, opacity: 0.06}, ...o});
  return {...BASE, hdri: HDRIS.moon, bg: '#0f1830', fog: {color: '#1b2642', density: 0.012}, fill: {sky: '#5470a8', ground: '#1f1d24', i: 1.0}, exposure: 1.6,
    lights: [lamp(3.4, 3.0, {key: true, i: 95, shadow: {map: 2048, radius: 5}, target: add(O, [2.4, 0, 1.2])}), lamp(-6, 3.4), lamp(10, 3.4),
      {kind: 'point', p: add(O, [TOP_LOCAL[0] + 0.5, TOP_LOCAL[1] + 2.4, TOP_LOCAL[2] + 2.2]), kelvin: 3300, i: 22},          // a work light over the pile top
      {kind: 'point', p: add(O, [WHEEL_C[0], 3.9, WHEEL_C[2] + 1.8]), kelvin: 2900, i: 8},                                   // the wheelhouse lantern
      dirAt(O, [0.4, 0.6, 0.65], 0.55, '#8fa9e0')],
    rim: {color: '#a9c2f2', i: 0.25}, silRim: {from: lampP(3.4, 3.0), kelvin: 3000, i: 0.45}, char: {...BASE.char, rimFrom: lampP(3.4, 3.0)},
    pool: {i: 4.5, kelvin: 4200, radius: 1.1}, dof: {range: 4.0, bokeh: 1.5}, grade: GRADE};
};
/** open sea. 'storm' = low blue light + heavy fog, 'golden' = the venice_sunset HDRI + a low amber sun */
const seaLook = (mood: 'storm' | 'golden'): CineLook => {
  const O = SEA_O, at = add(O, [3.6, 1.2, -2.2]);
  if (mood === 'storm') return {...BASE, hdri: HDRIS.moon, bg: '#22304e', fog: {color: '#3b4c70', density: 0.02}, fill: {sky: '#86a0cf', ground: '#2c3342', i: 1.5}, exposure: 2.05,
    lights: [{kind: 'spot', p: add(O, [4.5, 9, 6]), target: at, color: '#b4c6f0', i: 520, angle: 1.05, penumbra: 0.9, key: true, shadow: {map: 2048, radius: 5}},
      {kind: 'point', p: add(O, [WHEEL_C[0], 3.9, WHEEL_C[2] + 1.8]), kelvin: 2900, i: 9}, dirAt(at, [0.2, 0.7, 0.7], 0.6, '#8fa9e0')],
    rim: {color: '#b9cdf5', i: 0.3}, silRim: {from: add(O, [4.5, 9, 6]), color: '#b9cdf5', i: 0.4}, pool: {i: 4.2, kelvin: 4500, radius: 1.3}, dof: {range: 4.5, bokeh: 1.4},
    grade: {...GRADE, shadowTint: [0.82, 0.94, 1.2], vib: 0.9, warm: 0.3}};
  return {...BASE, hdri: HDRIS.sunset, envIntensity: 0.3, envRotation: 2.2, bg: '#e6a56a', fog: {color: '#d9a273', density: 0.012}, fill: {sky: '#7a9bd6', ground: '#6a5a44', i: 0.8}, exposure: 1.05,
    lights: [{...dirAt(at, [-0.55, 0.42, 0.6], 18, '#ffb36b'), key: true, shadow: {map: 4096, radius: 3, size: 20, far: 90, bias: -0.0003, normalBias: 0.03}},
      {kind: 'point', p: add(O, [WHEEL_C[0], 3.9, WHEEL_C[2] + 1.8]), kelvin: 2900, i: 6}],
    rim: {kelvin: 2400, i: 0.4}, silRim: {from: add(at, [-22, 17, 24]), kelvin: 2500, i: 0.55}, pool: {i: 1.6, kelvin: 5000, radius: 1.0}, dof: {range: 4.5, bokeh: 1.6},
    grade: {warm: 1.0, cool: 1.0, hiTint: [1.13, 1.0, 0.8], shadowTint: [0.84, 0.95, 1.24], shadowSat: 0.55, lift: 0.0015, sat: 1.05, vib: 0.7, vignette: 0.16, grain: 0.025}};
};
/** the party hallway (s07): a warm key over the camera on the pair, lanterns down both walls, the party doorway glowing behind them
 *  (it rims both characters, like the reference's bright door), warm haze so the far end fades */
const partyLook = (): CineLook => {
  const O = PARTY_O, door = add(O, [0, 1.9, HALL.z0 - 0.8]);
  return {...BASE, hdri: HDRIS.moon, envIntensity: 0.25, bg: '#2a1d18', fog: {color: '#5a3c2a', density: 0.022}, fill: {sky: '#8a7fa8', ground: '#4a3424', i: 0.9}, exposure: 1.2,
    lights: [{kind: 'spot', p: add(O, [0.6, 3.1, 4.2]), target: add(O, [0, 0.9, 0]), kelvin: 3300, i: 60, angle: 0.9, penumbra: 0.85, key: true, shadow: {map: 2048, radius: 5}},
      {kind: 'point', p: door, kelvin: 3000, i: 30},                                                      // the party glow spilling down the runner
      {kind: 'point', p: add(O, [-1.7, 2.2, -2.7]), kelvin: 2700, i: 5}, {kind: 'point', p: add(O, [1.7, 2.2, -2.7]), kelvin: 2700, i: 5},   // lanterns
      {kind: 'point', p: add(O, [-1.7, 2.2, -7.9]), kelvin: 2700, i: 5}, {kind: 'point', p: add(O, [1.7, 2.2, -7.9]), kelvin: 2700, i: 5},
      {kind: 'point', p: add(O, [0, 2.4, HALL.z0 - 2]), kelvin: 3200, i: 16}],                            // the party room: the couch reads
    rim: {kelvin: 3000, i: 0.4}, silRim: {from: door, kelvin: 3000, i: 0.6}, char: {...BASE.char, rimFrom: door},
    pool: {i: 3.2, kelvin: 3800, radius: 1.6}, dof: {range: 5.0, bokeh: 1.3}, grade: {...GRADE, vib: 0.8, warm: 0.7}};
};
const lookOf = (shot: string): CineLook => {
  const k: SetId = kitOf(shot);
  if (k === 'harbourNight') return harbourLook();
  if (k === 'bargeSea') return shot === 's04' || shot === 's06' ? seaLook('storm') : seaLook('golden');
  if (k === 'partyHall') return partyLook();
  if (k === 'cosyInterior') return cosyTalkLook();
  const C = CINE_KITS[k].look();
  return shot === 's12' ? {...C, exposure: (C.exposure ?? 1) * 0.82, grade: {...C.grade, hiTint: [1.05, 0.98, 0.9]}} : C;   // the dusk after the reveal
};
export const CINE = (shot: string, f: number): CineLook => {
  const C = lookOf(f < 0.5 ? 's01' : shot);
  // frame 0 = the thumbnail: lifted hard (gate FRAME0: mean luminance >= 85)
  if (f < 0.5) return {...C, exposure: (C.exposure ?? 1) * 2.5, fill: C.fill ? {...C.fill, i: C.fill.i * 1.6} : C.fill, pool: {i: 16, kelvin: 4800, radius: 1.8, height: 6.5}, grade: {...C.grade, vignette: 0.06, lift: 0.01}, dof: {range: 6, bokeh: 1}};
  // s08 after the cut onto the pile top: the golden key + the sunbeam washed the junk into flat yellow blobs; pull it down so it reads as garbage.
  // The white bags still clipped (render 3e0628a, 34-35 s): next to the dark bags the golden key puts them far over white (no light / rim / beam
  // change moved them). Fix in world.tsx: the 'white' bags are a light grey (BAG_COLS #979b93, TRASH #8f938c) so both fit in the picture.
  if (shot === 's08' && f >= wordF('s08', 'garbage')) return {...C, exposure: (C.exposure ?? 1) * 0.58, grade: {...C.grade, hiTint: [1.0, 0.97, 0.9], sat: 0.95, vib: 0.45}};
  return C;
};
void BOARD_LOCAL;
/** one white word at a time */
export const CAPTION_STYLE = 'single';
/** caption centre (fraction of the height): under the two-shot's hands (belly height), still above the Shorts title overlay */
export const CAPTION_Y = 0.77;
