// ENGINE render/cinematic: LOOK_PRESET = 'cinematic' (Look Lab, opt-in). "Detailed 3D world + 2.5D drawn characters".
// Only stories whose look.ts exports LOOK_PRESET = 'cinematic' ever reach this folder (render/Video.tsx branches before anything here runs),
// so Shorts #1-#12 and _template render exactly as before.
//
// Story hooks (all pure functions of the shot / frame; no clocks, no Math.random):
//   look.ts   export const LOOK_PRESET = 'cinematic';
//             export const CINE = (shot: string, f: number): CineLook => ({...});      lights, HDRI, fog, post (see CineLook below)
//   takes.ts  export const CINE_CAM = (rt: number, f: number): CineCam => ({p, l, fov, focus});   explicit camera (optional; else the
//             engine framing solver camAt() is used)
import * as THREE from 'three';
import type {V3} from '../../core/clock';

/** one light of a shot. Colour from `kelvin` (2700-3200 = tungsten practicals) or `color`. Units: three.js physical (candela for
 *  point / spot, lux for 'dir'); decay 2 = real falloff. */
export type CineLight = {
  kind: 'spot' | 'point' | 'dir';
  p: V3; target?: V3; kelvin?: number; color?: string; i: number;
  dist?: number; decay?: number; angle?: number; penumbra?: number;
  /** cast shadows (2048 map by default). The FIRST shadow light marked `key` also gets the characters' shadow proxies. */
  shadow?: boolean | {map?: number; radius?: number; bias?: number; normalBias?: number; near?: number; far?: number; size?: number};
  key?: boolean;
  /** 0..1 deterministic flicker (0.25 = gas lamp / fire) */
  flicker?: number;
  /** soft additive halo sprite at the bulb (metres) */
  glow?: number;
  /** volumetric light cone from p toward target: length (m, default = distance to target), radius at the far end, opacity */
  cone?: {length?: number; radius?: number; opacity?: number};
};
export type CineLook = {
  /** HDRI file under public/ (e.g. 'assets/hdri/cobblestone_street_night_2k.hdr'); used for ambient (environment) only, at low intensity */
  hdri?: string; envIntensity?: number; envRotation?: number;
  /** show the HDRI as the background (sky), with its own intensity / blur; null = solid `bg` colour */
  background?: {intensity?: number; blur?: number} | null; bg?: string;
  /** exponential fog */
  fog?: {color: string; density: number};
  /** low cool fill (hemisphere): sky, ground colours + intensity */
  fill?: {sky: string; ground: string; i: number};
  lights: CineLight[];
  /** character rim (2.5D cards): colour + strength; direction comes from the key light as seen from the camera */
  rim?: {color?: string; kelvin?: number; i: number};
  /** card toon shading: shadow step brightness (0.35-0.6), how round the cards read (bulge), soft = smooth ramp instead of a hard cel step */
  toon?: {shade?: number; bulge?: number; soft?: boolean};
  /** characters (round 2): how much the scene light tints the drawn cards. tint 0 = flat drawn colours, 1 = fully relit (round 1);
   *  lift = brightness of the flat part, color = its slight colour cast (keep near white), rimFrom = world point the rim comes from
   *  (default: the key light) */
  char?: {tint?: number; lift?: number; color?: string; rimFrom?: V3;
    /** round 3: soft darkening toward the feet and away from the key side (linear 0..0.4), saturation of the drawn colours,
     *  character height in metres (for the vertical gradient) */
    shade?: number; sat?: number; height?: number};
  /** round 3: thin soft rim on the characters' SILHOUETTE, on the side facing `from` (the strongest practical). width = fraction of
   *  the frame width */
  silRim?: {from?: V3; kelvin?: number; color?: string; i: number; width?: number};
  /** SUBJECT_POOL: a soft fill spot (no shadow) above / in front of the camera subject: a pool of light on the character and the
   *  ground at its feet. back = metres from the subject toward the camera, height = metres above the ground, radius = pool radius */
  pool?: {i: number; kelvin?: number; color?: string; radius?: number; height?: number; back?: number} | null;
  exposure?: number; tone?: 'aces' | 'agx';
  bloom?: {threshold?: number; intensity?: number; radius?: number; smoothing?: number};
  ao?: {radius?: number; intensity?: number; falloff?: number} | false;
  /** depth of field: focus range (m) around the focus point, bokeh scale */
  dof?: {range?: number; bokeh?: number} | false;
  /** grade after tone mapping. warm / cool = strength of the highlight / shadow split tone; hiTint / shadowTint = their colours
   *  (linear RGB multipliers, e.g. [1.06, 1.0, 0.92] / [0.9, 0.98, 1.14], or a hex colour); lift = a cool floor added to the deepest
   *  shadows (linear: 0.002-0.005 is already visible); shadowSat = saturation kept in the shadows (1 = all, 0.6 = brown / red
   *  shadows go grey so the cool tint reads) */
  grade?: {warm?: number; cool?: number; sat?: number; vignette?: number; grain?: number; vib?: number; hiTint?: string | [number, number, number]; shadowTint?: string | [number, number, number]; lift?: number; shadowSat?: number};
};
export type CineCam = {p: V3; l: V3; fov: number; roll?: number; focus?: V3};

// ---------- colour ----------
/** blackbody approximation (Tanner Helland), returns a linear-ish THREE.Color in sRGB space set via setRGB(..., SRGBColorSpace) */
export function kelvin(k: number): THREE.Color {
  const t = k / 100; let r: number, g: number, b: number;
  if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; }
  else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); b = 255; }
  const c = (x: number) => Math.min(255, Math.max(0, x)) / 255;
  return new THREE.Color().setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
}
export const lightColor = (L: {kelvin?: number; color?: string}) => (L.color ? new THREE.Color(L.color) : kelvin(L.kelvin ?? 2900));
/** deterministic flicker multiplier (frame-driven sum of sines) */
export const flicker = (f: number, amt: number, seed: number) => 1 + amt * 0.5 * (0.55 * Math.sin(f * 0.83 + seed * 1.7) + 0.3 * Math.sin(f * 2.31 + seed * 0.6) + 0.15 * Math.sin(f * 5.7 + seed * 2.9));

// ---------- 2.5D card lighting ----------
/** shared uniforms of every lit card (set once per frame by CineVideo) */
export const CARD_U = {
  cineRimColor: {value: new THREE.Color('#ffcf94')},
  cineRimDir: {value: new THREE.Vector2(0.6, 0.4)},   // screen-space direction (view x / y) the rim light comes from
  cineRimI: {value: 0.6},
  cineBulge: {value: 1.6},
  cineCardMax: {value: 0.92},   // soft highlight knee of the lit cards (a white face under a lamp stays below the bloom threshold)
  cineCharTint: {value: 1},     // round 2: 0 = flat drawn colours .. 1 = fully relit card
  cineCharLift: {value: 1},
  cineCharCol: {value: new THREE.Color('#ffffff')},
  cineShade: {value: 0},        // round 3: vertical + side gradient strength
  cineCharSat: {value: 1},
  cineKeyX: {value: 1},         // +1 = key light on screen right, -1 = left
  cineCamR: {value: new THREE.Vector3(1, 0, 0)},
  cinePeople: {value: [0, 1, 2, 3].map(() => new THREE.Vector4(1e5, 0, 1e5, 1.8))},   // x, ground y, z, height
};
let GRADIENT: THREE.DataTexture | null = null, SOFT: THREE.DataTexture | null = null;
/** 2-step toon ramp: [shadow, lit]; NearestFilter = hard cel terminator. soft: an 8-texel smooth ramp (no hard line across a face) */
export function toonRamp(shade: number, soft = false): THREE.DataTexture {
  const s = Math.max(0, Math.min(1, shade));
  if (soft) {
    if (!SOFT) { SOFT = new THREE.DataTexture(new Uint8Array(8 * 4), 8, 1, THREE.RGBAFormat); SOFT.minFilter = SOFT.magFilter = THREE.LinearFilter; SOFT.generateMipmaps = false; SOFT.userData.s = -1; }
    if (SOFT.userData.s !== s) {
      const d = SOFT.image.data as Uint8Array;
      for (let i = 0; i < 8; i++) { const t = i / 7, e = t * t * (3 - 2 * t), v = Math.round((s + (1 - s) * e) * 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
      SOFT.userData.s = s; SOFT.needsUpdate = true;
    }
    return SOFT;
  }
  if (!GRADIENT) { GRADIENT = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255, 255, 255, 255, 255]), 2, 1, THREE.RGBAFormat); GRADIENT.minFilter = GRADIENT.magFilter = THREE.NearestFilter; GRADIENT.generateMipmaps = false; }
  const b = Math.round(s * 255), d = GRADIENT.image.data as Uint8Array;
  if (d[0] !== b) { d[0] = d[1] = d[2] = b; GRADIENT.needsUpdate = true; }
  return GRADIENT;
}
const LIT = new WeakMap<THREE.Material, THREE.Material>();
const SHADOW = new WeakMap<THREE.Material, THREE.Material>();
/** the drawn card (canvas texture with its own thick ink) lit by the scene: MeshToonMaterial (2-step ramp, all lights + fog) with a
 *  "pillow" normal (each card bulges like a soft cylinder / ball, so a lamp makes a cel terminator across the head and body) and a
 *  coloured rim on the edge that faces the key light. Ink stays ink (rim is masked on dark texels). Alpha-tested like the original. */
export function litCard(src: THREE.Material & {map?: THREE.Texture | null}, shade: number): THREE.Material {
  let m = LIT.get(src);
  if (m) return m;
  const t = new THREE.MeshToonMaterial({map: src.map ?? null, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, gradientMap: toonRamp(shade)});
  t.userData.cine = true;
  // map.userData.inkLum set = a Noodle 2.0 card (round 2): its navy ink is drawn UNLIT (pure #1B2340, never lamp- or rim-tinted) and it
  // gets no in-card rim (its rim is the 2 px silhouette rim in post.ts, on the fill only). Unset = the original rim mask and program.
  const ink = (src.map?.userData as any)?.inkLum as number | undefined;
  t.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CARD_U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCTx; varying vec3 vCTy; varying vec2 vCUv; varying float vCAsp; varying vec3 vCW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vCW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vCTx = normalize((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vCTy = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        vCUv = uv; float csx = length(modelMatrix[0].xyz), csy = length(modelMatrix[1].xyz); vCAsp = csx / max(1e-4, csy);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vCTx; varying vec3 vCTy; varying vec2 vCUv; varying float vCAsp;
        uniform vec3 cineRimColor; uniform vec2 cineRimDir; uniform float cineRimI; uniform float cineBulge; uniform float cineCardMax;
        uniform float cineCharTint; uniform float cineCharLift; uniform vec3 cineCharCol;
        varying vec3 vCW; uniform float cineShade; uniform float cineCharSat; uniform float cineKeyX; uniform vec3 cineCamR; uniform vec4 cinePeople[4];`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 o = (vCUv - 0.5) * 2.0; float ax = min(1.0, 1.0 / max(vCAsp, 1e-3)), ay = min(1.0, vCAsp);   // thin limbs bulge across only
          normal = normalize(normal + (vCTx * o.x * ax + vCTy * o.y * ay) * cineBulge); }`)
      .replace('#include <opaque_fragment>', `{ float edge = smoothstep(0.45, 0.85, 1.0 - clamp(abs(normal.z), 0.0, 1.0));
          float side = clamp(dot(normalize(normal.xy + 1e-4), normalize(cineRimDir + 1e-4)) * 0.75 + 0.25, 0.0, 1.0);
          float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          outgoingLight = mix(diffuseColor.rgb * cineCharCol * cineCharLift, outgoingLight, cineCharTint);   // scene light tints the card only partly
          { float ol = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)); float tx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), tn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
            float coloured = smoothstep(0.35, 0.65, (tx - tn) / max(tx, 1e-4));   // clothes yes, the near-white face no
            outgoingLight = max(mix(vec3(ol), outgoingLight, mix(1.0, cineCharSat, coloured)), 0.0); }
          ${ink !== undefined ? '' : 'outgoingLight += cineRimColor * cineRimI * edge * side * smoothstep(0.05, 0.22, lum) * mix(vec3(1.0), diffuseColor.rgb, 0.4);'}
          float Lc = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)), kn = 0.6 * cineCardMax, rng = max(cineCardMax - kn, 1e-3);
          if (Lc > kn) outgoingLight *= (kn + rng * (1.0 - exp(-(Lc - kn) / rng))) / Lc; }
          { vec4 P = cinePeople[0]; float best = distance(vCW.xz, P.xz);
            for (int i = 1; i < 4; i++) { float d = distance(vCW.xz, cinePeople[i].xz); if (d < best) { best = d; P = cinePeople[i]; } }
            float v = clamp((vCW.y - P.y) / max(P.w, 0.1), 0.0, 1.0);
            float neck = smoothstep(0.62, 0.69, v);
            float vert = mix(1.0 - smoothstep(0.02, 0.62, v), 1.0 - smoothstep(0.73, 0.98, v), neck);   // body: darker to the feet; head: darker to the chin
            float sx = dot(vCW - vec3(P.x, vCW.y, P.z), cineCamR) / 0.36;
            float away = smoothstep(-0.4, 1.0, -sx * cineKeyX);
            outgoingLight *= 1.0 - cineShade * (vert * 1.1 + away * (1.0 - 0.35 * vert)); }
          ${ink !== undefined ? '{ float il = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); outgoingLight = mix(diffuseColor.rgb, outgoingLight, smoothstep(0.035, 0.08, il)); }' : ''}
        #include <opaque_fragment>`);
  };
  t.customProgramCacheKey = () => (ink !== undefined ? `cineCard8n` : 'cineCard7');
  LIT.set(src, t);
  return t;
}
/** invisible twin of a card that only writes the shadow map (alpha-tested silhouette): used by the shadow proxies */
export function shadowCard(src: THREE.Material & {map?: THREE.Texture | null}): THREE.Material {
  let m = SHADOW.get(src);
  if (!m) { m = new THREE.MeshBasicMaterial({map: src.map ?? null, alphaTest: 0.5, side: THREE.DoubleSide, colorWrite: false, depthWrite: false, depthTest: false}); m.userData.cine = true; m.userData.shadowOnly = true; SHADOW.set(src, m); }
  return m;
}
/** layer of the visible character cards (the silhouette-rim mask renders only this) */
export const CARD_LAYER = 4;
export const isCardMesh = (ob: any) => ob.isMesh && (ob.layers.mask & ~(1 << CARD_LAYER)) === (1 << 3) && ob.material && !Array.isArray(ob.material) && (ob.material.map || ob.material.userData?.cine);
