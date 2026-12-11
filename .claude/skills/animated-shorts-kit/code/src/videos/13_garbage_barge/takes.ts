// 13_garbage_barge camera: one continuous take per shot (s01-s13 + frame-0 t00). CLAUDE.md s3: the camera moves ~75 %+ of the time, 3.5-5 s average.
// Subjects: 'id' of a character, ['a','b'] for two, 'prop:name' (PROPS below). az is relative to azOf(shot) (the set's looking direction).
// STUDIO V3 (gate V3): handheld stays on, 4 crashZoom beats (PUNCH, REAL frames, retimed on the real voice), povProp close-ups (s08 map, s09 shirt).
import {K, pushIn, pullBack, whipPan, highPullBack, povProp, take, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {crashZoom, handheldDrift, irisWipe, type CamFx} from '../../engine/camera/punch';
import {thumbnailCamera} from '../../engine/noxbit/thumbnail';
import {SHOT_REAL as R, ANALOGY, END_REAL} from './timeline';
import {HERO, SIDE, HOST} from './cast';
import {THUMB, HARBOUR_O, PILE_C, BARGE_H, BARGE_S, SCOREBOARD_H, SCOREBOARD_S, CLIPBOARD_P, HELI_C, CROWD_C, LANDFILL_H, MAP_S, CAT_S, SHIRT_S,
  PARTY_HERO, COUCH_P, FURNACE_P, MOUND_P, azOf, add} from './layout';
import {wordF} from './cues';
const s = (f: number) => f / 30;
const rf = (sec: number) => Math.round(sec * 30);   // real seconds -> real frame (CAM_FX runs on real frames)
const ws = (shot: string, word: string, nth = 0) => wordF(shot, word, nth) / 30;   // spoken word -> seconds
export const PROPS: Props = {
  shock: thumbnailCamera(THUMB),                                                                     // frame 0: Noodle on the pile + the barge
  hookwide: [[HARBOUR_O[0] + PILE_C[0], 2.5, HARBOUR_O[2] + PILE_C[2]], [4.8, 2.6, 2.6]],            // the whole pile with Noodle on top
  bargeH: [BARGE_H, [8.5, 2.4, 3.6]], bargeS: [BARGE_S, [8.5, 2.4, 3.6]],
  scoreboardH: [SCOREBOARD_H, [1.2, 0.95, 0.15]], scoreboardS: [SCOREBOARD_S, [1.2, 0.95, 0.15]],  // PLACES THAT SAID NO
  stamp: [CLIPBOARD_P, [0.4, 0.3, 0.12]],
  heli: [HELI_C, [4, 1.8, 3]],
  crowd: [CROWD_C, [3.4, 1.6, 2.6]],
  trashbag: [add(PARTY_HERO, [0.45, 0.95, 0.35]), [0.4, 0.45, 0.3]],
  couch: [add(COUCH_P, [0, 0.55, 0]), [1.2, 0.55, 0.5]],
  map: [MAP_S, [0.55, 0.42, 0.06]],
  pilecat: [add(CAT_S, [0, 0.3, 0]), [0.35, 0.35, 0.3]],
  tshirt: [SHIRT_S, [0.4, 0.4, 0.1]],
  incinerator: [add(FURNACE_P, [0, 1.3, 0]), [1.7, 1.4, 1.2]],
  landfill: [add(MOUND_P, [0, 1.4, 0]), [3.4, 1.5, 2.6]],
  landfillH: [LANDFILL_H, [6, 2.4, 4]],
};
/** the punch beats (REAL frames, from the spoken words; they retime themselves when audio.cmd writes the real words) */
export const PUNCH = {hook: rf(ws('s01', 'nobody')) + 2, belize: rf(ws('s06', 'belize')) + 2, shirts: rf(ws('s09', 'shirts')) + 2, exact: rf(ws('s11', 'exact')) + 4} as const;
export const HANDHELD = 1;   // default breathing sway: keep it on (gate V3 fails on 0)
export const CAM_FX: CamFx[] = [
  crashZoom(PUNCH.hook, 1.2, {hold: 24}),            // the hook payoff lands on "nobody"
  crashZoom(PUNCH.belize, 1.18, {hold: 24}),         // "Even Belize said no": the board hits 9
  crashZoom(PUNCH.shirts, 1.15, {hold: 20}),         // the T-shirts
  crashZoom(PUNCH.exact, 1.2, {hold: 24}),           // the REVEAL: the exact landfill it left
  handheldDrift(1.5, rf(R.s04), rf(R.s06)),          // a nervous sway while the storm and the rejections stack up
  irisWipe(rf(R.s13), 10),                           // the closing iris back to the harbour (the loop)
];
/** every line that names an object: that prop must be in frame on it (gate LINE). from / to = real seconds. */
export const LINE_PROPS = [
  {from: R.s01, to: R.s02, prop: 'bargeH'},                           // "This barge carried three thousand tons of garbage"
  {from: R.s02, to: R.s04, prop: 'bargeH'},                           // "rents a barge called the Mobro 4000, loads it with Long Island trash"
  {from: R.s04, to: R.s05, prop: 'bargeS'},                           // "hospital waste on board"
  {from: R.s05, to: ws('s05', 'helicopters'), prop: 'stamp'},         // "North Carolina says no. Louisiana says no."
  {from: ws('s05', 'helicopters'), to: R.s06, prop: 'heli'},          // "Reporters start following it with helicopters"
  {from: R.s06, to: R.s07, prop: 'scoreboardS'},                      // "Six states. Three countries. Even Belize said no."
  {from: R.s07, to: ws('s07', 'couch'), prop: 'trashbag'},            // "...a house party with a leaky trash bag..."
  {from: ws('s07', 'couch'), to: R.s08, prop: 'couch'},               // "...leave this on your couch?"
  {from: R.s08, to: ws('s08', 'garbage'), prop: 'map'},               // "five months, six thousand miles"
  {from: ws('s08', 'garbage'), to: R.s09, prop: 'pilecat'},           // "the garbage cooks in the sun"
  {from: R.s09, to: R.s10, prop: 'tshirt'},                           // "Someone even sells T-shirts"
  {from: R.s10, to: R.s11, prop: 'incinerator'},                      // "burned in Brooklyn"
  {from: R.s11, to: R.s12, prop: 'landfill'},                         // "buried back in Islip"
  {from: R.s12, to: R.s13, prop: 'landfill'},                         // "there is no away"
  {from: R.s13, to: END_REAL, prop: 'bargeH'},                      // "that somewhere is a barge. This barge."
];
/** the reveal shot: shock / double take, never 'sad' (gate EMOTE) */
export const REVEAL = {shot: 's11'};
/** camera azimuth that looks the right way into this shot's set, plus a small offset */
const AZ = (shot: string, off = 0) => azOf(shot) + off;
const beat = (name: string, why: string, who: string | string[], size: 'MS' | 'MCU' | 'FS', az: number, push: number, o: Record<string, unknown> = {}): Take =>
  take(name, why, pushIn(R[name], who, size, AZ(name, az), {push, fov: 40, ...o}));
const twoShot = (name: string, why: string, az: number, push: number): Take =>
  take(name, why, pushIn(R[name], [HERO, HOST], 'MCU', AZ(name, az), {push, fov: 36, fit: 0.83, sx: -0.06, sy: -0.2}));
export const TAKES: Take[] = [
  take('t00', 'frame 0 only: the thumbnail, Noodle on top of the trash pile, bright, no captions',
    K(0, 'prop:shock', 'FS', AZ('s01', -24), -6, 36, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true})),
  take('s01', 'HOOK: low wide on the pile, then a whip onto Noodle at the top (the loop: s13 ends on this first key)',
    K(s(1), 'prop:hookwide', 'FS', AZ('s01'), -4, 46, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true}),
    whipPan(s(30), HERO, 'MCU', AZ('s01', 8), {push: 1.07, el: -10})),
  take('s02', 'landfills are full: from the landfill mound drifting to the official + deckhand, one slow push',
    pushIn(R.s02, [HERO, SIDE], 'MS', AZ('s02', 12), {push: 1.06, fov: 40, fit: 0.9})),
  take('s03', 'the barge is loaded and sent south: pull up and out over the quay',
    highPullBack(R.s03, 'prop:bargeH', {az: AZ('s03', 18), el: 16, push: 0.95})),
  beat('s04', 'open sea, "Easy, right?" then the rumour: push onto the worried deckhand', HERO, 'MS', 6, 1.06),
  take('s05', 'the stamp: over the official, then a whip to the helicopters + reporters',
    pushIn(R.s05, [SIDE], 'MCU', AZ('s05', -14), {push: 1.05, fov: 38}),
    whipPan(ws('s05', 'helicopters') - 0.2, 'prop:heli', 'FS', AZ('s05', 4), {push: 1.04, el: 6})),
  take('s06', 'the scoreboard ticks to 9 over Noodle\'s shoulder, PUNCH.belize crashes in',
    pushIn(R.s06, [HERO, 'prop:scoreboardS'], 'MS', AZ('s06', 8), {push: 1.05, fov: 40, fit: 0.9})),
  twoShot('s07', 'ANALOGY: the party door, a 3/4 two-shot with a slow push-in (one take over the whole line)', -6, 1.03),
  take('s08', 'the route map (povProp), then dolly to the cat on the pile top',
    povProp(R.s08, 'map', {who: HERO, mode: 'ots', side: -1}),
    K(ws('s08', 'garbage') - 0.3, 'prop:pilecat', 'MS', AZ('s08', -14), 6, 40, {move: 'dolly', lead: 0.2, dur: 1.2, push: 1.06, occOK: true})),
  take('s09', 'the T-shirt (povProp) over Noodle\'s shoulder', povProp(R.s09, 'tshirt', {who: HERO, mode: 'ots', side: 1})),
  beat('s10', 'Brooklyn: push onto the furnace + deckhand', [HERO, 'prop:incinerator'], 'MS', 10, 1.06, {fit: 0.9}),
  take('s11', 'the REVEAL: pull back to the mound, then push on the double take (PUNCH.exact)',
    pullBack(R.s11, [HERO, 'prop:landfill'], 'MS', AZ('s11', -8), {fit: 0.9}),
    K(ws('s11', 'exact') - 0.5, HERO, 'MCU', AZ('s11', 6), 4, 38, {move: 'dolly', lead: 0.2, dur: 0.9, push: 1.05})),
  beat('s12', 'there is no "away": MCU slow push-in, the aside to the camera', HERO, 'MCU', 4, 1.07),
  take('s13', 'back to the barge: iris in, then pull to the s01 first-key framing (the loop)',
    K(R.s13, HERO, 'MCU', AZ('s13', 8), -10, 36, {push: 1.03}),
    K(R.s13 + 1.6, 'prop:hookwide', 'FS', AZ('s13'), -4, 46, {move: 'dolly', lead: 0.1, dur: 1.2, push: 1, occOK: true})),
];
void ANALOGY; void SIDE;
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
