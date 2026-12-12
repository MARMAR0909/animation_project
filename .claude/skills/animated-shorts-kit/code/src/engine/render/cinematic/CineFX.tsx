// ENGINE render/cinematic FX: volumetric light cones, rain streaks (lit by nearby lamps), a rainy window pane, soft bulb halos and a
// glTF model helper. Every animated value is a pure function of the `frame` prop (pass the story frame): no useFrame, no clocks.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useAsset} from './assets';
import {toonRamp} from './cine';
import type {V3} from '../../core/clock';

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- volumetric cone (open, additive, feathered at the silhouette and at the far end) ----------
const CONE_V = `varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vW;
void main() { vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vY = uv.y; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * mv; }`;
const CONE_F = `uniform vec3 uColor; uniform float uOpacity; uniform float uT; varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vW;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  float facing = clamp(abs(dot(normalize(vN + vec3(0.0, 1e-5, 0.0)), normalize(vV + vec3(1e-5)))), 1e-3, 1.0);
  float soft = pow(facing, 1.8);
  float along = pow(clamp(vY, 1e-3, 1.0), 1.3) * smoothstep(0.0, 0.35, vY);
  float dust = 0.82 + 0.18 * sin(vW.y * 6.0 + vW.x * 3.1 + uT * 0.7) * sin(vW.z * 4.3 - uT * 0.45);
  float a = uOpacity * soft * along * dust;
  gl_FragColor = vec4(uColor * max(a, 0.0), 1.0);
}`;
export const LightCone: React.FC<{from: V3; to: V3; length?: number; radius?: number; color: THREE.Color; opacity?: number; frame: number}> = ({from, to, length, radius = 1.2, color, opacity = 0.12, frame}) => {
  const dir = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]); const L = length ?? dir.length(); dir.normalize();
  const geo = useMemo(() => new THREE.CylinderGeometry(0.05, radius, L, 40, 1, true), [radius, L]);
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: CONE_V, fragmentShader: CONE_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: {uColor: {value: new THREE.Color()}, uOpacity: {value: opacity}, uT: {value: 0}}}), []);   // eslint-disable-line react-hooks/exhaustive-deps
  mat.uniforms.uColor.value.copy(color); mat.uniforms.uOpacity.value = opacity; mat.uniforms.uT.value = frame / 30;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
  return <mesh geometry={geo} material={mat} position={[from[0] + dir.x * L / 2, from[1] + dir.y * L / 2, from[2] + dir.z * L / 2]} quaternion={q} renderOrder={5} frustumCulled={false} />;
};

// ---------- soft halo sprite at a bulb ----------
const haloTex = (() => { if (typeof document === 'undefined') return null as any; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.12, 'rgba(255,255,255,0.6)'); r.addColorStop(0.4, 'rgba(255,255,255,0.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
export const Halo: React.FC<{p: V3; size: number; color: THREE.Color; opacity?: number}> = ({p, size, color, opacity = 0.7}) =>
  haloTex ? <sprite position={p} scale={[size, size, 1]} renderOrder={6}><spriteMaterial map={haloTex} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></sprite> : null;

// ---------- rain streaks: instanced camera-facing slivers falling through a box; brighter (and lamp-coloured) near lamps ----------
const RAIN_V = `attribute vec3 aSeed; uniform float uT; uniform vec3 uBox; uniform vec3 uCenter; uniform float uSpeed; uniform vec3 uCam; uniform float uLen;
varying float vA; varying vec3 vW; varying float vV;
void main() {
  float fall = fract(uT * uSpeed / uBox.y + aSeed.z);
  vec3 c = uCenter + vec3((aSeed.x - 0.5) * uBox.x, (0.5 - fall) * uBox.y, (aSeed.y - 0.5) * uBox.z);
  vec3 toCam = normalize(vec3(uCam.x - c.x, 0.0, uCam.z - c.z)); vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
  vec3 w = c + side * position.x + vec3(0.0, position.y * uLen, 0.0);
  vW = w; vV = position.y + 0.5; vA = smoothstep(0.0, 0.08, fall) * (1.0 - smoothstep(0.92, 1.0, fall));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const RAIN_F = `uniform vec3 uBase; uniform vec4 uLampP[4]; uniform vec3 uLampC[4]; uniform float uOpacity; varying float vA; varying vec3 vW; varying float vV;
void main() {
  vec3 col = uBase; float lit = 0.0;
  for (int i = 0; i < 4; i++) { vec3 d = vW - uLampP[i].xyz; float k = uLampP[i].w / (1.0 + dot(d, d) * 0.9); col += uLampC[i] * k; lit += k; }
  float a = uOpacity * vA * (0.35 + 0.65 * vV) * (0.45 + min(lit, 2.0));
  gl_FragColor = vec4(col * a, 1.0);
}`;
export type RainLamp = {p: V3; color: THREE.Color; i?: number};
export const RainStreaks: React.FC<{center: V3; box: V3; count?: number; frame: number; cam: THREE.Vector3; lamps?: RainLamp[]; speed?: number; len?: number; width?: number; opacity?: number; seed?: number; base?: string}> =
  ({center, box, count = 2600, frame, cam, lamps = [], speed = 7.5, len = 0.42, width = 0.006, opacity = 0.22, seed = 1, base = '#7d8a99'}) => {
  const {mesh, mat} = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry(); const pl = new THREE.PlaneGeometry(width, 1, 1, 1);
    g.index = pl.index; g.attributes.position = pl.attributes.position; g.attributes.uv = pl.attributes.uv;
    const s = new Float32Array(count * 3); for (let i = 0; i < count; i++) { s[i * 3] = hash(i * 3.1 + seed); s[i * 3 + 1] = hash(i * 7.7 + seed * 2.3); s[i * 3 + 2] = hash(i * 1.9 + seed * 5.1); }
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s, 3)); g.instanceCount = count;
    const mat = new THREE.ShaderMaterial({vertexShader: RAIN_V, fragmentShader: RAIN_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {uT: {value: 0}, uBox: {value: new THREE.Vector3()}, uCenter: {value: new THREE.Vector3()}, uSpeed: {value: speed}, uCam: {value: new THREE.Vector3()}, uLen: {value: len},
        uBase: {value: new THREE.Color(base)}, uLampP: {value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0))}, uLampC: {value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0))}, uOpacity: {value: opacity}}});
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 7;
    return {mesh, mat};
  }, [count, seed, width]);   // eslint-disable-line react-hooks/exhaustive-deps
  const U = mat.uniforms; U.uT.value = frame / 30; U.uBox.value.set(...box); U.uCenter.value.set(...center); U.uCam.value.copy(cam); U.uSpeed.value = speed; U.uLen.value = len; U.uOpacity.value = opacity; U.uBase.value.set(base);
  for (let i = 0; i < 4; i++) { const L = lamps[i]; if (L) { U.uLampP.value[i].set(L.p[0], L.p[1], L.p[2], L.i ?? 1); U.uLampC.value[i].copy(L.color); } else U.uLampP.value[i].set(0, -99, 0, 0); }
  return <primitive object={mesh} />;
};

// ---------- rainy window pane: running drops + streaks over whatever is behind it (transparent, slightly refractive look) ----------
const GLASS_F = `uniform float uT; uniform vec3 uTint; uniform float uOpacity; varying vec2 vUv;
float h1(float n) { return fract(sin(n * 91.7) * 43758.5453); }
void main() {
  vec2 uv = vUv * vec2(9.0, 1.0); float col = floor(uv.x); float x = fract(uv.x) - 0.5;
  float sp = 0.25 + 0.6 * h1(col), ph = h1(col + 7.0);
  float y = fract(vUv.y + uT * sp * 0.25 + ph);
  float drop = smoothstep(0.08, 0.0, length(vec2(x * 1.6, (y - 0.5) * 9.0)));
  float trail = smoothstep(0.05, 0.0, abs(x)) * smoothstep(0.5, 0.95, y) * 0.35;
  vec2 st = vUv * vec2(40.0, 26.0); vec2 c = floor(st); vec2 fpos = fract(st) - 0.5;
  float sd = h1(c.x * 13.0 + c.y * 7.0); float dots = sd > 0.82 ? smoothstep(0.22, 0.05, length(fpos)) * 0.6 : 0.0;
  float a = uOpacity + (drop + trail + dots) * 0.5;
  gl_FragColor = vec4(uTint * (0.35 + drop * 1.6 + dots), a);
}`;
export const RainGlass: React.FC<{position: V3; size: [number, number]; rotationY?: number; frame: number; tint?: string; opacity?: number}> = ({position, size, rotationY = 0, frame, tint = '#9fb3c8', opacity = 0.12}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GLASS_F,
    transparent: true, depthWrite: false, uniforms: {uT: {value: 0}, uTint: {value: new THREE.Color(tint)}, uOpacity: {value: opacity}}}), []);   // eslint-disable-line react-hooks/exhaustive-deps
  mat.uniforms.uT.value = frame / 30;
  return <mesh position={position} rotation={[0, rotationY, 0]} material={mat} renderOrder={4}><planeGeometry args={size} /></mesh>;
};

// ---------- palette repaint of a textured material (autumn foliage): keeps the texel's brightness + alpha, swaps its hue ----------
export function recolorMaterial(m: THREE.Material, palette: string[], seed = 1) {
  const cols = [0, 1, 2, 3].map((i) => new THREE.Color(palette[Math.min(i, palette.length - 1)]));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPal = {value: cols}; sh.uniforms.uPalSeed = {value: seed};
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRcW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRcW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRcW; uniform vec3 uPal[4]; uniform float uPalSeed;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 cell = floor(vRcW * 1.25); float h = fract(sin(dot(cell, vec3(12.9898, 78.233, 45.164)) + uPalSeed * 7.31) * 43758.5453);
          float h2 = fract(h * 13.7 + 0.31);
          vec3 a = h < 0.33 ? uPal[0] : h < 0.66 ? uPal[1] : h < 0.88 ? uPal[2] : uPal[3];
          a = mix(a, h2 < 0.5 ? uPal[1] : uPal[2], 0.25);
          float l = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          diffuseColor.rgb = a * clamp(0.25 + 2.2 * l, 0.0, 1.6); }`);
  };
  m.customProgramCacheKey = () => `recolor${palette.length}`;
  m.needsUpdate = true;
}

// ---------- night sky dome: deep navy gradient, lighter toward the horizon, a moon disc + glow, a few stars (no clocks) ----------
const NSKY_V = 'varying vec3 vD; void main() { vD = normalize((modelMatrix * vec4(position, 0.0)).xyz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const NSKY_F = `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uMoon; uniform float uMoonI; uniform float uStars; varying vec3 vD;
float sh(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
void main() { vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(uHor, uTop, pow(h, 0.55));
  float m = max(dot(d, normalize(uMoon)), 0.0);
  c += vec3(0.55, 0.65, 0.85) * uMoonI * (pow(m, 24.0) * 0.18 + pow(m, 300.0) * 0.35) + vec3(0.95, 0.97, 1.0) * smoothstep(0.99955, 0.9997, m) * 2.4 * uMoonI;
  vec3 q = floor(d * 700.0); float s = sh(q); c += vec3(0.8, 0.85, 1.0) * step(0.9992, s) * uStars * smoothstep(0.05, 0.4, h) * (0.4 + 0.6 * sh(q + 3.1));
  gl_FragColor = vec4(c, 1.0); }`;
/** stars: 0 on rainy / overcast nights; moonI 0 hides the disc + glow (the moon is then only the story's fill light) */
export const NightSky: React.FC<{center: V3; top?: string; horizon?: string; moon?: V3; moonI?: number; stars?: number; radius?: number}> = ({center, top = '#0b1530', horizon = '#2a3c63', moon = [-0.4, 0.55, -0.7], moonI = 1, stars = 0.6, radius = 190}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({vertexShader: NSKY_V, fragmentShader: NSKY_F, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {uTop: {value: new THREE.Color()}, uHor: {value: new THREE.Color()}, uMoon: {value: new THREE.Vector3()}, uMoonI: {value: 1}, uStars: {value: 0.6}}}), []);
  m.uniforms.uTop.value.set(top); m.uniforms.uHor.value.set(horizon); m.uniforms.uMoon.value.set(...moon); m.uniforms.uMoonI.value = moonI; m.uniforms.uStars.value = stars;
  return <mesh position={center} material={m} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[radius, 48, 24]} /></mesh>;
};

// ---------- glTF model: loads once (drei cache), clones per instance, fits to a target size, casts / receives shadows ----------
export type ModelProps = {url: string; position?: V3; rotationY?: number; scale?: number;
  /** extra per-axis stretch on top of scale / fit (e.g. a table made taller): [x, y, z] */
  scale3?: V3;
  /** scale so the model's largest horizontal extent (or `axis`) equals this many metres */
  fit?: number; axis?: 'x' | 'y' | 'z';
  /** place the model's lowest point on y = position[1] */
  ground?: boolean; shadows?: boolean;
  /** per-material tweaks by material name (regex): colour, roughness, emissive (glass bulbs, headlights) */
  tune?: {match: RegExp; color?: string; roughness?: number; metalness?: number; emissive?: string; emissiveIntensity?: number; envIntensity?: number; /** drop the texture (flat colour) */ noMap?: boolean;
    /** repaint the texture with a palette (e.g. autumn leaves): texel brightness kept, hue from 2-4 colours picked per ~0.8 m world cell (seeded) */
    recolor?: string[]; recolorSeed?: number}[];
  envIntensity?: number;
  /** OPTIONAL cartoon look: swap every material for a cel-shaded MeshToonMaterial (same colour/map, saturation boosted by sat, shadow step shade). Default off. */
  toon?: {shade?: number; sat?: number};
  /** hide meshes whose name matches (e.g. a second variant packed in the same file) */
  hide?: RegExp;
  /** OPTIONAL ink outline (inverted hull): `w` metres wide in world space, so a pile of models reads as separate objects next to the inked
   *  cast. Default off. */
  ink?: {w: number; color?: string};
};
const HULL = new Map<string, THREE.MeshBasicMaterial>();
/** back-face shell pushed out along the normals by `w` (object units): the classic toon outline. Cached per width + colour. */
export const hullMat = (w: number, color = '#1B2340'): THREE.MeshBasicMaterial => {
  const k = `${w.toFixed(4)}:${color}`; let m = HULL.get(k);
  if (!m) {
    m = new THREE.MeshBasicMaterial({color, side: THREE.BackSide, toneMapped: false});
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n  transformed += normalize(normal) * ${w.toFixed(5)};`); };
    m.customProgramCacheKey = () => 'hull' + k; m.userData.cine = true; HULL.set(k, m);
  }
  return m;
};
/** video-wide model style (set once in a story's cast.ts / look.ts, like SMEAR.amount): toon = cel-shade EVERY <Model> (kit props too)
 *  unless a Model passes its own toon. Default {} = the old photographic look, so Shorts #1-#13 are unchanged. */
export const MODEL_STYLE: {toon?: {shade?: number; sat?: number}} = {};
export const Model: React.FC<ModelProps> = ({url, position = [0, 0, 0], rotationY = 0, scale, scale3, fit, axis, ground = true, shadows = true, tune = [], envIntensity, hide, toon: toonProp, ink}) => {
  const toon = toonProp ?? MODEL_STYLE.toon;
  const gltf = useAsset(url);
  const {obj, s, oy} = useMemo(() => {
    const obj: THREE.Object3D = gltf.scene.clone(true);
    if (hide) { const gone: THREE.Object3D[] = []; obj.traverse((o: any) => { if (o.isMesh && hide.test(o.name ?? '')) gone.push(o); }); gone.forEach((o) => o.removeFromParent()); }
    obj.traverse((o: any) => {
      if (!o.isMesh) return;
      o.castShadow = shadows; o.receiveShadow = shadows;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      o.material = mats.map((m0: any) => {
        const t = tune.find((q) => q.match.test(m0.name ?? '') || q.match.test(o.name ?? ''));
        if (!t && envIntensity === undefined) return m0;
        const m = m0.clone();
        if (envIntensity !== undefined && 'envMapIntensity' in m) m.envMapIntensity = envIntensity;
        if (t) {
          if (t.color && m.color) m.color.set(t.color);
          if (t.noMap) m.map = null;
          if (t.roughness !== undefined) m.roughness = t.roughness;
          if (t.metalness !== undefined) m.metalness = t.metalness;
          if (t.emissive) { m.emissive = new THREE.Color(t.emissive); m.emissiveIntensity = t.emissiveIntensity ?? 1; m.toneMapped = true; }
          if (t.envIntensity !== undefined) m.envMapIntensity = t.envIntensity;
          if (t.recolor) recolorMaterial(m, t.recolor, t.recolorSeed ?? 1);
        }
        return m;
      });
      if (toon) {
        const toonOf = (m: any) => { const c = m.color ? m.color.clone() : new THREE.Color('#999'); const hsl = {h: 0, s: 0, l: 0}; c.getHSL(hsl);
          c.setHSL(hsl.h, Math.min(1, hsl.s * (toon.sat ?? 1.3)), Math.min(0.78, hsl.l * 1.05));
          return new THREE.MeshToonMaterial({color: c, map: m.map ?? null, gradientMap: toonRamp(toon.shade ?? 0.6, true), transparent: !!m.transparent, opacity: m.opacity ?? 1, alphaTest: m.alphaTest ?? 0, side: m.side}); };
        o.material = Array.isArray(o.material) ? o.material.map(toonOf) : toonOf(o.material);
      }
      if (Array.isArray(o.material) && o.material.length === 1) o.material = o.material[0];
    });
    const box = new THREE.Box3().setFromObject(obj), sz = box.getSize(new THREE.Vector3());
    const ext = axis ? sz[axis] : Math.max(sz.x, sz.z);
    const s = scale ?? (fit ? fit / Math.max(1e-6, ext) : 1);
    if (ink) {   // inverted hull on every mesh (width in world metres: divide by the model scale and the mesh's own world scale)
      obj.updateMatrixWorld(true); const meshes: any[] = []; obj.traverse((o: any) => { if (o.isMesh && o.geometry?.attributes?.normal) meshes.push(o); });
      for (const o of meshes) { const ws = new THREE.Vector3(); o.getWorldScale(ws); const h = new THREE.Mesh(o.geometry, hullMat(ink.w / Math.max(1e-4, s * (ws.x + ws.y + ws.z) / 3), ink.color));
        h.castShadow = false; h.receiveShadow = false; h.userData.hull = true; o.add(h); }
    }
    return {obj, s, oy: ground ? -box.min.y * s : 0};
  }, [gltf, scale, fit, axis, ground, shadows, envIntensity, toon?.shade, toon?.sat, ink?.w, ink?.color]);   // eslint-disable-line react-hooks/exhaustive-deps
  const k = scale3 ?? [1, 1, 1];
  return <group position={[position[0], position[1] + oy * k[1], position[2]]} rotation={[0, rotationY, 0]} scale={[s * k[0], s * k[1], s * k[2]]}><primitive object={obj} /></group>;
};
