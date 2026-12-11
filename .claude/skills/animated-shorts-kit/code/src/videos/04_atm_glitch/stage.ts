// STORY staging for Short #3 (ATM glitch): who / what is where per frame. Every value is a pure function of the frame number `f`
// (Remotion's useCurrentFrame), never of a wall clock; every cue comes from the voice: T(shot, word).
// Local set coordinates: layout.ts (x centred on the set, back wall z = 0, subjects z 1.5..6, camera side +z).
import {TOTAL, shotAt, T, cl, ease, pop, SHOT_REAL, type V3} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {DAN_NIGHT, DAN_NIGHT_Z, DAN_PUB, DAN_RICH, DAN_COP, MANAGER_FIT, OFFICER1_FIT, OFFICER2_FIT} from './cast';
import {A, B as PB, C as PC, D as PD, TRAY_P, TRAY_TOP, TABLE_C, SOFA_C, SOFA_SEAT, SOFA_TURN, SIDEBOARD_C, SIDEBOARD_TOP, TABLE_D, TABLE_D_TOP, BAR_TOP, PATROL_Z} from './layout';
export {TOTAL, shotAt};

export type SetId = 'A' | 'B' | 'C' | 'D';
/** story props of the current frame (drawn by set.tsx) */
export type Story = {
  set: SetId;
  atm?: {screen: 0 | 1 | 2 | 3 | 4; glow: number; cash: number; receipt: number};
  stack?: number;                               // cash bundles on the booth shelf, 0..24
  offline?: number;                             // "OFFLINE 1-3 AM" wall plaque pop
  months?: number;                              // "4 MONTHS" wall plaque pop
  patrol?: {x: number; flash: number};          // patrol car on the road (x local to the set)
  pint?: boolean; clock?: boolean;              // pub
  watch?: number; champ?: boolean; flutes?: number; jet?: boolean; tuition?: number; siren?: 0 | 1 | 2;   // penthouse
  cuffs?: number; file?: boolean; stmt?: boolean;   // interview room
};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};

const cue = (shot: string, word: string, n = 1) => T(shot, word, n) - SHOT_REAL[shot];
const fr = (shot: string, word: string, n = 1) => Math.round(cue(shot, word, n) * 30);
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const popAt = (t: number, at: number) => (t < at ? 0 : pop((t - at) / 0.3));

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, t = f / 30, P: PersonP[] = [], Mt: MeterP[] = [];
  const ax = A.cx, bx = PB.cx, cx = PC.cx, dx = PD.cx;
  let story: Story = {set: 'A'};
  const atmFace: V3 = [ax, 1.5, 0.64];
  switch (s.name) {
    case 's01': { // He pulled $1.6 million out of a cash machine: balance on screen, cash fans out of the slot
      const cash = T('s01', 'cash');
      story = {set: 'A', atm: {screen: 3, glow: 1, cash: ease((t - cash + 0.05) / 0.5), receipt: 0}, stack: 24};
      P.push({who: 'youngman', ...DAN_NIGHT, p: [ax - 0.66, 0, 1.45], ...seq(lf, [[0, 'idle', 'surprised'], [fr('s01', 'pulled') - 2, 'present', 'grin']]), gaze: t < cash ? atmFace : 'cam'});
      break; }
    case 's02': { // and the bank never even noticed: patrol car drives past, nobody stops
      const u = lf / s.len;
      story = {set: 'A', atm: {screen: 3, glow: 1, cash: 1, receipt: 0}, stack: 24, patrol: {x: mix(-9.5, 9.5, ease(u * 0.98 + 0.01)), flash: Math.floor(t * 6) % 2}};
      P.push({who: 'youngman', ...DAN_NIGHT, p: [ax - 0.66, 0, 1.45], ...seq(lf, [[0, 'idle', 'happy'], [fr('s02', 'never'), 'proud', 'smirk']]), gaze: [ax, 1.5, 0.64]});
      break; }
    case 's03': { // Dan Saunders, 29-year-old bartender: pours a pint, regulars chat
      story = {set: 'B', pint: true, clock: true};
      P.push({who: 'youngman', ...DAN_PUB, p: [bx + 0.2, 0, 2.35], ...seq(lf, [[0, 'idle', 'happy'], [fr('s03', 'Dan'), 'present', 'happy'], [fr('s03', 'bartender'), 'proud', 'grin']]), gaze: [bx + 0.35, BAR_TOP + 0.1, 3.2]});
      P.push({who: 'woman', p: [bx - 3.7, 0, 5.2], ...seq(lf, [[0, 'talk', 'happy']]), talk: true, gaze: [bx + 3.0, 1.3, 4.1]});
      break; }
    case 's04': { // around 2 AM: the clock, Dan stares at his phone
      story = {set: 'B', pint: true, clock: true};
      P.push({who: 'youngman', ...DAN_PUB, p: [bx + 1.1, 0, 2.35], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s04', 'around'), 'think', 'surprised'], [fr('s04', 'found'), 'eureka', 'surprised']]), gaze: 'cam'});
      P.push({who: 'woman', p: [bx - 3.1, 0, 4.15], act: 'idle', expr: 'tired', gaze: [bx + 1.1, 1.3, 2.2]});
      break; }
    case 's05': { // between 1 and 3 AM the ATMs went offline: booth at night, screen glow on his face
      const off = T('s05', 'offline');
      story = {set: 'A', atm: {screen: t < off - 0.1 ? 0 : 1, glow: 1, cash: 0, receipt: 0}, offline: popAt(t, off - 0.05)};
      P.push({who: 'youngman', ...DAN_NIGHT, p: [ax - 0.66, 0, 1.45], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s05', 'ATMs'), 'point', 'worried']]), gaze: atmFace});
      break; }
    case 's06': { // he tried a transfer: credit account to savings
      const tr = T('s06', 'transfer');
      story = {set: 'A', atm: {screen: t < tr - 0.05 ? 0 : 4, glow: 1, cash: 0, receipt: 0}, offline: 1};
      P.push({who: 'youngman', ...DAN_NIGHT, p: [ax - 0.66, 0, 1.45], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s06', 'tried'), 'point', 'neutral']]), gaze: [ax, 1.1, 0.64]});
      break; }
    case 's07': { // the screen said "Transaction cancelled."
      const sc = T('s07', 'transaction');
      story = {set: 'A', atm: {screen: t < sc - 0.1 ? 4 : 2, glow: 1, cash: 0, receipt: 0}, offline: 1};
      P.push({who: 'youngman', ...DAN_NIGHT, p: [ax - 0.66, 0, 1.45], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s07', 'said'), 'shrug', 'worried']]), gaze: atmFace});
      break; }
    case 's08': { // but the balance still showed, and the cash came out
      const bal = T('s08', 'balance'), still = T('s08', 'still'), cash = T('s08', 'cash');
      story = {set: 'A', atm: {screen: t < bal - 0.05 ? 2 : 3, glow: 1, cash: ease((t - cash + 0.05) / 0.6), receipt: ease((t - still + 0.1) / 0.8)}, offline: 1, stack: 6};
      P.push({who: 'youngman', ...DAN_NIGHT_Z, p: [ax - 0.66, 0, 1.45], ...seq(lf, [[0, 'idle', 'worried'], [fr('s08', 'balance'), 'present', 'surprised'], [fr('s08', 'cash'), 'cheer', 'grin']]), gaze: t < cash + 0.5 ? atmFace : 'cam'});
      break; }
    case 's09': { // He tried again. Then again. Then again. (cash stack grows each visit; his look stays locked)
      const a1 = T('s09', 'again', 1), a2 = T('s09', 'again', 2), a3 = T('s09', 'again', 3);
      const n = t < a1 - 0.2 ? 6 : t < a2 - 0.2 ? 10 : t < a3 - 0.2 ? 16 : 24;
      const k = t < a2 - 0.25 ? 0 : t < a3 - 0.25 ? 1 : 2;
      const fit = DAN_NIGHT_Z;                      // same outfit + glasses + no hat on all three tries (nothing swaps inside the shot)
      story = {set: 'A', atm: {screen: ([3, 4, 3] as const)[k], glow: 1, cash: 0.35 + 0.65 * Math.abs(Math.sin(t * 3.2)), receipt: 0}, offline: 1, stack: n};
      P.push({who: 'youngman', ...fit, p: [ax - 0.66 + 0.06 * k, 0, 1.45], ...seq(lf, [[0, 'idle', 'happy'], [fr('s09', 'tried'), 'present', 'grin'], [fr('s09', 'again', 2) - 2, 'cheer', 'grin'], [fr('s09', 'again', 3) - 2, 'proud', 'smirk']]), gaze: atmFace});
      break; }
    case 's10': { // over four months he pulled out $1.6 million: the pile on the shelf, "4 MONTHS"
      const four = T('s10', 'four');
      story = {set: 'A', atm: {screen: 3, glow: 1, cash: 1, receipt: 0}, offline: 1, stack: 24, months: popAt(t, four - 0.05)};
      P.push({who: 'youngman', ...DAN_NIGHT, p: [ax + 0.4, 0, 1.55], ...seq(lf, [[0, 'idle', 'happy'], [fr('s10', 'four'), 'present', 'proud'], [fr('s10', 'pulled'), 'cheer', 'grin']]), gaze: 'cam'});
      break; }
    case 's11': { // Private jets: Dan on the sofa, toy jet on the sideboard, skyline behind
      story = {set: 'C', jet: true, champ: true, flutes: 0.7, watch: 0};
      P.push({who: 'youngman', ...DAN_RICH, p: SOFA_SEAT, turn: SOFA_TURN, sit: true, ...seq(lf, [[0, 'idle', 'smug'], [fr('s11', 'jets') - 4, 'proud', 'grin']]), gaze: [SIDEBOARD_C[0], 1.2, SIDEBOARD_C[2]]});
      break; }
    case 's12': { // Luxury suites: pan to the champagne table, the gold watch glints
      const lux = T('s12', 'Luxury');
      story = {set: 'C', jet: true, champ: true, flutes: 0.8, watch: cl((t - lux) / 0.8)};
      P.push({who: 'youngman', ...DAN_RICH, p: SOFA_SEAT, turn: SOFA_TURN, sit: true, ...seq(lf, [[0, 'idle', 'smug'], [fr('s12', 'suites') - 4, 'present', 'grin']]), gaze: [TABLE_C[0], 0.6, TABLE_C[2]]});
      break; }
    case 's13': { // VIP parties: guests cheer, flutes raised
      story = {set: 'C', jet: true, champ: true, flutes: 1, watch: 0.4};
      P.push({who: 'youngman', ...DAN_RICH, p: SOFA_SEAT, turn: SOFA_TURN, sit: true, ...seq(lf, [[0, 'idle', 'grin'], [fr('s13', 'VIP') - 2, 'cheer', 'grin']]), gaze: 'cam'});
      P.push({who: 'woman', turn: -0.45, p: [TABLE_C[0] + 1.2, 0, 4.6], ...seq(lf, [[0, 'bounce', 'grin'], [fr('s13', 'parties') - 6, 'cheer', 'grin']]), gaze: 'cam'});
      P.push({who: 'shopper2', turn: 0.4, p: [TABLE_C[0] - 0.2, 0, 5.9], ...seq(lf, [[0, 'bounce', 'grin'], [fr('s13', 'parties') - 3, 'cheer', 'grin']]), gaze: 'cam'});
      break; }
    case 's14': { // Even his friends' tuition: he hands a friend the cash
      const cashT = T('s14', 'tuition');
      story = {set: 'C', jet: true, champ: true, flutes: 0.6, watch: 0, tuition: popAt(t, cashT - 0.6)};
      P.push({who: 'youngman', ...DAN_RICH, p: SOFA_SEAT, turn: SOFA_TURN, sit: true, ...seq(lf, [[0, 'idle', 'happy'], [fr('s14', 'friend\'s'), 'present', 'smirk']]), gaze: [TABLE_C[0] + 0.7, 0.9, TABLE_C[2] + 0.4]});
      P.push({who: 'youngwoman', turn: -0.45, p: [TABLE_C[0] + 1.0, 0, 5.3], ...seq(lf, [[0, 'idle', 'surprised'], [fr('s14', 'tuition'), 'cheer', 'happy']]), gaze: [SOFA_C[0] + 0.9, 1.2, SOFA_C[2]]});
      break; }
    case 's15': { // "Dan, where is all this money from?" "Don't ask."
      const ask = fr('s15', 'Don\'t');
      story = {set: 'C', jet: true, champ: true, flutes: 0.6, watch: 0};
      P.push({who: 'youngman', ...DAN_RICH, p: SOFA_SEAT, turn: SOFA_TURN, sit: true, ...seq(lf, [[0, 'idle', 'neutral'], [fr('s15', 'where') + 4, 'think', 'worried'], [ask, 'wave', 'smirk']]), gaze: lf < ask ? [TABLE_C[0] + 0.8, 1.3, TABLE_C[2]] : 'cam'});
      P.push({who: 'youngwoman', p: [TABLE_C[0] + 0.9, 0, 5.4], ...seq(lf, [[0, 'talk', 'surprised']]), talk: lf < ask, gaze: [SOFA_C[0] + 0.9, 1.3, SOFA_C[2]]});
      P.push({who: 'woman', p: [TABLE_C[0] + 1.9, 0, 4.7], ...seq(lf, [[0, 'idle', 'surprised'], [fr('s15', 'money'), 'shrug', 'surprised']]), gaze: [SOFA_C[0] + 0.9, 1.3, SOFA_C[2]]});
      break; }
    case 's16': { // the paranoia crept in: siren glow on the window, shaking hand, no sleep
      const siren = T('s16', 'siren');
      const sw = t < siren - 0.2 ? 0 : (Math.floor((t - siren) * 5) % 2 ? 2 : 1) as 1 | 2;
      story = {set: 'C', siren: sw as 0 | 1 | 2, champ: true, flutes: 0.3, watch: 0};
      P.push({who: 'youngman', ...DAN_RICH, p: [cx + 0.2, 0, 2.0], ...seq(lf, [[0, 'idle', 'worried'], [fr('s16', 'paranoia'), 'tired', 'worried'], [fr('s16', 'siren'), 'slump', 'shock']]), sweat: true, gaze: [cx - 0.4, 2.0, 0.2]});
      break; }
    case 's17': { // And the bank? It hadn't noticed a thing. So he walked in and confessed everything.
      story = {set: 'D', stmt: true};
      P.push({who: 'goldman', ...MANAGER_FIT, p: [dx + 1.0, 0, 3.0], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s17', 'hadn\'t'), 'shrug', 'worried'], [fr('s17', 'thing'), 'present', 'neutral']]), gaze: [dx + 0.4, 0.9, 4.4]});
      P.push({who: 'youngman', ...DAN_COP, p: [dx - 0.35, 0, 3.55], sit: true, ...seq(lf, [[0, 'idle', 'worried'], [fr('s17', 'walked'), 'idle', 'tired'], [fr('s17', 'confessed'), 'talk', 'worried']]), talk: lf >= fr('s17', 'confessed'), gaze: [dx - 0.3, 1.2, 8]});
      break; }
    case 's18': { // Then he turned himself in to the police: cuffs on the table, the officers close in
      const pol = T('s18', 'police');
      story = {set: 'D', cuffs: ease((t - pol + 0.4) / 0.8), file: true};
      P.push({who: 'youngman', ...DAN_COP, p: [dx - 0.35, 0, 3.55], sit: true, ...seq(lf, [[0, 'idle', 'worried'], [fr('s18', 'turned'), 'slump', 'worried']]), gaze: [dx, 0.8, 4.5]});
      P.push({who: 'cop', ...OFFICER1_FIT, p: [dx + 1.05, 0, 2.7], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s18', 'police') - 4, 'cross', 'shock']]), gaze: [dx - 0.35, 1.2, 3.55]});
      P.push({who: 'man', ...OFFICER2_FIT, p: [dx - 1.45, 0, 2.6], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s18', 'police'), 'cross', 'surprised']]), gaze: [dx - 0.35, 1.2, 3.55]});
      break; }
    case 's19': { // The officers stared. "You want to report... yourself?" nobody was chasing Dan Saunders.
      const you = fr('s19', 'You'), see = T('s19', 'see');
      story = {set: 'D', cuffs: 1, file: true};
      P.push({who: 'youngman', ...DAN_COP, p: [dx - 0.35, 0, 3.55], sit: true, ...seq(lf, [[0, 'idle', 'worried'], [fr('s19', 'nobody') - 6, 'think', 'neutral'], [fr('s19', 'Saunders'), 'slump', 'tired']]), gaze: t < see ? [dx + 1.05, 1.4, 2.7] : 'cam'});
      P.push({who: 'cop', ...OFFICER1_FIT, p: [dx + 1.05, 0, 2.7], ...seq(lf, [[0, 'cross', 'shock'], [you, 'talk', 'surprised'], [fr('s19', 'yourself') + 6, 'shrug', 'surprised']]), talk: lf >= you && lf < fr('s19', 'yourself') + 6, gaze: [dx - 0.35, 1.2, 3.55]});
      P.push({who: 'man', ...OFFICER2_FIT, p: [dx - 1.45, 0, 2.6], ...seq(lf, [[0, 'cross', 'shock'], [you + 8, 'shrug', 'surprised']]), gaze: [dx - 0.35, 1.2, 3.55]});
      break; }
  }
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: [], meters: Mt, things: {}, clock: 2 + f / 30 / 600, nStoryCars: 0, story};
}
void TRAY_P; void TRAY_TOP; void SIDEBOARD_TOP; void TABLE_D; void TABLE_D_TOP; void PATROL_Z;
