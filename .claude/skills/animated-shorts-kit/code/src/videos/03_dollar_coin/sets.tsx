// The two NEW 3D sets of Short #2: the bank lobby and the first-class cabin. Both are open toward +z (no front wall, no ceiling),
// so the camera can look in; both stand in free pockets behind the downtown block (see layout.ts). Static geometry only.
import React, {useMemo} from 'react';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import {drawPlaque, INK} from '../../engine/look/draw';
import {lookToon} from '../../engine/look/look';
import {lazy, paint, label, flat, textured, B, brassM, chromeM, seeded, BankCounter, marbleArt, MintBoxStack, CoinStacks} from './props';
import {HOME_X0, HOME_X1, HOME_BACK, HOME_FRONT, BK, BK_BACK, BK_X0, BK_X1, BK_FRONT, COUNTER, COUNTER_W, VAULT, CB, CB_BACK, CB_X0, CB_X1, CB_FRONT, SEAT_L, SEAT_R, SEAT_YAW, TRAY_Y, CONSOLE_X, CONSOLE_Z, MH_X0, MH_X1, MH_BACK, MH_FRONT, MH_H} from './layout';
import type {V3} from '../../engine/core/clock';
import {skin, ReuseSunbeams, type BeamSpec} from '../../engine/noxbit/reuseSkins';   // STUDIO V3 Chunk 4: optional `v3` prop (default off = original look)

const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 28), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(1, 24, 16);
const lampM = () => lazy('setLamp', () => new THREE.MeshBasicMaterial({color: new THREE.Color(1.9, 1.5, 0.9), toneMapped: true}));

/** FULL CEILING: a slab whose underside is at y, spanning the room plus 0.6 m toward the open front, with cross beams, so no sky or void shows at the top.
 *  It casts and receives no shadow (the sun must not black the room out) and carries a cove trim along the three walls. */
const Ceiling: React.FC<{x0: number; x1: number; back: number; front: number; y: number; m: THREE.Material; beam: THREE.Material; trim: THREE.Material; nb?: number}> = ({x0, x1, back, front, y, m, beam, trim, nb = 4}) => {
  const w = x1 - x0, cx = (x0 + x1) / 2, d = front - back + 0.6, cz = (back + front + 0.6) / 2;
  return (
    <group>
      <B m={m} p={[cx, y + 0.1, cz]} s={[w + 0.3, 0.2, d + 0.3]} sh={false} />
      {Array.from({length: nb}, (_, i) => <B key={'b' + i} m={beam} p={[cx, y - 0.07, back + 0.5 + (i + 0.5) * ((front - back) / nb)]} s={[w, 0.14, 0.2]} sh={false} />)}
      {[0.33, 0.67].map((u) => <B key={'l' + u} m={beam} p={[x0 + w * u, y - 0.07, cz]} s={[0.2, 0.14, d]} sh={false} />)}
      <B m={trim} p={[cx, y - 0.05, back + 0.08]} s={[w, 0.1, 0.16]} sh={false} />
      <B m={trim} p={[x0 + 0.08, y - 0.05, cz]} s={[0.16, 0.1, d]} sh={false} /><B m={trim} p={[x1 - 0.08, y - 0.05, cz]} s={[0.16, 0.1, d]} sh={false} />
    </group>
  );
};
/** classical column (marble shaft, brass collars, square plinth and abacus), base on the floor at p */
const Column: React.FC<{p: V3; h: number; r?: number; m: THREE.Material; cap: THREE.Material}> = ({p, h, r = 0.26, m, cap}) => (
  <group position={p}>
    <B m={m} p={[0, 0.09, 0]} s={[r * 2.6, 0.18, r * 2.6]} /><B m={cap} g={cyl} p={[0, 0.21, 0]} s={[r * 1.3, 0.06, r * 1.3]} />
    <B m={m} g={cyl} p={[0, h / 2, 0]} s={[r, h - 0.5, r]} />
    <B m={cap} g={cyl} p={[0, h - 0.25, 0]} s={[r * 1.3, 0.06, r * 1.3]} /><B m={m} p={[0, h - 0.1, 0]} s={[r * 2.7, 0.2, r * 2.7]} />
  </group>
);

// ====================================================================================================================
// BANK LOBBY: marble checker floor, panelled walls, teller counter with brass cage, vault door, pendant lamps, rope stanchions
// ====================================================================================================================
/** polished marble tiles: cream and grey-green squares with veins and a thin gold joint */
const checkerArt = () => paint(256, 256, (g) => {
  const rnd = seeded(19);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    g.fillStyle = (i + j) % 2 ? '#a9b0a2' : '#efe8d8'; g.fillRect(i * 128, j * 128, 128, 128);
    g.strokeStyle = 'rgba(95,100,92,.38)'; g.lineWidth = 2;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(i * 128 + rnd() * 128, j * 128); g.bezierCurveTo(i * 128 + rnd() * 128, j * 128 + 40, i * 128 + rnd() * 128, j * 128 + 90, i * 128 + rnd() * 128, j * 128 + 128); g.stroke(); }
  }
  g.strokeStyle = 'rgba(190,150,70,.8)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
});
const panelArt = () => paint(512, 512, (g) => {
  g.fillStyle = '#efe4c8'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#6e3b22'; g.fillRect(0, 300, 512, 212); g.fillStyle = '#8d4a2a';
  for (let i = 0; i < 2; i++) { g.fillRect(24 + i * 256, 330, 208, 150); g.strokeStyle = '#4a2416'; g.lineWidth = 6; g.strokeRect(24 + i * 256, 330, 208, 150); }
  g.fillStyle = '#c9b88e'; g.fillRect(0, 288, 512, 16);
  g.strokeStyle = 'rgba(120,100,60,.25)'; g.lineWidth = 3; g.strokeRect(40, 40, 432, 220);
});
const Wall: React.FC<{p: V3; s: V3; rx: number; ry?: number; v3?: boolean}> = ({p, s, rx, ry = 0, v3}) => {
  const m = lazy('bankPanel' + rx, () => { const t = panelArt(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(rx, 1); return lookToon({map: t}); });
  return <B m={skin('bank', v3, 'wall', m)} p={p} s={s} r={[0, ry, 0]} />;
};
// ---- Day 2 (Studio v3 set density): wall dressing drawn ONLY with `v3` (portrait, sconces, potted plants, windows with an exterior view) ----
const portraitArt = () => paint(384, 480, (g) => {
  const bg = g.createRadialGradient(192, 200, 30, 192, 240, 300); bg.addColorStop(0, '#3f6b55'); bg.addColorStop(1, '#14281f'); g.fillStyle = bg; g.fillRect(0, 0, 384, 480);
  g.fillStyle = '#1b1b22'; g.beginPath(); g.moveTo(40, 480); g.bezierCurveTo(60, 330, 120, 300, 192, 300); g.bezierCurveTo(264, 300, 324, 330, 344, 480); g.fill();   // coat
  g.fillStyle = '#f1ead8'; g.beginPath(); g.moveTo(160, 300); g.lineTo(192, 380); g.lineTo(224, 300); g.fill();                                                        // shirt
  g.fillStyle = '#9b1c22'; g.beginPath(); g.moveTo(180, 318); g.lineTo(204, 318); g.lineTo(192, 340); g.fill();                                                        // bow tie
  g.fillStyle = '#e8c9a6'; g.beginPath(); g.ellipse(192, 215, 66, 84, 0, 0, 7); g.fill();                                                                             // face
  g.fillStyle = '#e9e4d8'; g.beginPath(); g.ellipse(150, 265, 34, 22, 0.5, 0, 7); g.ellipse(234, 265, 34, 22, -0.5, 0, 7); g.fill();                               // mutton chops
  g.fillStyle = '#121216'; g.fillRect(122, 60, 140, 86); g.fillRect(96, 140, 192, 16); g.fillStyle = '#9b1c22'; g.fillRect(122, 124, 140, 12);                       // top hat
  g.fillStyle = '#121216'; g.beginPath(); g.arc(166, 210, 7, 0, 7); g.arc(218, 210, 7, 0, 7); g.fill();
  g.strokeStyle = '#d9b25a'; g.lineWidth = 4; g.beginPath(); g.arc(218, 210, 18, 0, 7); g.stroke(); g.beginPath(); g.moveTo(234, 220); g.lineTo(250, 300); g.stroke();   // monocle
  g.strokeStyle = '#5a3a26'; g.lineWidth = 5; g.beginPath(); g.moveTo(170, 255); g.quadraticCurveTo(192, 248, 214, 255); g.stroke();                                 // stern mouth
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 30; g.strokeRect(0, 0, 384, 480);
});
const exteriorArt = () => paint(512, 512, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, '#6fa7dd'); sky.addColorStop(0.55, '#cfe3f2'); sky.addColorStop(1, '#f6e2b8'); g.fillStyle = sky; g.fillRect(0, 0, 512, 512);
  const rnd = seeded(77);
  for (let i = 0; i < 6; i++) { const x = i * 96 - 20 + rnd() * 30, h = 160 + rnd() * 170, w = 80 + rnd() * 40; g.fillStyle = ['#b98d6a', '#c9b08c', '#9c7a62', '#d2bfa0'][i % 4]; g.fillRect(x, 512 - h, w, h);
    g.fillStyle = 'rgba(255,236,190,.85)'; for (let r = 0; r < Math.floor(h / 36) - 1; r++) for (let c = 0; c < 3; c++) g.fillRect(x + 12 + c * (w - 24) / 3, 512 - h + 18 + r * 36, (w - 24) / 3 - 10, 18); }
  g.fillStyle = '#4f7a3c'; for (const [x, y, r] of [[90, 390, 70], [140, 360, 60], [400, 400, 76], [450, 370, 54]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = '#5b4030'; g.fillRect(108, 400, 16, 112); g.fillRect(418, 410, 16, 102);
  const haze = g.createLinearGradient(0, 300, 0, 512); haze.addColorStop(0, 'rgba(255,230,180,0)'); haze.addColorStop(1, 'rgba(255,230,180,.45)'); g.fillStyle = haze; g.fillRect(0, 300, 512, 212);
});
/** framed portrait on a wall whose inner face is at `p`, facing yaw `ry` (0 = +z) */
const Portrait: React.FC<{p: V3; ry: number}> = ({p, ry}) => {
  const art = lazy('bkPortraitM', () => lookToon({map: portraitArt()})), frame = brassM(), dark = flat('bkFrameD', '#3a2412');
  const plaque = textured('bkPortraitPl', () => drawPlaque([['FOUNDER 1888', 1, '#3a2412']], {w: 512, h: 96, bg: '#d9b25a', border: '#7a5a20'}));
  return (<group position={p} rotation={[0, ry, 0]}>
    <B m={dark} p={[0, 0, 0.02]} s={[0.86, 1.06, 0.04]} />
    {[[0, 0.5, 0.86, 0.08], [0, -0.5, 0.86, 0.08], [-0.41, 0, 0.08, 1.06], [0.41, 0, 0.08, 1.06]].map(([x, y, w, h], i) => <B key={i} m={frame} p={[x, y, 0.05]} s={[w, h, 0.05]} />)}
    <B m={art} g={plane} p={[0, 0, 0.042]} s={[0.74, 0.92, 1]} sh={false} />
    <B m={plaque} g={plane} p={[0, -0.64, 0.012]} s={[0.4, 0.075, 1]} sh={false} />
  </group>);
};
/** wall sconce: brass backplate + arm + glowing frosted tulip shade + a small warm point light */
const Sconce: React.FC<{p: V3; ry: number; light?: boolean}> = ({p, ry, light = true}) => {
  const brass = brassM(), glow = lazy('bkSconceGlow', () => new THREE.MeshBasicMaterial({color: new THREE.Color(2.1, 1.55, 0.85), toneMapped: true}));
  return (<group position={p} rotation={[0, ry, 0]}>
    <B m={brass} g={cyl} p={[0, 0, 0.012]} r={[Math.PI / 2, 0, 0]} s={[0.07, 0.024, 0.07]} />
    <B m={brass} p={[0, 0.04, 0.09]} s={[0.025, 0.025, 0.16]} />
    <B m={brass} g={cyl} p={[0, 0.07, 0.16]} s={[0.035, 0.04, 0.035]} />
    <B m={glow} g={cyl} p={[0, 0.15, 0.16]} s={[0.075, 0.13, 0.075]} sh={false} />
    {light && <pointLight position={[0, 0.15, 0.32]} intensity={2.2} distance={3.2} decay={1.6} color={'#ffcf8a'} />}
  </group>);
};
/** potted plant standing on the floor at p: terracotta pot with a rim, soil, a fan of leaf blades (deterministic) */
const PottedPlant: React.FC<{p: V3; seed?: number; h?: number}> = ({p, seed = 3, h = 1.0}) => {
  const pot = flat('bkPot', '#b55e36'), rim = flat('bkPotRim', '#c9744a'), soil = flat('bkSoil', '#3b2a1c'), leaf = flat('bkLeaf', '#3f7f3a'), leafL = flat('bkLeafL', '#5f9e45');
  const rnd = seeded(seed), blades = Array.from({length: 11}, (_, i) => ({a: (i / 11) * Math.PI * 2 + rnd() * 0.4, t: 0.35 + rnd() * 0.45, l: h * (0.55 + rnd() * 0.45)}));
  return (<group position={p}>
    <B m={pot} g={cyl} p={[0, 0.2, 0]} s={[0.21, 0.4, 0.21]} /><B m={rim} g={cyl} p={[0, 0.41, 0]} s={[0.24, 0.06, 0.24]} /><B m={soil} g={cyl} p={[0, 0.43, 0]} s={[0.2, 0.02, 0.2]} sh={false} />
    {blades.map((b, i) => <group key={i} position={[0, 0.43, 0]} rotation={[0, b.a, 0]}><group rotation={[b.t, 0, 0]}>
      <B m={i % 2 ? leaf : leafL} p={[0, b.l / 2, 0]} s={[0.09, b.l, 0.02]} />
    </group></group>)}
  </group>);
};
/** window in a wall: painted exterior backdrop (self-lit daylight), wood frame, mullion cross, sill. p = centre on the wall's inner face */
const WallWindow: React.FC<{p: V3; ry: number; w?: number; h?: number}> = ({p, ry, w = 1.2, h = 1.05}) => {
  const view = lazy('bkWinView', () => new THREE.MeshBasicMaterial({map: exteriorArt(), toneMapped: true, color: new THREE.Color(1.12, 1.08, 1.02)}));
  const fr = flat('bkWinFrame', '#5a3420'), sill = flat('bkWinSill', '#d8cdb4'), glass = lazy('bkWinGlass', () => new THREE.MeshBasicMaterial({color: '#dff0ff', transparent: true, opacity: 0.12, depthWrite: false}));
  return (<group position={p} rotation={[0, ry, 0]}>
    <B m={view} g={plane} p={[0, 0, 0.006]} s={[w, h, 1]} sh={false} />
    <B m={glass} g={plane} p={[0, 0, 0.03]} s={[w, h, 1]} sh={false} />
    {[[0, h / 2 + 0.04, w + 0.16, 0.08], [0, -h / 2 - 0.04, w + 0.16, 0.08], [-w / 2 - 0.04, 0, 0.08, h + 0.16], [w / 2 + 0.04, 0, 0.08, h + 0.16]].map(([x, y, a, b], i) => <B key={i} m={fr} p={[x, y, 0.04]} s={[a, b, 0.08]} />)}
    <B m={fr} p={[0, 0, 0.035]} s={[0.04, h, 0.04]} /><B m={fr} p={[0, 0.05, 0.035]} s={[w, 0.04, 0.04]} />
    <B m={sill} p={[0, -h / 2 - 0.1, 0.09]} s={[w + 0.3, 0.05, 0.18]} />
  </group>);
};
/** the whole v3 dressing of the bank lobby (BK_X0 6.9 / BK_X1 14.1 / BK_BACK -21.8 inner faces) */
const BankDressing: React.FC = () => (<group>
  {/* back wall, left of the counter sign: founder portrait between two sconces */}
  <Portrait p={[8.35, 2.05, BK_BACK]} ry={0} />
  <Sconce p={[7.7, 2.15, BK_BACK]} ry={0} /><Sconce p={[9.0, 2.15, BK_BACK]} ry={0} />
  {/* left wall: window below the clerestory, sconces either side, plant by the wall */}
  <WallWindow p={[BK_X0, 1.82, -18.3]} ry={Math.PI / 2} w={1.1} h={0.95} />
  <Sconce p={[BK_X0, 2.15, -16.9]} ry={Math.PI / 2} /><Sconce p={[BK_X0, 2.15, -19.7]} ry={Math.PI / 2} light={false} />
  <PottedPlant p={[7.3, 0, -16.75]} seed={3} h={1.05} />
  {/* right wall: big window with the street outside, sconces, plant in the front corner */}
  <WallWindow p={[BK_X1, 1.85, -17.4]} ry={-Math.PI / 2} w={1.5} h={1.1} />
  <Sconce p={[BK_X1, 2.15, -16.15]} ry={-Math.PI / 2} /><Sconce p={[BK_X1, 2.15, -18.65]} ry={-Math.PI / 2} light={false} />
  <PottedPlant p={[13.65, 0, -13.55]} seed={9} h={1.15} />
  <PottedPlant p={[13.7, 0, -19.9]} seed={21} h={0.9} />
</group>);
export const BankLobby: React.FC<{v3?: boolean}> = ({v3}) => {
  const w = BK_X1 - BK_X0, cx = (BK_X0 + BK_X1) / 2, d = BK_FRONT - BK_BACK, cz = (BK_BACK + BK_FRONT) / 2;
  const floor = lazy('bankFloor', () => { const t = checkerArt(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2.2, d / 2.2); return lookToon({map: t}); });
  const steel = flat('vaultSteel', '#9aa3b0'), steelD = flat('vaultSteelD', '#586170'), brass = brassM(), chrome = chromeM(), wood = skin('bank', v3, 'wood', flat('bkWood', '#6e3b22')), trim = flat('bkTrim', '#d8cdb4');
  const sign = textured('bankSign2', () => drawPlaque([['BANK', 1, '#f6e7b4']], {w: 1024, h: 300, bg: '#27493f', border: '#e9b64a', inner: '#e9b64a', rivets: true}), {emissive: '#0c2018'});
  const lamp = lampM(), shade = flat('bkShade', '#2f6f53'), marble = textured('bankColMarble', marbleArt), velvet = flat('bkVelvet', '#4e0f1a'), ceilM = flat('bkCeil', '#e6dcc2'), beamM = flat('bkBeam', '#a98a58');
  const door = VAULT;
  return (
    <group>
      <Ceiling x0={BK_X0} x1={BK_X1} back={BK_BACK} front={BK_FRONT} y={3.8} m={skin('bank', v3, 'ceil', ceilM)} beam={beamM} trim={brass} nb={4} />
      {v3 && <>{/* STUDIO V3: plaster walls get a plank wainscot (the legacy panel art painted one in) + a clerestory shaft */}
        <B m={skin('bank', v3, 'wainscot', wood)} p={[cx, 0.6, BK_BACK + 0.02]} s={[w, 1.2, 0.04]} />
        <B m={skin('bank', v3, 'wainscot', wood)} p={[BK_X0 + 0.02, 0.6, cz]} s={[0.04, 1.2, d]} /><B m={skin('bank', v3, 'wainscot', wood)} p={[BK_X1 - 0.02, 0.6, cz]} s={[0.04, 1.2, d]} />
        <B m={trim} p={[cx, 1.22, BK_BACK + 0.04]} s={[w, 0.05, 0.05]} sh={false} />
        <ReuseSunbeams env="bank" />
        <BankDressing />
      </>}
      {/* tall marble columns: two flank the lobby on the left, one on the right, one beside the vault */}
      {[[BK_X0 + 0.6, -20.9], [BK_X0 + 0.6, -15.4], [BK_X1 - 0.6, -15.4], [BK_X1 - 0.3, -20.9]].map(([x, z], i) => <Column key={'c' + i} p={[x, 0, z]} h={3.7} r={0.26} m={marble} cap={brass} />)}
      <mesh geometry={plane} material={floor} position={[cx, 0, cz + 0.6]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d + 1.2, 1]} receiveShadow />
      <Wall p={[cx, 1.9, BK_BACK - 0.05]} s={[w, 3.8, 0.1]} rx={3} v3={v3} />
      <Wall p={[BK_X0 - 0.05, 1.9, cz]} s={[0.1, 3.8, d]} rx={3} v3={v3} />
      <Wall p={[BK_X1 + 0.05, 1.9, cz]} s={[0.1, 3.8, d]} rx={3} v3={v3} />
      <B m={trim} p={[cx, 3.85, BK_BACK + 0.05]} s={[w, 0.1, 0.25]} />
      <B m={brass} p={[cx + 0.55, 3.08, BK_BACK + 0.012]} s={[3.0, 0.98, 0.02]} sh={false} />
      <B m={sign} g={plane} p={[cx + 0.55, 3.08, BK_BACK + 0.026]} s={[2.9, 0.9, 1]} sh={false} />
      {/* vault door: heavy round steel door in a frame, wheel handle, bolts (visible beside / above the counter) */}
      <B m={steelD} g={cyl} p={[door[0], door[1], BK_BACK + 0.05]} r={[Math.PI / 2, 0, 0]} s={[0.95, 0.08, 0.95]} />
      <B m={brass} g={cyl} p={[door[0], door[1], BK_BACK + 0.1]} r={[Math.PI / 2, 0, 0]} s={[0.9, 0.03, 0.9]} />
      <group position={door} scale={0.7}>
        <B m={steelD} g={cyl} r={[Math.PI / 2, 0, 0]} s={[1.15, 0.12, 1.15]} />
        <B m={steel} g={cyl} p={[0, 0, 0.09]} r={[Math.PI / 2, 0, 0]} s={[0.98, 0.1, 0.98]} />
        <B m={steelD} g={cyl} p={[0, 0, 0.16]} r={[Math.PI / 2, 0, 0]} s={[0.5, 0.06, 0.5]} />
        <B m={brass} g={cyl} p={[0, 0, 0.21]} r={[Math.PI / 2, 0, 0]} s={[0.12, 0.08, 0.12]} />
        {[0, 1, 2, 3, 4, 5].map((i) => <B key={i} m={brass} p={[Math.cos(i * Math.PI / 3 + 0.3) * 0.3, Math.sin(i * Math.PI / 3 + 0.3) * 0.3, 0.22]} r={[0, 0, i * Math.PI / 3 + 0.3]} s={[0.4, 0.04, 0.04]} />)}
        {Array.from({length: 12}, (_, i) => <B key={i} m={chrome} g={cyl} p={[Math.cos(i * Math.PI / 6) * 0.88, Math.sin(i * Math.PI / 6) * 0.88, 0.14]} r={[Math.PI / 2, 0, 0]} s={[0.035, 0.05, 0.035]} />)}
      </group>
      <BankCounter p={COUNTER} w={COUNTER_W} />
      {/* velvet rope stanchions: queue line in front of the counter (brass posts, thick red velvet ropes sagging between them) */}
      {[-1.9, -0.15, 1.6].map((x, i) => <group key={i} position={[cx + x, 0, -16.2]}>
        <B m={brass} g={cyl} p={[0, 0.5, 0]} s={[0.03, 1.0, 0.03]} /><B m={brass} g={cyl} p={[0, 0.025, 0]} s={[0.15, 0.05, 0.15]} /><B m={brass} g={sph} p={[0, 1.03, 0]} s={[0.06, 0.06, 0.06]} />
      </group>)}
      {[-1.025, 0.725].map((x, i) => <group key={'r' + i} position={[cx + x, 0.88, -16.2]}>
        <B m={velvet} g={cyl} r={[0, 0, Math.PI / 2]} p={[-0.43, -0.015, 0]} s={[0.032, 0.9, 0.032]} /><B m={velvet} g={cyl} r={[0, 0, Math.PI / 2]} p={[0.43, -0.015, 0]} s={[0.032, 0.9, 0.032]} />
        <B m={velvet} g={cyl} r={[0, 0, Math.PI / 2]} p={[0, -0.075, 0]} s={[0.036, 0.9, 0.036]} />
      </group>)}
      {/* pendant lamps */}
      {[-2.0, 1.6].map((x, i) => <group key={i} position={[cx + x, 0, -17.6]}>
        <B m={brass} g={cyl} p={[0, 3.4, 0]} s={[0.012, 0.9, 0.012]} /><B m={shade} g={cyl} p={[0, 2.88, 0]} s={[0.3, 0.2, 0.3]} /><B m={lamp} g={sph} p={[0, 2.78, 0]} s={[0.12, 0.12, 0.12]} sh={false} />
        <pointLight position={[0, 2.5, 0.3]} intensity={5.5} distance={7} decay={1.5} color={'#ffe2b0'} />
      </group>)}
      <pointLight position={[cx, 1.8, -14.6]} intensity={6.5} distance={8} decay={1.4} color={'#ffd9a0'} />
      <pointLight position={[cx, 3.3, -19.0]} intensity={5} distance={8} decay={1.5} color={'#ffe2b0'} />
      <B m={wood} p={[BK_X0 + 0.45, 0.3, -15.2]} s={[0.7, 0.6, 1.6]} /><B m={wood} p={[BK_X0 + 0.3, 0.75, -15.2]} s={[0.12, 0.5, 1.6]} />
    </group>
  );
};

// ====================================================================================================================
// FIRST-CLASS CABIN: navy carpet, cream side walls with overhead bins, a back wall of windows (sky + clouds), two wide seats, aisle lights
// ====================================================================================================================
const skyArt = () => paint(512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#3f86d6'); gr.addColorStop(0.7, '#9cc8ee'); gr.addColorStop(1, '#e8f2fa');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512); const rnd = seeded(31);
  for (let i = 0; i < 7; i++) { const x = rnd() * 512, y = 180 + rnd() * 300; g.fillStyle = 'rgba(255,255,255,.9)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 34 - 70, y + (k % 2) * -14, 56, 30, 0, 0, 7); g.fill(); } }
});
const carpetArt = () => paint(256, 256, (g) => {
  g.fillStyle = '#6e5d4c'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#7f6d5a'; g.lineWidth = 5;
  for (let i = -256; i < 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); }
  g.fillStyle = '#b8955a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(32 + i * 64, 32 + j * 64, 4, 0, 7); g.fill(); }
});
export const woodGrainArt = () => paint(256, 256, (g) => {
  g.fillStyle = '#7a4a2a'; g.fillRect(0, 0, 256, 256); const rnd = seeded(913);
  for (let i = 0; i < 46; i++) { const y = rnd() * 256, a = 0.1 + rnd() * 0.22; g.strokeStyle = rnd() > 0.5 ? `rgba(40,20,8,${a})` : `rgba(190,130,80,${a})`; g.lineWidth = 1 + rnd() * 3;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + (rnd() - 0.5) * 18, 170, y + (rnd() - 0.5) * 18, 256, y + (rnd() - 0.5) * 10); g.stroke(); }
});
const rbox = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, r);
/** luxury pod seat facing +z, base on the floor at p: tan leather shell with side wings, plush cream cushion and backrest, headrest pillow, wood-grain side
 *  console (a solid pedestal standing on the floor) at the right-hand side, with a brass-edged top; the champagne flute stands on it (set.tsx) */
const AirSeat: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => {
  const tan = flat('podTan', '#9a7142'), tanD = flat('podTanD', '#76562f'), cream = flat('podCream', '#e3d0a8'), pillow = flat('podPillow', '#f7eddc'), steel = brassM();
  const wood = textured('podWood', woodGrainArt, {emissive: '#2a1608'}), woodD = flat('podWoodD', '#3a2112');
  const g = useMemo(() => ({base: rbox(0.9, 0.2, 0.92, 0.07), cush: rbox(0.76, 0.2, 0.72, 0.08), back: rbox(0.8, 1.08, 0.24, 0.1), shell: rbox(0.94, 1.22, 0.16, 0.09), wing: rbox(0.12, 0.84, 0.56, 0.05),
    head: rbox(0.5, 0.26, 0.12, 0.06), arm: rbox(0.1, 0.1, 0.62, 0.04), ped: rbox(0.4, 0.58, 0.84, 0.04), top: rbox(0.48, 0.04, 0.92, 0.015), edge: rbox(0.5, 0.012, 0.94, 0.005)}), []);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <B m={tanD} g={g.base} p={[0, 0.1, 0.02]} s={[1, 1, 1]} />
      <B m={cream} g={g.cush} p={[0, 0.3, 0.06]} s={[1, 1, 1]} />
      <B m={tan} g={g.shell} p={[0, 0.82, -0.44]} s={[1, 1, 1]} />
      <B m={cream} g={g.back} p={[0, 0.84, -0.3]} r={[-0.1, 0, 0]} s={[1, 1, 1]} />
      <B m={pillow} g={g.head} p={[0, 1.32, -0.2]} r={[-0.1, 0, 0]} s={[1, 1, 1]} />
      {[-1, 1].map((k) => <B key={'w' + k} m={tan} g={g.wing} p={[k * 0.47, 0.76, -0.14]} s={[1, 1, 1]} />)}
      {[-1, 1].map((k) => <B key={'a' + k} m={tan} g={g.arm} p={[k * 0.44, 0.64, 0.04]} s={[1, 1, 1]} />)}
      {/* SIDE CONSOLE: pedestal from the floor, wood-grain top at TRAY_Y (0.62), brass edge + kick plate */}
      <group position={[CONSOLE_X, 0, CONSOLE_Z]}>
        <B m={woodD} g={g.ped} p={[0, 0.29, 0]} s={[1, 1, 1]} />
        <B m={steel} p={[0, 0.03, 0]} s={[0.43, 0.06, 0.87]} sh={false} />
        <B m={wood} g={g.top} p={[0, TRAY_Y - 0.02, 0]} s={[1, 1, 1]} />
        <B m={steel} g={g.edge} p={[0, TRAY_Y - 0.045, 0]} s={[1, 1, 1]} sh={false} />
        <B m={steel} g={cyl} p={[0, TRAY_Y + 0.0015, 0.2]} s={[0.05, 0.003, 0.05]} sh={false} />
      </group>
      {[-1, 1].map((k) => <B key={'f' + k} m={steel} g={cyl} p={[k * 0.35, 0.01, 0.05]} s={[0.025, 0.02, 0.025]} />)}
    </group>
  );
};

// ---- curved fuselage helpers: the cabin is a horizontal ellipse tube (axis along x). Cross-section in (z, y): centre (zc, YC), radii (RZ, RY). ----
const YC = 1.1, RY = 2.1, RZ = 3.2;
const A_FLOOR = -Math.asin(YC / RY), A_END = Math.PI / 2 + 0.45;
/** point on the inner wall at ellipse angle a (0 = widest, pi/2 = crown), moved `off` m toward the cabin centre. Returns [z, y, tilt] */
const wallPt = (zc: number, a: number, off = 0): [number, number, number] => {
  const nz = Math.cos(a) / RZ, ny = -Math.sin(a) / RY, l = Math.hypot(nz, ny);
  return [zc - RZ * Math.cos(a) + (nz / l) * off, YC + RY * Math.sin(a) + (ny / l) * off, Math.atan2(Math.sin(a) / RY, Math.cos(a) / RZ)];
};
/** curved strip along the wall between a0 and a1, from x0 to x1, offset `off` into the room; faces the cabin centre */
const wallStrip = (zc: number, a0: number, a1: number, x0: number, x1: number, off = 0, n = 28) => {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) { const [z, y] = wallPt(zc, a0 + (a1 - a0) * (i / n), off); pos.push(x0, y, z, x1, y, z); if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
/** oval patch that FOLLOWS the curved wall (a flat disc would be swallowed by the wall where it curves toward the camera): half-width rx, half-height ry in metres,
 *  centred at wall angle a0, lifted `off` m into the room, with uv for a picture */
const ovalGeo = (zc: number, a0: number, rx: number, ry: number, off: number, R = 6, S = 40) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], put = (u: number, v: number, pu: number, pv: number) => { const [z, y] = wallPt(zc, a0 + v / 2.2, off); pos.push(u, y, z); uv.push(0.5 + 0.5 * pu, 0.5 + 0.5 * pv); };
  put(0, 0, 0, 0);
  for (let r = 1; r <= R; r++) for (let s = 0; s < S; s++) { const th = (s / S) * Math.PI * 2, k = r / R; put(rx * k * Math.cos(th), ry * k * Math.sin(th), k * Math.cos(th), k * Math.sin(th)); }
  for (let s = 0; s < S; s++) idx.push(0, 1 + s, 1 + ((s + 1) % S));
  for (let r = 1; r < R; r++) for (let s = 0; s < S; s++) { const a = 1 + (r - 1) * S + s, b = 1 + (r - 1) * S + ((s + 1) % S), c = a + S, d = b + S; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};/** overhead luggage bin: profile between the wall (angles a0..a1) and a rounded inner face `depth` m into the room, extruded along x */
const binGeo = (zc: number, a0: number, a1: number, x0: number, x1: number, depth: number) => {
  const sh = new THREE.Shape(), n = 14, U = (z: number) => zc - z;   // shape x = zc - world z (extrude is later rotated so local x -> -z)
  const w = Array.from({length: n + 1}, (_, i) => wallPt(zc, a0 + (a1 - a0) * (i / n), 0)), q = Array.from({length: n + 1}, (_, i) => wallPt(zc, a0 + (a1 - a0) * (i / n), depth));
  sh.moveTo(U(w[0][0]), w[0][1]); w.forEach((v) => sh.lineTo(U(v[0]), v[1]));
  for (let i = n; i >= 0; i--) { const lip = i === 0 ? 0.0 : 0; sh.lineTo(U(q[i][0]) + lip, q[i][1]); }
  sh.closePath();
  const e = new THREE.ExtrudeGeometry(sh, {depth: x1 - x0, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 4});
  e.rotateY(Math.PI / 2); e.translate(x0, 0, zc); return e;
};
export const FirstClassCabin: React.FC<{v3?: boolean}> = ({v3}) => {
  const w = CB_X1 - CB_X0, cx = (CB_X0 + CB_X1) / 2, d = CB_FRONT - CB_BACK, cz = (CB_BACK + CB_FRONT) / 2, zc = CB_BACK + 3.0;
  const carpet = skin('cabin', v3, 'floor', lazy('cabinCarpet2', () => { const t = carpetArt(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 1.0, d / 1.0); return lookToon({map: t}); }));
  const wall = skin('cabin', v3, 'wall', flat('cabinWall2', '#d8c9a6')), dado = skin('cabin', v3, 'wainscot', flat('cabinDado', '#a98c5c')), bin = flat('cabinBin2', '#bda57a'), trim = flat('cabinTrim2', '#c9a24a'), ceilM = skin('cabin', v3, 'ceil', flat('cabinCeil2', '#e2d6b8'));
  const sky = lazy('cabinSky', () => new THREE.MeshBasicMaterial({map: skyArt(), color: new THREE.Color(1.1, 1.1, 1.1)}));
  const led = lazy('cabinLed', () => new THREE.MeshBasicMaterial({color: new THREE.Color(2.2, 0.95, 0.25), toneMapped: true, side: THREE.DoubleSide}));
  const sign = textured('cabinSign', () => drawPlaque([['FIRST CLASS', 1, '#f6e7b4']], {w: 768, h: 192, bg: '#3a2a1c', border: '#e9b64a', inner: '#e9b64a', rivets: true}), {emissive: '#1a0e06'});
  const lamp = lampM();
  const g = useMemo(() => ({
    wall: wallStrip(zc, A_FLOOR, A_END, CB_X0, CB_X1), dado: wallStrip(zc, A_FLOOR, Math.asin((0.95 - YC) / RY), CB_X0, CB_X1, 0.012),
    bin: binGeo(zc, 0.58, 1.12, CB_X0, CB_X1, 0.5),
    cove: wallStrip(zc, 1.12, 1.22, CB_X0, CB_X1, 0.05), coveLow: wallStrip(zc, 0.5, 0.58, CB_X0, CB_X1, 0.2),
    wTrim: ovalGeo(zc, 0.3, 0.5, 0.74, 0.012), wCream: ovalGeo(zc, 0.3, 0.45, 0.69, 0.022), wSky: ovalGeo(zc, 0.3, 0.37, 0.61, 0.032),
  }), [zc]);
  const wins = [-2.4, -0.8, 0.8, 2.4];
  const [bz, by] = wallPt(zc, 0.55, 0.27), [, cy] = wallPt(zc, 1.17, 0.05);
  const cabinTop = wallPt(zc, A_END, 0);
  // STUDIO V3: low warm shafts from the two middle windows across the seats (the sky plane already glows: no extra pane)
  const [wz, wy] = wallPt(zc, 0.3, 0.05);
  const beams: BeamSpec[] = [-0.8, 0.8].map((x) => ({from: [cx + x, wy, wz], to: [cx + x + 0.3, 0, CB_BACK + 4.6], width: 0.6, spread: 1.5, intensity: 0.32, pool: true, motes: 45}));
  return (
    <group>
      {/* curved fuselage skin: wall, crown ceiling, dado, flat ceiling beyond the crown */}
      <mesh geometry={g.wall} material={wall} />
      <mesh geometry={g.dado} material={dado} />
      <B m={ceilM} p={[cx, cabinTop[1] + 0.08, (cabinTop[0] + CB_FRONT + 0.6) / 2]} s={[w + 0.3, 0.16, CB_FRONT + 0.6 - cabinTop[0] + 0.3]} sh={false} />
      <mesh geometry={plane} material={carpet} position={[cx, 0, cz + 0.6]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d + 1.2, 1]} receiveShadow />
      {/* end bulkheads (cream) close the tube at both ends */}
      <B m={wall} p={[CB_X0 - 0.05, 1.6, cz]} s={[0.1, 3.2, d]} sh={false} /><B m={wall} p={[CB_X1 + 0.05, 1.6, cz]} s={[0.1, 3.2, d]} sh={false} />
      {/* oval windows: gold rim, cream surround, sky + clouds outside */}
      {wins.map((x) => <group key={x} position={[cx + x, 0, 0]}><mesh geometry={g.wTrim} material={trim} /><mesh geometry={g.wCream} material={wall} /><mesh geometry={g.wSky} material={sky} /></group>)}
      {/* overhead bins with a gold lip, warm LED cove above them and a soft LED line under them */}
      <mesh geometry={g.bin} material={bin} castShadow={false} receiveShadow={false} />
      <mesh geometry={g.cove} material={led} /><mesh geometry={g.coveLow} material={led} />
      <B m={trim} p={[cx, by - 0.02, bz]} s={[w, 0.03, 0.04]} sh={false} />
      {[-2, 0, 2].map((x) => <B key={'s' + x} m={trim} p={[cx + x * 1.6, by + 0.45, bz - 0.2]} s={[0.02, 0.5, 0.3]} sh={false} />)}
      <B m={sign} g={plane} p={[cx, 2.25, wallPt(zc, 0.74, 0.01)[0]]} r={[wallPt(zc, 0.74, 0)[2], 0, 0]} s={[1.3, 0.325, 1]} sh={false} />
      <AirSeat p={SEAT_L} ry={SEAT_YAW} /><AirSeat p={SEAT_R} ry={SEAT_YAW} />
      {[CB[0] - 1.3, CB[0] + 1.3].map((x, i) => <B key={i} m={lamp} g={sph} p={[x, 0.03, -20.0]} s={[0.05, 0.02, 0.05]} sh={false} />)}
      {/* warm ambient cabin light: cove glow + a soft key and fill (no shadow-casting lights) */}
      <pointLight position={[cx, cy - 0.2, CB_BACK + 1.3]} intensity={4} distance={9} decay={1.5} color={'#ffd9a0'} />
      <pointLight position={[cx - 2.5, 2.3, CB_BACK + 2.4]} intensity={1.6} distance={6} decay={1.6} color={'#ffe2b8'} />
      <pointLight position={[cx + 2.5, 2.3, CB_BACK + 2.4]} intensity={1.6} distance={6} decay={1.6} color={'#ffe2b8'} />
      <pointLight position={[cx, 1.1, -19.4]} intensity={2} distance={6} decay={1.5} color={'#ffd9a8'} />
      {v3 && <ReuseSunbeams beams={beams} />}
    </group>
  );
};

// ====================================================================================================================
// HACKER'S DEN (home): wood floor, striped wallpaper, a window, a route-map poster, shelf, rug, desk lamp
// ====================================================================================================================
const planksArt = () => paint(256, 256, (g) => {
  const rnd = seeded(77); g.fillStyle = '#a87a48'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(${60 + rnd() * 30},${30 + rnd() * 20},10,.16)`; g.fillRect(0, i * 64, 256, 64); g.fillStyle = 'rgba(40,20,5,.35)'; g.fillRect(0, i * 64, 256, 3); }
  g.fillStyle = 'rgba(40,20,5,.3)'; for (let i = 0; i < 4; i++) g.fillRect(((i * 97) % 200) + 20, i * 64, 3, 64);
});
const stripeArt = () => paint(256, 512, (g) => {
  g.fillStyle = '#d9c9a0'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#c9b88a'; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 32, 512);
  g.fillStyle = '#6e3b22'; g.fillRect(0, 380, 256, 132); g.fillStyle = '#8d4a2a'; g.fillRect(8, 396, 112, 100); g.fillRect(136, 396, 112, 100);
  g.fillStyle = '#c9b88e'; g.fillRect(0, 368, 256, 14);
});
const mapArt = () => paint(512, 384, (g) => {
  g.fillStyle = '#f2e6c4'; g.fillRect(0, 0, 512, 384); g.lineWidth = 12; g.strokeStyle = INK; g.strokeRect(6, 6, 500, 372);
  g.fillStyle = '#2a5f9a'; g.fillRect(24, 24, 464, 70); label(g, 'MY ROUTES', 256, 60, 54, '#f6e7b4', 420);
  g.fillStyle = '#7aa04a'; for (const [x, y, w, h] of [[60, 130, 120, 100], [200, 150, 80, 150], [330, 130, 130, 90], [350, 250, 70, 50]]) { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0.3, 0, 7); g.fill(); }
  g.strokeStyle = '#c4241c'; g.lineWidth = 6; g.setLineDash([14, 10]);
  for (const [a, b, c, d] of [[110, 180, 260, 230], [110, 180, 380, 170], [260, 230, 390, 280]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2, Math.min(b, d) - 60, c, d); g.stroke(); }
  g.setLineDash([]); g.fillStyle = '#c4241c'; for (const [x, y] of [[110, 180], [260, 230], [380, 170], [390, 280]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
});
export const HomeDen: React.FC = () => {
  const w = HOME_X1 - HOME_X0, cx = (HOME_X0 + HOME_X1) / 2, d = HOME_FRONT - HOME_BACK, cz = (HOME_BACK + HOME_FRONT) / 2;
  const floor = lazy('denFloor', () => { const t = planksArt(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 1.3, d / 1.3); return lookToon({map: t}); });
  const wall = lazy('denWall', () => { const t = stripeArt(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(w / 1.5, 1); return lookToon({map: t}); });
  const wallS = lazy('denWallS', () => { const t = stripeArt(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(d / 1.5, 1); return lookToon({map: t}); });
  const map = textured('denMap', mapArt, {emissive: '#2a2418'}), wood = flat('denWood', '#6e3b22'), rug = flat('denRug', '#a8443a'), rugT = flat('denRugT', '#e9b64a'), curtain = flat('denCurtain', '#b2391f');
  const sky = lazy('denSky', () => new THREE.MeshBasicMaterial({color: new THREE.Color('#bcd8f0')})), brass = brassM(), lamp = lampM(), shade = flat('denShade', '#2f6f53');
  const ceilM = flat('denCeil', '#eadfc2'), beamM = flat('denBeam', '#7a4526');
  return (
    <group>
      <Ceiling x0={HOME_X0} x1={HOME_X1} back={HOME_BACK} front={HOME_FRONT} y={3.6} m={ceilM} beam={beamM} trim={wood} nb={3} />
      <mesh geometry={plane} material={floor} position={[cx, 0, cz + 0.6]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d + 1.2, 1]} receiveShadow />
      <B m={wall} p={[cx, 1.8, HOME_BACK - 0.05]} s={[w, 3.6, 0.1]} />
      <B m={wallS} p={[HOME_X0 - 0.05, 1.8, cz]} s={[0.1, 3.6, d]} /><B m={wallS} p={[HOME_X1 + 0.05, 1.8, cz]} s={[0.1, 3.6, d]} />
      {/* rug under the desk */}
      <B m={rug} p={[cx + 0.2, 0.012, -9.9]} s={[3.6, 0.024, 2.2]} /><B m={rugT} p={[cx + 0.2, 0.026, -9.9]} s={[3.3, 0.004, 1.9]} />
      {/* window with curtains */}
      <group position={[HOME_X0 + 1.5, 1.85, HOME_BACK + 0.02]}>
        <B m={wood} s={[1.3, 1.5, 0.06]} /><B m={sky} g={plane} p={[0, 0, 0.034]} s={[1.14, 1.34, 1]} sh={false} />
        <B m={wood} p={[0, 0, 0.05]} s={[0.05, 1.34, 0.03]} /><B m={wood} p={[0, 0, 0.05]} s={[1.14, 0.05, 0.03]} />
        <B m={curtain} p={[-0.72, 0, 0.08]} s={[0.22, 1.7, 0.06]} /><B m={curtain} p={[0.72, 0, 0.08]} s={[0.22, 1.7, 0.06]} />
      </group>
      <B m={map} g={plane} p={[cx + 1.2, 1.95, HOME_BACK + 0.02]} s={[1.6, 1.2, 1]} sh={false} /><B m={wood} p={[cx + 1.2, 1.95, HOME_BACK + 0.005]} s={[1.68, 1.28, 0.02]} />
      {/* shelf, floor lamp */}
      <B m={wood} p={[HOME_X1 - 1.2, 1.2, HOME_BACK + 0.2]} s={[1.5, 0.05, 0.36]} />
      <group position={[HOME_X0 + 0.55, 0, -8.6]}>
        <B m={brass} g={cyl} p={[0, 0.8, 0]} s={[0.02, 1.6, 0.02]} /><B m={brass} g={cyl} p={[0, 0.02, 0]} s={[0.16, 0.04, 0.16]} />
        <B m={shade} g={cyl} p={[0, 1.65, 0]} s={[0.24, 0.26, 0.24]} /><B m={lamp} g={sph} p={[0, 1.6, 0]} s={[0.1, 0.1, 0.1]} sh={false} />
      </group>
      <pointLight position={[cx, 2.4, -9.6]} intensity={7} distance={8} decay={1.4} color={'#ffe2b0'} />
      <pointLight position={[cx - 1.5, 1.4, -7.6]} intensity={4} distance={6} decay={1.5} color={'#ffd9a8'} />
    </group>
  );
};

// ====================================================================================================================
// U.S. MINT HALL (replaces the grocery store in the Mint scenes): neoclassical institutional hall. Limestone walls, marble floor,
// four marble columns, a gilded entablature, an official "U.S. MINT" plaque, brass chandeliers, shipping tables with $250 boxes, a coffered ceiling.
// Open toward +z (the camera side), x -5.5..5.5, z -59.5..-51.5, in free space far behind the town block.
// ====================================================================================================================
const stoneArt = () => paint(256, 256, (g) => {
  g.fillStyle = '#ddd4c0'; g.fillRect(0, 0, 256, 256); const rnd = seeded(23);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${150 + rnd() * 40},${135 + rnd() * 35},${105 + rnd() * 30},.10)`; g.fillRect(rnd() * 256, rnd() * 256, 20 + rnd() * 50, 8 + rnd() * 20); }
  g.strokeStyle = 'rgba(110,98,76,.42)'; g.lineWidth = 3;
  for (let r = 0; r < 4; r++) { const y = r * 64; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); for (let k = 0; k < 2; k++) { const x = (r % 2) * 64 + k * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); } }
});
const hallFloorArt = () => paint(256, 256, (g) => {
  const rnd = seeded(41);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    g.fillStyle = (i + j) % 2 ? '#d3cbb8' : '#f1ebdd'; g.fillRect(i * 128, j * 128, 128, 128);
    g.strokeStyle = 'rgba(120,112,100,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(i * 128 + rnd() * 128, j * 128); g.bezierCurveTo(i * 128 + rnd() * 128, j * 128 + 40, i * 128 + rnd() * 128, j * 128 + 90, i * 128 + rnd() * 128, j * 128 + 128); g.stroke();
  }
  g.strokeStyle = 'rgba(190,150,70,.85)'; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256);
});
const HallTable: React.FC<{p: V3; len: number; wood: THREE.Material; woodD: THREE.Material; brass: THREE.Material}> = ({p, len, wood, woodD, brass}) => (
  <group position={p}>
    <B m={wood} p={[0, 0.78, 0]} s={[1.0, 0.07, len]} /><B m={brass} p={[0, 0.745, 0]} s={[1.03, 0.012, len + 0.03]} />
    {[-1, 1].map((a) => [-1, 1].map((b) => <B key={a + ':' + b} m={woodD} p={[a * 0.44, 0.37, b * (len / 2 - 0.08)]} s={[0.08, 0.74, 0.08]} />))}
    <B m={woodD} p={[0, 0.2, 0]} s={[0.9, 0.04, len - 0.2]} />
  </group>
);
export const MintHall: React.FC<{v3?: boolean}> = ({v3}) => {
  const w = MH_X1 - MH_X0, cx = (MH_X0 + MH_X1) / 2, d = MH_FRONT - MH_BACK, cz = (MH_BACK + MH_FRONT) / 2, H = MH_H;
  const floor = lazy('mhFloor', () => { const t = hallFloorArt(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2.4, d / 2.4); return lookToon({map: t}); });
  const stone = (rx: number, ry: number, k: string) => skin('mint', v3, 'wall', lazy('mhStone' + k, () => { const t = stoneArt(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return lookToon({map: t}); }));
  const marble = textured('mhMarble', marbleArt), brass = brassM(), cream = flat('mhCream', '#e6dcc3'), wood = skin('mint', v3, 'wood', flat('mhWood', '#8d4a2a')), woodD = flat('mhWoodD', '#5e3320');
  const navy = skin('mint', v3, 'rug', flat('mhRunner', '#a8353a')), lamp = lampM(), shade = flat('mhShade', '#efe3c4'), ceilM = skin('mint', v3, 'ceil', flat('mhCeil', '#e9dfc6')), beamM = flat('mhBeam', '#bfa670'), crate = skin('mint', v3, 'woodV', flat('mhCrate', '#b98a4e'));
  const plaque = textured('mhPlaque', () => drawPlaque([['U.S. MINT', 1.6, '#f6e7b4'], ['UNITED STATES MINT  ·  EST. 1792', 0.34, '#e9b64a']], {w: 1024, h: 340, bg: '#1f3a66', border: '#e9b64a', inner: '#f6e7b4', rivets: true}), {emissive: '#0a1426'});
  const seal = textured('mhSeal', () => drawPlaque([['E PLURIBUS UNUM', 0.7, '#6a4a0a']], {w: 512, h: 160, bg: '#e9b64a', border: '#8a5a1a', inner: '#6a4a0a'}), {emissive: '#3a2a08'});
  return (
    <group>
      <Ceiling x0={MH_X0} x1={MH_X1} back={MH_BACK} front={MH_FRONT} y={H} m={ceilM} beam={beamM} trim={brass} nb={4} />
      <mesh geometry={plane} material={floor} position={[cx, 0, cz + 3.5]} rotation={[-Math.PI / 2, 0, 0]} scale={[w, d + 7, 1]} receiveShadow />
      {/* limestone walls */}
      <B m={stone(w / 2.2, H / 2.2, 'b')} p={[cx, H / 2, MH_BACK - 0.05]} s={[w, H, 0.1]} />
      <B m={stone(d / 2.2, H / 2.2, 's')} p={[MH_X0 - 0.05, H / 2, cz]} s={[0.1, H, d]} /><B m={stone(d / 2.2, H / 2.2, 's')} p={[MH_X1 + 0.05, H / 2, cz]} s={[0.1, H, d]} />
      {/* base course and entablature: cream cornice, gold dentil strip */}
      <B m={marble} p={[cx, 0.2, MH_BACK + 0.07]} s={[w, 0.4, 0.14]} />
      <B m={cream} p={[cx, H - 0.35, MH_BACK + 0.12]} s={[w, 0.5, 0.24]} /><B m={brass} p={[cx, H - 0.62, MH_BACK + 0.26]} s={[w, 0.06, 0.06]} />
      {Array.from({length: 26}, (_, i) => <B key={'d' + i} m={brass} p={[MH_X0 + 0.25 + i * ((w - 0.5) / 25), H - 0.52, MH_BACK + 0.26]} s={[0.09, 0.09, 0.05]} />)}
      {/* four marble columns across the back wall */}
      {[-4.55, -2.95, 2.95, 4.55].map((x, i) => <Column key={'c' + i} p={[x, 0, MH_BACK + 0.45]} h={H - 0.6} r={0.3} m={marble} cap={brass} />)}
      {/* the official plaque between the inner columns, gold frame, round seal above the door line */}
      <B m={brass} p={[0, 3.2, MH_BACK + 0.03]} s={[4.5, 1.38, 0.03]} sh={false} />
      <B m={plaque} g={plane} p={[0, 3.2, MH_BACK + 0.052]} s={[4.38, 1.28, 1]} sh={false} />
      <B m={brass} g={cyl} r={[Math.PI / 2, 0, 0]} p={[0, 2.18, MH_BACK + 0.05]} s={[0.32, 0.05, 0.32]} />
      <B m={seal} g={plane} p={[0, 2.18, MH_BACK + 0.08]} s={[0.52, 0.16, 1]} sh={false} />
      {/* shipping tables along both side walls: sealed $250 boxes, crates, coin trays */}
      <HallTable p={[-4.8, 0, -55.6]} len={3.3} wood={wood} woodD={woodD} brass={brass} />
      <MintBoxStack p={[-4.8, 0.815, -56.6]} nx={2} ny={3} nz={2} s={1.5} seed={3} /><MintBoxStack p={[-4.8, 0.815, -54.7]} ry={0.2} nx={2} ny={2} nz={2} s={1.5} seed={8} />
      <B m={crate} p={[-4.85, 0.25, -53.3]} s={[0.7, 0.5, 0.7]} /><B m={brass} p={[-4.85, 0.27, -53.3]} s={[0.72, 0.05, 0.72]} />
      <HallTable p={[4.8, 0, -55.6]} len={3.3} wood={wood} woodD={woodD} brass={brass} />
      <MintBoxStack p={[4.8, 0.815, -56.5]} nx={2} ny={2} nz={2} s={1.5} seed={13} />
      <CoinStacks p={[4.8, 0.815, -54.5]} cols={5} rows={3} n={14} seed={17} />
      <B m={crate} p={[4.85, 0.25, -58.2]} s={[0.7, 0.5, 0.7]} /><B m={crate} p={[3.7, 0.2, -58.7]} s={[0.55, 0.4, 0.55]} />
      {/* brass chandeliers and warm institutional light */}
      {[-3, 0, 3].map((x, i) => <group key={'ch' + i} position={[x, 0, -55.6]}>
        <B m={brass} g={cyl} p={[0, H - 0.5, 0]} s={[0.015, 1.0, 0.015]} />
        <B m={brass} g={cyl} p={[0, H - 1.05, 0]} s={[0.34, 0.05, 0.34]} /><B m={shade} g={cyl} p={[0, H - 1.2, 0]} s={[0.28, 0.16, 0.28]} />
        <B m={lamp} g={sph} p={[0, H - 1.3, 0]} s={[0.13, 0.13, 0.13]} sh={false} />
        <pointLight position={[0, H - 1.5, 0.3]} intensity={5.5} distance={9} decay={1.4} color={'#ffe0aa'} />
      </group>)}
      <pointLight position={[cx, 1.8, -53.2]} intensity={6} distance={9} decay={1.4} color={'#ffe4b8'} />
      <B m={flat('mhRunnerEdge', '#d9b25a')} p={[cx, 0.012, -56.0]} s={[2.6, 0.024, 4.2]} sh={false} /><B m={navy} p={[cx, 0.026, -56.0]} s={[2.4, 0.004, 4.0]} sh={false} />
      {v3 && <ReuseSunbeams env="mint" />}
    </group>
  );
};
