// 13_garbage_barge layout: every position the story uses, in one place (stage / takes / set / solids / look all import from here).
// Mobile safe zone (CLAUDE.md s7.5): faces + hero props in the centre-left 65 %; bottom 22 % = captions, right 15 % = YouTube buttons.
// LOCKED LOOK (s13): the cinematic kits cosyInterior / backStreetNight / autumnPark come from engine/kits/cine; the two sets the kits do not have
// (harbourNight, bargeSea) are STORY-LOCAL, built from procedural geometry in world.tsx (decision 5: no downloads, ASSETS stays []).
import type {V3} from '../../engine/core/clock';
import {KIT_DATA, type KitId} from '../../engine/kits/cine/data';
import type {ThumbnailSpec} from '../../engine/noxbit/thumbnail';
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** the story's own two sets live far from the kits' areas (street origin | room x -80 | park x +100 | alley z -70) */
export type SetId = KitId | 'harbourNight' | 'bargeSea' | 'partyHall';
export const HARBOUR_O: V3 = [250, 0, 0];
export const SEA_O: V3 = [-250, 0, 0];
/** the party hallway (s07): a long hall, the camera looks down it (-z) at a bright doorway into the party (reference face-off two-shot) */
export const PARTY_O: V3 = [0, 0, 200];
/** hall size (local): x -w/2..w/2, floor z1 (behind the camera) .. z0 (the end wall with the party doorway), ceiling h */
export const HALL = {w: 4.8, z0: -11.5, z1: 7, h: 3.6, door: {w: 2.6, h: 3.0}};

// ---- THE BARGE (same local frame in the harbour and at sea; local -> world with add(O, p)). Deck is y 0 (flush with the quay), water -1.25.
/** deck rectangle (local x0..x1, z0..z1); the quay edge is z = 0 in the harbour, the camera side is +z */
export const BARGE = {x0: -9, x1: 9, z0: -7.6, z1: -0.2, hullY: -1.25};
export const PILE_C: V3 = [-1.4, 0, -3.9];         // trash pile centre (footprint 4.7 x 2.7 half axes)
export const PILE_TOP = 4.1;                        // plateau height (Noodle's feet when he stands on top)
export const PILE_PLATEAU_R = 0.95;
export const WHEEL_C: V3 = [6.6, 0, -4.0];          // wheelhouse (3.6 x 3.2 x 3 m, x 4.8..8.4); the scoreboard hangs on its +z face
export const BOARD_LOCAL: V3 = [7.2, 2.15, -2.45];   // 2.4 x 1.9 m board on the wheelhouse front (x 6.0..8.4); the route chart hangs left of it
/** Noodle standing ON TOP of the pile (thumbnail, hook, loop close). Local */
export const TOP_LOCAL: V3 = [PILE_C[0] + 0.15, PILE_TOP, PILE_C[2] + 0.1];
/** the cat sits on the plateau's far edge (s08) */
export const CAT_LOCAL: V3 = [PILE_C[0] - 0.55, PILE_TOP, PILE_C[2] - 0.35];

type Local = 'harbourNight' | 'bargeSea' | 'partyHall';
const LOCAL: Record<Local, {o: V3; spot: V3; az: number}> = {
  harbourNight: {o: HARBOUR_O, spot: add(HARBOUR_O, [2.6, 0, 1.6]), az: 0},          // on the quay beside the barge; camera on the +z side
  bargeSea: {o: SEA_O, spot: add(SEA_O, [3.9, 0, -1.8]), az: 0},                      // on the deck between the pile and the wheelhouse
  partyHall: {o: PARTY_O, spot: add(PARTY_O, [-0.43, 0.013, 0]), az: 0},              // hero on the left of the runner; the camera looks straight down the hall
};
const isLocal = (k: SetId): k is Local => k === 'harbourNight' || k === 'bargeSea' || k === 'partyHall';
/** which set each shot plays in */
export const KIT_OF: Record<string, SetId> = {
  s01: 'harbourNight', s02: 'harbourNight', s03: 'harbourNight',
  s04: 'bargeSea', s05: 'harbourNight', s06: 'bargeSea',
  s07: 'partyHall',
  s08: 'bargeSea', s09: 'bargeSea',
  s10: 'backStreetNight',
  s11: 'autumnPark', s12: 'autumnPark',
  s13: 'harbourNight',
};
export const kitOf = (shot: string): SetId => KIT_OF[shot] ?? 'harbourNight';
export const spotOf = (shot: string): V3 => { const k = kitOf(shot); return isLocal(k) ? LOCAL[k].spot : KIT_DATA[k].spot; };
export const azOf = (shot: string): number => { const k = kitOf(shot); return isLocal(k) ? LOCAL[k].az : KIT_DATA[k].az; };
export const originOf = (k: Local): V3 => LOCAL[k].o;
export const isInterior = (shot: string): boolean => { const k = kitOf(shot); return k === 'partyHall' || (!isLocal(k) && KIT_DATA[k].interior); };
/** the party host stands here, beside the hero and a step back: 0.75 m across the frame (same two-shot geometry as _template s09-s12) */
export const partnerOf = (shot: string): V3 => add(spotOf(shot), [0.86, 0, 0]);   // face-off: the two either side of the runner, the hall's vanishing point between their faces
/** two-shot body yaw (rad, ~30 deg): bodyYaw = +TALK_YAW for the character on screen LEFT, -TALK_YAW on screen right */
export const TALK_YAW = 0.52;

// ---- HARBOUR (local to HARBOUR_O)
const H = (p: V3): V3 => add(HARBOUR_O, p);
/** Noodle on top of the pile (harbour) */
export const TOP_H: V3 = H(TOP_LOCAL);
export const BARGE_H: V3 = H([0, 2.2, -3.9]);               // centre of the barge + pile, for the camera
/** the harbour official stands on the quay with the clipboard (s02 hands the rent paper, s05 stamps NO) */
/** the quay face-off (s02, s05; the user's reference): the two face each other across the gangway, the barge + pile dead centre between them */
export const QUAY_FO_C: V3 = H([-1.4, 0, 2.3]);
export const OFFICIAL_P: V3 = add(QUAY_FO_C, [0.43, 0, 0]);
export const CLIPBOARD_P: V3 = add(OFFICIAL_P, [0.34, 0.78, 0.28]);   // held at his OUTER hand (screen right), clear of the gap between the faces
export const QUAY_NOODLE_P: V3 = H([-0.5, 0, 2.1]);
/** s02 / s05: Noodle opposite the official, screen left (as in the party face-off) */
export const QUAY_TALK_P: V3 = add(QUAY_FO_C, [-0.43, 0, 0]);
/** reporters: a crowd along the quay (s05) */
export const CROWD_C: V3 = H([11.0, 0, 6.5]);
export const HELI_C: V3 = H([2, 6.2, -9]);                 // news helicopters hover above the water beyond the barge
export const LANDFILL_H: V3 = H([-30, 0, 15]);               // the overflowing landfill by the quay (s02)
export const CRANE_X = [-15, 19];
export const SCOREBOARD_H: V3 = H(BOARD_LOCAL);
/** E (competitor review: an odd-angle action insert): a bin bag drops onto the barge deck at the start of s03 ("loads it with Long Island
 *  trash"), shot from deck level. Local spot on the deck, clear of the heap (ellipse test 1.45 > 1) and of the hatches */
export const BAG_DROP_L: V3 = [0.8, 0, -0.95];
export const BAG_DROP_H: V3 = H(BAG_DROP_L);
/** the drop: falls from y 3.6 between story frames DROP.t0 and DROP.land (relative to the s03 start), squashes, bounces, settles */
export const DROP = {t0: 3, land: 15};
/** dock workers on the quay (B): stacking by the crates, then watching the barge */
export const DOCK_A: V3 = H([-4.0, 0, 1.95]);
export const DOCK_B: V3 = H([-3.05, 0, 1.25]);

// ---- SEA (local to SEA_O)
const S = (p: V3): V3 => add(SEA_O, p);
export const TOP_S: V3 = S(TOP_LOCAL);
export const BARGE_S: V3 = S([0, 2.2, -3.9]);
export const SCOREBOARD_S: V3 = S(BOARD_LOCAL);
export const DECK_NOODLE_S: V3 = S([3.9, 0, -1.8]);
export const BOARD_NOODLE_S: V3 = S([6.15, 0, -1.0]);   // s06 (D): right in front of the scoreboard's left half so a low 3/4 angle gets him big WITH the board behind
/** the route chart pinned to the wheelhouse (s08 povProp) */
export const MAP_S: V3 = S([5.4, 1.55, -2.42]);
export const CAT_S: V3 = S(CAT_LOCAL);
export const TUG_S: V3 = S([-26, 0, -3.8]);                   // the tug pulling the barge, off the bow (-x)
/** the T-shirt (s09): Noodle holds it up on the deck */
export const SHIRT_S: V3 = S([3.95, 1.3, -0.62]);   // held out at Noodle's side, not in front of his face

// ---- PARTY (s07, the party hallway: the reference face-off two-shot, the couch waits in the bright party room at the end)
export const PARTY_HERO: V3 = spotOf('s07');
export const PARTY_HOST: V3 = partnerOf('s07');
export const COUCH_P: V3 = add(PARTY_O, [0, 0, HALL.z0 - 1.5]);
/** guests lining both walls of the hall (left wall x < 0, right wall x > 0), nearest first */
export const HALL_GUESTS: V3[] = [[-1.55, 0.013, -2.2], [1.55, 0.013, -2.4], [-1.7, 0.013, -5.0], [1.7, 0.013, -5.3], [-1.75, 0.013, -8.4], [1.75, 0.013, -8.8]].map((p) => add(PARTY_O, p as V3));

// ---- BROOKLYN INCINERATOR (s10, backStreetNight area)
const AL = KIT_DATA.backStreetNight.spot;
export const FURNACE_P: V3 = add(AL, [1.7, 0, -2.0]);
export const INCINERATOR_HERO: V3 = AL;

// ---- ISLIP LANDFILL (s11 / s12, autumnPark area)
const PK = KIT_DATA.autumnPark.spot;
export const MOUND_P: V3 = add(PK, [1.5, 0, -2.2]);
/** the bin beside Noodle (s12: "everything you throw out") */
export const BIN_P: V3 = add(PK, [1.35, 0, 1.75]);
export const LANDFILL_HERO: V3 = add(PK, [0.4, 0, 1.6]);   // in front of the mound's bags: the low sun (from -x) laid their long shadows across his face at z 0.2

/** B: the dog walker's route on the park path (world x, z): from the front left, past the mound's left side, into the trees. 1.1 m/s from
 *  the s11 start, so s12 sees them pass the mound's left edge. `parkWalk(f)` = position + unit heading on the path at story frame f */
export const PARK_PATH: [number, number][] = [[PK[0] - 8.4, PK[2] + 2.1], [PK[0] - 3.2, PK[2] - 1.2], [PK[0] - 1.8, PK[2] - 5.4], [PK[0] + 1.6, PK[2] - 9.4]];
export const parkWalk = (f: number, start: number, speed = 1.1 / 30): {p: V3; dir: [number, number]} => {
  let d = Math.max(0, f - start) * speed;
  for (let i = 0; i < PARK_PATH.length - 1; i++) {
    const a = PARK_PATH[i], b = PARK_PATH[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: [number, number] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    if (d <= L || i === PARK_PATH.length - 2) { const k = Math.min(d, L); return {p: [a[0] + u[0] * k, 0, a[1] + u[1] * k], dir: u}; }
    d -= L;
  }
  return {p: [PARK_PATH[0][0], 0, PARK_PATH[0][1]], dir: [1, 0]};
};

/** hidden dark-blue cat: on the pile top in s08 (set.tsx BlueCat) */
export const CAT_P: V3 = CAT_S;

/** Frame 0 thumbnail spec: Noodle on top of the pile (feet raised to the plateau), the pile + barge as the "absurd prop" */
export const THUMB: ThumbnailSpec = {hero: {p: TOP_H, height: TOP_H[1] + 2.1}, prop: {p: [HARBOUR_O[0] + PILE_C[0], 2.05, HARBOUR_O[2] + PILE_C[2]], size: [6.4, 4.1, 3.2]}};
