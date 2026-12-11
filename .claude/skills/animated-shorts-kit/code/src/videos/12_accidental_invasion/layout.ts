// Short #12 layout: every position in one place. One world along x: forest road (x -20..4) -> border (x 7) -> village (x 18..34);
// the neighbour's living room (analogy) sits far away at x -40. Stickmen are ~1.3 m tall. Characters face +z (the camera side).
import type {V3} from '../../engine/core/clock';
import type {ThumbnailSpec} from '../../engine/noxbit/thumbnail';
import type {CrowdLayout} from '../../engine/environment/StickCrowd';

export const HERO_P: V3 = [0, 0, 1.2];
export const INF_P: V3 = [1.25, 0, 0.9];
export const FOREST_P: V3 = [-8, 0, -6];
export const BORDER_P: V3 = [7, 0, 1.2];
export const VILLAGE_P: V3 = [24, 0, 1.2];
export const VILLAGER_P: V3 = [25.2, 0, 1.0];
export const VET_P: V3 = [27.3, 0, 1.0];

/** road band (z), runs the whole way to the village square */
export const ROAD = {z: 1.4, w: 3.2, x0: -56, x1: 17};
export const SQUARE = {x0: 17, x1: 36, z0: -3.6, z1: 7};

// ---- frame 0: soaked lieutenant at the sign, compass in the left hand, limp map in the right (hands solve onto these points)
/** same spot as the s01 hook: the camera's subject smoothing in s01 also samples frame 0, so the hero must not teleport */
export const F0_P: V3 = HERO_P;
export const F0_COMPASS: V3 = [F0_P[0] - 0.37, 0.7, F0_P[2] + 0.3];
/** left hand grips the compass at its lower right rim */
export const F0_HANDL: V3 = [F0_COMPASS[0] + 0.08, F0_COMPASS[1] - 0.11, F0_COMPASS[2] + 0.04];
export const F0_MAP: V3 = [F0_P[0] + 0.31, 0.57, F0_P[2] + 0.26];
/** the one placard of the Short (CLAUDE.md s12.6): behind and above the lieutenant on frame 0; at the village entrance later */
export const SIGN = {p: [F0_P[0] - 0.01, 1.8, F0_P[2] - 0.75] as V3, w: 1.14, h: 0.37};
export const VILLAGE_SIGN = {p: [19.5, 1.5, -0.8] as V3, w: 1.3, h: 0.4};
export const THUMB: ThumbnailSpec = {hero: {p: F0_P, height: 1.5}, prop: {p: [SIGN.p[0], SIGN.p[1], SIGN.p[2]], size: [SIGN.w, SIGN.h, 0.1]}};

// ---- border marker: tiny, easy to miss
export const MARKER: V3 = [8.1, 0, 1.55];   // near road edge: foreground of the s08 low angle, sweeps past in the s09 boot track
/** s12: the empty guard post (the whole "army") */
export const SENTRY = {p: [22.9, 0, -0.1] as V3, w: 0.9, d: 0.66, h: 1.62, ry: 0.3};

// ---- soggy map on a stump (s04 over-the-shoulder close-up), ~1.2 m in front of the lieutenant facing -x
export const STUMP_P: V3 = [HERO_P[0] - 1.25, 0, HERO_P[2]];
export const STUMP_H = 0.62;

// ---- the cat tree: a bare branch reaching toward +x in the forest clearing (s06)
export const CAT_TREE: V3 = [-9.9, 0, -7.4];
export const BRANCH = {y: 1.5, len: 1.35, r: 0.075};
export const CAT_P: V3 = [CAT_TREE[0] + 1.0, BRANCH.y + BRANCH.r - 0.005, CAT_TREE[2]];

// ---- village houses (closed gable roofs) + flag
export type House = {x: number; z: number; w: number; d: number; h: number; col: string; roof: string};
export const HOUSES: House[] = [
  {x: 22.2, z: -3.4, w: 3.0, d: 2.4, h: 2.2, col: '#e8d2a8', roof: '#a8452c'},
  {x: 27.4, z: -3.8, w: 3.4, d: 2.6, h: 2.5, col: '#d9b59a', roof: '#7a3a30'},
  {x: 32.4, z: -2.8, w: 2.8, d: 2.4, h: 2.1, col: '#c8d4c0', roof: '#8a4a30'},
  {x: 18.4, z: -5.4, w: 2.6, d: 2.4, h: 2.0, col: '#e4c8b0', roof: '#5a3a44'},
];
export const ROOF_RISE = 1.0;
export const FLAG = {p: [24.8, 0, -1.4] as V3, h: 2.9, w: 1.15, fh: 0.72};

// ---- analogy cutaway: the neighbour's living room (open toward the camera, closed ceiling)
const RC: V3 = [-40, 0, 0];
export const ROOM = {
  c: RC, w: 7, d: 6, h: 3.0,
  hero: [RC[0] - 0.9, 0, RC[2] + 0.6] as V3,
  door: [RC[0] - 2.0, 0, RC[2] - 3.0] as V3,
  couch: [RC[0] + 0.35, 0, RC[2] - 1.2] as V3,
  table: [RC[0] + 2.25, 0, RC[2] - 0.4] as V3,
  lamp: [RC[0] + 2.25, 1.5, RC[2] - 0.4] as V3,
};

// ---- s13: the neighbour's front door, hinged on the left, swinging into the room (a = open angle, rad)
export const DOOR = {w: 0.86, h: 1.72, knobX: 0.73, knobY: 0.7, open: 1.45};
export const doorAngle = (lf: number) => { const u = Math.min(1, Math.max(0, (lf - 3) / 24)); return 0.6 + (DOOR.open - 0.6) * u * u * (3 - 2 * u); };
export const knobAt = (a: number): V3 => { const x0 = ROOM.door[0] - DOOR.w / 2, z0 = ROOM.door[2] + 0.04;
  return [x0 + DOOR.knobX * Math.cos(a) + 0.07 * Math.sin(a), DOOR.knobY, z0 + DOOR.knobX * Math.sin(a) + 0.07 * Math.cos(a)]; };

// ---- Chunk 2 (s01-s07): where the lieutenant and the torch bearer are, per shot (lf = frames since the shot start). Pure.
/** s04 map board: leaning on the stump, facing +x (toward the lieutenant) */
export const MAP_P: V3 = [STUMP_P[0], STUMP_H + 0.17, STUMP_P[2]];
export const march = (shot: string, lf: number): {lt: V3; inf: V3} => {
  const s = Math.max(0, lf) / 30, by = (a: V3, x: number, z: number): V3 => [a[0] + x, 0, a[2] + z];
  let lt: V3;
  switch (shot) {
    case 's01': lt = [HERO_P[0] + 0.4 * s, 0, HERO_P[2] + 0.2 * s]; return {lt, inf: by(lt, -0.95, -0.55)};
    case 's02': lt = [2.7 + 0.6 * s, 0, 0.9]; return {lt, inf: by(lt, -0.8, -0.75)};
    case 's03': lt = [0.4 + 0.45 * Math.min(s, 2.6), 0, 1.35]; return {lt, inf: by(lt, -0.95, -0.55)};
    case 's04': return {lt: HERO_P, inf: [STUMP_P[0] - 0.4, 0, STUMP_P[2] - 0.95]};
    case 's05': lt = [-7.5 - 0.4 * s, 0, 0.5 - 1.45 * s]; return {lt, inf: by(lt, 0.95, -0.45)};
    case 's06': return {lt: [-8.2, 0, -6.5], inf: [-9.55, 0, -6.4]};
    case 's08': lt = [6.05 + 1.0 * Math.min(s, 0.95), 0, 0.9]; return {lt, inf: by(lt, -0.95, -0.55)};
    case 's09': lt = [7.45 + 0.95 * s, 0, 1.0]; return {lt, inf: by(lt, -0.8, -0.5)};
    case 's10': lt = [21.5 + 0.9 * Math.min(s, 1.43), 0, 1.2]; return {lt, inf: by(lt, -0.85, -0.6)};
    default: { const w = Math.min(s, 2.77); lt = [-8.3 - 0.1 * w, 0, -7.0 + 1.25 * w]; return {lt, inf: by(lt, 1.25, -0.8)}; }   // s07
  }
};
/** the point the torch bearer's right hand holds, and what the beam falls on */
export const torchAt = (shot: string, inf: V3): V3 => (shot === 's04' ? [STUMP_P[0] - 0.14, 0.98, STUMP_P[2] - 0.55]
  : shot === 's05' ? [inf[0] - 0.32, 0.74, inf[2] + 0.18] : shot === 's09' ? [inf[0] + 0.32, 0.74, inf[2] + 0.18] : [inf[0] + 0.3, 0.74, inf[2] + 0.3]);      // s05: side view walking -x, torch out in front
export const beamAt = (shot: string, inf: V3): V3 => (shot === 's04' ? MAP_P : shot === 's05' ? [inf[0] - 2.2, 0.05, inf[2] - 0.4] : [inf[0] + 1.7, 0.05, inf[2] + 1.5]);

// ---- Chunk 4 (s15-s20)
/** s16: the retired soldier's deck chair (turned to the s16 camera) and the 1868 crate behind it */
export const CHAIR = {ry: 0.26};
export const CRATE_P: V3 = [VET_P[0] + 0.62, 0, VET_P[2] - 0.3];
/** s18-s19: a second map board on a stump in the square; he stands right at it so a finger can land on it */
export const STUMP2: V3 = [21.3, 0, 3.0];
export const MAP2: V3 = [STUMP2[0], STUMP_H + 0.17, STUMP2[2]];
export const LT_MAP: V3 = [STUMP2[0] + 0.5, 0, STUMP2[2]];
export const MAP2_TOUCH: V3 = [MAP2[0] + 0.07, MAP2[1] + 0.02, MAP2[2] - 0.09];
/** s20: the s01 march run backwards from its own start, so the last frame flows into frame 1 (animation clock = f - LOOP_END) */
export const LOOP_END = 1692;
export const loopMarch = (f: number): {lt: V3; inf: V3} => { const s = (f - LOOP_END) / 30, lt: V3 = [HERO_P[0] + 0.4 * s, 0, HERO_P[2] + 0.2 * s]; return {lt, inf: [lt[0] - 0.95, 0, lt[2] - 0.55]}; };

// ---- crowds (set dressing). 169 extras + the lieutenant + the torch bearer = 171. Module constants: StickCrowd memoises on identity.
const column = (front: number): CrowdLayout => ({kind: 'line', from: [front - 56 * 0.9, 0, 0.2], to: [front, 0, 0.2], count: 169, rows: 3, rowGap: 1.0});
const pts = (q: [number, number][]): CrowdLayout => ({kind: 'points', points: q.map(([x, z]) => [x, 0, z] as V3)});
export const CROWDS: Record<string, {layout: CrowdLayout; march: [number, number]; seed: number}> = {
  s01: {layout: column(-1.9), march: [0.4, 0], seed: 3},
  s02: {layout: column(1.5), march: [0.6, 0], seed: 3},
  s03: {layout: column(-2.7), march: [0.45, 0], seed: 3},
  s05: {layout: pts([[-10.2, 1.2], [-10.9, 2.3], [-9.9, 2.9], [-11.5, 0.9], [-12.0, 2.0], [-10.6, 3.7], [-9.2, 3.9], [-12.8, 3.1], [-11.6, 4.4]]), march: [-0.12, -1.1], seed: 5},
  s08: {layout: column(3.9), march: [0.35, 0], seed: 3},
  s09: {layout: pts([[6.1, 0.1], [5.4, -0.5], [5.0, 0.4], [4.4, -0.2], [3.8, 0.5], [3.3, -0.6], [2.7, 0.1]]), march: [0.95, 0], seed: 9},
  s10: {layout: column(19.2), march: [0.5, 0], seed: 3},
  s07: {layout: pts([[-10.6, -9.4], [-11.3, -10.6], [-6.9, -9.9], [-6.0, -10.9], [-8.6, -10.8], [-9.7, -11.4], [-7.6, -11.8]]), march: [0, 1.15], seed: 7},
};
const village = (front: number): CrowdLayout => ({kind: 'line', from: [front - 15 * 0.9, 0, 0.9], to: [front, 0, 0.9], count: 48, rows: 3, rowGap: 1.0});
/** s15: they march in, about-turn on 'around' (StickCrowd turnAt); s17: marching home; s20: the s01 column, one shot earlier */
CROWDS.s15 = {layout: village(21.3), march: [0.7, 0], seed: 4};
CROWDS.s17 = {layout: village(21.4), march: [-0.8, 0], seed: 4};
CROWDS.s20 = {layout: column(-1.9 - 0.4 * 53 / 30), march: [0.4, 0], seed: 3};
export const CROWD_PALETTE = ['#4e5b3c', '#465236', '#566442'];
export const CROWD_HATS = {color: '#74824f', share: 1, kind: 'helmet' as const};