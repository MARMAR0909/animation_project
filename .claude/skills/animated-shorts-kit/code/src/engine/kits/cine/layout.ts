// ENGINE kits/cine/layout: world anchors of the four cinematic set kits (from the 2026-12 look lab). The areas are far apart, so one
// Short can cut between them: STREET origin | ROOM x -80 | PARK (GOLD) x +100 | BACK STREET (ALLEY) z -70.
import type {V3} from '../../core/clock';
export const ROOM_O: V3 = [-80, 0, 0];
export const GOLD_O: V3 = [100, 0, 0];
export const ALLEY_O: V3 = [0, 0, -70];
const add = (o: V3, p: V3): V3 => [o[0] + p[0], o[1] + p[1], o[2] + p[2]];

// ---- STREET (s01 / s04)
export const FACADE_N = 6.5, FACADE_S = -6.5;
export const HERO1_P: V3 = [0.2, 0, 3.5];               // s01: under lamp 1
export const LAMP1_P: V3 = [1.25, 0, 4.55];              // s01: post base (sidewalk side)
export const LAMP_S = 1.1;                                // street_lamp_01 is 3.87 m tall at scale 1 (Poly Haven, real units)
export const LAMP_HEAD = (base: V3): V3 => [base[0], 3.27 * LAMP_S, base[2]];   // the bulb inside the glass globe on top of the post
export const CAR_P: V3 = [7.0, 0, 2.55];                 // s01: parked sedan, nose toward -x (the camera side), headlights on
export const CAR_YAW = Math.PI + 0.38;                     // round 3: own car model, local +x = nose; turned so a flank and its rims show
/** car-local point (x forward, z side) -> world */
export const carPt = (x: number, y: number, z: number): V3 => [CAR_P[0] + x * Math.cos(CAR_YAW) + z * Math.sin(CAR_YAW), CAR_P[1] + y, CAR_P[2] - x * Math.sin(CAR_YAW) + z * Math.cos(CAR_YAW)];
export const LAMP2_P: V3 = [14.5, 0, 4.55];
export const LAMP3_P: V3 = [-12.5, 0, 4.55];
export const LAMP4_P: V3 = [24.0, 0, -4.55];
export const HERO4_P: V3 = [13.3, 0, 3.7];               // s04: close-up under lamp 2
export const HYDRANT_P: V3 = [-1.6, 0, 4.7];
export const BENCH_P: V3 = [9.5, 0, 5.4];

// ---- ROOM (s02)
// round 3: higher ceiling, deeper front (camera further back on a longer lens), hero close to the back wall, so the character reads
// at ~55-65 % of the room height; desk lowered to the character's waist
export const ROOM = {w: 6.4, d: 5.2, h: 3.15, front: 4.6};   // x -3.2..3.2, back wall z -2.6, front wall z +4.6 around ROOM_O
export const TABLE_P: V3 = add(ROOM_O, [-0.42, 0, -2.2]);
export const DESK_TOP = 0.66;
export const DESK_SCALE: V3 = [0.75, 1.203, 0.915];
export const DESK_LAMP_P: V3 = add(ROOM_O, [0.0, DESK_TOP, -2.32]);      // lamp base on the desk top
export const DESK_AIM: V3 = add(ROOM_O, [-0.42, DESK_TOP, -2.12]);       // the shade points at the middle of the desk
export const DESK_BULB: V3 = add(ROOM_O, [-0.295, 1.195, -2.298]);       // = deskLampGeom(DESK_LAMP_P, DESK_AIM).bulb
export const DESK_LAMP_ROT = 0;
export const HERO2_P: V3 = add(ROOM_O, [0.52, 0, -1.75]);                // right of the desk, window behind
export const CHAIR_P: V3 = add(ROOM_O, [2.15, 0, -1.9]);                 // armchair, back right
export const DESK_CHAIR_P: V3 = add(ROOM_O, [-0.72, 0, -1.5]);           // desk chair pulled out
export const SHELF_P: V3 = add(ROOM_O, [-1.85, 0, -2.3]);                // bookshelf against the back wall, left of the desk
export const WINDOW = {c: add(ROOM_O, [0.55, 1.68, -2.6]), w: 1.5, h: 1.5};
/** the optional old fridge (cosyInterior fridge) stands against the back wall; the bookshelf then moves left */
export const FRIDGE_P: V3 = add(ROOM_O, [-1.36, 0, -2.2]);
export const SHELF12_P: V3 = add(ROOM_O, [-2.42, 0, -2.3]);

// ---- GOLD (s03)
export const HERO3_FROM: V3 = add(GOLD_O, [-1.6, 0, 0.4]);
export const HERO3_TO: V3 = add(GOLD_O, [0.9, 0, 0.1]);
// round 2: low sun ~10 deg up, from the left and a little behind the scene: orange side key + rim, shadows ~5.7x as long as the
// object is tall, raking right and toward the lens across the path
export const SUN_DIR: V3 = [-0.95, 0.176, -0.25];

// ---- ALLEY (s05)
export const HERO5_FROM: V3 = add(ALLEY_O, [2.2, 0, -6.0]);
export const HERO5_TO: V3 = add(ALLEY_O, [0.3, 0, -1.2]);
export const ALLEY_LAMP_BACK: V3 = add(ALLEY_O, [1.9, 0, -9.8]);   // behind the walker: the shadow falls toward the camera
export const ALLEY_LAMP_FRONT: V3 = add(ALLEY_O, [-2.3, 0, 1.2]);   // near the camera: face fill
// round 2 dressing anchors (set.tsx draws them, look.ts lights them)
export const STREET_SPILL: {p: V3; warm: boolean}[] = [   // shop-window light on the sidewalk (s01 / s04): the shops of the blocks in view
  {p: [-4.5, 1.7, 5.5], warm: true}, {p: [3.8, 1.7, 5.5], warm: true}, {p: [11.6, 1.7, 5.5], warm: false}, {p: [19.5, 1.7, 5.5], warm: true},
  {p: [-1.6, 1.7, -5.5], warm: true}, {p: [6.8, 1.7, -5.5], warm: false}, {p: [15.6, 1.7, -5.5], warm: true}];
export const ALLEY_LANTERNS: {p: V3; rotY: number}[] = [{p: add(ALLEY_O, [-4.5, 3.0, -13.5]), rotY: Math.PI / 2}, {p: add(ALLEY_O, [4.5, 3.2, -3.8]), rotY: -Math.PI / 2},
  {p: add(ALLEY_O, [-4.5, 3.1, -25]), rotY: Math.PI / 2}];
export const ALLEY_CAFE = {z: ALLEY_O[2] - 15.5, w: 5.2};
/** street_lamp_02 wall lantern: origin at the wall bracket, local +z out of the wall, bulb at local (0, 0.675, 0.61) */
export const lanternBulb = (p: V3, rotY: number): V3 => [p[0] + Math.sin(rotY) * 0.61, p[1] + 0.675, p[2] + Math.cos(rotY) * 0.61];
