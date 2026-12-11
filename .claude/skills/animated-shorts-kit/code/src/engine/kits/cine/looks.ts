// ENGINE kits/cine/looks: the light of each cinematic set kit (render/cinematic CineLook). Warm practicals, cool everything else.
import type {CineLook, CineLight} from '../../render/cinematic/cine';
import type {V3} from '../../core/clock';
import {HDRIS} from './assets';
import {HERO1_P, HERO3_FROM, HERO3_TO, LAMP1_P, LAMP2_P, LAMP3_P, LAMP4_P, LAMP_HEAD, DESK_BULB, DESK_AIM, FRIDGE_P, WINDOW, SUN_DIR, ROOM_O,
  ALLEY_LAMP_BACK, ALLEY_LAMP_FRONT, HERO5_FROM, HERO5_TO, ALLEY_O, STREET_SPILL, ALLEY_LANTERNS, ALLEY_CAFE, lanternBulb, carPt, GOLD_O} from './layout';

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const MOON_HDRI = HDRIS.moon;
const LAMP_K = 3050;
/** a street lamp: spot down onto the ground (+ cone) and, for the key, soft shadows */
const lamp = (base: V3, o: Partial<CineLight> & {aim?: V3} = {}): CineLight => ({kind: 'spot', p: LAMP_HEAD(base), target: o.aim ?? [base[0], 0, base[2]], kelvin: LAMP_K, i: 55, angle: 1.05, penumbra: 0.8,
  glow: 1.2, cone: {radius: 2.1, opacity: 0.06}, ...o});
/** the lamp's sideways spill (lights the facade / wall next to it) */
const spill = (p: V3, i = 7, k = LAMP_K): CineLight => ({kind: 'point', p, kelvin: k, i});
/** soft blue moon: directional, no shadow, from `dir` (toward the moon) */
const moon = (at: V3, dir: V3, i: number): CineLight => ({kind: 'dir', p: add(at, [dir[0] * 40, dir[1] * 40, dir[2] * 40]), target: at, color: '#8fa9e0', i});
const headlights = (i: number): CineLight[] => [-0.52, 0.52].map((dz) => ({kind: 'spot', p: carPt(2.3, 0.66, dz), target: carPt(5.8, 0, dz * 1.6), kelvin: 4300, i,
  angle: 0.38, penumbra: 0.7, cone: {length: 6, radius: 1.1, opacity: 0.03}}));
const tailGlow = (): CineLight => ({kind: 'point', p: carPt(-2.5, 0.75, 0), color: '#ff3a24', i: 2.5});
const shopSpill = (): CineLight[] => STREET_SPILL.map((s) => ({kind: 'point', p: s.p, kelvin: s.warm ? 3300 : 6500, i: s.warm ? 5 : 4.5}));

const NIGHT_GRADE = {warm: 0.6, cool: 1.0, hiTint: [1.08, 1.0, 0.88] as [number, number, number], shadowTint: [0.9, 0.97, 1.12] as [number, number, number], lift: 0.003, shadowSat: 0.6, sat: 1.0, vib: 1.45, vignette: 0.16, grain: 0.03};
const NIGHT_BASE = {hdri: MOON_HDRI, envIntensity: 0.45, background: null, bg: '#0f1830', fog: {color: '#1b2642', density: 0.02},
  fill: {sky: '#5470a8', ground: '#1f1d24', i: 0.75}, exposure: 1.18, tone: 'aces' as const, bloom: {threshold: 1.0, intensity: 0.75, radius: 0.75},
  grade: NIGHT_GRADE, toon: {shade: 0.62, bulge: 1.1, soft: true}, char: {tint: 0.3, lift: 0.98, color: '#f7f4ef', shade: 0.34, sat: 1.15}};
const STREET_MOON: V3 = [0.55, 0.42, -0.72];

export const wetStreetNightLook = (): CineLook => {
    return {...NIGHT_BASE,
      lights: [lamp(LAMP1_P, {key: true, shadow: {map: 2048, radius: 5}, aim: add(HERO1_P, [-0.3, 0, -0.6]), i: 58}),
        lamp(LAMP2_P, {kind: 'point', i: 30, cone: undefined, target: undefined}), lamp(LAMP3_P, {i: 40}), lamp(LAMP4_P, {kind: 'point', i: 30, cone: undefined, target: undefined}),
        spill(add(LAMP_HEAD(LAMP1_P), [0.2, 0.3, 0.9]), 6), spill(add(LAMP_HEAD(LAMP3_P), [0, 0.3, 0.9]), 6),
        ...headlights(12), tailGlow(), ...shopSpill(),
        moon(HERO1_P, STREET_MOON, 0.5)],
      fill: {sky: '#4d5f86', ground: '#1f1d24', i: 0.7}, grade: {...NIGHT_GRADE, shadowTint: [0.97, 0.99, 1.03], shadowSat: 0.85},
      rim: {color: '#a9c2f2', i: 0.2}, silRim: {from: LAMP_HEAD(LAMP1_P), kelvin: 3000, i: 0.45}, char: {...NIGHT_BASE.char, rimFrom: LAMP_HEAD(LAMP1_P)},
      pool: {i: 4.5, kelvin: 4200, radius: 1.0}, dof: {range: 3.0, bokeh: 1.6}, ao: {radius: 1.0, intensity: 1.8}};
};

export const cosyInteriorLook = (): CineLook => {
      const win = WINDOW.c;
      return {hdri: MOON_HDRI, envIntensity: 0.2, background: null, bg: '#0e1424', fog: {color: '#141a26', density: 0.008},
        fill: {sky: '#4f72bc', ground: '#2a211b', i: 0.55},
        lights: [{kind: 'spot', p: DESK_BULB, target: add(DESK_AIM, [0.2, 0, 0.15]), kelvin: 3100, i: 22, angle: 1.15, penumbra: 0.75, key: true, shadow: {map: 2048, radius: 6, near: 0.05, far: 10},
            glow: 0.3, cone: {radius: 0.62, opacity: 0.05}},
          {kind: 'spot', p: add(DESK_BULB, [0.15, 0.2, 0.3]), target: add(ROOM_O, [-0.35, 0, -0.9]), kelvin: 3000, i: 15, angle: 0.95, penumbra: 1},   // warm pool on the floor
          {kind: 'point', p: add(DESK_BULB, [0.05, 0.16, 0.02]), kelvin: 3100, i: 2.6},           // the shade's upward / backward spill on the wall
          {kind: 'point', p: add(ROOM_O, [-0.15, 1.12, -1.35]), kelvin: 3100, i: 2.4, dist: 2.2},   // lamp side of the white chair
          {kind: 'spot', p: add(win, [0.5, 1.0, -2.4]), target: add(ROOM_O, [1.7, 0, -0.5]), color: '#5c8cff', i: 75, angle: 0.62, penumbra: 0.9},   // night through the window
          {kind: 'point', p: add(win, [0.15, 0.1, 0.4]), color: '#5a86f0', i: 4.2},               // the window's cool glow into the room
          {kind: 'point', p: add(ROOM_O, [2.4, 1.9, -0.7]), color: '#4a78ec', i: 10}],             // cool fill on the right half
        rim: {color: '#9fbaf0', i: 0.45}, silRim: {from: DESK_BULB, kelvin: 2800, i: 0.42}, char: {tint: 0.32, lift: 0.96, color: '#f8f3ea', rimFrom: add(win, [0, 0.4, -1]), shade: 0.34, sat: 1.15},
        pool: {i: 2.4, kelvin: 3600, radius: 0.9}, exposure: 1.02, tone: 'aces', bloom: {threshold: 1.0, intensity: 0.7, radius: 0.7}, dof: {range: 2.0, bokeh: 2.2}, ao: {radius: 0.8, intensity: 2.0},
        grade: {...NIGHT_GRADE, lift: 0.003, shadowTint: [0.84, 0.95, 1.2], shadowSat: 0.68, vib: 1.15}, toon: {shade: 0.62, bulge: 1.1, soft: true}};
};

/** cosyInterior for dialogue: a little warmer and brighter, a second soft lamp for the left corner, deeper focus for two faces */
export const cosyTalkLook = (): CineLook => {
  const C = cosyInteriorLook();
  return {...C, exposure: 1.12, fill: {sky: '#6d7fae', ground: '#3a2c20', i: 0.7},
    lights: [...C.lights, {kind: 'point', p: add(FRIDGE_P, [0.15, 2.05, 1.0]), kelvin: 3400, i: 3.6}, {kind: 'point', p: add(ROOM_O, [-2.6, 1.5, 0.2]), kelvin: 3600, i: 3}],
    grade: {...C.grade, vib: 0.45, warm: 0.5},
    pool: {i: 3.6, kelvin: 3700, radius: 1.5, back: 1.6, height: 2.7}, dof: {range: 3.0, bokeh: 1.5}};
};

export const autumnParkLook = (): CineLook => {
      const mid = add(HERO3_FROM, [(HERO3_TO[0] - HERO3_FROM[0]) / 2, 0, 0]);
      const n = Math.hypot(...SUN_DIR), sd: V3 = [SUN_DIR[0] / n, SUN_DIR[1] / n, SUN_DIR[2] / n];
      return {hdri: HDRIS.sunset, envIntensity: 0.12, envRotation: 2.2, background: null, bg: '#9fb6d6', fog: {color: '#c9bcac', density: 0.01},
        fill: {sky: '#6a8fd6', ground: '#4a3d2c', i: 0.8},
        lights: [{kind: 'dir', p: add(mid, [sd[0] * 40, sd[1] * 40, sd[2] * 40]), target: mid, kelvin: 2500, i: 18, key: true,
            shadow: {map: 4096, radius: 3, size: 16, far: 90, bias: -0.0003, normalBias: 0.03}},
          {kind: 'point', p: add(GOLD_O, [1.1, 2.5, -9.6]), kelvin: 2900, i: 14},              // porch lanterns
          {kind: 'point', p: add(GOLD_O, [-1.5, 3.0, -6.5]), color: '#c9d4ff', i: 18}],         // soft sky bounce so the house front reads
        rim: {kelvin: 2400, i: 0.35}, silRim: {from: add(mid, [sd[0] * 40, sd[1] * 40, sd[2] * 40]), kelvin: 2500, i: 0.55}, char: {tint: 0.35, lift: 1.0, color: '#fbf5ec', shade: 0.34, sat: 1.15}, pool: {i: 1.2, kelvin: 5600, radius: 0.9},
        exposure: 0.95, tone: 'aces', bloom: {threshold: 1.2, intensity: 0.5, radius: 0.8}, dof: {range: 4.5, bokeh: 1.8}, ao: {radius: 1.1, intensity: 1.6},
        grade: {warm: 1.0, cool: 1.0, hiTint: [1.13, 1.0, 0.8], shadowTint: [0.84, 0.95, 1.24], shadowSat: 0.5, lift: 0.0015, sat: 1.04, vib: 0.62, vignette: 0.16, grain: 0.025}, toon: {shade: 0.62, bulge: 1.0, soft: true}};
};

export const backStreetNightLook = (): CineLook => {      const mid = add(HERO5_FROM, [(HERO5_TO[0] - HERO5_FROM[0]) / 2, 0, (HERO5_TO[2] - HERO5_FROM[2]) / 2]);
      return {...NIGHT_BASE, fog: {color: '#1a2440', density: 0.026}, exposure: 1.42, fill: {sky: '#5470a8', ground: '#1f1d24', i: 0.85},
        lights: [lamp(ALLEY_LAMP_BACK, {key: true, shadow: {map: 2048, radius: 5}, aim: add(mid, [0, 0, 1.2]), i: 110, angle: 1.2}),
          lamp(ALLEY_LAMP_FRONT, {kind: 'point', i: 8, cone: undefined, target: undefined, glow: 1.0}),
          ...ALLEY_LANTERNS.map((l) => ({kind: 'point' as const, p: lanternBulb(l.p, l.rotY), kelvin: 3100, i: 12, glow: 0.7})),
          {kind: 'point', p: [ALLEY_O[0] + 3.6, 1.6, ALLEY_CAFE.z], kelvin: 3300, i: 6},       // café window spill
          {kind: 'point', p: [ALLEY_O[0] - 3.6, 1.6, ALLEY_O[2] - 21.5], kelvin: 3400, i: 4},   // record shop spill
          moon(mid, [0.3, 0.75, -0.6], 0.75)],
        rim: {color: '#ffcf9a', i: 0.3}, silRim: {from: LAMP_HEAD(ALLEY_LAMP_BACK), kelvin: 3000, i: 0.55}, pool: {i: 4.0, kelvin: 4300, radius: 1.0}, dof: {range: 2.6, bokeh: 2.2}, ao: {radius: 0.9, intensity: 1.8}};
};
