// ENGINE characters/NoxbitCharacter: STUDIO V4 "Capsule Hero" body model for the Noxbit cast (opt-in, default = the classic cut-out cards).
//
//   Whole video (cast.ts):   import {setCharModel} from '../../engine/characters/NoxbitCharacter';   setCharModel('capsule');
//   One person:              {who: 'tplhero', p: [...], model: 'capsule'}      ('card' forces the old look for one person)
//   STUDIO V5 "Stickman":    setCharModel('stick')  = same rig / poses / faces / hats, drawn as a 2D-style stickman: round white head
//                            with a thick ink outline, a slim rounded-rectangle garment torso in the outfit colours, pure-ink stick arms
//                            and legs, small ball hands and tiny dark shoes (the look of the reference channels the user picked).
//
// What it is: a real 3D chibi body that is driven by the SAME pose as the cut-out rig (chars{,_full}/rig.tsx computePose), so every act
// (hopWalk, sitDangle, lieDown, holdProp, punch, tremble, gaze, blink, visemes, seq cross-fades) and the camera's framing (charPts reads
// the pose, not the meshes) work unchanged. Joint lengths are the rig's SK skeleton; only the geometry changes:
//   - head: beveled pebble (superellipsoid, flatter face plane so the face decals sit on it), per-character SHAPES width / height / jaw;
//   - torso: chunky capsule / bean (wider at the belly), pelvis in the pants colour;
//   - limbs: tapered rounded capsules (lathe), ball hands (open / point / thumb variants), wedge shoe pods;
//   - every volume has an inverted-hull BackSide black toon outline (scale 1.04, never thinner than the rig's 12 mm limb ink);
//   - face: the rig's eyes / mouth textures (all 16 expressions, visemes, setFaceStyle shine / crisp) as decals, PLUS dynamic 3D
//     eyebrow planes (shape per expression, lift from pose.brow incl. punch / talk accents) and twinkling eye-shine highlights;
//   - outfits in 3D from the Look: suit / business (lapels, shirt V, tie), trench (collar, belt + buckle, coat skirt, buttons),
//     vest, overalls (bib + straps), dress (skirt + belt), hoodie (hood ring); hats fedora / boater / cap / cloche / slouch / police.
//     Wardrobe overlays (outfit / tie / badge textures) and head fx (sweatDrop, redFace, shockLines, ...) are the rig's cards, re-used.
// Views: 'front' faces the camera, 'side' turns the body 90 deg (head 60 deg so the face still reads), 'back' 180 deg. Deterministic:
// pure function of the pose + frame (no clocks / random). All meshes sit on the NOINK layer, so the world ink pass never doubles lines.
import React from 'react';
import * as THREE from 'three';
import type {Look, View, HandK, PartTex} from '../chars_full/charparts';
import type {Pose} from '../chars_full/rig';

type V3 = [number, number, number];
/** 'noodle' = the Noodle 2.0 hero (characters/NoodleCharacter.tsx, Short #13+; a flat cut-out with its own skeleton) */
/** 'clerk' = the tall side character in the Noodle family (characters/ClerkCharacter.tsx; per person: PersonP.model 'clerk') */
export type CharModel = 'card' | 'capsule' | 'stick' | 'noodle' | 'clerk';
/** video-wide default body model (default 'card' = every Short before v4 renders byte-identical) */
export const CHAR_MODEL: {model: CharModel} = {model: 'card'};
export const setCharModel = (m: CharModel) => { CHAR_MODEL.model = m; };
/** does this person render with the 3D body (Capsule Hero or its V5 stickman variant; PersonP.model wins over the video default) */
export const useCapsule = (m?: CharModel) => { const k = m ?? CHAR_MODEL.model; return k === 'capsule' || k === 'stick'; };
/** STUDIO V5: is this person a stickman (the CapsuleHero draws its stick variant) */
export const useStick = (m?: CharModel) => (m ?? CHAR_MODEL.model) === 'stick';
/** STUDIO V5 stickman proportions (metres). Tweak per video before the first render: Object.assign(STICK, {limbR: 0.015}) */
export const STICK = {
  limbR: 0.0135,     // stick arm / leg radius (pure ink, unlit)
  handR: 0.028,      // ball hand radius
  headInk: 0.019,    // head outline thickness (the reference look: heavy, even line)
  bodyInk: 0.015,    // garment / hand / shoe outline thickness
  trx: 0.112, trz: 0.072,   // garment half width / half depth (height = the Capsule torso's, hips to under the chin)
  n: 3.4,            // garment squareness (2 = oval, 4 = boxy)
  hipX: 0.042,       // leg spacing (front view)
};

const NOINK = 3;
const TAU = Math.PI * 2;
const INK = 0.012;                 // min outline thickness (m), = rig LIMB_INK
const HULL = 1.04;                 // inverted-hull scale
const INK_COL = '#05040a';
const FACE_COL = '#fbf4ef';   // ~ the card rig's #fdf9f6 near-white head
const EX = 0.075;                  // eye half spacing (charparts EX)
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sgnp = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);

// ---------------- geometry (cached, deterministic) ----------------
const geos = new Map<string, THREE.BufferGeometry>();
const cache = (k: string, mk: () => THREE.BufferGeometry) => { let g = geos.get(k); if (!g) { g = mk(); geos.set(k, g); } return g; };
/** unit superellipsoid (n = 2 sphere, larger = boxier / beveled); `warp` reshapes each unit vertex */
const superE = (n: number, warp?: (v: THREE.Vector3) => void, w = 36, h = 26) => {
  const g = new THREE.SphereGeometry(1, w, h), a = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), e = 2 / n;
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); v.set(sgnp(v.x, e), sgnp(v.y, e), sgnp(v.z, e)); warp?.(v); a.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
const ball = () => cache('ball', () => superE(2, undefined, 24, 16));
/** beveled pebble head: flatter face plane, jaw widening toward the chin (+) or egg (-) */
const pebble = (jaw: number) => cache(`peb${jaw.toFixed(3)}`, () => superE(2.4, (v) => {
  if (v.z > 0) v.z = Math.min(1, v.z * 1.06);   // beveled face plate: flat facet at z = 1 so the eye / mouth decals sit flush
  const k = 1 + jaw * 0.6 * -v.y; v.x *= k; v.z *= 1 + 0.25 * (k - 1);
}));
/** half cylinder (thin brims / visors): thetaStart 0 = the +x half, -PI/2 = the front (+z) half, PI = the -x half */
const halfCyl = (t0: number) => cache(`hcyl${t0.toFixed(3)}`, () => new THREE.CylinderGeometry(1, 1, 1, 20, 1, false, t0, Math.PI));
/** bean torso: unit, wider + deeper toward the belly */
const bean = () => cache('bean', () => superE(2.5, (v) => { const k = 1 + 0.1 * -v.y; v.x *= k; v.z *= k; if (v.z > 0) v.z += 0.08 * v.z * (1 - v.y * v.y); }));
/** STUDIO V5 stickman head: near-perfect sphere with a flat front facet (face decals sit flush) */
const roundHead = () => cache('stickhead', () => superE(2.08, (v) => { if (v.z > 0) v.z = Math.min(1, v.z * 1.05); }));
/** STUDIO V5 stickman garment: rounded rectangle body, a touch wider at the hem (+ STICK.n squareness) */
const garment = () => cache(`garment${STICK.n}`, () => superE(STICK.n, (v) => { v.x *= 1 + 0.07 * -v.y; }));
/** wedge shoe pod: unit, flat sole, high heel / low rounded toe (+z = toe) */
const shoePod = () => cache('shoe', () => superE(2.6, (v) => { v.y = Math.max(v.y, -0.55); v.y *= 1 - 0.32 * cl(v.z, 0, 1); }, 24, 16));
/** tapered capsule along -y from the joint (y 0) to y = -L, radii r0 -> r1 */
const limbGeo = (L: number, r0: number, r1: number) => cache(`limb${L.toFixed(4)}:${r0.toFixed(4)}:${r1.toFixed(4)}`, () => {
  const pts: THREE.Vector2[] = [], N = 8;
  for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r0 * Math.sin(t)), r0 * Math.cos(t))); }
  for (let i = 0; i <= N; i++) { const t = Math.PI / 2 + (i / N) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r1 * Math.sin(t)), -L + r1 * Math.cos(t))); }
  return new THREE.LatheGeometry(pts, 18);
});
const cyl = (rt: number, rb: number, h: number, seg = 28, open = false) => cache(`cyl${rt}:${rb}:${h}:${seg}:${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
const torus = (R: number, r: number) => cache(`tor${R}:${r}`, () => new THREE.TorusGeometry(R, r, 8, 32));
const disc = () => cache('disc', () => new THREE.CircleGeometry(1, 24));
const tri = () => cache('tri', () => { const s = new THREE.Shape(); s.moveTo(-1, 0); s.lineTo(1, 0); s.lineTo(0, -1); s.closePath(); return new THREE.ShapeGeometry(s); });

// ---------------- materials (cached + mood-tinted like the card rig) ----------------
const TINT = new THREE.Color('#ffffff'), WHITE = new THREE.Color('#ffffff');
const FACE_LIT = 0.2;
/** heads / hands are mostly self-lit (like the card rig's unlit white faces): a small diffuse share for shape + emissive base, so the
 *  strong noxbit key (sunI ~6) never pushes them past white into the bloom (which washed out the brows / eyes in the first test) */
const FACE_DIFFUSE = 0.16, FACE_GLOW = 0.72;
let RAMP: THREE.DataTexture | null = null;
const ramp = () => {
  if (!RAMP) { RAMP = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 210, 210, 210, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
    RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter; RAMP.generateMipmaps = false; RAMP.needsUpdate = true; }
  return RAMP;
};
/** STUDIO V4 Chunk 2: 'hard' = 2-band ramp (sharp key terminator, toon 3-point rig), 'soft' = the original 3 bands */
export function setCapsuleRamp(k: 'hard' | 'soft') {
  const r = ramp(), d = r.image.data as Uint8Array, v = k === 'hard' ? [140, 140, 255] : [150, 210, 255];
  if (d[4] === v[1] && d[0] === v[0]) return;
  for (let i = 0; i < 3; i++) d.set([v[i], v[i], v[i], 255], i * 4);
  r.needsUpdate = true;
}
// ---- STUDIO V4 Chunk 2: Fresnel rim + chin lift on every Capsule Hero toon material (shared uniforms; rim 0 = no change) ----
/** rimDir = world direction from the subject TOWARD the rim / back light (Video.tsx sets it every frame from the toon rig) */
export const CAPSULE_LIGHT = {
  capRimCol: {value: new THREE.Color('#d6e6ff')}, capRimI: {value: 0}, capRimEdge: {value: new THREE.Vector2(0.5, 0.64)},
  capRimDir: {value: new THREE.Vector3(0, 0.35, -1)},
  /** extra self-light on downward-facing head / hand surfaces: keeps the chin underside bright, so the AO pass's white-face mask
   *  (premium.ts COMP_FRAG, > 0.85) also covers it and no grey contact smudge forms where the chin meets the collar */
  capChin: {value: 0.3},
};
export function setCapsuleLight(o: {rimColor?: THREE.Color | string; rim?: number; edge?: [number, number]; dir?: THREE.Vector3 | V3}) {
  if (o.rimColor !== undefined) CAPSULE_LIGHT.capRimCol.value.set(o.rimColor as any);
  if (o.rim !== undefined) CAPSULE_LIGHT.capRimI.value = o.rim;
  if (o.edge) CAPSULE_LIGHT.capRimEdge.value.set(o.edge[0], o.edge[1]);
  if (o.dir) { const d = Array.isArray(o.dir) ? new THREE.Vector3(...o.dir) : o.dir; CAPSULE_LIGHT.capRimDir.value.copy(d).normalize(); }
}
const patchCapsule = (m: THREE.MeshToonMaterial, face: boolean) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, CAPSULE_LIGHT);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 capRimCol; uniform float capRimI; uniform vec2 capRimEdge; uniform vec3 capRimDir; uniform float capChin;')
      .replace('#include <opaque_fragment>', `{
        vec3 nV = normalize(normal), vV = normalize(vViewPosition);
        float fr = smoothstep(capRimEdge.x, capRimEdge.y, 1.0 - clamp(dot(nV, vV), 0.0, 1.0));
        vec3 rd = normalize((viewMatrix * vec4(capRimDir, 0.0)).xyz);
        outgoingLight += capRimCol * capRimI * fr * (0.12 + 0.88 * smoothstep(-0.1, 0.5, dot(nV, rd)));
        ${face ? 'outgoingLight = max(outgoingLight, totalEmissiveRadiance * (1.0 + capChin));' : ''}
      }
      #include <opaque_fragment>
      ${face ? 'gl_FragColor.a = 0.985;   // AO skip marker (premium.ts COMP_FRAG): no screen-space AO smudge where the chin meets the collar' : ''}`);
  };
  m.customProgramCacheKey = () => (face ? 'capsuleF' : 'capsule');
};
type MatRec = {m: THREE.MeshToonMaterial | THREE.MeshBasicMaterial; base: THREE.Color; face: boolean; glow: number};
const mats = new Map<string, MatRec>();
const tintRec = (r: MatRec) => {
  const t = r.face ? WHITE.clone().lerp(TINT, FACE_LIT) : TINT;
  r.m.color.copy(r.base).multiply(t).multiplyScalar(r.face ? FACE_DIFFUSE : 1);
  if ((r.m as THREE.MeshToonMaterial).emissive) (r.m as THREE.MeshToonMaterial).emissive.copy(r.base).multiply(t).multiplyScalar(r.glow);
};
/** toon fill. face = heads / hands (stay near-white in every mood, never dark), glow = self-lit share so shadows never crush */
const toon = (col: string, face = false) => {
  const k = `t${col}${face ? 'F' : ''}`; let r = mats.get(k);
  if (!r) { const glow = face ? FACE_GLOW : 0.22, m = new THREE.MeshToonMaterial({color: col, gradientMap: ramp(), emissive: col}); patchCapsule(m, face);
    r = {m, base: new THREE.Color(col), face, glow}; tintRec(r); mats.set(k, r); }
  return r.m;
};
const flat = (col: string, side: THREE.Side = THREE.FrontSide, opacity = 1) => {
  const k = `f${col}${side}${opacity}`; let r = mats.get(k);
  if (!r) { r = {m: new THREE.MeshBasicMaterial({color: col, side, toneMapped: false, transparent: opacity < 1, opacity, depthWrite: opacity >= 1}), base: new THREE.Color(col), face: true, glow: 0}; mats.set(k, r); }
  return r.m;
};
const inkMat = () => flat(INK_COL, THREE.BackSide);
/** mood tint for every Capsule Hero material (called by the rigs' setCharTint) */
export function setCapsuleTint(c: THREE.Color) { TINT.copy(c); mats.forEach((r, k) => { if (k[0] === 't') tintRec(r); }); }
const decalMats = new Map<string, THREE.MeshBasicMaterial>();
const decalMat = (p: PartTex) => {
  let m = decalMats.get(p.key);
  if (!m) { m = new THREE.MeshBasicMaterial({map: p.tex, alphaTest: 0.5, transparent: false, side: THREE.FrontSide, toneMapped: false}); decalMats.set(p.key, m); }
  return m;
};
const unitPlane = new THREE.PlaneGeometry(1, 1);
/** a rig texture card as a decal (same anchor maths as the rig's Part) */
const Decal: React.FC<{p: PartTex; x?: number; y?: number; z?: number; sx?: number; sy?: number}> = ({p, x = 0, y = 0, z = 0, sx = 1, sy = 1}) =>
  <mesh geometry={unitPlane} material={decalMat(p)} position={[(p.w / 2 - p.ax) * sx + x, (p.ay - p.h / 2) * sy + y, z]} scale={[p.w * sx, p.h * sy, 1]} layers={NOINK} frustumCulled={false} />;

/** filled volume + inverted-hull ink shell. s = half extents (unit geometries); shell = s * 1.04, at least INK thicker per axis */
const Vol: React.FC<{g: THREE.BufferGeometry; m: THREE.Material; p?: V3; r?: V3; s?: V3; ink?: boolean; inkW?: number}> = ({g, m, p, r, s = [1, 1, 1], ink = true, inkW = INK}) => (
  <group position={p} rotation={r}>
    <mesh geometry={g} material={m} scale={s} layers={NOINK} frustumCulled={false} />
    {ink && <mesh geometry={g} material={inkMat()} scale={s.map((v) => Math.sign(v || 1) * Math.max(Math.abs(v) * HULL, Math.abs(v) + inkW)) as V3} layers={NOINK} frustumCulled={false} />}
  </group>
);
/** tapered limb segment + its shell (shell built INK fatter, 1.04 longer) */
const Limb: React.FC<{L: number; r0: number; r1: number; m: THREE.Material; ink?: boolean}> = ({L, r0, r1, m, ink = true}) => (
  <>
    <mesh geometry={limbGeo(L, r0, r1)} material={m} layers={NOINK} frustumCulled={false} />
    {ink && <mesh geometry={limbGeo(L * HULL, Math.max(r0 * HULL, r0 + INK), Math.max(r1 * HULL, r1 + INK))} material={inkMat()} position={[0, L * (HULL - 1) * 0.5, 0]} layers={NOINK} frustumCulled={false} />}
  </>
);

const darker = (c: string, k = 0.72) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---------------- brows / eyes ----------------
/** expression brows (charparts) + STUDIO V4 C4 mood brows (PersonP.brows) */
export type BrowK = 'flat' | 'up' | 'high' | 'worried' | 'angry' | 'smirk' | 'raised' | 'furrow' | 'sad' | 'skeptic' | 'happy';
/** per side (s = -1 left, 1 right): [inner y, outer y, inner x pinch (m toward the nose), arch] (metres; charparts browsTex, y up) */
const BROW: Record<BrowK, (s: number) => [number, number, number, number]> = {
  flat: () => [-0.01, 0.004, 0, 0.002], up: () => [0.0, 0.012, 0, 0.006], high: () => [0.02, 0.024, 0, 0.008],
  worried: () => [0.026, -0.012, 0, -0.002], angry: () => [-0.024, 0.014, 0.004, 0], smirk: (s) => (s > 0 ? [0.016, 0.022, 0, 0.006] : [-0.01, -0.004, 0, 0.002]),
  raised: () => [0.03, 0.034, 0, 0.01], furrow: () => [-0.03, 0.01, 0.011, -0.003], sad: () => [0.02, -0.018, 0.002, -0.004],
  skeptic: (s) => (s > 0 ? [0.03, 0.04, 0, 0.01] : [-0.016, -0.01, 0.004, 0]), happy: () => [0.006, 0.014, 0, 0.012],
};
/** 2D brow plane: tapered, rounded comma (thick inner end at x -1, thin tip at x +1), arch bends the middle up. Unit length 2. */
const browGeo = (arch: number) => cache(`brow${arch.toFixed(3)}`, () => {
  const N = 14, sh = new THREE.Shape(), top: [number, number][] = [], bot: [number, number][] = [];
  for (let i = 0; i <= N; i++) { const u = i / N, x = -1 + 2 * u, h = 0.5 * (1.15 - 0.75 * u) * Math.sqrt(Math.max(0, 1 - Math.pow(2 * u - 1, 8))) + 0.04,
    y = arch * (1 - Math.pow(2 * u - 1, 2)); top.push([x, y + h]); bot.push([x, y - h]); }
  sh.moveTo(top[0][0], top[0][1]); top.slice(1).forEach(([x, y]) => sh.lineTo(x, y)); bot.reverse().forEach(([x, y]) => sh.lineTo(x, y)); sh.closePath();
  return new THREE.ShapeGeometry(sh, 2);
});
const SHINE_EYES = new Set(['dot', 'wide', 'lid', 'half', 'tired']);

// ---------------- STUDIO V4 C4 micro-acting (pure functions of the story frame) ----------------
const h01 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** procedural eyelid: 0 open .. 1 shut. Blinks every 2.5-5.0 s (75-150 frames, re-rolled per blink), 3 or 4 frames long
 *  (3 = half / shut / half, 4 = half / shut / shut / half), ~1 in 5 blinks is a quick double. The Capsule maps it to the rig's
 *  'half' lid texture (> 0.25) and the shut 'blink' line (> 0.7). */
export function capsuleBlink(f: number, seed: number): number {
  if (f < 0.5) return 0;   // frame 0 = thumbnail: eyes open
  let t = Math.floor(h01(seed * 2.17) * 90), i = 0;   // first blink 0-3 s in, so a cast never blinks in unison
  const fi = Math.floor(f);
  while (t + 160 <= fi && i < 4000) { t += 75 + Math.floor(h01(seed + i * 1.31) * 76); i++; }
  for (let n = 0; n < 3; n++, i++) {
    const len = h01(seed * 0.7 + i * 2.9) > 0.5 ? 4 : 3, d = fi - t, dbl = h01(seed + i * 0.53) > 0.8;
    const prof = len === 3 ? [0.5, 1, 0.5] : [0.5, 1, 1, 0.45];
    if (d >= 0 && d < len) return prof[d];
    if (dbl && d >= len + 2 && d < len + 2 + 3) return [0.5, 1, 0.5][d - len - 2];
    t += 75 + Math.floor(h01(seed + i * 1.31) * 76);
  }
  return 0;
}
/** idle micro-breathing: 0.8 Hz chest swell, -1..1 */
export const BREATH_HZ = 0.8;
export const breathAt = (f: number, seed = 0) => Math.sin(TAU * BREATH_HZ * f / 30 + seed * 1.7);

export type CapsuleProps = {
  p: Pose; L: Look; shape: {w: number; h: number; jaw: number; tilt: number};
  SK: {T: number; S: number; FH: number; HX: number; NECK: number; HC: number; SX: number; SY: number; UA: number; FA: number; RX: number; RY: number};
  f: number; seed: number; view: View; dir: number; yaw: number; pos: V3;
  hipY: number; torsoRot: number; pk: number; piv: number; sr: number;
  /** face cards from the rig (expression, blink, viseme, gaze, face style already applied) */
  eyes: PartTex; eyeK: string; mouth: PartTex; brow: BrowK; showFace: boolean;
  /** 3D hat kind, or null; `hatCard` = the rig's hat texture used for kinds the capsule has no mesh for (pilot, scarf, helmet) */
  hatKind: string | null; hatCard: PartTex | null; glasses: boolean;
  /** rig cards re-used as they are: wardrobe overlays on the torso front, head fx (sweat, fx list), the hand basket */
  torsoCards: PartTex[]; headFx: React.ReactNode; basket: PartTex | null; Part: React.FC<{p: PartTex; x?: number; y?: number; z?: number; sx?: number; sy?: number}>;
  zl: number;
  /** STUDIO V4 C4 (all optional, unset = Chunk 1-3 look): eyelid closure 0..1 (capsuleBlink; the rig already picked the matching eye
   *  texture), stationary weight 0..1 for the 0.8 Hz chest breathing, mood-brow blend (brow = target, browFrom -> brow over browT) */
  lid?: number; still?: number; browFrom?: BrowK; browT?: number;
  /** optional right-hand prop + right-arm override (PersonP.held / armR) */
  /** STUDIO V5: draw the stickman variant (rig passes useStick(PersonP.model)) */
  stick?: boolean;
  held?: 'stamp' | 'cuffs' | 'binoculars' | 'telescope'; heldK?: number; phonesHop?: number; armR?: [number, number, number, number]; armL?: [number, number, number, number];
};

/** STUDIO V4 Capsule Hero. Same group hierarchy as the card rig (root roll > squash > hips > legs / torso > arms / neck > head). */
export const CapsuleHero: React.FC<CapsuleProps> = (P) => {
  const {p, L, SK, shape, f, view, dir} = P;
  const side = view === 'side', back = view === 'back', sg = side ? 1 : -1;
  const S = L.scale ?? 1, hk = L.headK ?? 1, big = !!L.bigArms, wide = L.wide ?? 1;
  // ---- palette from the Look
  const style = L.style as string | undefined, outfit = L.outfit;
  const coatC = L.main, trimC = L.trim ?? darker(L.main), shirtC = L.second, tieC = L.accent;
  const legC = L.pants ?? (outfit === 'overalls' ? L.second : outfit === 'dress' ? '#3a2a2c' : darker(L.main, 0.6));
  const sleeveC = (outfit === 'vest' && style !== 'hoodie' && style !== 'workVest') || style === 'workVest' ? shirtC : coatC;
  const mCoat = toon(coatC), mLeg = toon(legC), mSleeve = toon(sleeveC), mShoe = toon(L.shoe ?? '#2a1d1a'), mSkin = toon(FACE_COL, true);
  const mHair = toon(L.hair), mShirt = toon(shirtC), mTrim = toon(trimC), mTie = toon(tieC);
  // STUDIO V5 stickman: pure-ink sticks (optional Look.stickCol), darker smaller shoes
  const stick = !!P.stick, mStick = flat(((L as any).stickCol as string) ?? INK_COL), mFoot = stick ? toon(((L as any).stickShoe as string) ?? '#1b1720') : mShoe;
  // ---- facing: body yaw inside the camera-facing root (side = profile, back = turned away; front keeps a little of the 3/4 turn)
  const bodyYaw = side ? Math.PI / 2 : back ? Math.PI : 0.18 * cl(p.turn, -1, 1);
  const headYaw = side ? 1.05 : back ? Math.PI : 0.6 * cl(p.turn, -1, 1);
  // lateral placement of limbs in depth (side view: the body's width runs along screen z)
  const armZ = side ? [-0.118, 0.118] : [0, 0], legZ = side ? [-0.058, 0.058] : [0, 0];
  const shx = side ? [-0.025, 0.02] : stick ? [-STICK.trx * wide * 0.9, STICK.trx * wide * 0.9] : [-SK.SX * (0.96 + 0.04 * wide), SK.SX * (0.96 + 0.04 * wide)];
  const hipx = side ? [-0.012, 0.012] : stick ? [-STICK.hipX, STICK.hipX] : [-SK.HX, SK.HX];
  // ---- body dims (torso local, hips at y 0)
  const TY = stick ? 0.205 : 0.2, TRY = stick ? 0.255 : 0.265, TRX = (stick ? STICK.trx : 0.128) * wide, TRZ = stick ? STICK.trz : 0.108 * (0.94 + 0.06 * wide);
  const frontZ = (y: number) => { const u = cl((y - TY) / TRY, -0.999, 0.999);
    return stick ? TRZ * Math.pow(1 - Math.pow(Math.abs(u), STICK.n), 1 / STICK.n) : TRZ * Math.pow(1 - Math.pow(Math.abs(u), 2.5), 1 / 2.5) * (1 + 0.1 * -u) * (1 + 0.08 * (1 - u * u)); };
  const RX = SK.RX * hk * shape.w, RY = SK.RY * hk * shape.h, RZ = (stick ? 0.225 : 0.215) * hk;
  // ---- limbs
  const sR = [STICK.limbR, STICK.limbR];
  const thighR = stick ? sR : [0.046, 0.038], shinR = stick ? sR : [0.037, 0.03], uaR = stick ? sR : big ? [0.05, 0.042] : [0.036, 0.03], faR = stick ? sR : big ? [0.042, 0.036] : [0.03, 0.027];
  const handR = stick ? STICK.handR : big ? 0.05 : 0.038;
  const mLimbL = stick ? mStick : mLeg, mLimbA = stick ? mStick : mSleeve, limbInk = !stick, volInk = stick ? STICK.bodyInk : INK;
  // V4 C4: torso-only squash (p.tq: jump anticipation / landing / impact / punch; volume kept) + 0.8 Hz chest breathing while stationary
  const tq = p.tq ?? 1, br = (P.still ?? 0) * breathAt(f, P.seed), tqX = 1 / Math.sqrt(tq), tsy = p.tsy * tq * (1 + 0.012 * br);

  const shoe = () => {
    const fy = side ? Math.PI / 2 : back ? Math.PI : 0;
    return <group rotation={[0, fy, 0]}>{stick
      ? <Vol g={shoePod()} m={mFoot} p={[0, -SK.FH + 0.02, 0.018]} s={[0.034, 0.024, 0.056]} inkW={0.008} />
      : <Vol g={shoePod()} m={mShoe} p={[0, -SK.FH + 0.027, 0.022]} s={[0.05, 0.036, 0.082]} />}</group>;
  };
  const leg = (l: [number, number, number, number], s: number, x: number, z: number) => {
    const th = Math.acos(cl(1 - l[3], -1, 1)) * (back ? 1 : -1);   // front-view foreshortening = the thigh really points at the camera
    return (
      <group position={[x, 0, z]} rotation={[0, 0, s * l[0]]}>
        <group rotation={[th, 0, 0]}>
          <Limb L={SK.T} r0={thighR[0]} r1={thighR[1]} m={mLimbL} ink={limbInk} />
          <group position={[0, -SK.T, 0]} rotation={[-th, 0, 0]}>
            <group rotation={[0, 0, s * l[1]]}>
              <Limb L={SK.S} r0={shinR[0]} r1={shinR[1]} m={mLimbL} ink={limbInk} />
              <group position={[0, -SK.S, 0]} rotation={[0, 0, -s * (l[0] + l[1]) + s * l[2]]}>{shoe()}</group>
            </group>
          </group>
        </group>
      </group>);
  };
  const hand = (k: HandK) => (
    <group position={[0, -handR * 0.55, 0]}>
      <Vol g={ball()} m={mSkin} s={k === 'open' ? [handR * 1.22, handR * 1.12, handR * 0.72] : [handR, handR, handR * 0.92]} inkW={stick ? 0.01 : INK} />
      {k === 'point' && <group position={[0, -handR * 0.9, 0]}><Limb L={handR * 1.2} r0={handR * 0.34} r1={handR * 0.3} m={mSkin} /></group>}
      {k === 'thumb' && <group position={[0, handR * 0.6, 0]} rotation={[0, 0, Math.PI]}><Limb L={handR * 0.95} r0={handR * 0.38} r1={handR * 0.32} m={mSkin} /></group>}
    </group>);
  /** rubber stamp gripped by its knob (origin = the hand, rubber face 0.2 m below) */
  const stamp = () => (
    <group position={[0, -0.03, 0]}>
      <Vol g={ball()} m={toon('#b3262e')} s={[0.052, 0.045, 0.052]} />
      <Vol g={cyl(1, 1.3, 1, 16)} m={toon('#8a2f22')} p={[0, -0.065, 0]} s={[0.022, 0.07, 0.022]} />
      <Vol g={cache('stampblk', () => new THREE.BoxGeometry(2, 2, 2))} m={toon('#c98a4a')} p={[0, -0.125, 0]} s={[0.11, 0.028, 0.06]} />
      <Vol g={cache('stampblk', () => new THREE.BoxGeometry(2, 2, 2))} m={toon('#d3121c')} p={[0, -0.163, 0]} s={[0.1, 0.012, 0.052]} />
    </group>);
  /** handcuffs dangling from the fist: two steel rings on a short chain, swinging */
  const cuffs = () => (
    <group position={[0, -0.03, 0.02]} rotation={[0, 0, 0.22 * Math.sin(f / 6 + P.seed)]}>
      {[0, 1, 2].map((i) => <mesh key={i} geometry={torus(0.014, 0.005)} material={flat('#aeb8c8')} position={[0, -0.02 - i * 0.024, 0]} rotation={[0, i % 2 ? Math.PI / 2 : 0, 0]} layers={NOINK} />)}
      {[-1, 1].map((s) => <group key={s} position={[s * 0.052, -0.128, 0]}>
        <mesh geometry={torus(0.046, 0.019)} material={inkMat()} layers={NOINK} />
        <mesh geometry={torus(0.046, 0.011)} material={flat('#d5deea')} position={[0, 0, 0.012]} layers={NOINK} />
      </group>)}
    </group>);
  const arm = (a: [number, number, number], s: number, x: number, z: number, st: number, k: HandK, withBasket: boolean, fwd = 0, holds = false, dz = 0) => {
    const comp = -(P.torsoRot + s * (a[0] + a[1] + a[2]));
    // upright counter-rotation of a held prop: inverse of (forward swing, then the in-plane chain)
    const upright = holds ? new THREE.Quaternion().setFromEuler(new THREE.Euler(-fwd, 0, s * a[0])).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * (a[1] + a[2])))).invert() : null;
    return (
      <group position={[x, SK.SY * tsy + p.sh, z + dz]} rotation={[-fwd, 0, s * a[0]]}>
        <group scale={[1, st, 1]}><Limb L={SK.UA} r0={uaR[0]} r1={uaR[1]} m={mLimbA} ink={limbInk} /></group>
        <group position={[0, -SK.UA * st, 0]} rotation={[0, 0, s * a[1]]}>
          <group scale={[1, st, 1]}><Limb L={SK.FA} r0={faR[0]} r1={faR[1]} m={mLimbA} ink={limbInk} /></group>
          <group position={[0, -SK.FA * st, 0]} rotation={[0, 0, s * a[2]]}>
            {hand(k)}
            {upright && <group quaternion={upright}>{P.held === 'cuffs' ? cuffs() : stamp()}</group>}
            {withBasket && P.basket && <group rotation={[0, 0, comp + p.swing]}><P.Part p={P.basket} z={-0.03} /></group>}
          </group>
        </group>
      </group>);
  };

  /** STUDIO V5 smear ghost: a fading copy of an arm one / two frames behind a fast snap (pose.smL / smR from chars/acting.ts) */
  const ghostArm = (g: {a: [number, number, number]; st: number; dz: number; o: number}, s: number, x: number, z: number, key: string) => {
    const mA = flat(stick ? INK_COL : sleeveC, THREE.FrontSide, g.o), mH = flat(FACE_COL, THREE.FrontSide, g.o);
    return (
      // ghosts sit 0.16 m behind the real arm: the head and torso hide them, so the trail only shows around the silhouette, never on the face
      <group key={key} position={[x, SK.SY * tsy + p.sh, z + g.dz - 0.16]} rotation={[0, 0, s * g.a[0]]}>
        {/* upper arm not ghosted: only the forearm + hand trail (a ghost upper arm smudged across the face) */}
        <group position={[0, -SK.UA * g.st, 0]} rotation={[0, 0, s * g.a[1]]}>
          <group scale={[1, g.st, 1]}><mesh geometry={limbGeo(SK.FA, faR[0], faR[1])} material={mA} layers={NOINK} frustumCulled={false} /></group>
          <group position={[0, -SK.FA * g.st, 0]} rotation={[0, 0, s * g.a[2]]}>
            <mesh geometry={ball()} material={mH} position={[0, -handR * 0.55, 0]} scale={handR} layers={NOINK} frustumCulled={false} />
          </group>
        </group>
      </group>);
  };
  // ---- torso details (inside the facing group; +z = chest)
  const zf = (y: number, d = 0.004) => frontZ(y) + d;
  const tieOn = style === 'business' || style === 'trench' || (outfit === 'suit' && !style);
  const lapels = style === 'business' || style === 'trench' || style === 'blazer' || style === 'openJacket' || (outfit === 'suit' && !style);
  const torsoDetails = (
    <>
      {/* V4 C2: profile hides the shirt V + tie too (edge-on they drew a dark stripe down the chest silhouette) */}
      {!side && outfit !== 'overalls' && outfit !== 'dress' && outfit !== 'kid' && style !== 'hoodie' && <>
        {/* shirt V + tie */}
        <mesh geometry={tri()} material={mShirt} position={[0, 0.455, zf(0.4, 0.006)]} rotation={[-0.35, 0, 0]} scale={[0.056, 0.16, 1]} layers={NOINK} />
        {tieOn && <>
          <Vol g={ball()} m={mTie} p={[0, 0.425, zf(0.42, 0.012)]} s={[0.017, 0.014, 0.01]} />
          <Vol g={ball()} m={mTie} p={[0, 0.335, zf(0.335, 0.008)]} r={[-0.25, 0, 0]} s={[0.021, 0.075, 0.009]} />
        </>}
      </>}
      {/* V4 C2: in side view the lapels are seen edge-on along the chest silhouette and drew a dark trim stripe: profile = no lapels */}
      {lapels && !side && [-1, 1].map((s) => <Vol key={`lap${s}`} g={ball()} m={mTrim} p={[s * 0.05, 0.37, zf(0.37, 0.002)]} r={[-0.3, s * 0.3, s * 0.42]} s={[0.022, 0.085, 0.012]} />)}
      {style === 'trench' && <>
        {/* collar: front / back = both tabs; side = only the near tab (local -x faces the camera after the +90 deg body yaw), laid flat
            against the neck so its ink shell no longer reads as a brown stripe running down from under the chin */}
        {(side ? [-1] : [-1, 1]).map((s) => side
          ? <Vol key={`col${s}`} g={ball()} m={mTrim} p={[-TRX * 0.62, 0.43, 0.01]} r={[0.55, 0, 0]} s={[0.012, 0.028, 0.055]} />
          : <Vol key={`col${s}`} g={ball()} m={mTrim} p={[s * 0.07, 0.445, zf(0.43, -0.012)]} r={[-0.5, s * 0.5, s * 0.8]} s={[0.04, 0.03, 0.014]} />)}
        <Vol g={cyl(1, 1, 1, 32, true)} m={mTrim} p={[0, 0.1, 0]} s={[TRX * 1.08, 0.034, TRZ * 1.18]} />
        <Vol g={ball()} m={toon('#c9a24a')} p={[0, 0.1, zf(0.1, 0.012)]} s={[0.022, 0.02, 0.008]} />
        <Vol g={cyl(1, 1.3, 1, 32, true)} m={mCoat} p={[0, -0.03, 0.006]} s={[TRX * 1.02, 0.2, TRZ * 1.12]} />
        {[0.17, 0.26].map((y) => [-1, 1].map((s) => <mesh key={`b${y}${s}`} geometry={ball()} material={mTrim} position={[s * 0.045, y, zf(y, 0.002)]} scale={0.011} layers={NOINK} />))}
      </>}
      {style === 'hoodie' && <Vol g={torus(0.1, 0.035)} m={mTrim} p={[0, 0.455, -0.02]} r={[Math.PI / 2 - 0.35, 0, 0]} />}
      {outfit === 'vest' && style !== 'hoodie' && [0.16, 0.23, 0.3].map((y) => <mesh key={`vb${y}`} geometry={ball()} material={mTie} position={[0, y, zf(y, 0.003)]} scale={0.01} layers={NOINK} />)}
      {outfit === 'overalls' && <>
        <Vol g={ball()} m={mLeg} p={[0, 0.15, zf(0.15, -0.03)]} s={[0.1, 0.11, 0.04]} />
        {[-1, 1].map((s) => <Vol key={`st${s}`} g={ball()} m={mLeg} p={[s * 0.07, 0.32, zf(0.32, -0.002)]} r={[-0.2, 0, -s * 0.12]} s={[0.016, 0.1, 0.008]} />)}
        {[-1, 1].map((s) => <mesh key={`ob${s}`} geometry={ball()} material={mTie} position={[s * 0.068, 0.25, zf(0.25, 0.008)]} scale={0.012} layers={NOINK} />)}
      </>}
      {outfit === 'dress' && <>
        <Vol g={cyl(1, 1, 1, 32, true)} m={mTie} p={[0, 0.1, 0]} s={[TRX * 1.06, 0.03, TRZ * 1.16]} />
        <Vol g={cyl(1, 1.45, 1, 32, true)} m={mCoat} p={[0, -0.04, 0.004]} s={[TRX * 1.0, 0.2, TRZ * 1.1]} />
      </>}
    </>);

  // ---- head: hair + hat
  const hairCap = () => {
    const hs = L.hairStyle, len = hs === 'bob' ? 1.75 : hs === 'wave' ? 1.5 : hs === 'kid' ? 1.25 : 1.15, tiltB = hs === 'bob' || hs === 'wave' ? -0.55 : -0.4;
    const g = cache(`hair${len}`, () => { const q = new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, len), a = q.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); v.set(sgnp(v.x, 2 / 2.4), sgnp(v.y, 2 / 2.4), sgnp(v.z, 2 / 2.4)); a.setXYZ(i, v.x, v.y, v.z); } q.computeVertexNormals(); return q; });
    return (
      <group rotation={[tiltB, 0, 0]}>
        <mesh geometry={g} material={toonDouble(L.hair)} scale={[RX * 1.035, RY * 1.035, RZ * 1.06]} layers={NOINK} />
        <mesh geometry={g} material={inkMat()} scale={[RX * 1.035 + INK, RY * 1.035 + INK, RZ * 1.06 + INK]} layers={NOINK} />
        {hs === 'bun' && <Vol g={ball()} m={mHair} p={[0, RY * 0.7, -RZ * 0.85]} s={[0.075 * hk, 0.075 * hk, 0.07 * hk]} />}
      </group>);
  };
  const hat = () => {
    const k = P.hatKind; if (!k) return null;
    const col = L.hatCol ?? '#4a4a52', band = L.hatBand ?? INK_COL, mH = toon(col), mB = toon(band), by = RY * 0.58, R0 = RX * 0.93;
    const brim = (R: number, y: number, m: THREE.Material = mH, sz = 1) => <Vol g={cyl(1, 1, 1, 40)} m={m} p={[0, y, 0]} s={[R, 0.007, R * sz]} />;
    let body: React.ReactNode = null;
    if (k === 'fedora' || k === 'slouch') {
      body = <>
        <Vol g={cyl(0.82, 1, 1, 32)} m={mH} p={[0, by + 0.075, 0]} s={[R0, 0.15, R0 * 0.92]} />
        <Vol g={ball()} m={mH} p={[0, by + 0.15, 0]} s={[R0 * 0.8, 0.03, R0 * 0.72]} ink={false} />
        <mesh geometry={cyl(1, 1, 1, 32, true)} material={mB} position={[0, by + 0.022, 0]} scale={[R0 * 1.01 + 0.004, 0.034, R0 * 0.93 + 0.004]} layers={NOINK} />
        {k === 'fedora' ? brim(RX * 1.42, by, mH, 0.9) : <>
          {/* slouch: flat right half brim, left half folded up against the crown with the rising-sun badge */}
          <Vol g={halfCyl(0)} m={mH} p={[0, by, 0]} s={[RX * 1.5, 0.007, RX * 1.38]} />
          <Vol g={halfCyl(Math.PI)} m={mH} p={[0, by, 0]} s={[R0 * 0.95, 0.007, RX * 1.38]} ink={false} />
          <group position={[-R0 * 0.95, by, 0]} rotation={[0, 0, -1.25]}>
            <Vol g={halfCyl(Math.PI)} m={mH} s={[RX * 1.5 - R0 * 0.95, 0.007, RX * 1.2]} />
            <Vol g={ball()} m={toon('#d8b040')} p={[-0.05, 0.012, 0]} r={[0, 0, Math.PI / 2]} s={[0.026, 0.006, 0.026]} />
          </group>
        </>}
      </>;
    } else if (k === 'boater') {
      body = <><Vol g={cyl(1, 1, 1, 32)} m={mH} p={[0, by + 0.045, 0]} s={[R0 * 0.95, 0.09, R0 * 0.88]} />
        <mesh geometry={cyl(1, 1, 1, 32, true)} material={mB} position={[0, by + 0.03, 0]} scale={[R0 * 0.95 + 0.004, 0.034, R0 * 0.88 + 0.004]} layers={NOINK} />{brim(RX * 1.34, by, mH, 0.9)}</>;
    } else if (k === 'cap') {
      body = <><Vol g={ball()} m={mH} p={[0, RY * 0.42, -0.01]} s={[RX * 1.04, RY * 0.6, RZ * 1.08]} />
        <Vol g={halfCyl(-Math.PI / 2)} m={mH} p={[0, RY * 0.36, RZ * 0.55]} r={[0.12, 0, 0]} s={[RX * 0.78, 0.008, RZ * 0.78]} /></>;
    } else if (k === 'cloche') {
      body = <><Vol g={ball()} m={mH} p={[0, RY * 0.3, -0.005]} s={[RX * 1.07, RY * 0.82, RZ * 1.1]} />
        <mesh geometry={cyl(1, 1, 1, 32, true)} material={mB} position={[0, RY * 0.38, 0]} scale={[RX * 1.03, 0.03, RZ * 1.06]} layers={NOINK} />{brim(RX * 1.15, RY * 0.12, mH, 0.95)}</>;
    } else if (k === 'police' || k === 'pilot') {
      body = <><Vol g={cyl(1.18, 1, 1, 32)} m={mH} p={[0, by + 0.07, -0.01]} s={[R0, 0.13, R0 * 0.95]} />
        <mesh geometry={cyl(1, 1, 1, 32, true)} material={mB} position={[0, by + 0.03, -0.01]} scale={[R0 * 1.01 + 0.004, 0.05, R0 * 0.96 + 0.004]} layers={NOINK} />
        <Vol g={ball()} m={toon('#e2bd4a')} p={[0, by + 0.085, R0 * 0.98]} s={[0.026, 0.03, 0.008]} />
        <Vol g={halfCyl(-Math.PI / 2)} m={toon('#15171e')} p={[0, by + 0.005, R0 * 0.45]} r={[0.35, 0, 0]} s={[R0 * 0.85, 0.008, R0 * 0.75]} /></>;
    } else if (P.hatCard) return <P.Part p={P.hatCard} y={p.hat} z={RZ * 0.7} />;
    return <group position={[0, p.hat + ((L as any).hatLift ?? 0), 0]} rotation={[0, 0, -shape.tilt * 0.6]}>{body}</group>;
  };
  /** optional Look.headphones (colour): bulky over-ear set that turns with the head. Unset = nothing drawn. */
  const headphones = () => {
    const col = (L as any).headphones as string | undefined; if (!col) return null;
    const band = cache('hpband', () => new THREE.TorusGeometry(1, 0.085, 10, 32, Math.PI));
    return (
      <group position={[0, P.phonesHop ?? 0, 0]}>
        <mesh geometry={band} material={toon('#23262f')} scale={[RX * 1.13, RY * 1.2, RX * 0.8]} layers={NOINK} frustumCulled={false} />
        {[-1, 1].map((s) => <group key={`hp${s}`} position={[s * RX * 1.1, -0.012, 0]}>
          <Vol g={ball()} m={toon('#23262f')} p={[-s * 0.018, 0, 0]} s={[0.032, 0.092 * hk, 0.082 * hk]} />
          <Vol g={ball()} m={toon(col)} p={[s * 0.022, 0, 0]} s={[0.044, 0.08 * hk, 0.07 * hk]} />
        </group>)}
      </group>);
  };
  /** optional Look.custodian (colour): British police custodian helmet (tall rounded crown, brim, star badge, top boss). Unset = nothing */
  const custodian = () => {
    const col = (L as any).custodian as string | undefined; if (!col) return null;
    const m = toon(col), silver = toon('#dfe6f0'), by = RY * 0.55, R = RX * 0.9;
    return (
      <group position={[0, p.hat, 0]}>
        <Vol g={cyl(0.72, 1, 1, 32)} m={m} p={[0, by + 0.075, 0]} s={[R, 0.15, R * 0.95]} />
        <Vol g={ball()} m={m} p={[0, by + 0.15, 0]} s={[R * 0.72, 0.085, R * 0.68]} />
        <Vol g={cyl(1, 1, 1, 40)} m={m} p={[0, by, 0]} s={[RX * 1.12, 0.012, RX * 1.08]} />
        <Vol g={ball()} m={silver} p={[0, by + 0.07, R * 0.92]} s={[0.034, 0.04, 0.012]} />
        <Vol g={ball()} m={silver} p={[0, by + 0.238, 0]} s={[0.02, 0.018, 0.02]} />
      </group>);
  };
  /** Short #12 head gear, each an optional Look colour field (unset = nothing drawn, older Shorts unchanged): `beret` (+ Swiss cross
   *  badge), `helmet` (soldier's dome + rim), `nightcap` (floppy striped cap + pompom), `shako` (1860s tall cap + plume). */
  const storyHats = () => {
    const X0 = L as any; if (!X0.beret && !X0.helmet && !X0.nightcap && !X0.shako) return null;
    const dome = cache('hemi', () => new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, Math.PI / 2)), tube = cyl(1, 1, 1, 32, true);
    const box = cache('hatbox', () => new THREE.BoxGeometry(2, 2, 2)), white = toon('#f4f0e6');
    return (
      <group position={[0, p.hat, 0]}>
        {X0.beret && <>
          <Vol g={cyl(1, 1, 1, 32)} m={toon('#17141c')} p={[0, RY * 0.64, -0.01]} r={[0.06, 0, -0.08]} s={[RX * 0.88, 0.045, RZ * 0.9]} />
          <Vol g={ball()} m={toon(X0.beret)} p={[0.045, RY * 0.87, -0.015]} r={[0.05, 0, -0.26]} s={[RX * 1.16, RY * 0.3, RZ * 1.12]} />
          <Vol g={ball()} m={toon(X0.beret)} p={[-0.01, RY * 1.17, -0.02]} s={[0.018, 0.03, 0.018]} />
          <group position={[-RX * 0.4, RY * 0.73, RZ * 0.93]} rotation={[-0.25, -0.35, 0]}>
            <mesh geometry={box} material={flat('#e2262e')} scale={[0.042, 0.042, 0.008]} layers={NOINK} />
            <mesh geometry={box} material={flat('#ffffff')} position={[0, 0, 0.009]} scale={[0.028, 0.009, 0.002]} layers={NOINK} />
            <mesh geometry={box} material={flat('#ffffff')} position={[0, 0, 0.009]} scale={[0.009, 0.028, 0.002]} layers={NOINK} />
          </group>
        </>}
        {X0.helmet && <>
          <Vol g={dome} m={toonDouble(X0.helmet)} p={[0, RY * 0.46, -0.01]} s={[RX * 1.1, RY * 0.8, RZ * 1.14]} />
          <Vol g={cyl(1, 1.06, 1, 40, true)} m={toonDouble(X0.helmet)} p={[0, RY * 0.45, -0.01]} s={[RX * 1.14, 0.05, RZ * 1.18]} />
          {[-1, 1].map((s) => <mesh key={s} geometry={box} material={flat('#241c14')} position={[s * RX * 1.0, RY * 0.04, 0.02]} rotation={[0, 0, s * 0.1]} scale={[0.007, RY * 0.42, 0.012]} layers={NOINK} />)}
        </>}
        {X0.nightcap && <>
          <Vol g={dome} m={toonDouble(X0.nightcap)} p={[0, RY * 0.52, -0.01]} s={[RX * 1.02, RY * 0.62, RZ * 1.04]} />
          <mesh geometry={tube} material={toonDouble('#f4f0e6')} position={[0, RY * 0.55, -0.01]} scale={[RX * 1.04, 0.055, RZ * 1.06]} layers={NOINK} />
          {[[0.03, 1.12, 0.13, -0.5], [0.13, 1.28, 0.095, -1.2], [0.24, 1.24, 0.068, -1.9], [0.31, 1.06, 0.046, -2.6]].map(([x, y, r, a], i) =>
            <Vol key={i} g={ball()} m={i % 2 ? white : toon(X0.nightcap)} p={[x, RY * y, -0.02]} r={[0, 0, a]} s={[r, r * 1.35, r]} />)}
          <Vol g={ball()} m={white} p={[0.34, RY * 0.74, -0.02]} s={[0.062, 0.062, 0.062]} />
        </>}
        {X0.shako && <>
          <Vol g={cyl(1.08, 0.94, 1, 32)} m={toon(X0.shako)} p={[0, RY * 0.62 + 0.13, -0.01]} s={[RX * 0.84, 0.28, RZ * 0.86]} />
          <mesh geometry={tube} material={toon('#c4281c')} position={[0, RY * 0.62 + 0.03, -0.01]} scale={[RX * 0.83, 0.05, RZ * 0.85]} layers={NOINK} />
          <Vol g={halfCyl(-Math.PI / 2)} m={toon('#101014')} p={[0, RY * 0.6, RZ * 0.42]} r={[0.28, 0, 0]} s={[RX * 0.82, 0.01, RZ * 0.76]} />
          <Vol g={ball()} m={toon('#e2bd4a')} p={[0, RY * 0.62 + 0.14, RZ * 0.9]} s={[0.036, 0.045, 0.01]} />
          <Vol g={ball()} m={white} p={[0, RY * 0.62 + 0.34, 0]} s={[0.05, 0.085, 0.05]} />
          <Vol g={ball()} m={toon('#c4281c')} p={[0, RY * 0.62 + 0.43, 0]} s={[0.042, 0.05, 0.042]} />
        </>}
      </group>);
  };
  /** PersonP.held 'binoculars': brass-trimmed pair over the eyes (turns with the head, so the brows stay visible above) */
  const binoculars = () => (
    <group position={[0, -0.006 + p.lookY * hk * 0.5, RZ + 0.055]}>
      {[-1, 1].map((s) => <group key={s} position={[s * 0.062 * hk, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <Vol g={cyl(1, 0.82, 1, 20)} m={toon('#1b1e27')} s={[0.052, 0.11, 0.052]} />
        <Vol g={cyl(1, 1, 1, 20)} m={toon('#c9a24a')} p={[0, 0.055, 0]} s={[0.055, 0.016, 0.055]} />
        <mesh geometry={disc()} material={flat('#7fd0e8')} position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.036} layers={NOINK} />
      </group>)}
      <Vol g={ball()} m={toon('#1b1e27')} s={[0.03, 0.016, 0.02]} />
    </group>);
  /** PersonP.held 'telescope': brass spyglass across the chest; heldK 0 = three sections drawn out, 1 = snapped shut */
  const telescope = () => {
    const k = cl(P.heldK ?? 0), seg = 0.16, step = seg * (1 - 0.86 * k), x0 = -(seg + 2 * step) / 2;
    return (
      <group position={[0, 0.37 * tsy, TRZ + 0.15]} rotation={[0, 0, 0.1]} scale={1.65}>
        {[0.036, 0.029, 0.022].map((r, i) => <group key={i} position={[x0 + seg / 2 + i * step, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <Vol g={cyl(1, 1, 1, 20)} m={toon(i === 1 ? '#c9a24a' : '#e8c45a')} s={[r, seg, r]} />
          <Vol g={cyl(1, 1, 1, 20)} m={toon('#4a2c18')} p={[0, -seg / 2 + 0.012, 0]} s={[r * 1.14, 0.022, r * 1.14]} />
        </group>)}
      </group>);
  };
  /** optional Look.epaulettes (colour): shoulder boards. Unset = nothing drawn. */
  const epaulettes = (L as any).epaulettes as string | undefined;
  // ---- face: rig decals + 3D brows + eye shine
  const lid = P.lid ?? 0;
  const eyeShine = !stick && SHINE_EYES.has(P.eyeK) && lid < 0.2 ? (P.eyeK === 'wide' ? 1.35 : 1) * (1 + 0.12 * Math.sin(f * TAU / 46 + P.seed)) : 0;
  // V4 C4 brows: mood blend (browFrom -> brow), a 4 mm squint dip while the lid closes
  const browAt = (s: number): [number, number, number, number] => {
    const b = BROW[P.brow](s); if (!P.browFrom || (P.browT ?? 1) >= 1) return b;
    const a = BROW[P.browFrom](s), t = cl(P.browT ?? 1); return [0, 1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * t) as [number, number, number, number];
  };
  const squint = -0.004 * cl(lid / 0.7);
  const face = P.showFace && (
    <group position={[0, p.lookY * hk * 0.5, RZ + 0.004]} scale={[hk, hk, 1]}>
      <Decal p={P.eyes} x={p.look * 0.024} y={-0.004} />
      <Decal p={P.mouth} x={p.look * 0.016} y={-0.112} z={-0.002} />
      {eyeShine > 0 && [-1, 1].map((s) => (P.eyeK === 'wink' && s > 0) ? null : (
        <group key={`sh${s}`} position={[s * EX + p.look * 0.024 - 0.009, 0.01, 0.004]}>
          <mesh geometry={disc()} material={flat('#ffffff')} scale={0.0075 * eyeShine} layers={NOINK} />
          <mesh geometry={disc()} material={flat('#ffffff', THREE.FrontSide, 0.85)} position={[0.014, -0.016, 0]} scale={0.0034 * eyeShine} layers={NOINK} />
        </group>))}
      {/* V4 C4 dynamic eyebrows: 2D tapered ink planes on the face plate (thick inner end), shape per expression / mood brow (PersonP.brows:
          raise / furrow with inner-end pinch / slant / skeptic), arch, lifted by pose.brow (talk accents, punch, jump), dipped by the blink */}
      {[-1, 1].map((s) => { const [yi, yo, pin, arch] = browAt(s), dx = 0.112, ang = Math.atan2(yo - yi, dx) * s, lift = p.brow * 1.15 + squint;
        const thick = P.brow === 'angry' || P.brow === 'furrow' ? 1.2 : 1;
        const archU = Math.round(arch / (0.018 * thick) * 0.5 / 0.05) * 0.05;   // metres -> unit-shape y, 0.05 steps (small geometry cache)
        return <mesh key={`br${s}`} geometry={browGeo(archU)} material={flat(INK_COL, THREE.DoubleSide)} position={[s * (0.078 - pin) + p.look * 0.014, 0.07 + (yi + yo) / 2 + lift, 0.006]} rotation={[0, 0, ang]} scale={[0.058 * s, 0.018 * thick, 1]} layers={NOINK} frustumCulled={false} />; })}
      {!stick && [-1, 1].map((s) => <mesh key={`bl${s}`} geometry={disc()} material={flat('#e86e64', THREE.FrontSide, 0.22)} position={[s * 0.128, -0.058, -0.001]} scale={[0.03, 0.018, 1]} layers={NOINK} />)}
      {L.mustache && [-1, 1].map((s) => <Vol key={`mu${s}`} g={ball()} m={toon(L.hair === '#dedbe4' ? '#bfbac6' : L.hair)} p={[s * 0.034, -0.078, 0.004]} r={[0, 0, s * 0.28]} s={[0.038, 0.014, 0.01]} />)}
      {P.glasses && <>
        {[-1, 1].map((s) => <mesh key={`gl${s}`} geometry={torus(0.043, 0.0055)} material={flat(INK_COL)} position={[s * EX, 0.006, 0.01]} layers={NOINK} />)}
        <mesh geometry={cyl(0.005, 0.005, EX * 2 - 0.086, 8)} material={flat(INK_COL)} position={[0, 0.012, 0.01]} rotation={[0, 0, Math.PI / 2]} layers={NOINK} />
      </>}
    </group>);

  return (
    <group position={P.pos} rotation={[0, P.yaw, 0]}>
      <group position={[P.piv * P.sr, p.hw * S * Math.abs(P.sr), 0]} rotation={[0, 0, p.rz]} scale={[dir * S * P.pk * p.sx / Math.sqrt(p.sq), S * P.pk * p.sq, S * P.pk / Math.sqrt(p.sq)]}>
        <group position={[0, P.hipY, 0]}>
          {leg(p.lL, sg, hipx[0], legZ[0])}
          {leg(p.lR, 1, hipx[1], legZ[1])}
          <group position={[p.x, 0, 0]} rotation={[0, 0, P.torsoRot]}>
            <group rotation={[0, bodyYaw, 0]} scale={[tqX * (1 + 0.01 * br), tsy, tqX * (1 + 0.018 * br)]}>
              {stick ? <Vol g={garment()} m={mCoat} p={[0, TY, 0]} s={[TRX, TRY, TRZ]} inkW={volInk} />
                : <><Vol g={bean()} m={mCoat} p={[0, TY, 0]} s={[TRX, TRY, TRZ]} />
                  <Vol g={ball()} m={mLeg} p={[0, 0.0, 0]} s={[TRX * 0.9, 0.085, TRZ * 0.92]} /></>}
              {torsoDetails}
              {epaulettes && [-1, 1].map((s) => <Vol key={`ep${s}`} g={ball()} m={toon(epaulettes)} p={[s * TRX * 0.82, 0.425, 0.01]} r={[0, 0, -s * 0.42]} s={[0.058, 0.018, 0.052]} />)}
            </group>
            {P.torsoCards.map((c, i) => <P.Part key={`tc${i}`} p={c} z={(side ? TRX * 1.1 : TRZ * 1.2) + 0.012 + 0.002 * i} sy={tsy} />)}
            {P.held === 'telescope' && telescope()}
            {!P.armL && p.smL?.map((g, i) => ghostArm(g, sg, shx[0], armZ[0], `smL${i}`))}
            {!P.armR && !P.held && p.smR?.map((g, i) => ghostArm(g, 1, shx[1], armZ[1], `smR${i}`))}
            {arm(P.armL ? [P.armL[0], P.armL[1], P.armL[2]] : p.aL, sg, shx[0], armZ[0], p.stL, P.armL ? 'fist' : p.hL, false, P.armL?.[3] ?? 0, false, p.dzL ?? 0)}
            {arm(P.armR ? [P.armR[0], P.armR[1], P.armR[2]] : p.aR, 1, shx[1], armZ[1], p.stR, P.held ? 'fist' : p.hR, true, P.armR?.[3] ?? 0, P.held === 'stamp' || P.held === 'cuffs', p.dzR ?? 0)}
            <group position={[0, SK.NECK * tsy + p.sh * 0.6 + p.hy, 0]} rotation={[0, 0, p.hd]}>
              <group position={[0, SK.HC * hk, 0]}>
                <group rotation={[-p.lookY * 1.5, headYaw, 0]}>
                  {stick ? <Vol g={roundHead()} m={mSkin} s={[RX, RY, RZ]} inkW={STICK.headInk} /> : <Vol g={pebble(shape.jaw)} m={mSkin} s={[RX, RY, RZ]} />}
                  {hairCap()}
                  {face}
                  {hat()}
                  {headphones()}
                  {custodian()}
                  {storyHats()}
                  {P.held === 'binoculars' && binoculars()}
                </group>
                <group position={[0, 0, RZ * 0.92]}>{P.headFx}</group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
/** double-sided toon (hair caps are open shells) */
const toonDouble = (col: string) => { const m = toon(col) as THREE.MeshToonMaterial; if (m.side !== THREE.DoubleSide) m.side = THREE.DoubleSide; return m; };
