// ENGINE chars/acting: STUDIO V5 POSE-TO-POSE ACTING (opt-in: PersonP.beats; unset = every older Short renders exactly as before).
//
// Why: the looping acts (panic / talk / cheer / tremble) are sine waves at a fixed rate, so hands shake and gestures never land.
// The reference channels act pose-to-pose: the character SNAPS into one strong, readable key pose, then HOLDS it almost still
// while the face + the narration carry the beat. This layer gives every character that grammar:
//   - a key pose library (POSES): readable silhouettes (recoil, clutchHead, facepalm, coverMouth, handsOnHips, pointAt, ...);
//   - every change between keys = anticipation (a small move the other way) -> fast move -> ~12 % overshoot -> settle;
//   - overlapping action: the eyes lead, then the head, then the body, then the shoulders, elbows and hands trail 1-4 frames;
//   - moving holds: once a pose lands it does NOT loop; it only breathes (from the act underneath) and drifts a hair (head tilt);
//   - a blink on every big pose change (the classic cut-the-move-in-half trick);
//   - channels a key does not set stay on the act underneath (walk + react = legs keep walking, arms do the reaction).
//
// Use (stage.ts):   P.push(hero({act: 'idle', beats: beats(f - lf, [[0, 'recoil'], [14, 'clutchHead', {expr: 'worried'}]])}));
//                   or a phrase:  beats(f - lf, REACT.ohNo(0))      (beat times = frames after `at`)
// Everything is a pure function of the frame (deterministic, no clocks / random).
import type {Expr, HandK, View} from './charparts';
import {phraseEnds} from './lipsync';

type Arm = [number, number, number];
type Leg = [number, number, number, number];
/** arm by angles [shoulder, elbow, wrist] (front view: + = outward / up), or a hand target (hip-relative metres, "+x = this arm's side",
 *  solved by 2-bone IK) with optional stretch st (stickman noodle arms) and bend side */
export type ArmSpec = Arm | {ik: [number, number]; st?: number; bend?: 1 | -1};
/** a key pose: every field optional (unset = keep the act underneath). dz = how far the arm sits toward the camera (metres) so the
 *  hands read IN FRONT of the chest (~0.1) or the face (~0.27) on the 3D (stick / capsule) bodies; the 2D card rig ignores it */
export type KeyPose = {
  aL?: ArmSpec; aR?: ArmSpec; arms?: ArmSpec; hL?: HandK; hR?: HandK; hands?: HandK; dzL?: number; dzR?: number; dz?: number;
  lL?: Leg; lR?: Leg; legs?: Leg;
  lean?: number; tilt?: number; hd?: number; hy?: number; sh?: number; tsy?: number; sq?: number; x?: number; y?: number;
  look?: number; lookY?: number; turn?: number; brow?: number; expr?: Expr;
  /** STUDIO V5 world contact: put a hand ON a world point (metres, same space as layout.ts): a door, a cup, a shoulder, a button. The arm
   *  is solved every frame (stretches up to 1.45x, depth toward / away from the camera included), the hand opens (or makes a fist with
   *  grab: true) and the eyes look at the point unless look is set. reach = the hand on the target's side; reachR / reachL force one. */
  reach?: V3W; reachL?: V3W; reachR?: V3W; grab?: boolean;
  /** elbow of a reach: -1 = hangs down (an easy 'here you go' at chest height), 1 = out / up; unset = the old automatic side */
  reachBend?: 1 | -1;
  /** STUDIO V5: point a straight arm AT a world point (a prop, a person, the horizon); aim = the arm on that side, aimR / aimL force one */
  aim?: V3W; aimL?: V3W; aimR?: V3W;
};
type V3W = [number, number, number];
/** per-key timing: d = transition frames (default 8), ease 'snap' (anticipation + overshoot, default) | 'smooth' (slow, no overshoot:
 *  slumps, sighs) | 'cut' (instant: use on a camera cut), ant = anticipation size (0..0.3, default 0.12), drift = hold drift (0 = none) */
export type BeatOpts = Partial<KeyPose> & {d?: number; ease?: 'snap' | 'smooth' | 'cut'; ant?: number; drift?: number; blink?: boolean; smear?: boolean;
  /** start from the act underneath instead of the previous key. Default: a NAMED pose ('recoil') is fresh (a whole new pose); an object key
   *  ({y: 0.02}) is not: it keeps everything the earlier keys set and changes only what it names ('same pose, but ...'). */
  fresh?: boolean;
  /** STUDIO V5 sound (audio/sfxSync): a named snap gets a quiet whoosh automatically; sfx = a sound when this move LANDS ('thud', 'pop',
   *  'stamp', 'slideWhistle', ...), false = silent; sfxDb = its gain */
  sfx?: string | false; sfxDb?: number};
export type Beat = [number, PoseName | KeyPose, BeatOpts?];
/** smear: 0 = off, 1 = default strength (SMEAR.amount when unset), up to ~1.5 for a very cartoony track */
export type BeatTrack = {at: number; keys: Beat[]; smear?: number};
/** STUDIO V5 smear frames: video-wide strength (cast.ts: SMEAR.amount = 0 turns them off, 1.3 = stronger) */
export const SMEAR = {amount: 1};
/** HOLD SIZE (opt-in, video-wide like SMEAR): drift = how far a held pose's head tilts / body sinks while it holds (1 = the old hair-width) */
export const HOLD_STYLE = {drift: 1};
/** a faint copy of an arm a frame or two behind a fast snap (drawn by the 3D bodies; the 2D card rig only gets the stretch) */
export type SmearGhost = {a: Arm; st: number; dz: number; o: number};
/** PersonP.beats helper: key times are frames after `at` (usually the shot start: f - lf, or SHOT_START.sXX) */
export const beats = (at: number, keys: Beat[]): BeatTrack => ({at, keys});

// ---------------- key pose library (front view; side view reads them as forward reaches) ----------------
const HIP: ArmSpec = {ik: [0.2, 0.03]};
const DOWN: Arm = [0.09, 0.08, 0];
export const POSES = {
  neutral: {arms: DOWN, hands: 'fist', dz: 0},
  // confidence / attitude
  handsOnHips: {arms: HIP, hands: 'fist', tsy: 1.02, legs: [0.09, 0, 0, 0], expr: 'smug'},
  armsCrossed: {aR: {ik: [-0.11, 0.24]}, aL: {ik: [-0.08, 0.21]}, dz: 0.1, hands: 'fist', hd: 0.07, tilt: 0.025},
  thumbsUp: {aR: {ik: [0.2, 0.44]}, dzR: 0.12, hR: 'thumb', aL: HIP, hd: 0.08, turn: 0.12, expr: 'smirk'},
  fistsUp: {arms: {ik: [0.17, 0.36]}, dz: 0.14, hands: 'fist', legs: [0.12, 0, 0, 0], sq: 0.98, expr: 'angry'},
  armsWide: {arms: [1.4, 0.12, 0.12], hands: 'open', tsy: 1.02, brow: 0.015, expr: 'happy'},
  salute: {aR: {ik: [0.13, 0.79], st: 1.3}, dzR: 0.28, hR: 'open', aL: [0.05, 0.04, 0], tsy: 1.02, hd: 0},
  // explaining / pointing
  pointAt: {aR: [1.52, 0.04, 0], hR: 'point', aL: HIP, turn: 0.25, look: 0.8, tilt: -0.03, brow: 0.008},
  pointUp: {aR: [2.45, 0.08, 0], dzR: 0.05, hR: 'point', aL: HIP, lookY: 0.015, brow: 0.012},
  palmsOut: {arms: [0.62, 0.75, 0.35], hands: 'open', hd: 0.05, sh: 0.01, brow: 0.012},
  presentProp: {aR: [1.15, 0.3, 0.25], hR: 'open', aL: HIP, turn: 0.3, look: 0.7, tilt: -0.02},
  stop: {aR: {ik: [0.3, 0.52]}, dzR: 0.15, hR: 'open', aL: DOWN, brow: 0.015, tilt: 0.02},
  shrug: {arms: [0.62, 1.4, 0.3], hands: 'open', sh: 0.045, hy: -0.03, hd: 0.13, brow: 0.02},
  handOnChest: {aR: {ik: [-0.05, 0.32]}, dzR: 0.1, hR: 'open', aL: DOWN, hd: 0.06, brow: 0.01},
  holdOut: {arms: {ik: [0.1, 0.25]}, dz: 0.14, hands: 'open', lookY: -0.01},
  wave: {aR: [2.3, 0.4, 0.1], hR: 'open', aL: DOWN, hd: 0.05, expr: 'happy'},
  // thinking / scheming
  chin: {aR: {ik: [0.03, 0.55], st: 1.1}, dzR: 0.27, hR: 'fist', aL: {ik: [-0.1, 0.2]}, dzL: 0.1, hd: 0.08, look: 0.5, lookY: 0.012, turn: 0.12},
  scratchHead: {aR: {ik: [0.27, 0.84], st: 1.35}, dzR: 0.2, hR: 'open', aL: DOWN, hd: 0.1, brow: 0.01, look: -0.3, expr: 'worried'},
  leanIn: {arms: {ik: [0.02, 0.27]}, dz: 0.1, hands: 'open', hd: 0.14, tilt: 0.06, look: 0.6, turn: 0.25, sh: 0.02, expr: 'smirk'},
  // shock / fear / embarrassment (use these instead of 'panic' and 'tremble')
  recoil: {arms: {ik: [0.25, 0.5]}, dz: 0.14, hands: 'open', sq: 0.97, sh: 0.04, hy: -0.02, brow: 0.025, legs: [0.08, 0, 0, 0.08], expr: 'surprised'},
  handsUp: {arms: [2.2, 0.55, 0.15], hands: 'open', sh: 0.03, brow: 0.02, expr: 'shock'},
  clutchHead: {arms: {ik: [0.26, 0.72], st: 1.3}, dz: 0.2, hands: 'open', sh: 0.02, tsy: 0.99, brow: 0.02, expr: 'worried'},
  coverMouth: {aR: {ik: [0.02, 0.58], st: 1.15}, dzR: 0.27, hR: 'open', aL: {ik: [-0.04, 0.3]}, dzL: 0.1, hL: 'open', sh: 0.03, brow: 0.02, tsy: 1.01, expr: 'surprised'},
  facepalm: {aR: {ik: [0.0, 0.68], st: 1.2}, dzR: 0.27, hR: 'open', aL: [0.05, 0.04, 0], hd: 0.12, lookY: -0.02, sh: -0.01, tsy: 0.985, expr: 'tired'},
  headInHands: {arms: {ik: [0.18, 0.6], st: 1.15}, dz: 0.27, hands: 'open', hd: 0.1, lookY: -0.03, tsy: 0.97, sh: -0.01, expr: 'sad'},
  rubNeck: {aR: {ik: [0.27, 0.6], st: 1.2}, dzR: 0.12, hR: 'open', aL: DOWN, hd: 0.1, look: -0.5, sh: 0.02, expr: 'worried'},
  slumped: {arms: [0.02, 0.03, 0], hands: 'open', stL: 1.06, stR: 1.06, tsy: 0.955, sh: -0.03, hy: -0.035, lookY: -0.025, hd: 0.06, legs: [0.04, 0, 0, 0.05], expr: 'sad'},
  laughing: {aR: {ik: [-0.02, 0.22]}, dzR: 0.17, hR: 'open', aL: {ik: [0.06, 0.25]}, dzL: 0.17, hL: 'open', hd: -0.06, lookY: 0.02, sh: 0.02, tsy: 1.01, expr: 'grin'},
  crouch: {arms: {ik: [0.15, 0.46]}, hands: 'open', dz: 0.13, legs: [0.14, 0, 0, 0.62], sq: 0.95, y: -0.02, look: 0.7, turn: 0.3, expr: 'worried'},
  /** the end of REACT.doubleTake: the head snaps back, eyes wide, shoulders up, hands stay LOW (not the recoil's raised hands) */
  takeBack: {arms: [0.15, 0.12, 0.05], hands: 'open', sh: 0.035, hy: 0.012, hd: -0.07, lookY: 0.012, tsy: 1.015, brow: 0.026, expr: 'shock'},
} satisfies Record<string, KeyPose & {stL?: number; stR?: number}>;
export type PoseName = keyof typeof POSES;
/** NOODLE 2.0 retuned keys (used while a Noodle's skeleton is active, i.e. SK.CURL is set; other bodies keep POSES). Its arms are shorter and
 *  its shoulders sit lower above the hips, so the hip-relative IK targets move; recoil + pointAt get their round 2 silhouettes. */
const HIP_N: ArmSpec = {ik: [0.15, 0.06]};
export const NOODLE_POSES: Partial<Record<PoseName, KeyPose & {stL?: number; stR?: number}>> = {
  /** lean back, hands up with the palms out at chest height (elbows down by the sides) */
  recoil: {arms: {ik: [0.27, 0.23], bend: -1}, dz: 0.14, hands: 'open', lean: -0.09, sq: 0.97, sh: 0.04, hy: -0.02, hd: -0.05, brow: 0.025, legs: [0.08, 0, 0, 0.08], expr: 'surprised'},
  /** pointing arm slightly bent, elbow lower than shoulder and hand, as long as the other arm */
  pointAt: {aR: [1.3, 0.32, -0.06], stR: 0.97, hR: 'point', aL: HIP_N, turn: 0.25, look: 0.8, tilt: -0.03, brow: 0.008},
  // round 3 (out/noodle/r3/pose_check.ts): on the Noodle's lower head / shoulders the base targets put hands ON the head or across the torso
  /** fist at shoulder height, upper arm out to the side, forearm straight up = thumb clearly up, ~0.2 m clear of the head */
  thumbsUp: {aR: [0.8, 2.15, 0.15], hR: 'thumb', aL: HIP_N, hd: 0.06, turn: 0.12, expr: 'smirk'},
  /** head back, elbows out, both hands on the belly (each on its own side: no crossed arms) */
  laughing: {aR: {ik: [0.08, 0.1], bend: 1}, hR: 'open', aL: {ik: [0.08, 0.1], bend: 1}, hL: 'open', dz: 0.17, hd: -0.06, lookY: 0.02, sh: 0.02, tsy: 1.01, expr: 'grin'},
  /** fists up at shoulder height, outside the head (were touching the chin) */
  fistsUp: {arms: {ik: [0.25, 0.32], bend: -1}, dz: 0.14, hands: 'fist', legs: [0.12, 0, 0, 0], sq: 0.98, expr: 'angry'},
  /** cower guard: hands up at chest height, out to the sides (were on the head) */
  crouch: {arms: {ik: [0.27, 0.28], bend: -1}, hands: 'open', dz: 0.13, legs: [0.14, 0, 0, 0.62], sq: 0.95, y: -0.02, look: 0.7, turn: 0.3, expr: 'worried'},
  /** fist under the chin (was mid-face), other hand on the hip (the support arm crossed the torso) */
  chin: {aR: {ik: [0.05, 0.37], st: 1.05, bend: 1}, dzR: 0.27, hR: 'fist', aL: HIP_N, hd: 0.08, look: 0.5, lookY: 0.012, turn: 0.12},
  /** hand over the mouth (was over the eyes), other hand on its own side of the chest (was across it) */
  coverMouth: {aR: {ik: [0.02, 0.38], st: 1.05, bend: 1}, dzR: 0.27, hR: 'open', aL: {ik: [0.1, 0.18], bend: 1}, dzL: 0.1, hL: 'open', sh: 0.03, brow: 0.02, tsy: 1.01, expr: 'surprised'},
  /** palm over the eyes (was on top of the head) */
  facepalm: {aR: {ik: [0.02, 0.53], st: 1.05, bend: 1}, dzR: 0.27, hR: 'open', aL: [0.05, 0.04, 0], hd: 0.12, lookY: -0.02, sh: -0.01, tsy: 0.985, expr: 'tired'},
  /** hands low in front, elbows down (the base target flipped the elbows up to head height) */
  leanIn: {arms: {ik: [0.07, 0.18], bend: 1}, dz: 0.1, hands: 'open', hd: 0.14, tilt: 0.06, look: 0.6, turn: 0.25, sh: 0.02, expr: 'smirk'},
  /** hand flat on the chest, elbow down (the base target flipped the elbow up to head height) */
  handOnChest: {aR: {ik: [-0.01, 0.2], bend: 1}, dzR: 0.1, hR: 'open', aL: DOWN, hd: 0.06, brow: 0.01},
  /** hands out past the torso edges at chest height (were in front of the chest = read as hands on the chest) */
  holdOut: {arms: {ik: [0.22, 0.2], bend: -1}, dz: 0.14, hands: 'open', lookY: -0.01},
  /** hand at the back of the neck (was floating beside the head) */
  rubNeck: {aR: {ik: [0.12, 0.37], st: 1.05}, dzR: 0.12, hR: 'open', aL: DOWN, hd: 0.1, look: -0.5, sh: 0.02, expr: 'worried'},
};
const isNoodleSk = (SK: SK_T) => (SK as any).CURL !== undefined;
/** a named pose for this skeleton: the Noodle override when there is one, and hands-on-hips targets moved to its waist */
function poseFor(name: PoseName, SK: SK_T): KeyPose {
  const base = POSES[name] as KeyPose;
  if (!isNoodleSk(SK)) return base;
  const o: KeyPose = {...base, ...(NOODLE_POSES[name] ?? {})};
  for (const k of ['aL', 'aR', 'arms'] as const) if (o[k] === HIP) o[k] = HIP_N;
  return o;
}

/** ready-made reaction phrases (beat lists; t = frame of the reaction after `at`). Mix freely; times are only suggestions. */
export const REACT = {
  /** startle and FREEZE (no shaking): the hold sells it */
  shock: (t = 0): Beat[] => [[t, 'recoil', {d: 5, ant: 0.2}]],
  /** startle, then both hands to the head (the 'panic' replacement) */
  ohNo: (t = 0): Beat[] => [[t, 'recoil', {d: 5, ant: 0.2}], [t + 14, 'clutchHead', {d: 9}]],
  gasp: (t = 0): Beat[] => [[t, 'coverMouth', {d: 6}]],
  /** look away, the head SNAPS back, then the wide-eyed take with the hands staying low ('takeBack'; recoil = hands up, palms out).
   *  at = frames from t to the snap back and to the take (longer holds: [15, 27]). With a `gaze` (autoGaze / autoListen) the gaze owns the
   *  head and eyes: move the gaze target away at t and back at t + at[0] too (lab_look s12 gazeTrack). */
  doubleTake: (t = 0, side: 1 | -1 = 1, at: [number, number] = [10, 16]): Beat[] => [[t, 'neutral', {look: 0.7 * side, turn: 0.3 * side, d: 6, expr: 'neutral'}], [t + at[0], 'neutral', {look: 0, turn: 0, d: 3}], [t + at[1], 'takeBack', {d: 5, ant: 0.25}]],
  nervous: (t = 0): Beat[] => [[t, 'rubNeck', {d: 10}]],
  facepalm: (t = 0): Beat[] => [[t, 'facepalm', {d: 9}]],
  defeated: (t = 0): Beat[] => [[t, 'slumped', {ease: 'smooth', d: 20}]],
  determined: (t = 0): Beat[] => [[t, 'fistsUp', {d: 7}]],
  smug: (t = 0): Beat[] => [[t, 'handsOnHips', {d: 8}]],
  idea: (t = 0): Beat[] => [[t, 'pointUp', {d: 6, expr: 'happy'}]],
  scheme: (t = 0): Beat[] => [[t, 'leanIn', {d: 10}]],
  /** LISTENERS (pose-to-pose, never loops): */
  /** laugh: clutch the belly, head back, 3 shrinking keyed bounces, then settle */
  laugh: (t = 0): Beat[] => [[t, 'laughing', {d: 6}], [t + 7, {y: 0.025, hd: -0.1}, {d: 3, ant: 0, smear: false}], [t + 11, {y: 0}, {d: 3, ant: 0, smear: false}],
    [t + 15, {y: 0.018, hd: -0.09}, {d: 3, ant: 0, smear: false}], [t + 19, {y: 0}, {d: 3, ant: 0, smear: false}], [t + 23, {y: 0.01}, {d: 3, ant: 0, smear: false}], [t + 27, {y: 0}, {d: 4, ant: 0, smear: false}]],
  /** skeptical: arms crossed, one brow up (expr smirk), head tilted away */
  skeptical: (t = 0): Beat[] => [[t, 'armsCrossed', {d: 9, expr: 'smirk', hd: -0.09}]],
  /** two clear agreeing nods (keyed, not a sine) */
  nodYes: (t = 0): Beat[] => [[t, {lookY: -0.03, hy: -0.015}, {d: 4, smear: false}], [t + 5, {lookY: 0.008, hy: 0}, {d: 4, smear: false}], [t + 10, {lookY: -0.028, hy: -0.014}, {d: 4, smear: false}], [t + 15, {lookY: 0, hy: 0}, {d: 5, smear: false}]],
  /** a 'no' head shake: three keyed turns of shrinking size */
  headShake: (t = 0): Beat[] => [[t, {turn: -0.35, look: -0.5}, {d: 4, smear: false}], [t + 5, {turn: 0.3, look: 0.45}, {d: 4, ant: 0, smear: false}], [t + 10, {turn: -0.18, look: -0.25}, {d: 4, ant: 0, smear: false}], [t + 15, {turn: 0, look: 0}, {d: 5, ant: 0, smear: false}]],
  /** CONTACT (world points from layout.ts; `me` = this character's position):
   *  knock: hand to the door, then 3 knuckle taps (pose-to-pose, no sine) */
  knock: (t: number, door: V3W, me: V3W): Beat[] => { const b = away(door, me, 0.1);
    const K = {sfx: 'knock', sfxDb: -10};   // a knuckle knock (sfxSync 'knock' = _sfx/toy_thunk.wav) each time the hand lands on the door
    return [[t, {reachR: door, grab: true}, {d: 8, ...K}], [t + 10, {reachR: b, grab: true}, {d: 3, ant: 0, smear: false}], [t + 13, {reachR: door, grab: true}, {d: 2, ant: 0, smear: false, ...K}],
      [t + 16, {reachR: b, grab: true}, {d: 3, ant: 0, smear: false}], [t + 19, {reachR: door, grab: true}, {d: 2, ant: 0, smear: false, ...K}], [t + 24, 'neutral', {d: 8, sfx: false}]]; },
  /** two taps on someone's shoulder (other = their position; the shoulder is found at their shoulder height) */
  tapShoulder: (t: number, other: V3W, me: V3W, S = 1): Beat[] => { const sh: V3W = [other[0], other[1] + 0.8 * S, other[2]], at = away(sh, me, 0.1), b = away(sh, me, 0.17);
    return [[t, {reachR: at}, {d: 8, sfx: 'pop', sfxDb: -20}], [t + 10, {reachR: b}, {d: 3, ant: 0, smear: false}], [t + 13, {reachR: at}, {d: 2, ant: 0, smear: false, sfx: 'pop', sfxDb: -20}], [t + 22, 'neutral', {d: 9, sfx: false}]]; },
  /** reach out and close the hand on an object (then hold it there) */
  grab: (t: number, at: V3W): Beat[] => [[t, {reach: at, grab: true}, {d: 9}]],
  /** hold an open hand out at a point (giving something / asking for it); bend -1 = elbow down */
  handOver: (t: number, at: V3W, bend?: 1 | -1): Beat[] => [[t, bend ? {reach: at, reachBend: bend} : {reach: at}, {d: 9}]],
  /** a straight arm pointing AT a world point (a prop, a suspect, the horizon) */
  pointTo: (t: number, at: V3W): Beat[] => [[t, {aim: at, expr: 'smirk'}, {d: 7}]],
  /** explaining while talking: a new readable gesture every ~`every` frames, each one HELD (replaces the random 'talk' act) */
  explain: (t = 0, n = 4, every = 30, seed = 0): Beat[] => {
    const G: PoseName[] = ['palmsOut', 'handOnChest', 'pointAt', 'shrug', 'palmsOut', 'presentProp'];
    return Array.from({length: n}, (_, i) => [t + i * every, G[(i + seed) % G.length], {d: 7}] as Beat);
  },
};

/** point `p` moved `m` metres toward `me` (horizontal): the hand stops in front of a door / shoulder, not inside it */
function away(p: V3W, me: V3W, m: number): V3W { const dx = me[0] - p[0], dz = me[2] - p[2], n = Math.hypot(dx, dz) || 1; return [p[0] + dx / n * m, p[1], p[2] + dz / n * m]; }

// ---------------- evaluation ----------------
type SK_T = {SX: number; SY: number; UA: number; FA: number; T: number; S: number; FH: number};
/** where the character stands and how it is seen (rig.computePose passes it); needed only for reach / aim keys */
export type ReachCtx = {pos: V3W; cam?: {x: number; y: number; z: number}; S: number; dir: number; yawOff?: number};
type PoseLike = {
  aL: Arm; aR: Arm; lL: Leg; lR: Leg; stL: number; stR: number; hL: HandK; hR: HandK; expr: Expr; blink: boolean;
  lean: number; tilt: number; hd: number; hy: number; sh: number; tsy: number; sq: number; x: number; y: number;
  look: number; lookY: number; turn: number; brow: number; dzL?: number; dzR?: number; smL?: SmearGhost[]; smR?: SmearGhost[];
};
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const backOut = (t: number) => { t = cl(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const h01 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function ik(tx: number, ty: number, sx: number, sy: number, L1: number, L2: number, bend: 1 | -1): [number, number] {
  const dx = tx - sx, dy = ty - sy, d = cl(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const base = Math.atan2(dx, -dy);
  const A = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const B = Math.acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [base + bend * A, -bend * (Math.PI - B)];
}
const armOf = (a: ArmSpec, SK: SK_T, view: View): {arm: Arm; st?: number} => {
  if (Array.isArray(a)) return {arm: a};
  const st = a.st ?? 1, side = view === 'side';
  // elbows always bend OUTWARD / down: a hand above the shoulder needs the other bend side, or the forearm crosses the face
  const bend = a.bend ?? (side ? -1 : a.ik[1] * ((SK as any).PY ?? 1) > SK.SY + 0.02 ? -1 : 1);
  const [u, e] = ik(a.ik[0] * ((SK as any).PX ?? 1), a.ik[1] * ((SK as any).PY ?? 1), side ? 0.02 : SK.SX, SK.SY, SK.UA * st, SK.FA * st, bend);
  return {arm: [u, e, 0], st};
};
// channel vector: [aL0 aL1 aL2 aR0 aR1 aR2 stL stR dzL dzR | lL0..3 lR0..3 | lean tilt x y sq tsy sh | hd hy turn | look lookY brow]
const N = 31;
/** per channel delay (frames): eyes lead, head, body, shoulders, elbows, hands trail (overlapping action) */
const LAG = [2, 3, 4, 2, 3, 4, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.5, 0.5, 0.5, 0, 0, 0];
const ARMCH = [0, 1, 2, 3, 4, 5, 25];
function vec(p: PoseLike): number[] {
  return [...p.aL, ...p.aR, p.stL, p.stR, p.dzL ?? 0, p.dzR ?? 0, ...p.lL, ...p.lR, p.lean, p.tilt, p.x, p.y, p.sq, p.tsy, p.sh, p.hd, p.hy, p.turn, p.look, p.lookY, p.brow];
}
function target(base: number[], k: KeyPose & {stL?: number; stR?: number}, SK: SK_T, view: View, ctx?: ReachCtx): number[] {
  const v = base.slice();
  const put = (i: number, a: ArmSpec | undefined, stK: number) => { if (!a) return; const r = armOf(a, SK, view); v[i] = r.arm[0]; v[i + 1] = r.arm[1]; v[i + 2] = r.arm[2]; v[stK] = r.st ?? 1; };
  put(0, k.aL ?? k.arms, 6); put(3, k.aR ?? k.arms, 7);
  if (k.stL !== undefined) v[6] = k.stL; if (k.stR !== undefined) v[7] = k.stR;
  const dzL = k.dzL ?? k.dz, dzR = k.dzR ?? k.dz;
  if (dzL !== undefined) v[8] = dzL; else if (k.aL ?? k.arms) v[8] = 0;
  if (dzR !== undefined) v[9] = dzR; else if (k.aR ?? k.arms) v[9] = 0;
  const lL = k.lL ?? k.legs, lR = k.lR ?? k.legs;
  if (lL) for (let i = 0; i < 4; i++) v[10 + i] = lL[i];
  if (lR) for (let i = 0; i < 4; i++) v[14 + i] = lR[i];
  const S: [keyof KeyPose, number][] = [['lean', 18], ['tilt', 19], ['x', 20], ['y', 21], ['sq', 22], ['tsy', 23], ['sh', 24], ['hd', 25], ['hy', 26], ['turn', 27], ['look', 28], ['lookY', 29], ['brow', 30]];
  for (const [n, i] of S) if (k[n] !== undefined) v[i] = k[n] as number;
  if (ctx) for (const side of ['L', 'R'] as const) {   // world contact (after the other overrides: legs / lean change the shoulder)
    // plain reach / aim use the hand on the target's side (reachR / reachL / aimR / aimL force one hand)
    const auto = (q?: V3W) => q && (sideOf(q, ctx) === side ? q : undefined);
    const rp = side === 'R' ? k.reachR ?? auto(k.reach) : k.reachL ?? auto(k.reach), ap = side === 'R' ? k.aimR ?? auto(k.aim) : k.aimL ?? auto(k.aim);
    if (!rp && !ap) continue;
    const r = worldArm((rp ?? ap)!, side, v, SK, view, ctx, !rp, k.reachBend);
    const b = side === 'L' ? 0 : 3; v[b] = r.arm[0]; v[b + 1] = r.arm[1]; v[b + 2] = r.arm[2]; v[side === 'L' ? 6 : 7] = r.st; v[side === 'L' ? 8 : 9] = r.dz;
    if (k.look === undefined) v[28] = r.look; if (k.turn === undefined) v[27] = 0.3 * r.look;
  }
  return v;
}
/** which hand is on the target's side ('R' = the character's +x side on screen, mirrored by dir) */
function sideOf(W: V3W, c: ReachCtx): 'L' | 'R' {
  const cam = c.cam ?? {x: c.pos[0], y: 1.5, z: c.pos[2] + 8}, yaw = Math.atan2(cam.x - c.pos[0], cam.z - c.pos[2]) + (c.yawOff ?? 0);
  const u = (W[0] - c.pos[0]) * Math.cos(yaw) - (W[2] - c.pos[2]) * Math.sin(yaw);
  return u * c.dir >= -0.02 ? 'R' : 'L';
}
/** world point -> arm angles in the rig's arm frame (inverse of camera.charPts): reach = hand ON the point, aim = straight arm toward it */
function worldArm(W: V3W, side: 'L' | 'R', v: number[], SK: SK_T, view: View, c: ReachCtx, aim: boolean, bendTo?: 1 | -1): {arm: Arm; st: number; dz: number; look: number} {
  const cam = c.cam ?? {x: c.pos[0], y: 1.5, z: c.pos[2] + 8}, yaw = Math.atan2(cam.x - c.pos[0], cam.z - c.pos[2]) + (c.yawOff ?? 0);
  const rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
  const dx = W[0] - c.pos[0], dzW = W[2] - c.pos[2], dy = W[1] - c.pos[1];
  const sq = v[22], sx = c.dir * c.S / Math.sqrt(sq), sy = c.S * sq;
  const qx = (dx * rx + dzW * rz) / sx, qy = dy / sy, depth = (dx * fx + dzW * fz) / c.S;
  const drop = (o: number) => SK.T * (1 - v[o + 3]) * Math.cos(v[o]) + SK.S * Math.cos(v[o] + v[o + 1]) + SK.FH;
  const hipY = Math.max(drop(10), drop(14)) + v[21], tr = -v[18] + v[19];
  const x0 = qx - v[20], y0 = qy - hipY, x = x0 * Math.cos(-tr) - y0 * Math.sin(-tr), y = x0 * Math.sin(-tr) + y0 * Math.cos(-tr);
  const sideV = view === 'side', s = sideV ? 1 : side === 'L' ? -1 : 1, shx = sideV ? (side === 'L' ? -0.025 : 0.02) : (side === 'L' ? -SK.SX : SK.SX);
  const ox = s * shx, oy = SK.SY * v[23] + v[24];
  let tx = s * x, ty = y;
  const L = SK.UA + SK.FA, d0 = Math.hypot(tx - ox, ty - oy);
  if (!aim && d0 > 0.06) { const k = 1 - 0.034 / d0; tx = ox + (tx - ox) * k; ty = oy + (ty - oy) * k; }   // the hand centre sits ~3.4 cm past the wrist
  if (aim) { const n = Math.max(1e-4, d0); tx = ox + (tx - ox) / n * L * 0.995; ty = oy + (ty - oy) / n * L * 0.995; }   // straight arm along the line
  const d = Math.hypot(tx - ox, ty - oy), st = aim ? 1 : cl(d / (L * 0.97), 1, 1.45);
  const bend: 1 | -1 = bendTo ?? (sideV ? -1 : ty > oy + 0.02 ? -1 : 1);
  const [u, e] = ik(tx, ty, ox, oy, SK.UA * st, SK.FA * st, bend);
  return {arm: [u, e, 0], st, dz: aim ? 0.05 : cl(depth, -0.35, 0.7), look: cl(qx / 0.6, -1, 1) * c.dir * 0.9};
}
/** transition weight: anticipation (-ant) -> backOut overshoot (~12 %) -> 1 ('snap'); plain ease ('smooth'); step ('cut') */
function weight(u: number, ease: BeatOpts['ease'], ant: number): number {
  if (u <= 0) return 0; if (u >= 1 || ease === 'cut') return 1;
  if (ease === 'smooth') return sm(u);
  const a = 0.22;
  return u < a ? -ant * sm(u / a) : -ant + (1 + ant) * backOut((u - a) / (1 - a));
}
const resolve = (b: Beat, SK: SK_T): KeyPose & BeatOpts => ({...(typeof b[1] === 'string' ? {fresh: true, ...poseFor(b[1], SK)} : b[1]), ...(b[2] ?? {})});

/** apply a beat track to a pose in place (called from rig.computePose before gaze / punch / jump). Returns the same pose. */
export function applyBeats<P extends PoseLike>(p: P, tr: BeatTrack, f: number, seed: number, view: View, SK: SK_T, ctx?: ReachCtx): P {
  const lf = f - tr.at, K = tr.keys.slice().sort((a, b) => a[0] - b[0]);
  if (!K.length || lf < K[0][0] - 0.5) return p;
  const base = vec(p), keys = K.map((b) => resolve(b, SK)), T: number[][] = [];
  // each key starts from the previous key's pose (a partial key = 'same pose, but ...'); key 0 and fresh keys start from the act
  keys.forEach((k, j) => T.push(target(j === 0 || k.fresh ? base : T[j - 1], k, SK, view, ctx)));
  const sgn = h01(seed * 1.3) > 0.5 ? 1 : -1;
  // value of channel c at local frame t, evaluated through key i (recursive: an interrupted move starts from where it actually was)
  const val = (i: number, c: number, t: number): number => {
    const k = keys[i], t0 = K[i][0] + LAG[c], d = Math.max(1, k.d ?? 8);
    const from = i === 0 ? base[c] : val(i - 1, c, t0);
    const u = (t - t0) / d, w = weight(u, k.ease, k.ant ?? 0.12);
    let v = from + (T[i][c] - from) * w;
    // moving hold: after landing, a slow drift (head tilt + a touch of sink) instead of any loop
    if (u > 1 && c === 25) v += (k.drift ?? 1) * HOLD_STYLE.drift * sgn * 0.022 * sm((t - t0 - d) / 50);
    if (u > 1 && c === 23) v -= (k.drift ?? 1) * HOLD_STYLE.drift * 0.006 * sm((t - t0 - d) / 60);
    return v;
  };
  const seg = (t: number) => { let ii = 0; while (ii + 1 < K.length && K[ii + 1][0] <= t) ii++; return ii; };
  const at = (t: number): number[] => {
    const ii = seg(t), r: number[] = [];
    // channels with a lead / lag may still be in the previous segment; before key 0's (lagged) start the weight is 0 (= the act underneath)
    for (let c = 0; c < N; c++) { let j = ii; while (j > 0 && t < K[j][0] + LAG[c]) j--; r[c] = val(j, c, t); }
    return r;
  };
  const i = seg(lf), o = at(lf);
  // STUDIO V5 SMEAR FRAMES: on the fastest 1-2 frames of a snap the arm stretches along its path and leaves 1-2 fading ghost copies
  // (frames lf-1, lf-2). Slow moves, 'smooth' / 'cut' keys and smear: false keys never smear.
  const amt = (tr.smear ?? SMEAR.amount), kk = keys[i];
  if (amt > 0 && kk.smear !== false && (kk.ease ?? 'snap') === 'snap' && lf - K[i][0] >= 0) {
    const o1 = at(lf - 1), o2 = at(lf - 2);
    const spd = (A: number[], B: number[], b: number) => Math.abs(A[b] - B[b]) + 0.7 * Math.abs(A[b + 1] - B[b + 1]) + 0.4 * Math.abs(A[b + 2] - B[b + 2]);
    for (const [b, st, dz, key] of [[0, 6, 8, 'smL'], [3, 7, 9, 'smR']] as [number, number, number, 'smL' | 'smR'][]) {
      const v1 = spd(o, o1, b), TH = 0.16; if (v1 <= TH) continue;
      const k = Math.min(1, (v1 - TH) / 0.35) * amt;
      o[st] *= 1 + 0.2 * k;   // stretch along the move
      const q = (x: number) => Math.round(x * 20) / 20;   // opacity steps (material cache)
      const G: SmearGhost[] = [{a: [o1[b], o1[b + 1], o1[b + 2]], st: o1[st], dz: o1[dz], o: q(0.38 * Math.min(1, k))}];
      if (spd(o1, o2, b) > TH) G.push({a: [o2[b], o2[b + 1], o2[b + 2]], st: o2[st], dz: o2[dz], o: q(0.18 * Math.min(1, k))});
      (p as any)[key] = G.filter((g) => g.o > 0);
    }
  }
  // breathing from the act underneath rides on top of the held pose (never a frozen statue)
  const br = base[23] - 1, bsh = base[24], bhy = base[26];
  p.aL = [o[0], o[1], o[2]]; p.aR = [o[3], o[4], o[5]]; p.stL = o[6]; p.stR = o[7]; p.dzL = o[8]; p.dzR = o[9];
  p.lL = [o[10], o[11], o[12], cl(o[13], 0, 0.95)]; p.lR = [o[14], o[15], o[16], cl(o[17], 0, 0.95)];
  p.lean = o[18]; p.tilt = o[19]; p.x = o[20]; p.y = o[21]; p.sq = o[22];
  const own = (n: keyof KeyPose) => keys[i][n] !== undefined;
  p.tsy = o[23] + (own('tsy') ? br : 0); p.sh = o[24] + (own('sh') ? bsh * 0.6 : 0); p.hd = o[25]; p.hy = o[26] + (own('hy') ? bhy : 0);
  p.turn = o[27]; p.look = o[28]; p.lookY = o[29]; p.brow = o[30];
  // hand shapes switch mid-move (elbow channel past half way); expression snaps on the key frame
  const k = keys[i], d = Math.max(1, k.d ?? 8), u = (lf - K[i][0] - 3) / d;
  const prev = i > 0 ? keys[i - 1] : null;
  const hand = (side: 'L' | 'R', kk: KeyPose | null): HandK | undefined => {
    if (!kk) return undefined;
    const own = side === 'L' ? kk.hL ?? kk.hands : kk.hR ?? kk.hands; if (own) return own;
    const r = side === 'R' ? kk.reachR ?? (kk.reach && ctx && sideOf(kk.reach, ctx) === 'R' ? kk.reach : undefined) : kk.reachL ?? (kk.reach && ctx && sideOf(kk.reach, ctx) === 'L' ? kk.reach : undefined);
    const a = side === 'R' ? kk.aimR ?? (kk.aim && ctx && sideOf(kk.aim, ctx) === 'R' ? kk.aim : undefined) : kk.aimL ?? (kk.aim && ctx && sideOf(kk.aim, ctx) === 'L' ? kk.aim : undefined);
    if (r) return kk.grab ? 'fist' : 'open';
    if (a) return 'point';
    return undefined;
  };
  // a key without its own hand shape keeps the last one set (back to the previous fresh key)
  const handBack = (side: 'L' | 'R', from: number): HandK | undefined => { for (let j = from; j >= 0; j--) { const h = hand(side, keys[j]); if (h) return h; if (keys[j].fresh) break; } return undefined; };
  const hL = u >= 0.4 ? handBack('L', i) : prev ? handBack('L', i - 1) : undefined, hR = u >= 0.4 ? handBack('R', i) : prev ? handBack('R', i - 1) : undefined;
  if (hL) p.hL = hL; if (hR) p.hR = hR;
  for (let j = i; j >= 0; j--) if (keys[j].expr) { p.expr = keys[j].expr!; break; }
  // blink on a big pose change (frames 1-3 of the move), unless blink: false
  if (k.blink !== false && lf - K[i][0] >= 1 && lf - K[i][0] <= 3) {
    const from = i === 0 ? base : T[i - 1]; let big = 0; for (const c of ARMCH) big += Math.abs(T[i][c] - from[c]);
    if (big > 0.9) p.blink = true;
  }
  return p;
}

// ---------------- STUDIO V5 LISTENERS ----------------
/** PersonP.listen: true (or {to, nods, darts, tilt}) = attentive listening while someone else talks: head tilted toward the speaker,
 *  a small nod 2-5 frames after every spoken phrase (from the voice's pauses, chars/lipsync phraseEnds; a seeded rhythm without cues)
 *  with a blink at the bottom, and a short glance away every few seconds. Layered after gaze, so `gaze` still aims the eyes.
 *  core/staging autoListen(P) sets it (and the gaze) on everyone near a `talk: true` character. Pure function of the frame. */
export type ListenSpec = boolean | {to?: V3W; nods?: number; darts?: boolean; tilt?: number};
const NOD_LEN = 13;
export function applyListen<P extends PoseLike>(p: P, L: ListenSpec | undefined, f: number, seed: number, view: View, ctx?: ReachCtx): P {
  if (!L) return p;
  const o = L === true ? {} : L, nods = o.nods ?? 1;
  // attentive head tilt toward the speaker (screen side)
  const g = o.to && ctx ? (sideOf(o.to, ctx) === 'R' ? 1 : -1) * ctx.dir : 0;
  if (view !== 'side') p.hd += -(o.tilt ?? 0.05) * g;
  // nods: after each phrase end (+2..5 frames, ~1 in 4 skipped per listener so two listeners never nod in unison)
  if (nods > 0) {
    let last = -1e9;
    const P = phraseEnds();
    if (P.length) { for (let i = 0; i < P.length; i++) { const t = P[i] + 2 + Math.floor(h01(seed * 3.7 + i) * 4); if (t > f) break; if (h01(seed + i * 1.93) < 0.75) last = t; } }
    else { let t = Math.floor(h01(seed * 5.1) * 40), i = 0; while (t <= f && i < 4000) { last = t; t += 62 + Math.floor(h01(seed + i * 2.3) * 50); i++; } }
    const d = f - last;
    if (d >= 0 && d < NOD_LEN) {
      const k = (d < 4 ? sm(d / 4) : 1 - sm((d - 4) / (NOD_LEN - 4))) * nods;
      p.lookY -= 0.05 * k; p.hy -= 0.02 * k; p.hd += 0.02 * k * (g || 1); p.brow += 0.006 * k;   // ~4.5 deg chin dip: reads on a phone
      if (d >= 3 && d <= 5) p.blink = true;
    }
  }
  // eye darts: a 10-frame glance away and back every ~3-5 s (keyed snap, not a sine)
  if (o.darts !== false) {
    const per = 95 + Math.floor(h01(seed * 7.7) * 55), ph = (f + Math.floor(h01(seed * 1.1) * per)) % per;
    if (ph < 10) { const k = ph < 2 ? ph / 2 : ph > 8 ? (10 - ph) / 2 : 1, dir = h01(Math.floor((f + seed * 13) / per) + seed) > 0.5 ? 1 : -1; p.look += -0.55 * dir * k; }
  }
  return p;
}
