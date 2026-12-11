// STORY staging for Short #5: who / what is where per frame. Every value is a pure function of the frame number `f`.
// Frame 0 is the Shorts thumbnail; s01-s12 are staged (chunks 1-4). s09 on is the cold-blue half.
import {TOTAL, shotAt, cl, ease} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {CUES, SHOT_START} from './timeline';
import {STEVE, BOSS, AIDE, GUEST, SLEEPER, EXEC, STEVE_FIT, BOSS_FIT, AIDE_FIT, GUEST_FIT, SLEEPER_FIT, EXEC_FIT} from './cast';
import {SNAP, MILES_FROM, MILES_TO, TOTAL_HIT, REALIZE, SNATCH} from './timing4';
import {STEVE_P, PASS_P, BOSS_P, AIDE_P, CHART_AIDE_P, FILE_P, CHART_P, DRAWER_P, REVEAL_P, BUY_P, CLERK_P, PASS1_P, PASS2_P, WIN_P, TRAY_P, TRAY_TOP, GUEST_FROM, GUEST_P, GS_P, GG_P, GA_P, VAL_P, FLASH_P, DOME_P, SHRIMP_P, SHRIMP_TOP, BED_P, SLEEP_DZ, ODO_P, ODO_Y, BILL_P, CAL_P, X1_P, X2_P, X3_P, GOOSE_P, AMB1_FROM, AMB1_P, AMB2_FROM, AMB2_P, AMB3_P, STAND_P, STAND_Y, SOLO_P} from './layout';
import {BOUGHT} from './chunk2';
import {GIVE_FROM, GIVE_TO, DRAW, bedDx, BED_FROM, BED_PARK} from './timing3';
export {TOTAL, shotAt};
export type Story = {
  set: 'cabin' | 'hq' | 'counter' | 'gate' | 'buffet' | 'war';
  cold?: boolean; odo?: boolean; solo?: boolean;               // s09-s12: cold light / mileage odometer / lone spotlight
  window?: 'paris' | 'ontario';                                // s05-s06: cabin window bay + luxury tray
  cat?: boolean;                                               // s05 only: the hidden blue cat on the sill
  thumb?: boolean;                                             // frame 0 only
  slam?: boolean; burst?: boolean;                             // s01 hook
  chart: number; drawer: number; slide: number; rise: number;  // HQ: cash chart line, cash drawer, pass slide / reveal (0..1)
};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};
/** frames at which the chart line starts / finishes its dive, and the pass slides / lifts */
export const CHART_FROM = 232, CHART_TO = CUES.cashDrawerEmpty - 6, SLIDE_FROM = 336, SLIDE_TO = CUES.aairpassReveal - 8;

const steve = (rest: Partial<PersonP>): PersonP => ({who: STEVE, ...STEVE_FIT, p: STEVE_P, sit: true, view: 'front', dir: 1, seed: 4, ...rest});

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [];
  const S: Story = {set: 'cabin', chart: 0, drawer: 0, slide: 0, rise: 0};
  if (f < 0.5) {                                               // THUMBNAIL: Steve grinning, boarding passes fanned around him
    S.thumb = true;
    P.push(steve({act: 'present', expr: 'grin', lf: 30, gaze: 'cam'}));
  } else switch (s.name) {
    case 's01': { // the AAirpass slams onto the tray, passes burst up; he lounges in it: 10,000 flights
      S.slam = true; S.burst = true;
      const land = CUES.goldenPassLand, burst = CUES.boardingPassBurst;
      P.push(steve({...seq(f, [[0, 'idle', 'happy'], [land, 'idle', 'surprised'], [burst + 2, 'cheer', 'grin'], [burst + 34, 'present', 'smug'], [CUES.hookSettle + 4, 'proud', 'smirk'], [121, 'wave', 'grin']]),
        gaze: f < burst + 34 ? PASS_P : 'cam'}));
      break; }
    case 's02': { // "until they banned him" at the file; 1987: the boss, the cash chart, the empty drawer
      S.set = 'hq';
      const stamp = CUES.bannedStamp;
      S.chart = ease(cl((f - CHART_FROM) / (CHART_TO - CHART_FROM)));
      S.drawer = ease(cl((f - CUES.cashDrawerEmpty + 8) / 10));
      P.push({who: AIDE, ...AIDE_FIT, p: AIDE_P, view: 'front', dir: -1, seed: 9, ...seq(f - 148, [[0, 'point', 'neutral'], [stamp - 148, 'cross', 'smug'], [CUES.year1987 - 148, 'idle', 'worried']]), gaze: f < CUES.year1987 ? [FILE_P[0], 1.0, FILE_P[2]] : [BOSS_P[0], 1.1, BOSS_P[2]]});
      P.push({who: BOSS, ...BOSS_FIT, p: BOSS_P, view: 'front', seed: 2, sweat: f > CHART_FROM, ...seq(lf, [[0, 'idle', 'angry'], [CUES.year1987 - 148, 'chin', 'worried'], [CHART_FROM - 148, 'think', 'worried'], [CUES.cashDrawerEmpty - 150, 'slump', 'shock']]),
        gaze: f < CUES.year1987 + 20 ? 'cam' : f < CUES.cashDrawerEmpty - 12 ? [CHART_P[0], 1.0, CHART_P[2]] : [DRAWER_P[0], 0.6, DRAWER_P[2]]});
      break; }
    case 's03': { // "so they sold a lifetime unlimited first-class pass": the boss slides it across; it lifts: AAirpass
      S.set = 'hq'; S.chart = 1; S.drawer = 1 - ease(cl((lf - 4) / 14));
      S.slide = cl((f - SLIDE_FROM) / (SLIDE_TO - SLIDE_FROM)); S.rise = cl((f - CUES.aairpassReveal + 7) / 14);
      P.push({who: BOSS, ...BOSS_FIT, p: BOSS_P, view: 'front', seed: 2, ...seq(lf, [[0, 'eureka', 'surprised'], [CUES.unlimitedStamp - 290, 'present', 'grin'], [SLIDE_FROM - 288, 'point', 'smirk'], [CUES.aairpassReveal - 280, 'cheer', 'grin']]),
        gaze: f < SLIDE_FROM ? 'cam' : f < CUES.aairpassReveal + 8 ? [REVEAL_P[0], 0.7, REVEAL_P[2]] : 'cam'});
      P.push({who: AIDE, ...AIDE_FIT, p: CHART_AIDE_P, view: 'front', dir: -1, seed: 9, ...seq(lf, [[0, 'idle', 'worried'], [CUES.unlimitedStamp - 282, 'shrug', 'surprised'], [CUES.aairpassReveal - 282, 'cheer', 'happy']]), gaze: [BOSS_P[0], 1.1, BOSS_P[2]]});
      break; }
    case 's04': { // 1987 ticket counter: Steve buys the pass, then the $150,000 companion pass
      S.set = 'counter';
      const b = BOUGHT - 414, c = CUES.companionPass - 414, t = CUES.companionPrice - 414;
      P.push({who: STEVE, ...STEVE_FIT, p: BUY_P, view: 'front', dir: 1, seed: 4, ...seq(lf, [[0, 'point', 'smirk'], [b, 'present', 'grin'], [c - 4, 'eureka', 'surprised'], [t, 'proud', 'smug']]),
        gaze: f < CUES.companionPass - 6 ? [PASS1_P[0], 0.85, PASS1_P[2]] : f < CUES.companionPrice + 10 ? [PASS2_P[0], 0.85, PASS2_P[2]] : 'cam'});
      P.push({who: AIDE, ...AIDE_FIT, p: CLERK_P, view: 'front', dir: -1, seed: 9, talk: f < BOUGHT - 6, ...seq(lf, [[0, 'talk', 'happy'], [b, 'present', 'grin'], [c, 'idle', 'surprised'], [t + 4, 'cheer', 'grin']]),
        gaze: f < CUES.companionPass ? [BUY_P[0], 1.1, BUY_P[2]] : f < CUES.companionPrice + 6 ? [PASS2_P[0], 0.85, PASS2_P[2]] : 'cam'});
      break; }
    case 's05': { // the sky as his personal ride-hail; Paris in the window; the cat on the sill
      S.window = 'paris'; S.cat = true;
      const hail = CUES.skyUber - 28 - 553, ride = CUES.skyUber - 553, paris = CUES.parisWindow - 553;
      P.push(steve({...seq(lf, [[0, 'idle', 'smug'], [hail, 'wave', 'grin'], [ride + 8, 'proud', 'smirk'], [paris + 6, 'point', 'happy'], [paris + 38, 'chin', 'smug']]),
        dir: -1, gaze: f < CUES.parisWindow ? 'cam' : f < CUES.parisWindow + 38 ? [WIN_P[0], 1.4, WIN_P[2]] : 'cam'}));
      break; }
    case 's06': { // Ontario for a sandwich; then a free first-class seat for a random stranger
      S.window = 'ontario';
      const sw = CUES.sandwich - 686, free = CUES.freeSeats - 686;
      P.push(steve({...seq(lf, [[0, 'idle', 'happy'], [sw - 10, 'present', 'surprised'], [sw + 8, 'proud', 'grin'], [free - 4, 'point', 'smirk'], [free + 34, 'wave', 'grin']]),
        dir: f < CUES.freeSeats - 4 ? 1 : -1, gaze: f < CUES.freeSeats - 4 ? [TRAY_P[0], TRAY_TOP + 0.05, TRAY_P[2]] : f < CUES.freeSeats + 40 ? [GUEST_P[0], 1.0, GUEST_P[2]] : 'cam'}));
      const from = CUES.freeSeats - 18;
      if (f >= from) {
        const u = ease(cl((f - from) / 26));
        P.push({who: GUEST, ...GUEST_FIT, p: [GUEST_FROM[0] + (GUEST_P[0] - GUEST_FROM[0]) * u, 0, GUEST_FROM[2] + (GUEST_P[2] - GUEST_FROM[2]) * u], view: 'front', dir: 1, seed: 7,
          ...seq(f - from, [[0, 'walk', 'neutral'], [26, 'idle', 'surprised'], [42, 'cheer', 'grin']]), gaze: f < CUES.freeSeats + 40 ? [STEVE_P[0], 1.1, STEVE_P[2]] : 'cam'});
      }
      break; }
    case 's07': { // at the gate: a free boarding pass for a stunned stranger; then the AAirpass gets punched like a bus pass
      S.set = 'gate';
      const a = SHOT_START.s07, give = GIVE_FROM - a, got = GIVE_TO - a, perk = CUES.perk - a, draw = DRAW - a, punch = CUES.busPass - a;
      const toGuest = f < CUES.perk - 4;
      P.push({who: STEVE, ...STEVE_FIT, p: GS_P, view: 'front', dir: toGuest ? -1 : 1, seed: 4,
        ...seq(lf, [[0, 'point', 'smirk'], [got + 6, 'proud', 'grin'], [perk - 4, 'idle', 'smug'], [draw, 'point', 'smirk'], [punch + 7, 'wave', 'grin']]),
        gaze: toGuest ? [GG_P[0], 1.1, GG_P[2]] : f < CUES.busPass + 7 ? [VAL_P[0], 0.95, VAL_P[2]] : 'cam'});
      P.push({who: GUEST, ...GUEST_FIT, p: GG_P, view: 'front', dir: 1, seed: 7,
        ...seq(lf, [[0, 'idle', 'neutral'], [give, 'hold', 'surprised'], [got, 'hold', 'shock'], [perk + 14, 'hold', 'surprised'], [punch + 2, 'hold', 'shock']]),
        gaze: f < GIVE_TO + 20 ? [GS_P[0], 0.9, GS_P[2]] : f < CUES.busPass - 8 ? 'cam' : [FLASH_P[0], 1.0, FLASH_P[2]]});
      P.push({who: AIDE, ...AIDE_FIT, p: GA_P, view: 'front', dir: -1, seed: 9, talk: f >= CUES.perk - 22 && f < CUES.perk + 6,
        ...seq(lf, [[0, 'idle', 'happy'], [perk - 22, 'present', 'grin'], [perk + 20, 'idle', 'happy'], [punch + 1, 'shrug', 'shock']]),
        gaze: f < CUES.perk - 24 ? [GG_P[0], 1.0, GG_P[2]] : f < CUES.busPass - 14 ? 'cam' : [VAL_P[0], 0.95, VAL_P[2]]});
      break; }
    case 's08': { // ANALOGY: passes ride the belt into the buffet dome; a guy rolls his bed up beside the shrimp
      S.set = 'buffet';
      if (f >= BED_FROM) {
        const park = BED_PARK - BED_FROM, shr = CUES.shrimp - BED_FROM;
        P.push({who: SLEEPER, ...SLEEPER_FIT, p: [BED_P[0] + bedDx(f), 0, BED_P[2] + SLEEP_DZ], sit: true, view: 'front', seed: 4,
          ...seq(f - BED_FROM, [[0, 'wave', 'grin'], [park + 3, 'proud', 'smug'], [shr - 4, 'point', 'grin'], [shr + 11, 'chin', 'smirk']]),
          dir: f >= CUES.shrimp - 4 && f < CUES.shrimp + 11 ? -1 : 1,
          gaze: f >= CUES.shrimp - 4 && f < CUES.shrimp + 11 ? [SHRIMP_P[0], SHRIMP_TOP + 0.1, SHRIMP_P[2]] : f < BED_PARK ? [DOME_P[0], 0.9, DOME_P[2]] : 'cam'});
      }
      break; }
    case 's09': { // LIGHT SNAP in the cabin: twenty years, ten million miles, and the meter on the airline starts running
      S.odo = true; S.cold = f >= SNAP;
      const odo: [number, number, number] = [ODO_P[0], ODO_Y, ODO_P[2]];
      const sn = SNAP - 1089, m = MILES_FROM - 1089, ten = CUES.tenMillionMiles - 1089, cost = CUES.costCounter - 1089;
      P.push(steve({...seq(lf, [[0, 'idle', 'happy'], [sn, 'idle', 'surprised'], [m + 4, 'point', 'smirk'], [ten + 10, 'proud', 'grin'], [cost + 4, 'chin', 'smug']]),
        gaze: f < SNAP ? 'cam' : f < SNAP + 12 ? [odo[0], 2.4, odo[2]] : f < MILES_TO + 6 ? odo : f < CUES.costCounter + 6 ? 'cam' : odo}));
      break; }
    case 's10': { // 2008 war room: three executives under a loss bill taller than they are
      S.set = 'war'; S.cold = true;
      const hit = TOTAL_HIT - 1214, yr = CUES.year2008 - 1214, re = REALIZE - 1214;
      const bill: [number, number, number] = [BILL_P[0], 1.4, BILL_P[2]], cal: [number, number, number] = [CAL_P[0], 1.7, CAL_P[2]];
      const look = f < CUES.year2008 ? bill : f < REALIZE ? cal : null;
      P.push({who: BOSS, ...BOSS_FIT, p: X1_P, view: 'front', dir: 1, seed: 2, sweat: f >= REALIZE, ...seq(lf, [[0, 'idle', 'surprised'], [hit, 'idle', 'shock'], [yr, 'chin', 'worried'], [re, 'panic', 'shock']]), gaze: look ?? bill});
      P.push({who: AIDE, ...AIDE_FIT, p: X2_P, view: 'front', dir: -1, seed: 9, ...seq(lf, [[0, 'idle', 'worried'], [hit + 3, 'hold', 'shock'], [yr - 2, 'chin', 'worried'], [re + 6, 'slump', 'shock']]), gaze: look ?? [X1_P[0], 1.1, X1_P[2]]});
      P.push({who: EXEC, ...EXEC_FIT, p: X3_P, view: 'front', dir: 1, seed: 5, ...seq(lf, [[0, 'think', 'worried'], [hit + 6, 'shrug', 'shock'], [yr, 'cross', 'worried'], [re + 3, 'idle', 'angry']]), gaze: look ?? 'cam'});
      break; }
    case 's11': { // the golden goose eats; they ambush him at the gate; REVOKED on the spot
      S.set = 'gate'; S.cold = true;
      const walk = CUES.ambush - 18, stop = CUES.ambush + 8, slam = CUES.passVoided;
      const u = ease(cl((f - walk) / (stop - walk)));
      const go = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [a[0] + (b[0] - a[0]) * u, 0, a[2] + (b[2] - a[2]) * u];
      const sp: [number, number, number] = [STAND_P[0], STAND_Y, STAND_P[2]], me: [number, number, number] = [GS_P[0], 1.1, GS_P[2]];
      const goose: [number, number, number] = [GOOSE_P[0], 1.0, GOOSE_P[2]];
      P.push({who: STEVE, ...STEVE_FIT, p: GS_P, view: 'front', dir: 1, seed: 4, sweat: f >= slam,
        ...seq(f - 1331, [[0, 'idle', 'happy'], [walk - 1331 + 4, 'idle', 'neutral'], [CUES.ambush - 1331 + 2, 'idle', 'surprised'], [SNATCH - 1331, 'shrug', 'worried'], [slam - 1331 + 1, 'slump', 'shock']]),
        gaze: f < walk ? goose : f < SNATCH ? [AMB1_P[0], 1.1, AMB1_P[2]] : sp});
      if (f >= walk) {
        const moving = f < stop;
        P.push({who: BOSS, ...BOSS_FIT, p: go(AMB1_FROM, AMB1_P), view: 'front', dir: 1, seed: 2,
          ...seq(f - walk, [[0, 'walk', 'angry'], [stop - walk, 'point', 'angry'], [slam - walk - 10, 'push', 'angry'], [slam - walk + 8, 'cross', 'smug']]), gaze: moving ? me : f < SNATCH ? me : sp});
        P.push({who: EXEC, ...EXEC_FIT, p: go(AMB2_FROM, AMB2_P), view: 'front', dir: 1, seed: 5,
          ...seq(f - walk, [[0, 'walk', 'angry'], [stop - walk, 'cross', 'angry'], [slam - walk + 12, 'cross', 'smug']]), gaze: f < slam - 6 ? me : sp});
      }
      P.push({who: AIDE, ...AIDE_FIT, p: AMB3_P, view: 'front', dir: -1, seed: 9,
        ...seq(f - 1331, [[0, 'idle', 'neutral'], [CUES.ambush - 1331, 'point', 'angry'], [slam - 1331 - 8, 'cross', 'neutral'], [slam - 1331 + 14, 'cross', 'smug']]),
        gaze: f < walk ? goose : f < slam - 8 ? me : sp});
      break; }
    case 's12': { // closer: alone under the gate spotlight, holding the voided pass; the smirk on "believes"
      S.set = 'gate'; S.cold = true; S.solo = true;
      const circle = CUES.unlimitedCircle - 1479, sm = CUES.smirk - 1479;
      P.push({who: STEVE, ...STEVE_FIT, p: SOLO_P, view: 'front', dir: 1, seed: 4,
        ...seq(lf, [[0, 'hold', 'worried'], [circle, 'hold', 'neutral'], [circle + 40, 'hold', 'happy'], [sm - 12, 'hold', 'neutral'], [sm, 'hold', 'smirk']]),
        gaze: f < CUES.unlimitedCircle + 20 ? [SOLO_P[0], 0.6, SOLO_P[2] + 0.5] : 'cam'});
      break; }
  }
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9, nStoryCars: 0, story: S};
}
