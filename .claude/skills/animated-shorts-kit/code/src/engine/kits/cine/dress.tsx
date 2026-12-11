// LOOK LAB round 2: set dressing drawn by our own code (deterministic: seeded hashes, no clocks, no Math.random).
// Desk lamp, rug, curtains, books, power poles + sagging wires, bicycle, bollards, shop fronts (awning + sign + lit display),
// window glass variants (curtains / blinds / TV / dark), park pieces (fallen leaves, grass tufts, rail fence, house).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {V3} from '../../core/clock';
import {kelvin} from '../../render/cinematic/cine';

export const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const HAS_DOM = typeof document !== 'undefined';
const mat = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true): THREE.Texture | null => {
  if (!HAS_DOM) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const cyl = (a: THREE.Vector3, b: THREE.Vector3) => {   // position + quaternion + length of a cylinder from a to b
  const d = b.clone().sub(a), L = d.length();
  return {p: a.clone().add(b).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), L};
};
const Rod: React.FC<{a: V3; b: V3; r: number; material: THREE.Material; cast?: boolean; seg?: number}> = ({a, b, r, material, cast = true, seg = 12}) => {
  const c = cyl(new THREE.Vector3(...a), new THREE.Vector3(...b));
  return <mesh position={c.p} quaternion={c.q} material={material} castShadow={cast} receiveShadow><cylinderGeometry args={[r, r, c.L, seg]} /></mesh>;
};

// =====================================================================================================================
// WINDOWS: glass textures. Lit ones are MeshBasic (they ARE the light), dark ones reflect.
// =====================================================================================================================
export type WinKind = 'curtain' | 'blind' | 'tv' | 'cool' | 'dim' | 'dark' | 'darkCurtain';
const FABRIC = ['#7a2f2a', '#c9b48a', '#3f5a6e', '#6b4f7a', '#2f5a45', '#b98a4a', '#8e8a80'];
function winTex(kind: WinKind, seed: number): THREE.Texture | null {
  return canvasTex(128, 192, (g) => {
    const W = 128, H = 192, f = FABRIC[Math.floor(hash(seed * 3.7) * FABRIC.length)];
    const grad = (a: string, b: string) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
    if (kind === 'tv') { grad('#3f6fa8', '#1a2c4a'); const rg = g.createRadialGradient(W * 0.6, H * 0.7, 4, W * 0.6, H * 0.7, 90); rg.addColorStop(0, 'rgba(150,200,255,0.9)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
    else if (kind === 'cool') grad('#dfe9f2', '#9fb3c4');
    else if (kind === 'dim') grad('#8a5a32', '#3e2816');
    else if (kind === 'dark' || kind === 'darkCurtain') grad('#151b26', '#07090d');
    else grad('#ffd9a0', '#d0884a');
    // a room hint: a lamp glow / a shelf silhouette
    if (kind === 'curtain' || kind === 'blind' || kind === 'dim') {
      const x = 30 + hash(seed) * 70, rg = g.createRadialGradient(x, 60, 2, x, 60, 60); rg.addColorStop(0, 'rgba(255,240,200,0.7)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(40,24,14,0.45)'; g.fillRect(0, H * (0.62 + hash(seed * 2) * 0.1), W, 6); g.fillRect(hash(seed * 5) * 80, H * 0.72, 30, H * 0.28);
    }
    if (kind === 'curtain' || kind === 'darkCurtain') {
      const open = 0.18 + hash(seed * 9.1) * 0.22;
      for (const side of [0, 1]) {
        const x0 = side ? W * (1 - open) : 0, w = W * open;
        const cg = g.createLinearGradient(x0, 0, x0 + w, 0);
        for (let k = 0; k <= 6; k++) cg.addColorStop(k / 6, k % 2 ? f : shade(f, kind === 'darkCurtain' ? 0.35 : 0.7));
        g.globalAlpha = kind === 'darkCurtain' ? 0.6 : 0.92; g.fillStyle = cg; g.fillRect(x0, 0, w, H); g.globalAlpha = 1;
      }
      g.fillStyle = 'rgba(20,14,10,0.8)'; g.fillRect(0, 0, W, 6);
    }
    if (kind === 'blind') { const down = 0.3 + hash(seed * 4.3) * 0.45; for (let y = 0; y < H * down; y += 9) { g.fillStyle = 'rgba(240,220,180,0.9)'; g.fillRect(0, y, W, 6); g.fillStyle = 'rgba(90,60,30,0.6)'; g.fillRect(0, y + 6, W, 3); } }
    if (kind === 'dark') { g.fillStyle = 'rgba(120,150,190,0.10)'; g.beginPath(); g.moveTo(0, H * 0.25); g.lineTo(W, 0); g.lineTo(W, H * 0.2); g.lineTo(0, H * 0.48); g.fill(); }
    // mullion cross
    g.fillStyle = '#1c1714'; g.fillRect(W / 2 - 3, 0, 6, H); g.fillRect(0, H * 0.42, W, 6);
  });
}
function shade(hex: string, k: number) { const c = new THREE.Color(hex).multiplyScalar(k); return `#${c.getHexString()}`; }
const winCache = new Map<string, THREE.Material>();
/** window glass material for a kind (+ a few seeded variants each). Lit glass is HDR-ish so bloom catches the brightest. */
export function winMat(kind: WinKind, seed: number): THREE.Material {
  const v = Math.floor(hash(seed * 1.3) * 4), key = `${kind}${v}`;
  let m = winCache.get(key);
  if (!m) {
    const map = winTex(kind, v + 1);
    const dark = kind === 'dark' || kind === 'darkCurtain';
    const gain = kind === 'tv' ? 1.15 : kind === 'cool' ? 0.95 : kind === 'dim' ? 0.7 : 1.15 + 0.25 * hash(v * 2.7);
    m = dark ? mat({map, color: '#9aa6b8', roughness: 0.12, metalness: 0.3, envMapIntensity: 1.4})
      : new THREE.MeshBasicMaterial({map, color: new THREE.Color(gain, gain, gain), toneMapped: true});
    winCache.set(key, m);
  }
  return m;
}
/** pick a window kind from a seed: ~55 % lit (mostly warm curtains / blinds, some TV-blue / cool), the rest dark */
export function pickWin(seed: number, litShare = 0.55): WinKind {
  const a = hash(seed), b = hash(seed * 7.13);
  if (a > litShare) return b > 0.5 ? 'darkCurtain' : 'dark';
  return b < 0.38 ? 'curtain' : b < 0.6 ? 'blind' : b < 0.75 ? 'tv' : b < 0.87 ? 'cool' : 'dim';
}

// =====================================================================================================================
// SHOP FRONT: display window (lit interior), door, sign board, striped awning with a scalloped valance
// =====================================================================================================================
export type Shop = {name: string; sign: string; ink: string; lit?: boolean; neon?: string; awning?: [string, string] | null; inside?: 'warm' | 'cool'};
export const SHOPS: Shop[] = [
  {name: 'BAKERY', sign: '#2c3e2d', ink: '#f3e2b8', awning: ['#7d2a26', '#efe2c6'], inside: 'warm'},
  {name: 'BOOKS', sign: '#1d2a44', ink: '#e8d9a8', awning: ['#22395e', '#d9cfb8'], inside: 'warm'},
  {name: 'LAUNDRY', sign: '#e9eef2', ink: '#1f5f8a', lit: true, awning: null, inside: 'cool'},
  {name: 'FLOWERS', sign: '#3d5a3a', ink: '#f6efe0', awning: ['#3f6a3c', '#e9e4d2'], inside: 'warm'},
  {name: 'NOODLES', sign: '#151515', ink: '#ff5a4a', neon: '#ff6a55', awning: ['#8a1f1f', '#8a1f1f'], inside: 'warm'},
  {name: 'HARDWARE', sign: '#5b3420', ink: '#f2d27a', awning: ['#c2862e', '#f1e6cc'], inside: 'warm'},
  {name: 'CAFE', sign: '#0f2330', ink: '#7fe0ff', neon: '#5fd0ff', awning: ['#173b4f', '#173b4f'], inside: 'warm'},
  {name: 'TAILOR', sign: '#2b2230', ink: '#e7cfa0', awning: ['#4a2f52', '#d8c9a6'], inside: 'warm'},
  {name: 'PHARMACY', sign: '#f2f5f2', ink: '#1d7a45', lit: true, awning: null, inside: 'cool'},
  {name: 'RECORDS', sign: '#1a1a1a', ink: '#f4c542', neon: '#ffcc55', awning: ['#2a2a2a', '#bfa35a'], inside: 'warm'},
  {name: 'DELI', sign: '#6b1f1f', ink: '#f7ead0', awning: ['#6b1f1f', '#f0e5cf'], inside: 'warm'},
];
const signTex = (s: Shop) => canvasTex(512, 128, (g) => {
  g.fillStyle = s.sign; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = s.ink; g.globalAlpha = 0.5; g.lineWidth = 4; g.strokeRect(10, 10, 492, 108); g.globalAlpha = 1;
  g.fillStyle = s.ink; g.font = 'bold 74px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (s.neon) { g.shadowColor = s.neon; g.shadowBlur = 18; }
  g.fillText(s.name, 256, 68);
});
const stripeTex = (a: string, b: string) => canvasTex(256, 64, (g) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 32, 0, 32, 64); }
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 64);
});
const displayTex = (inside: 'warm' | 'cool', seed: number) => canvasTex(256, 192, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 192);
  if (inside === 'cool') { gr.addColorStop(0, '#eef6fb'); gr.addColorStop(1, '#a9bccb'); } else { gr.addColorStop(0, '#ffe0aa'); gr.addColorStop(1, '#b8743c'); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
  // shelves + goods silhouettes
  for (let r = 0; r < 3; r++) { const y = 50 + r * 48; g.fillStyle = 'rgba(50,30,18,0.55)'; g.fillRect(8, y, 240, 5);
    for (let i = 0; i < 9; i++) { const h = 10 + hash(seed * 11 + r * 9 + i) * 22, w = 12 + hash(seed * 3 + i + r) * 12; g.fillStyle = `hsla(${Math.floor(hash(seed + i * 7 + r) * 360)},45%,${inside === 'cool' ? 55 : 40}%,0.75)`; g.fillRect(14 + i * 26, y - h, w, h); } }
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(0, 40); g.lineTo(256, 0); g.lineTo(256, 30); g.lineTo(0, 80); g.fill();
});
const shopMats = new Map<string, {sign: THREE.Material; stripe: THREE.Material | null; display: THREE.Material}>();
function shopMaterials(s: Shop, seed: number) {
  const k = `${s.name}`; let m = shopMats.get(k);
  if (!m) {
    const st = s.awning ? stripeTex(s.awning[0], s.awning[1]) : null;
    m = {sign: s.lit || s.neon ? new THREE.MeshBasicMaterial({map: signTex(s), color: new THREE.Color(s.neon ? 1.35 : 1.05, s.neon ? 1.35 : 1.05, s.neon ? 1.35 : 1.05), toneMapped: true})
          : mat({map: signTex(s), roughness: 0.55, envMapIntensity: 0.6}),
      stripe: st ? mat({map: st, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.4}) : null,
      display: new THREE.MeshBasicMaterial({map: displayTex(s.inside ?? 'warm', seed), color: new THREE.Color(1.25, 1.25, 1.25), toneMapped: true})};
    shopMats.set(k, m);
  }
  return m;
}
const FRAME = mat({color: '#1b1613', roughness: 0.6}), FRAME_GREEN = mat({color: '#1f3a30', roughness: 0.5}), FRAME_RED = mat({color: '#4a1a17', roughness: 0.5});
const DOORM = mat({color: '#2e2219', roughness: 0.55}), BRASS = mat({color: '#c9a54a', roughness: 0.3, metalness: 0.9});
/** one shop front, local frame: x along the facade, +z out of the wall (toward the street), y up from the ground. width w (m). */
export const ShopFront: React.FC<{w: number; shop: Shop; seed: number; awning?: boolean}> = ({w, shop, seed, awning = true}) => {
  const M = shopMaterials(shop, seed), fr = [FRAME, FRAME_GREEN, FRAME_RED][Math.floor(hash(seed * 2.2) * 3)];
  const dw = Math.min(3.4, w - 1.6), dx = -w / 2 + 0.3 + dw / 2, doorX = dx + dw / 2 + 0.75;
  return (<group>
    {/* surround panel + display window + stall riser */}
    <mesh position={[0, 1.6, 0.03]} material={fr} castShadow receiveShadow><boxGeometry args={[w - 0.1, 3.2, 0.08]} /></mesh>
    <mesh position={[dx, 1.45, 0.075]} material={M.display}><planeGeometry args={[dw, 1.9]} /></mesh>
    <mesh position={[dx, 0.25, 0.1]} material={fr} castShadow receiveShadow><boxGeometry args={[dw + 0.12, 0.5, 0.1]} /></mesh>
    {[-1, 0, 1].map((k) => <mesh key={k} position={[dx + k * dw / 3 * (k === 0 ? 0 : 1.5), 1.45, 0.1]} material={fr}><boxGeometry args={[0.05, 1.95, 0.05]} /></mesh>)}
    {/* door */}
    <mesh position={[doorX, 1.1, 0.06]} material={DOORM} castShadow><boxGeometry args={[0.95, 2.2, 0.06]} /></mesh>
    <mesh position={[doorX, 1.45, 0.095]} material={M.display}><planeGeometry args={[0.6, 0.8]} /></mesh>
    <mesh position={[doorX + 0.33, 1.05, 0.11]} material={BRASS}><sphereGeometry args={[0.035, 12, 8]} /></mesh>
    {/* sign board over the window */}
    <mesh position={[0, 2.82, 0.12]} material={fr} castShadow><boxGeometry args={[w - 0.2, 0.62, 0.1]} /></mesh>
    <mesh position={[0, 2.82, 0.175]} material={M.sign}><planeGeometry args={[Math.min(w - 0.5, 3.6), 0.5]} /></mesh>
    {/* awning */}
    {M.stripe && awning && <Awning w={Math.min(w - 0.3, dw + 1.4)} x={dx + 0.35} y={2.42} material={M.stripe} />}
  </group>);
};
const Awning: React.FC<{w: number; x: number; y: number; material: THREE.Material}> = ({w, x, y, material}) => {
  const geo = useMemo(() => {   // sloped canvas with a slight sag + a scalloped front drop, uv u along the width
    const g = new THREE.PlaneGeometry(w, 1.25, 24, 6); const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const v = uv.getY(i), u = uv.getX(i); const out = (1 - v) * 1.15, drop = (1 - v) * 0.55 - 0.03 * Math.sin(Math.PI * (1 - v)) * 1.5;
      p.setXYZ(i, p.getX(i), -drop, out); uv.setXY(i, u * w / 0.9, v); }
    g.computeVertexNormals(); return g; }, [w]);
  const val = useMemo(() => { const g = new THREE.PlaneGeometry(w, 0.22, 48, 2); const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i); const sc = v < 0.01 ? 0.07 * Math.abs(Math.sin(u * Math.PI * w / 0.45)) : 0; p.setY(i, p.getY(i) + sc); uv.setXY(i, u * w / 0.9, v); }
    g.computeVertexNormals(); return g; }, [w]);
  return (<group position={[x, y, 0.1]}>
    <mesh geometry={geo} material={material} castShadow receiveShadow />
    <mesh geometry={val} material={material} position={[0, -0.55 - 0.11, 1.15]} castShadow />
    {[-1, 1].map((s) => <mesh key={s} position={[s * (w / 2 - 0.02), -0.27, 0.58]} rotation={[0.45, 0, 0]} material={FRAME}><boxGeometry args={[0.02, 0.02, 1.3]} /></mesh>)}
  </group>);
};

// =====================================================================================================================
// STREET FURNITURE: power poles + sagging wires, bollards, bicycle
// =====================================================================================================================
const POLE_WOOD = mat({color: '#4a3a2c', roughness: 0.9}), INSUL = mat({color: '#8f9aa0', roughness: 0.35, metalness: 0.1}), WIRE = mat({color: '#0d0d0f', roughness: 0.6}), CAN = mat({color: '#59605f', roughness: 0.5, metalness: 0.5});
export const PowerPole: React.FC<{base: V3; h?: number; yaw?: number; transformer?: boolean}> = ({base, h = 9, yaw = 0, transformer}) => (
  <group position={base} rotation={[0, yaw, 0]}>
    <mesh position={[0, h / 2, 0]} material={POLE_WOOD} castShadow receiveShadow><cylinderGeometry args={[0.1, 0.14, h, 14]} /></mesh>
    {[h - 0.35, h - 1.15].map((y, k) => <group key={k}>
      <mesh position={[0, y, 0]} material={POLE_WOOD} castShadow><boxGeometry args={[0.1, 0.1, k ? 1.4 : 2.0]} /></mesh>
      {(k ? [-0.55, 0.55] : [-0.85, -0.3, 0.3, 0.85]).map((z) => <mesh key={z} position={[0, y + 0.1, z]} material={INSUL} castShadow><cylinderGeometry args={[0.035, 0.045, 0.14, 10]} /></mesh>)}
    </group>)}
    {transformer && <group position={[0.32, h - 2.2, 0]}><mesh material={CAN} castShadow><cylinderGeometry args={[0.24, 0.24, 0.8, 18]} /></mesh>
      <mesh position={[0, 0.42, 0]} material={CAN}><cylinderGeometry args={[0.26, 0.26, 0.05, 18]} /></mesh></group>}
  </group>);
/** sagging wire between two points (catenary-ish parabola), drawn as a thin tube */
export const Wire: React.FC<{a: V3; b: V3; sag?: number; r?: number}> = ({a, b, sag = 0.5, r = 0.011}) => {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 5, false); }, [a[0], a[1], a[2], b[0], b[1], b[2], sag, r]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo} material={WIRE} castShadow={false} />;
};
/** top of the insulator k (0..3 upper arm, 4..5 lower arm) of a pole at base / yaw / height */
export const poleTip = (base: V3, k: number, h = 9, yaw = 0): V3 => {
  const z = k < 4 ? [-0.85, -0.3, 0.3, 0.85][k] : [-0.55, 0.55][k - 4], y = k < 4 ? h - 0.35 + 0.17 : h - 1.15 + 0.17;
  return [base[0] + Math.sin(yaw) * z, base[1] + y, base[2] + Math.cos(yaw) * z];
};
const BOLL = mat({color: '#24282b', roughness: 0.45, metalness: 0.6}), BAND = mat({color: '#d8d2bf', roughness: 0.3, metalness: 0.2});
export const Bollard: React.FC<{p: V3}> = ({p}) => (<group position={p}>
  <mesh position={[0, 0.45, 0]} material={BOLL} castShadow receiveShadow><cylinderGeometry args={[0.085, 0.1, 0.9, 16]} /></mesh>
  <mesh position={[0, 0.92, 0]} material={BOLL} castShadow><sphereGeometry args={[0.088, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
  <mesh position={[0, 0.74, 0]} material={BAND}><cylinderGeometry args={[0.089, 0.089, 0.05, 16]} /></mesh>
  <mesh position={[0, 0.05, 0]} material={BOLL} castShadow><cylinderGeometry args={[0.13, 0.14, 0.1, 16]} /></mesh>
</group>);
const BIKE_FRAME = (c: string) => mat({color: c, roughness: 0.35, metalness: 0.4});
const TYRE = mat({color: '#121212', roughness: 0.8}), CHROME = mat({color: '#c8ccd0', roughness: 0.2, metalness: 1}), SADDLE = mat({color: '#2a1c14', roughness: 0.6});
/** a city bicycle (wheels 0.66 m), local x = forward, leaning `lean` rad toward -z (against a wall / pole) */
export const Bicycle: React.FC<{p: V3; yaw?: number; lean?: number; color?: string}> = ({p, yaw = 0, lean = 0.16, color = '#2d5f7a'}) => {
  const fm = useMemo(() => BIKE_FRAME(color), [color]);
  const R = 0.33, rear: V3 = [-0.52, R, 0], front: V3 = [0.52, R, 0], bb: V3 = [-0.05, 0.3, 0], seat: V3 = [-0.2, 0.86, 0], head: V3 = [0.4, 0.9, 0];
  const spokes = useMemo(() => { const g = new THREE.BufferGeometry(), v: number[] = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; v.push(0, 0, 0, Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95, 0); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g; }, []);
  const wheel = (c: V3, k: string) => (<group key={k} position={c}>
    <mesh material={TYRE} castShadow><torusGeometry args={[R, 0.022, 10, 40]} /></mesh>
    <mesh material={CHROME}><torusGeometry args={[R - 0.03, 0.008, 6, 40]} /></mesh>
    <lineSegments geometry={spokes}><lineBasicMaterial color="#9a9ea2" /></lineSegments>
    <mesh material={CHROME} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.025, 0.025, 0.09, 10]} /></mesh>
  </group>);
  return (<group position={p} rotation={[0, yaw, 0]}><group rotation={[lean, 0, 0]}>
    {wheel(rear, 'r')}{wheel(front, 'f')}
    <Rod a={rear} b={bb} r={0.016} material={fm} /><Rod a={rear} b={seat} r={0.014} material={fm} />
    <Rod a={bb} b={seat} r={0.019} material={fm} /><Rod a={seat} b={head} r={0.019} material={fm} /><Rod a={bb} b={[head[0] - 0.02, head[1] - 0.12, 0]} r={0.021} material={fm} />
    <Rod a={head} b={front} r={0.015} material={fm} /><Rod a={head} b={[head[0] - 0.02, head[1] + 0.12, 0]} r={0.015} material={CHROME} />
    <Rod a={[head[0] - 0.12, head[1] + 0.13, -0.27]} b={[head[0] - 0.12, head[1] + 0.13, 0.27]} r={0.012} material={CHROME} />
    <Rod a={[head[0] - 0.02, head[1] + 0.12, 0]} b={[head[0] - 0.12, head[1] + 0.13, 0]} r={0.012} material={CHROME} />
    <mesh position={[seat[0] - 0.02, seat[1] + 0.05, 0]} material={SADDLE} castShadow><boxGeometry args={[0.24, 0.05, 0.12]} /></mesh>
    <Rod a={[bb[0], bb[1], -0.07]} b={[bb[0], bb[1], 0.07]} r={0.05} material={CHROME} seg={16} />
    <mesh position={[front[0] + 0.1, 0.9, 0]} material={mat({color: '#5a3b22', roughness: 0.8})} castShadow><boxGeometry args={[0.26, 0.18, 0.3]} /></mesh>
  </group></group>);
};

// =====================================================================================================================
// ROOM: desk lamp, rug, curtains, books
// =====================================================================================================================
const LAMP_METAL = mat({color: '#1f3b33', roughness: 0.32, metalness: 0.75}), LAMP_INNER = new THREE.MeshBasicMaterial({color: new THREE.Color(2.6, 2.1, 1.4), side: THREE.BackSide, toneMapped: true});
const JOINT = mat({color: '#b89b5e', roughness: 0.3, metalness: 0.9});
/** a classic arm desk lamp: weighted round base, two arm segments with brass joints and a spring, a conical shade aimed at `aim`.
 *  Returns its bulb position through `bulbOf()` (same maths) so the story light sits exactly in the shade. */
export const deskLampGeom = (base: V3, aim: V3) => {
  const b = new THREE.Vector3(...base), elbow = b.clone().add(new THREE.Vector3(-0.08, 0.42, 0)), head = elbow.clone().add(new THREE.Vector3(-0.2, 0.18, 0));
  const dir = new THREE.Vector3(...aim).sub(head).normalize(), bulb = head.clone().add(dir.clone().multiplyScalar(0.07));
  return {b, elbow, head, dir, bulb: [bulb.x, bulb.y, bulb.z] as V3};
};
export const DeskLamp: React.FC<{base: V3; aim: V3; yaw?: number}> = ({base, aim}) => {
  const G = deskLampGeom(base, aim);
  const shadeGeo = useMemo(() => new THREE.LatheGeometry([new THREE.Vector2(0.03, 0), new THREE.Vector2(0.045, 0.02), new THREE.Vector2(0.075, 0.08), new THREE.Vector2(0.125, 0.16), new THREE.Vector2(0.128, 0.165)], 32), []);
  const baseGeo = useMemo(() => new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.11, 0), new THREE.Vector2(0.115, 0.012), new THREE.Vector2(0.1, 0.03), new THREE.Vector2(0.04, 0.045), new THREE.Vector2(0.025, 0.06), new THREE.Vector2(0, 0.06)], 32), []);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), G.dir);
  const shadeP = G.head.clone();
  return (<group>
    <mesh geometry={baseGeo} material={LAMP_METAL} position={G.b} castShadow receiveShadow />
    <Rod a={[G.b.x, G.b.y + 0.05, G.b.z]} b={[G.elbow.x, G.elbow.y, G.elbow.z]} r={0.011} material={LAMP_METAL} />
    <Rod a={[G.b.x + 0.025, G.b.y + 0.08, G.b.z]} b={[G.elbow.x + 0.02, G.elbow.y - 0.04, G.elbow.z]} r={0.004} material={JOINT} />
    <Rod a={[G.elbow.x, G.elbow.y, G.elbow.z]} b={[G.head.x, G.head.y, G.head.z]} r={0.01} material={LAMP_METAL} />
    <mesh position={G.elbow} material={JOINT} castShadow><sphereGeometry args={[0.022, 14, 10]} /></mesh>
    <mesh position={G.head} material={JOINT}><sphereGeometry args={[0.02, 12, 8]} /></mesh>
    <group position={shadeP} quaternion={q}>
      <mesh geometry={shadeGeo} material={LAMP_METAL} castShadow />
      <mesh geometry={shadeGeo} material={LAMP_INNER} scale={[0.97, 0.99, 0.97]} />
      <mesh position={[0, 0.075, 0]}><sphereGeometry args={[0.032, 14, 10]} /><meshBasicMaterial color={new THREE.Color(9, 7.5, 5)} toneMapped /></mesh>
    </group>
  </group>);
};
const rugTex = canvasTex(512, 352, (g) => {
  // a worn wool rug in muted colours: slate field, cream + rust borders, a soft medallion
  g.fillStyle = '#4b5566'; g.fillRect(0, 0, 512, 352);
  g.strokeStyle = '#b9a988'; g.lineWidth = 10; g.strokeRect(22, 22, 468, 308); g.strokeStyle = '#7a4a3c'; g.lineWidth = 14; g.strokeRect(44, 44, 424, 264);
  g.strokeStyle = '#b9a988'; g.lineWidth = 3; g.strokeRect(62, 62, 388, 228);
  g.fillStyle = '#7a4a3c'; g.beginPath(); g.moveTo(256, 96); g.lineTo(372, 176); g.lineTo(256, 256); g.lineTo(140, 176); g.closePath(); g.fill();
  g.fillStyle = '#b9a988'; g.beginPath(); g.moveTo(256, 136); g.lineTo(314, 176); g.lineTo(256, 216); g.lineTo(198, 176); g.closePath(); g.fill();
  for (const [x, y] of [[100, 100], [412, 100], [100, 252], [412, 252]]) { g.fillStyle = '#7a4a3c'; g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${hash(i) > 0.5 ? '255,230,200' : '20,10,8'},${0.05 + hash(i * 3) * 0.06})`; g.fillRect(hash(i * 1.7) * 512, hash(i * 2.9) * 352, 2, 2); }
  for (let x = 0; x < 512; x += 7) { g.fillStyle = '#d8ccb0'; g.fillRect(x, 0, 3, 10); g.fillRect(x, 342, 3, 10); }
});
export const Rug: React.FC<{p: V3; size: [number, number]; yaw?: number}> = ({p, size, yaw = 0}) => {
  const m = useMemo(() => mat({map: rugTex, roughness: 0.95, envMapIntensity: 0.3}), []);
  return <mesh position={[p[0], p[1] + 0.006, p[2]]} rotation={[-Math.PI / 2, 0, yaw]} material={m} receiveShadow><planeGeometry args={size} /></mesh>;
};
/** a hanging curtain: folded fabric (sine pleats, deeper at the hem), local +z faces the room. */
export const Curtain: React.FC<{p: V3; w: number; h: number; color: string; pleats?: number; gather?: number}> = ({p, w, h, color, pleats = 7, gather = 0.06}) => {
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(w, h, 60, 12), q = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), t = (y + h / 2) / h; q.setZ(i, gather * (0.7 + 0.5 * (1 - t)) * Math.sin((x / w + 0.5) * pleats * Math.PI * 2)); }
    g.computeVertexNormals(); return g; }, [w, h, pleats, gather]);
  const m = useMemo(() => mat({color, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.3}), [color]);
  return <mesh geometry={geo} material={m} position={p} castShadow receiveShadow />;
};
const BOOK_COLS = ['#6b2a24', '#24405e', '#2f5a3e', '#8a6a2a', '#4b2f4f', '#1e1e1e', '#a3462e', '#cbb98e', '#3c5a6e', '#5e3b22'];
/** a row of books on a shelf: x from x0 to x1 at height y, depth d (centred on z); seeded heights / widths / leaners */
export const BookRow: React.FC<{x0: number; x1: number; y: number; z: number; d?: number; seed: number; hMax?: number}> = ({x0, x1, y, z, d = 0.22, seed, hMax = 0.3}) => {
  const mats = useMemo(() => BOOK_COLS.map((c) => mat({color: c, roughness: 0.7, envMapIntensity: 0.4})), []);
  const out: React.ReactNode[] = []; let x = x0, i = 0;
  while (x < x1 - 0.03) {
    const w = 0.025 + hash(seed * 13 + i) * 0.04, h = hMax * (0.62 + hash(seed * 7 + i * 3) * 0.38), lean = hash(seed * 3 + i * 5) > 0.93 ? 0.25 : 0;
    if (hash(seed * 17 + i) > 0.9) { x += 0.08; i++; continue; }   // a gap
    out.push(<mesh key={i} material={mats[Math.floor(hash(seed * 5 + i * 11) * mats.length)]} position={[x + w / 2 + (lean ? h * 0.12 : 0), y + h / 2 * Math.cos(lean), z + (hash(i + seed) - 0.5) * 0.02]} rotation={[0, 0, -lean]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d * (0.8 + hash(i * 2 + seed) * 0.2)]} /></mesh>);
    x += w + 0.003 + (lean ? h * 0.25 : 0); i++;
  }
  return <group>{out}</group>;
};

// =====================================================================================================================
// PARK: fallen leaves, grass tufts, rail fence, a house
// =====================================================================================================================
const leafTex = canvasTex(64, 64, (g) => {
  g.clearRect(0, 0, 64, 64); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(32, 4);
  g.bezierCurveTo(52, 14, 58, 34, 32, 60); g.bezierCurveTo(6, 34, 12, 14, 32, 4); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 8); g.lineTo(32, 58); g.stroke();
});
export const AUTUMN = ['#c8571d', '#e08a2a', '#a8321e', '#d9b03a', '#7e3a1c', '#b5641f'];
/** instanced fallen leaves: n leaves scattered over a list of rectangles [cx, cz, w, d, weight] on y = 0 (seeded) */
export const FallenLeaves: React.FC<{areas: [number, number, number, number, number][]; n: number; seed?: number; size?: number}> = ({areas, n, seed = 1, size = 0.12}) => {
  const mesh = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({map: leafTex, alphaTest: 0.5, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.4});
    const im = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    const tot = areas.reduce((s, a) => s + a[4], 0);
    for (let i = 0; i < n; i++) {
      let r = hash(i * 1.7 + seed) * tot, a = areas[0]; for (const A of areas) { if (r < A[4]) { a = A; break; } r -= A[4]; }
      const x = a[0] + (hash(i * 3.1 + seed * 2) - 0.5) * a[2], z = a[1] + (hash(i * 5.3 + seed * 3) - 0.5) * a[3], s = size * (0.6 + hash(i * 7.7) * 0.8);
      e.set((hash(i * 2.3) - 0.5) * 0.5, hash(i * 9.1) * Math.PI * 2, (hash(i * 4.4) - 0.5) * 0.5); q.setFromEuler(e);
      M.compose(new THREE.Vector3(x, 0.012 + hash(i * 6.6) * 0.012, z), q, new THREE.Vector3(s, s, s * 1.3)); im.setMatrixAt(i, M);
      c.set(AUTUMN[Math.floor(hash(i * 8.8 + seed) * AUTUMN.length)]).multiplyScalar(0.75 + hash(i * 1.1) * 0.45); im.setColorAt(i, c);
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false;
    return im; }, [n, seed, size]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <primitive object={mesh} />;
};
const bladeTex = canvasTex(128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 26; i++) { const x = 10 + hash(i * 3.3) * 108, h = 50 + hash(i * 5.7) * 76, bend = (hash(i * 2.1) - 0.5) * 30;
    const gr = g.createLinearGradient(0, 128, 0, 128 - h); gr.addColorStop(0, '#3f4a22'); gr.addColorStop(1, hash(i) > 0.6 ? '#b9a457' : '#8a9a48');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 3, 128); g.quadraticCurveTo(x + bend * 0.5, 128 - h * 0.6, x + bend, 128 - h); g.quadraticCurveTo(x + bend * 0.5 + 2, 128 - h * 0.6, x + 3, 128); g.fill(); }
});
/** instanced grass tufts (2 crossed cards each), scattered in rectangles avoiding nothing (keep them off the path yourself) */
export const GrassTufts: React.FC<{areas: [number, number, number, number][]; n: number; seed?: number; h?: number}> = ({areas, n, seed = 3, h = 0.32}) => {
  const mesh = useMemo(() => {
    const a = new THREE.PlaneGeometry(1, 1); a.translate(0, 0.5, 0); const b = a.clone(); b.rotateY(Math.PI / 2);
    const g = new THREE.BufferGeometry(); const pa = a.attributes.position.array as Float32Array, pb = b.attributes.position.array as Float32Array;
    g.setAttribute('position', new THREE.Float32BufferAttribute([...pa, ...pb], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([...(a.attributes.uv.array as Float32Array), ...(b.attributes.uv.array as Float32Array)], 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(16 * 3 / 2).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);
    const m = new THREE.MeshStandardMaterial({map: bladeTex, emissiveMap: bladeTex, emissive: '#8a7a30', emissiveIntensity: 0.55, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95, envMapIntensity: 0.5});
    const im = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const A = areas[i % areas.length], x = A[0] + (hash(i * 3.7 + seed) - 0.5) * A[2], z = A[1] + (hash(i * 5.9 + seed) - 0.5) * A[3], s = h * (0.6 + hash(i * 1.3) * 0.8);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i * 7.1) * Math.PI); M.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s * 1.3, s, s * 1.3)); im.setMatrixAt(i, M);
      c.setHSL(0.17 + hash(i * 2.2) * 0.07, 0.45, 0.42 + hash(i * 4.4) * 0.2); im.setColorAt(i, c); }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    return im; }, [n, seed, h]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <primitive object={mesh} />;
};
/** a two-rail wooden park fence from a to b (posts every ~2 m) */
export const RailFence: React.FC<{a: V3; b: V3; material: THREE.Material}> = ({a, b, material}) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), n = Math.max(1, Math.round(L / 2)), yaw = Math.atan2(B.x - A.x, B.z - A.z);
  const out: React.ReactNode[] = [];
  for (let i = 0; i <= n; i++) { const p = A.clone().lerp(B, i / n); out.push(<mesh key={`p${i}`} position={[p.x, 0.5, p.z]} material={material} castShadow receiveShadow><boxGeometry args={[0.1, 1.0, 0.1]} /></mesh>); }
  const mid = A.clone().lerp(B, 0.5);
  [0.42, 0.82].forEach((y, k) => out.push(<mesh key={`r${k}`} position={[mid.x, y, mid.z]} rotation={[0, yaw, 0]} material={material} castShadow receiveShadow><boxGeometry args={[0.05, 0.1, L]} /></mesh>));
  return <group>{out}</group>;
};
/** a cottage: plaster walls on a brick plinth, clay-tile gable roof (closed), chimney, framed windows with shutters, a door + porch light */
/** s12: a rounded 1971 refrigerator (avocado green, chrome handles + badge), plugged into the wall with a visible cord; it hums (a
 *  sub-millimetre shiver from the frame number). p = floor centre, front = +z. 0.64 x 1.62 x 0.62 m */
const rbox = (w: number, h: number, d: number, r: number) => {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const b = 0.02, g = new THREE.ExtrudeGeometry(s, {depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 10}); g.translate(0, 0, -(d - 2 * b) / 2); return g;
};
export const OldFridge: React.FC<{p: V3; f: number}> = ({p, f}) => {
  const m = useMemo(() => ({body: new THREE.MeshStandardMaterial({color: '#7f8f4e', roughness: 0.34, metalness: 0.05}), door: new THREE.MeshStandardMaterial({color: '#8b9b57', roughness: 0.3, metalness: 0.05}),
    chrome: new THREE.MeshStandardMaterial({color: '#c9ccd0', roughness: 0.22, metalness: 0.95}), dark: new THREE.MeshStandardMaterial({color: '#20231a', roughness: 0.8}), cream: new THREE.MeshStandardMaterial({color: '#efe4c8', roughness: 0.6}),
    red: new THREE.MeshStandardMaterial({color: '#c2452f', roughness: 0.5}), cord: new THREE.MeshStandardMaterial({color: '#2a2622', roughness: 0.7})}), []);
  const g = useMemo(() => {
    const cord = new THREE.CatmullRomCurve3([[0.3, 0.25, -0.28], [0.42, 0.03, -0.27], [0.5, 0.02, -0.2], [0.56, 0.12, -0.36], [0.52, 0.34, -0.385]].map((q) => new THREE.Vector3(...(q as V3))));
    return {body: rbox(0.64, 1.56, 0.56, 0.085), top: rbox(0.62, 0.42, 0.07, 0.075), low: rbox(0.62, 1.08, 0.07, 0.075), cord: new THREE.TubeGeometry(cord, 40, 0.009, 8)};
  }, []);
  const hum = 0.0007 * Math.sin(f * 2.4) + 0.0004 * Math.sin(f * 3.7 + 1);
  return (<group position={p}>
    <group position={[hum, 0, 0]}>
      <mesh geometry={g.body} material={m.body} position={[0, 0.83, -0.03]} castShadow receiveShadow />
      <mesh geometry={g.top} material={m.door} position={[0, 1.385, 0.275]} castShadow receiveShadow />
      <mesh geometry={g.low} material={m.door} position={[0, 0.62, 0.275]} castShadow receiveShadow />
      <mesh material={m.dark} position={[0, 1.168, 0.26]}><boxGeometry args={[0.6, 0.012, 0.05]} /></mesh>
      {[[1.3, 0.17], [0.97, 0.26]].map(([y, h], i) => <group key={i} position={[-0.235, y, 0.335]}>
        <mesh material={m.chrome} castShadow><boxGeometry args={[0.026, h, 0.02]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={m.chrome} position={[0, s * (h / 2 - 0.02), -0.013]}><boxGeometry args={[0.02, 0.02, 0.03]} /></mesh>)}</group>)}
      <mesh material={m.chrome} position={[0.14, 1.49, 0.314]}><boxGeometry args={[0.2, 0.026, 0.008]} /></mesh>
      <mesh material={m.cream} position={[0.1, 1.33, 0.313]} rotation={[0, 0, -0.07]}><boxGeometry args={[0.11, 0.14, 0.003]} /></mesh>
      <mesh material={m.red} position={[0.1, 1.39, 0.319]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.014, 0.014, 0.01, 16]} /></mesh>
      {[[-0.25, 0.2], [0.25, 0.2], [-0.25, -0.22], [0.25, -0.22]].map(([x, z], i) => <mesh key={i} material={m.dark} position={[x, 0.03, z]}><cylinderGeometry args={[0.025, 0.03, 0.06, 12]} /></mesh>)}
      <mesh geometry={g.cord} material={m.cord} castShadow />
    </group>
    <mesh material={m.cream} position={[0.52, 0.36, -0.392]}><boxGeometry args={[0.09, 0.13, 0.012]} /></mesh>
    <mesh material={m.cord} position={[0.52, 0.345, -0.375]}><boxGeometry args={[0.034, 0.034, 0.03]} /></mesh>
  </group>);
};
export const House: React.FC<{p: V3; yaw?: number; w?: number; d?: number; h?: number; wall: THREE.Material; plinth: THREE.Material; roof: THREE.Material; windowLit?: boolean[]}> = ({p, yaw = 0, w = 8, d = 6, h = 3.4, wall, plinth, roof, windowLit = []}) => {
  const rh = 2.4, slope = Math.atan2(rh, d / 2), rl = Math.hypot(rh, d / 2) + 0.35;
  const gable = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, rh); s.closePath(); const g = new THREE.ShapeGeometry(s); return g; }, [d]);
  const trim = useMemo(() => mat({color: '#efe6d6', roughness: 0.7}), []), shut = useMemo(() => mat({color: '#355a52', roughness: 0.6}), []);
  const wins: React.ReactNode[] = [];
  [-2.6, -0.9, 2.4].forEach((x, i) => { const lit = windowLit[i] ?? false;
    wins.push(<group key={i} position={[x, 1.75, d / 2 + 0.02]}>
      <mesh material={trim} castShadow><boxGeometry args={[1.05, 1.35, 0.1]} /></mesh>
      <mesh position={[0, 0, 0.055]} material={winMat(lit ? 'curtain' : 'dark', 40 + i)}><planeGeometry args={[0.86, 1.16]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.78, 0, 0.03]} material={shut} castShadow><boxGeometry args={[0.46, 1.3, 0.05]} /></mesh>)}
      <mesh position={[0, -0.72, 0.08]} material={trim} castShadow><boxGeometry args={[1.2, 0.07, 0.2]} /></mesh>
    </group>); });
  return (<group position={p} rotation={[0, yaw, 0]}>
    <mesh position={[0, 0.3, 0]} material={plinth} castShadow receiveShadow><boxGeometry args={[w + 0.1, 0.6, d + 0.1]} /></mesh>
    <mesh position={[0, 0.6 + (h - 0.6) / 2, 0]} material={wall} castShadow receiveShadow><boxGeometry args={[w, h - 0.6, d]} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} geometry={gable} material={wall} position={[s * w / 2, h, 0]} rotation={[0, s * Math.PI / 2, 0]} castShadow receiveShadow />)}
    {[-1, 1].map((s) => <mesh key={`r${s}`} position={[0, h + rh / 2 + 0.05, s * d / 4]} rotation={[s * slope, 0, 0]} material={roof} castShadow receiveShadow>
      <boxGeometry args={[w + 0.6, 0.12, rl]} /></mesh>)}
    <mesh position={[0, h + rh + 0.08, 0]} material={roof} castShadow><boxGeometry args={[w + 0.65, 0.16, 0.3]} /></mesh>
    <mesh position={[w * 0.28, h + rh * 0.7, -d * 0.12]} material={plinth} castShadow receiveShadow><boxGeometry args={[0.6, 2.2, 0.6]} /></mesh>
    {wins}
    <group position={[0.75, 0, d / 2 + 0.02]}>
      <mesh position={[0, 1.15, 0]} material={trim} castShadow><boxGeometry args={[1.2, 2.4, 0.1]} /></mesh>
      <mesh position={[0, 1.1, 0.05]} material={DOORM}><boxGeometry args={[0.95, 2.15, 0.06]} /></mesh>
      <mesh position={[0, 2.55, 0.55]} material={trim} castShadow><boxGeometry args={[1.7, 0.08, 1.1]} /></mesh>
      <mesh position={[0, 0.08, 0.6]} material={plinth} castShadow receiveShadow><boxGeometry args={[1.8, 0.16, 1.1]} /></mesh>
    </group>
  </group>);
};
export {kelvin};

// =====================================================================================================================
// ROUND 3: leaf-clump trees, a detailed house, our own car
// =====================================================================================================================
/** a spray of ~60 individual leaves (light greys: the instance colour tints it), alpha-cut */
const sprayTex = canvasTex(256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const a = hash(i * 3.1) * Math.PI * 2, r = Math.sqrt(hash(i * 5.7)) * 96, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, s = 18 + hash(i * 2.3) * 14, v = Math.floor(165 + hash(i * 7.9) * 90);
    g.save(); g.translate(x, y); g.rotate(a + (hash(i * 4.4) - 0.5) * 1.6);
    g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * 0.1, -s * 0.72, s, 0); g.quadraticCurveTo(-s * 0.1, s * 0.72, -s, 0); g.fill();
    g.strokeStyle = 'rgba(60,40,30,0.35)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s * 0.85, 0); g.stroke(); g.restore();
  }
});
const BARK = mat({color: '#4a2f1e', roughness: 0.95, envMapIntensity: 0.4});
/** canopy material: lit with ROUND normals per clump (soft volumes, not flat cards) + light bleeding through the sun-side edges */
function canopyMaterial(sun: V3) {
  const m = new THREE.MeshStandardMaterial({map: sprayTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.5});
  const uSun = {value: new THREE.Vector3(...sun).normalize()};
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSun = uSun;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aClump; varying vec4 vClump;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvClump = aClump;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vClump; uniform vec3 uSun;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(normalize(vClump.xyz), 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float rim = smoothstep(0.68, 1.0, vClump.w), toSun = clamp(dot(normalize(vClump.xyz), uSun) * 0.7 + 0.55, 0.0, 1.0);
          totalEmissiveRadiance += diffuseColor.rgb * (0.07 + 1.1 * rim * toSun) * vec3(1.15, 0.9, 0.6); }`);
  };
  m.customProgramCacheKey = () => 'labCanopy1';
  return m;
}
const CANOPY_COLS = ['#d4560f', '#e8801a', '#b5260f', '#c93c10', '#eda21c'];
/** an autumn tree: tapered trunk, branches into 9 leaf clumps (instanced leaf sprays). h = total height (m) */
export const LeafTree: React.FC<{p: V3; h?: number; seed: number; sun: V3}> = ({p, h = 5.6, seed, sun}) => {
  const {clumps, canopy} = useMemo(() => {
    const R = h * 0.17, clumps: {c: THREE.Vector3; r: number; col: number}[] = [];
    const slots: [number, number, number][] = [[0, 0.82, 0], [-0.22, 0.72, 0.04], [0.23, 0.7, -0.02], [-0.12, 0.62, 0.14], [0.14, 0.6, 0.12], [-0.28, 0.57, -0.08], [0.29, 0.55, 0.06], [0.02, 0.68, -0.17], [0.0, 0.53, 0.02]];
    slots.forEach(([x, y, z], i) => clumps.push({c: new THREE.Vector3((x + (hash(seed * 3 + i) - 0.5) * 0.08) * h, (y + (hash(seed * 5 + i) - 0.5) * 0.05) * h, (z + (hash(seed * 7 + i) - 0.5) * 0.08) * h),
      r: R * (0.85 + hash(seed * 11 + i) * 0.35), col: Math.floor(hash(seed * 13 + i * 2) * CANOPY_COLS.length)}));
    const per = 150, n = clumps.length * per, geo = new THREE.PlaneGeometry(1, 1), at = new Float32Array(n * 4);
    const im = new THREE.InstancedMesh(geo, canopyMaterial(sun), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
    let k = 0;
    clumps.forEach((C, ci) => { for (let i = 0; i < per; i++, k++) {
      const s = seed * 101 + ci * 977 + i, u = hash(s * 1.1) * 2 - 1, th = hash(s * 2.3) * Math.PI * 2, rr = 0.5 + 0.5 * Math.sqrt(hash(s * 3.7)), ring = Math.sqrt(1 - u * u);
      const d = new THREE.Vector3(ring * Math.cos(th), u, ring * Math.sin(th));
      const pos = C.c.clone().add(new THREE.Vector3(d.x * C.r * rr, d.y * C.r * rr * 0.78, d.z * C.r * rr)), sz = C.r * (0.34 + hash(s * 5.9) * 0.22);
      e.set((hash(s * 6.1) - 0.5) * 1.6, (hash(s * 7.3) - 0.5) * 1.8, hash(s * 8.7) * Math.PI * 2); q.setFromEuler(e);
      M.compose(pos, q, new THREE.Vector3(sz, sz, sz)); im.setMatrixAt(k, M);
      col.set(CANOPY_COLS[hash(s * 9.9) > 0.8 ? (C.col + 1) % CANOPY_COLS.length : C.col]).multiplyScalar(0.7 + 0.45 * (u * 0.5 + 0.5)); im.setColorAt(k, col);
      at.set([d.x, d.y, d.z, rr], k * 4);
    } });
    geo.setAttribute('aClump', new THREE.InstancedBufferAttribute(at, 4));
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = false; im.frustumCulled = false;
    return {clumps, canopy: im};
  }, [h, seed]);   // eslint-disable-line react-hooks/exhaustive-deps
  const fork = h * 0.34;
  return (<group position={p}>
    <mesh position={[0, fork / 2, 0]} material={BARK} castShadow receiveShadow><cylinderGeometry args={[h * 0.027, h * 0.045, fork, 12]} /></mesh>
    {clumps.map((C, i) => {
      const mid: V3 = [C.c.x * 0.45, fork + (C.c.y - fork) * 0.55, C.c.z * 0.45];
      return <group key={i}><Rod a={[0, fork * (0.86 + 0.02 * (i % 5)), 0]} b={mid} r={h * 0.013} material={BARK} seg={7} /><Rod a={mid} b={[C.c.x, C.c.y, C.c.z]} r={h * 0.007} material={BARK} seg={6} /></group>;
    })}
    <primitive object={canopy} />
  </group>);
};

/** rows of real roof tiles on one slope (local: u along the ridge -w/2..w/2, v from eave 0 to ridge 1) */
const RoofTiles: React.FC<{w: number; eave: [number, number]; ridge: [number, number]; seed: number}> = ({w, eave, ridge, seed}) => {
  const mesh = useMemo(() => {
    const dy = ridge[0] - eave[0], dz = ridge[1] - eave[1], L = Math.hypot(dy, dz), tw = 0.27, th = 0.3, rows = Math.ceil(L / (th * 0.8)), cols = Math.ceil(w / tw);
    const g = new THREE.BoxGeometry(tw * 0.93, 0.05, th), m = mat({color: '#ffffff', roughness: 0.75, envMapIntensity: 0.5});
    const im = new THREE.InstancedMesh(g, m, rows * cols), M = new THREE.Matrix4(), col = new THREE.Color();
    const along = new THREE.Vector3(0, dy, dz).normalize(), X = new THREE.Vector3(1, 0, 0), nrm = new THREE.Vector3().crossVectors(along, X).normalize();
    if (nrm.y < 0) nrm.negate();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(nrm, along).normalize(), nrm, along));
    q.multiply(new THREE.Quaternion().setFromAxisAngle(X, 0.09));   // each row overlaps the one below
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, v = Math.min(1, (r + 0.5) * th * 0.8 / L), x = -w / 2 + (c + 0.5 + (r % 2) * 0.5) * (w / (cols + 0.5));
      M.compose(new THREE.Vector3(x, eave[0] + dy * v + nrm.y * 0.045, eave[1] + dz * v + nrm.z * 0.045), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, M);
      col.set(['#b4482c', '#a23c26', '#c25a34', '#8e3524'][Math.floor(hash(seed + i * 3.3) * 4)]); im.setColorAt(i, col);
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    return im;
  }, [w, eave[0], eave[1], ridge[0], ridge[1], seed]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <primitive object={mesh} />;
};
const litWin = new THREE.MeshBasicMaterial({map: winTex('curtain', 2), color: new THREE.Color(1.7, 1.5, 1.2), toneMapped: true});
/** a porch cottage: plaster on a brick plinth, tiled gable + porch roofs, chimney with pots, framed lit windows with shutters, porch
 *  with posts, railing, steps and lanterns. Local +z = front. */
export const PorchHouse: React.FC<{p: V3; yaw?: number; wall: THREE.Material; plinth: THREE.Material}> = ({p, yaw = 0, wall, plinth}) => {
  const w = 7.4, d = 5, h = 3.5, rh = 2.3, fz = d / 2, pd = 1.5;
  const gable = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, rh); s.closePath(); return new THREE.ShapeGeometry(s); }, []);
  const trim = useMemo(() => mat({color: '#f4ead6', roughness: 0.65}), []), shut = useMemo(() => mat({color: '#2f6a62', roughness: 0.55}), []);
  const deck = useMemo(() => mat({color: '#7a4a2c', roughness: 0.75}), []), under = useMemo(() => mat({color: '#7a2e1e', roughness: 0.8}), []);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({color: new THREE.Color(5, 3.4, 1.6), toneMapped: true}), []);
  const box = (key: React.Key, pos: V3, size: V3, m: THREE.Material, rx = 0) => <mesh key={key} position={pos} rotation={[rx, 0, 0]} material={m} castShadow receiveShadow><boxGeometry args={size} /></mesh>;
  const win = (x: number, y: number, ww = 0.95, hh = 1.15, shutters = true) => (<group key={`w${x}_${y}`} position={[x, y, fz + 0.03]}>
    {box('f', [0, 0, 0], [ww + 0.16, hh + 0.16, 0.08], trim)}
    <mesh position={[0, 0, 0.045]} material={litWin}><planeGeometry args={[ww, hh]} /></mesh>
    {box('mv', [0, 0, 0.07], [0.05, hh, 0.03], trim)}{box('mh', [0, hh * 0.08, 0.07], [ww, 0.05, 0.03], trim)}
    {box('sill', [0, -hh / 2 - 0.12, 0.1], [ww + 0.3, 0.09, 0.24], trim)}{box('head', [0, hh / 2 + 0.13, 0.07], [ww + 0.28, 0.1, 0.18], trim)}
    {shutters && [-1, 1].map((s) => <group key={s} position={[s * (ww / 2 + 0.28), 0, 0.01]}>{box('b', [0, 0, 0], [0.36, hh + 0.1, 0.05], shut)}
      {[-0.36, -0.18, 0, 0.18, 0.36].map((k) => box(k, [0, k * hh, 0.04], [0.28, 0.035, 0.02], shut))}</group>)}
  </group>);
  const pz = fz + pd, posts = [-w / 2 + 0.12, -1.3, 0.35, w / 2 - 0.12];
  return (<group position={p} rotation={[0, yaw, 0]}>
    {box('plinth', [0, 0.3, 0], [w + 0.12, 0.6, d + 0.12], plinth)}
    {box('walls', [0, 0.6 + (h - 0.6) / 2, 0], [w, h - 0.6, d], wall)}
    {[-1, 1].map((s) => <mesh key={`g${s}`} geometry={gable} material={wall} position={[s * w / 2, h, 0]} rotation={[0, s * Math.PI / 2, 0]} castShadow receiveShadow />)}
    {/* main roof: closed slabs + tiles on both slopes, ridge, eaves board, gutter */}
    {[-1, 1].map((s) => box(`slab${s}`, [0, h + rh / 2, s * (fz + 0.15) / 2], [w + 0.5, 0.08, Math.hypot(rh, fz + 0.15)], under, s * Math.atan2(rh, fz + 0.15)))}
    <RoofTiles w={w + 0.55} eave={[h + 0.02, fz + 0.3]} ridge={[h + rh + 0.03, 0.04]} seed={5} />
    <RoofTiles w={w + 0.55} eave={[h + 0.02, -fz - 0.3]} ridge={[h + rh + 0.03, -0.04]} seed={9} />
    {box('ridge', [0, h + rh + 0.1, 0], [w + 0.62, 0.14, 0.22], under)}
    {box('eave', [0, h - 0.04, fz + 0.26], [w + 0.55, 0.14, 0.1], trim)}
    {/* chimney */}
    <group position={[w * 0.27, h + rh * 0.35, -0.5]}>
      {box('stack', [0, 1.0, 0], [0.7, 2.2, 0.62], plinth)}{box('cap', [0, 2.16, 0], [0.9, 0.14, 0.82], trim)}
      {[-0.18, 0.18].map((x) => <mesh key={x} position={[x, 2.42, 0]} material={under} castShadow><cylinderGeometry args={[0.09, 0.12, 0.38, 12]} /></mesh>)}
    </group>
    {/* gable-end window + front windows + door */}
    {win(-2.55, 1.9)}{win(2.35, 1.9, 1.15, 1.15)}{win(-0.65, 1.9, 0.72, 1.15, false)}
    <group position={[0.8, 0, fz + 0.03]}>
      {box('df', [0, 1.62, 0], [1.2, 2.2, 0.08], trim)}{box('door', [0, 1.57, 0.05], [0.95, 2.06, 0.06], shut)}
      {[[-0.21, 1.15], [0.21, 1.15], [-0.21, 1.75], [0.21, 1.75]].map(([x, y]) => box(`${x}_${y}`, [x, y, 0.09], [0.3, 0.44, 0.02], deck))}
      <mesh position={[0, 2.3, 0.09]} material={litWin}><planeGeometry args={[0.6, 0.36]} /></mesh>
      <mesh position={[0.32, 1.5, 0.12]} material={BRASS}><sphereGeometry args={[0.045, 12, 8]} /></mesh>
      {[-0.82, 0.82].map((x) => <group key={x} position={[x, 2.05, 0.08]}>{box('c', [0, 0.14, 0], [0.18, 0.05, 0.16], DOORM)}<mesh material={glow}><boxGeometry args={[0.11, 0.2, 0.11]} /></mesh></group>)}
    </group>
    {/* porch: deck, posts, railing + balusters, tiled lean-to roof, steps */}
    {box('deck', [0, 0.5, fz + pd / 2], [w, 0.12, pd], deck)}{box('skirt', [0, 0.22, pz - 0.05], [w, 0.44, 0.08], under)}
    {posts.map((x) => <group key={x}>{box('post', [x, 1.75, pz - 0.12], [0.14, 2.4, 0.14], trim)}{box('cap', [x, 2.9, pz - 0.12], [0.24, 0.1, 0.24], trim)}</group>)}
    {box('beam', [0, 3.0, pz - 0.12], [w, 0.16, 0.12], trim)}
    {box('proof', [0, 3.22, fz + pd / 2 + 0.05], [w + 0.2, 0.07, Math.hypot(0.34, pd + 0.1)], under, Math.atan2(0.34, pd + 0.1))}
    <RoofTiles w={w + 0.25} eave={[3.07, pz + 0.12]} ridge={[3.42, fz + 0.02]} seed={13} />
    {[[-w / 2 + 0.12, -1.3], [1.5, w / 2 - 0.12]].map(([a, b], i) => <group key={`rl${i}`}>
      {box('top', [(a + b) / 2, 1.38, pz - 0.12], [b - a, 0.08, 0.08], trim)}{box('bot', [(a + b) / 2, 0.74, pz - 0.12], [b - a, 0.05, 0.05], trim)}
      {Array.from({length: Math.floor((b - a) / 0.19)}, (_, k) => box(k, [a + 0.15 + k * 0.19, 1.06, pz - 0.12], [0.045, 0.62, 0.045], trim))}
    </group>)}
    {[0, 1, 2].map((k) => box(`st${k}`, [-0.5, 0.44 - k * 0.16, pz + 0.14 + k * 0.27], [1.7, 0.14, 0.3], deck))}
  </group>);
};

// ---------- the car (our own model; local +x = nose, wheels on y = 0) ----------
function extruded(pts: (s: THREE.Shape) => void, depth: number, bevel: number, warp: (v: THREE.Vector3) => void) {
  const s = new THREE.Shape(); pts(s); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 6, curveSegments: 28, steps: 1});
  g.translate(0, 0, -(depth - 2 * bevel) / 2);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); warp(v); p.setXYZ(i, v.x, v.y, v.z); }
  return toCreasedNormals(g, 0.75);
}
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const NightCar: React.FC<{p: V3; yaw: number; color?: string}> = ({p, yaw, color = '#9e1f1c'}) => {
  const G = useMemo(() => {
    const body = extruded((s) => {
      s.moveTo(-2.1, 0.34); s.quadraticCurveTo(-2.2, 0.55, -2.15, 0.8); s.quadraticCurveTo(-2.1, 1.0, -1.85, 1.01); s.lineTo(-1.3, 1.02); s.lineTo(0.85, 0.99);
      s.quadraticCurveTo(1.75, 0.93, 2.02, 0.8); s.quadraticCurveTo(2.2, 0.66, 2.15, 0.45); s.quadraticCurveTo(2.14, 0.28, 1.95, 0.27);
      s.lineTo(1.8, 0.27); s.absarc(1.35, 0.33, 0.44, -0.12, Math.PI + 0.12, false); s.lineTo(-0.9, 0.27); s.absarc(-1.35, 0.33, 0.44, -0.12, Math.PI + 0.12, false); s.lineTo(-2.0, 0.27);
    }, 1.84, 0.13, (v) => { v.z *= 1 - 0.2 * smooth(1.35, 2.25, Math.abs(v.x)) - 0.05 * smooth(0.55, 0.28, v.y); });
    const tumble = (v: THREE.Vector3) => { v.z *= 1 - 0.2 * Math.max(0, (v.y - 1.0) / 0.5); };
    const glass = extruded((s) => { s.moveTo(-1.5, 0.99); s.quadraticCurveTo(-1.15, 1.38, -0.75, 1.47); s.quadraticCurveTo(-0.2, 1.55, 0.18, 1.46); s.quadraticCurveTo(0.55, 1.28, 1.02, 0.98); }, 1.6, 0.07, tumble);
    const roof = extruded((s) => { s.moveTo(-1.03, 1.38); s.quadraticCurveTo(-0.3, 1.69, 0.38, 1.39); s.lineTo(0.24, 1.35); s.quadraticCurveTo(-0.3, 1.45, -0.9, 1.34); }, 1.52, 0.025, tumble);
    return {body, glass, roof};
  }, []);
  const M = useMemo(() => ({
    paint: new THREE.MeshPhysicalMaterial({color, roughness: 0.34, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.1}),
    glass: new THREE.MeshStandardMaterial({color: '#b4d4ee', roughness: 0.04, metalness: 0.5, emissive: '#4a6a94', emissiveIntensity: 0.55, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 1.8}),
    dark: mat({color: '#131416', roughness: 0.7}), tyre: mat({color: '#101011', roughness: 0.85}), chrome: mat({color: '#d9dde2', roughness: 0.18, metalness: 1, envMapIntensity: 1.5}),
    seat: mat({color: '#6a4a34', roughness: 0.75}), plate: mat({color: '#e8e4d4', roughness: 0.4}),
    head: new THREE.MeshBasicMaterial({color: new THREE.Color(5, 4.6, 3.8), toneMapped: true}), tail: new THREE.MeshBasicMaterial({color: new THREE.Color(3.2, 0.12, 0.08), toneMapped: true}),
    amber: new THREE.MeshBasicMaterial({color: new THREE.Color(1.8, 0.8, 0.1), toneMapped: true}),
  }), [color]);
  const box = (key: React.Key, pos: V3, size: V3, m: THREE.Material, rz = 0) => <mesh key={key} position={pos} rotation={[0, 0, rz]} material={m} castShadow receiveShadow><boxGeometry args={size} /></mesh>;
  const wheel = (x: number, s: number) => (<group key={`${x}_${s}`} position={[x, 0.34, s * 0.8]}>
    <mesh material={M.tyre} scale={[1, 1, 1.35]} castShadow receiveShadow><torusGeometry args={[0.255, 0.085, 18, 44]} /></mesh>
    <mesh material={M.dark} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.21, 0.21, 0.14, 32]} /></mesh>
    <mesh position={[0, 0, s * 0.085]} material={M.chrome}><torusGeometry args={[0.2, 0.022, 10, 44]} /></mesh>
    {[0, 1, 2, 3, 4].map((k) => <group key={k} position={[0, 0, s * 0.082]} rotation={[0, 0, (k / 5) * Math.PI * 2 + 0.3]}>{box('s', [0, 0.1, 0], [0.055, 0.19, 0.025], M.chrome)}</group>)}
    <mesh position={[0, 0, s * 0.095]} material={M.chrome} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.055, 0.065, 0.045, 20]} /></mesh>
  </group>);
  return (<group position={p} rotation={[0, yaw, 0]}>
    <mesh geometry={G.body} material={M.paint} castShadow receiveShadow />
    <mesh geometry={G.glass} material={M.glass} renderOrder={3} />
    <mesh geometry={G.roof} material={M.paint} castShadow />
    {[-1, 1].map((s) => <group key={`side${s}`}>
      <Rod a={[1.0, 0.99, s * 0.79]} b={[0.2, 1.46, s * 0.655]} r={0.032} material={M.paint} />
      <Rod a={[-0.28, 0.99, s * 0.8]} b={[-0.3, 1.5, s * 0.645]} r={0.034} material={M.dark} />
      <Rod a={[-1.47, 1.0, s * 0.79]} b={[-0.9, 1.43, s * 0.665]} r={0.055} material={M.paint} />
      <Rod a={[-1.48, 1.0, s * 0.805]} b={[1.0, 0.99, s * 0.805]} r={0.016} material={M.chrome} />
      {[-1.1, -0.27, 0.86].map((x) => box(x, [x, 0.66, s * 0.916], [0.012, 0.62, 0.008], M.dark))}
      {[-0.55, 0.35].map((x) => box(`h${x}`, [x, 0.86, s * 0.925], [0.19, 0.035, 0.025], M.chrome))}
      {box('sill', [0, 0.31, s * 0.86], [1.7, 0.11, 0.08], M.dark)}
      {box('mstalk', [0.92, 1.03, s * 0.9], [0.07, 0.05, 0.16], M.dark)}
      <mesh position={[0.9, 1.09, s * 1.0]} material={M.paint} scale={[0.7, 0.9, 1.15]} castShadow><sphereGeometry args={[0.1, 18, 12]} /></mesh>
    </group>)}
    {/* cabin interior + dark underbody (so the arches do not look hollow) */}
    {box('floor', [-0.15, 0.5, 0], [1.6, 0.4, 1.4], M.dark)}
    {[-0.36, 0.36].map((z) => <group key={z}>{box('fs', [-0.05, 1.12, z], [0.14, 0.38, 0.42], M.seat, 0.18)}{box('hr', [-0.11, 1.35, z], [0.1, 0.14, 0.24], M.seat, 0.18)}</group>)}
    {box('rear', [-0.85, 1.07, 0], [0.18, 0.3, 1.2], M.seat, 0.25)}{box('dash', [0.72, 1.0, 0], [0.3, 0.12, 1.4], M.dark)}
    <mesh position={[0.5, 1.1, -0.36]} rotation={[0, Math.PI / 2, 0]} material={M.dark}><torusGeometry args={[0.14, 0.022, 8, 28]} /></mesh>
    {[1.35, -1.35].map((x) => [-1, 1].map((s) => wheel(x, s)))}
    {/* nose: round headlights in chrome bezels, grille, bumper, indicators; tail: lamps, bumper */}
    {[-0.52, 0.52].map((z) => <group key={`hl${z}`} position={[2.13, 0.66, z]}>
      <mesh rotation={[0, Math.PI / 2, 0]} material={M.chrome}><torusGeometry args={[0.125, 0.028, 10, 32]} /></mesh>
      <mesh scale={[0.4, 1, 1]} material={M.head}><sphereGeometry args={[0.112, 22, 16]} /></mesh>
    </group>)}
    {box('grille', [2.14, 0.62, 0], [0.04, 0.22, 0.66], M.dark)}
    {[0.55, 0.61, 0.67].map((y) => box(y, [2.17, y, 0], [0.02, 0.022, 0.62], M.chrome))}
    {[[2.13, 1], [-2.14, -1]].map(([x]) => <mesh key={`b${x}`} position={[x, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.chrome} castShadow><capsuleGeometry args={[0.065, 1.36, 8, 16]} /></mesh>)}
    {[-0.72, 0.72].map((z) => box(`ind${z}`, [2.07, 0.5, z], [0.06, 0.07, 0.13], M.amber))}
    {[-0.6, 0.6].map((z) => <mesh key={`tl${z}`} position={[-2.16, 0.78, z]} material={M.tail} scale={[0.35, 0.8, 1.7]}><sphereGeometry args={[0.1, 18, 12]} /></mesh>)}
    {box('plateF', [2.2, 0.42, 0], [0.015, 0.11, 0.42], M.plate)}{box('plateR', [-2.22, 0.55, 0], [0.015, 0.12, 0.42], M.plate)}
  </group>);
};
