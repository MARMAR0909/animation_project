// STORY camera. One take per shot s01..s20 (s05 is the second half of the s04 take: the same sign, no cut);
// a push or travel lands ON the cue word.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {TOWER, TABLE, TABLE_TOP, SIGN, SIGN_TOP, SIGN_S, RACK, MID_TAG, TAG_S,
  CLOCK_P, CAL_P, PILE, VTABLE, VTABLE_TOP, VSIGN, VSIGN_S, REG, GLOBE, CARD, ONE, FORM} from './layout';
export const PROPS: Props = {
  tower: [[TOWER[0], 0.94, TOWER[2]], [0.52, 0.94, 0.3]],
  cup: [[TABLE[0] + 0.05, TABLE_TOP + 0.09, TABLE[2]], [0.28, 0.12, 0.1]],
  sign: [[SIGN[0], SIGN_TOP + 0.49 * SIGN_S, SIGN[2] + 0.03], [0.4, 0.31, 0.03]],
  rack: [[RACK[0], 0.78, RACK[2] + 0.22], [0.66, 0.62, 0.02]],
  shelf: [[RACK[0] - 0.33, 0.78, RACK[2] + 0.22], [0.3, 0.55, 0.02]],
  tag: [[MID_TAG[0], MID_TAG[1] + 0.06 * TAG_S, MID_TAG[2] + 0.02], [0.3, 0.2, 0.01]],
  stacksL: [[11.0, 0.9, -0.5], [0.55, 0.7, 0.1]],
  stacksR: [[13.0, 0.9, -0.5], [0.55, 0.7, 0.1]],
  wall: [[(CLOCK_P[0] + CAL_P[0]) / 2, CLOCK_P[1], CLOCK_P[2] + 0.03], [0.55, 0.28, 0.02]],
  pile: [[PILE[0], 0.28, PILE[2] + 0.1], [0.5, 0.24, 0.1]],
  volsign: [[VSIGN[0], 2.04 * VSIGN_S, VSIGN[2]], [0.82 * VSIGN_S, 0.34 * VSIGN_S, 0.03]],
  vtable: [[VTABLE[0], VTABLE_TOP + 0.08, VTABLE[2] + 0.05], [0.68, 0.12, 0.1]],
  pass: [[12.88, 0.66, 0.26], [0.2, 0.18, 0.05]],
  register: [[REG[0], REG[1] + 0.44, REG[2]], [0.36, 0.43, 0.15]],
  globe: [[GLOBE[0], GLOBE[1] + 0.62, GLOBE[2]], [0.58, 0.46, 0.3]],
  miles: [[GLOBE[0], GLOBE[1] + 0.35, GLOBE[2] + 0.1], [0.5, 0.58, 0.15]],
  card: [[CARD[0], CARD[1], CARD[2]], [0.3, 0.19, 0.01]],
  one: [[ONE[0], ONE[1] + 0.07, ONE[2] + 0.1], [0.26, 0.28, 0.1]],
  form: [[FORM[0], FORM[1] + 0.02, FORM[2]], [0.2, 0.2, 0.1]],
};
export const TAKES: Take[] = [
  {name: 's01', why: 'hero by the tower, pull back to show its size on "12,150"', keys: [
    K(R.s01, 'youngman', 'MCU', 4, 4, 44, {push: 1.04, sx: -0.22}),   // hero left of centre: the tower and its price tag stay in frame
    K(T('s01', '12,150'), ['youngman', 'prop:tower'], 'FS', -4, 8, 54, {move: 'pullpush', bump: 0, dur: 1.5, push: 1.05})]},
  {name: 's02', why: 'he pushes a cup away on "eat"', keys: [
    K(R.s02, ['youngman', 'prop:cup'], 'MCU', -6, 10, 52, {push: 1.02}),
    K(T('s02', 'eat'), ['youngman', 'prop:cup'], 'CU', 5, 8, 48, {move: 'arc', dur: 0.5, push: 1.05})]},
  {name: 's03', why: 'cut: walking the aisle with a cart', keys: [
    K(R.s03, ['youngman', 'cart:0'], 'MS', 5, 14, 40, {push: 1.1, arc: -7})]},
  {name: 's04', why: 'push in to the offer sign on "offer"; the flip (s05) plays in the same take', keys: [
    K(R.s04, ['youngman', 'prop:sign'], 'MS', -4, 7, 56, {push: 1.04}),
    K(T('s04', 'offer'), 'prop:sign', 'MCU', -5, 5, 36, {move: 'arc', dur: 0.8, push: 1.08}),
    K(T('s04', 'get'), 'prop:sign', 'CU', 5, 4, 34, {move: 'arc', dur: 0.9, push: 1.05}),
    K(R.s05, ['youngman', 'prop:sign'], 'MS', 3, 7, 56, {move: 'arc', dur: 0.6, push: 1.04}),
    K(T('s05', 'double'), 'prop:sign', 'CU', -3, 4, 34, {move: 'arc', lead: 0.25, dur: 0.5, push: 1.05})]},
  {name: 's06', why: 'travel from the hero to the pudding shelf, then the 25 cent card on "25"', keys: [
    K(R.s06, ['youngman', 'cart:0'], 'MS', 8, 9, 42, {push: 1.04}),
    K(T('s06', 'pudding'), 'prop:rack', 'MS', -16, 7, 42, {move: 'arc', dur: 0.75, push: 1.05}),
    K(T('s06', '25'), 'prop:tag', 'CU', -5, 5, 34, {move: 'arc', dur: 0.6, push: 1.1, dof: 14})]},
  {name: 's07', why: 'the shelf empties into the cart', keys: [
    K(R.s07, ['youngman', 'cart:0', 'prop:shelf'], 'MS', -8, 12, 54, {push: 1.03, dof: 8})]},
  {name: 's08', why: 'cut: full carts at the storefront', keys: [
    K(R.s08, ['youngman', 'cart:0', 'cart:1', 'cart:2'], 'FS', 10, 14, 40, {push: 1.08, arc: -6})]},
  {name: 's09', why: 'the camera follows the loaded car past the shop fronts', keys: [
    K(R.s09, 'car:0', 'FS', 48, 11, 46, {push: 1.04, arc: -10, sy: 0.04})]},
  {name: 's10', why: 'cut: both clerks stare; widen to the grinning hero on "all"', keys: [
    K(R.s10, ['goldman', 'baker'], 'MCU', 2, 7, 36, {push: 1.05}),
    K(T('s10', 'all'), ['goldman', 'baker', 'youngman'], 'MS', -4, 10, 52, {move: 'arc', dur: 0.55, push: 1.03})]},
  {name: 's11', why: 'onlookers whisper; push in on "lost"', keys: [
    K(R.s11, ['woman', 'shopper2', 'kid'], 'MS', 6, 8, 46, {push: 1.04}),
    K(T('s11', 'lost'), ['woman', 'shopper2', 'kid'], 'MCU', -4, 7, 42, {move: 'arc', dur: 0.45, push: 1.05})]},
  {name: 's12', why: 'cut: pan across the stacks filling the room', keys: [
    K(R.s12, 'prop:stacksL', 'MS', 8, 10, 54, {push: 1.03, dof: 8}),
    K(T('s12', 'pudding'), 'prop:stacksR', 'MS', -8, 10, 54, {move: 'dolly', dur: 1.35, push: 1.03, dof: 8})]},
  {name: 's13', why: 'push to the clock and calendar on "deadline", then the hero buried on "labels"', keys: [
    K(R.s13, ['youngman', 'prop:wall'], 'MS', 4, 8, 52, {push: 1.04}),
    K(T('s13', 'deadline'), 'prop:wall', 'MCU', 2, 4, 42, {move: 'arc', lead: 0.3, dur: 0.6, push: 1.08}),
    K(T('s13', 'and'), ['youngman', 'prop:pile'], 'MS', -8, 16, 50, {move: 'arc', dur: 0.8, push: 1.03}),
    K(T('s13', 'labels'), ['youngman', 'prop:pile'], 'MCU', 6, 18, 46, {move: 'arc', dur: 0.6, push: 1.06})]},
  {name: 's14', why: 'cut: hero meets the volunteers under their sign', keys: [
    K(R.s14, ['preacher', 'youngman', 'prop:volsign'], 'FS', 10, 7, 46, {push: 1.03}),
    K(T('s14', 'Salvation'), ['preacher', 'youngman', 'prop:volsign'], 'MS', -5, 6, 46, {move: 'arc', dur: 0.7, push: 1.04})]},
  {name: 's15', why: 'volunteers peel; the cup passes to them on "keep"', keys: [
    K(R.s15, ['preacher', 'nurse', 'grandma', 'prop:vtable'], 'MCU', 5, 15, 62, {push: 1.01, dof: 10}),
    K(T('s15', 'peel'), ['preacher', 'nurse', 'grandma'], 'MCU', -3, 15, 56, {move: 'arc', dur: 0.4, push: 1.02, dof: 10}),
    K(T('s15', 'you'), ['grandma', 'youngman', 'prop:pass'], 'MCU', -7, 12, 50, {move: 'arc', dur: 0.45, push: 1.04})]},
  {name: 's16', why: 'the handshake on "yes"', keys: [
    K(R.s16, ['preacher', 'youngman'], 'MCU', 5, 8, 52, {push: 1.02}),
    K(T('s16', 'yes'), ['preacher', 'youngman'], 'CU', -3, 6, 50, {move: 'arc', lead: 0.25, dur: 0.45, push: 1.03})]},
  {name: 's17', why: 'cut: the register rings up the total', keys: [
    K(R.s17, 'prop:register', 'MS', 26, 14, 42, {push: 1.04}),
    K(T('s17', '3,140'), 'prop:register', 'MCU', 14, 8, 40, {move: 'arc', dur: 0.4, push: 1.08})]},
  {name: 's18', why: 'the plane circles the globe; pull back to the gold card on "elite"', keys: [
    K(R.s18, 'prop:globe', 'MCU', -14, 10, 40, {push: 1.04}),
    K(T('s18', '1.25'), 'prop:miles', 'MS', 8, 8, 42, {move: 'arc', dur: 0.7, push: 1.05}),
    K(T('s18', 'circle'), 'prop:globe', 'CU', 18, 16, 40, {move: 'arc', dur: 0.7, push: 1.06}),
    K(T('s18', 'plus'), ['youngman', 'prop:miles', 'prop:card'], 'MS', -6, 8, 48, {move: 'arc', dur: 0.6, push: 1.03}),
    K(T('s18', 'status'), ['youngman', 'prop:card'], 'MCU', 4, 6, 44, {move: 'arc', dur: 0.6, push: 1.05})]},
  {name: 's19', why: 'one cup; push in on "100"', keys: [
    K(R.s19, 'prop:one', 'MS', -12, 12, 38, {push: 1.04}),
    K(T('s19', '100'), 'prop:one', 'MCU', 4, 8, 36, {move: 'arc', lead: 0.25, dur: 0.5, push: 1.08})]},
  {name: 's20', why: 'cut: the banker stamps the form on "taxes"; the hero winks', keys: [
    K(R.s20, ['banker', 'youngman', 'prop:form'], 'MS', 4, 18, 46, {push: 1.04}),
    K(T('s20', 'wrote'), ['banker', 'youngman', 'prop:form'], 'MCU', -8, 22, 46, {move: 'arc', dur: 0.6, push: 1.03}),
    K(T('s20', 'taxes'), ['banker', 'youngman', 'prop:form'], 'MCU', 2, 14, 46, {move: 'arc', lead: -0.2, dur: 0.4, push: 1.05})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
