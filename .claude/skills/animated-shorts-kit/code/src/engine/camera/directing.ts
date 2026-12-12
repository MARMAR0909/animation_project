// DIRECTING KIT (CLAUDE.md s15; reverse-engineered from the reference Shorts at 5 fps): the life in those videos is mostly CAMERA + FACES,
// not body animation. Their camera never stops: wide lens, very close, low angles, slow orbits, fly-ins, top-downs, prop inserts.
// These presets are plain camera keys (takes_api `U`), so they run on the existing camera engine and stay deterministic.
//   closeWide  the signature: MCU through a wide lens (fov ~62) from just below the eyes, slow orbit + push + a little Dutch roll.
//              The wide lens makes the head big and curves the room around it.
//   lowHero    MS from low (el -4, the wide lens exaggerates it; lower sinks the camera under the floor): the character towers, the set rises behind; slow arc + push.
//   flyIn      starts wide and far, swoops down and in to an MCU (big push, fov closes, crane down): an opening or a new location.
//   topDown    overhead look down (el ~68) that slowly rotates: tables, counters, maps, a character lying down.
//   chase      handheld follow with a big arc: someone moving, running, being chased.
//   insert     a prop close-up in action (tools falling, a stamp, a coin): povProp, much closer, faster creep.
//   faceOff    the reference dialogue frame: two characters either side of the frame, turned to each other, camera dead centre at
//              eye level looking straight down the set (a hall, a street, a runner), so its lines meet in the gap between the faces.
//              Stage the pair across the set's long axis (same depth) and pass the set's look-down azimuth as az; slow push, no orbit.
// Every preset accepts the usual overrides (az, el, fov, push, arc, sx, sy, fit ...).
import {U, povProp, type Setup, type Size} from './takes_api';
import type {V3} from '../core/clock';

type SubArg = string | string[];
type PO = Partial<Setup>;

export const closeWide = (at: number, sub: SubArg, o: PO & {size?: Size} = {}): Setup => {
  const {size, ...rest} = o;
  return U(at, sub, size ?? 'MCU', o.az ?? 14, o.el ?? -5, o.fov ?? 62, {push: 1.1, arc: 22, roll: 2.5, roll1: -1.5, ease: 'io', handheld: 1.3, ...rest});
};
export const lowHero = (at: number, sub: SubArg, o: PO & {size?: Size} = {}): Setup => {
  const {size, ...rest} = o;
  return U(at, sub, size ?? 'MS', o.az ?? -16, o.el ?? -4, o.fov ?? 56, {push: 1.08, arc: 16, crane: 4, ease: 'io', ...rest});
};
export const flyIn = (at: number, sub: SubArg, o: PO & {size?: Size} = {}): Setup => {
  const {size, ...rest} = o;
  return U(at, sub, size ?? 'MCU', o.az ?? -35, o.el ?? 22, o.fov ?? 70, {push: 1.45, fov1: 50, crane: -20, arc: 40, ease: 'out', occOK: true, ...rest});
};
export const topDown = (at: number, sub: SubArg, o: PO & {size?: Size} = {}): Setup => {
  const {size, ...rest} = o;
  return U(at, sub, size ?? 'MS', o.az ?? 0, o.el ?? 68, o.fov ?? 52, {push: 1.06, arc: 30, ease: 'io', occOK: true, ...rest});
};
export const chase = (at: number, sub: SubArg, o: PO & {size?: Size} = {}): Setup => {
  const {size, ...rest} = o;
  return U(at, sub, size ?? 'MS', o.az ?? 30, o.el ?? 2, o.fov ?? 58, {push: 1.12, arc: -40, handheld: 2.2, ease: 'lin', ...rest});
};
export const faceOff = (at: number, sub: SubArg, o: PO & {size?: Size} = {}): Setup => {
  const {size, ...rest} = o;
  return U(at, sub, size ?? 'MS', o.az ?? 0, o.el ?? 2, o.fov ?? 48, {push: 1.04, ease: 'io', ...rest});
};
export const insert = (at: number, prop: string | V3, o: Parameters<typeof povProp>[2] = {}): Setup =>
  povProp(at, prop, {close: 2.2, creep: 0.14, fov: 46, ...o});
