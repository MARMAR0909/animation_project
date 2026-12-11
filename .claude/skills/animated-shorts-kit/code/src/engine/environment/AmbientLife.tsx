// ENGINE environment/AmbientLife: STUDIO V4 Chunk 3 = living multi-layered backgrounds, ambient loops and contact AO.
// Everything is opt-in (nothing renders unless a set.tsx mounts it / a look.ts exports CONTACT_AO), so Shorts 01-09 are unchanged.
// All motion is a pure function of the story frame (seeded geometry, sin() of frame / 30; no clocks, no Math.random, no useFrame).
//
// 1. 3-layer depth staging
//    <ForegroundFrame frame preset="foliage|pillar|doorway|bokeh" />   camera-locked, pre-blurred out-of-focus silhouettes at the frame
//                                                                      EDGES only (the midground hero plane stays clear); off on frame 0
//    (midground = the set + cast, untouched)
//    <BackdropLayers kind="city|outdoor" center rows />                 receding rings of architecture (plinth, setback, cornice + pilaster
//                                                                      trims, lit windows that switch on / off) or hills + tree lines,
//                                                                      hazed toward the horizon colour row by row (aerial perspective)
//    <DistantLife kind="city|outdoor" lanes birds />                    tiny walkers / cars on far lanes + a circling bird flock
//    <DepthStaging frame set="city|outdoor|interior" />                 all of the above with defaults in one line
// 2. ambient loops
//    <AmbientMotes frame center size beam? />                           dust motes / sun specks, smooth multi-sine drift, glint in a beam
//    <Sway frame amp period>{...}</Sway>                                micro-sway wrapper (any prop); presets <HangingLamp/>, <FoliageClump/>,
//                                                                      <WindowShade/>
// 3. grounding
//    look.ts `export const CONTACT_AO = contactAO()`                    soft 2-layer AO blob under every character's feet (both rigs, both
//                                                                      models) that shrinks + fades with hop / jump lift and spreads with
//                                                                      landing / anticipation squash; lying bodies get a long blob
//    <ContactAO position size strength />                               the same soft AO under heavy props (tables, crates, cars)
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';

type V3 = [number, number, number];
const NOINK = 3;
const TAU = Math.PI * 2;
const HAS_DOM = typeof document !== 'undefined';
const mulberry32 = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
const col = (h: string) => new THREE.Color(h);
/** every mesh / points of an object onto the NOINK layer (the ink pass never outlines far haze, motes or blurred foreground) */
const noInk = (o: THREE.Object3D) => { o.traverse((c) => c.layers.set(NOINK)); return o; };

// =====================================================================================================================
// 3. CONTACT AO (characters + props)
// =====================================================================================================================
export type ContactAOOpts = {
  /** overall darkness 0..1.5 (default 1) */
  strength?: number;
  /** blob colour (default deep navy, reads as shadow under the warm key) */
  color?: string;
  /** lift (m) at which the blob has shrunk / faded fully (default 0.35) */
  liftRange?: number;
  /** keep the legacy flat contact plane from render/Video.tsx FX as well (default false: the AO replaces it for people) */
  keepLegacy?: boolean;
};
/** look.ts story hook: `export const CONTACT_AO = contactAO()` (render/Video.tsx passes it to setContactAO) */
export const contactAO = (o: ContactAOOpts = {}): Required<ContactAOOpts> => ({strength: 1, color: '#05060f', liftRange: 0.35, keepLegacy: false, ...o});
let CAO: Required<ContactAOOpts> | null = null;
/** engine: switch the character contact AO on (opts) or off (null). Default off = the old flat blob (Shorts 01-09 unchanged). */
export function setContactAO(o: Required<ContactAOOpts> | ContactAOOpts | null | undefined) { CAO = o ? contactAO(o) : null; }
export const contactAOActive = () => CAO;

/** soft radial alpha texture (cached); core = tight dark falloff, pen = wide soft penumbra */
const aoTex = (() => {
  const m = new Map<string, THREE.Texture | null>();
  return (k: 'core' | 'pen'): THREE.Texture | null => {
    if (m.has(k)) return m.get(k)!;
    if (!HAS_DOM) { m.set(k, null); return null; }
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    if (k === 'core') { r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.82)'); r.addColorStop(0.7, 'rgba(255,255,255,0.25)'); r.addColorStop(1, 'rgba(255,255,255,0)'); }
    else { r.addColorStop(0, 'rgba(255,255,255,0.75)'); r.addColorStop(0.5, 'rgba(255,255,255,0.32)'); r.addColorStop(0.8, 'rgba(255,255,255,0.08)'); r.addColorStop(1, 'rgba(255,255,255,0)'); }
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); m.set(k, t); return t;
  };
})();
const aoGeo = new THREE.PlaneGeometry(1, 1);
const aoCircle = new THREE.CircleGeometry(0.5, 28);
const aoMats = new Map<string, THREE.MeshBasicMaterial>();
/** one shared material per (layer, colour); opacity is set per mesh through a cloned material keyed by a rounded opacity */
function aoMat(k: 'core' | 'pen', color: string, opacity: number) {
  const o = Math.round(cl(opacity, 0, 1) * 100) / 100, key = `${k}|${color}|${o}`;
  let m = aoMats.get(key);
  if (!m) {
    const map = aoTex(k);
    m = new THREE.MeshBasicMaterial({color, map: map ?? undefined, transparent: true, opacity: map ? o : o * 0.6, depthWrite: false, fog: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
    aoMats.set(key, m);
  }
  return m;
}
/** pure: blob size / darkness for a body. lift = feet height above the ground (m, hop / jump), sq = pose squash (< 1 = squashed),
 *  sx = pose width factor, lying = |sin(root roll)| (0 upright .. 1 flat). Returned radii are half-extents in metres. */
export function contactBlobShape(S: number, lift: number, sq: number, sx: number, lying: number, liftRange = 0.35) {
  const air = sm(Math.max(0, lift) / liftRange);                        // 0 on the ground .. 1 fully airborne
  const squash = cl((1 - sq) / 0.14, -1, 1);                             // + landing / anticipation squash, - stretch
  const spread = (1 + 0.32 * Math.max(0, squash) - 0.1 * Math.max(0, -squash)) * Math.max(0.85, sx);
  const shrink = 1 - 0.45 * air;
  const coreX = 0.2 * S * spread * shrink * (1 + 1.9 * lying), coreZ = 0.11 * S * spread * shrink * (1 + 0.5 * lying);
  const penX = 0.36 * S * spread * (1 - 0.2 * air) * (1 + 1.3 * lying), penZ = 0.2 * S * spread * (1 - 0.2 * air) * (1 + 0.4 * lying);
  const coreO = cl((0.62 + 0.25 * Math.max(0, squash)) * (1 - 0.8 * air), 0, 0.9), penO = 0.34 * (1 - 0.55 * air);
  return {coreX, coreZ, penX, penZ, coreO, penO, air};
}
/** character contact AO: drop-in for the rig's flat blob (child of the rig's yaw group at the feet, local x = across the screen) */
export const PersonContactAO: React.FC<{S: number; lift: number; sq: number; sx: number; lying: number}> = ({S, lift, sq, sx, lying}) => {
  const o = CAO ?? contactAO(), b = contactBlobShape(S, lift, sq, sx, lying, o.liftRange), k = o.strength, geo = aoTex('core') ? aoGeo : aoCircle;
  return (<group position={[0, 0.007, 0]} rotation={[-Math.PI / 2, 0, 0]}>
    <mesh geometry={geo} material={aoMat('pen', o.color, b.penO * k)} scale={[b.penX * 2, b.penZ * 2, 1]} renderOrder={1} />
    <mesh geometry={geo} material={aoMat('core', o.color, b.coreO * k)} position={[0, 0, 0.0008]} scale={[b.coreX * 2, b.coreZ * 2, 1]} renderOrder={2} />
  </group>);
};
/** soft contact AO under a heavy prop: footprint [w, d] (m) centred at `position` (y = the floor it stands on), yaw `rotationY`.
 *  `lift` (m) for a prop that hops / is lifted (shrinks + fades like the characters' blob). */
export const ContactAO: React.FC<{position: V3; size: [number, number]; rotationY?: number; strength?: number; lift?: number; color?: string}> = ({position, size, rotationY = 0, strength = 1, lift = 0, color = '#05060f'}) => {
  const air = sm(Math.max(0, lift) / 0.5), s = 1 - 0.4 * air, has = !!aoTex('core');
  return (<group position={[position[0], position[1] + 0.006, position[2]]} rotation={[0, rotationY, 0]}>
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={has ? aoGeo : aoCircle} material={aoMat('pen', color, 0.42 * strength * (1 - 0.6 * air))} scale={[size[0] * 1.55 * s, size[1] * 1.55 * s, 1]} renderOrder={1} />
      <mesh geometry={has ? aoGeo : aoCircle} material={aoMat('core', color, 0.55 * strength * (1 - 0.85 * air))} position={[0, 0, 0.0008]} scale={[size[0] * 1.08 * s, size[1] * 1.08 * s, 1]} renderOrder={2} />
    </group>
  </group>);
};

// =====================================================================================================================
// 1a. FOREGROUND: camera-locked out-of-focus framing silhouettes (edges only)
// =====================================================================================================================
export type FgPreset = 'foliage' | 'pillar' | 'doorway' | 'bokeh';
type FgEl = {tex: string; x: number; y: number; w: number; h: number; rot: number; add?: boolean; sway: number; ph: number};
/** element layouts in NDC (x, y = centre, -1..1; w, h = fraction of the view). Keep them at the edges: the safe box and the hero plane stay clear. */
const FG_LAYOUT: Record<FgPreset, FgEl[]> = {
  foliage: [
    {tex: 'leaves', x: -0.98, y: 0.84, w: 0.55, h: 0.42, rot: -0.35, sway: 1, ph: 0},
    {tex: 'leaves', x: 1.0, y: 0.92, w: 0.46, h: 0.36, rot: 2.6, sway: 0.8, ph: 1.7},
    {tex: 'leaves', x: -1.0, y: -0.9, w: 0.44, h: 0.34, rot: 0.4, sway: 0.6, ph: 3.1},
  ],
  pillar: [
    {tex: 'post', x: -0.97, y: 0, w: 0.17, h: 2.4, rot: 0, sway: 0.15, ph: 0},
    {tex: 'leaves', x: 1.0, y: 0.92, w: 0.42, h: 0.32, rot: 2.8, sway: 0.8, ph: 2.2},
  ],
  doorway: [
    {tex: 'post', x: -1.0, y: 0, w: 0.13, h: 2.4, rot: 0, sway: 0.1, ph: 0},
    {tex: 'post', x: 1.0, y: 0, w: 0.11, h: 2.4, rot: 0, sway: 0.1, ph: 1},
    {tex: 'beam', x: 0, y: 1.0, w: 2.4, h: 0.09, rot: 0, sway: 0.1, ph: 2},
  ],
  bokeh: [
    {tex: 'bokeh', x: -0.92, y: 0.78, w: 0.26, h: 0.26, rot: 0, add: true, sway: 0.6, ph: 0},
    {tex: 'bokeh', x: 0.94, y: -0.62, w: 0.2, h: 0.2, rot: 0, add: true, sway: 0.5, ph: 2.1},
    {tex: 'bokeh', x: -0.98, y: -0.4, w: 0.14, h: 0.14, rot: 0, add: true, sway: 0.7, ph: 4},
  ],
};
/** pre-blurred silhouette textures (canvas filter blur = the out-of-focus look, independent of the lens pass) */
const fgTex = (() => {
  const m = new Map<string, THREE.Texture | null>();
  return (k: string): THREE.Texture | null => {
    if (m.has(k)) return m.get(k)!;
    if (!HAS_DOM) { m.set(k, null); return null; }
    const W = 256, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d')!;
    const rnd = mulberry32(k.length * 977 + 13);
    g.filter = k === 'bokeh' ? 'blur(3px)' : 'blur(9px)';
    g.fillStyle = '#ffffff';
    if (k === 'leaves') {
      // a drooping branch: stem + ~22 almond leaves fanning out, all white (tinted by the material)
      g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(10, 40); g.quadraticCurveTo(120, 60, 230, 150); g.stroke();
      for (let i = 0; i < 44; i++) {
        const t = i / 43, x = 10 + 220 * t, y = 40 + 20 * t + 90 * t * t, a = (rnd() - 0.5) * 1.6 + (i % 2 ? 0.9 : -0.6), L = 44 + rnd() * 40;
        g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(L * 0.5, 0, L * 0.5, L * 0.24, 0, 0, TAU); g.fill(); g.restore();
      }
    } else if (k === 'post') { g.fillRect(W * 0.2, 0, W * 0.6, W); }
    else if (k === 'beam') { g.fillRect(0, W * 0.2, W, W * 0.6); }
    else if (k === 'bokeh') {
      const r = g.createRadialGradient(W / 2, W / 2, W * 0.3, W / 2, W / 2, W * 0.46); r.addColorStop(0, 'rgba(255,255,255,0.55)'); r.addColorStop(0.85, 'rgba(255,255,255,0.8)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.beginPath(); g.arc(W / 2, W / 2, W * 0.46, 0, TAU); g.fill();
    }
    // soft edge fade: a rotated plane must never show the texture's straight border (leaves are clipped near the canvas edge)
    if (k === 'leaves') {
      g.filter = 'none'; g.globalCompositeOperation = 'destination-in';
      const r = g.createRadialGradient(W * 0.5, W * 0.5, W * 0.28, W * 0.5, W * 0.5, W * 0.5);
      r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, W, W);
    } else if (k === 'post' || k === 'beam') {
      g.filter = 'none'; g.globalCompositeOperation = 'destination-in';
      const vert = k === 'post', r = vert ? g.createLinearGradient(0, 0, 0, W) : g.createLinearGradient(0, 0, W, 0);
      r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.12, 'rgba(0,0,0,1)'); r.addColorStop(0.88, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, W, W);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; m.set(k, t); return t;
  };
})();
export type ForegroundFrameProps = {
  frame: number;
  /** layout preset (or explicit elements) */
  preset?: FgPreset;
  elements?: FgEl[];
  /** silhouette colour (default deep navy) and opacity (0..1, default 0.82) */
  tint?: string; opacity?: number;
  /** distance of the silhouette plane in front of the lens (m, default 0.6) */
  distance?: number;
  /** visible story-frame window [from, to) (default always, except frame 0 = the clean thumbnail) */
  from?: number; to?: number;
  /** sway strength multiplier (default 1); 0 = still */
  sway?: number;
};
export const ForegroundFrame: React.FC<ForegroundFrameProps> = ({frame, preset = 'foliage', elements, tint = '#070d1c', opacity = 0.95, distance = 0.6, from = 0.5, to = 1e9, sway = 1}) => {
  const {camera, size} = useThree();
  const els = elements ?? FG_LAYOUT[preset];
  const mats = useMemo(() => els.map((e) => new THREE.MeshBasicMaterial({map: fgTex(e.tex) ?? undefined, color: e.add ? '#ffd9a0' : tint, transparent: true, opacity: e.add ? 0.35 : opacity,
    depthTest: false, depthWrite: false, fog: false, blending: e.add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: true})), [els, tint, opacity]);
  if (frame < from || frame >= to || !HAS_DOM) return null;
  const pc = camera as THREE.PerspectiveCamera, D = distance, hV = 2 * D * Math.tan(((pc.fov ?? 38) * Math.PI) / 360), wV = hV * (size.width / size.height);
  const t = frame / 30;
  return (<group position={camera.position.clone()} quaternion={camera.quaternion.clone()}>
    {els.map((e, i) => {
      const s = e.sway * sway, dx = 0.012 * s * Math.sin(TAU * t / 4.3 + e.ph) + 0.005 * s * Math.sin(TAU * t / 1.9 + e.ph * 2), dy = 0.008 * s * Math.sin(TAU * t / 3.7 + e.ph * 1.3);
      const rot = e.rot + 0.05 * s * Math.sin(TAU * t / 5.1 + e.ph);
      return <mesh key={i} geometry={aoGeo} material={mats[i]} position={[(e.x * wV) / 2 + dx * wV, (e.y * hV) / 2 + dy * hV, -D]} rotation={[0, 0, rot]} scale={[e.w * wV, e.h * hV, 1]}
        renderOrder={9000 + i} frustumCulled={false} layers={NOINK} />;
    })}
  </group>);
};

// =====================================================================================================================
// 1c. BACKGROUND: receding architectural / landscape rings with aerial haze
// =====================================================================================================================
export type BackdropRow = {r: number; h: [number, number]; haze: number; count?: number};
export type BackdropProps = {
  frame: number;
  kind?: 'city' | 'outdoor';
  /** ring centre on the ground (usually the hero / set centre) */
  center?: V3;
  /** rows near -> far (radius m, height range, haze 0..1). Default: 3 rows at 55 / 85 / 125 m */
  rows?: BackdropRow[];
  /** colours: silhouette base, lit face accent, haze (= the sky horizon), window glow */
  base?: string; accent?: string; haze?: string; window?: string;
  /** skip an arc (radians, world yaw) where the backdrop would block a set opening, e.g. [[a0, a1]] */
  gaps?: [number, number][];
  /** the farthest row ignores gaps and closes the vista at the end of a street (default true) */
  closeVista?: boolean;
  seed?: number;
};
const DEF_ROWS: Record<'city' | 'outdoor', BackdropRow[]> = {
  city: [{r: 55, h: [12, 28], haze: 0.16}, {r: 85, h: [18, 44], haze: 0.5}, {r: 125, h: [26, 70], haze: 0.8}],
  outdoor: [{r: 45, h: [6, 12], haze: 0.16}, {r: 80, h: [10, 22], haze: 0.5}, {r: 130, h: [18, 40], haze: 0.8}],
};
const BLD_VERT = /* glsl */ `
attribute vec3 color;
varying vec3 vC;
void main() { vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BLD_FRAG = /* glsl */ `
varying vec3 vC;
void main() { gl_FragColor = vec4(vC, 1.0); }`;
const WIN_VERT = /* glsl */ `
uniform float uTime;
attribute vec2 aWin;   // x: seed, y: haze
varying float vOn; varying float vHaze;
void main() {
  float slot = floor(uTime / (6.0 + 5.0 * fract(aWin.x * 7.3)) + aWin.x * 13.0);
  float h = fract(sin(slot * 12.9898 + aWin.x * 78.233) * 43758.5453);
  vOn = h > 0.42 ? (0.75 + 0.25 * fract(aWin.x * 3.1)) : 0.0; vHaze = aWin.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const WIN_FRAG = /* glsl */ `
uniform vec3 uWin, uHaze, uOff;
varying float vOn; varying float vHaze;
void main() { vec3 c = mix(uOff, uWin, vOn); gl_FragColor = vec4(mix(c, uHaze, vHaze * 0.7), 1.0); }`;
/** baked flat shading for one face: up = bright, toward the ring centre = accent, sides darker; then hazed */
function pushBox(P: number[], C: number[], cx: number, cy: number, cz: number, w: number, h: number, d: number, yaw: number, base: THREE.Color, acc: THREE.Color, haze: THREE.Color, hz: number) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const tr = (x: number, y: number, z: number): V3 => [cx + x * cs + z * sn, cy + y, cz - x * sn + z * cs];
  const faces: [V3[], number][] = [
    [[[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], 1.25],    // top
    [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], -1],      // front (+z local = toward the centre) = accent
    [[[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], 0.78],    // right
    [[[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], 0.66],// left
    [[[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], 0.55],// back
  ];
  const c = new THREE.Color();
  for (const [q, k] of faces) {
    if (k < 0) c.copy(acc); else c.copy(base).multiplyScalar(k);
    c.lerp(haze, hz);
    const v = q.map(([x, y, z]) => tr((x * w) / 2, (y * h) / 2, (z * d) / 2));
    for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...v[i]); C.push(c.r, c.g, c.b); }
  }
}
function buildBackdrop(kind: 'city' | 'outdoor', rows: BackdropRow[], base: string, accent: string, haze: string, gaps0: [number, number][], seed: number, closeVista: boolean) {
  const rnd = mulberry32(seed), P: number[] = [], C: number[] = [], WP: number[] = [], WA: number[] = [];
  const B = col(base), A = col(accent), H = col(haze);
  let gaps = gaps0;
  const inGap = (a: number) => gaps.some(([a0, a1]) => { const x = ((a - a0) % TAU + TAU) % TAU, s = ((a1 - a0) % TAU + TAU) % TAU; return x <= s; });
  rows.forEach((row, ri) => {
    gaps = closeVista && ri === rows.length - 1 ? [] : gaps0;
    const hz = row.haze, Bc = B.clone().lerp(H, hz * 0.15), Ac = A.clone();
    if (kind === 'city') {
      const n = row.count ?? Math.round((TAU * row.r) / (11 + ri * 4));
      for (let i = 0; i < n; i++) {
        const a = ((i + rnd() * 0.5) / n) * TAU; if (inGap(a)) continue;
        if (rnd() < 0.12) continue;   // a few gaps in the skyline
        const cx = Math.sin(a) * row.r, cz = Math.cos(a) * row.r, yaw = a + Math.PI;   // local +z faces the centre
        const w = 7 + rnd() * 9 + ri * 3, d = 6 + rnd() * 6, Hh = row.h[0] + (row.h[1] - row.h[0]) * rnd();
        const shade = 0.82 + rnd() * 0.3, b2 = Bc.clone().multiplyScalar(shade), a2 = Ac.clone().multiplyScalar(0.8 + rnd() * 0.3);
        pushBox(P, C, cx, 0.6, cz, w + 0.8, 1.2, d + 0.8, yaw, b2.clone().multiplyScalar(0.8), a2.clone().multiplyScalar(0.7), H, hz);   // plinth
        pushBox(P, C, cx, Hh / 2, cz, w, Hh, d, yaw, b2, a2, H, hz);                                                                      // shaft
        pushBox(P, C, cx, Hh + 0.35, cz, w + 1.0, 0.7, d + 1.0, yaw, b2.clone().multiplyScalar(1.15), a2.clone().multiplyScalar(1.15), H, hz);   // cornice trim
        const pil = 2 + Math.floor(rnd() * 2);   // pilaster strips on the front face
        for (let p = 0; p < pil; p++) { const px = -w / 2 + ((p + 0.5) * w) / pil, sx = px * Math.cos(yaw) + (d / 2 + 0.2) * Math.sin(yaw), sz = -px * Math.sin(yaw) + (d / 2 + 0.2) * Math.cos(yaw);
          pushBox(P, C, cx + sx, Hh / 2, cz + sz, 0.5, Hh, 0.4, yaw, b2.clone().multiplyScalar(1.1), a2.clone().multiplyScalar(1.12), H, hz); }
        if (rnd() < 0.55) {   // setback crown (bevelled upper storey)
          const h2 = 3 + rnd() * (6 + ri * 3), w2 = w * (0.5 + rnd() * 0.25), d2 = d * 0.6;
          pushBox(P, C, cx, Hh + 0.7 + h2 / 2, cz, w2, h2, d2, yaw, b2.clone().multiplyScalar(0.95), a2.clone().multiplyScalar(0.92), H, Math.min(1, hz + 0.05));
          pushBox(P, C, cx, Hh + 0.7 + h2 + 0.25, cz, w2 + 0.6, 0.5, d2 + 0.6, yaw, b2.clone().multiplyScalar(1.15), a2, H, Math.min(1, hz + 0.05));
          if (rnd() < 0.4) pushBox(P, C, cx, Hh + 0.7 + h2 + 2.5, cz, 0.25, 4.5, 0.25, yaw, b2, b2, H, hz);   // antenna
        }
        // windows on the front face (a grid of small quads, slightly proud of the wall)
        const cols = Math.max(2, Math.floor(w / 2.4)), floors = Math.max(2, Math.floor((Hh - 2) / 3.2)), ws = (seed * 0.001 + ri * 0.37 + i * 0.113) % 1;
        for (let fy = 0; fy < floors; fy++) for (let cxI = 0; cxI < cols; cxI++) {
          const lx = -w / 2 + ((cxI + 0.5) * w) / cols, ly = 2.2 + fy * 3.2, hw = Math.min(0.55, w / cols * 0.28), hh = 0.75, zf = d / 2 + 0.03;
          const q: V3[] = [[lx - hw, ly - hh, zf], [lx + hw, ly - hh, zf], [lx + hw, ly + hh, zf], [lx - hw, ly + hh, zf]].map(([x, y, z]) => [cx + x * Math.cos(yaw) + z * Math.sin(yaw), y, cz - x * Math.sin(yaw) + z * Math.cos(yaw)] as V3);
          const sd = (ws * 97.13 + fy * 0.618 + cxI * 0.3819) % 1;
          for (const k of [0, 1, 2, 0, 2, 3]) { WP.push(...q[k]); WA.push(sd, hz); }
        }
      }
    } else {
      // outdoor: a continuous low-poly ridge (hills) per row + a tree line on the nearest row
      const n = 96;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU; if (inGap((a0 + a1) / 2)) continue;
        const hAt = (a: number) => row.h[0] + (row.h[1] - row.h[0]) * (0.5 + 0.3 * Math.sin(a * (3 + ri) + seed + ri) + 0.2 * Math.sin(a * (7 + ri * 2) + ri * 2.1));
        const p0: V3 = [Math.sin(a0) * row.r, 0, Math.cos(a0) * row.r], p1: V3 = [Math.sin(a1) * row.r, 0, Math.cos(a1) * row.r];
        const t0: V3 = [p0[0] * 1.08, hAt(a0), p0[2] * 1.08], t1: V3 = [p1[0] * 1.08, hAt(a1), p1[2] * 1.08];
        const cA = Bc.clone().multiplyScalar(0.9 + 0.12 * Math.sin(a0 * 5 + ri)).lerp(H, hz), cT = Ac.clone().multiplyScalar(0.75).lerp(H, Math.min(1, hz + 0.08));
        for (const [v, c] of [[p0, cA], [p1, cA], [t1, cT], [p0, cA], [t1, cT], [t0, cT]] as [V3, THREE.Color][]) { P.push(...v); C.push(c.r, c.g, c.b); }
      }
      if (ri === 0) {
        const nt = Math.round((TAU * row.r) / 3.2);
        for (let i = 0; i < nt; i++) {
          const a = ((i + rnd() * 0.6) / nt) * TAU; if (inGap(a) || rnd() < 0.3) continue;
          const r = row.r * (0.9 + rnd() * 0.06), x = Math.sin(a) * r, z = Math.cos(a) * r, th = 4 + rnd() * 5, tw = 1.6 + rnd() * 1.4;
          const ct = B.clone().multiplyScalar(0.7 + rnd() * 0.2).lerp(H, hz * 0.8), cs = A.clone().multiplyScalar(0.6).lerp(H, hz * 0.8);
          // a 4-sided cone (low-poly conifer / gum crown)
          for (let s = 0; s < 4; s++) {
            const b0 = (s / 4) * TAU + a, b1 = ((s + 1) / 4) * TAU + a, c = s === 0 ? cs : ct;
            const v0: V3 = [x + Math.sin(b0) * tw, 1.2, z + Math.cos(b0) * tw], v1: V3 = [x + Math.sin(b1) * tw, 1.2, z + Math.cos(b1) * tw], tp: V3 = [x, 1.2 + th, z];
            P.push(...v0, ...v1, ...tp); for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b);
          }
          pushBox(P, C, x, 0.6, z, 0.35, 1.2, 0.35, a, B.clone().multiplyScalar(0.5), B.clone().multiplyScalar(0.6), H, hz * 0.8);
        }
      }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere();
  let wg: THREE.BufferGeometry | null = null;
  if (WP.length) { wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); wg.setAttribute('aWin', new THREE.Float32BufferAttribute(WA, 2)); wg.computeBoundingSphere(); }
  return {g, wg};
}
export const BackdropLayers: React.FC<BackdropProps> = ({frame, kind = 'city', center = [0, 0, 0], rows, base, accent, haze, window: win = '#ffc777', gaps = [], closeVista = true, seed = 21}) => {
  const R = rows ?? DEF_ROWS[kind];
  const b = base ?? (kind === 'city' ? '#3e4c6c' : '#3f5e4a'), a = accent ?? (kind === 'city' ? '#8790a8' : '#6f8c5c'), h = haze ?? (kind === 'city' ? '#c9d6e6' : '#d0dce4');
  const key = JSON.stringify([kind, R, b, a, h, gaps, seed, closeVista]);
  const obj = useMemo(() => {
    const {g, wg} = buildBackdrop(kind, R, b, a, h, gaps, seed, closeVista);
    const mat = new THREE.ShaderMaterial({vertexShader: BLD_VERT, fragmentShader: BLD_FRAG, fog: false, side: THREE.DoubleSide});
    const mesh = noInk(new THREE.Mesh(g, mat)); mesh.frustumCulled = false; mesh.renderOrder = -900;
    let wmesh: THREE.Mesh | null = null, wmat: THREE.ShaderMaterial | null = null;
    if (wg) {
      wmat = new THREE.ShaderMaterial({vertexShader: WIN_VERT, fragmentShader: WIN_FRAG, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
        uniforms: {uTime: {value: 0}, uWin: {value: col(win)}, uHaze: {value: col(h)}, uOff: {value: col(b).multiplyScalar(0.55)}}});
      wmesh = noInk(new THREE.Mesh(wg, wmat)) as THREE.Mesh; wmesh.frustumCulled = false; wmesh.renderOrder = -899;
    }
    return {mesh, wmesh, wmat};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, win]);
  if (obj.wmat) obj.wmat.uniforms.uTime.value = frame / 30;
  return (<group position={center}>
    <primitive object={obj.mesh} />
    {obj.wmesh && <primitive object={obj.wmesh} />}
  </group>);
};

// =====================================================================================================================
// 1d. DISTANT LIFE: far walkers, cars, a bird flock (pure functions of the frame, looping)
// =====================================================================================================================
export type LifeLane = {from: V3; to: V3; kind: 'walker' | 'car'; count?: number; speed?: number; seed?: number};
export type DistantLifeProps = {
  frame: number;
  kind?: 'city' | 'outdoor';
  lanes?: LifeLane[];
  /** bird flock circling overhead: centre (ground), radius, height; false = none (default: outdoor on, city on) */
  birds?: false | {center?: V3; radius?: number; height?: number; count?: number};
  /** silhouette colour (default slate) + haze toward the horizon */
  color?: string; haze?: string; hazeK?: number;
};
const lifeMats = new Map<string, THREE.MeshBasicMaterial>();
const lifeMat = (c: string) => { let m = lifeMats.get(c); if (!m) { m = new THREE.MeshBasicMaterial({color: c, fog: true, toneMapped: false}); lifeMats.set(c, m); } return m; };
const capG = new THREE.CapsuleGeometry(0.2, 0.75, 3, 8), headG = new THREE.SphereGeometry(0.17, 10, 8), boxG = new THREE.BoxGeometry(1, 1, 1), wingG = (() => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.5, 0, 0.12, -0.5, 0, -0.12], 3)); g.computeVertexNormals(); return g; })();
const lampMat = new THREE.MeshBasicMaterial({color: '#ffe6a8', toneMapped: false}), tailMat = new THREE.MeshBasicMaterial({color: '#ff4a3a', toneMapped: false});
export const DistantLife: React.FC<DistantLifeProps> = ({frame, kind = 'city', lanes = [], birds = {}, color, haze = '#c9d6e6', hazeK = 0.12}) => {
  const t = frame / 30, c0 = color ?? (kind === 'city' ? '#141a2a' : '#22241c');
  const silC = '#' + col(c0).lerp(col(haze), hazeK).getHexString(), M = lifeMat(silC);
  const carCols = ['#a33a32', '#2e5a8c', '#d9b24a', '#3c6e4c', '#e0e0e0'].map((x) => '#' + col(x).lerp(col(haze), hazeK).getHexString());
  const out: React.ReactNode[] = [];
  lanes.forEach((ln, li) => {
    const n = ln.count ?? (ln.kind === 'walker' ? 6 : 3), sp = ln.speed ?? (ln.kind === 'walker' ? 1.3 : 9), rnd = mulberry32((ln.seed ?? li * 31) + 5);
    const dx = ln.to[0] - ln.from[0], dz = ln.to[2] - ln.from[2], L = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz);
    for (let i = 0; i < n; i++) {
      const off = rnd(), v = sp * (0.8 + rnd() * 0.4), side = (rnd() - 0.5) * (ln.kind === 'walker' ? 1.6 : 0.6);
      const u = (((off * L + v * t) % L) + L) % L / L, fade = sm(u / 0.06) * sm((1 - u) / 0.06);
      if (fade < 0.02) continue;
      const x = ln.from[0] + dx * u + Math.cos(yaw) * side, z = ln.from[2] + dz * u - Math.sin(yaw) * side, y = ln.from[1];
      if (ln.kind === 'walker') {
        const ph = TAU * (t * v * 0.9 + off * 3), bob = 0.05 * Math.abs(Math.sin(ph)), sc = (0.92 + rnd() * 0.2) * fade;
        out.push(<group key={`w${li}-${i}`} position={[x, y + bob, z]} rotation={[0, yaw, 0.06 * Math.sin(ph)]} scale={[sc, sc, sc]}>
          <mesh geometry={capG} material={M} position={[0, 0.58, 0]} />
          <mesh geometry={headG} material={M} position={[0, 1.2, 0]} />
        </group>);
      } else {
        const cc = lifeMat(carCols[Math.floor(rnd() * carCols.length)]), sc = fade;
        out.push(<group key={`c${li}-${i}`} position={[x, y, z]} rotation={[0, yaw, 0]} scale={[sc, sc, sc]}>
          <mesh geometry={boxG} material={cc} position={[0, 0.55, 0]} scale={[1.7, 0.6, 4.0]} />
          <mesh geometry={boxG} material={cc} position={[0, 1.05, -0.2]} scale={[1.5, 0.5, 2.0]} />
          <mesh geometry={boxG} material={M} position={[0.62, 0.32, 1.25]} scale={[0.25, 0.64, 0.64]} /><mesh geometry={boxG} material={M} position={[-0.62, 0.32, 1.25]} scale={[0.25, 0.64, 0.64]} />
          <mesh geometry={boxG} material={M} position={[0.62, 0.32, -1.25]} scale={[0.25, 0.64, 0.64]} /><mesh geometry={boxG} material={M} position={[-0.62, 0.32, -1.25]} scale={[0.25, 0.64, 0.64]} />
          <mesh geometry={boxG} material={lampMat} position={[0.58, 0.62, 2.01]} scale={[0.3, 0.14, 0.02]} /><mesh geometry={boxG} material={lampMat} position={[-0.58, 0.62, 2.01]} scale={[0.3, 0.14, 0.02]} />
          <mesh geometry={boxG} material={tailMat} position={[0.6, 0.62, -2.01]} scale={[0.26, 0.12, 0.02]} /><mesh geometry={boxG} material={tailMat} position={[-0.6, 0.62, -2.01]} scale={[0.26, 0.12, 0.02]} />
        </group>);
      }
    }
  });
  if (birds !== false) {
    const B = {center: [0, 0, 0] as V3, radius: 26, height: 22, count: 7, ...birds}, rnd = mulberry32(77);
    for (let i = 0; i < B.count; i++) {
      const ph0 = rnd() * TAU, rr = B.radius * (0.8 + rnd() * 0.4), w = 0.11 * (0.85 + rnd() * 0.3), a = ph0 + w * t;
      const x = B.center[0] + Math.sin(a) * rr, z = B.center[2] + Math.cos(a) * rr, y = B.height + 2.5 * Math.sin(t * 0.4 + ph0) + rnd() * 4;
      const flap = 0.55 * Math.sin(t * (7 + rnd() * 2) * 2 + ph0), yaw = a + Math.PI / 2, s = 3 + rnd() * 1.2;
      out.push(<group key={`b${i}`} position={[x, y, z]} rotation={[0, yaw, 0.15 * Math.sin(t + ph0)]} scale={[s, s, s]}>
        <mesh geometry={wingG} material={M} rotation={[flap, 0, 0]} />
        <mesh geometry={wingG} material={M} rotation={[Math.PI - flap, 0, 0]} />
      </group>);
    }
  }
  return <group>{out}</group>;
};

// =====================================================================================================================
// 2a. AMBIENT MOTES: sinusoidal drift (no wind wrap), optional sunbeam glint
// =====================================================================================================================
const AM_VERT = /* glsl */ `
uniform float uTime, uPx; uniform vec3 uCenter, uSize, uBeamA, uBeamB; uniform float uBeamR, uBeamOn;
attribute vec4 aP;   // xyz 0..1 in the box, w = seed
varying float vA; varying float vGlint;
void main() {
  float s = aP.w;
  vec3 p = aP.xyz - 0.5;
  // smooth multi-sine drift: slow lazy loop + a tiny flutter (amplitudes in box units)
  p.x += 0.06 * sin(uTime * (0.21 + 0.13 * s) + s * 40.0) + 0.012 * sin(uTime * (1.3 + s) + s * 9.0);
  p.y += 0.05 * sin(uTime * (0.17 + 0.1 * fract(s * 7.0)) + s * 23.0) + 0.01 * sin(uTime * 1.7 + s * 31.0);
  p.z += 0.06 * cos(uTime * (0.19 + 0.12 * fract(s * 3.0)) + s * 17.0);
  vec3 w = uCenter + p * uSize;
  vec4 mv = viewMatrix * vec4(w, 1.0);
  // brighter inside the beam cylinder (A -> B, radius R)
  vec3 ab = uBeamB - uBeamA; float tt = clamp(dot(w - uBeamA, ab) / max(1e-4, dot(ab, ab)), 0.0, 1.0);
  float dd = length(w - (uBeamA + ab * tt)); vGlint = uBeamOn * (1.0 - smoothstep(uBeamR * 0.6, uBeamR, dd));
  float tw = 0.6 + 0.4 * sin(uTime * (0.9 + s * 1.7) + s * 61.0);
  float edge = min(min(min(aP.x, 1.0 - aP.x), min(aP.y, 1.0 - aP.y)), min(aP.z, 1.0 - aP.z));
  vA = tw * smoothstep(0.0, 0.12, edge) * smoothstep(0.3, 1.0, -mv.z);
  float size = mix(0.014, 0.03, fract(s * 5.3)) * (1.0 + 0.8 * vGlint);
  gl_PointSize = clamp(size * uPx / max(0.1, -mv.z), 1.0, 40.0);
  gl_Position = projectionMatrix * mv;
}`;
const AM_FRAG = /* glsl */ `
uniform vec3 uCol; uniform float uI, uBase;
varying float vA; varying float vGlint;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0, a = pow(max(0.0, 1.0 - d), 1.5);
  if (a <= 0.003) discard;
  gl_FragColor = vec4(uCol * uI * a * vA * (uBase + (1.0 - uBase) * vGlint * 2.2), 1.0);
}`;
export type AmbientMotesProps = {
  frame: number; center: V3; size?: V3; count?: number; seed?: number;
  color?: string; intensity?: number;
  /** motes outside a beam keep this share of their brightness (0..1, default 0.35 with a beam, 1 without) */
  base?: number;
  /** glint motes inside a sunbeam (same from / to as <VolumetricSunbeam>; radius m) */
  beam?: {from: V3; to: V3; radius?: number};
};
export const AmbientMotes: React.FC<AmbientMotesProps> = ({frame, center, size = [6, 3, 6], count = 260, seed = 5, color = '#ffe2b0', intensity = 0.9, base, beam}) => {
  const {size: vs, camera} = useThree();
  const obj = useMemo(() => {
    const rnd = mulberry32(seed), a = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) a.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(a, 4));
    const mat = new THREE.ShaderMaterial({vertexShader: AM_VERT, fragmentShader: AM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: {uTime: {value: 0}, uPx: {value: 500}, uCenter: {value: new THREE.Vector3()}, uSize: {value: new THREE.Vector3()}, uBeamA: {value: new THREE.Vector3()}, uBeamB: {value: new THREE.Vector3()},
        uBeamR: {value: 1}, uBeamOn: {value: 0}, uCol: {value: new THREE.Color()}, uI: {value: 1}, uBase: {value: 1}}});
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.layers.set(NOINK); pts.renderOrder = 6;
    return {pts, mat};
  }, [count, seed]);
  const u = obj.mat.uniforms, pc = camera as THREE.PerspectiveCamera;
  u.uTime.value = frame / 30; u.uPx.value = vs.height / (2 * Math.tan(((pc.fov ?? 38) * Math.PI) / 360));
  (u.uCenter.value as THREE.Vector3).set(...center); (u.uSize.value as THREE.Vector3).set(...size); (u.uCol.value as THREE.Color).set(color); u.uI.value = intensity;
  if (beam) { (u.uBeamA.value as THREE.Vector3).set(...beam.from); (u.uBeamB.value as THREE.Vector3).set(...beam.to); u.uBeamR.value = beam.radius ?? 1.2; u.uBeamOn.value = 1; u.uBase.value = base ?? 0.35; }
  else { u.uBeamOn.value = 0; u.uBase.value = base ?? 1; }
  return <primitive object={obj.pts} />;
};

// =====================================================================================================================
// 2b. MICRO-SWAY + presets
// =====================================================================================================================
/** pure: sway angle at frame f (radians): main period + a 2.7x flutter harmonic at 18 % of the amplitude */
export const swayAt = (f: number, amp: number, period = 3.2, seed = 0) => { const t = f / 30; return amp * (Math.sin(TAU * t / period + seed * 2.39) + 0.18 * Math.sin(TAU * t * 2.7 / period + seed * 5.1)); };
/** wraps any prop: rotates it about its own origin (put the pivot at the hanging point / the stem base) */
export const Sway: React.FC<{frame: number; amp?: V3; period?: number; seed?: number; position?: V3; children?: React.ReactNode}> = ({frame, amp = [0.03, 0, 0.04], period = 3.2, seed = 0, position, children}) => (
  <group position={position} rotation={[swayAt(frame, amp[0], period, seed), swayAt(frame, amp[1], period * 1.3, seed + 1), swayAt(frame, amp[2], period * 0.9, seed + 2)]}>{children}</group>
);
/** a pendant lamp hanging from `position` (the ceiling anchor): cord, cone shade, glowing bulb, optional warm point light; pendulum sway */
export const HangingLamp: React.FC<{frame: number; position: V3; length?: number; shade?: string; glow?: string; light?: number; amp?: number; seed?: number}> = ({frame, position, length = 0.9, shade = '#2f3d4f', glow = '#ffd58a', light = 2.2, amp = 0.045, seed = 0}) => {
  const ax = swayAt(frame, amp, 2.9 + seed * 0.3, seed), az = swayAt(frame, amp * 0.6, 3.7, seed + 3);
  return (<group position={position} rotation={[ax, 0, az]}>
    <mesh position={[0, -length / 2, 0]}><cylinderGeometry args={[0.008, 0.008, length, 5]} /><meshStandardMaterial color="#1a1a1a" /></mesh>
    <mesh position={[0, -length - 0.08, 0]} castShadow><cylinderGeometry args={[0.06, 0.26, 0.2, 18, 1, true]} /><meshStandardMaterial color={shade} roughness={0.35} metalness={0.3} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, -length, 0]}><cylinderGeometry args={[0.065, 0.065, 0.04, 14]} /><meshStandardMaterial color={shade} roughness={0.4} /></mesh>
    <mesh position={[0, -length - 0.16, 0]}><sphereGeometry args={[0.07, 14, 10]} /><meshBasicMaterial color={glow} toneMapped={false} /></mesh>
    {light > 0 && <pointLight position={[0, -length - 0.25, 0]} color={glow} intensity={light} distance={5} decay={1.6} />}
  </group>);
};
/** a leafy clump (house plant / bush / hanging vine): leaves on stems, the clump sways and every leaf flutters on its own phase */
export const FoliageClump: React.FC<{frame: number; position: V3; radius?: number; height?: number; leaves?: number; color?: string; seed?: number; amp?: number; hanging?: boolean}> = ({frame, position, radius = 0.4, height = 0.7, leaves = 22, color = '#3f7a46', seed = 3, amp = 0.05, hanging = false}) => {
  const L = useMemo(() => {
    const rnd = mulberry32(seed * 101 + 7), out: {p: V3; ry: number; rx: number; s: number; ph: number; c: string}[] = [], base = col(color);
    for (let i = 0; i < leaves; i++) {
      const a = rnd() * TAU, r = radius * Math.sqrt(rnd()), y = (hanging ? -1 : 1) * height * (0.25 + 0.75 * rnd());
      out.push({p: [Math.sin(a) * r, y, Math.cos(a) * r], ry: a, rx: (hanging ? -1 : 1) * (0.5 + rnd() * 0.7), s: 0.12 + rnd() * 0.1, ph: rnd() * TAU, c: '#' + base.clone().multiplyScalar(0.78 + rnd() * 0.4).getHexString()});
    }
    return out;
  }, [seed, leaves, radius, height, color, hanging]);
  const t = frame / 30;
  return (<group position={position} rotation={[swayAt(frame, amp, 3.4, seed), 0, swayAt(frame, amp * 0.8, 4.1, seed + 1)]}>
    {L.map((l, i) => <mesh key={i} position={l.p} rotation={[l.rx + 0.12 * Math.sin(TAU * t / 1.6 + l.ph), l.ry, 0.1 * Math.sin(TAU * t / 2.3 + l.ph)]} scale={[l.s * 0.55, l.s * 0.08, l.s]} castShadow>
      <sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={l.c} roughness={0.55} />
    </mesh>)}
  </group>);
};
/** a roller window shade hanging from `position` (top centre): roller tube + fabric in horizontal strips; a ripple travels down the cloth
 *  and the bottom bar swings most (draught through the window) */
export const WindowShade: React.FC<{frame: number; position: V3; width?: number; drop?: number; color?: string; rotationY?: number; amp?: number; seed?: number}> = ({frame, position, width = 1.2, drop = 1.1, color = '#e9d9b8', rotationY = 0, amp = 0.06, seed = 0}) => {
  const N = 8, h = drop / N, t = frame / 30;
  let y = 0, z = 0; const strips: React.ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const k = (i + 1) / N, a = amp * k * Math.sin(TAU * t / 2.6 - i * 0.55 + seed * 1.7) + 0.01 * Math.sin(TAU * t / 0.9 + i);
    const cy = y - (h / 2) * Math.cos(a), cz = z + (h / 2) * Math.sin(a);
    strips.push(<mesh key={i} position={[0, cy, cz]} rotation={[a, 0, 0]} castShadow><boxGeometry args={[width, h * 1.02, 0.012]} /><meshStandardMaterial color={color} roughness={0.8} /></mesh>);
    y -= h * Math.cos(a); z += h * Math.sin(a);
    if (i === N - 1) strips.push(<mesh key="bar" position={[0, y - 0.015, z]} rotation={[a, 0, 0]} castShadow><boxGeometry args={[width + 0.04, 0.03, 0.025]} /><meshStandardMaterial color="#6b5a44" roughness={0.5} /></mesh>);
  }
  return (<group position={position} rotation={[0, rotationY, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.035, 0.035, width + 0.08, 12]} /><meshStandardMaterial color="#d8c8a6" roughness={0.6} /></mesh>
    {strips}
  </group>);
};

// =====================================================================================================================
// convenience: all three layers + motes with sensible defaults
// =====================================================================================================================
export type DepthStagingProps = {
  frame: number;
  set?: 'city' | 'outdoor' | 'interior';
  /** the action centre on the ground (hero position) */
  center: V3;
  /** foreground preset (false = none). Defaults: city 'pillar', outdoor 'foliage', interior 'doorway' */
  fg?: FgPreset | false;
  /** far backdrop ring (false = none; interior default none) */
  backdrop?: false | Partial<BackdropProps>;
  /** distant life (false = none); lanes in world space */
  life?: false | Partial<DistantLifeProps>;
  /** ambient motes round the centre (false = none) */
  motes?: false | Partial<AmbientMotesProps>;
  /** haze colour shared by backdrop + life (use the sky horizon; default pale blue) */
  haze?: string;
  /** visible story-frame window of the foreground layer (default: not on frame 0) */
  fgFrom?: number; fgTo?: number;
};
export const DepthStaging: React.FC<DepthStagingProps> = ({frame, set = 'city', center, fg, backdrop = {}, life = {}, motes = {}, haze, fgFrom, fgTo}) => {
  const F = fg === undefined ? (set === 'city' ? 'pillar' : set === 'outdoor' ? 'foliage' : 'doorway') : fg;
  const kind = set === 'outdoor' ? 'outdoor' : 'city', hz = haze ?? (set === 'outdoor' ? '#d0dce4' : '#c9d6e6');
  return (<>
    {set !== 'interior' && backdrop !== false && <BackdropLayers frame={frame} kind={kind} center={[center[0], 0, center[2]]} haze={hz} {...backdrop} />}
    {set !== 'interior' && life !== false && <DistantLife frame={frame} kind={kind} haze={hz} birds={{center: [center[0], 0, center[2]]}} {...life} />}
    {motes !== false && <AmbientMotes frame={frame} center={[center[0], 1.5, center[2]]} size={[7, 3, 7]} {...motes} />}
    {F && <ForegroundFrame frame={frame} preset={F} from={fgFrom} to={fgTo} />}
  </>);
};
