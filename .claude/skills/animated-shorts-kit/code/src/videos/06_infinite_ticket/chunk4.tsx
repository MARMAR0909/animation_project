// STORY props for Short #5, s09-s12 (cold-blue half): mileage / cost odometer, the towering 2008 loss bill and flip calendar,
// the golden goose, the pass stand + REVOKED stamp, the pass in Steve's hands, and the lone gate spotlight.
// Every pose is a pure function of the frame. Everything stands on the floor, hangs from the ceiling or is held.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lazy, paint, label, flat, textured, B, brassM, chromeM, seeded} from '../03_dollar_coin/props';
import {charPts} from '../../engine/camera/camera';
import type {V3} from '../../engine/core/clock';
import {GoldPass, Glow} from './props';
import {AZ, ODO_P, ODO_Y, BILL_P, BILL_W, BILL_H, CAL_P, GOOSE_P, GOOSE_TOP, STAND_P, STAND_Y, VPASS_W, SOLO_P, HQ} from './layout';
import {CUES} from './timeline';
import {STEVE} from './cast';
import {SNAP, MILES_FROM, MILES_TO, COST_FROM, COST_TO, BILL_TO, TOTAL_HIT, SNATCH, PLANTED} from './timing4';
import type {Stage} from './stage';

const cyl = new THREE.CylinderGeometry(1, 1, 1, 28), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(1, 24, 16);
const cone = new THREE.ConeGeometry(1, 1, 18), ringG = new THREE.RingGeometry(0.86, 1, 48), circ = new THREE.CircleGeometry(1, 48);
const beam = new THREE.CylinderGeometry(0.16, 1, 1, 40, 1, true);
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const unlit = (k: string, color: THREE.ColorRepresentation, o: THREE.MeshBasicMaterialParameters = {}) => lazy(k, () => new THREE.MeshBasicMaterial({color, ...o}));
const commas = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const YAW = AZ * Math.PI / 180;

/** ceiling-style cold fluorescent fill used by every cold set */
export const ColdLights: React.FC<{p: V3; q: V3; k?: number}> = ({p, q, k = 1}) => (<>
  <pointLight position={p} color="#e4eeff" intensity={1.5 * k} distance={7} decay={1.4} />
  <pointLight position={q} color="#3f6dff" intensity={2.6 * k} distance={5} decay={1.5} />
</>);

// ====================================================================================================================
// s09 ODOMETER
// ====================================================================================================================
const odoDraw = (g: CanvasRenderingContext2D, miles: number, cost: number, costOn: boolean) => {
  g.fillStyle = '#0b1730'; g.fillRect(0, 0, 640, 520);
  g.strokeStyle = '#8fc0ff'; g.lineWidth = 12; g.strokeRect(10, 10, 620, 500);
  label(g, 'MILES LOGGED', 320, 74, 52, '#bcd8ff', 560);
  g.fillStyle = '#02060f'; g.fillRect(34, 120, 572, 130);
  label(g, commas(miles), 320, 188, 104, '#e9f6ff', 540);
  g.fillStyle = 'rgba(143,192,255,.35)'; g.fillRect(34, 276, 572, 5);
  label(g, 'COST TO AIRLINE', 320, 330, 48, costOn ? '#ffb2a8' : '#5f7396', 560);
  g.fillStyle = '#02060f'; g.fillRect(34, 372, 572, 114);
  label(g, costOn ? '$' + commas(cost) : '$ - - -', 320, 432, 92, costOn ? '#ff5a46' : '#5f7396', 540);
};
export const Odometer: React.FC<{f: number}> = ({f}) => {
  const {cv, tex, mat} = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 520;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return {cv, tex, mat: new THREE.MeshBasicMaterial({map: tex, color: new THREE.Color(1.05, 1.05, 1.05)})};
  }, []);
  const um = cl((f - MILES_FROM) / (MILES_TO - MILES_FROM)), uc = cl((f - COST_FROM) / (COST_TO - COST_FROM));
  odoDraw(cv.getContext('2d')!, 1e7 * (1 - Math.pow(1 - um, 2.4)), 21e6 * Math.pow(uc, 1.25), f >= COST_FROM);
  tex.needsUpdate = true;
  const body = flat('odBody', '#2c3e5e'), steel = chromeM();
  const pop = f >= MILES_TO ? 1 + 0.07 * Math.exp(-(f - MILES_TO) / 4) : 1;
  const w = 0.56, h = w * 520 / 640, bottom = ODO_Y - h / 2;
  return (<group position={ODO_P} rotation={[0, YAW - 0.12, 0]}>
    {/* weighted base on the floor, two posts up into the cabinet */}
    <B m={body} p={[0, 0.02, -0.02]} s={[0.5, 0.04, 0.26]} />
    {[-0.18, 0.18].map((x) => <B key={x} m={steel} p={[x, (bottom + 0.04) / 2, -0.03]} s={[0.035, bottom - 0.02, 0.035]} />)}
    <group position={[0, ODO_Y, 0]} scale={pop}>
      <B m={body} p={[0, 0, -0.03]} s={[w + 0.05, h + 0.05, 0.055]} />
      <mesh geometry={plane} material={mat} position={[0, 0, 0.001]} scale={[w, h, 1]} />
    </group>
    <pointLight position={[0, ODO_Y, 0.35]} color={f >= COST_FROM ? '#ff7a68' : '#8fc0ff'} intensity={f >= SNAP ? 0.35 : 0} distance={1.6} decay={1.6} />
  </group>);
};

// ====================================================================================================================
// s10 2008 HQ
// ====================================================================================================================
const billArt = () => paint(512, 1100, (g) => {
  g.fillStyle = '#eef3fb'; g.fillRect(0, 0, 512, 1100);
  g.fillStyle = '#13294d'; g.fillRect(0, 0, 512, 150); label(g, 'LOSS LEDGER', 256, 58, 62, '#ffffff', 470); label(g, 'AAIRPASS  ·  ONE HOLDER', 256, 118, 34, '#a9c8f5', 470);
  g.strokeStyle = 'rgba(20,40,80,.28)'; g.lineWidth = 3; for (let y = 236; y < 1080; y += 62) { g.beginPath(); g.moveTo(26, y); g.lineTo(486, y); g.stroke(); }
  label(g, 'FLIGHTS ....... 10,000+', 256, 204, 36, '#1c2b46', 460); label(g, 'MILES ..... 10,000,000', 256, 266, 36, '#1c2b46', 460); label(g, 'COMPANION SEATS ... ∞', 256, 328, 36, '#1c2b46', 460);
  const rnd = seeded(2008); g.fillStyle = '#56688a';
  for (let y = 702; y < 1040; y += 62) { g.fillRect(40, y - 8, 130 + rnd() * 130, 12); g.fillStyle = '#b2231c'; g.fillRect(360, y - 8, 70 + rnd() * 50, 12); g.fillStyle = '#56688a'; }
  g.beginPath(); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 1100 - ((x / 32) % 2) * 22); g.lineTo(512, 1100); g.lineTo(0, 1100); g.closePath(); g.fillStyle = '#8b9bb8'; g.fill();
});
const totalArt = () => paint(1024, 440, (g) => {
  g.clearRect(0, 0, 1024, 440); g.fillStyle = '#c4160c'; g.fillRect(8, 8, 1008, 424); g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.strokeRect(34, 34, 956, 372);
  label(g, 'TOTAL LOSS', 512, 120, 90, '#ffe3df', 880); label(g, '$21,000,000', 512, 292, 190, '#ffffff', 930);
});
const yearArt = (y: string, c: string) => () => paint(384, 384, (g) => {
  g.fillStyle = '#f4f7fd'; g.fillRect(0, 0, 384, 384); g.fillStyle = c; g.fillRect(0, 0, 384, 104); label(g, 'FISCAL YEAR', 192, 58, 44, '#ffffff', 340);
  label(g, y, 192, 246, 150, '#13294d', 350); g.strokeStyle = c; g.lineWidth = 12; g.strokeRect(6, 6, 372, 372);
});
/** the towering bill: steel stand with a weighted base, a roller on top, the paper unrolling down to the floor */
const LossBill: React.FC<{f: number}> = ({f}) => {
  const paper = useMemo(() => new THREE.MeshBasicMaterial({map: billArt(), color: new THREE.Color(0.9, 0.93, 0.98)}), []);
  const total = lazy('s10total', () => new THREE.MeshBasicMaterial({map: totalArt(), transparent: true, depthWrite: false}));
  const steel = chromeM(), base = flat('s10base', '#27344e'), roll = flat('s10roll', '#dfe7f4');
  const r = 0.3 + 0.7 * sm((f - CUES.bill21M + 2) / (BILL_TO - CUES.bill21M + 2));
  const top = BILL_H, foot = 0.07, full = top - foot, h = full * r;
  paper.map!.repeat.set(1, r); paper.map!.offset.set(0, 1 - r);
  const d = f - TOTAL_HIT, s = d >= 0 ? 1 + 0.55 * Math.exp(-d / 2.5) : 0;
  return (<group position={BILL_P}>
    <B m={base} p={[0, 0.025, -0.06]} s={[BILL_W + 0.34, 0.05, 0.42]} />
    {[-1, 1].map((k) => <B key={k} m={steel} g={cyl} p={[k * (BILL_W / 2 + 0.09), (top + 0.05) / 2, -0.06]} s={[0.025, top + 0.05, 0.025]} />)}
    <B m={steel} g={cyl} p={[0, top + 0.04, -0.045]} r={[0, 0, Math.PI / 2]} s={[0.055, BILL_W + 0.22, 0.055]} />
    <mesh geometry={plane} material={paper} position={[0, top - h / 2, 0.012]} scale={[BILL_W, h, 1]} />
    <B m={roll} g={cyl} p={[0, top - h, 0.012]} r={[0, 0, Math.PI / 2]} s={[0.04, BILL_W + 0.02, 0.04]} sh={false} />
    {d >= 0 && <mesh geometry={plane} material={total} position={[0, 1.22, 0.058]} rotation={[0, 0, 0.035]} scale={[(BILL_W + 0.1) * s, (BILL_W + 0.1) * 0.43 * s, 1]} renderOrder={3} />}
    <pointLight position={[0, 1.35, 0.55]} color={d >= 0 ? '#ff8070' : '#cfe4ff'} intensity={d >= 0 ? 0.25 + 0.9 * Math.exp(-d / 6) : 0.2} distance={2.2} decay={1.6} />
  </group>);
};
/** flip calendar on an easel: the 2007 leaf swings up and over on the word "2008" */
const FlipCalendar: React.FC<{f: number}> = ({f}) => {
  const next = textured('s10y8', yearArt('2008', '#c4160c'), {emissive: '#1a2234'}), old = textured('s10y7', yearArt('2007', '#2c4a7a'), {emissive: '#1a2234'});
  const u = sm((f - CUES.year2008 + 3) / 11), ring = chromeM(), w = 0.5, h = 0.5;
  const y = 1.7, wood = flat('s10wood', '#27344e');
  return (<group position={CAL_P} rotation={[0, -0.1, 0]}>
    <B m={wood} p={[0, 0.02, -0.04]} s={[0.44, 0.04, 0.3]} />
    <B m={ring} g={cyl} p={[0, (y - h / 2) / 2, -0.05]} s={[0.025, y - h / 2, 0.025]} />
    <group position={[0, y, 0]}>
    <B m={wood} p={[0, 0, -0.025]} s={[w + 0.06, h + 0.06, 0.04]} />
    <mesh geometry={plane} material={next} position={[0, 0, 0.001]} scale={[w, h, 1]} />
    {u < 0.999 && <group position={[0, h / 2, 0.03]} rotation={[-u * 2.75, 0, 0]}>
      <mesh geometry={plane} material={old} position={[0, -h / 2, 0.002]} scale={[w, h, 1]} />
    </group>}
    {[-0.14, 0.14].map((x) => <B key={x} m={ring} g={cyl} p={[x, h / 2 + 0.005, 0.035]} r={[0, 0, Math.PI / 2]} s={[0.02, 0.025, 0.02]} sh={false} />)}
    </group>
  </group>);
};
export const WarRoom: React.FC<{f: number}> = ({f}) => (<>
  <LossBill f={f} />
  <FlipCalendar f={f} />
  <ColdLights p={[BILL_P[0] - 0.8, 2.3, 7.8]} q={[BILL_P[0] + 1.7, 1.8, 4.0]} />
</>);

// ====================================================================================================================
// s11 GOLDEN GOOSE
// ====================================================================================================================
const plaqueArt = () => paint(512, 200, (g) => { g.fillStyle = '#13294d'; g.fillRect(0, 0, 512, 200); g.strokeStyle = '#f2c230'; g.lineWidth = 10; g.strokeRect(8, 8, 496, 184); label(g, 'GOLDEN GOOSE', 256, 76, 58, '#ffe58a', 460); label(g, 'EATS: PROFITS', 256, 148, 40, '#ffffff', 440); });
const noteArt = () => paint(256, 120, (g) => { g.fillStyle = '#7fd08a'; g.fillRect(0, 0, 256, 120); g.strokeStyle = '#1d5c34'; g.lineWidth = 9; g.strokeRect(8, 8, 240, 104); g.beginPath(); g.arc(128, 60, 36, 0, 7); g.stroke(); label(g, '$', 128, 63, 58, '#1d5c34', 60); });
export const Goose: React.FC<{f: number}> = ({f}) => {
  const gold = flat('gsGold', '#ffc414'), goldD = flat('gsGoldD', '#d98f06'), beakM = flat('gsBeak', '#f2661c'), eye = unlit('gsEye', '#140d06'), glint = unlit('gsGlint', '#ffffff');
  const wood = flat('gsPlinth', '#1d3158'), cap = brassM(), cover = flat('gsCover', '#7a2630'), paper = flat('gsPaper', '#e8eef8');
  const plaque = textured('gsPlaque', plaqueArt, {emissive: '#0a1426'});
  const note = lazy('gsNote', () => new THREE.MeshBasicMaterial({map: noteArt(), side: THREE.DoubleSide, color: new THREE.Color(0.95, 0.95, 0.95)}));
  const t = f - CUES.goldenGoose, GAP = 9, N = 6, FLY = 15;
  let gulp = 0; for (let i = 0; i < N; i++) { const d = t - i * GAP - FLY - 2; if (d >= 0) gulp += Math.exp(-d / 3) * Math.cos(d * 0.7); }
  const fat = 1 + 0.18 * cl((t - FLY) / (N * GAP)) + 0.05 * gulp, bob = 0.05 * Math.sin(t / 5);
  const y = GOOSE_TOP, head: V3 = [0.2, y + 0.55 + bob * 0.3, 0.04], mouth: V3 = [head[0] + 0.15, head[1] - 0.01, head[2] + 0.02];
  return (<group position={GOOSE_P}>
    {/* plinth on the floor, brass cap, two bound ledgers, plaque */}
    <B m={cap} p={[0, 0.02, 0]} s={[0.58, 0.04, 0.46]} />
    <B m={wood} p={[0, (y - 0.14) / 2 + 0.02, 0]} s={[0.5, y - 0.14, 0.38]} />
    <mesh geometry={plane} material={plaque} position={[0, 0.2, 0.196]} scale={[0.43, 0.17, 1]} />
    <B m={cap} p={[0, y - 0.09, 0]} s={[0.58, 0.035, 0.46]} />
    {[[y - 0.052, 0.56, 0.42], [y - 0.014, 0.5, 0.38]].map(([yy, w, d]) => <group key={yy} position={[0, yy, 0]}><B m={cover} s={[w, 0.036, d]} /><B m={paper} p={[0.008, 0, 0.008]} s={[w - 0.006, 0.022, d - 0.006]} sh={false} /></group>)}
    {/* legs and webbed feet standing on the top ledger */}
    {[-0.07, 0.06].map((x) => <group key={x} position={[x, y + 0.004, 0.04]}><B m={beakM} p={[0.025, 0.012, 0.01]} s={[0.095, 0.018, 0.07]} /><B m={beakM} g={cyl} p={[0, 0.07, 0]} s={[0.014, 0.12, 0.014]} /></group>)}
    {/* body, tail, wing, neck, head */}
    <B m={gold} g={sph} p={[-0.04, y + 0.22, 0]} s={[0.21 * fat, 0.14 * fat, 0.15 * fat]} />
    <B m={gold} g={cone} p={[-0.26, y + 0.29, 0]} r={[0, 0, 1.0]} s={[0.07, 0.15, 0.08]} />
    <B m={goldD} g={sph} p={[-0.08, y + 0.24, 0.135 * fat]} r={[0, 0, -0.2 + 0.12 * Math.max(0, gulp)]} s={[0.14, 0.075, 0.03]} />
    <B m={gold} g={cyl} p={[0.135, y + 0.37, 0.025]} r={[0, 0, -0.34]} s={[0.047, 0.3, 0.047]} />
    <B m={gold} g={sph} p={head} s={[0.085, 0.074, 0.07]} />
    <B m={beakM} g={cone} p={[head[0] + 0.105, head[1] + 0.002, head[2]]} r={[0, 0, -Math.PI / 2 + 0.1]} s={[0.026, 0.085, 0.034]} />
    <B m={beakM} g={cone} p={[head[0] + 0.095, head[1] - 0.026 - 0.016 * Math.max(0, gulp), head[2]]} r={[0, 0, -Math.PI / 2 - 0.2 - 0.25 * Math.max(0, gulp)]} s={[0.014, 0.065, 0.026]} />
    <B m={eye} g={sph} p={[head[0] + 0.035, head[1] + 0.022, head[2] + 0.064]} s={[0.013, 0.016, 0.008]} sh={false} />
    <B m={glint} g={sph} p={[head[0] + 0.039, head[1] + 0.027, head[2] + 0.072]} s={[0.004, 0.004, 0.003]} sh={false} />
    {/* two golden eggs on the ledger */}
    {[[0.19, 0.13], [-0.2, 0.14]].map(([x, z]) => <B key={x} m={gold} g={sph} p={[x, y + 0.05, z]} s={[0.036, 0.047, 0.036]} />)}
    {/* the airline's cash flutters straight down its beak */}
    {Array.from({length: N}, (_, i) => { const u = (t - i * GAP) / FLY; if (u <= 0 || u >= 1) return null;
      const from: V3 = [0.7 - (i % 2) * 0.14, 1.34 + (i % 3) * 0.1, 0.24];
      const p = mix3(from, mouth, u * u); p[1] += 0.14 * Math.sin(Math.PI * u);
      const k = 1 - 0.8 * cl((u - 0.7) / 0.3);
      return <mesh key={i} geometry={plane} material={note} position={p} rotation={[0.5 * Math.sin(u * 9 + i), 0.4 * Math.cos(u * 7), 0.6 * Math.sin(u * 8 + i * 2)]} scale={[0.17 * k, 0.08 * k, 1]} />; })}
    <Glow k="gsHalo" p={[0, y + 0.3, -0.2]} s={1.15} a={0.2 + 0.1 * Math.max(0, gulp)} />
    <Glow k="gsRays" p={[0, y + 0.3, -0.23]} s={1.6} a={0.14} rays={t * 0.012} />
    <pointLight position={[0.15, y + 0.55, 0.55]} color="#ffd36a" intensity={0.45} distance={1.8} decay={1.5} />
  </group>);
};

// ====================================================================================================================
// s11-s12 THE VOIDED PASS
// ====================================================================================================================
const revokedArt = () => paint(640, 280, (g) => {
  g.clearRect(0, 0, 640, 280); g.fillStyle = 'rgba(255,244,240,.93)'; g.fillRect(8, 8, 624, 264);
  g.strokeStyle = '#c4160c'; g.lineWidth = 20; g.strokeRect(18, 18, 604, 244); g.lineWidth = 6; g.strokeRect(44, 44, 552, 192);
  label(g, 'REVOKED', 320, 122, 118, '#c4160c', 520); label(g, '· PASS VOID ·', 320, 204, 46, '#c4160c', 480);
});
const revokedM = () => lazy('rvMark', () => new THREE.MeshBasicMaterial({map: revokedArt(), transparent: true, depthWrite: false, color: new THREE.Color(1.05, 1.05, 1.05)}));
/** the AAirpass, with the REVOKED impression across it once `voided` (grow = extra size right after the hit) */
export const VoidPass: React.FC<{w: number; voided: boolean; grow?: number}> = ({w, voided, grow = 0}) => (<group>
  <GoldPass w={w} />
  {voided && <mesh geometry={plane} material={revokedM()} position={[0, -w * 0.035, 0.0135]} rotation={[0, 0, 0.19]} scale={[w * 0.97 * (1 + grow), w * 0.43 * (1 + grow), 1]} renderOrder={3} />}
</group>);
type HandP = {f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]};
/** s11: the pass is in Steve's hand, gets snatched, is clipped upright on the podium and stamped.
 *  s12: he holds the voided pass in both hands. Hand positions come from the pose solver the characters are drawn with. */
export const ColdPass: React.FC<HandP & {solo: boolean}> = ({f, st, cam, vel, solo}) => {
  const i = st.people.findIndex((p) => p.who === STEVE); if (i < 0) return null;
  const q = charPts(st.people[i], f, cam, vel[i]);
  const nearer = (v: THREE.Vector3, d: number): V3 => { const n = v.clone().addScaledVector(cam.clone().sub(v).normalize(), d); return [n.x, n.y, n.z]; };
  const yawTo = (p: V3) => Math.atan2(cam.x - p[0], cam.z - p[2]);
  if (solo) {
    const mid = q.handL.clone().lerp(q.handR, 0.5).add(new THREE.Vector3(0, 0.035, 0)), p = nearer(mid, 0.13);
    const pitch = -Math.atan2(cam.y - p[1], Math.hypot(cam.x - p[0], cam.z - p[2])) * 0.75;
    return (<group position={p} rotation={[pitch, yawTo(p), -0.06, 'YXZ']}><VoidPass w={0.36} voided /></group>);
  }
  const seat: V3 = [STAND_P[0], STAND_Y, STAND_P[2]];
  // gripped by its left edge: just behind the hand card, so his own hand closes over it
  const side = new THREE.Vector3(cam.z - q.handR.z, 0, q.handR.x - cam.x).normalize();   // screen right at the hand
  const held = nearer(q.handR.clone().addScaledVector(side, 0.12).add(new THREE.Vector3(0, 0.026, 0)), -0.025);
  const u = sm((f - SNATCH) / (PLANTED - SNATCH)), p = mix3(held, seat, u); p[1] += 0.24 * Math.sin(Math.PI * u);
  const d = f - CUES.passVoided, w = 0.24 + (VPASS_W - 0.24) * u;
  const knock = d >= 0 ? 0.03 * Math.exp(-d / 3) * Math.cos(d * 1.3) : 0;
  return (<group position={[p[0], p[1], p[2] - knock]} rotation={[-knock * 4, yawTo(p) * (1 - u), -0.12 * (1 - u) + Math.PI * 2 * u]}>
    <VoidPass w={w} voided={d >= 0} grow={d >= 0 ? 0.24 * Math.exp(-d / 2.5) : 0} />
  </group>);
};
/** brass clip stand bolted on the podium, the heavy rubber stamp, the red shock ring and chips */
export const StampRig: React.FC<{f: number}> = ({f}) => {
  const brass = brassM(), wood = flat('rvWood', '#6a3418'), rubber = flat('rvRubber', '#c4160c');
  const ringM = unlit('rvRing', new THREE.Color(2.6, 0.25, 0.15), {transparent: true, depthWrite: false, side: THREE.DoubleSide});
  const chip = unlit('rvChip', new THREE.Color(2.4, 0.3, 0.2), {side: THREE.DoubleSide});
  const d = f - CUES.passVoided, approach = cl((d + 9) / 9), lift = sm(cl((d - 3) / 7));
  const z = d < 0 ? 0.075 + 0.62 * (1 - approach * approach * approach) : 0.075 + 0.4 * lift;
  ringM.opacity = d >= 0 ? 0.9 * (1 - cl(d / 14)) : 0;
  const rnd = seeded(1423), top = STAND_P[1], h = STAND_Y - top;
  return (<>
    <group position={STAND_P}>
      <B m={brass} p={[0, 0.011, 0]} s={[0.3, 0.022, 0.15]} />
      <B m={brass} p={[0, h / 2, -0.035]} s={[0.04, h, 0.025]} />
      <B m={brass} p={[0, h - VPASS_W * 0.315 - 0.008, 0.002]} s={[0.17, 0.018, 0.045]} />
    </group>
    {d > -9 && d < 11 && <group position={[STAND_P[0] + 0.5 * lift, STAND_Y + 0.28 * lift + 0.12 * (1 - approach), STAND_P[2] + z]} rotation={[0, 0, 0.19]}>
      <B m={rubber} p={[0, 0, -0.04]} s={[0.4, 0.17, 0.035]} />
      <B m={wood} p={[0, 0, 0.012]} s={[0.43, 0.2, 0.07]} />
      <mesh geometry={plane} material={revokedM()} position={[0, 0, 0.049]} scale={[0.38, 0.166, 1]} />
      <B m={wood} g={cyl} p={[0, 0.15, 0.0]} s={[0.03, 0.12, 0.03]} />
      <B m={wood} g={sph} p={[0, 0.23, 0.0]} s={[0.065, 0.055, 0.055]} />
    </group>}
    {d >= 0 && d < 14 && <mesh geometry={ringG} material={ringM} position={[STAND_P[0], STAND_Y, STAND_P[2] + 0.045]} scale={0.16 + 0.36 * Math.sqrt(cl(d / 14))} />}
    {d >= 0 && d < 18 && Array.from({length: 18}, (_, i) => { const a = rnd() * 6.28, v = 0.35 + rnd() * 0.8, t = d / 30, s = 0.016 * (1 - d / 18);
      return <mesh key={i} geometry={circ} material={chip} position={[STAND_P[0] + Math.cos(a) * v * t, STAND_Y + Math.sin(a) * v * t - 1.8 * t * t, STAND_P[2] + 0.1 + 0.2 * t]} rotation={[a, d * 0.3, a]} scale={s} />; })}
    <pointLight position={[STAND_P[0], STAND_Y + 0.15, STAND_P[2] + 0.45]} color={d >= 0 ? '#ff6a55' : '#cfe4ff'} intensity={d >= 0 ? 0.2 + 1.1 * Math.exp(-d / 6) : 0.12} distance={1.8} decay={1.6} />
  </>);
};

// ====================================================================================================================
// s12 LONE GATE SPOTLIGHT
// ====================================================================================================================
const fadeArt = () => paint(64, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 256); });
const poolArt = () => paint(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.72, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
export const LoneSpot: React.FC = () => {
  const target = useMemo(() => new THREE.Object3D(), []);
  const can = flat('spCan', '#222a3c'), lens = unlit('spLens', new THREE.Color(2.2, 2.5, 3.0));
  const shaft = lazy('spShaft', () => new THREE.MeshBasicMaterial({map: fadeArt(), color: '#bcd6ff', transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}));
  const pool = lazy('spPool', () => new THREE.MeshBasicMaterial({map: poolArt(), color: '#9fc4ff', transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
  const lampY = 3.2, top = HQ.h - 0.14;
  target.position.set(SOLO_P[0], 0.5, SOLO_P[2]);
  return (<>
    <primitive object={target} />
    {/* lamp can hanging on a rod from the ceiling beam */}
    <B m={can} g={cyl} p={[SOLO_P[0], (top + lampY) / 2, SOLO_P[2]]} s={[0.014, top - lampY, 0.014]} sh={false} />
    <B m={can} g={cyl} p={[SOLO_P[0], lampY - 0.06, SOLO_P[2]]} s={[0.13, 0.16, 0.13]} sh={false} />
    <B m={lens} g={cyl} p={[SOLO_P[0], lampY - 0.145, SOLO_P[2]]} s={[0.1, 0.012, 0.1]} sh={false} />
    <mesh geometry={beam} material={shaft} position={[SOLO_P[0], (lampY - 0.15) / 2, SOLO_P[2]]} scale={[0.74, lampY - 0.15, 0.74]} renderOrder={4} />
    <mesh geometry={plane} material={pool} position={[SOLO_P[0], 0.011, SOLO_P[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.7, 1.7, 1]} renderOrder={2} />
    <spotLight position={[SOLO_P[0], lampY - 0.16, SOLO_P[2] + 0.5]} target={target} angle={0.4} penumbra={0.7} intensity={22} distance={7} decay={1.4} color="#e4f0ff" />
    <pointLight position={[SOLO_P[0] - 1.0, 1.5, SOLO_P[2] - 0.8]} color="#3f6dff" intensity={2.2} distance={3} decay={1.5} />
  </>);
};
