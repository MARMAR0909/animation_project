// Short #9 camera: one continuous take per beat; keys name a subject + size + angle, the engine solves the framing.
// CLAUDE.md s3: keep the camera moving ~75 %+ of the time. Studio v3 (s10): handheld ON, >= 3 crashZoom / reactionPunch, >= 1 povProp.
// Chunk 1 = t00 (frame 0) + s01-s05 below (tight: chest-up / waist-up, characters 40-60 % of the frame height); s06-s14 are generic beats (Chunks 2-3).
import {K, pushIn, pullBack, whipPan, highPullBack, orbitHero, povProp, take, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {crashZoom, camShake, whipPan as whipTo, irisWipe, handheldDrift, type CamFx} from '../../engine/camera/punch';
import {SHOT_REAL as R, SHOT_START as S0, ANALOGY, END_REAL} from './timeline';
import {HERO_P, ANALOGY_P, CHOMP_EMUS, CRATE_P, FARMER_P, SOLDIER_P, EMU_FACEOFF, BUMPS9, HIT10, JAM, BALL_IMPACT, EMU13_HEAD, S14_CUT} from './layout';
const s = (f: number) => f / 30;
const rf = (sec: number) => Math.round(sec * 30);   // real seconds -> real frame (CAM_FX runs on real frames)
export const PROPS: Props = {
  shock: [[0.2, 0.98, 7.25], [0.9, 0.6, 0.5]],                                  // frame 0 + s01: chest-up face-off, soldier + gun + the emu's lunging head (tight, 65 % safe box)
  fieldL: [[-4.6, 0.75, 5.8], [1.5, 1.0, 0.6]],                                   // s03 start: empty wheat left of the emus (the whip swings right onto them)
  emus: [[0.15, 0.75, CHOMP_EMUS[0].p[2]], [1.5, 1.0, 0.5]],                      // s03 hold: the chomping emus
  crate: [[-1.05, 0.36, CRATE_P[2]], [1.2, 0.7, 0.45]],   // centre > 0.3 m from the crate solid (OCCL pads solids by 0.3); frames the crate + Meredith beside it   // s04 povProp subject: the "10,000 ROUNDS" crate with Meredith beside it
  gunfire: [[0.0, 1.0, 7.9], [0.85, 0.5, 0.6]],                                    // s06 beat A: the rattling Lewis barrel + muzzle flash
  emueyes: [[0.25, 1.58, 7.25], [0.3, 0.18, 0.2]],                                 // s06 beat B: the giant emu's eyes (snap-cut)
  bolt1: [[-1.2, 0.8, 6.4], [1.2, 0.8, 0.7]], bolt2: [[1.2, 0.8, 6.4], [1.2, 0.8, 0.7]], bolt3: [[0, 0.9, 6.4], [2.6, 0.9, 0.8]],   // s07 montage cuts: left, right, split
  truck9: [[0.6, 1.0, 7.9], [1.9, 1.0, 1.0]],                                   // s09 truck on the road
  crash10: [[-0.8, 1.0, 3.0], [1.0, 1.0, 1.5]],                                    // s10 beat A: truck charges the fence
  bump10: [[-0.4, 0.95, 5.9], [1.2, 0.95, 0.6]],                                  // s10 beat B: bumper + the jogging emu
  jam: [[-1.7, 0.95, 7.1], [0.8, 0.8, 0.5]],                                       // s08 povProp: the jammed gun, soldier behind it
  analogy: [[ANALOGY_P[0] + 0.1, 1.7, ANALOGY_P[2]], [1.3, 1.35, 0.6]],                 // s11 void: the swinging bowling ball + the mosquito swarm (ball swing +-1.5 m, floor to rope)
  tired: [[-0.35, 0.85, 7.5], [0.8, 0.5, 0.4]],                                    // s12: both exhausted soldiers chest-up, casing mounds in the lower frame
  emuhead: [[EMU13_HEAD[0], EMU13_HEAD[1] - 0.2, EMU13_HEAD[2]], [0.5, 0.6, 0.45]],        // s13 + s14 beat A: the blank emu's head with the stalk in its beak
  major: [[HERO_P[0] + 0.05, 1.15, HERO_P[2]], [0.7, 0.7, 0.4]],                   // s14 beat B: Meredith waist-up + the white flag
};
/** the punch beats (REAL frames = the voice words). speed = "machine" (97), hook = "guns" (107): the soldier flinches; joke1 = "pillow" (512): Meredith's smug wink; turn = s13 "flinched"; slam = the bowling ball lands (s11); joke2 = "even know" (s14 lf 60); defeat = the DEFEAT stamp on "retreated" (s14). */
export const PUNCH = {speed: 97, hook: 107, joke1: 512, volley: S0.s06 + 4, glare: S0.s06 + 36, jam: S0.s08 + 14, hit: S0.s10 + HIT10, jog: S0.s10 + 66, turn: rf(42.52), slam: S0.s11 + BALL_IMPACT, joke2: rf(45.45), defeat: rf(47.86)} as const;
export const HANDHELD = 1;   // default breathing sway: keep it on (gate V3 fails on 0)
export const CAM_FX: CamFx[] = [
  handheldDrift(1.4, 0, rf(R.s02)),                          // s01: restless hand-held push on the face-off
  crashZoom(PUNCH.hook, 1.2, {hold: 24}),                    // punch 1: "machine guns" lands (SpeedLines in set.tsx Overlay)
  handheldDrift(1.8, rf(R.s02), rf(R.s03)),                  // s02: the farmer is shaking, so is the camera
  crashZoom(PUNCH.joke1, 1.22, {hold: 24}),                  // punch 2: Meredith's smug wink (RadialStarburst in set.tsx)
  camShake(S0.s06 + 2, 1.4, 34),                             // s06: the Lewis gun rattles (muzzle flash in props.tsx)
  crashZoom(PUNCH.glare, 1.22, {hold: 24}),                  // s06: snap-cut onto the emu's narrowing eyes
  crashZoom(PUNCH.jam, 1.2, {hold: 24}),                     // s08: JAMMED! pop
  ...BUMPS9.map((b) => camShake(S0.s09 + b, 1.3, 10)),       // s09: the truck slams over three bumps
  camShake(PUNCH.hit, 2.4, 14),                              // s10: the fence post explodes
  crashZoom(PUNCH.slam, 1.2, {hold: 14}),                    // s11: the bowling ball slams into the floor (SpeedLines + thud in set.tsx)
  handheldDrift(1.6, rf(R.s12), rf(R.s13)),                  // s12: the exhausted soldiers sway
  crashZoom(PUNCH.turn, 1.2, {hold: 20}),                    // s13: the emu barely flinches (it blinks)
  crashZoom(PUNCH.joke2, 1.22, {hold: 24}),                  // s14: Joke 2, "they didn't even know there was a war" (held on the blank emu)
  camShake(PUNCH.defeat, 2.4, 12),                           // s14: the DEFEAT stamp slams (+ thud / stamp in SFX_EVENTS)
  irisWipe(rf(END_REAL), 33, {mode: 'out'}),                 // s14: the iris closes on "lost a war to" (black on the last frame; s01 has no iris-in, so frame 0 snaps in)
];
void SOLDIER_P; void FARMER_P; void EMU_FACEOFF; void JAM;
// Camera presets (engine/camera/takes_api.ts). `at` = real seconds of the key.
const beat = (name: string, why: string, size: 'MS' | 'MCU' | 'FS', az: number, push: number): Take =>
  take(name, why, pushIn(R[name], 'meredith', size, az, {push, fov: 40}));
export const TAKES: Take[] = [
  take('t00', 'frame 0 only: dedicated Shorts thumbnail, bright and absurd, no captions: soldier + Lewis gun face-off with the smug emu',
    K(0, 'prop:shock', 'FS', 15, 6, 36, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true})),
  take('s01', 'hook: the thumbnail framing snaps into a restless push-in; crashZoom + SpeedLines on "machine guns"',
    K(s(1), 'prop:shock', 'FS', 15, 6, 36, {push: 1.1, arc: 0, occOK: true})),
  take('s02', 'tight waist-up of the farmer with the shredded wheat stalk, handheld shake', pushIn(R.s02, 'farmer', 'MS', 14, {push: 1.08, fov: 40})),
  take('s03', 'whipTo: the camera starts on empty wheat and whips onto the giant emus chomping by the fence', K(R.s03, 'prop:fieldL', 'FS', -8, 6, 36, {push: 1.0, occOK: true}),
    whipPan(R.s03 + 0.3, 'prop:emus', 'FS', -8, {push: 1.04, occOK: true, el: 6, fov: 36})),
  take('s04', 'povProp OTS (soldier = viewer) on the "10,000 ROUNDS" crate, Meredith grinning beside it', povProp(R.s04, 'crate', {who: 'digger', mode: 'ots', side: -1})),
  take('s05', 'MS on Meredith; crashZoom on the smug wink; blue cat on the fence post behind him', pushIn(R.s05, 'meredith', 'MS', -22, {push: 1.04, fov: 40, occOK: true})),
  take('s06', 'tight on the rattling Lewis barrel + muzzle flash, SNAP-CUT to the giant emu\'s eyes narrowing (crashZoom)', K(R.s06, 'prop:gunfire', 'MCU', 28, 6, 36, {push: 1.06, arc: 0, occOK: true}),
    K(R.s06 + 36 / 30, 'prop:emueyes', 'CU', -30, 4, 30, {push: 1.08, arc: 0, occOK: true, ecu: true, smooth: 0})),
  take('s07', 'fast-cut montage: emus bolt left, bolt right, then split in a wide', K(R.s07, 'prop:bolt1', 'MS', -6, 6, 36, {push: 1.0, arc: 0, occOK: true}),
    K(R.s07 + 29 / 30, 'prop:bolt2', 'MS', 8, 6, 36, {push: 1.0, arc: 0, occOK: true, smooth: 0}), K(R.s07 + 58 / 30, 'prop:bolt3', 'FS', 0, 8, 40, {push: 1.03, arc: 0, occOK: true, smooth: 0})),
  take('s08', 'povProp OTS (Meredith = viewer): the jammed Lewis gun, JAMMED! pop, smoke, the soldier\'s shock', povProp(R.s08, 'jam', {who: 'meredith', mode: 'ots', side: -1, close: 1.1})),
  take('s09', 'truck bounces over the red road, pull back', pullBack(R.s09, 'prop:truck9', 'FS', -20)),
  take('s10', 'the truck smashes the fence, then CUT tight on the smug emu jogging past the bumper', K(R.s10, 'prop:crash10', 'FS', 8, 6, 38, {push: 1.05, arc: 0, occOK: true}),
    K(R.s10 + 40 / 30, 'prop:bump10', 'MCU', 12, 5, 34, {push: 1.04, arc: 0, occOK: true, smooth: 0})),
  take('s11', `ANALOGY ${ANALOGY.from}-${ANALOGY.to}: standalone void, a giant black bowling ball swings wildly through tiny mosquitoes, misses, snaps its rope and slams into the floor (crashZoom + SpeedLines)`,
    K(R.s11, 'prop:analogy', 'FS', 0, 6, 44, {push: 1.06, arc: 0, occOK: true})),
  take('s12', 'tight chest-up of the two exhausted, dusty soldiers among mounds of brass casings (handheldDrift + sweatDrop)', K(R.s12, 'prop:tired', 'MCU', 8, 6, 40, {push: 1.08, arc: 0, occOK: true})),
  take('s13', 'MCU on the single giant emu: blank half-lidded stare, slow blinks, a wheat stalk dangling from its beak (crashZoom on "flinched")', K(R.s13, 'prop:emuhead', 'MCU', -8, 4, 36, {push: 1.05, arc: 0, occOK: true})),
  take('s14', 'beat A: jump-cut closer on the blank emu (Joke 2 crashZoom); beat B ("Humiliated"): waist-up Meredith waves the white flag, DEFEAT stamp slams, slow push; iris out on "lost a war to"',
    K(R.s14, 'prop:emuhead', 'MCU', -14, 4, 34, {push: 1.08, arc: 0, occOK: true, smooth: 0}), K(R.s14 + S14_CUT / 30, 'prop:major', 'MS', -12, 6, 40, {push: 1.08, arc: 0, occOK: true, smooth: 0}),
    K(R.s14 + 161 / 30, 'prop:major', 'MCU', 10, 6, 36, {push: 1.1, arc: 0, occOK: true})),];
void orbitHero; void whipTo; void highPullBack; void beat;
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];





