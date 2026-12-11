// Short #9 set: "1932 Western Australian Wheat Farm" (Studio v3). Red-ochre dirt road (plaster texture), dense golden wheat (instanced clumps), weathered
// wooden fence + rails (wood texture), corrugated tin shed with a closed pitched roof + tin water tank (rivet texture), distant eucalyptus, bright sky dome.
// Everything grounded on y = 0, deterministic (pure functions of the frame). Rendered before (SetBefore) / after (SetAfter) the characters.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {useMats, type Mats} from '../../engine/kits/grocery/store';
import {NoxbitPillHUD, analogyLevel, makeThumbnail, SpeedLines, RadialStarburst} from '../../engine/noxbit/NoxbitFX';
import {speedLinesSfx, stampSfx, type SfxCue} from '../../engine/audio/sfxSync';
import {woodPlank, metalRivet, plasterWall} from '../../engine/look/ProceduralMaterials';
import {THUMBNAIL, ANALOGY, LIGHT_SHIFT, SHOT_START} from './timeline';
import {FENCE, SHED, TANK, ROAD_Z0, CAT_P, THUMB, HERO_P, SOLDIER_P, EMU_FACEOFF, GUN_REL, GUN_RY, GUN_RZ, ANALOGY_P, CRATE_P, CRATE, FENCE_BREAK_X, FENCE_BREAK_F, JAM, BALL, ballAt, BALL_IMPACT, SKEETERS, SHELL_PILES} from './layout';
import {toon, Emu, LewisGun, AmmoCrate, WheatStalk, BlueCat, Truck, Puffs, ComicPop, BowlingBall, Rope, Skeeter, ShellPile, WhiteFlag, buildClump, clumpMatrices, type EmuMode, type ClumpZone} from './props';
import {PUNCH} from './takes';
import type {Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '09_emu_war/voice.wav', bed: '09_emu_war/bed.wav'};
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
type V3 = [number, number, number];
export type EmuP = {p: V3; ry: number; s: number; phase: number; mode: EmuMode; look?: [number, number]; lid?: number; blank?: boolean; stalk?: boolean};

// ---------- sky: gradient dome + a few flat clouds ----------
const Sky: React.FC<{warm?: boolean}> = ({warm = false}) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(260, 24, 14), pos = g.attributes.position, col: number[] = [], lo = new THREE.Color(warm ? '#ffb877' : '#d6ecff'), hi = new THREE.Color(warm ? '#c4552b' : '#2f8fe8'), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { c.copy(lo).lerp(hi, Math.min(1, Math.max(0, pos.getY(i) / 150))); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  }, [warm]);
  const cloud = useMemo(() => new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.92, fog: false, toneMapped: false, depthWrite: false}), []);
  return (<group>
    <mesh geometry={geo}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} toneMapped={false} /></mesh>
    {[[-60, 62, -150, 1.0], [30, 70, -170, 1.3], [95, 58, -120, 0.9], [-120, 74, -90, 1.1]].map(([x, y, z, k], i) => <group key={i} position={[x, y, z]} scale={k}>
      {[[0, 0, 0, 22], [16, -2, 2, 15], [-17, -2, 0, 16], [6, 5, -2, 12]].map(([cx, cy, cz, r], j) => <mesh key={j} position={[cx, cy, cz]} scale={[1, 0.38, 0.6]} material={cloud}><sphereGeometry args={[r, 12, 8]} /></mesh>)}
    </group>)}
  </group>);
};

// ---------- ground: red-ochre road (plaster texture), wheat-field soil, wheel ruts ----------
const OCHRE = {base: '#9e5a38', alt: '#ae6944', dark: '#82482c', accent: '#905232', light: '#c27c54'};
const Ground: React.FC = () => (<group>
  <mesh position={[0, 0, (ROAD_Z0 + 40) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={plasterWall({colors: OCHRE, tile: 2.6, seed: 4})} receiveShadow><planeGeometry args={[240, 40 - ROAD_Z0]} /></mesh>
  <mesh position={[0, -0.01, (ROAD_Z0 - 90) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={toon('#9a5c33')} receiveShadow><planeGeometry args={[240, ROAD_Z0 + 90]} /></mesh>
  {[10.4, 12.2].map((z) => <mesh key={z} position={[0, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]} material={toon('#8a3f22')}><planeGeometry args={[240, 0.5]} /></mesh>)}
  {[[-5.2, 8.0, 0.22], [3.6, 8.2, 0.2], [6.4, 9.1, 0.26], [-8.1, 8.6, 0.24]].map(([x, z, r], i) => <mesh key={i} position={[x, r * 0.35, z]} scale={[1, 0.7, 0.85]} material={toon('#9a5030')} castShadow receiveShadow><sphereGeometry args={[r, 9, 7]} /></mesh>)}{/* rocks sitting on the road */}
  <mesh position={[0, 0.02, ROAD_Z0 + 0.12]} rotation={[-Math.PI / 2, 0, 0]} material={toon('#7f4a28')}><planeGeometry args={[240, 0.3]} /></mesh>{/* road edge shadow line */}
</group>);

// ---------- dense golden wheat: instanced clumps (stalk + ear geometry), thinned where the shed / tank / road stand ----------
const Inst: React.FC<{mats: THREE.Matrix4[]; geo: THREE.BufferGeometry; mat: THREE.Material}> = ({mats, geo, mat}) => {
  const ref = React.useCallback((im: THREE.InstancedMesh | null) => { if (im) { mats.forEach((q, i) => im.setMatrixAt(i, q)); im.instanceMatrix.needsUpdate = true; } }, [mats]);
  return <instancedMesh ref={ref} args={[geo, mat, mats.length]} castShadow={false} receiveShadow frustumCulled={false} />;
};
const WheatField: React.FC = () => {
  const {mats, g} = useMemo(() => {
    const zones: ClumpZone[] = [{x0: -14, x1: 14, z0: 0.6, z1: ROAD_Z0 - 0.2, step: 0.34}, {x0: -36, x1: 36, z0: -16, z1: 0.4, step: 0.62}];
    const inShed = (m: THREE.Matrix4) => { const x = m.elements[12], z = m.elements[14]; return (Math.abs(x - SHED.x) < SHED.w / 2 + 0.5 && Math.abs(z - SHED.z) < SHED.d / 2 + 0.5) || Math.hypot(x - TANK.x, z - TANK.z) < TANK.r + 0.5 || (Math.abs(x - SHED.x) < SHED.w / 2 + 1.5 && z > SHED.z && z < SHED.z + SHED.d / 2 + 2.2) || (x > -3.4 && x < 3.6 && z > 5.45); };
    return {mats: clumpMatrices(zones).filter((m) => !inShed(m)), g: buildClump()};
  }, []);
  return (<group>
    <Inst mats={mats} geo={g.stalk} mat={toon('#d2ad45', {side: THREE.DoubleSide})} />
    <Inst mats={mats} geo={g.ear} mat={toon('#e8aa22', {side: THREE.DoubleSide})} />
  </group>);
};

// ---------- weathered wooden fence: leaning posts + 2 rails (wood texture), cat post is the one at x = CAT_POST_X ----------
const Fence: React.FC<{f: number}> = ({f}) => {
  const posts = useMemo(() => { const a: number[] = []; for (let x = FENCE.x0; x <= FENCE.x1 + 1e-6; x += FENCE.step) a.push(+x.toFixed(2)); return a; }, []);
  const wood = woodPlank({colors: {base: '#8f7552', alt: '#7a6244', dark: '#5a4630', accent: '#a58a62', light: '#b79c72'}, tile: 0.9, seed: 5});
  const postM = woodPlank({colors: {base: '#8f7552', alt: '#7a6244', dark: '#5a4630', accent: '#a58a62', light: '#b79c72'}, turn: true, tile: 0.9, seed: 6});
  const broken = f >= FENCE_BREAK_F, t = Math.max(0, f - FENCE_BREAK_F) / 30, G = 4.5;   // truck smashes the post at FENCE_BREAK_X: gap in the rails + flying splinters (pure function of f)
  const gx0 = FENCE_BREAK_X - 0.85, gx1 = FENCE_BREAK_X + 0.85;
  const rails: [number, number][] = broken ? [[FENCE.x0, gx0], [gx1, FENCE.x1]] : [[FENCE.x0, FENCE.x1]];
  const shard = (i: number) => { const a = i * 2.399, vx = Math.cos(a) * (1.1 + (i % 3) * 0.5), vy = 1.6 + (i % 4) * 0.6, vz = 1.4 + (i % 2) * 0.9;
    return {p: [FENCE_BREAK_X + vx * t, Math.max(0.03, 0.55 + vy * t - 0.5 * G * t * t), FENCE.z + 0.1 + vz * t] as V3, r: [t * (3 + i), t * (2 + i * 0.7), t * (4 - i * 0.4)] as V3, L: 0.25 + (i % 3) * 0.14}; };
  return (<group>
    {posts.map((x, i) => (broken && Math.abs(x - FENCE_BREAK_X) < 1e-3) ? null : <mesh key={x} position={[x, FENCE.h / 2, FENCE.z]} rotation={[0, 0, ((i * 37) % 7 - 3) * 0.006]} material={postM} castShadow receiveShadow><boxGeometry args={[0.15, FENCE.h, 0.15]} /></mesh>)}
    {broken && <mesh position={[FENCE_BREAK_X, 0.14, FENCE.z]} rotation={[0.1, 0, 0.08]} material={postM} castShadow><boxGeometry args={[0.15, 0.28, 0.15]} /></mesh>}
    {broken && Array.from({length: 9}, (_, i) => { const s = shard(i); return <mesh key={'sh' + i} position={s.p} rotation={s.r} material={i % 2 ? wood : postM} castShadow><boxGeometry args={[0.07, s.L, 0.05]} /></mesh>; })}
    {rails.map(([a, b], k) => [0.4, 0.78].map((y) => <mesh key={k + '_' + y} position={[(a + b) / 2, y, FENCE.z + 0.105]} material={wood} castShadow receiveShadow><boxGeometry args={[b - a, 0.1, 0.05]} /></mesh>))}
  </group>);
};
// ---------- corrugated tin shed (4 walls + gable ends + closed pitched roof) ----------
const TIN = {base: '#a3acb0', alt: '#bcc4c8', dark: '#6f787d', accent: '#b4683c', light: '#dbe1e3'};
const RUSTRED = {base: '#a8452c', alt: '#bb5636', dark: '#7a3020', accent: '#c9774a', light: '#d98a62'};
const Shed: React.FC = () => {
  const {x, z, w, d, h} = SHED, t = 0.14, rise = 1.0, slope = Math.hypot(d / 2 + 0.35, rise), pitch = Math.atan2(rise, d / 2);
  const tin = metalRivet({colors: TIN, tile: 1.0, seed: 3}), roof = metalRivet({colors: RUSTRED, tile: 1.0, seed: 8});
  const gable = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, rise); s.closePath(); return s; }, [d]);
  return (<group position={[x, 0, z]}>
    <mesh position={[0, h / 2, d / 2 - t / 2]} material={tin} castShadow receiveShadow><boxGeometry args={[w, h, t]} /></mesh>{/* front (faces camera) */}
    <mesh position={[0, h / 2, -d / 2 + t / 2]} material={tin} castShadow receiveShadow><boxGeometry args={[w, h, t]} /></mesh>
    {[-1, 1].map((sx) => <mesh key={sx} position={[sx * (w / 2 - t / 2), h / 2, 0]} material={tin} castShadow receiveShadow><boxGeometry args={[t, h, d - 2 * t]} /></mesh>)}
    {[-1, 1].map((sx) => <mesh key={'g' + sx} position={[sx * (w / 2 - t), h, 0]} rotation={[0, Math.PI / 2, 0]} material={tin} castShadow><extrudeGeometry args={[gable, {depth: t, bevelEnabled: false}]} /></mesh>)}
    {[-1, 1].map((sz) => <mesh key={'r' + sz} position={[0, h + rise / 2 + 0.04, sz * (d / 4 + 0.02)]} rotation={[sz * pitch, 0, 0]} material={roof} castShadow receiveShadow><boxGeometry args={[w + 0.5, 0.07, slope]} /></mesh>)}
    <mesh position={[0, h + rise + 0.07, 0]} material={toon('#6e2c1c')} castShadow><boxGeometry args={[w + 0.55, 0.1, 0.22]} /></mesh>{/* ridge cap */}
    <mesh position={[-w * 0.18, 1.0, d / 2 + 0.006]} material={toon('#241a14')}><boxGeometry args={[1.5, 2.0, 0.02]} /></mesh>{/* big dark barn door */}
    {[-0.75, 0.75].map((dx) => <mesh key={dx} position={[-w * 0.18 + dx, 1.05, d / 2 + 0.03]} material={woodPlank({colors: {base: '#6a4a2c'}, turn: true, tile: 0.7})} castShadow><boxGeometry args={[0.1, 2.1, 0.05]} /></mesh>)}
    <mesh position={[-w * 0.18, 2.08, d / 2 + 0.03]} material={woodPlank({colors: {base: '#6a4a2c'}, tile: 0.7})} castShadow><boxGeometry args={[1.7, 0.1, 0.05]} /></mesh>
    <mesh position={[w * 0.3, 1.7, d / 2 + 0.006]} material={toon('#2a2e36')}><boxGeometry args={[0.9, 0.7, 0.02]} /></mesh>{/* window */}
  </group>);
};
const Tank: React.FC = () => {
  const {x, z, r} = TANK, legH = 0.7, bodyH = 1.5;
  return (<group position={[x, 0, z]}>
    {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b], i) => <mesh key={i} position={[a * r * 0.62, legH / 2, b * r * 0.62]} material={woodPlank({turn: true, colors: {base: '#7a5a38'}})} castShadow><boxGeometry args={[0.14, legH, 0.14]} /></mesh>)}
    <mesh position={[0, legH + 0.04, 0]} material={toon('#6a4a2c')} castShadow><cylinderGeometry args={[r * 0.98, r * 0.98, 0.08, 20]} /></mesh>
    <mesh position={[0, legH + 0.08 + bodyH / 2, 0]} material={metalRivet({colors: TIN, mapping: 'box', tile: 1.0, seed: 9})} castShadow receiveShadow><cylinderGeometry args={[r, r, bodyH, 24]} /></mesh>
    <mesh position={[0, legH + 0.08 + bodyH + 0.18, 0]} material={toon('#7a3a26')} castShadow><coneGeometry args={[r * 1.05, 0.4, 24]} /></mesh>
  </group>);
};

// ---------- distant eucalyptus (ghost gums) + red hills ----------
const Eucalyptus: React.FC = () => {
  const trees = useMemo(() => Array.from({length: 11}, (_, i) => { const h = (n: number) => { const q = Math.sin(n * 91.7 + 17.3) * 43758.5; return q - Math.floor(q); };
    return {x: -42 + i * 8.4 + (h(i) - 0.5) * 5, z: -30 - h(i + 9) * 16, h: 8 + h(i + 3) * 3.5, lean: (h(i + 5) - 0.5) * 0.12}; }), []);
  return (<group>
    {trees.map((t, i) => (<group key={i} position={[t.x, 0, t.z]} rotation={[0, 0, t.lean]}>
      <mesh position={[0, t.h / 2, 0]} material={toon('#d8d0b8')} castShadow><cylinderGeometry args={[0.2, 0.34, t.h, 8]} /></mesh>
      <mesh position={[0.03, t.h * 0.3, 0.2]} material={toon('#a39a80')}><boxGeometry args={[0.14, t.h * 0.3, 0.06]} /></mesh>
      {[[0, 0, 0, 3.2], [-2.2, -0.9, 0.6, 2.4], [2.3, -1.1, -0.4, 2.5], [0.6, 1.5, 0.3, 2.1], [-1.2, 1.1, -1.1, 1.9]].map(([x, y, z, r], j) => <mesh key={j} position={[x, t.h + y, z]} scale={[1, 0.5, 0.9]} material={toon(j % 2 ? '#86a483' : '#6f9070')} castShadow><sphereGeometry args={[r, 10, 8]} /></mesh>)}
    </group>))}
  </group>);
};
const hillMat = (c: string) => new THREE.MeshBasicMaterial({color: c, fog: false, toneMapped: false});
const Hills: React.FC = () => (<group>
  {[[-80, 11, '#d99a72', 40], [-10, 14, '#d08c66', 52], [60, 10, '#dba27a', 44], [130, 12, '#cf8a64', 38]].map(([x, h, c, r], i) => <mesh key={i} position={[x as number, 0, -150 - (i % 2) * 20]} scale={[1.6, (h as number) / (r as number), 1]} material={hillMat(c as string)}><sphereGeometry args={[r as number, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>)}
</group>);

// ---------- ~0:35 ANALOGY VOID (s11): no farm, no people. A dark-blue gradient dome + a pale stage disc; a black bowling ball on a rope swings wildly through a
// swarm of mosquitoes (they slip around it), the rope snaps and the ball slams into the floor (BALL_IMPACT: starburst + "WHAM!", crashZoom + SpeedLines in takes / Overlay) ----------
const SKY_LO = new THREE.Color('#0a1230'), SKY_HI = new THREE.Color('#3a5fae');
const skeeterAt = (i: number, lf: number): V3 => {
  const q = SKEETERS[i], b = ballAt(lf);
  let x = q.cx + q.ax * Math.sin(q.w * lf + q.ph) + 0.12 * Math.sin(lf * 1.9 + i), y = q.cy + q.ay * Math.sin(1.3 * q.w * lf + 2 * q.ph) + 0.1 * Math.sin(lf * 2.3 + i * 2);
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy);
  if (d < 1.15) { const push = (1.15 - d) * 1.4 / Math.max(0.05, d); x += dx * push; y += dy * push; }   // the swarm dodges the ball: a clean miss
  return [x, y, 0.15 * Math.sin(q.w * lf * 1.1 + q.ph)];
};
const VoidScene: React.FC<{f: number; lf: number}> = ({f, lf}) => {
  const k = Math.max(0.001, analogyLevel(f, ANALOGY.from, ANALOGY.to));
  const dome = useMemo(() => {
    const g = new THREE.SphereGeometry(18, 24, 14), pos = g.attributes.position, col: number[] = [], c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { c.copy(SKY_LO).lerp(SKY_HI, Math.min(1, Math.max(0, (pos.getY(i) + 18) / 36))); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  }, []);
  const b = ballAt(lf), [px, py] = BALL.pivot, snapEnd = BALL.snap + 6;
  const bs = ballAt(BALL.snap - 1), ropeB: V3 = lf < BALL.snap ? [b.x, b.y, 0] : [bs.x * (1 - (lf - BALL.snap) / 6), py + (bs.y - py) * (1 - (lf - BALL.snap) / 6), 0];
  const lx = ballAt(BALL_IMPACT + 1).x, hitF = SHOT_START.s11 + BALL_IMPACT, missF = SHOT_START.s11 + 26;
  return (<group position={ANALOGY_P}>
    <mesh geometry={dome} position={[0, 4, 0]}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} toneMapped={false} /></mesh>
    <mesh position={[0, -0.02, 0]}><cylinderGeometry args={[2.5, 2.5, 0.04, 40]} /><meshBasicMaterial color="#d9e3f2" toneMapped={false} /></mesh>
    <mesh position={[0, -0.005, 0]}><cylinderGeometry args={[2.6, 2.6, 0.02, 40]} /><meshBasicMaterial color="#38bdf8" toneMapped={false} /></mesh>
    <group scale={k}>
      {lf < snapEnd && <Rope a={[px, py, 0]} b={ropeB} />}
      <BowlingBall p={[b.x, b.y, 0]} r={BALL.r} squash={b.sq} />
      {SKEETERS.map((q, i) => { const a = skeeterAt(i, lf), n = skeeterAt(i, lf + 1); return <Skeeter key={i} p={a} f={f} dir={n[0] >= a[0] ? 1 : -1} s={2.1} ph={i * 2} />; })}
    </group>
    <Puffs f={f} list={[-1.2, -0.6, 0, 0.6, 1.2].map((x, i) => ({p: [lx + x * 0.8, 0.05, 0.3 * (i % 2 ? 1 : -1)] as V3, born: hitF, life: 22, r: 0.2, color: '#e8edf7', rise: 0.4, grow: 2.6}))} />
    <RadialStarburst position={[lx, 0.55, 0.5]} revealFrame={hitF} hideFrame={hitF + 16} style="comic" radius={1.15} frame={f} />
    {f >= missF && f < missF + 26 && <ComicPop text="MISS!" p={[-0.9, 2.5, 0.9]} at={missF} f={f} w={2.2} />}
    {f >= hitF && <ComicPop text="WHAM!" p={[lx - 0.5, 2.1, 0.9]} at={hitF + 2} f={f} w={2.4} tilt={0.1} />}
    <pointLight position={[1.4, 3.4, 2.4]} color="#fff2dc" intensity={9} distance={11} decay={1.5} />
    <pointLight position={[-2.2, 2.0, 2.0]} color="#9ac0ff" intensity={3} distance={9} decay={1.5} />
    <pointLight position={[0, 1.2, -2.5]} color="#ffffff" intensity={3} distance={8} decay={1.5} />
  </group>);
};

// ---------- frame 0 visual shock: the smug giant emu lunged toward the soldier's face + his Lewis gun (soldier is staged by stage.ts) ----------
const ShockProp: React.FC = () => (<group>
  <Emu p={EMU_FACEOFF.p} ry={EMU_FACEOFF.ry} s={EMU_FACEOFF.s} f={20} mode="faceoff" look={[-1, 0]} />
  <LewisGun p={[SOLDIER_P[0] + GUN_REL[0], GUN_REL[1], SOLDIER_P[2] + GUN_REL[2]]} ry={GUN_RY} rz={GUN_RZ} s={1.05} />
</group>);
const TH = makeThumbnail({...THUMB, prop: {...THUMB.prop, node: <ShockProp />}, badge: 'THE EMU WAR'});

export const SetBefore: React.FC<P> = ({f, st}) => st.story.analogy ? <VoidScene f={f} lf={st.story.voidLf ?? 0} /> : (<>
  <Sky warm={!!st.story.shifted} /><Hills /><Ground /><WheatField /><Fence f={f} /><Shed /><Tank /><Eucalyptus />
  {st.story.thumb && <TH.Scene frame={f} />}
  {st.story.emus?.map((e, i) => <Emu key={i} p={e.p} ry={e.ry} s={e.s} f={f} phase={e.phase} mode={e.mode} look={e.look} lid={e.lid} blank={e.blank} stalk={e.stalk} />)}
  {st.story.shells && SHELL_PILES.map((q, i) => <ShellPile key={i} p={q.p} r={q.r} h={q.h} n={q.n} seed={q.seed} />)}
  {st.story.flag && <WhiteFlag p={st.story.flag.p} f={f} tilt={st.story.flag.tilt} />}
  {st.story.crate && <AmmoCrate p={CRATE_P} w={CRATE.w} h={CRATE.h} d={CRATE.d} ry={0.06} />}
  {st.story.gun && <LewisGun p={st.story.gun.p} ry={st.story.gun.ry} rz={st.story.gun.rz} s={1.05} flash={st.story.gun.flash ?? 0} />}
  {st.story.truck && <Truck p={st.story.truck.p} ry={st.story.truck.ry} bounce={st.story.truck.bounce} pitch={st.story.truck.pitch} spin={st.story.truck.spin} />}
  {st.story.puffs && <Puffs list={st.story.puffs} f={f} />}
  {st.story.pop && <ComicPop text="JAMMED!" p={JAM.pop} at={PUNCH.jam} f={f} />}
  {st.story.stalk && <WheatStalk p={st.story.stalk} s={0.95} f={f} tilt={-0.62} />}
  {st.story.cat && <BlueCat p={CAT_P} s={0.6} />}
  {/* comic accent (3D): starburst behind Meredith's smug wink, paired with the PUNCH.joke1 crashZoom */}
  <RadialStarburst position={[HERO_P[0], 1.55, HERO_P[2]]} revealFrame={PUNCH.joke1} hideFrame={PUNCH.joke1 + 36} style="glow" radius={1.05} frame={f} />
</>);
export const SetAfter: React.FC<P> = () => null;

/** extra cues (real frames): the bowling ball's thud + sting on the s11 slam; the DEFEAT stamp's thud + stamp (the camShake thud at the same frame dedupes) */
export const SFX_EVENTS: SfxCue[] = [speedLinesSfx(PUNCH.slam), {frame: PUNCH.slam, sound: 'thud'}, ...stampSfx(PUNCH.defeat)];
const sstep = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
/** 2D stamp: a bold red "DEFEAT" slams down (3.2x -> 0.88x -> 1.04x -> 1x in 9 frames) with a white flash + shock ring, then fades from `hit + 30` ("Firepower") */
const DefeatStamp: React.FC<{f: number; hit: number; width: number}> = ({f, hit, width}) => {
  const d = f - hit; if (d < 0) return null;
  const sc = d < 5 ? 3.2 - 2.32 * Math.pow(d / 5, 2) : d < 9 ? 0.88 + 0.16 * sstep((d - 5) / 2) - 0.04 * sstep((d - 7) / 2) : 1, fs = width * 0.17, fade = 1 - sstep((d - 30) / 8);
  if (fade <= 0) return null;
  return (<AbsoluteFill style={{pointerEvents: 'none', opacity: fade}}>
    {d < 4 && <AbsoluteFill style={{background: '#fff', opacity: 0.55 * (1 - d / 4)}} />}
    {d >= 4 && d < 14 && <div style={{position: 'absolute', left: '50%', top: '17%', width: width * 0.86 * (1 + (d - 4) * 0.05), height: fs * 1.3 * (1 + (d - 4) * 0.05), transform: 'translate(-50%,-50%) rotate(-8deg)', border: `${width * 0.01}px solid rgba(255,70,50,${0.6 * (1 - (d - 4) / 10)})`, borderRadius: 14}} />}
    <div style={{position: 'absolute', left: '50%', top: '17%', transform: `translate(-50%,-50%) rotate(-8deg) scale(${sc})`, padding: `${fs * 0.04}px ${fs * 0.14}px`, border: `${fs * 0.07}px solid #d4150c`, borderRadius: fs * 0.12, color: '#d4150c', background: 'rgba(255,244,230,0.92)',
      font: `900 ${fs}px Impact, 'Arial Black', sans-serif`, letterSpacing: fs * 0.04, lineHeight: 1.05, boxShadow: `0 ${fs * 0.05}px ${fs * 0.2}px rgba(0,0,0,0.55)`}}>DEFEAT</div>
  </AbsoluteFill>);
};

/** 2D overlay: "THE EMU WAR" badge on frame 0 (top safe zone) + SpeedLines on "machine guns" (s01) / the bowling-ball slam (s11) + the analogy pill + the DEFEAT stamp (s14). */
export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, rt, width}) => (<AbsoluteFill style={{pointerEvents: 'none'}}>
  <TH.Badge f={f} width={width} />{/* v3.5: shared Noxbit signature badge (replaces the hand-rolled frame-0 badge) */}
  <SpeedLines startFrame={PUNCH.slam} endFrame={PUNCH.slam + 16} tone="light" flash frame={Math.round(rt * 30)} />
  <DefeatStamp f={Math.round(rt * 30)} hit={PUNCH.defeat} width={width} />
  <SpeedLines startFrame={PUNCH.speed} endFrame={PUNCH.speed + 26} tone="light" flash frame={Math.round(rt * 30)} />
  {[0, 29, 58].map((o) => <SpeedLines key={o} startFrame={SHOT_START.s07 + o} endFrame={SHOT_START.s07 + o + 24} tone="light" frame={Math.round(rt * 30)} />)}
  {f >= LIGHT_SHIFT.frame && <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 38%, rgba(255,150,60,0) 30%, rgba(214,84,36,0.30) 100%)', mixBlendMode: 'multiply', opacity: Math.min(1, (f - LIGHT_SHIFT.frame) / 8)}} />}
  {f >= ANALOGY.from && f < ANALOGY.to && <NoxbitPillHUD label="IT'S LIKE..." state="active" enterFrame={ANALOGY.from} exitFrame={ANALOGY.to} accent="cyan" frame={f} />}
</AbsoluteFill>);
void THUMBNAIL;



