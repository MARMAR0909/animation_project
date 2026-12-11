// STORY sets for Short #5. Both are fully enclosed (floor, four walls, ceiling); the camera stays inside. Static geometry only.
//   Cabin     Short #2's FirstClassCabin, imported unchanged and slid forward, plus a front wall behind the camera
//   AirlineHQ Short #2's bank lobby reskinned: same room, columns, coffered ceiling and checker floor; the vault, teller
//             counter and ropes are gone, in come airfield windows, a navy 1987 sign, filing cabinets and an executive desk
import React from 'react';
import * as THREE from 'three';
import {drawPlaque, INK} from '../../engine/look/draw';
import {lookToon} from '../../engine/look/look';
import {FirstClassCabin} from '../03_dollar_coin/sets';
import {lazy, paint, label, flat, textured, B, brassM, chromeM, seeded, marbleArt} from '../03_dollar_coin/props';
import type {V3} from '../../engine/core/clock';
import {CABIN_OFF, CAB, HQ, DESK_P, DESK_W, DESK_D, DESK_TOP} from './layout';
import {skin, ReuseSunbeams} from '../../engine/noxbit/reuseSkins';   // STUDIO V3 Chunk 4: optional `v3` prop (default off = original look)

const cyl = new THREE.CylinderGeometry(1, 1, 1, 28), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(1, 20, 14);
const lampM = () => lazy('s6lamp', () => new THREE.MeshBasicMaterial({color: new THREE.Color(1.9, 1.5, 0.9)}));

export const Cabin: React.FC<{cold?: boolean; v3?: boolean}> = ({cold, v3}) => {
  const wall = skin('cabin', v3, 'wall', flat('s6cabWall', '#d8c9a6')), dado = skin('cabin', v3, 'wainscot', flat('s6cabDado', '#8a6c44')), trim = flat('s6cabTrim', '#c9a24a');
  const w = CAB.x1 - CAB.x0, cx = (CAB.x0 + CAB.x1) / 2;
  return (<>
    <group position={CABIN_OFF}><FirstClassCabin v3={v3} /></group>
    {/* front wall: closes the tube behind the camera */}
    <B m={wall} p={[cx, 1.65, CAB.front + 0.1]} s={[w + 0.3, 3.3, 0.1]} sh={false} />
    <B m={dado} p={[cx, 0.45, CAB.front + 0.03]} s={[w, 0.9, 0.04]} sh={false} />
    <B m={trim} p={[cx, 0.92, CAB.front + 0.02]} s={[w, 0.04, 0.05]} sh={false} />
    {/* VIP gold key from the aisle side, cool navy rim from the window side */}
    <pointLight position={[-12.6, 1.9, 5.9]} intensity={cold ? 1.3 : 1.1} distance={7} decay={1.4} color={cold ? '#d4e8ff' : '#ffc874'} />
    <pointLight position={[-9.7, 1.8, 3.0]} intensity={cold ? 4.2 : 3.2} distance={4} decay={1.5} color={cold ? '#3a66ff' : '#6f93ff'} />
  </>);
};

const checkerArt = () => paint(256, 256, (g) => {
  const rnd = seeded(19);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    g.fillStyle = (i + j) % 2 ? '#38435e' : '#a89c86'; g.fillRect(i * 128, j * 128, 128, 128); g.strokeStyle = 'rgba(70,74,90,.35)'; g.lineWidth = 2;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(i * 128 + rnd() * 128, j * 128); g.bezierCurveTo(i * 128 + rnd() * 128, j * 128 + 40, i * 128 + rnd() * 128, j * 128 + 90, i * 128 + rnd() * 128, j * 128 + 128); g.stroke(); }
  }
  g.strokeStyle = 'rgba(190,150,70,.8)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
});
const panelArt = () => paint(512, 512, (g) => {
  g.fillStyle = '#bfa97e'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#5a3320'; g.fillRect(0, 290, 512, 222); g.fillStyle = '#7a462a';
  for (let i = 0; i < 2; i++) { g.fillRect(24 + i * 256, 322, 208, 158); g.strokeStyle = '#3a1e12'; g.lineWidth = 6; g.strokeRect(24 + i * 256, 322, 208, 158); }
  g.fillStyle = '#c9a24a'; g.fillRect(0, 276, 512, 16); g.fillStyle = '#1f3a66'; g.fillRect(0, 244, 512, 22);
});
const apronArt = () => paint(512, 384, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 270); sky.addColorStop(0, '#5a8fd0'); sky.addColorStop(1, '#ffd9a0'); g.fillStyle = sky; g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#6a6e7c'; g.fillRect(0, 270, 512, 114); g.fillStyle = '#e8c050'; g.fillRect(0, 330, 512, 8);
  g.fillStyle = '#eef1f6'; g.beginPath(); g.ellipse(250, 250, 200, 34, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(392, 250); g.lineTo(452, 120); g.lineTo(484, 120); g.lineTo(458, 252); g.closePath(); g.fill(); g.fillStyle = '#b2392c'; g.fillRect(436, 140, 38, 26);
  g.fillStyle = '#aab2c2'; g.beginPath(); g.moveTo(210, 262); g.lineTo(300, 262); g.lineTo(200, 322); g.lineTo(164, 322); g.closePath(); g.fill();
  g.fillStyle = '#2c3a58'; for (let i = 0; i < 12; i++) g.fillRect(110 + i * 22, 238, 10, 10);
});
/** airport reskin: navy patterned terminal carpet and pale blue-grey wall panels with a gold way-finding band */
const carpetArt = () => paint(256, 256, (g) => {
  g.fillStyle = '#2f3f66'; g.fillRect(0, 0, 256, 256); const rnd = seeded(33);
  for (let i = 0; i < 260; i++) { g.fillStyle = rnd() > 0.5 ? '#3a4d7a' : '#263456'; g.fillRect(rnd() * 256, rnd() * 256, 5, 5); }
  g.fillStyle = '#c9a24a'; for (const [x, y] of [[64, 64], [192, 192]]) { g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 14, y); g.lineTo(x, y + 14); g.lineTo(x - 14, y); g.closePath(); g.fill(); }
});
const gatePanelArt = () => paint(512, 512, (g) => {
  g.fillStyle = '#c9d2dc'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#3d5478'; g.fillRect(0, 290, 512, 222); g.fillStyle = '#e9b64a'; g.fillRect(0, 262, 512, 28);
  g.strokeStyle = 'rgba(30,45,75,.35)'; g.lineWidth = 4; for (let x = 0; x <= 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 262); g.stroke(); g.beginPath(); g.moveTo(x, 290); g.lineTo(x, 512); g.stroke(); }
});
/** 2008 war room: cool grey wall panels and a slate carpet tile */
const warPanelArt = () => paint(512, 512, (g) => {
  g.fillStyle = '#b9c6da'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#2a3a5c'; g.fillRect(0, 330, 512, 182); g.fillStyle = '#8fa6c8'; g.fillRect(0, 316, 512, 14);
  g.strokeStyle = 'rgba(30,45,80,.45)'; g.lineWidth = 4; for (let x = 0; x <= 512; x += 170) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 316); g.stroke(); }
});
const slateArt = () => paint(256, 256, (g) => {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#39445c' : '#46526c'; g.fillRect(i * 128, j * 128, 128, 128); }
  g.strokeStyle = 'rgba(160,180,215,.4)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
});
/** flush fluorescent troffers on the ceiling (cold sets) */
const Troffers: React.FC = () => {
  const tube = lazy('s6tube', () => new THREE.MeshBasicMaterial({color: new THREE.Color(1.7, 2.0, 2.4)})), frame = flat('s6troffer', '#8c98ae');
  return (<>{[-1.15, 1.15].map((x) => [3.4, 5.9, 8.4].map((z) => <group key={x + ':' + z} position={[HQ.cx + x, HQ.h - 0.17, z]}>
    <B m={frame} s={[0.42, 0.05, 1.24]} sh={false} /><B m={tube} p={[0, -0.03, 0]} s={[0.32, 0.012, 1.14]} sh={false} />
  </group>))}</>);
};
const Column: React.FC<{p: V3; h: number; m: THREE.Material; cap: THREE.Material}> = ({p, h, m, cap}) => (
  <group position={p}>
    <B m={m} p={[0, 0.09, 0]} s={[0.68, 0.18, 0.68]} /><B m={cap} g={cyl} p={[0, 0.21, 0]} s={[0.34, 0.06, 0.34]} />
    <B m={m} g={cyl} p={[0, h / 2, 0]} s={[0.26, h - 0.5, 0.26]} />
    <B m={cap} g={cyl} p={[0, h - 0.25, 0]} s={[0.34, 0.06, 0.34]} /><B m={m} p={[0, h - 0.1, 0]} s={[0.7, 0.2, 0.7]} />
  </group>
);
/** 1987 executive desk: walnut top on two solid pedestals that reach the floor, brass pulls, modesty panel */
const Desk: React.FC<{v3?: boolean}> = ({v3}) => {
  const wood = skin('hq', v3, 'wood', flat('s6deskTop', '#5a2c1a')), body = flat('s6deskBody', '#3a1b12'), brass = brassM(), pad = flat('s6deskPad', '#1f5a44');
  return (<group position={DESK_P}>
    <B m={wood} p={[0, DESK_TOP - 0.03, 0]} s={[DESK_W, 0.06, DESK_D]} />
    <B m={brass} p={[0, DESK_TOP - 0.067, 0]} s={[DESK_W + 0.02, 0.012, DESK_D + 0.02]} sh={false} />
    {[-1, 1].map((k) => <group key={k} position={[k * (DESK_W / 2 - 0.3), 0, 0]}>
      <B m={body} p={[0, (DESK_TOP - 0.073) / 2, 0]} s={[0.48, DESK_TOP - 0.073, DESK_D - 0.12]} />
      {[0.15, 0.36].map((y) => <B key={y} m={brass} p={[0, y, DESK_D / 2 - 0.052]} s={[0.16, 0.022, 0.016]} sh={false} />)}
    </group>)}
    <B m={body} p={[0, 0.29, -0.2]} s={[DESK_W - 1.08, 0.4, 0.05]} />
    <B m={pad} p={[0, DESK_TOP + 0.002, -0.06]} s={[0.62, 0.006, 0.4]} sh={false} />
  </group>);
};
/** `counter`: the same enclosed bank room dressed as the ticket hall (its own sign; no cabinets, no executive desk) */
export const AirlineHQ: React.FC<{counter?: boolean; gate?: boolean; war?: boolean; cold?: boolean; v3?: boolean}> = ({counter, gate, war, cold, v3}) => {
  const w = HQ.x1 - HQ.x0, d = HQ.front - HQ.back, cz = (HQ.back + HQ.front) / 2, cx = HQ.cx, H = HQ.h;
  const env = war ? 'hqWar' as const : gate ? 'gate' as const : 'hq' as const;   // STUDIO V3 skin variant
  const floor = skin(env, v3, 'floor', lazy(war ? 's6floorWar' : gate ? 's6floorGate' : 's6floor', () => { const t = war ? slateArt() : gate ? carpetArt() : checkerArt(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2.2, d / 2.2); return lookToon({map: t}); }));
  const wallM = (k: string, rx: number) => skin(env, v3, 'wall', lazy((war ? 's6wwall' : gate ? 's6gwall' : 's6wall') + k, () => { const t = war ? warPanelArt() : gate ? gatePanelArt() : panelArt(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(rx, 1); return lookToon({map: t}); }));
  const wains = skin(env, v3, 'wainscot', flat('s6wains', '#5a3320'));
  const sign = textured(war ? 's6signWar' : gate ? 's6signGate' : counter ? 's6signCtr' : 's6sign', () => drawPlaque([[gate ? 'GATE 4' : counter ? 'TICKET COUNTER' : 'AIRLINE HEADQUARTERS', 1, '#f6e7b4'], [gate ? 'NOW BOARDING  ·  FIRST CLASS' : counter ? 'FIRST CLASS  ·  1987' : war ? 'EXECUTIVE FLOOR' : 'FINANCE DEPT.  ·  1987', 0.62, '#e9b64a']], {w: 1280, h: 340, bg: '#14284a', border: '#e9b64a', inner: '#e9b64a', rivets: true}), {emissive: '#0a1426'});
  const apron = lazy('s6apron', () => new THREE.MeshBasicMaterial({map: apronArt()}));
  const marble = textured('s6marble', marbleArt), brass = brassM(), chrome = chromeM(), ceil = skin(env, v3, 'ceil', flat('s6ceil', '#cfc2a2')), beam = flat('s6beam', '#a98a58'), wood = flat('s6frame', '#4a2a18');
  const cab = skin('hq', v3, 'metal', flat('s6cab', '#7d8794')), cabD = flat('s6cabD', '#5a6270'), shade = flat('s6shade', '#2f6f53'), pot = flat('s6pot', '#9a4a2a'), leaf = flat('s6leaf', '#2f7a4a');
  return (<group>
    <mesh geometry={plane} material={floor} position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d, 1]} receiveShadow />
    <B m={wallM('back', 3)} p={[cx, H / 2, HQ.back - 0.05]} s={[w, H, 0.1]} sh={false} />
    <B m={wallM('side', 4)} p={[HQ.x0 - 0.05, H / 2, cz]} s={[0.1, H, d]} sh={false} /><B m={wallM('side', 4)} p={[HQ.x1 + 0.05, H / 2, cz]} s={[0.1, H, d]} sh={false} />
    <B m={wallM('front', 3)} p={[cx, H / 2, HQ.front + 0.05]} r={[0, Math.PI, 0]} s={[w, H, 0.1]} sh={false} />
    {v3 && <>{/* STUDIO V3: plaster walls get a 1 m wainscot (plank, or riveted navy panels at the gate) + brass rail; sun shafts through the apron windows */}
      <B m={wains} p={[cx, 0.5, HQ.back + 0.02]} s={[w, 1.0, 0.04]} sh={false} /><B m={wains} p={[cx, 0.5, HQ.front - 0.02]} s={[w, 1.0, 0.04]} sh={false} />
      <B m={wains} p={[HQ.x0 + 0.02, 0.5, cz]} s={[0.04, 1.0, d]} sh={false} /><B m={wains} p={[HQ.x1 - 0.02, 0.5, cz]} s={[0.04, 1.0, d]} sh={false} />
      <B m={brass} p={[cx, 1.02, HQ.back + 0.04]} s={[w, 0.04, 0.04]} sh={false} />
      {!war && !cold && <ReuseSunbeams env="hq" />}
    </>}
    {/* ceiling with beams and a brass cove */}
    <B m={ceil} p={[cx, H + 0.1, cz]} s={[w + 0.3, 0.2, d + 0.3]} sh={false} />
    {[0, 1, 2, 3].map((i) => <B key={i} m={beam} p={[cx, H - 0.07, HQ.back + 0.7 + i * (d / 4)]} s={[w, 0.14, 0.2]} sh={false} />)}
    {[0.33, 0.67].map((u) => <B key={u} m={beam} p={[HQ.x0 + w * u, H - 0.07, cz]} s={[0.2, 0.14, d]} sh={false} />)}
    <B m={brass} p={[cx, H - 0.05, HQ.back + 0.08]} s={[w, 0.1, 0.16]} sh={false} />
    {[[HQ.x0 + 0.5, HQ.back + 0.6], [HQ.x1 - 0.5, HQ.back + 0.6]].map(([x, z]) => <Column key={x} p={[x, 0, z]} h={H - 0.1} m={marble} cap={brass} />)}
    {/* navy sign over the desk */}
    <B m={brass} p={[cx, war ? 3.08 : 1.98, HQ.back + 0.012]} s={[2.72, 0.76, 0.02]} sh={false} />
    <B m={sign} g={plane} p={[cx, war ? 3.08 : 1.98, HQ.back + 0.027]} s={[2.62, 0.696, 1]} sh={false} />
    {(war || cold) && <Troffers />}
    {/* two windows onto the apron */}
    {[-2.2, 2.2].map((x) => <group key={x} position={[cx + x, 1.62, HQ.back + 0.02]}>
      <B m={wood} s={[1.24, 1.0, 0.04]} sh={false} /><B m={apron} g={plane} p={[0, 0, 0.024]} s={[1.12, 0.88, 1]} sh={false} />
      <B m={wood} p={[0, 0, 0.036]} s={[0.035, 0.88, 0.016]} sh={false} /><B m={wood} p={[0, -0.53, 0.07]} s={[1.32, 0.05, 0.14]} sh={false} />
    </group>)}
    {/* filing cabinets against the back wall (where the vault used to be) */}
    {!counter && !gate && !war && [-0.78, -0.26, 0.26, 0.78].map((x) => <group key={x} position={[cx + x, 0, HQ.back + 0.36]}>
      <B m={cab} p={[0, 0.56, 0]} s={[0.48, 1.12, 0.52]} />
      {[0.2, 0.56, 0.92].map((y) => <group key={y}><B m={cabD} p={[0, y, 0.265]} s={[0.42, 0.31, 0.014]} sh={false} /><B m={chrome} p={[0, y + 0.07, 0.282]} s={[0.14, 0.025, 0.02]} sh={false} /></group>)}
    </group>)}
    {/* potted palms */}
    {[HQ.x0 + 0.55, HQ.x1 - 0.55].map((x) => <group key={x} position={[x, 0, 4.3]}>
      <B m={pot} g={cyl} p={[0, 0.2, 0]} s={[0.2, 0.4, 0.2]} />
      {Array.from({length: 7}, (_, i) => <B key={i} m={leaf} g={sph} p={[Math.cos(i * 0.9) * 0.17, 0.72 + (i % 3) * 0.12, Math.sin(i * 0.9) * 0.17]} r={[Math.sin(i) * 0.6, i, Math.cos(i) * 0.7]} s={[0.07, 0.32, 0.1]} />)}
    </group>)}
    {[-1.9, 1.9].map((x) => <group key={x} position={[cx + x, 0, 5.0]}>
      <B m={brass} g={cyl} p={[0, 3.4, 0]} s={[0.012, 0.9, 0.012]} sh={false} /><B m={shade} g={cyl} p={[0, 2.88, 0]} s={[0.3, 0.2, 0.3]} sh={false} /><B m={lampM()} g={sph} p={[0, 2.78, 0]} s={[0.12, 0.12, 0.12]} sh={false} />
      <pointLight position={[0, 2.5, 0.3]} intensity={war || cold ? 1.5 : 2.4} distance={7} decay={1.5} color={war || cold ? '#cfe4ff' : '#ffd89a'} />
    </group>)}
    <pointLight position={[cx - 0.6, 1.9, 8.8]} intensity={war || cold ? 1.1 : 1.6} distance={8} decay={1.4} color={war || cold ? '#c4dcff' : '#ffd48a'} />
    <pointLight position={[cx + 2.4, 1.7, 3.4]} intensity={2.6} distance={5} decay={1.5} color="#6f93ff" />
    {!counter && !gate && !war && <Desk v3={v3} />}
  </group>);
};
export {INK, label};
