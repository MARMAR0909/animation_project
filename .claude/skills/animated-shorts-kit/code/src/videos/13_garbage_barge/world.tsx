// 13_garbage_barge WORLD: the two story-local sets (harbourNight, bargeSea) + the story props, all procedural (decision 5: no downloads, ASSETS stays []).
// Everything is a pure function of the story frame `f` (no Math.random / Date / clocks): waves, rotors, gulls, smoke, drips all come from sines + a seeded hash.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {V3} from '../../engine/core/clock';
import {TOTAL} from '../../engine/core/clock';
import {woodPlank, metalRivet, brickWall} from '../../engine/look/ProceduralMaterials';
import {ContactAO} from '../../engine/environment/AmbientLife';
import {Model as RawModel} from '../../engine/render/cinematic/CineFX';
/** story-wide: every real model is cel-shaded so it sits with the inked Noodle cast instead of looking photographic */
const Model: typeof RawModel = (p) => <RawModel toon={{shade: 0.62, sat: 1.0}} {...p} />;
import {usePBRMaterial} from '../../engine/render/cinematic/WetGround';
import {PBR, PHM, KEN} from '../../engine/kits/cine/assets';
import {SHOT_START} from './timeline';
import {wordF, boardCount, boardTicks} from './cues';
import {BARGE, PILE_C, PILE_TOP, WHEEL_C, BOARD_LOCAL, TOP_LOCAL, CRANE_X, HARBOUR_O, SEA_O, TUG_S, SHIRT_S, MAP_S, FURNACE_P, MOUND_P, BIN_P, COUCH_P, PARTY_HERO, add} from './layout';

/** deterministic hash -> [0,1) */
export const hash = (n: number): number => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const STD = new Map<string, THREE.MeshStandardMaterial>();
/** cached standard material (one per distinct colour + options: a render must never allocate materials per frame) */
const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial => {
  const k = color + JSON.stringify(o); let m = STD.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({color, roughness: 0.8, metalness: 0, ...o}); STD.set(k, m); }
  return m;
};
const FIRE = new THREE.MeshBasicMaterial({color: '#ff9a30', toneMapped: false});
const SMOKE = new THREE.MeshBasicMaterial({color: '#7b808a', transparent: true, opacity: 0.32, depthWrite: false});
const M = {
  navy: std('#16213a'), dark: std('#1d1f27', {roughness: 0.6}), rust: std('#8e3b2c', {roughness: 0.85}), yellow: std('#e0a82a', {roughness: 0.55}), white: std('#e9eef2', {roughness: 0.6}),
  red: std('#b3322a'), steel: std('#7d8794', {roughness: 0.45, metalness: 0.4}), concrete: std('#6b7078', {roughness: 0.95}), glass: std('#ffd58a', {emissive: new THREE.Color('#ffb04a'), emissiveIntensity: 1.2}),
  bulb: std('#fff0c8', {emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 2.2}), soil: std('#5a4a3a', {roughness: 1}), ash: std('#8b8a86', {roughness: 1}),
};
const Box: React.FC<{p: V3; s: V3; m: THREE.Material; r?: V3; shadow?: boolean}> = ({p, s, m, r, shadow = true}) => (<mesh position={p} rotation={r} material={m} castShadow={shadow} receiveShadow><boxGeometry args={s} /></mesh>);
const Cyl: React.FC<{p: V3; r: number; h: number; m: THREE.Material; r2?: number; rot?: V3; seg?: number}> = ({p, r, h, m, r2, rot, seg = 14}) => (<mesh position={p} rotation={rot} material={m} castShadow><cylinderGeometry args={[r2 ?? r, r, h, seg]} /></mesh>);

// ============================================================== SEA
/** CPU-displaced wave plane: amp 0.12 (calm night) .. 0.34 (storm). The waterline sits at y = BARGE.hullY. */
export const Sea: React.FC<{f: number; amp?: number; color?: string}> = ({f, amp = 0.14, color = '#1c3b5c'}) => {
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(520, 520, 104, 104); g.rotateX(-Math.PI / 2); return g; }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color, roughness: 0.2, metalness: 0.3, envMapIntensity: 1.1, emissive: new THREE.Color(color).multiplyScalar(0.3)}), [color]);
  useMemo(() => {
    const t = f / 30, p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, BARGE.hullY + amp * (Math.sin(x * 0.21 + t * 1.3) + 0.7 * Math.sin(z * 0.27 - t * 1.0 + 1.3) + 0.4 * Math.sin((x + z) * 0.52 + t * 2.1)));
    }
    p.needsUpdate = true; geo.computeVertexNormals();
  }, [f, amp, geo]);
  return <mesh geometry={geo} material={mat} receiveShadow />;
};

// ============================================================== TRASH (instanced bags on a cone)
type Blob = {p: V3; s: V3; r: V3; c: string};
const TRASH = ['#4a5260', '#3f4a40', '#5a616d', '#c8cbc4', '#4f5866', '#5d5748', '#3a4250'];
/** bags / boxes / bottles over a frustum: centre (x,z), base radii, height, top radius (plateau), n pieces */
const blobs = (cx: number, cz: number, rx: number, rz: number, h: number, rTop: number, n: number, seed: number, palette = TRASH): Blob[] => {
  const out: Blob[] = [];
  for (let i = 0; i < n; i++) {
    const t = Math.pow(hash(seed + i * 3.1), 0.8), a = hash(seed + i * 7.7) * Math.PI * 2;
    const k = rTop + (1 - rTop) * (1 - t) + 0.04;           // radius fraction at height t
    const sz = 0.26 + hash(seed + i * 5.3) * 0.42;
    if (t > 0.97 && k < rTop + 0.05) continue;                 // keep the plateau clear for Noodle's feet
    out.push({p: [cx + Math.cos(a) * rx * k, t * h * 0.97 + sz * 0.2, cz + Math.sin(a) * rz * k], s: [sz * (0.8 + hash(seed + i) * 0.8), sz * (0.55 + hash(seed + i * 2) * 0.6), sz * (0.8 + hash(seed + i * 4) * 0.7)],
      r: [hash(seed + i * 9) * 1.2, hash(seed + i * 11) * 6.28, hash(seed + i * 13) * 1.2], c: palette[Math.floor(hash(seed + i * 17) * palette.length) % palette.length]});
  }
  return out;
};
/** one shared bin-bag shape: a fat sack, pinched into a knotted neck, with creases (deterministic, built once) */
const BAG_GEO = (() => {
  const g = new THREE.SphereGeometry(0.5, 14, 11), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x), rip = 1 + 0.09 * Math.sin(a * 5 + y * 9) + 0.05 * Math.sin(a * 9 - y * 5);
    const pinch = y > 0.12 ? Math.max(0.42, 1 - (y - 0.12) * 1.5) : 1;           // neck
    x *= rip * pinch; z *= rip * pinch; if (y > 0.4) y += 0.05;                   // the knot sticks up
    p.setXYZ(i, x, y * (y < 0 ? 0.8 : 1), z);
  }
  g.computeVertexNormals(); return g;
})();
const Instanced: React.FC<{items: Blob[]}> = ({items}) => {
  const meshes = useMemo(() => {
    const mk = (geo: THREE.BufferGeometry, list: Blob[], rough: number) => {
      const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: rough, metalness: 0.03}), Math.max(1, list.length));
      const d = new THREE.Object3D(), c = new THREE.Color();
      list.forEach((b, i) => { d.position.set(...b.p); d.scale.set(...b.s); d.rotation.set(...b.r); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(b.c)); });
      m.count = list.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = true; m.frustumCulled = false; return m;
    };
    const bags = items.filter((_, i) => i % 5 !== 4), junk = items.filter((_, i) => i % 5 === 4).map((b) => ({...b, c: ['#40362a', '#4a4034', '#3d3b36', '#57534a'][Math.floor(Math.abs(b.r[1]) * 3) % 4], s: [b.s[0] * 0.8, b.s[1] * 0.6, b.s[2] * 0.8] as V3}));
    return [mk(BAG_GEO, bags, 0.48), mk(new THREE.BoxGeometry(1, 1, 1), junk, 0.9)];   // glossy bags + cardboard boxes
  }, [items]);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
};
/** the heap: a dark frustum core + ~300 bags. Plateau (radius ~0.95) at PILE_TOP. `shift` = the small settle when the gull lands (s01) */
const BAG_COLS = ['#56606e', '#4b5e4f', '#e1e3dc', '#646c7a', '#3f4856', '#6d7a63'];   // bin-bag colours: slate, dark green, white (no pinks)
const junkTune = (id: string, i: number) => /bag/.test(id) ? [{match: /./, color: BAG_COLS[i % BAG_COLS.length], noMap: true, roughness: 0.9, envIntensity: 0.4}] : id.startsWith('cardboard') ? [{match: /./, color: '#8a7556', noMap: true, roughness: 0.95}] : undefined;   // flat cartoon bag colours (real bags are black = unreadable)
const REAL_JUNK: [string, number, number][] = [['trashbag', 0.5, 1.9], ['compost_bag_02', 0.2, 2.0], ['compost_bags', 0.1, 1.6], ['cardboard_box_01', 0.12, 1.9], ['old_tyre', 0.08, 1.8]];
/** the heap: a dark frustum core + procedural filler + ~240 REAL Poly Haven bags / boxes / tyres on its surface. Plateau (radius ~0.95) at PILE_TOP. `shift` = the small settle when the gull lands (s01) */
export const TrashPile: React.FC<{shift?: number}> = ({shift = 0}) => {
  const items = useMemo(() => blobs(0, 0, 4.7, 2.7, PILE_TOP, 0.2, 170, 11), []);
  const real = useMemo(() => blobs(0, 0, 4.9, 2.9, PILE_TOP, 0.22, 240, 77).map((b, i) => {
    let u = hash(i * 3.7 + 1), id = REAL_JUNK[0][0], sc = REAL_JUNK[0][2];
    for (const [n, w, s] of REAL_JUNK) { if (u < w) { id = n; sc = s; break; } u -= w; }
    return {id, p: b.p, yaw: b.r[1], sc: sc * (0.8 + hash(i * 5.1) * 0.5)};
  }).filter((r) => !(Math.hypot(r.p[0] - 0.1, r.p[2] - 0.0) < 1.9 && r.p[1] > PILE_TOP - 1.6)), []);   // plateau + cat clear zone
  return (<group position={[PILE_C[0], 0, PILE_C[2]]} rotation={[0, 0, shift]}>
    <mesh position={[0, PILE_TOP / 2, 0]} scale={[1, 1, 0.575]} material={std('#20232b', {roughness: 1})} castShadow><cylinderGeometry args={[0.95, 4.7, PILE_TOP, 20]} /></mesh>
    <Instanced items={items} />
    {real.map((r, i) => <Model key={i} url={`assets/models/polyhaven/${r.id}/${r.id}_1k.gltf`} position={[r.p[0], r.p[1] - 0.1, r.p[2]]} rotationY={r.yaw} scale={r.sc} ground={false} tune={junkTune(r.id, i)} />)}
  </group>);
};

// ============================================================== THE BARGE (local frame; the caller puts it at HARBOUR_O / SEA_O)
export const Barge: React.FC = () => {
  const hull = useMemo(() => metalRivet({mapping: 'box', tint: '#a8523f'}), []);
  const deck = useMemo(() => woodPlank({tile: 1.6}), []);
  const zc = (BARGE.z0 + BARGE.z1) / 2, w = BARGE.z1 - BARGE.z0, len = BARGE.x1 - BARGE.x0;
  return (<group>
    <mesh position={[0, -1.21, zc]} material={hull} castShadow receiveShadow><boxGeometry args={[len, 2.38, w]} /></mesh>
    <mesh position={[BARGE.x0, -1.21, zc]} rotation={[0, Math.PI / 4, 0]} material={hull} castShadow><boxGeometry args={[w / Math.SQRT2, 2.38, w / Math.SQRT2]} /></mesh>
    <mesh position={[0, -0.06, zc]} material={deck} receiveShadow><boxGeometry args={[len, 0.12, w]} /></mesh>
    <Box p={[0, -1.5, zc + w / 2 + 0.02]} s={[len, 0.22, 0.04]} m={M.white} shadow={false} />
    {/* low rails + hatches + bollards */}
    <Box p={[0, 0.16, BARGE.z1 - 0.06]} s={[len, 0.32, 0.12]} m={M.rust} /><Box p={[0, 0.16, BARGE.z0 + 0.06]} s={[len, 0.32, 0.12]} m={M.rust} />
    {[-6.5, 2.2, 3.0].map((x, i) => <Box key={i} p={[x, 0.28, BARGE.z1 - 0.9 - i * 0.2]} s={[0.9, 0.56, 0.9]} m={M.dark} />)}
    {[-7.6, 3.5].map((x, i) => <Cyl key={i} p={[x, 0.28, BARGE.z1 - 0.35]} r={0.16} h={0.56} m={M.dark} />)}
    <ContactAO position={[PILE_C[0], 0.01, PILE_C[2]]} size={[8, 5]} />
  </group>);
};
/** wheelhouse + antenna + lantern + the board slot; `children` hang on the front face (the scoreboard) */
export const Wheelhouse: React.FC<{children?: React.ReactNode}> = ({children}) => {
  const body = useMemo(() => metalRivet({mapping: 'box', tint: '#9db4c8'}), []);
  return (<group position={[WHEEL_C[0], 0, WHEEL_C[2]]}>
    <mesh position={[0, 1.6, 0]} material={body} castShadow><boxGeometry args={[3.6, 3.2, 3]} /></mesh>
    <Box p={[0, 3.3, 0]} s={[3.9, 0.2, 3.3]} m={M.red} />
    <Cyl p={[1.1, 4.0, -0.5]} r={0.3} h={1.5} m={M.dark} />
    <Cyl p={[-1.5, 4.0, 0.3]} r={0.04} h={1.6} m={M.steel} />
    <Box p={[-1.79, 2.2, 0.2]} s={[0.04, 0.7, 1.4]} m={M.glass} shadow={false} /><Box p={[1.79, 2.2, 0.2]} s={[0.04, 0.7, 1.4]} m={M.glass} shadow={false} />
    <mesh position={[-0.9, 3.55, 1.3]}><sphereGeometry args={[0.1, 10, 8]} /><meshBasicMaterial color="#ffd27a" /></mesh>
    {children}
  </group>);
};

// ---- the scoreboard "PLACES THAT SAID NO": a stepped flip counter 0..9 (StatBoard3D animates continuously, so the stepped one is local)
const BOARD_TEX: Record<number, THREE.CanvasTexture> = {};
const boardTex = (n: number): THREE.CanvasTexture => {
  if (BOARD_TEX[n]) return BOARD_TEX[n];
  const c = document.createElement('canvas'); c.width = 960; c.height = 760; const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, 760); bg.addColorStop(0, '#13264a'); bg.addColorStop(1, '#0b1630'); g.fillStyle = bg; g.fillRect(0, 0, 960, 760);
  g.strokeStyle = '#38bdf8'; g.lineWidth = 14; g.strokeRect(14, 14, 932, 732);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f4f7ff'; g.font = '84px "Archivo Black", Impact, "Arial Black", sans-serif'; g.fillText('PLACES THAT', 480, 100); g.fillText('SAID NO', 480, 190);
  g.fillStyle = '#05080f'; g.fillRect(300, 250, 360, 330); g.strokeStyle = '#2b3b63'; g.lineWidth = 6; g.strokeRect(300, 250, 360, 330);
  g.fillStyle = n >= 9 ? '#ff6b6b' : '#ffbe55'; g.font = '340px "Archivo Black", Impact, "Arial Black", sans-serif'; g.fillText(String(n), 480, 420);
  for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(150 + i * 82, 665, 26, 0, Math.PI * 2); g.fillStyle = i < n ? (i < 6 ? '#ffbe55' : '#ff6b6b') : '#22304f'; g.fill(); }
  g.font = '34px "Archivo Black", Impact, sans-serif'; g.fillStyle = '#9fb2d8'; g.fillText('STATES', 245, 720); g.fillText('COUNTRIES', 700, 720);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (BOARD_TEX[n] = t);
};
export const Scoreboard: React.FC<{f: number}> = ({f}) => {
  const n = f >= SHOT_START.s13 ? 0 : boardCount(f);
  const pop = boardTicks().reduce((a, t) => (f >= t && f < t + 10 ? Math.max(a, 1 - (f - t) / 10) : a), 0);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({map: boardTex(n), toneMapped: false, color: '#ffffff'}), [n]);
  return (<group position={[BOARD_LOCAL[0] - WHEEL_C[0], BOARD_LOCAL[1], BOARD_LOCAL[2] - WHEEL_C[2]]} scale={1 + 0.05 * pop}>
    <Box p={[0, 0, -0.04]} s={[2.5, 2.0, 0.08]} m={M.dark} shadow={false} />
    <mesh position={[0, 0, 0.012]} material={mat}><planeGeometry args={[2.4, 1.9]} /></mesh>
    <pointLight position={[0, 0.2, 1.1]} color="#9fc4ff" intensity={0.8 + 1.6 * pop} distance={3.5} decay={1.6} />
  </group>);
};

// ---- the route chart (s08): US east coast, dots for the route, drawn up to `p` (0..1)
const MAP_TEX: Record<number, THREE.CanvasTexture> = {};
const mapTex = (step: number): THREE.CanvasTexture => {
  if (MAP_TEX[step]) return MAP_TEX[step];
  const c = document.createElement('canvas'); c.width = 560; c.height = 420; const g = c.getContext('2d')!;
  g.fillStyle = '#e8dfc4'; g.fillRect(0, 0, 560, 420); g.fillStyle = '#7fa6c4'; g.fillRect(0, 0, 560, 420); g.globalAlpha = 0.95;
  g.fillStyle = '#d8cfa8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(250, 0); g.lineTo(290, 60); g.lineTo(270, 120); g.lineTo(300, 170); g.lineTo(330, 230); g.lineTo(350, 290); g.lineTo(400, 330); g.lineTo(380, 420); g.lineTo(0, 420); g.closePath(); g.fill();   // coast
  g.beginPath(); g.moveTo(400, 330); g.lineTo(440, 400); g.lineTo(560, 420); g.lineTo(560, 330); g.lineTo(470, 300); g.closePath(); g.fillStyle = '#d8cfa8'; g.fill();   // Central America
  g.globalAlpha = 1; g.strokeStyle = '#3d3a2e'; g.lineWidth = 6; g.strokeRect(6, 6, 548, 408);
  const pts: [number, number][] = [[300, 80], [345, 150], [380, 230], [430, 310], [470, 360], [520, 380], [470, 300], [420, 240], [350, 170], [300, 80]], k = step / 20;
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = L.reduce((a, b) => a + b, 0);
  let run = 0; g.fillStyle = '#c4160c';
  for (let d = 0; d < tot * k; d += 22) { let seg = 0, acc = d; while (seg < L.length - 1 && acc > L[seg]) { acc -= L[seg]; seg++; } const a = pts[seg], b = pts[seg + 1], u = acc / L[seg]; g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 11, 0, Math.PI * 2); g.fill(); run = d; }
  g.fillStyle = '#0b1630'; g.beginPath(); g.arc(300, 80, 15, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffbe55'; g.beginPath(); g.arc(300, 80, 8, 0, Math.PI * 2); g.fill(); void run;
  g.fillStyle = '#10213f'; g.font = '40px "Archivo Black", Impact, sans-serif'; g.textAlign = 'left'; g.fillText('NEW YORK', 30, 72); g.fillText('6,000 MILES', 150, 392); g.fillStyle = '#2d6a3a'; g.fillText('USA', 120, 230);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (MAP_TEX[step] = t);
};
export const RouteMap: React.FC<{f: number}> = ({f}) => {
  const p = sm((f - SHOT_START.s08 - 10) / (wordF('s08', 'garbage') - SHOT_START.s08 - 20)), step = Math.round(p * 20);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({map: mapTex(step), toneMapped: false}), [step]);
  return (<group position={[MAP_S[0] - SEA_O[0], MAP_S[1], MAP_S[2] - SEA_O[2]]}>
    <Box p={[0, 0, -0.02]} s={[1.18, 0.9, 0.04]} m={M.dark} shadow={false} />
    <mesh position={[0, 0, 0.012]} material={mat}><planeGeometry args={[1.08, 0.82]} /></mesh>
  </group>);
};

// ============================================================== GULLS
const Gull: React.FC<{f: number; p: V3; yaw?: number; flap?: number; s?: number}> = ({f, p, yaw = 0, flap = 1, s = 1}) => {
  const w = flap * Math.sin(f * 0.62 + p[0]) * 0.6;
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}>
    <mesh scale={[0.34, 0.14, 0.14]} material={M.white}><sphereGeometry args={[1, 10, 8]} /></mesh>
    <mesh position={[0.3, 0.03, 0]} scale={[0.12, 0.08, 0.08]} material={M.white}><sphereGeometry args={[1, 8, 6]} /></mesh>
    <mesh position={[0.43, 0.02, 0]} rotation={[0, 0, -0.1]} material={M.yellow}><coneGeometry args={[0.035, 0.12, 6]} /></mesh>
    {[1, -1].map((side) => <group key={side} position={[0, 0.04, side * 0.1]} rotation={[side * w, 0, 0]}><Box p={[0, 0, side * 0.3]} s={[0.26, 0.015, 0.6]} m={M.white} shadow={false} /></group>)}
  </group>);
};
/** the hook gull: flies in from the right, lands on the plateau edge at story frame 52 (s01) and sits; the loop (s13) lifts it back out so the last frame = frame 1 */
export const hookGull = (f: number): {p: V3; yaw: number; flap: number} => {
  const land: V3 = [TOP_LOCAL[0] + 1.35, TOP_LOCAL[1] + 0.2, TOP_LOCAL[2] + 0.1], far: V3 = [land[0] + 13, land[1] + 6, land[2] + 5];
  let u = cl((f - 1) / 51);
  if (f >= SHOT_START.s13) u = 1 - cl((f - (TOTAL - 70)) / 69) * 1;
  if (f >= SHOT_START.s02 && f < SHOT_START.s13) u = 1;
  const e = sm(u);
  return {p: [far[0] + (land[0] - far[0]) * e, far[1] + (land[1] - far[1]) * e + Math.sin(u * 3.1) * 0.5 * (1 - u), far[2] + (land[2] - far[2]) * e], yaw: Math.PI, flap: u >= 0.98 ? 0 : 1};
};

// ============================================================== HARBOUR
const Skyline: React.FC = () => {
  const mat = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#0d1426'; g.fillRect(0, 0, 128, 256);
    for (let y = 8; y < 250; y += 14) for (let x = 6; x < 122; x += 12) if (hash(x * 3 + y * 17) > 0.55) { g.fillStyle = hash(x + y) > 0.5 ? '#f2c36b' : '#7fa4d8'; g.fillRect(x, y, 6, 8); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({map: t});
  }, []);
  return (<group>{Array.from({length: 26}, (_, i) => { const w = 7 + hash(i) * 9, h = 14 + hash(i + 40) * 34; return <mesh key={i} position={[-120 + i * 9.6 + hash(i + 9) * 3, h / 2 - 1.3, -95 - hash(i + 70) * 22]} material={mat}><boxGeometry args={[w, h, 7]} /></mesh>; })}</group>);
};
const Lamp: React.FC<{x: number; z: number}> = ({x, z}) => (<group position={[x, 0, z]}>
  <Cyl p={[0, 2.2, 0]} r={0.09} h={4.4} m={M.dark} /><Box p={[0, 4.42, -0.35]} s={[0.18, 0.12, 0.8]} m={M.dark} /><mesh position={[0, 4.34, -0.6]} material={M.bulb}><sphereGeometry args={[0.16, 10, 8]} /></mesh></group>);
const Crane: React.FC<{x: number; f: number; cargo?: boolean}> = ({x, f, cargo}) => {
  const k = cargo ? sm((f - SHOT_START.s03 - 8) / 60) : 0;      // the hook lowers a bag onto the pile during s03
  return (<group position={[x, 0, 5.0]}>
    <Box p={[0, 5.5, 0]} s={[1.2, 11, 1.2]} m={M.yellow} /><Box p={[0, 11.2, -5]} s={[0.6, 0.7, 13]} m={M.yellow} /><Box p={[0, 11.6, 3]} s={[1.4, 1.2, 3]} m={M.dark} />
    <Cyl p={[0, 8.3 - k * 3.4, -9.4 - k * 1.2]} r={0.03} h={5.8 + k * 6} m={M.steel} />
    {cargo && <mesh position={[0, 4.4 - k * 3.2, -9.9 - k * 1.2]} scale={[0.7, 0.55, 0.6]} material={std('#1d2028')}><dodecahedronGeometry args={[1, 0]} /></mesh>}
  </group>);
};
const Landfill: React.FC = () => {
  const items = useMemo(() => blobs(0, 0, 9, 7, 6.5, 0.15, 260, 31), []);
  return (<group>
    <mesh position={[0, 3.2, 0]} scale={[1, 1, 0.78]} material={std('#2a2d33', {roughness: 1})}><cylinderGeometry args={[1.4, 9, 6.5, 18]} /></mesh><Instanced items={items} />
    <Box p={[10.5, 0.7, 4]} s={[3.4, 1.4, 1.7]} m={M.yellow} /><Box p={[8.6, 1.1, 4]} s={[1.3, 1.1, 1.6]} m={M.white} />
  </group>);
};
export const HarbourWorld: React.FC<{f: number; shot: string}> = ({f, shot}) => {
  const quay = useMemo(() => new THREE.MeshStandardMaterial({color: '#8c7b6c', roughness: 1, metalness: 0}), []);   // flat cartoon paving (was photo cobble)
  const O = HARBOUR_O, shift = shot === 's01' && f >= 52 ? Math.exp(-(f - 52) / 7) * Math.sin((f - 52) * 1.1) * 0.012 : 0, g = hookGull(f);
  return (<group position={O}>
    <Sea f={f} amp={0.12} color="#25507c" />
    <mesh position={[0, -1.5, 22.5]} material={quay} receiveShadow><boxGeometry args={[150, 3, 45]} /></mesh>
    <Box p={[0, -0.05, 0.08]} s={[150, 0.12, 0.3]} m={M.concrete} shadow={false} />
    {[-6, 3.4, 10].map((x, i) => <Lamp key={i} x={x} z={i === 0 ? 3.4 : 3.2} />)}
    {[-3.4, 7.6, 12.4].map((x, i) => <Cyl key={i} p={[x, 0.22, 0.45]} r={0.2} h={0.44} m={M.dark} />)}
    {[[-9.5, 3.2], [-8.9, 3.4], [14, 5.2]].map(([x, z], i) => <Model key={i} url={PHM('wooden_crate_01')} position={[x, 0.01, z]} rotationY={i * 0.5} scale={1.5} tune={[{match: /./, color: '#a67c4e', noMap: true}]} />)}
    <Model url={PHM('Barrel_01')} position={[-7.5, 0, 5.4]} scale={1.3} /><Model url={PHM('Barrel_01')} position={[-8.6, 0, 6.2]} scale={1.3} />
    <Model url={PHM('metal_trash_can')} position={[7.4, 0, 6.2]} />
    <Model url="assets/models/polyhaven/lifebuoy/lifebuoy_1k.gltf" position={[3.2, 0.1, 6.8]} rotationY={0.6} scale={1.4} />
    <Model url="assets/models/polyhaven/ocean_buoy/ocean_buoy_1k.gltf" position={[-12.5, 0, 5.6]} scale={1.2} />
    <Model url="assets/models/polyhaven/street_rat/street_rat_1k.gltf" position={[4.6, 0, 4.2]} rotationY={-2.2} scale={3.2} /><Model url={PHM('fire_hydrant')} position={[1.6, 0, 5.2]} rotationY={0.4} />
    <Model url={PHM('painted_wooden_bench')} position={[11, 0, 6.6]} rotationY={Math.PI} scale={1.25} />
    <Model url={KEN('city-kit-commercial/building-e')} position={[-44, 0, 12]} rotationY={0} fit={20} axis="y" envIntensity={0.4} />
    <Model url={KEN('city-kit-commercial/building-h')} position={[40, 0, 14]} rotationY={0} fit={26} axis="y" envIntensity={0.4} />
    <Model url={KEN('city-kit-commercial/building-k')} position={[-24, 0, 24]} rotationY={0} fit={22} axis="y" envIntensity={0.4} />
    <Barge /><TrashPile shift={shift} />
    <Wheelhouse><Scoreboard f={f} /></Wheelhouse>
    <Gull f={f} p={g.p} yaw={g.yaw} flap={g.flap} />
    {[CRANE_X[0], CRANE_X[1]].map((x, i) => <Crane key={i} x={x} f={f} cargo={i === 0} />)}
    <group position={[-30, 0, 15]}><Landfill /></group>
    <Skyline />
    {[0, 1, 2].map((i) => <Gull key={i} f={f} p={[-14 + i * 12 + Math.sin(f * 0.01 + i) * 3, 11 + i, -26 + Math.cos(f * 0.012 + i * 2) * 6]} yaw={f * 0.012 + i} s={1.2} />)}
  </group>);
};

// ============================================================== SEA
export const SeaWorld: React.FC<{f: number; shot: string; cam: THREE.Vector3}> = ({f, shot, cam}) => {
  const storm = shot === 's04' || shot === 's06';
  const O = SEA_O;
  return (<group position={O}>
    <Sea f={f} amp={storm ? 0.34 : 0.16} color={storm ? '#2f5f8f' : '#2e5a78'} />
    <Barge /><TrashPile />
    <Wheelhouse><Scoreboard f={f} /></Wheelhouse>
    <RouteMap f={f} />
    {shot === 's04' && <WasteDrums />}
    <Tug f={f} />
    {storm && <Rain f={f} cam={cam} o={O} />}
    {!storm && [0, 1, 2, 3].map((i) => <Gull key={i} f={f} p={[-6 + i * 5 + Math.sin(f * 0.02 + i) * 2, 7 + (i % 2) * 1.5, -9 + Math.cos(f * 0.017 + i * 1.7) * 4]} yaw={f * 0.02 + i} s={1.3} />)}
  </group>);
};
const WasteDrums: React.FC = () => (<group>{[[2.7, -1.2], [4.9, -1.15], [5.3, -0.85]].map(([x, z], i) => (<group key={i} position={[x, 0.27, z]} rotation={[0, 0.3 * i, 0]}>
  <Cyl p={[0, 0, 0]} r={0.22} h={0.55} m={M.yellow} /><mesh position={[0, 0.03, 0.225]}><circleGeometry args={[0.11, 18]} /><meshBasicMaterial color="#101010" /></mesh><mesh position={[0, 0.03, 0.23]}><ringGeometry args={[0.125, 0.155, 18]} /><meshBasicMaterial color="#101010" /></mesh>
</group>))}</group>);
const Tug: React.FC<{f: number}> = ({f}) => (<group position={[TUG_S[0] - SEA_O[0], 0, TUG_S[2] - SEA_O[2]]}>
  <Box p={[0, -0.7, 0]} s={[7, 1.5, 3]} m={M.red} /><Box p={[0.6, 0.55, 0]} s={[2.6, 1.1, 2.2]} m={M.white} /><Box p={[0.6, 1.2, 0]} s={[2.9, 0.15, 2.5]} m={M.dark} />
  <Cyl p={[-0.4, 1.4, 0]} r={0.35} h={1.2} m={M.dark} /><mesh position={[1.35, 0.7, 0]} material={M.glass}><boxGeometry args={[0.05, 0.4, 1.7]} /></mesh>
  <Cyl p={[7.9 + 1.5, -0.35, 0]} r={0.03} h={11.6} m={M.dark} rot={[0, 0, Math.PI / 2]} />
  <mesh position={[0, -1.25 + 0.1 * Math.sin(f * 0.1), 1.6]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.2, 1.1, 20]} /><meshBasicMaterial color="#d8e6f2" transparent opacity={0.25} /></mesh>
</group>);
/** rain streaks around the camera (storm shots) */
const Rain: React.FC<{f: number; cam: THREE.Vector3; o: V3}> = ({f, cam, o}) => {
  const N = 220, mesh = useMemo(() => new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.55, 0.012), new THREE.MeshBasicMaterial({color: '#bfd0ee', transparent: true, opacity: 0.45, fog: false}), N), []);
  const d = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < N; i++) {
    const y = ((hash(i * 5.1) * 14 - f * 0.55 * (0.8 + hash(i) * 0.4)) % 14 + 14) % 14;
    d.position.set(cam.x - o[0] + (hash(i * 3.3) - 0.5) * 26 - y * 0.05, y - 1, cam.z - o[2] + (hash(i * 9.7) - 0.5) * 20 - 2); d.rotation.set(0, 0, 0.07); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false;
  return <primitive object={mesh} />;
};

// ============================================================== PROPS BY SHOT
export const Helicopters: React.FC<{f: number; base: V3}> = ({f, base}) => {
  const hf = wordF('s05', 'helicopters'), fly = 1 - sm((f - (hf - 50)) / 60);
  return (<group>{[[-5.5, 1, 1], [0, 0.4, -3], [5.5, -0.7, 1.5]].map(([dx, dy, dz], i) => {
    const p: V3 = [base[0] + dx + fly * 38 * (1 + i * 0.2), base[1] + dy + Math.sin(f * 0.05 + i * 2) * 0.25, base[2] + dz];
    return (<group key={i} position={p} rotation={[0, -0.5 + i * 0.15, Math.sin(f * 0.04 + i) * 0.04]} scale={2.1}>
      <mesh scale={[1.5, 0.8, 0.8]} material={i === 1 ? M.red : M.white}><sphereGeometry args={[1, 14, 10]} /></mesh>
      <Box p={[-1.9, 0.15, 0]} s={[2.4, 0.18, 0.18]} m={M.white} shadow={false} /><Box p={[-3.0, 0.45, 0]} s={[0.08, 0.7, 0.4]} m={M.red} shadow={false} />
      <Box p={[0, 0.95, 0]} s={[0.12, 0.3, 0.12]} m={M.dark} shadow={false} />
      <group position={[0, 1.12, 0]} rotation={[0, f * 1.4 + i, 0]}><Box p={[0, 0, 0]} s={[5.4, 0.03, 0.16]} m={M.dark} shadow={false} /><Box p={[0, 0, 0]} s={[0.16, 0.03, 5.4]} m={M.dark} shadow={false} /></group>
      <Box p={[0, -0.9, 0.5]} s={[1.8, 0.07, 0.07]} m={M.dark} shadow={false} /><Box p={[0, -0.9, -0.5]} s={[1.8, 0.07, 0.07]} m={M.dark} shadow={false} />
      <mesh position={[1.35, -0.25, 0]} material={M.bulb}><sphereGeometry args={[0.32, 8, 6]} /></mesh>
      <mesh position={[0.2, -0.78, 0]} rotation={[0, 0, Math.PI]}><coneGeometry args={[1.5, 1.5, 14, 1, true]} /><meshBasicMaterial color="#fff2c4" transparent opacity={0.1} depthWrite={false} /></mesh>
      <Box p={[0.3, 0.1, 0.82]} s={[0.9, 0.3, 0.02]} m={M.red} shadow={false} /><Box p={[0.3, 0.1, -0.82]} s={[0.9, 0.3, 0.02]} m={M.red} shadow={false} />
    </group>);
  })}</group>);
};
/** the souvenir T-shirt (s09), facing +z, with the real wording on it */
const SHIRT_TEX: {t?: THREE.CanvasTexture} = {};
export const Tshirt: React.FC = () => {
  const mat = useMemo(() => {
    if (!SHIRT_TEX.t) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d')!; g.clearRect(0, 0, 512, 512);
      g.fillStyle = '#d8d3c6'; g.fillRect(0, 0, 512, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#16213a';
      g.font = '56px "Archivo Black", Impact, "Arial Black", sans-serif'; g.fillText('L.I. GARBAGE', 256, 150); g.fillText('BARGE', 256, 215);
      g.font = '40px "Archivo Black", Impact, sans-serif'; g.fillStyle = '#b3322a'; g.fillText("WORLD TOUR '87", 256, 300);
      g.fillStyle = '#16213a'; g.fillRect(150, 360, 212, 36); g.beginPath(); g.moveTo(150, 360); g.lineTo(120, 340); g.lineTo(150, 396); g.fill(); g.fillStyle = '#7a7a7a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(190 + i * 32, 346, 14 + (i % 2) * 6, 0, 6.28); g.fill(); }
      const t = new THREE.CanvasTexture(g.canvas); t.colorSpace = THREE.SRGBColorSpace; SHIRT_TEX.t = t;
    }
    return new THREE.MeshStandardMaterial({map: SHIRT_TEX.t, color: '#a9a69b', roughness: 0.9});
  }, []);
  return (<group position={SHIRT_S} rotation={[0, -0.12, 0]}>
    <mesh material={mat}><boxGeometry args={[0.52, 0.6, 0.03]} /></mesh>
    <Box p={[-0.33, 0.2, 0]} s={[0.3, 0.2, 0.03]} m={std('#d8d3c6', {roughness: 0.9})} r={[0, 0, 0.6]} /><Box p={[0.33, 0.2, 0]} s={[0.3, 0.2, 0.03]} m={std('#d8d3c6', {roughness: 0.9})} r={[0, 0, -0.6]} />
  </group>);
};
/** party dressing (s07, cosyInterior): a couch, string lights, balloons, the leaky bag */
const BAG = std('#1b2233', {roughness: 0.28, metalness: 0.15});
const BAG_RIB = std('#46506a', {roughness: 0.3});
const BAG_TIE = std('#e0a82a', {roughness: 0.5});
const LEAK = std('#6f8f3a', {emissive: new THREE.Color('#2a3a10'), emissiveIntensity: 0.6, roughness: 0.2});
export const PartyDress: React.FC<{f: number}> = ({f}) => {
  const c = COUCH_P, bag = add(PARTY_HERO, [0.4, 0.92, 0.36]), at = SHOT_START.s07;
  const cush = std('#7a2e4a', {roughness: 0.9});
  return (<group>
    <group position={c}>
      <Box p={[0, 0.28, 0]} s={[2.0, 0.34, 0.85]} m={cush} /><Box p={[0, 0.62, -0.34]} s={[2.0, 0.5, 0.2]} m={cush} />
      <Box p={[-1.0, 0.42, 0]} s={[0.2, 0.62, 0.85]} m={cush} /><Box p={[1.0, 0.42, 0]} s={[0.2, 0.62, 0.85]} m={cush} />
      {[[-0.9, -0.35], [0.9, -0.35], [-0.9, 0.35], [0.9, 0.35]].map(([x, z], i) => <Box key={i} p={[x, 0.06, z]} s={[0.08, 0.12, 0.08]} m={M.dark} />)}
      <ContactAO position={[0, 0, 0]} size={[2.2, 1.0]} />
    </group>
    {Array.from({length: 13}, (_, i) => { const u = i / 12, x = c[0] - 2.2 + u * 4.4, y = 2.25 - Math.sin(u * Math.PI) * 0.28;
      return <mesh key={i} position={[x, y, c[2] - 0.55]} material={std(['#ffd27a', '#7fd0ff', '#ff8a8a'][i % 3], {emissive: new THREE.Color(['#ffb040', '#3aa6ff', '#ff5a5a'][i % 3]), emissiveIntensity: 1.6})}><sphereGeometry args={[0.055, 8, 6]} /></mesh>; })}
    {[[-1.6, '#e84a5f'], [-1.35, '#38bdf8'], [1.5, '#ffc23d'], [1.78, '#e84a5f']].map(([x, col], i) => { const y = 1.55 + Math.sin(f * 0.04 + i) * 0.04; return (<group key={i} position={[c[0] + (x as number), 0, c[2] - 0.7]}>
      <mesh position={[0, y, 0]} scale={[0.19, 0.24, 0.19]} material={std(col as string, {roughness: 0.3})}><sphereGeometry args={[1, 12, 10]} /></mesh><Cyl p={[0, y / 2 - 0.1, 0]} r={0.004} h={y - 0.1} m={M.white} seg={4} /></group>); })}
    <group position={bag} rotation={[0.1, 0.5, -0.08]}>
      {/* the REAL Poly Haven bin bag (knotted neck, folds); the leak below stays procedural */}
      <Model url="assets/models/polyhaven/trashbag/trashbag_1k.gltf" position={[0, -0.27, 0]} scale={0.85} />
      {/* the leak: a wet stain + drips */}
      <mesh position={[0.02, -0.13, 0.11]} scale={[0.07, 0.05, 0.02]} material={LEAK}><sphereGeometry args={[1, 8, 6]} /></mesh>
      {[0, 1, 2].map((i) => { const t = ((f - at) * 0.045 + i / 3) % 1; return <mesh key={i} position={[0.02 + 0.03 * (i - 1), -0.2 - t * 0.55, 0.1]} scale={[1, 1.7, 1]} material={LEAK}><sphereGeometry args={[0.024, 6, 6]} /></mesh>; })}
    </group>
  </group>);
};
/** Brooklyn incinerator (s10): furnace, glowing mouth, chimney + smoke, a heap of bags at the door */
export const Incinerator: React.FC<{f: number}> = ({f}) => {
  const brick = useMemo(() => brickWall({tint: '#8a4a3a'}), []), fl = 1 + 0.18 * Math.sin(f * 0.9) + 0.1 * Math.sin(f * 2.3 + 1);
  FIRE.color.setRGB(1.6 * fl, 0.7 * fl, 0.15);
  const heap = useMemo(() => blobs(0, 0, 1.5, 1.1, 1.3, 0.3, 70, 47, ['#8a93a3', '#7f9187', '#e1e3dc', '#9aa0aa', '#6d7a63']), []);   // lit bin-bag colours (dark ones vanish in the night alley)
  return (<group position={FURNACE_P}>
    <mesh position={[0, 1.3, 0]} material={brick} castShadow><boxGeometry args={[3.2, 2.6, 2.4]} /></mesh>
    <mesh position={[0, 0.9, 1.22]} material={FIRE}><planeGeometry args={[1.3, 1.0]} /></mesh>
    <Box p={[0, 0.9, 1.215]} s={[1.5, 1.2, 0.03]} m={M.dark} shadow={false} />
    <pointLight position={[0, 1.0, 2.3]} color="#ff8a2a" intensity={14 * fl} distance={8} decay={1.8} />
    <Cyl p={[0.8, 5.2, -0.4]} r={0.5} r2={0.38} h={5.2} m={std('#5a4036')} />
    {Array.from({length: 7}, (_, i) => { const t = ((f * 0.012) + i / 7) % 1; return <mesh key={i} position={[0.8 + t * 1.8, 7.8 + t * 5, -0.4]} scale={(0.5 + t * 1.6) * (1 - t * 0.5)} material={SMOKE}><sphereGeometry args={[0.45, 8, 6]} /></mesh>; })}
    <group position={[-2.6, 0, 1.6]}><mesh position={[0, 0.65, 0]} scale={[1, 1, 0.75]} material={std('#20232b', {roughness: 1})}><cylinderGeometry args={[0.4, 1.5, 1.3, 12]} /></mesh><Instanced items={heap} /></group>
  </group>);
};
/** Islip landfill (s11 / s12): a low capped mound of ash-grey earth, barrels, a bulldozer */
export const Mound: React.FC = () => {
  const items = useMemo(() => blobs(0, 0, 3.6, 2.5, 2.2, 0.4, 70, 61, ['#9a978f', '#b5b3ad', '#868580', '#7f8a96', '#a39a85', '#7d8f72']), []);
  const real = useMemo(() => blobs(0, 0, 3.9, 2.7, 2.3, 0.45, 80, 91).map((b, i) => ({id: ['trashbag', 'compost_bag_02', 'cardboard_box_01', 'trashbag'][i % 4], p: b.p, yaw: b.r[1], sc: 1.5 + hash(i * 2.3) * 0.7})), []);
  return (<group position={MOUND_P}>
    {real.map((r, i) => <Model key={i} url={`assets/models/polyhaven/${r.id}/${r.id}_1k.gltf`} position={[r.p[0], r.p[1] - 0.1, r.p[2]]} rotationY={r.yaw} scale={r.sc} ground={false} tune={junkTune(r.id, i)} />)}
    <mesh position={[0, 1.1, 0]} scale={[1, 1, 0.69]} material={M.ash}><cylinderGeometry args={[0.8, 3.8, 2.2, 18]} /></mesh><Instanced items={items} />
    {[[-3.6, 1.6], [-3.0, 2.2], [4.2, 1.2]].map(([x, z], i) => <Cyl key={i} p={[x, 0.45, z]} r={0.32} h={0.9} m={std(['#2f5a8a', '#8a2f2a', '#3f6b52'][i])} />)}
    <group position={[3.9, 0, 2.2]} rotation={[0, -0.6, 0]}><Box p={[0, 0.7, 0]} s={[2.4, 0.8, 1.5]} m={M.yellow} /><Box p={[0.3, 1.3, 0]} s={[1.2, 0.8, 1.3]} m={M.yellow} /><Box p={[-1.4, 0.5, 0]} s={[0.2, 0.9, 1.9]} m={M.steel} /><Box p={[0, 0.25, 0.85]} s={[2.4, 0.5, 0.3]} m={M.dark} /><Box p={[0, 0.25, -0.85]} s={[2.4, 0.5, 0.3]} m={M.dark} /></group>
  </group>);
};
/** the bin beside Noodle at the landfill (s12) */
export const Bin: React.FC = () => (<group position={BIN_P}>
  <Cyl p={[0, 0.45, 0]} r={0.3} r2={0.34} h={0.9} m={M.steel} /><Cyl p={[0, 0.93, 0]} r={0.36} h={0.07} m={M.dark} /><mesh position={[0, 0.05, 0]} scale={[1.2, 0.2, 1.2]} material={std('#3a3f48')}><dodecahedronGeometry args={[0.3, 0]} /></mesh>
  <ContactAO position={[0, 0, 0]} size={[0.9, 0.9]} />
</group>);

/** a flat cartoon ground laid just over a realistic kit floor (park lawn / alley) so it matches the inked cast */
export const FlatGround: React.FC<{at: [number, number, number]; color: string; size?: number}> = ({at, color, size = 80}) => (
  <mesh position={[at[0], 0.03, at[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[size, size]} /><meshStandardMaterial color={color} roughness={1} metalness={0} /></mesh>
);
