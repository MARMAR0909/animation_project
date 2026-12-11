// Short #10 Chunk 2 sets (s09-s16): teenage bedroom, naval operations room, warship + standoff, analogy void with the passport fish.
// Every animated value is a pure function of the story frame `f`.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {woodPlank, plasterWall, carpetPattern, metalRivet} from '../../engine/look/ProceduralMaterials';
import {ContactAO, HangingLamp} from '../../engine/environment/AmbientLife';
import {RadialStarburst} from '../../engine/noxbit/NoxbitFX';
import {SEA_Y, SHIP, OPS, CHART, BEDROOM, BED, VOID_P, FISH_P, DEMAND_P} from './layout';
import {B, Painted, text, toon, Ocean, Ship, Coast} from './props';

type V3 = [number, number, number];
const noteMat = new THREE.MeshBasicMaterial({color: '#7fe0ff', toneMapped: false});
type Room = {x0: number; x1: number; h: number; z0: number; z1: number};

const Shell: React.FC<{r: Room; wall: THREE.Material; floor: THREE.Material}> = ({r: {x0, x1, h, z0, z1}, wall, floor}) => {
  const w = x1 - x0, d = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  return (<group>
    <B m={floor} p={[mx, -0.05, mz]} s={[w, 0.1, d]} shadow={false} />
    <B m={wall} p={[mx, h + 0.05, mz]} s={[w, 0.1, d]} shadow={false} />
    <B m={wall} p={[mx, h / 2, z0 - 0.05]} s={[w, h, 0.1]} shadow={false} />
    <B m={wall} p={[mx, h / 2, z1 + 0.05]} s={[w, h, 0.1]} shadow={false} />
    <B m={wall} p={[x0 - 0.05, h / 2, mz]} s={[0.1, h, d]} shadow={false} />
    <B m={wall} p={[x1 + 0.05, h / 2, mz]} s={[0.1, h, d]} shadow={false} />
  </group>);
};
/** table / bed legs: 4, flush on the floor */
const Legs: React.FC<{p: V3; size: V3; top: number; m: THREE.Material}> = ({p, size, top, m}) => (<group>
  {[-1, 1].map((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} m={m} p={[p[0] + sx * (size[0] / 2 - 0.07), top / 2, p[2] + sz * (size[2] / 2 - 0.07)]} s={[0.09, top, 0.09]} />))}
</group>);

/** s10: the politicians' demand on a grounded two-post placard */
export const DemandSign: React.FC = () => (<group position={[DEMAND_P[0], 0, DEMAND_P[2]]}>
  {[-0.5, 0.5].map((x) => <B key={x} m={toon('#6e3f2a')} p={[x, 0.75, -0.03]} s={[0.05, 1.5, 0.05]} />)}
  <B m={toon('#6e3f2a')} p={[0, DEMAND_P[1], 0]} s={[1.32, 0.62, 0.05]} />
  <Painted k="sendnavy" w={640} h={290} size={[1.24, 0.56]} p={[0, DEMAND_P[1], 0.03]} draw={(g) => {
    g.fillStyle = '#fff6dc'; g.fillRect(0, 0, 640, 290); text(g, 'SEND IN', 320, 80, 94, '#14243f'); text(g, 'THE NAVY!', 320, 200, 100, '#c4141c');
  }} />
  <ContactAO position={[0, 0, 0]} size={[1.1, 0.16]} />
</group>);

// ====================================================================================================================
// s09: a teenager's bedroom, the transistor glowing under the pillow
// ====================================================================================================================
export const Bedroom: React.FC<{f: number}> = ({f}) => {
  const wall = plasterWall({colors: {base: '#3c4f7c', alt: '#445888', dark: '#2a3a60', accent: '#405480', light: '#5a70a0'}, seed: 61});
  const floor = carpetPattern({colors: {base: '#5a3550', alt: '#66405c', dark: '#3c2236', accent: '#c9a24a', light: '#7a5070'}, seed: 62});
  const wood = woodPlank({seed: 63, tile: 0.7});
  const [bx, , bz] = BED.p, [bw, bh, bd] = BED.size, z0 = BEDROOM.z0;
  return (<group>
    <Shell r={BEDROOM} wall={wall} floor={floor} />
    <group position={[bx - 0.55, 1.62, z0 + 0.04]}>
      <Painted k="night" w={256} h={256} size={[0.7, 0.7]} draw={(g) => {
        g.fillStyle = '#0d1838'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff1c0'; g.beginPath(); g.arc(170, 78, 36, 0, 7); g.fill();
        for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 97) % 250, (i * 53) % 230, 2.5, 0, 7); g.fill(); }
        g.strokeStyle = '#8a5a3a'; g.lineWidth = 18; g.strokeRect(0, 0, 256, 256); g.fillStyle = '#8a5a3a'; g.fillRect(122, 0, 12, 256); g.fillRect(0, 122, 256, 12);
      }} />
    </group>
    <Painted k="poster" w={300} h={400} size={[0.48, 0.64]} p={[bx + 0.55, 1.6, z0 + 0.04]} draw={(g) => {
      g.fillStyle = '#f2b632'; g.fillRect(0, 0, 300, 400); text(g, 'ROCK', 150, 80, 84, '#14243f'); text(g, '& ROLL', 150, 165, 70, '#c4141c');
      g.fillStyle = '#14141a'; g.beginPath(); g.arc(150, 295, 80, 0, 7); g.fill(); g.fillStyle = '#c4141c'; g.beginPath(); g.arc(150, 295, 26, 0, 7); g.fill();
    }} />
    <Legs p={BED.p} size={BED.size} top={bh - 0.18} m={wood} />
    <B m={wood} p={[bx, bh - 0.15, bz]} s={[bw, 0.08, bd]} />
    <B m={toon('#e9e4d6')} p={[bx, bh - 0.06, bz]} s={[bw - 0.04, 0.12, bd - 0.04]} />
    <B m={toon('#c4432c')} p={[bx + 0.34, bh + 0.015, bz]} s={[bw - 0.72, 0.06, bd + 0.01]} />
    <B m={wood} p={[bx - bw / 2 - 0.03, 0.4, bz]} s={[0.08, 0.8, bd]} />
    <ContactAO position={BED.p} size={[bw, bd]} />
    {/* transistor radio, half under the raised pillow */}
    <group position={[bx - 0.2, bh + 0.11, bz + 0.17]} rotation={[-0.15, 0, -0.06]}>
      <B m={toon('#d9402c')} p={[0, 0, 0]} s={[0.36, 0.2, 0.09]} />
      <Painted k="transistor" w={360} h={200} size={[0.34, 0.19]} p={[0, 0, 0.047]} draw={(g) => {
        g.fillStyle = '#fff4cf'; g.fillRect(16, 16, 328, 70); text(g, 'CAROLINE', 180, 54, 52, '#c4141c');
        g.fillStyle = '#2a1410'; for (let i = 0; i < 9; i++) g.fillRect(34 + i * 34, 108, 14, 72);
      }} />
      <pointLight position={[0, 0.1, 0.25]} color="#ffb35c" intensity={2.2 + 0.5 * Math.sin(f / 4)} distance={2} decay={1.5} />
    </group>
    <mesh position={[bx - 0.4, bh + 0.24, bz - 0.05]} rotation={[0, 0, -0.28]} scale={[0.3, 0.09, 0.22]} castShadow><sphereGeometry args={[1, 20, 14]} /><primitive object={toon('#f8f4ea')} attach="material" /></mesh>
    {[0, 1, 2, 3].map((i) => { const u = ((f / 40 + i / 4) % 1); return <group key={i} position={[bx - 0.05 + u * 0.5 + 0.06 * Math.sin(f / 7 + i * 2), bh + 0.2 + u * 1.0, bz + 0.2]} rotation={[0, 0, 0.2 * Math.sin(f / 9 + i)]} scale={(0.5 + Math.min(1, u * 4) * 0.5) * (1 - u * 0.4)}>
      <mesh scale={[1.25, 0.95, 1]} material={noteMat}><sphereGeometry args={[0.032, 14, 10]} /></mesh>
      <mesh position={[0.034, 0.07, 0]} material={noteMat}><boxGeometry args={[0.012, 0.14, 0.012]} /></mesh>
      <mesh position={[0.062, 0.12, 0]} rotation={[0, 0, -0.55]} material={noteMat}><boxGeometry args={[0.062, 0.022, 0.012]} /></mesh>
    </group>; })}
    <pointLight position={[bx - 0.9, 1.9, 7.2]} color="#8fb4ff" intensity={5} distance={5} decay={1.4} />
    <pointLight position={[bx + 0.8, 1.3, 9.8]} color="#ffdfa8" intensity={5} distance={5} decay={1.4} />
  </group>);
};

// ====================================================================================================================
// s11-s13: naval operations room
// ====================================================================================================================
/** stylized nautical chart, top of the canvas = away from the camera */
const drawChart = (g: CanvasRenderingContext2D) => {
  g.fillStyle = '#bfe0e4'; g.fillRect(0, 0, 1040, 560);
  g.strokeStyle = 'rgba(40,90,120,0.28)'; g.lineWidth = 2;
  for (let x = 65; x < 1040; x += 130) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 560); g.stroke(); }
  for (let y = 70; y < 560; y += 105) { g.beginPath(); g.moveTo(0, y); g.lineTo(1040, y); g.stroke(); }
  // coast (left)
  g.fillStyle = '#e8cf8e'; g.strokeStyle = '#7a5a2a'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(250, 0); g.lineTo(215, 90); g.lineTo(300, 175); g.lineTo(240, 260);
  g.lineTo(330, 350); g.lineTo(255, 440); g.lineTo(290, 560); g.lineTo(0, 560); g.closePath(); g.fill(); g.stroke();
  text(g, 'BRITAIN', 122, 300, 52, '#5a3f18');
  // 3-mile limit
  g.strokeStyle = '#c4141c'; g.lineWidth = 12; g.setLineDash([34, 22]); g.beginPath(); g.moveTo(520, 0); g.quadraticCurveTo(640, 280, 530, 560); g.stroke(); g.setLineDash([]);
  text(g, '3-MILE LIMIT', 440, 505, 42, '#c4141c');
  // the ship, just outside
  g.fillStyle = '#14243f'; g.beginPath(); g.moveTo(700, 260); g.lineTo(850, 260); g.lineTo(820, 305); g.lineTo(725, 305); g.closePath(); g.fill(); g.fillRect(765, 170, 12, 92);
  g.strokeStyle = '#c4141c'; g.lineWidth = 10; g.beginPath(); g.arc(772, 245, 112, 0, 7); g.stroke();
  text(g, 'CAROLINE', 790, 405, 52, '#14243f');
  // compass rose
  g.save(); g.translate(945, 90); g.fillStyle = '#14243f';
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -68); g.lineTo(13, 0); g.lineTo(-13, 0); g.closePath(); g.fill(); }
  g.restore();
};
const brass = new THREE.MeshStandardMaterial({color: '#e2b23e', roughness: 0.26, metalness: 0.75});
const ChartTable: React.FC<{f: number}> = ({f}) => {
  const [cx, , cz] = CHART.p, [cw, ch, cd] = CHART.size, wood = woodPlank({colors: {base: '#6e3f2a', alt: '#7c4a32', dark: '#47261a', accent: '#8a5438', light: '#9a6446'}, seed: 71, tile: 0.7});
  return (<group>
    <Legs p={CHART.p} size={CHART.size} top={ch - 0.07} m={wood} />
    <B m={wood} p={[cx, ch - 0.035, cz]} s={[cw, 0.07, cd]} />
    <Painted k="chart" w={1040} h={560} size={[cw - 0.1, cd - 0.06]} p={[cx, ch + 0.004, cz]} r={[-Math.PI / 2, 0, 0]} draw={drawChart} />
    <ContactAO position={CHART.p} size={[cw, cd]} />
    {/* brass compass */}
    <group position={[cx - 0.62, ch, cz + 0.25]}>
      <ContactAO position={[0, 0.002, 0]} size={[0.2, 0.2]} />
      <mesh position={[0, 0.025, 0]} material={brass} castShadow><cylinderGeometry args={[0.095, 0.105, 0.05, 28]} /></mesh>
      <mesh position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.078, 28]} /><meshBasicMaterial color="#fff6dc" /></mesh>
      <group position={[0, 0.057, 0]} rotation={[0, 0.5 + 0.18 * Math.sin(f / 9), 0]}>
        <mesh position={[0, 0, -0.03]}><boxGeometry args={[0.014, 0.006, 0.06]} /><meshBasicMaterial color="#c4141c" /></mesh>
        <mesh position={[0, 0, 0.03]}><boxGeometry args={[0.014, 0.006, 0.06]} /><meshBasicMaterial color="#14243f" /></mesh>
      </group>
    </group>
    {/* brass dividers lying on the chart */}
    <group position={[cx + 0.66, ch + 0.022, cz - 0.1]} rotation={[0, -0.12, 0]}>
      <ContactAO position={[0, -0.018, 0.08]} size={[0.16, 0.26]} strength={0.7} />
      {[-1, 1].map((s) => <group key={s} rotation={[0, s * 0.24, 0]}><mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]} material={brass} castShadow><cylinderGeometry args={[0.014, 0.003, 0.28, 10]} /></mesh></group>)}
      <mesh material={brass}><sphereGeometry args={[0.03, 14, 10]} /></mesh>
    </group>
  </group>);
};
export const OpsRoom: React.FC<{f: number}> = ({f}) => {
  const wall = metalRivet({colors: {base: '#50555a', alt: '#585e64', dark: '#34383c', accent: '#4a4f54', light: '#70767c'}, tile: 1.2, seed: 72});
  const floor = woodPlank({colors: {base: '#4e3a2c', alt: '#5a4434', dark: '#2e2018', accent: '#64503c', light: '#766048'}, seed: 73});
  const {x0, x1, h, z0} = OPS, mx = (x0 + x1) / 2, roll = 0.025 * Math.sin(f / 19);
  return (<group>
    <Shell r={OPS} wall={wall} floor={floor} />
    {/* bridge windows: grey sea and horizon, tilting with the swell */}
    {[-0.98, 0, 0.98].map((x) => <group key={x} position={[mx + x, 1.4, z0 + 0.04]}>
      <group rotation={[0, 0, roll]}>
        <Painted k="seawin" w={256} h={256} size={[0.84, 0.84]} draw={(g) => {
          const sky = g.createLinearGradient(0, 0, 0, 140); sky.addColorStop(0, '#46525e'); sky.addColorStop(1, '#a9b4b8'); g.fillStyle = sky; g.fillRect(0, 0, 256, 140);
          g.fillStyle = '#243447'; g.fillRect(0, 140, 256, 116); g.fillStyle = '#c8d4d8'; for (let i = 0; i < 22; i++) g.fillRect((i * 71) % 240, 150 + (i * 37) % 100, 18, 3);
        }} />
      </group>
      {[-0.45, 0.45].map((fx) => <B key={fx} m={brass} p={[fx, 0, 0.02]} s={[0.06, 0.96, 0.05]} />)}
      {[-0.45, 0.45].map((fy) => <B key={fy} m={brass} p={[0, fy, 0.02]} s={[0.96, 0.06, 0.05]} />)}
    </group>)}
    <Painted k="opsplate" w={640} h={110} size={[1.5, 0.26]} p={[mx, 2.12, z0 + 0.05]} draw={(g) => { g.fillStyle = '#14243f'; g.fillRect(0, 0, 640, 110); text(g, 'NAVAL OPERATIONS', 320, 58, 52, '#fff4cf'); }} />
    <ChartTable f={f} />
    <HangingLamp frame={f} position={[mx + 0.75, h, 8.1]} length={0.35} shade="#2c3a4a" light={7} amp={0.1} />
    <pointLight position={[mx + 1.0, 1.7, 10.2]} color="#ffdfa8" intensity={6} distance={6} decay={1.4} />
    <pointLight position={[mx - 1.4, 1.6, 7.4]} color="#38bdf8" intensity={3.5} distance={4.5} decay={1.5} />
  </group>);
};

// ====================================================================================================================
// warship (generic grey destroyer, bow toward +x, waterline at y 0, ~22 m long)
// ====================================================================================================================
const deckShape = () => { const s = new THREE.Shape(); s.moveTo(-11, -2.1); s.lineTo(4, -2.1); s.quadraticCurveTo(8.5, -1.7, 11, 0); s.quadraticCurveTo(8.5, 1.7, 4, 2.1); s.lineTo(-11, 2.1); s.closePath(); return s; };
export const Warship: React.FC<{p: V3; ry: number; k?: number; f: number}> = ({p, ry, k = 1, f}) => {
  const hull = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(deckShape(), {depth: 3.4, bevelEnabled: false, curveSegments: 12, steps: 4}); g.rotateX(-Math.PI / 2);
    const a = g.attributes.position as THREE.BufferAttribute;
    // raked bow + flare: the keel is shorter and narrower than the deck
    for (let i = 0; i < a.count; i++) { const u = a.getY(i) / 3.4, x = a.getX(i); a.setXYZ(i, x > 4 ? 4 + (x - 4) * (0.5 + 0.5 * u) : x, a.getY(i), a.getZ(i) * (0.7 + 0.3 * u)); }
    g.computeVertexNormals(); return g;
  }, []);
  const grey = toon('#9a9c99'), light = toon('#b6b8b4'), dark = toon('#4a4d50'), boot = toon('#5a2320');
  const bob = 0.07 * Math.sin(f / 24);
  return (<group position={[p[0], p[1] + bob, p[2]]} rotation={[0, ry, 0.008 * Math.sin(f / 31)]} scale={k}>
    <mesh geometry={hull} material={grey} position={[0, -0.4, 0]} castShadow />
    <B m={boot} p={[-3.4, 0.1, 0]} s={[15, 0.35, 3.3]} />
    <Painted k="hullno" w={384} h={160} size={[2.4, 1.0]} p={[5.7, 1.9, 2.04]} r={[0, 0.14, 0]} draw={(g) => { text(g, 'D 18', 192, 84, 124, '#f4f6f8'); }} />
    <Painted k="hullno" w={384} h={160} size={[2.4, 1.0]} p={[5.7, 1.9, -2.04]} r={[0, Math.PI - 0.14, 0]} draw={(g) => { text(g, 'D 18', 192, 84, 124, '#f4f6f8'); }} />
    {[[-3.2, 3.9, 6.4, 1.8, 3.0], [-2.4, 5.5, 3.6, 1.4, 2.4], [-2.0, 6.8, 2.2, 1.2, 1.8], [-7.6, 3.6, 2.6, 1.2, 2.6]].map(([x, y, w, hh, d], i) => <B key={i} m={i % 2 ? light : grey} p={[x, y, 0]} s={[w, hh, d]} />)}
    {[-1.9, -2.7, -1.1].map((x) => <B key={x} m={dark} p={[x, 6.9, 0.92]} s={[0.55, 0.42, 0.06]} />)}
    <mesh position={[-5.1, 6.0, 0]} material={dark}><cylinderGeometry args={[0.55, 0.7, 2.6, 18]} /></mesh>
    <mesh position={[-2.0, 9.6, 0]} material={dark}><cylinderGeometry args={[0.07, 0.14, 4.6, 8]} /></mesh>
    {[9.4, 10.5].map((y, i) => <B key={y} m={dark} p={[-2.0, y, 0]} s={[0.08, 0.08, 2.6 - i * 0.9]} />)}
    <group position={[-2.0, 11.95, 0]} rotation={[0, f / 14, 0]}><B m={light} p={[0, 0, 0]} s={[1.4, 0.34, 0.12]} /></group>
    {/* forward gun turrets */}
    {[[3.4, 3.3], [6.0, 3.15]].map(([x, y], i) => <group key={i} position={[x, y, 0]}>
      <mesh material={light} castShadow><cylinderGeometry args={[0.7, 0.9, 0.7, 10]} /></mesh>
      <mesh position={[1.1, 0.12, 0]} rotation={[0, 0, Math.PI / 2 - 0.07]} material={dark}><cylinderGeometry args={[0.1, 0.13, 1.8, 10]} /></mesh>
    </group>)}
    {Array.from({length: 18}, (_, i) => <B key={i} m={light} p={[-10.6 + i * 0.85, 3.25, 2.02]} s={[0.05, 0.5, 0.05]} />)}
    <B m={light} p={[-3.4, 3.5, 2.02]} s={[14.6, 0.05, 0.05]} />
  </group>);
};

/** the 3-mile limit as a line of floats on the water */
const LimitLine: React.FC<{f: number; z: number}> = ({f, z}) => (<group>
  {Array.from({length: 13}, (_, i) => { const x = -6 + i; return <mesh key={i} position={[x, SEA_Y + 0.22 + 0.09 * Math.sin(f / 11 + i), z]}><sphereGeometry args={[0.17, 12, 10]} /><meshBasicMaterial color={i % 2 ? '#fff4e0' : '#ff4a36'} toneMapped={false} /></mesh>; })}
</group>);

/** s14: low angle, the grey prow towering behind a tiny rocking MV Caroline on the far side of the limit */
export const Standoff: React.FC<{f: number}> = ({f}) => {
  const k = 0.165, bob = 0.07 * Math.sin(f / 9), rock = 0.09 * Math.sin(f / 12);
  return (<group>
    <Ocean f={f} />
    <Coast />
    <Warship p={[-3.4, SEA_Y, -7.2]} ry={-1.16} k={1.2} f={f} />
    <LimitLine f={f} z={8.6} />
    <group position={[-0.55, SEA_Y + 0.27 + bob * 0.6, 11.2]} rotation={[0, 0, rock]} scale={k}><group position={[-0.6, -SEA_Y, -SHIP.cz]}><Ship f={f} /></group></group>
    <group position={[0.95, SEA_Y + 0.06 * Math.sin(f / 10), 9.4]} rotation={[0, 0, 0.05 * Math.sin(f / 13)]}>
      <B m={toon('#6e3f2a')} p={[0, 0.95, 0]} s={[0.07, 2.0, 0.07]} />
      <B m={toon('#14243f')} p={[0, 2.25, 0]} s={[1.28, 0.8, 0.07]} />
      <Painted k="yards" w={512} h={310} size={[1.22, 0.74]} p={[0, 2.25, 0.04]} draw={(g) => { g.fillStyle = '#fff4cf'; g.fillRect(0, 0, 512, 310); text(g, '100 YDS', 256, 96, 108, '#c4141c'); text(g, 'TOO FAR', 256, 220, 92, '#14243f'); }} />
    </group>
    <pointLight position={[1, 3, 15]} color="#ffdfa8" intensity={16} distance={14} decay={1.3} />
    <pointLight position={[-5, 6, 6]} color="#cfe6ff" intensity={55} distance={22} decay={1.3} />
  </group>);
};

// ====================================================================================================================
// s15: analogy void + the passport fish
// ====================================================================================================================
const Fish: React.FC<{f: number}> = ({f}) => {
  const orange = toon('#ff8a2a'), belly = toon('#ffd27a'), fin = toon('#ff5a2a'), ink = new THREE.MeshBasicMaterial({color: '#0c0a12', side: THREE.BackSide});
  const wag = Math.sin(f / 5) * 0.28, y = 0.035 * Math.sin(f / 11);
  const blob = (m: THREE.Material, p: V3, s: V3, r?: V3, outline = true) => (<group position={p} rotation={r}>
    <mesh material={m} scale={s} castShadow><sphereGeometry args={[1, 28, 20]} /></mesh>
    {outline && <mesh material={ink} scale={s.map((v) => v + 0.012) as V3}><sphereGeometry args={[1, 28, 20]} /></mesh>}
  </group>);
  return (<group position={[FISH_P[0], FISH_P[1] + y, FISH_P[2]]} rotation={[0, 0.12, 0.03 * Math.sin(f / 13)]}>
    {/* tail */}
    <group position={[-0.25, 0.03, -0.1]} rotation={[0, wag, 0]}>
      {blob(fin, [-0.1, 0.11, 0], [0.17, 0.065, 0.04], [0, 0, -0.7])}
      {blob(fin, [-0.1, -0.11, 0], [0.17, 0.065, 0.04], [0, 0, 0.7])}
    </group>
    {blob(fin, [-0.02, 0.31, -0.03], [0.15, 0.09, 0.035], [0, 0, 0.25])}
    {blob(orange, [0, 0, 0], [0.31, 0.29, 0.23])}
    {blob(belly, [0.01, -0.11, 0.07], [0.22, 0.15, 0.18], undefined, false)}
    {/* sunglasses */}
    {[-1, 1].map((s) => <group key={s} position={[s * 0.105, 0.065, 0.236]} rotation={[0, s * 0.22, -s * 0.06]}>
      <mesh scale={[0.098, 0.066, 0.02]}><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#0a0a10" roughness={0.15} metalness={0.5} /></mesh>
      <mesh position={[-0.032, 0.022, 0.022]} rotation={[0, 0, 0.6]}><planeGeometry args={[0.05, 0.012]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
    </group>)}
    <mesh position={[0, 0.083, 0.255]}><boxGeometry args={[0.07, 0.015, 0.012]} /><meshBasicMaterial color="#0a0a10" /></mesh>
    {/* smug lopsided smirk */}
    <mesh position={[0.025, -0.052, 0.247]} rotation={[0, 0, Math.PI + 0.55]}><torusGeometry args={[0.075, 0.012, 8, 24, Math.PI * 0.75]} /><meshBasicMaterial color="#5a1408" /></mesh>
    {blob(fin, [-0.28, -0.08, 0.1], [0.1, 0.05, 0.03], [0, 0, 0.5])}
    {/* the fin holding the red passport */}
    <group position={[0.2, -0.17, 0.25]} rotation={[0, -0.12, -0.12 + 0.05 * Math.sin(f / 7)]}>
      <B m={toon('#14060a')} p={[0, 0, -0.004]} s={[0.215, 0.285, 0.022]} />
      <Painted k="passport" w={300} h={400} size={[0.2, 0.27]} p={[0, 0, 0.009]} draw={(g) => {
        g.fillStyle = '#b8121c'; g.fillRect(0, 0, 300, 400); text(g, 'PASSPORT', 150, 70, 50, '#ffd95a');
        g.strokeStyle = '#ffd95a'; g.lineWidth = 9; g.beginPath(); g.arc(150, 215, 72, 0, 7); g.stroke();
        g.beginPath(); g.ellipse(150, 215, 30, 72, 0, 0, 7); g.moveTo(78, 215); g.lineTo(222, 215); g.stroke(); text(g, 'FISH', 150, 345, 48, '#ffd95a');
      }} />
      {blob(fin, [-0.1, -0.07, 0.025], [0.075, 0.042, 0.032], [0, 0, 0.3])}
    </group>
  </group>);
};
export const AnalogyVoid: React.FC<{f: number; popAt: number}> = ({f, popAt}) => {
  const dome = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#1d5a96'); gr.addColorStop(0.36, '#4aa0d8'); gr.addColorStop(0.52, '#b4e4fa'); gr.addColorStop(0.68, '#5aaede'); gr.addColorStop(1, '#2a6aa4');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({map, side: THREE.BackSide, fog: false, toneMapped: false});
  }, []);
  // concentric depth rings + soft vignette behind the fish, so the backdrop reads as a stylized stage instead of empty blue
  const rings = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!;
    const disc = (r: number, fill: string | CanvasGradient) => { g.fillStyle = fill; g.beginPath(); g.arc(512, 512, r, 0, Math.PI * 2); g.fill(); };
    const v = g.createRadialGradient(512, 512, 120, 512, 512, 512); v.addColorStop(0, 'rgba(8,30,62,0)'); v.addColorStop(0.6, 'rgba(8,30,62,0.4)'); v.addColorStop(0.85, 'rgba(8,30,62,0.55)'); v.addColorStop(1, 'rgba(8,30,62,0)');
    disc(512, v);
    [66, 122, 182, 248, 322, 404].forEach((r, i) => { g.lineWidth = 16 + i * 3; g.strokeStyle = `rgba(228,246,255,${0.4 - i * 0.045})`; g.beginPath(); g.arc(512, 512, r, 0, Math.PI * 2); g.stroke(); });
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false, fog: false, toneMapped: false});
  }, []);
  const [x, , z] = VOID_P;
  return (<group>
    <mesh position={[x, 0.9, z]} material={dome}><sphereGeometry args={[14, 48, 32]} /></mesh>
    <mesh position={[FISH_P[0], FISH_P[1], z - 3.2]} material={rings} scale={1 + 0.025 * Math.sin(f / 14)}><planeGeometry args={[6.4, 6.4]} /></mesh>
    <mesh position={[x, -0.05, z]} receiveShadow material={toon('#8fcaec')}><cylinderGeometry args={[2.6, 2.6, 0.1, 64]} /></mesh>
    <mesh position={[x, 0.004, z]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[2.5, 2.6, 64]} /><meshBasicMaterial color="#eaf9ff" toneMapped={false} /></mesh>
    <ContactAO position={[FISH_P[0], 0, FISH_P[2]]} size={[0.65, 0.4]} lift={0.18} />
    <Fish f={f} />
    {/* bubbles rising round the fish */}
    {Array.from({length: 11}, (_, i) => { const u = (f / 55 + i * 0.173) % 1, s = 0.02 + 0.022 * ((i * 7) % 5) / 5;
      return <mesh key={i} position={[FISH_P[0] + ((i % 2) ? 1 : -1) * (0.3 + 0.035 * (i % 4)), 0.25 + u * 1.45, FISH_P[2] - 0.15]} scale={s}><torusGeometry args={[1, 0.16, 8, 24]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.9 * (1 - u)} depthWrite={false} toneMapped={false} /></mesh>; })}
    <RadialStarburst position={[FISH_P[0], FISH_P[1], FISH_P[2]]} revealFrame={popAt} hideFrame={popAt + 22} style="glow" radius={0.85} behind={0.7} frame={f} />
    <pointLight position={[x - 1.6, 2.0, z - 1.4]} color="#ffffff" intensity={14} distance={6} decay={1.3} />
    <pointLight position={[x + 1.6, 1.5, z - 1.2]} color="#38bdf8" intensity={14} distance={6} decay={1.3} />
    <pointLight position={[x + 0.4, 1.4, z + 2.4]} color="#ffdfa8" intensity={5} distance={6} decay={1.4} />
  </group>);
};
