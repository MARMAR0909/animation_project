// Short #9 staging (1932 Emu War): who / what is where per frame. Every value is a pure function of `f` (no Math.random, Date, clocks).
// Chunk 1 = frame 0 + s01-s05, Chunk 2 = s06-s10, Chunk 3 = s11-s14 (bowling-ball void, shell-casing exhaustion, blank emu, white flag + DEFEAT).
//   f0  thumbnail face-off | s01 face-off in motion (SpeedLines "machine guns") | s02 farmer + shredded wheat | s03 emus chomping | s04 Meredith + crate | s05 wink + blue cat
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {HERO, SIDE, FARMER, HERO_FIT, SIDE_FIT, FARMER_FIT} from './cast';
import {HERO_P, SOLDIER_P, FARMER_P, SIDE_P, EMU_FACEOFF, HERD, CHOMP_EMUS, GUN_REL, GUN_RY, GUN_RZ, STALK_REL, EMU_HEAD, BOLTS, boltX, toWorld, DRIVER_L, TRUCK9, truck9, hop9, truck10, hop10, HIT10, EMU10, JAM, FENCE_BREAK_X, S12_SOLDIER, S12_MAJOR, EMU13, S14_CUT, FLAG_REL, S14_HERO} from './layout';
import {BLUE_CAT, LIGHT_SHIFT, SHOT_START} from './timeline';
import {PUNCH} from './takes';
import type {EmuP} from './set';
import type {PuffP} from './props';
export {TOTAL, shotAt};
type V3 = [number, number, number];
export type Story = {thumb?: boolean; analogy?: boolean; cat?: boolean; shifted?: boolean; crate?: boolean; emus?: EmuP[]; gun?: {p: V3; ry: number; rz: number; flash?: number}; stalk?: V3; puffs?: PuffP[]; truck?: {p: V3; ry: number; bounce: number; pitch: number; spin: number}; pop?: boolean; voidLf?: number; shells?: boolean; flag?: {p: V3; tilt: number}};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};
const hero = (rest: Partial<PersonP>): PersonP => ({who: HERO, ...HERO_FIT, p: HERO_P, view: 'front', seed: 1, ...rest});
const side = (rest: Partial<PersonP>): PersonP => ({who: SIDE, ...SIDE_FIT, p: SIDE_P, view: 'front', dir: -1, seed: 2, ...rest});
const farmer = (rest: Partial<PersonP>): PersonP => ({who: FARMER, ...FARMER_FIT, p: FARMER_P, view: 'front', seed: 3, ...rest});

/** the soldier of frame 0 / s01 (same pose + gun on both so the thumbnail snaps straight into motion) */
const soldier = (rest: Partial<PersonP>): PersonP => side({p: SOLDIER_P, dir: 1, act: 'holdProp', gaze: EMU_HEAD, ...rest});
const gunAt = (shake = 0, shy = 0): {p: V3; ry: number; rz: number; flash?: number} => ({p: [SOLDIER_P[0] + GUN_REL[0] + shake, GUN_REL[1] + shy, SOLDIER_P[2] + GUN_REL[2]], ry: GUN_RY, rz: GUN_RZ});
const sm = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
const DUST = (f: number) => f >= LIGHT_SHIFT.frame ? '#b0482a' : '#c9693c';   // Outback red, darker in the sunset haze
const TRUCK_Y = 0.55;
/** a trail of puffs behind a moving point: one every every frames while born in [a, b] and still alive at f */
const trail = (f: number, a: number, b: number, every: number, life: number, at: (born: number) => V3, mk: Partial<PuffP>): PuffP[] => {
  const out: PuffP[] = [];
  for (let born = a; born <= Math.min(f, b); born += every) if (f - born < life) out.push({p: at(born), born, life, r: 0.2, color: DUST(f), ...mk});
  return out;
};
/** backdrop herd: every emu pecks or stands (phases desync them) */
const herd = (mode: 'idle' | 'chomp', n = HERD.length): EmuP[] => HERD.slice(0, n).map((e, i) => ({...e, mode: i % 2 ? mode : 'chomp'}));

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], Mt: MeterP[] = [], S: Story = {};
  if (f < 0.5) {                                              // frame 0 thumbnail: wide-eyed soldier + Lewis gun vs the smug emu (set.tsx ShockProp draws emu + gun)
    S.thumb = true;
    P.push(soldier({expr: 'surprised', lf: 30}));
  } else switch (s.name) {
    case 's01': {                                             // the face-off keeps going; at "machine guns" (f97 / f107) the soldier flinches + SpeedLines + crashZoom
      const nerv = f >= PUNCH.hook ? Math.sin(f * 1.9) * 0.012 : 0;
      P.push(soldier({...seq(lf, [[0, 'holdProp', 'surprised'], [96, 'holdProp', 'worried']]), punch: PUNCH.hook, fx: {k: 'shockLines', at: PUNCH.hook, dur: 30}}));
      S.gun = gunAt(nerv);
      S.emus = [{p: EMU_FACEOFF.p, ry: EMU_FACEOFF.ry, s: EMU_FACEOFF.s, phase: 2.2, mode: 'faceoff', look: [-1, 0]}, ...herd('idle')];
      break;
    }
    case 's02':                                               // the starving farmer clutching a shredded wheat stalk, sweating (handheldDrift, takes.ts)
      P.push(farmer({...seq(lf, [[0, 'holdProp', 'worried'], [60, 'holdProp', 'sad']]), fx: {k: 'sweatDrop', at: 4}, tremble: 1.1, gaze: 'cam'}));
      S.stalk = [FARMER_P[0] + STALK_REL[0], STALK_REL[1], FARMER_P[2] + STALK_REL[2]];
      S.emus = herd('chomp', 4);
      break;
    case 's03':                                               // giant emus chomping the golden wheat by the wooden fence (whipTo from the left in takes.ts)
      S.emus = [...CHOMP_EMUS.map((e) => ({...e, mode: 'chomp' as const})), ...herd('chomp', 3).slice(1)];
      break;
    case 's04':                                               // Meredith grinning beside the "10,000 ROUNDS" crate; the soldier is the OTS viewer (back to camera)
      S.crate = true;
      P.push(hero({p: [-0.9, 0, 7.4], ...seq(lf, [[0, 'idle', 'happy'], [16, 'cross', 'smug']]), gaze: 'cam'}));
      P.push(side({p: [-1.3, 0, 8.9], view: 'back', dir: 1, act: 'idle', expr: 'neutral'}));
      break;
    case 's05':                                               // Joke 1: smug wink at "pillow" (crashZoom + RadialStarburst), dark blue cat on the fence post behind him
      S.cat = true;
      P.push(hero({p: [-0.9, 0, 7.4], ...seq(lf, [[0, 'cross', 'smug'], [PUNCH.joke1 - SHOT_START.s05, 'cross', 'wink'], [PUNCH.joke1 - SHOT_START.s05 + 26, 'cross', 'smug']]), punch: PUNCH.joke1, gaze: 'cam'}));
      break;
    case 's06': {                                             // beat A (lf 0-35): the Lewis barrel rattles + muzzle flash; beat B (lf 36+): SNAP-CUT to the giant emu's eyes narrowing
      const fire = lf < 36;
      P.push(soldier({...seq(lf, [[0, 'holdProp', 'worried'], [36, 'holdProp', 'worried']]), punch: [PUNCH.volley, PUNCH.glare], tremble: 1.3}));
      S.gun = {...gunAt(fire ? Math.sin(lf * 2.7) * 0.022 : 0, fire ? Math.cos(lf * 3.3) * 0.016 : 0), flash: fire ? (lf % 4 < 2 ? 1 : 0.4) : 0};
      S.emus = [{p: EMU_FACEOFF.p, ry: EMU_FACEOFF.ry, s: EMU_FACEOFF.s, phase: 2.2, mode: 'faceoff', look: [-1, 0], lid: lf < 36 ? 0.1 : 0.1 + 0.55 * sm((lf - 38) / 10)}];
      break;
    }
    case 's07': {                                             // montage: three cuts (left, right, split); SpeedLines per cut (set.tsx); red dust trails
      const act = BOLTS.filter((b) => lf >= b.a && lf <= b.b + 1);
      S.emus = act.map((b, i) => ({p: [boltX(b, lf), 0, b.z] as V3, ry: b.dir > 0 ? 0 : Math.PI, s: b.s, phase: b.phase, mode: 'sprint' as const, look: [b.dir, 0] as [number, number]}));
      S.puffs = BOLTS.flatMap((b) => trail(f, SHOT_START.s07 + b.a, SHOT_START.s07 + b.b, 3, 22, (born) => [boltX(b, born - SHOT_START.s07) - b.dir * 0.4, 0.05, b.z], {r: 0.2}));
      break;
    }
    case 's08': {                                             // JAMMED!: Meredith (viewer, back to us) watches the soldier behind the crate; gun jams, smoke, pop
      S.crate = true; S.pop = true;
      S.gun = {p: [JAM.gun[0] + (lf > 14 ? Math.sin(lf * 2.1) * 0.006 : 0), JAM.gun[1], JAM.gun[2]], ry: JAM.ry, rz: JAM.rz};
      S.puffs = trail(f, PUNCH.jam, PUNCH.jam + 24, 4, 34, () => [JAM.gun[0] + 0.12, JAM.gun[1] + 0.12, JAM.gun[2]], {r: 0.1, grow: 3.4, rise: 0.5, color: '#9a9a9a'});
      P.push(hero({p: JAM.viewer, view: 'back', act: 'idle', expr: 'worried', gaze: [JAM.gun[0], 0.8, JAM.gun[2]]}));
      P.push(side({p: JAM.soldier, ...seq(lf, [[0, 'idle', 'worried'], [14, 'idle', 'surprised']]), punch: PUNCH.jam, fx: {k: 'shockLines', at: PUNCH.jam - SHOT_START.s08, dur: 34}, gaze: 'cam'}));
      break;
    }
    case 's09': {                                             // the 1932 truck hammers over the red road (3 bumps, camShake in takes.ts); driver clenched, gun mounted in the bed
      const tp = truck9(lf), h = hop9(lf), ry = TRUCK9.ry;
      S.truck = {p: tp, ry, bounce: h, pitch: Math.sin(lf * 0.9) * 0.02, spin: 0.0466 * lf / 0.4};
      P.push(hero({p: toWorld(tp, ry, [DRIVER_L[0], TRUCK_Y + h, DRIVER_L[2]]), act: 'idle', ...seq(lf, [[0, 'idle', 'worried'], [48, 'idle', 'surprised']]), gaze: 'cam'}));
      S.puffs = [-1, 1].flatMap((sz) => trail(f, SHOT_START.s09, SHOT_START.s09 + 91, 4, 28, (born) => toWorld(truck9(born - SHOT_START.s09), ry, [-1.6, 0.05, sz * 0.7]), {r: 0.24}));
      break;
    }
    case 's10': {                                             // beat A: the truck charges the fence (post explodes at HIT10, set.tsx); beat B (lf 40+): a smug emu jogs past the bumper, driver panics
      const tp = truck10(lf), h = hop10(lf), ry = -Math.PI / 2;
      S.truck = {p: tp, ry, bounce: h, pitch: 0, spin: lf < HIT10 ? 0.05 * lf / 0.4 : 0.05 * HIT10 / 0.4};
      P.push(hero({p: toWorld(tp, ry, [DRIVER_L[0], TRUCK_Y + h, DRIVER_L[2]]), act: 'idle', ...seq(lf, [[0, 'idle', 'worried'], [HIT10, 'idle', 'surprised']]), punch: [PUNCH.hit, PUNCH.jog], fx: [{k: 'sweatDrop', at: HIT10 + 4}, {k: 'shockLines', at: HIT10, dur: 24}], tremble: lf >= HIT10 ? 1.2 : 0, gaze: 'cam'}));
      if (lf >= EMU10.a - 6) S.emus = [{p: [EMU10.x0 + EMU10.speed * (lf - EMU10.a), 0, EMU10.z] as V3, ry: 0, s: EMU10.s, phase: 1.3, mode: 'jog', look: [0, 0]}];
      S.puffs = [...trail(f, PUNCH.hit + 2, PUNCH.hit + 40, 3, 30, (born) => toWorld(truck10(born - SHOT_START.s10), ry, [1.0, 1.2, 0]), {r: 0.1, grow: 3.2, rise: 0.6, color: '#e4e4e4'}),
        ...trail(f, PUNCH.hit, PUNCH.hit + 6, 2, 24, (born) => [FENCE_BREAK_X + (born % 3 - 1) * 0.5, 0.05, 5.1], {r: 0.3, grow: 2.6}),
        ...trail(f, SHOT_START.s10 + EMU10.a, SHOT_START.s10 + 110, 4, 22, (born) => [EMU10.x0 + EMU10.speed * (born - SHOT_START.s10 - EMU10.a) - 0.4, 0.05, EMU10.z], {r: 0.14})];
      break;
    }
    case 's11':                                               // ~0:35 ANALOGY void: bowling ball vs mosquitoes (no people, set.tsx VoidScene)
      S.analogy = true; S.voidLf = lf; break;
    case 's12': {                                             // exhausted soldiers (tight chest-up) between piles of giant brass casings, dust drifting
      S.shells = true;
      P.push(side({p: S12_SOLDIER, dir: 1, ...seq(lf, [[0, 'tired', 'tired'], [44, 'tired', 'sad']]), fx: {k: 'sweatDrop', at: 6}, tremble: 0.9, gaze: 'cam'}));
      P.push(hero({p: S12_MAJOR, ...seq(lf, [[0, 'slump', 'tired'], [46, 'slump', 'worried']]), fx: {k: 'sweatDrop', at: 34}, tremble: 0.7, gaze: 'cam'}));
      S.puffs = [S12_SOLDIER, S12_MAJOR].flatMap((q, j) => trail(f, SHOT_START.s12 - 30, SHOT_START.s12 + 80, 6, 36, (born) => [q[0] + Math.sin(born * 0.9 + j) * 0.4, 0.3 + (born % 5) * 0.14, q[2] - 0.4], {r: 0.13, grow: 2.0, rise: 0.35, color: '#c9a67c'}));
      break;
    }
    case 's13': case 's14': {                                 // beat A (s13 + s14 lf < S14_CUT): the blank emu with the stalk in its beak; beat B (s14 lf >= S14_CUT): Meredith's white flag + DEFEAT
      const beatB = s.name === 's14' && lf >= S14_CUT;
      if (!beatB) {
        S.emus = [{p: EMU13.p, ry: EMU13.ry, s: EMU13.s, phase: 0.8, mode: 'idle', look: [0, 0], blank: true, stalk: true}, ...herd('chomp', 3)];
        break;
      }
      S.emus = herd('idle', 3);
      P.push(hero({p: S14_HERO, ...seq(lf, [[0, 'point', 'sad'], [S14_CUT + 36, 'point', 'worried'], [S14_CUT + 78, 'point', 'tired']]), punch: PUNCH.defeat, fx: {k: 'sweatDrop', at: S14_CUT + 12}, tremble: 0.6, gaze: 'cam'}));
      S.flag = {p: [S14_HERO[0] + FLAG_REL[0], FLAG_REL[1], S14_HERO[2] + FLAG_REL[2]], tilt: -0.3};
      S.puffs = trail(f, SHOT_START.s14 + S14_CUT - 20, SHOT_START.s14 + S14_CUT + 120, 8, 34, (born) => [S14_HERO[0] + Math.sin(born * 0.7) * 0.45, 0.3 + (born % 4) * 0.15, S14_HERO[2] - 0.4], {r: 0.12, grow: 1.8, rise: 0.3, color: '#c9a67c'});
      break;
    }    default: {
      if (s.name === BLUE_CAT.shot) S.cat = true;
      P.push(hero({...seq(lf, [[0, 'idle', 'happy'], [25, 'cross', 'smug']]), gaze: 'cam'}));
      if (['s07', 's09', 's11'].includes(s.name)) P.push(side({act: 'idle', expr: 'worried'}));   // placeholders until Chunks 2-3
    }
  }
  if (f >= LIGHT_SHIFT.frame) S.shifted = true;
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: [], meters: Mt, things: {}, clock: 9 + f / 30 / 120, nStoryCars: 0, story: S};
}



