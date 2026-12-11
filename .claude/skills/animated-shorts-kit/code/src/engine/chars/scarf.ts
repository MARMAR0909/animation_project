// ENGINE chars/scarf: deterministic cloth SCARF (opt-in prop; first wearer: the Noodle 2.0 hero). Unset PersonP.scarf = nothing changes.
//
//   stage.ts:   hero({..., scarf: {wind: {dir: [1, -0.4], strength: 0.3, gust: 0.4}}})      (indoors: no wind = it just drapes)
//   drawn by:   render/Video.tsx and render/cinematic/CineVideo.tsx (<Scarves>, chars/Scarf.tsx), for both the card and the 3D bodies.
//
// MODEL: a flat wrapped band under the chin with a small fold (both pinned to the neck / chin of the rig every frame) and a TAIL CHAIN of
// 12 points (point 0 = under the fold) integrated with Verlet at a fixed 1/60 s step (2 steps per 30 fps frame) with fixed-length distance
// constraints, a weak anti-fold constraint (i, i + 2), and collision against a sphere (head), two capsules (torso, legs), a FACE SLAB
// (the tail never crosses the face) and the floor. Tail length = 0.30 x body height (indoors it ends around the waist).
// FORCES: gravity; air drag toward the wind velocity, weighted toward the tip (root ~0.1, tip 1). Wind = LULLS + seeded GUSTS 1.5-3 s apart,
// each gust with its own lift and heading, so the tip rises, drops and wanders. Moving through still air drags it back, so it trails
// behind on a walk; the root follows the neck, so turns swing it out, stops overshoot and settle, hop-walk steps bounce it.
// WAVE (shape, on top of the sim, only with wind > 0): drag alone pulls a chain into a straight line, so a travelling wave (root -> tip,
// amplitude growing toward the tip) + a small fast tip flutter bend the drawn points in the camera's screen plane, then segment lengths
// and collisions are restored. A slow travelling TWIST rolls the ribbon so its darker underside comes into view.
// ACTING: big beats poses (recoil = shock / doubleTake, handsUp, ...) whip the tail back + up (SCARF_KICK); slumped / defeated
// lowers the wind response and adds weight, so it droops (SCARF_DROOP).
// DETERMINISM: no clocks, no Math.random, no useFrame. Frame f = the simulation from the first frame the wearer appears up to f, with
// seeded noise (pure functions of time + seed); each step only reads stage(j) / the camera at frame j. Results are cached per wearer
// and frame (72 numbers a frame), so a frame costs one more step pair; a fresh render tab re-simulates once from the start and lands
// on the same numbers (same frame = same shape in every tab and every render).
// CUTS: on a shot change (or a jump > 0.4 m) the chain is carried over in the body's own frame (shape + motion relative to the
// body survive the cut); only the first appearance starts from a rest drape with a 2 s pre-roll.
import * as THREE from 'three';
import {shotAt, TOTAL, type V3} from '../core/clock';
import {stage, velocities} from '../core/staging';
import {charPts, viewOf} from '../camera/camera';
import {computePose, type PersonP} from '../chars/rig';   // '../chars/' (not './'): REMOTION_LOOK=full swaps it for chars_full
import {LOOKS, SK} from '../chars/charparts';
import type {BeatTrack} from './acting';
import {strideStopAt} from './stride';   // round 4: forward throw at a stride walker's stop
import {withSkel} from '../characters/NoodleCharacter';   // NOODLE 2.0: neck / body sizes from the wearer's own skeleton

export type ScarfWind = {
  /** horizontal direction the wind blows TOWARD: [x, z] or [x, y, z] (world). Default [1, 0] */
  dir?: [number, number] | V3;
  /** 0 = still air (indoors, default) .. 1 = strong (~7 m/s) */
  strength?: number;
  /** 0 .. 1: seeded gusts on top of the base wind */
  gust?: number;
};
export type ScarfSpec = {
  /** second scarf on the same character (cache key) */
  id?: string;
  /** front face colour (Noxbit scarf cyan) / back face (seen when the ribbon twists) / outline */
  color?: string; back?: string; ink?: string;
  /** tail length as a fraction of the body height (0.30) */
  length?: number;
  /** ribbon width at the knot in m before the Look scale (0.072); tapers to 2/3 of it at the tip */
  width?: number;
  /** knot on the character's left (1, = screen right in front view) or right (-1) */
  side?: 1 | -1;
  /** knot position around the neck, rad from the side: < 0 toward the front (-0.7, visible on card bodies), > 0 toward the back */
  knotAngle?: number;
  /** share of its own colour that ignores the light (0.3), like the relit character cards; 0 = fully lit */
  selfLit?: number;
  /** wind at this frame (put it in the per-shot staging; unset = 0 = drapes) */
  wind?: ScarfWind;
  /** big-pose whip strength (1) */
  impulse?: number;
  /** noise seed (defaults from the wearer) */
  seed?: number;
  /** casts a shadow (true) */
  shadow?: boolean;
  /** second, shorter tail end hanging from the knot: true (default) = 0.4 x the main tail (ends mid-chest; 0.58 when over: false), a
   *  number = that fraction, false = none */
  second?: boolean | number;
  /** round 2 (default true): the MAIN tail is thrown over the shoulder on the knot side and hangs down the back (indoors) / streams from
   *  the shoulder (wind), so it is in the silhouette in every view; the short second end hangs down the front. false = round 1 (both
   *  ends hang from the front knot) */
  over?: boolean;
};
export const SCARF_DEFAULT = {color: '#22D3EE', back: '#0E8FA8', ink: '#1B2340', length: 0.30, width: 0.072, taper: 1 / 3, band: 0.068, side: 1 as 1 | -1, impulse: 1,
  /** round 4: wind strength when the staging gives none (indoors) */
  indoorWind: 0.15};
/** round 6 REST DRIFT (over-the-shoulder tail, standing OUTDOORS): an extra pull OUT past the knot-side shoulder, BACK and up (`a` = m/s^2
 *  at the tip), swelling slowly by `pulse`, so the tip floats clear of the arm instead of hanging along it. Fades out between standing and
 *  `v` m / frame (off at walking speed: the walking tail is untouched; it eases in as he slows). Indoors (no wind given) it stays off. */
export const SCARF_REST = {a: 30, out: 0.85, back: 0.45, up: 0.4, pulse: 0.18, v: 0.02};
/** beats poses that whip the tail when they snap in (strength) */
/** round 4: forward throw at a stride walker's stop (x KICK_A, at walking speed); 0 = off */
export let SCARF_STOP_THROW = 0.5;   // round 5: 0.4 -> 0.5 now that it is thrown UP / OUT past the shoulder (step: kf), never over the front
export const setScarfStopThrow = (m: number) => { SCARF_STOP_THROW = m; };
export const SCARF_KICK: Record<string, number> = {recoil: 1, handsUp: 1, armsWide: 0.6, clutchHead: 0.55, fistsUp: 0.45, coverMouth: 0.35, pointUp: 0.3};
/** beats poses that let it hang (wind response x (1 - 0.75 droop), gravity x (1 + 0.3 droop)) */
export const SCARF_DROOP: Record<string, number> = {slumped: 1, headInHands: 0.8, rubNeck: 0.3};

export const SCARF_N = 12;             // chain points, 0 = root at the knot
const DT = 1 / 60, SUB = 2;            // fixed step; steps per 30 fps frame
const G = 9.81 * 0.78;                 // cloth floats a little (cartoon timing)
const KD = 5.5;                        // air drag (1/s)
const WIND_MAX = 7;                    // m/s at strength 1
const ITER = 10;                       // constraint iterations per step
const DAMP = 0.998;                    // Verlet velocity damping per step
const KICK_A = 46;                     // big-pose whip acceleration (m/s^2, peak at the tip)
const TURN_K = 0.75;                   // front-view facing: rad of yaw per unit of pose.turn (the 3/4 face turn)
const PREROLL = 120;                   // steps of settling on the first appearance (2 s)

type Vec = [number, number, number];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: Vec, fb: Vec = [0, 1, 0]): Vec => { const l = len(a); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : fb; };
const mix = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const v3 = (v: THREE.Vector3): Vec => [v.x, v.y, v.z];
const TAU = Math.PI * 2;
/** seeded hash (same family as the rig's hash: pure, no Math.random) */
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** everything the sim needs from one frame of the wearer (world space) */
export type ScarfFrame = {
  shot: string; S: number; side: number; seed: number; seg: number; impulse: number;
  /** body frame: F = facing (horizontal-ish), U = neck axis, L = U x F (the character's left) */
  F: Vec; U: Vec; L: Vec;
  /** neck band centre, half-sizes (lateral / depth), height; knot point + its outward normal */
  c: Vec; rx: number; rz: number; bh: number; knot: Vec; o: Vec; ka: number;
  head: Vec; headR: number; hips: Vec; sh: Vec; torsoR: number; feet: Vec; legR: number;
  /** fw = a forward throw (a stride stop), else the big-pose whip back + up */
  wind: Vec; ws: number; gust: number; droop: number; kicks: {at: number; d: number; m: number; fw?: boolean}[];
  /** round 4: the indoor default draught (no `wind` given): shape wave / twist damped to a gentle drift */
  soft?: boolean;
  /** round 6: 0..1 = standing outdoors (SCARF_REST) */
  rest?: number;
  /** neck-loop scale (Noodle skeleton NK, else 1); 0 = main tail, 1 = the short second end */
  nk: number; tail: number;
  /** over-the-shoulder main tail: chain point 1 is pinned here (on top of the shoulder, a little behind); null = not pinned */
  p1: Vec | null;
};

function beatInfo(tr: BeatTrack | undefined, f: number) {
  const kicks: {at: number; d: number; m: number; fw?: boolean}[] = []; let droop = 0;
  if (!tr) return {kicks, droop};
  let last: {at: number; d: number; name: string} | null = null;
  for (const k of tr.keys.slice().sort((a, b) => a[0] - b[0])) {
    if (typeof k[1] !== 'string') continue;
    const at = tr.at + k[0], d = k[2]?.d ?? 8;
    if (SCARF_KICK[k[1]]) kicks.push({at, d, m: SCARF_KICK[k[1]]});
    if (at <= f) last = {at, d, name: k[1]};
  }
  if (last && SCARF_DROOP[last.name]) droop = SCARF_DROOP[last.name] * cl((f - last.at) / Math.max(1, last.d));
  return {kicks, droop};
}

/** the wearer at frame f seen from cam: neck band, knot, collision bodies, wind, acting hooks */
export function scarfFrame(c: PersonP, f: number, cam: THREE.Vector3, vel?: THREE.Vector3 | null, tail = 0): ScarfFrame {
  return withSkel(SK, c.model, c.who, () => scarfFrameBody(c, f, cam, vel, tail));
}
/** length of the second tail end as a fraction of the main one (0 = none) */
export const secondTail = (c: PersonP) => { const s = c.scarf?.second; return s === false ? 0 : typeof s === 'number' ? s : c.scarf?.over === false ? 0.58 : 0.4; };
export const isOver = (c: PersonP) => c.scarf?.over !== false;
function scarfFrameBody(c: PersonP, f: number, cam: THREE.Vector3, vel: THREE.Vector3 | null | undefined, tail: number): ScarfFrame {
  const sp = c.scarf ?? {}, Lk = LOOKS[c.who], S = Lk.scale ?? 1, hk = Lk.headK ?? 1;
  const q = charPts(c, f, cam, vel), {yaw, view, dir} = viewOf(c, cam, vel), pose = computePose(c, f, view, dir, cam);
  const yb = yaw + (c.bodyYaw ?? 0), toCam: Vec = [Math.sin(yb), 0, Math.cos(yb)], right: Vec = [Math.cos(yb), 0, -Math.sin(yb)];   // yb = the card's facing (toCam unless bodyYaw)
  let F: Vec;
  if (view === 'side') F = mul(right, dir);
  else if (view === 'back') F = mul(toCam, -1);
  else { const a = c.bodyYaw === undefined ? TURN_K * cl(pose.turn, -1, 1) : 0; F = add(mul(toCam, Math.cos(a)), mul(right, Math.sin(a))); }
  const sh = v3(q.shoulders), chin = v3(q.chin), head = v3(q.head), hips = v3(q.hips);
  const U = q.lying ? [0, 1, 0] as Vec : norm(sub(chin, sh));
  F = norm(sub(F, mul(U, dot(F, U))), toCam);
  const L = cross(U, F), side = sp.side ?? SCARF_DEFAULT.side;
  const nk = ((SK as any).NK as number | undefined) ?? 1;   // Noodle: smaller neck loop for the small egg head
  const nb = ((SK as any).NB as number | undefined) ?? 0.5, tR = ((SK as any).TR as number | undefined) ?? 0.12;   // Noodle: band on its short neck, wider torso
  const rx = 0.142 * S * nk, rz = 0.098 * S * nk, bh = SCARF_DEFAULT.band * S * nk, cN = add(mix(sh, chin, nb), mul(sub(chin, sh), 0.04));   // wrapped loop under the chin
  // knot a little IN FRONT of the side of the neck (phi < 0): a flat card body hides anything behind its plane
  const phi = sp.knotAngle ?? -0.7, cs = Math.cos(phi), sn = Math.sin(phi);
  const o = norm(add(mul(L, (side * cs) / rx), mul(F, -sn / rz)));
  let knot = add(add(cN, add(mul(L, side * rx * cs), mul(F, -rz * sn))), add(mul(o, 0.017 * S * nk), mul(U, -0.016 * S * nk)));   // the tail comes out from under the fold
  // second end: comes out of the same fold a little further toward the front and lower, so the two ends hang side by side
  if (tail === 1) { const tf = norm(sub(F, mul(o, dot(F, o))), F); knot = add(knot, add(mul(tf, 0.03 * S * nk), mul(U, -0.008 * S))); }
  const H = (SK.T + SK.S + SK.FH + SK.NECK + SK.HC + SK.RY * hk) * S;
  // round 4 INDOOR DEFAULT (no `wind` given): a soft 0.15 draught toward the knot side (and a little back), felt in the body frame, so the
  // main tail's tip peeks out past that shoulder in the front view and drifts gently (no gusts, damped wave / twist: `soft`).
  // `wind: {strength: 0}` = the old dead-still drape. Outdoors (a wind given): unchanged.
  const soft = sp.wind === undefined, w: ScarfWind = sp.wind ?? {strength: SCARF_DEFAULT.indoorWind, gust: 0};
  const wd = soft ? undefined : w.dir ?? [1, 0];
  const wv = wd ? norm(wd.length === 2 ? [wd[0], 0, wd[1]] : [wd[0], wd[1], wd[2]], [1, 0, 0]) : norm(add(mul(L, side), mul(F, -0.3)), [1, 0, 0]);
  const {kicks, droop} = beatInfo(c.beats, f);
  // round 4: a stride walker's STOP throws the tail forward (overshoot), then drag + gravity settle it. Air drag (KD) alone eats the
  // momentum in ~6 frames, so the follow-through gets its own short forward kick, sized by the walking speed (0.03 m/frame = 1)
  if (c.walkStyle === 'stride' && c.act === 'walk') {
    const st = strideStopAt(c.who, f, LOOKS[c.who]?.scale ?? 1, c.stride);
    if (st && st.v > 0.004) kicks.push({at: st.at - 2, d: 7, m: SCARF_STOP_THROW * cl(st.v / 0.03, 0, 1.4), fw: true});
  }
  // over the shoulder (main tail): point 1 sits on the knot-side shoulder CORNER (just outside it, a little behind the body plane), so the
  // tail drapes over the shoulder and down the back and stays in the silhouette from the front, the side and the back
  // round 3: p1 sits on TOP of the shoulder between the neck and the shoulder corner (0.6 x TR), behind the body plane, so from the front
  // only the short hop over the shoulder shows; the rest hangs down the BACK (pulled to the spine in still air, see step) and never
  // beside the upper arm (round 2 put p1 past the shoulder corner, 1.55 x TR, and the tail read as a cyan sleeve)
  const p1 = tail === 0 && isOver(c) ? add(sh, add(add(mul(L, side * tR * 0.6 * S), mul(F, -0.06 * S)), mul(U, 0.035 * S))) : null;
  const total = (sp.length ?? SCARF_DEFAULT.length) * H * (tail === 1 ? secondTail(c) : 1);
  const seg = p1 ? Math.max(0.3 * total, total - len(sub(p1, knot))) / (SCARF_N - 2) : total / (SCARF_N - 1);   // the shoulder hop counts in the length
  return {
    shot: shotAt(f).name, S, side, seed: (sp.seed ?? (c.seed ?? 1) * 1.37 + c.who.length * 0.71) + tail * 7.3, seg, impulse: sp.impulse ?? 1, nk, tail, p1,
    F, U, L, c: cN, rx, rz, bh, knot, o, ka: side === 1 ? -phi : Math.PI + phi,
    head, headR: Math.max(SK.RX, SK.RY) * hk * S * 1.04 + 0.02 * S, hips: add(hips, mul(U, -0.04 * S)), sh, torsoR: tR * S, feet: v3(q.feet).map((v, i) => (i === 1 ? 0.05 * S : v)) as Vec, legR: 0.085 * S,
    wind: wv, ws: cl(w.strength ?? 0, 0, 1.5), gust: cl(w.gust ?? 0, 0, 1), droop, kicks, soft,
    rest: soft || !((w.strength ?? 0) > 0) ? 0 : 1 - smooth((vel ? Math.hypot(vel.x, vel.z) : 0) / SCARF_REST.v),
  };
}

const smooth = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
/** seeded gust train: events 1.5-3 s apart, fast rise / slow fall (env), each with its own lift and heading (blended in over 0.6 s) */
export function gustAt(t: number, sd: number) {
  const gap = (k: number) => 1.5 + 1.5 * hash(k * 3.17 + sd * 5.3);
  let tk = -3 * hash(sd * 2.7), k = 0;
  while (tk + gap(k) <= t) { tk += gap(k); k++; }
  const env = (age: number) => (age < 0 ? 0 : age < 0.4 ? smooth(age / 0.4) : Math.exp(-(age - 0.4) / 0.5));
  const age = t - tk, power = (i: number) => 0.7 + 0.6 * hash(i * 7.9 + sd);
  const e = Math.min(1.3, env(age) * power(k) + (k > 0 ? env(age + gap(k - 1)) * power(k - 1) : 0));
  const w = smooth(age / 0.6), blend = (v: (i: number) => number) => v(k - 1) + (v(k) - v(k - 1)) * w;
  return {e, lift: blend((i) => -0.1 + 0.55 * hash(i * 11.3 + sd * 3.1)), yaw: blend((i) => 0.9 * (hash(i * 5.1 + sd * 1.9) - 0.5))};
}
/** wind velocity felt by chain point i at time t (s): lull + gusts (rise / wander) + a light flutter travelling down the tail */
export function windAt(fr: ScarfFrame, t: number, i: number): Vec {
  const s = fr.ws * (1 - 0.75 * fr.droop); if (s <= 0) return [0, 0, 0];
  const sd = fr.seed, u = i / (SCARF_N - 1), g = fr.gust, G1 = gustAt(t, sd);
  const lull = Math.max(0.25, 1 - 1.3 * g), peak = 1 + 1.8 * g;
  const sway = 0.12 * Math.sin(TAU * 0.47 * t + sd * 2.1);
  const speed = WIND_MAX * s * Math.max(0, lull + (peak - lull) * G1.e + sway);
  const yaw = g > 0 ? G1.yaw + 0.12 * Math.sin(TAU * 0.31 * t + 2 * sd) : 0.15 * Math.sin(TAU * 0.11 * t + sd), cw = Math.cos(yaw), sw = Math.sin(yaw);
  const lift = g > 0 ? -0.08 + (G1.lift + 0.08) * cl(G1.e) : 0;
  const d = norm([fr.wind[0] * cw + fr.wind[2] * sw, fr.wind[1] + lift, -fr.wind[0] * sw + fr.wind[2] * cw], [1, 0, 0]);
  const lat = norm(cross([0, 1, 0], d), [1, 0, 0]);
  const amp = speed * 0.3 * u * u, ph = TAU * 2.4 * t - u * 8 + sd;
  return add(mul(d, speed), add(mul(lat, amp * Math.sin(ph)), [0, amp * 0.5 * Math.sin(ph * 0.8 + 0.6), 0]));
}
/** how strongly the shape wave / slow twist run (0 indoors, ~1 from a light breeze up, less when slumped) */
const windiness = (fr: ScarfFrame) => smooth(fr.ws / 0.12) * (1 - 0.65 * fr.droop);
// ---------------- simulation ----------------
type State = Float64Array;   // [x0..x11 (xyz), p0..p11 (xyz)] = current + previous positions
const P = SCARF_N * 3;
const get = (s: State, i: number, prev = false): Vec => { const k = (prev ? P : 0) + i * 3; return [s[k], s[k + 1], s[k + 2]]; };
const put = (s: State, i: number, v: Vec, prev = false) => { const k = (prev ? P : 0) + i * 3; s[k] = v[0]; s[k + 1] = v[1]; s[k + 2] = v[2]; };
type Bodies = {knot: Vec; p1: Vec | null; head: Vec; headR: number; hips: Vec; sh: Vec; torsoR: number; feet: Vec; legR: number; F: Vec; U: Vec; L: Vec; side: number; S: number};
const bodiesAt = (a: ScarfFrame, b: ScarfFrame, k: number): Bodies => ({
  knot: mix(a.knot, b.knot, k), p1: b.p1 ? mix(a.p1 ?? b.p1, b.p1, k) : null, head: mix(a.head, b.head, k), headR: b.headR, hips: mix(a.hips, b.hips, k), sh: mix(a.sh, b.sh, k), torsoR: b.torsoR,
  feet: mix(a.feet, b.feet, k), legR: b.legR, F: norm(mix(a.F, b.F, k)), U: norm(mix(a.U, b.U, k)), L: norm(mix(a.L, b.L, k)), side: b.side, S: b.S});
function pushSphere(p: Vec, c: Vec, r: number): Vec { const d = sub(p, c), l = len(d); return l < r ? add(c, mul(norm(d, [0, 0, 1]), r)) : p; }
function pushCapsule(p: Vec, a: Vec, b: Vec, r: number): Vec {
  const ab = sub(b, a), t = cl(dot(sub(p, a), ab) / Math.max(1e-9, dot(ab, ab))), q = add(a, mul(ab, t));
  return pushSphere(p, q, r);
}
/** capsule with an elliptic cross-section: radius r sideways, r * flat toward the front / back (F). The bodies are flat cut-outs, so a round
 *  capsule shoved the tail far behind the card plane where the body hid it; a flat one keeps it close to the sides */
function pushFlatCapsule(p: Vec, a: Vec, b: Vec, r: number, F: Vec, flat: number): Vec {
  const ab = sub(b, a), t = cl(dot(sub(p, a), ab) / Math.max(1e-9, dot(ab, ab))), q = add(a, mul(ab, t)), d = sub(p, q);
  const df = dot(d, F), dl = sub(d, mul(F, df)), e = Math.hypot(len(dl) / r, Math.abs(df) / (r * flat));
  if (e >= 1) return p;
  if (e < 1e-6) return add(q, mul(F, r * flat));
  return add(q, add(mul(dl, 1 / e), mul(F, df / e)));
}
function collide(p: Vec, B: Bodies): Vec {
  p = pushSphere(p, B.head, B.headR);
  p = pushFlatCapsule(p, B.hips, B.sh, B.torsoR, B.F, 0.55);
  p = pushFlatCapsule(p, B.hips, B.feet, B.legR, B.F, 0.6);
  // face slab: nothing between the face and the camera side of the head (from the chin up), out to 1.12 head radii either side
  const d = sub(p, B.head), fu = dot(d, B.U), ff = dot(d, B.F), fl = dot(d, B.L), R = B.headR;
  if (fu > -R * 0.95 && fu < R * 1.05 && ff > -0.02 * B.S && ff < R * 1.8 && Math.abs(fl) < R * 1.12) {
    const down = fu + R * 0.95, out = R * 1.12 - Math.abs(fl);   // shortest way out: under the chin, or past the cheek
    p = down < out ? add(p, mul(B.U, -down)) : add(p, mul(B.L, (fl === 0 ? B.side : Math.sign(fl)) * R * 1.12 - fl));
  }
  if (p[1] < 0.012) p = [p[0], 0.012, p[2]];
  return p;
}
function step(s: State, a: ScarfFrame, b: ScarfFrame, k: number, tf: number) {
  const B = bodiesAt(a, b, k), t = tf / 30, seg = b.seg, dt2 = DT * DT;
  const kd = norm(add(add(mul(B.F, -0.6), mul(B.U, 0.8)), mul(B.L, B.side * 0.3)));
  // round 4: stop throw. Round 5: mostly UP and OUT past the knot-side shoulder (only a little forward), so the tail flies clear of the
  // body instead of folding over the front of the shoulder / arm
  const kf = norm(add(add(mul(B.F, 0.25), mul(B.U, 0.8)), mul(B.L, B.side * 0.6)));
  const r0 = B.p1 ? 1 : 0;   // last pinned point (over the shoulder: 0 = knot, 1 = shoulder)
  for (let i = 1 + r0; i < SCARF_N; i++) {
    const x = get(s, i), p = get(s, i, true), u = i / (SCARF_N - 1), v = mul(sub(x, p), 1 / DT);
    const dw = 0.12 + 0.88 * Math.pow(u, 1.15);
    let Vw = windAt(b, t, i);
    // round 3, over-the-shoulder tail in wind: bias the felt wind backward + a little up, so it streams back / sideways off the shoulder
    // instead of lying down along the upper arm
    if (B.p1) { const s = len(Vw); if (s > 0) Vw = add(Vw, add(mul(B.F, -0.55 * s), mul(B.U, 0.18 * s))); }
    let acc: Vec = [0, -G * (1 + 0.3 * b.droop), 0];
    acc = add(acc, mul(sub(Vw, v), KD * dw));
    if (B.p1 && b.rest) {
      const R = SCARF_REST, dr = norm(add(add(mul(B.L, B.side * R.out), mul(B.F, -R.back)), mul(B.U, R.up)));
      acc = add(acc, mul(dr, R.a * b.rest * (1 - 0.75 * b.droop) * (1 + R.pulse * Math.sin(TAU * 0.4 * t - 2.2 * u + b.seed)) * Math.pow(u, 0.5)));
    }
    for (const kk of b.kicks) { const dur = cl(kk.d, 3, 7), q = (tf - kk.at) / dur; if (q >= 0 && q < 1) acc = add(acc, mul(kk.fw ? kf : kd, KICK_A * kk.m * b.impulse * Math.sin(Math.PI * q) * Math.pow(u, 1.2))); }
    put(s, i, add(add(x, mul(sub(x, p), DAMP)), mul(acc, dt2)));
    put(s, i, x, true);
  }
  put(s, 0, B.knot); put(s, 0, B.knot, true);
  if (B.p1) { put(s, 1, B.p1); put(s, 1, B.p1, true); }
  for (let it = 0; it < ITER; it++) {
    for (let i = r0; i < SCARF_N - 1; i++) {   // fixed segment length (root pinned; over the shoulder: the knot -> shoulder hop is pinned)
      const xa = get(s, i), xb = get(s, i + 1), d = sub(xb, xa), l = Math.max(1e-9, len(d)), e = (l - seg) / l;
      if (i === r0) put(s, i + 1, sub(xb, mul(d, e)));
      else { put(s, i, add(xa, mul(d, e * 0.5))); put(s, i + 1, sub(xb, mul(d, e * 0.5))); }
    }
    for (let i = r0; i < SCARF_N - 2; i++) {   // weak anti-fold (low bend stiffness): points two apart stay >= 1.4 segments apart
      const xa = get(s, i), xb = get(s, i + 2), d = sub(xb, xa), l = Math.max(1e-9, len(d)), m = seg * 1.4;
      if (l < m) { const e = ((l - m) / l) * 0.12; if (i === r0) put(s, i + 2, sub(xb, mul(d, e))); else { put(s, i, add(xa, mul(d, e * 0.5))); put(s, i + 2, sub(xb, mul(d, e * 0.5))); } }
    }
    // round 3, over-the-shoulder tail in still air: drape down the BACK, centred between the shoulder blades (lateral pull to the spine,
    // fades out with the wind so outdoors it is free to trail)
    if (B.p1) { const calm = 1 - windiness(b);
      if (calm > 0) for (let i = 2; i < SCARF_N; i++) { const x = get(s, i), lat = dot(sub(x, B.sh), B.L); put(s, i, sub(x, mul(B.L, lat * 0.14 * calm * Math.min(1, (i - 1) / 3)))); } }
    for (let i = 1 + r0; i < SCARF_N; i++) put(s, i, collide(get(s, i), B));
    // round 5 KEEP-OFF (over-the-shoulder tail): see keepOff; runs last in every iteration, and again when the shape is drawn
    if (B.p1) for (let i = 2; i < SCARF_N; i++) put(s, i, keepOff(get(s, i), i, B));
  }
}
/** round 5 KEEP-OFF for the over-the-shoulder main tail (chain point i; B = the body frame): past the shoulder hop it may not lie on the
 *  FRONT of the knot-side shoulder / upper arm (in front of the body plane, 0.3 S below to 0.1 S above the shoulder line, out to the arm:
 *  moved behind the plane), nor hang down along the arm from behind (below the shoulder line, inside the arm's lateral band ARM_BAND near
 *  the body plane: moved to the NEARER edge = out past the arm, or in behind the back; nearest edge = no jumps). So after a stop throw the
 *  tail flies out past the shoulder and falls down the back, never resting on the shoulder / arm. */
function keepOff(x: Vec, i: number, B: {F: Vec; U: Vec; L: Vec; sh: Vec; S: number; side: number}): Vec {
  let d = sub(x, B.sh), df = dot(d, B.F), du = dot(d, B.U), dl = dot(d, B.L) * B.side;
  const lim = 0.02 * B.S;
  if (df > -lim && du > -0.3 * B.S && du < 0.1 * B.S && dl > -0.02 * B.S && dl < (SH_ZONE + 0.07) * B.S) { x = add(x, mul(B.F, -(df + lim))); d = sub(x, B.sh); df = dot(d, B.F); }
  const [b0, b1] = ARM_BAND;
  if (i >= 3 && du < 0.02 * B.S && du > -0.45 * B.S && Math.abs(df) < 0.12 * B.S && dl > b0 * B.S && dl < b1 * B.S) {
    const to = dl - b0 * B.S < b1 * B.S - dl ? b0 * B.S : b1 * B.S; x = add(x, mul(B.L, B.side * (to - dl))); }
  return x;
}
/** round 5: the knot-side shoulder / upper-arm zone the over-the-shoulder tail keeps off (lateral reach from the neck, x S) */
const SH_ZONE = 0.2;
/** round 5: lateral band of the knot-side arm (x S from the neck line): the tail keeps out of it below the shoulder */
const ARM_BAND: [number, number] = [0.06, 0.26];
/** carry the chain over a cut / teleport: same shape and motion relative to the body frame */
function transfer(s: State, a: ScarfFrame, b: ScarfFrame) {
  for (const prev of [false, true]) for (let i = 0; i < SCARF_N; i++) {
    const d = sub(get(s, i, prev), a.knot), x = dot(d, a.F), y = dot(d, a.U), z = dot(d, a.L);
    put(s, i, add(b.knot, add(add(mul(b.F, x), mul(b.U, y)), mul(b.L, z))), prev);
  }
}
function restDrape(fr: ScarfFrame, j: number): State {
  const s = new Float64Array(2 * P), d = norm(add(add(mul(fr.U, -0.8), mul(fr.F, -0.45)), mul(fr.L, fr.side * 0.3)));
  if (fr.p1) {   // over the shoulder: knot, shoulder, then straight down the back
    const db = norm(add(mul(fr.U, -1), mul(fr.F, -0.15)));
    put(s, 0, fr.knot); put(s, 0, fr.knot, true);
    for (let i = 1; i < SCARF_N; i++) { const x = add(fr.p1, mul(db, fr.seg * (i - 1))); put(s, i, x); put(s, i, x, true); }
  } else for (let i = 0; i < SCARF_N; i++) { const x = add(fr.knot, mul(d, fr.seg * i)); put(s, i, x); put(s, i, x, true); }
  for (let k = 0; k < PREROLL; k++) step(s, fr, fr, 1, j - (PREROLL - k) / SUB);
  return s;
}

type Track = {frames: (ScarfFrame | null)[]; st: (State | null)[]; done: number};
const TRACKS = new Map<string, Track>();
let CAM_OF: ((f: number) => THREE.Vector3) | null = null;
/** the renderer registers how to get the camera position at any story frame (history steps need the camera the body faced then) */
export const setScarfCamera = (fn: (f: number) => THREE.Vector3) => { CAM_OF = fn; };
export const scarfKey = (c: PersonP) => `${c.who}:${c.scarf?.id ?? ''}`;
const wearerAt = (st: ReturnType<typeof stage>, key: string) => st.people.findIndex((p) => !!p.scarf && scarfKey(p) === key);
function frameAt(key: string, tail: number, j: number, fallbackCam: THREE.Vector3): ScarfFrame | null {
  const st = stage(j), i = wearerAt(st, key); if (i < 0) return null;
  if (tail === 1 && secondTail(st.people[i]) <= 0) return null;
  const vel = velocities(j, st)[i], cam = CAM_OF ? CAM_OF(j) : fallbackCam;
  return scarfFrame(st.people[i], j, cam, vel, tail);
}
/** simulate wearer `key` through integer frame `upto` (cached; each frame computed once per tab) */
function simulate(key: string, tail: number, upto: number, fallbackCam: THREE.Vector3): Track {
  const tk = `${key}|${tail}`;
  let T = TRACKS.get(tk); if (!T) { T = {frames: [], st: [], done: -1}; TRACKS.set(tk, T); }
  upto = Math.min(upto, Math.max(TOTAL, 1) + 1);
  for (let j = T.done + 1; j <= upto; j++) {
    const fr = frameAt(key, tail, j, fallbackCam); T.frames[j] = fr;
    if (!fr) { T.st[j] = null; T.done = j; continue; }
    const pf = j > 0 ? T.frames[j - 1] : null, ps = j > 0 ? T.st[j - 1] : null;
    if (!pf || !ps) { T.st[j] = restDrape(fr, j); T.done = j; continue; }
    const s = new Float64Array(ps); let a = pf;
    if (fr.shot !== pf.shot || len(sub(fr.knot, pf.knot)) > 0.4 * fr.S) { transfer(s, pf, fr); a = fr; }
    for (let k = 0; k < SUB; k++) step(s, a, fr, (k + 1) / SUB, j - 1 + (k + 1) / SUB);
    T.st[j] = s; T.done = j;
  }
  return T;
}
/** how hidden chain point p is behind the wearer's flat body as seen from cam (0 = clear .. 1 = fully hidden): behind the card plane
 *  AND inside the silhouette sideways (torso / legs / head), both with soft 3 cm edges, so the measure never jumps */
export function hiddenAt(p: Vec, fr: ScarfFrame, cam: THREE.Vector3): number {
  const S = fr.S, nc = norm([cam.x - fr.hips[0], 0, cam.z - fr.hips[2]], fr.F), behind = -dot(sub(p, fr.hips), nc);
  const b = smooth(behind / (0.03 * S)); if (b <= 0) return 0;
  const B = bodiesAt(fr, fr, 1), perp = (a: Vec, c: Vec) => { const ab = sub(c, a), t = cl(dot(sub(p, a), ab) / Math.max(1e-9, dot(ab, ab))), d = sub(p, add(a, mul(ab, t)));
    return len(sub(d, mul(nc, dot(d, nc)))); };
  const inside = Math.max(smooth((B.torsoR * 1.05 - perp(B.hips, B.sh)) / (0.03 * S)), smooth((B.legR - perp(B.hips, B.feet)) / (0.03 * S)),
    smooth((B.headR - perp(B.head, B.head)) / (0.03 * S)));
  return b * inside;
}
/** share of the tail the camera can see (0..1; root point excluded) */
export const visibleShare = (pts: Vec[], fr: ScarfFrame, cam: THREE.Vector3) => { let v = 0; for (let i = 1; i < pts.length; i++) v += 1 - hiddenAt(pts[i], fr, cam); return v / (pts.length - 1); };
/** never let the body swallow the tail: when less than ~38 % shows, slide the hidden points sideways past the silhouette on the knot's
 *  side (at <= 30 % fully); scarfShape restores the segment lengths after it. Continuous in the hidden measure, so it eases in without a pop. */
function keepVisible(pts: Vec[], fr: ScarfFrame, cam: THREE.Vector3) {
  const pull = cl((0.38 - visibleShare(pts, fr, cam)) / 0.08); if (pull <= 0) return;
  const nc = norm([cam.x - fr.hips[0], 0, cam.z - fr.hips[2]], fr.F), right = norm(cross([0, 1, 0], nc), fr.L);
  const sgn = Math.sign(dot(mul(fr.L, fr.side), right)) || 1, axis = norm(sub(fr.sh, fr.hips), fr.U);
  for (let i = fr.p1 ? 2 : 1; i < pts.length; i++) {
    const h = hiddenAt(pts[i], fr, cam); if (h <= 0) continue;
    const d = sub(pts[i], fr.hips), lat = dot(d, right), along = dot(d, axis);
    const r = along > len(sub(fr.sh, fr.hips)) ? fr.headR : along < 0 ? fr.legR : fr.torsoR * 1.05;
    const need = Math.max(0, r + 0.035 * fr.S - sgn * lat);
    pts[i] = add(pts[i], mul(right, sgn * need * h * pull));
  }
}
/** drop the cache (tests / studio hot edits) */
export const resetScarves = () => TRACKS.clear();

export type ScarfShape = {pts: Vec[]; twist: number[]; fr: ScarfFrame; t: number};
/** the scarf of wearer c at (possibly fractional) story frame f: chain points (root pinned to this frame's knot) + per-point twist */
export function scarfShape(c: PersonP, f: number, cam: THREE.Vector3, vel?: THREE.Vector3 | null, tail = 0): ScarfShape {
  const key = scarfKey(c), fr = scarfFrame(c, f, cam, vel, tail), j0 = Math.max(0, Math.floor(f)), j1 = Math.max(0, Math.ceil(f)), a = f - j0;
  const T = simulate(key, tail, j1, cam);
  let s0 = T.st[j0], s1 = T.st[j1];
  if (!s0 || !s1) { s0 = s1 = restDrape(fr, j1); }
  const pts: Vec[] = [];
  for (let i = 0; i < SCARF_N; i++) pts.push(mix(get(s0, i), get(s1, i), a));
  const dk = sub(fr.knot, pts[0]);
  if (fr.p1) {   // over the shoulder: knot + shoulder point exactly on this frame's body, the rest eased after the shoulder
    const d1 = sub(fr.p1, pts[1]); pts[0] = fr.knot;
    for (let i = 1; i < SCARF_N; i++) pts[i] = add(pts[i], mul(d1, Math.pow(1 - (i - 1) / (SCARF_N - 2), 1.5)));
  } else for (let i = 0; i < SCARF_N; i++) pts[i] = add(pts[i], mul(dk, Math.pow(1 - i / (SCARF_N - 1), 1.5)));
  const t = f / 30, sd = fr.seed, k = windiness(fr) * (fr.soft ? 0.35 : 1), N1 = SCARF_N - 1, L = fr.seg * N1, r1 = fr.p1 ? 2 : 1;   // round 4: indoor draught = gentle drift
  if (k > 0) {
    // travelling wave in the camera's screen plane, across the root-tip chord: ~1.15 waves on the tail = a soft S in every phase
    const chord = norm(sub(pts[N1], pts[0]), [0, -1, 0]), view = norm(sub(v3(cam), mix(pts[0], pts[N1], 0.5)), [0, 0, 1]);
    const c = cross(chord, view), n = mul(c, 1 / Math.max(0.5, len(c)));   // fades through 0 if the tail points at the lens
    const g = cl(gustAt(t, sd).e) * (fr.gust > 0 ? 1 : 0), B = bodiesAt(fr, fr, 1);
    const a0 = pts[0], span = sub(pts[N1], a0), sag = pts.map((q, i) => dot(sub(q, add(a0, mul(span, i / N1))), n) / Math.max(0.25, dot(n, n)));
    for (let i = r1; i < SCARF_N; i++) pts[i] = sub(pts[i], mul(n, 0.8 * sag[i]));   // the sim's own sag must not cancel the wave
    for (let i = r1; i < SCARF_N; i++) {
      const u = i / N1;
      const wave = (0.12 + 0.025 * g) * Math.pow(u, 0.95) * Math.sin(TAU * (1.15 * u - 1.6 * t) + sd);
      const flutter = (0.01 + 0.009 * g) * u * u * u * Math.sin(TAU * (2.1 * u - 4.4 * t) + 2 * sd);
      pts[i] = add(pts[i], mul(n, k * L * (wave + flutter)));
    }
    // keep the length, stay off body and face: the collision only bends the segment's direction (pushing a point out of the flat torso
    // could otherwise land two neighbours on one surface spot and shorten the tail by up to ~40 %)
    for (let i = r1; i < SCARF_N; i++) { const q = collide(add(pts[i - 1], mul(norm(sub(pts[i], pts[i - 1]), chord), fr.seg)), B); pts[i] = add(pts[i - 1], mul(norm(sub(q, pts[i - 1]), chord), fr.seg)); }
  }
  // over the shoulder (round 3): neither end is slid out past the silhouette: the main tail belongs down the back (hidden from the front
  // except the hop over the shoulder; sliding it sideways made it hang beside the arm like a sleeve), the short front end may hide in a
  // back view. Round-1 layout (over: false) keeps the old rule.
  if (!isOver(c)) keepVisible(pts, fr, cam);
  // exact segment lengths for the drawing (the sim's last collision pass can squash / stretch a segment in still air too)
  for (let i = r1; i < SCARF_N; i++) pts[i] = add(pts[i - 1], mul(norm(sub(pts[i], pts[i - 1]), [0, -1, 0]), fr.seg));
  // round 5: the keep-off zones again AFTER the wind wave (it can carry the tail back onto the arm): bend each segment out of them,
  // lengths stay exact
  if (fr.p1) for (let i = 2; i < SCARF_N; i++) for (let it = 0; it < 2; it++) pts[i] = add(pts[i - 1], mul(norm(sub(keepOff(pts[i], i, fr), pts[i - 1]), [0, -1, 0]), fr.seg));
  // twist (drawing only): a slow roll travelling root -> tip (dwells flat, flips fast: the dark underside comes round) + a little tip
  // flutter + a spin after a big-pose whip
  const twist: number[] = [];
  for (let i = 0; i < SCARF_N; i++) {
    const u = i / N1;
    const roll = smooth((u - 0.08) / 0.7) * (1.5 + 1.45 * Math.sin(TAU * (0.42 * t - 0.6 * u) + sd * 1.9));
    let tw = k * (roll - 0.38 * Math.sin(2 * roll) + 0.22 * u * u * Math.sin(TAU * (2.6 * t - 1.4 * u) + sd));
    for (const kk of fr.kicks) { const d = f - kk.at; if (d >= 0 && d < 45) tw += Math.pow(u, 1.1) * kk.m * fr.impulse * 1.8 * Math.exp(-d / 12) * Math.sin(d * 0.42 + 0.3); }
    twist.push(tw);
  }  return {pts, twist, fr, t};
}
