// STORY layout: where the Short #1 props stand (pure data, shared by stage.ts, set.tsx, takes.ts and solids.ts).
import type {V3} from '../../engine/core/clock';

export const TOWER: V3 = [12.5, 0, 0.0];            // workshop: pudding tower beside the hero (s01, s02)
export const TABLE: V3 = [12.44, 0, 0.74];           // workshop: small table for the pushed-away cup (s02)
export const TABLE_TOP = 0.7;
export const SIGN: V3 = [0.35, 0, -1.2];             // grocery: stand with the offer sign (s04, s05)
export const SIGN_TOP = 0.62, SIGN_S = 1.15;
export const RACK: V3 = [0.9, 0, -1.5];             // grocery: pudding display shelf (s06, s07, empty in s10)
export const RACK_Y = [0.3, 0.66, 1.02];             // board tops
export const MID_TAG: V3 = [RACK[0], 0.5, RACK[2] + 0.205];   // raised price card on the middle board edge
export const TOP_TAG: V3 = [RACK[0] - 0.46, 0.9, RACK[2] + 0.205];
export const TAG_S = 1.6;
/** s12-s16 "the house": pudding stacks round the workshop [x, y, z, nx, ny, nz] (bench top, shelf, trestle, crates, floor) */
export const HOUSE: [number, number, number, number, number, number][] = [
  [10.65, 0.92, -1.1, 4, 4, 2], [12.12, 0.92, -1.12, 4, 2, 2], [13.3, 1.72, -1.15, 5, 3, 2],
  [10.4, 0, -0.35, 3, 9, 3], [11.05, 0, -0.55, 4, 5, 2], [13.05, 0, -0.55, 4, 8, 2], [13.7, 0, -0.1, 3, 6, 3],
  [10.5, 0.79, 0.9, 6, 3, 1], [13.55, 0.65, 0.9, 3, 4, 2], [10.45, 0, 1.55, 3, 5, 3], [13.6, 0, 1.6, 3, 4, 3],
];
export const HOUSE_MID: [number, number, number, number, number, number][] = [   // s12 only (floor, in front of the bench)
  [11.55, 0, -0.35, 4, 7, 2], [12.05, 0, 0.1, 5, 4, 2], [12.55, 0, -0.35, 4, 10, 2], [11.0, 0, 0.35, 3, 5, 2], [13.1, 0, 0.25, 4, 5, 2], [10.9, 0.92, -1.1, 6, 3, 2],
];
export const CLOCK_P: V3 = [11.52, 1.78, -1.38], CAL_P: V3 = [12.12, 1.78, -1.38];   // s13 wall clock + calendar
export const PILE: V3 = [12.42, 0, 0.5];             // s13: heap of barcode labels round the hero
export const VTABLE: V3 = [12.05, 0, 0.14];          // s15: the volunteers' peeling table
export const VTABLE_TOP = 0.55;
export const VSIGN: V3 = [-0.1, 0, 6.0];             // s14: volunteer sign on the sidewalk
export const VSIGN_S = 1.15;
export const REG: V3 = [-2.6, 1.05, 1.6];            // s17: the kit's register on the counter
export const TOTAL_TAG: V3 = [-2.6, 1.6, 1.66];      // s17: price flag on top of the register
export const GLOBE: V3 = [0.3, 0.55, 6.35];          // s18: globe base (on a stand)
export const CARD: V3 = [-0.1, 0.95, 6.95];          // s18: gold card centre
export const ONE: V3 = [0.0, 0.7, -0.6];             // s19: single cup on a stand
export const FORM: V3 = [0.0, 0.72, 6.5];            // s20: tax form (centre of its bottom face)
/** s09 car cargo, in car space (nose = +x, roof top about y 1.75) */
export const ROOF_Y = 1.77;
