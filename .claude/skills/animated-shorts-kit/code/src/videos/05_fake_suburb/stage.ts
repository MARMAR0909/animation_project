// STORY staging for Short #4: who / what is where per frame. Every value is a pure function of the frame number `f` (never a wall
// clock); every cue comes from the voice: T(shot, word). All 15 shots are staged.
import {TOTAL, shotAt, T, SHOT_REAL, ease, cl, type V3} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {LEAD_FIT, DETLIE_FIT, PAINTER_FIT, CARPENTER_FIT, RESIDENT_FIT, RIVETER_FIT, HAND_FIT, HAND2_FIT, SARGE_FIT, SOLDIER_FIT} from './cast';
import {SET_OF, type SetId} from './look';
import {A, B as PB, C as PC, HERO_D, HERO_TREE, PEEL_P, MODEL_P, MODEL_TOP, PLANT_P, LAUNDRY_P, RIVETER_P, RIVET_P, BOARD_P, CHAIR_DETLIE} from './layout';
export {TOTAL, shotAt};
export type Story = {
  set: SetId; sky: 'day' | 'golden';
  camo: {lawns: number; streets: number; houses: number; trees: number}; bare: boolean;      // bare = factory roof gear instead of camouflage
  treeBuild: number; feather?: number; laundry: number; sway: number;
  peel?: number; cat?: boolean; chairs?: boolean; xray?: number;                              // xray = reveal frame (old frames)
  recon?: {at: number; tint: 'fail' | 'pass'; lock?: V3[]};                                                // recon-camera overlay (s03, s12)
  basket?: number;
  toy?: {n: number; drop: number; held?: boolean}; flick: number; tag?: number; flap?: boolean;              // held: the new toy house is in the art director's hand
};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; story: Story};
const ON = {lawns: 1, streets: 1, houses: 1, trees: 1}, OFF = {lawns: 0, streets: 0, houses: 0, trees: 0};
/** frames (from the shot start) at which `word` is spoken */
const fr = (shot: string, word: string, n = 1) => Math.round((T(shot, word, n) - SHOT_REAL[shot]) * 30);
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const a = (x: number, z: number): V3 => [A.cx + x, 0, z];
/** background hands on the factory floor (s09, s13): all on the floor, clear of the fuselages; two of them walking */
const FH_SPOTS: ['youngman' | 'shopper', number, number, 'present' | 'point' | 'idle' | 'walk'][] = [
  ['youngman', -0.4, 0.3, 'walk'], ['shopper', 2.3, 1.2, 'present'], ['youngman', 7.4, 3.4, 'point'], ['shopper', -7.6, 6.2, 'walk'],
  ['youngman', -9.4, -1.4, 'idle'], ['shopper', 8.2, -8.2, 'present'], ['youngman', 1.2, -6.6, 'point'], ['youngman', 6.3, 11.4, 'present'],
];
function factoryCrew(P: PersonP[], lf: number) {
  FH_SPOTS.forEach(([who, x, z, act], i) => P.push({who, ...(who === 'youngman' ? HAND_FIT : HAND2_FIT), p: [PB.cx + x + (act === 'walk' ? (i % 2 ? 1 : -1) * lf * 0.006 : 0), 0, z], act, expr: i % 3 ? 'happy' : 'neutral', lf: 30, seed: 3 + i * 5, bg: true}));
}
/** s03 roof detail: the scan snaps on at SCAN_LOCK, they notice at PANIC (0.5 s in) */
export const SCAN_LOCK = 13, PANIC = 15, SARGE_X = -1.43, SOLDIER_X = -0.47, ROOF_Z = 8.0;
export function stage(f: number): Stage {
  const s = shotAt(f), set = SET_OF[s.name], lf = s.lf, t = f / 30, P: PersonP[] = [];
  const S: Story = {set, sky: t >= SHOT_REAL.s09 ? 'golden' : 'day', camo: ON, bare: false, treeBuild: 1, laundry: 0, sway: 0.08 * Math.sin(f / 17), flick: 0};
  const peelMid: V3 = [PEEL_P[0], 0.4, PEEL_P[2]];
  switch (s.name) {
    case 's01': { // mid-stride from frame 0, the lawn corner already peeling; he stops on "sitting" and finds it
      S.peel = 0.74 + 0.22 * ease(lf / 40) + 0.025 * Math.sin(f / 6);
      const stop = fr('s01', 'sitting'), u = cl(lf / stop), x = mix(-1.25, 0.2, 1 - Math.pow(1 - u, 1.5));
      P.push({who: 'engineer1940', ...LEAD_FIT, p: a(x, 8.55), ...(lf < stop ? {act: 'walk' as const, expr: 'happy' as const} : seq(lf, [[0, 'walk', 'happy'], [stop, 'idle', 'surprised'], [fr('s01', 'roof'), 'point', 'surprised']])), view: lf < stop ? 'auto' : 'front', gaze: lf < stop ? undefined : peelMid});
      break; }
    case 's02': // It's 1942, Seattle: he straightens up as the camera pulls away to the edge of the roof
      S.peel = 0.97;
      P.push({who: 'engineer1940', ...LEAD_FIT, p: a(0.2, 8.55), ...seq(lf, [[0, 'point', 'surprised'], [fr('s02', '1942'), 'idle', 'happy'], [fr('s02', 'Seattle'), 'wave', 'grin']]), gaze: 'cam'});
      break;
    case 's03': { // the bare factory roof from the air: a sergeant and a soldier over a clipboard; the scan locks on, they panic
      S.camo = OFF; S.bare = true; S.recon = {at: SCAN_LOCK, tint: 'fail', lock: [a(SARGE_X, ROOF_Z), a(SOLDIER_X, ROOF_Z)]};
      const calm = lf < PANIC, up: V3 = [A.cx, 12, 20];
      P.push({who: 'cop', ...SARGE_FIT, p: a(SARGE_X, ROOF_Z), view: 'front', dir: 1, ...seq(lf, [[0, 'point', 'happy'], [PANIC, 'panic', 'shock']], 4), talk: calm, seed: 3, gaze: calm ? a(SOLDIER_X, ROOF_Z) : up});
      P.push({who: 'preacher', ...SOLDIER_FIT, p: a(SOLDIER_X, ROOF_Z), view: 'front', dir: -1, ...seq(lf, [[0, 'hold', 'happy'], [PANIC + 3, 'panic', 'shock']], 4), seed: 11, gaze: calm ? a(SARGE_X, ROOF_Z) : up});
      break; }
    case 's04': { // the art director at the roof model: "Don't erase it. Recast it." and drops a toy house on "Recast"
      const rec = fr('s04', 'Recast'), drop = cl((lf - rec) / 11);
      S.toy = {n: 5, drop, held: lf < rec};
      P.push({who: 'goldman', ...DETLIE_FIT, p: [PC.cx + 1.08, 0, 4.2], ...seq(lf, [[0, 'idle', 'happy'], [fr('s04', 'Hollywood'), 'present', 'grin'], [fr('s04', 'Don\'t'), 'shrug', 'smirk'], [rec - 10, 'present', 'smirk'], [rec + 3, 'point', 'grin'], [rec + 14, 'proud', 'grin']]),
        talk: false, gaze: lf < fr('s04', 'His') ? 'cam' : lf < rec + 14 ? [MODEL_P[0], MODEL_TOP, MODEL_P[2]] : 'cam'});
      P.push({who: 'engineer1940', ...LEAD_FIT, p: [PC.cx - 1.08, 0, 4.0], ...seq(lf, [[0, 'idle', 'neutral'], [fr('s04', 'plan'), 'chin', 'worried'], [fr('s04', 'erase'), 'shrug', 'worried'], [rec + 8, 'idle', 'surprised']]), gaze: lf < rec ? [PC.cx + 1.08, 1.3, 4.2] : [MODEL_P[0] + 0.52, MODEL_TOP, MODEL_P[2]]});
      break; }
    case 's05': { // up goes a fake suburb, 26 acres: paint rolls out, houses and trees pop up around the set crew
      const k = ease(lf / 64);
      S.camo = {lawns: cl(0.3 + k * 1.5), streets: cl(0.1 + k * 1.5), houses: cl(0.08 + k * 0.95), trees: cl(k * 1.05 - 0.05)};
      const up = fr('s05', 'Up'), sub = fr('s05', 'suburb'), ac = fr('s05', 'acres');
      P.push({who: 'youngwoman', ...PAINTER_FIT, p: a(-0.25, 7.65), ...seq(lf, [[0, 'present', 'grin'], [sub, 'cheer', 'grin'], [ac, 'proud', 'happy']]), gaze: 'cam'});
      P.push({who: 'man', ...CARPENTER_FIT, p: a(1.15, 7.4), ...seq(lf, [[0, 'idle', 'happy'], [up + 6, 'point', 'grin'], [ac + 4, 'cheer', 'grin']]), gaze: lf < sub ? a(-0.25, 7.65) : 'cam'});
      break; }
    case 's06': { // burlap streets (the sign first), houses no taller than six feet: the lead out-tops the eaves
      const h = fr('s06', 'Houses'), tl = fr('s06', 'taller');
      P.push({who: 'engineer1940', ...LEAD_FIT, p: a(0.45, 7.85), ...seq(lf, [[0, 'idle', 'happy'], [h, 'present', 'surprised'], [tl + 4, 'proud', 'smirk'], [fr('s06', '6'), 'shrug', 'grin']]), gaze: lf < tl ? a(-1.1, 5) : 'cam'});
      break; }
    case 's07': { // the crew builds a tree of chicken wire and feathers; one feather drifts off on "molt"
      const wire = fr('s07', 'wire'), fea = fr('s07', 'feathers'), yes = fr('s07', 'yes'), molt = fr('s07', 'molt');
      S.treeBuild = 0.06 + 0.94 * ease(cl((lf - wire + 4) / (fea - wire + 22)));
      S.feather = cl((lf - molt + 20) / 56);
      const tree: V3 = [HERO_TREE[0], 1.35, HERO_TREE[2]];
      P.push({who: 'man', ...CARPENTER_FIT, p: [HERO_TREE[0] - 0.92, 0, HERO_TREE[2] + 0.18], ...seq(lf, [[0, 'present', 'happy'], [wire, 'point', 'neutral'], [yes, 'idle', 'happy'], [molt + 2, 'shrug', 'worried']]), gaze: lf < yes ? tree : lf < molt + 20 ? 'cam' : [HERO_TREE[0], 0.7, HERO_TREE[2] + 0.9]});
      P.push({who: 'youngwoman', ...PAINTER_FIT, p: [HERO_TREE[0] + 0.95, 0, HERO_TREE[2] + 0.12], ...seq(lf, [[0, 'idle', 'happy'], [fr('s07', 'chicken'), 'point', 'grin'], [fea + 4, 'proud', 'grin'], [molt, 'idle', 'surprised']]), gaze: lf < yes ? tree : lf < molt ? 'cam' : [HERO_TREE[0], 0.8, HERO_TREE[2] + 0.9]});
      break; }
    case 's08': { // the resident takes in laundry, then gives the camera a look on "Imagine ... fake chores"
      const took = fr('s08', 'took'), up = fr('s08', 'up'), im = fr('s08', 'Imagine'), fake = fr('s08', 'fake'), L = LAUNDRY_P;
      S.laundry = lf < took ? 0 : lf < up + 4 ? 0.26 : lf < im ? 0.51 : 0.76; S.basket = lf < took + 8 ? 0 : lf < up + 12 ? 1 : lf < im + 8 ? 2 : 3;
      const u = ease(cl((lf - took) / (im - took))), x = mix(L[0] - 0.72, L[0] + 0.12, u);
      P.push({who: 'woman', ...RESIDENT_FIT, p: [x, 0, L[2] + 0.55], view: 'front', ...seq(lf, [[0, 'present', 'happy'], [up + 6, 'present', 'neutral'], [im, 'idle', 'tired'], [fake, 'shrug', 'smirk']]),
        gaze: lf < im - 4 ? [x + 0.2, 1.25, L[2]] : 'cam'});
      break; }
    case 's09': { // THE TURN: the shell goes see-through on "underneath", then the factory floor: riveter, crews, the 6,981 board
      S.xray = Math.round(T('s09', 'underneath') * 30);
      const num = fr('s09', '6,981'), bx = BOARD_P[0], bz = BOARD_P[2];
      P.push({who: 'shopper2', ...RIVETER_FIT, p: RIVETER_P, view: 'front', dir: -1, act: 'point', lf: 30, expr: lf < fr('s09', 'bombers') ? 'neutral' : 'happy', gaze: [RIVET_P[0], 0.75, RIVET_P[2]]});
      P.push({who: 'man', ...CARPENTER_FIT, p: [bx - 1.45, 0, bz + 0.45], ...seq(lf, [[0, 'idle', 'happy'], [num - 8, 'present', 'surprised'], [num + 30, 'cheer', 'grin']]), gaze: lf < num + 30 ? [bx, 1.6, bz] : 'cam'});
      P.push({who: 'youngwoman', ...PAINTER_FIT, p: [bx + 1.45, 0, bz + 0.45], ...seq(lf, [[0, 'idle', 'happy'], [num + 8, 'proud', 'grin'], [num + 44, 'cheer', 'grin']]), gaze: lf < num + 8 ? [bx, 1.6, bz] : 'cam'});
      factoryCrew(P, lf);
      break; }
    case 's10': { // golden hour on the roof: burlap? he scratches his head over the street
      const why = fr('s10', 'why'), bur = fr('s10', 'burlap'); S.flap = true;
      P.push({who: 'engineer1940', ...LEAD_FIT, p: a(-4.6, 1.5), ...seq(lf, [[0, 'chin', 'neutral'], [why + 2, 'think', 'worried'], [bur + 6, 'shrug', 'worried']]), gaze: lf < bur + 6 ? a(-3.9, 1.9) : 'cam'});
      break; }
    case 's11': { // dentist analogy: a quick look at the plant, "PLANT", done; the 100% PLASTIC tag was there all along
      const green = fr('s11', 'Green'), brain = fr('s11', 'brain'), says = fr('s11', 'says'), quits = fr('s11', 'quits'), flickAt = quits - 14;
      S.tag = cl((lf - quits + 2) / 11); S.cat = true; S.flick = lf > flickAt ? 0.55 * Math.exp(-(lf - flickAt) / 16) * Math.sin((lf - flickAt) / 2.1) : 0;
      const leaf: V3 = [PLANT_P[0], 1.1, PLANT_P[2]];
      P.push({who: 'engineer1940', ...LEAD_FIT, p: HERO_D, view: 'front', ...seq(lf, [[0, 'idle', 'neutral'], [green, 'chin', 'neutral'], [brain, 'think', 'neutral'], [says + 4, 'idle', 'happy'], [flickAt - 6, 'point', 'happy'], [quits, 'proud', 'smug']]),
        gaze: lf < quits ? leaf : 'cam'});
      break; }
    case 's12': S.recon = {at: fr('s12', 'Neighborhood'), tint: 'pass'}; break;
    case 's13': S.xray = Math.round(SHOT_REAL.s13 * 30) - 24;                                 // already see-through at the cut
      P.push({who: 'shopper2', ...RIVETER_FIT, p: RIVETER_P, view: 'front', dir: -1, act: 'point', lf: 30, expr: 'happy', gaze: [RIVET_P[0], 0.75, RIVET_P[2]]});
      factoryCrew(P, lf);
      break;
    case 's14': { // the engineer and the art director watch an empty amber sky
      const never = fr('s14', 'Never');
      P.push({who: 'engineer1940', ...LEAD_FIT, p: a(1.85, 9.9), view: 'back', ...seq(lf, [[0, 'idle'], [never + 6, 'shrug']])});
      P.push({who: 'goldman', ...DETLIE_FIT, p: a(3.05, 10.0), view: 'back', ...seq(lf, [[0, 'idle'], [never + 16, 'proud']])});
      break; }
    case 's15': { // best set ever built: he presents it to rows of empty seats; "zero ticket sales"
      S.chairs = true; const built = fr('s15', 'built'), zero = fr('s15', 'Zero'), sales = fr('s15', 'sales');
      P.push({who: 'goldman', ...DETLIE_FIT, p: CHAIR_DETLIE, view: 'front', ...seq(lf, [[0, 'present', 'grin'], [built, 'proud', 'smug'], [zero, 'idle', 'surprised'], [sales, 'shrug', 'worried']]),
        gaze: lf < zero ? 'cam' : lf < sales + 6 ? [CHAIR_DETLIE[0] - 1.2, 0.6, 10.6] : 'cam'});
      break; }
  }
  const Mt: MeterP[] = [];
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: [], cars: [], meters: Mt, things: {}, clock: 12, nStoryCars: 0, story: S};
}
