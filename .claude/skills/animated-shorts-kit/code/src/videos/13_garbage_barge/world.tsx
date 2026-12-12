// 13_garbage_barge WORLD: the two story-local sets (harbourNight, bargeSea) + the story props, all procedural (decision 5: no downloads, ASSETS stays []).
// Everything is a pure function of the story frame `f` (no Math.random / Date / clocks): waves, rotors, gulls, smoke, drips all come from sines + a seeded hash.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {V3} from '../../engine/core/clock';
import {TOTAL} from '../../engine/core/clock';
import {woodPlank, metalRivet, brickWall} from '../../engine/look/ProceduralMaterials';
import {ContactAO} from '../../engine/environment/AmbientLife';
import {Model as RawModel, hullMat} from '../../engine/render/cinematic/CineFX';
/** story-wide: every real model is cel-shaded so it sits with the inked Noodle cast instead of looking photographic */
const Model: typeof RawModel = (p) => <RawModel toon={{shade: 0.62, sat: 1.0}} {...p} />;
import {usePBRMaterial} from '../../engine/render/cinematic/WetGround';
import {PBR, PHM, KEN} from '../../engine/kits/cine/assets';
import {SHOT_START} from './timeline';
import {wordF, boardCount, boardTicks} from './cues';
import {PARK_PATH, BAG_DROP_L, DROP, BARGE, PILE_C, PILE_TOP, WHEEL_C, BOARD_LOCAL, TOP_LOCAL, CRANE_X, HARBOUR_O, SEA_O, TUG_S, SHIRT_S, MAP_S, FURNACE_P, MOUND_P, BIN_P, COUCH_P, PARTY_HERO, PARTY_O, HALL, add} from './layout';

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
/** cartoon water (competitor review: the flat blue sea filled 40 % of the frame): broad darker bands + rows of light wave crests.
 *  Greyscale-ish map multiplied by the sea colour; tiles every 6.5 m. Built once. */
let WAVE_T: THREE.CanvasTexture | null = null;
const waveTex = (): THREE.CanvasTexture => {
  if (WAVE_T) return WAVE_T;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d')!;
  g.fillStyle = '#d4dbe2'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) { const y = i * 128 + 40; const gr = g.createLinearGradient(0, y - 40, 0, y + 40); gr.addColorStop(0, 'rgba(40,60,90,0)'); gr.addColorStop(0.5, 'rgba(40,60,90,0.32)'); gr.addColorStop(1, 'rgba(40,60,90,0)'); g.fillStyle = gr; g.fillRect(0, y - 40, 512, 80); }   // darker swell bands
  g.lineCap = 'round';
  for (let r = 0; r < 16; r++) for (let k = 0; k < 5; k++) {   // wave crests: short light arcs, staggered rows
    const x = ((k * 104 + (r % 2) * 52 + hash(r * 7 + k) * 30) % 512), y = r * 32 + 10 + hash(r + k * 3) * 8, w = 26 + hash(r * 3 + k) * 26;
    g.strokeStyle = `rgba(255,255,255,${0.55 + hash(k * 11 + r) * 0.3})`; g.lineWidth = 3.2;
    for (const dx of [0, 512, -512]) { g.beginPath(); g.moveTo(x + dx - w / 2, y + 4); g.quadraticCurveTo(x + dx, y - 5, x + dx + w / 2, y + 4); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(80, 80); t.anisotropy = 8;
  return (WAVE_T = t);
};
/** CPU-displaced wave plane: amp 0.12 (calm night) .. 0.34 (storm). The waterline sits at y = BARGE.hullY. */
export const Sea: React.FC<{f: number; amp?: number; color?: string}> = ({f, amp = 0.14, color = '#1c3b5c'}) => {
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(520, 520, 104, 104); g.rotateX(-Math.PI / 2); return g; }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color: new THREE.Color(color).multiplyScalar(1.12), map: waveTex(), roughness: 0.2, metalness: 0.3, envMapIntensity: 1.1, emissive: new THREE.Color(color).multiplyScalar(0.3)}), [color]);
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
const TRASH = ['#4a5260', '#3f4a40', '#5a616d', '#8f938c', '#4f5866', '#5d5748', '#3a4250'];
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
/** `ink` = an outline shell (object units of the unit bag: ~0.045 = 1-2 cm on a real bag), so the heap reads as separate bags, not one blob */
const Instanced: React.FC<{items: Blob[]; ink?: number}> = ({items, ink}) => {
  const meshes = useMemo(() => {
    const mk = (geo: THREE.BufferGeometry, list: Blob[], rough: number) => {
      const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: rough, metalness: 0.03}), Math.max(1, list.length));
      const d = new THREE.Object3D(), c = new THREE.Color();
      list.forEach((b, i) => { d.position.set(...b.p); d.scale.set(...b.s); d.rotation.set(...b.r); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(b.c)); });
      m.count = list.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.castShadow = true; m.frustumCulled = false; return m;
    };
    const bags = items.filter((_, i) => i % 4 !== 3), junk = items.filter((_, i) => i % 4 === 3).map((b) => ({...b, c: ['#8a7556', '#9c8762', '#7a6a50', '#a39a85'][Math.floor(Math.abs(b.r[1]) * 3) % 4], s: [b.s[0] * 0.85, b.s[1] * 0.7, b.s[2] * 0.85] as V3}));   // boxes: dull tan cardboard (CLAUDE.md s14.3), clearly not bags
    const out: THREE.InstancedMesh[] = [mk(BAG_GEO, bags, 0.7), mk(new THREE.BoxGeometry(1, 1, 1), junk, 0.9)];   // glossy bags + cardboard boxes
    if (ink) out.push(...out.map((m) => { const h = new THREE.InstancedMesh(m.geometry, hullMat(ink), m.count); h.instanceMatrix.copy(m.instanceMatrix); h.instanceMatrix.needsUpdate = true; h.count = m.count; h.frustumCulled = false; return h; }));   // ink: every bag / box its own outline
    return out;
  }, [items, ink]);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
};
/** the heap: a dark frustum core + ~300 bags. Plateau (radius ~0.95) at PILE_TOP. `shift` = the small settle when the gull lands (s01) */
const BAG_COLS = ['#56606e', '#4b5e4f', '#979b93', '#646c7a', '#3f4856', '#6d7a63'];   // bin-bag colours: slate, dark green, white (no pinks)
const junkTune = (id: string, i: number) => /bag/.test(id) ? [{match: /./, color: BAG_COLS[i % BAG_COLS.length], noMap: true, roughness: 0.9, envIntensity: 0.4}] : id.startsWith('cardboard') ? [{match: /./, color: '#8a7556', noMap: true, roughness: 0.95}] : undefined;   // flat cartoon bag colours (real bags are black = unreadable)
/** competitor review: the heap read as blobs; an ink outline on every bag / box / tyre makes each one a separate object */
const JUNK_INK = {w: 0.012};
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
    <Instanced items={items} ink={0.05} />
    {real.map((r, i) => <Model key={i} url={`assets/models/polyhaven/${r.id}/${r.id}_1k.gltf`} position={[r.p[0], r.p[1] - 0.1, r.p[2]]} rotationY={r.yaw} scale={r.sc} ground={false} tune={junkTune(r.id, i)} ink={JUNK_INK} />)}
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
// ---- QUAY DRESSING (competitor review: the plain quay filled ~35 % of the frame). Weathered grey timber deck (planks, seams, nail
// heads, stains), a yellow safety edge, a hatched loading bay, mushroom bollards with mooring ropes to the barge, rope coils, crate stacks.
let PLANK_T: THREE.CanvasTexture | null = null;
const plankTex = (): THREE.CanvasTexture => {
  if (PLANK_T) return PLANK_T;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d')!;
  const cols = ['#7e7a72', '#77736b', '#868178', '#706c65', '#7b766d'];   // cool weathered grey (warm lamps pushed the old tan to orange)
  for (let i = 0; i < 8; i++) {
    const y = i * 64; g.fillStyle = cols[Math.floor(hash(i * 3.3) * cols.length) % cols.length]; g.fillRect(0, y, 512, 64);
    for (let k = 0; k < 12; k++) { const yy = y + 6 + hash(i * 7 + k * 3) * 52; g.strokeStyle = `rgba(36,32,28,${0.07 + hash(i * 17 + k) * 0.09})`; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(170, yy + (hash(k + i) - 0.5) * 8, 340, yy - (hash(k * 2 + i) - 0.5) * 8, 512, yy); g.stroke(); }   // grain
    g.fillStyle = '#26221e'; g.fillRect(0, y, 512, 4);                                                                     // seam between planks
    const jx = Math.floor(hash(i * 5.1) * 480) + 16; g.fillRect(jx, y, 4, 64);                                              // butt joint
    g.fillStyle = '#3a352f'; for (const x of [jx - 12, jx + 16]) for (const yy of [y + 15, y + 49]) { g.beginPath(); g.arc(x, yy, 3, 0, Math.PI * 2); g.fill(); }   // nails
  }
  for (let k = 0; k < 6; k++) { const x = hash(k * 9.1) * 512, y = hash(k * 4.7) * 512, r = 30 + hash(k) * 50, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(30,34,40,0.22)'); gr.addColorStop(1, 'rgba(30,34,40,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }   // damp stains
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(150 / 2.6, 45 / 2.6); t.anisotropy = 8;
  return (PLANK_T = t);
};
let HATCH_T: THREE.CanvasTexture | null = null;
const hatchTex = (): THREE.CanvasTexture => {
  if (HATCH_T) return HATCH_T;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!;
  g.strokeStyle = '#d9b13a'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118); g.save(); g.beginPath(); g.rect(5, 5, 246, 118); g.clip(); g.lineWidth = 9;
  for (let x = -128; x < 300; x += 30) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 128, 0); g.stroke(); } g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (HATCH_T = t);
};
const ROPE = std('#b89a64', {roughness: 0.95}), PAINT = std('#d9b13a', {roughness: 0.7}), BOLLARD = std('#2f343c', {roughness: 0.5, metalness: 0.3});
const Bollard: React.FC<{x: number; z: number; rope?: V3}> = ({x, z, rope}) => (<group position={[x, 0, z]}>
  <Cyl p={[0, 0.24, 0]} r={0.2} r2={0.17} h={0.48} m={BOLLARD} /><Cyl p={[0, 0.5, 0]} r={0.27} h={0.08} m={BOLLARD} />
  {rope && <MooringRope a={[0, 0.42, 0]} b={[rope[0] - x, rope[1], rope[2] - z]} />}
</group>);
/** a sagging rope from a (bollard top) to b (a cleat on the barge), local to the bollard */
const MooringRope: React.FC<{a: V3; b: V3}> = ({a, b}) => {
  const geo = useMemo(() => { const m = new THREE.Vector3((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.35, (a[2] + b[2]) / 2);
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), m, new THREE.Vector3(...b)), 20, 0.03, 6); }, [a[0], a[2], b[0], b[2]]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo} material={ROPE} castShadow />;
};
/** a coiled rope on the deck: 3 stacked rings */
const RopeCoil: React.FC<{p: V3}> = ({p}) => (<group position={p}>{[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.04 + i * 0.055, 0]} rotation={[Math.PI / 2, 0, 0]} material={ROPE} castShadow><torusGeometry args={[0.3 - i * 0.04, 0.035, 8, 22]} /></mesh>)}</group>);
const CRATE_TUNE = [{match: /./, color: '#8f7350', noMap: true}];
const QuayDressing: React.FC = () => (<group>
  <Box p={[0, 0.004, 0.42]} s={[150, 0.008, 0.16]} m={PAINT} shadow={false} />                                         {/* yellow safety edge */}
  <mesh position={[4.6, 0.006, 4.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.4, 1.7]} /><meshStandardMaterial map={hatchTex()} transparent roughness={0.8} /></mesh>   {/* loading bay */}
  {([[-11.2, 0.75], [-3.4, 0.75], [3.0, 0.75], [7.6, 0.75], [12.4, 0.75]] as [number, number][]).map(([x, z], i) => <Bollard key={i} x={x} z={z} rope={i === 1 ? [-3.9, 0.3, -0.25] : i === 3 ? [7.1, 0.3, -0.25] : undefined} />)}
  <RopeCoil p={[-2.6, 0, 1.25]} /><RopeCoil p={[8.4, 0, 1.4]} />
  {([[-4.7, 1.45, 0], [-4.7, 1.45, 1], [-5.65, 1.5, 0], [0.9, 1.0, 0]] as [number, number, number][]).map(([x, z, lv], i) => <Model key={i} url="assets/models/polyhaven/wooden_crate_02/wooden_crate_02_1k.gltf" position={[x, lv * 0.62, z]} rotationY={0.15 * i} fit={0.62} ground={lv === 0} tune={CRATE_TUNE} ink={{w: 0.01}} />)}
  <Model url="assets/models/polyhaven/plastic_crate_01/plastic_crate_01_1k.gltf" position={[-5.3, 0, 2.3]} rotationY={0.4} fit={0.55} tune={[{match: /./, color: '#3f6f8f', noMap: true}]} ink={{w: 0.01}} />
  <Model url="assets/models/polyhaven/hand_truck/hand_truck_1k.gltf" position={[-6.3, 0, 1.6]} rotationY={0.9} fit={1.1} axis="y" ink={{w: 0.01}} />
  <Gangway x={-1.4} />
</group>);
/** the face-off backdrop (s02, s05): painted walkway lines up to a railed gangway onto the barge, centred on the pile, so the lines run
 *  between the hero and the official to the heap (the reference's runner + doorway) */
const STEEL = new THREE.MeshStandardMaterial({color: '#7d8794', roughness: 0.55, metalness: 0.3});
const Gangway: React.FC<{x: number}> = ({x}) => (<group position={[x, 0, 0]}>
  {[-0.8, 0.8].map((dx) => <Box key={dx} p={[dx, 0.005, 3.4]} s={[0.1, 0.008, 5.2]} m={PAINT} shadow={false} />)}
  {[1.7, 2.9, 4.1, 5.3].map((z) => <group key={z} position={[0, 0.006, z]}>{[-1, 1].map((sd) => <Box key={sd} p={[sd * 0.17, 0, 0]} s={[0.42, 0.008, 0.09]} r={[0, sd * 0.6, 0]} m={PAINT} shadow={false} />)}</group>)}
  <Box p={[0, 0.34, -0.3]} s={[1.2, 0.06, 2.3]} m={STEEL} />
  <Box p={[0, 0.09, 1.0]} s={[1.2, 0.18, 0.32]} m={STEEL} /><Box p={[0, 0.09, -1.6]} s={[1.2, 0.18, 0.32]} m={STEEL} />
  {[-0.6, 0.6].map((dx) => (<group key={dx}>
    {[0.75, 0.2, -0.35, -0.9, -1.4].map((z) => <Box key={z} p={[dx, 0.78, z]} s={[0.05, 0.86, 0.05]} m={STEEL} />)}
    <Box p={[dx, 1.2, -0.3]} s={[0.06, 0.06, 2.25]} m={PAINT} /><Box p={[dx, 0.8, -0.3]} s={[0.04, 0.04, 2.25]} m={STEEL} shadow={false} />
  </group>))}
</group>);
export const HarbourWorld: React.FC<{f: number; shot: string}> = ({f, shot}) => {
  const quay = useMemo(() => new THREE.MeshStandardMaterial({color: '#ffffff', map: plankTex(), roughness: 1, metalness: 0}), []);   // weathered timber deck (competitor review: no empty flat floor)
  const O = HARBOUR_O, shift = shot === 's01' && f >= 52 ? Math.exp(-(f - 52) / 7) * Math.sin((f - 52) * 1.1) * 0.012 : 0, g = hookGull(f);
  return (<group position={O}>
    <Sea f={f} amp={0.12} color="#25507c" />
    <mesh position={[0, -1.5, 22.5]} material={quay} receiveShadow><boxGeometry args={[150, 3, 45]} /></mesh>
    <Box p={[0, -0.05, 0.08]} s={[150, 0.12, 0.3]} m={M.concrete} shadow={false} />
    {[-6, 3.4, 10].map((x, i) => <Lamp key={i} x={x} z={i === 0 ? 3.4 : 3.2} />)}
    <QuayDressing />
    {shot === 's03' && <DroppedBag f={f} />}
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

/** E: the bin bag dropped onto the deck at the start of s03 (local to the harbour): falls, squashes flat on landing, bounces, settles;
 *  a ring of dust puffs on the hit. Pure function of the story frame. */
const DUST = new THREE.MeshStandardMaterial({color: '#a9a397', roughness: 1, transparent: true, opacity: 0.5, depthWrite: false});
export const DroppedBag: React.FC<{f: number}> = ({f}) => {
  const t = f - SHOT_START.s03, fall = cl((t - DROP.t0) / (DROP.land - DROP.t0)), after = t - DROP.land;
  const y = after < 0 ? 3.6 * (1 - fall * fall) : Math.abs(Math.sin(after * 0.42)) * 0.16 * Math.exp(-after / 6);
  const sq = after < 0 ? 1 + 0.12 * fall : 1 - 0.32 * Math.exp(-after / 3.5) * Math.cos(after * 0.55);   // stretched while falling, squashed on the hit
  const dk = cl(after / 16), dust = after >= 0 && after < 18;
  DUST.opacity = 0.35 * (1 - dk);   // the puffs thin out as they spread (one DroppedBag, a pure function of f)
  return (<group position={BAG_DROP_L}>
    <group position={[0, y, 0]} scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]} rotation={[0, 0.6 + fall * 0.4, 0.08 * (1 - fall)]}>
      <Model url="assets/models/polyhaven/trashbag/trashbag_1k.gltf" scale={1.9} tune={[{match: /./, color: '#24402f', noMap: true, roughness: 0.45}]} ink={{w: 0.016}} />
    </group>
    {dust && Array.from({length: 9}, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.3, r = 0.3 + dk * 0.5; return (
      <mesh key={i} position={[Math.cos(a) * r, 0.03, Math.sin(a) * r * 0.8]} scale={[0.07 + dk * 0.13, (0.07 + dk * 0.13) * 0.35, 0.07 + dk * 0.13]} material={DUST}><sphereGeometry args={[1, 8, 6]} /></mesh>); })}
    <ContactAO position={[0, 0.005, 0]} size={[1.1, 1.1]} />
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
/** party dressing (s07): the couch, string lights and balloons in the bright party room at the end of the hall, the leaky bag */
const BAG = std('#1b2233', {roughness: 0.28, metalness: 0.15});
const BAG_RIB = std('#46506a', {roughness: 0.3});
const BAG_TIE = std('#e0a82a', {roughness: 0.5});
const LEAK = std('#6f8f3a', {emissive: new THREE.Color('#2a3a10'), emissiveIntensity: 0.6, roughness: 0.2});
export const PartyDress: React.FC<{f: number}> = ({f}) => {
  const c = COUCH_P, bag = add(PARTY_HERO, [0.1, 0.62, 0.32]), at = SHOT_START.s07;   // the bag hangs low in front of him (waist height), so the gap between the two faces stays clear for the doorway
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
      <Model url="assets/models/polyhaven/trashbag/trashbag_1k.gltf" position={[0, -0.27, 0]} scale={0.85} tune={[{match: /./, color: "#56606e", noMap: true, roughness: 0.6}]} ink={{w: 0.012}} />   {/* slate + ink outline: the real black bag read as a black blob between the two (CLAUDE.md s14.1) */}
      {/* the leak: a wet stain + drips */}
      <mesh position={[0.02, -0.13, 0.11]} scale={[0.07, 0.05, 0.02]} material={LEAK}><sphereGeometry args={[1, 8, 6]} /></mesh>
      {[0, 1, 2].map((i) => { const t = ((f - at) * 0.045 + i / 3) % 1; return <mesh key={i} position={[0.02 + 0.03 * (i - 1), -0.2 - t * 0.55, 0.1]} scale={[1, 1.7, 1]} material={LEAK}><sphereGeometry args={[0.024, 6, 6]} /></mesh>; })}
    </group>
  </group>);
};
/** the party hallway (s07, the reference face-off): a long hall seen straight down its length, so the runner, the plank lines, the
 *  pillars + lanterns and the ceiling beams all run to the bright party doorway between the two faces. Local frame: PARTY_O, the camera on +z. */
const tex = (key: string, draw: (g: CanvasRenderingContext2D) => void, rx: number, ry: number, size = 512): THREE.CanvasTexture => {
  let t = TEX.get(key);
  if (!t) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d')!);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; TEX.set(key, t); }
  t.repeat.set(rx, ry); return t;
};
const TEX = new Map<string, THREE.CanvasTexture>();
const hallFloor = (g: CanvasRenderingContext2D) => {   // walnut planks running down the hall (their seams are the converging lines)
  const cols = ['#6f4b33', '#674530', '#77513a', '#5f402c'];
  for (let i = 0; i < 8; i++) { g.fillStyle = cols[Math.floor(hash(i * 2.7) * 4) % 4]; g.fillRect(i * 64, 0, 64, 512);
    for (let k = 0; k < 6; k++) { const x = i * 64 + 6 + hash(i * 9 + k) * 52; g.strokeStyle = `rgba(30,20,14,${0.08 + hash(k * 3 + i) * 0.08})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (hash(k + i * 2) - 0.5) * 6, 512); g.stroke(); }
    g.fillStyle = '#2a1c14'; g.fillRect(i * 64, 0, 3, 512); g.fillRect(i * 64, Math.floor(hash(i * 4.1) * 440) + 30, 64, 3); }
};
const hallRunner = (g: CanvasRenderingContext2D) => {   // one 1.5 m tile of the runner: navy field, amber borders, an amber + cream diamond with a cyan heart
  g.fillStyle = '#22305e'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#d9a43a'; g.fillRect(0, 0, 34, 512); g.fillRect(478, 0, 34, 512); g.fillStyle = '#efe3c4'; g.fillRect(44, 0, 8, 512); g.fillRect(460, 0, 8, 512);
  const dia = (r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(256, 256 - r * 1.25); g.lineTo(256 + r, 256); g.lineTo(256, 256 + r * 1.25); g.lineTo(256 - r, 256); g.closePath(); g.fill(); };
  dia(170, '#d9a43a'); dia(138, '#22305e'); dia(104, '#efe3c4'); dia(70, '#c0453a'); dia(30, '#38bdf8');
  for (const y of [0, 512]) { g.fillStyle = '#d9a43a'; g.beginPath(); g.moveTo(256, y - 42); g.lineTo(296, y); g.lineTo(256, y + 42); g.lineTo(216, y); g.closePath(); g.fill(); }
};
const hallWall = (g: CanvasRenderingContext2D) => {   // muted teal wallpaper with thin pale stripes
  g.fillStyle = '#2f5a60'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(220,235,225,0.10)'; g.fillRect(i * 64 + 28, 0, 8, 512); g.fillStyle = 'rgba(10,25,30,0.12)'; g.fillRect(i * 64 + 2, 0, 3, 512); }
};
const LANTERN = new THREE.MeshBasicMaterial({color: '#ffd9a0', toneMapped: false});
const DOOR_GLOW = new THREE.MeshBasicMaterial({color: '#ffe6b8', toneMapped: false});
const BULBS = ['#ffcf6b', '#7fd0ff', '#ff8a8a', '#a8f0a0'].map((c) => new THREE.MeshBasicMaterial({color: c, toneMapped: false}));
export const PartyHall: React.FC<{f: number}> = ({f}) => {
  const {w, z0, z1, h, door} = HALL, hw = w / 2, len = z1 - z0, zc = (z0 + z1) / 2;
  const floor = useMemo(() => std('#ffffff', {map: tex('hallFloor', hallFloor, w / 1.2, len / 1.2), roughness: 0.75}), [w, len]);
  const runner = useMemo(() => std('#ffffff', {map: tex('hallRunner', hallRunner, 1, (len - 2.4) / 1.5), roughness: 0.95}), [len]);
  const paper = useMemo(() => std('#ffffff', {map: tex('hallWall', hallWall, len / 1.6, 1), roughness: 0.9}), [len]);
  const wood = std('#5a3a2c', {roughness: 0.7}), beam = std('#5b4232', {roughness: 0.8}), trim = std('#c9963a', {roughness: 0.5}), ceil = std('#8a7058', {roughness: 0.9});   // a light ceiling between dark beams (the reference hall is bright overhead)
  const posts = Array.from({length: 8}, (_, k) => 4.4 - k * 2.6).filter((z) => z > z0 + 0.6);
  const bulbs = BULBS;
  return (<group position={PARTY_O}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, zc]} material={floor} receiveShadow><planeGeometry args={[w, len]} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, (z0 + 0.3 + z1 - 2.1) / 2]} material={runner} receiveShadow><planeGeometry args={[1.5, len - 2.4]} /></mesh>
    {[-1, 1].map((sd) => (<group key={sd}>
      <mesh position={[sd * hw, h / 2, zc]} rotation={[0, -sd * Math.PI / 2, 0]} material={paper} receiveShadow><planeGeometry args={[len, h]} /></mesh>
      <Box p={[sd * (hw - 0.03), 0.55, zc]} s={[0.06, 1.1, len]} m={wood} />
      <Box p={[sd * (hw - 0.07), 1.12, zc]} s={[0.06, 0.06, len]} m={trim} shadow={false} />
      {posts.map((z) => (<group key={z} position={[sd * (hw - 0.1), 0, z]}>
        <Box p={[0, h / 2, 0]} s={[0.2, h, 0.24]} m={beam} />
        <Box p={[-sd * 0.16, 2.12, 0]} s={[0.2, 0.3, 0.2]} m={LANTERN} shadow={false} />
        <Box p={[-sd * 0.16, 2.3, 0]} s={[0.24, 0.04, 0.24]} m={beam} shadow={false} /><Box p={[-sd * 0.16, 1.95, 0]} s={[0.24, 0.04, 0.24]} m={beam} shadow={false} />
      </group>))}
      {Array.from({length: Math.floor(len / 0.5)}, (_, i) => { const z = z1 - 0.3 - i * 0.5, sag = Math.sin(((i % 5) / 5) * Math.PI) * 0.12;
        return <mesh key={i} position={[sd * (hw - 0.25), h - 0.25 - sag, z]} material={bulbs[(i + (sd > 0 ? 2 : 0)) % 4]}><sphereGeometry args={[0.04, 8, 6]} /></mesh>; })}
    </group>))}
    <mesh position={[0, h, zc]} rotation={[Math.PI / 2, 0, 0]} material={ceil}><planeGeometry args={[w, len]} /></mesh>
    {Array.from({length: Math.floor(len / 1.3)}, (_, i) => <Box key={i} p={[0, h - 0.09, z1 - 0.6 - i * 1.3]} s={[w, 0.18, 0.16]} m={beam} shadow={false} />)}
    {/* the end wall and the party doorway (trimmed in amber), the bright party room beyond */}
    <Box p={[-(hw + door.w / 2) / 2, h / 2, z0 - 0.1]} s={[hw - door.w / 2, h, 0.2]} m={paper} /><Box p={[(hw + door.w / 2) / 2, h / 2, z0 - 0.1]} s={[hw - door.w / 2, h, 0.2]} m={paper} />
    <Box p={[0, (h + door.h) / 2, z0 - 0.1]} s={[door.w, h - door.h, 0.2]} m={paper} />
    <Box p={[-door.w / 2 - 0.06, door.h / 2, z0 + 0.02]} s={[0.12, door.h, 0.08]} m={trim} /><Box p={[door.w / 2 + 0.06, door.h / 2, z0 + 0.02]} s={[0.12, door.h, 0.08]} m={trim} /><Box p={[0, door.h + 0.06, z0 + 0.02]} s={[door.w + 0.24, 0.12, 0.08]} m={trim} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, z0 - 3]} material={std('#8a6a4a', {roughness: 0.8})}><planeGeometry args={[6, 6]} /></mesh>
    <mesh position={[0, 2.2, z0 - 5.4]} material={DOOR_GLOW}><planeGeometry args={[7, 4.4]} /></mesh>
    {Array.from({length: 9}, (_, i) => { const x = -2.4 + i * 0.6, y = 1.2 + Math.sin(f * 0.11 + i * 1.7) * 0.25 + (i % 3) * 0.3;
      return <mesh key={i} position={[x, y, z0 - 5.3]} material={bulbs[i % 4]}><circleGeometry args={[0.09, 12]} /></mesh>; })}
    <Box p={[0, h + 0.1, z0 - 3]} s={[6, 0.2, 6]} m={ceil} shadow={false} />
  </group>);
};
/** Brooklyn incinerator (s10): furnace, glowing mouth, chimney + smoke, a heap of bags at the door */
export const Incinerator: React.FC<{f: number}> = ({f}) => {
  const brick = useMemo(() => brickWall({tint: '#8a4a3a'}), []), fl = 1 + 0.18 * Math.sin(f * 0.9) + 0.1 * Math.sin(f * 2.3 + 1);
  FIRE.color.setRGB(1.6 * fl, 0.7 * fl, 0.15);
  const heap = useMemo(() => blobs(0, 0, 1.5, 1.1, 1.3, 0.3, 70, 47, ['#8a93a3', '#7f9187', '#c3c6bd', '#9aa0aa', '#6d7a63']), []);   // lit bin-bag colours (dark ones vanish in the night alley)
  return (<group position={FURNACE_P}>
    <mesh position={[0, 1.3, 0]} material={brick} castShadow><boxGeometry args={[3.2, 2.6, 2.4]} /></mesh>
    <mesh position={[0, 0.9, 1.22]} material={FIRE}><planeGeometry args={[1.3, 1.0]} /></mesh>
    <Box p={[0, 0.9, 1.215]} s={[1.5, 1.2, 0.03]} m={M.dark} shadow={false} />
    <pointLight position={[0, 1.0, 2.3]} color="#ff8a2a" intensity={14 * fl} distance={8} decay={1.8} />
    <Cyl p={[0.8, 5.2, -0.4]} r={0.5} r2={0.38} h={5.2} m={std('#5a4036')} />
    {Array.from({length: 7}, (_, i) => { const t = ((f * 0.012) + i / 7) % 1; return <mesh key={i} position={[0.8 + t * 1.8, 7.8 + t * 5, -0.4]} scale={(0.5 + t * 1.6) * (1 - t * 0.5)} material={SMOKE}><sphereGeometry args={[0.45, 8, 6]} /></mesh>; })}
    <group position={[-2.6, 0, 1.6]}><mesh position={[0, 0.65, 0]} scale={[1, 1, 0.75]} material={std('#20232b', {roughness: 1})}><cylinderGeometry args={[0.4, 1.5, 1.3, 12]} /></mesh><Instanced items={heap} ink={0.05} /></group>
  </group>);
};
/** Islip landfill (s11 / s12): a low capped mound of ash-grey earth, barrels, a bulldozer */
export const Mound: React.FC = () => {
  const items = useMemo(() => blobs(0, 0, 3.6, 2.5, 2.2, 0.4, 70, 61, ['#9a978f', '#b5b3ad', '#868580', '#7f8a96', '#a39a85', '#7d8f72']), []);
  const real = useMemo(() => blobs(0, 0, 3.9, 2.7, 2.3, 0.45, 80, 91).map((b, i) => ({id: ['trashbag', 'compost_bag_02', 'cardboard_box_01', 'trashbag'][i % 4], p: b.p, yaw: b.r[1], sc: 1.5 + hash(i * 2.3) * 0.7})), []);
  return (<group position={MOUND_P}>
    {real.map((r, i) => <Model key={i} url={`assets/models/polyhaven/${r.id}/${r.id}_1k.gltf`} position={[r.p[0], r.p[1] - 0.1, r.p[2]]} rotationY={r.yaw} scale={r.sc} ground={false} tune={junkTune(r.id, i)} ink={JUNK_INK} />)}
    <mesh position={[0, 1.1, 0]} scale={[1, 1, 0.69]} material={M.ash}><cylinderGeometry args={[0.8, 3.8, 2.2, 18]} /></mesh><Instanced items={items} ink={0.05} />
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

// ============================================================== PARK GROUND + DOG (competitor review: the plain lawn, nobody around)
/** the lawn painted as a cartoon: mottled greens, soft tree-shade patches, a winding gravel path (the dog walker's route), fallen leaves.
 *  60 x 60 m around `at`, 2048 px (~3 cm a pixel). Built once. */
let PARK_T: THREE.CanvasTexture | null = null;
const parkTex = (at: V3): THREE.CanvasTexture => {
  if (PARK_T) return PARK_T;
  const N = 2048, W = 60, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!;
  const X = (x: number) => ((x - (at[0] - W / 2)) / W) * N, Z = (z: number) => ((z - (at[2] - W / 2)) / W) * N, M = N / W;
  g.fillStyle = '#4f8a62'; g.fillRect(0, 0, N, N);
  const blob = (x: number, z: number, r: number, col: string, a: number) => { const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * M);
    gr.addColorStop(0, col.replace('A', String(a))); gr.addColorStop(1, col.replace('A', '0')); g.fillStyle = gr; g.fillRect(X(x) - r * M, Z(z) - r * M, 2 * r * M, 2 * r * M); };
  for (let i = 0; i < 60; i++) blob(at[0] - 30 + hash(i * 3.1) * 60, at[2] - 30 + hash(i * 5.7) * 60, 1.5 + hash(i) * 3.5, hash(i * 9) > 0.5 ? 'rgba(104,160,110,A)' : 'rgba(52,100,70,A)', 0.45);   // mottled lawn
  for (let i = 0; i < 14; i++) blob(at[0] - 22 + hash(i * 7.3) * 44, at[2] - 24 + hash(i * 2.9) * 30, 2.2 + hash(i * 4) * 2.4, 'rgba(24,52,44,A)', 0.55);                         // tree shade
  // the gravel path: a soft dark edge, then the path, then pebbles
  const pts = PARK_PATH.map(([x, z]) => [X(x), Z(z)] as [number, number]), ext = (a: [number, number], b: [number, number], k: number): [number, number] => [a[0] + (a[0] - b[0]) * k, a[1] + (a[1] - b[1]) * k];
  const line = [ext(pts[0], pts[1], 1.5), ...pts, ext(pts[pts.length - 1], pts[pts.length - 2], 1.5)];
  const stroke = (w: number, col: string) => { g.beginPath(); g.moveTo(line[0][0], line[0][1]); for (let i = 1; i < line.length - 1; i++) { const m = [(line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2]; g.quadraticCurveTo(line[i][0], line[i][1], m[0], m[1]); }
    g.lineTo(line[line.length - 1][0], line[line.length - 1][1]); g.lineWidth = w * M; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  stroke(1.75, 'rgba(40,58,44,0.55)'); stroke(1.45, '#a39a85'); stroke(0.9, '#ada591');
  for (let i = 0; i < 900; i++) { const k = hash(i * 1.7) * (line.length - 1.001), j = Math.floor(k), u = k - j, a = line[j], b = line[j + 1], off = (hash(i * 3.9) - 0.5) * 1.3 * M;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    g.fillStyle = hash(i * 7.1) > 0.5 ? '#857c69' : '#c3bba7'; g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * u + nx * off, a[1] + (b[1] - a[1]) * u + nz * off, 2 + hash(i) * 3, 0, Math.PI * 2); g.fill(); }
  const LEAF = ['#a5603a', '#c08a3e', '#8a4a2e', '#b77b45'];
  for (let i = 0; i < 700; i++) { g.save(); g.translate(hash(i * 4.4) * N, hash(i * 6.6) * N); g.rotate(hash(i * 8.8) * 6.28); g.fillStyle = LEAF[i % 4]; g.globalAlpha = 0.8;
    g.beginPath(); g.ellipse(0, 0, 7 + hash(i) * 6, 3.5 + hash(i * 2) * 2.5, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (PARK_T = t);
};
export const ParkGround: React.FC<{at: V3}> = ({at}) => (
  <mesh position={[at[0], 0.03, at[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial map={parkTex(at)} roughness={1} metalness={0} /></mesh>
);
/** a mesh with its own ink shell (w world metres; geometry built at unit size and scaled by s) */
const Inked: React.FC<{geo: THREE.BufferGeometry; m: THREE.Material; p?: V3; s?: V3; r?: V3; w?: number}> = ({geo, m, p, s = [1, 1, 1], r, w = 0.011}) => (
  <group position={p} rotation={r} scale={s}><mesh geometry={geo} material={m} castShadow /><mesh geometry={geo} material={hullMat(w / ((s[0] + s[1] + s[2]) / 3))} /></group>);
const SPH = new THREE.SphereGeometry(1, 16, 12), CYLG = new THREE.CylinderGeometry(1, 1, 1, 10);
const FUR = std('#c99a5b', {roughness: 0.9}), FUR2 = std('#f1e6d2', {roughness: 0.9}), NOSE = std('#1d1f27', {roughness: 0.4}), COLLAR = std('#d9573b', {roughness: 0.6});
/** the dog (B: walked through the park): tan with a cream chest, trotting legs, wagging tail, bobbing head. Faces local +x. */
export const Dog: React.FC<{f: number; p: V3; yaw: number}> = ({f, p, yaw}) => {
  const ph = f * 0.55, bob = Math.abs(Math.sin(ph)) * 0.025, wag = Math.sin(f * 0.9) * 0.6;
  const leg = (x: number, z: number, o: number) => <Inked key={`${x}${z}`} geo={CYLG} m={FUR} p={[x, 0.14, z]} s={[0.035, 0.28, 0.035]} r={[0, 0, Math.sin(ph + o) * 0.45]} />;
  return (<group position={p} rotation={[0, yaw, 0]}>
    <group position={[0, bob, 0]}>
      <Inked geo={SPH} m={FUR} p={[0, 0.36, 0]} s={[0.3, 0.14, 0.13]} />
      <Inked geo={SPH} m={FUR2} p={[0.19, 0.33, 0]} s={[0.09, 0.09, 0.1]} />
      <group position={[0.3, 0.5, 0]} rotation={[0, 0, Math.sin(ph * 0.5) * 0.08]}>
        <Inked geo={SPH} m={FUR} s={[0.11, 0.1, 0.1]} />
        <Inked geo={SPH} m={FUR2} p={[0.1, -0.03, 0]} s={[0.07, 0.05, 0.055]} />
        <mesh position={[0.17, -0.01, 0]} scale={0.022} geometry={SPH} material={NOSE} />
        {[-1, 1].map((k) => <Inked key={k} geo={SPH} m={NOSE} p={[-0.02, 0.06, k * 0.08]} s={[0.035, 0.07, 0.02]} r={[k * 0.4, 0, 0.3]} />)}
        {[-1, 1].map((k) => <mesh key={'e' + k} position={[0.085, 0.035, k * 0.045]} scale={0.014} geometry={SPH} material={NOSE} />)}
        <mesh position={[-0.05, -0.06, 0]} rotation={[0, 0, 1.4]} scale={[0.08, 0.025, 0.08]} geometry={CYLG} material={COLLAR} />
      </group>
      <group position={[-0.28, 0.42, 0]} rotation={[wag * 0.4, wag, 0.9]}><Inked geo={CYLG} m={FUR} p={[0, 0.09, 0]} s={[0.025, 0.18, 0.025]} /></group>
    </group>
    {leg(0.17, 0.07, 0)}{leg(0.17, -0.07, Math.PI)}{leg(-0.17, 0.07, Math.PI)}{leg(-0.17, -0.07, 0)}
    <ContactAO position={[0, 0.01, 0]} size={[0.7, 0.4]} />
  </group>);
};
/** the leash: hand -> collar, a slight sag */
export const Leash: React.FC<{a: V3; b: V3}> = ({a, b}) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.12, (a[2] + b[2]) / 2), new THREE.Vector3(...b)), 12, 0.008, 5), [a[0], a[1], a[2], b[0], b[1], b[2]]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo} material={NOSE} />;
};
