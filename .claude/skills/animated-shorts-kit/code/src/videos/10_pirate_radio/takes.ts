// Short #10 camera. s01-s08 are shot for real (Chunk 1); s09-s20 are simple placeholder takes. Sea shots carry a slow roll = the swell.
import {K, povProp, take, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {crashZoom, handheldDrift, camShake, type CamFx} from '../../engine/camera/punch';
import {thumbnailCamera} from '../../engine/noxbit/thumbnail';
import {SHOT_REAL as R, WORDS_REAL, ANALOGY} from './timeline';
import {THUMB, QUOTA_P, BUOY_P, MAST, CONSOLE, BED, CHART, LOOP_CUT} from './layout';
const s = (f: number) => f / 30;
const rf = (sec: number) => Math.round(sec * 30);
/** start (s) of the first spoken word, so beats follow the voice on every regeneration */
const said = (word: string) => WORDS_REAL.find((w) => w[0] === word)![1];
export const PROPS: Props = {
  shock: [thumbnailCamera(THUMB)[0].map((c, i) => (i === 1 ? c + 0.13 : c)) as [number, number, number], thumbnailCamera(THUMB)[1].map((h) => h / 1.28) as [number, number, number]],
  desk: [[-29.95, 0.82, 8.4], [0.62, 0.55, 0.3]],
  quota: [QUOTA_P, [0.42, 0.36, 0.1]],
  ship: [[0.6, 2.9, 6], [7.4, 9.0, 2]],
  mastfoot: [[MAST.x, 2.2, MAST.z], [2.2, 2.6, 0.8]],
  masttop: [[MAST.x, MAST.h - 2.2, MAST.z], [2.2, 3.4, 0.8]],
  buoy: [[BUOY_P[0], BUOY_P[1] + 1.3, BUOY_P[2]], [1.0, 1.1, 0.4]],
  welcome: [[0.15, -0.4, 8.4], [2.5, 1.55, 0.3]],
  cabin: [[29.85, 0.92, 8.2], [0.95, 0.85, 0.6]],
  console: [[29.98, 0.95, CONSOLE.p[2] + 0.4], [0.92, 0.55, 0.4]],
  bedroom: [[BED.p[0] - 0.05, 0.82, BED.p[2] - 0.2], [0.8, 0.68, 0.4]],
  demand: [[-29.78, 1.07, 8.3], [0.92, 1.0, 0.6]],
  bridge: [[CHART.p[0], 0.9, 8.0], [0.82, 0.72, 0.4]],
  chart: [[CHART.p[0] + 0.08, 0.55, CHART.p[2]], [0.74, 0.34, 0.36]],
  standoff: [[-0.15, 1.15, 9.6], [2.15, 2.9, 0.4]],
  analogy: [[0, 0.86, 8], [1.16, 0.86, 0.3]],
  deck: [[0.05, 1.25, 7.5], [1.25, 1.7, 0.3]],
  standdown: [[-0.1, 1.22, 9.0], [0.92, 1.12, 0.4]],
  party: [[0.2, 1.05, 7.5], [1.12, 1.15, 0.3]],
};
/** punch beats in REAL frames: hook = the stamp lands inside the first second; turn = "three (miles)"; twist = s16 */
export const PUNCH = {hook: 17, turn: rf(said('three')), twist: rf(R.s16) + 4, action: rf(said('military')), shock: rf(R.s13) + 3, denied: rf(said('passport.')), snap: rf(said('crisis.')), badge: rf(R.s19) + 3} as const;
export const HANDHELD = 1;
export const CAM_FX: CamFx[] = [
  crashZoom(PUNCH.hook, 1.18, {hold: 24}),
  crashZoom(PUNCH.turn, 1.2, {hold: 24}),
  crashZoom(PUNCH.twist, 1.2, {hold: 24}),
  crashZoom(PUNCH.shock, 1.2, {hold: 24}),
  camShake(PUNCH.action, 1, 10),
  camShake(PUNCH.denied, 1.2, 10),
  camShake(PUNCH.snap, 1, 8),
  camShake(PUNCH.badge + 4, 1.1, 8),
  handheldDrift(1.8, rf(R.s07), rf(R.s09)),     // the cabin rocks
];
export const TAKES: Take[] = [
  take('t00', 'frame 0: the bureaucrat + the record under BANNED', K(0, 'prop:shock', 'FS', 6, 9, 34, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true})),
  take('s01', 'the stamp comes down (crash on the hit), then drift round to the smug face',
    K(s(1), 'prop:desk', 'FS', -16, 12, 36, {push: 1.08, occOK: true}),
    K(said('in'), 'bureau', 'MS', 14, 6, 36, {move: 'dolly', lead: 0.2, dur: 0.9, push: 1.08, occOK: true})),
  take('s02', 'over his shoulder onto the 1-hour-a-day quota', povProp(R.s02, 'quota', {who: 'bureau', mode: 'ots', side: 1, fill: 0.5, close: 1.3})),
  take('s03', 'MV Caroline, whole ship and mast, rolling with the swell', K(R.s03, 'prop:ship', 'FS', 30, 5, 38, {push: 1.1, arc: -10, roll: -2.5, roll1: 2, sy: 0.16, occOK: true})),
  take('s04', 'tilt up the lattice mast', K(R.s04, 'prop:mastfoot', 'FS', -22, 3, 42, {occOK: true, roll: 1.5}),
    K(R.s04 + 0.25, 'prop:masttop', 'FS', -14, -12, 42, {move: 'dolly', lead: 0, dur: 1.5, roll: -1.5, occOK: true})),
  take('s05', 'drop to the buoy: exactly 3 miles', K(R.s05, 'prop:buoy', 'FS', -12, 8, 36, {push: 1.14, roll: -2, roll1: 2, occOK: true})),
  take('s06', 'party on deck above the hand-painted hull', K(R.s06, 'dj', 'MS', 18, 6, 38, {push: 1.05, roll: 2, occOK: true}),
    K(R.s06 + 1.5, 'prop:welcome', 'FS', 4, 8, 40, {move: 'dolly', lead: 0.1, dur: 1.3, push: 1.06, roll: -2, occOK: true})),
  take('s07', 'the cramped cabin, rocking', K(R.s07, 'prop:cabin', 'FS', -9, 7, 44, {push: 1.1, roll: -3.5, roll1: 3, occOK: true})),
  take('s08', 'on air: push to the DJ; the cat sits on the console', K(R.s08, 'prop:console', 'FS', 8, 8, 40, {push: 1.03, roll: 2, roll1: -1.5, occOK: true}),
    K(R.s08 + 2.2, 'dj', 'MCU', -8, 5, 38, {move: 'dolly', lead: 0.2, dur: 1.2, push: 1.05, occOK: true})),
  take('s09', 'bedtime pirate radio', K(R.s09, 'prop:bedroom', 'FS', -10, 14, 40, {sy: 0.14, push: 1.14, arc: 8, occOK: true})),
  take('s10', 'SEND IN THE NAVY', K(R.s10, 'prop:demand', 'FS', 8, 6, 48, {push: 1.1, arc: -8, occOK: true})),
  take('s11', 'the admiral at the bridge windows, then tilt down onto the chart', K(R.s11, 'prop:bridge', 'FS', -8, 10, 40, {push: 1.06, occOK: true}),
    K(said('charts,') - 0.15, 'prop:chart', 'FS', 4, 31, 56, {move: 'dolly', lead: 0.1, dur: 0.9, push: 1.08, occOK: true})),
  take('s12', 'push in on the realisation', K(R.s12, 'admiral', 'MCU', 12, 8, 40, {push: 1.07, sy: -0.05, occOK: true})),
  take('s13', 'wide-eyed', K(R.s13, 'admiral', 'MS', -10, 6, 38, {push: 1.08, occOK: true})),
  take('s14', 'low angle: grey prow over the tiny ship', K(R.s14, 'prop:standoff', 'FS', 6, -3, 44, {push: 1.12, arc: -7, roll: -1.5, roll1: 1.5, occOK: true})),
  take('s15', `ANALOGY cutaway ${ANALOGY.from}-${ANALOGY.to}: passport fish`, K(R.s15, 'prop:analogy', 'FS', 0, 5, 36, {push: 1.06, occOK: true})),
  take('s16', 'the unarmed ship, the navy holding off behind', K(R.s16, 'prop:deck', 'FS', 18, 3, 46, {push: 1.08, roll: 1.5, roll1: -1.5, occOK: true})),
  take('s17', 'his own deck: guns come down behind him, the line beyond', K(R.s17, 'prop:standdown', 'FS', 3, 7, 42, {sy: 0.1, push: 1.1, arc: -6, roll: -1, roll1: 1, occOK: true})),
  take('s18', 'the rock party: swing round the DJ, record and notes', K(R.s18, 'prop:party', 'FS', -20, 7, 42, {push: 1.12, arc: 22, roll: 2, roll1: -2, occOK: true})),
  take('s19', 'drop the party low in frame: the scoreboard takes the top', K(R.s19, 'prop:party', 'FS', 8, 4, 46, {sy: -0.16, push: 1.06, occOK: true})),
  // the loop: whip (WHIPS) hides the cut; the second key is t00's framing and settles exactly onto it
  take('s20', 'whip back to the BBC desk = frame 0', K(R.s20, 'prop:party', 'FS', 14, 4, 46, {sy: -0.16, smooth: 0, occOK: true}),
    K(LOOP_CUT / 30, 'prop:shock', 'FS', 6, 9, 34, {move: 'dolly', lead: 0, dur: 0.01, push: 1, arc: 0, settle: [0.07, 1.1], smooth: 0, handheld: 0, occOK: true})),
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [{t: LOOP_CUT / 30, s: 1}];
export const FLASHES: Flash[] = [];
