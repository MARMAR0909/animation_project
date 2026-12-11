// The 4 sets of Short #4.
//   A  rooftop suburb on the flat roof of the plant: RoofShell (slab + painted lawns / burlap streets), RoofPlant (bare factory
//      roof gear), Suburb (houses with solid roofs, feather trees, flat cars, sign, laundry), Surroundings (sky, city, plant walls)
//   B  factory floor under the roof: closed box (the lifted RoofShell is its ceiling), steel trusses, B-17 line, amber lamps
//   C  art-department drafting room, closed     D  dentist waiting room, closed
// Static geometry; anything that changes comes in as a parameter.
import React from 'react';
import * as THREE from 'three';
import {B, Rod, flat, textured, pattern, paint, lazy, glow, glass, geo, cyl, plane, sph, seeded, lawnPattern,
  House, FeatherTree, StreetSign, LaundryLine, B17, DraftTable, Poster} from './props';
import {Terrain, PlantBunker, Sedan40} from './env';
import {PATHS, A, B as PB, C as PC, D as PD, FH, ROOF, STREET_Z, STREET_W, CROSS_X, CROSS_W, HOUSES, TREES, HERO_TREE, SIGN_P, SIGN_S, LAUNDRY_P, LAUNDRY_W, CARS_FLAT, PLANES} from './layout';
import type {V3} from '../../engine/core/clock';

const cl01 = (x: number) => Math.max(0, Math.min(1, x));
const rd = ROOF.z1 - ROOF.z0, rzc = (ROOF.z0 + ROOF.z1) / 2;

// ====================================================================================================================
// SET A
// ====================================================================================================================
const deckM = () => pattern('deck', '#6b665c', (g) => { const r = seeded(13); for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; g.fillRect(r() * 256, r() * 256, 3, 3); }
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); }, 7, 8);
/** painted burlap made to read as weathered asphalt: dark grey grit, tar patches, hairline cracks, a faint weave */
const asphaltM = (k: string, rx: number, ry: number, warmKey = false) => pattern('asphalt' + k + (warmKey ? 'g' : ''), warmKey ? '#404956' : '#48494c', (g) => { const r = seeded(41);
  for (let i = 0; i < 1500; i++) { g.fillStyle = r() > 0.5 ? 'rgba(220,218,210,.13)' : 'rgba(0,0,0,.2)'; g.fillRect(r() * 256, r() * 256, 2, 2); }
  for (let i = 0; i < 5; i++) { g.fillStyle = r() > 0.5 ? 'rgba(20,20,22,.28)' : 'rgba(150,146,136,.13)'; g.beginPath(); g.ellipse(30 + r() * 196, 30 + r() * 196, 14 + r() * 28, 8 + r() * 18, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(12,12,14,.55)'; g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (r() - 0.5) * 36; y += (r() - 0.5) * 36; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(170,175,185,.07)'; g.lineWidth = 1; for (let i = 0; i < 256; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } }, rx, ry);
/** painted lawn rectangles [x0, x1, z0, z1, colour], x relative to A.cx */
const LAWNS: [number, number, number, number, string][] = [
  [-13.6, -6.6, -13.6, -7.2, '#687a50'], [-6.6, 3.9, -13.6, -7.2, '#758556'], [6.5, 13.6, -13.6, -7.2, '#5d7048'],
  [-13.6, -3, -7.2, 0.1, '#718253'], [-3, 3.9, -7.2, 0.1, '#637649'], [6.5, 13.6, -7.2, 0.1, '#788758'],
  [-13.6, -6, 2.9, 17.6, '#5f7249'], [-6, 3.9, 2.9, 17.6, '#6d7f52'], [6.5, 13.6, 2.9, 9.6, '#667a4b'], [6.5, 13.6, 9.6, 17.6, '#758456'],
];
/**
 * The roof itself (this is what XRayCutaway wraps): slab with its top at y = 0, low parapet, and the painted camouflage flat on it.
 * lawns / streets 0..1 roll the paint out from the back of the roof.
 */
export const RoofShell: React.FC<{lawns?: number; streets?: number; golden?: boolean}> = ({lawns = 1, streets = 1, golden = false}) => {
  const cx = A.cx, lk = cl01(lawns), sk = cl01(streets);
  const walk = flat('#a29d90'), curb = flat('#bcb7a9'), paintM = flat('#d6c98e'), edge = flat('#827b6e');
  return (
    <group>
      <B m={deckM()} p={[cx, -ROOF.slab / 2, rzc]} s={[ROOF.w, ROOF.slab, rd]} sh={false} />
      {[-1, 1].map((s) => <B key={s} m={edge} p={[cx + s * (ROOF.w / 2 - 0.1), 0.09, rzc]} s={[0.2, 0.18, rd]} />)}
      {[ROOF.z0 + 0.1, ROOF.z1 - 0.1].map((z) => <B key={z} m={edge} p={[cx, 0.09, z]} s={[ROOF.w - 0.4, 0.18, 0.2]} />)}
      {lk > 0.01 && LAWNS.map(([x0, x1, z0, z1, c], i) => { const k = cl01(lk * 1.6 - i * 0.065); if (k <= 0.01) return null; const d = (z1 - z0) * k;
        return <B key={i} m={lawnPattern('lawn' + i, c, (x1 - x0) / 2, (z1 - z0) / 2)} p={[cx + (x0 + x1) / 2, 0.006, z0 + d / 2]} s={[x1 - x0 - 0.04, 0.012, d]} sh={false} />; })}
      {sk > 0.01 && <>
        <B m={asphaltM('x', 12, 1.4, golden)} p={[cx - ROOF.w / 2 + 0.3 + (ROOF.w - 0.6) * sk / 2, 0.012, STREET_Z]} s={[(ROOF.w - 0.6) * sk, 0.014, STREET_W]} sh={false} />
        <B m={asphaltM('z', 1.2, 15, golden)} p={[CROSS_X, 0.014, ROOF.z0 + 0.3 + (rd - 0.6) * sk / 2]} s={[CROSS_W, 0.014, (rd - 0.6) * sk]} sh={false} />
        {sk > 0.99 && <>
          {/* sidewalks and raised curbs, broken at the crossing */}
          {[-1, 1].map((q) => ([[-13.7, CROSS_X - cx - CROSS_W / 2], [CROSS_X - cx + CROSS_W / 2, 13.7]]).map(([x0, x1]) => <React.Fragment key={q + ':' + x0}>
            <B m={walk} p={[cx + (x0 + x1) / 2, 0.016, STREET_Z + q * (STREET_W / 2 + 0.24)]} s={[x1 - x0, 0.016, 0.34]} sh={false} />
            <B m={curb} p={[cx + (x0 + x1) / 2, 0.036, STREET_Z + q * (STREET_W / 2 + 0.035)]} s={[x1 - x0, 0.072, 0.1]} sh={false} />
          </React.Fragment>))}
          {[-1, 1].map((q) => ([[ROOF.z0 + 0.3, STREET_Z - STREET_W / 2], [STREET_Z + STREET_W / 2, ROOF.z1 - 0.3]]).map(([z0, z1]) =>
            <B key={q + ':' + z0} m={curb} p={[CROSS_X + q * (CROSS_W / 2 + 0.035), 0.036, (z0 + z1) / 2]} s={[0.1, 0.072, z1 - z0]} sh={false} />))}
          {/* painted lane dashes down both roads */}
          {Array.from({length: 18}, (_, i) => -13 + i * 1.55).filter((x) => Math.abs(x - (CROSS_X - cx)) > CROSS_W / 2 + 0.4).map((x) => <B key={x} m={paintM} p={[cx + x, 0.023, STREET_Z]} s={[0.8, 0.006, 0.085]} sh={false} />)}
          {Array.from({length: 20}, (_, i) => -13 + i * 1.55).filter((z) => Math.abs(z - STREET_Z) > STREET_W / 2 + 0.4).map((z) => <B key={'v' + z} m={paintM} p={[CROSS_X, 0.025, z]} s={[0.085, 0.006, 0.8]} sh={false} />)}
        </>}
      </>}
    </group>
  );
};
/** the bare factory roof (before the camouflage): sawtooth skylights, vents, pipes: unmistakably industrial from the air */
export const RoofPlant: React.FC = () => {
  const cx = A.cx, metal = flat('#5f6055'), dark = flat('#44453c'), pane = flat('#2f322d');
  return (
    <group>
      {[-10.5, -5.7, -0.9, 13.4].map((z) => <group key={z} position={[cx - 3.5, 0, z]}>
        <B m={metal} p={[0, 0.36, -0.16]} r={[0.42, 0, 0]} s={[17, 0.07, 1.65]} /><B m={pane} p={[0, 0.34, 0.6]} s={[17, 0.68, 0.07]} />
        {Array.from({length: 15}, (_, i) => -8.4 + i * 1.2).map((x) => <B key={x} m={metal} p={[x, 0.34, 0.645]} s={[0.07, 0.68, 0.03]} sh={false} />)}
      </group>)}
      {[-9, -3, 3, 9, 14].map((z) => <group key={z} position={[cx + 10, 0, z]}><B m={metal} g={cyl} p={[0, 0.35, 0]} s={[0.6, 0.7, 0.6]} /><B m={dark} g={cyl} p={[0, 0.76, 0]} s={[0.75, 0.12, 0.75]} /></group>)}
      <Rod a={[cx + 7.4, 0.2, ROOF.z0 + 1]} b={[cx + 7.4, 0.2, ROOF.z1 - 1]} r={0.2} m={dark} />
      <Rod a={[cx - 12.6, 0.14, ROOF.z0 + 1]} b={[cx - 12.6, 0.14, ROOF.z1 - 1]} r={0.14} m={metal} />
      {[-8, -3, 2].map((x) => <B key={x} m={dark} p={[cx + x, 0.35, 15.9]} s={[2.2, 0.7, 1.5]} />)}
    </group>
  );
};
export type Camo = {lawns: number; streets: number; houses: number; trees: number};
export const FULL_CAMO: Camo = {lawns: 1, streets: 1, houses: 1, trees: 1};
/** staggered 0..1 progress of item i of n for a group progress k */
const stag = (k: number, i: number, n: number) => cl01(k * (1 + 0.12 * (n - 1)) - 0.12 * i);
/** everything standing on the camouflaged roof. treeBuild 0..1 = how feathered the hero tree is (s07). */
export const Suburb: React.FC<{camo?: Camo; treeBuild?: number; laundry?: number; sway?: number; fences?: boolean; heroTree?: boolean}> = ({camo = FULL_CAMO, treeBuild = 1, laundry = 0, sway = 0, fences = true, heroTree = true}) => (
  <group>
    {HOUSES.map(([p, w, r], i) => <House key={i} p={p} wall={w} roof={r} path={PATHS[i]} up={stag(camo.houses, i, HOUSES.length)} />)}
    {TREES.map((p, i) => <FeatherTree key={i} p={p} seed={11 + i * 7} s={0.92 + (i % 3) * 0.09} up={stag(camo.trees, i, TREES.length)} />)}
    {heroTree && <FeatherTree p={HERO_TREE} seed={97} up={camo.trees > 0 ? 1 : 0} build={treeBuild} />}
    {CARS_FLAT.map(([p, ry, col], i) => <Sedan40 key={i} p={p} ry={ry} col={col} s={0.74} up={stag(camo.streets, i, 3)} />)}
    <StreetSign p={SIGN_P} s={SIGN_S} />
    {camo.houses > 0.5 && <LaundryLine p={LAUNDRY_P} w={LAUNDRY_W} take={laundry} sway={sway} />}
    {/* picket fences along the backyard edges */}
    {fences && camo.houses > 0.5 && [[-6, 3.4, 12], [-6, 3.4, 16.4]].map(([x0, x1, z]) => <group key={z}>
      {Array.from({length: Math.round((x1 - x0) / 0.34)}, (_, i) => <B key={i} m={flat('#f3eede')} p={[A.cx + x0 + i * 0.34, 0.22, z]} s={[0.08, 0.44, 0.03]} />)}
      <B m={flat('#f3eede')} p={[A.cx + (x0 + x1) / 2 - 0.17, 0.3, z - 0.025]} s={[x1 - x0, 0.05, 0.025]} />
    </group>)}
  </group>
);

export type SkyKind = 'day' | 'golden';
const skyArt = (k: SkyKind) => paint(1024, 512, (g) => {
  const v = g.createLinearGradient(0, 0, 0, 512);
  const stops: [number, string][] = k === 'day' ? [[0, '#2f6fd0'], [0.3, '#6aa6e6'], [0.46, '#bfdcf2'], [0.52, '#e4eef4'], [1, '#d4dde4']] : [[0, '#3c4a9c'], [0.26, '#8a74ae'], [0.42, '#ee9a76'], [0.5, '#ffd08a'], [1, '#d8a080']];
  stops.forEach(([o, c]) => v.addColorStop(o, c)); g.fillStyle = v; g.fillRect(0, 0, 1024, 512);
  const r = seeded(k === 'day' ? 23 : 29); g.fillStyle = k === 'day' ? 'rgba(255,255,255,.75)' : 'rgba(255,214,180,.6)';
  for (let i = 0; i < 26; i++) { const x = r() * 1024, y = 130 + r() * 90, w = 26 + r() * 40; for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x + (j - 2) * w * 0.55, y + (r() - 0.5) * 6, w * (0.5 + r() * 0.4), 4 + r() * 6, 0, 0, 7); g.fill(); } }
});
/** the world around the rooftop (A only): sky dome, countryside and town to the horizon, the plant's walls under the roof edge */
export const Surroundings: React.FC<{sky: SkyKind}> = ({sky}) => {
  const cx = A.cx;
  return (
    <group>
      <mesh position={[cx, -FH, rzc]} scale={150} renderOrder={-1} geometry={sph}><meshBasicMaterial map={lazy('sky' + sky, () => skyArt(sky))} key={sky} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      <Terrain p={[cx, -FH - 0.02, rzc]} />
      <PlantBunker cx={cx} />
    </group>
  );
};

// ====================================================================================================================
// SET B: the factory floor under the roof. Inner box x B.cx ± ROOF.w/2, z ROOF.z0..z1, y 0..FH - slab; ceiling = RoofShell.
// ====================================================================================================================
const facBrick = (k: string, rx: number) => pattern('facWall' + k, '#59636f', (g) => { const r = seeded(8); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `hsl(${206 + r() * 14},${12 + r() * 6}%,${42 + r() * 9}%)`; g.fillRect(x * 64 + (y % 2) * 32 - 32, y * 32, 60, 28); } }, rx, 5);
/** front and side walls of the factory: in the cutaway shots these go inside XRayCutaway together with the roof */
export const FactoryShell: React.FC = () => {
  const cx = PB.cx, w = ROOF.w, h = FH - ROOF.slab;
  return (<group>
    <B m={facBrick('front', 9)} p={[cx, h / 2, ROOF.z1 - 0.15]} s={[w, h, 0.3]} sh={false} />
    {[-1, 1].map((s) => <B key={s} m={facBrick('side', 10)} p={[cx + s * (w / 2 - 0.15), h / 2, rzc]} s={[0.3, h, rd - 0.6]} sh={false} />)}
  </group>);
};
/** the evening city around the cutaway */
export const CutawayGround: React.FC = () => <Terrain p={[PB.cx, -0.22, rzc]} far={112} />;
export const Factory: React.FC = () => {
  const cx = PB.cx, w = ROOF.w, h = FH - ROOF.slab;
  const floor = pattern('facFloor', '#5f686f', (g) => { const r = seeded(19); for (let i = 0; i < 500; i++) { g.fillStyle = r() > 0.5 ? 'rgba(235,245,255,.09)' : 'rgba(0,0,0,.1)'; g.fillRect(r() * 256, r() * 256, 4, 4); } g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256); }, 9, 10);
  const steel = flat('#5d6b7c'), yellow = flat('#cfae45'), wood = flat('#8c745a'), amber = glow(2.5, 1.9, 1.0);
  const windows = textured('facWindows', () => paint(1024, 256, (g) => { g.fillStyle = '#263040'; g.fillRect(0, 0, 1024, 256); for (let i = 0; i < 8; i++) { const v = g.createLinearGradient(0, 20, 0, 236); v.addColorStop(0, '#8fb0e8'); v.addColorStop(1, '#f4d9b4'); g.fillStyle = v; g.fillRect(i * 128 + 14, 20, 100, 216); g.fillStyle = '#263040'; g.fillRect(i * 128 + 61, 20, 6, 216); g.fillRect(i * 128 + 14, 124, 100, 6); } }));
  const trussZ = [-11, -5.5, 0, 5.5, 11];
  return (
    <group>
      <B m={floor} p={[cx, -0.1, rzc]} s={[w, 0.2, rd]} sh={false} />
      <B m={facBrick('back', 9)} p={[cx, h / 2, ROOF.z0 + 0.15]} s={[w, h, 0.3]} sh={false} />
      <B m={windows} g={plane} p={[cx, 5, ROOF.z0 + 0.31]} s={[w - 2, 2.6, 1]} sh={false} />
      {/* painted safety lanes */}
      {[-9, 9].map((x) => <B key={x} m={yellow} p={[cx + x, 0.006, rzc]} s={[0.14, 0.012, rd - 1]} sh={false} />)}
      {/* columns on footings, crane rails, steel trusses under the roof */}
      {[-w / 2 + 0.65, -9.6, 9.6, w / 2 - 0.65].map((x) => [-11, 0, 11].map((z) => <group key={x + ':' + z} position={[cx + x, 0, z]}><B m={steel} p={[0, h / 2, 0]} s={[0.28, h, 0.28]} /><B m={yellow} p={[0, 0.2, 0]} s={[0.46, 0.4, 0.46]} /></group>))}
      {[-9.6, 9.6].map((x) => <B key={x} m={yellow} p={[cx + x, 6.2, rzc]} s={[0.22, 0.26, rd - 0.6]} />)}
      {trussZ.map((z) => <group key={z}>
        {[h - 0.12, h - 1.15].map((y) => <B key={y} m={steel} p={[cx, y, z]} s={[w - 0.6, 0.14, 0.14]} sh={false} />)}
        {Array.from({length: 18}, (_, i) => i).map((i) => { const x0 = cx - w / 2 + 0.3 + i * (w - 0.6) / 18, x1 = x0 + (w - 0.6) / 18; return <Rod key={i} a={[x0, i % 2 ? h - 0.12 : h - 1.15, z]} b={[x1, i % 2 ? h - 1.15 : h - 0.12, z]} r={0.045} m={steel} sh={false} />; })}
      </group>)}
      {[-9.6, -3.2, 3.2, 9.6].map((x) => <B key={x} m={steel} p={[cx + x, h - 0.2, rzc]} s={[0.12, 0.12, rd - 0.6]} sh={false} />)}
      {/* hanging work lamps (on rods from the trusses) */}
      {[-6.4, 0, 6.4].map((x) => [-5.5, 5.5].map((z) => <group key={x + ':' + z} position={[cx + x, 0, z]}>
        <Rod a={[0, h - 1.15, 0]} b={[0, 5.5, 0]} r={0.025} m={steel} sh={false} />
        <B m={flat('#2f5a48')} g={geo('lampShade', () => new THREE.CylinderGeometry(0.14, 0.5, 0.34, 18, 1, true))} p={[0, 5.4, 0]} sh={false} />
        <B m={amber} g={sph} p={[0, 5.26, 0]} s={[0.17, 0.1, 0.17]} sh={false} />
      </group>))}
      {[[-6.4, -5.5], [6.4, -5.5], [-4, 5.5], [6.4, 6], [0, 12]].map(([x, z]) => <pointLight key={x + ':' + z} position={[cx + x, 4.7, z]} intensity={24} distance={13} decay={1.5} color="#ffcf8c" />)}
      {[[-9, 1], [9, -3], [2, 10]].map(([x, z]) => <pointLight key={'c' + x} position={[cx + x, 5.6, z]} intensity={15} distance={15} decay={1.5} color="#86aef5" />)}
      {/* the bomber line */}
      {PLANES.map(([p, ry, st], i) => <B17 key={i} p={p} ry={ry} stage={st} spin={i} />)}
      {/* scaffolds, benches, crates and spare parts, all standing on the floor */}
      {([[-11.4, -3], [11.4, 2.5], [-11.4, 8]] as [number, number][]).map(([x, z]) => <group key={x + ':' + z} position={[cx + x, 0, z]}>
        {[-0.7, 0.7].map((a) => [-0.9, 0.9].map((b) => <B key={a + ':' + b} m={yellow} p={[a, 1.2, b]} s={[0.08, 2.4, 0.08]} />))}
        {[1.1, 2.35].map((y) => <B key={y} m={wood} p={[0, y, 0]} s={[1.55, 0.08, 1.95]} />)}
        <Rod a={[0.7, 0.05, -0.9]} b={[0.7, 2.3, 0.9]} r={0.03} m={yellow} />
      </group>)}
      {([[7.6, 8.6], [-8, 11.2], [11, -9], [0.6, -10.4]] as [number, number][]).map(([x, z]) => <group key={x + ':' + z} position={[cx + x, 0, z]}>
        <B m={wood} p={[0, 0.86, 0]} s={[2.0, 0.1, 0.8]} />{[-0.9, 0.9].map((a) => [-0.32, 0.32].map((b) => <B key={a + ':' + b} m={steel} p={[a, 0.41, b]} s={[0.08, 0.82, 0.08]} />))}
        <B m={flat('#9c4a44')} p={[-0.5, 1.02, 0]} s={[0.42, 0.22, 0.28]} /><B m={steel} g={cyl} p={[0.35, 0.99, 0.08]} s={[0.16, 0.16, 0.16]} />
      </group>)}
      {([[-12.2, -10.6, 1.0], [-11.1, -10.9, 0.75], [12, 10.5, 0.9], [12.1, 9.3, 0.65], [8.4, -11.6, 0.85]] as [number, number, number][]).map(([x, z, s], i) => <group key={i} position={[cx + x, 0, z]}><B m={wood} p={[0, s / 2, 0]} s={[s, s, s]} /><B m={flat('#6a4a28')} p={[0, s / 2, s / 2 + 0.006]} s={[s * 0.9, 0.08, 0.012]} sh={false} /></group>)}
      <Poster p={[cx - 5, 2.2, ROOF.z0 + 0.3]} id="fly" w={2.4} h={1.4} bg="#f0e2b8" lines={[['KEEP THEM', 62, '#20407a'], ['FLYING', 104, '#b3262e']]} />
    </group>
  );
};

// ====================================================================================================================
// closed room shell: floor, four walls, ceiling. Inner box x cx ± w/2, z 0..d, y 0..h.
// ====================================================================================================================
const Shell: React.FC<{cx: number; w: number; d: number; h: number; floor: THREE.Material; wall: (k: string, rx: number) => THREE.Material; ceil: THREE.Material}> = ({cx, w, d, h, floor, wall, ceil}) => (
  <group>
    <B m={floor} p={[cx, -0.1, d / 2]} s={[w + 0.5, 0.2, d + 0.5]} sh={false} />
    <B m={wall('b', w / 2)} p={[cx, h / 2, -0.1]} s={[w + 0.4, h, 0.2]} sh={false} rc={false} />
    <B m={wall('f', w / 2)} p={[cx, h / 2, d + 0.1]} s={[w + 0.4, h, 0.2]} sh={false} rc={false} />
    {[-1, 1].map((s) => <B key={s} m={wall('s', d / 2)} p={[cx + s * (w / 2 + 0.1), h / 2, d / 2]} s={[0.2, h, d + 0.2]} sh={false} rc={false} />)}
    <B m={ceil} p={[cx, h + 0.125, d / 2]} s={[w + 0.8, 0.25, d + 0.8]} sh={false} rc={false} />
  </group>
);

// ====================================================================================================================
// SET C: art-department drafting room (warm plaster, wood floor, tall window, pinned sketches, drafting tables, lamps)
// ====================================================================================================================
const sketchArt = (k: number) => paint(256, 320, (g) => { g.fillStyle = '#f4ecd4'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#3a4a6a'; g.lineWidth = 4;
  if (k === 0) { g.strokeRect(50, 140, 150, 100); g.beginPath(); g.moveTo(40, 140); g.lineTo(125, 70); g.lineTo(210, 140); g.stroke(); g.strokeRect(105, 180, 40, 60); }
  else if (k === 1) { g.beginPath(); g.arc(128, 130, 70, 0, 7); g.stroke(); g.beginPath(); g.moveTo(128, 200); g.lineTo(128, 280); g.stroke(); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(128, 130); g.lineTo(128 + Math.cos(i) * 66, 130 + Math.sin(i) * 66); g.stroke(); } }
  else { for (let y = 50; y < 270; y += 56) { g.strokeRect(36, y, 84, 36); g.strokeRect(140, y, 80, 36); } }
  g.fillStyle = '#b3262e'; g.beginPath(); g.arc(128, 18, 9, 0, 7); g.fill(); });
export const DraftingRoom: React.FC = () => {
  const {cx, w, d, h} = PC;
  const floor = pattern('drFloor', '#8a5c36', (g) => { const r = seeded(3); for (let i = 0; i < 4; i++) { g.fillStyle = `hsl(28,${28 + r() * 8}%,${28 + r() * 8}%)`; g.fillRect(0, i * 64, 256, 62); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(r() * 256, i * 64, 2, 62); } }, 4.5, 7);
  const wall = (k: string, rx: number) => pattern('drWall' + k, '#d8c294', (g) => { g.fillStyle = '#6a4a30'; g.fillRect(0, 178, 256, 78); g.fillStyle = '#4e3420'; g.fillRect(0, 170, 256, 10); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 3; for (let x = 0; x < 256; x += 64) g.strokeRect(x + 8, 190, 48, 58); }, rx, 1);
  const beam = flat('#4e3420');
  const view = textured('drWindow', () => paint(512, 384, (g) => { const v = g.createLinearGradient(0, 0, 0, 384); v.addColorStop(0, '#7fb2ea'); v.addColorStop(1, '#e8f0f6'); g.fillStyle = v; g.fillRect(0, 0, 512, 384); const r = seeded(77); for (let i = 0; i < 9; i++) { g.fillStyle = r() > 0.5 ? '#8a93a8' : '#a58a7a'; const hh = 70 + r() * 130; g.fillRect(i * 58, 384 - hh, 52, hh); } }));
  return (
    <group>
      <Shell cx={cx} w={w} d={d} h={h} floor={floor} wall={wall} ceil={flat('#6e5238')} />
      {[2, 5, 8, 11].map((z) => <B key={z} m={beam} p={[cx, h - 0.1, z]} s={[w, 0.2, 0.26]} sh={false} rc={false} />)}
      {/* tall window on the back wall */}
      <B m={beam} p={[cx - 1.9, 2.25, 0.03]} s={[2.7, 2.1, 0.06]} sh={false} />
      <B m={view} g={plane} p={[cx - 1.9, 2.25, 0.065]} s={[2.5, 1.9, 1]} sh={false} />
      {[-0.42, 0.42].map((x) => <B key={x} m={beam} p={[cx - 1.9 + x, 2.25, 0.08]} s={[0.06, 1.9, 0.03]} sh={false} />)}
      <B m={beam} p={[cx - 1.9, 2.25, 0.08]} s={[2.5, 0.06, 0.03]} sh={false} />
      {/* pinned sketches and the department sign */}
      {[0, 1, 2].map((i) => <group key={i} position={[cx + 0.75 + i * 1.15, 2.0 + (i % 2) * 0.12, 0.02]}><B m={textured('sketch' + i, () => sketchArt(i))} g={plane} s={[0.82, 1.02, 1]} sh={false} /></group>)}
      <Poster p={[cx + 1.9, 3.15, 0]} id="art" w={2.6} h={0.5} bg="#f4ecd4" lines={[['ART DEPARTMENT', 56, '#20325a']]} />
      {[0, 1, 2].map((i) => <group key={'s' + i} position={[cx - w / 2 + 0.01, 2.0, 2.6 + i * 2.6]} rotation={[0, Math.PI / 2, 0]}><B m={textured('sketch' + i, () => sketchArt(i))} g={plane} s={[0.9, 1.1, 1]} sh={false} /></group>)}
      {/* drafting tables along the walls, plan cabinet, bookshelf, paint pots: all floor-standing */}
      <DraftTable p={[cx - 3.1, 0, 1.5]} ry={0.35} /><DraftTable p={[cx + 3.0, 0, 3.0]} ry={-0.6} /><DraftTable p={[cx - 3.3, 0, 8.2]} ry={0.7} />
      <B m={flat('#7a4f2e')} p={[cx + 2.6, 0.5, 0.45]} s={[1.9, 1.0, 0.7]} />
      {[0.18, 0.45, 0.72].map((y) => <B key={y} m={flat('#c9a24a')} p={[cx + 2.6, y, 0.815]} s={[0.4, 0.04, 0.03]} sh={false} />)}
      {[0, 1, 2].map((i) => <B key={i} m={flat(['#f2ead2', '#e8dcb8', '#cfe0ee'][i])} g={cyl} r={[0, 0, Math.PI / 2]} p={[cx + 2.6, 1.05 + (i % 2) * 0.02, 0.3 + i * 0.13]} s={[0.05, 1.2 - i * 0.15, 0.05]} />)}
      <group position={[cx + w / 2 - 0.22, 0, 7]}><B m={beam} p={[0, 1.2, 0]} s={[0.4, 2.4, 2.2]} />{[0.55, 1.15, 1.75].map((y) => Array.from({length: 9}, (_, i) => <B key={y + ':' + i} m={flat(['#a4483a', '#3f6a58', '#33507a', '#c9a24a'][(i + Math.round(y * 3)) % 4])} p={[-0.21, y + 0.18, -0.95 + i * 0.23]} s={[0.06, 0.34 + (i % 3) * 0.05, 0.15]} sh={false} />))}</group>
      {/* pendant lamps */}
      {[3.6, 8.4].map((z) => <group key={z}><Rod a={[cx, h, z]} b={[cx, 2.95, z]} r={0.016} m={beam} sh={false} /><B m={flat('#2f5a48')} g={geo('lampShadeS', () => new THREE.CylinderGeometry(0.07, 0.28, 0.22, 18, 1, true))} p={[cx, 2.9, z]} sh={false} /><B m={glow(2.4, 1.8, 1.0)} g={sph} p={[cx, 2.82, z]} s={[0.09, 0.06, 0.09]} sh={false} />
        <pointLight position={[cx, 2.65, z]} intensity={11} distance={9} decay={1.6} color="#ffd28a" /></group>)}
      <pointLight position={[cx - 1.9, 2.4, 1.2]} intensity={5} distance={7} decay={1.6} color="#cfe2ff" />
      <pointLight position={[cx + 1.5, 2.5, 7]} intensity={6} distance={9} decay={1.6} color="#fff0d8" />
    </group>
  );
};

// ====================================================================================================================
// SET D: dentist waiting room (mint walls, checker floor, row of chairs, magazine table, reception desk, tooth poster)
// ====================================================================================================================
const WaitChair: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    {[-0.23, 0.23].map((x) => [-0.2, 0.2].map((z) => <B key={x + ':' + z} m={flat('#8a929c')} g={cyl} p={[x, 0.2, z]} s={[0.022, 0.4, 0.022]} />))}
    <B m={flat('#e2894e')} p={[0, 0.43, 0]} s={[0.56, 0.08, 0.5]} /><B m={flat('#e2894e')} p={[0, 0.76, -0.23]} s={[0.56, 0.48, 0.07]} />
    {[-0.3, 0.3].map((x) => <group key={x}><B m={flat('#6a4a30')} p={[x, 0.62, 0]} s={[0.06, 0.05, 0.5]} /><B m={flat('#8a929c')} p={[x, 0.52, 0.18]} s={[0.035, 0.18, 0.035]} /></group>)}
  </group>
);
export const DentistRoom: React.FC = () => {
  const {cx, w, d, h} = PD;
  const floor = pattern('dnFloor', '#b9c2b8', (g) => { g.fillStyle = '#5f9284'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); }, 6, 10);
  const wall = (k: string, rx: number) => pattern('dnWall' + k, '#93c4b3', (g) => { g.fillStyle = '#d6cdb4'; g.fillRect(0, 168, 256, 88); g.fillStyle = '#5a8a7e'; g.fillRect(0, 160, 256, 10); g.fillStyle = 'rgba(255,255,255,.18)'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 8, 160); }, rx, 1);
  const wood = flat('#8a5c36');
  return (
    <group>
      <Shell cx={cx} w={w} d={d} h={h} floor={floor} wall={wall} ceil={flat('#d4d8d0')} />
      <Poster p={[cx + 1.2, 1.95, 0]} id="tooth" w={1.2} h={1.5} bg="#cfe6ff" tooth lines={[['SMILE!', 80, '#20407a'], ['FLOSS DAILY', 46, '#b3262e']]} />
      <Poster p={[cx - 1.35, 2.35, 0]} id="dds" w={2.3} h={0.55} bg="#ffffff" lines={[['DR. MOLAR, D.D.S.', 54, '#20325a']]} />
      {[-2.5, -1.8, -1.1].map((x) => <WaitChair key={x} p={[cx + x, 0, 0.5]} />)}
      {[3.2, 3.95, 4.7].map((z) => <WaitChair key={z} p={[cx - w / 2 + 0.45, 0, z]} ry={Math.PI / 2} />)}
      {/* low magazine table */}
      <group position={[cx - 2.1, 0, 2.4]}><B m={wood} p={[0, 0.4, 0]} s={[0.9, 0.05, 0.6]} />{[-0.4, 0.4].map((x) => [-0.25, 0.25].map((z) => <B key={x + ':' + z} m={wood} p={[x, 0.19, z]} s={[0.05, 0.38, 0.05]} />))}
        {[['#b3262e', -0.18], ['#2f6a9a', 0.1], ['#d9a52c', 0.24]].map(([c, x], i) => <B key={i} m={flat(c as string)} p={[x as number, 0.431 + i * 0.012, (i - 1) * 0.07]} r={[0, (i - 1) * 0.3, 0]} s={[0.28, 0.012, 0.36]} />)}</group>
      {/* reception desk with a call bell, and the inner door */}
      <B m={flat('#f0ead8')} p={[cx + 2.75, 0.52, 1.0]} s={[1.7, 1.04, 0.8]} /><B m={wood} p={[cx + 2.75, 1.07, 1.0]} s={[1.82, 0.07, 0.92]} />
      <B m={glow(1.2, 1.0, 0.5)} g={sph} p={[cx + 2.3, 1.15, 1.25]} s={[0.07, 0.055, 0.07]} sh={false} />
      <group position={[cx + w / 2 - 0.02, 0, 4.2]} rotation={[0, -Math.PI / 2, 0]}><B m={wood} p={[0, 1.1, 0.02]} s={[1.05, 2.2, 0.05]} sh={false} /><B m={glass('#dff0f4', 0.55)} p={[0, 1.65, 0.055]} s={[0.6, 0.6, 0.02]} sh={false} /><B m={flat('#c9a24a')} g={sph} p={[0.38, 1.05, 0.08]} s={[0.05, 0.05, 0.05]} sh={false} /></group>
      {/* ceiling light panels */}
      {[2.8, 6.6, 10].map((z) => <B key={z} m={glow(1.7, 1.75, 1.7)} p={[cx, h - 0.01, z]} s={[1.6, 0.03, 0.55]} sh={false} rc={false} />)}
      <pointLight position={[cx, 2.7, 2.8]} intensity={6.5} distance={8} decay={1.5} color="#f6fbff" />
      <pointLight position={[cx, 2.7, 6.6]} intensity={6.5} distance={9} decay={1.5} color="#ffeccc" />
    </group>
  );
};
