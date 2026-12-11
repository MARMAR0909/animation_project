// STORY layout for Short #2: where the props and the two new sets stand (pure data, shared by stage.ts, set.tsx, takes.ts, solids.ts).
// New sets live in the free pockets behind the downtown block (towers start at z = -10 / -14), open toward +z so the camera can look in:
//   bank lobby    x 6.9..14.1, z -21.8..-12.8   (between the grocery and the tower at x 16..30)
//   first class   x -15.3..-8.7, z -25.6..-17.6 (between the towers at x -30..-18 and x -6..6)
import type {V3} from '../../engine/core/clock';

// ---------- the hacker's den ("home"): new set HomeDen, x -15.5..-8.5, z -12.4..-5, open toward +z ----------
export const HOME_X0 = -15.5, HOME_X1 = -8.5, HOME_BACK = -12.4, HOME_FRONT = -5.0;
/** sealed Mint boxes stacked round the workshop: [x, z, nx, ny, nz]; shown sequentially by count (bottom layer first) */
export const BOX_STACKS: [number, number, number, number, number][] = [
  [-10.7, -11.1, 3, 6, 2], [-13.3, -11.0, 3, 5, 2], [-12.0, -11.25, 3, 4, 2], [-10.65, -9.4, 2, 5, 2], [-13.35, -9.2, 3, 3, 2],
];
export const STACK_FULL = BOX_STACKS.reduce((n, s) => n + s[2] * s[3] * s[4], 0);
export const DESK: V3 = [-11.5, 0, -10.55], DESK_TOP = 0.72;
export const LAPTOP: V3 = [-11.5, DESK_TOP, -10.55];
export const BOXD: V3 = [-11.5, 0.0, -10.55];                 // single box on a stand, s02 / s07
export const BOXD_TOP = 0.7;
export const PAIR: V3 = [-11.7, 0, -10.55], PAIR_TOP = 0.72; // s09 / s17: coin and card on a stand

// ---------- U.S. MINT hall (new set MintHall, x -5.5..5.5, z -59.5..-51.5, open toward +z, full ceiling) ----------
// Free pocket far behind the town block (towers end at z = -30). Used by s03, s04, s13, s18 (no grocery store any more).
export const MH_X0 = -5.5, MH_X1 = 5.5, MH_BACK = -59.5, MH_FRONT = -51.5, MH_H = 4.4;
export const MH_Z = -62.5;                                 // old sidewalk z 6.0 -> hall z -56.5 (shift applied to the staging below)
export const MINT: V3 = [-0.1, 0, 6.0 + MH_Z];             // "U.S. MINT" banner in the hall (s03, s04, s18)
export const MINT_S = 1.15;
export const COIN_TABLE: V3 = [-1.55, 0, 6.5 + MH_Z], COIN_TABLE_TOP = 0.6;   // s04: unsold coin stacks

// ---------- street ----------
export const VAN_STOP = 0.9;                               // s12: van parks at this x (lane z 10.4)

// ---------- bank lobby ----------
export const BK: V3 = [10.5, 0, -17.0];
export const BK_BACK = -21.8, BK_X0 = 6.9, BK_X1 = 14.1, BK_FRONT = -12.8;
export const COUNTER: V3 = [10.5, 0, -19.0], COUNTER_W = 4.2, COUNTER_TOP = 1.05;
export const VAULT: V3 = [12.95, 1.6, -21.6];
export const BK_BOX: V3 = [9.3, COUNTER_TOP, -18.85];      // the opened Mint box on the counter
export const BK_COINS: V3 = [11.75, COUNTER_TOP, -18.85];  // loose coins poured out
export const BK_PAPER: V3 = [10.5, COUNTER_TOP, -18.8];    // s15: card statement
export const BK_TRUCK: V3 = [8.1, 0, -15.8];

// ---------- first class ----------
export const CB: V3 = [-12.0, 0, -22.0];
export const CB_BACK = -25.6, CB_X0 = -15.3, CB_X1 = -8.7, CB_FRONT = -17.6;
export const SEAT_L: V3 = [-13.2, 0, -24.45], SEAT_R: V3 = [-10.8, 0, -24.45];
export const TRAY_Y = 0.62;                          // wood-grain console top (solid pedestal from the floor, beside each seat)
export const CONSOLE_X = 0.74, CONSOLE_Z = 0.12;     // console centre in the seat's frame (right-hand side)
export const SEAT_YAW = -0.95;                       // seats turned to a 3/4 view, facing forward along the aisle (toward -x, a little toward the camera)
