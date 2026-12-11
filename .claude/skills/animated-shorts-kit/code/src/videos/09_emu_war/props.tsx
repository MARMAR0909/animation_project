// Short #9 story props (1932 Emu War): procedural Giant Emu, Lewis gun, "10,000 ROUNDS" crate, shredded wheat stalk, wheat clumps, hidden dark blue cat.
// Pure functions of props / `f` (no clocks, no Math.random). Every prop sits on y = 0 in its own group. Materials come from lookToon (cached per colour).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {woodPlank} from '../../engine/look/ProceduralMaterials';
type V3 = [number, number, number];

const MC = new Map<string, THREE.Material>();
/** cached toon material */
export const toon = (color: string, extra: THREE.MeshToonMaterialParameters = {}): THREE.Material => {
  const k = color + JSON.stringify(extra); let m = MC.get(k);
  if (!m) { m = lookToon({color, ...extra}); MC.set(k, m); }
  return m;
};
const unlit = (color: string) => { const k = 'u' + color; let m = MC.get(k); if (!m) { m = new THREE.MeshBasicMaterial({color: new THREE.Color(color), toneMapped: false, fog: false}); MC.set(k, m); } return m; };
const FONT = '"Archivo Black", Impact, sans-serif';
/** small canvas texture (labels). Only runs at render time, never at import. */
const useLabel = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => useMemo(() => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
const Y_AXIS = new THREE.Vector3(0, 1, 0);
/** capsule between two points (noodle legs, neck) */
const Seg: React.FC<{a: V3; b: V3; r: number; m: THREE.Material}> = ({a, b, r, m}) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  if (len < 1e-4) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, d.clone().normalize());
  return <mesh position={A.clone().add(B).multiplyScalar(0.5).toArray() as V3} quaternion={q} material={m} castShadow><capsuleGeometry args={[r, Math.max(0.01, len - 2 * r), 4, 8]} /></mesh>;
};
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ============================================================ GIANT EMU
export type EmuMode = 'idle' | 'chomp' | 'smug' | 'sprint' | 'shock' | 'faceoff' | 'jog';
const EMU = {body: '#4a3430', dark: '#2a1d1b', tuft: '#382725', neck: '#4a6068', beak: '#1c1212', brow: '#2b2018', white: '#ffffff'};
/** 2-bone IK in the local x-y plane: hip -> knee -> foot, knee bends toward +x (forward). */
const ik = (H: V3, F: V3, a: number, b: number): V3 => {
  const dx = F[0] - H[0], dy = F[1] - H[1]; const d = Math.min(a + b - 0.015, Math.max(0.05, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx), A = Math.acos(Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))));
  const k1: V3 = [H[0] + a * Math.cos(base + A), H[1] + a * Math.sin(base + A), H[2]], k2: V3 = [H[0] + a * Math.cos(base - A), H[1] + a * Math.sin(base - A), H[2]];
  return k1[0] > k2[0] ? k1 : k2;
};
const Eye: React.FC<{side: 1 | -1; lid: number; wide: number; look: [number, number]; brow: number}> = ({side, lid, wide, look, brow}) => {
  const R = 0.062 * (1 + wide * 0.35);
  return (<group position={[0.07, 0.05, side * 0.092]}>
    <mesh material={toon(EMU.white)}><sphereGeometry args={[R, 14, 10]} /></mesh>
    <mesh position={[0.04 + look[0] * 0.02, look[1] * 0.02, side * (R * 0.55)]} material={unlit('#111111')}><sphereGeometry args={[R * 0.58, 10, 8]} /></mesh>
    <mesh position={[0.05 + look[0] * 0.02, 0.014 + look[1] * 0.02, side * (R * 0.92)]} material={unlit('#ffffff')}><sphereGeometry args={[R * 0.17, 6, 5]} /></mesh>
    {lid > 0.03 && <mesh position={[0, R * 1.22 * (1 - 2 * lid), 0]} material={toon(EMU.neck)}><sphereGeometry args={[R * 1.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>}
    <mesh position={[0.01, R * 1.32 + 0.012 + (brow > 0 ? 0.012 : 0), side * 0.012]} rotation={[0, 0, brow]} material={unlit('#1a120c')}><boxGeometry args={[0.095, 0.022, 0.03]} /></mesh>
  </group>);
};
/**
 * Giant emu. Local frame: +x = forward (beak), y up, z lateral. `ry` yaws it in the world (ry = PI faces -x). `s` = scale. `f` = frame; `phase` desyncs a herd.
 * Moods: idle (head up, blinks), smug (half-lidded, chin up, one brow cocked), faceoff (neck lunged forward at eye height, smug), chomp (head down, beak chewing),
 * sprint (bouncy noodle legs, lean), shock (wide eyes, beak open).
 */
export const Emu: React.FC<{p: V3; ry?: number; s?: number; f: number; phase?: number; mode?: EmuMode; look?: [number, number]; lid?: number; blank?: boolean; stalk?: boolean}> = ({p, ry = 0, s = 1, f, phase = 0, mode = 'idle', look = [0, 0], lid: lidO, blank = false, stalk = false}) => {
  const t = f + phase * 9;
  const spr = mode === 'sprint' || mode === 'jog', W = mode === 'jog' ? 0.4 : spr ? 0.5 : 0;
  const bob = spr ? Math.abs(Math.sin(t * W)) * (mode === 'jog' ? 0.07 : 0.13) : mode === 'chomp' ? Math.sin(t * 0.14) * 0.012 : Math.sin(t * 0.05) * 0.012;
  const lean = spr ? -0.14 : mode === 'chomp' ? -0.18 : 0;
  // head target (local) + head pitch + expression
  let up: V3 = [0.7 + Math.sin(t * 0.05) * 0.03, 1.96 + Math.sin(t * 0.07) * 0.03, 0], bend = 0, pitch = 0, lid = 0.08, brows: [number, number] = [0.08, 0.08], wide = 0, open = 0;
  const blink = (Math.floor(t / 70) * 70 + 61 < t && t < Math.floor(t / 70) * 70 + 66);
  if (mode === 'smug') { up = [0.8 + Math.sin(t * 0.04) * 0.03, 1.9 + Math.sin(t * 0.06) * 0.025, 0]; pitch = 0.22; lid = 0.52; brows = [-0.14, 0.26]; }
  if (mode === 'faceoff') { up = [1.55 + Math.sin(t * 0.09) * 0.04, 1.36 + Math.sin(t * 0.12) * 0.03, 0]; pitch = -0.04; lid = 0.5; brows = [-0.14, 0.24]; open = 0.34 * Math.pow(Math.max(0, Math.sin(t * 0.11)), 6); }
  if (mode === 'chomp') { bend = 0.86 + 0.14 * Math.sin(t * 0.13); pitch = -1.05 + 0.22 * Math.sin(t * 0.13); lid = 0.42; brows = [0.2, 0.2]; open = 0.3 * Math.abs(Math.sin(t * 0.7)); }
  if (spr) { up = [1.0, 1.72, 0]; pitch = -0.1; lid = 0.12; brows = [-0.28, -0.28]; }
  if (mode === 'jog') { up = [0.9, 1.88, 0]; pitch = 0.2; lid = 0.52; brows = [-0.14, 0.26]; }   // casual smug jog: sprint legs, smug face
  if (mode === 'shock') { up = [0.64, 2.16, 0]; pitch = 0.25; lid = 0; wide = 1; brows = [0.5, 0.5]; open = 0.45; }
  if (blank) { lid = 0.34; brows = [0.03, 0.03]; open = 0.1 + 0.08 * Math.sin(t * 0.3); }   // s13-s14: the blank, half-lidded stare (slow double-blink below), chewing the stalk
  const slowBlink = blank && (t % 52) >= 40 && (t % 52) < 47;
  if (lidO !== undefined) { lid = lidO; brows = [-0.1 - lidO * 0.4, -0.1 - lidO * 0.4]; }   // eyes narrowing (s06)
  const down: V3 = [1.02, 0.3 + 0.07 * Math.abs(Math.sin(t * 0.42)), 0];
  const N0: V3 = [0.42, 1.2 + bob, 0];
  const H: V3 = [lerp(up[0], down[0], bend), lerp(up[1], down[1], bend) + (bend > 0 ? 0 : bob), 0];
  const arc = mode === 'faceoff' ? 0.3 : 0, hs = mode === 'faceoff' ? 1.5 : mode === 'chomp' ? 1.3 : 1;
  const M: V3 = [lerp(N0[0], H[0], 0.5) + lerp(-0.1, 0.1, bend) - arc * 0.15, lerp(N0[1], H[1], 0.5) + lerp(0.07, 0.06, bend) + arc, 0];
  const lidE = blink || slowBlink ? 1 : lid, nm = toon(EMU.neck), bm = toon(EMU.body);
  // legs: noodle IK, foot cycle in sprint
  const legs = [1, -1].map((side) => {
    const hip: V3 = [-0.05, 0.9 + bob, side * 0.2];
    const ph = t * W * 2 + (side > 0 ? 0 : Math.PI);
    const foot: V3 = spr ? [0.05 + 0.5 * Math.sin(ph), 0.03 + Math.max(0, Math.cos(ph)) * 0.34, side * 0.2] : [0.06, 0.03, side * 0.2];
    return {hip, knee: ik(hip, foot, 0.5, 0.52), foot};
  });
  const tufts = [[-0.38, 1.12, 0.18, 0.5], [-0.42, 1.0, -0.2, 0.7], [-0.1, 1.34, 0.22, 0.2], [0.05, 1.36, -0.2, 0.3], [-0.5, 1.22, 0.0, 0.9], [-0.28, 0.78, 0.24, 1.8], [-0.3, 0.76, -0.25, 1.9], [0.2, 0.82, 0.26, 1.6], [0.25, 0.8, -0.26, 1.7]];
  return (<group position={p} rotation={[0, ry, 0]} scale={s}>
    <group rotation={[0, 0, lean]} position={[0, 0, 0]}>
      <mesh position={[0, 1.04 + bob, 0]} scale={[0.66, 0.47, 0.44]} material={bm} castShadow receiveShadow><sphereGeometry args={[1, 18, 14]} /></mesh>
      <mesh position={[-0.55, 1.1 + bob, 0]} scale={[0.4, 0.34, 0.36]} material={toon(EMU.dark)} castShadow><sphereGeometry args={[1, 12, 10]} /></mesh>{/* rump puff */}
      {tufts.map(([x, y, z, rot], i) => <mesh key={i} position={[x, y + bob, z]} rotation={[0, 0, Math.PI / 2 + rot]} material={toon(i % 2 ? EMU.tuft : EMU.dark)} castShadow><coneGeometry args={[0.07, 0.3, 6]} /></mesh>)}
    </group>
    {/* neck: 2 capsules + fluffy collar */}
    <mesh position={[N0[0] - 0.02, N0[1] - 0.02, 0]} scale={[1.1, 0.9, 0.9]} material={toon(EMU.tuft)} castShadow><sphereGeometry args={[0.16, 10, 8]} /></mesh>
    <Seg a={N0} b={M} r={0.062} m={nm} /><Seg a={M} b={H} r={0.05} m={nm} />
    {/* head */}
    <group position={H} rotation={[0, 0, pitch]} scale={hs}>
      <mesh scale={[1.25, 0.95, 0.95]} material={nm} castShadow><sphereGeometry args={[0.125, 14, 10]} /></mesh>
      <mesh position={[0.2, -0.012, 0]} material={toon(EMU.beak)} castShadow scale={[1, 1, 1]}><boxGeometry args={[0.22, 0.05, 0.075]} /></mesh>
      <mesh position={[0.31, -0.012, 0]} material={toon(EMU.beak)}><sphereGeometry args={[0.04, 8, 6]} /></mesh>
      {stalk && <group position={[0.3, -0.03, 0.01]} rotation={[0, 0, -1.2 + 0.1 * Math.sin(t * 0.09)]}>{/* golden wheat stalk dangling from the beak */}
        <mesh position={[0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={toon('#d9b24a')}><cylinderGeometry args={[0.005, 0.005, 0.6, 6]} /></mesh>
        <mesh position={[0.66, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={toon('#eeaa1c')}><capsuleGeometry args={[0.016, 0.1, 4, 8]} /></mesh>
      </group>}
      <group position={[0.1, -0.05, 0]} rotation={[0, 0, -open]}><mesh position={[0.1, 0, 0]} material={toon('#2a221a')}><boxGeometry args={[0.2, 0.034, 0.06]} /></mesh></group>
      {[0, 1, 2].map((i) => <mesh key={i} position={[-0.05 - i * 0.025, 0.1 + (i === 1 ? 0.02 : 0), (i - 1) * 0.03]} rotation={[0, 0, 0.4]} material={toon(EMU.dark)}><coneGeometry args={[0.022, 0.09, 4]} /></mesh>)}
      <Eye side={1} lid={lidE} wide={wide} look={look} brow={brows[0]} /><Eye side={-1} lid={lidE} wide={wide} look={look} brow={brows[1]} />
    </group>
    {/* noodle legs */}
    {legs.map((L, i) => (<group key={i}>
      <Seg a={L.hip} b={L.knee} r={0.07} m={toon(EMU.body)} /><Seg a={L.knee} b={L.foot} r={0.033} m={toon('#8b7a64')} />
      {[-0.4, 0, 0.4].map((a) => <mesh key={a} position={[L.foot[0] + 0.09, L.foot[1] + 0.012, L.foot[2] + a * 0.1]} rotation={[0, a, 0]} material={toon('#3b3128')} castShadow><boxGeometry args={[0.22, 0.03, 0.05]} /></mesh>)}
    </group>))}
  </group>);
};

// ============================================================ LEWIS GUN (muzzle toward +x)
export const LewisGun: React.FC<{p: V3; ry?: number; rz?: number; s?: number; flash?: number}> = ({p, ry = 0, rz = 0, s = 1, flash = 0}) => {
  const steel = toon('#323941'), dark = toon('#23282e'), wood = toon('#7a4a28'), brass = toon('#c8963c');
  return (<group position={p} rotation={[0, ry, rz]} scale={s}>
    <mesh position={[0, 0, 0]} material={dark} castShadow><boxGeometry args={[0.44, 0.115, 0.1]} /></mesh>
    <mesh position={[0.52, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={steel} castShadow><cylinderGeometry args={[0.052, 0.052, 0.62, 14]} /></mesh>{/* cooling jacket */}
    {[0.3, 0.45, 0.6, 0.75].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={toon('#545d68')}><cylinderGeometry args={[0.057, 0.057, 0.025, 14]} /></mesh>)}
    <mesh position={[0.98, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={dark}><cylinderGeometry args={[0.02, 0.02, 0.2, 8]} /></mesh>{/* muzzle */}
    {flash > 0 && <MuzzleFlash k={flash} />}
    <mesh position={[0.02, 0.105, 0]} material={steel} castShadow><cylinderGeometry args={[0.17, 0.17, 0.065, 22]} /></mesh>{/* pan magazine */}
    <mesh position={[0.02, 0.105, 0]} material={toon('#46505b')}><cylinderGeometry args={[0.18, 0.18, 0.02, 22]} /></mesh>
    <mesh position={[0.02, 0.146, 0]} material={brass}><cylinderGeometry args={[0.05, 0.05, 0.016, 12]} /></mesh>
    <mesh position={[-0.36, -0.035, 0]} material={wood} castShadow><boxGeometry args={[0.38, 0.09, 0.07]} /></mesh>{/* stock */}
    <mesh position={[-0.1, -0.12, 0]} rotation={[0, 0, 0.25]} material={wood} castShadow><boxGeometry args={[0.05, 0.14, 0.05]} /></mesh>{/* pistol grip */}
    <mesh position={[0.2, 0.075, 0.04]} material={dark}><boxGeometry args={[0.05, 0.045, 0.02]} /></mesh>{/* rear sight */}
    {[1, -1].map((z) => <mesh key={z} position={[0.66, -0.12, z * 0.045]} rotation={[0.18 * z, 0, 0.35]} material={dark}><cylinderGeometry args={[0.009, 0.009, 0.28, 6]} /></mesh>)}{/* bipod */}
  </group>);
};

// ============================================================ "10,000 ROUNDS" ammunition crate (base on y = 0)
export const AmmoCrate: React.FC<{p: V3; w?: number; h?: number; d?: number; ry?: number}> = ({p, w = 0.95, h = 0.56, d = 0.6, ry = 0}) => {
  const tex = useLabel('rounds', 512, 256, (g) => {
    g.fillStyle = '#d9b479'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#2b1d10'; g.lineWidth = 12; g.strokeRect(10, 10, 492, 236);
    g.fillStyle = '#a3261c'; g.fillRect(24, 24, 464, 20); g.fillRect(24, 212, 464, 20);
    g.fillStyle = '#2b1d10'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 104px ${FONT}`; g.fillText('10,000', 256, 108); g.font = `900 78px ${FONT}`; g.fillText('ROUNDS', 256, 184);
  });
  const post = toon('#6a4524'), wm = woodPlank({colors: {base: '#b98d52'}});
  return (<group position={[p[0], 0, p[2]]} rotation={[0, ry, 0]}>
    <mesh position={[0, h / 2, 0]} material={wm} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
    {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <mesh key={sx + '_' + sz} position={[sx * (w / 2 - 0.03), h / 2, sz * (d / 2 - 0.03)]} material={post} castShadow><boxGeometry args={[0.07, h + 0.02, 0.07]} /></mesh>))}
    <mesh position={[0, h + 0.012, 0]} material={toon('#8a5f34')} castShadow><boxGeometry args={[w + 0.04, 0.03, d + 0.04]} /></mesh>{/* lid */}
    {[1, -1].map((z) => <mesh key={z} position={[0, h * 0.52, z * (d / 2 + 0.008)]} rotation={[0, z > 0 ? 0 : Math.PI, 0]}><planeGeometry args={[w * 0.74, h * 0.7]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>)}
    {[1, -1].map((x) => <mesh key={x} position={[x * (w / 2 + 0.012), h * 0.62, 0]} rotation={[0, 0, 0]} material={toon('#d8c9a0')}><boxGeometry args={[0.03, 0.05, 0.2]} /></mesh>)}{/* rope handles */}
  </group>);
};

// ============================================================ shredded wheat stalk (origin = where the hands hold it)
export const WheatStalk: React.FC<{p: V3; s?: number; f?: number; tilt?: number}> = ({p, s = 1, f = 0, tilt = 0.07}) => {
  const gold = toon('#e0b23e'), pale = toon('#f0d27a'), stem = toon('#c9a548');
  return (<group position={p} rotation={[0, 0, tilt + Math.sin(f * 0.1) * 0.01]} scale={s}>
    <mesh position={[0, 0.05, 0]} material={stem} castShadow><cylinderGeometry args={[0.005, 0.007, 1.0, 6]} /></mesh>
    {[-0.5, -0.17, 0.2, 0.55, 0.9].map((a, i) => <mesh key={i} position={[Math.sin(a) * 0.1, 0.58 + Math.abs(a) * 0.04, (i % 2 ? 0.02 : -0.02)]} rotation={[0, 0, -a]} material={i % 2 ? gold : pale} castShadow><boxGeometry args={[0.008, 0.2, 0.005]} /></mesh>)}{/* thin leaf blades */}
    {[0, 1, 2, 3, 4].map((i) => <mesh key={"g" + i} position={[(i % 2 ? 0.014 : -0.014), 0.6 + i * 0.045, 0]} rotation={[0, 0, (i % 2 ? -0.35 : 0.35)]} material={i % 2 ? gold : pale} castShadow><capsuleGeometry args={[0.014, 0.05, 3, 6]} /></mesh>)}{/* small grain head */}
    {[0, 1, 2].map((i) => <mesh key={i} position={[0.05 + i * 0.03, 0.43 - i * 0.08, 0.01]} rotation={[0, 0, -0.7 - i * 0.3]} material={pale}><boxGeometry args={[0.006, 0.1, 0.004]} /></mesh>)}{/* chewed bits hanging */}
    {[-0.3, 0, 0.3].map((a, i) => <mesh key={i} position={[Math.sin(a) * 0.05, -0.43, 0]} rotation={[0, 0, a]} material={stem}><boxGeometry args={[0.006, 0.08, 0.004]} /></mesh>)}{/* frayed lower end */}
  </group>);
};

// ============================================================ wheat clumps (instanced)
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** two geometries (stalks, ears) for one clump of 8 bent stalks; crossed quads so it reads from any side. Deterministic. */
export const buildClump = (): {stalk: THREE.BufferGeometry; ear: THREE.BufferGeometry} => {
  const sp: number[] = [], ep: number[] = [];
  const strip = (out: number[], pts: V3[], widths: number[], yaw: number) => {
    for (const a of [0, Math.PI / 2]) {
      const cx = Math.cos(yaw + a), cz = Math.sin(yaw + a);
      for (let i = 0; i + 1 < pts.length; i++) {
        const [p0, p1] = [pts[i], pts[i + 1]], w0 = widths[i], w1 = widths[i + 1];
        const q = [[p0[0] - cx * w0, p0[1], p0[2] - cz * w0], [p0[0] + cx * w0, p0[1], p0[2] + cz * w0], [p1[0] + cx * w1, p1[1], p1[2] + cz * w1], [p1[0] - cx * w1, p1[1], p1[2] - cz * w1]];
        for (const k of [0, 1, 2, 0, 2, 3]) out.push(...q[k]);
      }
    }
  };
  for (let i = 0; i < 8; i++) {
    const ox = (hash(i * 3 + 1) - 0.5) * 0.3, oz = (hash(i * 3 + 2) - 0.5) * 0.3, h = 0.78 + hash(i * 3 + 3) * 0.26, ang = hash(i + 40) * 6.28, lean = 0.05 + hash(i + 50) * 0.12;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const P: V3[] = [[ox, 0, oz], [ox + dx * lean * 0.3, h * 0.5, oz + dz * lean * 0.3], [ox + dx * lean, h, oz + dz * lean]];
    strip(sp, P, [0.011, 0.008, 0.006], ang);
    const top = P[2], E: V3[] = [top, [top[0] + dx * 0.02, top[1] + 0.09, top[2] + dz * 0.02], [top[0] + dx * 0.055, top[1] + 0.15, top[2] + dz * 0.055]];
    strip(ep, E, [0.018, 0.026, 0.008], ang + 0.4);
  }
  const mk = (a: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
  return {stalk: mk(sp), ear: mk(ep)};
};
export type ClumpZone = {x0: number; x1: number; z0: number; z1: number; step: number};
export const clumpMatrices = (zones: ClumpZone[]): THREE.Matrix4[] => {
  const out: THREE.Matrix4[] = [], m = new THREE.Matrix4(); let n = 0;
  for (const z of zones) for (let x = z.x0; x <= z.x1; x += z.step) for (let zz = z.z0; zz <= z.z1; zz += z.step) {
    n++; const jx = (hash(n * 1.37) - 0.5) * z.step * 0.9, jz = (hash(n * 2.71) - 0.5) * z.step * 0.9, sc = 0.9 + hash(n * 0.77) * 0.25;
    out.push(m.clone().compose(new THREE.Vector3(x + jx, 0, zz + jz), new THREE.Quaternion().setFromAxisAngle(Y_AXIS, hash(n * 5.1) * 6.28), new THREE.Vector3(1, sc * 0.72, 1)));
  }
  return out;
};

// ============================================================ hidden dark-blue cat (#0A1128), rim-lit, sits facing the camera (+z)
export const BlueCat: React.FC<{p: V3; s?: number}> = ({p, s = 1.8}) => { const m = <meshStandardMaterial color="#0A1128" roughness={0.55} />;
  return (<group position={p} scale={s} rotation={[0, -Math.PI / 2, 0]}>
    <mesh position={[0, 0.17, 0]} scale={[1, 0.85, 0.9]}><sphereGeometry args={[0.2, 16, 12]} />{m}</mesh>
    <mesh position={[0.17, 0.36, 0]}><sphereGeometry args={[0.12, 14, 10]} />{m}</mesh>
    {[0.05, -0.05].map((z) => <mesh key={z} position={[0.17, 0.5, z * 1.6]}><coneGeometry args={[0.04, 0.09, 4]} />{m}</mesh>)}
    <mesh position={[-0.2, 0.12, 0]} rotation={[0, 0, 1.0]}><capsuleGeometry args={[0.03, 0.3, 4, 8]} />{m}</mesh>
    {[0.05, -0.05].map((z) => <mesh key={'e' + z} position={[0.28, 0.38, z]}><sphereGeometry args={[0.016, 8, 6]} /><meshBasicMaterial color="#9fe870" /></mesh>)}
    <pointLight position={[0.3, 0.7, 0.7]} color="#8fb4ff" intensity={0.9} distance={2.2} decay={1.5} />
  </group>); };

// ============================================================ MUZZLE FLASH (local to the gun group, tip at x = 1.1)
export const MuzzleFlash: React.FC<{k: number}> = ({k}) => (<group position={[1.12, 0, 0]} scale={k}>
  <mesh material={unlit('#fff6c8')}><sphereGeometry args={[0.11, 10, 8]} /></mesh>
  <mesh position={[0.12, 0, 0]} scale={[1.6, 1, 1]} material={unlit('#ffb62e')}><sphereGeometry args={[0.1, 10, 8]} /></mesh>
  {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[0.16 + Math.cos(i * 1.05) * 0.09, Math.sin(i * 1.05) * 0.2, 0]} rotation={[0, 0, i * 1.05 - Math.PI / 2]} material={unlit(i % 2 ? '#ff8a1c' : '#ffe27a')}><coneGeometry args={[0.055, 0.32, 5]} /></mesh>)}
  <mesh position={[0.34, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={unlit('#ffd25a')}><coneGeometry args={[0.07, 0.5, 6]} /></mesh>
</group>);

// ============================================================ DUST / SMOKE PUFFS (pure function of f: puff born at `born`, grows + fades over `life`)
export type PuffP = {p: V3; born: number; life: number; r: number; color: string; rise?: number; grow?: number};
const PM = new Map<string, THREE.Material>();
const puffMat = (color: string, op: number) => { const q = Math.round(op * 10) / 10, k = color + q; let m = PM.get(k); if (!m) { m = new THREE.MeshBasicMaterial({color, transparent: true, opacity: q, depthWrite: false, fog: false, toneMapped: false}); PM.set(k, m); } return m; };
export const Puffs: React.FC<{list: PuffP[]; f: number}> = ({list, f}) => (<group>
  {list.map((q, i) => { const u = (f - q.born) / q.life; if (u < 0 || u >= 1) return null; const r = q.r * (1 + (q.grow ?? 2.2) * u);
    return <mesh key={i} position={[q.p[0], q.p[1] + (q.rise ?? 0.25) * u + r * 0.5, q.p[2]]} scale={[1, 0.8, 1]} material={puffMat(q.color, 0.8 * (1 - u))} renderOrder={2}><sphereGeometry args={[r, 9, 7]} /></mesh>; })}
</group>);

// ============================================================ COMIC POP WORD ("JAMMED!") - springs in at `at`, stays
export const ComicPop: React.FC<{text: string; p: V3; at: number; f: number; w?: number; tilt?: number}> = ({text, p, at, f, w = 1.7, tilt = -0.13}) => {
  const tex = useLabel('pop' + text, 640, 300, (g) => {
    g.translate(320, 150); g.fillStyle = '#ffd23a'; g.strokeStyle = '#1a0d08'; g.lineWidth = 10; g.beginPath();
    for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = i % 2 ? 112 : 148, x = Math.cos(a) * r * 2.05, y = Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fill(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 112px ${FONT}`; g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#ffffff'; g.strokeText(text, 0, 6);
    g.lineWidth = 8; g.strokeStyle = '#1a0d08'; g.strokeText(text, 0, 6); g.fillStyle = '#e01616'; g.fillText(text, 0, 6);
  });
  const u = (f - at) / 14; if (u < 0) return null;
  const sc = u < 1 ? 1.28 * Math.sin(Math.min(1, u) * Math.PI / 2) : 1 + 0.28 * Math.exp(-(u - 1) * 3) * Math.cos((u - 1) * 9);
  return <mesh position={p} rotation={[0, 0, tilt]} scale={sc} renderOrder={20}><planeGeometry args={[w, w * 300 / 640]} /><meshBasicMaterial map={tex} transparent toneMapped={false} depthTest={false} fog={false} /></mesh>;
};

// ============================================================ 1932 MILITARY TRUCK (local +x = front, wheels grounded, clear windshield, open cab, Lewis gun in the bed)
const GLASS = new THREE.MeshStandardMaterial({color: '#bfe6ff', transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0, depthWrite: false});
export const Truck: React.FC<{p: V3; ry: number; bounce?: number; pitch?: number; spin?: number; gunFlash?: number}> = ({p, ry, bounce = 0, pitch = 0, spin = 0, gunFlash = 0}) => {
  const olive = toon('#6f7d46'), dk = toon('#3f4a2a'), steel = toon('#3a3f44'), tire = toon('#1e1b1a'), hub = toon('#b99a55'), wood = woodPlank({colors: {base: '#8a6a3e'}, tile: 0.8});
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material, k: string) =>
    <mesh key={k} position={[(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]} material={m} castShadow receiveShadow><boxGeometry args={[x1 - x0, y1 - y0, z1 - z0]} /></mesh>;
  const WR = 0.4;
  return (<group position={p} rotation={[0, ry, 0]}>
    {[[-1.05, 1], [-1.05, -1], [0.95, 1], [0.95, -1]].map(([x, sz], i) => (<group key={i} position={[x, WR, sz * 0.7]}>
      <group rotation={[0, 0, -spin]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={tire} castShadow><cylinderGeometry args={[WR, WR, 0.26, 18]} /></mesh>
        <mesh position={[0, 0, sz * 0.14]} rotation={[Math.PI / 2, 0, 0]} material={hub}><cylinderGeometry args={[0.2, 0.2, 0.03, 14]} /></mesh>
        <mesh position={[0.1, 0.1, sz * 0.16]} material={steel}><boxGeometry args={[0.1, 0.05, 0.03]} /></mesh>
      </group>
    </group>))}
    <group position={[0, bounce, 0]} rotation={[0, 0, pitch]}>
      {box(-1.75, 1.45, 0.38, 0.55, -0.52, 0.52, steel, 'chassis')}
      {box(0.55, 1.5, 0.55, 1.15, -0.5, 0.5, olive, 'hood')}
      {box(1.46, 1.52, 0.6, 1.1, -0.42, 0.42, dk, 'grille')}
      {box(1.5, 1.62, 0.42, 0.58, -0.62, 0.62, steel, 'bumper')}
      {[1, -1].map((s) => <mesh key={'hl' + s} position={[1.52, 0.9, s * 0.32]} material={unlit('#fff0a8')}><sphereGeometry args={[0.1, 10, 8]} /></mesh>)}
      {[1, -1].map((s) => box(0.45, 1.35, 0.9, 0.97, s * 0.5, s * 0.72, dk, 'fend' + s))}
      {box(-0.3, 0.6, 0.53, 0.58, -0.52, 0.52, wood, 'cabfloor')}
      {[0.6, -0.3].flatMap((x) => [1, -1].map((s) => box(x - 0.035, x + 0.035, 0.55, 1.95, s * 0.5 - 0.035, s * 0.5 + 0.035, olive, 'pil' + x + s)))}
      {box(-0.4, 0.78, 1.95, 2.02, -0.6, 0.6, olive, 'roof')}
      {[1, -1].map((s) => box(-0.28, 0.58, 0.55, 1.0, s * 0.5 - 0.03, s * 0.5 + 0.03, olive, 'door' + s))}
      {box(-0.34, -0.26, 0.55, 1.3, -0.5, 0.5, olive, 'cabback')}
      {box(0.58, 0.66, 1.1, 1.14, -0.5, 0.5, dk, 'wsbot')}{box(0.58, 0.66, 1.91, 1.96, -0.5, 0.5, dk, 'wstop')}
      <mesh position={[0.66, 1.53, 0]} rotation={[0, Math.PI / 2, 0]} material={GLASS} renderOrder={5}><planeGeometry args={[0.96, 0.8]} /></mesh>
      <mesh position={[0.44, 1.2, 0]} rotation={[0.9, 0, 0]} material={steel}><torusGeometry args={[0.17, 0.025, 8, 18]} /></mesh>{/* steering wheel */}
      {box(-1.75, -0.3, 0.52, 0.56, -0.62, 0.62, wood, 'bedfloor')}
      {[1, -1].map((s) => box(-1.75, -0.3, 0.55, 0.98, s * 0.6 - 0.025, s * 0.6 + 0.025, wood, 'bedside' + s))}
      {box(-1.78, -1.72, 0.55, 0.98, -0.62, 0.62, wood, 'tailgate')}
      <mesh position={[-1.35, 0.95, 0]} material={steel} castShadow><cylinderGeometry args={[0.05, 0.07, 0.8, 10]} /></mesh>{/* gun post */}
      <LewisGun p={[-1.3, 1.42, 0]} ry={0} rz={0.1} s={1.0} flash={gunFlash} />
    </group>
  </group>);
};

// ============================================================ Chunk 3 props: bowling ball + rope, mosquito, brass shell piles, white flag
/** s11: glossy black bowling ball (3 finger holes + cartoon shine facing the camera); squash = landing squash 0..1 */
export const BowlingBall: React.FC<{p: V3; r?: number; squash?: number}> = ({p, r = 0.45, squash = 0}) => (
  <group position={p} scale={[1 + 0.28 * squash, 1 - 0.34 * squash, 1 + 0.28 * squash]}>
    <mesh castShadow><sphereGeometry args={[r, 28, 20]} /><meshStandardMaterial color="#0b0b12" roughness={0.18} metalness={0.2} /></mesh>
    {[[0.1, 0.2], [-0.04, 0.12], [0.16, 0.09]].map(([x, y], i) => <mesh key={i} position={[x * r / 0.45, y * r / 0.45, r * 0.98 * Math.sqrt(Math.max(0.1, 1 - (x * x + y * y) / 0.2))]} scale={[1, 1, 0.3]} material={toon('#2b2b3a')}><sphereGeometry args={[0.042, 10, 8]} /></mesh>)}
    <mesh position={[-0.2, 0.2, r * 0.82]} scale={[1.4, 0.7, 0.2]} rotation={[0, 0, 0.6]}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85} toneMapped={false} /></mesh>
    <mesh position={[0, r * 0.98, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon('#8d96a3')}><torusGeometry args={[0.05, 0.014, 6, 12]} /></mesh>{/* rope eye */}
  </group>
);
export const Rope: React.FC<{a: V3; b: V3}> = ({a, b}) => <Seg a={a} b={b} r={0.022} m={toon('#a98657')} />;

/** s11: a tiny buzzing mosquito (dark body, proboscis, two flapping wings); dir = +1 faces +x */
export const Skeeter: React.FC<{p: V3; f: number; dir?: number; s?: number; ph?: number}> = ({p, f, dir = 1, s = 1, ph = 0}) => {
  const fl = Math.sin((f + ph) * 2.3) * 0.9;
  return (<group position={p} scale={[s * dir, s, s]}>
    <mesh scale={[0.13, 0.06, 0.06]} material={toon('#17141c')}><sphereGeometry args={[1, 10, 8]} /></mesh>
    <mesh position={[0.11, 0.01, 0]} scale={[0.045, 0.04, 0.04]} material={toon('#17141c')}><sphereGeometry args={[1, 8, 6]} /></mesh>
    <mesh position={[0.2, -0.015, 0]} rotation={[0, 0, -Math.PI / 2 - 0.3]} material={toon('#17141c')}><coneGeometry args={[0.007, 0.1, 5]} /></mesh>
    {[1, -1].map((z) => <mesh key={z} position={[-0.01, 0.045, z * 0.04]} rotation={[z * (0.5 + fl), 0, 0.2]} scale={[0.08, 0.01, 0.045]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#f4f8ff" transparent opacity={0.6} toneMapped={false} /></mesh>)}
    {[-0.04, 0, 0.04].map((x) => <mesh key={x} position={[x, -0.05, 0]} rotation={[0, 0, 0.3]} material={toon('#17141c')}><cylinderGeometry args={[0.004, 0.004, 0.09, 4]} /></mesh>)}
  </group>);
};

/** s12: a mound of giant brass shell casings (instanced cylinders, deterministic scatter) */
const hsh = (n: number) => { const q = Math.sin(n * 91.7 + 17.3) * 43758.5; return q - Math.floor(q); };
export const ShellPile: React.FC<{p: V3; r: number; h: number; n: number; seed: number}> = ({p, r, h, n, seed}) => {
  const mats = useMemo(() => Array.from({length: n}, (_, i) => {
    const a = hsh(i * 3 + seed * 977) * Math.PI * 2, rho = r * Math.sqrt(hsh(i * 3 + 1 + seed * 977)), k = hsh(i * 3 + 2 + seed * 977);
    const y = h * (1 - (rho / r) * (rho / r)) * (0.55 + 0.45 * k) + 0.03;
    return new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rho, y, Math.sin(a) * rho * 0.8), new THREE.Quaternion().setFromEuler(new THREE.Euler(k * 3.1, hsh(i + seed) * 6.28, hsh(i * 7 + seed) * 3.1)), new THREE.Vector3(1, 1, 1));
  }), [n, r, h, seed]);
  const ref = React.useCallback((im: THREE.InstancedMesh | null) => { if (im) { mats.forEach((q, i) => im.setMatrixAt(i, q)); im.instanceMatrix.needsUpdate = true; } }, [mats]);
  return (<group position={p}>
    <instancedMesh ref={ref} args={[undefined as any, undefined as any, n]} castShadow receiveShadow frustumCulled={false}><cylinderGeometry args={[0.04, 0.04, 0.22, 8]} /><meshStandardMaterial color="#f0b845" metalness={0.7} roughness={0.28} emissive="#5a3a08" emissiveIntensity={0.35} /></instancedMesh>
  </group>);
};

/** s14: a white surrender flag on a pole (cloth ripples as a pure function of f). Base at p; the pole leans by `tilt` (rad about z) */
export const WhiteFlag: React.FC<{p: V3; f: number; tilt?: number}> = ({p, f, tilt = -0.12}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.62, 0.4, 10, 4), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const u = (pos.getX(i) + 0.31) / 0.62; pos.setZ(i, Math.sin(u * 9 - f * 0.75) * 0.06 * (1 - u)); pos.setY(i, pos.getY(i) + Math.sin(u * 5 - f * 0.6) * 0.02 * (1 - u)); }
    g.computeVertexNormals(); return g;
  }, [f]);
  const sway = Math.sin(f * 0.32) * 0.16;
  return (<group position={p} rotation={[0, 0, tilt + sway]}>
    <mesh position={[0, 0.52, 0]} material={toon('#8a6a42')} castShadow><cylinderGeometry args={[0.02, 0.024, 1.04, 8]} /></mesh>
    <mesh position={[0, 1.06, 0]} material={toon('#d9b24a')}><sphereGeometry args={[0.04, 8, 6]} /></mesh>
    <mesh geometry={geo} position={[-0.33, 0.82, 0]} material={toon('#ffffff', {side: THREE.DoubleSide})} castShadow />
  </group>);
};



