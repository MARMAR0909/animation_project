// NOXBIT comic FX (Studio v3 Chunk 3). Re-exported from NoxbitFX.tsx. Pure functions of the frame (no clock, no random:
// own seeded hash), nothing touches document at import time.
//   SpeedLines         2D  anime radial burst from the frame edges (shock / reveal beats). DOM: render it from set.tsx
//                          `export const Overlay` (pass frame={f} there, the overlay gets the story's warped f).
//   RadialStarburst    3D  rotating golden rays behind a character / object: camera-facing disc, pushed `behind` metres away
//                          from the camera so the subject at the same position stays in front. 'glow' (additive) or 'comic' (solid wedges).
//   VolumetricSunbeam  3D  soft additive angled light shafts from a window / gap (`from` -> `to`) with floating dust motes.
// Levels (0..1) for driving set lights / sound cues: speedLinesLevel, starburstLevel, sunbeamLevel.
import React, {useMemo} from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';

type V3 = [number, number, number];
type Place = {position?: V3; rotation?: V3; scale?: number | V3};
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (u: number) => { u = cl(u); return u * u * (3 - 2 * u); };
const hash = (n: number) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** generic in/out level: eases in over `inDur` from `at`, out over `outDur` ending at `end` (end undefined = stays on) */
const inOut = (f: number, at: number, end: number | undefined, inDur: number, outDur: number) =>
  Math.min(smooth((f - at + 1) / inDur), end === undefined ? 1 : smooth((end - f) / outDur));

// ==================================================================================================================== SpeedLines
export type SpeedLinesTone = 'light' | 'dark' | 'amber';
const TONE: Record<SpeedLinesTone, string> = {light: '#ffffff', dark: '#0b1630', amber: '#ffbe55'};
export type SpeedLinesProps = {
  startFrame: number;
  endFrame?: number;            // default startFrame + 18 (0.6 s): a burst, not wallpaper
  center?: [number, number];    // focus in frame fractions (default slightly above centre: faces sit there)
  clear?: number;               // clear zone: ellipse radii as a fraction of the half frame (0.7 = lines live in the outer 30 %)
  count?: number;               // lines (default 84)
  thickness?: number;           // wedge width multiplier
  tone?: SpeedLinesTone; color?: string; opacity?: number;
  vignette?: number;            // navy edge darkening under the lines (gives white lines contrast on bright sets); 0 = off
  flicker?: number;             // frames per re-draw of the line set (2 = classic anime boil)
  flash?: boolean;              // 2-frame white pop on the first frames
  seed?: number;
  frame?: number;
};
/** 0..1 visibility at `frame` (3-frame shoot-in, 6-frame retract) */
export const speedLinesLevel = (frame: number, startFrame: number, endFrame = startFrame + 18) =>
  frame < startFrame || frame >= endFrame ? 0 : inOut(frame, startFrame, endFrame, 3, 6);

export const SpeedLines: React.FC<SpeedLinesProps> = ({startFrame, endFrame = startFrame + 18, center = [0.5, 0.44], clear = 0.7, count = 84, thickness = 1,
  tone = 'light', color, opacity = 0.9, vignette = 0.32, flicker = 2, flash = false, seed = 7, frame: fp}) => {
  const cur = useCurrentFrame(), {width: W, height: H} = useVideoConfig(), f = fp ?? cur;
  const lv = speedLinesLevel(f, startFrame, endFrame);
  if (lv <= 0.001) return null;
  const d = f - startFrame, epoch = Math.floor(d / Math.max(1, flicker));
  const kin = smooth((d + 1) / 3), kout = smooth((endFrame - f) / 6);        // shoot in from the edges, retract out to them
  const cx = center[0] * W, cy = center[1] * H, rx = clear * W / 2, ry = clear * H / 2, far = Math.hypot(W, H);
  let path = '';
  for (let i = 0; i < count; i++) {
    const r = (k: number) => hash(seed * 7919 + epoch * 104729 + i * 31 + k);
    const a = (i + 0.8 * r(1)) / count * Math.PI * 2;
    const tip = 1 + 0.38 * r(2) * r(2);                                       // most lines stop near the clear ellipse, a few shorter
    const reach = tip + (2.2 - tip) * (1 - Math.min(kin, kout));              // 2.2 = outside the frame
    const hw = (0.0035 + 0.011 * r(3)) * thickness;
    const ca = Math.cos(a), sa = Math.sin(a);
    const tx = cx + ca * rx * reach, ty = cy + sa * ry * reach;
    const b1 = a - hw, b2 = a + hw;
    path += `M${tx.toFixed(1)} ${ty.toFixed(1)}L${(cx + Math.cos(b1) * far).toFixed(1)} ${(cy + Math.sin(b1) * far).toFixed(1)}L${(cx + Math.cos(b2) * far).toFixed(1)} ${(cy + Math.sin(b2) * far).toFixed(1)}Z`;
  }
  const fill = color ?? TONE[tone];
  return (<AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
    {vignette > 0 && <AbsoluteFill style={{background: `radial-gradient(ellipse ${clear * 100 + 30}% ${clear * 100 + 30}% at ${center[0] * 100}% ${center[1] * 100}%, rgba(11,22,48,0) 55%, rgba(11,22,48,${(vignette * lv).toFixed(3)}) 100%)`}} />}
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
      <path d={path} fill={fill} fillOpacity={opacity * lv} />
    </svg>
    {flash && d < 2 && <AbsoluteFill style={{backgroundColor: '#ffffff', opacity: d === 0 ? 0.45 : 0.18}} />}
  </AbsoluteFill>);
};

// ==================================================================================================================== RadialStarburst
export type RadialStarburstProps = Place & {
  revealFrame?: number; hideFrame?: number;   // pop in (spring, small overshoot) / fade out over 10 frames; default always on
  radius?: number;              // metres, apparent size at `position`
  rays?: number;                // ray pairs alternate long / short
  spin?: number;                // turns per second (sign = direction)
  style?: 'glow' | 'comic';
  color?: string; core?: string; intensity?: number;
  behind?: number;              // metres pushed away from the camera (keeps a subject at `position` in front)
  depthTest?: boolean;          // false = never hidden by the floor / walls (draws over the set, still under later meshes)
  frame?: number;
};
export const starburstLevel = (frame: number, revealFrame = -1e9, hideFrame?: number) =>
  frame < revealFrame ? 0 : hideFrame === undefined ? 1 : 1 - smooth((frame - hideFrame) / 10);

const BURST_VERT = /* glsl */`
uniform float uRadius; uniform float uBehind;
varying vec2 vP;
void main() {
  vP = position.xy;                                   // plane 2 x 2 -> -1..1
  vec4 o = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float s = length(vec3(modelMatrix[0].x, modelMatrix[0].y, modelMatrix[0].z));
  vec3 dir = normalize(o.xyz);
  vec4 b = vec4(o.xyz + dir * uBehind, 1.0);
  float k = length(b.xyz) / max(length(o.xyz), 1e-3);   // keep the apparent size of the un-pushed disc
  b.xy += position.xy * uRadius * s * k;
  gl_Position = projectionMatrix * b;
}`;
const BURST_FRAG = /* glsl */`
uniform vec3 uCol; uniform vec3 uCore; uniform float uRot; uniform float uRays; uniform float uLevel; uniform float uInt; uniform float uComic;
varying vec2 vP;
void main() {
  float r = length(vP);
  if (r >= 1.0) discard;
  float a = atan(vP.y, vP.x) + uRot;
  float k = a / 6.2831853 * uRays;
  float id = floor(k), tri = 1.0 - abs(fract(k) * 2.0 - 1.0);              // 1 mid-ray, 0 between rays
  float aa = length(fwidth(vP)) / max(r * 6.2831853 / uRays, 1e-4) * 1.5;   // one pixel, in ray units (no atan seam)
  if (uComic > 0.5) {
    float m = smoothstep(0.5 - aa, 0.5 + aa, tri);
    vec3 col = mix(uCol * 0.72, uCol, m);
    col = mix(col, uCore, exp(-r * r / 0.05));
    float alpha = uLevel * (1.0 - smoothstep(0.78, 1.0, r));
    gl_FragColor = vec4(col, alpha);
  } else {
    float len = mod(id, 2.0) < 0.5 ? 1.0 : 0.66;
    float m = smoothstep(0.42 - aa, 0.62 + aa, tri);
    float radial = pow(1.0 - clamp(r / len, 0.0, 1.0), 1.25);
    float core = exp(-r * r / 0.03);
    vec3 col = mix(uCol, uCore, clamp(core + 0.35 * (1.0 - r), 0.0, 1.0));
    float alpha = uLevel * (m * radial * 0.85 + core * 0.9 + 0.12 * (1.0 - r));
    gl_FragColor = vec4(col * uInt, alpha);
  }
}`;
const planeGeo = new THREE.PlaneGeometry(2, 2);

export const RadialStarburst: React.FC<RadialStarburstProps> = ({revealFrame, hideFrame, radius = 1.6, rays = 14, spin = 0.06, style = 'glow', color = '#ffc23d', core = '#fff1c2',
  intensity = 1.4, behind = 0.6, depthTest = true, frame: fp, position, rotation, scale}) => {
  const cur = useCurrentFrame(), {fps} = useVideoConfig(), f = fp ?? cur;
  const comic = style === 'comic';
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: BURST_VERT, fragmentShader: BURST_FRAG, transparent: true, depthWrite: false, depthTest, fog: false,
    blending: comic ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: {uCol: {value: new THREE.Color()}, uCore: {value: new THREE.Color()}, uRot: {value: 0}, uRays: {value: rays}, uLevel: {value: 0}, uInt: {value: 1},
      uComic: {value: comic ? 1 : 0}, uRadius: {value: radius}, uBehind: {value: behind}},
  }), [comic, depthTest]);   // eslint-disable-line react-hooks/exhaustive-deps
  const start = revealFrame ?? -1e9;
  const lv = starburstLevel(f, start, hideFrame);
  if (lv <= 0.001) return null;
  const grow = revealFrame === undefined ? 1 : spring({frame: f - start, fps, durationInFrames: 16, config: {damping: 11, stiffness: 170, mass: 0.6}});
  const u = mat.uniforms;
  u.uCol.value.set(color); u.uCore.value.set(core); u.uRays.value = rays; u.uInt.value = intensity; u.uBehind.value = behind;
  u.uRadius.value = radius * Math.max(0, grow); u.uLevel.value = lv * cl(grow * 1.4);
  u.uRot.value = (f / fps) * spin * Math.PI * 2 + (1 - cl(grow)) * 0.6;   // a little twist while it pops
  return (<group position={position} rotation={rotation} scale={scale}>
    <mesh geometry={planeGeo} material={mat} frustumCulled={false} renderOrder={-1} />
  </group>);
};

// ==================================================================================================================== VolumetricSunbeam
export type VolumetricSunbeamProps = {
  from: V3;                     // source (window / roof gap centre)
  to: V3;                       // where the bundle's axis ends (floor point, a character...): length = |to - from|
  width?: number;               // across the source (m)
  spread?: number;              // end width / source width (1 = parallel)
  shafts?: number;
  color?: string; intensity?: number;
  motes?: number; moteSize?: number;   // dust: count, diameter (m)
  pool?: boolean;               // soft light pool around `to` (on a floor)
  seed?: number;
  revealFrame?: number; hideFrame?: number; fade?: number;   // default always on
  frame?: number;
};
export const sunbeamLevel = (frame: number, revealFrame?: number, hideFrame?: number, fade = 20) =>
  (revealFrame === undefined ? 1 : smooth((frame - revealFrame) / fade)) * (hideFrame === undefined ? 1 : 1 - smooth((frame - hideFrame) / fade));

const SHAFT_VERT = /* glsl */`
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main() {
  vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const SHAFT_FRAG = /* glsl */`
uniform vec3 uCol; uniform float uLevel; uniform float uT; uniform float uPh; uniform float uW;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main() {
  float along = 1.0 - vUv.y;                                      // 0 at the source
  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);    // soft silhouette: bright core, feathered sides
  float lenF = smoothstep(0.0, 0.1, along) * (1.0 - smoothstep(0.55, 1.0, along));
  float shimmer = 0.82 + 0.18 * sin(vUv.x * 18.85 + uT * 0.9 + uPh) * sin(along * 6.0 - uT * 0.45 + uPh);
  gl_FragColor = vec4(uCol, uLevel * uW * edge * lenF * shimmer);
}`;
const MOTE_VERT = /* glsl */`
attribute vec4 aSeed;
uniform float uT; uniform float uLen; uniform float uWid; uniform float uDep; uniform float uSpread; uniform float uSize; uniform float uPx; uniform float uLevel;
varying float vA;
void main() {
  float t = fract(aSeed.x + uT * 0.012 * (0.5 + aSeed.w));       // slow drift down the beam, wrapped (faded at both ends)
  float wd = mix(1.0, uSpread, t);
  vec3 p = vec3((aSeed.y - 0.5) * uWid * wd, -t * uLen, (aSeed.z - 0.5) * uDep * wd);
  p += vec3(sin(uT * 0.45 + aSeed.w * 40.0), sin(uT * 0.31 + aSeed.z * 50.0) * 0.7, cos(uT * 0.37 + aSeed.y * 30.0)) * 0.04;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPx / max(0.1, -mv.z) * (0.6 + 0.8 * aSeed.w);
  float lateral = abs(aSeed.y - 0.5) * 2.0;
  vA = uLevel * smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.75, 1.0, t)) * (0.55 + 0.45 * sin(uT * 2.2 + aSeed.y * 60.0)) * (1.0 - 0.5 * lateral);
}`;
const MOTE_FRAG = /* glsl */`
uniform vec3 uCol; varying float vA;
void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uCol * 1.6, vA * (1.0 - smoothstep(0.1, 0.5, d))); }`;
const POOL_FRAG = /* glsl */`
uniform vec3 uCol; uniform float uLevel; varying vec2 vUv;
void main() { vec2 q = vUv * 2.0 - 1.0; float r = length(q); gl_FragColor = vec4(uCol, uLevel * 0.35 * exp(-r * r * 3.0) * (1.0 - smoothstep(0.8, 1.0, r))); }`;
const POOL_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const add = (vs: string, fs: string, u: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({vertexShader: vs, fragmentShader: fs, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide});

export const VolumetricSunbeam: React.FC<VolumetricSunbeamProps> = ({from, to, width = 1.4, spread = 1.7, shafts = 5, color = '#ffdfa8', intensity = 0.5,
  motes = 70, moteSize = 0.02, pool = false, seed = 7, revealFrame, hideFrame, fade = 20, frame: fp}) => {
  const cur = useCurrentFrame(), {fps} = useVideoConfig(), f = fp ?? cur, t = f / fps;
  const axis = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const len = Math.max(0.1, axis.length());
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), axis.clone().normalize()), [axis.x, axis.y, axis.z]);   // eslint-disable-line react-hooks/exhaustive-deps
  const n = Math.max(1, Math.round(shafts));
  const beams = useMemo(() => Array.from({length: n}, (_, i) => {
    const r = (k: number) => hash(seed * 977 + i * 53 + k);
    const x = n === 1 ? 0 : ((i + 0.5) / n - 0.5) * width + (r(1) - 0.5) * width / n * 0.6;
    const r0 = width / n * (0.45 + 0.4 * r(2)), r1 = r0 * spread;
    const geo = new THREE.CylinderGeometry(r0, r1, len, 24, 1, true); geo.translate(0, -len / 2, 0);
    const mat = add(SHAFT_VERT, SHAFT_FRAG, {uCol: {value: new THREE.Color(color)}, uLevel: {value: 0}, uT: {value: 0}, uPh: {value: r(3) * 6.283}, uW: {value: 0.55 + 0.45 * r(4)}});
    return {geo, mat, x, z: (r(5) - 0.5) * width * 0.25, tilt: Math.atan2(x * (spread - 1), len)};
  }), [n, seed, width, spread, len, color]);
  const dust = useMemo(() => {
    const g = new THREE.BufferGeometry(), N = Math.max(0, Math.round(motes));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const s = new Float32Array(N * 4); for (let i = 0; i < s.length; i++) s[i] = hash(seed * 31337 + i * 17);
    g.setAttribute('aSeed', new THREE.BufferAttribute(s, 4));
    const mat = add(MOTE_VERT, MOTE_FRAG, {uCol: {value: new THREE.Color(color)}, uT: {value: 0}, uLen: {value: len}, uWid: {value: width}, uDep: {value: width * 0.35},
      uSpread: {value: spread}, uSize: {value: moteSize}, uPx: {value: 1000}, uLevel: {value: 0}});
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false;
    pts.onBeforeRender = (r, _s, cam) => { const h = r.getDrawingBufferSize(new THREE.Vector2()).y; mat.uniforms.uPx.value = h * (cam as THREE.PerspectiveCamera).projectionMatrix.elements[5] * 0.5; };
    return pts;
  }, [motes, seed, len, width, spread, moteSize, color]);
  const poolMat = useMemo(() => add(POOL_VERT, POOL_FRAG, {uCol: {value: new THREE.Color(color)}, uLevel: {value: 0}}), [color]);

  const lv = sunbeamLevel(f, revealFrame, hideFrame, fade) * (0.92 + 0.08 * Math.sin(t * 0.7));   // slow breathing
  if (lv <= 0.001) return null;
  for (const b of beams) { b.mat.uniforms.uLevel.value = lv * intensity; b.mat.uniforms.uT.value = t; }
  const dm = dust.material as THREE.ShaderMaterial; dm.uniforms.uT.value = t; dm.uniforms.uLevel.value = lv;
  poolMat.uniforms.uLevel.value = lv * intensity * 2;
  const pr = width * spread * 0.6;
  return (<>
    <group position={from} quaternion={quat}>
      {beams.map((b, i) => <mesh key={i} geometry={b.geo} material={b.mat} position={[b.x, 0, b.z]} rotation={[0, 0, b.tilt]} frustumCulled={false} renderOrder={2} />)}
      <primitive object={dust} />
    </group>
    {pool && <mesh position={[to[0], to[1] + 0.012, to[2]]} rotation={[-Math.PI / 2, 0, 0]} material={poolMat} renderOrder={1}><planeGeometry args={[pr * 2.4, pr * 2.4]} /></mesh>}
  </>);
};
