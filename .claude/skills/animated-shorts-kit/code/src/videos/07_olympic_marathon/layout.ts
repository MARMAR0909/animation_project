// Short #7 layout: 1904 Dirt Track & Orchard. Every coordinate the story uses lives here (stage / takes / set / solids import it).
// World: track runs along x, camera looks toward -z. Track z 5.2..11.4; fence z 4.7; orchard z < 3.5; finish arch across the track at x = 7..
// Mobile safe zone (CLAUDE.md s7.5): faces + hero props stay in the centre-left 65 %.
import type {V3} from '../../engine/core/clock';
import type {ThumbnailSpec} from '../../engine/noxbit/thumbnail';
export const HERO_P: V3 = [-0.6, 0, 7.4];
export const SIDE_P: V3 = [0.8, 0, 7.6];
export const TRACK = {x0: -22, x1: 22, z0: 5.2, z1: 11.4};
export const FENCE = {x0: -20, x1: 20, z: 4.7, h: 1.1};
export const ORCHARD = {x0: -20, x1: 20, rows: [1.6, -1.6, -4.8, -8.0], step: 3.4};
export const TABLE_P: V3 = [-5.2, 0, 5.9];          // the single water station (s05)
export const BANNER = {x0: 5.6, x1: 11.6, z: 5.0, h: 5.2};   // 1904 Olympic stadium finish arch
export const CAR_P: V3 = [-9.5, 0, 9.4];            // pace car, faces +x
export const APPLES_P: V3 = [3.3, 0, 5.9];          // rotten apple pile by the fence (s08)
export const DOGS_P: V3 = [9.5, 0, 9.4];            // wild dogs (s09), run toward -x
export const MOWER_P: V3 = [-3.2, 0, 7.2];          // ATHLETE lawnmower in the ~0:35 analogy (s14-s15)
export const MEDAL_P: V3 = [0.4, 1.1, 8.0];         // gold medal (s18)
export const BOWL_P: V3 = [-5.0, 0.92, 5.9];        // raw egg bowl on the station table
/** Frame 0 VISUAL SHOCK: the glowing RAT POISON bottle (oversized, s = 1.3) clutched at Hicks's chest, brandy flask in the other hand. */
export const SHOCK_P: V3 = [-0.38, 0.13, 7.85];
/** ~0:35 ANALOGY cutaway pocket (clear of the hero's set so the camera can fly there). */
export const ANALOGY_P: V3 = MOWER_P;
export const CAT_P: V3 = [-0.8, 1.1, 4.7];           // hidden dark-blue cat, s05: sitting on a fence post (x = -20 + 1.6k) right of the water table
export const CAR_Z = 9.4;                           // pace car lane (s06-s07)
// ---- Chunk 3 (s11-s20) ----
export const MILE_P: V3 = [2.4, 0, 5.7];            // "MILE 9" marker post (s11), label faces +z
export const EASEL_P: V3 = [2.6, 0, 6.9];           // Lorz's "WINNER" claim board (s13), REVOKED stamp lands on it
export const FINISH_X = 7.4;                        // chalk finish line + ribbon (s16-s18), in front of the stadium banner
export const FINISH_Z = {z0: TRACK.z0, z1: TRACK.z1};
export const CARRY_Z = 8.1;                         // lane Hicks is carried along (s16-s20)
export const FINAL_P: V3 = [9.9, 0, 8.0];           // closing tableau: Hicks + medal (s19-s20)
export const MOWER_S = 1.5;                         // analogy mower scale
export const MOWER_RY = -0.1;                       // yaw: ATHLETE label faces the camera (camera looks toward -z)
export const THUMB: ThumbnailSpec = {hero: {p: HERO_P}, prop: {p: [SHOCK_P[0], 1.0, SHOCK_P[2]], size: [1.7, 0.9, 0.6]}};





