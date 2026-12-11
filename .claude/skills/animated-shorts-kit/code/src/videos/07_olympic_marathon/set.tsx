// Short #7 set: "1904 Dirt Track & Orchard" - sunlit dirt road, wooden spectator fence, apple orchard, one water-station table,
// 1904 Olympic stadium finish banner. Rendered before (SetBefore) and after (SetAfter) the characters. All animation = pure function of the frame.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {useMats, type Mats} from '../../engine/kits/grocery/store';
import {NoxbitPillHUD, AnalogyCutaway, analogyLevel, RevokedStamp, makeThumbnail, Clipboard} from '../../engine/noxbit/NoxbitFX';
import {THUMBNAIL, ANALOGY, SHOT_START, LIGHT_SHIFT} from './timeline';
import {HERO_P, TRACK, FENCE, ORCHARD, TABLE_P, BANNER, APPLES_P, MOWER_P, MEDAL_P, BOWL_P, CAT_P, THUMB, SHOCK_P, MILE_P, EASEL_P, FINISH_X, FINAL_P, MOWER_S, MOWER_RY} from './layout';
import {toon, PoisonBottle, BrandyFlask, EggBowl, RottenApples, WildDog, GoldMedal, Lawnmower, PaceCar, Stopwatch, MileSign, EaselBoard, EASEL_FACE, FinishTape, MedalDrape, Stream} from './props';
import type {Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '07_olympic_marathon/voice.wav', bed: '07_olympic_marathon/bed.wav'};
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
type V3 = [number, number, number];

// ---------- ground: grass (y -0.03), dirt track slab (top y 0.02), wheel ruts (top y 0.03), chalk edge lines (top y 0.035) ----------
const Ground: React.FC = () => {
  const w = TRACK.x1 - TRACK.x0, d = TRACK.z1 - TRACK.z0, zc = (TRACK.z0 + TRACK.z1) / 2;
  return (<group>
    <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon('#79a84a')} receiveShadow><planeGeometry args={[400, 400]} /></mesh>
    <mesh position={[0, 0, zc]} material={toon('#d2a266')} receiveShadow><boxGeometry args={[w, 0.04, d]} /></mesh>
    {[zc - 1.3, zc + 1.3].map((z) => <mesh key={z} position={[0, 0.02, z]} material={toon('#b88650')} receiveShadow><boxGeometry args={[w, 0.02, 0.5]} /></mesh>)}
    {[TRACK.z0 + 0.12, TRACK.z1 - 0.12].map((z) => <mesh key={z} position={[0, 0.025, z]} material={toon('#efe6cc')}><boxGeometry args={[w, 0.02, 0.08]} /></mesh>)}
  </group>);
};

// ---------- sky: vertex-colour gradient dome (no canvas, no fog) ----------
const Sky: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(260, 24, 14), pos = g.attributes.position, col: number[] = [], lo = new THREE.Color('#d8efff'), hi = new THREE.Color('#3f90e6'), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { c.copy(lo).lerp(hi, Math.min(1, Math.max(0, pos.getY(i) / 200))); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  }, []);
  return <mesh geometry={geo} position={[0, 0, 0]}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} toneMapped={false} /></mesh>;
};

// ---------- wooden spectator fence (instanced posts + 2 rails) ----------
const Fence: React.FC = () => {
  const posts = useMemo(() => { const a: number[] = []; for (let x = FENCE.x0; x <= FENCE.x1; x += 1.6) a.push(x); return a; }, []);
  const len = FENCE.x1 - FENCE.x0;
  return (<group>
    {posts.map((x) => <mesh key={x} position={[x, FENCE.h / 2, FENCE.z]} material={toon('#9a7048')} castShadow receiveShadow><boxGeometry args={[0.14, FENCE.h, 0.14]} /></mesh>)}
    {[0.45, 0.9].map((y) => <mesh key={y} position={[0, y, FENCE.z + 0.09]} material={toon('#b88a5a')} castShadow receiveShadow><boxGeometry args={[len, 0.1, 0.05]} /></mesh>)}
  </group>);
};

const Inst: React.FC<{mats: THREE.Matrix4[]; geo: THREE.BufferGeometry; mat: THREE.Material; shadow?: boolean}> = ({mats, geo, mat, shadow = true}) => {
  const ref = React.useCallback((im: THREE.InstancedMesh | null) => { if (im) { mats.forEach((q, i) => im.setMatrixAt(i, q)); im.instanceMatrix.needsUpdate = true; } }, [mats]);
  return <instancedMesh ref={ref} args={[geo, mat, mats.length]} castShadow={shadow} receiveShadow frustumCulled={false} />;
};
// ---------- apple orchard: instanced trunks / canopies / apples, deterministic jitter ----------
const Orchard: React.FC = () => {
  const {trunk, canopy, apples} = useMemo(() => {
    const t: THREE.Matrix4[] = [], c: THREE.Matrix4[] = [], a: THREE.Matrix4[] = [], m = new THREE.Matrix4();
    const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    ORCHARD.rows.forEach((z, r) => { for (let x = ORCHARD.x0 + (r % 2) * 1.7; x <= ORCHARD.x1; x += ORCHARD.step) {
      const k = x * 7 + r * 31, jx = (hash(k) - 0.5) * 0.8, jz = (hash(k + 1) - 0.5) * 0.8, s = 0.9 + hash(k + 2) * 0.35, X = x + jx, Z = z + jz;
      t.push(m.clone().compose(new THREE.Vector3(X, 0.65 * s, Z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)));
      c.push(m.clone().compose(new THREE.Vector3(X, 1.95 * s, Z), new THREE.Quaternion(), new THREE.Vector3(1.25 * s, 0.95 * s, 1.25 * s)));
      c.push(m.clone().compose(new THREE.Vector3(X + 0.45 * s, 1.6 * s, Z + 0.2 * s), new THREE.Quaternion(), new THREE.Vector3(0.85 * s, 0.7 * s, 0.85 * s)));
      for (let i = 0; i < 6; i++) { const th = hash(k + 5 + i) * 6.28, ph = 0.2 + hash(k + 9 + i) * 1.1;
        a.push(m.clone().compose(new THREE.Vector3(X + Math.cos(th) * 1.2 * s * Math.sin(ph), 1.95 * s + Math.cos(ph) * 0.8 * s - 0.2, Z + Math.sin(th) * 1.2 * s * Math.sin(ph)), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1))); }
    } });
    return {trunk: t, canopy: c, apples: a};
  }, []);
  const gT = useMemo(() => new THREE.CylinderGeometry(0.12, 0.18, 1.3, 8), []), gC = useMemo(() => new THREE.SphereGeometry(1, 12, 9), []), gA = useMemo(() => new THREE.SphereGeometry(0.1, 8, 6), []);
  return (<group>
    <Inst mats={trunk} geo={gT} mat={toon('#6a4426')} />
    <Inst mats={canopy} geo={gC} mat={toon('#4f9a3a')} />
    <Inst mats={apples} geo={gA} mat={toon('#d8302a')} shadow={false} />
  </group>);
};

// ---------- the single wooden water-station table (legs flush on y = 0) with jug, cups, egg bowl ----------
const WaterStation: React.FC = () => {
  const [x, , z] = TABLE_P, W = 1.7, D = 0.8, H = 0.9;
  return (<group position={[x, 0, z]}>
    <mesh position={[0, H - 0.04, 0]} material={toon('#a9794a')} castShadow receiveShadow><boxGeometry args={[W, 0.08, D]} /></mesh>
    {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <mesh key={sx + '_' + sz} position={[sx * (W / 2 - 0.08), (H - 0.08) / 2, sz * (D / 2 - 0.08)]} material={toon('#7a5230')} castShadow><boxGeometry args={[0.09, H - 0.08, 0.09]} /></mesh>))}
    <mesh position={[0, 0.3, 0]} material={toon('#7a5230')} castShadow><boxGeometry args={[W - 0.2, 0.05, 0.05]} /></mesh>{/* stretcher bar between the legs */}
    <mesh position={[-0.45, H + 0.2, 0]} material={toon('#c9d6e0')} castShadow><cylinderGeometry args={[0.15, 0.17, 0.4, 16]} /></mesh>{/* the one water jug */}
    {[0.1, 0.3].map((px) => <mesh key={px} position={[px, H + 0.06, 0.1]} material={toon('#e8e2d0')} castShadow><cylinderGeometry args={[0.045, 0.035, 0.12, 10]} /></mesh>)}
    <mesh position={[0, H + 0.62, -0.38]} material={toon('#f2e3c0')}><boxGeometry args={[0.9, 0.3, 0.02]} /></mesh>
  </group>);
};

// ---------- 1904 Olympic stadium finish banner (arch across the track) ----------
const FinishBanner: React.FC = () => {
  const {x0, x1, z, h} = BANNER, w = x1 - x0, cx = (x0 + x1) / 2;
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d')!;
    g.fillStyle = '#f4ecd2'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#1e3a8a'; g.lineWidth = 14; g.strokeRect(10, 10, 1004, 236);
    g.fillStyle = '#1e3a8a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 92px "Archivo Black", Impact, sans-serif'; g.fillText('1904 OLYMPIC STADIUM', 512, 100);
    g.fillStyle = '#b3262e'; g.font = '900 72px "Archivo Black", Impact, sans-serif'; g.fillText('FINISH', 512, 192);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }, []);
  return (<group>
    {[x0, x1].map((x) => <mesh key={x} position={[x, h / 2, z]} material={toon('#8a5a32')} castShadow receiveShadow><boxGeometry args={[0.22, h, 0.22]} /></mesh>)}
    <mesh position={[cx, h - 0.1, z]} material={toon('#8a5a32')} castShadow><boxGeometry args={[w + 0.3, 0.16, 0.2]} /></mesh>
    <mesh position={[cx, h - 0.95, z + 0.12]}><planeGeometry args={[w - 0.3, 1.5]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <mesh key={i} position={[x0 + 0.3 + i * ((w - 0.6) / 6), h + 0.12, z]} rotation={[0, 0, Math.PI]} material={toon(i % 2 ? '#b3262e' : '#f4ecd2')}><coneGeometry args={[0.14, 0.3, 4]} /></mesh>)}{/* bunting */}
  </group>);
};

// ---------- hidden dark-blue cat (#0A1128), rim-lit, background, never over the action ----------
const BlueCat: React.FC = () => { const c = '#0A1128'; const m = <meshStandardMaterial color={c} roughness={0.55} />; return (<group position={CAT_P} scale={1.5}>
  <mesh position={[0, 0.17, 0]} scale={[1, 0.85, 0.9]}><sphereGeometry args={[0.2, 16, 12]} />{m}</mesh>
  <mesh position={[0.17, 0.36, 0]}><sphereGeometry args={[0.12, 14, 10]} />{m}</mesh>
  {[0.05, -0.05].map((z) => <mesh key={z} position={[0.17, 0.5, z * 1.6]}><coneGeometry args={[0.04, 0.09, 4]} />{m}</mesh>)}
  <mesh position={[-0.2, 0.12, 0]} rotation={[0, 0, 1.0]}><capsuleGeometry args={[0.03, 0.3, 4, 8]} />{m}</mesh>
  {[0.05, -0.05].map((z) => <mesh key={'e' + z} position={[0.28, 0.38, z]}><sphereGeometry args={[0.014, 8, 6]} /><meshBasicMaterial color="#9fe870" /></mesh>)}
  <pointLight position={[0.2, 0.6, 0.7]} color="#7fa8ff" intensity={0.9} distance={2} decay={1.5} />
</group>); };

// wooden apple crate (flush on y = 0, seat top y 0.5) the napper sits on
const AppleCrate: React.FC<{p: V3}> = ({p}) => (<group position={[p[0], 0, p[2]]}>
  <mesh position={[0.3, 0.25, 0]} material={toon('#b88a5a')} castShadow receiveShadow><boxGeometry args={[0.5, 0.5, 0.6]} /></mesh>
  {[0.12, 0.25, 0.38].map((y) => <mesh key={y} position={[0.3, y, 0.305]} material={toon('#8a5a32')}><boxGeometry args={[0.52, 0.04, 0.02]} /></mesh>)}
</group>);
const Zzz: React.FC<{p: V3; f: number}> = ({p, f}) => {
  const tex = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#ffffff'; g.font = '900 54px "Archivo Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Z', 32, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, []);
  return (<group position={p}>{[0, 1, 2].map((i) => { const u = ((f + i * 20) % 60) / 60;
    return <mesh key={i} position={[u * 0.5, u * 0.7, 0.1]} scale={0.18 + i * 0.05}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={tex} transparent opacity={1 - u} depthWrite={false} toneMapped={false} /></mesh>; })}</group>);
};
const DustTrail: React.FC<{p: V3; f: number}> = ({p, f}) => (<group>{Array.from({length: 12}, (_, i) => { const u = ((f * 0.7 + i * 5) % 30) / 30;
  return <mesh key={i} position={[p[0] - 1.9 - u * 3.2, 0.25 + u * 0.9, p[2] + ((i % 3) - 1) * 0.45]} scale={1 + u * 3.5} material={toon('#d9bf92', {transparent: true, opacity: 0.5 * (1 - u), depthWrite: false})}><sphereGeometry args={[0.2, 8, 6]} /></mesh>; })}</group>);
// ---------- ~0:35 analogy: the broken ATHLETE lawnmower picture ----------
const RING_MAT = new THREE.MeshBasicMaterial({color: new THREE.Color('#ffb347'), transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false});
/** analogy: the "ATHLETE" mower (cord yanked by trainer 1) + trainer 2 pouring rat poison, then raw egg whites, into the tank. Lit by the cutaway's amber light. */
const AnalogyProp: React.FC<{f: number; st: Stage}> = ({f, st}) => {
  const k = analogyLevel(f, ANALOGY.from, ANALOGY.to), u = st.story.cord ?? 0, pour = st.story.pour, z = MOWER_P[2];
  const B: V3 = pour === 'egg' ? [-2.85, 1.85, z - 0.55] : [-2.77, 1.9, z - 0.55];
  return (<>
    <mesh position={[MOWER_P[0] - 0.7, 0.05, z]} rotation={[-Math.PI / 2, 0, 0]} material={RING_MAT} scale={[k, k, 1]}><circleGeometry args={[2.7, 44]} /></mesh>
    <AnalogyCutaway from={ANALOGY.from} to={ANALOGY.to} frame={f} position={[MOWER_P[0], 0.9, z]} accent="amber" stage={false}>
      <Lawnmower p={[0, -0.9, 0]} f={f} s={MOWER_S} ry={MOWER_RY} cord={u} />
    </AnalogyCutaway>
    {k > 0.9 && pour === 'poison' && <>
      <group position={B}><group rotation={[0, 0, 1.9]}><PoisonBottle p={[0, 0, 0]} s={1.3} f={f} /></group></group>
      <Stream a={[B[0] - 0.62, B[1] - 0.2, z - 0.55]} b={[-3.4, 1.4, z - 0.55]} f={f} kind="poison" />
    </>}
    {k > 0.9 && pour === 'egg' && <>
      <group position={B} rotation={[0, 0, 1.0]} scale={1.7}><EggBowl p={[0, 0, 0]} /></group>
      <Stream a={[B[0] - 0.38, B[1] - 0.17, z - 0.55]} b={[-3.37, 1.4, z - 0.55]} f={f} kind="egg" />
    </>}
  </>);
};

// ---------- frame 0 visual shock: oversized glowing RAT POISON bottle + brandy flask clutched at Hicks's chest ----------
const ShockProp: React.FC = () => (<group>
  <PoisonBottle p={[SHOCK_P[0] + 0.05, SHOCK_P[1] + 0.12, SHOCK_P[2]]} s={1.3} f={0} />
  <BrandyFlask p={[HERO_P[0] - 0.42, SHOCK_P[1] + 0.12, SHOCK_P[2] - 0.1]} s={1.4} ry={0.25} />
</group>);
const TH = makeThumbnail({...THUMB, prop: {...THUMB.prop, node: <ShockProp />}, badge: '1904'});

export const SetBefore: React.FC<P> = ({f, st}) => (<>
  <Sky /><Ground /><Fence /><Orchard /><WaterStation /><FinishBanner />
  <EggBowl p={BOWL_P} />
  {st.story.car && <PaceCar p={st.story.car} f={f} />}{st.story.dust && <DustTrail p={st.story.dust} f={f} />}
  <RottenApples p={APPLES_P} />
  {st.story.dogsP && st.story.dogsP.map((q, i) => <WildDog key={i} p={q} ry={Math.PI} f={f} phase={i * 1.3} />)}
  {st.story.held && <><PoisonBottle p={[st.story.held[0] + 0.27, st.story.held[1] + 0.25 + Math.abs(Math.sin(f * 0.2)) * 0.03, st.story.held[2] + 0.45]} s={1.3} f={f} /><BrandyFlask p={[st.story.held[0] - 0.42, st.story.held[1] + 0.25, st.story.held[2] + 0.35]} s={1.4} ry={0.25} /></>}
  {st.story.organizer && <><Clipboard position={[st.story.organizer[0] + 0.1, 0.95, st.story.organizer[2] + 0.5]} rotation={[0, -0.3, 0.1]} scale={1.5} /><Stopwatch p={[st.story.organizer[0] + 0.55, 1.2 + Math.sin(f * 0.15) * 0.02, st.story.organizer[2] + 0.45]} s={1.6} f={f} /></>}
  {st.story.crate && <AppleCrate p={st.story.crate} />}
  {st.story.zzz && <Zzz p={st.story.zzz} f={f} />}
  {st.story.medal && <GoldMedal p={MEDAL_P} f={f} s={1.4} />}
  {st.story.mile && <MileSign p={MILE_P} />}
  {st.story.claim !== undefined && <>
    <EaselBoard p={EASEL_P} />
    <RevokedStamp hitFrame={st.story.claim} frame={f} width={1.4} text="REVOKED" sub="· CHEATER ·" rotation={[0, 0, 0.18]} position={[EASEL_P[0], EASEL_FACE.y - 0.1, EASEL_P[2] + 0.0375 + 0.012]} />
  </>}
  {st.story.tape !== undefined && <FinishTape x={FINISH_X} z0={TRACK.z0} z1={TRACK.z1} cross={st.story.tape} f={f} />}
  {st.story.medalAt && <MedalDrape p={st.story.medalAt} f={f} s={0.85} />}
  {st.story.chaos && <>
    <PoisonBottle p={[FINAL_P[0] - 0.6, 0, FINAL_P[2] + 0.15]} s={1.2} f={f} />
    <BrandyFlask p={[FINAL_P[0] + 0.6, 0, FINAL_P[2] + 0.15]} s={1.3} ry={0.3} />
    <EggBowl p={[FINAL_P[0], 0, FINAL_P[2] + 0.5]} />
  </>}
  {st.story.thumb && <TH.Scene frame={f} />}
  {st.story.analogy && <AnalogyProp f={f} st={st} />}
  {st.story.cat && <BlueCat />}
</>);
export const SetAfter: React.FC<P> = () => null;

/** fever-dream heat haze after LIGHT_SHIFT: amber/magenta vignette that breathes + drifting shimmer bands (pure function of the frame, low alpha so faces stay clear) */
const HeatHaze: React.FC<{f: number}> = ({f}) => {
  if (f < LIGHT_SHIFT.frame) return null;
  const e = Math.min(1, (f - LIGHT_SHIFT.frame) / 12), br = 0.85 + 0.15 * Math.sin(f * 0.11);
  return (<AbsoluteFill style={{opacity: e, mixBlendMode: 'soft-light'}}>
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 52%, rgba(255,170,70,0) 34%, rgba(255,96,40,${0.55 * br}) 100%)`}} />
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,150,60,0.28), rgba(210,60,110,0.26))'}} />
    <AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,235,170,0.07) 0px, rgba(255,235,170,0.07) 9px, rgba(255,180,90,0) 22px, rgba(255,180,90,0) 36px)', backgroundPositionY: `${-f * 1.1}px`, backgroundPositionX: `${Math.sin(f * 0.2) * 6}px`}} />
  </AbsoluteFill>);
};
/** 2D overlay: "1904" badge on frame 0 (top safe zone) + pills + the post-turn heat haze. */
export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, width}) => (<AbsoluteFill style={{pointerEvents: 'none'}}>
  <TH.Badge f={f} width={width} />
  <HeatHaze f={f} />
  {f >= SHOT_START.s18 && f < SHOT_START.s19 && <NoxbitPillHUD label="LOST 8 LBS" state="fail" enterFrame={SHOT_START.s18} exitFrame={SHOT_START.s19} accent="amber" frame={f} />}
  {f >= SHOT_START.s03 && f < SHOT_START.s04 && <NoxbitPillHUD label="14 OF 32 FINISH" state="fail" enterFrame={SHOT_START.s03} exitFrame={SHOT_START.s04} accent="amber" frame={f} />}
  {f >= SHOT_START.s10 && f < SHOT_START.s11 && <NoxbitPillHUD label="FINISHED 9TH" state="pass" enterFrame={SHOT_START.s10} exitFrame={SHOT_START.s11} accent="amber" frame={f} />}
  {f >= ANALOGY.from && f < ANALOGY.to && <NoxbitPillHUD label="IT'S LIKE..." state="active" enterFrame={ANALOGY.from} exitFrame={ANALOGY.to} accent="amber" frame={f} />}
</AbsoluteFill>);
void THUMBNAIL;








