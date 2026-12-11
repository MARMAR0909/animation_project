// Short #12 camera. t00 + s01-s14 are directed (Chunks 1-3); s15-s20 directed in Chunk 4.
// Planned quota (shot plan): povProp s04, low angle s08, high angle s03, crowd s02.
import {K, pushIn, pullBack, whipPan, povProp, take, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {crashZoom, handheldDrift, type CamFx} from '../../engine/camera/punch';
import {SHOT_REAL as R} from './timeline';
import {F0_P, MAP_P, CAT_P, MARKER, FLAG, SENTRY, ROOM, CRATE_P, MAP2, HERO_P} from './layout';
import {PUNCH, rf} from './cues';
export {PUNCH};
export const PROPS: Props = {
  /** frame 0: lieutenant + compass + map + sign (centre, half extents) */
  shock: [[F0_P[0] + 0.27, 1.12, F0_P[2]], [0.72, 1.12, 0.4]],
  /** s04: the map board, real half size */
  stumpmap: [MAP_P, [0.1, 0.15, 0.27]],
  /** s02: the head of the column and the first ~9 m of it */
  column: [[1.3, 0.75, 1.2], [3.1, 0.75, 1.2]],
  /** s06: the dark blue cat on its branch */
  cat: [[CAT_P[0], CAT_P[1] + 0.2, CAT_P[2]], [0.2, 0.2, 0.15]],
  /** s08: the tiny border stone */
  marker: [[MARKER[0], 0.14, MARKER[2] + 0.06], [0.08, 0.13, 0.04]],
  /** s09: ankle height on either side of the line (the camera tracks from one to the other) */
  boots0: [[MARKER[0] - 0.5, 0.2, 1.0], [0.34, 0.2, 0.12]],
  boots1: [[MARKER[0] + 0.3, 0.2, 1.0], [0.34, 0.2, 0.12]],
  /** s11: the flag cloth */
  flag: [[FLAG.p[0] + FLAG.w / 2 + 0.02, FLAG.h - 0.4, FLAG.p[2]], [0.86, 0.62, 0.1]],
  sentry: [[SENTRY.p[0], 0.98, SENTRY.p[2] + 0.36], [0.5, 0.98, 0.1]],
  door: [[ROOM.door[0], 0.92, ROOM.door[2] + 0.1], [0.5, 0.92, 0.1]],
  couch: [[ROOM.couch[0], 0.6, ROOM.couch[2] + 0.42], [0.95, 0.55, 0.1]],
  /** s15: the near end of the column */
  ucol: [[20.6, 0.7, 1.8], [0.9, 0.7, 0.3]],
  crate: [[CRATE_P[0], 0.28, CRATE_P[2] + 0.16], [0.18, 0.26, 0.04]],
  /** s19: the second map board */
  map2: [MAP2, [0.1, 0.15, 0.27]],
  /** s20: empty dark forest the whip starts on */
  loopwhip: [[HERO_P[0] + 4.5, 1.5, HERO_P[2] - 4], [0.6, 1.0, 0.3]],
};
export const HANDHELD = 1;
export const CAM_FX: CamFx[] = [
  crashZoom(PUNCH.hook, 1.2, {hold: 24}),
  crashZoom(PUNCH.lost, 1.2, {hold: 22}),
  crashZoom(PUNCH.flag, 1.2, {hold: 19}),
  crashZoom(PUNCH.couch, 1.2, {hold: 11}),
  crashZoom(PUNCH.map + 6, 1.18, {hold: 10}),
  // s07: the shake rises as they get more lost
  handheldDrift(1.6, rf(R.s07), rf(R.s07) + 35),
  handheldDrift(2.5, rf(R.s07) + 35, PUNCH.lost),
  handheldDrift(3.4, PUNCH.lost, rf(R.s08)),
];
export const TAKES: Take[] = [
  take('t00', 'frame 0 only: dedicated Shorts thumbnail, bright, no captions',
    K(0, 'prop:shock', 'FS', 0, 2, 32, {push: 1, arc: 0, settle: [0, 0.001], smooth: 0, occOK: true})),
  take('s01', 'mid-march from frame 1: crash zoom on the lieutenant at "invaded", the column behind', pushIn(1 / 30, 'swisslt', 'FS', 30, {push: 1.04, fov: 38, sy: -0.05})),
  take('s02', 'head of the column, whip down the line: 171 soldiers', K(R.s02, 'swisslt', 'MS', 55, 6, 38, {push: 1.04}),
    whipPan(R.s02 + 0.45, 'prop:column', 'FS', 70, {el: 17, fov: 40, push: 1.03, sx: -0.34})),
  take('s03', 'high angle into the pitch-black rain', K(R.s03, ['swisslt', 'swissinf'], 'FS', -16, 34, 38, {push: 0.93, crane: 7})),
  take('s04', 'over the shoulder onto the soggy map, then whip to the very confident man', povProp(R.s04, 'stumpmap', {who: 'swisslt', mode: 'ots', side: -1, close: 1.35, nudge: 0.24}),
    whipPan(PUNCH.confident / 30, 'swisslt', 'MCU', 12, {el: 2, fov: 34, push: 1.04, sy: -0.07})),
  take('s05', 'peeling off the road into the forest', pushIn(R.s05, ['swisslt', 'swissinf'], 'FS', 34, {push: 1.02, el: 7, fov: 40, sx: 0.04})),
  take('s06', 'identical trees; the cat sits on the branch above and between them', K(R.s06, ['swisslt', 'swissinf', 'prop:cat'], 'FS', 3, 3, 34, {push: 1.04, arc: 6})),
  take('s07', 'they hurry at us, camera backing off, shake rising', pullBack(R.s07, ['swisslt', 'swissinf'], 'FS', -10, {fov: 36, el: 5})),
  take('s08', 'low angle: the tiny border stone in the foreground, they stare everywhere else', K(R.s08, ['swisslt', 'prop:marker'], 'FS', 38, -5, 40, {push: 1.05, arc: -8, sx: -0.08, sy: 0.1})),
  take('s09', 'side track at boot height: over the line, past the stone', K(R.s09, 'prop:boots0', 'FS', 0, 9, 32, {push: 1, ecu: true, occOK: true, sy: 0.12}),
    K(R.s09 + 0.1, 'prop:boots1', 'FS', 0, 9, 32, {move: 'dolly', lead: 0, dur: 1.65, push: 1, ecu: true, occOK: true, sy: 0.12})),
  take('s10', 'pull back: houses where there should be none', pullBack(R.s10, ['swisslt', 'swissinf'], 'FS', -16, {el: 5, fov: 40, push: 0.8})),
  take('s11', 'crash zoom on the red-and-blue flag, then whip down to him', K(R.s11, 'prop:flag', 'FS', -8, -12, 34, {push: 1.03, occOK: true}),
    whipPan(PUNCH.wrong / 30, 'swisslt', 'MS', 8, {el: 3, fov: 36, push: 1.04, sy: -0.06})),
  take('s12', 'morning: he salutes an empty guard post', pushIn(R.s12, ['swisslt', 'prop:sentry'], 'FS', 6, {el: 6, fov: 38, push: 1.07, occOK: true, sx: -0.1})),
  take('s13', 'the door swings open, push in on the very confident guest', K(R.s13, ['swisslt', 'prop:door'], 'FS', 18, 5, 38, {push: 1.05}),
    K(PUNCH.every / 30, 'swisslt', 'MS', 8, 4, 36, {move: 'dolly', lead: 0.2, dur: 1.2, push: 1.04, sy: -0.27})),
  take('s14', 'smug... whip to the couch (crash)... whip back to the face', K(R.s14, 'swisslt', 'MS', 12, 4, 36, {push: 1.04, sy: -0.27}),
    whipPan(PUNCH.until / 30, 'prop:couch', 'FS', 22, {el: 14, fov: 38, push: 1.04, occOK: true}),
    whipPan((PUNCH.couchEnd + 1) / 30, 'swisslt', 'MS', 20, {el: 3, fov: 36, push: 1.04, sy: -0.27})),
  take('s15', 'the column about-turns, then settle on the apology bow', K(R.s15, ['swisslt', 'prop:ucol'], 'FS', 36, 9, 34, {push: 1.04, occOK: true}),
    K(PUNCH.swiss / 30, ['swisslt', 'lievillager'], 'FS', 3, 4, 34, {move: 'dolly', lead: 0.3, dur: 0.9, push: 1.06})),
  take('s16', 'the shrug, then whip to the retired army in its deck chair', K(R.s16, 'lievillager', 'MS', 8, 3, 36, {push: 1.05, sy: -0.14}),
    whipPan(PUNCH.its / 30, ['vet1868', 'prop:crate'], 'FS', 14, {el: 9, fov: 36, push: 1.08})),
  take('s17', 'rising pull-back: a quiet village, the column going home', pullBack(R.s17, ['swisslt', 'lievillager', 'vet1868'], 'FS', -6, {el: 9, fov: 34, push: 0.95, crane: 5, occOK: true})),
  take('s18', 'very confident beside the map, drift in as the finger lands', K(R.s18, ['swisslt', 'prop:map2'], 'FS', 22, 8, 36, {push: 1.04}),
    K(PUNCH.like / 30, ['swisslt', 'prop:map2'], 'FS', 12, 12, 32, {move: 'dolly', lead: 0.2, dur: 0.9, push: 1.08})),
  take('s19', 'the map close-up again, then whip to the facepalm', povProp(R.s19, 'map2', {who: 'swisslt', mode: 'ots', side: -1, close: 1.35, nudge: 0.24}),
    whipPan((PUNCH.map - 5) / 30, 'swisslt', 'MS', 8, {el: 3, fov: 36, push: 1.04, sy: -0.12})),
  take('s20', 'whip back into the rain march; the last frame lands on the s01 opening framing', K(R.s20, 'prop:loopwhip', 'FS', 30, 4, 38, {occOK: true}),
    whipPan(R.s20 + 0.14, 'swisslt', 'FS', 30, {el: 4, fov: 38, push: 0.976, arc: 0, sx: -0.05, sy: -0.035, track: 0})),
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
