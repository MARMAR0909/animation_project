// Short #12 light story (Studio v5): rainy night march (cool moon key + torches) -> s12 LIGHT_SHIFT: the rain stops and it is a bright
// morning in the village -> analogy cutaway (dim warm living room) -> morning -> s20 drops back to the rain night so the video loops.
// Frame 0 (thumbnail) stays bright: every night hook starts at frame 1.
import {todShift, moodShift, toonLight} from '../../engine/look/studio';
import {LIGHT_SHIFT, ANALOGY, SHOT_START} from './timeline';
import {contactAO} from '../../engine/environment/AmbientLife';
import type {PracticalLight} from '../../engine/render/Video';
import {HERO_P, VILLAGE_P, ROOM, HOUSES, MAP_P, MARKER, FLAG, march, torchAt, loopMarch} from './layout';
export const LOOK_PRESET = 'noxbit';
export const TOON_LIGHT = toonLight('nightToon');
export const CONTACT_AO = contactAO();
export const LIGHT_SNAP_SFX = false;
/** bespoke outdoor set: no grocery-store ceiling lamps / light shafts */
export const NO_STORE_FX = true;
/** s20 goes back to the opening night so the video loops */
export const TOD = [...todShift(LIGHT_SHIFT.frame, 'day', 'golden'), ...todShift(SHOT_START.s20, 'golden', 'day').slice(1)];
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};
export const MOOD = moodShift(1, 'nightLamp', {amount: 0.72, deep: [[LIGHT_SHIFT.frame, 0], [ANALOGY.from, 0.25], [ANALOGY.to, 0], [SHOT_START.s20, 0.72]]});

const ROOM_SHOTS: readonly string[] = ANALOGY.shots;
const MORNING = ['s12', 's15', 's16', 's17', 's18', 's19'];
const EARLY = ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's09', 's20'];
/** morning shots: a strong warm sky fill lifts the night toon rig into daylight. Night shots: clean shadows, small extent. */
export const LIGHT_FX = (shot: string) => {
  const base = {aoRadius: 0.3, shadows: true, extent: 12, bias: -0.0009, normalBias: 0.07};
  if (MORNING.includes(shot)) return {...base, fill: 1.5, fillSky: '#fff0d0', fillGround: '#8a9a6a', fog: {near: 24, far: 150}};
  if (ROOM_SHOTS.includes(shot)) return {...base, extent: 6, fill: 0.35, fillSky: '#ffd9b0', fillGround: '#3a2a4a'};
  return {...base, fill: 0.18, fillSky: '#7f9ce0', fillGround: '#141a34', fog: {near: 9, far: 60}};
};
export const SUBJECT_POOL = (shot: string, f: number) => (f < 0.5 ? null : {gain: 0.2, edge: MORNING.includes(shot) || ROOM_SHOTS.includes(shot) ? 0.15 : shot === 's02' ? 0.3 : 0.5, radius: 0.32});
export const SET_PAINT = (shot: string, f: number) => (f < 0.5 || MORNING.includes(shot) ? null : ROOM_SHOTS.includes(shot) ? 0.2 : 0.65);

/** torch beside the soldiers (night march); warm village lamps; the living room's floor lamp */
export const PRACTICALS = (shot: string, f: number): PracticalLight[] => {
  if (f < 0.5) return [];
  if (ROOM_SHOTS.includes(shot)) return [{p: [ROOM.lamp[0], ROOM.lamp[1], ROOM.lamp[2]], color: '#ffb35e', i: 11, dist: 7, glow: 0.6},
    {p: [ROOM.hero[0] + 0.5, 1.7, ROOM.hero[2] + 1.2], color: '#ffd6a8', i: 5, dist: 4.5, glow: false}];
  if (MORNING.includes(shot)) return [{p: [VILLAGE_P[0] - 2, 3.4, VILLAGE_P[2] + 3], color: '#ffd9a0', i: 16, dist: 12, glow: false}];
  const window0: PracticalLight = {p: [HOUSES[0].x + 0.7, 1.5, HOUSES[0].z + HOUSES[0].d / 2 + 0.5], color: '#ffae55', i: 9, dist: 6, glow: 0.7};
  if (shot === 's10') { const q = march(shot, f - SHOT_START.s10).lt; return [window0, {p: [q[0] + 0.7, 1.55, q[2] + 1.2], color: '#ffd6a0', i: 7, dist: 5, glow: false}]; }
  if (shot === 's11') return [{p: [FLAG.p[0] + 0.9, FLAG.h - 0.9, FLAG.p[2] + 1.3], color: '#ffe0b0', i: 9, dist: 4.5, glow: false}, {p: [24.4, 1.55, 2.1], color: '#ffd6a0', i: 7, dist: 4.5, glow: false}];
  if (shot === 's08') return [{p: [7.9, 1.55, 2.0], color: '#ffd6a0', i: 8, dist: 5.5, flicker: 0.08, glow: false}, {p: [MARKER[0] + 0.3, 0.6, MARKER[2] + 0.45], color: '#ffe6c0', i: 1.6, dist: 1.6, glow: false}];
  if (EARLY.includes(shot)) {                                      // s01-s07: the torch is the light, plus one soft warm key on the lieutenant
    const M = shot === 's20' ? loopMarch(f) : march(shot, f - SHOT_START[shot]), t = torchAt(shot, M.inf), L: PracticalLight[] = [
      {p: [t[0] + 0.1, t[1] + 0.25, t[2] + 0.2], color: '#ffd08a', i: 5, dist: 3.5, flicker: 0.1, glow: 0.35},
      shot === 's04' ? {p: [MAP_P[0] + 0.5, MAP_P[1] + 0.7, MAP_P[2] + 0.3], color: '#ffe0b0', i: 3.5, dist: 3, glow: false}
        : {p: [M.lt[0] + 1.0, 1.55, M.lt[2] + 1.1], color: '#ffd6a0', i: 8, dist: 5.5, flicker: 0.08, glow: false}];
    return L;
  }
  return [{p: [HERO_P[0] + 1.0, 1.35, HERO_P[2] + 1.0], color: '#ffd6a0', i: 8, dist: 5.5, flicker: 0.08, glow: false}];
};
export const CAPTION_STYLE = 'single';
