// STORY camera for Short #2. One take per shot s01..s19; a push or travel lands ON the cue word (T(shot, word)).
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {DESK_TOP, BOXD, BOXD_TOP, PAIR, PAIR_TOP, MINT, COIN_TABLE, COUNTER_TOP, BK_BOX, BK_COINS, BK_PAPER} from './layout';
export const PROPS: Props = {
  stacks: [[-12, 0.75, -10.3], [1.9, 0.8, 1.2]],
  laptop: [[-11.5, DESK_TOP + 0.2, -10.55], [0.3, 0.2, 0.1]],
  card1: [[-11.8, 1.42, -10.2], [0.3, 0.2, 0.05]],
  box: [[BOXD[0], BOXD_TOP + 0.18, BOXD[2]], [0.4, 0.3, 0.2]],
  card7: [[-11.55, 1.15, -10.3], [0.7, 0.4, 0.1]],
  pair: [[PAIR[0], PAIR_TOP + 0.3, PAIR[2]], [0.75, 0.35, 0.2]],
  mint: [[MINT[0], 1.9, MINT[2]], [0.95, 0.45, 0.05]],
  cointable: [[COIN_TABLE[0], 0.85, COIN_TABLE[2]], [0.55, 0.3, 0.25]],
  bankbox: [[10.5, COUNTER_TOP + 0.3, -18.85], [1.7, 0.35, 0.3]],
  paper: [[BK_PAPER[0], COUNTER_TOP + 0.3, BK_PAPER[2]], [0.45, 0.3, 0.1]],
  flag15: [[11.3, 1.4, -17.55], [0.4, 0.2, 0.05]],
  flag16: [[-12.0, 1.9, -23.9], [0.5, 0.25, 0.05]],
  coin19: [[-13.55, 1.25, -20.5], [0.35, 0.35, 0.1]],
};
export const TAKES: Take[] = [
  {name: 's01', why: 'hero holds up the card; pull back to the box stacks, then in on the card', keys: [
    K(R.s01, 'youngman', 'MCU', 4, 4, 52, {push: 1.04, sx: -0.2}),
    K(T('s01', 'gold'), ['youngman', 'prop:stacks'], 'FS', -4, 8, 60, {move: 'pullpush', bump: 0, dur: 1.2, push: 1.04}),
    K(T('s01', 'credit'), ['youngman', 'prop:card1'], 'MCU', 6, 6, 50, {move: 'arc', dur: 0.5, push: 1.05})]},
  {name: 's02', why: 'the sealed box; push in on "opened"', keys: [
    K(R.s02, ['youngman', 'prop:box'], 'MS', -6, 8, 56, {push: 1.02}),
    K(T('s02', 'opened'), ['youngman', 'prop:box'], 'MCU', 5, 7, 48, {move: 'arc', dur: 0.55, push: 1.05})]},
  {name: 's03', why: 'cut: the Mint official by his banner', keys: [
    K(R.s03, ['banker', 'prop:mint'], 'MS', 8, 6, 44, {push: 1.04}),
    K(T('s03', 'problem'), 'banker', 'MCU', -4, 6, 38, {move: 'arc', dur: 0.6, push: 1.05})]},
  {name: 's04', why: 'unsold coin stacks; shoppers walk past', keys: [
    K(R.s04, ['banker', 'prop:cointable'], 'MS', -6, 7, 44, {push: 1.03}),
    K(T('s04', 'coins'), ['banker', 'prop:cointable'], 'MCU', 3, 6, 38, {move: 'arc', dur: 0.7, push: 1.05})]},
  {name: 's05', why: 'cut: hero opens the order page; push in on "order"', keys: [
    K(R.s05, ['youngman', 'prop:laptop'], 'MS', 5, 8, 54, {push: 1.03}),
    K(T('s05', 'order'), 'prop:laptop', 'CU', 8, 6, 44, {move: 'arc', dur: 0.6, push: 1.06})]},
  {name: 's06', why: 'face value, then FREE shipping', keys: [
    K(R.s06, 'prop:laptop', 'CU', -6, 5, 44, {push: 1.04}),
    K(T('s06', 'shipping'), ['youngman', 'prop:laptop'], 'MS', 4, 8, 54, {move: 'arc', dur: 0.7, push: 1.03})]},
  {name: 's07', why: 'the $250 box, then the card slides in on "Credit"', keys: [
    K(R.s07, ['youngman', 'prop:box'], 'MS', 6, 8, 54, {push: 1.03}),
    K(T('s07', 'cost'), 'prop:box', 'MCU', -5, 6, 46, {move: 'arc', dur: 0.6, push: 1.06}),
    K(T('s07', 'Credit'), ['prop:box', 'prop:card7'], 'MCU', 4, 6, 50, {move: 'arc', dur: 0.6, push: 1.03})]},
  {name: 's08', why: 'cut: two travel hackers who cannot believe it', keys: [
    K(R.s08, ['youngman', 'shopper2'], 'MCU', 4, 6, 54, {push: 1.05}),
    K(T('s08', 'believe'), ['youngman', 'shopper2'], 'MS', -6, 8, 58, {move: 'arc', dur: 0.5, push: 1.03})]},
  {name: 's09', why: 'card and coin on the stand; push in on "miles", again on "worth"', keys: [
    K(R.s09, ['youngman', 'prop:pair'], 'MS', 5, 9, 56, {push: 1.03}),
    K(T('s09', 'miles'), 'prop:pair', 'MCU', -4, 6, 48, {move: 'arc', dur: 0.7, push: 1.04}),
    K(T('s09', 'worth'), 'prop:pair', 'MCU', 5, 6, 48, {move: 'arc', dur: 0.6, push: 1.05})]},
  {name: 's10', why: 'cut: the box stacks grow: one, ten, every box', keys: [
    K(R.s10, ['youngman', 'prop:stacks'], 'FS', 8, 10, 62, {push: 1.03}),
    K(T('s10', 'every'), ['youngman', 'prop:stacks'], 'FS', -6, 12, 66, {move: 'pullpush', bump: 0, dur: 1.2, push: 1.05})]},
  {name: 's11', why: 'cut: friends laugh', keys: [
    K(R.s11, ['woman', 'shopper2', 'youngman'], 'MS', 4, 6, 48, {push: 1.04}),
    K(T('s11', 'money'), ['woman', 'shopper2', 'youngman'], 'MCU', -4, 6, 44, {move: 'arc', dur: 0.5, push: 1.05})]},
  {name: 's12', why: 'cut: the van arrives with the boxes', keys: [
    K(R.s12, ['car:0', 'youngman'], 'FS', 70, 8, 46, {push: 1.04})]},
  {name: 's13', why: 'the camera tracks him hauling the boxes', keys: [
    K(R.s13, 'youngman', 'MS', -26, 8, 44, {push: 1.03, arc: -8})]},
  {name: 's14', why: 'cut: at the bank he pours out the coins on "deposited"', keys: [
    K(R.s14, ['youngman', 'teller'], 'MS', 3, 8, 56, {push: 1.03}),
    K(T('s14', 'deposited'), ['prop:bankbox', 'teller'], 'MS', -4, 8, 52, {move: 'arc', dur: 0.7, push: 1.05})]},
  {name: 's15', why: 'PAID stamp on "card"; INTEREST $0 on "Zero"', keys: [
    K(R.s15, ['youngman', 'teller', 'prop:paper'], 'MS', -4, 8, 56, {push: 1.02}),
    K(T('s15', 'card'), ['prop:paper', 'teller', 'youngman'], 'MS', 4, 7, 54, {move: 'arc', lead: 0.2, dur: 0.5, push: 1.06}),
    K(T('s15', 'Zero'), ['youngman', 'prop:flag15'], 'MS', -2, 8, 54, {move: 'arc', dur: 0.7, push: 1.03})]},
  {name: 's16', why: 'cut: first class, miles counter climbing, champagne on "free"', keys: [
    K(R.s16, ['youngman', 'woman', 'prop:flag16'], 'MS', 0, 6, 58, {push: 1.03}),
    K(T('s16', 'flying'), ['youngman', 'woman', 'youngwoman'], 'MS', 3, 6, 58, {move: 'arc', dur: 0.8, push: 1.03}),
    K(T('s16', 'free'), ['youngman', 'woman'], 'MCU', -2, 6, 52, {move: 'arc', dur: 0.5, push: 1.05})]},
  {name: 's17', why: 'cut: a dollar sold for a dollar, the card pays miles', keys: [
    K(R.s17, ['banker', 'prop:pair'], 'MS', 5, 9, 56, {push: 1.03}),
    K(T('s17', 'credit'), ['banker', 'youngman', 'prop:pair'], 'MS', -4, 10, 60, {move: 'arc', dur: 0.8, push: 1.03})]},
  {name: 's18', why: 'cut: the credit card ban drops onto the banner on "banned"', keys: [
    K(R.s18, ['banker', 'youngman', 'prop:mint'], 'MS', -6, 8, 48, {push: 1.03}),
    K(T('s18', 'banned'), 'prop:mint', 'MCU', 3, 6, 40, {move: 'arc', dur: 0.6, push: 1.06})]},
  {name: 's19', why: 'cut: the official offers a coin; pan to the first-class passengers on "first"', keys: [
    K(R.s19, ['banker', 'prop:coin19'], 'MCU', 8, 6, 40, {push: 1.04}),
    K(T('s19', 'first'), ['youngman', 'woman', 'youngwoman'], 'MS', 3, 6, 58, {move: 'arc', dur: 0.9, push: 1.03})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
