// STORY layout for Short #4 (fake rooftop suburb over Boeing Plant 2). Only the set of the current shot is drawn (set.tsx).
//   A  rooftop suburb: roof top surface at y = 0, centred on x = A.cx
//   AB cutaway (s09, s13): the factory floor stands at y = 0 centred on x = B.cx and the same rooftop is lifted to y = FH above it
//      (the checkers forbid a camera below y = 0, so the roof goes up instead of the factory going down)
//   C  art-department drafting room (enclosed)     D  dentist waiting room (enclosed)
import type {V3} from '../../engine/core/clock';

export const FH = 9;                                              // roof height above the factory floor / city ground
export const ROOF = {w: 28, z0: -14, z1: 18, slab: 0.3};          // footprint shared by the rooftop and the factory under it
export const A = {cx: -20};
export const B = {cx: 20};
export const LIFT: V3 = [B.cx - A.cx, FH, 0];                     // moves the rooftop (built at A) over the factory (AB)
export const C = {cx: 52, w: 9, d: 14, h: 3.8};
export const D = {cx: 72, w: 8, d: 13, h: 3.2};
const a = (x: number, z: number, y = 0): V3 => [A.cx + x, y, z];

// ---------- rooftop suburb ----------
export const STREET_Z = 1.5, STREET_W = 2.8;                      // burlap street along x
export const CROSS_X = A.cx + 5.2, CROSS_W = 2.4;                 // burlap street along z
export const HOUSE = {w: 2.4, d: 2.0, wall: 1.15, top: 1.8};      // model size, drawn HOUSE_K times bigger
export const HOUSE_K = 1.4;
/** length (m) of the front walk of house i, from the front wall toward +z */
export const PATHS = [1.75, 2.0, 2.0, 2.0, 2.0, 2.0, 2.3, 2.3, 2.3, 2.3, 2.0, 1.6, 2.2, 2.4];
/** [position, wall colour, roof colour] */
export const HOUSES: [V3, string, string][] = [
  [a(-1.1, 4.95), '#b4c6cc', '#6d3f39'],                               // the backyard house the lead out-tops (s06)
  [a(-10.9, -9.8), '#d9ccaa', '#6d3f39'], [a(-6.4, -10), '#b4c6cc', '#4f5666'], [a(-1.9, -9.8), '#ded9cc', '#6e5240'], [a(2.0, -10.1), '#c9ab9c', '#47604e'],
  [a(9.4, -9.8), '#d9ccaa', '#4f5666'], [a(-10, -3.6), '#bac9a8', '#6e5240'], [a(-5.2, -4.1), '#ded9cc', '#6d3f39'], [a(0.4, -3.8), '#dcc484', '#4f5666'],
  [a(9.7, -3.4), '#b4c6cc', '#6d3f39'], [a(-9.9, 6.6), '#c9ab9c', '#4f5666'], [a(-8.4, 13.2), '#ded9cc', '#47604e'], [a(10.1, 6.2), '#bac9a8', '#6d3f39'], [a(9.5, 12.8), '#dcc484', '#6e5240'],
];
export const TREES: V3[] = [a(-7.8, -6.6), a(-3.2, -6.8), a(2.8, -5.6), a(11.8, -6.6), a(-7.2, 4.2), a(8, 3.9), a(-12, 11), a(12, -0.8), a(-12.3, 16.4), a(12.3, 16.2)];
export const HERO_TREE: V3 = a(2.5, 5.4);                          // s07: the tree the crew builds
export const SIGN_P: V3 = a(-4.05, 4.45), SIGN_S = 1.2;
export const LAUNDRY_P: V3 = a(-4.2, 8.6), LAUNDRY_W = 2.4;
export const PEEL_P: V3 = a(1.5, 8.9);                             // s01: the peeled-back lawn corner
export const CHAIR_DETLIE: V3 = a(0, 8.15);                       // s15: the art director in front of the empty seats
export const CARS_FLAT: [V3, number, string][] = [[a(-8.4, 0.85), 0, '#6e342e'], [a(1.7, 2.1), Math.PI, '#34473c'], [[CROSS_X + 0.45, 0, -6.2], Math.PI / 2, '#4a4640']];
export const HERO_A: V3 = a(0, 7.8);                               // the lead's spot in the backyard
export const CHAIR_ROWS = {z: [9.6, 11.1, 12.6, 14.1], x: [-2.7, -1.62, -0.54, 0.54, 1.62, 2.7].map((x) => A.cx + x)};

// ---------- factory (AB) ----------
export const PLANES: [V3, number, 0 | 1 | 2][] = [[[B.cx - 6.2, 0, -7.4], 0.35, 0], [[B.cx + 5.6, 0, -4.2], -0.4, 1], [[B.cx - 3.4, 0, 3.2], 0.45, 2], [[B.cx - 7.2, 0, 12.2], 0.75, 2]];
export const HERO_B: V3 = [B.cx + 3, 0, 9];
export const BOARD_P: V3 = [B.cx + 3.4, 0, 6.4];                   // StatBoard3D "B-17s BUILT" (s09)
export const RIVETER_P: V3 = [B.cx - 0.75, 0, 5.75], RIVET_P: V3 = [B.cx - 1.42, 0, 5.75];   // riveter and the skin panel on its trestle

// ---------- drafting room ----------
export const MODEL_P: V3 = [C.cx, 0, 4.4], MODEL_TOP = 0.82;
export const HERO_C: V3 = [C.cx - 1.5, 0, 4.9];

// ---------- dentist ----------
export const PLANT_P: V3 = [D.cx + 0.95, 0, 4.3], PLANT_STAND = 0.5;
export const HERO_D: V3 = [D.cx - 0.15, 0, 4.35];
export const CAT_P: V3 = [D.cx - 1.1, 0, 0.55];                    // Easter egg: under a waiting-room chair (s11)
