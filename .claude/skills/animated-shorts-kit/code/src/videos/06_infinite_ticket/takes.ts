// STORY camera for Short #5. t00 = the 1-frame thumbnail; s01-s03 continuous takes whose travel lands on the cue frame;
// s04-s06 counter and cabin takes; s07 gate, s08 buffet analogy; s09-s12 the cold half (odometer, loss bill, ambush, spotlight).
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R, CUES} from './timeline';
import {AZ, byS, PASS_P, DESK_P, FILE_P, CHART_P, DRAWER_P, REVEAL_P, BOSS_P, PASS1_P, PASS2_P, WIN_P, TRAY_P, TRAY_TOP, GS_P, VAL_P, FLASH_P, DOME_P, BELT_A, SHRIMP_P, SHRIMP_TOP, BED_P, ODO_P, ODO_Y, BILL_P, CAL_P, GOOSE_P, STAND_P, STAND_Y, SOLO_P} from './layout';
import {SNAP, REALIZE, PLANTED} from './timing4';
import {BOUGHT} from './chunk2';
const s = (f: number) => f / 30;
export const PROPS: Props = {
  thumb: [byS(0.14, 0.99, 0.05), [0.6, 0.68, 0.12]],
  hookwide: [byS(0.18, 0.95, 0.1), [0.7, 0.72, 0.15]],
  pass: [byS(0.22, 0.88, 0.3), [0.5, 0.48, 0.08]],
  burst: [byS(0.2, 1.05, 0.1), [0.7, 0.72, 0.12]],
  lounge: [byS(0.16, 0.87, 0.08), [0.58, 0.64, 0.12]],
  file: [[FILE_P[0] + 0.02, 1.0, FILE_P[2]], [0.46, 0.53, 0.05]],
  desk: [[DESK_P[0] - 0.05, 0.86, DESK_P[2]], [1.12, 0.62, 0.3]],
  chart: [[CHART_P[0], 1.04, CHART_P[2]], [0.52, 0.43, 0.05]],
  drawer: [[DRAWER_P[0], 0.72, DRAWER_P[2] + 0.1], [0.31, 0.22, 0.18]],
  deal: [[BOSS_P[0], 0.9, 6.0], [0.66, 0.58, 0.4]],
  reveal: [[REVEAL_P[0], 0.9, 6.35], [0.5, 0.52, 0.3]],
  counter: [[21.75, 0.85, 6.1], [0.8, 0.75, 0.2]],
  buy: [[21.95, 0.75, 6.1], [0.66, 0.6, 0.15]],
  passes: [[(PASS1_P[0] + PASS2_P[0]) / 2 + 0.07, 0.78, 6.15], [0.68, 0.58, 0.1]],
  ride: [byS(-0.34, 1.05, -0.35), [0.82, 0.75, 0.2]],
  window: [[WIN_P[0] + 0.12, 1.27, WIN_P[2] + 0.15], [0.55, 0.64, 0.1]],
  lux: [byS(0.18, 0.88, 0.15), [0.68, 0.68, 0.15]],
  sandwich: [[TRAY_P[0], TRAY_TOP + 0.1, TRAY_P[2]], [0.28, 0.2, 0.18]],
  give: [byS(-0.2, 0.76, 0.35), [0.76, 0.76, 0.2]],
  handoff: [[31.9, 0.8, 6.55], [0.78, 0.7, 0.15]],
  perk: [[32.75, 0.85, 5.9], [0.7, 0.65, 0.3]],
  punch: [[VAL_P[0] - 0.02, 0.84, VAL_P[2]], [0.28, 0.3, 0.12]],
  flashcard: [[(GS_P[0] + FLASH_P[0]) / 2 + 0.1, 0.9, FLASH_P[2]], [0.62, 0.55, 0.15]],
  buffet: [[(BELT_A[0] + DOME_P[0]) / 2 + 0.38, 0.95, 5.2], [1.25, 0.9, 0.7]],
  belt: [[44.3, 0.8, 5.3], [0.85, 0.55, 0.55]],
  nook: [[(SHRIMP_P[0] + BED_P[0]) / 2, 0.72, 6.2], [0.8, 0.65, 0.4]],
  shrimp: [[SHRIMP_P[0] + 0.1, SHRIMP_TOP + 0.12, SHRIMP_P[2]], [0.4, 0.28, 0.25]],
  miles: [byS(0.28, 0.88, 0.24), [0.66, 0.66, 0.15]],
  odo: [[ODO_P[0], ODO_Y - 0.02, ODO_P[2]], [0.37, 0.3, 0.12]],
  bill: [[BILL_P[0], 1.22, BILL_P[2] + 0.2], [0.86, 1.05, 0.3]],
  total: [[BILL_P[0], 1.26, BILL_P[2] + 0.1], [0.66, 0.5, 0.15]],
  calendar: [[CAL_P[0] - 0.08, 1.6, CAL_P[2]], [0.46, 0.46, 0.15]],
  execs: [[BILL_P[0], 1.0, BILL_P[2] + 0.5], [1.18, 0.78, 0.45]],
  goose: [[GOOSE_P[0] + 0.26, 0.84, GOOSE_P[2]], [0.66, 0.58, 0.2]],
  heldPass: [[GS_P[0] + 0.47, 0.45, GS_P[2]], [0.1, 0.1, 0.05]],      // the AAirpass hanging in his right hand (s11)
  ambush: [[32.0, 0.88, 6.1], [1.04, 0.74, 0.4]],
  stand: [[STAND_P[0] - 0.02, STAND_Y + 0.02, STAND_P[2]], [0.34, 0.27, 0.1]],
  verdict: [[32.5, 0.9, 6.25], [0.66, 0.54, 0.2]],
  solo: [[SOLO_P[0], 0.86, SOLO_P[2]], [0.46, 0.7, 0.2]],
  soloWide: [[SOLO_P[0], 0.76, SOLO_P[2]], [0.54, 0.76, 0.3]],
};
export const TAKES: Take[] = [
  {name: 't00', why: 'frame 0 only: the Shorts thumbnail', keys: [
    K(0, 'prop:thumb', 'FS', AZ, 7, 36, {push: 1, arc: 0, settle: [0, 0.01], dof: 5, sy: -0.02, smooth: 0, occOK: true})]},
  {name: 's01', why: '45-degree whip-zoom onto the AAirpass as it slams down; open up for the burst; settle on him lounging; push in on "ten thousand"', keys: [
    K(s(1), 'prop:hookwide', 'FS', AZ + 45, 12, 46, {push: 1.0, arc: 0, settle: [0, 0.01], occOK: true, dof: 3, smooth: 0}),
    K(s(CUES.hookWhipZoom) + 0.1, 'prop:pass', 'MS', AZ, 11, 36, {move: 'whip', lead: 0.1, dur: 0.46, blur: 7, push: 1.07, arc: -4, occOK: true, dof: 8, smooth: 1}),
    K(s(CUES.boardingPassBurst) + 0.12, 'prop:burst', 'FS', AZ - 6, 10, 42, {move: 'dolly', lead: 0.12, dur: 0.75, push: 1.05, arc: 8, occOK: true, dof: 4}),
    K(s(CUES.hookSettle), ['steve', 'prop:lounge'], 'FS', AZ + 5, 9, 38, {move: 'arc', lead: 0.45, dur: 0.8, push: 1.06, arc: -6, occOK: true, dof: 7, sy: 0.02}),
    K(T('s01', 'ten'), ['steve', 'prop:pass'], 'MS', AZ - 8, 8, 34, {move: 'arc', dur: 0.6, push: 1.08, arc: -4, occOK: true, dof: 10, sy: 0.04})]},
  {name: 's02', why: 'BANNED slams onto the passenger file; travel to the 1987 desk, to the diving cash chart, down into the empty drawer', keys: [
    K(R.s02, 'prop:file', 'FS', 15, 8, 40, {push: 1.07, arc: -9, occOK: true, dof: 5, sy: 0.04}),
    K(s(CUES.year1987), ['airboss', 'prop:desk'], 'FS', -9, 15, 42, {move: 'arc', lead: 0.1, dur: 0.75, push: 1.07, arc: 8, occOK: true, dof: 3, sy: 0.02}),
    K(s(CHART_KEY()), 'prop:chart', 'FS', -13, 7, 40, {move: 'arc', lead: 0.25, dur: 0.6, push: 1.08, arc: 7, occOK: true, dof: 6, sy: 0.05}),
    K(s(CUES.cashDrawerEmpty), ['airboss', 'prop:drawer'], 'MS', 8, 21, 38, {move: 'arc', lead: 0.3, dur: 0.5, push: 1.07, arc: -7, occOK: true, dof: 6, sy: 0.17})]},
  {name: 's03', why: 'the boss has an idea; push in as the pass slides across; snap onto the lifted AAirpass', keys: [
    K(R.s03, ['airboss', 'prop:deal'], 'FS', 12, 15, 42, {push: 1.07, arc: -10, occOK: true, dof: 4, sy: 0.13}),
    K(s(CUES.unlimitedStamp) + 0.3, ['airboss', 'prop:deal'], 'FS', -9, 19, 38, {move: 'arc', dur: 0.9, push: 1.08, arc: 7, occOK: true, dof: 6, sy: 0.16}),
    K(s(CUES.aairpassReveal), 'prop:reveal', 'FS', 3, 7, 36, {move: 'arc', lead: 0.25, dur: 0.55, push: 1.07, arc: -7, occOK: true, dof: 9, sy: 0.12})]},
  {name: 's04', why: 'ticket counter: wide on buyer and clerk; push to the pass; widen to both passes; settle on the price tags', keys: [
    K(R.s04, ['steve', 'prop:counter'], 'FS', 11, 10, 48, {push: 1.06, arc: -9, occOK: true, dof: 3, sy: 0.04}),
    K(s(BOUGHT), ['steve', 'prop:buy'], 'FS', -5, 10, 50, {move: 'arc', lead: 0.25, dur: 0.6, push: 1.04, arc: 5, occOK: true, dof: 5, sy: 0.1}),
    K(s(CUES.companionPass), 'prop:passes', 'FS', 7, 11, 44, {move: 'arc', lead: 0.25, dur: 0.55, push: 1.05, arc: -6, occOK: true, dof: 5, sy: 0.14}),
    K(s(CUES.companionPrice) + 0.2, ['steve', 'prop:passes'], 'FS', -7, 9, 50, {move: 'arc', lead: 0.2, dur: 0.7, push: 1.05, arc: 7, occOK: true, dof: 5, sy: 0.07})]},
  {name: 's05', why: 'Steve hails the sky; the camera travels to the Paris window (cat on the sill)', keys: [
    K(R.s05, ['steve', 'prop:lounge'], 'FS', AZ - 4, 8, 40, {push: 1.07, arc: 9, occOK: true, dof: 4}),
    K(s(CUES.skyUber) - 0.15, ['steve', 'prop:ride'], 'FS', AZ + 4, 7, 42, {move: 'arc', lead: 0.45, dur: 0.8, push: 1.02, arc: -5, occOK: true, dof: 3}),
    K(s(CUES.parisWindow), ['steve', 'prop:window'], 'FS', -30, 7, 40, {move: 'arc', lead: 0.2, dur: 0.75, push: 1.05, arc: 6, occOK: true, dof: 2.5, sy: 0.05})]},
  {name: 's06', why: 'champagne tray; push onto the sandwich as the cloche lifts; pull wide for the free seat', keys: [
    K(R.s06, ['steve', 'prop:lux'], 'FS', AZ + 9, 12, 40, {push: 1.06, arc: -9, occOK: true, dof: 4}),
    K(s(CUES.sandwich), 'prop:sandwich', 'MS', AZ + 3, 20, 34, {move: 'arc', lead: 0.55, dur: 0.65, push: 1.07, arc: -6, occOK: true, dof: 9, sy: 0.05}),
    K(s(CUES.freeSeats) - 0.05, ['steve', 'prop:give'], 'FS', AZ - 3, 8, 42, {move: 'arc', lead: 0.3, dur: 0.55, push: 1.03, arc: 6, occOK: true, dof: 3}),
    K(s(CUES.freeSeats) + 1.7, ['prop:give'], 'FS', AZ + 4, 7, 42, {move: 'arc', dur: 0.8, push: 1.04, arc: -6, occOK: true, dof: 5})]},
  {name: 's07', why: 'gate: the free pass changes hands; widen to the agent on "perk"; push onto the punch; pull out as he flashes it', keys: [
    K(R.s07, ['steve', 's6guest', 'prop:handoff'], 'FS', 9, 9, 46, {push: 1.07, arc: -9, occOK: true, dof: 4, sy: 0.05}),
    K(s(CUES.perk), ['steve', 'airaide', 'prop:perk'], 'FS', -10, 11, 46, {move: 'arc', lead: 0.35, dur: 0.65, push: 1.05, arc: 7, occOK: true, dof: 4, sy: 0.07}),
    K(s(CUES.busPass) - 0.15, ['steve', 'prop:punch'], 'MS', 5, 12, 38, {move: 'arc', lead: 0.35, dur: 0.5, push: 1.07, arc: -6, occOK: true, dof: 7, sy: 0.1}),
    K(s(CUES.busPass) + 0.55, ['steve', 'prop:flashcard'], 'FS', -6, 8, 42, {move: 'arc', lead: 0.2, dur: 0.5, push: 1.06, arc: 6, occOK: true, dof: 5, sy: 0.07})]},
  {name: 's08', why: 'ANALOGY: open on the glowing dome, ride the belt of passes, swing to the bed rolling in, push in on the shrimp', keys: [
    K(R.s08, 'prop:buffet', 'FS', 5, 13, 46, {push: 1.07, arc: -8, occOK: true, dof: 3, sy: 0.04}),
    K(s(CUES.buffetBelt), 'prop:belt', 'FS', -13, 17, 42, {move: 'arc', lead: 0.45, dur: 0.75, push: 1.07, arc: 8, occOK: true, dof: 5, sy: 0.05}),
    K(s(CUES.bedRollsIn) - 0.1, 'prop:nook', 'FS', 8, 13, 42, {move: 'arc', lead: 0.45, dur: 0.65, push: 1.04, arc: -6, occOK: true, dof: 4, sy: 0.15}),
    K(s(CUES.shrimp) + 0.1, ['s8sleeper', 'prop:shrimp'], 'FS', -5, 15, 38, {move: 'arc', lead: 0.2, dur: 0.45, push: 1.07, arc: 6, occOK: true, dof: 7, sy: 0.2})]},
  {name: 's09', why: 'hold the warm cabin into the snap; ride to the odometer for ten million; push onto the cost counter', keys: [
    K(R.s09, ['steve', 'prop:miles', 'prop:odo'], 'FS', AZ + 7, 9, 42, {push: 1.06, arc: -9, occOK: true, dof: 4, sy: 0.09}),
    K(s(CUES.tenMillionMiles), ['steve', 'prop:miles', 'prop:odo'], 'FS', AZ - 5, 8, 40, {move: 'arc', lead: 0.55, dur: 0.75, push: 1.06, arc: 6, occOK: true, dof: 6, sy: 0.1}),
    K(s(CUES.costCounter) + 0.15, 'prop:odo', 'MS', AZ + 2, 9, 36, {move: 'arc', lead: 0.25, dur: 0.6, push: 1.1, arc: -6, occOK: true, dof: 8, sy: 0.08})]},
  {name: 's10', why: 'the bill towers over the executives; push onto the total; swing to the calendar flipping to 2008; pull back as it sinks in', keys: [
    K(R.s10, ['airboss', 'airaide', 'prop:bill'], 'FS', 7, 5, 62, {push: 1.07, arc: -9, occOK: true, dof: 3}),
    K(s(CUES.year2008) - 0.1, ['prop:total', 'prop:calendar'], 'FS', 8, 4, 48, {move: 'arc', lead: 0.35, dur: 0.6, push: 1.06, arc: -7, occOK: true, dof: 6, sy: -0.07}),
    K(s(REALIZE), ['airboss', 'airaide', 'prop:execs'], 'FS', 6, 9, 60, {move: 'arc', lead: 0.35, dur: 0.7, push: 1.07, arc: -8, occOK: true, dof: 4, sy: 0.04})]},
  {name: 's11', why: 'the golden goose gulps the cash; widen as they close in; snap onto the pass for the REVOKED slam; pull out to Steve', keys: [
    K(R.s11, ['steve', 'prop:goose', 'prop:heldPass'], 'FS', 13, 10, 40, {push: 1.08, arc: -10, occOK: true, dof: 7, sy: 0.04}),
    K(s(CUES.ambush) - 0.1, ['steve', 'prop:ambush'], 'FS', 7, 13, 48, {move: 'arc', lead: 0.55, dur: 0.75, push: 1.06, arc: -6, occOK: true, dof: 3, sy: 0.05}),
    K(s(PLANTED) + 0.1, 'prop:stand', 'MS', 3, 9, 36, {move: 'arc', lead: 0.35, dur: 0.4, push: 1.07, arc: -5, occOK: true, dof: 9, sy: 0.08}),
    K(s(CUES.passVoided) + 0.85, ['steve', 'prop:verdict'], 'FS', -9, 10, 44, {move: 'arc', lead: 0.2, dur: 0.65, push: 1.04, arc: 6, occOK: true, dof: 4, sy: 0.06})]},
  {name: 's12', why: 'closer: high angle on Steve and the voided pass, one long slow pull-back under the lone spotlight', keys: [
    K(R.s12, ['steve', 'prop:solo'], 'FS', 6, 25, 42, {push: 0.9, arc: -7, occOK: true, dof: 5, sy: 0.13}),
    K(s(CUES.unlimitedCircle) + 2.0, ['steve', 'prop:soloWide'], 'FS', -3, 29, 47, {move: 'dolly', lead: 1.6, dur: 2.4, push: 0.9, arc: -5, occOK: true, dof: 4, sy: 0.12})]},
];
function CHART_KEY() { return 244; }                           // "desperate" (8.36 s -> frame 251): the line is mid-dive
export const KICKS: Kick[] = [{t: s(CUES.goldenPassLand), a: 1.0, z: 0.025}, {t: s(CUES.bannedStamp), a: 1.1, z: 0.03}, {t: s(CUES.unlimitedStamp), a: 0.7, z: 0.02}, {t: s(CUES.busPass), a: 1.0, z: 0.028}, {t: s(SNAP), a: 0.9, z: 0.022}, {t: s(TOTAL_AT()), a: 0.9, z: 0.025}, {t: s(CUES.passVoided), a: 1.5, z: 0.04}];
function TOTAL_AT() { return CUES.bill21M + 17; }
export const WHIPS: Whip[] = [{t: R.s07, s: 0.5}];             // short whip-pan carries the cabin -> gate cut
export const FLASHES: Flash[] = [{t: s(CUES.goldenPassLand), a: 0.22}, {t: R.s02, a: 0.4}, {t: R.s04, a: 0.3}, {t: R.s05, a: 0.35}, {t: R.s07, a: 0.1}, {t: s(CUES.busPass), a: 0.2}, {t: R.s08, a: 0.6}, {t: s(SNAP), a: 0.28}, {t: R.s10, a: 0.25}, {t: R.s11, a: 0.25}, {t: s(CUES.passVoided), a: 0.35}, {t: R.s12, a: 0.3}];
