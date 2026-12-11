// Short #9 layout: 1932 Western Australian wheat farm. Every coordinate the story uses lives here (stage / takes / set / solids import it).
// World: camera looks toward -z. Red-ochre road z >= ROAD_Z0 (cast stands at z ~7.4), wheat field z < ROAD_Z0, wooden fence at FENCE.z
// (cat post on it), corrugated shed + tank on the right (x 8..13), eucalyptus line far back, bright sky dome.
// Mobile safe zone (CLAUDE.md s7.5): faces + hero props stay in the centre-left 65 %.
import type {V3} from '../../engine/core/clock';
import type {ThumbnailSpec} from '../../engine/noxbit/thumbnail';
import {SHOT_START} from './timeline';
export const HERO_P: V3 = [-0.6, 0, 7.4];        // Major Meredith
export const SOLDIER_P: V3 = [-0.55, 0, 7.3];    // frame 0 / s01 soldier (face-off with the emu)
export const FARMER_P: V3 = [-0.3, 0, 7.4];      // s02 farmer
export const SIDE_P: V3 = [0.9, 0, 7.5];         // generic second slot (placeholders s06+)
export const ROAD_Z0 = 6.4;                      // road / wheat boundary
export const FENCE = {x0: -20, x1: 20, z: 5.0, h: 0.96, step: 1.6};   // posts at x = -20 + 1.6 k
export const CAT_POST_X = 0.8;                   // fence post (k = 13) the dark blue cat perches on
export const CAT_P: V3 = [CAT_POST_X, FENCE.h + 0.02, FENCE.z];
export const SHED = {x: 10.5, z: 0.8, w: 5.6, d: 3.6, h: 2.7};   // corrugated tin shed (walls + pitched roof)
export const TANK = {x: 6.2, z: 1.6, r: 0.9, h: 2.1};            // tin water tank on a plank stand
export const CRATE_P: V3 = [-1.85, 0, 7.35];      // "10,000 ROUNDS" crate (s04), label faces +z
export const CRATE = {w: 0.95, h: 0.56, d: 0.6};
export const GUN_ON_CRATE: V3 = [CRATE_P[0] - 0.1, CRATE.h, CRATE_P[2] - 0.02];
/** frame 0 / s01 face-off: the smug emu stands to the right of the soldier, faces -x, head lunged forward to ~1 m from his face */
export const EMU_FACEOFF = {p: [1.8, 0, 7.15] as V3, ry: Math.PI, s: 1.1, headX: 1.55, headY: 1.5};
/** s03: the chomping emus by the wooden fence (inside the wheat strip in front of it) */
export const CHOMP_EMUS: {p: V3; ry: number; s: number; phase: number}[] = [
  {p: [0.1, 0, 5.75], ry: Math.PI * 0.92, s: 1.12, phase: 0},
  {p: [1.7, 0, 5.55], ry: Math.PI * 1.1, s: 1.0, phase: 1.7},
  {p: [-1.5, 0, 5.65], ry: Math.PI * 0.85, s: 1.05, phase: 3.1},
];
/** s01 backdrop herd ("twenty thousand"): standing / pecking emus across the wheat */
export const HERD: {p: V3; ry: number; s: number; phase: number}[] = [
  {p: [-4.2, 0, 4.2], ry: 2.9, s: 1.0, phase: 0.5}, {p: [-2.6, 0, 3.4], ry: 3.4, s: 1.1, phase: 2.1}, {p: [2.8, 0, 3.8], ry: 2.6, s: 1.0, phase: 4.0},
  {p: [4.6, 0, 4.6], ry: 3.0, s: 1.05, phase: 1.3}, {p: [-6.4, 0, 2.6], ry: 3.2, s: 1.1, phase: 5.2}, {p: [6.8, 0, 2.9], ry: 2.8, s: 1.0, phase: 3.3},
];
/** s02 shredded wheat stalk (held at chest by the farmer) */
export const STALK_REL: V3 = [0.16, 0.62, 0.3];
/** ~0:35 ANALOGY cutaway pocket (placeholder until Chunk 3): clear of the cast, over the road */
export const ANALOGY_P: V3 = [-11, 0, -30];   // Chunk 3: the s11 void stage (set.tsx VoidScene) sits far behind the farm, which is not drawn during s11
/** the Lewis gun the frame-0 soldier grips across his chest (relative to his feet) */
export const GUN_REL: V3 = [0.12, 0.74, 0.3];
export const GUN_RY = -0.62;     // yaw: muzzle swings toward the emu (+x) and slightly toward the camera
export const GUN_RZ = 0.32;      // pitch up
/** frame-0 emu head world point (for the soldier's gaze) */
export const EMU_HEAD: V3 = [EMU_FACEOFF.p[0] - EMU_FACEOFF.headX * EMU_FACEOFF.s, EMU_FACEOFF.headY, EMU_FACEOFF.p[2]];
/** Frame 0 thumbnail spec: soldier feet + the emu head / gun box. The camera box is set by hand in takes.ts PROPS.shock (chest-up, tight) */
export const THUMB: ThumbnailSpec = {hero: {p: SOLDIER_P}, prop: {p: [EMU_HEAD[0], EMU_HEAD[1], EMU_FACEOFF.p[2]], size: [1.2, 1.0, 0.8]}};

// ---- Chunk 2 (s06-s10) ----
/** s07 montage: emus bolting left / right. Each runs x = x0 + dir * speed * (lf - a) for lf in [a, b] (lf = frames since s07 started) */
export type Bolt = {a: number; b: number; x0: number; z: number; dir: 1 | -1; s: number; phase: number; speed?: number};
export const BOLTS: Bolt[] = [
  {a: 0, b: 29, x0: 0.9, z: 6.1, dir: -1, s: 1.1, phase: 0.4}, {a: 0, b: 29, x0: 2.3, z: 6.7, dir: -1, s: 1.0, phase: 2.2},
  {a: 29, b: 58, x0: -0.9, z: 6.1, dir: 1, s: 1.1, phase: 1.1}, {a: 29, b: 58, x0: -2.3, z: 6.7, dir: 1, s: 1.0, phase: 3.4},
  {a: 58, b: 87, x0: -0.4, z: 6.0, dir: -1, s: 1.1, phase: 0.9}, {a: 58, b: 87, x0: -1.1, z: 6.9, dir: -1, s: 1.0, phase: 2.7},
  {a: 58, b: 87, x0: 0.4, z: 6.0, dir: 1, s: 1.1, phase: 4.1}, {a: 58, b: 87, x0: 1.1, z: 6.9, dir: 1, s: 1.0, phase: 5.0},
];
export const BOLT_SPEED = 0.16;
export const boltX = (b: Bolt, lf: number) => b.x0 + b.dir * (b.speed ?? BOLT_SPEED) * (lf - b.a);
/** truck local offset -> world (truck yaw ry about y, origin p) */
export const toWorld = (p: V3, ry: number, l: V3): V3 => [p[0] + l[0] * Math.cos(ry) + l[2] * Math.sin(ry), p[1] + l[1], p[2] - l[0] * Math.sin(ry) + l[2] * Math.cos(ry)];
export const DRIVER_L: V3 = [0.12, 0.58, 0];       // driver feet in truck-local coordinates (cab floor y 0.55)
/** s09: the truck bounces over the red road. heading ry = -0.62 (right + toward the camera, windshield faces the lens) */
export const TRUCK9 = {ry: -0.62, p0: [-0.9, 0, 7.0] as V3, v: [0.036, 0.0, 0.02] as V3};
export const truck9 = (lf: number): V3 => [TRUCK9.p0[0] + TRUCK9.v[0] * lf, 0, TRUCK9.p0[2] + TRUCK9.v[2] * lf];
/** suspension hop: 3 hard bumps (lf of s09) on top of a constant rattle */
export const BUMPS9 = [18, 46, 72];
export const hop9 = (lf: number) => { let h = Math.abs(Math.sin(lf * 0.9)) * 0.03; for (const b of BUMPS9) { const u = lf - b; if (u >= 0 && u < 14) h += 0.17 * Math.sin(u / 14 * Math.PI) * (1 - u / 14); } return h; };
/** s10: the truck charges through the fence (heading +z, toward the camera). Impact at lf = HIT10 when the bumper reaches the fence */
export const HIT10 = 30;
export const FENCE_BREAK_X = -0.8;                 // post k = 12 (cat post k = 13 stays)
export const FENCE_BREAK_F = SHOT_START.s10 + HIT10;
export const TRUCK10_X = FENCE_BREAK_X;
export const truck10 = (lf: number): V3 => [TRUCK10_X, 0, lf < HIT10 ? 1.9 + 0.05 * lf : 3.4 + 0.65 * (1 - Math.exp(-(lf - HIT10) / 9))];
export const hop10 = (lf: number) => lf < HIT10 ? Math.abs(Math.sin(lf * 0.8)) * 0.05 : 0.13 * Math.exp(-(lf - HIT10) / 6) * Math.abs(Math.cos((lf - HIT10) * 0.7));
/** s10 jogging emu: casually crosses in front of the bumper (heading +x) */
export const EMU10 = {x0: -3.0, a: 38, speed: 0.075, z: 6.2, s: 1.0};
/** s08 jammed gun on the crate + soldier behind it, Meredith (viewer) in front */
// ---- Chunk 3 (s11-s14) ----
/** s11 void: a black bowling ball on a rope swings wildly through a swarm of mosquitoes (x/y in the void's local frame, lf = frames since s11),
 *  the rope snaps at `snap` (at a swing extreme) and the ball slams into the floor at BALL_IMPACT (~"ball,"). Pure + deterministic. */
export const BALL = {pivot: [0, 3.1] as [number, number], L: 1.75, r: 0.55, snap: 64, g: 0.03};
const ballTh = (lf: number) => (0.24 + 0.24 * Math.min(1, lf / 26)) * Math.sin(0.22 * lf + 0.6);
const ballSwing = (lf: number): [number, number] => [BALL.pivot[0] + BALL.L * Math.sin(ballTh(lf)), BALL.pivot[1] - BALL.L * Math.cos(ballTh(lf))];
export type BallS = {x: number; y: number; roped: boolean; sq: number};
/** ball state at lf: swinging (roped), then falling / bouncing after the snap; sq = squash 0..1 right after each landing */
export function ballAt(lf: number): BallS {
  if (lf < BALL.snap) { const [x, y] = ballSwing(lf); return {x, y, roped: true, sq: 0}; }
  let [x, y] = ballSwing(BALL.snap); const [x0, y0] = ballSwing(BALL.snap - 1); let vx = x - x0, vy = y - y0, hit = -99;
  for (let i = BALL.snap + 1; i <= Math.floor(lf); i++) {
    vy -= BALL.g; x += vx; y += vy;
    if (y <= BALL.r && vy < 0) { const sp = -vy; y = BALL.r; vy = sp > 0.1 ? sp * 0.5 : 0; vx *= 0.4; if (sp > 0.1) hit = i; }
  }
  return {x, y, roped: false, sq: lf - hit >= 0 && lf - hit < 6 ? 1 - (lf - hit) / 6 : 0};
}
export const BALL_IMPACT = (() => { let [x, y] = ballSwing(BALL.snap); const [, y0] = ballSwing(BALL.snap - 1); let vy = y - y0; void x; for (let i = BALL.snap + 1; i < 200; i++) { vy -= BALL.g; y += vy; if (y <= BALL.r && vy < 0) return i; } return 99; })();
/** s11 mosquitoes: 6 buzzers circling the ball's path (void-local) */
export const SKEETERS: {cx: number; cy: number; ax: number; ay: number; w: number; ph: number}[] = [
  {cx: -0.7, cy: 1.9, ax: 0.7, ay: 0.5, w: 0.37, ph: 0.0}, {cx: 0.6, cy: 1.5, ax: 0.8, ay: 0.55, w: 0.43, ph: 1.7}, {cx: 0.0, cy: 2.3, ax: 0.9, ay: 0.4, w: 0.31, ph: 3.1},
  {cx: -1.1, cy: 1.2, ax: 0.5, ay: 0.6, w: 0.5, ph: 4.4}, {cx: 1.2, cy: 2.1, ax: 0.5, ay: 0.45, w: 0.4, ph: 2.4}, {cx: 0.2, cy: 1.1, ax: 0.8, ay: 0.35, w: 0.47, ph: 5.3},
];
/** s12: two exhausted soldiers (Meredith + a rifleman) between mounds of giant brass shell casings (x, z, mound radius, height, seed) */
export const S12_SOLDIER: V3 = [-0.75, 0, 7.45];
export const S12_MAJOR: V3 = [0.05, 0, 7.55];
export const SHELL_PILES: {p: V3; r: number; h: number; n: number; seed: number}[] = [
  {p: [-1.5, 0, 7.55], r: 0.62, h: 0.85, n: 420, seed: 1}, {p: [-0.35, 0, 8.25], r: 0.6, h: 0.5, n: 300, seed: 2}, {p: [0.85, 0, 7.6], r: 0.62, h: 0.85, n: 420, seed: 3}, {p: [-0.35, 0, 6.7], r: 0.5, h: 0.4, n: 160, seed: 4},
];
/** s13-s14 beat A: the single giant emu, staring blankly at the lens with a wheat stalk hanging from its beak (head world ~ [0, 2.35, 7.4]) */
export const EMU13 = {p: [-0.45, 0, 6.7] as V3, ry: -1.0, s: 1.2};
export const EMU13_HEAD: V3 = [0.0, 2.3, 7.4];
/** s14 beat B: Meredith waves the white flag (cut at "Humiliated", lf 97); pole base relative to his feet */
export const S14_CUT = 97;
export const FLAG_REL: V3 = [-0.38, 0.45, 0.2];
export const S14_HERO: V3 = [HERO_P[0] + 0.3, 0, HERO_P[2]];   // s14 beat B: Meredith nudged right so the whole flag stays in frame
export const JAM = {gun: [CRATE_P[0] - 0.05, CRATE.h + 0.1, CRATE_P[2]] as V3, ry: -0.35, rz: 0.04, soldier: [-1.55, 0, 6.75] as V3, viewer: [-0.55, 0, 8.7] as V3, pop: [-2.0, 1.78, 7.2] as V3};





