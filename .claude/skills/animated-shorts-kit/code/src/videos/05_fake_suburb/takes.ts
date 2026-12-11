// STORY camera for Short #4. s01-s07: continuous takes, a push / travel lands ON the cue word (T(shot, word)).
// s08-s15: the same grammar; s09 dives from the cutaway into the factory, s11 ends on the price tag.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {A, B, FH, HERO_TREE, LAUNDRY_P, CHAIR_ROWS, MODEL_P, MODEL_TOP, PLANT_P, PLANT_STAND, PEEL_P, SIGN_P, SIGN_S, BOARD_P, RIVET_P} from './layout';
export const PROPS: Props = {
  yard: [[A.cx, 0.9, 5.5], [3.4, 1.0, 2.5]],
  bunker: [[A.cx, -3.5, 3], [15, 4.5, 17]],
  peel: [[PEEL_P[0] + 0.1, 0.3, PEEL_P[2] + 0.15], [0.9, 0.35, 0.6]],
  sign: [[SIGN_P[0], 1.33 * SIGN_S, SIGN_P[2]], [0.47 * SIGN_S, 0.27 * SIGN_S, 0.05]],
  house: [[A.cx - 0.6, 1.25, 6.5], [1.55, 1.25, 0.7]],
  block: [[A.cx, 0.8, 1], [6.5, 1.2, 7]],
  roof: [[A.cx, -1.5, 2], [12, 2, 14]],
  deck: [[A.cx, 0, 2], [10, 0.5, 12]],
  town: [[A.cx, 2.1, 2], [9, 0.5, 11]],
  tree: [[HERO_TREE[0], 1.15, HERO_TREE[2]], [0.75, 1.0, 0.5]],
  feather: [[HERO_TREE[0] - 0.1, 0.85, HERO_TREE[2] + 0.95], [0.35, 0.6, 0.2]],
  laundry: [[LAUNDRY_P[0], 0.75, LAUNDRY_P[2] + 0.2], [1.35, 0.75, 0.4]],
  chairs: [[A.cx, 0.55, (CHAIR_ROWS.z[0] + CHAIR_ROWS.z[3]) / 2], [2.5, 0.6, 2.1]],
  factory: [[B.cx - 1.6, 1.5, 3.4], [3.5, 1.5, 2.6]],
  rivet: [[RIVET_P[0] - 0.62, 0.83, RIVET_P[2]], [0.6, 0.36, 0.14]],   // s09 B-17 blueprint board
  board: [[BOARD_P[0], 1.5, BOARD_P[2]], [1.38, 0.75, 0.1]],
  boardwide: [[BOARD_P[0], 1.4, BOARD_P[2]], [1.75, 0.9, 0.1]],
  split: [[B.cx - 1.5, 5.4, 9], [6, 5.6, 4]],
  below: [[B.cx - 3, 3.8, 8], [5.5, 3.8, 4]],
  burlap: [[A.cx - 4.2, 0.35, 1.7], [0.75, 0.35, 0.6]],
  tag: [[PLANT_P[0] + 0.02, PLANT_STAND + 0.19, PLANT_P[2] + 0.24], [0.25, 0.19, 0.04]],
  leaves: [[PLANT_P[0], PLANT_STAND + 0.62, PLANT_P[2]], [0.34, 0.3, 0.2]],
  pot: [[PLANT_P[0], 0.9, PLANT_P[2]], [0.34, 0.5, 0.25]],
  cutaway: [[B.cx, FH / 2, 1], [9, 4.6, 9]],
  model: [[MODEL_P[0] - 0.1, MODEL_TOP + 0.1, MODEL_P[2]], [0.85, 0.28, 0.5]],
  toyspot: [[MODEL_P[0] + 0.42, MODEL_TOP + 0.08, MODEL_P[2] + 0.1], [0.28, 0.16, 0.25]],
  plant: [[PLANT_P[0] - 0.75, 0.95, PLANT_P[2]], [1.15, 0.85, 0.4]],
};
export const TAKES: Take[] = [
  {name: 's01', why: 'frame 0 mid-stride beside the peeled turf; push down onto the opening on "sitting"', keys: [
    K(R.s01, ['engineer1940', 'prop:peel'], 'FS', 16, 23, 40, {push: 1.05, arc: -8, sy: 0.14, track: 20}),
    K(T('s01', 'sitting'), ['engineer1940', 'prop:peel'], 'MS', 2, 29, 40, {move: 'arc', dur: 0.8, push: 1.07, sy: 0.12})]},
  {name: 's02', why: 'pull back and rise: the whole neighbourhood sits on a huge flat roof', keys: [
    K(R.s02, ['engineer1940', 'prop:peel'], 'FS', 4, 28, 40, {push: 1.02, sy: 0.12}),
    K(T('s02', '1942') + 0.15, 'prop:roof', 'FS', 30, 31, 40, {move: 'dolly', dur: 1.35, push: 1.07, arc: 9, occOK: true, dof: 1, sy: 0.05})]},
  {name: 's03', why: 'recon view: sergeant and soldier on the bare roof, the scan locks on; rise off them to the bunker-like plant on "see"', keys: [
    K(R.s03, ['cop', 'preacher'], 'FS', 5, 32, 38, {push: 1.0, arc: -5, occOK: true, dof: 2, sy: 0.04}),
    K(T('s03', 'see') + 0.1, 'prop:bunker', 'FS', 24, 37, 42, {move: 'dolly', dur: 0.95, push: 1.07, arc: 8, occOK: true, dof: 0.5, sy: 0.02})]},
  {name: 's04', why: 'drafting room: art director and engineer at the model; push to him, then onto the dropped house on "Recast"', keys: [
    K(R.s04, ['goldman', 'engineer1940', 'prop:model'], 'MS', 8, 12, 50, {push: 1.04}),
    K(T('s04', 'His'), ['goldman', 'engineer1940', 'prop:model'], 'MCU', -10, 11, 46, {move: 'arc', dur: 0.8, push: 1.05}),
    K(T('s04', 'Recast'), ['goldman', 'prop:toyspot'], 'MCU', 4, 17, 38, {move: 'arc', dur: 0.55, push: 1.08})]},
  {name: 's05', why: 'start on the crew, pull back as the suburb pops up across the roof', keys: [
    K(R.s05, ['youngwoman', 'man'], 'FS', 14, 17, 46, {push: 1.03, occOK: true}),
    K(T('s05', 'suburb'), 'prop:block', 'FS', 22, 35, 44, {move: 'pullpush', bump: 0, dur: 1.5, push: 1.08, arc: -9, occOK: true, dof: 3, sy: 0.14})]},
  {name: 's06', why: 'the street sign close enough to read, burlap behind it; travel to the lead beside a six-foot house', keys: [
    K(R.s06, 'prop:sign', 'FS', 7, 7, 34, {push: 1.04, arc: -5, sy: 0.12, occOK: true}),
    K(T('s06', 'Houses') + 0.2, ['engineer1940', 'prop:house'], 'FS', -13, 8, 42, {move: 'arc', dur: 0.75, push: 1.07, occOK: true, sy: 0.08})]},
  {name: 's07', why: 'the crew and the feather tree; push into the wire and feathers; follow the loose feather on "molt"', keys: [
    K(R.s07, ['man', 'youngwoman', 'prop:tree'], 'FS', 5, 9, 42, {push: 1.04, occOK: true, sy: 0.08}),
    K(T('s07', 'chicken'), ['man', 'youngwoman', 'prop:tree'], 'MS', -12, 8, 38, {move: 'arc', dur: 0.8, push: 1.09, occOK: true, sy: 0.06}),
    K(T('s07', 'yes') + 0.1, ['man', 'youngwoman', 'prop:feather'], 'MS', 8, 10, 46, {move: 'arc', dur: 0.85, push: 1.08, occOK: true})]},
  {name: 's08', why: 'the resident at her washing line; push to her on "Imagine" for the look', keys: [
    K(R.s08, ['woman', 'prop:laundry'], 'FS', 18, 13, 40, {push: 1.04, occOK: true, sy: 0.08}),
    K(T('s08', 'Imagine'), 'woman', 'FS', 6, 10, 38, {move: 'arc', dur: 0.8, push: 1.03, sy: -0.1})]},
  {name: 's09', why: 'THE TURN: shell goes see-through, dive to the bomber line, riveter on "building", the counter board on "6,981"', keys: [
    K(R.s09, 'prop:cutaway', 'FS', 15, 24, 44, {push: 1.05, arc: -4, occOK: true}),
    K(T('s09', 'Up'), 'prop:factory', 'FS', 12, 17, 52, {move: 'dolly', dur: 1.15, push: 1.09, arc: -7, occOK: true, dof: 3, sy: 0.08}),
    K(T('s09', 'building'), ['shopper2', 'prop:rivet'], 'MCU', 14, 9, 42, {move: 'arc', dur: 0.8, push: 1.02, arc: -8, occOK: true, sy: 0.04}),
    K(T('s09', 'This') + 0.12, 'prop:boardwide', 'FS', -9, 8, 42, {move: 'whip', dur: 0.36, push: 1.1, arc: 7, occOK: true, dof: 6, sy: 0.1})]},
  {name: 's10', why: 'golden hour: the engineer puzzles over the burlap at his feet', keys: [
    K(R.s10, ['engineer1940', 'prop:burlap'], 'FS', -22, 19, 40, {push: 1.1, arc: -9, occOK: true, sy: 0.08})]},
  {name: 's11', why: '0:35 analogy: waiting room, the leaves on "Green", back out for the brain stamp, then the price tag on "quits"', keys: [
    K(R.s11, ['engineer1940', 'prop:pot'], 'FS', -5, 11, 44, {push: 1.05, occOK: true, sy: 0.06}),
    K(T('s11', 'Green'), 'prop:leaves', 'MS', 9, 10, 36, {move: 'arc', dur: 0.7, push: 1.03, occOK: true, dof: 10, sy: 0.43}),
    K(T('s11', 'brain'), ['engineer1940', 'prop:pot'], 'FS', -4, 9, 40, {move: 'arc', dur: 0.6, push: 1.06, occOK: true, sy: 0.02}),
    K(T('s11', 'quits'), 'prop:tag', 'MS', 0, 8, 32, {move: 'arc', dur: 0.55, push: 1.06, arc: 3, occOK: true, dof: 6, sy: 0.08})]},
  {name: 's12', why: 'recon pass: a drifting high sweep over a perfectly dull suburb, sliding lower toward "Neighborhood"', keys: [
    K(R.s12, 'prop:town', 'FS', -27, 68, 36, {push: 1.1, arc: 12, crane: -3, occOK: true, dof: 0.5}),
    K(T('s12', 'lawns') - 0.3, 'prop:block', 'FS', 8, 55, 38, {move: 'dolly', dur: 1.9, push: 1.13, arc: 13, crane: -5, occOK: true, dof: 0.5})]},
  {name: 's13', why: 'split reveal: calm suburb on top, bomber line glowing underneath; sink toward the line on "It makes you boring"', keys: [
    K(R.s13, 'prop:split', 'FS', -17, 15, 44, {push: 1.05, arc: 8, occOK: true, dof: 1}),
    K(T('s13', 'It'), 'prop:below', 'FS', -6, 13, 44, {move: 'dolly', dur: 0.9, push: 1.07, arc: 6, occOK: true, dof: 2, sy: 0})]},
  {name: 's14', why: 'from behind the two of them, an empty amber sky; creep up on "Never"', keys: [
    K(R.s14, ['engineer1940', 'goldman'], 'WS', 172, 6, 42, {push: 1.12, arc: 10, occOK: true, dof: 2, sy: 0.02})]},
  {name: 's15', why: 'the art director presents his set; pull back over rows of empty seats on "Zero"', keys: [
    K(R.s15, 'goldman', 'MS', 1, 20, 36, {push: 1.06, sy: -0.02}),
    K(T('s15', 'Zero'), ['goldman', 'prop:chairs'], 'FS', 17, 22, 44, {move: 'pullpush', bump: 0, dur: 0.9, push: 1.06, arc: -7, occOK: true, dof: 3, sy: 0.08})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [{t: R.s04, a: 0.75}, {t: R.s11, a: 0.75}, {t: R.s12, a: 0.65}];
