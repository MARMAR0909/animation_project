// STORY layout for Short #3 (ATM glitch): four brand-new, fully enclosed sets. Only the set of the current shot is drawn (set.tsx).
// Every set: floor, 4 walls and a full ceiling / roof slab. Local frame: x centred on the set, back wall at z = 0, subjects at z 2..7,
// front wall at z = FRONT. All text faces +z (the camera side).
import type {V3} from '../../engine/core/clock';

export const W = 9;                       // inner width of every set (x = cx - 4.5 .. cx + 4.5)
export const FRONT = 17;                  // inner z of the front wall (rooms are 17 m deep so the camera always stays inside)
export const CX = {A: -33, B: -11, C: 11, D: 33};

// ---------- Set A: street + ATM vestibule (booth x cx +-3, z 0..6; road z 8.4..18.4) ----------
export const A = {cx: CX.A, booth: 6, boothHalf: 3, roofY: 3.3, streetHalf: 11, streetLen: 24, roadZ0: 8.4, roadZ1: 18.4};
export const ATM_P: V3 = [A.cx, 0, 0.33];            // ATM base (front faces +z), main machine
export const ATM2_P: V3 = [A.cx - 1.9, 0, 0.33];     // a second, switched-off machine
export const ATM_SCALE = 1.0;
export const HERO_ATM: V3 = [A.cx, 0, 1.55];         // hero stands here
export const TRAY_P: V3 = [A.cx + 1.95, 0, 0.35];    // shelf with the cash stacks (floor-standing counter)
export const TRAY_TOP = 0.95;
export const PATROL_Z = 10.6;

// ---------- Set B: pub ----------
export const B = {cx: CX.B, h: 4.3};
export const BAR_Z = 3.2, BAR_TOP = 0.92;             // bar counter (customer side z > BAR_Z)
export const TAPS_X = B.cx - 1.4;
export const CLOCK_B: V3 = [B.cx + 1.8, 2.95, 0.02];  // wall clock on the back wall

// ---------- Set C: penthouse ----------
export const C = {cx: CX.C, h: 3.7};
export const SOFA_C: V3 = [C.cx - 1.6, 0, 5.0];
/** sofa yaw (+ = front turns toward +x, a natural 3/4 view); the seat of the right cushion in world space and the matching figure turn */
export const SOFA_RY = 0.55;
export const SOFA_SEAT: V3 = [SOFA_C[0] + 0.9 * Math.cos(SOFA_RY) + 0.5 * Math.sin(SOFA_RY), 0, SOFA_C[2] - 0.9 * Math.sin(SOFA_RY) + 0.5 * Math.cos(SOFA_RY)];
export const SOFA_TURN = 0.42;
export const TABLE_C: V3 = [C.cx + 0.9, 0, 4.9], TABLE_TOP = 0.46;
export const SIDEBOARD_C: V3 = [C.cx + 0.2, 0, 1.1], SIDEBOARD_TOP = 0.85;
export const WIN_Z = 0.12;

// ---------- Set D: police interview room ----------
export const D = {cx: CX.D, h: 3.1};
export const TABLE_D: V3 = [D.cx, 0, 4.4], TABLE_D_TOP = 0.76;
export const CLOCK_D: V3 = [D.cx + 1.6, 2.3, 0.0];
export const MIRROR_D: V3 = [D.cx - 1.4, 1.75, 0.06];
