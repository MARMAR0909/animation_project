// TEMPLATE light story. STUDIO V5 default = the STICKMAN NIGHT LOOK (the reference-channel mood): a cool moon key, almost no fill,
// warm practicals (the set's lamps + PRACTICALS below) carrying the picture, the subject in a light pool, dark frame edges.
// Frame 0 (the thumbnail) stays bright: every night hook below starts at frame 1 (gate FRAME0 needs mean luminance >= 85).
// DAY STORY instead: TOON_LIGHT = toonLight(), MOOD = moodShift(LIGHT_SHIFT.frame, 0) (or a 'golden' / 'chaosRed' turn), delete
// SUBJECT_POOL. Presets: engine/look/studio.ts (moods noirBlue | chaosRed | golden | nightLamp; toon rigs noxbitToon | softToon | nightToon)
// and engine/look/look.ts (LOOK_PRESET noxbit | noxbitNight: noxbitNight darkens frame 0 too, so only use it with a lit thumbnail set).
// SLOT 5: MID-VIDEO LIGHTING SHIFT = the night deepens on the turn (deep: amount 0.7 -> 0.92 at LIGHT_SHIFT.frame); the ~0:35 analogy
// cutaway lifts out of it (0.3) so the everyday picture reads bright, then drops back.
import {todShift, moodShift, toonLight} from '../../engine/look/studio';
import {LIGHT_SHIFT, ANALOGY} from './timeline';
import {contactAO} from '../../engine/environment/AmbientLife';
import type {PracticalLight} from '../../engine/render/Video';
export const LOOK_PRESET = 'noxbit';
/** Studio v5: night toon rig (cool moon key, low warm fill, hot ice rim + Fresnel: silhouettes pop off dark sets) */
export const TOON_LIGHT = toonLight('nightToon');
/** Studio v4 C3: soft contact AO under every character's feet. Heavy props: <ContactAO position size /> in set.tsx. */
export const CONTACT_AO = contactAO();
/** mix.py: no automatic breaker + spark at LIGHT_SHIFT. Set true only if the story has an electrical snap. */
export const LIGHT_SNAP_SFX = false;
export const TOD = todShift(LIGHT_SHIFT.frame, 'day', 'golden');
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
/** Studio v5 night mood from frame 1; deeper after the turn; the analogy cutaway lifts out of it */
export const MOOD = moodShift(1, 'nightLamp', {amount: 0.7, deep: [[ANALOGY.from, 0.3], [ANALOGY.to, 0.92], [LIGHT_SHIFT.frame, 0.92]]});
/** Studio v5: light pool on the camera subject + darker frame edges (null on frame 0 = bright thumbnail). Raise edge for a darker room. */
export const SUBJECT_POOL = (shot: string, f: number) => (f < 0.5 ? null : {gain: 0.2, edge: shot === 's14' || shot === 's15' ? 0.15 : 0.5, radius: 0.32});
/** Studio v5 practicals: the warm lights that MAKE the night look (street lamp, torch, lantern, desk lamp, TV glow). Per shot, in world
 *  metres, near the subject and slightly above / beside the face. flicker 0.2-0.35 = fire / candle; glow: false = light only (no halo). */
export const PRACTICALS = (shot: string, f: number): PracticalLight[] => {
  if (f < 0.5) return [];
  switch (shot) {
    // SLOT 10 example: a street lamp beside the hero; replace with this story's lights
    case 's01': case 's02': return [{p: [0.7, 2.4, 8.3], color: '#ffb35e', i: 12, dist: 7}];
    default: return [];
  }
};
/** Studio v5: one white word at a time (the reference-channel caption). 'kinetic' = the v3.5 two-word Noxbit Cyan caption. */
export const CAPTION_STYLE = 'single';
/** Studio v5 night paint: darker, cooler set surfaces (walls fade toward the ceiling) so the practicals' pools carry the picture.
 *  0 = off .. 1 = strong; characters are never repainted. Frame 0 stays bright; the analogy cutaway lifts it. Day story: delete. */
export const SET_PAINT = (shot: string, f: number) => (f < 0.5 ? null : shot === 's14' || shot === 's15' ? 0.2 : 0.65);
