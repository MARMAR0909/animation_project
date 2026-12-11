// TEMPLATE light story. Presets live in engine/look/studio.ts + the engine's 'noxbit' look preset (amber key #ffdfa8 + navy fill).
// SLOT 5: MID-VIDEO LIGHTING SHIFT = todShift (crisp 'day' -> 'golden' on the cut at LIGHT_SHIFT.frame) + moodShift (engine blue mood 0..1).
// For a cold twist instead keep TOD and raise the mood: `moodShift(LIGHT_SHIFT.frame, 0.3)` (like 06_infinite_ticket, no overlay hack needed).
import {todShift, moodShift, toonLight, STUDIO} from '../../engine/look/studio';
import {LIGHT_SHIFT, ANALOGY, SHOT_START} from './timeline';
import {LOOP_CUT} from './layout';
/** no grocery-store ceiling-lamp glows / shafts from the engine: at sea they showed as blurry orange blobs in the sky */
export const NO_STORE_FX = true;
import {contactAO} from '../../engine/environment/AmbientLife';
export const LOOK_PRESET = 'noxbit';
/** Studio v4: stylized 3-point toon rig (crisp amber key + hard toon ramp, warm fill, strong rim + Fresnel silhouette on Capsule Heroes).
 *  Follows MOOD: a cold twist = moodShift(LIGHT_SHIFT.frame, 'noirBlue', {amount: 0.45}) + set.tsx StudioSky shift to 'tension'. */
export const TOON_LIGHT = toonLight();
/** Studio v4 C3: soft contact AO under every character's feet (shrinks + fades on hops / jumps, spreads on landing / punch squash).
 *  Heavy props: <ContactAO position size /> in set.tsx. Remove this line = the old flat blob. */
export const CONTACT_AO = contactAO();
/** mix.py: no automatic breaker + spark at LIGHT_SHIFT. Set true only if the story has an electrical snap. */
export const LIGHT_SNAP_SFX = false;
export const TOD = todShift(LIGHT_SHIFT.frame, 'day', 'day');
/** open-sea shots: push the fog back so the 15 m mast and the far coast stay readable */
const SEA_SHOTS = ['s03', 's04', 's05', 's06', 's14', 's16', 's17', 's18', 's19'];   // not s20: its landing must light like s01 / frame 0
export const LIGHT_FX = (shot: string) => (SEA_SHOTS.includes(shot) ? {...STUDIO.warm, fog: {near: 45, far: 140}} : null);
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, -60, 0] as [number, number, number], lampPt: [0, -60, 0] as [number, number, number], cool: [0, -60, 0] as [number, number, number], warm: [0, -60, 0] as [number, number, number]};
/** engine blue mood 0..1 (0 = none). Raise the first argument's mood (e.g. 0.3) for a cold twist; ramp = frames to ease in (0 = step on the cut). */
// gunmetal tension from "military action" on; the analogy cutaway steps out of it
export const MOOD = moodShift(LIGHT_SHIFT.frame, 'noirBlue', {amount: 0.62, ramp: 24, deep: [[ANALOGY.from, 0], [ANALOGY.to, 0.62], [SHOT_START.s18, 0.18], [LOOP_CUT, 0]]});
/** Ricks Clips colour pass: lower colourfulness + a little more key / rim punch on s09, s15, s20.
 *  s01 (and frame 0) share s20's values because s20 lands on that picture: a different grade would break the loop. */
const PUNCHY = {key: 1.12, rim: 1.25, fill: 0.9};
const CHROMA: Record<string, number> = {s09: 0.52, s15: 0.57, s01: 0.55, s20: 0.55};
export const SHOT_LOOK = (shot: string) => (CHROMA[shot] ? {chroma: CHROMA[shot], ...PUNCHY} : null);
