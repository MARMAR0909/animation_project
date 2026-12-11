// STORY camera for Short #3. One take per shot s01..s19; a push or travel lands ON the cue word (T(shot, word)).
// All cameras stay inside the closed sets (see solids.ts). Prop subjects are 'prop:name' with PROPS below.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {A, CX, TRAY_P, TRAY_TOP, CLOCK_B, TABLE_C, TABLE_TOP, SIDEBOARD_C, SIDEBOARD_TOP, TABLE_D, TABLE_D_TOP, BAR_TOP} from './layout';
export const PROPS: Props = {
  atmscreen: [[A.cx, 1.5, 0.64], [0.38, 0.3, 0.05]],
  keypad: [[A.cx, 1.1, 0.64], [0.3, 0.2, 0.05]],
  atmtray: [[A.cx, 0.62, 0.62], [0.4, 0.2, 0.2]],
  receipt: [[A.cx + 0.34, 0.9, 0.66], [0.2, 0.2, 0.05]],
  offline: [[A.cx - 0.95, 1.7, 0.03], [0.4, 0.3, 0.05]],
  months: [[A.cx + 1.95, 1.75, 0.03], [0.45, 0.35, 0.05]],
  stacks: [[TRAY_P[0], TRAY_TOP + 0.2, TRAY_P[2]], [0.45, 0.25, 0.2]],
  booth: [[A.cx, 1.2, 1.2], [2.4, 1.5, 1.0]],
  pint: [[CX.B + 0.35, BAR_TOP + 0.1, 3.2], [0.25, 0.2, 0.2]],
  clockB: [[CLOCK_B[0], CLOCK_B[1], 0.05], [0.4, 0.4, 0.05]],
  jet: [[SIDEBOARD_C[0], SIDEBOARD_TOP + 0.25, SIDEBOARD_C[2]], [0.45, 0.28, 0.2]],
  table: [[TABLE_C[0], TABLE_TOP + 0.2, TABLE_C[2]], [0.6, 0.3, 0.4]],
  window: [[CX.C - 0.4, 2.0, 0.2], [1.2, 1.2, 0.1]],
  tabled: [[TABLE_D[0], TABLE_D_TOP + 0.05, TABLE_D[2]], [0.9, 0.12, 0.4]],
  file: [[TABLE_D[0] + 0.45, TABLE_D_TOP + 0.03, TABLE_D[2] + 0.1], [0.25, 0.06, 0.2]],
};
export const TAKES: Take[] = [
  {name: 's01', why: 'hero at the ATM, cash fans out of the slot; pull back from the screen', keys: [
    K(R.s01, ['youngman', 'prop:atmscreen'], 'MCU', 10, 4, 44, {push: 1.04}),
    K(T('s01', 'cash'), ['youngman', 'prop:atmscreen', 'prop:atmtray'], 'MS', -8, 6, 48, {move: 'pullpush', bump: 0, dur: 1.0, push: 1.04})]},
  {name: 's02', why: 'wide: the dark street, a patrol car passes, nobody stops', keys: [
    K(R.s02, ['youngman', 'prop:booth'], 'WS', 14, 5, 48, {push: 1.03})]},
  {name: 's03', why: 'cut: Dan the bartender pours a pint, regulars chat', keys: [
    K(R.s03, ['youngman', 'prop:pint'], 'MS', 8, 15, 58, {push: 1.03}),
    K(T('s03', 'bartender'), ['youngman', 'prop:pint'], 'MS', 3, 14, 54, {move: 'arc', dur: 0.8, push: 1.03})]},
  {name: 's04', why: 'push to the wall clock (2 AM), Dan stares at his phone', keys: [
    K(R.s04, ['youngman', 'prop:clockB'], 'MS', 6, 15, 50, {push: 1.03}),
    K(T('s04', '2'), 'prop:clockB', 'CU', 0, 4, 38, {move: 'arc', dur: 0.7, push: 1.05}),
    K(T('s04', 'found'), 'youngman', 'MCU', -6, 15, 46, {move: 'arc', dur: 0.7, push: 1.04})]},
  {name: 's05', why: 'cut: the booth at night, screen glow on his face; the OFFLINE tag on "offline"', keys: [
    K(R.s05, 'youngman', 'MCU', 24, 4, 44, {push: 1.03}),
    K(T('s05', 'offline'), ['youngman', 'prop:offline', 'prop:atmscreen'], 'MS', 8, 5, 50, {move: 'arc', dur: 0.8, push: 1.04})]},
  {name: 's06', why: 'close on the keypad; the screen flips to the transfer menu', keys: [
    K(R.s06, ['youngman', 'prop:keypad'], 'MS', 14, 5, 46, {push: 1.03}),
    K(T('s06', 'transfer'), ['prop:atmscreen', 'prop:keypad'], 'MCU', -8, 4, 44, {move: 'arc', dur: 0.6, push: 1.05})]},
  {name: 's07', why: 'the screen flips to TRANSACTION CANCELLED, he frowns', keys: [
    K(R.s07, ['youngman', 'prop:atmscreen'], 'MS', -10, 5, 46, {push: 1.03}),
    K(T('s07', 'transaction'), 'prop:atmscreen', 'MCU', 0, 4, 42, {move: 'arc', dur: 0.6, push: 1.06})]},
  {name: 's08', why: 'balance still shows; the receipt prints; cash slides out', keys: [
    K(R.s08, ['youngman', 'prop:atmscreen'], 'MS', 8, 5, 46, {push: 1.03}),
    K(T('s08', 'still'), ['prop:atmscreen', 'prop:receipt'], 'MCU', 12, 4, 46, {move: 'arc', dur: 0.6, push: 1.04}),
    K(T('s08', 'cash'), ['prop:atmtray', 'prop:receipt'], 'MCU', -8, 8, 46, {move: 'arc', dur: 0.6, push: 1.05})]},
  {name: 's09', why: 'quick repeats: three visits, the cash stack grows each time', keys: [
    K(R.s09, ['youngman', 'prop:stacks'], 'MS', 10, 6, 52, {push: 1.03}),
    K(T('s09', 'again', 2), ['youngman', 'prop:stacks'], 'MS', -10, 6, 52, {move: 'arc', dur: 0.5, push: 1.03}),
    K(T('s09', 'again', 3), ['youngman', 'prop:stacks'], 'MS', 8, 6, 52, {move: 'arc', dur: 0.5, push: 1.04})]},
  {name: 's10', why: 'the pile of bills on the shelf, "4 MONTHS" on the wall', keys: [
    K(R.s10, ['youngman', 'prop:stacks', 'prop:months'], 'FS', -6, 8, 54, {push: 1.03}),
    K(T('s10', 'pulled'), ['prop:stacks', 'prop:months'], 'MS', 6, 6, 46, {move: 'arc', dur: 0.8, push: 1.05})]},
  {name: 's11', why: 'cut: Dan on the sofa, the jet model, the skyline behind', keys: [
    K(R.s11, ['youngman', 'prop:jet'], 'MS', 6, 6, 56, {push: 1.04})]},
  {name: 's12', why: 'pan to the champagne table, the gold watch glints', keys: [
    K(R.s12, ['prop:table', 'youngman'], 'MS', -6, 8, 52, {push: 1.05})]},
  {name: 's13', why: 'VIP guests cheer, flutes raised', keys: [
    K(R.s13, ['youngman', 'woman', 'shopper2'], 'MCU', 4, 6, 58, {push: 1.04})]},
  {name: 's14', why: 'he hands a friend the tuition cash', keys: [
    K(R.s14, ['youngman', 'youngwoman', 'prop:table'], 'MCU', -6, 7, 58, {push: 1.04})]},
  {name: 's15', why: 'friends ask; he waves it off on "Don\'t ask"', keys: [
    K(R.s15, ['youngman', 'youngwoman', 'woman'], 'MCU', 4, 6, 64, {push: 1.03}),
    K(T('s15', 'Don\'t'), 'youngman', 'MCU', -6, 5, 44, {move: 'arc', dur: 0.6, push: 1.05})]},
  {name: 's16', why: 'alone at the window, siren glow on the glass, hand shaking', keys: [
    K(R.s16, ['youngman', 'prop:window'], 'MS', 8, 5, 52, {push: 1.03}),
    K(T('s16', 'siren'), 'youngman', 'MCU', -6, 4, 42, {move: 'arc', dur: 0.8, push: 1.05})]},
  {name: 's17', why: 'cut: the bank manager shrugs, statement on the table; Dan confesses', keys: [
    K(R.s17, ['goldman', 'youngman', 'prop:tabled'], 'MS', 8, 8, 54, {push: 1.03}),
    K(T('s17', 'confessed'), ['youngman', 'goldman'], 'MS', -6, 6, 52, {move: 'arc', dur: 0.8, push: 1.04})]},
  {name: 's18', why: 'he turns himself in: cuffs on the table, officers close in', keys: [
    K(R.s18, ['youngman', 'cop', 'man', 'prop:tabled'], 'MS', 0, 8, 58, {push: 1.03}),
    K(T('s18', 'police'), ['youngman', 'prop:tabled'], 'MS', 8, 8, 50, {move: 'arc', dur: 0.8, push: 1.04})]},
  {name: 's19', why: 'the officers stare, then push to Dan and the case file; end on his name', keys: [
    K(R.s19, ['cop', 'man'], 'MS', 0, 6, 56, {push: 1.03}),
    K(T('s19', 'You'), ['cop', 'youngman'], 'MS', 6, 6, 54, {move: 'arc', dur: 0.7, push: 1.03}),
    K(T('s19', 'see'), ['youngman', 'prop:file'], 'MS', -6, 10, 48, {move: 'arc', dur: 0.9, push: 1.04}),
    K(T('s19', 'Saunders', 2), 'youngman', 'MCU', 0, 4, 40, {move: 'arc', dur: 1.0, push: 1.06})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
