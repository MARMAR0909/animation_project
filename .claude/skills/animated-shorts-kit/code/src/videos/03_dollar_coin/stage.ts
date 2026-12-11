// STORY staging for Short #2: who / what is where per frame. Every value is a pure function of the frame number `f`
// (Remotion's useCurrentFrame), never of a wall clock; every cue comes from the voice: T(shot, word).
import {TOTAL, shotAt, T, cl, ease, pop, SHOT_REAL, type V3} from '../../engine/core/clock';
import {autoGaze, carOn} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {BANKER, TELLER, HACKER_FIT, TELLER_FIT, MINT_FIT} from './cast';
import {STACK_FULL, BOXD, PAIR, PAIR_TOP, MINT, MH_Z, VAN_STOP, SEAT_L, SEAT_R} from './layout';
const SEAT_TURN = -0.7;   // seated people turned 3/4 toward the front of the cabin (same side as the seats)
export {TOTAL, shotAt};

/** story props of the current frame (drawn by set.tsx) */
export type Story = {
  home?: boolean;                              // the hacker's den set
  desk?: boolean;                              // den desk with the laptop
  laptop?: number;                             // screen page 0..2
  stacks?: number;                             // sealed boxes shown in the den, 0..STACK_FULL
  box?: {open: number; pop: number; tag: number; text: string};   // single box on its stand (s02, s07): tag = "SEALED" / "$250" flag pop
  card?: {p: V3; s: number; glint: number; tilt: number};
  mintHall?: boolean;                          // the U.S. Mint hall set (s03, s04, s13, s18)
  mint?: {banned: number};                   // the U.S. MINT banner (+ the NO CREDIT CARDS board)
  coinTable?: {pop: number};                   // s04 unsold coin stacks + UNSOLD flag
  cargo?: number;                              // car index that carries Mint boxes (s12)
  truck?: {p: V3; spin: number; boxes: number};
  bank?: boolean;                              // bank lobby set
  bankBox?: {open: number; coins: number};     // the opened Mint box on the counter + loose coins poured out (0..BANK_COINS)
  statement?: {paid: number};
  flag?: {p: V3; text: string; pop: number; w?: number; bg?: string; fg?: string}[];
  cabin?: boolean;                             // first-class cabin set
  trays?: {fill: number}[];                    // champagne flutes on the tray tables
  pair?: {coin: number; card: number};         // s09 / s17: coin and card on the stand
  bigCoin?: {p: V3; s: number; spin: number};
};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};

export const BANK_COINS = 140;
const cue = (shot: string, word: string, n = 1) => T(shot, word, n) - SHOT_REAL[shot];
const fr = (shot: string, word: string, n = 1) => Math.round(cue(shot, word, n) * 30);
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** pop-in 0..1.1 that starts at time `at` (seconds, absolute) and lasts 0.3 s; 0 before */
const popAt = (t: number, at: number) => (t < at ? 0 : pop((t - at) / 0.3));

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, t = f / 30, P: PersonP[] = [], K: CarP[] = [], Mt: MeterP[] = [], story: Story = {};
  // two cars parked at the curb behind the sidewalk shots
  const parked = () => K.push({p: [6.75, 0, 9.45], ry: Math.PI, col: '#2f4f6a'}, {p: [-6.75, 0, 9.45], ry: Math.PI, col: '#a8443a'});
  switch (s.name) {
    case 's01': { // home: stacks of sealed boxes; he holds up the card
      const charged = fr('s01', 'charged'), card = T('s01', 'card'), credit = T('s01', 'credit');
      story.home = story.desk = true; story.laptop = 2; story.stacks = STACK_FULL;
      story.card = {p: [-11.8, 1.42 + 0.03 * Math.sin(t * 3), -10.2], s: 0.9 * popAt(t, credit - 0.2), glint: cl((t - card) / 0.7), tilt: 0.07 * Math.sin(t * 2.4)};
      P.push({who: 'youngman', ...HACKER_FIT, p: [-12.45, 0, -10.45], ...seq(lf, [[0, 'idle', 'happy'], [charged, 'present', 'proud']]), gaze: 'cam'});
      break; }
    case 's02': { // never even opened: one sealed box, hands off
      const opened = T('s02', 'opened');
      story.home = true; story.stacks = STACK_FULL;
      story.box = {open: 0, pop: 1, tag: popAt(t, opened - 0.1), text: 'SEALED'};
      P.push({who: 'youngman', ...HACKER_FIT, p: [-12.5, 0, -10.6], ...seq(lf, [[0, 'idle', 'happy'], [fr('s02', 'never'), 'shrug', 'smirk'], [fr('s02', 'opened'), 'wave', 'smirk']]), gaze: t < opened + 0.4 ? [BOXD[0], 0.9, BOXD[2]] : 'cam'});
      break; }
    case 's03': { // the Mint had a problem
      const prob = fr('s03', 'problem');
      story.mintHall = true; story.mint = {banned: 0};
      P.push({who: BANKER, ...MINT_FIT, p: [-1.4, 0, 6.35 + MH_Z], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s03', 'Mint') - 4, 'chin', 'worried']]), gaze: 'cam'});
      break; }
    case 's04': { // nobody wanted the coins: unsold stacks, shoppers walk straight past
      const nobody = T('s04', 'Nobody'), u = lf / 30;
      story.mintHall = true; story.mint = {banned: 0}; story.coinTable = {pop: popAt(t, nobody - 0.1)};
      P.push({who: BANKER, ...MINT_FIT, p: [-1.4, 0, 6.35 + MH_Z], ...seq(lf, [[0, 'idle', 'worried'], [fr('s04', 'wanted'), 'shrug', 'worried'], [fr('s04', 'coins'), 'slump', 'tired']]), gaze: [-1.7, 0.8, 6.55 + MH_Z]});
      P.push({who: 'woman', p: [2.4 - u * 0.75, 0, 5.1 + MH_Z], act: 'walk', expr: 'neutral', view: 'side', dir: -1, gaze: [-3, 1.3, 5.1 + MH_Z]});
      P.push({who: 'shopper2', p: [3.6 - u * 0.75, 0, 5.15 + MH_Z], act: 'walk', expr: 'neutral', view: 'side', dir: -1, gaze: [-3, 1.3, 5.1 + MH_Z]});
      break; }
    case 's05': { // he opens the Mint store on his laptop
      story.home = story.desk = true; story.laptop = 0;
      P.push({who: 'youngman', ...HACKER_FIT, p: [-12.45, 0, -10.6], ...seq(lf, [[0, 'idle', 'surprised'], [fr('s05', 'offer'), 'think', 'neutral'], [fr('s05', 'order'), 'point', 'happy']]), gaze: [-11.5, 0.95, -10.55]});
      break; }
    case 's06': { // face value, then FREE shipping
      story.home = story.desk = true; story.laptop = t < T('s06', 'shipping') - 0.1 ? 1 : 2;
      P.push({who: 'youngman', ...HACKER_FIT, p: [-12.45, 0, -10.6], ...seq(lf, [[0, 'idle', 'surprised'], [fr('s06', 'shipping'), 'eureka', 'grin']]), gaze: [-11.5, 0.95, -10.55]});
      break; }
    case 's07': { // $250 a box, credit cards accepted: the card slides in beside the box
      const cost = T('s07', 'cost'), credit = T('s07', 'Credit'), u = ease((t - credit + 0.1) / 0.5);
      story.home = true; story.box = {open: 0, pop: 1, tag: popAt(t, cost - 0.05), text: '$250'};
      if (u > 0) story.card = {p: [mix(-12.3, -11.05, u), mix(1.5, 1.12, u), -10.3], s: 0.8, glint: cl((t - T('s07', 'accepted')) / 0.7), tilt: mix(-0.35, 0.08, u)};
      P.push({who: 'youngman', ...HACKER_FIT, p: [-12.5, 0, -10.6], ...seq(lf, [[0, 'idle', 'happy'], [fr('s07', 'Credit') - 4, 'present', 'grin']]), gaze: t < credit - 0.2 ? [BOXD[0], 0.9, BOXD[2]] : 'cam'});
      break; }
    case 's08': { // the hackers can't believe it
      const bel = fr('s08', 'believe');
      story.home = story.desk = true; story.laptop = 2;
      P.push({who: 'youngman', ...HACKER_FIT, p: [-12.6, 0, -10.65], ...seq(lf, [[0, 'idle', 'happy'], [fr('s08', 'hackers'), 'cheer', 'grin']]), gaze: [-11.8, 1.2, -10.1]});
      P.push({who: 'shopper2', p: [-10.4, 0, -10.2], ...seq(lf, [[0, 'idle', 'shock'], [bel, 'shrug', 'surprised']]), gaze: [-12.6, 1.3, -10.3]});
      break; }
    case 's09': { // cards earn miles; a dollar coin is still worth a dollar
      const miles = T('s09', 'miles'), coin = T('s09', 'coin'), worth = T('s09', 'worth');
      story.home = true; story.pair = {card: popAt(t, SHOT_REAL.s09 + 0.1), coin: popAt(t, coin - 0.15)};
      story.flag = [{p: [PAIR[0] - 0.42, PAIR_TOP + 0.55, PAIR[2] + 0.15], text: '+ MILES', pop: popAt(t, miles - 0.1), bg: '#1f3a66', fg: '#f6e7b4', w: 0.3},
        {p: [PAIR[0] + 0.45, PAIR_TOP + 0.62, PAIR[2] + 0.15], text: '$1 = $1', pop: popAt(t, worth - 0.1), w: 0.3}];
      P.push({who: 'youngman', ...HACKER_FIT, p: [-12.55, 0, -10.7], ...seq(lf, [[0, 'idle', 'happy'], [fr('s09', 'earn'), 'present', 'grin'], [fr('s09', 'coin'), 'point', 'smirk']]), gaze: 'cam'});
      break; }
    case 's10': { // one box, then ten, then every box he could
      const one = T('s10', 'one'), ten = T('s10', '10'), every = T('s10', 'every'), could = T('s10', 'could');
      const n = t < one ? 0 : t < ten ? Math.max(1, Math.round(ease((t - one) / 0.2))) : t < every ? Math.round(mix(1, 10, ease((t - ten) / 0.2)))
        : Math.round(mix(10, STACK_FULL, ease((t - every) / (could - every + 0.15))));
      story.home = story.desk = true; story.laptop = 2; story.stacks = n;
      P.push({who: 'youngman', ...HACKER_FIT, p: [-12.1, 0, -10.4], ...seq(lf, [[0, 'idle', 'happy'], [fr('s10', 'ordered'), 'point', 'grin'], [fr('s10', 'every'), 'cheer', 'grin']]), gaze: 'cam'});
      break; }
    case 's11': { // friends laugh
      const money = fr('s11', 'buying');
      parked();
      P.push({who: 'woman', p: [-0.95, 0, 6.3], ...seq(lf, [[0, 'bounce', 'grin'], [money, 'talk', 'smirk']]), talk: lf >= money, gaze: [0.5, 1, 6.5]});
      P.push({who: 'shopper2', p: [-0.3, 0, 6.05], ...seq(lf, [[0, 'bounce', 'grin'], [money + 6, 'shrug', 'grin']]), gaze: [0.5, 1, 6.5]});
      P.push({who: 'youngman', ...HACKER_FIT, p: [0.55, 0, 6.45], ...seq(lf, [[0, 'idle', 'worried'], [fr('s11', 'money'), 'think', 'worried']]), gaze: [-0.5, 1, 6.2]});
      break; }
    case 's12': { // the van arrives with the boxes
      const van = carOn([[0, -6.0, 11.2], [Math.round(s.len * 0.62), VAN_STOP, 11.2], [s.len, VAN_STOP, 11.2]], lf, '#3f6a4a', 0);
      K.push(van); story.cargo = 0;
      P.push({who: 'youngman', ...HACKER_FIT, p: [2.2, 0, 8.6], ...seq(lf, [[0, 'idle', 'happy'], [fr('s12', 'arrived'), 'cheer', 'grin']]), gaze: 'cam'});
      break; }
    case 's13': { // hauls the sealed boxes along the sidewalk
      const x = mix(-1.3, 0.6, lf / s.len);
      story.mintHall = true; story.truck = {p: [x + 0.62, 0, 6.55 + MH_Z], spin: -(x + 1.3) / 0.14, boxes: 6};
      P.push({who: 'youngman', ...HACKER_FIT, p: [x, 0, 6.55 + MH_Z], act: 'push', expr: 'happy', view: 'side', dir: 1, gaze: [x + 1.5, 1, 6.55 + MH_Z]});
      break; }
    case 's14': { // at the bank: he arrives, pours out the coins
      const dep = T('s14', 'deposited'), coin = T('s14', 'coin'), u = ease(lf / 30 / 0.95), arrived = u >= 0.97;
      story.bank = true;
      story.bankBox = {open: ease((t - dep + 0.2) / 0.35), coins: Math.round(BANK_COINS * cl((t - dep) / (coin - dep + 0.2)))};
      const hx = mix(7.9, 9.9, u), hz = mix(-16.5, -17.55, u);
      story.truck = {p: [hx - 0.62, 0, hz - 0.25], spin: (hx - 7.9) / 0.14, boxes: 0};
      const hero = arrived ? seq(lf, [[Math.round(0.95 * 30), 'idle', 'happy'], [fr('s14', 'deposited'), 'present', 'grin']]) : {act: 'walk' as const, expr: 'happy' as const};
      P.push({who: 'youngman', ...HACKER_FIT, p: [hx, 0, hz], ...hero, ...(arrived ? {} : {view: 'side' as const, dir: 1 as const}), gaze: arrived ? [10.6, 1.25, -19.8] : [hx + 2, 1, hz]});
      P.push({who: TELLER, ...TELLER_FIT, p: [10.7, 0, -19.95], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s14', 'deposited'), 'present', 'surprised']]), gaze: [hx, 1.2, hz]});
      break; }
    case 's15': { // pays off the card: PAID stamp, interest zero
      const paid = T('s15', 'paid'), card = T('s15', 'card'), zero = T('s15', 'Zero');
      story.bank = true; story.bankBox = {open: 1, coins: BANK_COINS}; story.statement = {paid: t < card - 0.12 ? -1 : cl((t - card + 0.12) / 0.5)};
      story.card = {p: [9.65, 1.55, -17.5], s: 0.85 * popAt(t, paid - 0.1), glint: cl((t - paid) / 0.8), tilt: 0.08 * Math.sin(t * 2.6)};
      story.flag = [{p: [11.3, 1.35, -17.55], text: 'INTEREST $0', pop: popAt(t, zero - 0.1), w: 0.3, bg: '#2f8a53', fg: '#ffffff'}];
      P.push({who: 'youngman', ...HACKER_FIT, p: [9.9, 0, -17.55], ...seq(lf, [[0, 'idle', 'happy'], [fr('s15', 'paid'), 'present', 'grin'], [fr('s15', 'Zero'), 'cheer', 'grin']]), gaze: t < card ? [10.5, 1.3, -19.4] : 'cam'});
      P.push({who: TELLER, ...TELLER_FIT, p: [10.7, 0, -19.95], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s15', 'paid') - 2, 'present', 'happy'], [fr('s15', 'card'), 'point', 'happy']]), gaze: [9.6, 1.4, -17.5]});
      break; }
    case 's16': { // miles pile up, then first class for free
      const flying = T('s16', 'flying'), steps = ['5K', '25K', '100K', '500K', '1.2M'], at = [0.0, 0.18, 0.36, 0.52, 0.7];
      const k = at.reduce((n, a, i) => (t - SHOT_REAL.s16 >= a ? i : n), 0);
      story.cabin = true; story.trays = [{fill: 0.75}, {fill: 0.75}];
      story.flag = [{p: [-12.0, 1.78, -23.9], text: steps[k] + ' MILES', pop: popAt(t, SHOT_REAL.s16 + 0.05), w: 0.34, bg: '#1f3a66', fg: '#f6e7b4'}];
      P.push({who: 'youngman', ...HACKER_FIT, p: [SEAT_L[0], 0.16, SEAT_L[2] + 0.1], sit: true, turn: SEAT_TURN, ...seq(lf, [[0, 'idle', 'surprised'], [fr('s16', 'Soon'), 'proud', 'grin'], [fr('s16', 'free'), 'cheer', 'grin']]), gaze: t < flying ? [-12.0, 1.9, -23.9] : 'cam'});
      P.push({who: 'woman', p: [SEAT_R[0], 0.16, SEAT_R[2] + 0.1], sit: true, turn: SEAT_TURN, ...seq(lf, [[0, 'idle', 'happy'], [fr('s16', 'free'), 'cheer', 'grin']]), gaze: [SEAT_L[0], 1.2, SEAT_L[2]]});
      P.push({who: 'youngwoman', p: [-12.0, 0, -23.0], ...seq(lf, [[0, 'idle', 'happy'], [fr('s16', 'flying'), 'present', 'happy']]), gaze: [SEAT_L[0], 1.2, SEAT_L[2]]});
      break; }
    case 's17': { // the Mint sold a dollar for a dollar; the card paid miles for it
      const sold = T('s17', 'sold'), exactly = T('s17', 'exactly'), credit = T('s17', 'credit'), miles = T('s17', 'miles');
      story.home = true;
      story.pair = {coin: popAt(t, sold - 0.1), card: popAt(t, credit - 0.1)};
      story.flag = [{p: [PAIR[0] - 0.42, PAIR_TOP + 0.62, PAIR[2] + 0.15], text: '$1', pop: popAt(t, exactly), w: 0.26},
        {p: [PAIR[0] + 0.45, PAIR_TOP + 0.55, PAIR[2] + 0.15], text: '+ MILES', pop: popAt(t, miles - 0.1), w: 0.3, bg: '#1f3a66', fg: '#f6e7b4'}];
      P.push({who: BANKER, ...MINT_FIT, p: [-12.7, 0, -10.7], ...seq(lf, [[0, 'idle', 'smug'], [fr('s17', 'sold') - 4, 'present', 'smug']]), gaze: [PAIR[0] - 0.4, 1, PAIR[2]]});
      P.push({who: 'youngman', ...HACKER_FIT, p: [-10.55, 0, -10.8], ...seq(lf, [[0, 'idle', 'happy'], [fr('s17', 'credit') - 4, 'present', 'grin'], [fr('s17', 'miles'), 'cheer', 'grin']]), gaze: [PAIR[0] + 0.4, 1, PAIR[2]]});
      break; }
    case 's18': { // 2011: the Mint bans credit card orders
      const banned = T('s18', 'banned');
      story.mintHall = true; story.mint = {banned: t < banned - 0.1 ? 0 : ease((t - banned + 0.1) / 0.4) * 0.999 + 0.001};
      P.push({who: BANKER, ...MINT_FIT, p: [-1.4, 0, 6.35 + MH_Z], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s18', 'banned') - 6, 'point', 'smug'], [fr('s18', 'orders'), 'proud', 'smug']]), gaze: t < banned + 0.5 ? [MINT[0], 1.8, MINT[2]] : 'cam'});
      P.push({who: 'youngman', ...HACKER_FIT, p: [1.35, 0, 6.55 + MH_Z], ...seq(lf, [[0, 'idle', 'happy'], [fr('s18', 'banned') - 2, 'slump', 'shock']]), gaze: [MINT[0], 1.8, MINT[2]]});
      break; }
    case 's19': { // wanted gold coins in your pocket; got first-class passengers
      const first = T('s19', 'first');
      story.cabin = true; story.trays = [{fill: 0.6}, {fill: 0.6}];
      story.bigCoin = {p: [-13.55, 1.25, -20.5], s: 1.3 * (t < SHOT_REAL.s19 + 0.1 ? 0.01 : pop((t - SHOT_REAL.s19 - 0.1) / 0.3)), spin: 0.6 * Math.sin((t - SHOT_REAL.s19) * 2)};
      P.push({who: BANKER, ...MINT_FIT, p: [-14.3, 0, -20.9], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s19', 'wanted'), 'present', 'smug'], [fr('s19', 'pocket'), 'shrug', 'worried'], [fr('s19', 'It', 2), 'slump', 'tired']]), gaze: 'cam'});
      P.push({who: 'youngman', ...HACKER_FIT, p: [SEAT_L[0], 0.16, SEAT_L[2] + 0.1], sit: true, turn: SEAT_TURN, ...seq(lf, [[0, 'idle', 'smug'], [fr('s19', 'first'), 'proud', 'grin'], [fr('s19', 'passengers'), 'cheer', 'grin']]), gaze: t < first ? [-14.3, 1.3, -20.9] : 'cam'});
      P.push({who: 'woman', p: [SEAT_R[0], 0.16, SEAT_R[2] + 0.1], sit: true, turn: SEAT_TURN, ...seq(lf, [[0, 'idle', 'smug'], [fr('s19', 'passengers'), 'cheer', 'grin']]), gaze: [SEAT_L[0], 1.2, SEAT_L[2]]});
      P.push({who: 'youngwoman', p: [-12.0, 0, -23.0], act: 'idle', expr: 'happy', gaze: [SEAT_L[0], 1.2, SEAT_L[2]]});
      break; }
  }
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: K, meters: Mt, things: {}, clock: 9 + f / 30 / 120, nStoryCars: K.length, story};
}
