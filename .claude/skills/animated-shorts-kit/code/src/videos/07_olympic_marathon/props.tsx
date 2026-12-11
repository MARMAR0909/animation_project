// Short #7 story props (1904 marathon). Pure functions of props / `f` (no clocks, no Math.random). Every prop sits on y = 0 in its own group.
// Materials come from lookToon (cached per colour) so the Full look shades them like the rest of the cast.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
type V3 = [number, number, number];

const MC = new Map<string, THREE.Material>();
/** cached toon material */
export const toon = (color: string, extra: THREE.MeshToonMaterialParameters = {}): THREE.Material => {
  const k = color + JSON.stringify(extra); let m = MC.get(k);
  if (!m) { m = lookToon({color, ...extra}); MC.set(k, m); }
  return m;
};
/** unlit, over-bright material (glow); toneMapped off so it stays saturated */
const glowMat = (r: number, g: number, b: number) => { const k = `glow${r}${g}${b}`; let m = MC.get(k); if (!m) { m = new THREE.MeshBasicMaterial({color: new THREE.Color(r, g, b), toneMapped: false, fog: false}); MC.set(k, m); } return m; };

/** small canvas texture (labels / banners). Only runs at render time, never at import. */
const useLabel = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => useMemo(() => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
const FONT = '"Archivo Black", Impact, sans-serif';

const Box: React.FC<{p: V3; s: V3; c: string; r?: V3; shadow?: boolean}> = ({p, s, c, r, shadow = true}) =>
  <mesh position={p} rotation={r} material={toon(c)} castShadow={shadow} receiveShadow><boxGeometry args={s} /></mesh>;
const Cyl: React.FC<{p: V3; r: number; h: number; c: string; rot?: V3; seg?: number}> = ({p, r, h, c, rot, seg = 14}) =>
  <mesh position={p} rotation={rot} material={toon(c)} castShadow receiveShadow><cylinderGeometry args={[r, r, h, seg]} /></mesh>;
const Ball: React.FC<{p: V3; r: number; c: string; sc?: V3}> = ({p, r, c, sc}) =>
  <mesh position={p} scale={sc} material={toon(c)} castShadow><sphereGeometry args={[r, 14, 10]} /></mesh>;

// ============================================================ RAT POISON bottle (glowing green, skull label)
/** `s` = overall scale (hero prop is drawn oversized on frame 0). Label faces +z. Height 0.42 * s, base on y = 0 of the group. */
export const PoisonBottle: React.FC<{p: V3; s?: number; ry?: number; f?: number}> = ({p, s = 1, ry = 0, f = 0}) => {
  const tex = useLabel('poison', 256, 320, (g) => {
    g.fillStyle = '#f2ead0'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#111'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 310);
    g.fillStyle = '#111'; g.beginPath(); g.arc(128, 100, 52, 0, 7); g.fill(); g.fillRect(100, 130, 56, 34);   // skull + jaw
    g.fillStyle = '#f2ead0'; for (const x of [108, 148]) { g.beginPath(); g.arc(x, 96, 14, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(128, 108); g.lineTo(120, 126); g.lineTo(136, 126); g.fill();
    for (let i = 0; i < 4; i++) g.fillRect(108 + i * 14, 146, 6, 18);
    g.strokeStyle = '#111'; g.lineWidth = 14; g.lineCap = 'round';   // crossbones
    g.beginPath(); g.moveTo(60, 168); g.lineTo(196, 214); g.moveTo(196, 168); g.lineTo(60, 214); g.stroke();
    g.fillStyle = '#111'; g.font = `900 46px ${FONT}`; g.textAlign = 'center'; g.fillText('RAT', 128, 262); g.fillText('POISON', 128, 305);
  });
  const pulse = 1 + 0.12 * Math.sin(f * 0.35);   // deterministic glow breathing
  return (<group position={p} rotation={[0, ry, 0]} scale={s}>
    <mesh position={[0, 0.17, 0]} material={glowMat(0.25, 1.9, 0.45)}><cylinderGeometry args={[0.105, 0.125, 0.34, 18]} /></mesh>
    <mesh position={[0, 0.375, 0]} material={glowMat(0.25, 1.9, 0.45)}><cylinderGeometry args={[0.04, 0.105, 0.1, 16]} /></mesh>
    <Cyl p={[0, 0.45, 0]} r={0.034} h={0.07} c="#3a2a1c" />
    <mesh position={[0, 0.17, 0.127]}><planeGeometry args={[0.2, 0.25]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    <pointLight position={[0, 0.25, 0.4]} color="#4dff7a" intensity={2.2 * pulse} distance={3} decay={1.6} />
  </group>);
};

// ============================================================ amber brandy flask
export const BrandyFlask: React.FC<{p: V3; s?: number; ry?: number}> = ({p, s = 1, ry = 0}) => (<group position={p} rotation={[0, ry, 0]} scale={s}>
  <mesh position={[0, 0.16, 0]} material={toon('#d9892b', {transparent: true, opacity: 0.92})} castShadow><boxGeometry args={[0.2, 0.32, 0.075]} /></mesh>
  <Box p={[0, 0.34, 0]} s={[0.07, 0.06, 0.05]} c="#b8bcc4" />
  <Cyl p={[0, 0.39, 0]} r={0.032} h={0.05} c="#7a6a58" />
  <mesh position={[0, 0.1, 0.039]} material={glowMat(1.5, 0.8, 0.2)}><boxGeometry args={[0.16, 0.14, 0.004]} /></mesh>
  <Box p={[0, 0.2, 0.041]} s={[0.15, 0.07, 0.004]} c="#f2e3c0" shadow={false} />
</group>);

// ============================================================ raw-egg bowl
export const EggBowl: React.FC<{p: V3}> = ({p}) => (<group position={p}>
  <mesh position={[0, 0.07, 0]} material={toon('#e9e2d2', {side: THREE.DoubleSide})} castShadow receiveShadow><cylinderGeometry args={[0.2, 0.12, 0.14, 18, 1, true]} /></mesh>
  <Cyl p={[0, 0.01, 0]} r={0.12} h={0.02} c="#e9e2d2" />
  <mesh position={[0, 0.115, 0]} material={toon('#fff4c8')}><cylinderGeometry args={[0.185, 0.185, 0.012, 18]} /></mesh>
  <Ball p={[0.03, 0.125, 0.02]} r={0.05} c="#ffb62a" sc={[1, 0.45, 1]} />
  {[[-0.07, 0.04, 0.25], [0.09, -0.04, -0.3], [0, 0.1, 0.1]].map((e, i) => <Ball key={i} p={[e[0], 0.13, e[1]]} r={0.05} c="#f4ead6" sc={[0.8, 1, 0.8]} />)}
</group>);

// ============================================================ rotten apples pile
export const RottenApples: React.FC<{p: V3}> = ({p}) => {
  const cols = ['#6a4a1c', '#7a6a24', '#5a3a1a', '#8a5a1e', '#4e5a1c'];
  const pts = useMemo(() => { const a: {x: number; y: number; z: number; r: number}[] = []; let k = 0;
    for (let ring = 0; ring < 3; ring++) { const n = [7, 4, 1][ring], R = [0.34, 0.17, 0][ring], y = [0.075, 0.2, 0.3][ring];
      for (let i = 0; i < n; i++, k++) { const t = (i / n) * Math.PI * 2 + ring * 0.6; a.push({x: Math.cos(t) * R, y, z: Math.sin(t) * R, r: 0.085 + (k % 3) * 0.008}); } }
    return a; }, []);
  return (<group position={p}>
    <Cyl p={[0, 0.01, 0]} r={0.45} h={0.02} c="#6a4a2a" seg={20} />
    {pts.map((a, i) => <Ball key={i} p={[a.x, a.y, a.z]} r={a.r} c={cols[i % cols.length]} sc={[1, 0.9, 1]} />)}
    {[[0.5, 0.2], [-0.52, -0.1], [0.3, -0.45]].map((a, i) => <Ball key={'g' + i} p={[a[0], 0.07, a[1]]} r={0.07} c={cols[(i + 2) % cols.length]} />)}
    <Ball p={[-0.06, 0.36, 0.04]} r={0.03} c="#e8d8a0" sc={[1, 0.4, 1]} />{/* a maggot-pale core showing on the top apple */}
  </group>);
};

// ============================================================ wild dog (silhouette model, runs toward -x unless ry flips it)
export const WildDog: React.FC<{p: V3; ry?: number; f: number; phase?: number; s?: number}> = ({p, ry = 0, f, phase = 0, s = 1}) => {
  const c = '#6b4526', t = f * 0.55 + phase, bob = Math.abs(Math.sin(t)) * 0.05;
  const leg = (x: number, z: number, ph: number) => { const a = Math.sin(t + ph) * 0.8;
    return (<group key={x + '_' + z} position={[x, 0.36, z]} rotation={[0, 0, a]}><Box p={[0, -0.17, 0]} s={[0.07, 0.36, 0.07]} c={c} /></group>); };
  return (<group position={[p[0], p[1] + bob, p[2]]} rotation={[0, ry, 0]} scale={s}>
    <Ball p={[0, 0.47, 0]} r={0.2} c={c} sc={[1.7, 0.85, 0.8]} />
    <Ball p={[0.38, 0.6, 0]} r={0.12} c={c} />
    <Box p={[0.5, 0.57, 0]} s={[0.17, 0.07, 0.09]} c={c} />
    {[0.04, -0.04].map((z, i) => <mesh key={i} position={[0.35, 0.74, z * 2.2]} rotation={[0, 0, -0.2]} material={toon(c)}><coneGeometry args={[0.04, 0.12, 6]} /></mesh>)}
    <Box p={[-0.42, 0.55, 0]} s={[0.3, 0.05, 0.05]} c={c} r={[0, 0, 0.5 + 0.2 * Math.sin(t * 2)]} />
    {leg(0.24, 0.08, 0)}{leg(0.24, -0.08, Math.PI)}{leg(-0.22, 0.08, Math.PI)}{leg(-0.22, -0.08, 0)}
    <mesh position={[0.46, 0.64, 0.05]} material={glowMat(1.4, 0.2, 0.1)}><sphereGeometry args={[0.014, 6, 6]} /></mesh>
    <mesh position={[0.46, 0.64, -0.05]} material={glowMat(1.4, 0.2, 0.1)}><sphereGeometry args={[0.014, 6, 6]} /></mesh>
  </group>);
};

// ============================================================ gold medal (disc + ribbon), lies / hangs at p
export const GoldMedal: React.FC<{p: V3; f?: number; s?: number}> = ({p, f = 0, s = 1}) => (<group position={p} scale={s} rotation={[0, Math.sin(f * 0.05) * 0.4, 0]}>
  <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon('#ffc93a', {emissive: new THREE.Color('#ff9a1f'), emissiveIntensity: 0.35})} castShadow><cylinderGeometry args={[0.16, 0.16, 0.03, 28]} /></mesh>
  <mesh position={[0, 0, 0.017]} rotation={[Math.PI / 2, 0, 0]} material={toon('#ffe27a')}><cylinderGeometry args={[0.115, 0.115, 0.006, 28]} /></mesh>
  <Box p={[0, 0.2, 0]} s={[0.07, 0.26, 0.012]} c="#c4281c" />
  <Box p={[0, 0.2, 0.007]} s={[0.025, 0.26, 0.004]} c="#f4ead6" shadow={false} />
</group>);

// ============================================================ vintage sputtering lawnmower labeled ATHLETE (push reel mower, bottom on y = 0)
/** starter cord: from the engine cap (local [-0.12, 0.9, 0]) to a red T-handle that is yanked back along -x / up by u (0..1) */
export const cordEnd = (u: number): V3 => [-0.34 - 0.5 * u, 0.9 + 0.1 * u, 0];
const MowerCord: React.FC<{u: number}> = ({u}) => {
  const a: V3 = [-0.12, 0.9, 0], e = cordEnd(u), dx = e[0] - a[0], dy = e[1] - a[1], L = Math.hypot(dx, dy);
  return (<group>
    <mesh position={[(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, 0]} rotation={[0, 0, Math.atan2(-dx, dy)]} material={toon('#e8dcc0')}><cylinderGeometry args={[0.012, 0.012, L, 6]} /></mesh>
    <Box p={e} s={[0.07, 0.035, 0.05]} c="#b3262e" shadow={false} />
  </group>);
};
/** a pour stream from `a` down to `b` (world / parent space): a glowing or milky column that wobbles deterministically */
export const Stream: React.FC<{a: V3; b: V3; f: number; kind: 'poison' | 'egg'}> = ({a, b, f, kind}) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = 0.03 + 0.006 * Math.sin(f * 0.9);
  return (<group>
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]]} rotation={[0, 0, Math.atan2(-(b[0] - a[0]), b[1] - a[1])]} material={kind === 'poison' ? glowMat(0.25, 1.9, 0.45) : toon('#fff0b8', {transparent: true, opacity: 0.9})}><cylinderGeometry args={[w, w * 0.8, L, 8]} /></mesh>
    {[0, 1, 2].map((i) => { const u = ((f * 0.6 + i * 3) % 9) / 9; return <mesh key={i} position={[b[0] + (i - 1) * 0.05, b[1] + 0.03 + u * 0.1, b[2] + (i % 2) * 0.03]} scale={1 - u * 0.5} material={kind === 'poison' ? glowMat(0.25, 1.9, 0.45) : toon('#fff0b8')}><sphereGeometry args={[0.03, 6, 5]} /></mesh>; })}
  </group>);
};
export const Lawnmower: React.FC<{p: V3; f: number; ry?: number; s?: number; cord?: number}> = ({p, f, ry = 0, s = 1, cord}) => {
  const tex = useLabel('athlete', 512, 160, (g) => {
    g.fillStyle = '#f4e8c8'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#7a2f1c'; g.lineWidth = 12; g.strokeRect(6, 6, 500, 148);
    g.fillStyle = '#7a2f1c'; g.font = `900 100px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ATHLETE', 256, 86);
  });
  const shake = Math.sin(f * 2.3) * 0.006 * s, kick = (f % 7 < 2) ? 0.015 * s : 0;   // sputter = fast tremble + a kick every 7 frames
  return (<group position={[p[0], p[1] + kick, p[2]]} rotation={[0, ry, 0]} scale={s}>
    <group position={[shake, 0, 0]}>
      <Box p={[0, 0.3, 0]} s={[0.9, 0.12, 0.5]} c="#b8352a" />
      <Cyl p={[0.38, 0.22, 0]} r={0.14} h={0.54} c="#6a6e76" rot={[Math.PI / 2, 0, 0]} />
      {[0, 1, 2, 3].map((i) => <Box key={i} p={[0.38, 0.22, 0]} s={[0.04, 0.34, 0.52]} c="#9aa0aa" r={[0, 0, (i * Math.PI) / 4 + f * 0.5]} shadow={false} />)}
      <Box p={[-0.12, 0.56, 0]} s={[0.56, 0.4, 0.34]} c="#2f5a3a" />{/* tank: label sits fully on its +z face (the deck below is NOT in front of it) */}
      <Cyl p={[-0.12, 0.83, 0]} r={0.05} h={0.14} c="#3a3a40" />
      <mesh position={[-0.12, 0.56, 0.1745]}><planeGeometry args={[0.5, 0.156]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      {cord !== undefined && <MowerCord u={cord} />}
      {[0.3, -0.3].map((z) => <Cyl key={z} p={[-0.42, 0.25, z]} r={0.25} h={0.06} c="#2a2a30" rot={[Math.PI / 2, 0, 0]} seg={20} />)}
      {[0.3, -0.3].map((z) => <Box key={'h' + z} p={[-0.7, 0.72, z * 0.55]} s={[0.04, 0.85, 0.04]} c="#7a5a38" r={[0, 0, -0.9]} />)}
      <Box p={[-0.92, 0.98, 0]} s={[0.05, 0.05, 0.4]} c="#7a5a38" />
    </group>
    {[0, 1, 2, 3].map((i) => { const u = ((f + i * 6) % 24) / 24;   // exhaust puffs rise and fade (looping, deterministic)
      return <mesh key={i} position={[-0.12 - u * 0.25, 0.8 + u * 0.8, (i % 2 ? 1 : -1) * u * 0.1]} scale={0.7 + u * 1.6} material={toon('#ddd8d0', {transparent: true, opacity: 0.6 * (1 - u)})}><sphereGeometry args={[0.07, 8, 6]} /></mesh>; })}
  </group>);
};

// ============================================================ vintage open-top pace car (faces +x; bottom of the wheels on y = 0)
/** Open cabin on purpose: the bench seat + footwell stay visible so seated legs read (rig `sit`, hip ~0.5 m, seat top at y ~0.45). */
export const PaceCar: React.FC<{p: V3; ry?: number; f?: number}> = ({p, ry = 0, f = 0}) => {
  const body = '#1f3f6e', trim = '#d8c9a0', wood = '#8a5a32';
  const wheel = (x: number, z: number) => (<group key={x + '_' + z} position={[x, 0.36, z]}>
    <Cyl p={[0, 0, 0]} r={0.36} h={0.1} c="#1c1a1c" rot={[Math.PI / 2, 0, 0]} seg={22} />
    <Cyl p={[0, 0, z > 0 ? 0.052 : -0.052]} r={0.25} h={0.02} c="#d9c28a" rot={[Math.PI / 2, 0, 0]} seg={22} />
    {[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} p={[0, 0, z > 0 ? 0.066 : -0.066]} s={[0.5, 0.025, 0.012]} c={wood} r={[0, 0, (i * Math.PI) / 6 + f * 0.04]} shadow={false} />)}
  </group>);
  return (<group position={p} rotation={[0, ry, 0]}>
    <Box p={[0, 0.34, 0]} s={[3.1, 0.12, 1.2]} c="#14161c" />{/* chassis */}
    {[0.62, -0.62].map((z) => <Box key={z} p={[-0.1, 0.46, z]} s={[2.5, 0.12, 0.06]} c={body} />)}{/* low door / side panels (cabin stays open above) */}
    <Box p={[1.1, 0.7, 0]} s={[1.05, 0.5, 1.15]} c={body} />{/* hood */}
    <Box p={[1.62, 0.66, 0]} s={[0.1, 0.42, 0.7]} c="#c8b070" />{/* radiator */}
    <Box p={[-1.3, 0.62, 0]} s={[0.5, 0.52, 1.2]} c={body} />{/* rear deck */}
    {[0.42, -0.42].map((z) => <Box key={'f' + z} p={[0.2, 0.28, z * 1.7]} s={[2.9, 0.04, 0.24]} c="#14161c" shadow={false} />)}{/* running boards */}
    <Box p={[-0.8, 0.62, 0]} s={[0.2, 0.4, 0.96]} c="#4a2218" />{/* bench pedestal (1900s cars sat high) */}
    <Box p={[-0.62, 0.82, 0]} s={[0.46, 0.1, 1.0]} c="#6a2f22" />{/* bench seat cushion, top y 0.87 */}
    <Box p={[-0.9, 1.12, 0]} s={[0.1, 0.55, 1.0]} c="#6a2f22" />{/* seat back */}
    <Cyl p={[0.5, 1.2, 0]} r={0.2} h={0.03} c="#2a2a30" rot={[0.9, 0, 0]} />{/* steering wheel */}
    <Cyl p={[0.5, 1.0, 0]} r={0.02} h={0.38} c="#2a2a30" rot={[0, 0, 0.5]} />
    <Box p={[0.78, 1.17, 0]} s={[0.04, 0.4, 1.12]} c={trim} />{/* windshield frame, bottom rail (glass sits above) */}
    {[0.55, -0.55].map((z) => <Box key={'w' + z} p={[0.78, 1.4, z]} s={[0.04, 0.5, 0.04]} c={trim} />)}
    <Box p={[0.78, 1.65, 0]} s={[0.04, 0.04, 1.12]} c={trim} />
    <mesh name="windshield glass" position={[0.78, 1.41, 0]} material={new THREE.MeshBasicMaterial({color: '#cfe8f5', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide})}><boxGeometry args={[0.01, 0.46, 1.06]} /></mesh>
    {[0.5, -0.5].map((z) => <Ball key={'l' + z} p={[1.66, 0.84, z * 0.9]} r={0.1} c="#f4e7a8" />)}
    <Cyl p={[-1.58, 0.5, 0.3]} r={0.03} h={0.3} c="#5a5a62" rot={[0, 0, Math.PI / 2]} />{/* exhaust */}
    {wheel(1.05, 0.7)}{wheel(1.05, -0.7)}{wheel(-1.1, 0.7)}{wheel(-1.1, -0.7)}
    {[0, 1, 2].map((i) => { const u = ((f + i * 8) % 24) / 24;   // dust kicked up behind the car
      return <mesh key={i} position={[-1.9 - u * 1.4, 0.2 + u * 0.7, (i - 1) * 0.35]} scale={1 + u * 3} material={toon('#d9bf92', {transparent: true, opacity: 0.45 * (1 - u)})}><sphereGeometry args={[0.2, 8, 6]} /></mesh>; })}
  </group>);
};

// ============================================================ "MILE 9" marker post (flush on y = 0, sign faces +z)
export const MileSign: React.FC<{p: V3}> = ({p}) => {
  const tex = useLabel('mile9', 256, 192, (g) => {
    g.fillStyle = '#f4ecd2'; g.fillRect(0, 0, 256, 192); g.strokeStyle = '#1e3a8a'; g.lineWidth = 12; g.strokeRect(6, 6, 244, 180);
    g.fillStyle = '#1e3a8a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 64px ${FONT}`; g.fillText('MILE', 128, 62); g.fillStyle = '#b3262e'; g.font = `900 100px ${FONT}`; g.fillText('9', 128, 136);
  });
  return (<group position={p}>
    <Box p={[0, 0.75, 0]} s={[0.1, 1.5, 0.1]} c="#8a5a32" />
    <Box p={[0, 1.32, 0.09]} s={[0.78, 0.58, 0.05]} c="#6a4426" />
    <mesh position={[0, 1.32, 0.1185]}><planeGeometry args={[0.7, 0.52]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
  </group>);
};

// ============================================================ Lorz's "WINNER" claim board on an A-frame easel (legs flush on y = 0; REVOKED stamp lands on the +z face)
export const EASEL_FACE = {y: 1.45, w: 1.5, h: 1.0, zFront: 0.0575};   // board centre height; front face offset of the paper plane
export const EaselBoard: React.FC<{p: V3}> = ({p}) => {
  const tex = useLabel('claim', 512, 340, (g) => {
    g.fillStyle = '#f6efd6'; g.fillRect(0, 0, 512, 340); g.strokeStyle = '#1e3a8a'; g.lineWidth = 10; g.strokeRect(8, 8, 496, 324);
    g.fillStyle = '#1e3a8a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 48px ${FONT}`; g.fillText('1904 MARATHON', 256, 66);
    g.fillStyle = '#b8860b'; g.font = `900 100px ${FONT}`; g.fillText('WINNER', 256, 170); g.fillStyle = '#1e3a8a'; g.font = `900 52px ${FONT}`; g.fillText('F. LORZ', 256, 262);
  });
  const y = EASEL_FACE.y;
  return (<group position={p}>
    <Box p={[0, y, 0]} s={[EASEL_FACE.w + 0.1, EASEL_FACE.h + 0.1, 0.07]} c="#6a4426" />
    <mesh position={[0, y, 0.0375]}><planeGeometry args={[EASEL_FACE.w, EASEL_FACE.h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    {[-0.62, 0.62].map((x) => <Box key={x} p={[x, 0.77, -0.12]} s={[0.07, 1.55, 0.07]} c="#8a5a32" r={[0.14, 0, 0]} />)}{/* back legs, tilted, feet at y ~ 0 */}
    {[-0.62, 0.62].map((x) => <Box key={'b' + x} p={[x, 0.525, 0.0]} s={[0.07, 1.05, 0.11]} c="#8a5a32" />)}{/* front legs, flush on y = 0, thicker than the board so no coplanar faces */}
  </group>);
};

// ============================================================ finish line: chalk strip + two posts + ribbon that snaps at `cross` (frame), halves flutter away
export const FinishTape: React.FC<{x: number; z0: number; z1: number; cross: number; f: number}> = ({x, z0, z1, cross, f}) => {
  const zc = (z0 + z1) / 2, d = f - cross, broken = d >= 0, k = Math.min(1, Math.max(0, d) / 10), len = z1 - z0 - 0.7;
  return (<group>
    <mesh position={[x, 0.03, zc]} material={toon('#f6f2e4')}><boxGeometry args={[0.32, 0.02, z1 - z0 - 0.3]} /></mesh>
    {[z0 + 0.35, z1 - 0.35].map((z) => <Box key={z} p={[x, 0.6, z]} s={[0.08, 1.2, 0.08]} c="#f4ecd2" />)}
    {!broken && <mesh position={[x, 0.9, zc]} material={toon('#c4282e')}><boxGeometry args={[0.02, 0.05, len]} /></mesh>}
    {broken && [-1, 1].map((sd) => <mesh key={sd} position={[x, 0.9 - k * 0.8, zc + sd * (len / 2 - (len / 4) * (1 - 0.5 * k) )]} material={toon('#c4282e')}><boxGeometry args={[0.02, 0.05, len / 2 * (1 - 0.5 * k)]} /></mesh>)}
  </group>);
};

// ============================================================ medal draped on a ribbon around the neck (hangs from `p`, the medal centre; faces +z)
export const MedalDrape: React.FC<{p: V3; f?: number; s?: number}> = ({p, f = 0, s = 1}) => (<group position={p} scale={s}>
  <GoldMedal p={[0, 0, 0]} f={0} s={1} />
  {[-1, 1].map((sd) => <Box key={sd} p={[sd * 0.075, 0.14, -0.03]} s={[0.05, 0.27, 0.012]} c="#c4281c" r={[0, 0, sd * -0.3]} shadow={false} />)}
  <mesh position={[0, 0, 0.03 + 0.006 * Math.sin(f * 0.2)]} material={glowMat(1.4, 1.0, 0.3)}><torusGeometry args={[0.165, 0.008, 6, 28]} /></mesh>
</group>);

// ============================================================ stopwatch (organizer prop): gold case, white face, crown + hand
export const Stopwatch: React.FC<{p: V3; s?: number; f?: number}> = ({p, s = 1, f = 0}) => (<group position={p} scale={s} rotation={[0.2, -0.3, 0]}>
  <Cyl p={[0, 0, 0]} r={0.09} h={0.03} c="#d9b54a" rot={[Math.PI / 2, 0, 0]} seg={20} />
  <Cyl p={[0, 0, 0.017]} r={0.075} h={0.006} c="#f6f1de" rot={[Math.PI / 2, 0, 0]} seg={20} />
  <Cyl p={[0, 0.11, 0]} r={0.02} h={0.04} c="#d9b54a" />
  <Box p={[0, 0.03, 0.024]} s={[0.008, 0.06, 0.004]} c="#b3262e" r={[0, 0, -f * 0.3]} shadow={false} />
</group>);




