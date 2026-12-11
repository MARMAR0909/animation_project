// STORY layout for Short #5 (the infinite ticket). Only the set of the current shot is drawn (set.tsx).
//   cabin  the first-class cabin of Short #2, reused as is and slid forward by CABIN_OFF, plus a closing front wall
//   hq     Short #2's bank lobby reskinned as a 1987 airline headquarters (enclosed on all sides)
import type {V3} from '../../engine/core/clock';
import {SEAT_R, SEAT_YAW, CB_X0, CB_X1, CB_BACK, CB_FRONT} from '../03_dollar_coin/layout';

// ---------- cabin ----------
export const CABIN_OFF: V3 = [0, 0, 28];
export const CAB = {x0: CB_X0, x1: CB_X1, back: CB_BACK + CABIN_OFF[2], front: CB_FRONT + CABIN_OFF[2], h: 3.0};
export {SEAT_YAW};
export const SEAT: V3 = [SEAT_R[0] + CABIN_OFF[0], 0, SEAT_R[2] + CABIN_OFF[2]];
/** point in the frame of Steve's seat (x to its right, z the way it faces) */
export const inSeat = (x: number, y: number, z: number): V3 => [SEAT[0] + x * Math.cos(SEAT_YAW) + z * Math.sin(SEAT_YAW), y, SEAT[2] - x * Math.sin(SEAT_YAW) + z * Math.cos(SEAT_YAW)];
export const STEVE_P: V3 = inSeat(0, -0.03, 0.46);                    // front edge of the cushion: legs hang clear of the seat
export const FOOTREST_P: V3 = inSeat(0, 0, 0.66), FOOTREST_TOP = 0.218;
/** hero camera azimuth in the cabin (deg) and the matching screen axes on the floor */
export const AZ = -30;
const R = AZ * Math.PI / 180;
export const RIGHT: V3 = [Math.cos(R), 0, -Math.sin(R)], TOWARD: V3 = [Math.sin(R), 0, Math.cos(R)];
/** point relative to Steve: r metres to screen right, d metres toward the hero camera, at height y */
export const byS = (r: number, y: number, d: number): V3 => [STEVE_P[0] + RIGHT[0] * r + TOWARD[0] * d, y, STEVE_P[2] + RIGHT[2] * r + TOWARD[2] * d];
export const TRAY_TOP = 0.56;
export const TRAY_P: V3 = byS(0.46, 0, 0.4);
export const PASS_W = 0.42, PASS_H = 0.265;
export const PASS_P: V3 = [TRAY_P[0], TRAY_TOP + PASS_H / 2 + 0.022, TRAY_P[2]];

/** cabin window bay (s05-s06): front face of the boxed-in window, its sill height, and the cat's spot on the sill */
export const WIN_P: V3 = [-11.4, 0, 2.58];
export const LEDGE_TOP = 1.1;
export const CAT_P: V3 = [WIN_P[0] - 0.2, LEDGE_TOP, WIN_P[2] + 0.15];
/** s06: the random stranger: walks in from the left and stops beside Steve */
export const GUEST_FROM: V3 = byS(-1.35, 0, 0.45), GUEST_P: V3 = byS(-0.72, 0, 0.52);

// ---------- 1987 ticket counter (the HQ room again, CTR_DX to the right) ----------
export const CTR_DX = 10;
export const CTR: V3 = [22.2, 0, 6.0], CTR_W = 2.2, CTR_D = 0.55, CTR_TOP = 0.62;
export const BUY_P: V3 = [20.92, 0, 6.6];
export const CLERK_P: V3 = [22.42, 0, 5.4];
export const PASS1_P: V3 = [21.68, CTR_TOP, 6.1], PASS2_P: V3 = [22.24, CTR_TOP, 6.1];

// ---------- 1987 airline HQ ----------
export const HQ = {cx: 12.2, x0: 8.6, x1: 15.8, back: 2.0, front: 12.0, h: 3.8};
export const DESK_P: V3 = [HQ.cx, 0, 6.0], DESK_W = 2.4, DESK_D = 0.95, DESK_TOP = 0.58;
export const BOSS_P: V3 = [HQ.cx, 0, 5.22];
export const FILE_P: V3 = [9.9, 0, 6.5];                          // passenger-file easel (BANNED)
export const AIDE_P: V3 = [10.74, 0, 6.62];
export const CHART_P: V3 = [14.25, 0, 6.15];                      // cash-crisis chart easel
export const CHART_AIDE_P: V3 = [13.62, 0, 5.4];
export const CRT_P: V3 = [HQ.cx - 0.82, DESK_TOP, 5.92];
export const PHONE_P: V3 = [HQ.cx + 0.86, DESK_TOP, 6.1];
export const LEDGER_P: V3 = [HQ.cx - 0.36, DESK_TOP, 6.24];
export const DRAWER_P: V3 = [HQ.cx + 0.36, DESK_TOP, 6.2];
export const CARD_FROM: V3 = [HQ.cx - 0.02, DESK_TOP + 0.012, 5.7], CARD_TO: V3 = [HQ.cx - 0.02, DESK_TOP + 0.012, 6.34];
export const REVEAL_P: V3 = [HQ.cx, 0.74, 6.68];

// ---------- s07 gate counter (the HQ room a third time, GATE_DX to the right) ----------
export const GATE_DX = 20, GCX = HQ.cx + GATE_DX;
export const GPOD: V3 = [33.0, 0, 5.9], GPOD_W = 0.9, GPOD_D = 0.5, GPOD_TOP = 0.66;
export const VAL_P: V3 = [32.76, GPOD_TOP, 6.09], VAL_H = 0.11;        // ticket-punch validator on the podium
export const GS_P: V3 = [32.28, 0, 6.36];                             // Steve
export const GG_P: V3 = [31.36, 0, 6.4];                             // the shocked stranger
export const GA_P: V3 = [33.14, 0, 5.28];                             // gate agent behind the podium
export const FLASH_P: V3 = [32.86, 1.12, 6.38];                        // where the punched pass is flashed

// ---------- s08 buffet analogy: a closed dream hall of its own ----------
export const FXR = {cx: 45, x0: 41, x1: 49, back: 2.0, front: 12.0, h: 3.8};
export const DOME_P: V3 = [45.1, 0, 4.6], DOME_R = 0.64, DRUM_H = 0.56;
export const BELT_A: V3 = [43.1, 0, 6.28], BELT_B: V3 = [44.68, 0, 4.95], BELT_TOP = 0.6;
export const SHRIMP_P: V3 = [45.38, 0, 6.2], SHRIMP_TOP = 0.52, SHRIMP_R = 0.3;
export const BED_P: V3 = [46.1, 0, 6.12], BED_W = 0.72, BED_ROLL = 1.7;
export const SLEEP_DZ = -0.1;                                          // sleeper's offset from the bed centre

// ---------- s09 cabin, cold: mileage / cost odometer on a floor stand where the tray table stood ----------
export const ODO_P: V3 = byS(0.52, 0, 0.44), ODO_Y = 0.9;

// ---------- s10 2008 war room (the HQ room a fourth time, WAR_DX to the right) ----------
export const WAR_DX = 50, WCX = HQ.cx + WAR_DX;
export const BILL_P: V3 = [WCX, 0, 5.4], BILL_W = 0.96, BILL_H = 2.2;
export const CAL_P: V3 = [WCX + 1.12, 0, 5.4];
export const X1_P: V3 = [WCX - 0.76, 0, 6.12], X2_P: V3 = [WCX + 1.26, 0, 5.9], X3_P: V3 = [WCX - 1.12, 0, 5.38];

// ---------- s11-s12 gate again, cold ----------
export const GOOSE_P: V3 = [31.2, 0, 5.85], GOOSE_TOP = 0.54;
/** the ambush: where each one walks in from and stops */
export const AMB1_FROM: V3 = [30.35, 0, 6.65], AMB1_P: V3 = [31.5, 0, 6.5];
export const AMB2_FROM: V3 = [31.75, 0, 4.25], AMB2_P: V3 = [31.92, 0, 5.52];
export const AMB3_P: V3 = GA_P;
/** the voided pass clipped upright on the podium */
export const STAND_P: V3 = [32.84, GPOD_TOP, 6.12], VPASS_W = 0.4, STAND_Y = GPOD_TOP + 0.165;
/** s12: Steve alone under the spotlight, in the open lane in front of the podium */
export const SOLO_P: V3 = [32.0, 0, 6.95];

