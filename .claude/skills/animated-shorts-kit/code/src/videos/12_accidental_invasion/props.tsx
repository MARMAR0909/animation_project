// Short #12 props: soaked compass, limp map, water drips, rain, torch, border sign, border marker, Liechtenstein flag.
// Everything is a pure function of the frame.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {woodPlank} from '../../engine/look/ProceduralMaterials';

type V3 = [number, number, number];
const NOINK = 3;
const mats = new Map<string, THREE.Material>();
export const toon = (c: string, o: {side?: THREE.Side} = {}) => {
  const k = c + (o.side ?? '');
  let m = mats.get(k);
  if (!m) { m = lookToon({color: c}); if (o.side !== undefined) m.side = o.side; mats.set(k, m); }
  return m;
};
export const h01 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** canvas texture (browser only; the node checkers get null) */
export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

// ---------- compass: brass case, white dial turned to the camera, needle spinning uselessly, glass beaded with water ----------
let dialTex: THREE.Texture | null = null;
const dial = () => dialTex ?? (dialTex = canvasTex(256, 256, (g) => {
  g.fillStyle = '#f6f0dc'; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
  g.strokeStyle = '#2a2430'; for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, r = i % 8 ? 112 : 100; g.lineWidth = i % 8 ? 3 : 7; g.beginPath(); g.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.lineTo(128 + Math.cos(a) * 122, 128 + Math.sin(a) * 122); g.stroke(); }
  g.font = '900 46px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#c4281c'; g.fillText('N', 128, 54); g.fillStyle = '#2a2430'; g.fillText('S', 128, 204); g.fillText('E', 204, 130); g.fillText('W', 52, 130);
}));
export const Compass: React.FC<{p: V3; f: number; r?: number; ry?: number}> = ({p, f, r = 0.13, ry = 0}) => {
  const a = 2.2 + 0.9 * Math.sin(f / 7) + 0.35 * Math.sin(f / 2.9);
  return (<group position={p} rotation={[0, ry, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} material={toon('#d9a62e')} castShadow><cylinderGeometry args={[r, r, 0.045, 32]} /></mesh>
    <mesh position={[0, 0, 0.0235]}><circleGeometry args={[r * 0.86, 32]} /><meshStandardMaterial map={dial()} roughness={0.25} emissive="#ffffff" emissiveMap={dial()} emissiveIntensity={0.25} /></mesh>
    <mesh position={[0, r * 1.14, 0]} material={toon('#d9a62e')}><torusGeometry args={[r * 0.18, r * 0.055, 8, 18]} /></mesh>
    <group position={[0, 0, 0.032]} rotation={[0, 0, a]}>
      <mesh position={[0, r * 0.32, 0]} material={toon('#e0241c')}><coneGeometry args={[r * 0.11, r * 0.64, 4]} /></mesh>
      <mesh position={[0, -r * 0.32, 0]} rotation={[0, 0, Math.PI]} material={toon('#3a4a6a')}><coneGeometry args={[r * 0.11, r * 0.64, 4]} /></mesh>
    </group>
    <mesh position={[0, 0, 0.042]} material={toon('#2a2430')}><sphereGeometry args={[r * 0.08, 10, 8]} /></mesh>
    {[[-0.45, 0.35, 0.12], [0.4, -0.2, 0.09], [0.1, -0.55, 0.07], [0.55, 0.4, 0.06]].map(([x, y, s], i) =>
      <mesh key={i} position={[x * r, y * r, 0.046]} scale={[s * r, s * r * 1.25, s * r * 0.6]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#cfeaff" roughness={0.08} transparent opacity={0.75} emissive="#9fd0ff" emissiveIntensity={0.35} /></mesh>)}
  </group>);
};

// ---------- limp map: a soaked sheet gripped at one corner, folding and drooping under its own weight ----------
let mapTex: THREE.Texture | null = null;
const mapArt = () => mapTex ?? (mapTex = canvasTex(512, 384, (g) => {
  g.fillStyle = '#ead9a8'; g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#9cbf78'; for (const [x, y, rx, ry] of [[110, 90, 90, 60], [380, 270, 110, 70], [300, 70, 70, 40]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, 7); g.fill(); }
  g.strokeStyle = '#5a96c8'; g.lineWidth = 12; g.beginPath(); g.moveTo(40, 384); g.bezierCurveTo(150, 250, 120, 160, 280, 130); g.bezierCurveTo(400, 110, 420, 40, 470, 0); g.stroke();
  g.strokeStyle = '#a8452c'; g.lineWidth = 9; g.setLineDash([22, 14]); g.beginPath(); g.moveTo(30, 250); g.bezierCurveTo(170, 300, 260, 200, 420, 210); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#c4281c'; g.beginPath(); g.arc(420, 210, 18, 0, 7); g.fill();
  g.strokeStyle = 'rgba(70,60,40,.35)'; g.lineWidth = 3; for (const x of [170, 340]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 384); g.stroke(); } g.beginPath(); g.moveTo(0, 192); g.lineTo(512, 192); g.stroke();
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(90,110,130,.22)'; g.beginPath(); g.ellipse(h01(i) * 512, h01(i + 40) * 384, 18 + h01(i + 7) * 34, 14 + h01(i + 9) * 26, 0, 0, 7); g.fill(); }
}));
let truthTex: THREE.Texture | null = null;
const truthArt = () => truthTex ?? (truthTex = canvasTex(512, 384, (g) => {
  g.fillStyle = '#ead9a8'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#9cbf78'; g.fillRect(0, 0, 256, 384);
  g.strokeStyle = '#1c3f9e'; g.lineWidth = 16; g.setLineDash([34, 20]); g.beginPath(); g.moveTo(262, 0); g.lineTo(240, 130); g.lineTo(276, 250); g.lineTo(250, 384); g.stroke();
  g.strokeStyle = '#2a2430'; g.lineWidth = 9; g.setLineDash([16, 14]); g.beginPath(); g.moveTo(470, 300); g.bezierCurveTo(330, 330, 300, 170, 130, 180); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#d0202c'; g.lineWidth = 28; g.lineCap = 'round'; g.beginPath(); g.moveTo(80, 130); g.lineTo(180, 230); g.moveTo(180, 130); g.lineTo(80, 230); g.stroke();
}));
export const LimpMap: React.FC<{p: V3; w?: number; h?: number; ry?: number; flat?: boolean; truth?: boolean}> = ({p, w = 0.46, h = 0.36, ry = 0, flat, truth}) => {
  const art = truth ? truthArt() : mapArt();
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 16, 12), a = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i) / w + 0.5, v = 0.5 - a.getY(i) / h;                      // u 0 = gripped edge, v 0 = top
      const sag = flat ? 0 : u * u * h * 0.75;
      a.setXYZ(i, u * w * (flat ? 1 : 0.86), -v * h - sag + h * 0.1, 0.035 * Math.sin(u * 9 + v * 3) + 0.02 * Math.sin(v * 11));
    }
    g.computeVertexNormals(); return g;
  }, [w, h, flat]);
  return (<group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={geo} castShadow><meshStandardMaterial map={art} side={THREE.DoubleSide} roughness={0.35} emissive="#ffffff" emissiveMap={art} emissiveIntensity={0.12} /></mesh>
  </group>);
};

// ---------- water drips falling from points (compass rim, map corner, beret edge) ----------
let dropM: THREE.Material | null = null;
const dropMat = () => dropM ?? (dropM = new THREE.MeshBasicMaterial({color: '#bfe6ff', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false}));
export const Drips: React.FC<{f: number; from: V3[]; fall?: number; size?: number}> = ({f, from, fall = 0.42, size = 0.014}) => (<group>
  {from.map((q, i) => [0, 1].map((j) => { const u = (((f + i * 7 + j * 9) % 18) / 18 + 0.12) % 1;
    return <mesh key={`${i}_${j}`} position={[q[0], q[1] - fall * u * u, q[2]]} scale={[size, size * (1.3 + 1.4 * u), size]} material={dropMat()} layers={NOINK}><sphereGeometry args={[1, 8, 6]} /></mesh>; }))}
</group>);

// ---------- rain: instanced streaks in a box around `center`, wrapping every fall ----------
export const Rain: React.FC<{f: number; center: V3; n?: number; opacity?: number; size?: [number, number, number]}> = ({f, center, n = 420, opacity = 0.34, size = [9, 5, 8]}) => {
  const M = useMemo(() => {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.26, 0.006), new THREE.MeshBasicMaterial({color: '#cfe2ff', transparent: true, depthWrite: false, toneMapped: false}), n);
    im.layers.set(NOINK); im.frustumCulled = false; return im;
  }, [n]);
  const o = new THREE.Object3D();
  (M.material as THREE.MeshBasicMaterial).opacity = opacity;
  for (let i = 0; i < n; i++) {
    const y = (h01(i * 3.7) * size[1] - f * (0.2 + 0.07 * h01(i * 1.3))) % size[1], yy = y < 0 ? y + size[1] : y;
    o.position.set(center[0] + (h01(i) - 0.5) * size[0] + (size[1] - yy) * 0.1, yy, center[2] + (h01(i * 2.1) - 0.5) * size[2]);
    o.rotation.set(0, 0, 0.1); o.updateMatrix(); M.setMatrixAt(i, o.matrix);
  }
  M.instanceMatrix.needsUpdate = true;
  return <primitive object={M} />;
};

// ---------- hand torch ----------
export const Torch: React.FC<{p: V3; ry?: number; rx?: number}> = ({p, ry = 0, rx = 0}) => (<group position={p} rotation={[rx, ry, 0]}>
  <mesh rotation={[Math.PI / 2, 0, 0]} material={toon('#2c3038')} castShadow><cylinderGeometry args={[0.035, 0.035, 0.2, 14]} /></mesh>
  <mesh position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]} material={toon('#6a707c')}><cylinderGeometry args={[0.058, 0.04, 0.06, 16]} /></mesh>
  <mesh position={[0, 0, 0.152]}><circleGeometry args={[0.052, 16]} /><meshBasicMaterial color="#fff3c8" toneMapped={false} /></mesh>
</group>);

// ---------- border sign: white board, red rim, "LIECHTENSTEIN", on two grounded wooden posts ----------
const signTex = new Map<string, THREE.Texture | null>();
const signArt = (text: string) => {
  if (!signTex.has(text)) signTex.set(text, canvasTex(1024, 316, (g) => {
    g.fillStyle = '#c4222c'; g.fillRect(0, 0, 1024, 316); g.fillStyle = '#e4ddc6'; g.fillRect(24, 24, 976, 268);
    g.fillStyle = '#10142a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 170px Impact, "Arial Black", sans-serif';
    g.fillText(text, 512, 168, 920);
  }));
  return signTex.get(text)!;
};
export const BorderSign: React.FC<{p: V3; w: number; h: number; ry?: number}> = ({p, w, h, ry = 0}) => {
  const t = signArt('LIECHTENSTEIN');
  return (<group position={[p[0], 0, p[2]]} rotation={[0, ry, 0]}>
    {[-1, 1].map((s) => <mesh key={s} position={[s * w * 0.4, p[1] / 2, -0.05]} material={woodPlank({turn: true, colors: {base: '#6a4a2c'}})} castShadow><boxGeometry args={[0.08, p[1], 0.07]} /></mesh>)}
    <mesh position={[0, p[1], -0.01]} material={toon('#7a1a22')} castShadow><boxGeometry args={[w + 0.04, h + 0.04, 0.05]} /></mesh>
    <mesh position={[0, p[1], 0.018]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={t} roughness={0.75} emissive="#ffffff" emissiveMap={t} emissiveIntensity={0.02} /></mesh>
  </group>);
};

// ---------- tiny border stone nobody could see ----------
export const BorderMarker: React.FC<{p: V3}> = ({p}) => (<group position={p} scale={0.72}>
  <mesh position={[0, 0.14, 0]} material={toon('#b9b4a8')} castShadow receiveShadow><boxGeometry args={[0.16, 0.28, 0.1]} /></mesh>
  <mesh position={[0, 0.29, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon('#b9b4a8')} castShadow><cylinderGeometry args={[0.08, 0.08, 0.1, 18]} /></mesh>
  <mesh position={[0, 0.23, 0.052]} material={toon('#2a56b0')}><boxGeometry args={[0.1, 0.045, 0.004]} /></mesh>
  <mesh position={[0, 0.185, 0.052]} material={toon('#c4222c')}><boxGeometry args={[0.1, 0.045, 0.004]} /></mesh>
</group>);

// ---------- Liechtenstein flag: blue over red with a gold crown near the pole, waving ----------
let flagTex: THREE.Texture | null = null;
const flagArt = () => flagTex ?? (flagTex = canvasTex(500, 300, (g) => {
  g.fillStyle = '#1c3f9e'; g.fillRect(0, 0, 500, 150); g.fillStyle = '#d0202c'; g.fillRect(0, 150, 500, 150);
  g.fillStyle = '#f2c23c'; g.strokeStyle = '#241a06'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(52, 122); g.lineTo(42, 56); g.lineTo(72, 82); g.lineTo(100, 36); g.lineTo(128, 82); g.lineTo(158, 56); g.lineTo(148, 122); g.closePath(); g.fill(); g.stroke();
  for (const [x, y] of [[42, 50], [100, 30], [158, 50]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.stroke(); }
}));
export const Flag: React.FC<{p: V3; h: number; w: number; fh: number; f: number}> = ({p, h, w, fh, f}) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(w, fh, 20, 8), [w, fh]);
  const a = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) { const u = a.getX(i) / w + 0.5; a.setZ(i, u * 0.09 * Math.sin(u * 8 - f / 4)); }
  a.needsUpdate = true; geo.computeVertexNormals();
  return (<group position={p}>
    <mesh position={[0, 0.06, 0]} material={toon('#6a6660')} castShadow><cylinderGeometry args={[0.2, 0.24, 0.12, 16]} /></mesh>
    <mesh position={[0, h / 2, 0]} material={toon('#d8d4cc')} castShadow><cylinderGeometry args={[0.035, 0.045, h, 10]} /></mesh>
    <mesh position={[0, h + 0.04, 0]} material={toon('#e2bd4a')}><sphereGeometry args={[0.065, 12, 10]} /></mesh>
    <mesh geometry={geo} position={[w / 2 + 0.04, h - fh / 2 - 0.04, 0]}><meshStandardMaterial map={flagArt()} side={THREE.DoubleSide} roughness={0.6} emissive="#ffffff" emissiveMap={flagArt()} emissiveIntensity={0.22} /></mesh>
  </group>);
};

// ---------- s04: the soggy map on a plank board leaning on the stump, facing +x (the lieutenant) ----------
export const MapBoard: React.FC<{p: V3; w?: number; h?: number; truth?: boolean}> = ({p, w = 0.5, h = 0.38, truth}) => (<group position={p} rotation={[0, Math.PI / 2, 0]}>
  <group rotation={[-0.72, 0, 0]}>
    <mesh position={[0, 0, -0.075]} material={woodPlank({colors: {base: '#5a3a24'}, tile: 0.4, anchor: 'object'})} castShadow><boxGeometry args={[w + 0.07, h + 0.06, 0.025]} /></mesh>
    <LimpMap p={[-w / 2, h * 0.4, 0]} w={w} h={h} flat truth={truth} />
  </group>
</group>);

// ---------- s09: the border nobody could see, drawn for the viewer only (cyan dashes sweeping across the road) ----------
let lineM: THREE.Material | null = null;
export const BorderLine: React.FC<{x: number; z0: number; z1: number; u: number}> = ({x, z0, z1, u}) => {
  const mat = lineM ?? (lineM = new THREE.MeshBasicMaterial({color: '#38bdf8', toneMapped: false}));
  return (<group>{Array.from({length: 11}, (_, i) => i / 11 < u && <mesh key={i} position={[x, 0.016, z0 + (z1 - z0) * (i + 0.5) / 11]} material={mat} layers={NOINK}><boxGeometry args={[0.07, 0.008, (z1 - z0) / 18]} /></mesh>)}</group>);
};

// ---------- s12: the empty guard post: plank floor, three walls, closed pitched roof, a cobweb and a flower pot where a guard should be ----------
export const SentryBox: React.FC<{p: V3; w: number; d: number; h: number; ry?: number}> = ({p, w, d, h, ry = 0}) => {
  const wood = woodPlank({turn: true, colors: {base: '#8a5a34'}, tile: 0.5});
  const web = useMemo(() => new THREE.BufferGeometry().setFromPoints([[0, 0, 0.3, 0], [0, 0, 0.22, -0.2], [0, 0, 0.02, -0.3], [0.1, 0, 0.073, -0.067], [0.073, -0.067, 0.007, -0.1], [0.2, 0, 0.147, -0.133], [0.147, -0.133, 0.013, -0.2]]
    .flatMap(([a, b, c, e]) => [new THREE.Vector3(a, b, 0), new THREE.Vector3(c, e, 0)])), []);
  return (<group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.04, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[w + 0.08, 0.08, d + 0.08]} /></mesh>
    <mesh position={[0, h / 2, -d / 2 + 0.03]} material={toon('#3a2c30')} receiveShadow><boxGeometry args={[w, h, 0.06]} /></mesh>
    {[-1, 1].map((s) => <group key={s}>
      <mesh position={[s * (w / 2 - 0.03), h / 2, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[0.06, h, d]} /></mesh>
      {[0.45, 1.0].map((y) => <mesh key={y} position={[s * (w / 2 - 0.05), y, d / 2 + 0.006]} material={toon(y > 0.7 ? '#1c3f9e' : '#d0202c')}><boxGeometry args={[0.1, 0.55, 0.012]} /></mesh>)}
      <mesh position={[s * w * 0.27, h + 0.16, 0]} rotation={[0, 0, -s * 0.55]} material={toon('#a8452c')} castShadow><boxGeometry args={[w * 0.68, 0.07, d + 0.2]} /></mesh>
    </group>)}
    <mesh position={[0, h + 0.03, 0]} material={wood}><boxGeometry args={[w + 0.04, 0.08, d + 0.04]} /></mesh>
    <lineSegments geometry={web} position={[-w / 2 + 0.07, h - 0.02, d / 2 - 0.08]} layers={NOINK}><lineBasicMaterial color="#e8eef8" /></lineSegments>
    <mesh position={[0.05, 0.2, 0.05]} material={toon('#c4603a')} castShadow><cylinderGeometry args={[0.14, 0.1, 0.24, 16]} /></mesh>
    {[[-0.09, 0.52, '#f2c23c'], [0.03, 0.62, '#ff6a8a'], [0.15, 0.48, '#f6f0dc']].map(([x, y, c], i) => <group key={i}>
      <mesh position={[x as number, ((y as number) + 0.3) / 2, 0.05]} material={toon('#3f8a4a')}><cylinderGeometry args={[0.012, 0.012, (y as number) - 0.3, 6]} /></mesh>
      <mesh position={[x as number, y as number, 0.06]} material={toon(c as string)} castShadow><sphereGeometry args={[0.06, 12, 10]} /></mesh>
    </group>)}
  </group>);
};

// ---------- s15-s17: the 1868 army's deck chair (sitter faces -x): wooden A-frame, striped canvas sling, four feet on the ground ----------
const Rail: React.FC<{a: [number, number]; b: [number, number]; z: number; t?: number; m: THREE.Material}> = ({a, b, z, t = 0.035, m}) => (
  <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]} rotation={[0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]} material={m} castShadow><boxGeometry args={[Math.hypot(b[0] - a[0], b[1] - a[1]), t, t]} /></mesh>);
export const DeckChair: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => {
  const wood = woodPlank({colors: {base: '#9a6a3a'}, tile: 0.4, mapping: 'box'});
  const sling = (a: [number, number], b: [number, number]) => Array.from({length: 5}, (_, i) => (
    <mesh key={i} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.14 + i * 0.07]} rotation={[0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]} material={toon(i % 2 ? '#f4efe2' : '#d0342c')} castShadow>
      <boxGeometry args={[Math.hypot(b[0] - a[0], b[1] - a[1]), 0.022, 0.07]} /></mesh>));
  return (<group position={p} rotation={[0, ry, 0]}>
    {sling([-0.1, 0.19], [0.15, 0.17])}{sling([0.15, 0.17], [0.42, 0.72])}
    {[-0.2, 0.2].map((z) => <group key={z}>
      <Rail a={[-0.11, 0]} b={[-0.1, 0.2]} z={z} m={wood} />
      <Rail a={[-0.12, 0.19]} b={[0.17, 0.17]} z={z} m={wood} />
      <Rail a={[0.12, 0.13]} b={[0.45, 0.76]} z={z} m={wood} />
      <Rail a={[0.44, 0]} b={[0.22, 0.34]} z={z} m={wood} />
    </group>)}
  </group>);
};
/** crate stencilled 1868 (the year the army retired) with a glass of lemonade on it */
let yearTex: THREE.Texture | null = null;
const yearArt = () => yearTex ?? (yearTex = canvasTex(256, 256, (g) => {
  g.fillStyle = '#c89a5c'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#6a4420'; g.lineWidth = 16; g.strokeRect(8, 8, 240, 240);
  g.fillStyle = '#23160a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 104px Impact, "Arial Black", sans-serif'; g.fillText('1868', 128, 104, 222); g.font = '900 46px Impact, "Arial Black", sans-serif'; g.fillText('ARMY', 128, 190, 220);
}));
export const YearCrate: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (<group position={p} rotation={[0, ry, 0]}>
  <mesh position={[0, 0.17, 0]} material={woodPlank({colors: {base: '#a87c48'}, tile: 0.4})} castShadow receiveShadow><boxGeometry args={[0.36, 0.34, 0.3]} /></mesh>
  <mesh position={[0, 0.17, 0.152]}><planeGeometry args={[0.34, 0.32]} /><meshStandardMaterial map={yearArt()} roughness={0.7} emissive="#ffffff" emissiveMap={yearArt()} emissiveIntensity={0.12} /></mesh>
  <mesh position={[0, 0.41, 0]}><cylinderGeometry args={[0.05, 0.04, 0.14, 16]} /><meshStandardMaterial color="#ffd23c" roughness={0.15} transparent opacity={0.85} emissive="#c89a10" emissiveIntensity={0.3} /></mesh>
  <mesh position={[0.02, 0.5, 0]} rotation={[0, 0, -0.3]} material={toon('#d0342c')}><cylinderGeometry args={[0.007, 0.007, 0.14, 6]} /></mesh>
</group>);