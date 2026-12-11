// STORY set for Short #4: only the set of the current shot is drawn (A rooftop suburb, AB factory under the lifted roof,
// C drafting room, D dentist), plus the story props of the current frame (stage.ts `story`) and the recon-camera overlay.
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {XRayCutaway, NoxbitPillHUD, StatBoard3D, type NoxbitPillHUDProps} from '../../engine/noxbit/NoxbitFX';
import {charPts, camAt, applyCam} from '../../engine/camera/camera';
import {BurlapFlap, Clipboard} from './env';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {shotAt} from '../../engine/core/clock';
import {RoofShell, RoofPlant, Suburb, Surroundings, Factory, FactoryShell, CutawayGround, DraftingRoom, DentistRoom} from './sets';
import {Feather, LawnPeel, BlueCat, FoldChair, ModelTable, ToyHouse, PottedPlant, paint, lazy, sph, LaundryBasket, RivetBench, RivetGun, Sparks} from './props';
import {A as PA, B as PB, LIFT, PEEL_P, CAT_P, HERO_TREE, CHAIR_ROWS, MODEL_P, MODEL_TOP, PLANT_P, PLANT_STAND, LAUNDRY_P, BOARD_P, RIVET_P} from './layout';
import {stage, type Stage, PANIC, SOLDIER_X, ROOF_Z} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '05_fake_suburb/voice.wav', bed: '05_fake_suburb/bed.wav'};
export const useSetData = () => ({});
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

const duskArt = () => paint(64, 256, (g) => { const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#3c4a9c'); v.addColorStop(0.35, '#c4809a'); v.addColorStop(0.5, '#ffc886'); v.addColorStop(1, '#8a6450'); g.fillStyle = v; g.fillRect(0, 0, 64, 256); });

/** the new toy house: in the art director's raised hand until "Recast", then it falls onto its spot on the model */
const DroppedToy: React.FC<{st: Stage; f: number; cam: THREE.Vector3}> = ({st, f, cam}) => {
  const toy = st.story.toy!, i = st.people.findIndex((p) => p.who === 'goldman'); if (i < 0) return null;
  const hand = charPts(st.people[i], f, cam, null).handR, toCam = cam.clone().sub(hand).setY(0).normalize();
  hand.addScaledVector(toCam, 0.09);
  const land = new THREE.Vector3(MODEL_P[0] + 0.52, MODEL_TOP - 0.002, MODEL_P[2] + 0.12), u = toy.held ? 0 : toy.drop;
  const q = hand.clone().lerp(land, u); q.y = hand.y + (land.y - hand.y) * u * u;
  return <ToyHouse p={[q.x, q.y, q.z]} s={1.25} wall="#f2b84a" />;
};
/** the riveter's gun (in the hand that reaches for the panel) and the sparks off the rivet line */
const Riveting: React.FC<{st: Stage; f: number; cam: THREE.Vector3}> = ({st, f, cam}) => {
  const i = st.people.findIndex((p) => p.who === 'shopper2'); if (i < 0) return null;
  const q = charPts(st.people[i], f, cam, null), hand = q.handR.x < q.handL.x ? q.handR : q.handL;
  const toCam = cam.clone().sub(hand).setY(0).normalize(); hand.addScaledVector(toCam, 0.05);
  const tip: [number, number, number] = [hand.x - 0.21, hand.y, hand.z];
  return <><RivetGun p={[hand.x, hand.y, hand.z]} yaw={-Math.PI / 2} />
    <Sparks p={tip} f={f} n={shotAt(f).name === 's09' ? 12 : 22} />
    <pointLight position={[tip[0], tip[1] + 0.1, tip[2] + 0.15]} intensity={0.5 + 0.5 * Math.abs(Math.sin(f * 1.7))} distance={2.4} decay={1.6} color="#ffc060" /></>;
};
/** s03: the clipboard in the soldier's hands, then flung up as they panic and left on the deck */
const Board: React.FC<{st: Stage; f: number; cam: THREE.Vector3}> = ({st, f, cam}) => {
  const lf = shotAt(f).lf, i = st.people.findIndex((p) => p.who === 'preacher'); if (i < 0) return null;
  if (lf < PANIC + 3) { const q = charPts(st.people[i], f, cam, null), mid = q.handL.clone().add(q.handR).multiplyScalar(0.5), toCam = cam.clone().sub(mid).setY(0).normalize(); mid.addScaledVector(toCam, 0.07);
    return <Clipboard p={[mid.x, mid.y + 0.06, mid.z]} r={[-0.15, Math.atan2(toCam.x, toCam.z), 0.08]} />; }
  const u = Math.min(1, (lf - PANIC - 3) / 26), y = (0.95 + 3.6 * u) * (1 - u) + 0.02 * u;
  return <Clipboard p={[PA.cx + SOLDIER_X + 0.15 + 0.85 * u, y, ROOF_Z + 0.2 + 0.55 * u]} r={[-0.15 - (Math.PI * 4 + Math.PI / 2 - 0.15) * u, 0.2, 0.08 + 1.2 * u]} />;
};
export const SetBefore: React.FC<P> = ({st, f, cam}) => {
  const S = st.story;
  return (<>
    {S.set === 'A' && <>
      <Surroundings sky={S.sky} />
      <RoofShell lawns={S.camo.lawns} streets={S.camo.streets} golden={S.sky === 'golden'} />
      {S.bare ? <RoofPlant /> : <Suburb camo={S.camo} treeBuild={S.treeBuild} laundry={S.laundry} sway={S.sway} fences={!S.chairs} heroTree={shotAt(f).name !== 's14'} />}
      {S.basket !== undefined && <LaundryBasket p={[LAUNDRY_P[0] + 0.85, 0.012, LAUNDRY_P[2] + 0.75]} n={S.basket} />}
      {S.peel !== undefined && <LawnPeel p={PEEL_P} ry={-0.78} open={S.peel} />}
      {S.flap && <BurlapFlap p={[PA.cx - 3.9, 0.012, 1.85]} ry={-0.35} />}
      {shotAt(f).name === 's03' && <Board st={st} f={f} cam={cam} />}
      {(S.feather ?? 0) > 0 && <Feather p={[HERO_TREE[0] - 0.35, 1.55, HERO_TREE[2] + 0.85]} t={S.feather!} s={2.3} />}
      {S.chairs && CHAIR_ROWS.z.map((z) => CHAIR_ROWS.x.map((x) => <FoldChair key={x + ':' + z} p={[x, 0.014, z]} />))}
    </>}
    {S.set === 'AB' && <>
      {/* evening sky around the cutaway, then the factory, then the same roof lifted on top of it as the see-through shell */}
      <mesh geometry={sph} position={[PB.cx, 0, 0]} scale={120} renderOrder={-1}><meshBasicMaterial map={lazy('dusk', duskArt)} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      <CutawayGround />
      {/* s09 opens bright: a cool sky wash over the wide cutaway that eases off as the camera dives in */}
      {shotAt(f).name === 's09' && <hemisphereLight args={['#eef4ff', '#a08c74', 0.25 + 1.35 * (1 - Math.max(0, Math.min(1, (shotAt(f).lf - 24) / 30)))]} />}
      <Factory />
      <XRayCutaway revealFrame={S.xray ?? 0} frame={f} accent="amber"><FactoryShell /><group position={LIFT}><RoofShell golden={shotAt(f).name === 's13'} /></group></XRayCutaway>
      <group position={LIFT}><Suburb /></group>
      <RivetBench p={RIVET_P} plan={shotAt(f).name === 's09'} />
      <Riveting st={st} f={f} cam={cam} />
      {shotAt(f).name === 's09' && <StatBoard3D title="B-17s built" counter={{to: 6981, caption: 'at Plant 2'}} revealFrame={Math.round(T('s09', '6,981') * 30)} durationInFrames={40} frame={f} position={BOARD_P} width={2.2} legHeight={0.95} mount="legs" />}
    </>}
    {S.set === 'C' && <>
      <DraftingRoom />
      <ModelTable p={MODEL_P} top={MODEL_TOP} toy={S.toy?.n ?? 6} />
      {S.toy && <DroppedToy st={st} f={f} cam={cam} />}
    </>}
    {S.set === 'D' && <>
      <DentistRoom />
      <PottedPlant p={PLANT_P} stand={PLANT_STAND} flick={S.flick} tag={S.tag} />
      {S.cat && <BlueCat p={CAT_P} ry={0.35} s={0.56} />}
    </>}
  </>);
};
export const SetAfter: React.FC<P> = () => null;

/** NoxbitPillHUD status pills (voice clock = staging clock in this video) */
const fa = (sec: number) => Math.round(sec * 30);
const pillAt = (f: number): NoxbitPillHUDProps | null => {
  const n = shotAt(f).name, S = (k: keyof typeof R) => fa(R[k]);
  const steps = {total: 3 as const, atFrames: [S('s05') + 6, S('s06'), S('s07')], title: 'camo'};
  switch (n) {
    case 's01': return {label: 'Lawn corner: loose', state: 'active', accent: 'amber', enterFrame: fa(T('s01', 'sitting')), exitFrame: S('s02') - 8};
    case 's02': return {label: 'Seattle · 1942', state: 'active', accent: 'cyan', enterFrame: fa(T('s02', '1942')), exitFrame: S('s03') - 6};
    case 's03': { const v = fa(T('s03', 'see')); return {label: 'Aerial scan: factory', state: f < v ? 'active' : 'fail', accent: 'cyan', enterFrame: S('s03') + 13, stateFrame: v, exitFrame: S('s04') - 5}; }
    case 's04': { const no = fa(T('s04', 'erase')), yes = fa(T('s04', 'Recast'));
      return f < yes ? {label: 'Plan: erase it', state: f < no ? 'active' : 'fail', enterFrame: fa(T('s04', 'plan')), stateFrame: no}
        : {label: 'Plan: recast it', state: 'pass', enterFrame: fa(T('s04', 'plan')), stateFrame: yes, exitFrame: S('s05') - 5}; }
    case 's05': return {label: 'Streets', state: 'active', enterFrame: S('s05') + 6, steps};
    case 's06': return {label: 'Houses', state: 'active', enterFrame: S('s05') + 6, stateFrame: S('s06'), steps};
    case 's07': { const done = fa(T('s07', 'feathers')); return {label: 'Trees', state: f < done ? 'active' : 'pass', enterFrame: S('s05') + 6, stateFrame: f < done ? S('s07') : done, steps, exitFrame: S('s08') - 8}; }
    case 's08': { const v = fa(T('s08', 'fake')); return {label: f < v ? 'Chore: laundry' : 'Chore: 100% fake', state: f < v ? 'active' : 'pass', enterFrame: fa(T('s08', 'laundry')), stateFrame: v, exitFrame: S('s09') - 6}; }
    case 's09': return {label: '30,000 workers', state: 'active', accent: 'amber', enterFrame: fa(T('s09', '30,000')), exitFrame: fa(T('s09', 'plant')) - 8};
    case 's10': return {label: 'Burlap: convincing?', state: 'active', enterFrame: fa(T('s10', 'burlap')), exitFrame: S('s11') - 5};
    case 's11': { const q = fa(T('s11', 'quits')); return {label: f < q ? 'Brain: checking' : 'Brain: check skipped', state: f < q ? 'active' : 'fail', accent: 'cyan', enterFrame: fa(T('s11', 'brain')), stateFrame: q, exitFrame: S('s12') - 5}; }
    case 's12': { const v = fa(T('s12', 'Neighborhood')); return {label: f < v ? 'Aerial scan' : 'Aerial scan: suburb', state: f < v ? 'active' : 'pass', accent: 'cyan', enterFrame: S('s12') + 6, stateFrame: v, exitFrame: S('s13') - 5,
      steps: {total: 3, atFrames: [fa(T('s12', 'roofs')), fa(T('s12', 'lawns')), fa(T('s12', 'streets'))], title: 'check'}}; }
    case 's13': { const v = fa(T('s13', 'boring')); return {label: f < v ? 'Camouflage' : 'Boring = invisible', state: f < v ? 'active' : 'pass', enterFrame: S('s13') + 8, stateFrame: v, exitFrame: S('s14') - 5}; }
    case 's14': { const v = fa(T('s14', 'Never')); return {label: f < v ? 'Enemy bombers?' : 'Enemy bombers: 0', state: f < v ? 'active' : 'pass', accent: 'cyan', enterFrame: fa(T('s14', 'enemy')), stateFrame: v, exitFrame: S('s15') - 5}; }
    case 's15': return {label: 'Tickets sold: 0', state: 'fail', enterFrame: fa(T('s15', 'Zero'))};
    default: return null;
  }
};
/** s11 thought stamp: the brain files it as "PLANT" and slams the folder shut */
const Stamp: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  if (shotAt(f).name !== 's11') return null;
  const at = Math.round(T('s11', 'plant', 2) * 30), out = Math.round(T('s11', 'quits') * 30) - 4;
  if (f < at || f >= out) return null;
  const k = width / 1080, u = Math.min(1, (f - at) / 5), s = 1 + 0.9 * (1 - u) * (1 - u);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top: height * 0.215, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
        <div style={{transform: `rotate(-7deg) scale(${s})`, opacity: 0.35 + 0.65 * u, fontFamily: '"Archivo Black", Impact, sans-serif', fontSize: 120 * k, lineHeight: 1, color: '#176b3a', background: 'rgba(244,250,236,.95)', border: `${12 * k}px double #176b3a`, borderRadius: 22 * k, padding: `${22 * k}px ${46 * k}px`}}>{'“PLANT” ✓'}</div>
      </div>
    </AbsoluteFill>
  );
};
/** recon-camera frame (2D): corner brackets, grid ticks and a reticle that snaps onto the middle of the picture */
export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, width, height}) => {
  const pill = pillAt(f);
  return <><Recon f={f} width={width} height={height} /><Stamp f={f} width={width} height={height} />{pill && <NoxbitPillHUD {...pill} frame={f} />}</>;
};
const R12 = R.s12;
const Recon: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  const st = stage(f), rc = st.story.recon;
  if (!rc) return null;
  const k = width / 1080, lf = shotAt(f).lf, t = Math.max(0, Math.min(1, (lf - rc.at) / 8)), e = 1 - (1 - t) * (1 - t);
  const col = rc.tint === 'fail' ? '#ff6b6b' : '#38bdf8', ink = 'rgba(244,247,255,.92)';
  let R = (260 - 100 * e) * k, cx = width / 2, cy = height * 0.45;
  if (rc.lock) {            // locked onto world points: project them through this frame's camera
    const c = camAt(f / 30), cam = new THREE.PerspectiveCamera(c.fov, width / height, 0.05, 450); applyCam(cam, c);
    const px = rc.lock.map((w) => { const v = new THREE.Vector3(w[0], 1.0, w[2]).project(cam); return [(v.x + 1) / 2 * width, (1 - v.y) / 2 * height]; });
    cx = (px[0][0] + px[1][0]) / 2; cy = (px[0][1] + px[1][1]) / 2;
    const span = Math.min(440 * k, Math.max(150 * k, Math.hypot(px[1][0] - px[0][0], px[1][1] - px[0][1]) * 0.74));
    R = span * (1.7 - 0.7 * e);
  } else if (shotAt(f).name === 's12') {   // the scope hunts: roofs, lawns, streets, then settles on the verdict
    const at = (w: string) => Math.round((T('s12', w) - R12) * 30), path: [number, number, number][] = [[0, 0.62, 0.32], [at('roofs'), 0.33, 0.38], [at('lawns'), 0.67, 0.52], [at('streets'), 0.38, 0.57], [rc.at, 0.5, 0.45]];
    let n = 0; while (n + 1 < path.length && path[n + 1][0] <= lf) n++;
    const a = path[Math.max(0, n - 1)], b = path[n], u = n ? Math.min(1, (lf - b[0]) / 9) : 1, q = u * u * (3 - 2 * u), drift = lf < rc.at ? 1 : 0;
    cx = width * (a[1] + (b[1] - a[1]) * q + drift * 0.012 * Math.sin(lf / 7)); cy = height * (a[2] + (b[2] - a[2]) * q + drift * 0.008 * Math.cos(lf / 9));
  }
  const corner = (x: number, y: number, sx: number, sy: number) => <path key={x + ':' + y} d={`M${x} ${y + sy * 90 * k}V${y}H${x + sx * 90 * k}`} fill="none" stroke={ink} strokeWidth={9 * k} />;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width={width} height={height}>
        {corner(60 * k, 90 * k, 1, 1)}{corner(width - 60 * k, 90 * k, -1, 1)}{corner(60 * k, height - 90 * k, 1, -1)}{corner(width - 60 * k, height - 90 * k, -1, -1)}
        {Array.from({length: 9}, (_, i) => <g key={i}><path d={`M${60 * k} ${height * (0.14 + i * 0.09)}h${28 * k}`} stroke={ink} strokeWidth={4 * k} /><path d={`M${width - 60 * k} ${height * (0.14 + i * 0.09)}h${-28 * k}`} stroke={ink} strokeWidth={4 * k} /></g>)}
        {(!rc.lock || lf >= rc.at) && <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(8,16,30,.55)" strokeWidth={15 * k} />}
        <g opacity={rc.lock ? (lf < rc.at ? 0 : 1) : 0.82 + 0.18 * e} stroke={col} strokeWidth={8 * k} fill="none">
          <circle cx={cx} cy={cy} r={R} />
          {[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => <path key={x + ':' + y} d={`M${cx + x * R * 0.72} ${cy + y * R * 0.72}L${cx + x * R * 1.35} ${cy + y * R * 1.35}`} />)}
          <circle cx={cx} cy={cy} r={7 * k} fill={col} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

