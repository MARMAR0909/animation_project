// Short #8 staging: who / what is where per frame (pure function of `f`; no Math.random, Date, clocks).
// Chunk 1 = frame 0 + s01-s05, Chunk 2 = s06-s11 (pour, slam + drop, door entrance, noir montage, stares, Nokia-vs-pillow void), Chunk 3 = s12-s16 (pillow burst, cab, rage, sirens, GUILTY lineup).
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {HERO, SIDE, REG_A, REG_B, REG_C, HERO_FIT, SIDE_FIT, REG_FIT} from './cast';
import {BARTENDER_P, MIKE_BAR_P, MIKE_THUMB_P, MIKE_STOOL_P, SEAT_H, REG_P, MIKE_WALK_FROM, MIKE_WALK_PER_FRAME, ROOM, TABLE_D, PUB, BARMAN_POUR_P, REG_AWAY, MIKE_DRINK_P, MIKE_DOOR_X, MIKE_ENTER_Z, S13_CUT, MIKE_BACK_X0, MIKE_BACK_PER_FRAME, ROOM_SEAT_X, ROOM_SEAT_Z} from './layout';
import {SHOT_START as S0, SHOT_REAL as R0} from './timeline';
import {PUNCH} from './takes';
export {TOTAL, shotAt};
/** one tray glass: fill 0..1 and its liquid (amber whiskey / green antifreeze) */
export type GlassS = {fill: number; green: boolean};
export type Story = {thumb?: boolean; analogy?: boolean; cat?: boolean; shifted?: boolean; set?: 'B' | 'D' | 'V'; hook?: boolean;
  policy?: 0 | 1 | 2; tab?: number; glasses?: boolean;
  /** s06: local frame of the pour (jug tilts over each tray glass); later shots: jug stands at JUG_REST */
  pour?: number; jugRest?: boolean; tray?: GlassS[];
  /** s08: door swing 0..1 + Mike's x (the starburst follows him); s09: 0 turpentine / 1 sardines / 2 rat poison; s11: local frame of the cutaway */
  door?: number; mikeX?: number; montage?: 0 | 1 | 2; voidLf?: number;
  /** s13: local frame while the street / cab shot is up (undefined = the pub); s15: police sirens sweeping; s16: handcuffs on the 4 seated conspirators */
  note?: number; noteX?: number; street?: number; siren?: boolean; cuffs?: number; doorOut?: boolean};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};
const mike = (rest: Partial<PersonP>): PersonP => ({who: HERO, ...HERO_FIT, p: MIKE_BAR_P, view: 'front', seed: 1, stride: 1.2, ...rest});
const barman = (rest: Partial<PersonP>): PersonP => ({who: SIDE, ...SIDE_FIT, p: BARTENDER_P, view: 'front', seed: 2, ...rest});
const reg = (i: 0 | 1 | 2, rest: Partial<PersonP>): PersonP => ({who: [REG_A, REG_B, REG_C][i], ...REG_FIT, p: REG_P[i], view: 'front', seed: 3 + i, ...rest});
/** Mike sits on the stool, legs dangling (sitDangle) */
const mikeSit = (rest: Partial<PersonP>): PersonP => mike({p: MIKE_STOOL_P, act: 'sitDangle', seatH: SEAT_H, view: 'side', dir: -1, ...rest});
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ROOM_SHOTS = ['s16'];   // ending: InterviewRoom v3
/** y of the handcuffs in front of a seated conspirator (holdProp hands, chest height) */
export const CUFF_Y = 1.0;
const sstep = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
/** s06: glass i is swapped (amber -> empty -> green, filling) when the stream reaches it: lf 14 / 32 / 50 */
export const POUR_AT = (i: number) => 14 + 18 * i;
const trayPour = (lf: number): GlassS[] => [0, 1, 2].map((i) => lf < POUR_AT(i) ? {fill: 0.8, green: false} : {fill: 0.9 * cl((lf - POUR_AT(i)) / 12), green: true});
const trayEmpty: GlassS[] = [0, 1, 2].map(() => ({fill: 0, green: true}));
/** s07: Mike slams the three shots at lf 8 / 20 / 32 */
const traySlam = (lf: number): GlassS[] => [0, 1, 2].map((i) => ({fill: lf < 8 + 12 * i ? 0.9 : 0, green: true}));
const GAZE_MIKE: [number, number, number] = [MIKE_STOOL_P[0], 1.2, MIKE_STOOL_P[2]];
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], S: Story = {set: ROOM_SHOTS.includes(s.name) ? 'D' : 'B'};
  if (f < 0.5) {                                              // frame 0 visual shock: grinning Mike beside the glowing ANTIFREEZE jug + RAT POISON bottle (set.tsx TH)
    S.thumb = true;
    P.push(mike({p: MIKE_THUMB_P, act: 'present', expr: 'grin', lf: 30, gaze: 'cam'}));
  } else switch (s.name) {
    case 's01':                                               // hook: grinning Mike behind the jug + poison on the bar; the "another round" crash zoom + shock lines
      S.hook = true;
      P.push(mike({...seq(lf, [[0, 'idle', 'grin'], [24, 'present', 'grin']]), punch: PUNCH.hook, gaze: 'cam'})); break;
    case 's02': {                                             // bartender + 3 regulars huddled over the policy; viewer (bartender) turns his back for the povProp OTS
      S.policy = f >= S0.s02 + 74 ? (f >= S0.s02 + 112 ? 2 : 1) : 0;
      const ots = lf >= 78;                                    // povProp OTS from the word "life" on (takes.ts)
      P.push(barman({...seq(lf, [[0, 'talk', 'smug'], [60, 'present', 'smirk']]), view: ots ? 'back' : 'front', gaze: ots ? undefined : 'cam'}));
      P.push(reg(0, {...seq(lf, [[0, 'idle', 'smirk'], [40, 'think', 'smug']]), gaze: [PUB + 0.1, 1.0, 3.2]}));
      P.push(reg(1, {...seq(lf, [[0, 'cross', 'smug'], [60, 'point', 'grin']]), gaze: [PUB + 0.1, 1.0, 3.2]}));
      P.push(reg(2, {...seq(lf, [[0, 'idle', 'smug'], [50, 'chin', 'smirk']]), gaze: [PUB + 0.1, 1.0, 3.2]})); break;
    }
    case 's03': {                                             // whip to Mike on the stool; the bartender slides the UNLIMITED TAB card along the bar to him
      S.tab = cl((lf - 26) / 22);
      P.push(mikeSit({...seq(lf, [[0, 'sitDangle', 'grin']]), gaze: [PUB + 0.6, 1.1, 3.4]}));
      P.push(barman({p: [PUB + 0.4, 0, 1.95], ...seq(lf, [[0, 'present', 'smug'], [26, 'point', 'smirk']]), gaze: [PUB + 1.1, 1.3, 4.2]})); break;
    }
    case 's04': {                                             // Mike hopWalks out whistling past the stacked empty glasses; the Dark Blue Cat watches from the top shelf
      S.cat = true; S.glasses = true;
      const x = MIKE_WALK_FROM[0] - MIKE_WALK_PER_FRAME * lf;
      S.note = lf; S.noteX = x;
      P.push(mike({p: [x, 0, MIKE_WALK_FROM[2]], view: 'side', dir: -1, act: 'walk', expr: 'happy', pace: 1.5, gaze: undefined})); break;
    }
    case 's05':                                               // crashZoom on the bartender's shocked face: "it had tenure" (Joke 1)
      S.glasses = true;
      P.push(barman({p: [PUB + 0.1, 0, 1.95], ...seq(lf, [[0, 'idle', 'worried'], [PUN_LF, 'panic', 'shock']]), punch: PUNCH.joke1,
        fx: {k: 'sweatDrop', at: PUNCH.joke1, dur: 60}, tremble: 1, gaze: 'cam'})); break;
    case 's06': {                                             // the bartender pours bright green antifreeze into the tray glasses (povProp close-up, takes.ts)
      S.pour = lf; S.tray = trayPour(lf);
      P.push(barman({p: BARMAN_POUR_P, ...seq(lf, [[0, 'idle', 'smug'], [10, 'present', 'smirk']]), gaze: 'cam'}));
      REG_AWAY.forEach((p, i) => P.push(reg(i as 0 | 1 | 2, {p, ...seq(lf, [[0, 'idle', 'smug'], [30 + 8 * i, 'chin', 'smirk']]), gaze: [PUB + 1.8, 1.0, 3.5]})));
      break;
    }
    case 's07': {                                             // Mike slams the shots, goes limp and drops flat (lieDown + camShake in takes.ts)
      S.jugRest = true; S.tray = traySlam(lf); S.glasses = false;
      const down = lf >= 50;
      P.push(mike({p: MIKE_DRINK_P, ...seq(lf, [[0, 'idle', 'happy'], [6, 'cheer', 'happy'], [44, 'slump', 'tired']]), ...(down ? {act: 'lieDown' as const, expr: 'closed' as const, dir: -1 as const, lf: lf - 50, from: undefined, k: undefined} : {}), gaze: down ? undefined : 'cam'}));
      P.push(barman({p: [PUB + 2.2, 0, 2.4], ...seq(lf, [[0, 'present', 'smirk'], [50, 'cross', 'worried']]), gaze: 'cam'}));
      REG_AWAY.forEach((p, i) => P.push(reg(i as 0 | 1 | 2, {p, ...seq(lf, [[0, 'chin', 'smirk'], [50, 'point', 'surprised']]), gaze: [MIKE_DRINK_P[0], 0.8, MIKE_DRINK_P[2]]})));
      break;
    }
    case 's08': {                                             // noon: the door swings open, Mike hopWalks in beaming; the bartender gets the shock lines
      S.jugRest = true; S.tray = trayEmpty; S.door = sstep(lf / 9);
      const x = MIKE_DOOR_X + MIKE_WALK_PER_FRAME * Math.max(0, lf - 9);
      S.mikeX = x;
      if (lf >= 9) P.push(mike({p: [x, 0, MIKE_ENTER_Z], view: 'side', dir: 1, act: 'walk', expr: 'happy', pace: 1.5, gaze: undefined}));
      const hit = S0.s08 + 40;
      P.push(barman({p: BARTENDER_P, ...seq(lf, [[0, 'idle', 'worried'], [40, 'panic', 'surprised']]), punch: hit, fx: {k: 'shockLines', at: hit, dur: 40}, gaze: 'cam'}));
      REG_AWAY.forEach((p, i) => P.push(reg(i as 0 | 1 | 2, {p, ...seq(lf, [[0, 'idle', 'worried'], [40, 'panic', 'surprised']]), gaze: [MIKE_DOOR_X + 1, 1.4, MIKE_ENTER_Z]})));
      break;
    }
    case 's09': {                                             // NOIR montage: TURPENTINE jug -> rotten sardines (green stink) -> RAT POISON shaker; Mike grins behind it
      S.jugRest = true; S.tray = trayEmpty; S.shifted = true; S.montage = lf < 38 ? 0 : lf < 72 ? 1 : 2;
      P.push(mike({p: MIKE_BAR_P, ...seq(lf, [[0, 'idle', 'happy']]), gaze: 'cam'}));
      break;
    }
    case 's10': {                                             // unfazed Mike wipes his mouth; the 4 conspirators stare in horror (sweatDrop + tremble)
      S.jugRest = true; S.tray = trayEmpty; S.shifted = true;
      const fx = {k: 'sweatDrop' as const, at: S0.s10 + 2, dur: 43};
      P.push(mikeSit({...seq(lf, [[0, 'sitDangle', 'smug'], [10, 'chin', 'smug']]), gaze: 'cam'}));
      P.push(barman({p: [PUB + 2.0, 0, 2.0], ...seq(lf, [[0, 'panic', 'surprised']]), fx, tremble: 1.2, gaze: GAZE_MIKE}));
      REG_AWAY.forEach((p, i) => P.push(reg(i as 0 | 1 | 2, {p, ...seq(lf, [[0, 'panic', 'surprised']]), fx, tremble: 1 + 0.2 * i, gaze: GAZE_MIKE})));
      break;
    }
    case 's11': case 's12':                                   // ~0:35 ANALOGY (s11-s12): a standalone void (no pub, no people) with the brick phone + pillow (set.tsx VoidScene); the pillow bursts on 'pillow broke first'
      S.set = 'V'; S.analogy = true; S.voidLf = f - S0.s11; S.shifted = true; break;
    case 's13': {                                             // 1930s cab headlights flash + camShake outside the pub (Mike's POV), then Mike hop-walks back in with ONE bandage
      S.shifted = true; S.jugRest = true; S.tray = trayEmpty;
      if (lf < S13_CUT) { S.street = lf; break; }
      S.door = 1; S.doorOut = true;
      const x = MIKE_BACK_X0 + MIKE_BACK_PER_FRAME * (lf - S13_CUT);
      S.mikeX = x;
      P.push(mike({p: [x, 0, MIKE_ENTER_Z], view: 'side', dir: 1, act: 'walk', expr: 'happy', pace: 1.9, fx: 'bandage', punch: S0.s13 + 38, gaze: undefined}));
      P.push(barman({p: BARTENDER_P, ...seq(lf, [[0, 'idle', 'worried']]), gaze: [x, 1.4, MIKE_ENTER_Z]}));
      REG_AWAY.forEach((p, i) => P.push(reg(i as 0 | 1 | 2, {p, ...seq(lf, [[0, 'idle', 'worried']]), gaze: [x, 1.4, MIKE_ENTER_Z]})));
      break;
    }
    case 's14':                                               // Joke 2 setup: the bartender sees him walk out of the hospital: redFace + steaming ears, crashZoom on 'hospital'
      S.shifted = true; S.jugRest = true; S.tray = trayEmpty; S.glasses = true;
      P.push(barman({p: BARTENDER_P, ...seq(lf, [[0, 'idle', 'worried'], [40, 'point', 'worried']]), tremble: 0.6, gaze: 'cam'})); break;
    case 's15': {                                             // 'a loyalty card': the 4 conspirators panic as police sirens (red / blue) sweep across the pub (Mike is out of frame)
      S.shifted = true; S.jugRest = true; S.tray = trayEmpty; S.glasses = true; S.siren = true;
      const hit = PUNCH.joke2, on = S0.s15 + 12, pan = hit + 4;   // rage on 'loyalty card' (hit); the 4 panic right after, sirens already sweeping
      P.push(barman({p: [PUB + 2.0, 0, 2.0], ...seq(lf, [[0, 'idle', 'worried'], [hit - S0.s15 - 4, 'point', 'angry'], [pan - S0.s15 + 6, 'panic', 'surprised']]), fx: [{k: 'redFace', at: hit - 4}, {k: 'steamEars', at: hit}, {k: 'sweatDrop', at: pan + 6}], tremble: 1.3, punch: hit, gaze: 'cam'}));
      REG_AWAY.forEach((p, i) => P.push(reg(i as 0 | 1 | 2, {p, ...seq(lf, [[0, 'idle', 'worried'], [pan - S0.s15 + 2 * i, 'panic', 'surprised']]), fx: [{k: 'sweatDrop', at: pan + 2 * i}, {k: 'shockLines', at: pan + 3 + 2 * i, dur: 40}], tremble: 1.4 + 0.3 * i, punch: hit + 2 * (i + 1), gaze: [MIKE_DOOR_X, 1.4, MIKE_ENTER_Z]})));
      break;
    }
    case 's16': {                                             // InterviewRoom v3: the 4 conspirators sit in a row in handcuffs (sitDangle legs + holdProp hands) under the harsh lamp; GUILTY slams at 'badly'
      S.cuffs = 1;
      const row: [PersonP['who'], 0 | 1 | 2 | 3][] = [[SIDE, 0], [REG_A, 1], [REG_B, 2], [REG_C, 3]], exprs = ['sad', 'worried', 'tired', 'sad'] as const;
      row.forEach(([who, i]) => P.push({who, ...(who === SIDE ? SIDE_FIT : REG_FIT), p: [ROOM + ROOM_SEAT_X[i], 0, ROOM_SEAT_Z], view: 'front', seed: 2 + i, ...seq(lf, [[0, 'holdProp', exprs[i]]]), legs: 'sitDangle',
        punch: PUNCH.twist + i, fx: i % 2 ? undefined : {k: 'sweatDrop', at: S0.s16 + 6 + 5 * i, dur: 70}, tremble: i % 2 ? 0 : 0.8, gaze: 'cam'}));
      break;
    }
    default:                                                  // placeholder for Chunks 2-3: Mike on the stool, bartender behind the bar
      S.glasses = true; S.shifted = true; S.jugRest = true; S.tray = trayEmpty; if (s.name === 's14' || s.name === 's13') S.glasses = false;
      P.push(mikeSit({...seq(lf, [[0, 'sitDangle', 'grin']]), gaze: 'cam'}));
      P.push(barman({p: [PUB + 0.8, 0, 1.95], act: 'idle', expr: 'worried', gaze: 'cam'}));
  }
  if (f >= S0.s09) S.shifted = true;
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9 + f / 30 / 120, nStoryCars: 0, story: S};
}
const PUN_LF = PUNCH.joke1 - S0.s05;   // local frame of "tenure" inside s05
void R0;
