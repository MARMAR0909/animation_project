// TEMPLATE camera: one continuous take per beat; keys name a subject + size + angle, the engine solves the framing.
// CLAUDE.md s3: keep the camera moving ~75 %+ of the time (every take below has a push or a move), 3.5-5 s average once the real voice sets the cuts.
// Subjects: 'id' of a character, ['a','b'] for two, 'arms:id', or 'prop:name' (a PROPS entry; a bare name renders black).
import {K, pushIn, pullBack, whipPan, driftBetween, highPullBack, orbitHero, take, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {thumbnailCamera} from '../../engine/noxbit/thumbnail';
import {SHOT_REAL as R, ANALOGY} from './timeline';
import {HERO_P, ANALOGY_P, THUMB, TABLE_P, APPLES_P, MILE_P, EASEL_P} from './layout';
const s = (f: number) => f / 30;
export const PROPS: Props = {
  shock: (([c, h]) => [c, h.map((v) => v / 1.7)] as [[number, number, number], [number, number, number]])(thumbnailCamera(THUMB)),                                                   // SLOT 1: hero + absurd prop, padded to the 65 % safe box
  hookwide: [[HERO_P[0] + 0.3, 1.1, HERO_P[2]], [1.6, 1.0, 0.5]],
  crowd: [[-1.1, 0.7, 8.8], [1.8, 0.8, 1.2]],               // tighter + lower: runners fill the frame
  napper: [[APPLES_P[0] - 0.8, 0.55, APPLES_P[2] + 0.85], [1.1, 0.8, 0.6]],   // s08: crate + legs + apples
  collapse: [[-1.3, 0.85, 8.4], [1.8, 0.9, 0.7]],             // s07: collapsing runner + trainer, centred
  stationorg: [[TABLE_P[0] - 0.9, 1.0, TABLE_P[2] + 0.5], [2.0, 1.0, 0.8]], // s04: organizer + table together
  station: [[TABLE_P[0], 1.35, TABLE_P[2]], [1.3, 0.35, 0.3]],
  catshot: [[-3.4, 0.9, 5.8], [2.9, 0.75, 0.8]],
  analogy: [[ANALOGY_P[0] - 0.6, 1.1, ANALOGY_P[2]], [1.9, 1.0, 0.6]],            // SLOT 4: mower + both trainers
  tank: [[ANALOGY_P[0] - 0.4, 1.2, ANALOGY_P[2]], [1.15, 0.65, 0.4]],              // s15: tank + ATHLETE label + cord + pour
  mile: [[MILE_P[0] - 1.1, 1.0, 6.6], [1.6, 0.9, 0.9]],                            // s11: MILE 9 sign + Lorz
  claim: [[EASEL_P[0] - 0.3, 1.35, EASEL_P[2]], [1.2, 0.8, 0.5]],             // s13: WINNER board + Lorz
};
// Camera presets (engine/camera/takes_api.ts): pushIn / pullBack / whipPan / driftBetween / highPullBack / orbitHero. `at` = real seconds of the key.
const beat = (name: string, why: string, size: 'MS' | 'MCU' | 'FS', az: number, push: number): Take =>
  take(name, why, pushIn(R[name], 'hicks', size, az, {push, fov: 40}));
export const TAKES: Take[] = [
  take('t00', 'SLOT 1, frame 0 only: dedicated Shorts thumbnail, bright and absurd, no captions',
    K(0, 'prop:shock', 'FS', 15, 6, 36, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true})),
  take('s01', 'hook: whip-zoom from the wide onto the stumbling Hicks inside 3 s',
    K(s(1), 'prop:hookwide', 'FS', 40, 8, 46, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true}),
    whipPan(s(30), 'hicks', 'MCU', 28, {push: 1.07})),
  take('s02', 'wide crowd in the heat, slow push', pushIn(R.s02, 'prop:crowd', 'FS', 10, {push: 1.2, el: 6, occOK: true, fov: 30})),
  take('s03', 'crowd collapses to 14: rising pull-out', highPullBack(R.s03, 'prop:crowd', {az: 12, el: 10, occOK: true})),
  take('s04', 'organizer with clipboard + stopwatch, drift to the lone water table', K(R.s04, 'sullivan', 'MS', 22, 4, 30, {push: 1.03, occOK: true}), K(R.s04 + 1.2, 'prop:stationorg', 'MS', -8, 4, 38, {move: 'dolly', lead: 0.2, dur: 1.6, push: 1.05, occOK: true})),
  take('s05', 'one water station; blue cat on the fence post (background, never blocking)', K(R.s05, 'prop:catshot', 'FS', -8, 5, 40, {push: 1.05, occOK: true})),
  take('s06', 'pace car + dust, seated legs visible', pushIn(R.s06, 'trainer2', 'WS', 35, {push: 1.04, occOK: true, el: 20})),
  take('s07', 'a runner collapses, trainer rushes in', pushIn(R.s07, 'prop:collapse', 'FS', 16, {push: 1.08, occOK: true, el: 8, fov: 30})),
  take('s08', 'napping beside the rotten apples', pushIn(R.s08, 'prop:napper', 'FS', 16, {push: 1.05, occOK: true, el: 6})),
  take('s09', 'chased off course: pull back', pullBack(R.s09, 'tau', 'WS', -32, {occOK: true, el: 8, sx: -0.3})),
  take('s10', 'finished ninth, then whip to tenth place', pushIn(R.s10, 'tau', 'MS', -15, {push: 1.08, occOK: true}), whipPan(R.s10 + 2.4, 'lorz', 'MS', -15, {push: 1.04})),
  take('s11', 'LIGHT_SHIFT cut: heat-haze grade starts; Lorz quits at the MILE 9 marker', pushIn(R.s11, 'prop:mile', 'MS', -14, {push: 1.07, occOK: true, fov: 40})),
  take('s12', 'Lorz hitches a ride: follow the open pace car, seated legs visible', pushIn(R.s12, 'lorz', 'WS', 35, {push: 1.05, occOK: true, el: 16})),
  take('s13', 'WINNER board gets REVOKED, then whip to the staggering Hicks', K(R.s13, 'prop:claim', 'FS', -6, 4, 40, {push: 1.05, occOK: true}), whipPan(R.s13 + 0.85, 'hicks', 'MS', -12, {push: 1.04})),
  take('s14', `SLOT 4: ANALOGY ${ANALOGY.from}-${ANALOGY.to}: wide on the ATHLETE mower + both trainers, label readable`,
    K(R.s14, 'prop:analogy', 'FS', 0, 5, 40, {push: 1.08, occOK: true})),
  take('s15', 'ANALOGY: push to the tank so the ATHLETE label and the egg-white pour fill the frame',
    K(R.s15, 'prop:analogy', 'FS', 0, 5, 38, {push: 1.0, occOK: true}), K(R.s15 + 0.5, 'prop:tank', 'MCU', -6, 5, 36, {move: 'dolly', lead: 0.1, dur: 1.2, push: 1.06, occOK: true})),
  take('s16', 'Hicks sags at the line; trainers rush in', driftBetween(R.s16, 'hicks', 'trainer1', 'MS', {az: 14, az2: -10, occOK: true})),
  take('s17', 'carried over the chalk line, legs pedalling air: tracking 3/4 push', pushIn(R.s17, ['trainer1', 'hicks', 'trainer2'], 'MS', 24, {push: 1.1, occOK: true, el: 6, fov: 40})),
  take('s18', 'medal drops on; he is lowered; rise and pull out', K(R.s18, ['trainer1', 'hicks', 'trainer2'], 'MS', 18, 5, 40, {push: 1.0, occOK: true}), highPullBack(R.s18 + 0.7, 'hicks', {az: 12, el: 14, occOK: true})),
  take('s19', 'quotable takeaway: orbit the medalled Hicks', orbitHero(R.s19, 'hicks', 1.3, {size: 'MCU', occOK: true})),
  take('s20', 'callback closer: crane out over the legalized chaos', highPullBack(R.s20, 'hicks', {az: -16, el: 16, occOK: true})),
];export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];












