// STORY props for Short #4. Toon materials + painted canvas textures, metres, y = 0 at each prop's base.
// Rules: every prop rests on something; every painted text faces +z with an upright canvas; poses are pure functions of the
// parameters (stage.ts computes them from the frame number). No canvas / document access at import time (the checkers run in node).
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {INK} from '../../engine/look/draw';
import type {V3} from '../../engine/core/clock';
import {HOUSE, HOUSE_K} from './layout';

const CACHE: Record<string, any> = {};
export const lazy = <T,>(k: string, f: () => T): T => (CACHE[k] ??= f());
export const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 20), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(1, 20, 14), circ = new THREE.CircleGeometry(1, 28);
const FONT = '"Archivo Black", Impact, sans-serif';
export const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
export const label = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col = INK, maxW?: number) => {
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y, maxW);
};
export const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const flat = (color: string) => lazy('flat' + color, () => lookToon({color}));
export const flat2 = (color: string) => lazy('flat2' + color, () => lookToon({color, side: THREE.DoubleSide}));
export const textured = (k: string, f: () => THREE.Texture) => lazy('tex' + k, () => lookToon({map: f()}));
/** toon surface with a repeating painted pattern */
export const pattern = (k: string, base: string, draw: (g: CanvasRenderingContext2D) => void, rx: number, ry: number) => textured(k, () => {
  const t = paint(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); draw(g); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; });
export const glow = (r: number, g: number, b: number) => lazy(`glow${r},${g},${b}`, () => new THREE.MeshBasicMaterial({color: new THREE.Color(r, g, b)}));
export const glass = (color: string, opacity: number) => lazy('glass' + color + opacity, () => new THREE.MeshPhysicalMaterial({color, transparent: true, opacity, roughness: 0.06, metalness: 0.05, clearcoat: 1, depthWrite: false}));
export const geo = (k: string, f: () => THREE.BufferGeometry) => lazy('geo' + k, f);

export const B: React.FC<{m: THREE.Material; p?: V3; s?: V3; r?: V3; g?: THREE.BufferGeometry; sh?: boolean; rc?: boolean}> = ({m, p, s, r, g = box, sh = true, rc = true}) =>
  <mesh geometry={g} material={m} position={p} scale={s} rotation={r} castShadow={sh} receiveShadow={rc} />;
export type Place = {p: V3; ry?: number; s?: number};
/** a thin rod between two points */
export const Rod: React.FC<{a: V3; b: V3; r: number; m: THREE.Material; sh?: boolean}> = ({a, b, r, m, sh = true}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return <mesh geometry={cyl} material={m} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} scale={[r, L, r]} castShadow={sh} />;
};
const cl01 = (x: number) => Math.max(0, Math.min(1, x));
/** 0 -> 1 with a small overshoot (set pieces popping up) */
export const popUp = (t: number) => { t = cl01(t); return t >= 1 ? 1 : 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2); };

// ====================================================================================================================
// 1. fake house (solid closed roof: gable prism + porch roof on two posts), `up` 0..1 pops it out of the roof deck
// ====================================================================================================================
const gable = () => geo('gable', () => { const s = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
  const g = new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false}); g.translate(0, 0, -0.5); return g; });
export const House: React.FC<Place & {wall: string; roof: string; up?: number; path?: number}> = ({p, ry = 0, s = 1, wall, roof, up = 1, path = 0}) => {
  if (up <= 0.01) return null;
  const {w, d, wall: h, top} = HOUSE, S = s * HOUSE_K, k = popUp(up), pane = flat('#35506e'), trim = flat('#fbf6e8'), door = flat('#6e3f2a');
  return (
    <group position={p} rotation={[0, ry, 0]} scale={[S, S * Math.max(0.02, k), S]}>
      {/* front walk: concrete flags from the doorstep, a stone edge either side */}
      {path > 0 && (() => { const len = path / S, n = Math.max(2, Math.round(path / 0.42)), step = len / n; return <group position={[-0.35, 0, d / 2]}>
        <B m={flat('#7f7a6c')} p={[0, 0.011, len / 2]} s={[0.46, 0.022, len]} sh={false} />
        {Array.from({length: n}, (_, i) => <B key={i} m={flat(i % 2 ? '#bdb6a4' : '#aea795')} p={[0, 0.014, (i + 0.5) * step]} s={[0.38, 0.024, step - 0.025]} sh={false} />)}
        <B m={flat('#bdb6a4')} p={[0, 0.03, 0.09]} s={[0.54, 0.06, 0.18]} sh={false} />
      </group>; })()}
      <B m={flat(wall)} p={[0, h / 2, 0]} s={[w, h, d]} />
      <B m={flat(roof)} g={gable()} p={[0, h, 0]} s={[w + 0.3, top - h, d + 0.24]} />
      <B m={flat('#8a5a48')} p={[w * 0.26, h + 0.42, -0.4]} s={[0.2, 0.46, 0.2]} />
      <B m={trim} p={[-0.35, 0.43, d / 2 + 0.008]} s={[0.48, 0.86, 0.016]} sh={false} /><B m={door} p={[-0.35, 0.41, d / 2 + 0.02]} s={[0.38, 0.8, 0.016]} sh={false} />
      {[0.55, -0.95].map((x) => <group key={x} position={[x, 0.66, d / 2 + 0.01]}><B m={trim} s={[0.46, 0.46, 0.018]} sh={false} /><B m={pane} p={[0, 0, 0.012]} s={[0.36, 0.36, 0.012]} sh={false} /><B m={trim} p={[0, 0, 0.022]} s={[0.03, 0.36, 0.008]} sh={false} /><B m={trim} p={[0, 0, 0.022]} s={[0.36, 0.03, 0.008]} sh={false} /></group>)}
      {/* porch roof, resting on two posts */}
      <B m={flat(roof)} p={[0.35, 0.99, d / 2 + 0.26]} s={[1.35, 0.06, 0.56]} />
      {[-0.27, 0.97].map((x) => <B key={x} m={trim} p={[x, 0.48, d / 2 + 0.49]} s={[0.07, 0.96, 0.07]} />)}
    </group>
  );
};

// ====================================================================================================================
// 2. tree made of chicken wire and feathers: wooden trunk on a foot, wire ball, feather tufts; `build` 0..1 fills it
// ====================================================================================================================
const wireTex = () => paint(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(190,200,205,.95)'; g.lineWidth = 3;
  for (let i = -256; i < 512; i += 28) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i, 256); g.lineTo(i + 256, 0); g.stroke(); } });
const wireM = () => lazy('wire', () => { const t = wireTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return new THREE.MeshBasicMaterial({map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, color: '#aab4b0'}); });
const featherGeo = () => geo('feather', () => { const g = new THREE.SphereGeometry(1, 8, 6); g.scale(0.17, 0.055, 0.09); return g; });
const Tufts: React.FC<{build: number; seed: number}> = ({build, seed}) => {
  const mesh = React.useMemo(() => {
    const N = 170, r = seeded(seed), m = new THREE.InstancedMesh(featherGeo(), lookToon({color: '#ffffff'}), N), o = new THREE.Object3D(), c = new THREE.Color();
    const cols = ['#58744a', '#6c875a', '#486340', '#849968', '#dfe2d2'];
    for (let i = 0; i < N; i++) {
      const y = 1 - 2 * (i + 0.5) / N, rr = Math.sqrt(1 - y * y), th = i * 2.39996, R = 0.55 + r() * 0.08;
      o.position.set(Math.cos(th) * rr * R, y * R * 0.92, Math.sin(th) * rr * R); o.rotation.set((r() - 0.5) * 1.2, -th, (r() - 0.5) * 1.4); o.scale.setScalar(0.8 + r() * 0.45); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(cols[r() > 0.93 ? 4 : Math.floor(r() * 4)]));
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.frustumCulled = false; m.castShadow = true;
    return m;
  }, [seed]);
  mesh.count = Math.round(170 * cl01(build)); // fills from the top down
  return <primitive object={mesh} />;
};
export const FeatherTree: React.FC<Place & {up?: number; build?: number; seed?: number}> = ({p, s = 1, up = 1, build = 1, seed = 5}) => {
  if (up <= 0.01) return null;
  const k = popUp(up);
  return (
    <group position={p} scale={[s, s * Math.max(0.02, k), s]}>
      {[0, Math.PI / 2].map((a) => <B key={a} m={flat('#6a4a2e')} p={[0, 0.025, 0]} r={[0, a, 0]} s={[0.7, 0.05, 0.09]} />)}
      <B m={flat('#7a5636')} g={cyl} p={[0, 0.5, 0]} s={[0.065, 1.0, 0.065]} />
      <group position={[0, 1.38, 0]}>
        <B m={wireM()} g={sph} s={[0.52, 0.48, 0.52]} sh={false} rc={false} />
        <Tufts build={build} seed={seed} />
      </group>
    </group>
  );
};
/** one loose white feather drifting down from `p`; t 0..1 (0 = at p, 1 = lying on the deck) */
export const Feather: React.FC<{p: V3; t: number; s?: number}> = ({p, t, s = 1}) => {
  const u = cl01(t), y = p[1] * (1 - u) + 0.03 * u, sway = Math.sin(u * 11) * 0.28 * (1 - u);
  return <group scale={1} position={[p[0] + sway + 0.35 * u, y, p[2] + 0.25 * u]} rotation={[0.25 * Math.cos(u * 11) * (1 - u), 0.5, Math.sin(u * 11 + 0.8) * 0.7 * (1 - u)]}>
    <group scale={s}><B m={flat('#fbfaf0')} g={sph} s={[0.14, 0.012, 0.05]} /><B m={flat('#b9a98a')} p={[-0.03, 0.006, 0]} s={[0.26, 0.006, 0.006]} sh={false} /></group>
  </group>;
};

// ====================================================================================================================
// 3. street furniture on the roof: flat plywood car, street sign, laundry line, lifted lawn corner, hidden blue cat
// ====================================================================================================================
const carArt = (col: string) => paint(512, 220, (g) => {
  g.clearRect(0, 0, 512, 220); g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 7;
  g.beginPath(); g.moveTo(18, 160); g.quadraticCurveTo(20, 104, 96, 98); g.lineTo(150, 36); g.quadraticCurveTo(262, 4, 352, 38); g.lineTo(404, 96); g.quadraticCurveTo(494, 104, 494, 160); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#cfe6f0'; for (const [x, w] of [[168, 82], [266, 84]]) { g.fillRect(x, 48, w, 46); g.strokeRect(x, 48, w, 46); }
  for (const x of [128, 386]) { g.fillStyle = '#1a1a1e'; g.beginPath(); g.arc(x, 164, 44, 0, 7); g.fill(); g.fillStyle = '#c9c9c0'; g.beginPath(); g.arc(x, 164, 18, 0, 7); g.fill(); }
});
/** a car cut from plywood, held upright by two wooden braces behind it */
export const FlatCar: React.FC<Place & {col: string; up?: number}> = ({p, ry = 0, s = 1, col, up = 1}) => {
  if (up <= 0.01) return null;
  const m = lazy('car' + col, () => lookToon({map: carArt(col), transparent: false, alphaTest: 0.5, side: THREE.DoubleSide}));
  return <group position={p} rotation={[0, ry, 0]} scale={[s, s * Math.max(0.02, popUp(up)), s]}>
    <B m={m} g={plane} p={[0, 0.45, 0]} s={[2.2, 0.95, 1]} />
    {[-0.55, 0.55].map((x) => <group key={x}><Rod a={[x, 0.55, -0.03]} b={[x, 0.02, -0.45]} r={0.025} m={flat('#8a6a44')} /><B m={flat('#8a6a44')} p={[x, 0.02, -0.24]} s={[0.07, 0.04, 0.5]} /></group>)}
  </group>;
};
const bladeArt = (t: string) => paint(512, 112, (g) => { g.fillStyle = '#1f5a3c'; g.fillRect(0, 0, 512, 112); g.strokeStyle = '#f4efdc'; g.lineWidth = 8; g.strokeRect(8, 8, 496, 96); label(g, t, 256, 59, 52, '#f4efdc', 460); });
export const StreetSign: React.FC<Place> = ({p, ry = 0, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={flat('#4a4e56')} g={cyl} p={[0, 0.02, 0]} s={[0.18, 0.04, 0.18]} />
    <B m={flat('#8a8f98')} g={cyl} p={[0, 0.72, -0.03]} s={[0.032, 1.44, 0.032]} />
    {['SYNTHETIC ST', 'BURLAP BLVD'].map((t, i) => <group key={t} position={[0, 1.44 - i * 0.22, 0]}>
      <B m={flat('#143c28')} s={[0.9, 0.2, 0.03]} /><B m={textured('blade' + t, () => bladeArt(t))} g={plane} p={[0, 0, 0.0165]} s={[0.88, 0.19, 1]} sh={false} />
    </group>)}
  </group>
);
/** two posts, a sagging line and washing; take 0..1 removes the pieces one after another */
export const LaundryLine: React.FC<Place & {w?: number; take?: number; sway?: number}> = ({p, ry = 0, s = 1, w = 2.4, take = 0, sway = 0}) => {
  const wood = flat('#8a6a44'), items: [number, string, number, number][] = [[-0.34, '#f6f2e8', 0.5, 0.55], [-0.08, '#c4564a', 0.3, 0.4], [0.15, '#7fa6c8', 0.34, 0.5], [0.36, '#e8d49a', 0.26, 0.34]];
  const gone = Math.floor(cl01(take) * items.length + 1e-6);
  return <group position={p} rotation={[0, ry, 0]} scale={s}>
    {[-w / 2, w / 2].map((x) => <group key={x} position={[x, 0, 0]}><B m={wood} g={cyl} p={[0, 0.7, 0]} s={[0.04, 1.4, 0.04]} /><B m={wood} p={[0, 0.03, 0]} s={[0.12, 0.06, 0.5]} /><B m={wood} p={[0, 1.39, 0]} s={[0.07, 0.05, 0.28]} /></group>)}
    <Rod a={[-w / 2, 1.38, 0]} b={[w / 2, 1.38, 0]} r={0.008} m={flat('#e8e2d0')} sh={false} />
    {items.slice(gone).map(([x, c, iw, ih], i) => <group key={c} position={[x * w, 1.375, 0]} rotation={[sway * Math.sin(i * 2.1 + 1), 0, 0]}>
      <B m={flat2(c)} g={plane} p={[0, -ih / 2, 0]} s={[iw, ih, 1]} />
      {[-iw / 2 + 0.04, iw / 2 - 0.04].map((px) => <B key={px} m={wood} p={[px, 0, 0]} s={[0.025, 0.06, 0.03]} sh={false} />)}
    </group>)}
  </group>;
};
export const lawnPattern = (k: string, base: string, rx: number, ry: number) => pattern(k, base, (g) => { const r = seeded(base.charCodeAt(2) * 31 + 7);
  for (let i = 0; i < 1100; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,220,.13)' : 'rgba(20,50,10,.16)'; g.fillRect(r() * 256, r() * 256, 2, 5); } }, rx, ry);
/** s01 tease: one corner of the painted lawn peeled back and curling over like turf (brown burlap-and-soil underside, grass fringe),
 *  over a flush triangular opening: dark, two steel truss members with bracing and a thin amber slit. `open` 0..1 = how far it rolls back.
 *  Local frame: fold line L-R, the lawn corner C points to +z (toward the s01 camera). */
const PL: [number, number] = [-0.95, -0.35], PR: [number, number] = [0.95, -0.55], PC2: [number, number] = [0.3, 1.0];
const peelFold = () => { const ux = PR[0] - PL[0], uz = PR[1] - PL[1], n = Math.hypot(ux, uz); let nx = -uz / n, nz = ux / n;
  let D = (PC2[0] - PL[0]) * nx + (PC2[1] - PL[1]) * nz; if (D < 0) { D = -D; nx = -nx; nz = -nz; } return {nx, nz, D}; };
/** point of the opening at depth v (0 = fold line, 1 = corner), t 0..1 across */
const peelAt = (t: number, v: number): [number, number] => { const ax = PL[0] + (PC2[0] - PL[0]) * v, az = PL[1] + (PC2[1] - PL[1]) * v, bx = PR[0] + (PC2[0] - PR[0]) * v, bz = PR[1] + (PC2[1] - PR[1]) * v; return [ax + (bx - ax) * t, az + (bz - az) * t]; };
const flapPoints = (open: number, nv: number, nt: number) => {
  const {nx, nz, D} = peelFold(), rows: V3[][] = []; let h = 0, y = 0, prev = 0;
  for (let i = 0; i <= nv; i++) {
    const v = i / nv, ang = 4.3 * cl01(open) * Math.pow(v, 1.1);
    if (i) { const d = D / nv, m = (ang + prev) / 2; h += d * Math.cos(m); y += d * Math.sin(m); }
    prev = ang;
    rows.push(Array.from({length: nt + 1}, (_, j) => { const q = peelAt(j / nt, v); return [q[0] + nx * (h - v * D), 0.02 + y, q[1] + nz * (h - v * D)] as V3; }));
  }
  return rows;
};
const peelHole = () => geo('peelHole', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([PL[0], 0, PL[1], PC2[0], 0, PC2[1], PR[0], 0, PR[1]], 3)); g.computeVertexNormals(); return g; });
export const LawnPeel: React.FC<Place & {open?: number; lawn?: string}> = ({p, ry = 0, s = 1, open = 1, lawn = '#6f8154'}) => {
  const steel = flat('#6a7890'), soil = flat('#4a3220'), o = cl01(open);
  const NV = 22, NT = 8, rows = flapPoints(o, NV, NT);
  const flap = React.useMemo(() => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], R = flapPoints(o, NV, NT);
    R.forEach((r, i) => r.forEach((q, j) => { pos.push(...q); const a = peelAt(j / NT, i / NV); uv.push(a[0] * 0.6, a[1] * 0.6); }));
    for (let i = 0; i < NV; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + 1, c = a + NT + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }, [o]);
  const top = lazy('peelTop' + lawn, () => { const m = (lawnPattern('peelLawn', lawn, 1, 1) as THREE.MeshToonMaterial).clone(); m.onBeforeCompile = lawnPattern('peelLawn', lawn, 1, 1).onBeforeCompile; m.customProgramCacheKey = lawnPattern('peelLawn', lawn, 1, 1).customProgramCacheKey; m.side = THREE.FrontSide; return m; });
  const under = lazy('peelUnder', () => { const t = paint(256, 256, (g) => { g.fillStyle = '#3d352e'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(214,190,140,.55)'; g.lineWidth = 2; const q = seeded(67); for (let i = 0; i < 90; i++) { const x = q() * 256, y = q() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (q() - 0.5) * 30, y + 10, x + (q() - 0.5) * 40, y + 18 + q() * 20); g.stroke(); }
    const r = seeded(61); for (let i = 0; i < 130; i++) { g.fillStyle = i % 2 ? 'rgba(30,20,14,.6)' : 'rgba(132,116,96,.6)'; g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 5, 0, 7); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6); return lookToon({map: t, side: THREE.BackSide}); });
  const tuft = geo('tuft', () => new THREE.ConeGeometry(1, 1, 5));
  const edges = [0, NT].map((j) => rows.map((r) => r[j]));
  const rod = (a: [number, number], b: [number, number], r: number, k: string) => <Rod key={k} a={[a[0], 0.034, a[1]]} b={[b[0], 0.034, b[1]]} r={r} m={steel} sh={false} />;
  const slit = [peelAt(0.04, 0.2), peelAt(0.96, 0.2)], sl = Math.hypot(slit[1][0] - slit[0][0], slit[1][1] - slit[0][1]);
  return <group position={p} rotation={[0, ry, 0]} scale={s}>
    <mesh geometry={peelHole()} material={lazy('peelDark', () => new THREE.MeshBasicMaterial({color: '#080a10', side: THREE.DoubleSide}))} position={[0, 0.017, 0]} />
    <B m={glow(3.4, 1.8, 0.45)} p={[(slit[0][0] + slit[1][0]) / 2, 0.026, (slit[0][1] + slit[1][1]) / 2]} r={[0, -Math.atan2(slit[1][1] - slit[0][1], slit[1][0] - slit[0][0]), 0]} s={[sl, 0.008, 0.07]} sh={false} rc={false} />
    {rod(peelAt(0, 0.4), peelAt(1, 0.4), 0.032, 't1')}{rod(peelAt(0, 0.66), peelAt(1, 0.66), 0.032, 't2')}
    {[0, 1, 2, 3].map((i) => rod(peelAt(i / 4, i % 2 ? 0.66 : 0.4), peelAt((i + 1) / 4, i % 2 ? 0.4 : 0.66), 0.017, 'z' + i))}
    {/* cut edges of the turf round the opening */}
    {[PL, PR].map((e, i) => <Rod key={i} a={[e[0], 0.022, e[1]]} b={[PC2[0], 0.022, PC2[1]]} r={0.028} m={soil} sh={false} />)}
    <mesh geometry={flap} material={top} castShadow frustumCulled={false} />
    <mesh geometry={flap} material={under} frustumCulled={false} />
    {/* turf thickness and grass blades along both free edges of the flap */}
    {edges.map((e, k) => e.slice(1).map((q, i) => <Rod key={k + ':' + i} a={e[i]} b={q} r={0.027} m={flat('#4c6236')} sh={false} />))}
    {edges.map((e, k) => e.filter((_, i) => i % 2 === 0).map((q, i) => <B key={k + 't' + i} m={flat(i % 2 ? '#859760' : '#5d7342')} g={tuft} p={[q[0] + (k ? 0.035 : -0.035), q[1] + 0.035, q[2]]} r={[0, 0, k ? -0.7 : 0.7]} s={[0.025, 0.11, 0.025]} sh={false} />))}
    <pointLight position={[0.05, 0.22, 0.15]} intensity={1.8 * o} distance={1.9} decay={1.6} color="#ffb040" />
  </group>;
};
/** Noxbit Easter egg: a small dark blue cat sitting on a surface at p */
export const BlueCat: React.FC<Place> = ({p, ry = 0, s = 1}) => {
  const m = flat('#131d45'), eye = glow(1.3, 1.1, 0.35), ear = geo('ear', () => new THREE.ConeGeometry(1, 1, 8));
  return <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={m} g={sph} p={[0, 0.13, 0]} s={[0.11, 0.13, 0.13]} />
    <B m={m} g={sph} p={[0, 0.31, 0.05]} s={[0.095, 0.085, 0.085]} />
    {[-0.052, 0.052].map((x) => <B key={x} m={m} g={ear} p={[x, 0.4, 0.05]} s={[0.036, 0.08, 0.036]} />)}
    {[-0.033, 0.033].map((x) => <B key={x} m={eye} g={sph} p={[x, 0.32, 0.13]} s={[0.014, 0.018, 0.008]} sh={false} />)}
    <Rod a={[0.07, 0.03, -0.08]} b={[0.22, 0.025, 0.06]} r={0.024} m={m} />
  </group>;
};
/** folding audience chair (s15), seat faces -z (away from the camera, toward the "movie set") */
export const FoldChair: React.FC<Place> = ({p, ry = 0, s = 1}) => {
  const wood = flat('#8f6238'), seat = flat('#a5352f');
  return <group position={p} rotation={[0, ry, 0]} scale={s}>
    {[-0.22, 0.22].map((x) => <group key={x}><Rod a={[x, 0, -0.22]} b={[x, 0.46, 0.17]} r={0.022} m={wood} /><Rod a={[x, 0, 0.24]} b={[x, 0.9, 0.2]} r={0.022} m={wood} /></group>)}
    <B m={seat} p={[0, 0.45, 0]} s={[0.5, 0.045, 0.42]} /><B m={seat} p={[0, 0.76, 0.2]} s={[0.5, 0.22, 0.04]} />
  </group>;
};

// ====================================================================================================================
// 4. B-17 on the assembly line: stage 0 = open ribs, 1 = skinned fuselage + wings, 2 = complete with engines and glass nose
//    nose toward +z, stands on its wheels / assembly jigs at y = 0, about 9 m span, 7 m long
// ====================================================================================================================
const fusePts: [number, number][] = [[0.04, -3.5], [0.2, -3.0], [0.36, -2.2], [0.5, -1.0], [0.57, 0.2], [0.58, 1.5], [0.52, 2.4], [0.4, 2.95]];
const fuseGeo = () => geo('fuse', () => { const g = new THREE.LatheGeometry(fusePts.map(([r, z]) => new THREE.Vector2(r, z)), 28); g.rotateX(Math.PI / 2); return g; });
const wingGeo = (k: string, half: number, root: number, tip: number, sweep: number) => geo('wing' + k, () => {
  const s = new THREE.Shape([[-half, -sweep - tip / 2], [-0.1, -root / 2], [0.1, -root / 2], [half, -sweep - tip / 2], [half, -sweep + tip / 2], [0.1, root / 2], [-0.1, root / 2], [-half, -sweep + tip / 2]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, {depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 2}); g.rotateX(Math.PI / 2); g.translate(0, 0.045, 0); return g; });
const finGeo = () => geo('fin', () => { const s = new THREE.Shape([[-0.1, 0], [-1.5, 0], [-0.5, 0.35], [0.0, 1.45], [0.28, 1.5], [0.38, 1.3], [0.3, 0.2], [0.35, 0]].map(([x, y]) => new THREE.Vector2(-x, y)));
  const g = new THREE.ExtrudeGeometry(s, {depth: 0.08, bevelEnabled: false}); g.translate(0, 0, -0.04); g.rotateY(Math.PI / 2); return g; });
export const B17: React.FC<Place & {stage?: 0 | 1 | 2; spin?: number}> = ({p, ry = 0, s = 1, stage = 2, spin = 0}) => {
  const skin = flat('#a9b2bd'), olive = flat('#6d7350'), rib = flat('#d2b04a'), dark = flat('#23272e'), jig = flat('#4f7d88'), body = stage === 2 ? olive : skin;
  const Y = 1.55;
  return <group position={p} rotation={[0, ry, 0]} scale={s}>
    {/* jigs / trestles under the fuselage and wings, all standing on the floor */}
    {[1.5, -1.4].map((z) => <group key={z} position={[0, 0, z]}><B m={jig} p={[0, 0.04, 0]} s={[1.3, 0.08, 0.5]} />{[-0.42, 0.42].map((x) => <Rod key={x} a={[x * 1.35, 0.05, 0]} b={[x * 0.75, Y - 0.42, 0]} r={0.045} m={jig} />)}<B m={jig} p={[0, Y - 0.52, 0]} s={[0.9, 0.1, 0.2]} /></group>)}
    {[-2.7, 2.7].map((x) => <group key={x} position={[x, 0, 0.55]}><B m={jig} p={[0, 0.04, 0]} s={[0.5, 0.08, 0.5]} /><B m={jig} g={cyl} p={[0, (Y - 0.2) / 2, 0]} s={[0.05, Y - 0.2, 0.05]} /><B m={jig} p={[0, Y - 0.2, 0]} s={[0.45, 0.07, 0.28]} /></group>)}
    <group position={[0, Y, 0]}>
      {stage === 0 ? <>
        {fusePts.map(([r, z], i) => <B key={i} m={rib} g={geo('rib', () => new THREE.TorusGeometry(1, 0.055, 6, 26))} p={[0, 0, z]} s={[Math.max(0.08, r), Math.max(0.08, r), Math.max(0.2, r)]} />)}
        {[0, 1, 2, 3, 4, 5].map((i) => { const a = i * Math.PI / 3; return fusePts.slice(1).map(([r, z], j) => <Rod key={i + ':' + j} a={[Math.cos(a) * fusePts[j][0], Math.sin(a) * fusePts[j][0], fusePts[j][1]]} b={[Math.cos(a) * r, Math.sin(a) * r, z]} r={0.018} m={rib} />); })}
        {[-0.45, 0.05].map((z) => <Rod key={z} a={[-4.4, -0.12, 0.55 + z]} b={[4.4, -0.12, 0.55 + z]} r={0.04} m={rib} />)}
        {Array.from({length: 15}, (_, i) => -4.2 + i * 0.6).map((x) => <B key={x} m={rib} p={[x, -0.12, 0.35]} s={[0.05, 0.08, 0.75 - Math.abs(x) * 0.08]} />)}
      </> : <>
        <B m={body} g={fuseGeo()} />
        <B m={body} g={wingGeo('main', 4.5, 1.45, 0.55, 0.45)} p={[0, -0.1, 0.55]} />
        <B m={body} g={wingGeo('tail', 1.75, 0.7, 0.34, 0.25)} p={[0, 0.06, -2.8]} />
        <B m={body} g={finGeo()} p={[0, 0.2, -2.6]} />
      </>}
      {stage === 1 && <>{[-2.5, -1.35, 1.35, 2.5].map((x) => <B key={x} m={dark} g={cyl} r={[Math.PI / 2, 0, 0]} p={[x, -0.12, 1.2 - Math.abs(x) * 0.12]} s={[0.2, 0.14, 0.2]} />)}</>}
      {stage === 2 && <>
        <B m={glass('#bfe6ff', 0.5)} g={sph} p={[0, 0, 2.95]} s={[0.4, 0.4, 0.46]} sh={false} />
        {[0, 1.65].map((z) => <B key={z} m={dark} p={[0, 0.01, 2.95]} r={[0, 0, z]} s={[0.8, 0.018, 0.018]} sh={false} />)}
        <B m={glass('#bfe6ff', 0.6)} g={sph} p={[0, 0.5, 1.45]} s={[0.27, 0.22, 0.58]} sh={false} />
        <B m={dark} g={sph} p={[0, 0.58, -0.25]} s={[0.2, 0.17, 0.2]} /><B m={dark} g={sph} p={[0, -0.54, -0.35]} s={[0.22, 0.2, 0.22]} />
        {[-2.5, -1.35, 1.35, 2.5].map((x, i) => <group key={x} position={[x, -0.12, 1.05 - Math.abs(x) * 0.12]}>
          <B m={body} g={cyl} r={[Math.PI / 2, 0, 0]} s={[0.23, 0.7, 0.23]} /><B m={dark} g={cyl} r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.37]} s={[0.2, 0.05, 0.2]} />
          <B m={flat('#d9a52c')} g={sph} p={[0, 0, 0.45]} s={[0.07, 0.07, 0.1]} />
          <group position={[0, 0, 0.45]} rotation={[0, 0, spin + i * 0.7]}>{[0, 2.094, 4.189].map((a) => <group key={a} rotation={[0, 0, a]}><B m={dark} p={[0, 0.28, 0]} s={[0.07, 0.48, 0.018]} sh={false} /></group>)}</group>
        </group>)}
        {[-3.45, 3.45].map((x) => <group key={x} position={[x, 0, 0.2]}><B m={flat('#f2f2ee')} g={circ} r={[-Math.PI / 2, 0, 0]} p={[0, -0.025, 0]} s={[0.34, 0.34, 1]} sh={false} /><B m={flat('#1f3a7a')} g={circ} r={[-Math.PI / 2, 0, 0]} p={[0, -0.022, 0]} s={[0.27, 0.27, 1]} sh={false} /></group>)}
      </>}
    </group>
    {stage === 2 && <>{[-1.35, 1.35].map((x) => <group key={x} position={[x, 0, 0.95]}><B m={dark} g={cyl} r={[0, 0, Math.PI / 2]} p={[0, 0.33, 0]} s={[0.33, 0.18, 0.33]} /><Rod a={[0, 0.33, 0]} b={[0, 1.3, -0.05]} r={0.045} m={flat('#8a8f98')} /></group>)}</>}
  </group>;
};

// ====================================================================================================================
// 5. drafting room: toy house, rooftop model on its table, drafting table
// ====================================================================================================================
/** miniature house; base at p */
export const ToyHouse: React.FC<Place & {wall?: string; roof?: string}> = ({p, ry = 0, s = 1, wall = '#f0d58c', roof = '#a4483a'}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={flat(wall)} p={[0, 0.055, 0]} s={[0.17, 0.11, 0.13]} /><B m={flat(roof)} g={gable()} p={[0, 0.11, 0]} s={[0.2, 0.08, 0.15]} />
    <B m={flat('#6e3f2a')} p={[-0.03, 0.035, 0.067]} s={[0.035, 0.065, 0.004]} sh={false} />
  </group>
);
const blueprintArt = () => paint(1024, 640, (g) => {
  g.fillStyle = '#1d4f8c'; g.fillRect(0, 0, 1024, 640); g.strokeStyle = 'rgba(220,240,255,.22)'; g.lineWidth = 2;
  for (let x = 0; x < 1024; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 640); g.stroke(); } for (let y = 0; y < 640; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = '#e6f4ff'; g.lineWidth = 5; g.strokeRect(80, 70, 864, 430); g.strokeRect(80, 250, 864, 62); g.strokeRect(640, 70, 56, 430);
  for (const [x, y] of [[150, 110], [300, 110], [450, 110], [780, 120], [150, 360], [330, 370], [480, 360], [790, 370]]) g.strokeRect(x, y, 90, 74);
  label(g, 'PLANT 2  ROOF PLAN', 512, 568, 54, '#e6f4ff', 900);
});
/** work table holding the rooftop model: blueprint top, miniature streets and houses. `toy` = houses already standing on it. */
export const ModelTable: React.FC<Place & {top: number; toy?: number}> = ({p, s = 1, top, toy = 6}) => {
  const wood = flat('#7a4f2e'), leg = flat('#4e3220');
  const spots: [number, number][] = [[-0.5, -0.22], [-0.24, -0.25], [0.08, -0.2], [-0.48, 0.2], [-0.18, 0.22], [0.52, -0.22], [0.5, 0.2], [0.14, 0.23]];
  return <group position={p} scale={s}>
    <B m={wood} p={[0, top - 0.035, 0]} s={[1.7, 0.06, 1.0]} />
    {[-0.78, 0.78].map((x) => [-0.43, 0.43].map((z) => <B key={x + ':' + z} m={leg} p={[x, (top - 0.065) / 2, z]} s={[0.08, top - 0.065, 0.08]} />))}
    <B m={textured('blueprint', blueprintArt)} g={plane} r={[-Math.PI / 2, 0, 0]} p={[0, top - 0.003, 0]} s={[1.58, 0.9, 1]} sh={false} />
    {spots.slice(0, toy).map(([x, z], i) => <ToyHouse key={i} p={[x, top - 0.002, z]} wall={['#e9d9b0', '#bcd3de', '#efe9dc', '#c8dcb4'][i % 4]} roof={['#a4483a', '#4c5668', '#7a5236'][i % 3]} s={0.85} />)}
  </group>;
};
/** angled drafting board on four legs, paper pinned to it */
export const DraftTable: React.FC<Place> = ({p, ry = 0, s = 1}) => {
  const wood = flat('#8a5c34'), leg = flat('#4e3220');
  return <group position={p} rotation={[0, ry, 0]} scale={s}>
    {[-0.55, 0.55].map((x) => <group key={x}><B m={leg} p={[x, 0.4, 0.24]} s={[0.06, 0.8, 0.06]} /><B m={leg} p={[x, 0.52, -0.26]} s={[0.06, 1.04, 0.06]} /><B m={leg} p={[x, 0.2, -0.01]} s={[0.05, 0.05, 0.5]} /></group>)}
    <group position={[0, 0.94, 0]} rotation={[0.45, 0, 0]}>
      <B m={wood} s={[1.3, 0.045, 0.82]} /><B m={flat('#f3ecd8')} p={[0, 0.026, -0.01]} s={[1.0, 0.006, 0.64]} sh={false} />
      {[-0.18, 0, 0.17].map((z, i) => <B key={z} m={flat('#33507a')} p={[-0.08 + i * 0.05, 0.031, z]} s={[0.62 - i * 0.12, 0.003, 0.012]} sh={false} />)}
      <B m={leg} p={[0, 0.035, 0.4]} s={[1.3, 0.035, 0.035]} />
    </group>
  </group>;
};

// ====================================================================================================================
// 6. dentist: potted plastic plant on a stand, tooth poster
// ====================================================================================================================
const leafGeo = () => geo('leaf', () => { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(0.075, 0.012, 0.17); g.translate(0, 0, 0.16); return g; });
/** plastic plant in a pot on a floor stand; flick = bend of the front leaf (radians); tag shows a "100% PLASTIC" price tag */
export const PottedPlant: React.FC<Place & {stand?: number; flick?: number; tag?: number}> = ({p, ry = 0, s = 1, stand = 0.5, flick = 0, tag = 0}) => {
  const green = lazy('plastic', () => lookToon({color: '#3fae4c'}, 0.6));
  return <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={flat('#6a4a30')} p={[0, stand - 0.025, 0]} s={[0.46, 0.05, 0.46]} />
    {[-0.19, 0.19].map((x) => [-0.19, 0.19].map((z) => <B key={x + ':' + z} m={flat('#4a3220')} p={[x, (stand - 0.05) / 2, z]} s={[0.05, stand - 0.05, 0.05]} />))}
    <group position={[0, stand, 0]}>
      <B m={flat('#c06a3c')} g={geo('pot', () => new THREE.CylinderGeometry(0.19, 0.13, 0.3, 20))} p={[0, 0.15, 0]} />
      <B m={flat('#d57c4a')} g={cyl} p={[0, 0.3, 0]} s={[0.205, 0.04, 0.205]} /><B m={flat('#4a3222')} g={cyl} p={[0, 0.322, 0]} s={[0.175, 0.006, 0.175]} sh={false} />
      <B m={flat('#3a7a34')} g={cyl} p={[0, 0.52, 0]} s={[0.015, 0.42, 0.015]} />
      {Array.from({length: 18}, (_, i) => <group key={i} position={[0, 0.38 + (i % 6) * 0.065, 0]} rotation={[0, i * 2.4, 0]}><B m={green} g={leafGeo()} r={[-0.55 + (i % 4) * 0.16, 0, 0]} /></group>)}
      <group position={[0, 0.56, 0]} rotation={[-0.2 + flick, -0.25, 0]}><B m={green} g={leafGeo()} s={[1.25, 1, 1.25]} /></group>
      {tag > 0 && <group position={[0.02, 0.14 + 0.12 * (1 - popUp(tag)), 0.235]} rotation={[0, 0, -0.05 - 0.55 * Math.sin(tag * 7) * (1 - tag)]} scale={0.25 + 0.75 * popUp(tag)}>
        <Rod a={[-0.09, 0.07, 0]} b={[0, 0.155, -0.045]} r={0.004} m={flat('#4a3220')} sh={false} /><Rod a={[0.09, 0.07, 0]} b={[0, 0.155, -0.045]} r={0.004} m={flat('#4a3220')} sh={false} />
        <B m={flat(INK)} p={[0, 0, -0.006]} s={[0.37, 0.2, 0.008]} sh={false} />
        <B m={lazy('plasticTag', () => new THREE.MeshBasicMaterial({color: '#e6e6e6', map: paint(512, 272, (g) => { g.fillStyle = '#fff6d8'; g.fillRect(0, 0, 512, 272); g.strokeStyle = '#b3262e'; g.lineWidth = 12; g.strokeRect(14, 14, 484, 244); label(g, '100%', 256, 86, 104, INK, 450); label(g, 'PLASTIC', 256, 192, 100, '#b3262e', 450); })}))} g={plane} s={[0.355, 0.188, 1]} sh={false} />
      </group>}
    </group>
  </group>;
};
/** framed poster flush on a wall facing +z */
export const Poster: React.FC<Place & {id: string; lines: [string, number, string][]; w: number; h: number; bg: string; tooth?: boolean}> = ({p, ry = 0, s = 1, id, lines, w, h, bg, tooth}) => {
  const tex = () => { const H = Math.round(512 * h / w); return paint(512, H, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, H); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(14, 14, 484, H - 28);
    if (tooth) { const cy = H * 0.34; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(180, cy - 60); g.quadraticCurveTo(256, cy - 95, 332, cy - 60); g.quadraticCurveTo(352, cy, 316, cy + 40); g.lineTo(300, cy + 105); g.quadraticCurveTo(282, cy + 125, 268, cy + 62); g.lineTo(244, cy + 62); g.quadraticCurveTo(230, cy + 125, 212, cy + 105); g.lineTo(196, cy + 40); g.quadraticCurveTo(160, cy, 180, cy - 60); g.fill(); g.stroke(); }
    const y0 = tooth ? 0.66 : 0, span = 1 - y0; lines.forEach(([t, sz, c], i) => label(g, t, 256, H * (y0 + span * (i + 0.5) / lines.length), sz, c, 450));
  }); };
  return <group position={p} rotation={[0, ry, 0]} scale={s}><B m={flat('#3a2a1e')} p={[0, 0, 0.015]} s={[w + 0.08, h + 0.08, 0.03]} sh={false} /><B m={textured('poster' + id, tex)} g={plane} p={[0, 0, 0.032]} s={[w, h, 1]} sh={false} /></group>;
};

// ====================================================================================================================
// 7. s08 laundry basket, s09 rivet trestle, rivet gun and sparks
// ====================================================================================================================
/** wicker basket on the lawn; n = folded pieces already in it */
export const LaundryBasket: React.FC<Place & {n?: number}> = ({p, ry = 0, s = 1, n = 0}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={flat('#b8874a')} g={geo('basket', () => new THREE.CylinderGeometry(0.24, 0.18, 0.24, 18))} p={[0, 0.12, 0]} />
    <B m={flat('#8a5f30')} g={cyl} p={[0, 0.245, 0]} s={[0.255, 0.03, 0.255]} />
    {['#f6f2e8', '#c4564a', '#7fa6c8', '#e8d49a'].slice(0, n).map((c, i) => <B key={c} m={flat(c)} p={[(i % 2 - 0.5) * 0.06, 0.28 + i * 0.045, 0]} r={[0, i * 0.7, 0]} s={[0.27, 0.045, 0.2]} />)}
  </group>
);
/** B-17F top view, nose up, with engine / wing / tail callouts and dimension lines (navy and white, 2:1) */
const b17Art = () => paint(1024, 512, (g) => {
  const W = '#f4faff', Y = '#ffd666', NAVY = '#0f3266';
  g.fillStyle = NAVY; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = 'rgba(190,220,255,.16)'; g.lineWidth = 2;
  for (let x = 0; x <= 1024; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } for (let y = 0; y <= 512; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = W; g.lineWidth = 6; g.strokeRect(10, 10, 1004, 492);
  const line = (pts: number[][], col: string, w: number) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const shape = (pts: number[][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = '#3f72b8'; g.fill(); g.strokeStyle = W; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(); };
  const cx = 372, both = (pts: number[][]) => [...pts, ...pts.slice().reverse().map(([x, y]) => [2 * cx - x, y])];
  g.save(); g.translate(2, 36); g.scale(0.86, 0.86);   // drawing keeps clear of the right edge, where the rivet gun works
  // wings, tailplane, fuselage (each mirrored about cx)
  shape(both([[cx - 20, 150], [cx - 130, 168], [cx - 285, 214], [cx - 300, 232], [cx - 290, 248], [cx - 120, 250], [cx - 20, 256]]));
  shape(both([[cx - 12, 336], [cx - 110, 372], [cx - 122, 388], [cx - 108, 398], [cx - 12, 396]]));
  shape(both([[cx, 40], [cx - 18, 48], [cx - 29, 76], [cx - 31, 150], [cx - 30, 260], [cx - 13, 400], [cx - 6, 428]]));
  line([[cx, 300], [cx, 424]], W, 8);                                            // fin
  line([[cx - 25, 74], [cx + 25, 74]], W, 4); line([[cx - 24, 108], [cx, 94], [cx + 24, 108]], W, 4);   // nose glazing, cockpit
  for (const s of [-1, 1]) {
    line([[cx + s * 135, 232], [cx + s * 282, 234]], W, 3);                      // aileron
    for (const [dx, y] of [[88, 124], [170, 140]]) { const x = cx + s * dx;
      shape([[x - 18, y], [x + 18, y], [x + 16, y + 50], [x + 8, y + 72], [x - 8, y + 72], [x - 16, y + 50]]);
      line([[x - 34, y - 8], [x + 34, y - 8]], Y, 7); g.fillStyle = Y; g.beginPath(); g.arc(x, y - 6, 8, 0, 6.2832); g.fill();
    }
  }
  const dim = (a: number[], b: number[]) => { line([a, b], Y, 4); const u = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (const [p, d] of [[a, 0], [b, Math.PI]] as [number[], number][]) { const t = u + d; line([[p[0] + 18 * Math.cos(t + 0.45), p[1] + 18 * Math.sin(t + 0.45)], p, [p[0] + 18 * Math.cos(t - 0.45), p[1] + 18 * Math.sin(t - 0.45)]], Y, 4); } };
  dim([72, 456], [672, 456]); line([[72, 252], [72, 470]], Y, 2); line([[672, 252], [672, 470]], Y, 2);
  g.fillStyle = NAVY; g.fillRect(cx - 140, 438, 280, 38); label(g, 'SPAN 103 FT 9 IN', cx, 458, 28, Y, 270);
  dim([44, 40], [44, 428]); line([[30, 40], [cx - 30, 40]], Y, 2); line([[30, 428], [cx - 30, 428]], Y, 2);
  g.save(); g.translate(44, 334); g.rotate(-Math.PI / 2); g.fillStyle = NAVY; g.fillRect(-84, -18, 168, 36); label(g, '74 FT 9 IN', 0, 1, 27, Y, 160); g.restore();
  // title block and callouts
  label(g, 'B-17F', 862, 82, 100, W, 280); label(g, 'FLYING FORTRESS', 862, 152, 32, W, 280); line([[728, 182], [996, 182]], W, 4);
  const call = (text: string, y: number, to: number[]) => { line([[724, y], [700, y], to], W, 4); g.fillStyle = Y; g.beginPath(); g.arc(to[0], to[1], 9, 0, 6.2832); g.fill();
    g.fillStyle = '#f4faff'; g.fillRect(724, y - 31, 276, 62); label(g, text, 862, y + 2, 38, NAVY, 256); };
  call('4 ENGINES', 236, [cx + 182, 160]); call('MAIN WING', 330, [cx + 232, 232]); call('TAIL GUN', 424, [cx + 12, 420]);
  g.restore();
});
/** a curved aluminium skin panel clamped on a four-legged trestle, a row of rivets along its edge; p = floor under it.
 *  plan: the panel becomes a B-17 blueprint board turned to the camera, its right edge where the panel stood */
export const RivetBench: React.FC<Place & {plan?: boolean}> = ({p, ry = 0, s = 1, plan}) => {
  const skin = flat('#8796a6'), steel = flat('#3a4554');
  if (plan) return <group position={p} rotation={[0, ry, 0]} scale={s}>
    <group position={[-0.6, 0, 0]} rotation={[0, 0.22, 0]}>
      {[-0.4, 0.4].map((x) => [-0.2, 0.2].map((z) => <Rod key={x + ':' + z} a={[x * 1.15, 0, z]} b={[x, 0.55, z * 0.15]} r={0.026} m={steel} />))}
      <B m={steel} p={[0, 0.555, 0]} s={[0.96, 0.04, 0.12]} />
      <B m={flat('#e8e2d2')} p={[0, 0.883, 0]} s={[1.14, 0.615, 0.04]} />
      <B m={lazy('b17plan', () => new THREE.MeshBasicMaterial({color: '#e6e6e6', map: b17Art()}))} g={plane} p={[0, 0.883, 0.022]} s={[1.1, 0.55, 1]} sh={false} />
    </group>
  </group>;
  return <group position={p} rotation={[0, ry, 0]} scale={s}>
    {[-0.2, 0.2].map((x) => [-0.28, 0.28].map((z) => <Rod key={x + ':' + z} a={[x * 1.3, 0, z * 1.2]} b={[x * 0.6, 0.46, z]} r={0.028} m={steel} />))}
    <B m={steel} p={[0, 0.48, 0]} s={[0.34, 0.05, 0.66]} />
    <B m={skin} p={[0, 0.75, 0]} r={[0, 0, 0.12]} s={[0.07, 0.52, 0.8]} />
    {Array.from({length: 7}, (_, i) => -0.33 + i * 0.11).map((z) => <B key={z} m={steel} g={sph} p={[0.012, 0.93, z]} s={[0.036, 0.015, 0.015]} sh={false} />)}
  </group>;
};
/** rivet gun held at p, nozzle toward dir (world, horizontal) */
export const RivetGun: React.FC<{p: V3; yaw: number}> = ({p, yaw}) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <B m={flat('#2c3440')} g={cyl} r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.07]} s={[0.04, 0.16, 0.04]} />
    <B m={flat('#cfae45')} g={cyl} r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.17]} s={[0.018, 0.07, 0.018]} />
  </group>
);
/** sparks flying from p: a pure function of the frame f (each spark re-launches on its own short cycle) */
export const Sparks: React.FC<{p: V3; f: number; n?: number; seed?: number}> = ({p, f, n = 22, seed = 91}) => {
  const r = seeded(seed), hot = glow(4.2, 2.2, 0.35);
  return <group position={p}>
    {Array.from({length: n}, (_, i) => {
      const per = 9 + Math.floor(r() * 8), off = Math.floor(r() * per), a = r() * 6.283, sp = 0.5 + r() * 1.1, up = 0.3 + r() * 1.3;
      const u = (((f + off) % per) + per) % per / 30, v: V3 = [Math.cos(a) * sp * 0.6 + 0.5, up - 9.8 * u, Math.sin(a) * sp];
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...v).normalize()), k = 1 - u * 30 / per;
      return <mesh key={i} geometry={box} material={hot} position={[v[0] * u, up * u - 4.9 * u * u, v[2] * u]} quaternion={q} scale={[0.1 * k + 0.016, 0.014, 0.014]} />;
    })}
    <mesh geometry={sph} material={hot} scale={0.022 + 0.012 * Math.abs(Math.sin(f * 2.1))} />
  </group>;
};
