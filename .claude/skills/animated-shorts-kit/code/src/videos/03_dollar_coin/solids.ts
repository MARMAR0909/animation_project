// STORY solids for the checkers + gate waivers (every waiver needs a reason the user accepted).
// Town block + the hand-built grocery and workshop (boxes follow engine/kits/grocery/store.tsx) + the new bank lobby and cabin walls.
// One-shot props (stands, laptop, box stacks, seats) are not listed: the list is the same for every frame.
import {townSolids} from '../../engine/kits/downtown/townData';
import {HOME_X0, HOME_X1, HOME_BACK, HOME_FRONT, BK_X0, BK_X1, BK_BACK, COUNTER, COUNTER_W, CB_X0, CB_X1, CB_BACK, MH_X0, MH_X1, MH_BACK, MH_FRONT, MH_H} from './layout';
type Box = [number, number, number, number, number, number, string];
const GROCERY: Box[] = [
  [-4.1, -3.95, 0, 3.6, -14, 4, 'grocery left wall'], [3.95, 4.1, 0, 3.6, -14, 4, 'grocery right wall'], [-4, 4, 0, 3.6, -14.1, -13.95, 'grocery back wall'],
  [-4.1, -1.2, 0, 3.6, 3.94, 4.18, 'grocery front left'], [1.2, 4.1, 0, 3.6, 3.94, 4.18, 'grocery front right'], [-1.2, 1.2, 2.62, 3.6, 3.94, 4.18, 'grocery door head'],
  [-1.56, -1.12, 0, 2.2, -11.9, -2.2, 'aisle shelf left'], [1.12, 1.56, 0, 2.2, -11.9, -2.2, 'aisle shelf right'],
  [-1.2, -0.88, 0, 2.6, 2.95, 4.1, 'open door left'], [0.88, 1.2, 0, 2.6, 2.95, 4.1, 'open door right'],
  [-3.26, -1.54, 0, 1.05, 1.18, 2.02, 'counter'],
  [-2.42, -1.98, 0, 0.55, -1.62, -1.18, 'can pyramid left'], [1.98, 2.42, 0, 0.55, -1.62, -1.18, 'can pyramid right'],
];
const WORKSHOP: Box[] = [
  [9.9, 10.0, 0, 3.2, -1.5, 3.95, 'workshop left wall'], [14.0, 14.1, 0, 3.2, -1.5, 3.95, 'workshop right wall'], [9.9, 14.1, 0, 3.2, -1.56, -1.45, 'workshop back wall'],
  [10.25, 12.55, 0, 0.95, -1.46, -0.74, 'workbench'], [12.73, 13.87, 0, 1.75, -1.42, -0.88, 'workshop shelf'],
  [9.85, 11.15, 0, 0.8, 0.7, 1.08, 'trestle'], [13.28, 13.82, 0, 0.65, 0.68, 1.12, 'workshop crates'],
];
const BANK: Box[] = [
  [BK_X0 - 0.1, BK_X0, 0, 3.8, BK_BACK, -12.8, 'bank left wall'], [BK_X1, BK_X1 + 0.1, 0, 3.8, BK_BACK, -12.8, 'bank right wall'], [BK_X0, BK_X1, 0, 3.8, BK_BACK - 0.1, BK_BACK, 'bank back wall'],
  [COUNTER[0] - COUNTER_W / 2, COUNTER[0] + COUNTER_W / 2, 0, 1.05, COUNTER[2] - 0.35, COUNTER[2] + 0.35, 'bank counter'],
];
const HOME: Box[] = [
  [HOME_X0 - 0.1, HOME_X0, 0, 3.6, HOME_BACK, HOME_FRONT, 'den left wall'], [HOME_X1, HOME_X1 + 0.1, 0, 3.6, HOME_BACK, HOME_FRONT, 'den right wall'], [HOME_X0, HOME_X1, 0, 3.6, HOME_BACK - 0.1, HOME_BACK, 'den back wall'],
];
const CABIN: Box[] = [
  [CB_X0 - 0.1, CB_X0, 0, 3.2, CB_BACK, -13.6, 'cabin left wall'], [CB_X1, CB_X1 + 0.1, 0, 3.2, CB_BACK, -13.6, 'cabin right wall'], [CB_X0, CB_X1, 0, 3.2, CB_BACK - 0.1, CB_BACK, 'cabin back wall'],
];
const MINT_HALL: Box[] = [
  [MH_X0 - 0.1, MH_X0, 0, MH_H, MH_BACK, MH_FRONT, 'mint hall left wall'], [MH_X1, MH_X1 + 0.1, 0, MH_H, MH_BACK, MH_FRONT, 'mint hall right wall'], [MH_X0, MH_X1, 0, MH_H, MH_BACK - 0.1, MH_BACK, 'mint hall back wall'],
];
export const SOLIDS: Box[] = [...townSolids(), ...GROCERY, ...WORKSHOP, ...HOME, ...BANK, ...CABIN, ...MINT_HALL];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0 && !b[6].startsWith('far car'));
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
