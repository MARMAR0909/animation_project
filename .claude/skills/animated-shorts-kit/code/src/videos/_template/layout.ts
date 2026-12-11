// TEMPLATE layout: every position the story uses, in one place (stage / takes / set / solids / look all import from here).
// Mobile safe zone (CLAUDE.md s7.5): keep faces + hero props in the centre-left 65 %; bottom 22 % = captions, right 15 % = YouTube buttons.
// LOCKED LOOK (s13): four cinematic set kits (engine/kits/cine). Pick one per shot in KIT_OF; stand the cast at the kit's spot (it is lit
// for it) and keep the camera near the kit's azimuth (takes.ts does this by itself).
import type {V3} from '../../engine/core/clock';
import {KIT_DATA, type KitId} from '../../engine/kits/cine/data';
import type {ThumbnailSpec} from '../../engine/noxbit/thumbnail';
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** which set each shot plays in (unlisted shots = wetStreetNight) */
export const KIT_OF: Record<string, KitId> = {
  s06: 'autumnPark', s07: 'autumnPark', s08: 'autumnPark',
  s09: 'cosyInterior', s10: 'cosyInterior', s11: 'cosyInterior', s12: 'cosyInterior',
  s13: 'backStreetNight', s14: 'autumnPark', s15: 'autumnPark',
  s16: 'backStreetNight', s17: 'backStreetNight', s18: 'backStreetNight', s19: 'backStreetNight', s20: 'backStreetNight',
};
export const kitOf = (shot: string): KitId => KIT_OF[shot] ?? 'wetStreetNight';
export const spotOf = (shot: string): V3 => KIT_DATA[kitOf(shot)].spot;
/** the supporting character stands here, beside the hero and a step back: 0.75 m across the frame, so no arm reaches into the other body */
export const partnerOf = (shot: string): V3 => add(spotOf(shot), [0.75, 0, -0.25]);
/** two-shot body yaw (rad, ~30 deg): PersonP.bodyYaw = +TALK_YAW for the character on screen LEFT, -TALK_YAW on screen right */
export const TALK_YAW = 0.52;

const STREET = KIT_DATA.wetStreetNight.spot;
/** Frame 0 VISUAL SHOCK: the absurd hero prop, big, bright, beside the hero (street: screen right = +z). */
export const SHOCK_P: V3 = add(STREET, [0.35, 0, 1.0]);
/** ~0:35 ANALOGY cutaway: where the everyday picture is built (screen left of the hero in the park). */
export const ANALOGY_P: V3 = add(KIT_DATA.autumnPark.spot, [-1.7, 0.9, 0]);
/** SLOT 6 (Studio v3): the key prop of the povProp over-the-shoulder close-up in s04, on a stand ~1.3 m in front of the hero (facing -x). */
export const OFFER_P: V3 = add(STREET, [-1.3, 1.25, 0]);
/** hidden dark-blue cat: low in the background, never in front of the action. */
export const CAT_P: V3 = add(STREET, [2.1, 0, -1.4]);
/** Frame 0 thumbnail spec (engine makeThumbnail + thumbnailCamera): hero feet position + the absurd prop's centre / [w,h,d] box. */
export const THUMB: ThumbnailSpec = {hero: {p: STREET, height: 2.1}, prop: {p: [SHOCK_P[0], 1.0, SHOCK_P[2]], size: [0.9, 2.0, 0.7]}};
