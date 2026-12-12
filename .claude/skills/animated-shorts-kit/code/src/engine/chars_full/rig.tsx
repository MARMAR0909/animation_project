// Cut-out character RIG + frame-driven animation library (deterministic: everything is a pure function of the frame).
// Hierarchy:  root(yaw to camera, flip, squash) > hips(ground-solved) > legs(thigh>shin>foot)
//                                               > torso(lean/tilt) > body, arms(upper>fore>hand>prop), neck>head>face/hat
// Limbs use an ink layer + fill layer per segment (all inks below all fills) so joints read as one continuous stroke.
import React from 'react';
import * as THREE from 'three';
import {faceMaterial, type FaceDims} from './faceLight';   // FACE-AGENT
import {CART_K, SHAPES, SK, LOOKS, FACE, Who, View, Expr, Vis, HandK, EXPR, PartTex, InkFill, limbTex, handTex, footTex, bodyTex, headTex, hatTex, eyesTex, browsTex, mouthTex, accTex, basketTex, sweatTex, fxTex, type FxKind, setInkFlip} from './charparts';   // LINE-AGENT: setInkFlip
import {OutfitKind, Accessories, needsOutfit, outfitTex, torsoAccTex, glassesTex, headwearTex} from './wardrobe';
import {CapsuleHero, useCapsule, useStick, setCapsuleTint, capsuleBlink, type CharModel} from '../characters/NoxbitCharacter';   // STUDIO V4 (+ C4 capsuleBlink)
import {NoodleHero, isNoodle, modelOf, withSkel, noodleSway} from '../characters/NoodleCharacter';   // NOODLE 2.0 hero (opt-in, own skeleton)
import {ClerkHero} from '../characters/ClerkCharacter';   // the tall Clerk (opt-in: PersonP.model 'clerk', own skeleton)
import {PersonContactAO, contactAOActive} from '../environment/AmbientLife';   // STUDIO V4 C3: opt-in contact AO (look.ts CONTACT_AO)
import {lipVis, lipShape, jawAt, voiceActive} from '../chars/lipsync';   // STUDIO V5 real lip sync (opt-in)
import {applyBeats, applyListen, type BeatTrack, type ListenSpec} from '../chars/acting';   // STUDIO V5 pose-to-pose acting + listeners (opt-in)
import {applyStride, strideStance, hasStrideSource} from '../chars/stride';   // NOODLE 2.0 'stride' walk (opt-in walkStyle)
import type {ScarfSpec} from '../chars/scarf';   // cloth scarf (opt-in prop; type only, drawn by render/Video + CineVideo)

type V3 = [number, number, number];
export type ActName = 'idle' | 'walk' | 'talk' | 'push' | 'point' | 'cross' | 'flex' | 'shrug' | 'slump' | 'bounce' | 'cheer' | 'tired' | 'tiredWalk'
  | 'wink' | 'lookSide' | 'think' | 'chin' | 'present' | 'proud' | 'eureka' | 'pull' | 'wave' | 'hold' | 'panic'
  | 'hopWalk' | 'sitDangle' | 'lieDown' | 'holdProp';
export type PersonP = {
  who: Who; p: V3; act?: ActName; expr?: Expr;
  from?: {act: ActName; expr?: Expr}; k?: number;     // cross-fade from a previous action (k: 0 = from, 1 = act)
  lf?: number;                                         // frames since `act` started (pop-in gestures)
  talk?: boolean; view?: View | 'auto'; dir?: 1 | -1; look?: number; turn?: number; pace?: number; seed?: number;
  /** TWO-SHOT: turns the whole card off camera-facing (rad, + = its front turns toward screen right); 0.52 = 30 deg. Unset = unchanged */
  bodyYaw?: number;
  basket?: boolean; sweat?: boolean; pointUp?: boolean;
  /** seated on a chair (front: thighs foreshortened; side: thighs forward), hip at ~0.5 m */
  sit?: boolean;
  /** background extra (culled far from camera) / sitting inside a car (checker: exempt from person-car overlap) */
  bg?: boolean; inCar?: boolean;
  /** cart held with both hands: world cart centre p, yaw ry (handle at local x=-0.3), scale sc, id = index in carts[], k = grip weight 0..1 */
  hold?: {p: V3; ry: number; sc?: number; id?: number; k?: number};
  /** FACES: gaze target - a world point (scene partner's position / prop) or 'cam' (addressing the viewer). Drives pupils, a 3/4 face
   *  turn (features slide 10-20 % HW toward it) and a head roll. Explicit `look` / `turn` still win. */
  gaze?: V3 | 'cam';
  /** WARDROBE (optional, pure texture layers - no pose/IK impact): torso outfit + accessories parented to the torso / head groups */
  outfit?: OutfitKind; accessories?: Accessories;
  /** head-layer depth spacing multiplier (default 1 = old look): spreads eyes/brows/mouth/glasses/hat apart in z so they never z-fight */
  zl?: number;
  /** STUDIO V3: 'walk' = hopWalk by default; 'classic' keeps the old flat walk. NOODLE 2.0: 'stride' = 4-pose walk with foot locking
   *  (chars/stride.ts; Noodle bodies only, others get the classic walk; no hop) */
  walkStyle?: 'hop' | 'classic' | 'stride';
  /** STUDIO V3.2: optional hopWalk leg / arm stride multiplier (default 1 = unchanged; Short #8 Mike uses 1.2) */
  stride?: number;
  /** STUDIO V3: reactionPunch trigger frame(s) (absolute frame f) */
  punch?: number | number[];
  /** STUDIO V3: reactive head overlays: sweatDrop / redFace / shockLines / question / bang ({k, at, dur?}) */
  fx?: (FxSpec | FxKind) | (FxSpec | FxKind)[];
  /** STUDIO V3: seat height above c.p[1] for sit / sitDangle hips (default 0.5 m) */
  seatH?: number;
  /** STUDIO V3: 'sitDangle' = seated dangling legs + seat pin under ANY act (e.g. act 'holdProp' while seated). Default: legs from the act */
  legs?: 'sitDangle';
  /** STUDIO V5 pose-to-pose acting: key poses with anticipation / overshoot / overlap / moving holds (chars/acting.ts).
   *  `beats: beats(f - lf, [[0, 'recoil'], [14, 'clutchHead']])` or `beats(f - lf, REACT.ohNo())`. Unset = the act alone (unchanged). */
  beats?: BeatTrack;
  /** STUDIO V5 listening layer (chars/acting.ts applyListen; core/staging autoListen sets it next to a talker). Unset = off */
  listen?: ListenSpec;
  /** STUDIO V3.1: nervous tremble while a 'sweatDrop' fx is active (true = 1, or a strength ~0.5-2). Default off */
  tremble?: boolean | number;
  /** STUDIO V3.5: per-person face polish override ({shine, crisp}); unset = the video's setFaceStyle() default (off unless the video opts in) */
  face?: {shine?: boolean; crisp?: boolean};
  /** STUDIO V4: body model - 'capsule' = 3D Capsule Hero (characters/NoxbitCharacter.tsx), 'card' = the cut-out rig. Unset = setCharModel() default ('card') */
  model?: CharModel;
  /** STUDIO V4 C4: jump trigger frame(s) (absolute f): 4-frame crouch + squash anticipation -> stretched take-off -> 12-frame hop
   *  (0.3 m) -> landing squash peak ON trigger + 20 -> settle (26 frames). hitStop(trigger + 20) = heavy landing */
  jump?: number | number[];
  /** STUDIO V4 C4: heavy impact trigger frame(s) (absolute f): instant 0.8 body squash ON the trigger frame + torso crunch + head knock
   *  + shove, damped overshoot (16 frames). Being hit / slammed / a heavy object landing on the person; pair with hitStop() on the same frame */
  impact?: number | number[];
  /** STUDIO V4 C4: eyebrow mood override (unset = the expression's brows). Object form eases from `from` over 5 frames from `at` */
  brows?: BrowMood | {k: BrowMood; at: number; from?: BrowMood};
  /** Capsule only: a prop gripped upright in the right hand */
  held?: 'stamp' | 'cuffs' | 'binoculars' | 'telescope' | 'tag';   // 'tag' = the Clerk's small paper service tag (right hand; heldK 0..1 = popped out)
  /** held 'telescope': 0 = drawn out, 1 = snapped shut. phonesHop: lifts Look.headphones off the head (m). Capsule only */
  heldK?: number; phonesHop?: number;
  /** pins this person's animation clock (idle sway, breathing, blink) to one frame, e.g. 0 for a loop that lands on frame 0. Unset = the story frame */
  clock?: number;
  /** Capsule only: left-arm override, same format as armR */
  armL?: [number, number, number, number];
  /** Capsule only: right-arm override [out, elbow, wrist, forward] in radians (drawing only; framing still reads the pose) */
  armR?: [number, number, number, number];
  /** CLOTH SCARF (opt-in prop, chars/scarf.ts + chars/Scarf.tsx): neck band + knot + a simulated ribbon tail (wind, inertia, whips on big
   *  poses, droops when slumped). Put `wind` in the per-shot staging. Drawn by the frame renderers, not by this rig. Unset = no scarf */
  scarf?: ScarfSpec;
};
/** STUDIO V4 C4 eyebrow moods: raised (surprise / interest), furrow (anger / focus), worried, sad, skeptic (one up, one down), flat, happy */
export type BrowMood = 'raised' | 'furrow' | 'worried' | 'sad' | 'skeptic' | 'flat' | 'happy';
/** pick the action for a local frame from a list of [startFrame, act, expr]; cross-fades over `fade` frames */
export function seq(lf: number, list: [number, ActName, Expr?][], fade = 6): Pick<PersonP, 'act' | 'expr' | 'from' | 'k' | 'lf'> {
  let i = 0; while (i + 1 < list.length && list[i + 1][0] <= lf) i++;
  const [a, act, expr] = list[i], prev = i > 0 ? list[i - 1] : null;
  return {act, expr, lf: lf - a, from: prev ? {act: prev[1], expr: prev[2]} : undefined, k: prev ? cl((lf - a) / fade) : 1};
}

// ---------- math ----------
const TAU = Math.PI * 2;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const backOut = (t: number) => { t = cl(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const pos = (x: number) => Math.max(0, x);
/** 2-bone IK in the limb's "+x side" frame. Returns [upper rotation, elbow rotation]; bend +1 = elbow on the CCW side */
function ik(tx: number, ty: number, sx: number, sy: number, L1: number, L2: number, bend: 1 | -1): [number, number] {
  const dx = tx - sx, dy = ty - sy, d = cl(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const base = Math.atan2(dx, -dy);
  const A = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const B = Math.acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [base + bend * A, -bend * (Math.PI - B)];
}

// ---------- pose ----------
type Arm = [number, number, number];          // shoulder, elbow, wrist. front/back: + = outward/upward (mirrored per side); side: + = forward
type Leg = [number, number, number, number];  // hip, knee, ankle, lift (front-view foreshortening 0..1)
export type Pose = {
  x: number; y: number; sq: number; lean: number; tilt: number; tsy: number; sh: number;
  hd: number; hy: number; turn: number; look: number; lookY: number; brow: number; hat: number;
  aL: Arm; aR: Arm; lL: Leg; lR: Leg; stL: number; stR: number; hL: HandK; hR: HandK;
  expr: Expr; vis: Vis; blink: boolean; sweat: number; swing: number;
  /** real lip sync while talking: raw Rhubarb shape A-H / X + voice loudness 0..1 (bodies with a full mouth set: noodle, clerk) */
  mv?: string; jaw?: number;
  sx: number; rz: number; pv: number; hw: number;   // STUDIO V3: extra x scale, root Z roll (rad), roll pivot 0 = feet / 1 = hips, lying half-width (m)
  dzL?: number; dzR?: number;   // STUDIO V5: arm moved toward the camera (m), 3D bodies only (beats); unset = 0
  smL?: {a: Arm; st: number; dz: number; o: number}[]; smR?: {a: Arm; st: number; dz: number; o: number}[];   // STUDIO V5 smear ghosts (beats)
  tq: number;   // STUDIO V4 C4: extra torso-only squash (Capsule Hero torso deformation; 1 = none, < 1 squashed, > 1 stretched; card rig ignores it)
  /** NOODLE stride: explicit hip height (skeleton units; replaces the "lower foot on the floor" solve) + each shoe's ground spot
   *  [x, depth, lift] for its contact shadow. Unset = the usual ground solve */
  gy?: number; fg?: [number, number, number][];
  /** NOODLE stride: per-leg thigh root x on the card (skeleton units; front views), so crossing feet make a V, not an X */
  hx?: [number, number];
  /** NOODLE round 5 (stride): hk = per-leg hip-root height offsets (hip tilt, skeleton units); tw = torso twist toward the swinging
   *  leg (rad); hang = 1 when the stride already laid the Noodle's arms close to the body (NoodleHero skips its own hang then) */
  hk?: [number, number]; tw?: number; hang?: number;
};
const NUM: (keyof Pose)[] = ['x', 'y', 'sq', 'lean', 'tilt', 'tsy', 'sh', 'hd', 'hy', 'turn', 'look', 'lookY', 'brow', 'hat', 'stL', 'stR', 'sweat', 'swing', 'sx', 'rz', 'pv', 'hw', 'tq'];
const base = (): Pose => ({x: 0, y: 0, sq: 1, lean: 0, tilt: 0, tsy: 1, sh: 0, hd: 0, hy: 0, turn: 0, look: 0, lookY: 0, brow: 0, hat: 0,
  aL: [0.08, 0.06, 0], aR: [0.08, 0.06, 0], lL: [0.03, 0, 0, 0], lR: [0.03, 0, 0, 0], stL: 1, stR: 1, hL: 'fist', hR: 'fist', expr: 'neutral', vis: 'M', blink: false, sweat: 0, swing: 0, sx: 1, rz: 0, pv: 0, hw: 0, tq: 1});
function blend(a: Pose, b: Pose, k: number): Pose {
  const o = {...(k < 0.5 ? a : b)} as Pose;
  for (const n of NUM) (o as any)[n] = lerp(a[n] as number, b[n] as number, k);
  const la = <T extends number[]>(x: T, y: T) => x.map((v, i) => lerp(v, y[i], k)) as T;
  o.aL = la(a.aL, b.aL); o.aR = la(a.aR, b.aR); o.lL = la(a.lL, b.lL); o.lR = la(a.lR, b.lR);
  return o;
}

type Ctx = {f: number; t: number; lf: number; s: number; view: View; pace: number; dir: number; pointUp: boolean; scale: number; stride?: number};
const blinkAt = (f: number, s: number) => {
  const per = 78 + Math.floor(hash(s * 3.1) * 64), ph = (f + Math.floor(hash(s + 9) * per)) % per, cyc = Math.floor((f + Math.floor(hash(s + 9) * per)) / per);
  return ph < 3 || (hash(cyc * 1.7 + s) > 0.65 && ph >= 6 && ph < 8);
};
// hands-to-target helpers (front view, torso frame relative to hips)
const armIK = (tx: number, ty: number, bend: 1 | -1, side: View = 'front'): Arm => {
  const sx = side === 'side' ? 0.02 : SK.SX; const [a, b] = ik(tx, ty, sx, SK.SY, SK.UA, SK.FA, bend); return [a, b, 0];
};
const HIP_HAND: Arm = armIK(0.2, 0.03, 1);

function legSide(ph: number, amp: number, knee = 0.9): Leg {
  const th = amp * Math.sin(ph), sw = pos(Math.cos(ph));
  return [th, -(0.05 + knee * sw * sw), -0.45 * pos(-Math.sin(ph)) * pos(Math.cos(ph) + 0.2), 0];
}
const legFront = (ph: number, lift = 0.3): Leg => [0.035, 0, 0, lift * Math.pow(pos(Math.cos(ph)), 2)];

function idle(c: Ctx): Pose {
  const p = base(), t = c.t, s = c.s;
  const br = Math.sin((TAU * t) / 3.3 + s), ws = Math.sin((TAU * t) / 6.4 + s * 2.3);
  p.tsy = 1 + 0.014 * br; p.sh = 0.005 * br; p.hy = 0.004 * br;
  p.x = 0.01 * ws; p.tilt = -0.02 * ws; p.hd = 0.03 * Math.sin((TAU * t) / 4.7 + s * 1.7) + 0.02 * ws;
  const la = Math.sin((TAU * t) / 3.3 + s - 0.7);           // arms follow the breath with a lag
  p.aL = [0.09 + 0.02 * la, 0.08 + 0.02 * la, 0]; p.aR = [0.09 + 0.02 * la, 0.08 + 0.02 * la, 0];
  p.lL = [0.035, 0, 0, 0.035 * pos(ws)]; p.lR = [0.035, 0, 0, 0.035 * pos(-ws)];
  if (c.view === 'side') { p.lL = [0.06, -0.06, 0, 0]; p.lR = [-0.05 + 0.02 * ws, -0.04, 0, 0]; p.aL = [-0.08, 0.15, 0]; p.aR = [0.06 + 0.02 * la, 0.18, 0]; }
  const g = Math.floor((c.f + s * 40) / 70); p.look = (hash(g + s) - 0.5) * 0.8 * (hash(g * 3 + s) > 0.5 ? 1 : 0);   // occasional glances
  p.blink = blinkAt(c.f, s);
  return p;
}
function walk(c: Ctx, amp = 1, pace = c.pace): Pose {
  const p = idle(c), ph = TAU * pace * c.t + c.s * 2;
  p.look = 0;
  if (c.view === 'side') {
    p.lR = legSide(ph, 0.44 * amp); p.lL = legSide(ph + Math.PI, 0.44 * amp);
    p.aR = [-0.55 * amp * Math.sin(ph - 0.3), 0.18 + 0.45 * pos(-Math.sin(ph - 0.7)), 0];
    p.aL = [0.55 * amp * Math.sin(ph - 0.3), 0.18 + 0.45 * pos(Math.sin(ph - 0.7)), 0];
    p.lean = 0.06 * amp; p.hd = -0.035 * Math.sin(2 * ph - 0.9);
  } else {
    p.lR = legFront(ph, 0.3 * amp); p.lL = legFront(ph + Math.PI, 0.3 * amp);
    p.x = 0.018 * Math.sin(ph); p.tilt = -0.035 * Math.sin(ph);
    p.aR = [0.12 + 0.07 * Math.sin(ph - 0.3), 0.22 + 0.18 * Math.sin(ph + 0.2), 0]; p.aL = [0.12 - 0.07 * Math.sin(ph - 0.3), 0.22 - 0.18 * Math.sin(ph + 0.2), 0];
    p.hd = 0.045 * Math.sin(ph - 0.6);
  }
  p.y = 0.014 * amp * pos(Math.cos(2 * ph));           // spring at the passing position
  p.hat = 0.012 * Math.sin(2 * ph - 1.5);             // hat lags the head bob (follow-through)
  p.hy = -0.006 * Math.cos(2 * ph - 0.8);
  p.tsy = 1 + 0.018 * Math.cos(2 * ph + 0.4);
  return p;
}
/** STUDIO V3 hop walk (default 'walk' style; PersonP.walkStyle 'classic' opts out): bouncy step arc, +-6 deg Z waddle about the feet,
 *  landing squash (net scaleY 0.92 / scaleX 1.08 on contact) and a small stretch in the air. Pure function of the frame. */
function hopWalk(c: Ctx, amp = 1, pace = c.pace): Pose {
  const p = walk(c, amp * (c.stride ?? 1), pace), ph = TAU * pace * c.t + c.s * 2;
  const air = Math.abs(Math.cos(ph)), land = Math.pow(1 - air, 3);   // contacts at |cos| = 0 (every step)
  p.y = 0.07 * amp * air;
  p.sq = 1 + 0.03 * air - 0.08 * land; p.sx = Math.sqrt(p.sq) * (1 + 0.08 * land - 0.02 * air);
  p.rz = 0.105 * Math.sin(ph);                       // 6 deg
  p.hd += 0.04 * Math.sin(2 * ph - 0.5); p.hat += 0.015 * Math.sin(2 * ph - 1.3);
  return p;
}
/** STUDIO V3 sitDangle: hips on the seat (computePose pins them to SEAT_HIP / PersonP.seatH), thighs out, shins visibly hanging and swinging */
function sitDangle(c: Ctx): Pose {
  const p = idle(c), ph = TAU * c.t * 0.9 + c.s, k1 = Math.sin(ph), k2 = Math.sin(ph + 2.5);
  if (c.view === 'side') { p.lL = [-1.45, 1.38 + 0.22 * k1, 0, 0]; p.lR = [-1.4, 1.32 + 0.22 * k2, 0, 0]; p.aL = [0.12, 0.45, 0]; p.aR = [0.3, 0.7, 0]; p.lean = 0.04; }
  else { p.lL = [0.5, -0.55 + 0.22 * k1, 0, 0.5]; p.lR = [0.5, -0.55 + 0.22 * k2, 0, 0.5]; p.aL = [0.3, 0.12, 0]; p.aR = [0.3, 0.12, 0]; }
  p.look = 0; return p;
}
/** STUDIO V3 lieDown: whole body falls flat about the hips (head toward +x when dir = 1) with a slump overshoot, limp splayed limbs */
function lieDown(c: Ctx): Pose {
  const p = idle(c), e = backOut(c.lf / 10), d = c.dir >= 0 ? 1 : -1, br = Math.sin((TAU * c.t) / 3.1 + c.s);
  p.rz = -d * (Math.PI / 2) * e; p.pv = 1; p.hw = 0.17;
  p.aL = [1.15, 0.12, 0]; p.aR = [1.15, 0.12, 0]; p.hL = p.hR = 'open'; p.lL = [0.3, 0.05, 0, 0]; p.lR = [0.3, 0.05, 0, 0];
  p.tsy = 1 + 0.012 * br; p.hd = 0.16; p.look = 0; p.lookY = -0.01; p.x = 0; p.tilt = 0; p.sq = 1; return p;
}
/** STUDIO V3 holdProp: noodle arms (stretched 1.14x) raised, hands together in front of the chest/face presenting a prop to camera */
function holdProp(c: Ctx): Pose {
  const p = idle(c), e = backOut(c.lf / 9), w = Math.sin(c.f * 0.2 + c.s), st = 1.14, side = c.view === 'side';
  const t: [number, number] = side ? [0.3, SK.SY + 0.1] : [0.08, SK.SY + 0.15 + 0.012 * w];
  const [u, el] = ik(t[0], t[1], side ? 0.02 : SK.SX, SK.SY, SK.UA * st, SK.FA * st, side ? -1 : 1);
  const tgt: Arm = [u, el + 0.1 * w, 0.3 * Math.sin(c.f * 0.31 + c.s)];
  p.aL = blendArm(p.aL, tgt, e); p.aR = blendArm(p.aR, [tgt[0], tgt[1] - 0.1 * w * 2, -tgt[2]], e); p.hL = p.hR = 'open'; p.stL = p.stR = lerp(1, st, e);
  p.tsy = 1.02; p.hd = 0.05 * w; p.brow = 0.012; p.y = 0.03 * Math.sin(Math.PI * cl(c.lf / 8)) * (c.lf < 8 ? 1 : 0); return p;
}
const ACTS: Record<ActName, (c: Ctx) => Pose> = {
  idle,
  walk: (c) => walk(c),
  hopWalk: (c) => hopWalk(c), sitDangle, lieDown, holdProp,
  pull: (c) => { const p = walk(c); if (c.view !== 'side') { p.aR = [0.42, -0.08, 0]; p.hR = 'fist'; } else p.aL = [-0.7, 0.1, 0]; return p; },
  talk: (c) => {
    const p = idle(c), B = 16, q = c.f + c.s * 7, bi = Math.floor(q / B), bt = (q % B) / B;
    const G: [number, number][] = [[0.35, 1.3], [0.65, 1.75], [0.25, 0.8], [0.5, 1.05], [0.8, 2.0], [0.4, 1.55]];
    const g0 = G[Math.floor(hash(bi - 1 + c.s) * G.length)], g1 = G[Math.floor(hash(bi + c.s) * G.length)], e = backOut(bt * 2.4);
    p.aR = [lerp(g0[0], g1[0], e), lerp(g0[1], g1[1], e), 0.25]; p.hR = 'open';
    const h2 = Math.sin(q * 0.11); p.aL = h2 > 0.3 ? HIP_HAND : [0.2 + 0.15 * pos(Math.sin(q * 0.17)), 0.6 + 0.6 * pos(Math.sin(q * 0.17)), 0]; p.hL = h2 > 0.3 ? 'fist' : 'open';
    p.lean = 0; p.tilt += 0.02 * Math.sin(q * 0.09);
    return p;
  },
  push: (c) => {
    const p = walk(c, 0.9), hy = (1.05 / c.scale) - (SK.T + SK.S + SK.FH);   // FACES: handle height relative to the (shorter) hip
    if (c.view === 'side') { p.aR = armIK(0.36, hy, -1, 'side'); p.aL = armIK(0.34, hy + 0.01, -1, 'side'); p.lean = 0.13; }
    else if (c.view === 'front') { p.aR = armIK(0.13, 0.27, 1); p.aL = armIK(0.13, 0.27, 1); p.tilt *= 0.5; }
    else { p.aR = armIK(0.16, 0.3, 1); p.aL = armIK(0.16, 0.3, 1); }
    p.hd *= 0.6; p.hR = p.hL = 'fist'; return p;
  },
  point: (c) => {
    const p = idle(c), e = backOut(c.lf / 9), jab = 0.07 * Math.pow(pos(Math.sin(c.f * 0.26 + c.s)), 6);
    p.aR = c.pointUp ? [2.75 * e + jab, 0.05, 0] : [1.52 * e + jab, 0.04 + 0.1 * (1 - e), 0]; p.hR = 'point';
    p.aL = HIP_HAND; p.turn = 0.25 * e; p.look = 0.8 * e; p.tilt -= 0.03 * e; p.brow = 0.008;
    return p;
  },
  cross: (c) => {
    const p = idle(c), e = sm(c.lf / 8);
    p.aR = blendArm(p.aR, armIK(-0.11, 0.24, 1), e); p.aL = blendArm(p.aL, armIK(-0.08, 0.21, 1), e);
    p.hd = 0.07 + 0.02 * Math.sin(c.t * 2); p.tilt = 0.025;
    p.lR = [0.06, 0, 0, 0.07 * Math.pow(pos(Math.sin(c.f * 0.55)), 2)];   // impatient foot tap
    return p;
  },
  flex: (c) => {
    const p = idle(c), e = backOut(c.lf / 8), pumpL = Math.pow(pos(Math.sin(c.f * 0.2)), 2), pumpR = Math.pow(pos(Math.sin(c.f * 0.2 + Math.PI)), 2);
    p.aL = blendArm(p.aL, [1.4 + 0.08 * pumpL, 1.9 - 0.25 * pumpL, 0], e); p.aR = blendArm(p.aR, [1.4 + 0.08 * pumpR, 1.9 - 0.25 * pumpR, 0], e);
    p.tilt = 0.04 * (pumpL - pumpR); p.tsy = 1.03 + 0.015 * (pumpL + pumpR); p.hd = -0.05 * (pumpL - pumpR);
    p.lL = [0.12, 0, 0, 0]; p.lR = [0.12, 0, 0, 0]; p.y = 0.008 * (pumpL + pumpR);
    return p;
  },
  shrug: (c) => {
    const p = idle(c), u = (c.lf % 40) / 40, k = sm(u / 0.2) * (1 - sm((u - 0.7) / 0.25));
    p.sh = 0.045 * k; p.hy = -0.03 * k; p.hd = 0.13 * k; p.brow = 0.02 * k;
    p.aL = [0.35 + 0.3 * k, 0.4 + 1.0 * k, 0.3]; p.aR = [0.35 + 0.3 * k, 0.4 + 1.0 * k, 0.3]; p.hL = p.hR = 'open';
    return p;
  },
  slump: (c) => {
    const p = idle(c), sigh = Math.pow(pos(Math.sin((TAU * c.t) / 2.8 + c.s)), 4);
    p.tsy = 0.96 + 0.025 * sigh; p.sh = -0.025 + 0.02 * sigh; p.hy = -0.03; p.lookY = -0.025; p.hd = 0.05;
    p.aL = [0.02, 0.03, 0]; p.aR = [0.02, 0.03, 0]; p.stL = p.stR = 1.05;
    p.lL = [0.04, 0, 0, 0.05]; p.lR = [0.04, 0, 0, 0.05]; p.tilt = 0.02 * Math.sin(c.t);
    return p;
  },
  bounce: (c) => {
    const p = idle(c), P = 17, u = ((c.f + c.s * 5) % P) / P, air = u < 0.72 ? Math.sin((Math.PI * u) / 0.72) : 0, land = u >= 0.72 ? Math.sin((Math.PI * (u - 0.72)) / 0.28) : 0;
    p.y = 0.13 * air; p.sq = 1 + 0.07 * air - 0.12 * land;
    const arm = 2.35 + 0.25 * Math.sin(TAU * u - 0.8);           // arms lag the body (overlap)
    p.aL = [arm, 0.25 + 0.2 * land, 0]; p.aR = [arm, 0.25 + 0.2 * land, 0]; p.hL = p.hR = 'open';
    p.lL = [0.06, 0, 0, 0.18 * air]; p.lR = [0.06, 0, 0, 0.18 * air]; p.hat = 0.025 * land; p.brow = 0.012;
    return p;
  },
  cheer: (c) => {
    const p = idle(c), w = Math.sin(c.f * 0.4 + c.s), e = backOut(c.lf / 8);
    p.aL = blendArm(p.aL, [2.5 + 0.12 * w, 0.3, 0], e); p.aR = blendArm(p.aR, [2.5 - 0.12 * w, 0.3, 0], e); p.hL = p.hR = 'open';
    p.y = 0.02 * pos(Math.sin(c.f * 0.4)); p.hd = 0.05 * w; return p;
  },
  tired: (c) => {
    const p = idle(c), pant = Math.sin((TAU * c.t) / 1.05 + c.s);
    p.tsy = 0.98 + 0.026 * pant; p.sh = 0.012 * pant - 0.02; p.hy = -0.02 + 0.008 * pant;
    p.aR = [0.0, 0.0, 0]; p.stR = 1.16; p.aL = [0.05, 0.04, 0]; p.stL = 1.04;
    p.tilt = -0.1 + 0.01 * Math.sin(c.t * 1.7); p.hd = 0.13; p.lookY = -0.012; p.x = -0.02 + 0.008 * Math.sin((TAU * c.t) / 1.6);
    p.lL = [0.06, 0, 0, 0.06]; p.lR = [0.02, 0, 0, 0.02]; p.sweat = 1; p.swing = 0.04 * Math.sin((TAU * c.t) / 1.6 + 1);
    if (c.view === 'side') { p.lean = 0.12; p.tilt = 0; p.hd = -0.1; p.aR = [-0.04, 0, 0]; p.lL = [0.05, -0.12, 0, 0]; p.lR = [-0.05, -0.12, 0, 0]; }
    return p;
  },
  tiredWalk: (c) => {
    const pace = c.pace * 0.62, p = walk(c, 0.72, pace), ph = TAU * pace * c.t + c.s * 2;
    p.tsy = 0.98 + 0.02 * Math.cos(2 * ph); p.sweat = 1; p.stR = 1.16; p.lookY = -0.015;
    if (c.view === 'side') { p.lean = 0.17; p.hd = -0.12 - 0.03 * Math.sin(2 * ph); p.aR = [-0.12 + 0.05 * Math.sin(ph), 0.02, 0]; p.aL = [0.3 * Math.sin(ph - 0.3), 0.15, 0]; }
    else { p.tilt = -0.09 + 0.03 * Math.sin(ph); p.hd = 0.12; p.aR = [0.0, 0.0, 0]; }
    p.swing = 0.12 * Math.sin(ph - 0.8);                 // basket swings behind the step
    p.y *= 0.4; return p;
  },
  wink: (c) => {
    const p = idle(c), e = backOut(c.lf / 7);
    p.aR = blendArm(p.aR, [0.8, 1.55, 0], e); p.hR = e > 0.4 ? 'thumb' : 'fist'; p.aL = HIP_HAND;
    p.hd = 0.11 * sm(c.lf / 6) + 0.02 * Math.sin(c.t * 2); p.turn = 0.12; p.look = 0.25; p.tilt = 0.03;
    p.y = 0.03 * Math.sin(Math.PI * cl(c.lf / 7)) * (c.lf < 7 ? 1 : 0);
    return p;
  },
  lookSide: (c) => { const p = idle(c), d = c.dir; p.turn = 0.4 * d; p.look = 0.9 * d; p.hd = -0.05 * d + 0.02 * Math.sin(c.t * 1.3); return p; },
  /** hand resting under the chin (target kept 0.17 m from the shoulder, clear of the 2-bone IK dead zone), other arm across the belly */
  chin: (c) => {
    const p = idle(c), e = sm(c.lf / 8);
    p.aR = blendArm(p.aR, armIK(-0.01, SK.NECK + SK.HC - SK.RY * 0.28, 1), e); p.aL = blendArm(p.aL, armIK(-0.13, 0.17, 1), e);
    p.hd = 0.07 + 0.02 * Math.sin(c.f * 0.15); p.look = 0.5; p.lookY = 0.012; p.turn = 0.12;
    return p;
  },
  think: (c) => {
    const p = idle(c), e = sm(c.lf / 8);
    p.aR = blendArm(p.aR, armIK(0.04, SK.NECK + SK.HC - SK.RY * 0.92, 1), e); p.aL = blendArm(p.aL, armIK(-0.13, 0.17, 1), e);
    p.hd = 0.09 + 0.025 * Math.sin(c.f * 0.15); p.look = 0.7; p.lookY = 0.012; p.turn = 0.12;
    return p;
  },
  present: (c) => {
    const p = idle(c), e = backOut(c.lf / 9), w = Math.sin(c.f * 0.18 + c.s);
    p.aL = blendArm(p.aL, [1.05 + 0.08 * w, 0.5, 0.2], e); p.aR = blendArm(p.aR, [1.05 - 0.08 * w, 0.5, 0.2], e); p.hL = p.hR = 'open';
    p.tsy = 1.02; p.hd = 0.06 * w; p.y = 0.04 * Math.sin(Math.PI * cl(c.lf / 9)) * (c.lf < 9 ? 1 : 0);
    return p;
  },
  proud: (c) => {
    const p = idle(c), b = pos(Math.sin((TAU * c.t) / 1.3 + c.s));
    p.aL = HIP_HAND; p.aR = HIP_HAND; p.tsy = 1.03 + 0.01 * b; p.y = 0.012 * b; p.hd = 0.06; p.lL = [0.09, 0, 0, 0]; p.lR = [0.09, 0, 0, 0];
    return p;
  },
  eureka: (c) => {
    const p = idle(c), e = backOut(c.lf / 7);
    p.aR = blendArm(p.aR, [2.95, 0.05, 0], e); p.hR = 'point'; p.aL = HIP_HAND;
    p.y = 0.09 * Math.sin(Math.PI * cl(c.lf / 9)) * (c.lf < 9 ? 1 : 0); p.sq = 1 + 0.06 * Math.sin(Math.PI * cl(c.lf / 9));
    p.lookY = 0.015; p.look = 0.4; p.brow = 0.015; p.hat = 0.03 * Math.sin(Math.PI * cl((c.lf - 4) / 8));
    return p;
  },
  /** both hands in front of the chest, holding something (clipboard) */
  hold: (c) => { const p = idle(c), e = sm(c.lf / 8); p.aR = blendArm(p.aR, armIK(0.1, 0.23, 1), e); p.aL = blendArm(p.aL, armIK(0.1, 0.23, 1), e); p.hd = 0.05; return p; },
  /** both arms flailing overhead, hopping, head up */
  panic: (c) => { const p = idle(c), e = backOut(c.lf / 5), w = Math.sin(c.f * 1.05 + c.s), v = Math.sin(c.f * 0.83 + c.s * 2);
    p.aL = blendArm(p.aL, [1.95 + 0.4 * w, 0.85 + 0.45 * v, 0.2], e); p.aR = blendArm(p.aR, [1.95 - 0.4 * v, 0.85 - 0.45 * w, 0.2], e); p.hL = p.hR = 'open';
    p.y = 0.05 * pos(Math.sin(c.f * 0.9 + c.s)); p.x = 0.025 * w; p.tilt = 0.05 * v; p.hd = 0.07 * w; p.lookY = 0.024; p.brow = 0.02;
    p.lL = [0.1, 0, 0, 0.2 * pos(w)]; p.lR = [0.1, 0, 0, 0.2 * pos(-w)]; return p; },
  wave: (c) => { const p = idle(c), e = backOut(c.lf / 8); p.aR = blendArm(p.aR, [2.3, 0.35 + 0.4 * Math.sin(c.f * 0.55), 0], e); p.hR = 'open'; p.hd = 0.05; return p; },
};
function blendArm(a: Arm, b: Arm, k: number): Arm { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }


/** both hands on the cart handle bar (world), solved per view by 2-bone IK; weight c.hold.k blends from the action's own arms */
function applyGrip(p: Pose, c: PersonP, view: View, dir: number, cam: THREE.Vector3, S: number) {
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]), h = c.hold!, sc = (h.sc ?? 1) * CART_K, k = h.k ?? 1; if (k <= 0) return;
  const side = view === 'side', sq = Math.sqrt(p.sq), sx = dir * S / sq, sy = S * p.sq;
  const drop = (l: Leg) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y, tr = -p.lean + p.tilt;
  const right = [Math.cos(yaw), -Math.sin(yaw)], r = h.ry;
  const hx = h.p[0] - 0.3 * sc * Math.cos(r), hz = h.p[2] + 0.3 * sc * Math.sin(r), bz = [Math.sin(r), Math.cos(r)];
  const local = (t: number): [number, number] => {
    let wx = hx + bz[0] * t * sc, wz = hz + bz[1] * t * sc, wy = 1.0 * sc;
    // billboard parallax: slide the handle point along the camera ray onto the character's (vertical) plane -> hand and bar coincide on screen
    const nx = Math.sin(yaw), nz = Math.cos(yaw), den = (wx - cam.x) * nx + (wz - cam.z) * nz;
    if (Math.abs(den) > 1e-4) { const k2 = Math.min(3, Math.max(0.3, ((c.p[0] - cam.x) * nx + (c.p[2] - cam.z) * nz) / den)); wx = cam.x + (wx - cam.x) * k2; wz = cam.z + (wz - cam.z) * k2; wy = cam.y + (wy - cam.y) * k2; }
    wx -= c.p[0]; wz -= c.p[2];
    const x = (wx * right[0] + wz * right[1]) / sx - p.x, y = (wy + 0.03) / sy - hipY;
    return [x * Math.cos(-tr) - y * Math.sin(-tr), x * Math.sin(-tr) + y * Math.cos(-tr)];
  };
  let a = local(-0.12), b = local(0.12);
  if (a[0] > b[0]) [a, b] = [b, a];                       // a = left-most (screen), b = right-most
  if (side) { a = b = local(0); }
  const solve = (t: [number, number], s: number, shx: number, st: number): Arm => {
    const [u, e] = ik(s * t[0], t[1], s * shx, SK.SY * p.tsy + p.sh, SK.UA * st, SK.FA * st, side ? -1 : 1); return [u, e, 0];
  };
  const hL = solve(a, side ? 1 : -1, side ? -0.025 : -SK.SX, p.stL), hR = solve(b, 1, side ? 0.02 : SK.SX, p.stR);
  p.aL = blendArm(p.aL, hL, k); p.aR = blendArm(p.aR, hR, k); p.hL = p.hR = 'fist';
}

/** ENGINE v1.1 CARRY: a carried basket never goes into the floor. If the hanging hand would put the basket bottom (hand - 0.34,
 *  same point as camera.charPts basket) below 2 cm, the carrying arm bends (2-bone IK) to lift the hand just enough. */
function applyCarry(p: Pose, c: PersonP, view: View, S: number) {
  const side = view === 'side', sy = S * p.sq, tr = -p.lean + p.tilt;
  const drop = (l: Leg) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const rot = (x: number, y: number, a: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const shx = side ? 0.02 : SK.SX, shY = SK.SY * p.tsy + p.sh, a = p.aR, st = p.stR;
  // FK of the right hand (hip-relative, same as camera.charPts)
  const sh = rot(shx, shY, tr); let ang = tr + a[0];
  const el = rot(0, -SK.UA * st, ang); ang += a[1];
  const wr = rot(0, -SK.FA * st, ang); ang += a[2];
  const hd = rot(0, -0.035, ang);
  const hx = sh[0] + el[0] + wr[0] + hd[0], hy = hipY + sh[1] + el[1] + wr[1] + hd[1];
  const need = 0.34 + (0.02 - c.p[1]) / sy;
  if (hy >= need) return;
  // target wrist point in the torso frame, relative to the hips
  const ty = need + 0.035 - hipY, t = rot(hx, ty, -tr);
  const [u, e] = ik(t[0], t[1], shx, shY, SK.UA * st, SK.FA * st, side ? -1 : 1);
  p.aR = [u, e, 0];
}

function viseme(f: number, s: number): Vis {
  const k = Math.floor((f + s * 5) / 3), h = hash(k * 7.13 + s);
  if (Math.floor((f + s * 11) / 3) % 6 === 5) return 'M';
  return h < 0.12 ? 'M' : h < 0.55 ? 'A' : h < 0.8 ? 'E' : 'O';
}
/** per-person acting seed (blink phase, glances, punch side) */
const poseSeed = (c: PersonP) => c.seed ?? (c.who.length * 1.37 + c.p[0] * 3.1 + c.p[2] * 1.7);
export function computePose(c: PersonP, f: number, view: View, dir: number, cam?: THREE.Vector3): Pose {
  f = c.clock ?? f;
  const L = LOOKS[c.who], s = poseSeed(c);
  const ctx: Ctx = {f, t: f / 30, lf: c.lf ?? f, s, view, pace: c.pace ?? 1.45, dir, pointUp: !!c.pointUp, scale: L.scale ?? 1, stride: c.stride};
  const wm = (a: ActName): ActName => a === 'walk' && (c.walkStyle === undefined || c.walkStyle === 'hop') ? 'hopWalk' : a, actN = wm(c.act ?? 'idle');   // STUDIO V3: hop is the default walk
  // NOODLE 2.0 'stride' (chars/stride.ts): idle pose + the stride's legs / arms / hips (standing still = the idle pose); other bodies or no
  // path source = the classic walk
  const strideOn = c.walkStyle === 'stride' && c.act === 'walk' && isNoodle(c.model, c.who) && hasStrideSource();
  let p = strideOn ? idle(ctx) : ACTS[actN](ctx); p.expr = c.expr ?? 'neutral';
  if (strideOn) { p.look = 0; applyStride(p, {who: c.who, pos: c.p, f, view, dir, cam, SK: SK as any, S: L.scale ?? 1, stride: c.stride}); }
  if (c.from && (c.k ?? 1) < 1) {
    const q = ACTS[wm(c.from.act)]({...ctx, lf: 999}); q.expr = c.from.expr ?? p.expr;
    p = blend(q, p, sm(c.k ?? 1));
  }
  const rctx = {pos: c.p, cam: cam ? {x: cam.x, y: cam.y, z: cam.z} : undefined, S: L.scale ?? 1, dir, yawOff: c.bodyYaw};
  if (c.beats) {
    const lg = p.gy !== undefined ? [...p.lL, ...p.lR] : null, ag = p.hang ? [...p.aL, ...p.aR] : null;
    applyBeats(p, c.beats, f, s, view, SK, rctx);   // STUDIO V5 (before gaze / punch / jump, which layer on top)
    if (lg && [...p.lL, ...p.lR].some((v, i) => Math.abs(v - lg[i]) > 1e-6)) { p.gy = undefined; p.fg = undefined; p.hx = undefined; }   // a key took the legs: back to the ground solve
    if (ag && [...p.aL, ...p.aR].some((v, i) => Math.abs(v - ag[i]) > 1e-6)) p.hang = undefined;   // a key took the arms: NoodleHero hangs them itself
  }
  if (c.talk) {   // STUDIO V5: real lip sync from the voice when the video registered mouth cues (chars/lipsync.ts); else the old random shapes
    const lv = lipVis(f), on = lv === null || voiceActive(f);
    p.vis = lv ?? viseme(f, s); p.mv = lipShape(f) ?? undefined; p.jaw = jawAt(f);
    if (on) { p.hd += 0.03 * Math.sin(f * 0.37 + s); p.hy += 0.005 * Math.abs(Math.sin(f * 0.5 + s)); p.brow += 0.012 * Math.pow(pos(Math.sin(f * 0.21 + s)), 3); }
  }
  if (c.hold && cam) applyGrip(p, c, view, dir, cam, L.scale ?? 1);
  if (c.basket && !c.hold) applyCarry(p, c, view, L.scale ?? 1);
  if (c.legs === 'sitDangle' && actN !== 'sitDangle') { const q = sitDangle(ctx); p.lL = q.lL; p.lR = q.lR; }   // STUDIO V3: seated legs under another act
  const sitA = actN === 'sitDangle' || c.legs === 'sitDangle'; if (c.sit || sitA) { if (!sitA) { if (view === 'side') { p.lL = [-1.45, 1.4, 0, 0]; p.lR = [-1.4, 1.35, 0, 0]; } else { p.lL = [0.16, 0, 0, 0.82]; p.lR = [0.16, 0, 0, 0.82]; } }
    // FACES: hips stay on the chair seat (0.5 m) with the short legs dangling, independent of leg length
    const dr = (l: Leg) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH; p.y += (c.seatH ?? SEAT_HIP) - Math.max(dr(p.lL), dr(p.lR)); }
  // FACES: gaze -> pupils + 3/4 turn + head roll (RC: 7/10 faces look off-lens toward the partner/object, heads tilt 5-15 deg)
  if (view !== 'side') {
    let g: number | null = null;
    if (c.gaze === 'cam') g = 0;
    else if (c.gaze && cam) { const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]), dx = (c.gaze[0] - c.p[0]) * Math.cos(yaw) - (c.gaze[2] - c.p[2]) * Math.sin(yaw);
      g = cl(dx / 0.9, -1, 1) * dir * (view === 'back' ? -1 : 1); }
    const a = c.from && (c.k ?? 1) < 1 ? sm(c.k ?? 1) : 1;
    if (g !== null) { p.look = lerp(p.look, g, a); p.turn = lerp(p.turn, 0.55 * g, a); p.hd += -0.13 * g + (c.gaze === 'cam' ? 0.05 * (hash(s) - 0.5) : 0); }
    else { const d0 = hash(s * 1.9) > 0.5 ? 1 : -1; p.turn += 0.22 * d0; p.look += 0.35 * d0; p.hd += -0.05 * d0; }   // never dead-front symmetric
  }
  if (c.listen) applyListen(p, c.listen, f, s, view, rctx);   // STUDIO V5 (after gaze: the nod / tilt / glance ride on the gaze)
  if (c.look !== undefined) p.look = c.look;
  if (c.turn !== undefined) p.turn = c.turn;
  if (c.sweat) p.sweat = 1;
  // STUDIO V3.1 acting layer: every act blinks and carries a slow head-tilt micro-motion (nobody ever looks frozen), the reaction
  // punch is a 12-frame body squash/stretch + arm throw + head snap, and an optional nervous tremble rides on an active sweatDrop.
  if (actN !== 'lieDown') { p.blink = p.blink || blinkAt(f, s); p.hd += 0.016 * Math.sin(TAU * f / 81 + s * 1.3) + 0.009 * Math.sin(TAU * f / 57 + s * 0.7); }
  applyPunch(p, f, c.punch, s, view, !!c.hold || !!c.basket);
  applyJump(p, f, c.jump, view, !!c.hold || !!c.basket); applyImpact(p, f, c.impact, s, view);   // STUDIO V4 C4 (unset = no-op)
  const tr = c.tremble === true ? 1 : typeof c.tremble === 'number' ? c.tremble : 0;
  if (tr > 0 && fxOn(c.fx, 'sweatDrop', f)) { p.x += 0.0035 * tr * (Math.sin(f * 2.9 + s) + 0.5 * Math.sin(f * 4.7)); p.hd += 0.014 * tr * Math.sin(f * 3.7 + s * 2); p.tsy += 0.004 * tr * Math.sin(f * 5.3); }
  return p;
}
/** STUDIO V3.1: piecewise smooth keys [frame, value] */
const keyAt = (K: [number, number][], d: number) => { for (let i = 1; i < K.length; i++) if (d <= K[i][0]) return lerp(K[i - 1][1], K[i][1], sm((d - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
export const PUNCH_LEN = 12;
const PUNCH_SQ: [number, number][] = [[0, 1], [2, 0.86], [5, 1.14], [8, 0.95], [10, 1.02], [12, 1]];          // squash (anticipation) -> stretch -> damped settle
const PUNCH_ARM: [number, number][] = [[0, 0], [1, 0.25], [3, 1], [6, 0.7], [12, 0]];                          // arms thrown out, then fall back
const PUNCH_TILT: [number, number][] = [[0, 0], [2, 1], [4, 1.1], [7, -0.25], [10, 0.08], [12, 0]];            // head-tilt snap with a rebound
/** frames since the latest active punch trigger (0..PUNCH_LEN), or -1 */
export function punchPhase(f: number, trigger?: number | number[]): number {
  if (trigger === undefined) return -1; let d = -1;
  for (const t of Array.isArray(trigger) ? trigger : [trigger]) { const x = f - t; if (x >= 0 && x < PUNCH_LEN) d = x; }
  return d;
}
/** STUDIO V3.1 reaction punch body acting (pose level, so the camera's framing sees it too). Volume-preserving squash/stretch about the feet. */
function applyPunch(p: Pose, f: number, trigger: number | number[] | undefined, s: number, view: View, held: boolean) {
  const d = punchPhase(f, trigger); if (d < 0) return;
  const sq = keyAt(PUNCH_SQ, d), thr = keyAt(PUNCH_ARM, d), tilt = keyAt(PUNCH_TILT, d), hs = hash(s * 2.3) > 0.5 ? 1 : -1;
  p.sq *= sq; p.y += 0.05 * pos(sq - 1) / 0.14; p.hd += 0.2 * hs * tilt; p.brow += 0.02 * thr; p.tq *= 1 + 0.5 * (sq - 1);   // V4 C4: Capsule torso follows
  if (held) return;
  if (view === 'side') { p.aL = [p.aL[0] + 0.9 * thr, p.aL[1] + 0.3 * thr, p.aL[2]]; p.aR = [p.aR[0] + 1.15 * thr, p.aR[1] + 0.2 * thr, p.aR[2]]; }
  else { p.aL = [p.aL[0] + 1.0 * thr, p.aL[1] + 0.35 * thr, p.aL[2]]; p.aR = [p.aR[0] + 1.1 * thr, p.aR[1] + 0.3 * thr, p.aR[2]]; }
  if (thr > 0.35) p.hL = p.hR = 'open';
}
// ---- STUDIO V4 C4: squash-and-stretch hooks (pose level, both tiers; the Capsule Hero torso also reads p.tq) ----
const trig = (f: number, t: number | number[] | undefined, len: number) => {
  if (t === undefined) return -1; let d = -1; for (const x of Array.isArray(t) ? t : [t]) { const q = f - x; if (q >= 0 && q < len) d = q; } return d;
};
const crouchLegs = (p: Pose, c: number, view: View) => {
  if (c <= 0) return;
  if (view === 'side') for (const k of ['lL', 'lR'] as const) { const l = p[k]; p[k] = [l[0] + 0.5 * c, l[1] - 1.0 * c, l[2] + 0.5 * c, l[3]]; }
  else for (const k of ['lL', 'lR'] as const) { const l = p[k]; p[k] = [l[0] + 0.05 * c, l[1], l[2], Math.max(l[3], 0.32 * c)]; }   // front: knees toward the camera = the hips drop (ground solve)
};
import {ACTION_STYLE} from '../chars/actionStyle';   // video-wide jump / squash / hit size (leaf module: see there)
export {ACTION_STYLE};
const sqK = (v: number) => 1 + (v - 1) * ACTION_STYLE.squash;
export const JUMP_LEN = 26;
const JUMP_SQ: [number, number][] = [[0, 1], [4, 0.85], [6, 0.88], [8, 1.16], [12, 1.05], [16, 1], [18, 1.08], [20, 0.8], [23, 1.04], [26, 1]];
const JUMP_TQ: [number, number][] = [[0, 1], [4, 0.9], [8, 1.08], [12, 1], [19, 1], [20, 0.88], [23, 1.03], [26, 1]];
const JUMP_CR: [number, number][] = [[0, 0], [4, 0.8], [6, 0.55], [8, 0], [18, 0], [20, 0.85], [25, 0], [26, 0]];
const JUMP_ARM: [number, number][] = [[0, 0], [4, -0.25], [8, 1.15], [14, 0.8], [18, 0.35], [20, 0.55], [26, 0]];
const JUMP_AIR = [7, 19];   // airborne frames (y > 0); touch-down + squash peak = trigger + 20
function applyJump(p: Pose, f: number, t: number | number[] | undefined, view: View, held: boolean) {
  const d = trig(f, t, JUMP_LEN); if (d < 0) return;
  p.sq *= sqK(keyAt(JUMP_SQ, d)); p.tq *= sqK(keyAt(JUMP_TQ, d)); crouchLegs(p, keyAt(JUMP_CR, d), view);
  const u = (d - JUMP_AIR[0]) / (JUMP_AIR[1] - JUMP_AIR[0]); if (u > 0 && u < 1) { p.y += ACTION_STYLE.jumpH * 4 * u * (1 - u); p.lookY += 0.012 * Math.sin(Math.PI * u); p.brow += 0.012; }
  if (held) return; const a = keyAt(JUMP_ARM, d);
  p.aL = [p.aL[0] + 0.95 * a, p.aL[1] + 0.3 * Math.abs(a), p.aL[2]]; p.aR = [p.aR[0] + 0.95 * a, p.aR[1] + 0.3 * Math.abs(a), p.aR[2]];
}
export const IMPACT_LEN = 16;
const IMP_SQ: [number, number][] = [[0, 0.8], [2, 0.83], [5, 1.1], [8, 0.96], [11, 1.02], [16, 1]];   // peak ON the trigger frame (= the hitStop frame)
const IMP_TQ: [number, number][] = [[0, 0.84], [3, 1.07], [7, 0.98], [16, 1]];
const IMP_CR: [number, number][] = [[0, 0.55], [3, 0.35], [9, 0], [16, 0]];
const IMP_KNOCK: [number, number][] = [[0, 1], [3, -0.3], [7, 0.1], [11, 0], [16, 0]];
function applyImpact(p: Pose, f: number, t: number | number[] | undefined, s: number, view: View) {
  const d = trig(f, t, IMPACT_LEN); if (d < 0) return;
  const k = keyAt(IMP_KNOCK, d), hs = hash(s * 4.1) > 0.5 ? 1 : -1;
  p.sq *= sqK(keyAt(IMP_SQ, d)); p.tq *= sqK(keyAt(IMP_TQ, d)); crouchLegs(p, keyAt(IMP_CR, d), view);
  const im = ACTION_STYLE.impact; p.hd += 0.14 * hs * k * Math.min(im, 2); p.x += 0.025 * hs * k * (im > 1 ? im * 2 : im); p.brow -= 0.01 * pos(k);
}
/** STUDIO V4 C4: eyebrow mood at frame f -> {k, from, t} (t = 0..1 blend from `from` to `k`); null = the expression's brows */
export function browMoodAt(b: PersonP['brows'], f: number): {k: BrowMood; from: BrowMood; t: number} | null {
  if (!b) return null; if (typeof b === 'string') return {k: b, from: b, t: 1};
  const t = sm((f - b.at) / 5); return f < b.at && !b.from ? null : {k: b.k, from: b.from ?? b.k, t: b.from ? t : 1};
}
/** card-rig brow texture for a mood (the card has the 6 classic brow shapes) */
export const BROW_CARD: Record<BrowMood, (typeof EXPR)[Expr]['b']> = {
  raised: 'high', furrow: 'angry', worried: 'worried', sad: 'worried', skeptic: 'smirk', flat: 'flat', happy: 'up',
};
/** card rig: brow texture for the mood at f (snaps half-way through the blend), else the expression's */
const cardBrow = (b: PersonP['brows'], f: number, dflt: (typeof EXPR)[Expr]['b']) => { const m = browMoodAt(b, f); return m ? BROW_CARD[m.t >= 0.5 ? m.k : m.from] : dflt; };
/** acts with travel / big body motion: no idle micro-breathing on the Capsule */
const MOVING = new Set<ActName>(['walk', 'hopWalk', 'tiredWalk', 'push', 'pull', 'bounce', 'cheer', 'panic', 'wave']);
/** STUDIO V3.1: is fx kind `k` showing at frame f (same timing as fxParts, without the pop-out tail) */
function fxOn(fx: PersonP['fx'], k: FxKind, f: number) {
  return (fx === undefined ? [] : Array.isArray(fx) ? fx : [fx]).some((r) => { const q = typeof r === 'string' ? {k: r} as FxSpec : r, d = f - (q.at ?? 0);
    return q.k === k && d >= 0 && (q.dur === undefined || d < q.dur); });
}

const SEAT_HIP = 0.5;   // chair seat (street.tsx: top at 0.47) + cushion of the body sack

// ---------- rendering ----------
const NOINK = 3;
const unit = new THREE.PlaneGeometry(1, 1);
const blobGeo = new THREE.CircleGeometry(1, 28);
const blobMat = new THREE.MeshBasicMaterial({color: '#000', transparent: true, opacity: 0.26, depthWrite: false});
const mats = new Map<string, THREE.MeshBasicMaterial>();
const TINT = new THREE.Color('#ffffff');
const FAR = 0.74;
/** FACES: heads + face layers take only FACE_LIT of the scene tint (RC faces stay white in every light) */
const FACE_LIT = 0.2, WHITE = new THREE.Color('#ffffff');
const isFace = (k: string) => /^(head|eyes|brows|mouth|acc)/.test(k);
const tintOf = (m: THREE.MeshBasicMaterial, k: string) => { const far = k.endsWith('#far'); if (isFace(k)) m.color.copy(WHITE).lerp(TINT, FACE_LIT).multiplyScalar(far ? 0.93 : 1); else m.color.copy(TINT).multiplyScalar(far ? FAR : 1); };
/** global light tint of all characters (mood: warm store -> blue night) */
export function setCharTint(c: THREE.Color) { TINT.copy(c); mats.forEach((m, k) => tintOf(m, k)); setCapsuleTint(c); }
/** FACE-AGENT: head + hat cards get the per-frame face light (faceLight.ts): head-centred texture frame, head radii, hat brim */
const BRIM: Record<string, {y: number; R: number}> = {fedora: {y: 0.58, R: 1.42}, boater: {y: 0.58, R: 1.34}, cap: {y: 0.36, R: 1.28}, cloche: {y: 0.32, R: 1.15}, slouch: {y: 0.58, R: 1.5}, police: {y: 0.58, R: 0.95}};   // V3.5: + slouch / police
function faceDims(p: PartTex): FaceDims | null {
  const m = /^(head|hat):([a-z0-9]+):(front|side|back)(\|inkM)?$/.exec(p.key); if (!m) return null;   // v17: mirrored rigs (|inkM) get the face light too
  const who = m[2] as Who, L = LOOKS[who], k = L.headK ?? 1, S = SHAPES[who];
  const brim = m[1] === 'head' && L.hat && m[3] !== 'back' ? BRIM[L.hat] : undefined;
  return {w: p.w, h: p.h, ax: p.ax, ay: p.ay, rx: SK.RX * k * S.w, ry: SK.RY * k * S.h, kind: m[1] as 'head' | 'hat', brim};
}
function mat(p: PartTex, far = false) {
  const k = p.key + (far ? '#far' : ''); let m = mats.get(k);
  if (!m) {
    const fd = faceDims(p);   // FACE-AGENT
    m = fd ? faceMaterial(p.tex, fd, !isFace(k)) as unknown as THREE.MeshBasicMaterial
      : new THREE.MeshBasicMaterial({map: p.tex, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, toneMapped: !isFace(k)});   // FACES: toneMapped off -> no tone-map grey on white faces
    tintOf(m, k); mats.set(k, m);
  }
  return m;
}
const Part: React.FC<{p: PartTex; x?: number; y?: number; z?: number; sx?: number; sy?: number; far?: boolean}> = ({p, x = 0, y = 0, z = 0, sx = 1, sy = 1, far}) =>
  <mesh geometry={unit} material={mat(p, far)} position={[(p.w / 2 - p.ax) * sx + x, (p.ay - p.h / 2) * sy + y, z]} scale={[p.w * sx, p.h * sy, 1]} layers={NOINK} frustumCulled={false} />;
const IF: React.FC<{t: InkFill; sy?: number; far?: boolean; z?: number}> = ({t, sy = 1, far, z = 0}) => <><Part p={t.ink} sy={sy} far={far} z={z} /><Part p={t.fill} sy={sy} far={far} z={z + 0.0015} /></>;

const ZT: Record<View, {lL: number; lR: number; body: number; aL: number; aR: number; head: number}> = {
  front: {lL: 0, lR: 0.0004, body: 0.012, aL: 0.02, aR: 0.026, head: 0.036},
  side: {lL: -0.009, lR: 0.004, body: 0.012, aL: -0.004, aR: 0.026, head: 0.036},
  back: {lL: 0, lR: 0.0004, body: 0.012, aL: 0.003, aR: 0.006, head: 0.036},
};

/** STUDIO V3.1 reactionPunch: uniform scale layer of the punch, 12 frames: 1.0 -> 1.08 (f3) -> 0.98 (f7) -> 1.0. The physical part
 *  (squash/stretch, arm throw, head snap) lives in the pose (applyPunch), so a punch is never just a scale pop. */
export function reactionPunch(f: number, trigger?: number | number[]): number {
  const d = punchPhase(f, trigger); return d < 0 ? 1 : keyAt([[0, 1], [3, 1.08], [7, 0.98], [12, 1]], d);
}
export type FxSpec = {k: FxKind; at?: number; dur?: number};
/** STUDIO V3 head overlays (children of the head group): pop-in at `at`, optional `dur` then pop-out. Deterministic in f. */
function fxParts(list: (FxSpec | FxKind)[], f: number, hk: number, rx: number, ry: number, hatUp: number, zl: number, sgn = 1): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  list.forEach((raw, i) => {
    const s = typeof raw === 'string' ? {k: raw} as FxSpec : raw, d = f - (s.at ?? 0); if (d < 0) return;
    if (s.dur !== undefined && d >= s.dur + 4) return;
    const io = (s.dur !== undefined ? 1 - sm((d - s.dur) / 4) : 1) * Math.max(0.001, backOut(d / 6));
    if (s.k === 'sweatDrop') {   // STUDIO V3.1: ONE sleek drop forms at the temple, slides down the head contour, fades, re-forms (36-frame loop)
      const u = (d % 36) / 36, form = sm(u / 0.15), fade = 1 - sm((u - 0.8) / 0.2), sl = sm(cl((u - 0.12) / 0.7));
      const yy = ry * (0.5 - 0.62 * sl), xx = sgn * rx * 0.9 * Math.sqrt(Math.max(0, 1 - (yy / ry) ** 2)), g = hk * 0.62 * io * form * fade + 0.0001, st = 1 + 0.25 * sl;
      out.push(<group key={`fx${i}`} position={[xx, yy, 0.01 * zl]} rotation={[0, 0, sgn * 0.5 * (yy / ry)]}><Part p={fxTex('sweatDrop')} sx={g / Math.sqrt(st)} sy={g * st} /></group>);
    } else if (s.k === 'bandage') {   // Short #8: one tiny white plaster on the forehead (static, tilted)
      const g = hk * 0.8 * io;
      out.push(<group key={`fx${i}`} position={[sgn * rx * 0.3, ry * 0.5, 0.012 * zl]} rotation={[0, 0, sgn * 0.3]}><Part p={fxTex('bandage')} sx={g} sy={g} /></group>);
    } else if (s.k === 'steamEars') {   // Short #8: three steam puffs per ear rise, grow and vanish (28-frame loop, staggered)
      [-1, 1].forEach((sd) => [0, 1, 2].forEach((j) => {
        const u = ((d / 28) + j / 3 + (sd > 0 ? 0.17 : 0)) % 1, g = hk * io * (0.35 + 0.55 * u) * (1 - sm(cl((u - 0.72) / 0.28))) + 0.0001;
        out.push(<group key={`fx${i}_${sd}_${j}`} position={[sd * (rx * 1.02 + 0.05 * u + 0.025 * Math.sin(u * 7 + j * 2)), ry * 0.05 + 0.34 * u, 0.011 * zl]}><Part p={fxTex('steamEars')} sx={g} sy={g} /></group>);
      }));
    } else if (s.k === 'redFace') {
      const g = hk * (0.3 + 0.7 * sm(d / 7)) * (1 + 0.015 * Math.sin(d * 0.5));
      out.push(<Part key={`fx${i}`} p={fxTex('redFace')} z={0.0008 * zl} sx={g} sy={g} />);
    } else if (s.k === 'shockLines') {
      const g = hk * io * (1 + 0.07 * (Math.floor(d / 2) % 2));
      out.push(<Part key={`fx${i}`} p={fxTex('shockLines')} y={ry * 1.02 + 0.03 + hatUp} z={0.011 * zl} sx={g} sy={g} />);
    } else {
      const g = hk * io, y = ry * 1.08 + hatUp + 0.14 * sm(d / 8) + 0.012 * Math.sin(d * 0.25);
      out.push(<group key={`fx${i}`} position={[rx * 0.78, y, 0.011 * zl]} rotation={[0, 0, 0.12 * Math.sin(d * 0.3) + 0.12]}><Part p={fxTex(s.k)} sx={g} sy={g} /></group>);
    }
  });
  return out;
}
type CharArgs = {c: PersonP; f: number; cam: THREE.Vector3; vel?: THREE.Vector3 | null};
/** NOODLE 2.0: the body is built with this person's skeleton (a Noodle gets NOODLE_SK swapped into SK while it is built; everyone else
 *  runs unchanged). characterBody uses no hooks, so calling it as a plain function is safe. */
export const Character: React.FC<CharArgs> = (a) => withSkel(SK, a.c.model, a.c.who, () => characterBody(a));
const characterBody = ({c, f, cam, vel}: CharArgs): React.ReactElement => {
  f = c.clock ?? f;
  const acc = c.accessories ?? {}, L = LOOKS[c.who], S = L.scale ?? 1, hk = L.headK ?? 1, big = !!L.bigArms;
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);
  // ---- view from motion relative to the camera: across = side view (facing the way it moves), toward = front, away = back
  let view: View = c.view && c.view !== 'auto' ? c.view : 'front', dir = c.dir ?? 1;
  const sp = vel ? Math.hypot(vel.x, vel.z) : 0;
  if (vel && sp > 0.0015) {
    const vx = (vel.x * Math.cos(yaw) - vel.z * Math.sin(yaw)) / sp, vz = (vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw)) / sp;
    if (!c.view || c.view === 'auto') view = Math.abs(vx) > 0.6 ? 'side' : vz >= 0 ? 'front' : 'back';
    if (c.dir === undefined) dir = vx >= 0 ? 1 : -1;
  }
  if (view !== 'side' && c.dir === undefined) dir = 1;
  const p = computePose(c, f, view, dir, cam);
  const side = view === 'side', back = view === 'back', sg = side ? 1 : -1, Z = ZT[view];
  setInkFlip(dir);   // LINE-AGENT: mirrored rigs (dir < 0) get textures whose heavy ink side stays at the screen lower-right
  // ---- textures (cached)
  const thigh = limbTex('leg', SK.T), shin = limbTex('shin', SK.S),   /* SHAPE: tapered lower segments */ foot = footTex(side ? 'side' : 'front', L.shoe ?? '#2a1d1a', L.outfit === 'dress');
  const ua = limbTex(big ? 'bigU' : 'arm', SK.UA, FACE), fa = limbTex(big ? 'bigF' : 'fore', SK.FA, FACE);
  const ex = EXPR[p.expr], eyeK = p.blink && ex.e !== 'closed' && ex.e !== 'happy' ? (ex.e === 'wink' ? 'wink' : 'blink') : ex.e;
  // ---- ground solve: the lower foot stays on the floor
  const drop = (l: Leg) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const torsoRot = -p.lean + p.tilt;
  const leg = (l: Leg, s: number, x: number, z: number, far: boolean) => (
    <group position={[x, 0, z]} rotation={[0, 0, s * l[0]]}>
      <IF t={thigh} sy={1 - l[3]} far={far} />
      <group position={[0, -SK.T * (1 - l[3]), 0]} rotation={[0, 0, s * l[1]]}>
        <IF t={shin} far={far} />
        <group position={[0, -SK.S, 0]} rotation={[0, 0, -s * (l[0] + l[1]) + s * l[2]]}><IF t={foot} far={far} z={0.0002} /></group>
      </group>
    </group>);
  const arm = (a: Arm, s: number, x: number, z: number, far: boolean, st: number, hand: HandK, basket: boolean) => {
    const ht = handTex(hand, big, FACE), comp = -(torsoRot + s * (a[0] + a[1] + a[2]));
    return (
      <group position={[x, SK.SY * p.tsy + p.sh, z]} rotation={[0, 0, s * a[0]]}>
        <IF t={ua} sy={st} far={far} />
        <group position={[0, -SK.UA * st, 0]} rotation={[0, 0, s * a[1]]}>
          <IF t={fa} sy={st} far={far} />
          <group position={[0, -SK.FA * st, 0]} rotation={[0, 0, s * a[2]]}>
            <IF t={ht} far={far} z={0.0004} />
            {basket && <group rotation={[0, 0, comp + p.swing]}><Part p={basketTex()} z={-0.0012} far={far} /></group>}
          </group>
        </group>
      </group>);
  };
  const shx = side ? [-0.025, 0.02] : [-SK.SX, SK.SX], hipx = side ? [-0.012, 0.012] : [-SK.HX, SK.HX];
  const turn = side ? 1.15 : p.turn, rx = SK.RX * hk, ry = SK.RY * hk;
  const hat = acc.hat === undefined ? hatTex(c.who, view) : acc.hat === 'none' ? null : headwearTex(c.who, view, acc.hat);
  const outfitL = needsOutfit(c.who, c.outfit) ? outfitTex(c.who, view, c.outfit) : null, torsoAcc = torsoAccTex(c.who, view, !!acc.tie, !!acc.idBadge, acc.neckerchief, acc.paint, acc.chevrons);
  const drip = (f * 0.004) % 0.09, zl = c.zl ?? 1, pk = reactionPunch(f, c.punch);
  const fxl = c.fx === undefined ? [] : Array.isArray(c.fx) ? c.fx : [c.fx];
  const piv = p.pv * hipY * S * p.sq, sr = Math.sin(p.rz);   // STUDIO V3: root roll about feet (pv 0) or hips (pv 1)
  // STUDIO V4 C3: soft contact AO that follows hop / jump lift + squash (opt-in); default = the old flat blob
  const seated = !!c.sit || c.act === 'sitDangle' || c.legs === 'sitDangle';
  const blobEl = contactAOActive() ? <PersonContactAO S={S} lift={seated ? 0 : Math.max(0, p.y) * S} sq={p.sq} sx={p.sx} lying={Math.abs(sr)} />
    : <mesh geometry={blobGeo} material={blobMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} scale={[0.27 * S, 0.15 * S, 1]} />;
  if (isNoodle(c.model, c.who)) {   // NOODLE 2.0 hero (opt-in: setCharModel('noodle') / setNoodleHero(who) / PersonP.model 'noodle'); SK = NOODLE_SK here
    setInkFlip(1);   // the Noodle mirrors its own cards; the mouth texture is built un-mirrored
    const bs = c.seed ?? (c.who.length * 1.37 + c.who.charCodeAt(0) * 0.113 + c.who.charCodeAt(c.who.length - 1) * 0.071);
    const lid = c.act === 'lieDown' ? 0 : capsuleBlink(f, bs);
    // NOODLE stride: contrapposto stays off while stepping / settling and eases in after the stop (strideStance)
    const sst = c.walkStyle === 'stride' && c.act === 'walk' ? strideStance(c.who, f, S, c.stride) : null;
    const moving = (sst !== null ? sst <= 0 : MOVING.has(c.act ?? 'idle') || sp > 0.0015) || punchPhase(f, c.punch) >= 0 || trig(f, c.jump, JUMP_LEN) >= 0 || trig(f, c.impact, IMPACT_LEN) >= 0;
    const stance = moving || seated || c.act === 'lieDown' || !!c.legs || Math.abs(sr) > 0.1 ? 0 : sst ?? 1;   // contrapposto only when standing still
    // cowlick lag: how the head angle / height moved over the last 8 frames
    const A = (q: Pose) => -q.lean + q.tilt + q.hd + q.rz + 0.35 * q.turn, Y = (q: Pose) => q.y + q.hy + q.sh * 0.6;
    let lagA = 0, lagY = 0;
    for (const [k, w] of [[2, 0.4], [4, 0.3], [6, 0.2], [8, 0.1]]) { const q = computePose(c, Math.max(0, f - k), view, dir, cam); lagA += w * (A(q) - A(p)); lagY += w * (Y(q) - Y(p)); }
    const bm = browMoodAt(c.brows, f);
    const nEl = <NoodleHero who={c.who} p={p} L={L} f={f} seed={bs} view={view} dir={dir} yaw={yaw + (c.bodyYaw ?? 0)} pos={c.p} pk={pk} zl={zl} Part={Part}
      eyeK={ex.e} lid={lid} blink={p.blink} mouth={mouthTex(ex.m, p.vis, c.face?.crisp)} mouthK={ex.m} brow={bm ? bm.k : ex.b} browFrom={bm ? bm.from : undefined} browT={bm ? bm.t : undefined}
      showFace={!back} headFx={<>{p.sweat > 0.5 && !back && <Part p={sweatTex()} x={rx * 0.92} y={ry * 0.45 - drip} z={0.008} />}{!back && fxl.length > 0 && fxParts(fxl, f, hk * 0.75, rx, ry, 0.05, zl, side || turn >= 0 ? 1 : -1)}</>}
      sway={noodleSway(lagA, lagY, sp, side, f, bs)} stance={stance} basket={c.basket ? basketTex() : null} />;
    return <group><group position={c.p} rotation={[0, yaw + (c.bodyYaw ?? 0), 0]}>{blobEl}</group>{nEl}</group>;
  }
  if (modelOf(c.model, c.who) === 'clerk') {   // the Clerk: tall, long coat, cyan glasses; SK = CLERK_SK here
    setInkFlip(1);
    const bs = c.seed ?? (c.who.length * 1.37 + c.who.charCodeAt(0) * 0.113 + c.who.charCodeAt(c.who.length - 1) * 0.071), bm = browMoodAt(c.brows, f);
    const cEl = <ClerkHero p={p} L={L} f={f} view={view} dir={dir} yaw={yaw + (c.bodyYaw ?? 0)} pos={c.p} pk={pk} zl={zl} Part={Part} eyeK={ex.e} lid={c.act === 'lieDown' ? 0 : capsuleBlink(f, bs)} blink={p.blink}
      mouth={mouthTex(ex.m, p.vis, c.face?.crisp)} mouthK={ex.m} brow={bm ? bm.k : ex.b} browFrom={bm ? bm.from : undefined} browT={bm ? bm.t : undefined} showFace={!back}
      held={c.held === 'tag' ? c.heldK ?? 1 : 0} headFx={!back && fxl.length > 0 ? fxParts(fxl, f, hk * 0.75, rx, ry, 0.03, zl, side || turn >= 0 ? 1 : -1) : null} />;
    return <group><group position={c.p} rotation={[0, yaw + (c.bodyYaw ?? 0), 0]}>{blobEl}</group>{cEl}</group>;
  }
  if (useCapsule(c.model)) {   // STUDIO V4 Capsule Hero (opt-in: setCharModel('capsule') / PersonP.model); default = the cut-out cards below
    const hatOn = acc.hat === undefined ? !!L.hat : acc.hat !== 'none';
    // STUDIO V4 C4 micro-acting: own blink schedule (2.5-5 s, 3-4 frames with half-lid in / out), 0.8 Hz breathing when stationary, mood brows
    const bs = c.seed ?? (c.who.length * 1.37 + c.who.charCodeAt(0) * 0.113 + c.who.charCodeAt(c.who.length - 1) * 0.071);   // stable while walking
    const lid = c.act === 'lieDown' ? 0 : capsuleBlink(f, bs), openEye = ex.e === 'dot' || ex.e === 'wide' || ex.e === 'lid';
    const capEyeK = ex.e === 'closed' || ex.e === 'happy' ? ex.e : lid >= 0.7 ? (ex.e === 'wink' ? 'wink' : 'blink') : lid >= 0.25 && openEye ? 'half' : ex.e;
    const moving = MOVING.has(c.act ?? 'idle') || sp > 0.0015 || punchPhase(f, c.punch) >= 0 || trig(f, c.jump, JUMP_LEN) >= 0 || trig(f, c.impact, IMPACT_LEN) >= 0, still = moving ? 0 : 1;
    const bm = browMoodAt(c.brows, f);
    const capEl = <CapsuleHero p={p} L={L} shape={SHAPES[c.who]} SK={SK} f={f} seed={bs} view={view} dir={dir} yaw={yaw + (c.bodyYaw ?? 0)} pos={c.p}
      hipY={hipY} torsoRot={torsoRot} pk={pk} piv={piv} sr={sr} lid={lid} still={still} browFrom={bm ? bm.from : undefined} browT={bm ? bm.t : undefined}
      eyes={eyesTex(capEyeK, p.look * 2.2, c.face?.shine ?? true)} eyeK={capEyeK} mouth={mouthTex(ex.m, p.vis, c.face?.crisp)} brow={bm ? bm.k : ex.b} showFace={!back}
      hatKind={acc.hat === undefined ? (L.hat ?? null) : acc.hat === 'none' ? null : acc.hat} hatCard={hat} glasses={!!(L.glasses || acc.glasses)}
      torsoCards={[outfitL, torsoAcc].filter((x): x is PartTex => !!x)}
      headFx={<>{p.sweat > 0.5 && !back && <Part p={sweatTex()} x={rx * 0.92} y={ry * 0.45 - drip} z={0.008} />}{!back && fxl.length > 0 && fxParts(fxl, f, hk, rx, ry, hatOn ? 0.12 : 0, zl, side || turn >= 0 ? 1 : -1)}</>}
      basket={c.basket ? basketTex() : null} Part={Part} zl={zl} stick={useStick(c.model)} held={c.held === 'tag' ? undefined : c.held} heldK={c.heldK} phonesHop={c.phonesHop} armR={c.armR} armL={c.armL} />;
    setInkFlip(1);   // LINE-AGENT
    return <group><group position={c.p} rotation={[0, yaw + (c.bodyYaw ?? 0), 0]}>{blobEl}</group>{capEl}</group>;
  }
  const el = (   // LINE-AGENT: built while setInkFlip(dir) is active, then reset
    <group position={c.p} rotation={[0, yaw + (c.bodyYaw ?? 0), 0]}>
      {blobEl}
      <group position={[piv * sr, p.hw * S * Math.abs(sr), 0]} rotation={[0, 0, p.rz]} scale={[dir * S * pk * p.sx / Math.sqrt(p.sq), S * pk * p.sq, S * pk]}>
        <group position={[0, hipY, 0]}>
          {leg(p.lL, sg, hipx[0], Z.lL, side)}
          {leg(p.lR, 1, hipx[1], Z.lR, false)}
          <group position={[p.x, 0, 0]} rotation={[0, 0, torsoRot]}>
            <Part p={bodyTex(c.who, view)} z={Z.body} sy={p.tsy} />
            {outfitL && <Part p={outfitL} z={Z.body + 0.002} sy={p.tsy} />}
            {torsoAcc && <Part p={torsoAcc} z={Z.body + 0.004} sy={p.tsy} />}
            {arm(p.aL, sg, shx[0], Z.aL, side, p.stL, p.hL, false)}
            {arm(p.aR, 1, shx[1], Z.aR, false, p.stR, p.hR, !!c.basket)}
            <group position={[0, SK.NECK * p.tsy + p.sh * 0.6 + p.hy, Z.head]} rotation={[0, 0, p.hd]}>
              <group position={[0, SK.HC * hk, 0]}>
                <Part p={headTex(c.who, view)} />
                {/* FACES: 3/4 turn - features slide up to ~0.16 m*turn toward the look side and compress; eyes sit low and close under the brows */}
                {!back && <group position={[(side ? 0.12 : 0.16) * turn * hk, p.lookY * hk, 0.002 * zl]} scale={[hk * (1 - 0.22 * Math.min(1, Math.abs(turn))), hk, 1]}>
                  <Part p={eyesTex(eyeK, p.look * 2.2, c.face?.shine)} x={p.look * 0.024} y={-0.004} z={0.001 * zl} />
                  <Part p={browsTex(cardBrow(c.brows, f, ex.b))} x={p.look * 0.014} y={0.066 + p.brow} z={0.0015 * zl} />
                  <Part p={mouthTex(ex.m, p.vis, c.face?.crisp)} x={p.look * 0.016 + (side ? 0.012 : 0)} y={-0.112} z={0.001 * zl} />
                  <Part p={accTex(c.who)} z={0.002 * zl} />
                  {acc.glasses && !L.glasses && <Part p={glassesTex()} z={0.0025 * zl} />}
                </group>}
                {hat && <Part p={hat} y={p.hat} x={side ? 0.01 : 0} z={0.006 * zl} />}
                {p.sweat > 0.5 && !back && <Part p={sweatTex()} x={rx * 0.92} y={ry * 0.45 - drip} z={0.008} />}
                {!back && fxl.length > 0 && fxParts(fxl, f, hk, rx, ry, hat ? 0.12 : 0, zl, side || turn >= 0 ? 1 : -1)}
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
  setInkFlip(1);   // LINE-AGENT
  return el;
};
