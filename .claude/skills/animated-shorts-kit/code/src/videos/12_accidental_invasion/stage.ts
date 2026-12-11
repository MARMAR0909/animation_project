// Short #12 staging. frame 0 + s01-s20.
// Chunks 2-4 staged s01-s20. Pure function of `f`.
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze, autoListen} from '../../engine/core/staging';
import type {PersonP} from '../../engine/chars/rig';
import {beats, REACT, type Beat} from '../../engine/chars/acting';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {Who} from '../../engine/chars/charparts';
import {HERO, INF, VILLAGER, VET, FIT} from './cast';
import {VILLAGER_P, VET_P, LT_MAP, MAP2, MAP2_TOUCH, LOOP_END, loopMarch, ROOM, F0_P, F0_HANDL, F0_MAP, MAP_P, FLAG, SENTRY, march, torchAt, beamAt, doorAngle, knobAt} from './layout';
import {PUNCH} from './cues';
import {BLUE_CAT, ANALOGY} from './timeline';
export {TOTAL, shotAt};
export type Story = {thumb?: boolean; room?: boolean; cat?: boolean; morning?: boolean; stump?: boolean; rainAt?: [number, number, number];
  /** heavier rain (s07); crowd key into CROWDS; torch = index of the bearer, hand point and beam target */
  heavy?: boolean; /** rain strength 0..1 (s12: it clears) */ rain?: number; /** s13-s14: the neighbour's door open angle */ door?: number; crowd?: string; /** s15 about-turn frame; s20 loop clock for crowd + rain */ turnAt?: number; loopF?: number; /** s18-s19 map stand; s15-s17 deck chair */ map2?: boolean; chair?: boolean; torch?: {i: number; hold: [number, number, number]; beam: [number, number, number]}};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};
type V3 = [number, number, number];
const person = (who: Who, p: V3, seed: number, rest: Partial<PersonP>): PersonP => ({who, ...FIT, p, view: 'front', seed, ...rest});
/** s15-s17 deck chair lounge: side view, thighs forward on the canvas, shins kicked out in front (no `sit`: see s15) */
const LOUNGE = {lL: [1.46, -1.12, 0, 0] as [number, number, number, number], lR: [1.4, -0.82, 0, 0] as [number, number, number, number]};
const MORNING = ['s12', 's15', 's16', 's17', 's18', 's19'];

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], Mt: MeterP[] = [], S: Story = {};
  const lt = (p: V3, rest: Partial<PersonP> = {}) => person(HERO, p, 1, {act: 'idle', ...rest});
  const inf = (p: V3, rest: Partial<PersonP> = {}) => person(INF, p, 2, {act: 'idle', expr: 'worried', ...rest});
  const t = f - lf;
  if (f < 0.5) {                                                   // frame 0 thumbnail: soaked lieutenant, hands solved onto compass + map
    S.thumb = true; S.rainAt = [F0_P[0], 0, F0_P[2] - 0.5];
    P.push(lt(F0_P, {expr: 'surprised', brows: 'worried', gaze: 'cam', beats: beats(0, [[-20, {reachL: F0_HANDL, reachR: F0_MAP, grab: true, look: 0}, {ease: 'cut'}]])}));
  } else {
    S.morning = MORNING.includes(s.name);
    if (s.name === BLUE_CAT.shot) S.cat = true;
    if ((ANALOGY.shots as readonly string[]).includes(s.name)) {     // s13-s14: the neighbour's living room
      const at = (frame: number) => frame - t;
      S.room = true;
      if (s.name === 's13') {   // opens the door (hand ON the knob while it swings), hops in, very sure it is his
        S.door = doorAngle(lf);
        const stepping = lf < 30, k = Math.min(1, lf / 30), x = ROOM.door[0] + 0.12, z = ROOM.door[2] - 0.2 + 0.78 * k;
        P.push(lt([x, 0, z], {act: stepping ? 'walk' : 'idle', view: 'front', pace: 1.4, expr: 'smug', gaze: stepping ? 'cam' : knobAt(S.door),
          beats: beats(t, [[-30, {reachL: knobAt(S.door), grab: true, look: 0, turn: 0}, {ease: 'cut'}],
            [at(PUNCH.every), 'handsOnHips', {expr: 'smug'}], [at(PUNCH.dark) - 3, 'thumbsUp', {expr: 'smirk', look: 0}]])}));
      } else {                  // s14: "yours"... then the couch
        S.door = doorAngle(999);
        P.push(lt(ROOM.hero, {expr: 'happy', gaze: f < PUNCH.until ? 'cam' : ROOM.couch, fx: {k: 'shockLines', at: PUNCH.couchEnd + 3, dur: 18}, punch: PUNCH.couchEnd + 3,
          beats: beats(t, [[0, 'handsOnHips', {expr: 'happy', ease: 'cut'}], [at(PUNCH.until), 'neutral', {look: -0.7, turn: -0.3, expr: 'neutral', d: 6}],
            [at(PUNCH.couchEnd) + 1, 'recoil', {d: 5, ant: 0.25, expr: 'shock', look: 0.5, turn: 0.2}], [at(PUNCH.couchEnd) + 14, 'coverMouth', {d: 7}]])}));
      }
    } else switch (s.name) {
      case 's01': case 's02': case 's03': case 's04': case 's05': case 's06': case 's07': {
        const n = s.name, M = march(n, lf), hold = torchAt(n, M.inf), at = (frame: number) => frame - t;
        // the torch bearer: right hand locked on the torch every frame (object keys keep it there while he reacts)
        const bearer = (rest: Partial<PersonP>, more: Beat[] = []) => inf(M.inf, {...rest, beats: beats(t, [[-30, {reachR: hold, grab: true, look: 0, turn: 0}, {ease: 'cut'}], ...more])});
        S.torch = {i: 1, hold, beam: beamAt(n, M.inf)}; S.rainAt = M.lt; if (n !== 's04' && n !== 's06') S.crowd = n;
        if (n === 's01') P.push(
          lt(M.lt, {act: 'walk', view: 'front', pace: 1.6, expr: 'smirk', gaze: 'cam', beats: beats(t, [[at(PUNCH.hook) - 5, 'fistsUp'], [at(PUNCH.accident), 'thumbsUp']]),
            fx: {k: 'shockLines', at: PUNCH.hook, dur: 20}}),
          bearer({act: 'walk', view: 'front', pace: 1.6}));
        else if (n === 's02') P.push(
          lt(M.lt, {act: 'walk', view: 'front', pace: 1.6, expr: 'smug', gaze: 'cam', punch: PUNCH.army, beats: beats(t, [[at(PUNCH.army) - 4, 'shrug', {expr: 'smug'}]])}),
          bearer({act: 'walk', view: 'front', pace: 1.6}));
        else if (n === 's03') { const stopped = f >= PUNCH.black; P.push(
          lt(M.lt, {act: stopped ? 'idle' : 'walk', view: 'front', pace: 1.4, expr: 'smug', gaze: 'cam',
            beats: beats(t, [[at(PUNCH.black), 'stop', {expr: 'surprised'}], [at(PUNCH.black) + 18, 'handsOnHips', {expr: 'smug'}]])}),
          bearer({act: stopped ? 'idle' : 'walk', view: 'front', pace: 1.4}, [[at(PUNCH.black) + 4, {lookY: 0.035, hd: 0.14, sh: 0.035, expr: 'surprised'}, {d: 6}]])); }
        else if (n === 's04') {
          // over his shoulder onto the map (back view, arms down: nothing crosses the map), then he turns to us: "a very confident man"
          S.stump = true; const turned = f >= PUNCH.confident;
          P.push(turned
            ? lt(M.lt, {view: 'front', expr: 'smug', gaze: 'cam', punch: PUNCH.man, beats: beats(t, [[at(PUNCH.confident), {aim: MAP_P, look: 0, turn: 0, expr: 'smug'}, {ease: 'cut'}], [at(PUNCH.man) - 2, 'thumbsUp', {expr: 'smug', look: 0}]])})
            : lt(M.lt, {view: 'back', expr: 'smug', gaze: MAP_P}),
            bearer({view: 'front', expr: 'worried', gaze: MAP_P}));
        } else if (n === 's05') P.push(
          lt(M.lt, {act: 'walk', view: 'side', dir: -1, pace: 1.8, expr: 'smug', beats: beats(t, [[at(PUNCH.shortcut) - 4, 'pointAt', {expr: 'smug'}]])}),
          bearer({act: 'walk', view: 'side', dir: -1, pace: 1.8}));
        else if (n === 's06') {
          S.crowd = undefined;
          P.push(
            lt(M.lt, {view: 'front', expr: 'smug', beats: beats(t, [[at(PUNCH.same) - 6, {aim: [-11, 1.2, -5.5], expr: 'smug'}, {d: 7}], [at(PUNCH.turn), 'neutral', {d: 4}],
              [at(PUNCH.turn) + 3, {aim: [-6, 1.2, -5.5], expr: 'smug'}, {d: 7}], [at(PUNCH.right) - 3, 'thumbsUp', {expr: 'smug', look: 0}]])}),
            bearer({view: 'front'}, [[at(PUNCH.same), {look: -0.85, turn: -0.35}, {d: 6}], [at(PUNCH.turn) + 4, {look: 0.85, turn: 0.35}, {d: 6}], [at(PUNCH.right) + 2, {look: 0.2, turn: 0.1, hd: 0.12, brow: 0.02}]]));
        } else {   // s07: faster hop-walk toward us, then stop: "more lost"
          const lost = f >= PUNCH.lost, w = {act: (lost ? 'idle' : 'walk') as PersonP['act'], view: 'front' as const, pace: 2.5, stride: 1.2};
          S.heavy = true;
          P.push(
            lt(M.lt, {...w, expr: 'smug', beats: beats(t, [[at(PUNCH.faster) - 6, 'fistsUp'], [at(PUNCH.lost) - 4, 'pointUp', {expr: 'smug', look: 0}]])}),
            bearer({...w, punch: PUNCH.lost, fx: {k: 'sweatDrop', at: PUNCH.lost}},
              [[at(PUNCH.lost), {aL: {ik: [0.26, 0.72], st: 1.3}, dzL: 0.2, hL: 'open', expr: 'worried', brow: 0.025}]]));
        }
        break;
      }
      case 's08': case 's09': case 's10': {
        const n = s.name, M = march(n, lf), at = (frame: number) => frame - t, hold = torchAt(n, M.inf);
        const bearer = (rest: Partial<PersonP>, more: Beat[] = []) => inf(M.inf, {...rest, beats: beats(t, [[-30, {reachR: hold, grab: true, look: 0, turn: 0}, {ease: 'cut'}], ...more])});
        S.crowd = n; S.rainAt = M.lt;
        if (n === 's08') {   // looks left, looks right, peers into the distance: straight over the stone at his feet
          const walking = lf < 29;
          S.torch = {i: 1, hold, beam: [M.inf[0] + 1.2 + Math.min(1, lf / 100) * 3.4, 0.9, M.inf[2] - 0.6]};
          P.push(
            lt(M.lt, {act: walking ? 'walk' : 'idle', view: walking ? 'side' : 'front', dir: 1, pace: 1.5, expr: 'smug',
              beats: walking ? undefined : beats(t, [[at(PUNCH.fence) - 3, {aim: [3.5, 1.1, -2], expr: 'smug'}, {d: 7}], [at(PUNCH.wall) - 4, 'neutral', {d: 4}],
                [at(PUNCH.wall) - 1, {aim: [12, 1.1, -2], expr: 'smug'}, {d: 7}], [at(PUNCH.sign) - 2, 'salute', {expr: 'smug', look: 0.8, turn: 0.35, lookY: 0.015}],
                [at(PUNCH.see) - 2, 'shrug', {expr: 'smug', look: 0}]])}),
            bearer({act: walking ? 'walk' : 'idle', view: walking ? 'side' : 'front', dir: 1, pace: 1.5}));
        } else if (n === 's09') {   // boots over the line
          S.torch = {i: 1, hold, beam: beamAt('s07', M.inf)};
          P.push(lt(M.lt, {act: 'walk', view: 'side', dir: 1, pace: 2, stride: 1.2, expr: 'smug'}),
            bearer({act: 'walk', view: 'side', dir: 1, pace: 2, stride: 1.2}));
        } else {                    // s10: a mile and a half later... houses
          const walking = f < PUNCH.houses;
          S.torch = {i: 1, hold, beam: beamAt(n, M.inf)};
          P.push(
            lt(M.lt, {act: walking ? 'walk' : 'idle', view: walking ? 'side' : 'front', dir: 1, pace: 1.7, expr: 'smug', gaze: walking ? undefined : 'cam',
              beats: beats(t, [[at(PUNCH.houses), {aim: [25.6, 1.9, -2.2], expr: 'happy', look: 0}], [at(PUNCH.houses) + 14, 'fistsUp', {expr: 'grin'}]])}),
            bearer({act: walking ? 'walk' : 'idle', view: walking ? 'side' : 'front', dir: 1, pace: 1.7}, [[at(PUNCH.houses) + 6, {lookY: 0.03, look: 0.8, turn: 0.25, brow: 0.02}]]));
        }
        break;
      }
      case 's11': {   // camera is on the flag; the whip lands on him as it sinks in
        const at = (frame: number) => frame - t, p: V3 = [23.7, 0, 1.0];
        S.rainAt = p;
        P.push(lt(p, {expr: 'happy', gaze: f < PUNCH.wrong - 3 ? [FLAG.p[0] + 0.6, FLAG.h - 0.4, FLAG.p[2]] : 'cam', punch: PUNCH.wrong + 8, fx: {k: 'sweatDrop', at: PUNCH.wrong + 8},
          beats: beats(t, [[-20, 'handsOnHips', {expr: 'happy', ease: 'cut'}], [at(PUNCH.wrong), 'recoil', {d: 5, ant: 0.2, expr: 'surprised'}], [at(PUNCH.wrong) + 13, 'clutchHead', {d: 8}]])}));
        break;
      }
      case 's12': {   // rain clears; he salutes the country's entire army: an empty guard post
        const at = (frame: number) => frame - t, p: V3 = [23.7, 0, 0.6];
        S.rain = Math.max(0, 1 - lf / 20); S.rainAt = p;
        P.push(lt(p, {expr: 'smug', gaze: [SENTRY.p[0], 0.9, SENTRY.p[2]], fx: {k: 'question', at: PUNCH.noArmy + 6},
          beats: beats(t, [[2, 'salute', {expr: 'smug', turn: -0.25}], [at(PUNCH.noArmy) - 15, 'neutral', {look: 0.7, turn: 0.3, d: 6, expr: 'neutral'}],
            [at(PUNCH.noArmy) - 5, 'neutral', {look: -0.7, turn: -0.3, d: 4}], [at(PUNCH.noArmy) + 4, 'scratchHead', {d: 6, expr: 'surprised', look: -0.5}]])}));
        break;
      }
      case 's15': {   // the column about-turns; he turns with it, then turns back and bows
        const at = (frame: number) => frame - t, back = PUNCH.swiss - 6, turned = f >= PUNCH.around, bowing = f >= back;
        const x = !turned ? 23.9 + 0.6 * Math.min(lf, 7) / 30 : !bowing ? 24.04 - 0.5 * (f - PUNCH.around) / 30 : 24.02;
        S.crowd = s.name; S.turnAt = PUNCH.around; S.chair = true;
        P.push(
          lt([x, 0, 1.2], bowing
            ? {view: 'side', dir: 1, expr: 'sad', gaze: [VILLAGER_P[0], 0.4, VILLAGER_P[2]], beats: beats(t, [[at(back), {aR: {ik: [0.07, 0.27]}, dzR: 0.16, hR: 'open', expr: 'worried'}, {ease: 'cut'}],
              [at(PUNCH.apology) - 6, {lean: 0.62, hd: -0.16, lookY: -0.035, expr: 'sad'}, {d: 10, sfx: 'whoosh', sfxDb: -18}]])}
            : {act: 'walk', view: 'side', dir: turned ? -1 : 1, pace: 1.8, expr: 'surprised', punch: PUNCH.around}),
          person(VILLAGER, VILLAGER_P, 3, {act: 'idle', expr: 'neutral', beats: beats(t, [[at(PUNCH.apology) + 12, 'armsCrossed', {d: 9, expr: 'neutral'}]])}),
          person(VET, VET_P, 4, {act: 'idle', view: 'side', dir: -1, expr: 'happy', beats: beats(t, [[0, {...LOUNGE}, {ease: 'cut'}]])}));
        break;
      }
      case 's16': {   // the shrug... then the entire army, retired
        const at = (frame: number) => frame - t;
        S.chair = true;
        P.push(person(VILLAGER, VILLAGER_P, 3, {act: 'idle', expr: 'neutral', gaze: 'cam', punch: PUNCH.shrug + 2, beats: beats(t, [[at(PUNCH.shrug) - 3, 'shrug', {expr: 'smirk'}]])}),
          person(VET, VET_P, 4, {act: 'idle', view: 'side', dir: -1, expr: 'happy', gaze: 'cam',
            beats: beats(t, [[0, {...LOUNGE, lean: -0.24, aR: {ik: [0.09, 0.2]}, aL: {ik: [0.06, 0.18]}, dz: 0.12, hands: 'open'}, {ease: 'cut'}],
              [at(PUNCH.year) - 4, {expr: 'smug', hd: 0.08}, {d: 8}],
              [at(PUNCH.enjoy) - 2, {aR: {ik: [0.23, 0.46]}, dzR: 0.16, hR: 'thumb', lean: -0.34, expr: 'grin'}, {d: 10}]])}));
        break;
      }
      case 's17': {   // everyone goes home: he waves from the back of the column, nothing is broken
        const at = (frame: number) => frame - t;
        S.crowd = s.name; S.chair = true;
        P.push(
          lt([24.5 - 0.45 * lf / 30, 0, 2.0], {act: 'walk', view: 'front', pace: 1.4, expr: 'happy', gaze: VILLAGER_P, beats: beats(t, [[at(PUNCH.shots), 'wave', {expr: 'happy'}]])}),
          person(VILLAGER, [25.7, 0, 1.1], 3, {act: 'idle', expr: 'happy', gaze: [24, 0.9, 2], beats: beats(t, [[at(PUNCH.harm) - 4, 'wave']])}),
          person(VET, VET_P, 4, {act: 'idle', view: 'side', dir: -1, expr: 'closed',
            beats: beats(t, [[0, {...LOUNGE, lean: -0.34, aR: {ik: [-0.14, 0.66], st: 1.3}, aL: {ik: [-0.16, 0.62], st: 1.3}, hands: 'open'}, {ease: 'cut'}]])}));
        break;
      }
      case 's18': {   // very sure of himself... then a finger on the map
        const at = (frame: number) => frame - t, checking = f >= PUNCH.like - 4;
        S.map2 = true;
        P.push(lt(LT_MAP, checking
          ? {view: 'side', dir: -1, expr: 'smug', gaze: MAP2, beats: beats(t, [[at(PUNCH.like) - 4, 'neutral', {ease: 'cut', expr: 'smug'}], [at(PUNCH.like), {reachR: MAP2_TOUCH, expr: 'smug'}, {d: 9, sfx: 'pop', sfxDb: -18}]])}
          : {expr: 'smug', gaze: 'cam', beats: beats(t, [[0, 'handsOnHips', {ease: 'cut'}], [at(PUNCH.like) - 24, 'thumbsUp', {expr: 'smug', look: 0}]])}));
        break;
      }
      case 's19': {   // someone checks the map: the biggest facepalm in Switzerland
        const at = (frame: number) => frame - t, front = f >= PUNCH.map - 8;
        S.map2 = true;
        P.push(lt(LT_MAP, front
          ? {expr: 'shock', beats: beats(t, [[at(PUNCH.map) - 8, 'neutral', {ease: 'cut', expr: 'shock'}], ...REACT.facepalm(at(PUNCH.map) - 1)])}
          : {view: 'back', expr: 'surprised', gaze: MAP2, beats: beats(t, [[0, {reachR: MAP2_TOUCH}, {ease: 'cut'}]])}));
        break;
      }
      default: {   // s20: back in the rain, running into frame 1 (same staging as s01, animation clock ends on 0)
        const M = loopMarch(f), clock = f - LOOP_END, hold = torchAt('s01', M.inf);
        S.crowd = 's20'; S.rainAt = M.lt; S.loopF = clock; S.torch = {i: 1, hold, beam: beamAt('s01', M.inf)};
        P.push(
          lt(M.lt, {act: 'walk', view: 'front', pace: 1.6, expr: 'smirk', gaze: 'cam', clock}),
          inf(M.inf, {act: 'walk', view: 'front', pace: 1.6, clock, beats: beats(0, [[-90, {reachR: hold, grab: true, look: 0, turn: 0}, {ease: 'cut'}]])}));
      }
    }
  }
  autoListen(P);
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: [], meters: Mt, things: {}, clock: 9 + f / 30 / 120, nStoryCars: 0, story: S};
}
