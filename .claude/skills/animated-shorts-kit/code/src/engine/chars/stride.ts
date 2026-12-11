// ENGINE chars/stride: NOODLE 2.0 'stride' walk (opt-in: PersonP.walkStyle 'stride' + act 'walk' on a Noodle body; every other body
// falls back to the classic walk). hopWalk is off for it; gate V3 accepts either.
//
//   stage.ts:  noodle({p: pathAt(lf), act: 'walk', walkStyle: 'stride', view: 'front', turn: 0.45})   (keep act 'walk' after the stop:
//              the stride settles the feet itself, then hands over to the idle / beats pose)
//
// CYCLE (one step ~15 frames at a normal walking speed: cadence 15 frames, the step length follows the speed, clamped):
//   contact (heel strike, toe up) -> down (hips lowest, the knee absorbs) -> passing (hips highest, stance leg straight, swing foot under
//   the hips) -> up (heel rises, the toe pushes off) -> next contact. Hips 4 % of the height from lowest to highest.
// FOOT LOCKING: the phase is driven by the distance the walker really travels (read from the stage path: core/staging registers it), and
//   each foot is planted where the hips will pass over it, so a planted foot never slides; it pivots on the heel after contact and on
//   the toe before lift-off (heel-toe roll); the swing foot eases from toe-off to the next heel strike on an arc.
// 2.5D: feet / hands are placed in the WORLD (travel direction, depth) and projected onto the camera-facing card from the camera, then the
//   legs are solved with 2-bone IK (front views shorten the thigh instead of bending the knee sideways, by the depth share of the walk);
//   so a 3/4 walk toward the camera reads with its real perspective (near foot lower, far foot higher). Shadows sit on the real ground spot.
// OVERLAP: arms swing opposite the legs with the hands 2.5 frames behind; head bob 2 frames behind the hips; slight forward lean; the
//   cowlick (noodleSway) and the scarf sim follow through on their own. STOP: the trailing foot steps beside the other in ~10 frames,
//   a small dip, arms swing back to rest with a little overshoot, then contrapposto eases in (12 frames).
// Deterministic: a pure function of the story frame (cached per walker and shot); no clocks, no Math.random.
import type * as THREE from 'three';

type V3 = [number, number, number];
type Leg = [number, number, number, number];
type Arm = [number, number, number];
type View = 'front' | 'side' | 'back';
/** the pose fields the stride writes (structural: works for both rig tiers' Pose) */
export type StridePose = {aL: Arm; aR: Arm; lL: Leg; lR: Leg; stL: number; stR: number; x: number; y: number; tilt: number; lean: number;
  hy: number; hd: number; tsy: number; sh: number; gy?: number; fg?: [number, number, number][]; hx?: [number, number];
  hk?: [number, number]; tw?: number; hang?: number};
type SkLike = {T: number; S: number; FH: number; HX: number; SX: number; SY: number; UA: number; FA: number};

/** tunables (skeleton units = metres before Look.scale) */
export const STRIDE = {
  frames: 12,            // round 6: 15 -> 12 (step -20 % at the same speed). Frames per step at walking speed (step length = speed x frames, clamped to [minStep, maxStep] x step)
  step: 0.288, minStep: 0.55, maxStep: 1.3,
  lift: 0.055,           // swing foot clearance arc (ankle)
  bob: 0.056,            // hips lowest (down) -> highest (passing), ~4 % of the 1.4 m Noodle
  toe: 0.12,             // double support: the rear foot leaves the floor this far (in steps) after the other foot's contact
  heelUp: 0.3,           // toe-up angle at heel strike (rad)
  toeOff: 0.55,          // heel-up angle at toe-off (rad)
  /** knee side-bend share = q^kneeQ (q = how sideways the walk is on screen; 1 = true projection, 2 = cartoon cheat, fewer shin
   *  crossings). Round 5: rootSlide (round 4, thigh roots slid together when the feet crossed) is OFF by default: it made the two legs one
   *  merged line on the crossing step. The feet now stay on two screen tracks instead (track / gap below). */
  rootSlide: false, kneeQ: 2,
  /** round 5 LEG TRACKS (skeleton units = metres / Look.scale): each foot lands on its own track, `track` out from the walk line
   *  (0.8 x the 0.184 waist = hip width); when a step carries a foot across the screen further than that (3/4 views), the plant points of
   *  BOTH feet move out until the ankles stay >= `gap` apart on screen (= 2 ankle widths + room for the shoes: never stacked). Each plant
   *  keeps its own lateral offset for its whole stance (no slide); the swing foot bows out by `bow` while it passes the planted one. */
  track: 0.063, gap: 0.098, persp: 1.12, bow: 0.012,
  /** toes turned out (rad, round 6: 5 deg): the front / back shoe sits out from the ankle and turns by this angle (NoodleCharacter) */
  toeOut: 0.0873,
  heelX: -0.068, toeX: 0.128,   // heel / toe ground points relative to the ankle (the Noodle side shoe)
  arm: 0.84,             // arm swing (rad) at full speed (round 6: 2x)
  /** round 5 ARMS: hang `hang` rad in toward the body (= ~10 deg from the wedge's side), elbow bend `bend` [back, front] (rad, 15-25 deg),
   *  the hand moves out a little on the back swing (`out`, m / S) and lifts a little at the front (`handLift`) so the swing reads from the
   *  front. Round 6: no crossing in (`across` 0): the whole arm stays outside the torso silhouette (clearArm) */
  hang: 0.2, bend: [0.26, 0.44] as [number, number], across: 0, out: 0.02, handLift: 0.03,
  /** screen limits (skeleton units from the body centre line, card x): the elbow / hand of a swinging arm stay at least this far out */
  elbowMin: 0.12, handMin: 0.075,
  /** round 5 BODY RHYTHM (front / 3/4 views; x sqrt(1 - q^2)): shoulders tilt (rad) toward the stance side, hips tilt the other way,
   *  the body sways over the stance foot (skeleton units, 0.028 = 2 % of the 1.4 m Noodle), the torso twists toward the swinging leg */
  shTilt: 0.07, hipTilt: 0.07, sway: 0.028, twist: 0.1,
  settle: 10,            // stop: frames for the trailing foot to step in and the arms to swing back
  stanceIn: 12,          // then contrapposto eases in over this many frames
  handLag: 2.5, headLag: 2, shoulderLag: 1,
  lean: 0.06,
};
type Arm3 = [number, number, number];
/** round 5: a Noodle arm that HANGS (upper arm near the rest angle, elbow almost straight) is laid in toward the body by STRIDE.hang, so
 *  it runs ~10 deg off the wedge's side instead of ~25; raised / bent / posed arms are left alone (smooth weight, no pops). NoodleHero
 *  applies it to every pose (unless the stride already did: Pose.hang); the stride's own arms are built around the same hang. */
export function noodleHang(a: Arm3): Arm3 {
  const w = (1 - sm((Math.abs(a[1]) - 0.3) / 0.4)) * (1 - sm((Math.abs(a[0] - 0.09) - 0.14) / 0.3));
  return w <= 0 ? a : [a[0] - STRIDE.hang * w, a[1], a[2]];
}
// ---------------- round 6: arms outside the torso silhouette ----------------
let OUTLINE: ((y: number) => number) | null = null;
/** NoodleCharacter registers its drawn torso half-width (torso-local height -> metres from the centre line) */
export function setStrideOutline(fn: (y: number) => number) { OUTLINE = fn; }
/** push a swinging arm [upper, elbow, wrist] (rad, + = out) just far enough out that upper arm, forearm and mitt stay outside the torso
 *  silhouette; (ox, oy) = the shoulder (distance from the centre line, height), ua / fa = the drawn bone lengths, ws = the torso's width factor (twist). Continuous (no pops). */
export function clearArm(a: Arm3, ox: number, oy: number, ua: number, fa: number, ws = 1): Arm3 {
  const O = OUTLINE; if (!O) return a;
  const W = (y: number) => ws * O(y);
  /** smallest bone angle >= t for which the point L down the bone from (x0, y0), radius r, is outside */
  const out = (t: number, x0: number, y0: number, L: number, r: number) => {
    for (let i = 0; i < 4; i++) { const w = W(y0 - L * Math.cos(t)); if (w <= 0 || x0 + L * Math.sin(t) - r >= w) break; t = Math.max(t, Math.asin(cl((w + r - x0) / L, -1, 1))); }
    return t;
  };
  let u = a[0]; for (const k of [0.3, 0.45, 0.7, 1]) u = out(u, ox, oy, ua * k, 0.018);
  const ex = ox + ua * Math.sin(u), ey = oy - ua * Math.cos(u);
  let f = u + a[1]; for (const k of [0.35, 0.7, 1]) f = out(f, ex, ey, fa * k, 0.012);
  f = out(f, ex, ey, fa + 0.027, 0.033);   // the mitt
  return [u, f - u, a[2]];
}
const EPS = 2e-4;    // m / frame: slower = standing still
const STILL = 3;     // still frames that end a walk (a shorter pause keeps the walk going, feet frozen)
const SPREAD = 0.023;   // feet a little wider than the hips (= the idle legs' 0.035 rad splay)

// ---------------- the walker's path (registered by core/staging: stage people + shots) ----------------
type Src = {people: (f: number) => {who: string; p: V3}[] | null; shot: (f: number) => {name: string; lf: number; len: number}};
let SRC: Src | null = null;
/** core/staging calls this once (stage people per frame + the shot clock); without it the stride falls back to the classic walk */
export function setStrideSource(s: Src) { SRC = s; TRACKS.clear(); }

type Track = {who: string; start: number; len: number; L0: number; n: number; busy: boolean;
  P: V3[]; D: number[]; U: number[]; A: [number, number][]; seg: number[]; run: number[]; mv: boolean[];
  segStart: number[]; segD0: number[]; dat: Map<string, number>};
const TRACKS = new Map<string, Track>();
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const backOut = (t: number) => { t = cl(t); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

function trackOf(who: string, f: number, L0: number): Track | null {
  if (!SRC) return null;
  const sh = SRC.shot(f), start = Math.round(f - sh.lf), key = `${who}|${sh.name}|${start}`;
  let T = TRACKS.get(key);
  if (!T || Math.abs(T.L0 - L0) > 1e-9) {
    T = {who, start, len: Math.max(1, Math.round(sh.len)), L0, n: 0, busy: false, P: [], D: [], U: [], A: [], seg: [], run: [], mv: [], segStart: [], segD0: [], dat: new Map()};
    TRACKS.set(key, T);
  }
  return T;
}
const stepLen = (v: number, L0: number) => cl(v * STRIDE.frames, STRIDE.minStep * L0, STRIDE.maxStep * L0);
/** compute the track through local index `upto` (one stage call per new frame) */
function ensure(T: Track, upto: number) {
  upto = Math.min(upto, T.len - 1);
  if (T.n > upto || !SRC || T.busy) return;
  T.busy = true;
  try {
    for (let i = T.n; i <= upto; i++) {
      const q = SRC.people(T.start + i)?.find((p) => p.who === T.who);
      const P: V3 = q ? [q.p[0], q.p[1], q.p[2]] : i > 0 ? T.P[i - 1] : [0, 0, 0];
      const dx = i > 0 ? P[0] - T.P[i - 1][0] : 0, dz = i > 0 ? P[2] - T.P[i - 1][2] : 0;
      let v = Math.hypot(dx, dz); if (v > 1) v = 0;   // a teleport is not a step
      const mv = v > EPS, run = mv ? 0 : i > 0 ? T.run[i - 1] + 1 : 99, prevSeg = i > 0 ? T.seg[i - 1] : -1;
      T.P[i] = P; T.mv[i] = mv; T.run[i] = run; T.D[i] = (i > 0 ? T.D[i - 1] : 0) + v;
      T.A[i] = mv ? [dx / v, dz / v] : i > 0 ? T.A[i - 1] : [0, 1];
      if (mv) {
        if (prevSeg < 0 || (i > 0 && T.run[i - 1] >= STILL)) {   // a new walk starts: phase 0.5 = passing (standing foot planted)
          const g = T.segStart.length; T.segStart.push(i); T.segD0.push(i > 0 ? T.D[i - 1] : 0); T.seg[i] = g; T.U[i] = 0.5 + v / stepLen(v, T.L0);
          // the first frames of a walk: backfill A so a lagged look-up before the start points the right way
          for (let j = i - 1; j >= 0 && !T.mv[j] && T.seg[j] === prevSeg; j--) T.A[j] = T.A[i];
        } else { T.seg[i] = prevSeg; T.U[i] = T.U[i - 1] + v / stepLen(v, T.L0); }
      } else { T.seg[i] = prevSeg; T.U[i] = i > 0 ? T.U[i - 1] : 0.5; }
      T.n = i + 1;
    }
  } finally { T.busy = false; }
}
const at = (arr: number[], x: number) => { const i0 = Math.floor(x), k = x - i0, a = arr[Math.max(0, i0)], b = arr[Math.max(0, Math.min(arr.length - 1, i0 + 1))]; return a + (b - a) * k; };
/** travel distance at phase u of walk segment g (clamped to the walk's end: the last planted foot lands under the final hip position) */
function DatU(T: Track, g: number, u: number): number {
  if (u <= 0.5) return T.segD0[g];
  const key = `${g}:${u.toFixed(4)}`, hit = T.dat.get(key); if (hit !== undefined) return hit;
  let i = T.segStart[g], out = NaN;
  for (;;) {
    ensure(T, i);
    if (i >= T.n) { out = T.D[T.n - 1]; break; }
    if (T.seg[i] !== g) { out = T.D[i - 1]; break; }
    if (!T.mv[i] && T.run[i] >= STILL) { out = T.D[i]; break; }
    if (T.U[i] >= u) { const u0 = i > T.segStart[g] ? T.U[i - 1] : 0.5, d0 = i > T.segStart[g] ? T.D[i - 1] : T.segD0[g];
      out = d0 + (T.D[i] - d0) * (u - u0) / Math.max(1e-9, T.U[i] - u0); break; }
    i++;
  }
  T.dat.set(key, out); return out;
}
/** frame state: 'stand' (no walk yet / settled: stance = contrapposto weight), 'step' (walking; frozen in a short pause), 'settle' (stop) */
type Mode = {mode: 'stand'; stance: number} | {mode: 'step'; i: number; g: number} | {mode: 'settle'; i: number; g: number; e: number; k: number};
function modeAt(T: Track, x: number): Mode {
  const i = Math.max(0, Math.min(T.len - 1, Math.floor(x)));
  ensure(T, i + 1);
  if (i >= T.n) return {mode: 'stand', stance: 1};
  const g = T.seg[i];
  if (g < 0) return {mode: 'stand', stance: 1};
  if (T.mv[i]) return {mode: 'step', i, g};
  const e = i - T.run[i];   // last moving frame
  ensure(T, e + STILL);
  for (let j = e + 1; j <= Math.min(T.n - 1, e + STILL); j++) if (T.mv[j]) return {mode: 'step', i, g};   // a short pause inside the walk
  const k = x - e;
  if (k <= STRIDE.settle) return {mode: 'settle', i, g, e, k};
  return {mode: 'stand', stance: sm((k - STRIDE.settle) / STRIDE.stanceIn)};
}
const Lzero = (S: number, stride?: number) => STRIDE.step * S * (stride ?? 1);
/** the stride walker's latest stop at or before f: absolute frame of the last moving frame + the walking speed just before it (m / frame,
 *  mean over the 8 frames before the decel); null = still walking / never walked. The scarf throws its tail forward here (overshoot) */
export function strideStopAt(who: string, f: number, S: number, stride?: number): {at: number; v: number} | null {
  const T = trackOf(who, f, Lzero(S, stride)); if (!T || T.busy) return null;
  const m = modeAt(T, f - T.start); if (m.mode === 'step') return null;
  const i = Math.max(0, Math.min(T.n - 1, Math.floor(f - T.start)));
  if (i >= T.n || T.seg[i] < 0 || T.mv[i]) return null;
  const e = i - T.run[i]; if (e < 0) return null;
  const j1 = Math.max(0, e - 6), j0 = Math.max(0, j1 - 8), v = (T.D[j1] - T.D[j0]) / Math.max(1, j1 - j0);
  return {at: T.start + e, v};
}
/** contrapposto weight for a stride walker (0 while stepping / settling, eases in after the stop); null = no stride track */
export function strideStance(who: string, f: number, S: number, stride?: number): number | null {
  const T = trackOf(who, f, Lzero(S, stride)); if (!T || T.busy) return null;
  const m = modeAt(T, f - T.start); return m.mode === 'stand' ? m.stance : 0;
}

// ---------------- one foot: travel coordinate s (m), ankle height y (m), roll th (rad, + = toe up), lift above the floor h ----------------
/** cs = the ground contact point along the travel line while planted (heel / flat sole under the ankle / toe), undefined in the air */
type FootS = {s: number; y: number; th: number; h: number; cs?: number; lat?: number};
/** ankle from a ground pivot: th > 0 = on the heel (toe up), th < 0 = on the toe (heel up), 0 = flat (ankle over sp) */
function pivot(sp: number, th: number, S: number, FH: number): FootS {
  const fh = FH * S;
  if (Math.abs(th) < 1e-6) return {s: sp, y: fh, th: 0, h: 0, cs: sp};
  const px = th > 0 ? STRIDE.heelX * S : STRIDE.toeX * S, vx = -px, vy = fh, c = Math.cos(th), s = Math.sin(th);
  return {s: sp + px + vx * c - vy * s, y: vx * s + vy * c, th, h: 0, cs: sp + px};
}
/** test hook (headless checks only): when set, applyStride pushes each foot's state here */
export const STRIDE_DEBUG: {on: boolean; out: {k: number; mode: string; U: number; D: number; foot: FootS; target: [number, number]; legs: Leg; gy: number; a: [number, number]; hx: number; lat: number; q: number; sig: number}[]} = {on: false, out: []};
/** roll during stance, p = phase since this foot's contact (0 .. 1 + toe) */
const stanceRoll = (p: number) => p < 0.15 ? STRIDE.heelUp * (1 - sm(p / 0.15)) : p < 0.55 ? 0 : -STRIDE.toeOff * sm((p - 0.55) / (1 + STRIDE.toe - 0.55));
/** qs = how sideways a step travels on screen (|aX|, 0 = straight at / away from the lens); returns the foot with its lateral offset
 *  `lat` (metres, >= 0, out from the walk line on its own side) */
function footAt(T: Track, g: number, U: number, k: number, S: number, FH: number, L0: number, qs: number): FootS {
  const par = k === 0 ? 1 : 0;   // the left leg lands on odd contacts (its first swing starts the walk), the right on even ones
  let m = Math.floor(U); if (((m % 2) + 2) % 2 !== par) m -= 1;
  const D0 = T.segD0[g], virt = m < 1;   // m = 0 (right) / -1 (left): the feet the walk starts from, side by side under the hips
  const plant = (n: number) => (n < 1 ? D0 : DatU(T, g, n + 0.5));
  // round 5 LEG TRACKS: plant n's lateral offset. Two consecutive plants (one per foot) are `step` apart along the walk, which shows as
  // step x qs sideways on screen; their lateral offsets together must beat that by `gap`, so each takes half (per plant, fixed for its
  // whole stance: the planted foot never slides)
  const latOf = (n: number) => { const pn = plant(n), st = Math.max(Math.abs(pn - plant(n - 1)), Math.abs(plant(n + 1) - pn));
    return Math.max(STRIDE.track * S, 0.5 * (STRIDE.gap * S + STRIDE.persp * qs * st)); };
  if (!(m === -1) && U - m <= 1 + STRIDE.toe) return {...pivot(plant(m), stanceRoll(virt ? Math.max(0.5, U - m) : U - m), S, FH), lat: latOf(m)};
  // swing: from toe-off of contact m to the heel strike of contact m + 2
  const w = m === -1 ? (U - 0.5) / 0.5 : (U - (m + 1 + STRIDE.toe)) / (1 - STRIDE.toe);
  const a = m === -1 ? pivot(D0, 0, S, FH) : pivot(plant(m), -STRIDE.toeOff, S, FH), b = pivot(plant(m + 2), STRIDE.heelUp, S, FH);
  const amp = cl(Math.abs(b.s - a.s) / (2 * L0), 0.2, 1.15), e = sm(w);
  const y = lerp(a.y, b.y, w) + STRIDE.lift * S * amp * Math.pow(Math.sin(Math.PI * cl(w)), 0.85);
  const th = a.th * (1 - sm(w / 0.5)) + STRIDE.heelUp * sm((w - 0.4) / 0.6);
  // the swing foot bows out a little while it passes the planted one (a real foot swings around the stance ankle)
  const lat = lerp(latOf(m), latOf(m + 2), e) + STRIDE.bow * S * amp * Math.sin(Math.PI * cl(w));
  return {s: lerp(a.s, b.s, e), y, th, h: Math.max(0, y - FH * S * 1.02), lat};
}
/** hip height offset (m, <= 0) of the bob at phase U: contact -half, down -full (lowest), passing 0 (highest), up -0.18 */
function bobAt(U: number): number {
  const u = U - Math.floor(U), K: [number, number][] = [[0, -0.5], [0.15, -1], [0.5, 0], [0.78, -0.18], [1, -0.5]];
  for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return lerp(K[i - 1][1], K[i][1], sm((u - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return -0.5;
}
function ik2(tx: number, ty: number, L1: number, L2: number, bend: 1 | -1): [number, number] {
  const d = cl(Math.hypot(tx, ty), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3), base = Math.atan2(tx, -ty);
  const A = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), B = Math.acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [base + bend * A, -bend * (Math.PI - B)];
}

export type StrideArgs = {who: string; pos: V3; f: number; view: View; dir: number; cam?: THREE.Vector3 | {x: number; y: number; z: number}; SK: SkLike; S: number; stride?: number};
/**
 * Lay the stride walk over an idle pose `p` (in place). Returns false when there is nothing to do (standing / no path source): the caller
 * keeps the idle pose (and falls back to its own walk when there is no source at all, see `hasStrideSource`).
 */
export function applyStride(p: StridePose, a: StrideArgs): boolean {
  const L0 = Lzero(a.S, a.stride), T = trackOf(a.who, a.f, L0); if (!T || T.busy) return false;
  const x = a.f - T.start, M = modeAt(T, x); if (M.mode === 'stand') return false;
  const {SK, S, view, dir} = a, side = view === 'side';
  // ---- camera-facing card frame: local X = screen right, Z = toward the camera (what the rig's group rotation yaw does)
  const cam = a.cam ?? {x: a.pos[0], y: a.pos[1] + 1.2, z: a.pos[2] + 6};
  const cx = cam.x - a.pos[0], cz = cam.z - a.pos[2], Zc = Math.max(0.5, Math.hypot(cx, cz)), Yc = cam.y - a.pos[1], yaw = Math.atan2(cx, cz);
  const Xa: [number, number] = [Math.cos(yaw), -Math.sin(yaw)], Za: [number, number] = [Math.sin(yaw), Math.cos(yaw)];
  /** world point (local X, height Y, depth Z, metres) -> skeleton units on the card plane, seen from the camera */
  const proj = (X: number, Y: number, Z: number): [number, number] => { const t = Zc / Math.max(0.35 * Zc, Zc - Z); return [t * X * dir / S, (Yc + t * (Y - Yc)) / S]; };
  // ---- phase, speed, travel direction (the walk is frozen at its last moving frame while settling)
  const xs = M.mode === 'settle' ? M.e : x, g = M.g;
  const U = at(T.U, xs), D = at(T.D, x), Av = T.A[Math.max(0, Math.min(T.n - 1, Math.round(xs)))];
  const aX = Av[0] * Xa[0] + Av[1] * Xa[1], aZ = Av[0] * Za[0] + Av[1] * Za[1];
  const q = side ? 1 : Math.min(1, Math.abs(aX)), sig = side ? 1 : (aX * dir >= 0 ? 1 : -1);   // side-ness of the walk on screen, forward sign
  const iv = Math.round(xs), i6 = Math.max(0, iv - 6), vS = (T.D[Math.max(0, Math.min(T.n - 1, iv))] - T.D[i6]) / Math.max(1, iv - i6);
  const amp = cl(vS * STRIDE.frames / L0, 0, 1.2);   // 0 at a standstill .. 1 at walking speed
  // ---- hips: explicit height (gy) with the bob
  const Hst = ((SK.T + SK.S) * Math.cos(0.035) + SK.FH) * S;
  let H = Hst + STRIDE.bob * S * amp * bobAt(U);
  // ---- feet (world travel coordinate + own lateral track) -> card, then 2-bone IK
  const feet = [0, 1].map((k) => footAt(T, g, U, k, S, SK.FH, L0, side ? 0 : q));
  const standLat = (SK.HX + (SK.T + SK.S) * Math.sin(0.035)) * S;   // where the idle legs put the feet (the stand pose takes over after the settle)
  let w = 0;
  if (M.mode === 'settle') {   // stop: the foot that is not under the hips steps in beside the other, flat; the farther / airborne one first
    w = M.k / STRIDE.settle;
    const far = feet.map((q2) => Math.abs(q2.s - D) + (q2.h > 0.002 ? 1 : 0) + Math.abs(q2.th) * 0.05);
    const first = far[0] >= far[1] ? 0 : 1;
    for (const k of [0, 1]) {
      const q2 = feet[k], need = Math.abs(q2.s - D) > 0.015 * S || q2.h > 0.002 || Math.abs(q2.th) > 0.02;
      if (!need) { feet[k] = {...q2, lat: lerp(q2.lat ?? standLat, standLat, sm(w))}; continue; }   // the planted foot only eases onto the stance width
      const wk = k === first ? sm(M.k / (0.65 * STRIDE.settle)) : sm((M.k - 0.35 * STRIDE.settle) / (0.65 * STRIDE.settle));
      const y = lerp(q2.y, SK.FH * S, wk) + (q2.h > 0.002 ? 0.3 : 1) * 0.5 * STRIDE.lift * S * Math.sin(Math.PI * wk) * cl(Math.abs(q2.s - D) / (0.3 * L0));
      feet[k] = {s: lerp(q2.s, D, wk), y, th: lerp(q2.th, 0, wk), h: Math.max(0, y - SK.FH * S * 1.02), cs: wk >= 1 ? D : undefined, lat: lerp(q2.lat ?? standLat, standLat, wk)};
    }
    H = lerp(H, Hst, sm(w)) - 0.016 * S * Math.sin(Math.PI * cl(w)) * cl(amp + 0.4);
  }
  const gy = H / S, T1 = SK.T, S1 = SK.S;
  // ---- body rhythm (round 5; front / 3/4 views, eased out over the settle): weight over the stance foot
  const ws = Math.sin(Math.PI * (U - 1)) * amp;   // + = weight on the left foot (card -x)
  const fade = M.mode === 'settle' ? 1 - sm(w) : 1, fr = side ? 0 : Math.sqrt(Math.max(0, 1 - q * q)) * fade;
  const sway = -STRIDE.sway * fr * ws;                 // hips + torso over the stance foot (skeleton units)
  const shT = STRIDE.shTilt * fr * ws;                 // + = the stance-side (left) shoulder lower
  const hipT = STRIDE.hipTilt * fr * ws;               // the stance-side hip higher (opposite to the shoulders)
  const tw = STRIDE.twist * fr * ws;                   // torso twist toward the swinging (right, +x) leg
  const leanW = (side ? STRIDE.lean * amp : STRIDE.lean * q * sig * amp) * (M.mode === 'settle' ? 1 - sm(w) : 1);
  const legs: Leg[] = [], fg: [number, number, number][] = [];
  const tgt = [0, 1].map((k) => {
    const fq = feet[k], off = fq.s - D, sg = k === 0 ? -1 : 1;
    const latM = side ? 0 : sg * (fq.lat ?? standLat), latZ = side ? sg * 0.05 * S : 0;
    const X = off * aX + latM * dir, Z = off * aZ + latZ;
    return {off, latM, latZ, a: proj(X, fq.y, Z)};
  });
  // thigh roots under the waist, carried by the sway; hip tilt = the roots' heights (round 4's root slide is off: see STRIDE.rootSlide)
  const gap = tgt[1].a[0] - tgt[0].a[0], G0 = 0.8 * 2 * (SK.HX + SPREAD), rk = side || !STRIDE.rootSlide ? 1 : cl(gap / G0, 0, 1);
  const hipx = side ? [-0.012, 0.012] : [-SK.HX * rk + sway, SK.HX * rk + sway];
  const hk: [number, number] = side ? [0, 0] : [SK.HX * Math.sin(hipT), -SK.HX * Math.sin(hipT)];
  if (!side) { p.hx = [hipx[0], hipx[1]]; p.hk = hk; }
  for (const k of [0, 1]) {
    const s = side ? 1 : k === 0 ? -1 : 1, fq = feet[k], {off, latM, latZ} = tgt[k], [ax, ay] = tgt[k].a;
    const tx = s * (ax - hipx[k]), ty = ay - (gy + hk[k]), d = Math.hypot(tx, ty), dl = T1 + S1 - d;
    // knee bend in a front / 3/4 view: in 3D the knee bends toward the travel direction, of which only the screen share q shows as a
    // sideways bend on the card; the rest points at the camera = a shorter-looking thigh (the shin length is fixed). Knee offset from the
    // hip-ankle line = q^2 x the full bend; the thigh length that gives exactly that offset becomes `lift` (q = 1: lift 0, plain 2D IK).
    let lift: number;
    if (dl <= 0 || q >= 0.999) lift = dl > 0 ? 0 : dl / T1;
    else {
      // q^kneeQ (default 2, not the true q): a cartoon cheat so the toe-off knee does not swing its shin across the front leg on screen
      const aa = (T1 * T1 - S1 * S1 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, T1 * T1 - aa * aa)), hp = Math.pow(q, STRIDE.kneeQ) * h * (STRIDE.rootSlide ? rk : 1);
      const back = Math.sqrt(Math.max(0, S1 * S1 - hp * hp));
      lift = 1 - Math.hypot(d - back, hp) / T1;
    }
    lift = cl(lift, -0.12, 0.6);
    const [l0, l1] = ik2(tx, ty, T1 * (1 - lift), S1, s * sig >= 0 ? 1 : -1);
    legs.push([l0, l1, s * fq.th * sig * (side ? 1 : q), lift]);
    if (STRIDE_DEBUG.on) STRIDE_DEBUG.out.push({k, mode: M.mode, U, D, foot: fq, target: [ax, ay], legs: legs[k], gy: gy + hk[k], a: Av, hx: hipx[k], lat: latM, q, sig});
    const c = off + 0.03 * S;   // shoe centre a little ahead of the ankle
    fg.push([(c * aX + latM * dir) * dir / S, (c * aZ + latZ) / S, fq.h / S]);
  }
  // ---- arms (round 5): hang close to the body (STRIDE.hang in toward the wedge), swing forward / back in the travel plane opposite the
  // legs with the elbow bent 15-25 deg (more at the front), the hand crossing in toward the body on the forward swing and out a little on
  // the back swing, a small lift at the front; hands trail 2.5 frames; projected like the feet
  const Uat = (fr2: number) => (M.mode === 'settle' ? U : at(T.U, Math.max(0, fr2)));
  const Us = Uat(xs - STRIDE.shoulderLag), Uh = Uat(xs - STRIDE.handLag), A = STRIDE.arm * amp, ka = cl(amp * 1.4);
  const tr = -(p.lean + leanW) + (p.tilt + shT);   // the torso rotation the arms hang from (they are children of the torso)
  const tws = 1 - 0.3 * Math.abs(tw);   // the twist narrows the shoulders a little (NoodleCharacter narrows the wedge the same way)
  const shx = side ? [-0.025, 0.02] : [-SK.SX * tws + 0.16 * tw, SK.SX * tws + 0.16 * tw], shY = gy + SK.SY * p.tsy + p.sh;
  const hIn = side ? 0 : STRIDE.hang, ch0 = Math.cos(hIn), sh0 = Math.sin(hIn);
  const arms: {a: Arm; st: number}[] = [0, 1].map((k) => {
    const s = side ? 1 : k === 0 ? -1 : 1, ph = k === 0 ? 0 : 1;   // left arm forward when the right leg is (even contacts)
    const cs = Math.cos(Math.PI * (Us - ph)), ch = Math.cos(Math.PI * (Uh - ph));
    const tu = A * cs;
    const bendW = cl(A * (ch - cs) + (STRIDE.bend[0] + STRIDE.bend[1]) / 2 + (STRIDE.bend[1] - STRIDE.bend[0]) / 2 * ch, STRIDE.bend[0], STRIDE.bend[1]);
    const tf = tu + lerp(0.08, bendW, ka);   // forearm angle in the travel plane (elbow bend 15-25 deg while walking, the rest bend standing)
    const Xs = shx[k] * dir * S, Ys = shY * S, ua = SK.UA * S, fa = SK.FA * S, li = side ? 0 : -Math.sign(Xs);   // li = in toward the body (card x)
    // + = in across the body (forward swing), - = out (back swing); only in near-front views: at 3/4 the forward swing already projects
    // in across the body for one of the arms
    const xb = (ch > 0 ? STRIDE.across * ch : STRIDE.out * ch) * S * ka * (1 - q);
    const E: V3 = [Xs + ua * (Math.sin(tu) * aX + Math.cos(tu) * sh0 * li), Ys - ua * Math.cos(tu) * ch0, ua * Math.sin(tu) * aZ];
    const Hd: V3 = [E[0] + fa * (Math.sin(tf) * aX + Math.cos(tf) * sh0 * li) + li * xb, E[1] - fa * Math.cos(tf) * ch0 + STRIDE.handLift * S * ka * Math.max(0, ch) ** 2,
      E[2] + fa * Math.sin(tf) * aZ];
    const s2 = proj(Xs, Ys, 0), e2 = proj(E[0], E[1], E[2]), h2 = proj(Hd[0], Hd[1], Hd[2]);
    // never across the whole torso on screen: the elbow stays outside the wedge's side, the hand outside the middle of the waist
    if (!side) { e2[0] = s * Math.max(s * e2[0], STRIDE.elbowMin); h2[0] = s * Math.max(s * h2[0], STRIDE.handMin); }
    const u = [e2[0] - s2[0], e2[1] - s2[1]], fv = [h2[0] - e2[0], h2[1] - e2[1]];
    const p1 = Math.atan2(u[0], -u[1]), p2 = Math.atan2(fv[0], -fv[1]);
    const st = cl((Math.hypot(u[0], u[1]) / SK.UA + Math.hypot(fv[0], fv[1]) / SK.FA) / 2, 0.72, 1.08);
    return {a: [s * (p1 - tr), s * (p2 - p1), s * 0.12 * Math.sin(Math.PI * (Uh - ph - 0.15)) * amp] as Arm, st};
  });
  // ---- torso / head: forward lean, rhythm (sway, shoulder tilt, twist), head bob lagging the hips
  const hb = (STRIDE.bob * amp * (bobAt(Uat(xs - STRIDE.headLag)) - bobAt(U))) * 0.9;
  p.lean += leanW; p.x += sway; p.tilt += shT; p.hd += -0.6 * shT + 0.018 * fr * ws; p.tw = tw; p.hang = 1;   // the head stays nearly level over the tilting shoulders
  if (M.mode === 'step') {
    p.lL = legs[0]; p.lR = legs[1]; p.aL = arms[0].a; p.aR = arms[1].a; p.stL = arms[0].st; p.stR = arms[1].st; p.hy += hb;
  } else {   // settle: arms swing back to their (hung) rest with a little overshoot; the rhythm eases out (fade)
    const bo = backOut(w), e = sm(w), rL = noodleHang(p.aL), rR = noodleHang(p.aR);
    const mixA = (wa: Arm, rest: Arm): Arm => [lerp(wa[0], rest[0], bo), lerp(wa[1], rest[1], bo), lerp(wa[2], rest[2], bo)];
    p.lL = legs[0]; p.lR = legs[1]; p.aL = mixA(arms[0].a, rL); p.aR = mixA(arms[1].a, rR); p.stL = lerp(arms[0].st, p.stL, e); p.stR = lerp(arms[1].st, p.stR, e);
    p.hy += hb * (1 - e);
  }
  if (!side) {   // round 6: whole arm outside the silhouette (the shoulders slide and narrow with the twisting wedge, so torso-local x = SX * tws)
    p.aL = clearArm(p.aL, SK.SX * tws, SK.SY * p.tsy + p.sh, SK.UA * p.stL, SK.FA * p.stL, tws);
    p.aR = clearArm(p.aR, SK.SX * tws, SK.SY * p.tsy + p.sh, SK.UA * p.stR, SK.FA * p.stR, tws);
  }
  p.gy = gy; p.fg = fg;
  return true;
}
/** true when core/staging registered the path source (else the rig keeps its classic walk for 'stride') */
export const hasStrideSource = () => SRC !== null;
/** drop the caches (tests / studio hot edits) */
export const resetStride = () => TRACKS.clear();
