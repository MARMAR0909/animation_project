// ENGINE camera/takes_api: the types a story uses to write its camera TAKES (see camera.ts for how they run).
import type {V3} from '../core/clock';
export type Size = 'ECU' | 'CU' | 'MCU' | 'MS' | 'FS' | 'WS' | 'EWS';
export type Setup = {
  at: number;            // real seconds (absolute) of the cut into this setup; 0 / first = shot start
  sub: string[]; size: Size;
  az: number; el: number; fov: number;   // camera direction from the subject (deg; az 0 = camera on +z looking -z), vertical fov
  push?: number;         // subject scale at the end of the setup (1.1 = 10 % bigger)
  arc?: number; crane?: number; fov1?: number; roll?: number; roll1?: number;
  ease?: 'io' | 'lin' | 'out' | 'in';
  settle?: [number, number];   // quick ease-out push at the cut: [start scale deficit, seconds] (reference: shots open on a short push)
  sx?: number; sy?: number;    // screen placement shift of the framing rect (NDC)
  fit?: number;          // looser / tighter than the size's own framing: 0.95 = camera back until the subject is 5 % smaller (default 1)
  pan?: boolean;         // keep the position of the setup start, only re-aim at the subject
  ecu?: boolean;         // intentional crop (checker exempt for the head box)
  occOK?: boolean;       // intentional overlap (a row of cars shot down its length)
  dof?: number;          // override blur at infinity (px @1080)
  track?: number;        // subject smoothing half-window in frames (default 10 = +-0.33 s)
  smooth?: number;       // operator smoothing half-window in frames (default 5; 0 for snap moves)
  why?: string;
  // ---- continuous takes (v4): how the camera travels INTO this key from the previous key of the take ----
  move?: Move; lead?: number; dur?: number; bump?: number; blur?: number;
  // ---- Studio v3 Chunk 2 (optional) ----
  handheld?: number;     // breathing-sway intensity while this key is live (0 = off; default = the video's HANDHELD, else 1)
  pov?: PovSpec;         // close-up over the shoulder / point of view on a prop (see povProp); replaces the framing solver for this key
};
/** OTS / POV framing: camera placed from the viewer's head, aimed at the prop, fov sized so the prop fills `fill` of the half-width */
export type PovSpec = {prop: string | V3; who?: string; mode?: 'ots' | 'pov'; side?: 1 | -1; fill?: number; r?: number;
  /** V3.1: magnification on top of `fill` (povProp default 1.6; 1 = the Chunk 2 framing). The fill is capped at 0.92 */
  close?: number;
  /** V3.1: zoom-in creep over the key (fov shrinks by this fraction, povProp default 0.06) on top of the `push` dolly creep */
  creep?: number; /** optional (default 0): slides the OTS viewer's head toward the frame centre by this much NDC (0.2 = less clipped) */ nudge?: number};
export type Move = 'arc' | 'pullpush' | 'pan' | 'dolly' | 'whip';
const U = (at: number, sub: string | string[], size: Size, az: number, el: number, fov: number, o: Partial<Setup> = {}): Setup =>
  ({at, sub: Array.isArray(sub) ? sub : [sub], size, az, el, fov, ...o});
export const K = U;   // a key of a take (same signature as a setup)
export {U};
export type Take = {name: string; keys: Setup[]; why?: string};
export type Kick = {t: number; a: number; z: number};
export type Whip = {t: number; s: number};
export type Flash = {t: number; a: number};
/** named set props the camera can frame: centre, radius or [half-width, half-height, half-depth] */
export type Props = Record<string, [V3, number | V3]>;

// ====================================================================================================================
// CAMERA PRESETS (Chunk C). Pure data: the engine evaluates every key from the frame (camera.ts), so these stay deterministic
// (no clock, no random). A story calls a preset instead of hand-writing keys:  takes.ts  ->  keys: [pushIn(R.s02, 'hero', 'MS', 15)]
//   pushIn / pullBack  slow scale change on one subject (CLAUDE.md s3: keep the camera moving)
//   whipPan            blurred whip INTO a new subject; place it as the 2nd+ key of a take
//   driftBetween       slow dolly from one subject to another: returns TWO keys (spread them: ...driftBetween())
//   highPullBack       rising crane + wide pull out (reveal / aftermath)
//   orbitHero          arc around the subject for `duration` seconds (az sweeps `sweep` degrees)
// ====================================================================================================================
type SubArg = string | string[];
type PO = Partial<Setup>;
/** slow push-in on one subject (default +8 %) */
export const pushIn = (at: number, sub: SubArg, size: Size = 'MS', az = 15, o: PO = {}): Setup =>
  U(at, sub, size, az, o.el ?? 4, o.fov ?? 38, {push: 1.08, ...o});
/** slow pull-back (the subject ends ~8 % smaller; fov opens slightly) */
export const pullBack = (at: number, sub: SubArg, size: Size = 'MS', az = -15, o: PO = {}): Setup =>
  U(at, sub, size, az, o.el ?? 5, o.fov ?? 36, {push: 0.92, fov1: (o.fov ?? 36) + 6, ...o});
/** whip pan into `sub` (second key of a take): 0.1 s lead, 0.4 s whip with motion blur */
export const whipPan = (at: number, sub: SubArg, size: Size = 'MCU', az = 10, o: PO = {}): Setup =>
  U(at, sub, size, az, o.el ?? 4, o.fov ?? 36, {move: 'whip', lead: 0.1, dur: 0.4, push: 1.06, occOK: true, ...o});
/** slow drift from `a` to `b`: two keys, the second travels in over `dur` seconds (default 1.6) */
export const driftBetween = (at: number, a: SubArg, b: SubArg, size: Size = 'MS', o: PO & {dur?: number; az2?: number} = {}): Setup[] => {
  const dur = o.dur ?? 1.6, az = o.az ?? 12;
  return [U(at, a, size, az, o.el ?? 4, o.fov ?? 38, {push: 1.03}),
    U(at + 1.2, b, size, o.az2 ?? -az, o.el ?? 4, o.fov ?? 38, {move: 'dolly', lead: 0.2, dur, push: 1.05})];
};
/** high angle that rises and pulls out: the "look what happened" shot */
export const highPullBack = (at: number, sub: SubArg, o: PO = {}): Setup =>
  U(at, sub, 'WS', o.az ?? 20, o.el ?? 24, o.fov ?? 40, {push: 0.9, crane: 8, fov1: (o.fov ?? 40) + 8, occOK: true, ...o});
/** orbit around the hero over `duration` seconds (the shot length): ~12 deg/s, clamped 20..70 deg, centred on `az`. Pass sweep to override (sign = direction). */
export const orbitHero = (at: number, subject: SubArg, duration: number, o: PO & {sweep?: number; size?: Size} = {}): Setup => {
  const sweep = o.sweep ?? Math.min(70, Math.max(20, duration * 12));
  const {sweep: _s, size: _z, ...rest} = o;
  return U(at, subject, o.size ?? 'MCU', o.az ?? -sweep / 2, o.el ?? 4, o.fov ?? 36, {arc: sweep, push: 1.06, ease: 'io', ...rest});
};
/** close-up on a key prop (note, sign, phone): 'ots' = over the `who` shoulder (default; nearest person if no `who`), 'pov' = from
 *  their eyes. propRef = PROPS name ('note' or 'prop:note') or a world point. With no person in the staging it falls back to a
 *  plain CU of the prop from az / el. Crop + overlap checks are waived (the shoulder is meant to cut into the frame).
 *  V3.1 defaults: 1.6x closer (`close`), 2.5 deg Dutch tilt away from the shoulder (`roll`, 0 = level), 6 % zoom-in creep (`creep`). */
export const povProp = (at: number, propRef: string | V3, o: PO & Partial<PovSpec> = {}): Setup => {
  const {who, mode, side, fill, r, close, creep, ...rest} = o;
  const prop = typeof propRef === 'string' ? propRef.replace(/^prop:/, '') : propRef;
  const sub = typeof prop === 'string' ? `prop:${prop}` : `pos:${prop.join(',')},${r ?? 0.15}`;
  return U(at, sub, 'CU', o.az ?? 0, o.el ?? 10, o.fov ?? 30,
    {push: 1.04, ecu: true, occOK: true, roll: -(side ?? 1) * 2.5, ...rest,
      pov: {prop, who, mode: mode ?? 'ots', side: side ?? 1, fill: fill ?? 0.55, r, close: close ?? 1.6, creep: creep ?? 0.06, nudge: o.nudge}});
};
/** one-key take wrapper: `take('s02', 'why', pushIn(R.s02, 'hero'))` */
export const take = (name: string, why: string, ...keys: (Setup | Setup[])[]): Take => ({name, why, keys: keys.flat()});

