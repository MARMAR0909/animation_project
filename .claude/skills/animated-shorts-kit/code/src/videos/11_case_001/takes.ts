// Camera rules (approved shot plan): slow push-in for narration, tilt-down for the rear stair jump (s11-s12),
// hard cut to a close-up for the river cash reveal (s15). Subjects are prop boxes [centre, half-size] in metres:
// the half-width sets the framing (visible width ~ 2.5 x half-width).
import {K, pushIn, povProp, take, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {crashZoom, type CamFx} from '../../engine/camera/punch';
import {SHOT_REAL as R} from './timeline';
import {CUE, TILT_TOP, TILT_LOW} from './layout';

const box = (x: number, y: number, hx: number): [[number, number, number], [number, number, number]] => [[x, y, 0], [hx, 0.3, 0.01]];
const TILT_HX = 1.05, TILT_FOV = 36;
// pure tilt: key B looks down by `TILT_EL` from the same spot as key A (distance + box scaled to match)
const TILT_D = (TILT_HX / 0.8) / (Math.tan((TILT_FOV * Math.PI) / 360) * 0.5625);
const TILT_EL = (Math.atan((TILT_TOP - TILT_LOW) / TILT_D) * 180) / Math.PI;

export const PROPS: Props = {
  thumb: box(0, 1.15, 0.78),
  gate: box(0.05, 1.05, 1.0),
  ticket: box(0, 1.05, 0.72),
  cabin: box(0, 0.95, 0.9),
  demand: box(0, 0.95, 0.78),
  chutes: box(0, 0.85, 0.92),
  tarmac: box(0, 0.95, 0.95),
  released: box(0.1, 0.85, 1.0),
  climb: box(0, 1.5, 1.2),
  forest: box(0, 1.35, 1.2),
  storm: box(0, 2.0, 1.1),
  tiltTop: box(0, TILT_TOP, TILT_HX),
  tiltLow: box(0, TILT_LOW, TILT_HX / Math.cos((TILT_EL * Math.PI) / 180)),
  empty: box(0.1, 2.35, 0.9),
  river: box(0, 0.9, 0.95),
  face: box(0, 0.76, 0.44),
  serial: box(0, 1.05, 0.75),
  search: box(0, 0.95, 0.85),
  file: box(0, 1.05, 0.8),
  question: box(0, 1.15, 0.8),
};

export const PUNCH = {bomb: CUE.bomb, jump: CUE.jumps, cash: Math.round(R.s15 * 30) + 10, match: CUE.matched} as const;
export const HANDHELD = 1;
export const CAM_FX: CamFx[] = [
  crashZoom(PUNCH.bomb, 1.2, {hold: 14}),
  crashZoom(PUNCH.cash, 1.12, {hold: 24}),
  crashZoom(PUNCH.match, 1.16, {hold: 20}),
];

const flat = {fov: 30, el: 2, arc: 0, dof: 4, occOK: true} as const;
const push = (name: string, why: string, prop: string, amount = 1.05): Take =>
  take(name, why, pushIn(R[name], `prop:${prop}`, 'FS', 0, {...flat, push: amount}));

export const TAKES: Take[] = [
  take('t00', 'frame 0 thumbnail', K(0, 'prop:thumb', 'FS', 0, 0, 30, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, dof: 2, occOK: true})),
  push('s01', 'slow push: Cooper walks to Flight 305', 'gate', 1.07),
  take('s02', 'close on the ticket (povProp with no viewer = straight close-up)', povProp(R.s02, 'ticket', {fov: 30, el: 2, fill: 0.5, close: 1.5, roll: 0, push: 1.07})),
  push('s03', 'slow push: the folded note, then the bomb', 'cabin'),
  push('s04', 'slow push: the ransom', 'demand'),
  push('s05', 'slow push: four parachutes (blue cat low left)', 'chutes'),
  push('s06', 'slow push: Seattle hand-over', 'tarmac'),
  push('s07', 'slow push: passengers leave', 'released'),
  push('s08', 'slow push: takeoff into the rain', 'climb'),
  push('s09', 'slow push: over the forest', 'forest'),
  push('s10', 'slow push: storm clouds', 'storm'),
  take('s11', 'rear stairs: hold, then TILT-DOWN with the jump (one take across s11-s12)',
    K(R.s11, 'prop:tiltTop', 'FS', 0, 0, TILT_FOV, {push: 1, arc: 0, settle: [0, 0.01], dof: 3, occOK: true}),
    K(CUE.jumps / 30, 'prop:tiltLow', 'FS', 0, TILT_EL, TILT_FOV, {push: 1, arc: 0, move: 'dolly', lead: 0.1, dur: 1.2, dof: 3, occOK: true})),
  push('s13', 'slow push: the empty stairs', 'empty'),
  push('s14', 'slow push: the boy by the river', 'river'),
  take('s15', 'HARD CUT close-up: the boy and the cash, pupils in', K(R.s15, 'prop:face', 'FS', 0, 0, 28, {push: 1.04, arc: 0, settle: [0, 0.01], sy: 0.22, dof: 6, ecu: true, occOK: true})),
  push('s16', 'slow push: the serial numbers', 'serial'),
  push('s17', 'slow push: the empty search', 'search'),
  push('s18', 'slow push: the FBI file', 'file'),
  push('s19', 'slow push: the question', 'question'),
  push('s20', 'loop back to the gate', 'gate', 1.03),
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
