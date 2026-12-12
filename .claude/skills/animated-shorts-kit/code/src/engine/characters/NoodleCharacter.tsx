// ENGINE characters/NoodleCharacter: "NOODLE 2.0", the recurring Noxbit hero from Short #13 (opt-in body model; older Shorts unchanged).
//
//   Whole video (cast.ts):  import {setCharModel} from '../../engine/characters/NoxbitCharacter';  setCharModel('noodle');
//   One hero in a stick cast: setCharModel('stick'); setNoodleHero(HERO);         (or PersonP.model: 'noodle' on one person)
//   Outfit colour per Short:  setNoodleOutfit('#4F8EF7')   (default coral #E35D6A; one person: Look.noodleTop)
//
// LOOK (2.5D flat cut-out, like the card rig, so the cinematic preset relights it and casts its shadow through the proxies):
//   - egg head (taller than wide, a touch wider at the crown), off-white, navy #1B2340 ink, a curled ink cowlick that lags / sways on head moves
//   - signature squint as the neutral face: screen-left eye open with a cyan glint, screen-right eye half-lidded with a FLAT lid line;
//     every other expression keeps a trace of it (right lid a little lower, right brow lower). Thick short brows; features centred low
//     (eyes at ~45 % of the head height). Mouths = the rig's lip-sync textures.
//   - short inverted-wedge torso (1 head tall, shoulders 1.3 x the head width with round corners, gently curved sides, FLAT rounded waist)
//     in the outfit colour with a darker hem; a short ink neck (0.15 head); tapered navy limbs (1.4x the round-1 thickness; hip / shoulder
//     -> wrist / ankle) with soft curved knees / elbows, arms at the
//     wedge's shoulder corners, legs tucked under the waist; round white mitts; big rounded cyan shoes with a darker sole + contact shadows
//   - ~4 heads tall, legs ~50 % of the height (own skeleton NOODLE_SK, swapped into the shared SK only while this person's pose / framing /
//     scarf is computed: withSkel); default stance = slight contrapposto (weight on one leg, hip drop, counter-tilt; side view: one foot
//     forward, one back). Own takes on recoil / pointAt (chars/acting NOODLE_POSES).
//   - cinematic preset: the ink is drawn unlit (no lamp / rim tint); round 3: the silhouette rim is a <= 1.5 px (at 540 wide) light line on
//     the OUTER edge facing the light, ink included (limbs, cowlick, head outline), so the navy parts separate from dark backgrounds
//     (cine.ts litCard + post.ts CardRimEffect read the textures' userData.inkLum)
// Same rig pose (computePose), so beats / REACT / faces / blink / autoListen / lip sync / charPts framing all work. Deterministic.
import React from 'react';
import * as THREE from 'three';
import {CHAR_MODEL, type CharModel} from './NoxbitCharacter';
import type {Look, View, HandK, PartTex} from '../chars_full/charparts';
import type {Pose} from '../chars_full/rig';
import {talkMouthTex, jawScale} from './mouths';
import {toonMouthTex} from './toonMouths';   // TOON CAST: small simple mouths   // full Rhubarb mouth set (navy ink)
import {noodleHang, STRIDE, setStrideOutline} from '../chars/stride';
import {toonOf, clothOf, TOON_EYES, type ToonStyle, type ToonCloth} from './toonStyle';   // TOON CAST (CLAUDE.md s15): per-character look on the cartoon build   // round 5: arms hang close to the body; toe-out

type V3 = [number, number, number];
type G = CanvasRenderingContext2D;

// ---------------- model selection + skeleton ----------------
const HEROES = new Set<string>();
/** make these `who`s Noodle bodies whatever the video default model is (PersonP.model still wins) */
export const setNoodleHero = (...who: string[]) => who.forEach((w) => HEROES.add(w));
export const modelOf = (m?: CharModel, who?: string): CharModel => m ?? (who !== undefined && HEROES.has(who) ? 'noodle' : CHAR_MODEL.model);
export const isNoodle = (m?: CharModel, who?: string) => modelOf(m, who) === 'noodle';

/** Noodle skeleton (metres before Look.scale). Round 2 proportions (head = 0.344):
 *    legs FH + S + T = 0.70 (50.1 % of 1.396), torso TOP + BOT = 0.345 (1 head, inverted wedge, shoulders 0.38 = 1.3 x the head width,
 *    flat rounded waist), neck = NECK + HC - RY - TOP = 0.052 (0.15 head), head 0.344 -> total 1.396 = 4.06 heads.
 *    Arms root at the wedge's OUTER edge (SX, SY; round 6: 0.17 -> 0.197, so the whole arm hangs outside the silhouette); UA / FA put the
 *    resting hands at mid-thigh (round 6: 0.215 / 0.205 -> 0.202 / 0.192).
 *  Extra keys read by shared code only when swapped in: CURL (cowlick above the head, framing), FK (face scale vs the 0.258 m head),
 *  NK (scarf neck loop scale), NB (scarf band height on the shoulders -> chin line, 0.5 = middle), TR (scarf torso collision radius). */
export const NOODLE_SK = {T: 0.33, S: 0.32, FH: 0.05, HX: 0.056, NECK: 0.30, HC: 0.224, SX: 0.197, SY: 0.245, UA: 0.202, FA: 0.192,
  RX: 0.142, RY: 0.172, TOP: 0.30, BOT: 0.045, CURL: 0.095, FK: 0.78, NK: 0.64, NB: 0.72, TR: 0.16};
/** torso outline (front view): neckline half-width, shoulder half-width, waist half-width, waist corner radius, shoulder drop,
 *  round 3: shoulder corner radius (0.2 x the head width 2 RX) + outward bulge of the side walls
 *  round 4: narrower wedge (waist ~60 % of the shoulder width as seen: was ~85 %), smaller waist corners, a gentler bulge
 *  round 5: waist back out to ~0.72 of the shoulder width (0.55-0.62 read as a bucket); thigh roots HX 0.045 -> 0.056 under it, so the
 *  two legs keep a leg's width between them at the hips */
const TORSO = {neck: 0.07, sh: 0.19, waist: 0.1, r: 0.03, shDrop: 0.04, shR: 0.057, bulge: 0.007};
/** NOODLE BUILD (opt-in, set once in cast.ts BEFORE anything renders; textures are cached on first use). 1 / 1 / 1 = the classic build,
 *  so older Shorts are unchanged. head = head size (the reference look: ~3 heads tall at 1.45), body = torso width, limbs = limb thickness,
 *  legs = leg length (0.8 = the short-legged reference build), hands / feet = mitt / shoe size, round = head width (1.2 = a circle),
 *  torso = torso height.
 *  His signature traits (cowlick, squint + glint, wedge torso, scarf, cyan shoes) stay; only the proportions change. */
export const NOODLE_BUILD = {head: 1, body: 1, limbs: 1, legs: 1, hands: 1, feet: 1, round: 1, torso: 1, neck: 1, bean: 0, egg: 0};
/** CARTOON BUILD (default from Short #13, CLAUDE.md s15): the reference-cartoon construction with Noodle's own marks. A big round head
 *  (~45 % of his height) sits OVER the top of an upright egg body (no neck), thin ink limbs, short legs, a costume on the egg (placket,
 *  2 buttons, a chest pocket with a cyan pen, a belt). Cowlick, squint + glint, cyan scarf and cyan shoes stay. cast.ts:
 *  setNoodleBuild(NOODLE_CARTOON). */
export const NOODLE_CARTOON: Partial<typeof NOODLE_BUILD> = {egg: 1, head: 1.7, round: 1.18, body: 1, torso: 1, limbs: 1, legs: 0.62, hands: 1.25, feet: 1.1, neck: -1.9};
/** NOODLE_CARTOON with long bodies (Short #13 face-off batch, from the user's reference): the same head and face a little smaller, a taller
 *  torso and longer legs, so two characters side by side fill the frame top to bottom (head ~30 % of the height instead of ~45 %). Opt-in. */
export const NOODLE_CARTOON_TALL: Partial<typeof NOODLE_BUILD> = {...NOODLE_CARTOON, head: 1.45, torso: 1.6, legs: 1.05, body: 1.05};
export const setNoodleBuild = (b: Partial<typeof NOODLE_BUILD>) => {
  Object.assign(NOODLE_BUILD, b);
  const B = NOODLE_BUILD, h = B.head, w = B.body, t = B.torso, S = NOODLE_SK as Record<string, number>;
  // round = head width vs height (1 = the classic egg, ~1.2 = a circle); torso = torso height (neck, shoulders and arm roots move up with it)
  // neck = the gap between the torso and the head (1 = classic 5 cm, 0 = the head sits ON the body, < 0 = it overlaps the collar)
  S.RX = 0.142 * h * B.round; S.RY = 0.172 * h; S.HC = S.RY + 0.052 * B.neck; S.FK = 0.78 * h; S.CURL = 0.095 * h;
  S.TOP = 0.30 * t; S.NECK = 0.30 * t; S.SY = 0.245 * t;
  S.SX = 0.197 * w; S.HX = 0.056 * w; S.TR = 0.16 * w; S.T = 0.33 * B.legs; S.S = 0.32 * B.legs;
  // bean = 0 the inverted wedge .. 1 a rounded bean (narrow rounded shoulders, full round belly: the reference cartoon body)
  const m = (a: number, b: number) => (a + (b - a) * B.bean) * w;
  Object.assign(TORSO, {neck: m(0.07, 0.085), sh: m(0.19, 0.155), waist: m(0.1, 0.17), r: m(0.03, 0.075), shR: m(0.057, 0.075), bulge: m(0.007, 0.02)});
  S.SX = TORSO.sh + 0.007 * w; HALF = null;
  if (B.egg) {   // the upright egg: 0.42 m tall (hips 6 cm above its bottom), half-width 0.205; arms come out of its sides under the chin
    S.TOP = 0.36 * t; S.BOT = 0.06 * t; S.NECK = S.TOP; S.SY = 0.58 * S.TOP;
    Object.assign(TORSO, {sh: 0.205 * w});
    const cy = (S.TOP - S.BOT) / 2, a = (S.TOP + S.BOT) / 2, u = (S.SY - cy) / a;
    S.SX = eggHalf(u) - 0.012 * w; S.HX = 0.06 * w; S.TR = 0.17 * w;
  }
};
/** egg body half-width at u = -1 (bottom) .. 1 (top): slimmer at the top, full belly */
const eggHalf = (u: number) => TORSO.sh * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.13 * u);
type SkObj = Record<string, number | undefined>;
/** every key a body skeleton may set. PX / PY (Clerk): scale of the hip-relative hand targets of the NOODLE_POSES (chars/acting), because
 *  its shoulders sit elsewhere; unset = 1 */
const KEYS = [...Object.keys(NOODLE_SK), 'PX', 'PY'];
const BASE = new WeakMap<object, SkObj>(), SWAPPED = new WeakMap<object, string>();
/** skeletons by body model ('noodle'; ClerkCharacter registers 'clerk'). Any other model = the base skeleton */
const SKELS: Record<string, SkObj> = {noodle: NOODLE_SK};
export const registerSkel = (model: CharModel, sk: SkObj) => { SKELS[model] = sk; };
const applySk = (s: SkObj, v: SkObj) => { for (const k of KEYS) { if (v[k] === undefined) delete s[k]; else s[k] = v[k]; } };
/** run fn with the shared skeleton object SK set to this person's skeleton (Noodle or the base one), then restore it. Nested calls for
 *  other people (e.g. a stage() call inside) swap back correctly. Only a Noodle / Clerk ever changes SK; everyone else runs fn() untouched. */
export function withSkel<T>(SK: object, model: CharModel | undefined, who: string | undefined, fn: () => T): T {
  const s = SK as SkObj, now = SWAPPED.get(SK) ?? '', m = modelOf(model, who), want = SKELS[m] ? m : '';
  if (want === now) return fn();
  let base = BASE.get(SK);
  if (!base) { base = {}; for (const k of KEYS) base[k] = s[k]; BASE.set(SK, base); }   // first swap always starts from the base values
  applySk(s, want ? SKELS[want] : base); SWAPPED.set(SK, want);
  try { return fn(); } finally { applySk(s, now ? SKELS[now] : base); SWAPPED.set(SK, now); }
}

// ---------------- signature palette (fixed) + outfit colour (per Short) ----------------
export const NOODLE_STYLE = {top: '#E35D6A', head: '#F6F1E7', ink: '#1B2340', mitt: '#FBF8F2', shoe: '#22D3EE', sole: '#0E8FA8', glint: '#22D3EE'};
/** the only per-Short change: the torso (outfit) colour */
export const setNoodleOutfit = (top: string) => { NOODLE_STYLE.top = top; };
const INK = () => NOODLE_STYLE.ink;
export const darker = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---------------- textures (cached canvases; anchor (ax, ay) = local origin, canvas y down) ----------------
const TEX = new Map<string, PartTex>();
export function mkTex(key: string, w: number, h: number, ax: number, ay: number, ppm: number, draw: (g: G) => void): PartTex {
  const hit = TEX.get(key); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = Math.ceil(w * ppm); c.height = Math.ceil(h * ppm);
  const g = c.getContext('2d')!; g.lineJoin = 'round'; g.lineCap = 'round'; g.translate(ax * ppm, ay * ppm); g.scale(ppm, ppm); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.userData.inkLum = 0.13;   // cinematic: marks a Noodle card: its navy ink is drawn unlit (pure #1B2340); only the outer lit edge gets the silhouette rim (cine.ts / post.ts)
  const p = {key, tex: t, w, h, ax, ay}; TEX.set(key, p); return p;
}
const K = NOODLE_SK;
/** TOON CAST: the look of the person being drawn RIGHT NOW (set at the top of NoodleHero, cleared once its JSX is built: render is
 *  synchronous, so the texture factories below read it). TK = its texture-cache suffix. null = the classic Noodle look. */
let TS: ToonStyle | null = null, TK = '';
/** egg outline (y up): a little wider at the crown */
const eggPts = (rx: number, ry: number) => { const pts: [number, number][] = [];
  for (let i = 0; i < 72; i++) { const t = (i / 72) * Math.PI * 2, s = Math.sin(t); pts.push([rx * Math.cos(t) * (1 + 0.06 * s), ry * s]); } return pts; };
const path = (g: G, pts: [number, number][]) => { g.beginPath(); g.moveTo(pts[0][0], -pts[0][1]); for (const q of pts.slice(1)) g.lineTo(q[0], -q[1]); g.closePath(); };
const HEAD_INK = 0.014;   // round 2: 30 % thinner (was 0.02)
// CARTOON BUILD: the big head keeps a heavy outline (1.6x), like the reference cartoons
const headTexN = () => mkTex('headN:egg' + TK, K.RX * 2.3 + 0.05, K.RY * 2 + 0.05, K.RX * 1.15 + 0.025, K.RY + 0.025, 1600, (g) => {
  path(g, eggPts(K.RX, K.RY)); g.fillStyle = TS ? TS.skin : NOODLE_STYLE.head; g.fill(); g.lineWidth = HEAD_INK * (NOODLE_BUILD.egg ? 1.6 : 1); g.strokeStyle = INK(); g.stroke();
});
/** cowlick: a tapered ink curl, base at the origin, rising and curling forward (+x) over the top */
const curlTex = () => mkTex('headN:curl', 0.1, 0.13, 0.03, 0.105, 1800, (g) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push([0.004 * u * u, 0.05 * u]); }
  const cx = 0.024, cy = 0.05;
  for (let i = 1; i <= 50; i++) { const u = i / 50, a = Math.PI - u * 1.62 * Math.PI, r = 0.024 - 0.013 * u; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  g.fillStyle = INK();
  pts.forEach(([x, y], i) => { const u = i / (pts.length - 1), r = (0.03 - 0.022 * u) / 2; g.beginPath(); g.arc(x, -y, r, 0, Math.PI * 2); g.fill(); });
});
/** inverted-wedge torso (anchor = hips), about 1 head tall. front / back: broad shoulders (1.3 x the head width) with ROUND corners
 *  (radius 0.2 x the head width) -> gently curved sides tapering in -> a FLAT waist with rounded corners (no point; the legs tuck under
 *  it); side: slimmer, small chest. Round 3: every corner is filleted (tangent curves), so it never reads as a hexagon. */
const torsoPts = (view: View): [number, number][] => {
  type P2 = [number, number];
  if (NOODLE_BUILD.egg) {   // CARTOON BUILD: an upright egg (slimmer in the side view)
    const top = K.TOP, bot = -K.BOT, cy = (top + bot) / 2, a = (top - bot) / 2, k = view === 'side' ? 0.8 : 1, out: P2[] = [];
    for (let i = 0; i < 96; i++) { const t = (i / 96) * Math.PI * 2, u = Math.sin(t); out.push([k * Math.sign(Math.cos(t)) * eggHalf(u) * Math.abs(Math.cos(t)) / Math.max(1e-6, Math.sqrt(Math.max(0, 1 - u * u))), cy + a * u]); }
    return out;
  }
  /** right half outline from the top centre down to the bottom centre (sx = 1) or its mirror (sx = -1). Corners: neckline (small fillet),
   *  shoulder (rS), waist (r); the side wall between the shoulder and waist fillets bulges out by `bulge` (sin^2: no kink at its ends) */
  const half = (sx: number, top: number, sh: number, waist: number, r: number, rS: number, bulge: number) => {
    const yS = K.TOP - TORSO.shDrop, yB = -K.BOT;
    const V: P2[] = [[0, K.TOP], [top, K.TOP], [sh, yS], [waist, yB], [0, yB]], R = [0, 0.03, rS, r, 0];
    const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]], ln = (a: P2) => Math.hypot(a[0], a[1]);
    const out: P2[] = [V[0]];
    let wallFrom = -1, wallTo = -1;
    for (let i = 1; i < V.length - 1; i++) {
      const a = sub(V[i - 1], V[i]), b = sub(V[i + 1], V[i]), la = ln(a), lb = ln(b);
      const th = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (la * lb))));   // interior angle
      const t = Math.min(R[i] / Math.tan(th / 2), 0.45 * la, 0.45 * lb);                          // tangent distance of the fillet
      const p0: P2 = [V[i][0] + a[0] / la * t, V[i][1] + a[1] / la * t], p1: P2 = [V[i][0] + b[0] / lb * t, V[i][1] + b[1] / lb * t];
      if (i === 3) wallTo = out.length;   // the wall ends where the waist fillet starts
      for (let j = 0; j <= 10; j++) { const u = j / 10, w = 1 - u;   // quadratic Bezier p0 -> corner -> p1 (tangent at both ends)
        out.push([w * w * p0[0] + 2 * w * u * V[i][0] + u * u * p1[0], w * w * p0[1] + 2 * w * u * V[i][1] + u * u * p1[1]]); }
      if (i === 2) wallFrom = out.length - 1;
    }
    out.push(V[V.length - 1]);
    // side wall: resample the straight run between the shoulder and waist fillets with an outward bulge
    const A = out[wallFrom], B = out[wallTo], d = sub(B, A), L = ln(d), nx = d[1] / L, ny = -d[0] / L;   // outward normal (right half)
    const wall: P2[] = [];
    for (let j = 1; j < 12; j++) { const u = j / 12, s = bulge * Math.sin(Math.PI * u) ** 2; wall.push([A[0] + d[0] * u + nx * s, A[1] + d[1] * u + ny * s]); }
    const pts = [...out.slice(0, wallFrom + 1), ...wall, ...out.slice(wallTo)];
    return pts.map(([x, y]) => [sx * x, y] as P2);
  };
  const T = TORSO;
  if (view === 'side') { const fr = half(1, 0.045, 0.085, 0.062, 0.026, 0.04, 0.012), bk = half(-1, 0.045, 0.078, 0.054, 0.026, 0.04, 0.004); return [...fr, ...bk.reverse()]; }
  const r = half(1, T.neck, T.sh, T.waist, T.r, T.shR, T.bulge), l = half(-1, T.neck, T.sh, T.waist, T.r, T.shR, T.bulge);
  return [...r, ...l.reverse()];
};
/** round 6: half-width of the DRAWN front / back torso (outline + its ink stroke) at height y (torso-local, hips = 0). Below the waist it
 *  fades from the waist width to 0 over 4 cm (no jump for the arm clamp in chars/stride); above the neckline 0 */
let HALF: [number, number][] | null = null;
export function torsoHalfW(y: number): number {
  const P = (HALF ??= torsoPts('front')), at = (yy: number) => { let m = 0;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] - yy) * (b[1] - yy) > 0 || a[1] === b[1]) continue; m = Math.max(m, a[0] + (b[0] - a[0]) * (yy - a[1]) / (b[1] - a[1])); }
    return m > 0 ? m + 0.0075 : 0; };
  const yB = -K.BOT + 0.012;   // just above the waist corners' fillet
  if (y > K.TOP) return 0;
  return y >= yB ? at(y) : at(yB) * Math.max(0, 1 - (yB - y) / 0.04);
}
setStrideOutline(torsoHalfW);
// the card is as wide as the build's shoulders (a fixed 0.44 m card clipped a wide torso flat at the sides)
const bodyTexN = (view: View, col: string) => outfitTag(mkTex(`bodyN:${view === 'side' ? 'side' : NOODLE_BUILD.egg && view === 'back' ? 'back' : 'front'}:${col}${TK}`, Math.max(0.44, 2 * TORSO.sh + 0.08), K.TOP + K.BOT + 0.06, Math.max(0.22, TORSO.sh + 0.04), K.TOP + 0.03, 1100, (g) => {
  const pts = torsoPts(view);
  path(g, pts); g.fillStyle = col; g.fill();
  if (TS) toonCostume(g, pts, view, TS);
  else if (NOODLE_BUILD.egg) {   // CARTOON BUILD costume: trousers under a belt, placket + 2 buttons, chest pocket with a cyan pen (front only)
    const dk = darker(col, 0.72), ink = INK(), front = view === 'front';
    g.save(); path(g, pts); g.clip();
    g.fillStyle = darker(col, 0.8); g.fillRect(-0.5, 0.0, 1, 0.2);                       // trousers (below the hips)
    g.fillStyle = '#5B4636'; g.fillRect(-0.5, -0.045, 1, 0.045);                        // belt
    if (front) {
      g.fillStyle = '#D9C27A'; g.fillRect(-0.022, -0.042, 0.044, 0.039);                // buckle
      g.strokeStyle = dk; g.lineWidth = 0.007; g.beginPath(); g.moveTo(0, -K.TOP + 0.06); g.lineTo(0, -0.05); g.stroke();   // placket
      g.fillStyle = dk; for (const y of [0.1, 0.18]) { g.beginPath(); g.arc(0.022, -y, 0.011, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = NOODLE_STYLE.glint; g.fillRect(-0.118, -0.235, 0.013, 0.06);          // the cyan pen, peeking out of the pocket
      g.fillStyle = dk; g.beginPath(); g.moveTo(-0.15, -0.19); g.lineTo(-0.065, -0.19); g.lineTo(-0.07, -0.125); g.quadraticCurveTo(-0.107, -0.11, -0.145, -0.125); g.closePath(); g.fill();   // pocket
    }
    g.restore();
  } else { g.save(); path(g, pts); g.clip(); g.fillStyle = darker(col, 0.74); g.fillRect(-0.5, -0.03, 1, 0.1); g.restore(); }   // hem band
  path(g, pts); g.lineWidth = 0.015; g.strokeStyle = INK(); g.stroke();
}), col);
// ---------------- TOON CAST parts (CLAUDE.md s15). Canvas y = DOWN = -world y; head parts are anchored at the head centre. ----------------
const ink = (g: G, w: number) => { g.lineWidth = w; g.strokeStyle = INK(); g.stroke(); };
/** the costume on the egg body (front view gets the details; side / back only the trousers + waistband) */
function toonCostume(g: G, pts: [number, number][], view: View, T: ToonStyle) {
  const front = view === 'front', dk = darker(T.top, 0.74), C = clothOf(T);
  g.save(); path(g, pts); g.clip();
  if (C?.print) clothPrint(g, C.print);                                                                      // CLOTH: the top's print, under everything
  g.fillStyle = T.bottom; g.fillRect(-0.6, 0.0, 1.2, 0.3);                                                   // trousers below the hips
  if (C) raised(g, true);                                                                                    // CLOTH: belt / pocket / tie sit ON the fabric
  if (T.costume === 'hoodie') {
    g.fillStyle = darker(T.top, 0.84); g.fillRect(-0.6, -0.045, 1.2, 0.045);                                 // ribbed waistband
    if (front) {
      g.beginPath(); g.moveTo(-0.12, -0.055); g.lineTo(0.12, -0.055); g.lineTo(0.088, -0.135); g.quadraticCurveTo(0, -0.15, -0.088, -0.135); g.closePath();
      g.fillStyle = darker(T.top, 0.9); g.fill(); g.lineWidth = 0.007; g.strokeStyle = dk; g.stroke();          // kangaroo pocket
      g.lineCap = 'round'; g.strokeStyle = T.accent ?? '#F4F4F0'; g.lineWidth = 0.008;
      for (const x of [-0.035, 0.035]) { g.beginPath(); g.moveTo(x, -0.255); g.quadraticCurveTo(x * 1.2, -0.21, x * 1.1, -0.17); g.stroke(); }   // drawstrings
      g.fillStyle = INK(); for (const x of [-0.0385, 0.0385]) { g.beginPath(); g.arc(x, -0.165, 0.007, 0, Math.PI * 2); g.fill(); }
    }
  } else if (T.costume === 'shirt') {
    g.fillStyle = '#5B4636'; g.fillRect(-0.6, -0.045, 1.2, 0.045);                                           // belt
    if (front) {
      g.fillStyle = '#D9C27A'; g.fillRect(-0.022, -0.042, 0.044, 0.039);
      g.strokeStyle = dk; g.lineWidth = 0.007; g.beginPath(); g.moveTo(0, -0.27); g.lineTo(0, -0.05); g.stroke();
      g.fillStyle = dk; for (const y of [0.1, 0.18]) { g.beginPath(); g.arc(0.022, -y, 0.011, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.moveTo(-0.15, -0.19); g.lineTo(-0.065, -0.19); g.lineTo(-0.07, -0.125); g.quadraticCurveTo(-0.107, -0.11, -0.145, -0.125); g.closePath(); g.fill();
    }
  } else {   // suit / vest: shirt V + tie / bow tie, lapel lines, 2 buttons
    g.fillStyle = darker(T.top, 0.85); g.fillRect(-0.6, -0.03, 1.2, 0.03);
    if (front) {
      const vy = T.costume === 'suit' ? -0.12 : -0.08;
      g.beginPath(); g.moveTo(-0.085, -0.3); g.lineTo(0.085, -0.3); g.lineTo(0, vy); g.closePath(); g.fillStyle = T.shirt ?? '#F2F2EE'; g.fill();
      g.lineWidth = 0.007; g.strokeStyle = dk; g.beginPath(); g.moveTo(-0.085, -0.3); g.lineTo(0, vy); g.lineTo(0.085, -0.3); g.stroke();
      g.beginPath(); g.moveTo(-0.075, -0.27); g.lineTo(-0.11, -0.2); g.lineTo(-0.02, vy - 0.01); g.stroke();    // left lapel
      g.beginPath(); g.moveTo(0.075, -0.27); g.lineTo(0.11, -0.2); g.lineTo(0.02, vy - 0.01); g.stroke();       // right lapel
      g.fillStyle = T.tie ?? '#B5483A';
      if (T.costume === 'suit') { g.beginPath(); g.moveTo(-0.014, -0.255); g.lineTo(0.014, -0.255); g.lineTo(0.02, vy + 0.03); g.lineTo(0, vy + 0.005); g.lineTo(-0.02, vy + 0.03); g.closePath(); g.fill(); }
      else { g.beginPath(); g.moveTo(0, -0.24); g.lineTo(-0.042, -0.262); g.lineTo(-0.042, -0.218); g.closePath(); g.moveTo(0, -0.24); g.lineTo(0.042, -0.262); g.lineTo(0.042, -0.218); g.closePath(); g.fill();
        g.beginPath(); g.arc(0, -0.24, 0.011, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = dk; for (const y of [vy + 0.06, vy + 0.115]) if (-y > 0.03) { g.beginPath(); g.arc(0, y, 0.01, 0, Math.PI * 2); g.fill(); }
    }
  }
  if (C) { raised(g, false); clothFinish(g, pts, view, T, C); }
  g.restore();
}
// ---------------- CLOTH (opt-in, toonStyle setToonCloth): painted fabric volume. Pure canvas drawing, built once per texture. ----------------
const lumOf = (c: string) => { const k = new THREE.Color(c); return 0.299 * k.r + 0.587 * k.g + 0.114 * k.b; };
/** a small soft drop shadow under what is drawn next (shadow offsets are in device pixels: scale by the canvas transform) */
function raised(g: G, on: boolean) {
  const sc = g.getTransform().a;
  if (!on) { g.shadowColor = 'rgba(0,0,0,0)'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0; return; }
  g.shadowColor = 'rgba(12,16,34,0.42)'; g.shadowBlur = 0.007 * sc; g.shadowOffsetX = 0.003 * sc; g.shadowOffsetY = 0.006 * sc;
}
/** the all-over print on the top (above the hips) */
function clothPrint(g: G, pr: NonNullable<ToonCloth['print']>) {
  g.save(); g.beginPath(); g.rect(-0.6, -0.8, 1.2, 0.8); g.clip(); g.fillStyle = pr.col; g.strokeStyle = pr.col;
  if (pr.kind === 'dots') { for (let r = 0, y = -0.78; y < 0; y += 0.034, r++) for (let x = -0.6 + (r % 2) * 0.017; x < 0.6; x += 0.034) { g.beginPath(); g.arc(x, y, 0.0065, 0, Math.PI * 2); g.fill(); } }
  else if (pr.kind === 'stripes') { g.lineWidth = 0.012; for (let x = -0.6; x < 0.6; x += 0.042) { g.beginPath(); g.moveTo(x, -0.8); g.lineTo(x, 0); g.stroke(); } }
  else { g.globalAlpha = 0.32; for (let y = -0.8; y < 0; y += 0.05) g.fillRect(-0.6, y, 1.2, 0.02); for (let x = -0.6; x < 0.6; x += 0.05) g.fillRect(x, -0.8, 0.02, 0.8); }
  g.restore();
}
/** soft round volume inside the current clip: a lit spot up-left, darker toward the rim (ellipse rx x ry around cx, cy) */
function volume(g: G, cx: number, cy: number, rx: number, ry: number, s: number, edge = 1) {
  g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
  let gr = g.createRadialGradient(-rx * 0.3, -rx * 0.38, 0, -rx * 0.3, -rx * 0.38, rx * 1.05);
  gr.addColorStop(0, `rgba(255,248,232,${0.3 * s})`); gr.addColorStop(0.55, 'rgba(255,248,232,0)'); g.fillStyle = gr; g.fillRect(-rx * 2, -rx * 2, rx * 4, rx * 4);
  gr = g.createRadialGradient(rx * 0.08, 0, rx * 0.45, rx * 0.08, 0, rx * 1.1);
  gr.addColorStop(0, 'rgba(16,20,40,0)'); gr.addColorStop(1, `rgba(16,20,40,${0.5 * s * edge})`); g.fillStyle = gr; g.fillRect(-rx * 2, -rx * 2, rx * 4, rx * 4);
  g.restore();
}
/** weave + round shading + the head's shadow on the shoulders + stitched seams (inside the torso clip) */
function clothFinish(g: G, pts: [number, number][], view: View, T: ToonStyle, C: ToonCloth) {
  const sh = TORSO.sh, top = -K.TOP, bot = K.BOT, cy = (top + bot) / 2, ry = (bot - top) / 2;
  const edge = Math.min(1, Math.max(0.25, (lumOf(T.top) - 0.1) / 0.4));   // dark suits darken less (their rim would turn into ink)
  const w = C.weave ?? 0;
  if (w > 0) {   // fine cloth grain: alternating dark / light threads
    g.lineWidth = 0.0017;
    g.strokeStyle = `rgba(10,14,30,${0.09 * w})`; for (let y = top - 0.02; y < bot + 0.02; y += 0.0056) { g.beginPath(); g.moveTo(-0.6, y); g.lineTo(0.6, y + 0.002); g.stroke(); }
    g.strokeStyle = `rgba(255,255,255,${0.06 * w})`; for (let x = -0.6; x < 0.6; x += 0.0056) { g.beginPath(); g.moveTo(x, top - 0.02); g.lineTo(x + 0.002, bot + 0.02); g.stroke(); }
  }
  if (C.stitch) {   // dashed seams: an inset of the outline (the side seams), and the waistband
    const sc = g.getTransform().a; void sc;
    g.save(); g.beginPath(); g.rect(-0.6, top - 0.05, 1.2, -top + 0.05 - 0.05); g.clip();
    g.setLineDash([0.011, 0.008]); g.lineWidth = 0.0042; g.strokeStyle = darker(T.top, 0.6);
    const ins = pts.map(([x, y]): [number, number] => [x * 0.86, -cy + (y + cy) * 0.9]);
    path(g, ins); g.stroke();
    g.beginPath(); g.moveTo(-0.6, -0.062); g.lineTo(0.6, -0.062); g.stroke();
    g.restore(); g.setLineDash([]);
  }
  const s = C.shade ?? 0;
  if (s > 0) {
    volume(g, view === 'side' ? -0.01 : 0, cy - 0.01, sh * 1.02, ry * 1.04, s, edge);
    // the big head's soft shadow across the shoulders
    g.save(); g.translate(0, top); g.scale(1, 0.32);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, sh * 0.95); gr.addColorStop(0, `rgba(16,20,40,${0.42 * s * edge})`); gr.addColorStop(1, 'rgba(16,20,40,0)');
    g.fillStyle = gr; g.fillRect(-sh * 2, -sh, sh * 4, sh * 2); g.restore();
  }
}
/** hoodie: the hood bunched round the base of the head (a thick collar; the head covers its middle) */
const hoodTex = (col: string) => mkTex(`toonHood:${col}${TK}`, 2 * TORSO.sh + 0.06, 0.16, TORSO.sh + 0.03, 0.08, 1100, (g) => {
  g.beginPath(); g.ellipse(0, 0, TORSO.sh * 0.88, 0.062, 0, 0, Math.PI * 2); g.fillStyle = darker(col, 0.88); g.fill();
  const C = clothOf(TS); if (C?.shade) { g.save(); g.clip(); volume(g, 0, 0, TORSO.sh * 0.88, 0.062, C.shade); g.restore(); g.beginPath(); g.ellipse(0, 0, TORSO.sh * 0.88, 0.062, 0, 0, Math.PI * 2); }
  ink(g, 0.012);
  g.beginPath(); g.ellipse(0, -0.006, TORSO.sh * 0.6, 0.03, 0, 0, Math.PI); g.lineWidth = 0.006; g.strokeStyle = darker(col, 0.7); g.stroke();
});
/** hair in front of the head, under the hat: tufts (at the temples), slick (a side-parted cap), spiky (zigzag crown), bob */
const hairTex = (kind: string, col: string) => mkTex(`toonHair:${kind}:${col}${TK}`, K.RX * 2.6, K.RY * 2.6, K.RX * 1.3, K.RY * 1.4, 1400, (g) => {
  const RX = K.RX, RY = K.RY; g.fillStyle = col;
  const fillInk = () => { g.fill(); ink(g, 0.009); };
  if (kind === 'tufts') for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * RX * 0.8, -RY * 0.5); g.lineTo(s * RX * 1.12, -RY * 0.36); g.lineTo(s * RX * 0.96, -RY * 0.27); g.lineTo(s * RX * 1.1, -RY * 0.16);
    g.lineTo(s * RX * 0.94, -RY * 0.08); g.lineTo(s * RX * 0.86, -RY * 0.3); g.closePath(); fillInk();
  } else if (kind === 'slick' || kind === 'bob') {
    const low = kind === 'bob' ? -0.05 : 0.3;
    g.beginPath(); g.moveTo(-RX * 1.02, -RY * low);
    for (let i = 0; i <= 40; i++) { const a = Math.PI + (i / 40) * Math.PI; g.lineTo(RX * 1.03 * Math.cos(a), RY * 1.04 * Math.sin(a) * (1 - 0.0) ); }
    g.lineTo(RX * 1.02, -RY * low); g.quadraticCurveTo(RX * 0.4, -RY * (low + 0.3), -RX * 0.2, -RY * (low + 0.08)); g.quadraticCurveTo(-RX * 0.7, -RY * (low + 0.2), -RX * 1.02, -RY * low); g.closePath(); fillInk();
    g.beginPath(); g.moveTo(-RX * 0.3, -RY * 1.0); g.quadraticCurveTo(-RX * 0.25, -RY * 0.7, -RX * 0.2, -RY * (low + 0.1)); g.lineWidth = 0.008; g.strokeStyle = darker(col, 0.6); g.stroke();   // the parting
  } else {   // spiky
    g.beginPath(); g.moveTo(-RX * 0.95, -RY * 0.4);
    const n = 7; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 + i / n), r = i % 2 ? 1.22 : 1.0; g.lineTo(RX * r * Math.cos(a), RY * r * Math.sin(a)); }
    g.lineTo(RX * 0.95, -RY * 0.4); g.quadraticCurveTo(0, -RY * 0.62, -RX * 0.95, -RY * 0.4); g.closePath(); fillInk();
  }
});
/** hats (front view; the side view reuses it, shifted back): beanie / peaked cap / party cone / bowler */
/** fill the current path; with CLOTH shade, round volume on it too (the path survives for the ink stroke after) */
const fillVol = (g: G, col: string, cx: number, cy: number, rx: number, ry: number) => { g.fillStyle = col; g.fill(); const C = clothOf(TS);
  if (C?.shade) { g.save(); g.clip(); volume(g, cx, cy, rx, ry, C.shade); g.restore(); } };
const hatTex = (h: NonNullable<ToonStyle['hat']>) => mkTex(`toonHat:${h.kind}:${h.col}${TK}`, K.RX * 2.8, K.RY * 3.2, K.RX * 1.4, K.RY * 2.1, 1400, (g) => {
  const RX = K.RX, RY = K.RY;
  if (h.kind === 'beanie') {
    g.beginPath(); g.moveTo(-RX * 1.03, -RY * 0.42); for (let i = 0; i <= 40; i++) { const a = Math.PI + (i / 40) * Math.PI; g.lineTo(RX * 1.03 * Math.cos(a), -RY * 0.42 + RY * 0.74 * Math.sin(a)); }
    g.closePath(); fillVol(g, h.col, 0, -RY * 0.8, RX * 1.03, RY * 0.4); ink(g, 0.012);
    g.lineWidth = 0.006; g.strokeStyle = darker(h.col, 0.8); for (const x of [-0.5, -0.17, 0.17, 0.5]) { g.beginPath(); g.moveTo(RX * x, -RY * 0.62); g.quadraticCurveTo(RX * x * 1.1, -RY * 0.92, RX * x * 0.7, -RY * 1.08); g.stroke(); }   // knit lines
    g.beginPath(); g.roundRect(-RX * 1.06, -RY * 0.63, RX * 2.12, RY * 0.27, RY * 0.1); g.fillStyle = h.band; g.fill(); ink(g, 0.011);   // folded band
    g.lineWidth = 0.005; g.strokeStyle = darker(h.band, 0.78); for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(RX * 0.15 * i, -RY * 0.6); g.lineTo(RX * 0.15 * i, -RY * 0.39); g.stroke(); }
    if (h.pom) { g.beginPath(); g.arc(0, -RY * 1.2, RY * 0.17, 0, Math.PI * 2); g.fillStyle = h.pom; g.fill(); ink(g, 0.011); }
  } else if (h.kind === 'cap') {
    g.beginPath(); g.moveTo(-RX * 0.86, -RY * 0.52); g.lineTo(-RX * 1.06, -RY * 1.02); g.quadraticCurveTo(0, -RY * 1.22, RX * 1.06, -RY * 1.02); g.lineTo(RX * 0.86, -RY * 0.52); g.closePath();
    fillVol(g, h.col, 0, -RY * 0.87, RX * 1.06, RY * 0.36); ink(g, 0.012);
    if (clothOf(TS)?.stitch) { g.save(); g.setLineDash([0.012, 0.008]); g.lineWidth = 0.005; g.strokeStyle = darker(h.col, 0.62);   // stitched crown panels
      for (const x of [-0.45, 0, 0.45]) { g.beginPath(); g.moveTo(RX * x * 1.5, -RY * 0.74); g.quadraticCurveTo(RX * x * 1.35, -RY * 0.98, RX * x * 0.9, -RY * 1.13); g.stroke(); } g.restore(); }
    g.beginPath(); g.roundRect(-RX * 0.9, -RY * 0.72, RX * 1.8, RY * 0.22, RY * 0.04); g.fillStyle = h.band; g.fill(); ink(g, 0.01);
    g.beginPath(); g.ellipse(0, -RY * 0.5, RX * 0.98, RY * 0.13, 0, 0, Math.PI); g.fillStyle = '#16181C'; g.fill(); ink(g, 0.01);   // visor
    if (h.badge) { g.beginPath(); g.arc(0, -RY * 0.84, RY * 0.09, 0, Math.PI * 2); g.fillStyle = h.badge; g.fill(); ink(g, 0.006); }
  } else if (h.kind === 'party') {
    const by = -RY * 0.72, ty = -RY * 1.95, w = RX * 0.48;
    g.save(); g.beginPath(); g.moveTo(-w, by); g.lineTo(0, ty); g.lineTo(w, by); g.quadraticCurveTo(0, by + RY * 0.08, -w, by); g.closePath(); g.fillStyle = h.col; g.fill(); g.clip();
    g.strokeStyle = h.stripe; g.lineWidth = RY * 0.12; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(-w * 1.5, by - RY * 0.3 * i - RY * 0.2); g.lineTo(w * 1.5, by - RY * 0.3 * i - RY * 0.55); g.stroke(); }
    { const C = clothOf(TS); if (C?.shade) volume(g, 0, (by + ty) / 2, w, (by - ty) / 2, C.shade); }
    g.restore(); g.beginPath(); g.moveTo(-w, by); g.lineTo(0, ty); g.lineTo(w, by); g.quadraticCurveTo(0, by + RY * 0.08, -w, by); g.closePath(); ink(g, 0.011);
    if (h.pom) { g.beginPath(); g.arc(0, ty, RY * 0.12, 0, Math.PI * 2); g.fillStyle = h.pom; g.fill(); ink(g, 0.009); }
  } else {   // bowler
    g.beginPath(); g.ellipse(0, -RY * 0.62, RX * 1.12, RY * 0.12, 0, 0, Math.PI * 2); g.fillStyle = h.col; g.fill(); ink(g, 0.011);
    g.beginPath(); g.moveTo(-RX * 0.78, -RY * 0.64); g.bezierCurveTo(-RX * 0.8, -RY * 1.35, RX * 0.8, -RY * 1.35, RX * 0.78, -RY * 0.64); g.closePath(); fillVol(g, h.col, 0, -RY * 0.95, RX * 0.8, RY * 0.34); ink(g, 0.011);
    g.beginPath(); g.rect(-RX * 0.78, -RY * 0.8, RX * 1.56, RY * 0.13); g.fillStyle = h.band; g.fill();
  }
});
/** moustache (face units, under the eyes) and round glasses (around both eyes) */
const tacheTex = () => mkTex(`toonTache${TK}`, 0.14, 0.06, 0.07, 0.03, 2000, (g) => {
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.024, 0.002, 0.028, 0.012, s * 0.25, 0, Math.PI * 2); g.fillStyle = TS?.tache ?? '#555'; g.fill(); ink(g, 0.005); }
});
const specsTex = () => mkTex(`toonSpecs${TK}`, 0.28, 0.1, 0.14, 0.05, 2000, (g) => {
  g.strokeStyle = TS?.specs ?? '#222'; g.lineWidth = 0.007;
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * EX, 0.004, 0.036, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill(); g.stroke(); }
  g.beginPath(); g.moveTo(-EX + 0.036, 0); g.quadraticCurveTo(0, -0.012, EX - 0.036, 0); g.stroke();
});
/** round 5: marks the torso card as the OUTFIT (its colour): the cinematic finish keeps it within +-10 % of that colour's saturation and
 *  brightness, so the warm grade / vibrance cannot push coral to pure red (post.ts FinishEffect + CardRimEffect mask) */
function outfitTag(p: PartTex, col: string): PartTex {
  if (TS && col !== NOODLE_STYLE.top) return p;   // TOON CAST: the grade clamp holds ONE outfit colour (the hero's); other costumes grade freely
  (p.tex.userData as any).outfit = col; return p; }
/** tapered navy limb hanging down from its joint (k < 1 = the far leg, that much darker) */
export const limbTexN = (w0: number, w1: number, len: number, k = 1) => mkTex(`limbN:${w0}:${w1}:${len.toFixed(3)}${k < 1 ? ':d' + k : ''}`, w0 + 0.02, len + w0 + 0.02, w0 / 2 + 0.01, w0 / 2 + 0.01, 1000, (g) => {
  g.fillStyle = k < 1 ? darker(INK(), k) : INK(); g.beginPath(); g.moveTo(-w0 / 2, 0); g.lineTo(w0 / 2, 0); g.lineTo(w1 / 2, len); g.lineTo(-w1 / 2, len); g.closePath(); g.fill();
  g.beginPath(); g.arc(0, 0, w0 / 2, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(0, len, w1 / 2, 0, Math.PI * 2); g.fill();
});
/** soft knee / elbow: a short thick curve (quadratic, control point = the joint) from c up the upper bone to c down the lower one, so a
 *  bent joint reads as a smooth bend instead of two sticks meeting at a kink. phi = the lower bone's rotation (rad, three.js z) in the
 *  upper bone's frame; quantised (texture cache). Anchor = the joint. */
export const jointTexN = (w: number, phi: number, k = 1) => {
  const q = Math.round(phi / 0.03) * 0.03, c = w * 1.25, s = c + w;
  return mkTex(`limbN:joint:${w}:${q.toFixed(2)}${k < 1 ? ':d' + k : ''}`, 2 * s, 2 * s, s, s, 1000, (g) => {
    g.beginPath(); g.moveTo(0, -c); g.quadraticCurveTo(0, 0, c * Math.sin(q), c * Math.cos(q));
    g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = k < 1 ? darker(INK(), k) : INK(); g.stroke();
  });
};
/** the short neck stalk (anchor = its top, inside the head; reaches 3.5 cm into the torso) */
const neckTex = () => limbTexN(0.052, 0.056, K.HC - K.RY + 0.025 + 0.035);
type Sh = {c?: [number, number, number]; e?: [number, number, number, number, number]; k?: [number, number, number, number, number]};
const shapes = (g: G, list: Sh[], grow: number, col: string) => {
  g.fillStyle = col; g.strokeStyle = col;
  for (const s of list) {
    g.beginPath();
    if (s.c) { g.arc(s.c[0], s.c[1], s.c[2] + grow, 0, Math.PI * 2); g.fill(); }
    if (s.e) { g.ellipse(s.e[0], s.e[1], s.e[2] + grow, s.e[3] + grow, s.e[4], 0, Math.PI * 2); g.fill(); }
    if (s.k) { g.moveTo(s.k[0], s.k[1]); g.lineTo(s.k[2], s.k[3]); g.lineWidth = s.k[4] + 2 * grow; g.stroke(); }
  }
};
/** round white mitt at the wrist (canvas +y = down the arm) */
export const mittTex = (k: HandK) => mkTex(`accN:mitt:${k}${TK}`, 0.13, 0.15, 0.065, 0.025, 1400, (g) => {
  const r = 0.028, L: Sh[] = [];
  if (k === 'fist') L.push({c: [0, 0.027, r]});
  if (k === 'open') L.push({e: [0.026, 0.02, 0.011, 0.018, -0.6]}, {e: [0, 0.032, 0.029, 0.035, 0]});
  if (k === 'point') L.push({k: [0, 0.03, 0, 0.072, 0.019]}, {c: [0, 0.026, r * 0.96]});   // round 2: shorter finger (pointing arm = the other arm's length)
  // round 3: a short THICK thumb off to one side of a wider fist + knuckle creases on the other side (the centred thin stub read as a raised finger)
  if (k === 'thumb') L.push({k: [-0.013, 0.03, -0.015, 0.07, 0.024]}, {e: [0.002, 0.027, 0.031, 0.027, 0]});
  shapes(g, L, 0.0085, INK()); shapes(g, L, 0, TS ? TS.mitt ?? TS.skin : NOODLE_STYLE.mitt);
  if (k === 'fist') { g.beginPath(); g.arc(0.006, 0.03, 0.012, -0.4, 1.4); g.lineWidth = 0.004; g.strokeStyle = INK(); g.stroke(); }
  if (k === 'thumb') {
    g.lineWidth = 0.0042; g.strokeStyle = INK();
    for (const y of [0.016, 0.027, 0.038]) { g.beginPath(); g.moveTo(0.013, y); g.quadraticCurveTo(0.024, y + 0.002, 0.031, y); g.stroke(); }   // curled fingers
    g.beginPath(); g.moveTo(-0.025, 0.036); g.quadraticCurveTo(-0.012, 0.042, -0.002, 0.034); g.stroke();   // thumb crease
  }
});
/** big rounded cyan shoe, anchor = ankle; the sole sits FH below it (planted). Round 4: ~15 % bigger and rounder (a plump oval like the
 *  reference, only a little flatter underneath), thin darker sole crescent; the bottom stays at the same height (no sinking). The side
 *  shoe's heel / toe ground points (-0.068 / +0.128 m from the ankle) are the stride walk's roll pivots (chars/stride STRIDE.heelX / toeX). */
const shoeTex = (side: boolean, k = 1) => mkTex(`footN4:${side ? 'side' : 'front'}${k < 1 ? ':d' + k : ''}${TK}`, 0.27, 0.11, 0.11, 0.03, 1400, (g) => {
  // superellipse-ish oval: exponent 2 on top (round), 2.6 underneath (sits flat-ish on the floor)
  const cx = side ? 0.03 : 0, cy = 0.0185, rx = side ? 0.098 : 0.083, ryT = 0.0355, ryB = 0.0355;
  const outline = () => {
    g.beginPath();
    for (let i = 0; i <= 72; i++) {
      const t = (i / 72) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), below = s > 0, n = below ? 2.6 : 2;
      const x = cx + rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y =cy + (below ? ryB : ryT) * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  };
  const dk = (c: string) => (k < 1 ? darker(c, k) : c);
  outline(); g.fillStyle = dk(TS ? TS.shoe : NOODLE_STYLE.shoe); g.fill();
  g.save(); g.clip(); g.fillStyle = dk(TS ? TS.sole : NOODLE_STYLE.sole); g.fillRect(-0.12, 0.045, 0.3, 0.03);
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(side ? 0.075 : -0.026, 0.006, side ? 0.019 : 0.021, 0.007, side ? 0.3 : -0.2, 0, Math.PI * 2); g.fill(); g.restore();
  outline(); g.lineWidth = 0.012; g.strokeStyle = dk(INK()); g.stroke();
});
/** round 5: the far leg (thigh, shin, knee, shoe) is drawn ~10 % darker, behind the near one, for depth */
const FAR_K = 0.9;

// ---------------- face (face units = the classic 0.258 m head; the face group scales them by FK) ----------------
export type EyeShape = 'oval' | 'wide' | 'happy' | 'closed' | 'line';
const EX = 0.075;
/** round 4: feature size (eyes, brows, mouth) on top of FK, spacing unchanged */
const FS = 1.15;
/** smallest lid of the squint eye while talking */
const TALK_SQUINT = 0.42;
export const eyeTex = (shape: EyeShape, lid: number, s: number, glint: boolean) => mkTex(`eyesN:${shape}:${lid.toFixed(1)}:${s}:${glint ? 1 : 0}${TK}`, 0.1, 0.1, 0.05, 0.05, 2000, (g) => {
  g.fillStyle = INK(); g.strokeStyle = INK();
  if (shape === 'happy' || shape === 'closed' || shape === 'line') {
    const flat = s > 0 ? 0.6 : 1;   // the squint eye's arc is flatter (trace of the signature)
    g.beginPath(); g.lineWidth = 0.011;
    if (shape === 'happy') { g.moveTo(-0.024, 0.008); g.quadraticCurveTo(0, -0.03 * flat, 0.024, 0.008); }
    else if (shape === 'closed') { g.moveTo(-0.022, -0.004); g.quadraticCurveTo(0, 0.024 * flat, 0.022, -0.004); }
    else { g.moveTo(-0.022, 0.004); g.quadraticCurveTo(0, 0.009, 0.022, 0.004); }
    g.stroke(); return;
  }
  const rx = shape === 'wide' ? 0.024 : 0.019, ry = shape === 'wide' ? 0.032 : 0.027;
  // lid line (canvas y): the squint eye (s > 0) has a FLAT lid; the open eye's lid tilts a little (inner end lower)
  const yl = -ry + 2 * ry * lid, lidY = (x: number) => yl - (s > 0 ? 0 : 0.12 * x * s);
  g.save(); g.beginPath(); g.moveTo(-0.05, lidY(-0.05)); g.lineTo(0.05, lidY(0.05)); g.lineTo(0.05, 0.05); g.lineTo(-0.05, 0.05); g.closePath(); g.clip();
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
  const gx = -0.0062, gy = -0.0085, gr = 0.0088;   // round 2: bigger cyan glint (reads at 540x960)
  const gc = TS ? TS.glint : NOODLE_STYLE.glint;
  if (glint && gc && gy - gr * 0.3 > lidY(gx)) { g.beginPath(); g.arc(gx, gy, gr, 0, Math.PI * 2); g.fillStyle = gc; g.fill(); }
  if (!(TS && !TS.glint) && 0.008 > lidY(0.006)) { g.beginPath(); g.arc(0.0062, 0.008, 0.0026, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill(); }   // the small second sparkle: off with the toon's glint: null
  g.restore();
  if (lid > 0.04) { g.beginPath(); g.moveTo(-rx * 1.45, lidY(-rx * 1.45)); g.lineTo(rx * 1.45, lidY(rx * 1.45)); g.lineWidth = 0.011; g.strokeStyle = INK(); g.stroke(); }
});
/** thick short brow slab: blunt thick inner end at -x, rounded outer end at +x */
export const browTexN = () => mkTex('browsN:slab', 0.08, 0.05, 0.04, 0.025, 2000, (g) => {
  // round 2: thicker (inner 2.9 cm, outer 2.0 cm in face units; was 2.1 / 1.5)
  g.beginPath(); g.moveTo(-0.027, -0.0145); g.lineTo(0.02, -0.01); g.arc(0.02, 0, 0.01, -Math.PI / 2, Math.PI / 2); g.lineTo(-0.027, 0.0145);
  g.arc(-0.027, 0, 0.0145, Math.PI / 2, -Math.PI / 2); g.closePath(); g.fillStyle = INK(); g.fill();
});
/** per eye kind of the rig's expression: [shape, lid] for the open eye (screen left, s -1) and the squint eye (screen right, s +1) */
const EYES: Record<string, [EyeShape, number, EyeShape, number]> = {
  lid: ['oval', 0.12, 'oval', 0.52], dot: ['oval', 0.05, 'oval', 0.3], wide: ['wide', 0, 'wide', 0.2], half: ['oval', 0.35, 'oval', 0.62],
  tired: ['oval', 0.5, 'oval', 0.68], happy: ['happy', 0, 'happy', 0], closed: ['closed', 0, 'closed', 0], wink: ['oval', 0.1, 'happy', 0], blink: ['line', 0, 'line', 0],
};
/** brow per side (s -1 = screen left / open eye, +1 = squint eye): [inner y, outer y, inner pinch] in face units */
export const BROWS: Record<string, (s: number) => [number, number, number]> = {
  flat: () => [-0.002, 0.004, 0], up: () => [0.008, 0.014, 0], high: () => [0.022, 0.026, 0], worried: () => [0.022, -0.008, 0], angry: () => [-0.018, 0.012, 0.006],
  smirk: (s) => (s > 0 ? [0.016, 0.022, 0] : [-0.006, -0.002, 0]), raised: () => [0.026, 0.03, 0], furrow: () => [-0.022, 0.008, 0.008], sad: () => [0.018, -0.012, 0.002],
  skeptic: (s) => (s > 0 ? [0.026, 0.034, 0] : [-0.012, -0.006, 0.003]), happy: () => [0.006, 0.012, 0],
};

// ---------------- contact shadow under each shoe (not a card: stays a soft decal, hidden in the cinematic shadow proxies) ----------------
let SHADOW_T: THREE.Texture | null = null;
const shadowTex = () => {
  if (!SHADOW_T) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    SHADOW_T = new THREE.CanvasTexture(c); }
  return SHADOW_T;
};
const SH_MATS = new Map<number, THREE.MeshBasicMaterial>();
export const shadowMat = (o: number) => { const q = Math.round(o * 20); let m = SH_MATS.get(q);
  if (!m) { m = new THREE.MeshBasicMaterial({map: shadowTex(), transparent: true, opacity: q / 20, depthWrite: false, color: '#0a0d18', toneMapped: false}); SH_MATS.set(q, m); } return m; };
export const unitPlane = new THREE.PlaneGeometry(1, 1);
export const SHADOW_LAYERS = (1 << 3) | (1 << 6);   // NOINK + a spare layer: not a card mesh for the cinematic relight / proxies

// ---------------- micro-acting helpers ----------------
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const h01 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** cowlick angle (rad, + = tip swings back) from how the head moved over the last frames (lagA head angle, lagY head height: past - now),
 *  walking speed (m / frame, side view trails it back) and a slow idle sway */
export function noodleSway(lagA: number, lagY: number, speed: number, side: boolean, f: number, seed: number) {
  return cl(1.6 * lagA + 2.5 * lagY, -0.5, 0.5) + (side ? 0.18 * cl(speed / 0.03) : 0) + 0.035 * Math.sin((f / 70) * Math.PI * 2 + seed);
}

export type NoodleProps = {
  /** the person's id: a TOON CAST style (toonStyle.ts) for this id replaces the Noodle look */
  who?: string;
  p: Pose; L: Look; f: number; seed: number; view: View; dir: number; yaw: number; pos: V3; pk: number; zl: number;
  Part: React.FC<{p: PartTex; x?: number; y?: number; z?: number; sx?: number; sy?: number; far?: boolean}>;
  /** expression eye kind (rig EXPR), procedural lid 0..1 (capsuleBlink), pose blink */
  eyeK: string; lid: number; blink: boolean; mouth: PartTex;
  brow: string; browFrom?: string; browT?: number; showFace: boolean; headFx: React.ReactNode;
  /** the expression's closed mouth (EXPR .m): the resting curve under the talking shapes. Talking = Pose.mv set (raw Rhubarb shape) */
  mouthK?: string;
  /** cowlick angle (noodleSway), contrapposto weight 0..1 (1 = standing still), right-hand basket card */
  sway: number; stance: number; basket: PartTex | null;
};
const ZT: Record<View, {lL: number; lR: number; body: number; aL: number; aR: number; head: number}> = {
  front: {lL: 0, lR: 0.0004, body: 0.012, aL: 0.02, aR: 0.026, head: 0.036},
  side: {lL: -0.009, lR: 0.004, body: 0.012, aL: -0.004, aR: 0.026, head: 0.036},
  back: {lL: 0, lR: 0.0004, body: 0.012, aL: 0.003, aR: 0.006, head: 0.036},
};
type Leg = [number, number, number, number];

export const NoodleHero: React.FC<NoodleProps> = (P) => {
  TS = toonOf(P.who); TK = TS ? ':' + P.who : '';   // TOON CAST look of this person (cleared below once the JSX is built)
  const {f, view, Part, L, p} = P, S = L.scale ?? 1, zl = P.zl, dir = P.dir;
  const side = view === 'side', back = view === 'back', sg = side ? 1 : -1, Z = ZT[view];
  const top = TS ? TS.top : ((L as any).noodleTop as string | undefined) ?? NOODLE_STYLE.top;
  // ---- contrapposto: weight on one leg (seeded side), the free knee bends in and forward, its hip drops, torso + head counter-tilt
  const lL = [...p.lL] as Leg, lR = [...p.lR] as Leg, st = cl(P.stance), w = h01(P.seed * 3.1) > 0.5 ? 1 : -1, k = side ? 0.4 : 1;
  let px = p.x, rot = 0, hd = p.hd;
  if (st > 0) {
    const free = w === 1 ? lL : lR, wgt = w === 1 ? lR : lL;
    wgt[0] -= 0.04 * st * k;
    free[0] -= 0.06 * st * k; free[1] += 0.26 * st * k; free[3] = Math.max(free[3], 0.06 * st * k);
    if (!side) { px += 0.022 * w * st; rot = -0.05 * w * st; hd += 0.085 * w * st; }
    // side view: one foot forward, one back (both legs read instead of one stacked stick)
    else { lR[0] += 0.13 * st; lL[0] -= 0.1 * st; }
  }
  const drop = (l: Leg) => K.T * (1 - l[3]) * Math.cos(l[0]) + K.S * Math.cos(l[0] + l[1]) + K.FH;
  // stride walk (chars/stride): explicit hip height, legs already solved to their feet (no per-leg drop offset)
  const gyM = p.gy !== undefined && st <= 0, dL = drop(lL), dR = drop(lR), dMax = gyM ? p.gy! : Math.max(dL, dR), hipY = dMax + p.y;
  const torsoRot = -p.lean + p.tilt + rot, sr = Math.sin(p.rz), piv = p.pv * hipY * S * p.sq;
  const hipx = side ? [-0.012, 0.012] : p.gy !== undefined && p.hx ? p.hx : [-K.HX, K.HX], shx = side ? [-0.025, 0.02] : [-K.SX, K.SX];
  const tw = side ? 0 : p.tw ?? 0, tws = 1 - 0.3 * Math.abs(tw);
  // round 3: limbs 1.4x the round-1 thickness (round 2 was 2x), same continuous taper (hip / shoulder -> knee / elbow -> ankle / wrist)
  const lw = NOODLE_BUILD.limbs, LW = {hip: 0.048 * lw, knee: 0.035 * lw, ankle: 0.022 * lw, sh: 0.038 * lw, elbow: 0.028 * lw, wrist: 0.019 * lw};
  const ua = limbTexN(LW.sh, LW.elbow, K.UA), fa = limbTexN(LW.elbow, LW.wrist, K.FA);
  /** soft bend at a knee / elbow (skipped when nearly straight); dk < 1 = the far leg's darker ink */
  const joint = (w: number, phi: number, far: boolean, dk = 1) => (Math.abs(phi) < 0.06 ? null : <Part p={jointTexN(w, phi, dk)} far={far} z={0.0001} />);
  // round 5 DEPTH: the leg on the side the body is turned toward is the far one (front view; back view = the other side): ~10 % darker
  // and drawn behind the near leg. Side view: the left leg, as before. Nearly square to the lens: no far leg.
  const tq = back ? -p.turn : p.turn, farK: 0 | 1 | -1 = side ? 0 : Math.abs(tq) < 0.08 ? -1 : tq > 0 ? 1 : 0;
  // TOE-OUT (front / back views): the shoe sits a little out from the ankle and TURNS by STRIDE.toeOut (round 6: 5 deg): toward the
  // camera the toe end is lower on screen, walking away it is higher
  const toe = side ? 0 : 0.085 * Math.sin(STRIDE.toeOut), toeRot = side ? 0 : STRIDE.toeOut * (back ? -1 : 1);
  // the free leg's hip joint drops by the length it lost, so both shoes stay planted (in a hop both are in the air anyway)
  const leg = (l: Leg, s: number, x: number, z: number, far: boolean, d: number, k: 0 | 1) => {
    const dk = farK === k ? FAR_K : 1, thigh = limbTexN(LW.hip, LW.knee, K.T, dk), shin = limbTexN(LW.knee, LW.ankle, K.S, dk), shoe = shoeTex(side, dk);
    const zz = farK === k ? Math.min(z, 0) - 0.0003 : z, out = (k === 0 ? -1 : 1) * toe;
    return (
    <group position={[x, gyM ? (p.hk?.[k] ?? 0) : -(dMax - d), zz]} rotation={[0, 0, s * l[0]]}>
      <Part p={thigh} sy={1 - l[3]} far={far} />
      <group position={[0, -K.T * (1 - l[3]), 0]}>{joint(LW.knee, s * l[1], far, dk)}</group>
      <group position={[0, -K.T * (1 - l[3]), 0]} rotation={[0, 0, s * l[1]]}>
        <Part p={shin} far={far} z={0.0002} />
        <group position={[0, -K.S, 0]} rotation={[0, 0, -s * (l[0] + l[1]) + s * l[2]]}><group rotation={[0, 0, (k === 0 ? 1 : -1) * toeRot]}><Part p={shoe} x={out} far={far} z={0.0006} sx={NOODLE_BUILD.feet} sy={NOODLE_BUILD.feet} /></group></group>
      </group>
    </group>); };
  /** ground x of a shoe + its height above the floor, for the contact shadow */
  const footAt = (l: Leg, s: number, x: number, d: number) => {
    const a = s * l[0], b = s * (l[0] + l[1]), kx = x + K.T * (1 - l[3]) * Math.sin(a), ax = kx + K.S * Math.sin(b);
    return {x: ax + (side ? 0.035 : 0), z: side ? 0 : 0.01, h: gyM ? Math.max(0, hipY - d) : Math.max(0, hipY - (dMax - d) - d)};
  };
  const arm = (a0: [number, number, number], s: number, x: number, z: number, far: boolean, stt: number, hand: HandK, basket: boolean) => {
    // round 5: hanging arms lie in close to the body (~10 deg off the wedge's side); the stride lays its own (p.hang)
    const a = side || p.hang ? a0 : noodleHang(a0);
    const comp = -(torsoRot + s * (a[0] + a[1] + a[2]));
    return (
      <group position={[x, K.SY * p.tsy + p.sh, z]} rotation={[0, 0, s * a[0]]}>
        <Part p={ua} sy={stt} far={far} />
        <group position={[0, -K.UA * stt, 0]}>{joint(LW.elbow, s * a[1], far)}</group>
        <group position={[0, -K.UA * stt, 0]} rotation={[0, 0, s * a[1]]}>
          <Part p={fa} sy={stt} far={far} z={0.0002} />
          <group position={[0, -K.FA * stt, 0]} rotation={[0, 0, s * a[2]]}>
            <Part p={mittTex(hand)} far={far} z={0.0006} sx={NOODLE_BUILD.hands} sy={NOODLE_BUILD.hands} />
            {basket && P.basket && <group rotation={[0, 0, comp + p.swing]}><Part p={P.basket} z={-0.0012} far={far} /></group>}
          </group>
        </group>
      </group>);
  };
  // ---- face: signature squint built per eye from the expression + blink
  const turn = side ? 1.15 : p.turn, fk = K.FK, lidB = P.blink ? 1 : cl(P.lid);
  // TOON CAST: a grin smiles with the eyes too (happy arcs); the rig's 'wide' grin eyes + an open mouth read as surprise on the toon face
  const spec = (TS && P.mouthK === 'grin' && !p.mv ? EYES.happy : EYES[P.eyeK]) ?? EYES.lid, talking = p.mv !== undefined;
  const round = TS?.eyes === 'round';   // TOON CAST: both eyes the same (no squint)
  const eyeOf = (s: number): {shape: EyeShape; lid: number} => {
    const shape = s < 0 || round ? spec[0] : spec[2], base0 = s < 0 || round ? spec[1] : spec[3];
    // TOON CAST resting lid (setToonEyes / lidRest): the plain open kinds ('lid', 'dot') sit half-lidded; surprise ('wide') stays open
    const rest = TS && (P.eyeK === 'lid' || P.eyeK === 'dot') && shape === 'oval' ? (TS.lidRest ?? TOON_EYES.rest) : 0, base = Math.max(base0, rest);
    if (shape !== 'oval' && shape !== 'wide') return {shape: lidB >= 0.7 ? 'line' : shape, lid: 0};
    // the squint stays while he TALKS, whatever the expression: the right eye keeps at least a 0.42 lid (wide-eyed kinds only have 0.2)
    const lid = Math.max(talking && s > 0 && !round ? Math.max(base, TALK_SQUINT) : base, lidB);
    return lid >= 0.88 ? {shape: 'line', lid: 0} : {shape, lid: Math.round(lid * 10) / 10};
  };
  const browAt = (s: number): [number, number, number] => {
    const b = (BROWS[P.brow] ?? BROWS.flat)(s);
    let v: [number, number, number] = b;
    if (P.browFrom && (P.browT ?? 1) < 1) { const a = (BROWS[P.browFrom] ?? BROWS.flat)(s), t = cl(P.browT ?? 1); v = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as [number, number, number]; }
    if (s > 0) { const tr = spec[0] === 'wide' ? 0.5 : 1; v = [v[0] - 0.009 * tr, v[1] - 0.004 * tr, v[2]]; }   // squint-side brow sits lower
    return v;
  };
  const eyeX = p.look * 0.024, lift = p.brow * 1.15 - 0.004 * cl(lidB / 0.7);
  const sides = side ? [-1] : [-1, 1];
  const face = P.showFace && (
    // round 2: features 30 % bigger (FK 0.78) and centred lower: eyes at ~45 % of the head height
    <group position={[side ? 0.095 : 0.085 * turn, p.lookY * 0.6 - 0.014, 0.002 * zl]} scale={[fk * (1 - 0.22 * Math.min(1, Math.abs(turn))), fk, 1]}>
      {/* round 4: eyes, brows and mouth 15 % bigger (FS) at the same spacing; brows sit a touch higher so the bigger eyes keep their gap */}
      {sides.map((s) => { const e = eyeOf(s), x = side ? 0.035 : s * EX;   // Part scales about the texture anchor (the eye centre)
        return <Part key={`e${s}`} p={eyeTex(e.shape, e.lid, s, s < 0)} x={x + eyeX} y={-0.004} z={0.001 * zl} sx={FS} sy={FS} />; })}
      {sides.map((s) => { const [yi, yo, pin] = browAt(s), x = side ? 0.035 : s * (EX - pin), ang = Math.atan2(yo - yi, 0.05) * (side ? 1 : s);
        return <group key={`b${s}`} position={[x + p.look * 0.014, 0.071 - (TS ? 0.024 : 0) + (yi + yo) / 2 + lift, 0.0015 * zl]} rotation={[0, 0, ang]}><Part p={browTexN()} sx={(side ? -1 : s) * FS} sy={FS} /></group>; })}
      <Part p={TS ? toonMouthTex(p.mv ? 'T' + p.mv : P.mouthK ?? 'line') : p.mv ? talkMouthTex(p.mv, P.mouthK) : P.mouth} x={p.look * 0.016 + (side ? 0.03 : 0.004)} y={-0.114} z={0.001 * zl} sx={FS} sy={FS * (p.mv ? jawScale(p.mv, p.jaw) : 1)} />
      {TS?.tache && <Part p={tacheTex()} x={p.look * 0.016 + (side ? 0.03 : 0.004)} y={-0.078} z={0.0016 * zl} sx={side ? 0.6 : 1} />}
      {TS?.specs && <Part p={specsTex()} x={eyeX * 0.6 + (side ? 0.035 : 0)} y={-0.004} z={0.002 * zl} sx={side ? 0.5 : 1} />}
    </group>);
  // ---- contact shadows (round 4: a lifted foot's shadow SHRINKS and fades; stride walk: on the shoe's real ground spot, depth included)
  const fgs = gyM && p.fg ? p.fg : null;
  const fl = fgs ? {x: fgs[0][0], z: fgs[0][1], h: fgs[0][2]} : footAt(lL, sg, hipx[0], dL), fr = fgs ? {x: fgs[1][0], z: fgs[1][1], h: fgs[1][2]} : footAt(lR, 1, hipx[1], dR), lying = cl(Math.abs(sr) * 2);
  const shadow = (q: {x: number; z: number; h: number}, key: string) => {
    const o = 0.5 * (1 - 0.75 * cl(q.h / 0.12)) * (1 - lying); if (o < 0.03) return null;
    const g = 1 - 0.45 * cl(q.h / 0.12);
    return <mesh key={key} geometry={unitPlane} material={shadowMat(o)} position={[q.x, 0.004, q.z]} rotation={[-Math.PI / 2, 0, 0]} scale={[(side ? 0.23 : 0.175) * g, 0.085 * g, 1]} layers-mask={SHADOW_LAYERS} frustumCulled={false} renderOrder={-1} />;
  };
  const out = (
    <group position={P.pos} rotation={[0, P.yaw, 0]}>
      <group position={[piv * sr, p.hw * S * Math.abs(sr), 0]} rotation={[0, 0, p.rz]} scale={[dir * S * P.pk * p.sx / Math.sqrt(p.sq), S * P.pk * p.sq, S * P.pk]}>
        {shadow(fl, 'shL')}{shadow(fr, 'shR')}
        <group position={[0, hipY, 0]}>
          {leg(lL, sg, hipx[0], Z.lL, side, dL, 0)}
          {leg(lR, 1, hipx[1], Z.lR, false, dR, 1)}
          <group position={[px, 0, 0]} rotation={[0, 0, torsoRot]}>
            {/* round 5: the stride's torso twist toward the swinging leg = the wedge slides a little that way and narrows (round 6: the shoulders slide with it) */}
            <Part p={bodyTexN(view, top)} x={0.16 * tw} z={Z.body} sx={tws} sy={p.tsy} />
            {TS?.costume === 'hoodie' && <Part p={hoodTex(top)} x={0.16 * tw} y={(K.NECK + K.HC - K.RY + 0.035) * p.tsy} z={Z.body + 0.004} sx={tws} />}
            {arm(p.aL, sg, shx[0] * tws + 0.16 * tw, Z.aL, side, p.stL, p.hL, false)}
            {arm(p.aR, 1, shx[1] * tws + 0.16 * tw, Z.aR, false, p.stR, p.hR, !!P.basket)}
            <group position={[0, K.NECK * p.tsy + p.sh * 0.6 + p.hy, Z.head]} rotation={[0, 0, hd]}>
              {/* short ink neck (0.15 head): from inside the head down into the torso, behind both */}
              {NOODLE_BUILD.neck > 0 && <Part p={neckTex()} y={K.HC - K.RY + 0.025} z={-0.03} />}
              <group position={[0, K.HC, 0]}>
                {!TS && <group position={[side ? -0.012 : 0.008, K.RY * 0.88, -0.003]} rotation={[0, 0, (side ? 0.25 : 0.12) + P.sway]}><Part p={curlTex()} sx={1.5 * Math.min(NOODLE_BUILD.head, 1.4)} sy={1.5 * Math.min(NOODLE_BUILD.head, 1.4)} /></group>}
                <Part p={headTexN()} />
                {face}
                {TS?.hair && <Part p={hairTex(TS.hair.kind, TS.hair.col)} x={side ? -0.02 : 0} z={0.0045 * zl} sx={side ? 0.9 : 1} />}
                {TS?.hat && <group rotation={[0, 0, (TS.hat.kind === 'party' ? 0.2 : 0) + P.sway * 0.3]}><Part p={hatTex(TS.hat)} x={side ? -0.015 : 0} z={0.005 * zl} /></group>}
                {P.headFx}
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
  TS = null; TK = '';   // TOON CAST: textures built after this (e.g. by the Clerk) get the classic look again
  return out;
};
