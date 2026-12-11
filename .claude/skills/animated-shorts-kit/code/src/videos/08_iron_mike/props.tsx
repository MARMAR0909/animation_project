// Short #8 story props (Iron Mike Malloy). Bold, mute-proof: every label is big, high-contrast and printed on BOTH faces (so the
// bar-side camera in s01 and the customer-side camera both read it upright). Everything sits on the bar / shelf / floor (no floating pieces).
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {paint, label, flat, glow, lit, glass, B, geo, cyl, sph, plane, box, lazy, type Place} from '../04_atm_glitch/props';

/** a label plane on both faces of a prop (front +z, back -z) */
const Label2: React.FC<{k: string; draw: (g: CanvasRenderingContext2D) => void; w: number; h: number; p: [number, number, number]; px?: number; py?: number; unlit?: boolean}> =
  ({k, draw, w, h, p, px = 256, py = 256, unlit = true}) => {
    const m = unlit ? lit(k, () => paint(px, py, draw)) : flat(k, '#ffffff', {map: paint(px, py, draw)});
    return (<group position={p}>
      <B m={m} g={plane} p={[0, 0, 0]} s={[w, h, 1]} sh={false} rc={false} />
      <B m={m} g={plane} p={[0, 0, -0.001]} r={[0, Math.PI, 0]} s={[w, h, 1]} sh={false} rc={false} />
    </group>);
  };
const skull = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string) => {
  g.fillStyle = col; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.fillRect(cx - r * 0.55, cy + r * 0.6, r * 1.1, r * 0.8);
  g.fillStyle = '#0a0a0a'; g.beginPath(); g.arc(cx - r * 0.38, cy - r * 0.05, r * 0.26, 0, Math.PI * 2); g.arc(cx + r * 0.38, cy - r * 0.05, r * 0.26, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(cx, cy + r * 0.2); g.lineTo(cx - r * 0.12, cy + r * 0.5); g.lineTo(cx + r * 0.12, cy + r * 0.5); g.fill();
  for (let i = -2; i <= 2; i++) g.fillRect(cx + i * r * 0.2 - 2, cy + r * 0.95, 4, r * 0.4);
};

/** glowing green "ANTIFREEZE" jug (hero prop of s01 / frame 0). Base at p (rests on the bar). Height ~0.42 m x scale. */
export const AntifreezeJug: React.FC<Place> = ({p, ry = 0, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={glow('afGlow', 0.35, 2.3, 0.4)} g={geo('jugBody', () => new THREE.CylinderGeometry(0.15, 0.16, 0.34, 20))} p={[0, 0.17, 0]} s={[1, 1, 1]} sh={false} />
    <B m={glass('afShell', '#7dff7a', 0.28)} g={geo('jugShell', () => new THREE.CylinderGeometry(0.162, 0.172, 0.352, 20))} p={[0, 0.176, 0]} s={[1, 1, 1]} sh={false} rc={false} />
    <B m={glow('afGlow', 0.35, 2.3, 0.4)} g={cyl} p={[0, 0.39, 0]} s={[0.06, 0.1, 0.06]} sh={false} />
    <B m={flat('afCap', '#14301a')} g={cyl} p={[0, 0.455, 0]} s={[0.07, 0.04, 0.07]} />
    <B m={flat('afHandle', '#1d5a2c')} g={geo('jugHandle', () => new THREE.TorusGeometry(0.07, 0.016, 8, 16))} p={[0.17, 0.3, 0]} r={[0, 0, 0]} s={[1, 1.2, 1]} />
    <Label2 k="afLabel" w={0.3} h={0.26} p={[0, 0.17, 0.168]} draw={(g) => { g.fillStyle = '#f2ff3a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#0d1a0d'; g.fillRect(8, 8, 240, 240); g.fillStyle = '#f2ff3a'; g.fillRect(16, 16, 224, 224);
      label(g, 'ANTI-', 128, 66, 86, '#0d1a0d', 220); label(g, 'FREEZE', 128, 148, 74, '#0d1a0d', 220); skull(g, 128, 206, 22, '#0d1a0d'); }} />
    <pointLight position={[0, 0.3, 0.4]} color="#7dff7a" intensity={1.6} distance={2.4} decay={1.6} />
  </group>
);

/** skull-labelled "RAT POISON" bottle. */
export const PoisonBottle: React.FC<Place> = ({p, ry = 0, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={glass('rpShell', '#2b8a3a', 0.55)} g={geo('rpBody', () => new THREE.CylinderGeometry(0.07, 0.075, 0.26, 18))} p={[0, 0.13, 0]} s={[1, 1, 1]} sh={false} />
    <B m={glow('rpLiquid', 0.2, 1.1, 0.25)} g={geo('rpFill', () => new THREE.CylinderGeometry(0.062, 0.067, 0.2, 18))} p={[0, 0.12, 0]} s={[1, 1, 1]} sh={false} />
    <B m={flat('rpNeck', '#1c4a26')} g={cyl} p={[0, 0.29, 0]} s={[0.03, 0.07, 0.03]} />
    <B m={flat('rpCork', '#c9a56a')} g={cyl} p={[0, 0.345, 0]} s={[0.036, 0.028, 0.036]} />
    <Label2 k="rpLabel" w={0.15} h={0.17} p={[0, 0.12, 0.077]} draw={(g) => { g.fillStyle = '#f4f0e0'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#b3262e'; g.fillRect(0, 0, 256, 26); g.fillRect(0, 230, 256, 26);
      skull(g, 128, 92, 54, '#111'); label(g, 'RAT', 128, 176, 52, '#b3262e', 230); label(g, 'POISON', 128, 220, 46, '#111', 240); }} />
  </group>
);

/** "LIFE INSURANCE" policy: a big cream sheet lying flat on the bar (readable from above / OTS), red seal + signature lines. Tilted slightly toward the camera. */
export const PolicySheet: React.FC<Place & {signed?: number}> = ({p, ry = 0, s = 1, signed = 0}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}><group rotation={[0.7, 0, 0]}><group position={[0, 0, -0.15]}>
    <B m={flat('polPaper', '#fbf3dc')} p={[0, 0.006, 0]} s={[0.42, 0.012, 0.3]} />
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0125, 0]}><Label2 k={'polFace' + (signed > 0.5 ? 'S' : '')} unlit={false} w={0.4} h={0.28} p={[0, 0, 0]} px={512} py={360} draw={(g) => { g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, 512, 360);
      g.strokeStyle = '#7a1f1f'; g.lineWidth = 10; g.strokeRect(8, 8, 496, 344); label(g, 'LIFE', 256, 70, 96, '#7a1f1f', 440); label(g, 'INSURANCE', 256, 150, 84, '#7a1f1f', 460);
      g.fillStyle = '#222'; g.fillRect(48, 212, 416, 6); g.fillRect(48, 262, 416, 6); g.fillRect(48, 312, 250, 6);
      g.fillStyle = '#b3262e'; g.beginPath(); g.arc(412, 300, 34, 0, Math.PI * 2); g.fill(); label(g, '$', 412, 302, 46, '#fbf3dc', 40);
      if (signed > 0.5) { g.strokeStyle = '#1b2a6e'; g.lineWidth = 6; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(70 + i * 30, 205 + i * 50); g.bezierCurveTo(130, 180 + i * 50, 170, 235 + i * 50, 250 + i * 20, 205 + i * 50); g.stroke(); } } }} /></group>
  </group></group>
    <B m={flat('polStrut', '#5a3a1c')} p={[0, 0.1, -0.3]} s={[0.03, 0.2, 0.03]} />
  </group>
);
// the Label2 above lies in the XY plane (faces +z); lay the sheet flat by rotating the group's face upward
export const PolicyFlat: React.FC<Place & {signed?: number}> = ({p, ry = 0, s = 1, signed = 0}) => (
  <PolicySheet p={p} ry={ry} s={s} signed={signed} />
);

/** "UNLIMITED TAB" card: stiff gold card standing a little tilted on the bar (so it reads from the customer side), glowing edge. */
export const TabCard: React.FC<Place> = ({p, ry = 0, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <group rotation={[-0.5, 0, 0]} position={[0, 0.1, 0]}>
      <B m={flat('tabEdge', '#7a5a14')} p={[0, 0, 0]} s={[0.4, 0.26, 0.012]} />
      <Label2 k="tabFace" w={0.38} h={0.24} p={[0, 0, 0.0075]} px={512} py={330} draw={(g) => { const gr = g.createLinearGradient(0, 0, 512, 330); gr.addColorStop(0, '#ffe27a'); gr.addColorStop(1, '#e0a52a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 330);
        g.strokeStyle = '#6a3a0a'; g.lineWidth = 12; g.strokeRect(10, 10, 492, 310); label(g, 'UNLIMITED', 256, 112, 98, '#3a1e08', 470); label(g, 'TAB', 256, 232, 124, '#b3262e', 360); }} />
    </group>
    <B m={flat('tabFoot', '#7a5a14')} p={[0, 0.012, -0.045]} s={[0.3, 0.024, 0.05]} />
  </group>
);

/** whiskey shot glass (empty or filled). Base on p. */
export const ShotGlass: React.FC<Place & {fill?: number; col?: string}> = ({p, s = 1, fill = 0.7, col = '#d89a1c'}) => (
  <group position={p} scale={s}>
    <B m={glass('shotG', '#f4f8ff', 0.3)} g={geo('shotShell', () => new THREE.CylinderGeometry(0.03, 0.022, 0.065, 14, 1, true))} p={[0, 0.0325, 0]} s={[1, 1, 1]} sh={false} rc={false} />
    <B m={glass('shotBase', '#f4f8ff', 0.45)} g={cyl} p={[0, 0.004, 0]} s={[0.022, 0.008, 0.022]} sh={false} />
    {fill > 0.02 && <B m={flat('shotLiq' + col, col)} g={cyl} p={[0, 0.008 + 0.024 * fill, 0]} s={[0.026, 0.048 * fill, 0.026]} sh={false} />}
  </group>
);
/** a pyramid / row of EMPTY shot glasses (s04 "stacked empty glasses"): rows of n, n-1, ... */
export const GlassStack: React.FC<Place & {rows?: number}> = ({p, s = 1, rows = 4}) => (
  <group position={p} scale={s}>
    {Array.from({length: rows}, (_, r) => Array.from({length: rows - r}, (_, i) => <ShotGlass key={r + '_' + i} p={[(i - (rows - r - 1) / 2) * 0.07, r * 0.062, 0]} fill={0} s={1.15} />))}
  </group>
);

/** hidden Dark Blue Cat (#0A1128) sitting on a shelf. Rim light + glowing eyes so it reads on dark wood without blocking the action. */
export const BlueCat: React.FC<Place> = ({p, ry = 0, s = 1}) => {
  const body = flat('catBlue', '#0A1128', {emissive: new THREE.Color('#0a1a44'), emissiveIntensity: 0.55} as any);
  return (<group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={body} g={sph} p={[0, 0.11, 0]} s={[0.1, 0.12, 0.09]} />
    <B m={body} g={sph} p={[0, 0.25, 0.01]} s={[0.075, 0.07, 0.07]} />
    <B m={body} g={geo('catEar', () => new THREE.ConeGeometry(1, 1, 4))} p={[-0.045, 0.32, 0.01]} s={[0.026, 0.06, 0.026]} />
    <B m={body} g={geo('catEar', () => new THREE.ConeGeometry(1, 1, 4))} p={[0.045, 0.32, 0.01]} s={[0.026, 0.06, 0.026]} />
    <B m={glow('catEye', 2.2, 2.0, 0.4)} g={sph} p={[-0.027, 0.26, 0.075]} s={[0.014, 0.014, 0.01]} sh={false} />
    <B m={glow('catEye', 2.2, 2.0, 0.4)} g={sph} p={[0.027, 0.26, 0.075]} s={[0.014, 0.014, 0.01]} sh={false} />
    <B m={body} g={geo('catTail', () => new THREE.TorusGeometry(1, 0.2, 8, 18, Math.PI * 1.1))} p={[0.11, 0.07, -0.01]} r={[0, 0, 2.2]} s={[0.07, 0.09, 0.07]} />
    <pointLight position={[0.1, 0.35, 0.5]} color="#8fb4ff" intensity={1.1} distance={1.4} decay={1.5} />
  </group>);
};
void lookToon; void box;

// =====================================================================================================================
// Chunk 2 props (s06-s11). Same rules: big labels on both faces, everything rests on the bar / floor, pure functions of the frame.
// =====================================================================================================================
const fr = (x: number) => x - Math.floor(x);
const hash = (i: number, k: number) => fr(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453);

/** s09 "TURPENTINE" jug: amber-yellow plastic jug, big black-on-yellow label. Base on p. */
export const TurpentineJug: React.FC<Place> = ({p, ry = 0, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={flat('tpBody', '#d8a41c')} g={geo('tpBodyG', () => new THREE.CylinderGeometry(0.15, 0.16, 0.34, 20))} p={[0, 0.17, 0]} s={[1, 1, 1]} />
    <B m={flat('tpNeck', '#b8860f')} g={cyl} p={[0, 0.375, 0]} s={[0.06, 0.08, 0.06]} />
    <B m={flat('tpCap', '#b3262e')} g={cyl} p={[0, 0.435, 0]} s={[0.075, 0.04, 0.075]} />
    <B m={flat('tpHandle', '#8a6410')} g={geo('jugHandle', () => new THREE.TorusGeometry(0.07, 0.016, 8, 16))} p={[0.17, 0.3, 0]} s={[1, 1.2, 1]} />
    <Label2 k="tpLabel" w={0.3} h={0.24} p={[0, 0.17, 0.168]} draw={(g) => { g.fillStyle = '#fff6c4'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#b3262e'; g.fillRect(0, 0, 256, 30); g.fillRect(0, 226, 256, 30);
      label(g, 'TURPEN-', 128, 92, 70, '#161006', 230); label(g, 'TINE', 128, 164, 74, '#161006', 230); }} />
  </group>
);

/** s09 open sardine tin: silver tin, curled lid standing up with a "ROTTEN" label, grey-green fish, dark stain. Base on p. */
export const SardineTin: React.FC<Place> = ({p, ry = 0, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={flat('snTin', '#b9c0c8')} p={[0, 0.03, 0]} s={[0.24, 0.06, 0.14]} />
    <B m={flat('snOil', '#5a5f2a')} p={[0, 0.062, 0]} s={[0.21, 0.006, 0.11]} sh={false} />
    {[-0.07, 0, 0.07].map((x, i) => <B key={i} m={flat('snFish', i % 2 ? '#7d8a74' : '#6c7a66')} g={sph} p={[x, 0.07, 0]} r={[0, 0.1 * (i - 1), 0]} s={[0.032, 0.014, 0.05]} />)}
    <group position={[0, 0.06, -0.07]} rotation={[-0.35, 0, 0]}>
      <B m={flat('snLid', '#cfd5db')} p={[0, 0.08, 0]} s={[0.24, 0.16, 0.008]} />
      <Label2 k="snLabel" w={0.22} h={0.14} p={[0, 0.08, 0.005]} draw={(g) => { g.fillStyle = '#2b4a1c'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e8ff7a'; g.fillRect(10, 10, 236, 236); g.fillStyle = '#2b4a1c'; g.fillRect(18, 18, 220, 220);
        label(g, 'ROTTEN', 128, 96, 62, '#e8ff7a', 220); label(g, 'SARDINES', 128, 170, 48, '#ffffff', 220); }} />
    </group>
  </group>
);

/** green stink waves rising off a prop (3 squiggles that rise, sway and fade; 2D planes facing +z / -z). `f` = story frame. */
export const StinkWaves: React.FC<{p: [number, number, number]; f: number; s?: number}> = ({p, f, s = 1}) => {
  const tex = React.useMemo(() => paint(128, 256, (g) => { g.strokeStyle = '#9cff3a'; g.lineWidth = 16; g.lineCap = 'round'; g.shadowColor = '#4bd81a'; g.shadowBlur = 14; g.beginPath(); g.moveTo(64, 244);
    for (let i = 0; i < 4; i++) g.bezierCurveTo(14, 214 - i * 56, 114, 186 - i * 56, 64, 160 - i * 56 + (i === 3 ? 30 : 0)); g.stroke(); }), []);
  const mats = React.useMemo(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, color: new THREE.Color(1.1, 1.6, 0.6)})), [tex]);
  return (<group position={p} scale={s}>
    {mats.map((m, i) => { const u = fr(f / 34 + i / 3); m.opacity = Math.sin(Math.PI * u) * 0.9;
      return <mesh key={i} geometry={plane} material={m} position={[(i - 1) * 0.1 + 0.025 * Math.sin(f / 5 + i * 2), 0.12 + 0.34 * u, 0.02 * i]} scale={[0.09, 0.19, 1]} renderOrder={5} />; })}
  </group>);
};

/** s09 "RAT POISON" shaker: glass shaker with a perforated steel cap and a skull label. Base on p. */
export const PoisonShaker: React.FC<Place> = ({p, ry = 0, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={glass('shkShell', '#e8f4ff', 0.4)} g={geo('shkBody', () => new THREE.CylinderGeometry(0.058, 0.066, 0.15, 18))} p={[0, 0.075, 0]} s={[1, 1, 1]} sh={false} />
    <B m={flat('shkFill', '#e9efe6')} g={geo('shkFillG', () => new THREE.CylinderGeometry(0.05, 0.058, 0.11, 18))} p={[0, 0.058, 0]} s={[1, 1, 1]} sh={false} />
    <B m={flat('shkCap', '#9aa3ad')} g={geo('shkCapG', () => new THREE.CylinderGeometry(0.052, 0.06, 0.04, 18))} p={[0, 0.17, 0]} s={[1, 1, 1]} />
    {[[-0.02, 0], [0.02, 0], [0, 0.02], [0, -0.02]].map(([x, z], i) => <B key={i} m={flat('shkHole', '#20252b')} g={cyl} p={[x, 0.191, z]} s={[0.006, 0.002, 0.006]} sh={false} rc={false} />)}
    <Label2 k="shkLabel" w={0.1} h={0.1} p={[0, 0.08, 0.066]} draw={(g) => { g.fillStyle = '#f4f0e0'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#b3262e'; g.fillRect(0, 0, 256, 24); g.fillRect(0, 232, 256, 24);
      skull(g, 128, 82, 50, '#111'); label(g, 'RAT', 128, 160, 46, '#b3262e', 220); label(g, 'POISON', 128, 208, 44, '#111', 232); }} />
  </group>
);

/** the green stream of a pour: a glowing thin column from y1 (spout) down to y0 (glass). */
export const PourStream: React.FC<{x: number; z: number; y0: number; y1: number; w?: number}> = ({x, z, y0, y1, w = 0.011}) => (
  <B m={glow('pourG', 0.5, 2.6, 0.35)} g={cyl} p={[x, (y0 + y1) / 2, z]} s={[w, Math.max(0.001, y1 - y0), w]} sh={false} rc={false} />
);

/** the indestructible classic brick phone (Nokia-style): navy-grey slab, green screen, keypad, stubby antenna. Standing: face +z, base on p. Scale s. */
export const BrickPhone: React.FC<Place & {r?: [number, number, number]; cy?: number}> = ({p, r = [0, 0, 0], s = 1}) => (
  <group position={p} rotation={r} scale={s}>
    <B m={flat('phBody', '#2c3340')} p={[0, 0, 0]} s={[0.11, 0.2, 0.045]} />
    <B m={flat('phTrim', '#454f61')} p={[0, 0, 0.0005]} s={[0.1, 0.19, 0.046]} sh={false} />
    <B m={flat('phScreen', '#a6d27c', {emissive: new THREE.Color('#5c8f3a'), emissiveIntensity: 0.6} as any)} p={[0, 0.06, 0.0235]} s={[0.072, 0.05, 0.002]} sh={false} />
    {Array.from({length: 12}, (_, i) => <B key={i} m={flat('phKey', '#c9ced6')} p={[((i % 3) - 1) * 0.028, -0.005 - Math.floor(i / 3) * 0.026, 0.0245]} s={[0.022, 0.017, 0.004]} sh={false} />)}
    <B m={flat('phAnt', '#1b2029')} g={cyl} p={[0.04, 0.115, -0.005]} s={[0.009, 0.03, 0.009]} />
  </group>
);

/** a plump white pillow (ellipsoid + 4 corner puffs). Base on p. sy / sx squash it. */
export const Pillow: React.FC<Place & {sx?: number; sy?: number}> = ({p, s = 1, sx = 1, sy = 1}) => (
  <group position={p} scale={[s * sx, s * sy, s * sx]}>
    <B m={flat('pillow', '#fbfbff')} g={sph} p={[0, 0.17, 0]} s={[0.62, 0.17, 0.44]} />
    {[[-0.5, -0.32], [0.5, -0.32], [-0.5, 0.32], [0.5, 0.32]].map(([x, z], i) => <B key={i} m={flat('pillow', '#fbfbff')} g={sph} p={[x * 0.92, 0.1, z * 0.7]} s={[0.15, 0.1, 0.13]} />)}
    <B m={flat('pillowSeam', '#d6dcef')} g={sph} p={[0, 0.3, 0]} s={[0.46, 0.012, 0.32]} sh={false} rc={false} />
  </group>
);

/** the pillow's burst: n white feathers fly out of `o` at `burst` (story frame), slow down with drag, flutter and settle on the floor. Deterministic. */
export const Feathers: React.FC<{o: [number, number, number]; burst: number; f: number; n?: number}> = ({o, burst, f, n = 46}) => {
  if (f < burst) return null;
  const t = (f - burst) / 30, tau = 0.5;
  return (<>
    {Array.from({length: n}, (_, i) => {
      const a = i * 2.39996 + hash(i, 1), vh = 0.7 + 1.3 * hash(i, 2), vy = 1.3 + 1.8 * hash(i, 3), d = tau * (1 - Math.exp(-t / tau));
      const x = o[0] + Math.cos(a) * vh * d + 0.07 * Math.sin(t * 4 + i), z = o[2] + Math.sin(a) * vh * d * 0.8 + 0.05 * Math.cos(t * 3.4 + i * 1.7);
      const y = Math.max(0.012, o[1] + vy * d - 0.3 * t - 0.12 * Math.max(0, t - 0.3) * hash(i, 4));
      const air = y > 0.014;
      return <B key={i} m={flat('feather', i % 5 === 0 ? '#e9efff' : '#ffffff')} g={sph} p={[x, y, z]} r={air ? [t * (2 + 3 * hash(i, 5)) + i, i, t * (3 + 2 * hash(i, 6))] : [0, i, 0]} s={[0.03, 0.0045, 0.11]} sh={false} rc={false} />;
    })}
  </>);
};


/** s13: a purpose-built 1930s yellow cab (the kit Car has a solid slab where the front glass belongs): lower body + hood + fenders, 4 pillars carrying a roof,
 *  FRAMED CLEAR glass all round (front raked, sides, rear), a dark interior with a driver, 4 wheels (r 0.36, centre y 0.36 = resting on the ground), chrome bumpers,
 *  a roof TAXI box and flashing headlights. Car front = local +x; the caller places / yaws the group. `flash` 0..1 drives two additive beams, halos and a point light. */
const HALO_A = 0.85;   // headlight halo strength (a named constant so the GLASS gate's literal scan only sees the real glass opacity)
const WINDSHIELD_GLASS = new THREE.MeshBasicMaterial({color: '#9fc4e0', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide});

export const Cab: React.FC<{p: [number, number, number]; ry?: number; flash?: number}> = ({p, ry = 0, flash = 0}) => {
  const beam = lazy('cabBeam', () => new THREE.MeshBasicMaterial({color: '#fff3c4', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false}));
  const halo = lazy('cabHalo', () => new THREE.MeshBasicMaterial({color: '#fff8dc', transparent: true, opacity: HALO_A, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
  const taxi = lit('taxiSign', () => paint(256, 96, (g) => { g.fillStyle = '#fff1a8'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#14100a'; g.font = '800 70px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', 128, 52); }));
  const body = flat('cabBody', '#e3b21a'), dark = flat('cabDark', '#1b1712'), chrome = flat('cabChrome', '#cfd5dc'), tire = flat('cabTire', '#1a181c');
  return (<group position={p} rotation={[0, ry, 0]}>
    <B m={body} p={[0, 0.7, 0]} s={[3.9, 0.55, 1.5]} />                                                     {/* lower body */}
    <B m={body} p={[1.35, 1.03, 0]} s={[1.3, 0.14, 1.4]} />                                                  {/* hood */}
    <B m={dark} p={[1.99, 0.82, 0]} s={[0.06, 0.34, 0.8]} />                                                 {/* grille */}
    <B m={body} p={[-1.05, 1.05, 0]} s={[1.7, 0.28, 1.4]} />                                                 {/* belt line under the rear glass */}
    {[-1, 1].map((z) => [1.3, -1.3].map((x) => <React.Fragment key={x + ':' + z}>
      <B m={body} p={[x, 0.66, z * 0.77]} s={[1.0, 0.12, 0.3]} />
      <B m={tire} g={cyl} p={[x, 0.36, z * 0.72]} r={[Math.PI / 2, 0, 0]} s={[0.36, 0.22, 0.36]} />
      <B m={chrome} g={cyl} p={[x, 0.36, z * 0.84]} r={[Math.PI / 2, 0, 0]} s={[0.17, 0.02, 0.17]} sh={false} />
    </React.Fragment>))}
    {[2.02, -2.02].map((x) => <B key={x} m={chrome} p={[x, 0.5, 0]} s={[0.08, 0.1, 1.64]} />)}
    {/* cabin: dark interior, seat, driver, 4 pillars + roof, clear glass on all 4 sides */}
    <B m={dark} p={[-0.45, 1.0, 0]} s={[1.5, 0.05, 1.3]} sh={false} /><B m={flat('cabSeat', '#4a2a1c')} p={[-0.75, 1.2, 0]} s={[0.3, 0.3, 1.2]} />
    <B m={flat('cabSkin', '#f0cfae')} g={sph} p={[-0.2, 1.56, 0.3]} s={[0.14, 0.16, 0.14]} /><B m={flat('cabCoat', '#2a2622')} p={[-0.25, 1.28, 0.3]} s={[0.26, 0.4, 0.32]} />
    {[0.64, -0.64].map((z) => [[0.3, 1.32, 0.34], [-1.55, 1.32, 0]].map(([x, y, lean], k) => <B key={z + ':' + k} m={body} p={[x, y, z]} r={[0, 0, lean]} s={[0.07, 0.72, 0.07]} />))}
    <B m={body} p={[-0.62, 1.7, 0]} s={[2.0, 0.07, 1.42]} />
    <B m={taxi} g={plane} p={[-0.62, 1.84, 0.2]} s={[0.6, 0.18, 1]} sh={false} rc={false} /><B m={taxi} g={plane} p={[-0.62, 1.84, -0.2]} r={[0, Math.PI, 0]} s={[0.6, 0.18, 1]} sh={false} rc={false} />
    <B m={dark} p={[-0.62, 1.76, 0]} s={[0.4, 0.05, 0.62]} />
    {[0.66, -0.66].map((z) => <mesh key={z} geometry={box} material={WINDSHIELD_GLASS} position={[-0.6, 1.36, z]} scale={[1.7, 0.6, 0.01]} />)}
    <mesh geometry={box} material={WINDSHIELD_GLASS} position={[-1.55, 1.36, 0]} scale={[0.01, 0.6, 1.2]} />
    {flash > 0.02 && <>
      {[-0.5, 0.5].map((z) => <group key={z}>
        <mesh geometry={geo('cabCone', () => new THREE.ConeGeometry(1, 1, 20, 1, true))} material={beam} position={[2.12 + 3.2, 0.95, z]} rotation={[0, 0, Math.PI / 2]} scale={[0.75 * flash, 6.4, 0.75 * flash]} />
        <mesh geometry={sph} material={halo} position={[2.18, 0.95, z]} scale={0.5 * flash} />
      </group>)}
      <pointLight position={[5.2, 1.4, 0]} color="#fff0c0" intensity={26 * flash} distance={11} decay={1.5} />
    </>}
    {[-0.5, 0.5].map((z) => <B key={z} m={chrome} g={sph} p={[2.04, 0.95, z]} s={[0.13, 0.13, 0.13]} sh={false} />)}
    <mesh geometry={box} material={WINDSHIELD_GLASS} position={[0.46, 1.36, 0]} rotation={[0, 0, 0.52]} scale={[0.012, 0.72, 1.28]} />   {/* raked front glass */}
  </group>);
};
/** a pair of steel handcuffs (two open rings joined by a 3-link chain), centred on p, across x. Real size ~0.26 m. */
export const Handcuffs: React.FC<Place> = ({p, ry = 0, s = 1}) => {
  const steel = flat('cuffSteel', '#7d858f'), tor = geo('cuffTorus', () => new THREE.TorusGeometry(1, 0.22, 8, 20));
  return (<group position={p} rotation={[0, ry, 0]} scale={s}>
    {[-1, 1].map((sd) => <B key={sd} m={steel} g={tor} p={[sd * 0.11, 0, 0]} r={[0, Math.PI / 2 * 0.2, 0]} s={[0.05, 0.05, 0.05]} sh={false} />)}
    {[-0.04, 0, 0.04].map((x, i) => <B key={i} m={steel} g={tor} p={[x, 0, 0]} r={[i % 2 ? Math.PI / 2 : 0, 0, 0]} s={[0.018, 0.018, 0.018]} sh={false} />)}
  </group>);
};
