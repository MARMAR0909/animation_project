// Short #7 staging (1904 marathon): who / what is where per frame. Every value is a pure function of `f` (no Math.random, Date, clocks).
// Chunk 2 = shots s01-s10 (0:00-0:30). s11+ still fall through to the placeholder default.
//   s01-s03 hook & stakes | s04-s05 organizer + one water station (blue cat on the fence in s05) | s06-s08 escalation 1 | s09-s10 escalation 2 (dogs + "finished ninth")
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {HERO, SIDE, HERO_FIT, SIDE_FIT, SAFR, SAFR_FIT, TRAINER1, TRAINER1_FIT, TRAINER2, TRAINER2_FIT, ORGANIZER, ORGANIZER_FIT} from './cast';
import {HERO_P, SIDE_P, TABLE_P, APPLES_P, CAR_Z, MOWER_P, FINISH_X, CARRY_Z, FINAL_P} from './layout';
import {ANALOGY, BLUE_CAT, LIGHT_SHIFT, SHOT_START} from './timeline';
export {TOTAL, shotAt};
type V3 = [number, number, number];
export type Story = {dogs?: boolean; medal?: boolean; thumb?: boolean; analogy?: boolean; cat?: boolean; shifted?: boolean;
  mile?: boolean; claim?: number; cord?: number; pour?: 'poison' | 'egg'; tape?: number; medalAt?: V3; medalDrop?: number; chaos?: boolean;
  held?: V3; car?: V3; dogsP?: V3[]; organizer?: V3; zzz?: V3; dust?: V3; crate?: V3};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};
const hero = (rest: Partial<PersonP>): PersonP => ({who: HERO, ...HERO_FIT, p: HERO_P, view: 'front', seed: 1, ...rest});
const side = (rest: Partial<PersonP>): PersonP => ({who: SIDE, ...SIDE_FIT, p: SIDE_P, view: 'front', dir: -1, seed: 2, ...rest});
const safr = (rest: Partial<PersonP>): PersonP => ({who: SAFR, ...SAFR_FIT, p: SIDE_P, view: 'side', dir: 1, seed: 3, ...rest});
const tr1 = (rest: Partial<PersonP>): PersonP => ({who: TRAINER1, ...TRAINER1_FIT, p: SIDE_P, view: 'side', dir: 1, seed: 4, ...rest});
const tr2 = (rest: Partial<PersonP>): PersonP => ({who: TRAINER2, ...TRAINER2_FIT, p: SIDE_P, view: 'side', dir: 1, seed: 5, ...rest});
const org = (rest: Partial<PersonP>): PersonP => ({who: ORGANIZER, ...ORGANIZER_FIT, p: SIDE_P, view: 'side', dir: 1, seed: 6, ...rest});
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const sstep = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
/** s17-s18: x of the carried Hicks (crosses the chalk line at CROSS_F, then slows to the closing tableau) */
export const carryX = (f: number) => f < SHOT_START.s18 ? 5.9 + (f - SHOT_START.s17) * 0.034 : 5.9 + 105 * 0.034 + (f - SHOT_START.s18) * 0.0063;
export const CROSS_F = SHOT_START.s17 + Math.ceil((FINISH_X - 5.9) / 0.034);

// ---- s02-s03 crowd: 20 runners (Hicks is #7); six drop (staggered, thud on "Only fourteen") so exactly 14 stay on their feet ----
const CROWD = Array.from({length: 20}, (_, k) => ({x0: -4.0 + (k % 5) * 1.45, z: 7.2 + Math.floor(k / 5) * 1.05}));
const DROPS = [1, 4, 9, 12, 15, 18];
const CROWD_F0 = SHOT_START.s02;
/** s01: Hicks staggers toward the finish arch carrying the bottle + flask (hand-offset matches the frame-0 thumbnail). */
export const hicksS01 = (f: number): V3 => [HERO_P[0] + Math.max(0, f - 1) * 0.04, 0, HERO_P[2] + Math.sin(f * 0.07) * 0.08];

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], Mt: MeterP[] = [], S: Story = {};
  if (f < 0.5) {                                              // SLOT 1: frame 0 thumbnail: hero mid-reaction beside the absurd prop (set.tsx ShockProp)
    S.thumb = true;
    P.push(hero({act: 'hold', expr: 'surprised', lf: 30, gaze: 'cam'}));
  } else switch (s.name) {
    case 's01': {                                             // Hicks stumbling toward the finish, clutching RAT POISON + brandy
      const p = hicksS01(f);
      S.held = p;
      P.push(hero({p, view: 'side', dir: 1, act: 'tiredWalk', expr: 'worried', pace: 1.7, lf, gaze: undefined}));
      break;
    }
    case 's02': case 's03': {                                 // wide crowd in 90-degree heat, then six collapse
      const u = f - CROWD_F0;
      CROWD.forEach((c, k) => {
        const di = DROPS.indexOf(k), dropU = di >= 0 ? 78 + di * 6 : 1e9, uu = Math.min(u, dropU, 60);
        const common: Partial<PersonP> = {p: [c.x0 + 0.02 * uu, 0, c.z], bg: true, pace: 1.1 + (k % 3) * 0.14, seed: 10 + k, sweat: true,
          ...seq(u, [[0, 'tiredWalk', k % 2 ? 'tired' : 'worried'], [dropU, 'slump', 'sad']])};
        P.push(k === 7 ? hero({...common, bg: false, view: 'side', dir: 1, sweat: true, gaze: undefined}) : (k % 2 ? safr({...common, who: SAFR}) : side({...common, view: 'side', dir: 1})));
      });
      break;
    }
    case 's04': {                                             // organizer: clipboard + stopwatch, left of the one water table
      const p: V3 = [TABLE_P[0] - 1.6, 0, TABLE_P[2] + 0.85];
      S.organizer = p;
      P.push(org({p, dir: 1, ...seq(lf, [[0, 'talk', 'smug'], [50, 'point', 'proud']]), gaze: undefined}));
      break;
    }
    case 's05': {                                             // one water station; a thirsty runner; the blue cat sits on the fence (BLUE_CAT)
      const p: V3 = [TABLE_P[0] - 1.6, 0, TABLE_P[2] + 0.85];
      S.organizer = p; S.cat = s.name === BLUE_CAT.shot;
      P.push(org({p, dir: 1, ...seq(lf, [[0, 'point', 'proud'], [60, 'talk', 'smug']]), gaze: undefined}));
      P.push(side({p: [TABLE_P[0] + 0.1, 0, TABLE_P[2] + 1.05], view: 'side', dir: -1, ...seq(lf, [[0, 'tiredWalk', 'tired'], [30, 'tired', 'sad']]), sweat: true, seed: 7, gaze: undefined}));
      P.push(safr({p: [TABLE_P[0] + 1.3, 0, TABLE_P[2] + 1.3], dir: -1, ...seq(lf, [[0, 'tiredWalk', 'worried'], [45, 'tired', 'sad']]), sweat: true, pace: 1.0, gaze: undefined}));
      break;
    }
    case 's06': {                                             // open-top pace car with a seated driver, dust, a coughing runner behind
      const cx = -8 + lf * 0.11, car: V3 = [cx, 0, CAR_Z];
      S.car = car; S.dust = car;
      P.push(tr2({p: [cx - 0.6, 0.4, CAR_Z], sit: true, inCar: true, view: 'side', dir: 1, act: 'idle', expr: 'smug', gaze: undefined}));
      P.push(side({p: [cx - 4.4, 0, CAR_Z - 1.1], view: 'side', dir: 1, ...seq(lf, [[0, 'tiredWalk', 'sad']]), sweat: true, pace: 1.2, gaze: undefined}));
      break;
    }
    case 's07': {                                             // a runner collapses; the trainer rushes in
      const w = Math.min(lf, 30), cx = -8 + (s.lf + 70) * 0.11;
      S.car = f < 700 && cx < 18 ? [cx, 0, CAR_Z] : undefined; S.dust = S.car;
      P.push(safr({p: [-3.2 + w * 0.035, 0, 8.3], ...seq(lf, [[0, 'tiredWalk', 'tired'], [30, 'slump', 'sad']]), sweat: true, gaze: undefined}));
      P.push(tr1({p: [lerp(2.8, 0.2, (lf - 18) / 40), 0, 8.6], dir: -1, ...seq(lf, [[0, 'idle', 'surprised'], [18, 'walk', 'worried']]), pace: 2.6, gaze: undefined}));
      break;
    }
    case 's08': {                                             // another runner naps beside the rotten apple pile
      const p: V3 = [APPLES_P[0] - 0.8, 0, APPLES_P[2] + 0.85];
      S.zzz = [p[0] + 0.1, 1.5, p[2]]; S.crate = p;
      P.push(side({p, sit: true, view: 'side', dir: -1, ...seq(lf, [[0, 'tired', 'tired'], [18, 'slump', 'closed']]), gaze: undefined, sweat: false, seed: 8}));
      break;
    }
    case 's09': {                                             // South African runner sprints off-course, 3 wild dogs on his heels
      const x = lerp(6.4, -2.6, lf / s.len), z = lerp(8.2, 11.1, lf / s.len);
      P.push(safr({p: [x, 0, z], view: 'side', dir: -1, act: 'walk', expr: 'surprised', pace: 3.3, lf, sweat: true, gaze: undefined}));
      S.dogsP = [0, 1, 2].map((i): V3 => [x + 2.1 + i * 0.75 + Math.sin(f * 0.4 + i) * 0.12, 0, z - 0.45 + i * 0.5]); S.dogs = true;
      break;
    }
    case 's10': {                                             // "finished ninth" smug beat, then tenth place shuffles in
      P.push(safr({p: [3.0, 0, 8.1], view: 'front', dir: -1, ...seq(lf, [[0, 'proud', 'smug'], [60, 'shrug', 'smirk']]), sweat: true, gaze: 'cam'}));
      const x = lerp(10.2, 6.1, (lf - 40) / 68);
      P.push(side({p: [x, 0, 7.3], view: 'side', dir: -1, ...seq(lf, [[0, 'tiredWalk', 'sad']]), pace: 0.8, sweat: true, seed: 9, gaze: undefined}));
      break;
    }
    case 's11': {                                             // LIGHT_SHIFT cut: Lorz quits at the MILE 9 marker (heat-haze grade starts here)
      const x = lerp(-1.6, 1.0, lf / 30);
      S.mile = true;
      P.push(side({p: [x, 0, 7.3], view: 'side', dir: 1, ...seq(lf, [[0, 'tiredWalk', 'tired'], [30, 'slump', 'sad'], [52, 'shrug', 'smirk']]), sweat: true, pace: 1.1, gaze: undefined}));
      break;
    }
    case 's12': {                                             // hitches a ride in the open pace car, heads for the stadium
      const cx = -2.5 + lf * 0.14, car: V3 = [cx, 0, CAR_Z];
      S.car = car; S.dust = car;
      P.push(side({p: [cx - 0.6, 0.4, CAR_Z], sit: true, inCar: true, view: 'side', dir: 1, ...seq(lf, [[0, 'idle', 'smug'], [55, 'cheer', 'happy']]), gaze: undefined}));
      break;
    }
    case 's13': {                                             // "WINNER" board gets slammed with REVOKED; Hicks staggers in behind
      S.claim = SHOT_START.s13 + 5;
      P.push(side({p: [0.9, 0, 7.7], view: 'front', dir: -1, ...seq(lf, [[0, 'cheer', 'happy'], [14, 'shrug', 'worried']]), gaze: 'cam'}));
      P.push(hero({p: [lerp(-3.4, -2.2, lf / s.len), 0, 8.9], view: 'side', dir: 1, act: 'tiredWalk', expr: 'tired', pace: 1.5, lf, sweat: true, gaze: undefined}));
      break;
    }
    case 's14': case 's15': {                                 // ANALOGY: trainers start the "ATHLETE" mower + pour poison, then egg whites into the tank
      S.analogy = true;
      const vis = f >= ANALOGY.from + 8;
      const yank = ((f - ANALOGY.from) % 24) / 24, pull = Math.max(0, Math.sin(Math.min(1, yank / 0.5) * Math.PI)) * (yank < 0.5 ? 1 : 0);
      S.cord = pull; S.pour = s.name === 's14' ? 'poison' : 'egg';
      if (vis) {
        P.push(tr1({p: [-4.1 - 0.75 * pull, 0, MOWER_P[2] + 0.1], view: 'side', dir: 1, act: 'hold', expr: 'angry', lf, gaze: undefined, sweat: true}));   // hands follow the yanked cord handle (cordEnd)
        P.push(tr2({p: [-2.85, 0, MOWER_P[2] - 0.55], view: 'front', dir: 1, act: 'cheer', expr: 'smug', lf, gaze: 'cam'}));   // arms up, bottle / bowl tipped over the tank
      }
      break;
    }
    case 's16': {                                             // "Hicks couldn't stand": he sags at the line, the trainers rush in
      const x = lerp(5.0, 5.9, lf / 30);
      P.push(hero({p: [x, 0, CARRY_Z], view: 'side', dir: 1, ...seq(lf, [[0, 'tiredWalk', 'tired'], [32, 'slump', 'sad']]), pace: 1.1, sweat: true, gaze: undefined}));
      const a = Math.min(1, lf / 46);
      P.push(tr1({p: [lerp(2.6, 5.05, a), 0, CARRY_Z + 0.45], view: 'side', dir: 1, act: a < 1 ? 'walk' : 'idle', expr: 'worried', pace: 2.8, gaze: undefined}));
      P.push(tr2({p: [lerp(1.4, 6.75, a), 0, CARRY_Z - 0.45], view: 'side', dir: 1, act: a < 1 ? 'walk' : 'idle', expr: 'worried', pace: 2.8, gaze: undefined}));
      S.tape = CROSS_F;
      break;
    }
    case 's17': case 's18': {                                 // carried across the line, legs pedalling in the air (tiredWalk at pace 6 = fast cycle)
      const hx = carryX(f);
      S.tape = CROSS_F;
      const lowered = s.name === 's18' ? sstep((lf - 40) / 16) : 0;
      P.push(hero({p: [hx, 0.3 * (1 - lowered), CARRY_Z], view: 'side', dir: 1, act: 'tiredWalk', expr: lowered > 0.5 ? 'tired' : 'shock', pace: 6.0 * (1 - lowered * 0.9), lf, sweat: true, gaze: undefined}));
      P.push(tr1({p: [hx - 0.3, 0, CARRY_Z + 0.32], view: 'side', dir: 1, act: lowered > 0.5 ? 'idle' : 'walk', expr: 'angry', pace: 1.6, gaze: undefined}));
      P.push(tr2({p: [hx + 0.3, 0, CARRY_Z - 0.3], view: 'side', dir: 1, act: lowered > 0.5 ? 'idle' : 'walk', expr: 'angry', pace: 1.6, gaze: undefined}));
      if (s.name === 's18') { const d = sstep((lf - 4) / 22); S.medalAt = [hx + 0.02, lerp(2.4, 0.55, d) + 0.3 * (1 - lowered), CARRY_Z + 0.14]; S.medalDrop = d; }
      break;
    }
    case 's19': case 's20': {                                 // closing tableau: gold medal on an exhausted Hicks, trainers flank, the "chaos" on the ground
      const [fx, , fz] = FINAL_P;
      P.push(hero({p: FINAL_P, view: 'front', dir: 1, ...seq(lf, [[0, 'tired', 'tired'], [s.name === 's19' ? 26 : 12, 'tired', 'happy']]), gaze: 'cam'}));
      P.push(tr1({p: [fx - 1.0, 0, fz + 0.05], view: 'front', dir: 1, ...seq(lf, [[0, 'idle', 'proud'], [10, 'proud', 'smug']]), gaze: 'cam'}));
      P.push(tr2({p: [fx + 1.0, 0, fz + 0.05], view: 'front', dir: 1, ...seq(lf, [[0, 'idle', 'happy'], [10, 'cheer', 'happy']]), gaze: 'cam'}));
      S.medalAt = [fx, 0.55, fz + 0.14]; S.medalDrop = 1;
      S.chaos = s.name === 's20';
      break;
    }
    default: {
      P.push(hero({...seq(lf, [[0, 'idle', 'happy'], [25, 'present', 'proud']]), gaze: 'cam'}));
    }
  }
  if (f >= LIGHT_SHIFT.frame) S.shifted = true;                       // SLOT 5 (mirror of LIGHT_SHIFT, for set props that change colour after the turn)
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: [], meters: Mt, things: {}, clock: 9 + f / 30 / 120, nStoryCars: 0, story: S};
}






