// The four NEW 3D sets of Short #3. Each one is a closed box: floor, four walls and a full ceiling / roof slab (no open sky or void),
// so the camera never sees past the set. Set A is the exterior street pocket + the ATM vestibule: the vestibule has a roof, the
// buildings beside it have roofs, and the street sits under a painted night-sky dome. Static geometry; only lights / text are parameters.
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {geo, lazy, paint, label, flat, textured, lit, glow, glass, B, box, cyl, plane, sph, circ, brassM, chromeM, seeded, wallPaint, Barstool, RoundTable, LegTable, Chair, Pendant, Plaque, WallClock, Streetlamp, Sideboard} from './props';
import {A, B as PB, C as PC, D as PD, FRONT} from './layout';
import {skin, ReuseSunbeams} from '../../engine/noxbit/reuseSkins';   // STUDIO V3 Chunk 4: optional `v3` prop on every set (default off = original look)

const lamp = (k: string, r = 2.0, g = 1.6, b = 1.0) => glow(k, r, g, b);
/** a straight run of a repeating material over a wall of width w (so the pattern never stretches) */
const rep = (t: THREE.Texture, x: number, y: number) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

/**
 * closed room shell: floor (receives shadow), back / left / right / front walls and a ceiling slab (neither casts nor receives, so the
 * sun cannot black the room out). Inner box: x cx±w/2, z 0..d, y 0..h. `ceilTop` slab sits on top of the walls (y h .. h+0.25).
 */
const Shell: React.FC<{cx: number; w: number; d: number; h: number; floor: THREE.Material; wallBack: THREE.Material; wallSide: THREE.Material; wallFront?: THREE.Material; ceil: THREE.Material; extra?: React.ReactNode}> =
  ({cx, w, d, h, floor, wallBack, wallSide, wallFront, ceil, extra}) => (
  <group>
    <B m={floor} p={[cx, -0.1, d / 2]} s={[w + 0.5, 0.2, d + 0.5]} sh={false} />
    <B m={wallBack} p={[cx, h / 2, -0.1]} s={[w + 0.4, h, 0.2]} sh={false} rc={false} />
    <B m={wallSide} p={[cx - w / 2 - 0.1, h / 2, d / 2]} s={[0.2, h, d + 0.2]} sh={false} rc={false} />
    <B m={wallSide} p={[cx + w / 2 + 0.1, h / 2, d / 2]} s={[0.2, h, d + 0.2]} sh={false} rc={false} />
    <B m={wallFront ?? wallSide} p={[cx, h / 2, d + 0.1]} s={[w + 0.4, h, 0.2]} sh={false} rc={false} />
    <B m={ceil} p={[cx, h + 0.125, d / 2]} s={[w + 0.8, 0.25, d + 0.8]} sh={false} rc={false} />
    {extra}
  </group>
);

// ====================================================================================================================
// SET A: late-night street + ATM vestibule (booth with a roof, shops either side with roofs, wet road, streetlamp, night-sky dome)
// ====================================================================================================================
const skyArt = () => paint(1024, 512, (g) => {
  const v = g.createLinearGradient(0, 0, 0, 512); v.addColorStop(0, '#050a1c'); v.addColorStop(0.55, '#10204a'); v.addColorStop(1, '#3a3050'); g.fillStyle = v; g.fillRect(0, 0, 1024, 512);
  const r = seeded(11); g.fillStyle = '#ffffff'; for (let i = 0; i < 160; i++) { g.globalAlpha = 0.3 + r() * 0.6; g.fillRect(r() * 1024, r() * 300, 2, 2); } g.globalAlpha = 1;
});
const shopArt = (name: string, tone: string, accent: string) => paint(512, 512, (g) => {
  g.fillStyle = tone; g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < 512; y += 32) g.fillRect(0, y, 512, 2);
  g.fillStyle = '#1b1f27'; g.fillRect(0, 380, 512, 132); g.fillStyle = '#3d4552'; for (let x = 0; x < 512; x += 26) g.fillRect(x, 384, 22, 124);   // roller shutter
  g.fillStyle = '#141820'; g.fillRect(40, 70, 432, 76); label(g, name, 256, 108, 52, accent, 400);
  const rnd = seeded(name.length * 7); for (let i = 0; i < 3; i++) { g.fillStyle = rnd() > 0.5 ? '#2a3550' : '#c9a24a'; g.fillRect(70 + i * 140, 190, 100, 150); }   // dark upper windows
});
const nightWindows = (seed: number) => paint(256, 256, (g) => { g.fillStyle = '#1b2030'; g.fillRect(0, 0, 256, 256); const r = seeded(seed);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { g.fillStyle = r() > 0.72 ? '#e8c36a' : '#10131c'; g.fillRect(14 + x * 30, 14 + y * 30, 18, 20); } });
const puddle = (x: number, z: number, w: number, d: number, k: number) => <B key={k} m={lazy('puddleM', () => new THREE.MeshBasicMaterial({color: new THREE.Color('#5a6f98'), transparent: true, opacity: 0.32, depthWrite: false}))} g={circ} r={[-Math.PI / 2, 0, 0]} p={[x, 0.016, z]} s={[w, d, 1]} sh={false} rc={false} />;

export const SetA: React.FC<{lampFlicker?: number; v3?: boolean}> = ({lampFlicker = 1, v3}) => {
  const cx = A.cx, h = A.roofY, z1 = A.booth;
  const roadM = wallPaint('road', '#2b2e38', (g) => { const r = seeded(4); for (let i = 0; i < 600; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.1)'; g.fillRect(r() * 256, r() * 256, 2, 2); } }, 14, 6);
  const paveM = skin('atm', v3, 'pave', wallPaint('pave', '#59596a', (g) => { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke(); }, 22, 3));
  const tileM = wallPaint('boothTile', '#6c7a86', (g) => { g.strokeStyle = 'rgba(20,30,40,.5)'; g.lineWidth = 4; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(128, 0, 128, 128); g.fillRect(0, 128, 128, 128); }, 3, 3);
  const wallM = skin('atm', v3, 'wall', wallPaint('boothWall', '#2f5a63', (g) => { g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; for (let x = 0; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } }, 3, 3));
  const brickM = skin('atm', v3, 'brick', wallPaint('brick', '#6a3b32', (g) => { const r = seeded(8); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `hsl(${8 + r() * 10},${35 + r() * 12}%,${26 + r() * 10}%)`; g.fillRect(x * 64 + (y % 2) * 32 - 32, y * 32, 60, 28); } }, 3, 2));
  const roofM = skin('atm', v3, 'roof', flat('aRoof', '#23262e')),steel = flat('aSteel', '#58626f'), frame = flat('aFrame', '#2a2f38');
  const ceilLamp = lamp('aCeilLamp', 1.7, 1.8, 2.0);
  const fShop = textured('shopL', () => shopArt('NOODLE BAR', '#7a4a36', '#ffcf6a')), fShop2 = textured('shopR', () => shopArt('CHEMIST', '#3f5f66', '#9be3d4'));
  const winL = lazy('aWinL', () => lookToon({map: rep(nightWindows(3), 3, 2)})), winR = lazy('aWinR', () => lookToon({map: rep(nightWindows(9), 3, 2)}));
  const bw = 6;   // half width of the street pocket on each side beyond the booth (side buildings x 3..9)
  return (
    <group>
      {/* night sky dome (so no void shows around the street), unlit, no fog */}
      <mesh position={[cx, 0, 14]} scale={[70, 70, 70]} renderOrder={-1}><sphereGeometry args={[1, 24, 16]} /><meshBasicMaterial map={lazy('aSky', () => skyArt())} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      {/* ground: booth floor tiles, sidewalk, kerb, road, far sidewalk */}
      <B m={tileM} p={[cx, -0.05, z1 / 2]} s={[6, 0.1, z1]} sh={false} />
      <B m={paveM} p={[cx, -0.04, 7.2]} s={[24, 0.08, 2.4]} sh={false} />
      <B m={flat('aKerb', '#8a8a96')} p={[cx, 0.0, 8.5]} s={[24, 0.12, 0.2]} sh={false} />
      <B m={roadM} p={[cx, -0.06, 13.4]} s={[24, 0.1, 10.0]} sh={false} />
      <B m={paveM} p={[cx, -0.04, 21.55]} s={[24, 0.08, 6.3]} sh={false} />
      {[-6, -2.5, 1, 4.5].map((x, i) => <B key={i} m={flat('aDash', '#d7d4b8')} p={[cx + x, 0.0, 13.4]} s={[2.0, 0.01, 0.14]} sh={false} rc={false} />)}
      {puddle(cx - 2.2, 11.0, 1.7, 0.8, 1)}{puddle(cx + 4.2, 15.4, 2.1, 0.9, 2)}{puddle(cx + 0.5, 9.7, 1.2, 0.5, 3)}
      {/* ATM vestibule: roof slab over the booth (closed), brick surround, back wall, side walls, glass front with an open door gap */}
      <B m={wallM} p={[cx, h / 2, -0.1]} s={[6.4, h, 0.2]} sh={false} rc={false} />
      <B m={wallM} p={[cx - 2.98, h / 2, z1 / 2]} s={[0.04, h, z1]} sh={false} rc={false} />
      <B m={wallM} p={[cx + 2.98, h / 2, z1 / 2]} s={[0.04, h, z1]} sh={false} rc={false} />
      <B m={flat('aCeilIn', '#cfd6dc')} p={[cx, h + 0.02, z1 / 2]} s={[6.04, 0.06, z1 + 0.1]} sh={false} rc={false} />
      <B m={ceilLamp} p={[cx, h - 0.0, 2.2]} s={[2.2, 0.03, 0.5]} sh={false} rc={false} /><B m={ceilLamp} p={[cx, h - 0.0, 4.4]} s={[2.2, 0.03, 0.5]} sh={false} rc={false} />
      <B m={frame} p={[cx, 0.05, z1]} s={[6.1, 0.1, 0.12]} sh={false} />
      {[-3.0, -0.9, 0.9, 3.0].map((x, i) => <B key={i} m={frame} p={[cx + x, 1.5, z1]} s={[0.12, 3.0, 0.14]} />)}
      <B m={frame} p={[cx, 2.95, z1]} s={[6.1, 0.7, 0.2]} />
      <B m={glass('aGlass', '#bfe0f0', 0.12)} p={[cx - 1.95, 1.5, z1]} s={[2.0, 2.95, 0.02]} sh={false} rc={false} /><B m={glass('aGlass', '#bfe0f0', 0.12)} p={[cx + 1.95, 1.5, z1]} s={[2.0, 2.95, 0.02]} sh={false} rc={false} />
      <Plaque p={[cx, 2.95, z1 + 0.1]} id="a24" w={2.4} h={0.5} bg="#0f4a2a" edge="#7dffb0" lit lines={[['OPEN 24 HRS', 62, '#b8ffd2']]} />
      {/* shops beside the booth: closed volumes with their own roofs */}
      {[-1, 1].map((sd) => (<group key={sd}>
        <B m={sd < 0 ? fShop : fShop2} g={plane} p={[cx + sd * 6.85, 2.75, z1 + 0.01]} s={[7.7, 5.5, 1]} sh={false} />
        <B m={brickM} p={[cx + sd * 6.85, 2.75, z1 / 2]} s={[7.7, 5.5, z1 - 0.02]} sh={false} rc={false} />
        <B m={roofM} p={[cx + sd * 6.85, 5.6, z1 / 2]} s={[7.8, 0.2, z1 + 0.2]} sh={false} rc={false} />
      </group>))}
      {/* the bank upper floor over the vestibule: lit BANK sign, roof */}
      <B m={brickM} p={[cx, (h + 5.5) / 2, z1 / 2]} s={[6.0, 5.5 - h, z1 - 0.02]} sh={false} rc={false} />
      <B m={roofM} p={[cx, 5.6, z1 / 2]} s={[6.1, 0.2, z1 + 0.2]} sh={false} rc={false} />
      <Plaque p={[cx, 4.35, z1 + 0.01]} id="aBank" w={3.4} h={0.9} bg="#0e3a52" edge="#7ac8ff" lit lines={[['BANK', 120, '#e9f6ff']]} />
      {/* street end blocks and the far side of the road (closed volumes with roofs, windows) */}
      {[-1, 1].map((sd) => (<group key={'e' + sd}>
        <B m={brickM} p={[cx + sd * 11.5, 3.0, 11]} s={[1.6, 6.0, 22]} sh={false} rc={false} />
        <B m={roofM} p={[cx + sd * 11.5, 6.1, 11]} s={[1.8, 0.2, 22.2]} sh={false} rc={false} />
      </group>))}
      <B m={brickM} p={[cx, 3.0, 25.2]} s={[22, 6.0, 1.0]} sh={false} rc={false} /><B m={roofM} p={[cx, 6.1, 25.2]} s={[22.4, 0.2, 1.4]} sh={false} rc={false} />
      <B m={winL} g={plane} p={[cx - 5, 3.6, 24.68]} r={[0, Math.PI, 0]} s={[4.5, 3.4, 1]} sh={false} /><B m={winR} g={plane} p={[cx + 4.5, 3.6, 24.68]} r={[0, Math.PI, 0]} s={[4.5, 3.4, 1]} sh={false} />
      {/* streetlamp + its warm pool, ceiling light of the booth */}
      <Streetlamp p={[cx + 6.5, 0, 7.4]} />
      <pointLight position={[cx + 5.4, 4.9, 8.2]} intensity={26 * lampFlicker} distance={15} decay={1.5} color="#ffb765" />
      <pointLight position={[cx, 2.9, 3.0]} intensity={7} distance={7.5} decay={1.5} color="#e4f1ff" />
      <pointLight position={[cx, 2.2, 6.8]} intensity={4} distance={6} decay={1.6} color="#9fb8e8" />
      {v3 && <ReuseSunbeams env="atm" />}
    </group>
  );
};
/** floor-standing writing counter + brochure rack inside the booth (base on the floor, against the back wall) */
export const BoothFurniture: React.FC<{cx: number}> = ({cx}) => (
  <group>
    <LegTable p={[cx + 1.95, 0, 0.35]} w={0.95} d={0.45} h={0.95} top={flat('boothShelf', '#9aa3ad')} leg={flat('boothLeg', '#39414c')} />
    <B m={flat('bin', '#2c333c')} p={[cx - 2.75, 0.4, 2.0]} s={[0.4, 0.8, 0.4]} />
    <B m={flat('binLid', '#58626f')} g={cyl} p={[cx - 2.75, 0.82, 2.0]} s={[0.2, 0.04, 0.2]} />
  </group>
);

// ====================================================================================================================
// SET B: cosy local pub (timber panelling, bar with brass rail, backlit bottle shelves, pendants, beamed ceiling)
// ====================================================================================================================
const bottleCols = ['#2c6a3a', '#7a4a1c', '#b3262e', '#d6c27a', '#20407a', '#4a2a50', '#c78a2a', '#1f5a5a'];
const Bottles: React.FC<{p: [number, number, number]; n: number; w: number; seed: number}> = ({p, n, w, seed}) => {
  const mesh = React.useMemo(() => {
    const r = seeded(seed), g = new THREE.CylinderGeometry(1, 1, 1, 10), m = new THREE.InstancedMesh(g, lookToon({color: '#ffffff'}), n * 2), o = new THREE.Object3D(), c = new THREE.Color();
    let k = 0;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n * w - w / 2 + (r() - 0.5) * 0.02, hh = 0.24 + r() * 0.1;
      o.position.set(x, hh / 2, 0); o.scale.set(0.034, hh, 0.034); o.rotation.set(0, 0, 0); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k, c.set(bottleCols[Math.floor(r() * bottleCols.length)])); k++;
      o.position.set(x, hh + 0.05, 0); o.scale.set(0.014, 0.1, 0.014); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k, c.set('#d9d3c2')); k++;
    }
    m.count = k; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; return m;
  }, [n, w, seed]);
  return <group position={p}><primitive object={mesh} /></group>;
};
const paintingArt = (k: number) => paint(256, 192, (g) => { const v = g.createLinearGradient(0, 0, 0, 192); const cols = [['#4a6a8a', '#d9b36a'], ['#2f5a3a', '#e8d08a'], ['#7a3a3a', '#e0a86a']][k % 3]; v.addColorStop(0, cols[0]); v.addColorStop(1, cols[1]); g.fillStyle = v; g.fillRect(0, 0, 256, 192);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(0, 150); g.lineTo(70, 90); g.lineTo(120, 130); g.lineTo(190, 70); g.lineTo(256, 140); g.lineTo(256, 192); g.lineTo(0, 192); g.fill(); });
export const SetB: React.FC<{v3?: boolean}> = ({v3}) => {
  const cx = PB.cx, w = 9, d = FRONT, h = PB.h;
  const floor = skin('pub', v3, 'floor', wallPaint('pubFloor', '#6b4326', (g) => { const r = seeded(3); for (let i = 0; i < 4; i++) { g.fillStyle = `hsl(26,${40 + r() * 10}%,${24 + r() * 8}%)`; g.fillRect(0, i * 64, 256, 62); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 64 + 62, 256, 2); g.fillRect(r() * 256, i * 64, 2, 62); } }, 4.5, 6));
  const panel = (rx: number) => skin('pub', v3, 'wall', wallPaint('pubWall' + rx, '#8a6a46', (g) => { g.fillStyle = '#c7a878'; g.fillRect(0, 0, 256, 140); g.fillStyle = '#4a2a18'; g.fillRect(0, 140, 256, 116); g.strokeStyle = '#2a160c'; g.lineWidth = 5; g.strokeRect(10, 154, 112, 90); g.strokeRect(134, 154, 112, 90); g.fillStyle = '#6a3a22'; g.fillRect(0, 132, 256, 10); }, rx, 2));
  const ceil = skin('pub', v3, 'ceil', flat('pubCeil', '#3a2a22')), beam = flat('pubBeam', '#24160f'), top = flat('barTop', '#3a1e12'), face = skin('pub', v3, 'woodV', flat('barFace', '#5a2f1a')), brass = brassM();
  const warm = glow('pubGlow', 2.4, 1.6, 0.7), shelfM = flat('pubShelf', '#4a2814');
  return (
    <group>
      <Shell cx={cx} w={w} d={d} h={h} floor={floor} wallBack={panel(w / 2)} wallSide={panel(d / 2)} ceil={ceil} />
      {/* ceiling beams (closed slab above), dark cornice */}
      {[1.5, 4.0, 6.5, 9.0, 11.5].map((z) => <B key={z} m={beam} p={[cx, h - 0.1, z]} s={[w, 0.2, 0.3]} sh={false} rc={false} />)}
      <B m={beam} p={[cx, h - 0.05, 0.12]} s={[w, 0.1, 0.24]} sh={false} rc={false} />
      {/* back bar: floor-standing cabinet, 3 shelves bolted to the wall with bottles, warm backlight strip, mirror */}
      <B m={face} p={[cx, 0.45, 0.35]} s={[8.4, 0.9, 0.5]} /><B m={top} p={[cx, 0.92, 0.35]} s={[8.5, 0.05, 0.56]} />
      <B m={lamp('pubStrip', 2.2, 1.4, 0.55)} p={[cx, 1.9, 0.03]} s={[8.2, 1.6, 0.02]} sh={false} rc={false} />
      {[1.3, 1.78, 2.26].map((y, i) => <group key={y}><B m={shelfM} p={[cx, y, 0.18]} s={[8.2, 0.04, 0.3]} />{[-4.0, 0, 4.0].map((x) => <B key={x} m={shelfM} p={[cx + x, y - 0.08, 0.08]} s={[0.05, 0.16, 0.12]} />)}<Bottles p={[cx, y + 0.02, 0.2]} n={26} w={7.9} seed={5 + i * 9} /></group>)}
      <WallClock p={[cx + 1.8, 2.95, 0.02]} h={2} m={0} />
      {/* bar counter standing on the floor, brass rail on posts, taps */}
      <B m={face} p={[cx, 0.44, 3.2]} s={[7.0, 0.88, 0.7]} /><B m={top} p={[cx, 0.9, 3.2]} s={[7.2, 0.06, 0.9]} />
      <B m={brass} g={cyl} r={[0, 0, Math.PI / 2]} p={[cx, 0.22, 3.72]} s={[0.035, 7.0, 0.035]} />
      {[-3.4, -1.1, 1.1, 3.4].map((x) => <B key={x} m={brass} g={cyl} p={[cx + x, 0.12, 3.72]} s={[0.025, 0.24, 0.025]} />)}
      <B m={brass} g={cyl} r={[0, 0, Math.PI / 2]} p={[cx, 0.95, 3.68]} s={[0.03, 7.0, 0.03]} />
      {[-1.7, -1.4, -1.1, -0.8].map((x) => <group key={x} position={[cx + x, 0.93, 3.0]}><B m={brass} g={cyl} p={[0, 0.1, 0]} s={[0.02, 0.2, 0.02]} /><B m={brass} p={[0, 0.2, 0.05]} s={[0.02, 0.02, 0.1]} /><B m={flat('tapH', '#b3262e')} g={cyl} p={[0, 0.28, 0]} s={[0.014, 0.1, 0.014]} /></group>)}
      {/* stools (floor), tables with chairs, pictures, pendants with real lights */}
      {[-3.2, -1.1, 1.1, 3.2].map((x) => <Barstool key={x} p={[cx + x, 0, 4.25]} s={0.85} />)}
      <RoundTable p={[cx + 3.2, 0, 8.0]} /><Chair p={[cx + 2.55, 0, 8.0]} ry={Math.PI / 2} col="#6a2a22" /><Chair p={[cx + 3.85, 0, 8.0]} ry={-Math.PI / 2} col="#6a2a22" />
      <RoundTable p={[cx - 3.2, 0, 8.5]} /><Chair p={[cx - 2.55, 0, 8.5]} ry={Math.PI / 2} col="#6a2a22" />
      {[0, 1, 2].map((i) => <group key={i} position={[cx - 4.5, 2.1, 3.0 + i * 3.2]} rotation={[0, Math.PI / 2, 0]}><B m={flat('pfr', '#2a160c')} p={[0, 0, 0.02]} s={[0.9, 0.7, 0.04]} /><B m={textured('pic' + i, () => paintingArt(i))} g={plane} p={[0, 0, 0.0405]} s={[0.8, 0.6, 1]} sh={false} /></group>)}
      {[0, 1, 2].map((i) => <group key={'r' + i} position={[cx + 4.5, 2.1, 3.0 + i * 3.2]} rotation={[0, -Math.PI / 2, 0]}><B m={flat('pfr', '#2a160c')} p={[0, 0, 0.02]} s={[0.9, 0.7, 0.04]} /><B m={textured('pic' + (i + 1), () => paintingArt(i + 1))} g={plane} p={[0, 0, 0.0405]} s={[0.8, 0.6, 1]} sh={false} /></group>)}
      {[-2.4, 0, 2.4].map((x) => <React.Fragment key={x}><Pendant p={[cx + x, h, 3.4]} drop={1.0} shade="#7a2a1c" r={0.24} /><pointLight position={[cx + x, h - 1.25, 3.4]} intensity={7} distance={8} decay={1.6} color="#ffc06a" /></React.Fragment>)}
      <pointLight position={[cx, 2.8, 8.5]} intensity={5} distance={8} decay={1.6} color="#ffd9a0" />
      <B m={warm} g={sph} p={[cx, h - 0.2, 10.5]} s={[0.1, 0.1, 0.1]} sh={false} rc={false} />
    </group>
  );
};

// ====================================================================================================================
// SET C: luxury night penthouse (floor-to-ceiling skyline window = back wall, marble, walnut, recessed spots, closed ceiling)
// ====================================================================================================================
const skylineArt = () => paint(2048, 640, (g) => {
  const v = g.createLinearGradient(0, 0, 0, 640); v.addColorStop(0, '#060b24'); v.addColorStop(0.55, '#1a2858'); v.addColorStop(1, '#4a3a6a'); g.fillStyle = v; g.fillRect(0, 0, 2048, 640);
  const r = seeded(21); g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.fillRect(r() * 2048, r() * 200, 2, 2); } g.globalAlpha = 1;
  for (let layer = 0; layer < 3; layer++) { let x = -20 + layer * 30; while (x < 2060) {
    const bw = 70 + r() * 110, bh = 140 + r() * (240 - layer * 40) + layer * 0, y0 = 640 - bh - layer * 18; g.fillStyle = ['#0b1030', '#101640', '#171e50'][layer]; g.fillRect(x, y0, bw, bh + 40);
    for (let wy = y0 + 14; wy < 640 - 20; wy += 16) for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (r() > 0.55) { g.fillStyle = r() > 0.12 ? '#ffd78a' : '#9fd0ff'; g.globalAlpha = 0.55 + r() * 0.4; g.fillRect(wx, wy, 7, 9); g.globalAlpha = 1; }
    if (r() > 0.7) { g.fillStyle = '#ff4a4a'; g.fillRect(x + bw / 2 - 2, y0 - 16, 4, 16); }
    x += bw + 4 + r() * 10; } }
});
const marbleTile = () => paint(256, 256, (g) => { g.fillStyle = '#3b3f4a'; g.fillRect(0, 0, 256, 256); const r = seeded(33); g.strokeStyle = 'rgba(200,205,225,.28)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(r() * 256, 0); g.bezierCurveTo(r() * 256, 80, r() * 256, 160, r() * 256, 256); g.stroke(); }
  g.strokeStyle = 'rgba(160,130,70,.6)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); });
export const SetC: React.FC<{siren?: 0 | 1 | 2; v3?: boolean}> = ({siren = 0, v3}) => {
  const cx = PC.cx, w = 9, d = FRONT, h = PC.h;
  const floor = lazy('pentFloor', () => lookToon({map: rep(marbleTile(), 4.5, 6)}));
  const walnut = (rx: number) => skin('penthouse', v3, 'wall', wallPaint('walnut' + rx, '#4a2e1e', (g) => { for (let x = 0; x < 256; x += 32) { g.fillStyle = x % 64 ? '#3c2316' : '#51321f'; g.fillRect(x, 0, 30, 256); } g.fillStyle = 'rgba(255,200,120,.1)'; g.fillRect(0, 0, 256, 20); }, rx, 1));
  const ceil = skin('penthouse', v3, 'ceil', flat('pentCeil', '#bdb4a6')), steel = flat('pentSteel', '#14161c'), spot = glow('pentSpot', 2.4, 2.1, 1.5);
  const sky = lit('skyline', skylineArt);
  const rug = skin('penthouse', v3, 'rug', lazy('pentRug', () => lookToon({map: paint(256, 256, (g) => { g.fillStyle = '#2c3a4a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#c9a24a'; g.lineWidth = 8; g.strokeRect(14, 14, 228, 228); g.lineWidth = 3; g.strokeRect(34, 34, 188, 188); })})));
  return (
    <group>
      <Shell cx={cx} w={w} d={d} h={h} floor={floor} wallBack={flat('pentBack', '#101420')} wallSide={walnut(d / 2)} wallFront={walnut(w / 2)} ceil={ceil} />
      {/* window wall: lit skyline plane in a steel frame (mullions, sill, header) */}
      <B m={sky} g={plane} p={[cx, h / 2, 0.04]} s={[w, h, 1]} sh={false} rc={false} />
      {[-4.5, -3, -1.5, 0, 1.5, 3, 4.5].map((x) => <B key={x} m={steel} p={[cx + x, h / 2, 0.1]} s={[0.07, h, 0.1]} sh={false} />)}
      <B m={steel} p={[cx, 0.06, 0.1]} s={[w, 0.12, 0.14]} sh={false} /><B m={steel} p={[cx, h - 0.1, 0.1]} s={[w, 0.2, 0.14]} sh={false} /><B m={steel} p={[cx, 2.5, 0.1]} s={[w, 0.05, 0.08]} sh={false} />
      <B m={glass('pentWin', '#9fc4ee', 0.1)} p={[cx, h / 2, 0.16]} s={[w, h, 0.01]} sh={false} rc={false} />
      {/* siren glow on the glass: additive red/blue wash that pulses with `siren` (0..1 phase from the frame) */}
      {siren === 1 && <B m={lazy('sirenR', () => new THREE.MeshBasicMaterial({color: '#ff2a2a', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending}))} g={plane} p={[cx - 2.2, h / 2, 0.19]} s={[4.6, h, 1]} sh={false} rc={false} />}
      {siren === 2 && <B m={lazy('sirenB', () => new THREE.MeshBasicMaterial({color: '#2a5aff', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending}))} g={plane} p={[cx + 2.2, h / 2, 0.19]} s={[4.6, h, 1]} sh={false} rc={false} />}
      {/* rug on the floor, ceiling downlights (emissive discs) + warm coves along the side walls */}
      <B m={rug} p={[cx - 0.2, 0.012, 5.2]} s={[5.2, 0.024, 4.0]} sh={false} />
      {[1.4, 4.0, 6.6, 9.2].map((z) => [-2.8, 0, 2.8].map((x) => <B key={x + ':' + z} m={spot} g={circ} r={[Math.PI / 2, 0, 0]} p={[cx + x, h - 0.005, z]} s={[0.12, 0.12, 1]} sh={false} rc={false} />))}
      {[-1, 1].map((sd) => <B key={sd} m={lamp('pentCove', 2.2, 1.5, 0.7)} p={[cx + sd * 4.46, h - 0.12, d / 2]} s={[0.05, 0.05, d - 0.2]} sh={false} rc={false} />)}
      <B m={flat('pentSkirt', '#2a1a10')} p={[cx, 0.06, d - 0.04]} s={[w, 0.12, 0.08]} sh={false} />
      <pointLight position={[cx - 1.5, 3.1, 4.5]} intensity={9} distance={9} decay={1.5} color="#ffd9a8" />
      <pointLight position={[cx + 2.2, 3.1, 5.5]} intensity={7} distance={8} decay={1.5} color="#ffd0a0" />
      <pointLight position={[cx, 2.6, 1.6]} intensity={5} distance={7} decay={1.6} color="#7f9cff" />
      {siren > 0 && <pointLight position={[cx - 1.2, 2.2, 2.2]} intensity={14} distance={8} decay={1.5} color={siren === 1 ? '#ff3a3a' : '#3a6bff'} />}
      <pointLight position={[cx, 3.0, 9.5]} intensity={6} distance={9} decay={1.6} color="#ffe2c0" />
    </group>
  );
};

// ====================================================================================================================
// SET D: police interview room (grey-green walls, one-way mirror, steel table, cone lamp, acoustic-tile ceiling, door)
// ====================================================================================================================
export const SetD: React.FC<{v3?: boolean}> = ({v3}) => {
  const cx = PD.cx, w = 7, d = 14, h = PD.h;
  const floor = skin('interview', v3, 'floor', wallPaint('polFloor', '#6a6e72', (g) => { g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(128, 0, 128, 128); g.fillRect(0, 128, 128, 128); }, 3.5, 5));
  const wall = (rx: number) => skin('interview', v3, 'wall', wallPaint('polWall' + rx, '#8a9b90', (g) => { g.fillStyle = '#5f7066'; g.fillRect(0, 150, 256, 106); g.fillStyle = '#c9d2c8'; g.fillRect(0, 144, 256, 8); g.fillStyle = 'rgba(0,0,0,.05)'; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 2, 144); }, rx, 1));
  const ceil = wallPaint('polCeil', '#d6d8d2', (g) => { g.strokeStyle = 'rgba(80,80,80,.55)'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); g.strokeRect(0, 128, 128, 128); g.strokeRect(128, 0, 128, 128); }, 3.5, 4);
  const mirrorT = lit('polMirror', () => paint(256, 256, (g) => { const v = g.createLinearGradient(0, 0, 256, 256); v.addColorStop(0, '#2a3a4a'); v.addColorStop(0.45, '#0d141c'); v.addColorStop(0.55, '#35465a'); v.addColorStop(1, '#0a0f16'); g.fillStyle = v; g.fillRect(0, 0, 256, 256); }));
  const steel = chromeM(), frame = flat('polFrame', '#2a2f38'), door = skin('interview', v3, 'metal', flat('polDoor', '#4a5350')), tube = glow('polTube', 1.8, 1.9, 2.0);
  return (
    <group>
      <Shell cx={cx} w={w} d={d} h={h} floor={floor} wallBack={wall(w / 2)} wallSide={wall(d / 2)} wallFront={wall(w / 2)} ceil={ceil} />
      {/* one-way mirror in a steel frame + wall clock on the back wall */}
      <B m={frame} p={[cx - 1.4, 1.75, 0.04]} s={[2.5, 1.3, 0.08]} sh={false} /><B m={mirrorT} g={plane} p={[cx - 1.4, 1.75, 0.085]} s={[2.35, 1.15, 1]} sh={false} />
      <WallClock p={[cx + 1.6, 2.3, 0.0]} h={4} m={12} />
      {/* door in the right wall (frame, leaf, handle, kick plate): faces -x, no text */}
      <group position={[cx + w / 2, 0, 6.2]}>
        <B m={frame} p={[-0.03, 1.07, 0]} s={[0.06, 2.14, 1.1]} sh={false} /><B m={door} p={[-0.07, 1.05, 0]} s={[0.05, 2.04, 0.94]} sh={false} />
        <B m={brassM()} p={[-0.12, 1.0, 0.34]} s={[0.04, 0.04, 0.14]} sh={false} /><B m={frame} p={[-0.1, 0.12, 0]} s={[0.02, 0.24, 0.9]} sh={false} />
      </group>
      {/* filing cabinet standing on the floor, steel table (4 legs on the floor), two chairs for the suspect side */}
      <B m={flat('polCab', '#5c6670')} p={[cx - 2.9, 0.65, 0.5]} s={[0.55, 1.3, 0.6]} /><B m={flat('polCabLine', '#3a424a')} p={[cx - 2.9, 0.65, 0.805]} s={[0.5, 0.02, 0.01]} sh={false} />
      {[0.35, 0.65, 0.95].map((y) => <B key={y} m={flat('polCabLine', '#3a424a')} p={[cx - 2.9, y, 0.802]} s={[0.46, 0.012, 0.006]} sh={false} />)}
      <LegTable p={[cx, 0, 4.4]} w={1.9} d={0.95} h={0.76} top={steel} leg={frame} />
      <Chair p={[cx - 0.35, 0, 3.55]} col="#4a5360" /><Chair p={[cx + 0.45, 0, 3.55]} col="#4a5360" />
      {/* cone lamp on a cord over the table (the pool of light), ceiling tubes */}
      <B m={flat('cordP', '#15181c')} p={[cx, (h + 1.95) / 2, 4.4]} s={[0.014, h - 1.95, 0.014]} sh={false} />
      <B m={flat('coneM', '#6a7076')} g={geo('cone', () => new THREE.CylinderGeometry(0.1, 0.5, 0.34, 24, 1, true))} p={[cx, 1.95, 4.4]} sh={false} s={[1, 1, 1]} />
      <B m={glow('coneBulb', 2.6, 2.2, 1.6)} g={sph} p={[cx, 1.83, 4.4]} s={[0.07, 0.07, 0.07]} sh={false} />
      <pointLight position={[cx, 1.6, 4.4]} intensity={6} distance={5} decay={1.6} color="#ffdcae" />
      {[2.0, 6.5].map((z) => <B key={z} m={tube} p={[cx, h - 0.02, z]} s={[2.6, 0.04, 0.3]} sh={false} rc={false} />)}
      <pointLight position={[cx, 2.7, 2.0]} intensity={5} distance={8} decay={1.6} color="#d9ecdf" />
      <pointLight position={[cx, 2.7, 7.0]} intensity={6} distance={8} decay={1.6} color="#d9ecdf" />
      {v3 && <ReuseSunbeams env="interview" />}
    </group>
  );
};
