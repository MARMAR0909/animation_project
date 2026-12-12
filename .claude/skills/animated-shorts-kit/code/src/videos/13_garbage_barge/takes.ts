// 13_garbage_barge camera: one continuous take per shot (s01-s13 + frame-0 t00). CLAUDE.md s3: the camera moves ~75 %+ of the time, 3.5-5 s average.
// Subjects: 'id' of a character, ['a','b'] for two, 'prop:name' (PROPS below). az is relative to azOf(shot) (the set's looking direction).
// STUDIO V3 (gate V3): handheld stays on, 4 crashZoom beats (PUNCH, REAL frames, retimed on the real voice), povProp close-ups (s08 map, s09 shirt).
import {K, pushIn, pullBack, whipPan, highPullBack, povProp, take, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {closeWide, lowHero, faceOff} from '../../engine/camera/directing';   // DIRECTING KIT: wide-lens close orbits, low hero angles
import {crashZoom, handheldDrift, crossDissolve, type CamFx} from '../../engine/camera/punch';
import {thumbnailCamera} from '../../engine/noxbit/thumbnail';
import {SHOT_REAL as R, ANALOGY, END_REAL} from './timeline';
import {HERO, SIDE, HOST} from './cast';
import {BAG_DROP_H, THUMB, HARBOUR_O, PILE_C, BARGE_H, BARGE_S, SCOREBOARD_H, SCOREBOARD_S, CLIPBOARD_P, HELI_C, CROWD_C, LANDFILL_H, MAP_S, CAT_S, SHIRT_S,
  PARTY_HERO, COUCH_P, FURNACE_P, MOUND_P, BIN_P, SEA_O, azOf, add} from './layout';
import {wordF} from './cues';
const s = (f: number) => f / 30;
const rf = (sec: number) => Math.round(sec * 30);   // real seconds -> real frame (CAM_FX runs on real frames)
const ws = (shot: string, word: string, nth = 0) => wordF(shot, word, nth) / 30;   // spoken word -> seconds
export const PROPS: Props = {
  shock: [[HARBOUR_O[0] + PILE_C[0] + 0.15, 3.6, HARBOUR_O[2] + PILE_C[2]], [2.5, 2.8, 1.5]],   // tight on Noodle + the top of the heap (thumbnailCamera(THUMB) frames the whole base too small)                                                                     // frame 0: Noodle on the pile + the barge
  hookwide: [[HARBOUR_O[0] + PILE_C[0] + 0.15, 4.6, HARBOUR_O[2] + PILE_C[2]], [1.15, 1.45, 0.9]],   // D: the hero big on the TOP of the heap, the heap falling away below (was the whole pile: a tiny hero)
  bagdrop: [add(BAG_DROP_H, [0, 0.75, 0]), [0.55, 0.8, 0.5]],                                           // E: the bin bag landing on the deck (deck-level insert)
  deckS: [add(SEA_O, [3.9, 1.2, -1.8]), [1.0, 1.0, 0.8]],
  bargeH: [BARGE_H, [2.6, 1.6, 2.0]], bargeQ: [add(HARBOUR_O, [-1.4, 1.4, -2.6]), [1.6, 1.2, 1.6]],   // bargeQ = the barge's bow half + heap, behind the s02 talk bargeS: [BARGE_S, [8.5, 2.4, 3.6]],
  scoreboardH: [SCOREBOARD_H, [1.2, 0.95, 0.15]], scoreboardS: [SCOREBOARD_S, [1.2, 0.95, 0.15]],  // PLACES THAT SAID NO
  pileTop: [[HARBOUR_O[0] + PILE_C[0] + 0.1, 3.5, HARBOUR_O[2] + PILE_C[2]], [1.7, 1.5, 1.3]],   // Noodle + the plateau of the heap
  stamp: [CLIPBOARD_P, [0.4, 0.3, 0.12]],
  heli: [HELI_C, [7, 2.4, 4]],
  crowd: [CROWD_C, [3.4, 1.6, 2.6]],
  trashbag: [add(PARTY_HERO, [0.1, 0.65, 0.32]), [0.4, 0.45, 0.3]],
  couch: [add(COUCH_P, [0, 0.55, 0]), [1.2, 0.55, 0.5]],
  map: [MAP_S, [0.55, 0.42, 0.06]],
  pilecat: [add(CAT_S, [0, 0.3, 0]), [0.35, 0.35, 0.3]],
  pileS: [add(SEA_O, [PILE_C[0] - 0.2, 3.4, PILE_C[2] - 0.1]), [1.9, 1.0, 1.2]],   // the cooking pile top with the cat sitting on it (s08: the cat is a hidden extra, not the subject)
  tshirt: [SHIRT_S, [0.4, 0.4, 0.1]],
  incinerator: [add(FURNACE_P, [0, 0.95, 1.2]), [0.85, 0.65, 0.2]],   // the glowing furnace door (the whole furnace box framed Noodle small at the edge)
  landfill: [add(MOUND_P, [0, 1.0, 0]), [1.8, 1.0, 1.2]],
  bin: [add(BIN_P, [0, 0.5, 0]), [0.35, 0.5, 0.35]],
  landfillH: [LANDFILL_H, [6, 2.4, 4]],
};
/** the punch beats (REAL frames, from the spoken words; they retime themselves when audio.cmd writes the real words) */
export const PUNCH = {hook: rf(ws('s01', 'nobody')) + 2, belize: rf(ws('s06', 'belize')) + 2, shirts: rf(ws('s09', 'shirts')) + 2, exact: rf(ws('s11', 'exact')) + 4, couch: rf(ws('s07', 'couch'))} as const;
export const HANDHELD = 1;   // default breathing sway: keep it on (gate V3 fails on 0)
export const CAM_FX: CamFx[] = [
  crashZoom(PUNCH.hook, 1.2, {hold: 24}),            // the hook payoff lands on "nobody"
  crashZoom(PUNCH.belize, 1.18, {hold: 24}),         // "Even Belize said no": the board hits 9
  crashZoom(PUNCH.shirts, 1.15, {hold: 20}),         // the T-shirts
  crashZoom(PUNCH.exact, 1.07, {hold: 24}),           // the REVEAL: the exact landfill it left (gentler: it lands on the face close-up)
  crashZoom(PUNCH.couch, 1.06, {hold: 16}),           // the party punchline: onto Noodle's big fake grin
  handheldDrift(1.5, rf(R.s04), rf(R.s06)),          // a nervous sway while the storm and the rejections stack up
  // Ricks Clips grammar (references/09_REFERENCE_SCORECARD.md): a 5-frame cross-dissolve wherever the story changes PLACE or TIME;
  // hard cuts stay only for the punch rhythm (s06 scoreboard, s07 analogy, s09 shirts, s12 aside, s13 loop). Blended after the render.
  crossDissolve(rf(R.s02)),                          // hook -> "March 1987." (back in time)
  crossDissolve(rf(R.s04)),                          // the quay -> the open sea
  crossDissolve(rf(R.s05)),                          // the open sea -> the stamp on the quay
  crossDissolve(rf(R.s08)),                          // the party -> "Five months." (time passes)
  crossDissolve(rf(R.s10)),                          // "Finally it comes home." (time + place)
  crossDissolve(rf(R.s11)),                          // Brooklyn furnace -> the Islip landfill
  // (no iris on s13: a 6-frame iris shut to one black frame with the ring's orange dot = read as a glitch on the sheet; a plain cut)
];
/** every line that names an object: that prop must be in frame on it (gate LINE). from / to = real seconds. */
/** takes framed as the full-body face-off (engine camera faceOff, gate TALK lets their feet show): the user's reference two-shot */
export const FACE_OFF = ['s02', 's05', 's07'];
export const LINE_PROPS = [
  {from: R.s01, to: R.s02, prop: 'pileTop'},                         // "This barge carried three thousand tons of garbage"
  {from: R.s02, to: R.s03, prop: 'bargeQ'},                           // "rents a barge, the Mobro 4000" (its bow + heap behind the two of them)
  {from: R.s03, to: R.s04, prop: 'bargeH'},                           // "loads it with Long Island trash"
  {from: R.s04, to: R.s05, prop: 'deckS'},                           // "hospital waste on board"
  {from: R.s05, to: ws('s05', 'no', 1) + 0.15, prop: 'stamp'},       // "North Carolina says no. Louisiana says no." (both stamps land in frame; then the official's close-up)
  {from: ws('s05', 'helicopters'), to: R.s06, prop: 'heli'},          // "Reporters chase it with helicopters"
  {from: R.s06, to: R.s07, prop: 'scoreboardS'},                      // "Six states. Three countries. Even Belize said no."
  {from: R.s07, to: ws('s07', 'couch'), prop: 'trashbag'},            // "...a house party with a leaky trash bag..."
  {from: ws('s07', 'couch'), to: R.s08, prop: 'couch'},               // "...leave this on your couch?"
  {from: R.s08, to: ws('s08', 'garbage') + 0.05, prop: 'map'},               // "five months, six thousand miles"
  {from: ws('s08', 'garbage') + 0.3, to: R.s09, prop: 'pilecat'},           // "the garbage cooks in the sun"
  {from: R.s09, to: R.s10, prop: 'tshirt'},                           // "Someone even sells T-shirts"
  {from: R.s10, to: R.s11, prop: 'incinerator'},                      // "burned in Brooklyn"
  {from: R.s11, to: ws('s11', 'exact') - 0.1, prop: 'landfill'},       // "buried in Islip" (then the close-up on his face for "the exact landfill it left")
  {from: ws('s11', 'six') + 0.2, to: R.s12, prop: 'landfill'},         // "six thousand miles to go nowhere": back out, the mound behind him
  {from: R.s12, to: R.s13, prop: 'bin'},                         // "there is no away"
  {from: R.s13, to: END_REAL, prop: 'hookwide'},                      // "that somewhere is a barge. This barge."
];
/** the reveal shot: shock / double take, never 'sad' (gate EMOTE) */
export const REVEAL = {shot: 's11'};
/** camera azimuth that looks the right way into this shot's set, plus a small offset */
const AZ = (shot: string, off = 0) => azOf(shot) + off;
const beat = (name: string, why: string, who: string | string[], size: 'MS' | 'MCU' | 'FS', az: number, push: number, o: Record<string, unknown> = {}): Take =>
  take(name, why, pushIn(R[name], who, size, AZ(name, az), {push, fov: 40, ...o}));
const twoShot = (name: string, why: string, az: number, push: number, fov = 36, fit = 0.83): Take =>
  take(name, why, pushIn(R[name], [HERO, HOST], 'MCU', AZ(name, az), {push, fov, fit, sx: 0.02, sy: -0.2, smooth: 0}));
/** a hard cut onto a key (no camera travel between the keys) */
const CUT = {lead: 0, dur: 0.001, smooth: 0, settle: [0, 0.01] as [number, number]};
/** A (competitor review): a face close-up, the head filling ~55 % of the width, on the biggest reactions */
const faceCU = (at: number, who: string, az: number, o: Record<string, unknown> = {}) => K(at, [who], 'CU', az, 2, 40, {push: 1.04, fit: 1.0, ...CUT, ...o});
export const TAKES: Take[] = [
  take('t00', 'frame 0 only: the thumbnail, Noodle on top of the trash pile, bright, no captions',
    K(0, [HERO], 'MS', AZ('s01', -24), -4, 44, {fit: 0.48, sy: -0.3, push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true})),
  take('s01', 'HOOK: low wide on the pile, then a whip onto Noodle at the top (the loop: s13 ends on this first key)',
    K(s(1), 'prop:hookwide', 'FS', AZ('s01'), -4, 46, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true}),
    closeWide(s(30), [HERO], {size: 'MS', az: AZ('s01', 8), move: 'whip', lead: 0.1, dur: 0.4, blur: 1, fit: 0.55, sy: -0.02})),
  take('s02', 'landfills are full: the quay face-off (the user\'s reference), Noodle and the official either side of the gangway, the pile between them',
    faceOff(R.s02, [HERO, SIDE], {az: AZ('s02', 0), fit: 1.15, sx: -0.14, push: 1.025, smooth: 0})),
  take('s03', 'the barge is loaded: E a deck-level insert of a bin bag slamming onto the deck, then a low push on Noodle waving it off',
    K(R.s03, 'prop:bagdrop', 'CU', AZ('s03', 40), 16, 58, {push: 1.05, fit: 0.6, sy: -0.25, smooth: 0, occOK: true, handheld: 1.6, roll: 4, roll1: 2}),
    closeWide(R.s03 + 1.25, [HERO], {size: 'MS', az: AZ('s03', -18), fit: 0.7, el: 4, sx: -0.1, sy: -0.25, ...CUT})),   // Noodle big in front, the loaded barge fills the frame behind him
  take('s04', 'open sea, "Easy, right?" then the rumour: wide-lens close orbit on Noodle, the deck behind',
    closeWide(R.s04, [HERO, 'prop:deckS'], {size: 'MS', az: AZ('s04', 6), fit: 1.3, el: 7, sy: -0.05})),   // hero ~55-78 % of the height (was ~40 %), the crates still centred
  take('s05', 'the stamp: the quay face-off, the official\'s face after the second NO, then a whip to the helicopters + reporters',
    faceOff(R.s05, [HERO, SIDE], {az: AZ('s05', 0), fit: 1.15, sx: -0.09, push: 1.025, smooth: 0}),   // the same quay face-off as s02: he stamps NO right at Noodle
    faceCU(ws('s05', 'no', 1) + 0.2, SIDE, AZ('s05', -12), {fit: 0.7}),   // A: the official's smug face fills the frame after the second NO
    whipPan(ws('s05', 'helicopters') - 0.2, 'prop:heli', 'FS', AZ('s05', 4), {push: 1.08, el: -10, fov: 54})),
  take('s06', 'the scoreboard ticks to 9 over Noodle\'s shoulder, PUNCH.belize crashes in',
    lowHero(R.s06, [HERO], {az: AZ('s06', -16), fit: 0.75, el: 4, sx: -0.12, sy: -0.28})),   // D: low 3/4 close on Noodle, the board right behind him (was a small figure beside it)
  take('s07', 'ANALOGY: the party hallway face-off (camera dead centre down the hall, the party door glowing between them), then A: a crash onto Noodle\'s big fake grin on "couch?"',
    faceOff(R.s07, [HERO, HOST], {az: AZ('s07', 0), fit: 1.15, sx: -0.14, push: 1.025, smooth: 0}),   // the reference face-off: dead centre at eye level down the hall, the party door between their faces
    faceCU(ws('s07', 'couch') - 0.05, HERO, AZ('s07', -10), {fit: 0.62, sx: -0.3, sy: -0.43, arc: 0, push: 1.02})),
  take('s08', 'the route map (povProp), then dolly to the cat on the pile top',
    povProp(R.s08, 'map', {who: HERO, mode: 'pov', close: 1.15, roll: 0, smooth: 0}),
    K(ws('s08', 'garbage') + 0.1, 'prop:pileS', 'MS', AZ('s08', -14), 10, 44, {push: 1.06, occOK: true, smooth: 0, track: 0, lead: 0, dur: 0.001, settle: [0, 0.01]})),   // a clean cut onto the cat as "the garbage cooks" starts
  take('s09', 'the T-shirt held up at the camera: MCU push-in on Noodle + the shirt (PUNCH.shirts crashes in)',
    closeWide(R.s09, [HERO, 'prop:tshirt'], {az: AZ('s09', 6), fit: 0.9})),
  take('s10', 'Brooklyn: low hero angle on Noodle at the furnace',
    lowHero(R.s10, [HERO, 'prop:incinerator'], {az: AZ('s10', 18), fit: 1.25, el: -1, sx: 0.15})),
  take('s11', 'the REVEAL: Noodle in front of the mound, a slow pull-out; PUNCH.exact crashes in on the double take',
    closeWide(R.s11, [HERO], {size: 'MS', az: AZ('s11', -14), fit: 0.66, el: 3, sx: -0.1, sy: -0.3, arc: 6}),   // Noodle big in front, the mound fills the frame behind him
    faceCU(ws('s11', 'exact') - 0.05, HERO, AZ('s11', -8), {fit: 0.62, sy: -0.37}),                                                     // A: the double take fills the frame
    closeWide(ws('s11', 'six') + 0.15, [HERO], {size: 'MS', az: AZ('s11', -20), fit: 0.66, el: 3, sx: -0.1, sy: -0.3, arc: 6, ...CUT})),   // back out: "to go nowhere"
  take('s12', 'there is no "away": wide-lens close aside to the camera, the bin beside him',
    closeWide(R.s12, [HERO, 'prop:bin'], {size: 'MS', az: AZ('s12', 4), fit: 1.0, sy: -0.22})),   // subject low: less empty lawn below his feet
  take('s13', 'back to the barge: iris in, then pull to the s01 first-key framing (the loop)',
    K(R.s13, [HERO], 'MS', AZ('s13', 8), 4, 40, {push: 1.03, fit: 0.76, sy: -0.16}),   // D: Noodle big on the heap top (was a small figure)
    K(R.s13 + 1.6, 'prop:hookwide', 'FS', AZ('s13'), -4, 46, {move: 'dolly', lead: 0.1, dur: 1.2, push: 1, occOK: true})),
];
void ANALOGY; void SIDE; void highPullBack; void thumbnailCamera; void povProp;
// Subject smoothing (Setup.track, half-window in frames): track 0 (one sample per frame) was set after a BLACK FRAME at f984 (end of s07: the window
// reached the next shot's set). But at 0 the lens followed every hop and landing squash (aim dropped 2 m in 3 frames at 12.1 s = the render's POPs).
// 6 (+-0.2 s) rides a hop's rise but swallows the 3-frame landing drop (12 was steadier but the hop peak left the frame top: CROP); the engine
// clamps the window to the shot, and a full-frame scan (aim within 4 m of a person on every frame, no move > 0.3 m/frame but cuts) passes.
for (const t of TAKES) for (const k of t.keys) if (k.track === undefined) k.track = 6;
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
