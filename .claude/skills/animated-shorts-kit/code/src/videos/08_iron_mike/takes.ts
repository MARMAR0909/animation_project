// Short #8 camera: one continuous take per beat; keys name a subject + size + angle, the engine solves the framing.
// CLAUDE.md s3: camera keeps moving ~75 %+ of the time. Studio v3 (s10): handheld ON, >= 3 crashZoom / reactionPunch, >= 1 povProp.
// Chunk 1 = t00 (frame 0) + s01-s05 below; s06-s16 are still generic beats (Chunks 2-3).
import {K, pushIn, pullBack, driftBetween, highPullBack, orbitHero, povProp, take, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {crashZoom, whipPan as whipTo, irisWipe, handheldDrift, camShake, type CamFx} from '../../engine/camera/punch';
import {thumbnailCamera} from '../../engine/noxbit/thumbnail';
import {SHOT_REAL as R, SHOT_START as S0, END_REAL} from './timeline';
import {ANALOGY_P, THUMB, PUB, BAR_TOP, MIKE_STOOL_P, MONTAGE_P, VOID_T, CAB_P, CAB_ROLL, S13_CUT, ROOM, ROOM_SEAT_Z} from './layout';
const s = (f: number) => f / 30;
const rf = (sec: number) => Math.round(sec * 30);   // real seconds -> real frame (CAM_FX runs on real frames)
export const PROPS: Props = {
  shock: thumbnailCamera(THUMB),                                                         // frame 0: Mike + glowing jug + poison, padded to the 65 % safe box
  jugs: [[PUB + 0.12, 1.25, 2.6], [0.85, 0.7, 1.1]],                                      // s01: jug + bottle on the bar with Mike's grin right behind them (customer-side camera)
  huddle: [[PUB + 0.1, 1.2, 3.4], [1.9, 0.8, 1.3]],                                      // s02: bartender behind the bar + 3 regulars at it
  policy: [[PUB + 0.1, BAR_TOP + 0.02, 3.2], [0.21, 0.05, 0.15]],                        // s02 povProp subject: the LIFE INSURANCE sheet (real half-size)
  exit: [[PUB - 0.15, 1.5, 3.0], [1.35, 1.45, 0.5]],                                       // s04: Mike's walk path + the glass stack + the top shelf (cat)
  analogy: [[ANALOGY_P[0], ANALOGY_P[1] + 0.65, ANALOGY_P[2]], [1.0, 1.0, 0.5]],                          // s11: phone fall + pillow burst in the void
  tray: [[PUB + 1.8, BAR_TOP + 0.14, 3.45], [0.5, 0.2, 0.22]],                                              // s06 povProp subject: the three tray glasses under the jug
  entry: [[PUB - 2.3, 1.3, 3.4], [2.6, 1.4, 2.0]],                                                          // s08: the door on the left wall + Mike's path + the bartender
  montage: [[MONTAGE_P[0], MONTAGE_P[1] + 0.2, MONTAGE_P[2]], [0.3, 0.28, 0.25]],                          // s09: the bar spot where the three poisons swap in
  slam: [[PUB + 2.0, 1.0, 4.15], [1.3, 1.05, 0.6]],                                                          // s07: Mike standing, then flat on the floor (keeps head + feet in frame)
  stares: [[PUB + 0.9, 1.2, 3.2], [2.1, 0.85, 1.5]],                                                        // s10 + s15: Mike on his stool + the 4 horrified conspirators
  panic: [[PUB + 0.35, 1.3, 2.4], [2.2, 0.85, 0.9]],                                                         // s15: the 4 conspirators behind the bar (no Mike)
  cab: [[CAB_P[0] - CAB_ROLL / 2, 1.0, CAB_P[2]], [2.6, 1.15, 1.5]],                                          // s13: the cab outside the pub door + its lunge toward the street camera (-x)
  lineup: [[ROOM, 0.95, ROOM_SEAT_Z + 0.3], [2.0, 0.9, 0.5]],                                              // s16: the 4 cuffed conspirators in a row (suspect side of the table)
};
/** the punch beats (REAL frames, = the voice words): hook = "round" (another round), joke1 = "tenure" (Joke 1), twist = s16. Retime on the real voice. */
export const PUNCH = {hook: 136, joke1: 577, drop: S0.s07 + 57, pillow: S0.s11 + VOID_T.impact, joke2: S0.s15 + 41, cab: S0.s13 + 14, twist: S0.s16 + 29} as const;
/** drop = Mike hits the floor (s07, camShake); pillow = the brick phone lands on the pillow, which bursts 3 frames later (s12, on 'pillow broke first': crashZoom + SpeedLines + SFX_EVENTS);
 *  cab = the cab hits (s13, camShake); joke2 = 'loyalty card' (s15, the bartender's rage crash; 43.9 s real); twist = 'badly' (s16, the GUILTY stamp: crashZoom + camShake + stamp) */
export const HANDHELD = 1;   // default breathing sway: keep it on (gate V3 fails on 0)
export const CAM_FX: CamFx[] = [
  crashZoom(PUNCH.hook, 1.2, {hold: 24}),                    // punch 1: "another round" lands (SpeedLines in set.tsx)
  crashZoom(PUNCH.joke1, 1.22, {hold: 24}),                  // punch 2: the bartender's face at "tenure" (reactionPunch + sweatDrop in stage.ts)
  camShake(PUNCH.drop, 1.6, 10),                             // s07: Mike hits the floor
  crashZoom(PUNCH.pillow, 1.25, {hold: 20}),                 // s11: the phone lands, the pillow explodes (SpeedLines in set.tsx Overlay)
  camShake(PUNCH.cab, 2.6, 12),                              // s13: the cab hits (Mike's POV), headlights flashing
  crashZoom(PUNCH.joke2, 1.22, {hold: 24}),                  // s15: the bartender's rage lands on 'loyalty card' (redFace + steaming ears)
  handheldDrift(1.8, rf(R.s15), rf(R.s16)),                  // s15: nervous sway while the sirens sweep
  crashZoom(PUNCH.twist, 1.2, {hold: 24}),                   // punch 3: the GUILTY stamp slams (set.tsx Overlay)
  camShake(PUNCH.twist, 2.4, 12),                            // ... with a screen jolt (+ thud / stamp in SFX_EVENTS)
  handheldDrift(1.6, rf(R.s16), rf(END_REAL)),               // nervous sway for the twist beat
  whipTo(rf(R.s03) + 10, 8, [MIKE_STOOL_P[0] - 0.3, 1.2, MIKE_STOOL_P[2] - 0.9]),   // s03: whip from the bartender to Mike on the stool
  irisWipe(rf(END_REAL), 30, {mode: 'out'}),                 // s16: the iris closes on 'already served him' (black on the last frame) -> loops back into s01
];
// Camera presets (engine/camera/takes_api.ts). `at` = real seconds of the key.
const beat = (name: string, why: string, size: 'MS' | 'MCU' | 'FS', az: number, push: number): Take =>
  take(name, why, pushIn(R[name], 'mike', size, az, {push, fov: 40}));
export const TAKES: Take[] = [
  take('t00', 'frame 0 only: dedicated thumbnail, bright and absurd, no captions',
    K(0, 'prop:shock', 'FS', -8, 16, 36, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true})),
  take('s01', 'hook: glowing jug + poison in the foreground, Mike grinning behind the bar; slow push, crash zoom on "round"',
    K(s(1), 'prop:jugs', 'FS', 8, 4, 38, {push: 1.14, arc: 0, occOK: true})),
  take('s02', 'huddle at the bar, then povProp OTS onto the LIFE INSURANCE policy at "life"',
    K(R.s02, 'prop:huddle', 'FS', -14, 8, 40, {push: 1.08, occOK: true}),
    povProp(R.s02 + 2.6, 'policy', {who: 'barman', mode: 'ots', side: 1, el: 32, move: 'dolly', dur: 0.3, nudge: 0.14})),
  take('s03', 'start on the bartender (side view), whip to Mike on the stool as the UNLIMITED TAB card slides over',
    K(R.s03, ['barman', 'mike'], 'MS', -35, 8, 44, {push: 1.04, occOK: true})),
  take('s04', 'Mike hop-walks out whistling past the stacked glasses; the Dark Blue Cat sits on the top shelf, in frame',
    K(R.s04, 'prop:exit', 'FS', -6, 4, 42, {push: 1.04, arc: 0, occOK: true})),
  take('s05', 'the bartender\'s shocked face: MS base, crashZoom on "tenure"', K(R.s05, 'barman', 'MS', 0, 12, 40, {push: 1.04})),
  take('s06', 'povProp close-up: the bartender pours bright green antifreeze into the tray glasses',
    povProp(R.s06, 'tray', {who: 'barman', mode: 'ots', side: -1, el: 22, move: 'dolly', dur: 0.3, fill: 0.3, close: 1})),
  take('s07', 'Mike slams the shots and drops flat: full-body 3/4, camShake on the floor hit',
    K(R.s07, 'prop:slam', 'FS', -14, 10, 44, {push: 1.04, occOK: true})),
  take('s08', 'noon: the door swings open and Mike hop-walks in beaming; the bartender gets the shock lines',
    K(R.s08, 'prop:entry', 'FS', 18, 6, 50, {push: 1.04, occOK: true})),
  take('s09', 'NOIR montage: three quick pushes on the poisons (whip cuts between them)',
    K(R.s09, 'prop:montage', 'MCU', -14, 8, 38, {push: 1.08, occOK: true}),
    K(R.s09 + 1.27, 'prop:montage', 'MCU', 16, 6, 38, {push: 1.08, occOK: true, move: 'whip', dur: 0.15}),
    K(R.s09 + 2.4, 'prop:montage', 'MCU', -22, 10, 36, {push: 1.08, occOK: true, move: 'whip', dur: 0.15})),
  take('s10', 'Mike unfazed on his stool, the four conspirators stare (slow push on the group)',
    K(R.s10, 'prop:stares', 'FS', 8, 6, 44, {push: 1.07, occOK: true})),
  take('s11', 'ANALOGY void: the brick phone drops onto the pillow, crash zoom as the pillow bursts',
    K(R.s11, 'prop:analogy', 'FS', 0, 8, 42, {push: 1.08, occOK: true})),
  take('s12', 'ANALOGY void, 2nd half: the phone is thrown, lands, and the pillow bursts on "pillow broke first" (crashZoom + SpeedLines)',
    K(R.s12, 'prop:analogy', 'FS', 20, 10, 42, {push: 1.12, occOK: true})),
  take('s13', 'Mike\'s POV from the street: the cab lunges at the camera, headlights flashing, camShake on the hit; whip-cut inside to Mike hop-walking back through the door',
    K(R.s13, 'prop:cab', 'FS', -98, 5, 48, {push: 1.1, occOK: true}),
    K(R.s13 + S13_CUT / 30, 'prop:entry', 'FS', 18, 6, 48, {push: 1.04, occOK: true, move: 'whip', lead: 0, dur: 0.02})),
  take('s14', 'Joke 2: the bartender\'s red-faced rage (MS, crashZoom on "hospital")', K(R.s14, 'barman', 'FS', -14, 8, 52, {push: 1.0})),
  take('s15', 'the 4 conspirators panic as the sirens sweep (slow push + nervous handheld)', K(R.s15, 'prop:panic', 'FS', -10, 6, 44, {push: 1.1, occOK: true})),
  take('s16', 'InterviewRoom: the 4 cuffed conspirators in a row, GUILTY slams, iris out', K(R.s16, 'prop:lineup', 'FS', 0, 8, 58, {push: 1.04, occOK: true})),];
void driftBetween; void highPullBack;
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
