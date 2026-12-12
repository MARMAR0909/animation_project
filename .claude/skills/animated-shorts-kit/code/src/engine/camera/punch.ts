// ENGINE camera/punch (Studio v3 Chunk 2): universal camera punch + cutaway helpers. Pure functions of the REAL frame
// (= useCurrentFrame(), 30 fps), no clock, no random, so every render and every checker sees the same camera.
//
// How a story uses them (all optional; a story that exports nothing still gets the default handheld breathing):
//   takes.ts
//     import {crashZoom, whipPan as whipTo, irisWipe, handheldDrift, type CamFx} from '../../engine/camera/punch';
//     export const CAM_FX: CamFx[] = [crashZoom(812, 1.3), whipTo(1040, 8, [2, 1.2, -3]), irisWipe(1110, 12)];
//     export const HANDHELD = 0;          // opt the whole video out of the breathing sway (default 1)
//     keys: [povProp(R.s07, 'note', {who: 'hicks'})]   // takes_api preset: OTS / POV close-up of a prop
//     a single key opts out with {handheld: 0}
//   set.tsx Overlay: nothing to do, the iris overlay is drawn by render/Video.tsx from CAM_FX (or use <IrisWipe/> by hand).
//
//   handheldDrift(intensity, from?, to?)  breathing sway (slow sum of sines: position + yaw / pitch / roll). On by default
//                                         (intensity 1); a CamFx entry overrides it for a frame range.
//   crashZoom(triggerFrame, zoomFactor)   4-frame snap zoom with a small overshoot, then a 2-frame micro-shake; holds the
//                                         zoom until the take ends (or `hold` frames).
//   whipPan(startFrame, duration, target) fast cubic whip of the aim to a world point, fov stretch + motion blur, lands ~7 %
//                                         past the target and settles back over 2 frames (V3.1); holds on the target until
//                                         the take ends (or `hold` frames). The keyframe whip of the same name in takes_api
//                                         (whipPan(at, sub, ...)) is unchanged: alias this one.
//   irisWipe(frame, dur = 12, opts)       circular reveal overlay, cubic ease-in-out (V3.1): 'out' is fully open on frame-12 and
//                                         fully black on frame-1; 'inout' closes before `frame`, opens after.
import type {V3} from '../core/clock';

const FPS = 30;
export type CamFx =
  | {k: 'handheld'; intensity: number; from: number; to: number}
  | {k: 'crash'; at: number; zoom: number; shake: number; hold?: number}
  | {k: 'whip'; at: number; dur: number; target: V3; stretch: number; blur: number; hold?: number; overshoot?: number}
  | {k: 'iris'; at: number; dur: number; mode: 'in' | 'out' | 'inout'; center: [number, number]; color: string; ring: string}
  | {k: 'shake'; at: number; dur: number; amp: number}
  | {k: 'hitstop'; at: number; dur: number; zoom: number; shake: number}
  | {k: 'dissolve'; at: number; len: number};

// ---------------------------------------------------------------- creators (data) ----------------------------------------
/** breathing sway override for real frames [from, to) (intensity 0 = off, 1 = default, 2 = nervous) */
export const handheldDrift = (intensity = 1, from = 0, to = Infinity): CamFx => ({k: 'handheld', intensity, from, to});
/** snap zoom at `triggerFrame` (real frame) to `zoomFactor` x magnification (1.2-1.4 reads as a punch) */
export const crashZoom = (triggerFrame: number, zoomFactor = 1.3, o: {shake?: number; hold?: number} = {}): CamFx =>
  ({k: 'crash', at: triggerFrame, zoom: zoomFactor, shake: o.shake ?? 1, hold: o.hold});
/** whip the aim to `targetPos` (world) over `duration` frames (6-10 reads as a whip). V3.1: fast cubic travel that lands past the
 *  target by `overshoot` (aim fraction, default 0.07) and settles back over 2 frames. */
export const whipPan = (startFrame: number, duration: number, targetPos: V3, o: {stretch?: number; blur?: number; hold?: number; overshoot?: number} = {}): CamFx =>
  ({k: 'whip', at: startFrame, dur: Math.max(2, duration), target: targetPos, stretch: o.stretch ?? 0.14, blur: o.blur ?? 12, hold: o.hold, overshoot: o.overshoot ?? 0.07});
/** circular reveal. 'out' = closes to `color` and is fully shut ON frame `frame - 1`, then stays closed; 'in' = fully shut on `frame`,
 *  fully open on `frame + dur - 1`; 'inout' = both (a cut sits at `frame`). V3.1: default 12 frames, cubic ease-in-out (clean snap). */
export const irisWipe = (frame: number, dur = 12, o: {mode?: 'in' | 'out' | 'inout'; center?: [number, number]; color?: string; ring?: string} = {}): CamFx =>
  ({k: 'iris', at: frame, dur: Math.max(2, dur), mode: o.mode ?? 'inout', center: o.center ?? [0.42, 0.42], color: o.color ?? '#0b1630', ring: o.ring ?? '#ffbe55'});

/** Ricks Clips grammar (references/09_REFERENCE_SCORECARD.md): a 3-6 frame cross-dissolve on a take boundary, for a change of
 *  place or time. `frame` = real frame of the cut (the first frame of the incoming take, e.g. rf(R.s08)); it snaps to the
 *  exact take boundary within 2 frames. The blend is done AFTER the render by tools/dissolve.py (render.ps1 runs it when
 *  takes.ts uses crossDissolve), centred on the cut: the outgoing shot fades out over `len` frames while the incoming fades in.
 *  The Remotion studio preview still shows a plain cut. */
export const crossDissolve = (frame: number, len = 5): CamFx => ({k: 'dissolve', at: Math.round(frame), len: Math.min(8, Math.max(3, Math.round(len)))});
/** the dissolves of a CamFx list, snapped to the take boundaries (cut frames); `off` = dissolves further than 2 frames from any cut */
export function dissolveList(fx: readonly CamFx[], cutFrames: number[]) {
  const list: {at: number; len: number}[] = [], off: number[] = [];
  for (const e of fx) {
    if (e.k !== 'dissolve') continue;
    const near = cutFrames.reduce((b, c) => (Math.abs(c - e.at) < Math.abs(b - e.at) ? c : b), Infinity);
    if (Math.abs(near - e.at) <= 2) list.push({at: near, len: e.len}); else off.push(e.at);
  }
  return {list: list.sort((a, b) => a.at - b.at), off};
}
/** the first real frame of each take after the first (camera.ts CUTS are real seconds; a take starts on the first frame at/after t0) */
export const cutFramesOf = (cutsSec: readonly number[]) => cutsSec.map((t) => Math.ceil(t * 30 - 1e-6));

/** Day 2: screen micro-shake (no zoom) for impacts such as a stamp slam. Decaying alternating jolt over `dur` frames (real frames). */
export const camShake = (frame: number, amp = 1, dur = 8): CamFx => ({k: 'shake', at: frame, dur: Math.max(2, dur), amp});

/** STUDIO V4 Chunk 4: hit-stop on a peak impact (real frame `frame`): PersonP `impact` trigger (squash peak on the trigger frame),
 *  `jump` trigger + 20 (landing squash), `punch` trigger + 2 (reactionPunch squash peak), a collision, a stamp slam. The story clock (characters, props, FX, captions) FREEZES on `frame` for `dur` more frames
 *  (default 2), then jumps back onto the real clock, so voice sync never drifts. The camera keeps running on the real clock and
 *  fires a synchronized impulse: an instant `zoom` punch (default 1.04x) held through the freeze, then an instant falloff
 *  (35 % -> 10 % -> 0 over 2 frames) with a 2-frame alternating micro-jolt. Render/Video.tsx applies the freeze automatically. */
export const hitStop = (frame: number, o: {dur?: number; zoom?: number; shake?: number} = {}): CamFx =>
  ({k: 'hitstop', at: frame, dur: Math.max(1, Math.round(o.dur ?? 2)), zoom: o.zoom ?? 1.04, shake: o.shake ?? 1});

// ---------------------------------------------------------------- evaluators (pure) -------------------------------------
/** STUDIO V4 C4: the real frame whose story state is shown at real frame `fr` (frozen inside a hit-stop window, else `fr` itself) */
export function hitStopFrame(fr: number, fx: readonly CamFx[]): number {
  for (const e of fx) if (e.k === 'hitstop' && fr > e.at && fr < e.at + e.dur + 1 - 1e-6) return e.at;
  return fr;
}
/** STUDIO V4 C4: hit-stop camera impulse at real frame fr: magnification z + micro-jolt angles (same units as crashAt) */
export function hitStopAt(fr: number, e: Extract<CamFx, {k: 'hitstop'}>) {
  const d = Math.floor(fr - e.at + 1e-6), a = e.zoom - 1;
  if (d < 0 || d > e.dur + 2) return {z: 1, yaw: 0, pitch: 0};
  const z = d <= e.dur ? 1 + a : d === e.dur + 1 ? 1 + 0.35 * a : 1 + 0.1 * a;   // instant on, held over the freeze, instant falloff
  const j = d === 0 ? 1 : d === 1 ? -0.7 : d === e.dur + 1 ? 0.35 : 0;          // alternating jolt on the impact frames
  return {z, yaw: j * 0.003 * e.shake, pitch: -j * 0.0045 * e.shake};
}
/** micro-shake angles (rad, frame-relative units like crashAt) at real frame fr; zeros outside the window */
export function shakeAt(fr: number, e: Extract<CamFx, {k: 'shake'}>) {
  const d = Math.floor(fr - e.at + 1e-6);
  if (d < 0 || d >= e.dur) return {yaw: 0, pitch: 0, roll: 0};
  const dec = Math.pow(1 - d / e.dur, 1.6) * e.amp, s = d % 2 === 0 ? 1 : -1;
  return {yaw: s * 0.0035 * dec * (d % 3 === 1 ? 0.5 : 1), pitch: -s * 0.0065 * dec, roll: s * 0.004 * dec};
}
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const backOut = (u: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const smooth = (u: number) => { u = cl(u); return u * u * (3 - 2 * u); };
/** fast-in / soft-out whip ease (velocity peak ~35 %) */
export const whipEase = (u: number) => { u = cl(u); return 1 - Math.pow(1 - smooth(Math.pow(u, 0.8)), 1.6); };

/** breathing sway at real frame `fr`: small offsets in camera space (metres scale with `dist`) + angles (rad) */
export function handheldOffset(fr: number, intensity: number, dist = 4) {
  if (intensity <= 0) return {dx: 0, dy: 0, dz: 0, yaw: 0, pitch: 0, roll: 0};
  const t = fr / FPS, k = intensity, TAU = Math.PI * 2;
  const s = (p: number, ph: number) => Math.sin(TAU * t / p + ph);
  const m = Math.min(1, dist / 4) * 0.012 * k;   // ~1.2 cm at 4 m: breathing, never jitter
  return {
    dx: m * (0.7 * s(4.3, 0.4) + 0.3 * s(2.9, 2.1)), dy: m * (0.6 * s(3.4, 1.3) + 0.4 * s(5.7, 0.2)), dz: m * 0.5 * s(6.1, 2.7),
    yaw: k * 0.0021 * (0.65 * s(5.3, 0.9) + 0.35 * s(3.1, 4.0)), pitch: k * 0.0016 * (0.6 * s(3.7, 2.2) + 0.4 * s(6.7, 0.5)),
    roll: k * 0.0026 * (0.7 * s(7.9, 1.7) + 0.3 * s(4.9, 3.3)),
  };
}
/** handheld intensity at real frame fr: last matching CamFx override, else the video default */
export function handheldAt(fr: number, fx: readonly CamFx[], base: number) {
  let k = base; for (const e of fx) if (e.k === 'handheld' && fr >= e.from && fr < e.to) k = e.intensity; return k;
}
/** crash zoom: magnification + micro-shake angles at real frame fr. `end` = real frame the effect stops (take end). */
export function crashAt(fr: number, e: Extract<CamFx, {k: 'crash'}>, end: number) {
  const d = Math.floor(fr - e.at + 1e-6);
  if (d < 0 || fr >= Math.min(end, e.hold !== undefined ? e.at + e.hold : Infinity)) return {z: 1, yaw: 0, pitch: 0};
  const z = d < 4 ? 1 + (e.zoom - 1) * backOut((d + 1) / 4) : e.zoom;   // frames 0-3: snap with ~9 % overshoot, lands on frame 3
  const sh = d === 4 ? 1 : d === 5 ? -0.6 : 0;                           // frames 4-5: micro-shake
  return {z, yaw: sh * 0.0042 * e.shake, pitch: -sh * 0.0055 * e.shake};
}
/** V3.1 cubic ease-in-out */
export const inOutCubic = (u: number) => { u = cl(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
/** whip: blend weight of the aim towards the target (> 1 = past it), fov stretch factor, blur px.
 *  V3.1: frames at..at+dur-1 = fast cubic travel ending at 1 + overshoot, then a 2-frame settle (1 + 0.45 os, 1 + 0.12 os), then 1. */
export function whipAt(fr: number, e: Extract<CamFx, {k: 'whip'}>, end: number) {
  if (fr < e.at || fr >= Math.min(end, e.hold !== undefined ? e.at + e.dur + 2 + e.hold : Infinity)) return {w: 0, fovK: 1, blur: 0};
  const os = e.overshoot ?? 0, d = Math.floor(fr - e.at + 1e-6);
  if (d >= e.dur) return {w: d === e.dur ? 1 + 0.45 * os : d === e.dur + 1 ? 1 + 0.12 * os : 1, fovK: 1, blur: 0};
  const u = (d + 1) / e.dur, b = Math.sin(Math.PI * cl((d + 0.5) / e.dur)) ** 2;
  return {w: inOutCubic(u) * (1 + os), fovK: 1 + e.stretch * b, blur: e.blur * b};
}
/** iris radius as a fraction of the frame diagonal (1 = fully open, 0 = closed); null = not active.
 *  V3.1: close = frames at-dur .. at-1 (fully shut ON at-1), open = at .. at+dur-1 (fully open ON at+dur-1), cubic ease-in-out. */
export function irisAt(fr: number, e: Extract<CamFx, {k: 'iris'}>): number | null {
  const close = e.mode !== 'in', open = e.mode !== 'out', d = Math.floor(fr - e.at + 1e-6), n = Math.max(1, e.dur - 1);
  if (close && d >= -e.dur && d < 0) return 1 - inOutCubic((d + e.dur) / n);
  if (open && d >= 0 && d < e.dur) return inOutCubic(d / n);
  if (!open && d >= 0) return 0;   // 'out' stays closed (an ending)
  return null;
}
