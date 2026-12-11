// Short #10 layout: every position, in one place. Three locations side by side on x (only one is drawn per shot):
//   OFFICE x -30 (BBC office, enclosed) | SHIP x 0 (MV Caroline on the North Sea, deck at y 0, sea below) | CABIN x +30 (radio cabin, enclosed).
// All stay inside the engine key light's shadow range (|x| <= 40, z 2..16). Mobile safe zone: CLAUDE.md s7.5.
import type {V3} from '../../engine/core/clock';
import type {ThumbnailSpec} from '../../engine/noxbit/thumbnail';

// ---------------- BBC office ----------------
export const OFFICE = {x0: -32.8, x1: -27.2, h: 2.6, z0: 6.2, z1: 14};
export const BUREAU_P: V3 = [-30, 0, 7.9];
export const DESK = {p: [-30, 0, 8.32] as V3, size: [1.5, 0.45, 0.5] as V3};
export const RECORD = {p: [-29.93, 0.62, 8.34] as V3, r: 0.27, tilt: -0.85};
export const CABINET = {p: [-31.9, 0, 6.65] as V3, size: [0.7, 1.15, 0.5] as V3};
export const BOOKCASE = {p: [-28.15, 0, 6.5] as V3, size: [1.2, 1.5, 0.34] as V3};
/** s02: quota board on an easel; the bureaucrat (back view) stands ~1.5 m in front of it for the over-the-shoulder close-up */
export const QUOTA_P: V3 = [-31.2, 0.95, 7.4];
export const QUOTA_VIEWER_P: V3 = [-30.9, 0, 9.1];
export const ADMIRAL_OFFICE_P: V3 = [-28.9, 0, 8.5];

// ---------------- MV Caroline + sea ----------------
/** deck top = y 0 (cast + contact AO live there). Hull outline: stern x0, straight sides to xs, pointed bow at x1; half-beam hw; sides along z = cz +- hw */
export const SHIP = {cz: 6, x0: -8, xs: 5, x1: 9.2, hw: 2.4, keel: -2.5};
export const SEA_Y = -1.55;
export const MAST = {x: -2.4, z: 5.4, h: 15, base: 0.75, top: 0.14};
export const HOUSE = {p: [-5.7, 0, 5.4] as V3, size: [3, 1.7, 2.6] as V3};      // aft deck house
export const BRIDGE = {p: [2.9, 0, 4.7] as V3, size: [2.2, 1.45, 1.8] as V3};   // wheelhouse
export const CRATES: {p: V3; s: number}[] = [{p: [-3.3, 0, 7.6], s: 0.5}, {p: [3.5, 0, 6.9], s: 0.42}];
export const DECK_DJ_P: V3 = [0.2, 0, 7.5];
export const DECK_ADMIRAL_P: V3 = [1.5, 0, 7.4];
export const BUOY_P: V3 = [2.2, SEA_Y, 13.6];

// ---------------- radio cabin ----------------
export const CABIN = {x0: 27.9, x1: 32.1, h: 2.3, z0: 6.2, z1: 14.5};
export const CABIN_DJ_P: V3 = [29.75, 0, 8.2];
export const CONSOLE = {p: [30.1, 0, 7.15] as V3, size: [2.3, 0.62, 0.55] as V3};
export const SHELVES: {x: number; w: number}[] = [{x: 28.5, w: 1.0}, {x: 31.55, w: 0.95}];
export const SHELF = {z: 6.4, h: 1.75, d: 0.3};
export const BULB = {p: [30.45, 2.3, 8.0] as V3, length: 0.5};
/** hidden dark-blue cat: on the console beside the DJ, never in front of the action */
export const CAT_P: V3 = [30.62, 0.62, 7.2];

// ---------------- Chunk 2 (s09-s16) ----------------
/** s09: teenager's bedroom (enclosed) */
export const BEDROOM = {x0: 15.5, x1: 20.5, h: 2.5, z0: 6.8, z1: 14};
export const BED = {p: [18, 0, 8.4] as V3, size: [1.5, 0.46, 0.66] as V3};
export const TEEN_P: V3 = [18.18, 0, 7.72];
/** s10: placard behind the shouting officials */
export const DEMAND_P: V3 = [-29.75, 1.72, 7.35];
export const DEMAND_BUREAU_P: V3 = [-30.35, 0, 8.9];
export const DEMAND_ADMIRAL_P: V3 = [-29.2, 0, 8.9];
/** s11-s13: naval operations room (enclosed) */
export const OPS = {x0: -20, x1: -14, h: 2.5, z0: 6.2, z1: 14};
export const CHART = {p: [-17, 0, 8.4] as V3, size: [1.5, 0.5, 0.74] as V3};
export const OPS_ADMIRAL_P: V3 = [-17, 0, 7.62];
/** s15: analogy void: passport fish between two constables */
export const VOID_P: V3 = [0, 0, 8];
export const FISH_P: V3 = [0, 0.78, 8.1];
export const COP_L_P: V3 = [-0.68, 0, 7.8];
export const COP_R_P: V3 = [0.68, 0, 7.8];
// ---------------- Chunk 3 (s17-s20) ----------------
/** s17: the admiral on his own warship, the buoy line between him and Caroline */
export const NAVY = {admiral: [-0.12, 0, 8.9] as V3, deck: {x0: -1.7, x1: 1.7, z0: 7.3, z1: 10.2}, gun: [0.72, 1.62, 7.75] as V3,
  lineZ: 2.6, sign: [-0.55, 3.35, 2.6] as V3, caroline: [-2.1, 0, -1.5] as V3};
/** s18-s20: rock party on Caroline's deck */
export const PARTY = {dj: DECK_DJ_P, record: [0.9, 0.72, 7.7] as V3, speaker: [-0.58, 0, 7.45] as V3};
/** s20: real frame of the hidden cut from the sea to the frame-0 office (the loop landing) */
export const LOOP_CUT = 1700;
/** Frame 0: bureaucrat + the record under the BANNED stamp */
export const THUMB: ThumbnailSpec = {hero: {p: BUREAU_P, height: 1.28}, prop: {p: [-29.88, 0.7, 8.34], size: [0.66, 0.5, 0.3]}};
