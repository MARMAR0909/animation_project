// Short #8 layout: every position the story uses (stage / takes / set / solids import from here).
// Reuse Sets (always v3): Pub = 04 SetB (cx -11, back wall z 0, back bar cabinet z 0.1-0.63, shelves y 1.3 / 1.78 / 2.26, bar counter z 2.75-3.65 top y 0.92,
// 4 stools at cx +-1.1 / +-3.2, z 4.25, seat 0.76) and InterviewRoom = 04 SetD (cx 33, table [33, 0, 4.4]) for the ending.
// Mobile safe zone (CLAUDE.md s7.5): faces + hero props stay in the centre-left 65 %; bottom 22 % captions, right 15 % buttons.
import type {V3} from '../../engine/core/clock';
import {CX, BAR_TOP, D as ROOM_D, TABLE_D, FRONT} from '../04_atm_glitch/layout';
export {BAR_TOP, TABLE_D, FRONT};
export const PUB = CX.B;                 // -11
export const ROOM = ROOM_D.cx;           // 33
export const BAR_Z = 3.2;
const bar = (x: number, z = 3.3): V3 => [PUB + x, BAR_TOP + 0.03, z];   // a spot on the bar top

// ---- people ----
export const BARTENDER_P: V3 = [PUB + 0.2, 0, 1.95];                    // behind the bar (customer side is z > 3.65)
export const MIKE_BAR_P: V3 = [PUB + 0.1, 0, 1.95];                    // s01: Mike grins from behind the bar, the jug + poison on the bar in front of him
export const MIKE_THUMB_P: V3 = [PUB + 0.1, 0, 1.95];                 // frame 0: Mike behind the bar, the jug beside / in front of him
export const MIKE_STOOL_P: V3 = [PUB + 1.1, 0, 4.25];                  // s03: sits on the stool at x +1.1 (seat 0.76)
export const SEAT_H = 0.76;
export const REG_P: V3[] = [[PUB - 1.45, 0, 4.75], [PUB + 0.05, 0, 4.8], [PUB + 1.55, 0, 4.75]];   // 3 regulars huddled at the bar (behind the stools)
export const MIKE_WALK_FROM: V3 = [PUB + 1.1, 0, 4.9];                 // s04: hop-walks -x past the bar to the door
export const MIKE_WALK_PER_FRAME = 0.026;
// ---- props ----
export const JUG_P: V3 = bar(0.8, 3.3);                               // glowing green ANTIFREEZE jug
export const POISON_P: V3 = bar(-0.55, 3.2);                          // skull RAT POISON bottle
export const POLICY_P: V3 = [PUB + 0.1, BAR_TOP + 0.004, 3.2];         // LIFE INSURANCE policy lying on the bar (turned to read from the bartender side)
export const TAB_Y = BAR_TOP + 0.03;
export const TAB_Z = 3.4;                                              // UNLIMITED TAB card slides along the bar at this z
export const GLASS_STACK_P: V3 = bar(0.95, 3.25);                      // s04: pyramid of empty shot glasses
export const SHOTS_P: V3[] = [bar(1.55, 3.5), bar(1.75, 3.45), bar(1.95, 3.5)];   // whiskey shots on the bar
/** hidden Dark Blue Cat: perched on the TOP liquor shelf behind the bar (shelf slab top y 2.28, z 0.03-0.33), visible in s04 */
export const CAT_P: V3 = [PUB - 0.85, 2.28, 0.2];
export const CAT_S = 1.7;
/** frame-0 thumbnail: Mike at the bar beside the big jug + bottle (thumbnailCamera pads to the 65 % safe box) */
import type {ThumbnailSpec} from '../../engine/noxbit/thumbnail';
export const SHOCK_JUG: V3 = bar(0.72, 3.4);
export const SHOCK_BOTTLE: V3 = bar(-0.5, 3.3);
export const THUMB: ThumbnailSpec = {hero: {p: MIKE_THUMB_P}, prop: {p: [PUB + 0.15, BAR_TOP + 0.4, 3.4], size: [1.7, 0.85, 0.5]}};
/** ~0:35 ANALOGY cutaway spot (placeholder slot; Chunk 2 builds the real Nokia / pillow picture): beside the pub, clear of the room walls. */
export const ANALOGY_P: V3 = [-11, 0, -30];   // = VOID_C (Chunk 2)

// ---- Chunk 2 (s06-s11) ----
/** pub door in the left wall (x = PUB - 4.5, faces +x, hinge on the +z edge, swings into the room); the pictures hang at z 3.0 / 6.2 so z 4.6 is free */
export const DOOR_P: V3 = [PUB - 4.5, 0, 4.6];
export const DOOR_W = 0.94, DOOR_H = 2.1;
/** s06 pour: jug upright at JUG_REST on the bar, tipped over each tray glass in turn (set.tsx jugPose) */
export const JUG_REST: V3 = bar(2.75, 3.1);
export const POUR_SPOUT_Y = BAR_TOP + 0.3;
export const BARMAN_POUR_P: V3 = [PUB + 2.3, 0, 2.4];            // behind the bar, next to the pour
/** s06-s10: the three regulars stand at the right end so Mike's fall (s07) and the door entrance (s08) are clear */
export const REG_AWAY: V3[] = [[PUB - 1.3, 0, 1.9], [PUB - 0.2, 0, 1.9], [PUB + 0.9, 0, 1.9]];
export const MIKE_DRINK_P: V3 = [PUB + 2.2, 0, 4.15];            // s07: Mike slams the shots between two stools, then drops (head toward -x)
export const MIKE_DOOR_X = PUB - 4.1;                              // s08: Mike steps through the open door
export const MIKE_ENTER_Z = 4.6;
export const MONTAGE_P: V3 = [PUB - 0.2, BAR_TOP + 0.03, 3.25];    // s09: turpentine / sardines / rat poison swap in at this spot on the bar
/** ~0:35 ANALOGY void (s11): a standalone stage far behind the pub's back wall (z < 0), no walls, no ceiling */
export const VOID_C: V3 = [-11, 0, -30];


// ---- Chunk 3 (s12-s16) ----
/** s11 + s12 analogy void, LOCAL frames of s11 (f1000): the phone hovers, is thrown at "throwing" (fall), lands on "pillow" (impact), the pillow bursts on "broke" (burst) */
export const VOID_T = {fall: 72, impact: 112, burst: 115};
/** s13: the 1930s cab parked outside the pub door (street side of the left wall, x < PUB - 4.5), headlights toward the street camera; it lunges CAB_ROLL m toward -x */
export const CAB_P: V3 = [PUB - 7.6, 0, 6.3];
export const CAB_RY = Math.PI - 0.3;
export const CAB_ROLL = 1.3;
export const STREET_X = PUB - 4.5;               // outer face of the pub's left wall
/** s13 second half: Mike hop-walks back in through the door with a bandage (local frame of s13 where the cut happens) */
export const S13_CUT = 24;
export const MIKE_BACK_X0 = PUB - 4.1;   // = MIKE_DOOR_X: he appears in the open doorway (the checker forbids crossing the wall)
export const MIKE_BACK_PER_FRAME = 0.034;
/** s16: the 4 conspirators sit in a row on the suspect side of the interview table (2 chairs from SetD + 2 added in set.tsx) */
export const ROOM_SEAT_X = [-1.15, -0.35, 0.45, 1.25];
export const ROOM_SEAT_Z = 3.55;
