// STORY props for Short #5: golden AAirpass, boarding passes (fan + deterministic burst), tray table, footrest, and the 1987
// office kit (CRT, push-button phone, ledgers, cash drawer, easels, cash chart). Every pose is a parameter of the frame.
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {drawPlaque, INK} from '../../engine/look/draw';
import {lazy, paint, label, flat, textured, B, brassM, chromeM, seeded} from '../03_dollar_coin/props';
import type {V3} from '../../engine/core/clock';
import {RIGHT, TOWARD, AZ, TRAY_P, TRAY_TOP, PASS_W, PASS_H} from './layout';

const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 24), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(1, 20, 14), torus = new THREE.TorusGeometry(1, 0.28, 8, 18);
const ring = new THREE.RingGeometry(0.82, 1, 48);
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
const back = (x: number) => { x = cl(x); return 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); };

// ---------- glow (additive) ----------
const glowArt = () => paint(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const raysArt = () => paint(512, 512, (g) => {
  g.translate(256, 256);
  for (let i = 0; i < 14; i++) { g.rotate(Math.PI / 7); const r = g.createLinearGradient(0, 0, 256, 0); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, -26); g.lineTo(256, 26); g.closePath(); g.fill(); }
});
const addM = (k: string, map: () => THREE.Texture, color: string) => lazy(k, () => new THREE.MeshBasicMaterial({map: map(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide}));
export const Glow: React.FC<{p: V3; s: number; a: number; ry?: number; rays?: number; k: string}> = ({p, s, a, ry = 0, rays, k}) => {
  const m = addM('glow' + k, rays === undefined ? glowArt : raysArt, '#ffc64a'); m.opacity = a;
  return a > 0.005 ? <mesh geometry={plane} material={m} position={p} rotation={[0, ry, rays ?? 0]} scale={s} /> : null;
};

// ---------- the golden AAirpass ----------
const passArt = () => paint(1024, 646, (g) => {
  const gr = g.createLinearGradient(0, 0, 1024, 646); gr.addColorStop(0, '#ffe27a'); gr.addColorStop(0.35, '#f6bd2c'); gr.addColorStop(0.55, '#fff0b0'); gr.addColorStop(0.75, '#eaa91c'); gr.addColorStop(1, '#ffd55c');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 646);
  g.strokeStyle = '#7a4c06'; g.lineWidth = 18; g.strokeRect(22, 22, 980, 602); g.lineWidth = 5; g.strokeRect(52, 52, 920, 542);
  label(g, 'AAirpass', 512, 190, 188, '#3a2204', 880);
  g.fillStyle = '#3a2204'; g.fillRect(92, 304, 840, 12);
  label(g, 'LIFETIME · UNLIMITED', 512, 404, 70, '#3a2204', 860);
  label(g, '★  FIRST CLASS  ★', 512, 522, 76, '#8a2a10', 820);
});
/** gold card, text face +z, centre at the group origin */
export const GoldPass: React.FC<{w?: number}> = ({w = PASS_W}) => {
  const h = w * PASS_H / PASS_W, edge = flat('passEdge', '#a8740c'), face = textured('passFace', passArt, {emissive: '#241802'});
  return (<group>
    <B m={edge} s={[w, h, 0.016]} />
    <mesh geometry={plane} material={face} position={[0, 0, 0.0095]} scale={[w * 0.975, h * 0.96, 1]} />
  </group>);
};

// ---------- tray table + footrest (grounded: base on the floor, stem, top) ----------
export const TrayTable: React.FC = () => {
  const brass = brassM(), wood = flat('trWood', '#6a3a1e'), linen = flat('trLinen', '#f3ead4');
  return (<group position={[TRAY_P[0], 0, TRAY_P[2]]} rotation={[0, AZ * Math.PI / 180, 0]}>
    <B m={brass} g={cyl} p={[0, 0.018, 0]} s={[0.17, 0.036, 0.17]} />
    <B m={brass} g={cyl} p={[0, (TRAY_TOP - 0.04) / 2, 0]} s={[0.028, TRAY_TOP - 0.04, 0.028]} />
    <B m={wood} p={[0, TRAY_TOP - 0.024, 0]} s={[0.52, 0.04, 0.32]} />
    <B m={linen} p={[0, TRAY_TOP - 0.001, 0]} s={[0.47, 0.008, 0.28]} />
    <B m={brass} p={[0, TRAY_TOP + 0.014, -0.045]} s={[0.2, 0.022, 0.03]} />
  </group>);
};
export const Footrest: React.FC<{p: V3; ry: number; top: number}> = ({p, ry, top}) => {
  const leather = flat('ftLeather', '#7a2f2a'), wood = flat('ftWood', '#4a2a16');
  return (<group position={p} rotation={[0, ry, 0]}>
    <B m={leather} p={[0, top - 0.05, 0]} s={[0.5, 0.1, 0.32]} />
    <B m={wood} p={[0, (top - 0.1) / 2, 0]} s={[0.42, top - 0.1, 0.24]} />
    <B m={wood} p={[0, 0.012, 0]} s={[0.52, 0.024, 0.34]} />
  </group>);
};

/** the AAirpass slamming onto the tray: falls from frame `from`, hits at `land`, squashes, ring + sparks */
export const PassSlam: React.FC<{f: number; from: number; land: number; p: V3}> = ({f, from, land, p}) => {
  const u = cl((f - from) / (land - from)), air = 1 - u * u, d = f - land;
  const sq = d >= 0 ? 0.24 * Math.exp(-d / 4) * Math.cos(d * 0.9) : 0;
  const ry = AZ * Math.PI / 180, y = p[1] + 0.95 * air - sq * PASS_H * 0.5;
  const rm = lazy('slamRing', () => new THREE.MeshBasicMaterial({color: new THREE.Color(2.4, 1.7, 0.5), transparent: true, depthWrite: false, side: THREE.DoubleSide}));
  const ru = cl(d / 13); rm.opacity = d >= 0 ? 0.95 * (1 - ru) : 0;
  const spark = lazy('spark', () => new THREE.MeshBasicMaterial({color: new THREE.Color(2.6, 1.9, 0.6)}));
  const rnd = seeded(77);
  return (<group>
    <Glow k="passHalo" p={[p[0] - TOWARD[0] * 0.05, y, p[2] - TOWARD[2] * 0.05]} ry={ry} s={0.86 + 0.05 * Math.sin(f / 5) + (d >= 0 ? 0.5 * Math.exp(-d / 6) : 0)} a={0.28 + (d >= 0 ? 0.35 * Math.exp(-d / 7) : 0)} />
    <group position={[p[0], y, p[2]]} rotation={[0, ry, 0]}>
      <group rotation={[-0.13 - 0.9 * air, 0, 0.55 * air]} scale={[1 + sq, 1 - sq, 1]}><GoldPass /></group>
    </group>
    <pointLight position={[p[0] + TOWARD[0] * 0.25, y + 0.15, p[2] + TOWARD[2] * 0.25]} color="#ffc050" intensity={0.12 + (d >= 0 ? 0.9 * Math.exp(-d / 5) : 0)} distance={2.2} decay={1.6} />
    {d >= 0 && d < 13 && <mesh geometry={ring} material={rm} position={[p[0], TRAY_TOP + 0.012, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={0.12 + 0.55 * Math.sqrt(ru)} />}
    {d >= 0 && d < 18 && Array.from({length: 22}, (_, i) => {
      const a = rnd() * Math.PI * 2, v = 0.5 + rnd() * 1.1, up = 0.4 + rnd() * 1.3, t = d / 30, s = 0.016 * (1 - d / 18);
      return <mesh key={i} geometry={box} material={spark} position={[p[0] + Math.cos(a) * v * t, TRAY_TOP + 0.05 + up * t - 2.2 * t * t, p[2] + Math.sin(a) * v * t]} rotation={[a, d * 0.3, a]} scale={s} />;
    })}
  </group>);
};

// ---------- boarding passes ----------
const boardArt = () => paint(512, 232, (g) => {
  const gr = g.createLinearGradient(0, 0, 512, 232); gr.addColorStop(0, '#ffeaa0'); gr.addColorStop(0.5, '#f4c340'); gr.addColorStop(1, '#ffdd78');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 232); g.fillStyle = '#123a63'; g.fillRect(0, 0, 512, 62);
  label(g, 'BOARDING PASS', 188, 32, 36, '#ffe9a8', 340); label(g, '1A', 450, 32, 40, '#ffe9a8', 90);
  label(g, 'FIRST CLASS', 182, 112, 48, '#4a2c04', 320); label(g, 'LIFETIME  ✈', 182, 178, 32, '#8a2a10', 300);
  g.strokeStyle = '#7a4c06'; g.lineWidth = 5; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(374, 66); g.lineTo(374, 232); g.stroke(); g.setLineDash([]);
  g.fillStyle = INK; let x = 396; const rnd = seeded(5); while (x < 492) { const w = 3 + rnd() * 6; g.fillRect(x, 92, w, 112); x += w + 4; }
  g.lineWidth = 8; g.strokeStyle = '#7a4c06'; g.strokeRect(4, 4, 504, 224);
});
const boardBackArt = () => paint(256, 116, (g) => { g.fillStyle = '#e8b234'; g.fillRect(0, 0, 256, 116); g.fillStyle = '#123a63'; g.fillRect(0, 44, 256, 20); g.strokeStyle = '#7a4c06'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 110); });
const boardM = () => lazy('boardM', () => lookToon({map: boardArt(), emissive: '#241a04', side: THREE.FrontSide}));
const boardB = () => lazy('boardB', () => lookToon({map: boardBackArt(), emissive: '#4a3608', side: THREE.BackSide}));
/** one pass, 0.3 x 0.136 m: printed front, plain gold back (never mirrored text) */
export const BoardingPass: React.FC<{p: V3; r: V3; s?: number}> = ({p, r, s = 1}) => (
  <group position={p} rotation={[r[0], r[1], r[2], 'YXZ']} scale={[0.3 * s, 0.136 * s, 1]}>
    <mesh geometry={plane} material={boardM()} frustumCulled={false} /><mesh geometry={plane} material={boardB()} frustumCulled={false} />
  </group>
);
const YAW = AZ * Math.PI / 180;
/** hand of passes fanned behind the hero: centre c (world), radius rad; open 0..1 */
export const PassFan: React.FC<{c: V3; rad: number; n?: number; open?: number}> = ({c, rad, n = 13, open = 1}) => (<>
  {Array.from({length: n}, (_, i) => {
    const a = (-118 + 236 * (i / (n - 1))) * Math.PI / 180 * open, x = Math.sin(a) * rad, y = Math.cos(a) * rad * 0.94, d = i * 0.006 + (i % 2) * 0.03;
    return <BoardingPass key={i} p={[c[0] + RIGHT[0] * x + TOWARD[0] * d, c[1] + y, c[2] + RIGHT[2] * x + TOWARD[2] * d]} r={[0, YAW, Math.PI / 2 - a]} s={1.08} />;
  })}
</>);
/** deterministic burst: closed-form drag + gravity per pass, flutter, then it settles flat on the floor */
export const PassBurst: React.FC<{f: number; at: number; o: V3; n?: number}> = ({f, at, o, n = 54}) => {
  if (f < at) return null;
  const rnd = seeded(4211);
  return (<>{Array.from({length: n}, (_, i) => {
    const vr = (rnd() - 0.5) * 4.6, vy = 1.5 + rnd() * 3.4, front = i % 9 === 5 && vr > 0.9;
    const vd = front ? 0.5 + rnd() * 0.5 : -(1.1 + rnd() * 1.0), delay = (i % 18) * 0.7 + (i >= 36 ? 14 + (i % 7) * 3 : 0), ph = rnd() * 6.28, sx = (rnd() - 0.5) * 11, sy = (rnd() - 0.5) * 8, sz = (rnd() - 0.5) * 9, s = 0.8 + rnd() * 0.45;
    const t = (f - at - delay) / 30; if (t < 0) return null;
    const k = 3, term = 0.62, e = (1 - Math.exp(-k * t)) / k, floor = 0.012 + i * 0.0006;
    const r = vr * e + 0.05 * Math.sin(t * 5 + ph), d = vd * e;
    const yRaw = o[1] + (vy + term) * e - term * t, y = Math.max(floor, yRaw), air = cl((yRaw - floor) / 0.3);
    const rx = -Math.PI / 2 * (1 - air) + air * (sx * e + 0.55 * Math.sin(t * 6 + ph));
    return <BoardingPass key={i} p={[o[0] + RIGHT[0] * r + TOWARD[0] * d, y, o[2] + RIGHT[2] * r + TOWARD[2] * d]} r={[rx, YAW + air * sy * e, ph * (1 - air) + air * (ph * 0.3 + sz * e)]} s={s * Math.min(1, 0.3 + t * 8)} />;
  })}</>);
};

// ====================================================================================================================
// 1987 OFFICE
// ====================================================================================================================
const beige = () => flat('of_beige', '#d8cba6');
const beigeD = () => flat('of_beigeD', '#a8997a');
const dark = () => flat('of_dark', '#2a2630');
const crtArt = () => paint(512, 384, (g) => {
  g.fillStyle = '#06200f'; g.fillRect(0, 0, 512, 384);
  const c = '#6dff9a'; label(g, 'CASH LEDGER  1987', 256, 56, 42, c, 460); g.fillStyle = c; g.fillRect(40, 92, 432, 5);
  label(g, 'CASH ........ LOW', 256, 150, 40, c, 440); label(g, 'DEBT ........ HIGH', 256, 214, 40, c, 440); label(g, '> RAISE CASH NOW_', 256, 312, 38, c, 440);
  g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < 384; y += 8) g.fillRect(0, y, 512, 3);
});
/** boxy beige CRT terminal on a swivel foot, with its keyboard in front; p = desk surface */
export const Crt: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => {
  const screen = lazy('crtScreen', () => new THREE.MeshBasicMaterial({map: crtArt(), color: new THREE.Color(1.15, 1.15, 1.15)}));
  return (<group position={p} rotation={[0, ry, 0]}>
    <B m={beigeD()} g={cyl} p={[0, 0.015, -0.05]} s={[0.11, 0.03, 0.11]} />
    <B m={beigeD()} p={[0, 0.048, -0.05]} s={[0.1, 0.045, 0.1]} />
    <B m={beige()} p={[0, 0.235, 0]} s={[0.46, 0.34, 0.2]} />
    <B m={beige()} p={[0, 0.225, -0.17]} s={[0.34, 0.26, 0.16]} />
    <B m={dark()} p={[0, 0.248, 0.102]} s={[0.38, 0.265, 0.006]} sh={false} />
    <B m={screen} g={plane} p={[0, 0.248, 0.1065]} s={[0.35, 0.24, 1]} sh={false} />
    <B m={dark()} p={[0.16, 0.092, 0.103]} s={[0.04, 0.012, 0.006]} sh={false} />
    <group position={[0.02, 0, 0.3]}>
      <B m={beige()} p={[0, 0.018, 0]} s={[0.4, 0.035, 0.14]} />
      {Array.from({length: 4}, (_, r) => Array.from({length: 11}, (_, c) => <B key={r + ':' + c} m={r === 0 && c % 4 === 0 ? dark() : beigeD()} p={[-0.17 + c * 0.034, 0.043, -0.045 + r * 0.03]} s={[0.026, 0.016, 0.022]} sh={false} />))}
    </group>
  </group>);
};
/** push-button desk phone with handset and coiled cord */
export const Phone: React.FC<{p: V3; ry?: number; ring?: number}> = ({p, ry = 0, ring: r = 0}) => {
  const body = flat('ph_body', '#b5322a'), key = flat('ph_key', '#f6efdc');
  return (<group position={p} rotation={[0, ry, 0]} scale={1.15}>
    <B m={body} p={[0, 0.035, 0]} s={[0.26, 0.07, 0.22]} />
    <B m={body} p={[0, 0.082, -0.065]} s={[0.24, 0.03, 0.07]} />
    {Array.from({length: 4}, (_, a) => Array.from({length: 3}, (_, b) => <B key={a + ':' + b} m={key} p={[0.005 + (b - 1) * 0.042, 0.077, -0.005 + a * 0.032]} s={[0.028, 0.016, 0.022]} sh={false} />))}
    <group position={[0, 0.125 + r, -0.065]}>
      <B m={body} p={[0, 0, 0]} s={[0.26, 0.034, 0.045]} />
      {[-1, 1].map((k) => <B key={k} m={body} g={cyl} p={[k * 0.115, -0.012, 0]} s={[0.044, 0.045, 0.044]} />)}
    </group>
    {Array.from({length: 9}, (_, i) => <mesh key={i} geometry={torus} material={dark()} position={[-0.145 - 0.012 * Math.sin(i * 0.5), 0.016, -0.05 + i * 0.019]} scale={0.012} />)}
  </group>);
};
const pageArt = () => paint(512, 360, (g) => {
  g.fillStyle = '#f4ecd2'; g.fillRect(0, 0, 512, 360); g.strokeStyle = 'rgba(40,110,80,.55)'; g.lineWidth = 3;
  for (let y = 54; y < 350; y += 30) { g.beginPath(); g.moveTo(14, y); g.lineTo(498, y); g.stroke(); }
  g.strokeStyle = 'rgba(190,40,30,.7)'; for (const x of [150, 214, 406, 462]) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, 350); g.stroke(); }
  g.fillStyle = '#2a1c10'; g.fillRect(254, 0, 5, 360); const rnd = seeded(88);
  for (let y = 74; y < 340; y += 30) { g.fillStyle = '#3a3048'; g.fillRect(24, y - 8, 50 + rnd() * 70, 7); g.fillRect(280, y - 8, 50 + rnd() * 70, 7); g.fillStyle = '#b2231c'; g.fillRect(164, y - 8, 30 + rnd() * 18, 7); g.fillRect(418, y - 8, 28 + rnd() * 14, 7); }
});
/** an open ledger beside a stack of bound ones */
export const Ledgers: React.FC<{p: V3}> = ({p}) => {
  const page = textured('lg_page', pageArt), cover = flat('lg_cover', '#1f5a44'), cover2 = flat('lg_cover2', '#7a2630'), paper = flat('lg_paper', '#efe5c8');
  return (<group position={p}>
    <B m={cover} p={[0, 0.011, 0]} s={[0.4, 0.022, 0.27]} />
    <B m={page} g={plane} p={[0, 0.0245, 0]} r={[-Math.PI / 2, 0, 0]} s={[0.37, 0.25, 1]} sh={false} />
    <group position={[-0.34, 0, -0.07]}>
      {[[cover2, 0], [cover, 1], [cover2, 2]].map(([m, i]: any) => <group key={i} position={[0, i * 0.052, 0]} rotation={[0, 0.14 * (i - 1), 0]}>
        <B m={m} p={[0, 0.026, 0]} s={[0.24, 0.05, 0.18]} /><B m={paper} p={[0.008, 0.026, 0.008]} s={[0.23, 0.032, 0.172]} sh={false} />
      </group>)}
    </group>
  </group>);
};
const emptyArt = () => paint(256, 96, (g) => { g.fillStyle = '#f6efdc'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#b2231c'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 84); label(g, '$0.00', 128, 52, 56, '#b2231c', 220); });
/** steel cash box whose drawer slides out toward +z: nothing in it but a moth */
export const CashDrawer: React.FC<{p: V3; open: number; f: number; since: number}> = ({p, open, f, since}) => {
  const steel = flat('cd_steel', '#6d7688'), inside = flat('cd_in', '#232733'), div = flat('cd_div', '#8c94a4'), wing = lazy('cd_wing', () => new THREE.MeshBasicMaterial({color: '#e9dcc0', side: THREE.DoubleSide}));
  const tag = textured('cd_tag', emptyArt, {emissive: '#2a2418'}), out = 0.2 * open, t = (f - since) / 30;
  return (<group position={p}>
    <B m={steel} p={[0, 0.115, -0.04]} s={[0.4, 0.045, 0.22]} />
    {[-1, 1].map((k) => <B key={k} m={steel} p={[k * 0.188, 0.047, -0.04]} s={[0.024, 0.092, 0.22]} />)}
    <B m={steel} p={[0, 0.047, -0.138]} s={[0.35, 0.092, 0.024]} />
    <B m={brassM()} g={sph} p={[0, 0.15, -0.04]} s={[0.025, 0.016, 0.025]} />
    <group position={[0, 0, out]}>
      <B m={inside} p={[0, 0.012, -0.03]} s={[0.34, 0.022, 0.2]} />
      {[-0.168, -0.056, 0.056, 0.168].map((x) => <B key={x} m={div} p={[x, 0.042, -0.03]} s={[0.008, 0.04, 0.2]} sh={false} />)}
      <B m={steel} p={[0, 0.047, 0.083]} s={[0.35, 0.092, 0.024]} />
      <B m={tag} g={plane} p={[0, 0.047, 0.097]} s={[0.16, 0.062, 1]} sh={false} />
    </group>
    {t > 0 && t < 1.4 && <group position={[0.06 + 0.1 * Math.sin(t * 7), 0.08 + 0.34 * t, 0.12 + 0.05 * Math.cos(t * 9)]}>
      {[-1, 1].map((k) => <mesh key={k} geometry={plane} material={wing} position={[k * 0.018, 0, 0]} rotation={[0, k * (0.2 + 1.0 * Math.abs(Math.sin(f * 1.4))), k * 0.3]} scale={[0.036, 0.026, 1]} />)}
    </group>}
  </group>);
};
/** wooden easel: two front legs + back leg on the floor, ledge, board of size w x h centred at height y (picture faces +z) */
export const Easel: React.FC<{p: V3; ry?: number; w: number; h: number; y: number; face: THREE.Material; children?: React.ReactNode}> = ({p, ry = 0, w, h, y, face, children}) => {
  const wood = flat('es_wood', '#6a3d22'), top = y + h / 2;
  return (<group position={p} rotation={[0, ry, 0]}>
    {[-1, 1].map((k) => <B key={k} m={wood} p={[k * (w / 2 - 0.09), top / 2, -0.05]} s={[0.045, top, 0.045]} />)}
    <B m={wood} p={[0, top * 0.46, -0.28]} r={[0.42, 0, 0]} s={[0.045, top * 1.0, 0.045]} />
    <B m={wood} p={[0, y - h / 2 - 0.025, 0.02]} s={[w + 0.08, 0.05, 0.1]} />
    <group position={[0, y, 0]}>
      <B m={wood} s={[w + 0.06, h + 0.04, 0.04]} />
      <mesh geometry={plane} material={face} position={[0, 0, 0.023]} scale={[w, h, 1]} />
      {children}
    </group>
  </group>);
};
const fileArt = () => paint(640, 760, (g) => {
  g.fillStyle = '#f2e6c4'; g.fillRect(0, 0, 640, 760); g.fillStyle = '#123a63'; g.fillRect(0, 0, 640, 130); label(g, 'PASSENGER FILE', 320, 68, 62, '#ffe9a8', 580);
  g.fillStyle = '#cfe0ea'; g.fillRect(180, 162, 280, 270); g.strokeStyle = INK; g.lineWidth = 9; g.strokeRect(180, 162, 280, 270);
  g.fillStyle = '#17785a'; g.beginPath(); g.ellipse(320, 432, 118, 92, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#eec7a6'; g.beginPath(); g.arc(320, 282, 78, 0, 7); g.fill();
  g.fillStyle = '#3b2418'; g.beginPath(); g.ellipse(320, 220, 86, 36, 0, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 7; for (const x of [290, 350]) { g.beginPath(); g.arc(x, 280, 23, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(313, 280); g.lineTo(327, 280); g.stroke(); g.beginPath(); g.arc(320, 310, 30, 0.35, 2.8); g.stroke();
  label(g, 'S. ROTHSTEIN', 320, 492, 60, INK, 560); label(g, 'FLIGHTS: 10,000+', 320, 580, 52, INK, 560); label(g, 'FARE PAID:  ONCE', 320, 658, 46, '#7a4c06', 560);
});
const bannedArt = () => paint(640, 240, (g) => {
  g.clearRect(0, 0, 640, 240); g.fillStyle = 'rgba(255,240,230,.9)'; g.fillRect(10, 10, 620, 220);
  g.strokeStyle = '#c4160c'; g.lineWidth = 18; g.strokeRect(16, 16, 608, 208); g.lineWidth = 6; g.strokeRect(40, 40, 560, 160); label(g, 'BANNED', 320, 126, 128, '#c4160c', 530);
});
/** passenger file on an easel; a rubber stamp slams "BANNED" across it at frame `at` */
export const FileBoard: React.FC<{p: V3; ry?: number; f: number; at: number}> = ({p, ry = 0, f, at}) => {
  const face = textured('fb_face', fileArt, {emissive: '#2a2418'}), mark = lazy('fb_mark', () => new THREE.MeshBasicMaterial({map: bannedArt(), transparent: true, depthWrite: false, color: new THREE.Color(1, 1, 1)}));
  const d = f - at, wood = flat('fb_wood', '#8a4a24'), rubber = flat('fb_rubber', '#c4160c');
  const approach = cl((d + 9) / 9), lift = sm(cl((d - 1) / 5)), zS = d < 0 ? 0.62 * (1 - approach * approach) + 0.05 : 0.05 + 0.5 * lift;
  return (<Easel p={p} ry={ry} w={0.8} h={0.95} y={1.0} face={face}>
    {d >= 0 && <mesh geometry={plane} material={mark} position={[0, -0.1, 0.036]} rotation={[0, 0, 0.2]} scale={[0.76 * (1 + 0.28 * Math.exp(-d / 2.5)), 0.285 * (1 + 0.28 * Math.exp(-d / 2.5)), 1]} renderOrder={3} />}
    {d > -9 && d < 7 && <group position={[0.55 * lift, -0.1 + 0.2 * lift - 0.1 * (1 - approach), zS]} rotation={[0, 0, 0.2]}>
      <B m={rubber} p={[0, 0, 0]} s={[0.56, 0.2, 0.04]} />
      <B m={wood} p={[0, 0, 0.05]} s={[0.6, 0.23, 0.06]} />
      <B m={wood} g={cyl} p={[0, 0, 0.14]} r={[Math.PI / 2, 0, 0]} s={[0.035, 0.14, 0.035]} />
      <B m={wood} g={sph} p={[0, 0, 0.23]} s={[0.07, 0.07, 0.06]} />
    </group>}
  </Easel>);
};
const chartArt = () => paint(640, 512, (g) => {
  g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, 640, 512); g.fillStyle = '#b2231c'; g.fillRect(0, 0, 640, 100); label(g, 'CASH ON HAND', 320, 53, 58, '#fff4e0', 580);
  g.strokeStyle = 'rgba(40,60,90,.22)'; g.lineWidth = 3; for (let y = 150; y <= 440; y += 58) { g.beginPath(); g.moveTo(70, y); g.lineTo(610, y); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(70, 124); g.lineTo(70, 442); g.lineTo(612, 442); g.stroke();
  label(g, '$', 36, 150, 46, INK); label(g, '0', 36, 438, 40, INK); label(g, '1985', 150, 478, 32, INK); label(g, '1986', 340, 478, 32, INK); label(g, '1987', 540, 478, 32, '#b2231c');
});
const CHART: [number, number][] = [[-0.36, 0.17], [-0.23, 0.2], [-0.12, 0.09], [-0.01, 0.12], [0.1, -0.02], [0.19, 0.01], [0.28, -0.17], [0.39, -0.255]];
/** cash-crisis chart on an easel; the red line draws itself and dives with t 0..1 */
export const CashChart: React.FC<{p: V3; ry?: number; t: number}> = ({p, ry = 0, t}) => {
  const face = textured('ch_face', chartArt, {emissive: '#2a2418'}), red = lazy('ch_red', () => new THREE.MeshBasicMaterial({color: new THREE.Color(1.15, 0.06, 0.03)}));
  const n = CHART.length - 1, u = cl(t) * n;
  let tip = CHART[0];
  const segs = CHART.slice(0, n).map((a, i) => {
    const k = cl(u - i); if (k <= 0) return null;
    const b = CHART[i + 1], x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; tip = [x, y];
    return <mesh key={i} geometry={box} material={red} position={[(a[0] + x) / 2, (a[1] + y) / 2 - 0.012, 0.032 + i * 0.0004]} rotation={[0, 0, Math.atan2(y - a[1], x - a[0])]} scale={[Math.hypot(x - a[0], y - a[1]) + 0.014, 0.024, 0.008]} />;
  });
  return (<Easel p={p} ry={ry} w={0.95} h={0.76} y={1.04} face={face}>
    {segs}
    <mesh geometry={sph} material={red} position={[tip[0], tip[1] - 0.012, 0.045]} scale={0.026} />
  </Easel>);
};
/** the pass on the HQ desk: slides across (slide 0..1), then lifts and turns to the camera (rise 0..1) with rays behind */
export const DeskPass: React.FC<{f: number; from: V3; to: V3; up: V3; slide: number; rise: number}> = ({f, from, to, up, slide, rise}) => {
  const s = sm(slide), r = back(rise), q = cl(rise);
  const flatP: V3 = [from[0] + (to[0] - from[0]) * s, from[1], from[2] + (to[2] - from[2]) * s];
  const p: V3 = [flatP[0] + (up[0] - flatP[0]) * r, flatP[1] + (up[1] - flatP[1]) * r, flatP[2] + (up[2] - flatP[2]) * r];
  const w = 0.34 + 0.22 * r;
  return (<>
    {q > 0 && <>
      <Glow k="rays" p={[p[0], p[1], p[2] - 0.06]} s={1.7 * r} a={0.32 * q} rays={f * 0.012} />
      <Glow k="revHalo" p={[p[0], p[1], p[2] - 0.045]} s={1.0 * r} a={0.28 * q} />
      <pointLight position={[p[0], p[1] + 0.1, p[2] + 0.3]} color="#ffc050" intensity={0.5 * q} distance={2.6} decay={1.6} />
    </>}
    <group position={p} rotation={[-Math.PI / 2 * (1 - cl(r)), (1 - q) * 0 + 0.16 * Math.sin(q * Math.PI * 2) * (1 - q), 0]}><GoldPass w={w} /></group>
  </>);
};
export {drawPlaque, chromeM};
