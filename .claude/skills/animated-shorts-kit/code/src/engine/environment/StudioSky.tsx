// ENGINE environment/StudioSky: STUDIO V4 horizon sky (opt-in; nothing renders it unless a set.tsx mounts <StudioSky/>).
//
//   <StudioSky frame={f} cam={cam} preset="day" />                                            // one palette
//   <StudioSky frame={f} cam={cam} shift={[{at: 0, preset: 'day'}, {at: LIGHT_SHIFT.frame, preset: 'tension'}]} ramp={12} />
//
// Three layers, all pure functions of the frame (seeded geometry, uniforms from frame / 30, no clocks / Math.random):
//   1. gradient dome: vertical hemisphere gradient (bottom -> horizon -> top stops) + a soft sun glow toward the key light. The dome
//      follows the camera (radius 200 < camera far 450), so the horizon always sits at eye level; no depth write, never fogged.
//   2. low-poly clouds: seeded clusters of flat-shaded icosahedron puffs on a ring (r 85-175 m, 26-80 m up), 3-band toon shading
//      from the key light + a crisp rim (silver lining, strongest when the sun is behind the cloud), hazed into the horizon colour.
//      Layers drift round the sky at different speeds (near = faster), a seamless slow horizontal parallax loop.
//   3. atmospheric dust motes: GPU points in a world box around the action, 3 depth layers (far pin-pricks, mid, near soft bokeh),
//      drifting with the wind, wrapping inside the box with edge fades, gentle twinkle. Additive, no depth write.
// Everything is on the NOINK layer (the ink pass never outlines the sky). Palettes: SKY_PRESETS; shift between them with `shift`.
// A set that also renders a painted sky (Town kit) should pass <Town paintedSky={false} /> so the old sky cylinder does not cover it.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {PREM} from '../look/premium';

type V3 = [number, number, number];
const NOINK = 3;
export type SkyPresetName = 'day' | 'golden' | 'noxbit' | 'tension' | 'noir';
/** colour stops (sRGB hex). sun = glow toward the key light; cloud / cloudShadow / cloudRim = the 3 toon cloud tones; mote = dust colour */
export type SkyPalette = {top: string; horizon: string; bottom: string; sun: string; sunGlow: number; cloud: string; cloudShadow: string; cloudRim: string; rimI: number; mote: string; moteI: number};
export const SKY_PRESETS: Record<SkyPresetName, SkyPalette> = {
  /** crisp daylight: saturated blue zenith, pale warm horizon */
  day: {top: '#2f6cc4', horizon: '#d8e6f2', bottom: '#93a9c6', sun: '#fff0c8', sunGlow: 0.55, cloud: '#ffffff', cloudShadow: '#a7b7d6', cloudRim: '#fff6dc', rimI: 0.55, mote: '#fff1cc', moteI: 0.55},
  /** golden hour: lavender zenith, peach-amber horizon, amber silver linings */
  golden: {top: '#4b5aa6', horizon: '#ffc489', bottom: '#b88676', sun: '#ffb060', sunGlow: 0.9, cloud: '#ffe0c0', cloudShadow: '#9a7ca8', cloudRim: '#ffcf86', rimI: 0.8, mote: '#ffd49a', moteI: 0.8},
  /** Noxbit studio backdrop: deep navy zenith into a warm amber horizon (strong silhouette backdrop for rim-lit heroes) */
  noxbit: {top: '#14284a', horizon: '#ffd39a', bottom: '#2a3a5c', sun: '#ffdfa8', sunGlow: 0.7, cloud: '#f4e6d4', cloudShadow: '#5a6a96', cloudRim: '#ffe2b0', rimI: 0.75, mote: '#ffe2b0', moteI: 0.75},
  /** cold tension / twist: steel-blue night-ish sky, ice rims */
  tension: {top: '#0d1430', horizon: '#56709e', bottom: '#1c2446', sun: '#a9c0ff', sunGlow: 0.45, cloud: '#9aa9d2', cloudShadow: '#3a4677', cloudRim: '#c4d6ff', rimI: 0.7, mote: '#b9ccff', moteI: 0.45},
  /** noir: near-black zenith, bruised violet horizon */
  noir: {top: '#07091a', horizon: '#3a3560', bottom: '#0e1024', sun: '#8c9cff', sunGlow: 0.3, cloud: '#4a4f78', cloudShadow: '#1a1d38', cloudRim: '#9fb0ff', rimI: 0.6, mote: '#a0b0ff', moteI: 0.3},
};
const hexLerp = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const smooth = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const lerpSky = (a: SkyPalette, b: SkyPalette, t: number): SkyPalette => {
  if (t <= 0) return a; if (t >= 1) return b;
  const o: any = {};
  for (const k of Object.keys(a) as (keyof SkyPalette)[]) { const x = a[k], y = b[k]; o[k] = typeof x === 'number' ? x + ((y as number) - x) * t : hexLerp(x, y as string, t); }
  return o;
};
export type SkyStep = {at: number; preset: SkyPresetName | SkyPalette};
const pal = (p: SkyPresetName | SkyPalette) => (typeof p === 'string' ? SKY_PRESETS[p] : p);
/** the palette at story frame f for a list of steps (each eases in over `ramp` frames from the previous one) */
export const skyPaletteAt = (f: number, steps: SkyStep[], ramp = 12): SkyPalette => {
  let i = 0; for (let j = 0; j < steps.length; j++) if (f >= steps[j].at) i = j;
  if (i === 0 || f < steps[0].at) return pal(steps[0].preset);
  return lerpSky(pal(steps[i - 1].preset), pal(steps[i].preset), ramp > 0 ? smooth((f - steps[i].at) / ramp) : 1);
};

// ---------------- seeded rng ----------------
const mulberry32 = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------------- 1. gradient dome ----------------
const SKY_VERT = /* glsl */ `
varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SKY_FRAG = /* glsl */ `
uniform vec3 uTop, uHor, uBot, uSun, uSunDir; uniform float uSunGlow, uCurve;
varying vec3 vW;
void main() {
  vec3 d = normalize(vW - cameraPosition);
  float y = d.y;
  vec3 c = y >= 0.0 ? mix(uHor, uTop, pow(smoothstep(0.0, 1.0, y), uCurve)) : mix(uHor, uBot, smoothstep(0.0, 0.22, -y));
  // thin bright band right at the horizon (aerial perspective)
  c = mix(c, uHor * 1.06, (1.0 - smoothstep(0.0, 0.06, abs(y))) * 0.5);
  vec3 sd = normalize(uSunDir); float s = max(0.0, dot(d, sd));
  c += uSun * (pow(s, 6.0) * 0.32 + pow(s, 48.0) * 0.55) * uSunGlow * smoothstep(-0.15, 0.1, y);
  // ordered dither against 8-bit gradient banding (deterministic, screen space)
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

// ---------------- 2. clouds ----------------
const CLOUD_VERT = /* glsl */ `
uniform float uTime;
attribute vec2 aCloud;   // x: angular drift speed (rad / s), y: brightness variation
varying vec3 vW; varying float vShade;
void main() {
  float a = aCloud.x * uTime, c = cos(a), s = sin(a);
  vec3 p = vec3(c * position.x + s * position.z, position.y, -s * position.x + c * position.z);
  vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vShade = aCloud.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const CLOUD_FRAG = /* glsl */ `
uniform vec3 uBase, uShadow, uRim, uHaze, uSunDir; uniform float uRimI, uOpacity;
varying vec3 vW; varying float vShade;
void main() {
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));          // flat facets = low-poly look
  vec3 V = normalize(vW - cameraPosition);
  if (dot(N, V) > 0.0) N = -N;
  vec3 sd = normalize(uSunDir);
  float ndl = dot(N, sd);
  float band = ndl > 0.3 ? 1.0 : ndl > -0.15 ? 0.62 : 0.3;  // 3-band toon
  vec3 col = mix(uShadow, uBase, band) * vShade;
  float fres = 1.0 - clamp(dot(N, -V), 0.0, 1.0);
  float back = 0.3 + 0.7 * smoothstep(-0.4, 0.85, dot(V, sd));   // silver lining strongest against the sun
  // rim only on sun-facing, upward edges: the outer silver lining, not every puff-on-puff seam inside the cluster
  float lit = smoothstep(0.0, 0.45, ndl) * smoothstep(-0.2, 0.35, N.y);
  col += uRim * uRimI * smoothstep(0.6, 0.74, fres) * back * lit;
  float el = clamp(V.y, 0.0, 1.0);
  col = mix(uHaze, col, 0.35 + 0.65 * smoothstep(0.02, 0.32, el));   // aerial haze toward the horizon
  gl_FragColor = vec4(col, uOpacity);
}`;
export type CloudOpts = {count?: number; seed?: number; speed?: number; ring?: [number, number]; height?: [number, number]; size?: number};
/** one merged geometry for every cloud; positions are world space (ring round the origin), aCloud = (drift speed, shade) */
function buildClouds(o: Required<CloudOpts>): THREE.BufferGeometry {
  const rnd = mulberry32(o.seed), pos: number[] = [], att: number[] = [];
  const puff = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), pp = puff.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  // 3 parallax layers: far (high, slow, large), mid, near (low, faster)
  const layers = [{share: 0.4, r: 1, h: 1, sp: 0.55, sz: 1.25}, {share: 0.35, r: 0.55, h: 0.55, sp: 1, sz: 1}, {share: 0.25, r: 0.1, h: 0.15, sp: 1.6, sz: 0.8}];
  for (const L of layers) {
    const n = Math.max(1, Math.round(o.count * L.share));
    for (let i = 0; i < n; i++) {
      const ang = ((i + rnd() * 0.8) / n) * Math.PI * 2 + L.r * 1.7, R = o.ring[0] + (o.ring[1] - o.ring[0]) * (L.r * 0.75 + rnd() * 0.25);
      const H = o.height[0] + (o.height[1] - o.height[0]) * (L.h * 0.7 + rnd() * 0.3), S = o.size * L.sz * (R / 120) * (0.75 + rnd() * 0.5);
      const cx = Math.cos(ang) * R, cz = Math.sin(ang) * R, speed = o.speed * L.sp * (0.85 + rnd() * 0.3) / R, shade = 0.9 + rnd() * 0.12;
      const blobs = 4 + Math.floor(rnd() * 4), len = (blobs * 0.55) * S;
      for (let b = 0; b < blobs; b++) {
        const t = blobs === 1 ? 0 : b / (blobs - 1) - 0.5, mid = 1 - Math.abs(t) * 1.3;
        const r = S * (0.55 + 0.45 * mid) * (0.8 + rnd() * 0.4);
        const lx = t * len + (rnd() - 0.5) * S * 0.3, ly = r * 0.25 * mid + (rnd() - 0.2) * S * 0.12, lz = (rnd() - 0.5) * S * 0.6;
        e.set((rnd() - 0.5) * 0.6, rnd() * Math.PI, (rnd() - 0.5) * 0.4); q.setFromEuler(e);
        m.compose(new THREE.Vector3(lx, ly, lz), q, new THREE.Vector3(r * 1.25, r * 0.62, r));
        for (let k = 0; k < pp.count; k++) {
          v.fromBufferAttribute(pp, k); v.y = Math.max(v.y, -0.45);   // flat cloud bases
          v.applyMatrix4(m);
          // cluster long axis tangent to the ring, then out to the ring position
          const tx = -Math.sin(ang), tz = Math.cos(ang), rx = Math.cos(ang), rz = Math.sin(ang);
          pos.push(cx + tx * v.x + rx * v.z, H + v.y, cz + tz * v.x + rz * v.z); att.push(speed, shade);
        }
      }
    }
  }
  puff.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCloud', new THREE.Float32BufferAttribute(att, 2));
  g.computeBoundingSphere(); return g;
}

// ---------------- 3. dust motes ----------------
const MOTE_VERT = /* glsl */ `
uniform float uTime, uPx; uniform vec3 uCenter, uSize, uWind;
attribute vec4 aP;   // xyz: 0..1 in the box, w: layer 0 far / 1 mid / 2 near
varying float vA; varying float vL;
void main() {
  float L = aP.w, sp = 0.45 + 0.45 * L;
  vec3 p = aP.xyz + uWind * (uTime * sp) / uSize;
  p.y += sin(uTime * 0.6 + aP.x * 37.0) * 0.006;
  p = fract(p);
  vec3 w = uCenter + (p - 0.5) * uSize;
  w.x += sin(uTime * 0.8 + aP.y * 29.0) * 0.06; w.z += cos(uTime * 0.7 + aP.z * 23.0) * 0.06;
  vec4 mv = viewMatrix * vec4(w, 1.0);
  float edge = min(min(min(p.x, 1.0 - p.x), min(p.y, 1.0 - p.y)), min(p.z, 1.0 - p.z));
  float tw = 0.65 + 0.35 * sin(uTime * (1.3 + aP.z) + aP.x * 61.0);
  float size = L < 0.5 ? 0.018 : L < 1.5 ? 0.032 : 0.075;
  vA = smoothstep(0.0, 0.08, edge) * tw * (L < 0.5 ? 0.9 : L < 1.5 ? 0.75 : 0.32) * smoothstep(0.25, 1.2, -mv.z);
  vL = L;
  gl_PointSize = clamp(size * uPx / max(0.1, -mv.z), 1.0, 64.0);
  gl_Position = projectionMatrix * mv;
}`;
const MOTE_FRAG = /* glsl */ `
uniform vec3 uCol; uniform float uI;
varying float vA; varying float vL;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = vL > 1.5 ? (1.0 - smoothstep(0.2, 1.0, d)) : pow(max(0.0, 1.0 - d), 1.6);   // near layer = soft bokeh disc
  if (a <= 0.003) discard;
  gl_FragColor = vec4(uCol * uI * a * vA, 1.0);
}`;
export type MoteOpts = {count?: number; seed?: number; center?: V3; size?: V3; wind?: V3};

export type StudioSkyProps = {
  /** story frame (drives drift / twinkle / shift) */
  frame: number;
  /** camera position: the dome follows it so the horizon stays at eye level (omit = dome at the origin) */
  cam?: THREE.Vector3;
  /** one palette (preset name or explicit stops); ignored when `shift` is given */
  preset?: SkyPresetName | SkyPalette;
  /** mid-video sky change: [{at: 0, preset: 'day'}, {at: LIGHT_SHIFT.frame, preset: 'tension'}] (story frames, in order) */
  shift?: SkyStep[];
  /** frames each shift eases over (default 12) */
  ramp?: number;
  /** override single stops on top of the palette */
  top?: string; horizon?: string; bottom?: string;
  /** gradient shape above the horizon (< 1 = the top colour reaches lower) */
  curve?: number;
  clouds?: false | CloudOpts;
  motes?: false | MoteOpts;
};

export const StudioSky: React.FC<StudioSkyProps> = ({frame, cam, preset = 'day', shift, ramp = 12, top, horizon, bottom, curve = 0.75, clouds = {}, motes = {}}) => {
  const {size, camera} = useThree();
  const P0 = shift && shift.length ? skyPaletteAt(frame, shift, ramp) : pal(preset);
  const P = {...P0, ...(top ? {top} : {}), ...(horizon ? {horizon} : {}), ...(bottom ? {bottom} : {})};
  const sunDir = PREM.premSunDir.value as THREE.Vector3;   // shared uniform: the key light's direction, set by the engine Lights every frame
  const sky = useMemo(() => {
    const mat = new THREE.ShaderMaterial({vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: true,
      uniforms: {uTop: {value: new THREE.Color()}, uHor: {value: new THREE.Color()}, uBot: {value: new THREE.Color()}, uSun: {value: new THREE.Color()}, uSunDir: {value: sunDir}, uSunGlow: {value: 0.5}, uCurve: {value: 0.75}}});
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 24), mat); mesh.renderOrder = -1000; mesh.frustumCulled = false; mesh.layers.set(NOINK);
    return {mesh, mat};
  }, [sunDir]);
  const cl = clouds === false ? null : clouds;
  const cloudKey = cl ? JSON.stringify(cl) : '';
  const cloudObj = useMemo(() => {
    if (!cl) return null;
    const o: Required<CloudOpts> = {count: 16, seed: 7, speed: 1.2, ring: [85, 175], height: [26, 80], size: 9, ...cl};
    const mat = new THREE.ShaderMaterial({vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, fog: false, transparent: false,
      uniforms: {uTime: {value: 0}, uBase: {value: new THREE.Color()}, uShadow: {value: new THREE.Color()}, uRim: {value: new THREE.Color()}, uHaze: {value: new THREE.Color()}, uSunDir: {value: sunDir}, uRimI: {value: 0.6}, uOpacity: {value: 1}}});
    const mesh = new THREE.Mesh(buildClouds(o), mat); mesh.renderOrder = -999; mesh.frustumCulled = false; mesh.layers.set(NOINK);
    return {mesh, mat};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudKey, sunDir]);
  const mo = motes === false ? null : motes;
  const moteKey = mo ? JSON.stringify({...mo, center: undefined, size: undefined, wind: undefined, count: mo.count, seed: mo.seed}) : '';
  const moteObj = useMemo(() => {
    if (!mo) return null;
    const n = mo.count ?? 420, rnd = mulberry32(mo.seed ?? 11), a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const r = rnd(); a.set([rnd(), rnd(), rnd(), r < 0.5 ? 0 : r < 0.85 ? 1 : 2], i * 4); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(a, 4));
    const mat = new THREE.ShaderMaterial({vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: {uTime: {value: 0}, uPx: {value: 500}, uCenter: {value: new THREE.Vector3()}, uSize: {value: new THREE.Vector3()}, uWind: {value: new THREE.Vector3()}, uCol: {value: new THREE.Color()}, uI: {value: 0.6}}});
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.layers.set(NOINK); pts.renderOrder = 5;
    return {pts, mat};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moteKey]);

  // ---- per-frame uniforms (pure function of the frame)
  const t = frame / 30, u = sky.mat.uniforms;
  (u.uTop.value as THREE.Color).set(P.top); (u.uHor.value as THREE.Color).set(P.horizon); (u.uBot.value as THREE.Color).set(P.bottom); (u.uSun.value as THREE.Color).set(P.sun);
  u.uSunGlow.value = P.sunGlow; u.uCurve.value = curve;
  if (cam) sky.mesh.position.copy(cam);
  if (cloudObj) { const c = cloudObj.mat.uniforms; c.uTime.value = t; (c.uBase.value as THREE.Color).set(P.cloud); (c.uShadow.value as THREE.Color).set(P.cloudShadow);
    (c.uRim.value as THREE.Color).set(P.cloudRim); (c.uHaze.value as THREE.Color).set(P.horizon); c.uRimI.value = P.rimI; }
  if (moteObj && mo) { const c = moteObj.mat.uniforms, pc = camera as THREE.PerspectiveCamera;
    c.uTime.value = t; c.uPx.value = size.height / (2 * Math.tan(((pc.fov ?? 38) * Math.PI) / 360));
    (c.uCenter.value as THREE.Vector3).set(...(mo.center ?? [0, 1.6, 3] as V3)); (c.uSize.value as THREE.Vector3).set(...(mo.size ?? [16, 4, 16] as V3));
    (c.uWind.value as THREE.Vector3).set(...(mo.wind ?? [0.22, 0.05, 0.08] as V3)); (c.uCol.value as THREE.Color).set(P.mote); c.uI.value = P.moteI; }
  return (<>
    <primitive object={sky.mesh} />
    {cloudObj && <primitive object={cloudObj.mesh} />}
    {moteObj && <primitive object={moteObj.pts} />}
  </>);
};
