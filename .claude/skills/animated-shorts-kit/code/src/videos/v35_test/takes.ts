// v3.5 showcase camera: frame-0 thumbnail + two tight takes on the pair and the cat.
import {K, take, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {crashZoom, type CamFx} from '../../engine/camera/punch';
import {thumbnailCamera} from '../../engine/noxbit/thumbnail';
import {SHOT_REAL as R, SHOT_START as S0} from './timeline';
import {THUMB, PUB} from './layout';
export const PROPS: Props = {
  shock: thumbnailCamera(THUMB),
  pair: [[PUB, 0.86, 6.3], [0.58, 0.4, 0.2]],                 // outfits two-shot
  face: [[PUB - 0.4, 0.96, 6.2], [0.34, 0.36, 0.15]],        // banker chest-up (shiny eyes, crisp mouth, suit)
  catcu: [[PUB - 0.21, 0.82, 6.35], [0.42, 0.38, 0.2]],      // banker + the cat on its table
};
/** real frames: react = banker's reaction on the s02 cut, stamp = "official" (set after the voice) */
export const PUNCH = {react: S0.s02 + 5, stamp: S0.s02 + 102} as const;
export const HANDHELD = 1;
export const CAM_FX: CamFx[] = [crashZoom(PUNCH.react, 1.12, {hold: 20})];
export const TAKES: Take[] = [
  take('t00', 'frame 0 thumbnail', K(0, 'prop:shock', 'FS', 6, 6, 34, {push: 1, arc: 0, settle: [0, 0.01], smooth: 0, occOK: true})),
  take('s01', 'chest-up on the banker, then widen as the detective hops in',
    K(1 / 30, 'prop:face', 'FS', -6, 4, 34, {push: 1.04, arc: 0, occOK: true}),
    K(1.1, 'prop:pair', 'FS', -4, 5, 34, {push: 1.05, arc: 0, occOK: true, move: 'dolly', dur: 0.7})),
  take('s02', 'reaction chest-up, two-shot on "new outfits", then banker + cat on "official"',
    K(R.s02, 'prop:face', 'FS', 8, 4, 32, {push: 1.06, arc: 0, occOK: true}),
    K(5.55, 'prop:pair', 'FS', 4, 5, 34, {push: 1.04, arc: 0, occOK: true, move: 'dolly', dur: 0.4}),
    K(6.6, 'prop:catcu', 'FS', 6, 5, 32, {push: 1.08, arc: 0, occOK: true, move: 'dolly', dur: 0.4})),
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
