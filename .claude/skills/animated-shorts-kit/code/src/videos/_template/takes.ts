// TEMPLATE camera: one continuous take per beat; keys name a subject + size + angle, the engine solves the framing.
// CLAUDE.md s3: keep the camera moving ~75 %+ of the time (every take below has a push or a move), 3.5-5 s average once the real voice sets the cuts.
// Subjects: 'id' of a character, ['a','b'] for two, 'arms:id', or 'prop:name' (a PROPS entry; a bare name renders black).
// STUDIO V3 (CLAUDE.md s10, gate V3): handheld breathing stays ON (never export HANDHELD = 0), >= 3 crashZoom / reactionPunch beats
// (CAM_FX below + stage.ts `punch`), >= 1 povProp close-up (s04) or <XRayShell> cutaway. whipTo / irisWipe are optional extras.
import {K, pushIn, pullBack, whipPan, driftBetween, highPullBack, orbitHero, povProp, take, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {crashZoom, whipPan as whipTo, irisWipe, handheldDrift, crossDissolve, type CamFx} from '../../engine/camera/punch';
import {thumbnailCamera} from '../../engine/noxbit/thumbnail';
import {SHOT_REAL as R, ANALOGY} from './timeline';
import {ANALOGY_P, OFFER_P, THUMB, spotOf, kitOf} from './layout';
import {KIT_DATA} from '../../engine/kits/cine/data';
const s = (f: number) => f / 30;
const rf = (sec: number) => Math.round(sec * 30);   // real seconds -> real frame (CAM_FX runs on real frames)
export const PROPS: Props = {
  shock: thumbnailCamera(THUMB),                                                   // SLOT 1: hero + absurd prop, padded to the 65 % safe box
  hookwide: [[spotOf('s01')[0], 1.1, spotOf('s01')[2] + 0.2], [0.5, 1.1, 1.4]],
  offer: [OFFER_P, [0.4, 0.4, 0.4]],
                                                 // SLOT 6: povProp subject (set.tsx OfferCard). Frame box >= ~0.4 m: a tiny box narrows the fov and backs the OTS camera across the street
  analogy: [[ANALOGY_P[0], ANALOGY_P[1] + 0.2, ANALOGY_P[2]], [1.2, 0.9, 0.5]],   // SLOT 4
};
/** SLOT 7: the punch beats (REAL frames). set.tsx pairs SpeedLines with the first one and a RadialStarburst with the twist. Retime on the real voice. */
export const PUNCH = {hook: rf(R.s02) + 4, line: rf(R.s12) + 30, turn: rf(R.s13) + 6, twist: rf(R.s16) + 4} as const;
export const HANDHELD = 1;   // default breathing sway: keep it on (gate V3 fails on 0)
export const CAM_FX: CamFx[] = [
  crashZoom(PUNCH.hook, 1.2, {hold: 24}),                     // punch 1: the hook payoff lands
  crashZoom(PUNCH.line, 1.12, {hold: 24}),                    // dialogue punchline single (small: a tall character crops above ~1.15)
  crashZoom(PUNCH.turn, 1.2, {hold: 24}),                    // punch 2: the turn starts
  crashZoom(PUNCH.twist, 1.22, {hold: 24}),                   // punch 3: the twist (stage.ts adds a reactionPunch on the hero here)
  handheldDrift(1.6, rf(R.s16), rf(R.s17)),       // a nervous sway for the twist beat, then back to the default
  // whipTo(rf(R.s10) + 8, 8, [SIDE_P[0], 1.2, SIDE_P[2]]),   // optional: whip the aim to a world point
  // irisWipe(rf(R.s14), 10),                                  // optional: iris across the analogy cut
  // crossDissolve(rf(R.s05)),                                 // Ricks grammar: a 5-frame dissolve on every take boundary that changes PLACE or TIME
];
void whipTo; void irisWipe; void crossDissolve;
/** every line that names an object: that prop must be in frame on it (gate LINE). from / to = real seconds. */
export const LINE_PROPS = [{from: R.s04, to: R.s05, prop: 'offer'}];
/** the reveal shot: shock / double take, never 'sad' (gate EMOTE) */
export const REVEAL = {shot: 's16'};
/** camera azimuth that looks the right way into this shot's set kit, plus a small offset */
const AZ = (shot: string, off = 0) => KIT_DATA[kitOf(shot)].az + off;
// Camera presets (engine/camera/takes_api.ts): pushIn / pullBack / whipPan / driftBetween / highPullBack / orbitHero. `at` = real seconds of the key.
const beat = (name: string, why: string, size: 'MS' | 'MCU' | 'FS', az: number, push: number): Take =>
  take(name, why, pushIn(R[name], 'tplhero', size, AZ(name, az), {push, fov: 40}));
/** DIALOGUE default (gate TALK): a 3/4 two-shot, knees up, slow push-in. ONE take runs over several lines (3.5-5 s average, no cut per line);
 *  the shots it covers get no take of their own. Partners stand 0.75 m apart across the frame (layout.ts partnerOf), bodies turned
 *  ~30 deg to each other (stage.ts bodyYaw). fit / sx / sy hold to the end of the push: heads inside x <= 85 % (gate SAFE), arms clear
 *  of the frame edges, feet below the frame, hands above the caption (look.ts CAPTION_Y). */
const twoShot = (name: string, why: string, az: number, push: number, fov = 44): Take =>
  take(name, why, pushIn(R[name], ['tplhero', 'tplside'], 'MCU', AZ(name, az), {push, fov, fit: 0.83, sx: -0.06, sy: -0.2}));
/** single close shot: ONLY for the punchline or a big reaction, with a crashZoom / reactionPunch on it */
const single = (name: string, why: string, who: 'tplhero' | 'tplside', az: number, push: number): Take =>
  take(name, why, pushIn(R[name], who, who === 'tplhero' ? 'MCU' : 'MS', AZ(name, az), {push, fov: 40}));   // Noodle's 'MS' still shows his knees: use MCU
export const TAKES: Take[] = [
  take('t00', 'SLOT 1, frame 0 only: dedicated Shorts thumbnail, bright and absurd, no captions',
    K(0, 'prop:shock', 'FS', AZ('s01', -24), 3, 36, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true})),
  take('s01', 'SLOT 2: whip-zoom from the wide onto the hook payoff inside 3 s',
    K(s(1), 'prop:hookwide', 'FS', AZ('s01'), 8, 46, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true}),
    whipPan(s(30), 'tplhero', 'MCU', AZ('s01', 8), {push: 1.07})),
  beat('s02', 'stakes line two, slow push; PUNCH.hook crash zooms FS -> ~MS (a tighter base crops the head)', 'FS', 5, 1.06),
  beat('s03', 'who + what', 'MS', -8, 1.06),
  take('s04', 'SLOT 6: the offer / loophole as an over-the-shoulder close-up of the key prop (povProp)', povProp(R.s04, 'offer', {who: 'tplhero', mode: 'ots', side: -1})),
  beat('s05', 'hook payoff; the blue cat is in this shot (background, never blocking)', 'MS', 0, 1.05),
  beat('s06', 'setup one: the stride walk', 'FS', 5, 1.05), beat('s07', 'setup two', 'MCU', -10, 1.06), beat('s08', 'first move', 'MS', 12, 1.05),
  twoShot('s09', 'dialogue s09-s11: ask, answer, push back in one two-shot', -6, 1.03),
  single('s12', 'dialogue punchline: the last word (PUNCH.line crash zoom)', 'tplside', -2, 1.05),
  beat('s13', 'the turn starts', 'MS', 0, 1.07),
  take('s14', `SLOT 4: ANALOGY cutaway ${ANALOGY.from}-${ANALOGY.to}: fly to the everyday picture and push in`,
    K(R.s14, 'prop:analogy', 'FS', AZ('s14'), 6, 44, {push: 1.08, occOK: true})),
  take('s15', 'SLOT 4: analogy holds, drift past it, then return to the climax on the cut',
    K(R.s15, 'prop:analogy', 'MS', AZ('s15', 14), 6, 40, {push: 1.04, move: 'arc', dur: 1.2, occOK: true})),
  beat('s16', 'SLOT 5: the REVEAL lands (PUNCH.twist crash from MS)', 'MS', 0, 1.04),
  beat('s17', 'consequence', 'MS', 10, 1.05), take('s18', 'fallout: rise and pull out', highPullBack(R.s18, 'tplhero')), beat('s19', 'quotable takeaway', 'MCU', 6, 1.06),
  beat('s20', 'callback closer', 'MS', -8, 1.07),
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];

