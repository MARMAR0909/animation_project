// Short #12 set: alpine forest + rain road -> tiny border stone -> warm Liechtenstein village with the blue / red flag; the neighbour's
// living room (analogy cutaway) stands apart. Enclosed roofs on every building, everything grounded on y = 0, pure functions of f.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {useMats, type Mats} from '../../engine/kits/grocery/store';
import {NoxbitPillHUD, makeThumbnail, SpeedLines, RadialStarburst, VolumetricSunbeam} from '../../engine/noxbit/NoxbitFX';
import {speedLinesSfx, whooshSfx, type SfxCue} from '../../engine/audio/sfxSync';
import {woodPlank, brickWall, cobblestone, carpetPattern, plasterWall} from '../../engine/look/ProceduralMaterials';
import {NoxbitCat} from '../../engine/props/NoxbitCat';
import {ContactAO} from '../../engine/environment/AmbientLife';
import {THUMBNAIL, ANALOGY, SHOT_START} from './timeline';
import {ROAD, SQUARE, SIGN, VILLAGE_SIGN, THUMB, F0_COMPASS, F0_MAP, F0_P, MARKER, STUMP_P, STUMP_H, CAT_TREE, BRANCH, CAT_P, HOUSES, ROOF_RISE, FLAG, ROOM, DOOR, SENTRY, MAP_P, CROWDS, CROWD_PALETTE, CROWD_HATS, VET_P, CHAIR, CRATE_P, STUMP2, MAP2, type House} from './layout';
import {StickCrowd} from '../../engine/environment/StickCrowd';
import {charPts} from '../../engine/camera/camera';
import {toon, h01, Compass, LimpMap, Drips, Rain, BorderSign, BorderMarker, Flag, Torch, MapBoard, SentryBox, BorderLine, DeckChair, YearCrate} from './props';
import {PUNCH} from './takes';
import type {Stage} from './stage';
type V3 = [number, number, number];
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '12_accidental_invasion/voice.wav', bed: '12_accidental_invasion/bed.wav'};
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export type Weather = 'bright' | 'night' | 'morning';

// ---------- sky dome (bright stormy blue for the thumbnail, deep night, bright morning) ----------
const SKY: Record<Weather, [string, string]> = {bright: ['#d9f2ff', '#3d86d8'], night: ['#1c2a52', '#04071a'], morning: ['#ffe2b8', '#4f9ce8']};
const Sky: React.FC<{w: Weather; cam: THREE.Vector3}> = ({w, cam}) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(200, 24, 14), pos = g.attributes.position, col: number[] = [], lo = new THREE.Color(SKY[w][0]), hi = new THREE.Color(SKY[w][1]), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { c.copy(lo).lerp(hi, Math.min(1, Math.max(0, pos.getY(i) / 90))); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  }, [w]);
  return <mesh geometry={geo} position={[cam.x, 0, cam.z]}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} toneMapped={false} /></mesh>;
};

// ---------- distant Alps with snow caps (unlit, so their colour follows the weather) ----------
const PEAK: Record<Weather, [string, string]> = {bright: ['#5f86b0', '#f4fbff'], night: ['#0f1838', '#34467a'], morning: ['#7f98c0', '#fff4e4']};
const Alps: React.FC<{w: Weather}> = ({w}) => {
  const [rock, snow] = useMemo(() => PEAK[w].map((c) => new THREE.MeshBasicMaterial({color: c, fog: false, toneMapped: false})), [w]);
  const peaks = useMemo(() => Array.from({length: 13}, (_, i) => ({x: -110 + i * 20 + (h01(i) - 0.5) * 9, z: -95 - h01(i + 3) * 30, r: 15 + h01(i + 5) * 9, h: 20 + h01(i + 8) * 18})), []);
  return (<group>{peaks.map((k, i) => <group key={i} position={[k.x, 0, k.z]}>
    <mesh position={[0, k.h / 2, 0]} material={rock}><coneGeometry args={[k.r, k.h, 7]} /></mesh>
    <mesh position={[0, k.h * 0.84, 0]} material={snow}><coneGeometry args={[k.r * 0.325, k.h * 0.322, 7]} /></mesh>
  </group>)}</group>);
};

// ---------- ground: meadow, wet gravel road, cobbled village square, puddles ----------
const GRAVEL = {base: '#6e6a62', alt: '#7e7a70', dark: '#55524c', accent: '#66625a', light: '#98938a'};
const Ground: React.FC<{wet: boolean}> = ({wet}) => (<group>
  <mesh position={[0, -0.012, -10]} rotation={[-Math.PI / 2, 0, 0]} material={plasterWall({colors: {base: '#3f6a44', alt: '#487650', dark: '#2f5236', accent: '#3a603c', light: '#5c8a5c'}, tile: 2.2, seed: 3})} receiveShadow><planeGeometry args={[220, 120]} /></mesh>
  <mesh position={[(ROAD.x0 + ROAD.x1) / 2, 0.004, ROAD.z]} rotation={[-Math.PI / 2, 0, 0]} material={plasterWall({colors: GRAVEL, tile: 1.4, seed: 9})} receiveShadow><planeGeometry args={[ROAD.x1 - ROAD.x0, ROAD.w]} /></mesh>
  <mesh position={[(SQUARE.x0 + SQUARE.x1) / 2, 0.006, (SQUARE.z0 + SQUARE.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={cobblestone({seed: 5})} receiveShadow><planeGeometry args={[SQUARE.x1 - SQUARE.x0, SQUARE.z1 - SQUARE.z0]} /></mesh>
  {wet && [[-5.2, 2.1, 0.5], [-1.9, 0.5, 0.34], [2.3, 2.4, 0.42], [5.4, 0.9, 0.3], [15.6, 2.3, 0.46], [12.4, 0.4, 0.36]].map(([x, z, r], i) =>
    <mesh key={i} position={[x, 0.009, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.7, 0.8, 1]}><circleGeometry args={[r, 20]} /><meshStandardMaterial color="#5a6c94" roughness={0.06} metalness={0.35} transparent opacity={0.45} depthWrite={false} /></mesh>)}
</group>);

// ---------- forest: instanced pines (trunk + 3 needle tiers), cleared on the road, the village and around the cat tree ----------
const Inst: React.FC<{m: THREE.Matrix4[]; geo: THREE.BufferGeometry; mat: THREE.Material; shadow?: boolean}> = ({m, geo, mat, shadow = true}) => {
  const ref = React.useCallback((im: THREE.InstancedMesh | null) => { if (im) { m.forEach((q, i) => im.setMatrixAt(i, q)); im.instanceMatrix.needsUpdate = true; } }, [m]);
  return <instancedMesh ref={ref} args={[geo, mat, m.length]} castShadow={shadow} receiveShadow frustumCulled={false} />;
};
const Forest: React.FC = () => {
  const T = useMemo(() => {
    const m: THREE.Matrix4[] = [], o = new THREE.Object3D();
    let i = 0;
    for (let x = -26; x <= 40; x += 1.7) for (let z = -22; z <= -2.2; z += 1.9) {
      i++;
      const px = x + (h01(i) - 0.5) * 1.1, pz = z + (h01(i + 1000) - 0.5) * 1.1;
      if (px > 12 && px < 37 && pz > -8.5) continue;                                 // village + the frame-0 sign clearing
      if (px > -12.2 && px < -5.4 && pz > -12.6) continue;                           // forest clearing + the identical-tree rows (s05-s07)
      if (px > CAT_TREE[0] - 1 && px < CAT_TREE[0] + 2.4 && pz > CAT_TREE[2] - 1.6) continue;
      o.position.set(px, 0, pz); o.scale.setScalar(0.8 + h01(i + 77) * 0.55); o.rotation.set(0, h01(i + 5) * 6.3, 0); o.updateMatrix(); m.push(o.matrix.clone());
    }
    const trunk = new THREE.CylinderGeometry(0.09, 0.14, 1.0, 8); trunk.translate(0, 0.5, 0);
    const tier = (r: number, h: number, y: number) => { const g = new THREE.ConeGeometry(r, h, 9); g.translate(0, y + h / 2, 0); return g; };
    return {m, trunk, a: tier(0.85, 1.35, 0.65), b: tier(0.68, 1.2, 1.35), c: tier(0.48, 1.05, 2.05)};
  }, []);
  return (<group>
    <Inst m={T.m} geo={T.trunk} mat={toon('#5a3a26')} />
    <Inst m={T.m} geo={T.a} mat={toon('#24503a')} />
    <Inst m={T.m} geo={T.b} mat={toon('#2c5c42')} />
    <Inst m={T.m} geo={T.c} mat={toon('#386a4a')} />
  </group>);
};
/** the cat tree: bare trunk with one thick branch reaching right, needle tiers well above it */
const CatTree: React.FC = () => {
  const bark = woodPlank({turn: true, mapping: 'box', colors: {base: '#6a4630'}});
  return (<group position={CAT_TREE}>
    <mesh position={[0, 1.55, 0]} material={bark} castShadow><cylinderGeometry args={[0.17, 0.27, 3.1, 12]} /></mesh>
    <mesh position={[BRANCH.len / 2, BRANCH.y, 0]} rotation={[0, 0, Math.PI / 2]} material={bark} castShadow><cylinderGeometry args={[BRANCH.r, BRANCH.r, BRANCH.len, 10]} /></mesh>
    <mesh position={[0.28, BRANCH.y - 0.24, 0]} rotation={[0, 0, -0.85]} material={bark}><cylinderGeometry args={[0.035, 0.05, 0.62, 8]} /></mesh>
    {[[1.15, 1.5, 2.6], [0.9, 1.3, 3.4], [0.6, 1.1, 4.1]].map(([r, h, y], i) => <mesh key={i} position={[0, y + 0.3, 0]} material={toon('#2c5c42')} castShadow><coneGeometry args={[r, h, 10]} /></mesh>)}
  </group>);
};
/** roadside rocks, grass tufts, a fallen log */
const Verge: React.FC = () => (<group>
  {[[-6.3, -0.55, 0.22], [-2.8, -0.7, 0.16], [3.2, -0.6, 0.2], [5.7, 3.3, 0.18], [10.4, -0.7, 0.24], [16.2, -0.5, 0.17], [-9.3, 3.4, 0.2]].map(([x, z, r], i) =>
    <mesh key={i} position={[x, r * 0.4, z]} scale={[1.2, 0.75, 0.9]} material={toon('#7a7a82')} castShadow receiveShadow><dodecahedronGeometry args={[r, 0]} /></mesh>)}
  {Array.from({length: 46}, (_, i) => { const x = -14 + i * 0.68 + (h01(i) - 0.5) * 0.4, z = -0.5 - h01(i + 9) * 1.1;
    return <mesh key={'g' + i} position={[x, 0.09, z]} material={toon(i % 2 ? '#4f8a52' : '#3f7444')}><coneGeometry args={[0.09, 0.2, 5]} /></mesh>; })}
  <mesh position={[-6.4, 0.17, -5.2]} rotation={[0, 0.5, Math.PI / 2]} material={woodPlank({mapping: 'box', colors: {base: '#6a4630'}})} castShadow><cylinderGeometry args={[0.17, 0.19, 1.5, 12]} /></mesh>
</group>);

/** s04: the soggy map on a board leaning on a tree stump */
const MapStump: React.FC<{f: number}> = ({f}) => (<group>
  <group position={STUMP_P}>
    <mesh position={[0, STUMP_H / 2, 0]} material={woodPlank({turn: true, mapping: 'box', colors: {base: '#7a5a38'}})} castShadow receiveShadow><cylinderGeometry args={[0.2, 0.26, STUMP_H, 14]} /></mesh>
    <ContactAO position={[0, 0, 0]} size={[0.6, 0.6]} />
  </group>
  <MapBoard p={MAP_P} />
  <Drips f={f} from={[[MAP_P[0] + 0.15, MAP_P[1] - 0.14, MAP_P[2] - 0.2], [MAP_P[0] + 0.15, MAP_P[1] - 0.14, MAP_P[2] + 0.18]]} fall={0.18} size={0.011} />
</group>);

/** s05-s07: two ruler-straight rows of the very same pine, so every turn looks right */
const TwinTrees: React.FC = () => (<group>
  {[-9.6, -11.4].flatMap((z, r) => Array.from({length: 7}, (_, i) => <group key={`${r}_${i}`} position={[-12 + i * 1.08 + r * 0.54, 0, z]}>
    <mesh position={[0, 0.5, 0]} material={toon('#5a3a26')} castShadow><cylinderGeometry args={[0.09, 0.14, 1.0, 8]} /></mesh>
    {[[0.52, 1.35, 0.65, '#24503a'], [0.42, 1.2, 1.35, '#2c5c42'], [0.3, 1.05, 2.05, '#386a4a']].map(([rr, h, y, c], j) =>
      <mesh key={j} position={[0, (y as number) + (h as number) / 2, 0]} material={toon(c as string)} castShadow><coneGeometry args={[rr as number, h as number, 9]} /></mesh>)}
  </group>))}
</group>);

/** the torch, locked to the bearer's right hand (same pose solve the rig draws, plus the arm's depth toward the camera), and its beam */
const HandTorch: React.FC<{f: number; st: Stage; cam: THREE.Vector3}> = ({f, st, cam}) => {
  const T = st.story.torch!, who = st.people[T.i], q = charPts(who, f, cam);
  const n = new THREE.Vector3(cam.x - who.p[0], 0, cam.z - who.p[2]).normalize();
  const depth = (T.hold[0] - who.p[0]) * n.x + (T.hold[2] - who.p[2]) * n.z;
  const h = q.handR.clone().addScaledVector(n, depth + 0.03);
  const dx = T.beam[0] - h.x, dy = T.beam[1] - h.y, dz = T.beam[2] - h.z, ry = Math.atan2(dx, dz), rx = Math.atan2(-dy, Math.hypot(dx, dz));
  const len = Math.hypot(dx, dy, dz), from: V3 = [h.x + dx / len * 0.17, h.y + dy / len * 0.17, h.z + dz / len * 0.17];
  return (<group>
    <group position={h} rotation={[0, ry, 0]}><Torch p={[0, 0, 0]} rx={rx} /></group>
    <VolumetricSunbeam from={from} to={T.beam} width={0.09} spread={8} shafts={2} intensity={0.3} motes={16} color="#ffe6b0" frame={f} />
  </group>);
};

// ---------- village houses: 4 walls (one box), gable ends, closed pitched roof, lit windows, door, chimney ----------
const HouseM: React.FC<{k: House; lit: boolean}> = ({k, lit}) => {
  const {x, z, w, d, h} = k, rise = ROOF_RISE, slope = Math.hypot(d / 2 + 0.3, rise * (1 + 0.6 / d)), pitch = Math.atan2(rise, d / 2);
  const wall = plasterWall({colors: {base: k.col}, tile: 1.4, seed: 2}), roof = brickWall({colors: {base: k.roof}, tile: 0.7, seed: 4, mapping: 'box'});
  const beam = woodPlank({colors: {base: '#5a3a24'}, tile: 0.8});
  const gable = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, rise); s.closePath(); return s; }, [d, rise]);
  const glass = <meshStandardMaterial color="#ffe0a0" emissive="#ffb04a" emissiveIntensity={lit ? 1.5 : 0.25} roughness={0.3} />;
  return (<group position={[x, 0, z]}>
    <mesh position={[0, h / 2, 0]} material={wall} castShadow receiveShadow><boxGeometry args={[w, h, d]} /></mesh>
    {[-1, 1].map((s) => <mesh key={'g' + s} position={[s * (w / 2 - 0.12) - 0.06, h, 0]} rotation={[0, Math.PI / 2, 0]} material={wall} castShadow><extrudeGeometry args={[gable, {depth: 0.12, bevelEnabled: false}]} /></mesh>)}
    {[-1, 1].map((s) => <mesh key={'r' + s} position={[0, h + rise / 2 + 0.02, s * (d / 4 + 0.08)]} rotation={[s * pitch, 0, 0]} material={roof} castShadow receiveShadow><boxGeometry args={[w + 0.45, 0.1, slope]} /></mesh>)}
    <mesh position={[0, h + rise + 0.06, 0]} material={toon('#4a241c')}><boxGeometry args={[w + 0.5, 0.1, 0.2]} /></mesh>
    <mesh position={[w * 0.25, h + rise * 0.75, -d * 0.15]} material={brickWall({tile: 0.5})} castShadow><boxGeometry args={[0.3, 0.8, 0.3]} /></mesh>
    <mesh position={[0, h, d / 2 + 0.02]} material={beam}><boxGeometry args={[w + 0.06, 0.12, 0.05]} /></mesh>
    <mesh position={[-w * 0.22, 0.72, d / 2 + 0.02]} material={woodPlank({turn: true, colors: {base: '#6a3f22'}})} castShadow><boxGeometry args={[0.7, 1.44, 0.05]} /></mesh>
    <mesh position={[-w * 0.22 + 0.22, 0.72, d / 2 + 0.06]} material={toon('#e2bd4a')}><sphereGeometry args={[0.04, 10, 8]} /></mesh>
    {[[w * 0.24, 1.15], [w * 0.24, h - 0.4]].filter(([, y], i) => i === 0 || h > 2.15).map(([wx, wy], i) => <group key={i} position={[wx, wy, d / 2 + 0.012]}>
      <mesh><boxGeometry args={[0.6, 0.55, 0.02]} />{glass}</mesh>
      <mesh position={[0, 0, 0.02]} material={beam}><boxGeometry args={[0.04, 0.58, 0.02]} /></mesh>
      <mesh position={[0, 0, 0.02]} material={beam}><boxGeometry args={[0.63, 0.04, 0.02]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.42, 0, 0.02]} material={toon('#2f6a54')} castShadow><boxGeometry args={[0.2, 0.62, 0.04]} /></mesh>)}
    </group>)}
  </group>);
};
const Village: React.FC<{f: number; lit: boolean}> = ({f, lit}) => (<group>
  {HOUSES.map((k, i) => <HouseM key={i} k={k} lit={lit} />)}
  <Flag p={FLAG.p} h={FLAG.h} w={FLAG.w} fh={FLAG.fh} f={f} />
  <BorderSign p={VILLAGE_SIGN.p} w={VILLAGE_SIGN.w} h={VILLAGE_SIGN.h} ry={0.2} />
  {[[20.4, -1.0], [29.9, -1.2]].map(([x, z], i) => <group key={i} position={[x, 0, z]}>
    <mesh position={[0, 0.95, 0]} material={toon('#23262f')} castShadow><cylinderGeometry args={[0.04, 0.06, 1.9, 10]} /></mesh>
    <mesh position={[0, 2.0, 0]}><boxGeometry args={[0.2, 0.24, 0.2]} /><meshStandardMaterial color="#ffe2a8" emissive="#ffa83c" emissiveIntensity={lit ? 2 : 0.3} /></mesh>
    <mesh position={[0, 2.17, 0]} material={toon('#23262f')}><coneGeometry args={[0.19, 0.14, 4]} /></mesh>
  </group>)}
</group>);

// ---------- the neighbour's living room: carpet, papered walls, closed ceiling, the same plain door, a very loud couch ----------
const Room: React.FC<{open: number}> = ({open}) => {
  const {c, w, d, h} = ROOM, rel = (q: V3): V3 => [q[0] - c[0], q[1], q[2] - c[2]];
  const wall = plasterWall({colors: {base: '#9c6f86'}, tile: 1.2, seed: 6});
  const wood = woodPlank({colors: {base: '#6a3f22'}, tile: 0.8});
  const couch = carpetPattern({colors: {base: '#d9602c'}, mapping: 'box', tile: 0.45, seed: 2});
  const door = rel(ROOM.door), cp = rel(ROOM.couch), tp = rel(ROOM.table);
  return (<group position={c}>
    <mesh position={[0, -0.02, 0]} material={carpetPattern({colors: {base: '#2f6a66'}, tile: 1.1, seed: 8})} receiveShadow><boxGeometry args={[w, 0.05, d]} /></mesh>
    {/* back wall in three pieces around the doorway, the dark street beyond it */}
    {[[-w / 2 - 0.16, door[0] - DOOR.w / 2, 0, h], [door[0] + DOOR.w / 2, w / 2 + 0.16, 0, h], [door[0] - DOOR.w / 2, door[0] + DOOR.w / 2, DOOR.h, h]].map(([x0, x1, y0, y1], i) =>
      <mesh key={'w' + i} position={[(x0 + x1) / 2, (y0 + y1) / 2, -d / 2 - 0.08]} material={wall} receiveShadow><boxGeometry args={[x1 - x0, y1 - y0, 0.16]} /></mesh>)}
    <mesh position={[door[0], 1.0, -d / 2 - 0.5]}><planeGeometry args={[2.4, 2.4]} /><meshBasicMaterial color="#0c1738" toneMapped={false} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * (w / 2 + 0.08), h / 2, 0]} material={wall} receiveShadow><boxGeometry args={[0.16, h, d]} /></mesh>)}
    <mesh position={[0, h + 0.08, 0]} material={toon('#d8c8c0')}><boxGeometry args={[w + 0.32, 0.16, d + 0.16]} /></mesh>
    <mesh position={[0, 0.08, -d / 2 + 0.02]} material={wood}><boxGeometry args={[w, 0.16, 0.04]} /></mesh>
    <group position={[door[0], 0, door[2] + 0.04]}>
      <group position={[-DOOR.w / 2, 0, 0]} rotation={[0, -open, 0]}>
        <mesh position={[DOOR.w / 2, DOOR.h / 2, 0]} material={woodPlank({turn: true, anchor: 'object', colors: {base: '#7a4a2a'}})} castShadow><boxGeometry args={[DOOR.w, DOOR.h, 0.06]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[DOOR.knobX, DOOR.knobY, s * 0.065]} material={toon('#e2bd4a')}><sphereGeometry args={[0.05, 12, 10]} /></mesh>)}
      </group>
      <mesh position={[0, DOOR.h + 0.06, 0.01]} material={wood}><boxGeometry args={[1.02, 0.12, 0.08]} /></mesh>
      {[-1, 1].map((s) => <mesh key={'j' + s} position={[s * (DOOR.w / 2 + 0.04), DOOR.h / 2, 0.01]} material={wood}><boxGeometry args={[0.08, DOOR.h, 0.08]} /></mesh>)}
    </group>
    {/* stranger's couch: 4 legs on the carpet, seat, back, arms */}
    <group position={cp}>
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b], i) => <mesh key={i} position={[a * 0.8, 0.07, b * 0.26]} material={wood} castShadow><boxGeometry args={[0.09, 0.14, 0.09]} /></mesh>)}
      <mesh position={[0, 0.27, 0]} material={couch} castShadow receiveShadow><boxGeometry args={[1.85, 0.26, 0.74]} /></mesh>
      <mesh position={[0, 0.68, -0.3]} material={couch} castShadow receiveShadow><boxGeometry args={[1.85, 0.62, 0.18]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.96, 0.48, 0]} material={couch} castShadow><boxGeometry args={[0.18, 0.3, 0.74]} /></mesh>)}
      {[[-0.5, '#f2c23c'], [0.55, '#38bdf8']].map(([x, col], i) => <mesh key={i} position={[x as number, 0.57, -0.12]} rotation={[-0.18, 0, i ? -0.2 : 0.2]} material={toon(col as string)} castShadow><boxGeometry args={[0.38, 0.34, 0.12]} /></mesh>)}
      <ContactAO position={[0, 0, 0]} size={[2.1, 0.9]} />
    </group>
    {/* side table + shaded lamp */}
    <group position={[tp[0], 0, tp[2]]}>
      <mesh position={[0, 0.02, 0]} material={wood}><cylinderGeometry args={[0.2, 0.22, 0.04, 16]} /></mesh>
      <mesh position={[0, 0.36, 0]} material={wood} castShadow><cylinderGeometry args={[0.05, 0.05, 0.68, 10]} /></mesh>
      <mesh position={[0, 0.72, 0]} material={wood} castShadow><cylinderGeometry args={[0.28, 0.28, 0.05, 20]} /></mesh>
      <mesh position={[0, 1.0, 0]} material={toon('#c9a24a')}><cylinderGeometry args={[0.03, 0.06, 0.5, 10]} /></mesh>
      <mesh position={[0, 1.34, 0]}><cylinderGeometry args={[0.18, 0.28, 0.3, 20, 1, true]} /><meshStandardMaterial color="#ffd9a0" emissive="#ffa040" emissiveIntensity={0.9} side={THREE.DoubleSide} /></mesh>
    </group>
    {/* somebody else's family portrait: three potato heads */}
    <group position={[cp[0], 1.75, -d / 2 + 0.03]}>
      <mesh material={toon('#e2bd4a')}><boxGeometry args={[1.0, 0.7, 0.04]} /></mesh>
      <mesh position={[0, 0, 0.025]} material={toon('#bfe0f0')}><boxGeometry args={[0.88, 0.58, 0.02]} /></mesh>
      {[[-0.25, -0.04, 0.13], [0.02, 0.05, 0.15], [0.28, -0.08, 0.11]].map(([x, y, r], i) => <mesh key={i} position={[x, y, 0.05]} scale={[1, 1.15, 0.35]} material={toon('#c98a5a')}><sphereGeometry args={[r, 14, 10]} /></mesh>)}
    </group>
  </group>);
};

// ---------- frame 0: the sign, the dripping compass and the limp map in the lieutenant's hands, rain, torch-bright ----------
const ShockProp: React.FC = () => (<group>
  <BorderSign p={SIGN.p} w={SIGN.w} h={SIGN.h} />
  <Compass p={F0_COMPASS} f={4} r={0.135} />
  <LimpMap p={[F0_MAP[0] - 0.045, F0_MAP[1] + 0.03, F0_MAP[2] - 0.02]} w={0.36} h={0.36} />
  <Drips f={5} from={[[F0_COMPASS[0] - 0.05, F0_COMPASS[1] - 0.13, F0_COMPASS[2] + 0.04], [F0_COMPASS[0] + 0.07, F0_COMPASS[1] - 0.1, F0_COMPASS[2] + 0.04],
    [F0_MAP[0] + 0.28, F0_MAP[1] - 0.55, F0_MAP[2] + 0.06], [F0_MAP[0] + 0.14, F0_MAP[1] - 0.42, F0_MAP[2] + 0.06],
    [F0_P[0] - 0.24, 1.24, F0_P[2] + 0.25], [F0_P[0] + 0.33, 1.33, F0_P[2] + 0.18], [F0_P[0] + 0.12, 1.34, F0_P[2] + 0.28]]} size={0.017} />
</group>);
const TH = makeThumbnail({...THUMB, prop: {...THUMB.prop, node: <ShockProp />}, badge: THUMBNAIL.headline});

export const SetBefore: React.FC<P> = ({f, st, cam}) => {
  if (st.story.room) return (<>
    <Room open={st.story.door ?? 0} />
    {/* the double take on the stranger's couch */}
    <RadialStarburst position={[ROOM.hero[0], 1.05, ROOM.hero[2]]} revealFrame={PUNCH.couchEnd + 2} hideFrame={SHOT_START.s15} style="comic" radius={0.95} frame={f} />
  </>);
  const w: Weather = st.story.thumb ? 'bright' : st.story.morning ? 'morning' : 'night';
  const c = st.story.rainAt, crowd = st.story.crowd ? CROWDS[st.story.crowd] : undefined;
  return (<>
    <Sky w={w} cam={cam} /><Alps w={w} /><Ground wet={w !== 'morning'} /><Forest /><CatTree /><Verge /><BorderMarker p={MARKER} />
    <Village f={f} lit={w !== 'morning'} />
    {w === 'morning' && <SentryBox p={SENTRY.p} w={SENTRY.w} d={SENTRY.d} h={SENTRY.h} ry={SENTRY.ry} />}
    {f >= PUNCH.across - 6 && f < SHOT_START.s10 && <BorderLine x={MARKER[0]} z0={-0.15} z1={2.95} u={(f - PUNCH.across + 6) / 12} />}
    {st.story.stump && <MapStump f={f} />}
    {st.story.chair && <><DeckChair p={VET_P} ry={CHAIR.ry} /><YearCrate p={CRATE_P} ry={CHAIR.ry} /><ContactAO position={[VET_P[0] + 0.15, 0, VET_P[2]]} size={[0.8, 0.6]} /></>}
    {st.story.map2 && <group>
      <mesh position={[STUMP2[0], STUMP_H / 2, STUMP2[2]]} material={woodPlank({turn: true, mapping: 'box', colors: {base: '#7a5a38'}})} castShadow receiveShadow><cylinderGeometry args={[0.2, 0.26, STUMP_H, 14]} /></mesh>
      <ContactAO position={STUMP2} size={[0.6, 0.6]} />
      <MapBoard p={MAP2} truth />
    </group>}
    {st.story.thumb && <TH.Scene frame={f} />}
    {c && <Rain f={st.story.loopF ?? (st.story.heavy ? f * 1.35 : f)} center={c} opacity={(st.story.thumb ? 0.5 : st.story.heavy ? 0.52 : 0.34) * (st.story.rain ?? 1)} n={st.story.thumb ? 260 : st.story.heavy ? 900 : 460} />}
    {w === 'night' && c && c[2] < -2 && <TwinTrees />}
    {st.story.torch && <HandTorch f={f} st={st} cam={cam} />}
    {crowd && <StickCrowd key={st.story.crowd} frame={st.story.loopF ?? f} turnAt={st.story.turnAt} cam={cam} layout={crowd.layout} action="march" march={crowd.march} marchFrom={st.story.loopF !== undefined ? -53 : Math.max(1, SHOT_START[st.story.crowd!])} seed={crowd.seed} palette={CROWD_PALETTE} hats={CROWD_HATS} />}
    {st.story.cat && <NoxbitCat position={CAT_P} rotationY={0.35} scale={0.62} light={false} color="#14234f" glow={0.25} frame={f} />}
    {/* morning shaft over the village square */}
    {w === 'morning' && <VolumetricSunbeam from={[21, 6, 2]} to={[24.5, 0, 0]} width={0.6} spread={1.6} motes={40} revealFrame={SHOT_START.s12} frame={f} />}
    <RadialStarburst position={[FLAG.p[0] + 0.6, FLAG.h - 0.4, FLAG.p[2]]} revealFrame={PUNCH.flag} hideFrame={PUNCH.wrong} style="comic" radius={0.82} frame={f} />
  </>);
};
export const SetAfter: React.FC<P> = () => null;

/** the hook already gets crash_hit + the shockLines sting automatically */
export const SFX_EVENTS: SfxCue[] = [speedLinesSfx(PUNCH.flag), whooshSfx(SHOT_START.s20 + 3)];

export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, rt, width}) => (<AbsoluteFill style={{pointerEvents: 'none'}}>
  <TH.Badge f={f} width={width} />
  <SpeedLines startFrame={PUNCH.hook} endFrame={PUNCH.hook + 18} tone="light" flash frame={Math.round(rt * 30)} />
  <SpeedLines startFrame={PUNCH.flag} endFrame={PUNCH.flag + 18} tone="light" frame={Math.round(rt * 30)} />
  {f >= ANALOGY.from && f < ANALOGY.to && <NoxbitPillHUD label="IT'S LIKE..." state="active" enterFrame={ANALOGY.from} exitFrame={ANALOGY.to} accent="cyan" frame={f} />}
</AbsoluteFill>);
