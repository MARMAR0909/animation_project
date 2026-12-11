// STORY props for Short #5, s07-s08: the gate-counter kit (podium, ticket punch, jet-bridge door, lounge seats), the two
// passes of s07, and the buffet analogy (closed dream hall, conveyor of gold passes, glowing dome, shrimp table, bed).
// Every pose is a pure function of the frame. Everything stands on the floor or on something that does.
import React from 'react';
import * as THREE from 'three';
import {lazy, paint, label, flat, textured, B, brassM, chromeM, seeded} from '../03_dollar_coin/props';
import {charPts} from '../../engine/camera/camera';
import type {V3} from '../../engine/core/clock';
import {GoldPass, BoardingPass, Glow} from './props';
import {HQ, GATE_DX, GCX, GPOD, GPOD_W, GPOD_D, GPOD_TOP, VAL_P, VAL_H, FXR, DOME_P, DOME_R, DRUM_H, BELT_A, BELT_B, BELT_TOP, SHRIMP_P, SHRIMP_TOP, SHRIMP_R, BED_P, BED_W, SLEEP_DZ} from './layout';
import {CUES} from './timeline';
import {STEVE, GUEST} from './cast';
import {GIVE_FROM, GIVE_TO, DRAW, STAB, bedDx, BED_FROM} from './timing3';
import type {Stage} from './stage';

const cyl = new THREE.CylinderGeometry(1, 1, 1, 28), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(1, 20, 14), box = new THREE.BoxGeometry(1, 1, 1);
const dome = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), circ = new THREE.CircleGeometry(1, 36);
const hoop = new THREE.TorusGeometry(1, 0.035, 10, 48), arch = new THREE.TorusGeometry(1, 0.13, 10, 28, Math.PI);
const curl = new THREE.TorusGeometry(1, 0.36, 10, 18, Math.PI * 1.35), tailG = new THREE.ConeGeometry(1, 1, 4), ringG = new THREE.RingGeometry(0.84, 1, 40);
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const unlit = (k: string, color: THREE.ColorRepresentation, o: THREE.MeshBasicMaterialParameters = {}) => lazy(k, () => new THREE.MeshBasicMaterial({color, ...o}));

// ====================================================================================================================
// s07 GATE COUNTER
// ====================================================================================================================
const screenArt = (a: string, b: string, bg: string, fg: string) => () => paint(384, 192, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 384, 192); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(8, 8, 368, 176);
  label(g, a, 192, 70, 66, fg, 340); label(g, b, 192, 142, 40, fg, 340);
});
const podArt = () => paint(512, 300, (g) => {
  g.fillStyle = '#1d3158'; g.fillRect(0, 0, 512, 300); g.fillStyle = '#e9b64a'; g.fillRect(0, 34, 512, 10); g.fillRect(0, 258, 512, 10);
  label(g, 'GATE 4', 256, 126, 92, '#f6e7b4', 440); label(g, 'FIRST CLASS  ✈', 256, 214, 44, '#e9b64a', 440);
});
const jetwayArt = () => paint(384, 576, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 576); gr.addColorStop(0, '#1a2440'); gr.addColorStop(1, '#3a4a70'); g.fillStyle = gr; g.fillRect(0, 0, 384, 576);
  g.strokeStyle = 'rgba(180,200,240,.5)'; g.lineWidth = 6;
  for (let i = 0; i < 4; i++) { const k = i * 38; g.strokeRect(20 + k, 20 + k * 1.4, 344 - 2 * k, 556 - k * 2.2); }
  g.fillStyle = '#ffe7ac'; g.fillRect(156, 220, 72, 150); label(g, '✈  JETWAY', 192, 62, 40, '#f6e7b4', 300);
});
/** row of three terminal seats on a steel beam, two legs with feet on the floor */
const Lounge: React.FC<{p: V3}> = ({p}) => {
  const steel = chromeM(), pad = flat('gtPad', '#2f5a8a');
  return (<group position={p}>
    {[-0.45, 0.45].map((x) => <group key={x}><B m={steel} p={[x, 0.15, 0]} s={[0.05, 0.3, 0.06]} /><B m={steel} p={[x, 0.015, 0]} s={[0.09, 0.03, 0.4]} /></group>)}
    <B m={steel} p={[0, 0.3, 0]} s={[1.32, 0.05, 0.08]} />
    {[-0.44, 0, 0.44].map((x) => <group key={x} position={[x, 0, 0]}>
      <B m={pad} p={[0, 0.36, 0.03]} s={[0.38, 0.07, 0.36]} /><B m={pad} p={[0, 0.6, -0.17]} r={[-0.12, 0, 0]} s={[0.38, 0.4, 0.06]} />
    </group>)}
  </group>);
};
export const GateKit: React.FC<{f: number; cold?: boolean}> = ({f, cold}) => {
  const body = flat('gtBody', '#1d3158'), top = flat('gtTop', '#d9cfb4'), kick = flat('gtKick', '#17141a'), brass = brassM(), chrome = chromeM();
  const front = textured('gtFront', podArt, {emissive: '#0a1426'}), door = unlit('gtDoor', '#ffffff', {map: lazy('gtDoorT', jetwayArt)});
  const punch = flat('gtPunch', '#e0a21c'), dark = flat('gtDark', '#22202a'), frame = flat('gtFrame', '#5a6478'), belt = flat('gtBelt', '#8a1a24');
  const bagA = flat('gtBagA', '#8a3a22'), bagB = flat('gtBagB', '#2f6a5a');
  const d = f - CUES.busPass, done = d >= 0;
  const scr = done ? lazy('gtScrB', () => new THREE.MeshBasicMaterial({map: screenArt('BEEP!', 'RIDE 10,000', '#0d4a26', '#8dffb0')()}))
    : lazy('gtScrA', () => new THREE.MeshBasicMaterial({map: screenArt('TAP', 'TO RIDE', '#2a1c06', '#ffd45a')()}));
  const lamp = done ? unlit('gtLampG', new THREE.Color(0.4, 2.6, 0.9)) : unlit('gtLampR', new THREE.Color(2.0, 0.35, 0.2));
  const ringM = unlit('gtRing', new THREE.Color(0.8, 2.4, 1.1), {transparent: true, depthWrite: false, side: THREE.DoubleSide});
  const chad = unlit('gtChad', new THREE.Color(2.2, 1.6, 0.45), {side: THREE.DoubleSide});
  const ru = cl(d / 14); ringM.opacity = done ? 0.9 * (1 - ru) : 0;
  const sink = done ? 0.012 * Math.exp(-d / 3) : 0, slot = VAL_P[1] + VAL_H;
  const rnd = seeded(907);
  return (<>
    {/* podium: kick plate on the floor, navy body, printed front panel standing proud of it, laminate top */}
    <group position={GPOD}>
      <B m={kick} p={[0, 0.035, -0.015]} s={[GPOD_W - 0.04, 0.07, GPOD_D - 0.06]} />
      <B m={body} p={[0, (GPOD_TOP - 0.05 + 0.07) / 2, 0]} s={[GPOD_W, GPOD_TOP - 0.12, GPOD_D]} />
      <mesh geometry={plane} material={front} position={[0, 0.34, GPOD_D / 2 + 0.006]} scale={[GPOD_W - 0.14, 0.46, 1]} />
      <B m={top} p={[0, GPOD_TOP - 0.025, 0]} s={[GPOD_W + 0.08, 0.05, GPOD_D + 0.07]} />
    </group>
    {/* bus-style ticket punch bolted to the podium: base plate, yellow body, slot, screen, lamp */}
    {!cold && <><group position={[VAL_P[0], VAL_P[1] - sink, VAL_P[2]]}>
      <B m={chrome} p={[0, 0.011, 0]} s={[0.27, 0.022, 0.2]} />
      <B m={punch} p={[0, (VAL_H + 0.022) / 2, 0]} s={[0.23, VAL_H - 0.022, 0.15]} />
      <B m={dark} p={[0, VAL_H + 0.002, 0]} s={[0.2, 0.008, 0.05]} sh={false} />
      <mesh geometry={plane} material={scr} position={[-0.025, 0.065, 0.0765]} scale={[0.15, 0.072, 1]} />
      <B m={lamp} g={sph} p={[0.083, 0.075, 0.077]} s={[0.017, 0.017, 0.012]} sh={false} />
    </group>
    {done && d < 14 && <mesh geometry={ringG} material={ringM} position={[VAL_P[0], slot + 0.06, VAL_P[2] + 0.1]} scale={0.08 + 0.3 * Math.sqrt(ru)} />}
    {done && d < 20 && Array.from({length: 18}, (_, i) => {
      const a = rnd() * Math.PI * 2, v = 0.25 + rnd() * 0.6, up = 0.5 + rnd() * 0.9, t = d / 30, s = 0.022 * (1 - d / 20);
      return <mesh key={i} geometry={circ} material={chad} position={[VAL_P[0] + Math.cos(a) * v * t, slot + 0.04 + up * t - 2.4 * t * t, VAL_P[2] + 0.1 + Math.abs(Math.sin(a)) * v * 0.5 * t]} rotation={[a + d * 0.35, a, d * 0.2]} scale={s} />;
    })}
    <pointLight position={[VAL_P[0], slot + 0.15, VAL_P[2] + 0.3]} color={done ? '#7dffb0' : '#ffc050'} intensity={done ? 0.15 + 0.9 * Math.exp(-d / 6) : 0.15} distance={1.8} decay={1.6} /></>}
    {/* jet-bridge door under the gate sign */}
    <group position={[GCX, 0, HQ.back]}>
      <mesh geometry={plane} material={door} position={[0, 0.74, 0.018]} scale={[0.9, 1.48, 1]} />
      {[-1, 1].map((k) => <B key={k} m={frame} p={[k * 0.49, 0.76, 0.04]} s={[0.09, 1.52, 0.08]} sh={false} />)}
      <B m={frame} p={[0, 1.54, 0.04]} s={[1.07, 0.08, 0.08]} sh={false} />
    </group>
    <Lounge p={[GATE_DX + 10.15, 0, 3.25]} />
    {/* retractable-belt posts marking the boarding lane */}
    {[3.6, 4.7].map((z) => <group key={z} position={[GCX - 1.78, 0, z]}>
      <B m={chrome} g={cyl} p={[0, 0.015, 0]} s={[0.13, 0.03, 0.13]} /><B m={chrome} g={cyl} p={[0, 0.34, 0]} s={[0.024, 0.66, 0.024]} /><B m={brass} g={cyl} p={[0, 0.69, 0]} s={[0.036, 0.05, 0.036]} />
    </group>)}
    <B m={belt} p={[GCX - 1.78, 0.66, 4.15]} s={[0.012, 0.05, 1.1]} sh={false} />
    {/* the stranger's rolling suitcase: four wheels on the floor, shell, telescopic handle */}
    {!cold && <group position={[30.86, 0, 6.28]}>
      {[-0.09, 0.09].map((x) => [-0.05, 0.05].map((z) => <B key={x + ':' + z} m={dark} g={sph} p={[x, 0.025, z]} s={[0.025, 0.025, 0.025]} />))}
      <B m={bagB} p={[0, 0.24, 0]} s={[0.26, 0.39, 0.15]} /><B m={bagA} p={[0, 0.24, 0.079]} s={[0.2, 0.05, 0.008]} sh={false} />
      {[-0.055, 0.055].map((x) => <B key={x} m={chrome} p={[x, 0.51, -0.03]} s={[0.014, 0.16, 0.014]} />)}
      <B m={chrome} p={[0, 0.595, -0.03]} s={[0.14, 0.022, 0.022]} />
    </group>}
    <pointLight position={[31.2, 1.7, 7.7]} color={cold ? '#bcd8ff' : '#ffd48a'} intensity={0.9} distance={4} decay={1.5} />
  </>);
};

/** the AAirpass with its punched hole (a dark disc just proud of the printed face) */
const PunchedPass: React.FC<{w: number; punched: boolean}> = ({w, punched}) => {
  const hole = unlit('gtHole', '#1a1006'), edge = unlit('gtHoleRim', '#8a5c08');
  const h = w * 0.63, x = -w * 0.385, y = h * 0.3;
  return (<group>
    <GoldPass w={w} />
    {punched && <><mesh geometry={circ} material={edge} position={[x, y, 0.0108]} scale={w * 0.062} /><mesh geometry={circ} material={hole} position={[x, y, 0.012]} scale={w * 0.048} /></>}
  </group>);
};
type HandP = {f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]};
/** s07: the free boarding pass (Steve's hand -> the stranger's hands) and the AAirpass (hand -> punch -> flashed at us).
 *  Hand positions come from the same pose solver the characters are drawn with, so the cards stay in their grip. */
export const GatePasses: React.FC<HandP> = ({f, st, cam, vel}) => {
  const hands = (who: string) => { const i = st.people.findIndex((p) => p.who === who); return i < 0 ? null : charPts(st.people[i], f, cam, vel[i]); };
  const nearer = (v: THREE.Vector3, d: number): V3 => { const q = v.clone().addScaledVector(cam.clone().sub(v).normalize(), d); return [q.x, q.y, q.z]; };
  const s = hands(STEVE), g = hands(GUEST);
  if (!s || !g) return null;
  const yawTo = (p: V3) => Math.atan2(cam.x - p[0], cam.z - p[2]);
  // free pass: leaves Steve's hand on an arc, lands between the stranger's hands
  const u = sm((f - GIVE_FROM) / (GIVE_TO - GIVE_FROM));
  const mine = nearer(s.handR, 0.09), theirs = nearer(g.handL.clone().lerp(g.handR, 0.5).add(new THREE.Vector3(0, 0.03, 0)), 0.13);
  const free = mix3(mine, theirs, u); free[1] += 0.2 * Math.sin(Math.PI * u);
  const got = f - GIVE_TO, pulse = got >= 0 ? 1 + 0.3 * Math.exp(-got / 4) * Math.cos(got * 0.8) : 1;
  // AAirpass: out of the pocket, up over the punch, stabbed into the slot on "bus", then flashed
  const slot = VAL_P[1] + VAL_H, d = f - CUES.busPass;
  const over: V3 = [VAL_P[0], slot + 0.33, VAL_P[2] + 0.005], inSlot: V3 = [VAL_P[0], slot + 0.05, VAL_P[2] + 0.005];
  let air: V3 | null = null, w = 0.3, roll = 0, yaw = 0;
  if (f >= DRAW && f < STAB) { const k = sm((f - DRAW) / (STAB - DRAW - 3)); air = mix3(nearer(s.handR, 0.1), over, k); w = 0.22 + 0.08 * k; roll = 0.35 * (1 - k); }
  else if (f >= STAB && d < 7) { const k = cl((f - STAB) / (CUES.busPass - STAB)); air = mix3(over, inSlot, k * k * k); if (d >= 0) air[1] += 0.014 * Math.exp(-d / 2) * Math.cos(d * 1.6); }
  else if (d >= 7) {   // pulled out and flashed: it rides just above his raised, waving hand
    const k = sm((d - 7) / 8), held = nearer(s.handR.clone().add(new THREE.Vector3(0.07, 0.11, 0)), 0.08);
    air = mix3(inSlot, held, k); w = 0.3 + 0.08 * k; roll = -0.13 * k + 0.07 * Math.sin(f * 0.55 + 1) * k; yaw = yawTo(held) * k; }
  const shine = d >= 12 ? Math.min(1, (d - 12) / 6) : 0;
  return (<>
    <Glow k="gtFree" p={[free[0], free[1], free[2] - 0.025]} ry={yawTo(free)} s={0.45 * pulse} a={0.22 + (got >= 0 ? 0.3 * Math.exp(-got / 7) : 0)} />
    <BoardingPass p={free} r={[0, yawTo(free), 0.12 * (1 - u) + Math.PI * 2 * u]} s={0.92 * pulse} />
    {air && <>
      {shine > 0 && <Glow k="gtRays" p={[air[0], air[1], air[2] - 0.05]} ry={yaw} s={0.95 * shine} a={0.26 * shine} rays={f * 0.016} />}
      <Glow k="gtAir" p={[air[0], air[1], air[2] - 0.035]} ry={yaw} s={w * 1.7} a={0.2 + (d >= 0 ? 0.3 * Math.exp(-d / 6) : 0)} />
      <group position={air} rotation={[0, yaw, roll]}><PunchedPass w={w} punched={d >= 0} /></group>
    </>}
  </>);
};

// ====================================================================================================================
// s08 BUFFET ANALOGY
// ====================================================================================================================
const dreamArt = () => paint(1024, 480, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 480); gr.addColorStop(0, '#141040'); gr.addColorStop(0.6, '#33215e'); gr.addColorStop(1, '#6a3a6a'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 480);
  const rnd = seeded(123);
  for (let i = 0; i < 110; i++) { const x = rnd() * 1024, y = rnd() * 360, r = 1.5 + rnd() * 3; g.fillStyle = rnd() > 0.7 ? '#ffd870' : '#dfe6ff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(233,182,74,.55)'; g.lineWidth = 7; for (let x = 64; x < 1024; x += 128) { g.beginPath(); g.moveTo(x - 52, 480); g.lineTo(x - 52, 380); g.arc(x, 380, 52, Math.PI, 0); g.lineTo(x + 52, 480); g.stroke(); }
});
const dreamFloorArt = () => paint(256, 256, (g) => {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#2a1e4e' : '#4a356e'; g.fillRect(i * 128, j * 128, 128, 128); }
  g.strokeStyle = 'rgba(233,182,74,.7)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
});
const bannerArt = () => paint(1024, 300, (g) => {
  g.fillStyle = '#7a1c2c'; g.fillRect(0, 0, 1024, 300); g.strokeStyle = '#f2c230'; g.lineWidth = 16; g.strokeRect(14, 14, 996, 272);
  label(g, 'ALL-YOU-CAN-EAT', 512, 112, 100, '#fff0c0', 940); label(g, '★  LIFETIME BUFFET  ★', 512, 222, 60, '#f2c230', 860);
});
const tentArt = () => paint(384, 150, (g) => { g.fillStyle = '#fff6e0'; g.fillRect(0, 0, 384, 150); g.strokeStyle = '#b2231c'; g.lineWidth = 10; g.strokeRect(8, 8, 368, 134); label(g, 'SHRIMP', 192, 80, 78, '#b2231c', 330); });
const quiltArt = () => paint(256, 256, (g) => {
  g.fillStyle = '#2f6fa8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f4d26a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) g.fillRect(i * 64 + 8, j * 64 + 8, 48, 48);
});

const DreamHall: React.FC = () => {
  const w = FXR.x1 - FXR.x0, d = FXR.front - FXR.back, cz = (FXR.back + FXR.front) / 2, cx = FXR.cx, H = FXR.h;
  const floor = lazy('bfFloor', () => { const t = dreamFloorArt(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 1.6, d / 1.6); return new THREE.MeshToonMaterial({map: t}); });
  const wall = unlit('bfWall', '#ffffff', {map: lazy('bfWallT', dreamArt)});
  const ceil = flat('bfCeil', '#221a48'), gold = brassM(), lampM = unlit('bfLamp', new THREE.Color(2.0, 1.55, 0.8));
  return (<>
    <mesh geometry={plane} material={floor} position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]} receiveShadow />
    {/* four walls: each a printed plane facing into the room */}
    <mesh geometry={plane} material={wall} position={[cx, H / 2, FXR.back]} scale={[w, H, 1]} />
    <mesh geometry={plane} material={wall} position={[cx, H / 2, FXR.front]} rotation={[0, Math.PI, 0]} scale={[w, H, 1]} />
    <mesh geometry={plane} material={wall} position={[FXR.x0, H / 2, cz]} rotation={[0, Math.PI / 2, 0]} scale={[d, H, 1]} />
    <mesh geometry={plane} material={wall} position={[FXR.x1, H / 2, cz]} rotation={[0, -Math.PI / 2, 0]} scale={[d, H, 1]} />
    {/* solid ceiling with a gold ring of lamps */}
    <B m={ceil} p={[cx, H + 0.1, cz]} s={[w + 0.2, 0.2, d + 0.2]} sh={false} />
    <mesh geometry={hoop} material={gold} position={[DOME_P[0], H - 0.07, 5.4]} rotation={[Math.PI / 2, 0, 0]} scale={[1.5, 1.5, 1]} />
    {Array.from({length: 8}, (_, i) => <B key={i} m={lampM} g={sph} p={[DOME_P[0] + Math.cos(i * Math.PI / 4) * 1.5, H - 0.1, 5.4 + Math.sin(i * Math.PI / 4) * 1.5]} s={[0.07, 0.045, 0.07]} sh={false} />)}
  </>);
};

/** belt frame with legs, rubber top, moving slats and the gold passes riding into the dome */
const Conveyor: React.FC<{f: number}> = ({f}) => {
  const steel = flat('bfSteel', '#8c94a8'), rubber = flat('bfRubber', '#2a2834'), slat = flat('bfSlat', '#55526a'), gold = brassM();
  const dx = BELT_B[0] - BELT_A[0], dz = BELT_B[2] - BELT_A[2], len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
  const W = 0.36, SPEED = 0.017, GAP = 0.46, n = Math.ceil(len / GAP);
  return (<group position={BELT_A} rotation={[0, ry, 0]}>
    {/* local +x runs along the belt from its tail to the dome */}
    {[0.08, len * 0.4, len * 0.7].map((x) => [-1, 1].map((k) => <group key={x + ':' + k}>
      <B m={steel} p={[x, (BELT_TOP - 0.1) / 2, k * (W / 2 - 0.03)]} s={[0.045, BELT_TOP - 0.1, 0.045]} />
      <B m={steel} p={[x, 0.012, k * (W / 2 - 0.03)]} s={[0.1, 0.024, 0.09]} />
    </group>))}
    <B m={steel} p={[len / 2, BELT_TOP - 0.07, 0]} s={[len, 0.08, W]} />
    <B m={rubber} p={[len / 2, BELT_TOP - 0.018, 0]} s={[len, 0.022, W - 0.07]} sh={false} />
    {[-1, 1].map((k) => <B key={k} m={gold} p={[len / 2, BELT_TOP - 0.008, k * (W / 2 - 0.015)]} s={[len, 0.045, 0.028]} sh={false} />)}
    {[0, len].map((x) => <B key={x} m={steel} g={cyl} p={[x, BELT_TOP - 0.062, 0]} r={[Math.PI / 2, 0, 0]} s={[0.05, W + 0.03, 0.05]} />)}
    {Array.from({length: 14}, (_, i) => { const x = (i * (len / 14) + f * SPEED) % len; return <B key={i} m={slat} p={[x, BELT_TOP - 0.004, 0]} s={[0.022, 0.006, W - 0.09]} sh={false} />; })}
    {Array.from({length: n}, (_, i) => {
      const x = (i * GAP + f * SPEED) % (n * GAP), born = cl(x / 0.1), gone = 1 - cl((x - (len - 0.24)) / 0.22);
      if (x > len || gone <= 0.02) return null;
      const k = born * gone, y = BELT_TOP + 0.002 + 0.082 * k;
      return (<group key={i}>
        <B m={gold} p={[x, BELT_TOP + 0.012, 0]} s={[0.05, 0.016, 0.12]} sh={false} />
        {/* each pass stands in its clip, face turned toward the hall's front */}
        <BoardingPass p={[x, y + 0.012, 0]} r={[-0.18, -ry, 0]} s={0.98 * k} />
      </group>);
    })}
  </group>);
};

/** the buffet: skirted drum on the floor, tiered cake, roast and fruit under a clear dome that pulses as passes arrive */
const BuffetDome: React.FC<{f: number}> = ({f}) => {
  const drum = flat('bfDrum', '#8a1f34'), cloth = flat('bfCloth', '#f6efdc'), gold = brassM(), cake = flat('bfCake', '#f8d6a0'), icing = flat('bfIcing', '#e86a8a');
  const roast = flat('bfRoast', '#9a4a1e'), bone = flat('bfBone', '#f6eede'), china = flat('bfChina', '#f4f2ea'), fr = flat('bfFruitR', '#d9402c'), fg = flat('bfFruitG', '#6aa832'), fo = flat('bfFruitO', '#f09a24');
  const glass = unlit('bfGlass', '#ffe9b0', {transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide});
  const glint = unlit('bfGlint', '#ffffff', {transparent: true, opacity: 0.34, depthWrite: false});
  const beat = Math.pow(0.5 + 0.5 * Math.cos((f * 0.017 / 0.46) * Math.PI * 2), 3), surge = f >= CUES.buffetBelt ? Math.exp(-(f - CUES.buffetBelt) / 9) : 0;
  const ux = BELT_A[0] - DOME_P[0], uz = BELT_A[2] - DOME_P[2], un = Math.hypot(ux, uz), face = Math.atan2(ux / un, uz / un);
  const y0 = DRUM_H;
  return (<group position={DOME_P}>
    <B m={gold} g={cyl} p={[0, 0.03, 0]} s={[DOME_R + 0.05, 0.06, DOME_R + 0.05]} />
    <B m={drum} g={cyl} p={[0, y0 / 2 + 0.01, 0]} s={[DOME_R - 0.03, y0 - 0.06, DOME_R - 0.03]} />
    <B m={cloth} g={cyl} p={[0, y0 - 0.025, 0]} s={[DOME_R + 0.015, 0.05, DOME_R + 0.015]} />
    <mesh geometry={hoop} material={gold} position={[0, y0 + 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} scale={DOME_R} />
    {/* tiered cake, centre back */}
    {[[0.25, 0.14, 0.07], [0.18, 0.13, 0.205], [0.11, 0.12, 0.33]].map(([r, h, y]) => <group key={r}>
      <B m={cake} g={cyl} p={[0.04, y0 + y, -0.1]} s={[r, h, r]} sh={false} /><B m={icing} g={cyl} p={[0.04, y0 + y + h / 2 - 0.008, -0.1]} s={[r + 0.008, 0.026, r + 0.008]} sh={false} />
    </group>)}
    <B m={fr} g={sph} p={[0.04, y0 + 0.43, -0.1]} s={[0.04, 0.04, 0.04]} sh={false} />
    {/* roast on a platter */}
    <group position={[-0.26, y0, 0.2]}>
      <B m={china} g={cyl} p={[0, 0.012, 0]} s={[0.19, 0.024, 0.15]} sh={false} /><B m={roast} g={sph} p={[0, 0.095, 0]} s={[0.13, 0.085, 0.1]} sh={false} />
      <B m={bone} g={cyl} p={[0.14, 0.14, 0]} r={[0, 0, -0.9]} s={[0.018, 0.1, 0.018]} sh={false} /><B m={bone} g={sph} p={[0.18, 0.172, 0]} s={[0.03, 0.03, 0.03]} sh={false} />
    </group>
    {/* fruit bowl */}
    <group position={[0.3, y0, 0.18]}>
      <B m={china} g={cyl} p={[0, 0.035, 0]} s={[0.12, 0.07, 0.12]} sh={false} />
      {([[fr, -0.05, 0.095, 0.02], [fg, 0.05, 0.095, 0.03], [fo, 0, 0.1, -0.05], [fo, 0.01, 0.16, 0.01]] as const).map(([m, x, y, z], i) => <B key={i} m={m} g={sph} p={[x, y, z]} s={[0.05, 0.05, 0.05]} sh={false} />)}
    </group>
    <Glow k="bfCore" p={[0, y0 + 0.28, 0.04]} s={1.5 + 0.12 * beat + 0.5 * surge} a={0.2 + 0.1 * beat + 0.25 * surge} />
    <Glow k="bfRays" p={[0, y0 + 0.3, -DOME_R - 0.06]} s={2.5} a={0.2 + 0.2 * surge} rays={f * 0.008} />
    <mesh geometry={dome} material={glass} position={[0, y0 + 0.012, 0]} scale={DOME_R} renderOrder={2} />
    <B m={gold} g={cyl} p={[0, y0 + DOME_R + 0.025, 0]} s={[0.05, 0.05, 0.05]} /><B m={gold} g={sph} p={[0, y0 + DOME_R + 0.085, 0]} s={[0.065, 0.065, 0.065]} />
    {[[0.4, 0.05], [0.49, 0.022]].map(([a, s]) => <mesh key={a} geometry={sph} material={glint} position={[Math.sin(a) * DOME_R * 0.74, y0 + DOME_R * 0.62, Math.cos(a) * DOME_R * 0.74]} rotation={[-0.7, a, 0.5]} scale={[s * 0.45, s * 2.1, 0.004]} renderOrder={3} />)}
    {/* the mouth the belt feeds: a gold arch on the rim, turned to face down the belt */}
    <group rotation={[0, face, 0]}><mesh geometry={arch} material={gold} position={[0, y0 + 0.04, DOME_R + 0.015]} scale={0.21} /></group>
    <pointLight position={[-0.1, y0 + 0.45, 0.75]} color="#ffc050" intensity={0.8 + 0.5 * beat + 1.2 * surge} distance={3.2} decay={1.5} />
  </group>);
};

/** one curled shrimp: segmented body arc, lighter belly stripe, fan tail */
const Shrimp: React.FC<{p: V3; r: V3; s?: number}> = ({p, r, s = 1}) => {
  const warm = (k: string, color: string, emissive: string) => lazy(k, () => new THREE.MeshToonMaterial({color, emissive}));
  const body = warm('bfShrimp', '#f85e00', '#4a1200'), light = warm('bfShrimpL', '#ff9a2e', '#3a1400'), tail = warm('bfShrimpT', '#d8260a', '#2c0600');
  return (<group position={p} rotation={r} scale={s}>
    <mesh geometry={curl} material={body} scale={0.034} castShadow />
    <mesh geometry={curl} material={light} position={[0, 0, 0.006]} scale={0.0285} />
    <mesh geometry={tailG} material={tail} position={[-0.012, -0.036, 0]} rotation={[0, 0, 1.75]} scale={[0.018, 0.032, 0.007]} />
    <mesh geometry={sph} material={unlit('bfEye', '#1a1010')} position={[0.035, 0.004, 0.012]} scale={0.005} />
  </group>);
};
const ShrimpTable: React.FC<{f: number}> = ({f}) => {
  const gold = brassM(), top = flat('bfTbl', '#f6efdc'), silver = chromeM(), ice = flat('bfIce', '#8fc4e8'), tray = flat('bfTray', '#0c2440'), sauce = flat('bfSauce', '#b2231c'), china = flat('bfBowl', '#f8f6ee'), lemon = flat('bfLemon', '#ffd23c');
  const tent = textured('bfTent', tentArt, {emissive: '#3a2a14'});
  const spark = unlit('bfSpark', new THREE.Color(2.6, 2.2, 1.2));
  const y = SHRIMP_TOP, d = f - CUES.shrimp, hop = d >= 0 ? Math.exp(-d / 8) * Math.abs(Math.sin(d * 0.45)) : 0;
  const rnd = seeded(55);
  return (<group position={SHRIMP_P}>
    <B m={gold} g={cyl} p={[0, 0.018, 0]} s={[0.2, 0.036, 0.2]} /><B m={gold} g={cyl} p={[0, (y - 0.04) / 2, 0]} s={[0.035, y - 0.04, 0.035]} />
    <B m={top} g={cyl} p={[0, y - 0.022, 0]} s={[SHRIMP_R, 0.044, SHRIMP_R]} />
    <B m={silver} g={cyl} p={[0, y + 0.013, 0]} s={[0.285, 0.026, 0.285]} />
    <B m={tray} g={cyl} p={[0, y + 0.029, 0]} s={[0.262, 0.01, 0.262]} sh={false} />
    {Array.from({length: 14}, (_, i) => { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * 0.22; return <B key={i} m={ice} p={[Math.cos(a) * q, y + 0.038, Math.sin(a) * q]} r={[a, q * 30, a * 2]} s={[0.036, 0.028, 0.036]} sh={false} />; })}
    {/* two rings of shrimp, tipped toward the room, and a crown shrimp that hops on the word */}
    {Array.from({length: 11}, (_, i) => { const a = (i / 11) * Math.PI * 2; return <Shrimp key={i} p={[Math.cos(a) * 0.188, y + 0.095, Math.sin(a) * 0.188]} r={[-0.75, 0.25 * Math.cos(a), a + 1.2]} s={1.52} />; })}
    {Array.from({length: 6}, (_, i) => { const a = (i / 6) * Math.PI * 2 + 0.4; return <Shrimp key={'in' + i} p={[Math.cos(a) * 0.105, y + 0.14, Math.sin(a) * 0.105]} r={[-0.55, 0.2 * Math.sin(a), a - 0.6]} s={1.28} />; })}
    <Shrimp p={[0, y + 0.235 + 0.2 * hop, 0.02]} r={[-0.2, 0, 0.5 + (d >= 0 ? 6.28 * sm(d / 12) : 0)]} s={1.78} />
    <B m={china} g={cyl} p={[0, y + 0.075, -0.01]} s={[0.06, 0.07, 0.06]} /><B m={sauce} g={cyl} p={[0, y + 0.112, -0.01]} s={[0.05, 0.008, 0.05]} sh={false} />
    {[[-0.19, 0.17], [0.21, 0.14]].map(([x, z]) => <B key={x} m={lemon} g={sph} p={[x, y + 0.058, z]} s={[0.042, 0.032, 0.026]} />)}
    {/* name card standing on the table edge, in front of the platter */}
    <group position={[-0.07, y + 0.036, SHRIMP_R - 0.012]} rotation={[-0.2, 0, 0]}>
      <B m={china} s={[0.19, 0.078, 0.008]} /><mesh geometry={plane} material={tent} position={[0, 0, 0.0052]} scale={[0.18, 0.07, 1]} />
    </group>
    <Glow k="bfShrimpGlow" p={[0, y + 0.13, -0.16]} s={0.75 + (d >= 0 ? 0.4 * Math.exp(-d / 7) : 0)} a={0.07 + (d >= 0 ? 0.2 * Math.exp(-d / 8) : 0)} />
    {d >= 0 && d < 16 && Array.from({length: 12}, (_, i) => { const a = (i / 12) * Math.PI * 2, q = 0.18 + 0.2 * sm(d / 16), s = 0.014 * (1 - d / 16); return <mesh key={'sp' + i} geometry={box} material={spark} position={[Math.cos(a) * q, y + 0.15 + Math.sin(a) * q * 0.7, 0.08]} rotation={[0, 0, a + d * 0.2]} scale={[s * 2.4, s * 0.6, s * 0.6]} />; })}
    <pointLight position={[-0.15, y + 0.5, 0.45]} color="#ffa24a" intensity={0.22} distance={1.4} decay={1.5} />
  </group>);
};

/** a tiny bed on casters; the foot end faces the room so the quilt covers the sitter's legs. Origin = parked centre. */
const Bed: React.FC<{f: number}> = ({f}) => {
  const wood = flat('bfWood', '#7a4524'), sheet = flat('bfSheet', '#f6f2ea'), pillow = flat('bfPillow', '#ffffff'), wheel = flat('bfWheel', '#22202a'), gold = brassM();
  const quilt = textured('bfQuilt', quiltArt, {emissive: '#101a2a'});
  if (f < BED_FROM) return null;
  const x = bedDx(f), W = BED_W, z0 = SLEEP_DZ;                       // z0 = the sitter's plane
  const back = z0 - 0.24, foot = z0 + 0.7, mid = (back + foot) / 2, len = foot - back;
  return (<group position={[BED_P[0] + x, 0, BED_P[2]]}>
    {[-1, 1].map((i) => [back + 0.06, foot - 0.06].map((z) => <group key={i + ':' + z}>
      <B m={wheel} g={cyl} p={[i * (W / 2 - 0.06), 0.04, z]} r={[Math.PI / 2, x / 0.04, 0]} s={[0.04, 0.035, 0.04]} />
      <B m={gold} p={[i * (W / 2 - 0.06), 0.105, z]} s={[0.035, 0.07, 0.035]} />
    </group>))}
    <B m={wood} p={[0, 0.2, mid]} s={[W, 0.12, len]} />
    <B m={sheet} p={[0, 0.33, mid]} s={[W - 0.05, 0.14, len - 0.05]} />
    {/* headboard with posts and the big pillow leaning on it */}
    <B m={wood} p={[0, 0.53, back - 0.025]} s={[W, 0.62, 0.05]} />
    {[-1, 1].map((i) => <B key={i} m={gold} g={sph} p={[i * (W / 2 - 0.03), 0.87, back - 0.025]} s={[0.045, 0.045, 0.045]} />)}
    <B m={pillow} g={sph} p={[0, 0.66, back + 0.075]} s={[0.31, 0.15, 0.07]} />
    {/* quilt over the legs, its turned-down sheet, and the footboard */}
    <B m={quilt} p={[0, 0.465, (z0 + 0.1 + foot - 0.045) / 2]} s={[W - 0.02, 0.15, foot - 0.045 - z0 - 0.1]} />
    <B m={sheet} p={[0, 0.552, z0 + 0.14]} s={[W - 0.01, 0.03, 0.09]} />
    <B m={wood} p={[0, 0.29, foot]} s={[W, 0.3, 0.045]} />
    <B m={gold} p={[0, 0.29, foot + 0.025]} s={[W - 0.16, 0.14, 0.008]} sh={false} /><B m={wood} p={[0, 0.29, foot + 0.031]} s={[W - 0.19, 0.11, 0.008]} sh={false} />
    {[-1, 1].map((i) => <B key={'fp' + i} m={gold} g={sph} p={[i * (W / 2 - 0.025), 0.465, foot]} s={[0.032, 0.032, 0.032]} />)}
    {/* a spare little pillow riding on the quilt */}
    <B m={pillow} g={sph} p={[0.2, 0.575, foot - 0.2]} r={[0, 0.5, 0]} s={[0.12, 0.045, 0.085]} />
  </group>);
};

export const BuffetWorld: React.FC<{f: number}> = ({f}) => {
  const banner = textured('bfBanner', bannerArt, {emissive: '#2a1010'}), gold = brassM(), mote = unlit('bfMote', new THREE.Color(2.0, 1.55, 0.6));
  const rnd = seeded(303);
  return (<>
    <DreamHall />
    {/* banner on two posts that stand on the floor behind the dome */}
    <group position={[DOME_P[0], 0, 3.45]}>
      {[-0.86, 0.86].map((x) => <group key={x}><B m={gold} g={cyl} p={[x, 0.02, 0]} s={[0.14, 0.04, 0.14]} /><B m={gold} g={cyl} p={[x, 1.01, 0]} s={[0.025, 1.98, 0.025]} /></group>)}
      <B m={gold} p={[0, 1.74, 0]} s={[1.8, 0.54, 0.03]} />
      <mesh geometry={plane} material={banner} position={[0, 1.74, 0.019]} scale={[1.74, 0.5, 1]} />
    </group>
    <Conveyor f={f} />
    <BuffetDome f={f} />
    <ShrimpTable f={f} />
    <Bed f={f} />
    {/* dream dust drifting up */}
    {Array.from({length: 46}, (_, i) => { const x = 42.6 + rnd() * 4.6, z = 3.4 + rnd() * 3.2, sp = 0.003 + rnd() * 0.006, ph = rnd() * 2.6, s = 0.006 + rnd() * 0.009;
      const y = 0.2 + ((ph + f * sp) % 2.6); return <mesh key={i} geometry={sph} material={mote} position={[x + 0.05 * Math.sin(f / 17 + i), y, z]} scale={s * (0.6 + 0.4 * Math.sin(f / 6 + i * 2))} />; })}
    <pointLight position={[43.6, 2.2, 7.4]} color="#ffcf70" intensity={2.2} distance={6} decay={1.4} />
    <pointLight position={[47.2, 1.8, 4.6]} color="#7a8cff" intensity={3.4} distance={5} decay={1.5} />
    <pointLight position={[46.4, 1.6, 7.6]} color="#ffd9a8" intensity={0.8} distance={3.5} decay={1.5} />
  </>);
};
