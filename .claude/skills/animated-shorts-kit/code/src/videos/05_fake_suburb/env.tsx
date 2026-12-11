// STORY environment for Short #4 (polish pass): the rolling countryside / neighbourhood that runs to the horizon, the grounded
// WWII plant (thick concrete walls, buttresses, earth berm) under the rooftop town, the 1940s sedan, the lifted burlap road
// corner (s10) and the soldier's clipboard (s03). Everything is static or a pure function of its parameters.
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {INK} from '../../engine/look/draw';
import type {V3} from '../../engine/core/clock';
import {B, Rod, flat, textured, pattern, paint, lazy, glass, geo, cyl, sph, seeded, lawnPattern, type Place, popUp} from './props';
import {FH, ROOF} from './layout';

const rd = ROOF.z1 - ROOF.z0, rzc = (ROOF.z0 + ROOF.z1) / 2;
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ====================================================================================================================
// 1. terrain: flat round the plant, rolling further out, a wooded ridge closing the horizon; streets, houses and trees all over it
// ====================================================================================================================
const CELL = 14, SPAN = 150;
/** height above the flat ground at (dx, dz) from the plant centre; `far` = radius of the terrain */
const hill = (dx: number, dz: number, far: number) => {
  const r = Math.hypot(dx, dz), roll = sm(34, 62, r), ridge = sm(far * 0.52, far * 0.9, r), a = Math.atan2(dz, dx);
  return roll * (1.5 + 1.3 * Math.sin(dx * 0.085 + 1.3) * Math.cos(dz * 0.071) + 0.9 * Math.sin((dx + dz) * 0.047))
    + ridge * (15 + 4.5 * Math.sin(a * 5 + 0.7) + 3 * Math.sin(a * 11));
};
const riverX = (dz: number) => -58 + 11 * Math.sin(dz / 27);
const groundArt = () => paint(2048, 2048, (g) => {
  const k = 2048 / (2 * SPAN), X = (v: number) => (v + SPAN) * k, r = seeded(57);
  g.fillStyle = '#6f7a54'; g.fillRect(0, 0, 2048, 2048);
  const fields = ['#6a7850', '#78825a', '#5f6e48', '#848462', '#71764e', '#66744c', '#8a8262'];
  for (let x = -SPAN; x < SPAN; x += CELL / 2) for (let z = -SPAN; z < SPAN; z += CELL / 2) { g.fillStyle = fields[Math.floor(r() * fields.length)]; g.fillRect(X(x), X(z), CELL / 2 * k + 1, CELL / 2 * k + 1); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(230,226,180,.16)' : 'rgba(20,34,14,.2)'; g.beginPath(); g.arc(r() * 2048, r() * 2048, 1.5 + r() * 4, 0, 7); g.fill(); }
  for (let v = -SPAN + (SPAN % CELL); v < SPAN; v += CELL) {
    g.fillStyle = '#9c9786'; g.fillRect(X(v - 1.7), 0, 3.4 * k, 2048); g.fillRect(0, X(v - 1.7), 2048, 3.4 * k);
    g.fillStyle = '#57585a'; g.fillRect(X(v - 1.15), 0, 2.3 * k, 2048); g.fillRect(0, X(v - 1.15), 2048, 2.3 * k);
  }
  g.strokeStyle = '#4d7486'; g.lineWidth = 13 * k; g.beginPath(); for (let z = -SPAN; z <= SPAN; z += 5) g[z === -SPAN ? 'moveTo' : 'lineTo'](X(riverX(z)), X(z)); g.stroke();
});
const terrainGeo = (far: number) => geo('terrain' + far, () => {
  const NR = 64, NA = 144, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NR; i++) { const r = far * i / NR; for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, hill(x, z, far), z); uv.push((x + SPAN) / (2 * SPAN), 1 - (z + SPAN) / (2 * SPAN)); } }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
});
const roofPrism = () => geo('envGable', () => { const s = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
  const g = new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false}); g.translate(0, 0, -0.5); return g; });
type Inst = {p: V3; s: V3; ry: number; c: string};
const instanced = (g: THREE.BufferGeometry, list: Inst[]) => {
  const m = new THREE.InstancedMesh(g, lookToon({color: '#ffffff'}), list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((it, i) => { o.position.set(...it.p); o.rotation.set(0, it.ry, 0); o.scale.set(...it.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(it.c)); });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.frustumCulled = false; return m;
};
const town = (far: number) => lazy('town' + far, () => {
  const r = seeded(911), walls: Inst[] = [], roofs: Inst[] = [], trees: Inst[] = [];
  const clear = (x: number, z: number, m: number) => !(Math.abs(x) < 23 + m && Math.abs(z) < 25 + m) && Math.abs(x - riverX(z)) > 8.5 && Math.hypot(x, z) < far - 3;
  const onRoad = (v: number) => { const q = (((v - (SPAN % CELL) + SPAN) % CELL) + CELL) % CELL; return q < 2.4 || q > CELL - 2.4; };
  const o = -SPAN + (SPAN % CELL);
  for (let x = o; x < SPAN; x += CELL) for (let z = o; z < SPAN; z += CELL) for (const [hx, hz] of [[4.3, 3.9], [9.7, 3.9], [4.3, 10.1], [9.7, 10.1]]) {
    const px = x + hx + (r() - 0.5), pz = z + hz + (r() - 0.5) * 0.6, keep = r(), w = 2.8 + r(), h = 1.5 + r() * 0.8, d = 2.4 + r() * 0.5;
    if (!clear(px, pz, 2) || Math.hypot(px, pz) > far * 0.68 || keep < 0.2) continue;
    const y = hill(px, pz, far), ry = r() > 0.75 ? Math.PI / 2 : 0;
    walls.push({p: [px, y + h / 2 - 0.1, pz], s: [w, h, d], ry, c: ['#cfc4a6', '#a9bcc2', '#d8d2c4', '#aebd9e', '#c4a493', '#cdb985'][Math.floor(r() * 6)]});
    roofs.push({p: [px, y + h - 0.1, pz], s: [w + 0.3, 0.8 + r() * 0.35, d + 0.25], ry, c: ['#83493e', '#4d5361', '#6a4e3c', '#49604f', '#8a5a44'][Math.floor(r() * 5)]});
  }
  for (let i = 0; i < 5200 && trees.length < 2300; i++) {
    const a = r() * Math.PI * 2, d = 24 + Math.pow(r(), 0.72) * (far - 27), px = Math.cos(a) * d, pz = Math.sin(a) * d, s = 0.75 + r() * 0.8 + sm(far * 0.55, far * 0.85, d) * 1.5;
    if (!clear(px, pz, 0) || (d < far * 0.66 && (onRoad(px) || onRoad(pz)))) continue;
    trees.push({p: [px, hill(px, pz, far) + s * 0.8, pz], s: [s, s * (1 + r() * 0.35), s], ry: r() * 3, c: ['#4d6440', '#5c7449', '#41573a', '#6a7d4e', '#7a7c48'][Math.floor(r() * 5)]});
  }
  const ball = new THREE.IcosahedronGeometry(1, 1);
  return [instanced(new THREE.BoxGeometry(1, 1, 1), walls), instanced(roofPrism(), roofs), instanced(ball, trees)];
});
/** the countryside round the plant, base (flat part) at p; `far` = outer radius (keep inside the sky sphere) */
export const Terrain: React.FC<{p: V3; far?: number}> = ({p, far = 146}) => (
  <group position={p}>
    <mesh geometry={terrainGeo(far)} material={textured('countryside', groundArt)} frustumCulled={false} />
    {town(far).map((m, i) => <primitive key={far + ':' + i} object={m} />)}
  </group>
);

// ====================================================================================================================
// 2. the plant under the roof: thick weathered concrete, slit windows, buttresses, heavy parapet, grassed earth berm, blast doors
// ====================================================================================================================
const concreteM = (k: string, rx: number) => pattern('bunker' + k, '#8d877a', (g) => {
  const r = seeded(83);
  for (let i = 0; i < 700; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,248,230,.1)' : 'rgba(30,26,18,.13)'; g.fillRect(r() * 256, r() * 256, 3 + r() * 4, 2 + r() * 3); }
  for (let i = 0; i < 22; i++) { g.fillStyle = 'rgba(48,40,28,.17)'; g.fillRect(r() * 256, 0, 3 + r() * 9, 40 + r() * 190); }          // rain streaks
  for (const [x, y, c] of [[40, 70, 'rgba(78,84,52,.55)'], [180, 40, 'rgba(96,74,50,.5)'], [150, 170, 'rgba(70,78,50,.45)'], [20, 200, 'rgba(96,74,50,.4)']] as [number, number, string][]) { g.fillStyle = c; for (let j = 0; j < 6; j++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * 60, y + (r() - 0.5) * 34, 16 + r() * 26, 9 + r() * 15, r() * 3, 0, 7); g.fill(); } }
  g.strokeStyle = 'rgba(35,30,22,.45)'; g.lineWidth = 3; for (const y of [2, 86, 170]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  for (const x of [58, 170]) { g.fillStyle = '#5c574c'; g.fillRect(x - 6, 34, 44, 24); g.fillStyle = '#1e211e'; g.fillRect(x, 40, 32, 12); }   // small deep slits
}, rx, 1);
const BERM = {top: 5.1, out: 6.5};
const bermGeo = () => geo('berm', () => {
  const hw = ROOF.w / 2, hd = rd / 2, T = BERM.top, o = BERM.out, pos: number[] = [], uv: number[] = [];
  const inner: [number, number][] = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]], outer: [number, number][] = [[-hw - o, -hd - o], [hw + o, -hd - o], [hw + o, hd + o], [-hw - o, hd + o]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a: V3 = [inner[i][0], T, inner[i][1]], b: V3 = [inner[j][0], T, inner[j][1]], c: V3 = [outer[j][0], 0, outer[j][1]], d: V3 = [outer[i][0], 0, outer[i][1]];
    const L = Math.hypot(outer[j][0] - outer[i][0], outer[j][1] - outer[i][1]) / 8;
    for (const [q, u, v] of [[a, 0, 1], [b, L, 1], [c, L, 0], [a, 0, 1], [c, L, 0], [d, 0, 0]] as [V3, number, number][]) { pos.push(...q); uv.push(u, v); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
});
const bermM = () => lazy('bermM', () => { const base = lawnPattern('bermLawn', '#65714a', 1, 1) as THREE.MeshToonMaterial, m = base.clone(); m.onBeforeCompile = base.onBeforeCompile; m.customProgramCacheKey = base.customProgramCacheKey; m.side = THREE.DoubleSide; return m; });
const bushes = () => lazy('bushes', () => {
  const r = seeded(131), list: Inst[] = [], hw = ROOF.w / 2, hd = rd / 2;
  for (let i = 0; i < 210; i++) {
    const side = Math.floor(r() * 4), t = r() * 2 - 1, u = 0.12 + r() * 0.82, ex = BERM.out * u, y = BERM.top * (1 - u);
    const [x, z] = side < 2 ? [(side ? 1 : -1) * (hw + ex), t * (hd + ex)] : [t * (hw + ex), (side === 3 ? 1 : -1) * (hd + ex)];
    if (side === 3 && Math.abs(x) < 6.2) continue;                                   // keep the blast doors clear
    const s = 0.25 + r() * 0.55; list.push({p: [x, y + s * 0.3, z], s: [s * 1.25, s * 0.8, s * 1.25], ry: r() * 3, c: ['#4a5c36', '#5f6e40', '#3f5032', '#76704a'][Math.floor(r() * 4)]});
  }
  return instanced(new THREE.IcosahedronGeometry(1, 1), list);
});
/** walls, buttresses, berm and doors of the plant under the roof deck (roof top at y = 0, ground at y = -FH) */
export const PlantBunker: React.FC<{cx: number}> = ({cx}) => {
  const h = FH - ROOF.slab, mid = -ROOF.slab - h / 2, cap = flat('#79736a'), steel = flat('#3d433c'), dark = flat('#4c483f');
  const bx = Array.from({length: 6}, (_, i) => -11.5 + i * 4.6), bz = Array.from({length: 7}, (_, i) => -12 + i * 4.67);
  return (
    <group position={[cx, 0, rzc]}>
      {[-1, 1].map((s) => <B key={s} m={concreteM('side', 6)} p={[s * (ROOF.w / 2 - 0.2), mid, 0]} s={[0.4, h, rd]} sh={false} />)}
      {[-1, 1].map((s) => <B key={'z' + s} m={concreteM('end', 5)} p={[0, mid, s * (rd / 2 - 0.2)]} s={[ROOF.w - 0.8, h, 0.4]} sh={false} />)}
      {/* heavy concrete cornice under the parapet */}
      {[-1, 1].map((s) => <React.Fragment key={s}><B m={cap} p={[s * (ROOF.w / 2 + 0.15), -0.55, 0]} s={[0.55, 0.7, rd + 0.9]} sh={false} /><B m={cap} p={[0, -0.55, s * (rd / 2 + 0.15)]} s={[ROOF.w - 0.2, 0.7, 0.55]} sh={false} /></React.Fragment>)}
      {/* battered buttresses */}
      {[-1, 1].map((s) => bx.map((x) => <B key={s + ':' + x} m={dark} p={[x, -FH / 2 - 0.55, s * (rd / 2 + 0.55)]} r={[-s * 0.1, 0, 0]} s={[0.95, h - 0.5, 0.9]} sh={false} />))}
      {[-1, 1].map((s) => bz.map((z) => <B key={s + ':' + z} m={dark} p={[s * (ROOF.w / 2 + 0.55), -FH / 2 - 0.55, z]} r={[0, 0, s * 0.1]} s={[0.9, h - 0.5, 0.95]} sh={false} />))}
      <group position={[0, -FH, 0]}>
        <mesh geometry={bermGeo()} material={bermM()} frustumCulled={false} />
        <primitive object={bushes()} />
        {/* blast-door portal pushing out through the front berm, rail spur leading away */}
        <group position={[0, 0, rd / 2]}>
          {[-5.2, 5.2].map((x) => <B key={x} m={cap} p={[x, 2.9, 3.4]} s={[1.3, 5.8, 6.8]} sh={false} />)}
          <B m={cap} p={[0, 5.9, 3.4]} s={[11.7, 0.8, 6.8]} sh={false} />
          <B m={steel} p={[0, 2.75, 0.5]} s={[9.2, 5.5, 0.5]} sh={false} />
          {[-3.45, -1.15, 1.15, 3.45].map((x) => <B key={x} m={dark} p={[x, 2.75, 0.78]} s={[0.14, 5.5, 0.1]} sh={false} />)}
          <B m={flat('#b39a46')} p={[0, 5.9, 6.83]} s={[9.2, 0.22, 0.06]} sh={false} />
          {[-1.1, 1.1].map((x) => <B key={x} m={flat('#3a3a36')} p={[x, 0.06, 11]} s={[0.18, 0.12, 20]} sh={false} />)}
          {Array.from({length: 18}, (_, i) => <B key={i} m={flat('#5c4634')} p={[0, 0.03, 1.6 + i * 1.1]} s={[3.2, 0.06, 0.35]} sh={false} />)}
        </group>
      </group>
    </group>
  );
};

// ====================================================================================================================
// 3. 1940s sedan (adapted from kits/downtown/street.tsx Car: rounder crown and fastback tail, pontoon fenders, framed clear glass)
//    length along x (nose +x), wheels on y = 0
// ====================================================================================================================
const sedanBody = () => geo('sedan40', () => {
  const s = new THREE.Shape(); s.moveTo(-1.95, 0.42);
  s.bezierCurveTo(-2.15, 0.68, -2.0, 0.98, -1.55, 1.08); s.lineTo(0.72, 1.1); s.bezierCurveTo(1.4, 1.15, 2.02, 1.02, 2.1, 0.7); s.quadraticCurveTo(2.12, 0.44, 1.98, 0.42); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: 1.3, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.09, bevelSegments: 5, curveSegments: 16}); g.translate(0, 0, -0.65); return g;
});
const sedanRoof = () => geo('sedan40roof', () => {
  const s = new THREE.Shape(); s.moveTo(-1.02, 1.58); s.bezierCurveTo(-0.75, 1.86, 0.15, 1.86, 0.42, 1.64); s.lineTo(0.38, 1.58); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: 1.18, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 4, curveSegments: 14}); g.translate(0, 0, -0.59); return g;
});
const fender = () => geo('fender40', () => new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2));
export const Sedan40: React.FC<Place & {col: string; up?: number}> = ({p, ry = 0, s = 1, col, up = 1}) => {
  if (up <= 0.01) return null;
  const body = flat(col), chrome = flat('#c9ccc6'), tire = flat('#232024'), white = flat('#d9d4c4'), pane = glass('#a8c8dc', 0.26);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={[s, s * Math.max(0.02, popUp(up)), s]}>
      <B m={body} g={sedanBody()} />
      <B m={body} g={sedanRoof()} />
      {/* window frames: rear sail, B pillar, raked windshield posts and header, then the clear glass */}
      {[-0.66, 0.66].map((z) => <React.Fragment key={z}>
        <Rod a={[-1.45, 1.06, z]} b={[-0.98, 1.61, z]} r={0.1} m={body} /><Rod a={[-0.3, 1.06, z]} b={[-0.3, 1.66, z]} r={0.05} m={body} /><Rod a={[0.72, 1.08, z]} b={[0.4, 1.62, z]} r={0.045} m={chrome} />
        <B m={pane} p={[-0.82, 1.37, z]} s={[0.9, 0.5, 0.02]} sh={false} /><B m={pane} p={[0.16, 1.37, z]} s={[0.78, 0.5, 0.02]} sh={false} />
      </React.Fragment>)}
      <Rod a={[0.4, 1.62, -0.66]} b={[0.4, 1.62, 0.66]} r={0.04} m={chrome} /><Rod a={[0.72, 1.09, -0.66]} b={[0.72, 1.09, 0.66]} r={0.035} m={chrome} /><Rod a={[0.56, 1.36, 0]} b={[0.4, 1.62, 0]} r={0.018} m={chrome} />
      <B m={pane} p={[0.56, 1.355, 0]} r={[0, 0, 0.535]} s={[0.02, 0.6, 1.28]} sh={false} />
      <B m={pane} p={[-1.2, 1.35, 0]} r={[0, 0, -0.7]} s={[0.02, 0.66, 1.24]} sh={false} />
      {[-1.28, 1.3].map((x) => [-1, 1].map((z) => <group key={x + ':' + z}>
        <B m={body} g={fender()} p={[x, 0.45, z * 0.74]} s={[0.68, 0.52, 0.27]} />
        <group position={[x, 0.36, z * 0.84]} rotation={[Math.PI / 2, 0, 0]}><B m={tire} g={cyl} s={[0.36, 0.22, 0.36]} /><B m={white} g={cyl} s={[0.25, 0.235, 0.25]} /><B m={chrome} g={cyl} s={[0.15, 0.25, 0.15]} /></group>
      </group>))}
      {[-0.83, 0.83].map((z) => <B key={z} m={tire} p={[0, 0.34, z]} s={[1.5, 0.06, 0.24]} />)}
      {[-2.16, 2.18].map((x) => <B key={x} m={chrome} g={cyl} r={[Math.PI / 2, 0, 0]} p={[x, 0.46, 0]} s={[0.07, 1.68, 0.07]} />)}
      {[-0.2, -0.07, 0.06, 0.19].map((z) => <B key={z} m={chrome} p={[2.17, 0.74, z + 0.005]} s={[0.04, 0.34, 0.05]} sh={false} />)}
      {[-0.55, 0.55].map((z) => <group key={z}><B m={body} g={sph} p={[1.96, 0.88, z]} s={[0.2, 0.16, 0.16]} /><B m={flat('#f2e8c0')} g={sph} p={[2.13, 0.88, z]} s={[0.04, 0.1, 0.1]} sh={false} /></group>)}
    </group>
  );
};

// ====================================================================================================================
// 4. s10: one corner of the "road" lifted: painted asphalt on top, plain burlap weave underneath
// ====================================================================================================================
const weaveM = () => pattern('weave', '#7d735c', (g) => { g.strokeStyle = 'rgba(70,50,25,.45)'; g.lineWidth = 5; for (let i = 0; i < 256; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  const r = seeded(41); for (let i = 0; i < 200; i++) { g.fillStyle = r() > 0.5 ? 'rgba(240,225,185,.18)' : 'rgba(60,40,20,.22)'; g.fillRect(r() * 256, r() * 256, 12, 4); } }, 2, 1.5);
export const BurlapFlap: React.FC<Place> = ({p, ry = 0, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={weaveM()} p={[0, 0.03, 0]} s={[0.95, 0.012, 0.72]} sh={false} />
    <B m={weaveM()} g={cyl} r={[0, 0, Math.PI / 2]} p={[0, 0.12, -0.4]} s={[0.095, 0.98, 0.095]} />
    <B m={flat('#4b4c4f')} g={cyl} r={[0, 0, Math.PI / 2]} p={[0, 0.17, -0.44]} s={[0.075, 0.99, 0.075]} />
    {Array.from({length: 13}, (_, i) => <Rod key={i} a={[-0.45 + i * 0.075, 0.035, 0.36]} b={[-0.46 + i * 0.078, 0.028, 0.45 + (i % 3) * 0.025]} r={0.007} m={flat('#9c875f')} sh={false} />)}
  </group>
);

// ====================================================================================================================
// 5. s03: the clipboard (centre at p, facing +z)
// ====================================================================================================================
const boardArt = () => paint(256, 340, (g) => { g.fillStyle = '#f6f1de'; g.fillRect(0, 0, 256, 340); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(28, 70, 200, 130); g.strokeRect(60, 100, 46, 40); g.strokeRect(140, 100, 46, 40);
  g.fillStyle = '#8a8472'; for (let i = 0; i < 4; i++) g.fillRect(28, 224 + i * 26, 200 - (i % 2) * 50, 9); g.fillStyle = '#b3262e'; g.fillRect(28, 24, 120, 22); });
export const Clipboard: React.FC<{p: V3; r?: V3; s?: number}> = ({p, r = [0, 0, 0], s = 1}) => (
  <group position={p} rotation={r} scale={s}>
    <B m={flat('#5c432c')} s={[0.34, 0.44, 0.025]} />
    <B m={textured('clipPaper', boardArt)} g={geo('clipPlane', () => new THREE.PlaneGeometry(1, 1))} p={[0, -0.012, 0.015]} s={[0.29, 0.38, 1]} sh={false} />
    <B m={flat('#b9bec2')} p={[0, 0.205, 0.022]} s={[0.14, 0.055, 0.025]} sh={false} />
  </group>
);
