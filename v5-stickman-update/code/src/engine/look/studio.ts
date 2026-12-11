// ENGINE look/studio: standalone (no '@story' import, so a story's look.ts can import it without a cycle).
// ====================================================================================================================
// STUDIO LIGHTING PRESETS + MID-VIDEO MOOD SHIFT (Chunk C). Pure data / pure functions of the frame; nothing here changes an old
// Short unless its look.ts imports it. CLAUDE.md s2 palette: amber key #ffdfa8 vs navy fill (#1e3a5f-#3b5998), thin cool rim.
// ====================================================================================================================
import type {Tod} from './look';
export type StudioPresetName = 'warm' | 'cold' | 'thumbnail';
/** the story-level LIGHT_FX shape (a story's look.ts exports LIGHT_FX = (shot) => ...) */
export type StudioFx = {aoRadius: number; shadows: boolean; extent: number; bias: number; normalBias: number; fill: number; fillSky: string; fillGround: string};
export const STUDIO_KEY = '#ffdfa8', STUDIO_NAVY = '#1e3a5f', STUDIO_SLATE = '#3b5998', STUDIO_RIM = '#cfe0ff';
const STUDIO_BASE = {aoRadius: 0.3, shadows: true, extent: 12, bias: -0.0009, normalBias: 0.07};
/** warm = setup (amber key, navy fill); cold = after the twist (corporate / tense: cooler, stronger fill); thumbnail = frame 0 (bright, hero spot) */
export const STUDIO: Record<StudioPresetName, StudioFx> = {
  warm: {...STUDIO_BASE, fill: 0.12, fillSky: STUDIO_KEY, fillGround: STUDIO_SLATE},
  cold: {...STUDIO_BASE, fill: 0.22, fillSky: '#f0f2f8', fillGround: STUDIO_NAVY},
  thumbnail: {...STUDIO_BASE, fill: 0.3, fillSky: '#fff1d6', fillGround: STUDIO_SLATE},
};
/** LIGHT_FX for a story: `export const LIGHT_FX = studioFx(LIGHT_SHIFT.frame, (f) => shotAt(f).name ...)`. Simplest: pass the frame function. */
export const studioFx = (shiftFrame: number, firstShotFrame: (shot: string) => number, to: StudioPresetName = 'cold', from: StudioPresetName = 'warm') =>
  (shot: string): StudioFx => (firstShotFrame(shot) >= shiftFrame ? STUDIO[to] : STUDIO[from]);
/** time-of-day list for a one-time shift on a cut: `export const TOD = todShift(LIGHT_SHIFT.frame, 'day', 'golden')` */
export const todShift = (shiftFrame: number, from: Tod = 'day', to: Tod = 'golden'): [number, Tod][] => [[0, from], [shiftFrame / 30, to]];
// ---- Studio v3.5: 3 named MOOD presets ------------------------------------------------------------------------------
// The engine mood k (0..1) blends every light / fog / grade / face-light value toward a target palette. Before v3.5 that target
// was hard-wired blue; it now comes from a preset. 'noirBlue' holds the exact pre-v3.5 constants (Video.tsx), so a plain number
// MOOD (or a MOOD without .palette, e.g. 01's grocery kit) renders byte-for-byte as before.
export type MoodPresetName = 'noirBlue' | 'chaosRed' | 'golden' | 'nightLamp';
type Grade = {ky: number[]; sat: [number, number, number]; tintS: [number, number]; tintM: [number, number]; tintH: [number, number]; vig: [number, number]};
/** target values at k = 1. Colours are lerp targets from the Tod / preset rig; *I = intensity added (k-scaled); bounce/shaft = what
 *  is kept of the warm floor bounce / light shafts at k = 1 (noir 0 = off); face = how far the face light goes toward 'night'. */
export type MoodPalette = {sun: string; sunI: number; amb: string; ambI: number; sky: string; ground: string; hemiI: number; rim: string; rimI: number;
  bounce: number; practicals: number; halo: string; haloO: number; lamp: string; shaft: string; shaftKeep: number; tint: string; fog: string; face: number; bloom: number; grade: Grade};
export const MOOD_PRESETS: Record<MoodPresetName, MoodPalette> = {
  /** cool dramatic noir (the original engine mood: blue night, practical lamp pool, ice rim) */
  noirBlue: {sun: '#6d86e8', sunI: -1.8, amb: '#4a62c8', ambI: 0.3, sky: '#4a62c0', ground: '#141c40', hemiI: 0.1, rim: '#7fa0ff', rimI: 0.35,
    bounce: 0, practicals: 1, halo: '#7f9cff', haloO: 0.1, lamp: '#ffb060', shaft: '#6f8cff', shaftKeep: 0, tint: '#a3aedb', fog: '#1a2350', face: 1, bloom: 0.25,
    grade: {ky: [0.02, 0.1, 0.25, 0.5, 0.78, 0.93, 1], sat: [1.1, 1.0, 0.85], tintS: [0.05, -0.02], tintM: [0.045, -0.02], tintH: [0.015, 0.0], vig: [0.42, 0.36]}},
  /** warm sunset / orange-red tension haze (09_emu_war's turn): low red sun, ember fill, hot rim, heavy vignette */
  chaosRed: {sun: '#ff6a3a', sunI: -0.9, amb: '#b8432a', ambI: 0.2, sky: '#ff8a55', ground: '#4a1810', hemiI: 0.1, rim: '#ffb27a', rimI: 0.5,
    bounce: 0.6, practicals: 0, halo: '#ff7a4a', haloO: 0.08, lamp: '#ff9040', shaft: '#ff7a40', shaftKeep: 0.6, tint: '#eaa48c', fog: '#7a2e1c', face: 0.3, bloom: 0.3,
    grade: {ky: [0.02, 0.1, 0.26, 0.53, 0.8, 0.94, 1], sat: [1.15, 1.12, 0.95], tintS: [-0.03, 0.05], tintM: [-0.035, 0.045], tintH: [-0.02, 0.03], vig: [0.48, 0.34]}},
  /** bright high-energy sunlit warmth: stronger golden key, lifted mids, creamy highlights, light vignette */
  golden: {sun: '#ffc870', sunI: 0.9, amb: '#ffd9a0', ambI: 0.15, sky: '#ffe2a8', ground: '#6a4a2a', hemiI: 0.15, rim: '#fff0c8', rimI: 0.4,
    bounce: 1.4, practicals: 0, halo: '#ffd27a', haloO: 0.06, lamp: '#ffd490', shaft: '#ffe0a8', shaftKeep: 1.4, tint: '#ffe6c4', fog: '#e8b878', face: 0, bloom: 0.35,
    grade: {ky: [0.03, 0.13, 0.28, 0.56, 0.84, 0.96, 1], sat: [1.05, 1.18, 1.05], tintS: [-0.01, 0.015], tintM: [-0.02, 0.02], tintH: [-0.03, 0.025], vig: [0.25, 0.45]}},
  /** STUDIO V5 stickman night: deep cool moonlight, almost no ambient, warm practicals (set lamps + look.ts PRACTICALS) carry the
   *  picture, crushed blacks + heavy vignette. Faces stay readable (tint stays light, face light at night). Use from frame 0:
   *  moodShift(0, 'nightLamp') or as the turn: moodShift(LIGHT_SHIFT.frame, 'nightLamp', {ramp: 12}). */
  nightLamp: {sun: '#7d93e6', sunI: -3.4, amb: '#26346e', ambI: -0.05, sky: '#2c3c7a', ground: '#0a0e24', hemiI: -0.05, rim: '#a8c2ff', rimI: 0.9,
    bounce: 0, practicals: 0, halo: '#8fa8ff', haloO: 0.12, lamp: '#ffb060', shaft: '#ffc27a', shaftKeep: 0.8, tint: '#c4c8e4', fog: '#0c1230', face: 1, bloom: 0.3,
    grade: {ky: [0.0, 0.04, 0.12, 0.33, 0.64, 0.88, 1], sat: [1.12, 1.06, 0.92], tintS: [0.06, -0.03], tintM: [0.03, -0.01], tintH: [-0.02, 0.03], vig: [0.6, 0.28]}},
};
// ---- STUDIO V4: stylized 3-point toon lighting rig ------------------------------------------------------------------------
// Opt-in from a story's look.ts:  export const TOON_LIGHT = toonLight();   (or toonLight({rim: {intensity: 4}}) to tweak one value)
// Video.tsx then lights every shot with
//   KEY  = the sun / key directional, crisp shadow edge (small PCF radius) + a hard 2-step toon ramp on Capsule Hero bodies;
//   FILL = a warm, soft bounce from the camera side opposite the key (no shadow), plus a lower ambient / hemi share = more contrast;
//   RIM  = a strong back light kept behind the subject as seen from the camera, plus a view-space Fresnel rim on Capsule Hero
//          materials (silhouette separation against dark / gradient backdrops) and a stronger halo behind cut-out card characters.
// The MOOD curve still drives everything: key -> MOOD palette sun, fill -> palette sky colour (dimmer), rim + Fresnel -> palette rim,
// so moodShift(LIGHT_SHIFT.frame, 'noirBlue') turns warm daylight into cold tension with ice-blue rims. Without TOON_LIGHT nothing changes.
export type ToonLight = {
  key: {color: string; intensity: number; shadowRadius: number};
  /** height: fill light elevation (m per 8 m out); ambient: multiplier on the rig's hemi + ambient fill (< 1 = deeper shadows) */
  fill: {color: string; intensity: number; height: number; ambient: number};
  /** intensity: back light; fresnel: Capsule Hero rim strength; edge: Fresnel smoothstep band (crisp toon rim); halo: card halo opacity x */
  rim: {color: string; intensity: number; height: number; fresnel: number; edge: [number, number]; halo: number};
  /** 'hard' = 2-band Capsule Hero toon ramp (sharp terminator), 'soft' = the original 3-band ramp */
  ramp: 'hard' | 'soft';
};
export type ToonLightName = 'noxbitToon' | 'softToon' | 'nightToon';
export const TOON_LIGHTS: Record<ToonLightName, ToonLight> = {
  /** high-contrast Noxbit: amber key, warm peach fill, cool hot rim */
  noxbitToon: {key: {color: STUDIO_KEY, intensity: 6.6, shadowRadius: 1.5}, fill: {color: '#ffb98a', intensity: 1.1, height: 1.2, ambient: 0.72},
    rim: {color: '#d6e6ff', intensity: 3.2, height: 3.5, fresnel: 1.1, edge: [0.6, 0.7], halo: 1.5}, ramp: 'hard'},
  /** gentler: softer shadow edge, more fill, thinner rim */
  softToon: {key: {color: STUDIO_KEY, intensity: 6.3, shadowRadius: 4}, fill: {color: '#ffc8a0', intensity: 1.4, height: 1.5, ambient: 0.9},
    rim: {color: STUDIO_RIM, intensity: 2.2, height: 3.5, fresnel: 0.55, edge: [0.55, 0.72], halo: 1.2}, ramp: 'soft'},
  /** STUDIO V5 stickman night: cool moon key, low warm practical-coloured fill, thin ambient, hot ice rim (silhouettes pop off dark sets).
   *  Pair with moodShift(..., 'nightLamp') and look.ts PRACTICALS. */
  nightToon: {key: {color: '#b4c4ff', intensity: 6.2, shadowRadius: 2.5}, fill: {color: '#ffae70', intensity: 0.9, height: 1.0, ambient: 0.45},
    rim: {color: '#c2d4ff', intensity: 3.8, height: 3.5, fresnel: 1.3, edge: [0.58, 0.7], halo: 1.7}, ramp: 'hard'},
};
type DeepPartial<T> = {[K in keyof T]?: T[K] extends object ? (T[K] extends any[] ? T[K] : DeepPartial<T[K]>) : T[K]};
/** a toon rig preset with optional overrides: toonLight(), toonLight('softToon'), toonLight({rim: {fresnel: 1.2}}) */
export function toonLight(name: ToonLightName | DeepPartial<ToonLight> = 'noxbitToon', o: DeepPartial<ToonLight> = {}): ToonLight {
  const base = TOON_LIGHTS[typeof name === 'string' ? name : 'noxbitToon'], ov = typeof name === 'string' ? o : name;
  return {key: {...base.key, ...ov.key}, fill: {...base.fill, ...ov.fill}, rim: {...base.rim, ...ov.rim} as ToonLight['rim'], ramp: ov.ramp ?? base.ramp};
}

/** default strength k per preset when a story names one without an amount */
export const MOOD_DEFAULT_AMOUNT: Record<MoodPresetName, number> = {noirBlue: 0.3, chaosRed: 0.6, golden: 0.6, nightLamp: 0.85};
/** a MOOD curve: f -> k (what the engine has always read) + the palette k blends toward at frame f */
export type MoodCurve = ((f: number) => number) & {palette: (f: number) => MoodPalette};

const hexLerp = (a: string, b: string, t: number) => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16), c = (i: number) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0');
  return '#' + c(0) + c(1) + c(2);
};
const L = (a: number, b: number, t: number) => a + (b - a) * t;
/** blend two palettes (used for preset -> preset transitions); t = 0 -> a, 1 -> b */
export const lerpPalette = (a: MoodPalette, b: MoodPalette, t: number): MoodPalette => {
  if (t <= 0) return a; if (t >= 1) return b;
  const o: any = {};
  for (const k of Object.keys(a) as (keyof MoodPalette)[]) {
    const x = a[k] as any, y = b[k] as any;
    o[k] = typeof x === 'string' ? hexLerp(x, y, t) : typeof x === 'number' ? L(x, y, t) : null;
  }
  const g = a.grade, h = b.grade, l2 = (p: [number, number], q: [number, number]): [number, number] => [L(p[0], q[0], t), L(p[1], q[1], t)];
  o.grade = {ky: g.ky.map((v, i) => L(v, h.ky[i], t)), sat: [L(g.sat[0], h.sat[0], t), L(g.sat[1], h.sat[1], t), L(g.sat[2], h.sat[2], t)],
    tintS: l2(g.tintS, h.tintS), tintM: l2(g.tintM, h.tintM), tintH: l2(g.tintH, h.tintH), vig: l2(g.vig, h.vig)};
  return o as MoodPalette;
};
/** the palette a story's MOOD blends toward at frame f ('noirBlue' for a plain function = the pre-v3.5 engine) */
export const moodPaletteAt = (mood: (f: number) => number, f: number): MoodPalette => {
  const p = (mood as Partial<MoodCurve>).palette; return typeof p === 'function' ? p(f) : MOOD_PRESETS.noirBlue;
};
const smooth = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const asCurve = (k: (f: number) => number, palette: (f: number) => MoodPalette): MoodCurve => Object.assign(k, {palette});

/**
 * moodShift: the engine mood curve (look.ts MOOD) that turns on at the story turn. v3.5: pick one of 3 named presets.
 *   export const MOOD = moodShift(LIGHT_SHIFT.frame, 0.3)                       // legacy number = 'noirBlue' (hard step on the cut, like 06)
 *   export const MOOD = moodShift(LIGHT_SHIFT.frame, 'chaosRed', {ramp: 8})     // warm sunset tension haze (default amount 0.6)
 *   export const MOOD = moodShift(LIGHT_SHIFT.frame, 'golden', {amount: 0.5})   // bright sunlit high energy
 *   export const MOOD = moodShift(LIGHT_SHIFT.frame, 'noirBlue', {amount: 0.45, ramp: 15, deep: [[SHOT_START.s12, 0.66]]})
 * ramp = frames to ease in (0 = step on the cut, the shift should land on a cut); deep = [[frame, mood]] later steps (same preset).
 * For preset -> preset changes inside one Short use moodSequence().
 */
export function moodShift(shiftFrame: number, mood: number | MoodPresetName = 0.3, o: {ramp?: number; deep?: [number, number][]; amount?: number} = {}): MoodCurve {
  const preset: MoodPresetName = typeof mood === 'string' ? mood : 'noirBlue';
  const amount = typeof mood === 'number' ? mood : o.amount ?? MOOD_DEFAULT_AMOUNT[preset];
  const k = (f: number): number => {
    let m = 0;
    if (f >= shiftFrame) { const r = o.ramp ?? 0, e = r > 0 ? smooth((f - shiftFrame) / r) : 1; m = amount * e; }
    for (const [a, v] of o.deep ?? []) if (f >= a) m = v;
    return m;
  };
  const pal = MOOD_PRESETS[preset];
  return asCurve(k, () => pal);
}
/**
 * moodSequence: several preset shifts in one Short, each easing (ramp frames) from the previous preset + amount into the next.
 *   export const MOOD = moodSequence([{at: SHOT_START.s05, preset: 'golden', amount: 0.5}, {at: LIGHT_SHIFT.frame, preset: 'chaosRed'}], {ramp: 12})
 * Before the first step k = 0 (no mood). Steps must be in frame order.
 */
export function moodSequence(steps: {at: number; preset: MoodPresetName; amount?: number}[], o: {ramp?: number} = {}): MoodCurve {
  const S = steps.map((s) => ({...s, amount: s.amount ?? MOOD_DEFAULT_AMOUNT[s.preset], pal: MOOD_PRESETS[s.preset]}));
  const r = o.ramp ?? 10;
  const at = (f: number) => {
    let i = -1; for (let j = 0; j < S.length; j++) if (f >= S[j].at) i = j;
    if (i < 0) return {k: 0, pal: S[0]?.pal ?? MOOD_PRESETS.noirBlue};
    const e = r > 0 ? smooth((f - S[i].at) / r) : 1, prev = i > 0 ? S[i - 1] : null;
    return {k: L(prev ? prev.amount : 0, S[i].amount, e), pal: prev ? lerpPalette(prev.pal, S[i].pal, e) : S[i].pal};
  };
  return asCurve((f) => at(f).k, (f) => at(f).pal);
}

