// STORY props for Short #2 (the $1 Presidential coin loophole): gold coins, sealed $250 Mint boxes, rewards card, order laptop,
// bank counter, hand truck, statement, Mint banner, champagne flute. Same style as the kits: toon materials, painted canvas
// textures, metres, y = 0 at the prop's base. Props are posed ONLY by their parameters (no clocks inside), so every frame is
// a pure function of useCurrentFrame() through stage.ts.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {drawPlaque, drawMatcap, INK} from '../../engine/look/draw';
import type {V3} from '../../engine/core/clock';

// ---------- shared (built lazily: no canvas at import time, the checkers run in node) ----------
const CACHE: Record<string, any> = {};
export const lazy = <T,>(k: string, f: () => T): T => (CACHE[k] ??= f());
const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 22), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(1, 32, 22), circ = new THREE.CircleGeometry(1, 28);
const FONT = '"Archivo Black", Impact, sans-serif';
export const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
export const label = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col = INK, maxW?: number) => {
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y, maxW);
};
export const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const flat = (k: string, color: string) => lazy(k, () => lookToon({color}));
export const textured = (k: string, f: () => THREE.Texture, o: THREE.MeshToonMaterialParameters = {}) => lazy(k, () => lookToon({map: f(), ...o}));
/** false = every `B` below it neither casts nor receives a shadow (s16 runs without shadows) */
export const ShadowCtx = React.createContext(true);
export const B: React.FC<{m: THREE.Material | THREE.Material[]; p?: V3; s: V3; r?: V3; g?: THREE.BufferGeometry; sh?: boolean}> = ({m, p, s, r, g = box, sh = true}) => {
  const on = React.useContext(ShadowCtx);
  return <mesh geometry={g} material={m} position={p} scale={s} rotation={r} castShadow={sh && on} receiveShadow={on} />;
};
export type Place = {p: V3; ry?: number; s?: number};
export const brassM = () => lazy('brassM', () => new THREE.MeshMatcapMaterial({matcap: drawMatcap('brass')}));
export const chromeM = () => lazy('chromeM', () => new THREE.MeshMatcapMaterial({matcap: drawMatcap('chrome')}));
const goldM = () => lazy('goldM', () => lookToon({color: '#f2c230', emissive: '#6a4a0a'}));

// ====================================================================================================================
// 1. gold $1 coins: stacks, trays and loose heaps
// ====================================================================================================================
export const COIN_R = 0.042, COIN_T = 0.0085;
const coinG = () => lazy('coinG', () => new THREE.CylinderGeometry(COIN_R, COIN_R, COIN_T, 24).translate(0, COIN_T / 2, 0));
const coinArt = () => paint(256, 256, (g) => {
  const gr = g.createRadialGradient(100, 90, 20, 128, 128, 128); gr.addColorStop(0, '#fff0a8'); gr.addColorStop(0.55, '#f4c63a'); gr.addColorStop(1, '#d99a1c');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.lineWidth = 14; g.strokeStyle = '#a8700e'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 86, 0, 7); g.stroke();
  g.fillStyle = '#8a5a10'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 26 : 56; g.lineTo(128 + Math.cos(a) * r, 112 + Math.sin(a) * r); } g.closePath(); g.fill();
  label(g, '$1', 128, 190, 62, '#6a4208', 120);
});
const coinMats = () => lazy('coinMats', () => [brassM(), textured('coinFace', coinArt, {emissive: '#7a560e'}), textured('coinFace', coinArt, {emissive: '#7a560e'})] as THREE.Material[]);
type CoinIt = {p: V3; rx: number; ry: number; rz: number};
const coinMesh = (items: CoinIt[]) => {
  const m = new THREE.InstancedMesh(coinG(), coinMats(), Math.max(1, items.length)), o = new THREE.Object3D();
  m.count = items.length;
  items.forEach((it, i) => { o.position.set(...it.p); o.rotation.set(it.rx, it.ry, it.rz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; return m;
};
/**
 * a grid of cols × rows coin columns, each `n` coins tall, centred on x/z. count shows the first `count` coins, column by column
 * layer by layer (a block that grows). jitter makes the stacks a little untidy.
 */
export const CoinStacks: React.FC<Place & {cols?: number; rows?: number; n?: number; count?: number; seed?: number; jitter?: number}> = ({p, ry = 0, s = 1, cols = 1, rows = 1, n = 20, count, seed = 5, jitter = 0.004}) => {
  const mesh = useMemo(() => {
    const rnd = seeded(seed), it: CoinIt[] = [], dx = COIN_R * 2.2;
    for (let l = 0; l < n; l++) for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++)
      it.push({p: [(i - (cols - 1) / 2) * dx + (rnd() - 0.5) * jitter, l * COIN_T * 1.02, (k - (rows - 1) / 2) * dx + (rnd() - 0.5) * jitter], rx: 0, ry: rnd() * 6.28, rz: 0});
    return coinMesh(it);
  }, [cols, rows, n, seed, jitter]);
  mesh.count = count === undefined ? mesh.instanceMatrix.count : Math.max(0, Math.min(mesh.instanceMatrix.count, Math.round(count)));
  return <group position={p} rotation={[0, ry, 0]} scale={s}><primitive object={mesh} /></group>;
};
/** a loose heap of coins on a flat surface: n coins within radius r, up to height h in the middle (count < n shows part of it) */
export const CoinPile: React.FC<Place & {n?: number; r?: number; h?: number; count?: number; seed?: number}> = ({p, ry = 0, s = 1, n = 120, r = 0.22, h = 0.12, count, seed = 3}) => {
  const mesh = useMemo(() => {
    const rnd = seeded(seed), it: CoinIt[] = [];
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, y = rnd() * h * Math.pow(1 - d / r, 0.8);
      it.push({p: [Math.cos(a) * d, y, Math.sin(a) * d], rx: (rnd() - 0.5) * 0.9, ry: rnd() * 6.28, rz: (rnd() - 0.5) * 0.9});
    }
    it.sort((u, v) => u.p[1] - v.p[1]);   // low coins first: a growing heap fills from the bottom
    return coinMesh(it);
  }, [n, r, h, seed]);
  mesh.count = count === undefined ? n : Math.max(0, Math.min(n, Math.round(count)));
  return <group position={p} rotation={[0, ry, 0]} scale={s}><primitive object={mesh} /></group>;
};
const bigCoinArt = () => paint(512, 512, (g) => {
  const gr = g.createRadialGradient(200, 170, 30, 256, 256, 256); gr.addColorStop(0, '#fff3b4'); gr.addColorStop(0.5, '#f6c73a'); gr.addColorStop(1, '#d99a1c');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.lineWidth = 30; g.strokeStyle = '#a8700e'; g.beginPath(); g.arc(256, 256, 226, 0, 7); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 176, 0, 7); g.stroke();
  label(g, 'IN GOD WE TRUST', 256, 74, 30, '#8a5a10', 330); label(g, 'ONE DOLLAR', 256, 448, 40, '#8a5a10', 330);
  label(g, '$1', 256, 262, 230, '#7a4c0a', 300);
});
/** one big coin standing on its edge, face toward +z, centred on p (spin turns it about the vertical axis) */
export const BigCoin: React.FC<Place & {spin?: number}> = ({p, ry = 0, s = 1, spin = 0}) => {
  const face = textured('bigCoin', bigCoinArt, {emissive: '#3a2606'}), edge = brassM();
  return (
    <group position={p} rotation={[0, ry + spin, 0]} scale={s}>
      <B m={edge} g={cyl} r={[Math.PI / 2, 0, 0]} s={[0.2, 0.035, 0.2]} />
      <B m={face} g={circ} p={[0, 0, 0.0178]} s={[0.2, 0.2, 1]} sh={false} />
      <B m={face} g={circ} p={[0, 0, -0.0178]} r={[0, Math.PI, 0]} s={[0.2, 0.2, 1]} sh={false} />
      <B m={edge} p={[0, -0.11, 0]} s={[0.07, 0.025, 0.05]} />
    </group>
  );
};

// ====================================================================================================================
// 2. sealed "$250 U.S. MINT" box and stacks of them
// ====================================================================================================================
export const BOX_W = 0.34, BOX_H = 0.2, BOX_D = 0.24;
const boxArt = (sealed: boolean) => paint(512, 384, (g) => {
  g.fillStyle = '#c99a5a'; g.fillRect(0, 0, 512, 384);
  g.fillStyle = 'rgba(90,50,20,.10)'; for (let y = 0; y < 384; y += 24) g.fillRect(0, y, 512, 3);
  g.fillStyle = '#fbf3e0'; g.fillRect(46, 46, 420, 260); g.lineWidth = 10; g.strokeStyle = '#1f3a66'; g.strokeRect(46, 46, 420, 260);
  g.fillStyle = '#1f3a66'; g.fillRect(46, 46, 420, 74); label(g, 'U.S. MINT', 256, 84, 58, '#f6e7b4', 380);
  label(g, '$1 PRESIDENTIAL COINS', 256, 154, 26, '#1f3a66', 380);
  label(g, '$250', 256, 232, 96, '#b2391f', 380); label(g, '250 GOLD COINS', 256, 282, 22, '#1f3a66', 380);
  if (sealed) { g.fillStyle = '#e2c27a'; g.fillRect(0, 326, 512, 46); g.fillStyle = 'rgba(120,80,20,.35)'; g.fillRect(0, 326, 512, 4); label(g, 'SEALED  ·  SEALED  ·  SEALED', 256, 349, 24, '#8a5a1a', 500); }
});
const boxMat = () => textured('mintBox', () => boxArt(true));
const sideMat = () => flat('mintBoxSide', '#b98a4e');
/**
 * one Mint box centred on p (base on the surface), front (+z) carries the label.
 * open 0 = sealed, 0..1 lifts the lid and shows the coins inside (the lid hinges on its back edge)
 */
export const MintBox: React.FC<Place & {open?: number}> = ({p, ry = 0, s = 1, open = 0}) => {
  const side = sideMat(), lid = textured('mintLid', () => boxArt(true)), top = flat('mintTop', '#d3a866'), tape = flat('mintTape', '#e8cd84');
  const lh = 0.03;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={[side, side, top, side, boxMat(), side]} p={[0, (BOX_H - lh) / 2, 0]} s={[BOX_W, BOX_H - lh, BOX_D]} />
      {open > 0 && <CoinStacks p={[0, BOX_H - lh - 0.04, 0]} cols={6} rows={4} n={6} seed={9} jitter={0.002} />}
      <group position={[0, BOX_H - lh, -BOX_D / 2]} rotation={[-open * 1.9, 0, 0]}>
        <B m={[side, side, lid, side, boxMat(), side]} p={[0, lh / 2, BOX_D / 2]} s={[BOX_W + 0.01, lh, BOX_D + 0.01]} />
        {open === 0 && <B m={tape} p={[0, lh + 0.001, BOX_D / 2]} s={[0.05, 0.003, BOX_D + 0.012]} sh={false} />}
      </group>
    </group>
  );
};
/**
 * nx × ny × nz sealed boxes, centred on x/z, base on y = 0. count shows the first `count` boxes, bottom layer first
 * (a stack that grows). All faces carry the same label art, so a corner of the stack still reads "$250 U.S. MINT".
 */
export const MintBoxStack: React.FC<Place & {nx: number; ny: number; nz: number; count?: number; seed?: number}> = ({p, ry = 0, s = 1, nx, ny, nz, count, seed = 4}) => {
  const mesh = useMemo(() => {
    const rnd = seeded(seed), m = new THREE.InstancedMesh(box, boxMat(), nx * ny * nz), o = new THREE.Object3D();
    let i = 0;
    for (let l = 0; l < ny; l++) for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) {
      o.position.set((a - (nx - 1) / 2) * (BOX_W + 0.012) + (rnd() - 0.5) * 0.012, l * (BOX_H + 0.004) + BOX_H / 2, (c - (nz - 1) / 2) * (BOX_D + 0.012) + (rnd() - 0.5) * 0.012);
      o.rotation.set(0, (rnd() - 0.5) * 0.06, 0); o.scale.set(BOX_W, BOX_H, BOX_D); o.updateMatrix(); m.setMatrixAt(i++, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; return m;
  }, [nx, ny, nz, seed]);
  mesh.count = count === undefined ? nx * ny * nz : Math.max(0, Math.min(nx * ny * nz, Math.round(count)));
  return <group position={p} rotation={[0, ry, 0]} scale={s}><primitive object={mesh} /></group>;
};

// ====================================================================================================================
// small readable flag (price, "$250", "SEALED", miles): unlit face so it stays readable in contact shadow
// ====================================================================================================================
/** flat card; mount it off the floor (p.y >= 0.4: on the ground the AO pass blacks it out) */
export const Flag: React.FC<Place & {text: string; bg?: string; fg?: string; w?: number}> = ({p, ry = 0, s = 1, text, bg = '#fbf3e0', fg = '#b2391f', w = 0.24}) => {
  const m = lazy('flag:' + text + bg + fg, () => new THREE.MeshBasicMaterial({map: drawPlaque([[text, 1, fg]], {w: 512, h: 256, bg, border: INK}), color: '#e8e2d6'}));
  const side = flat('flagSide', '#e9d8b0');
  return <group position={p} rotation={[0, ry, 0]} scale={s}><B m={[side, side, side, side, m, side]} p={[0, 0.06, 0]} s={[w, w / 2, 0.012]} /></group>;
};

// ====================================================================================================================
// 3. rewards credit card
// ====================================================================================================================
const cardG = () => lazy('cardG', () => {   // rounded card 0.5 × 0.31, uv 0..1 across the face
  const w = 0.25, h = 0.155, r = 0.028, sh = new THREE.Shape();
  sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h);
  sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
  const face = new THREE.ShapeGeometry(sh, 6), pos = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / (2 * w) + 0.5, pos.getY(i) / (2 * h) + 0.5);
  return {face, body: new THREE.ExtrudeGeometry(sh, {depth: 0.012, bevelEnabled: false, curveSegments: 6}).translate(0, 0, -0.006)};
});
const cardArt = () => paint(1000, 620, (g) => {
  const gr = g.createLinearGradient(0, 0, 1000, 620); gr.addColorStop(0, '#1d3f78'); gr.addColorStop(0.5, '#2a5f9a'); gr.addColorStop(1, '#16305c');
  g.fillStyle = gr; g.fillRect(0, 0, 1000, 620);
  g.lineWidth = 10; g.strokeStyle = '#f6e7b4'; g.strokeRect(34, 34, 932, 552);
  label(g, 'SKY REWARDS', 500, 130, 112, '#f6e7b4', 820);
  g.fillStyle = '#e8b83a'; g.beginPath(); g.roundRect(90, 230, 150, 112, 18); g.fill(); g.strokeStyle = '#8a5a10'; g.lineWidth = 6; g.stroke();
  g.beginPath(); g.moveTo(90, 286); g.lineTo(240, 286); g.moveTo(165, 230); g.lineTo(165, 342); g.stroke();
  label(g, 'EARN MILES ON EVERY $1', 600, 286, 56, '#ffffff', 600);
  label(g, '4000  1234  5678  9012', 500, 436, 66, '#f6e7b4', 820); label(g, 'CREDIT CARD', 330, 530, 46, '#f6e7b4', 500);
});
/** card centred on p, facing +z; tilt = lean in radians, glint 0..1 sweeps a highlight across it (0 or 1 = none) */
export const RewardsCard: React.FC<Place & {tilt?: number; glint?: number}> = ({p, ry = 0, s = 1, tilt = 0, glint = 0}) => {
  const g = cardG();
  const face = textured('rewardsFace', cardArt, {emissive: '#0a1428'});
  const edge = lazy('rewardsEdge', () => lookToon({color: '#16305c'}));
  const shine = lazy('cardShine', () => new THREE.MeshBasicMaterial({color: '#e8f2ff', transparent: true, opacity: 0.4, depthWrite: false}));
  return (
    <group position={p} rotation={[0, ry, tilt]} scale={s}>
      <mesh geometry={g.body} material={edge} castShadow />
      <mesh geometry={g.face} material={face} position={[0, 0, 0.0075]} />
      <mesh geometry={g.face} material={face} position={[0, 0, -0.0075]} rotation={[0, Math.PI, 0]} />
      {glint > 0 && glint < 1 && <mesh geometry={plane} material={shine} position={[-0.19 + glint * 0.38, 0, 0.0095]} rotation={[0, 0, -0.35]} scale={[0.035, 0.28, 1]} />}
    </group>
  );
};

// ====================================================================================================================
// 4. order laptop (screen pages)
// ====================================================================================================================
const pageArt = (page: number) => paint(768, 512, (g) => {
  g.fillStyle = '#fbf3e0'; g.fillRect(0, 0, 768, 512);
  g.fillStyle = '#1f3a66'; g.fillRect(0, 0, 768, 96); label(g, 'U.S. MINT  ·  ONLINE STORE', 384, 50, 46, '#f6e7b4', 720);
  if (page === 0) {
    g.fillStyle = '#f2c230'; g.beginPath(); g.arc(150, 250, 76, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#a8700e'; g.stroke(); label(g, '$1', 150, 254, 70, '#6a4208', 110);
    label(g, 'BOX OF 250', 480, 190, 62, INK, 400); label(g, '$1 PRESIDENTIAL COINS', 480, 252, 32, '#1f3a66', 400);
    g.fillStyle = '#b2391f'; g.beginPath(); g.roundRect(290, 330, 400, 100, 20); g.fill(); label(g, 'ORDER NOW', 490, 382, 56, '#fbf3e0', 360);
  } else if (page === 1) {
    label(g, 'YOUR BOX', 384, 168, 56, INK, 600); label(g, 'FACE VALUE', 384, 262, 78, '#1f3a66', 700); label(g, '$250.00', 384, 372, 130, '#b2391f', 600);
  } else {
    label(g, 'SHIPPING', 384, 190, 90, '#1f3a66', 700); g.fillStyle = '#2f8a53'; g.beginPath(); g.roundRect(120, 262, 528, 150, 24); g.fill(); label(g, 'FREE!', 384, 340, 130, '#ffffff', 480);
  }
  if (page === 0) { g.fillStyle = INK; g.beginPath(); g.moveTo(560, 400); g.lineTo(560, 480); g.lineTo(582, 460); g.lineTo(604, 506); g.lineTo(622, 498); g.lineTo(600, 452); g.lineTo(630, 450); g.closePath(); g.fill(); }
});
const keysArt = () => paint(512, 256, (g) => {
  g.fillStyle = '#23252e'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#3c3f4c';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { g.beginPath(); g.roundRect(10 + c * 35.5, 12 + r * 32, 31, 26, 5); g.fill(); }
  g.beginPath(); g.roundRect(120, 12 + 5 * 32 - 4, 260, 26, 5); g.fill();
});
/** laptop on a surface at p, screen facing +z. page 0 = store, 1 = "face value $250", 2 = "shipping FREE!".
 *  Lighting: dark brushed-alloy chassis (the old pale grey blew out under the key light), black bezel, key grid, and a screen that is unlit
 *  but slightly dimmed so it reads crisp (no glare), with a soft emissive-white glow that lifts the keyboard deck. */
export const Laptop: React.FC<Place & {page?: number}> = ({p, ry = 0, s = 1, page = 0}) => {
  const body = flat('lapBody2', '#454b58'), bezel = flat('lapBezel', '#14151c');
  const keys = textured('lapKeys2', keysArt, {emissive: '#3a3d4c'});
  const scr = lazy('lapPage2' + page, () => new THREE.MeshBasicMaterial({map: pageArt(page), color: '#d9d4c8'}));
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={body} p={[0, 0.012, 0.03]} s={[0.46, 0.024, 0.32]} />
      <B m={keys} g={plane} p={[0, 0.0252, 0.07]} r={[-Math.PI / 2, 0, 0]} s={[0.4, 0.18, 1]} sh={false} />
      <B m={bezel} p={[0.0, 0.0255, -0.095]} s={[0.12, 0.003, 0.03]} sh={false} />
      <group position={[0, 0.026, -0.125]} rotation={[-0.34, 0, 0]}>
        <B m={body} p={[0, 0.16, -0.004]} s={[0.46, 0.32, 0.012]} />
        <B m={bezel} p={[0, 0.16, 0.003]} s={[0.44, 0.30, 0.008]} sh={false} />
        <B m={scr} g={plane} p={[0, 0.162, 0.0085]} s={[0.40, 0.268, 1]} sh={false} />
      </group>
      <pointLight position={[0, 0.3, 0.35]} intensity={0.35} distance={1.2} decay={2} color={'#dfe8ff'} />
    </group>
  );
};
// ====================================================================================================================
// 5. bank counter (marble top, brass cage with a teller window)
// ====================================================================================================================
export const marbleArt = () => paint(256, 256, (g) => {
  g.fillStyle = '#e9e3d6'; g.fillRect(0, 0, 256, 256); const rnd = seeded(5);
  g.strokeStyle = 'rgba(120,110,100,.35)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(rnd() * 256, 0); g.bezierCurveTo(rnd() * 256, 80, rnd() * 256, 160, rnd() * 256, 256); g.stroke(); }
});
/**
 * counter along x, front (customer side) toward +z, base on y = 0. A brass cage rises above the top with a gap (the window) in the middle.
 * w = length. The left window sign says DEPOSITS.
 */
export const BankCounter: React.FC<Place & {w?: number}> = ({p, ry = 0, s = 1, w = 4.2}) => {
  const wood = flat('bcWood', '#6e3b22'), woodL = flat('bcWoodL', '#8d4a2a'), marble = textured('bcMarble', marbleArt), brass = brassM();
  const sign = textured('bcSign', () => drawPlaque([['DEPOSITS', 1, '#f6e7b4']], {w: 512, h: 160, bg: '#27493f', border: '#e9b64a', inner: '#e9b64a', rivets: true}), {emissive: '#0a1a14'});
  const glass = lazy('bankGlass', () => new THREE.MeshBasicMaterial({color: '#cfe6ee', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide}));
  const gap = 0.95, bars: number[] = []; for (let x = -w / 2 + 0.12; x <= w / 2 - 0.1; x += 0.2) if (Math.abs(x) > gap) bars.push(x);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={wood} p={[0, 0.5, 0]} s={[w, 1.0, 0.7]} />
      {Array.from({length: Math.floor(w / 0.7)}, (_, i) => <B key={i} m={woodL} p={[-w / 2 + 0.38 + i * 0.7, 0.5, 0.356]} s={[0.56, 0.78, 0.016]} />)}
      <B m={marble} p={[0, 0.06, 0.04]} s={[w + 0.08, 0.12, 0.78]} />
      <B m={brass} p={[0, 0.13, 0.4]} s={[w + 0.04, 0.025, 0.03]} />
      <B m={marble} p={[0, 1.025, 0.02]} s={[w + 0.1, 0.05, 0.8]} />
      {/* glass divider panes between the brass bars (left and right of the teller window) */}
      {[-1, 1].map((k) => <mesh key={'gl' + k} geometry={plane} material={glass} position={[k * ((w / 2 + gap) / 2 - 0.02), 1.6, -0.18]} scale={[w / 2 - gap - 0.12, 1.0, 1]} />)}
      {bars.map((x) => <B key={x} m={brass} g={cyl} p={[x, 1.58, -0.18]} s={[0.012, 1.0, 0.012]} />)}
      <B m={brass} p={[0, 2.12, -0.18]} s={[w, 0.05, 0.05]} /><B m={brass} p={[0, 1.07, -0.18]} s={[w - 0.1, 0.03, 0.04]} />
      {[-1, 1].map((k) => <B key={k} m={brass} g={cyl} p={[k * gap, 1.6, -0.18]} s={[0.025, 1.1, 0.025]} />)}
      <B m={brass} g={sph} p={[-gap, 2.16, -0.18]} s={[0.04, 0.04, 0.04]} /><B m={brass} g={sph} p={[gap, 2.16, -0.18]} s={[0.04, 0.04, 0.04]} />
      <B m={sign} g={plane} p={[-1.75, 2.38, -0.18]} s={[1.05, 0.33, 1]} sh={false} />
      <B m={wood} p={[-1.75, 2.38, -0.2]} s={[1.1, 0.38, 0.03]} />
      <B m={sign} g={plane} p={[-1.75, 2.38, -0.18]} s={[1.05, 0.33, 1]} sh={false} />
    </group>
  );
};

// ====================================================================================================================
// 6. hand truck with a load of boxes
// ====================================================================================================================
/**
 * two-wheel hand truck, nose (the load side) toward +x, wheels on y = 0; tilt = lean back about the axle (rad, 0 = upright);
 * spin = wheel turn (rad); boxes = how many of the 3 × 2 box load are shown
 */
export const HandTruck: React.FC<Place & {tilt?: number; spin?: number; boxes?: number}> = ({p, ry = 0, s = 1, tilt = 0, spin = 0, boxes = 6}) => {
  const steel = flat('truckSteel', '#5a6572'), red = flat('truckRed', '#b2391f'), tire = flat('truckTire', '#1f1a26');
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <group position={[0, 0.14, 0]} rotation={[0, 0, tilt]}>
        {[-0.18, 0.18].map((z) => <group key={z}>
          <B m={steel} p={[-0.06, 0.62, z]} s={[0.035, 1.3, 0.035]} />
          <group position={[0.02, 0, z * 1.5]} rotation={[0, 0, spin]}>
            <B m={tire} g={cyl} r={[Math.PI / 2, 0, 0]} s={[0.14, 0.05, 0.14]} /><B m={steel} g={cyl} r={[Math.PI / 2, 0, 0]} s={[0.06, 0.056, 0.06]} />
            <B m={steel} p={[0.07, 0, 0]} s={[0.012, 0.012, 0.056]} />
          </group>
        </group>)}
        <B m={steel} p={[-0.06, 1.28, 0]} s={[0.04, 0.04, 0.5]} /><B m={red} p={[-0.06, 1.28, 0]} s={[0.05, 0.05, 0.16]} />
        <B m={steel} p={[-0.06, 0.55, 0]} s={[0.03, 0.03, 0.4]} /><B m={steel} p={[-0.06, 0.95, 0]} s={[0.03, 0.03, 0.4]} />
        <B m={steel} p={[0.1, -0.1, 0]} s={[0.3, 0.025, 0.4]} />
        <MintBoxStack p={[0.08, -0.09, 0]} ry={Math.PI / 2} nx={1} ny={3} nz={2} count={boxes} seed={12} />
      </group>
    </group>
  );
};

// ====================================================================================================================
// 7. card statement with a PAID stamp
// ====================================================================================================================
const stmtArt = () => paint(512, 640, (g) => {
  g.fillStyle = '#fbf3e0'; g.fillRect(0, 0, 512, 640); g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(6, 6, 500, 628);
  g.fillStyle = '#1f3a66'; g.fillRect(24, 24, 464, 100); label(g, 'CARD STATEMENT', 256, 74, 48, '#f6e7b4', 430);
  label(g, 'BALANCE DUE', 256, 176, 36, INK, 420); label(g, '$0.00', 256, 262, 110, '#2f8a53', 420);
  g.strokeStyle = INK; g.lineWidth = 5; for (let i = 0; i < 5; i++) { const y = 340 + i * 54; g.beginPath(); g.moveTo(40, y + 20); g.lineTo(472, y + 20); g.stroke(); g.fillStyle = 'rgba(36,23,38,.5)'; g.fillRect(46, y, 140 + ((i * 83) % 120), 12); }
  label(g, 'INTEREST CHARGED: $0', 256, 596, 30, '#b2391f', 440);
});
const paidArt = () => paint(512, 256, (g) => {
  g.strokeStyle = '#c4241c'; g.lineWidth = 22; g.strokeRect(14, 14, 484, 228); g.lineWidth = 7; g.strokeRect(44, 44, 424, 168);
  label(g, 'PAID', 256, 134, 120, '#c4241c', 390);
});
/** statement standing on a surface at p, leaning back, facing +z. paid 0..1: the PAID stamp pops on (hits at 0.35), -1 hides it */
export const Statement: React.FC<Place & {paid?: number}> = ({p, ry = 0, s = 1, paid = -1}) => {
  const face = textured('statement', stmtArt, {emissive: '#2a2418'}), side = flat('paperSide', '#e9d8b0');
  const mark = lazy('paidMark', () => new THREE.MeshBasicMaterial({map: paidArt(), transparent: true, alphaTest: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
  const k = paid < 0.35 ? 0 : 1 + 0.5 * Math.max(0, 1 - (paid - 0.35) / 0.2) * (paid < 0.55 ? 1 : 0);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <group position={[0, 0.3, 0]} rotation={[-0.14, 0, 0]}>
        <B m={[side, side, side, side, face, side]} s={[0.4, 0.5, 0.012]} />
        {paid >= 0.35 && <mesh geometry={plane} material={mark} position={[0.02, -0.04, 0.008]} rotation={[0, 0, 0.22]} scale={[0.34 * k, 0.17 * k, 1]} />}
      </group>
    </group>
  );
};

// ====================================================================================================================
// 8. "U.S. MINT" banner (and the "NO CREDIT CARDS" board that drops onto it)
// ====================================================================================================================
/** free-standing banner on two posts (board bottom at 1.75 m). banned 0..1: a red NO CREDIT CARDS board drops over the banner; 0 = not there */
export const MintSign: React.FC<Place & {banned?: number}> = ({p, ry = 0, s = 1, banned = 0}) => {
  const face = textured('mintSign', () => drawPlaque([['U.S. MINT', 1.5, '#f6e7b4'], ['GOLD $1 COINS  ·  ORDER BY THE BOX', 0.5, '#e9b64a']], {w: 1024, h: 384, bg: '#1f3a66', border: '#f6e7b4', inner: '#e9b64a', rivets: true}), {emissive: '#080e1c'});
  const no = textured('noCards', () => paint(1024, 320, (g) => {
    g.fillStyle = '#b2391f'; g.fillRect(0, 0, 1024, 320); g.lineWidth = 16; g.strokeStyle = '#f6e7b4'; g.strokeRect(14, 14, 996, 292);
    g.fillStyle = '#f6e7b4'; g.beginPath(); g.roundRect(60, 90, 190, 124, 14); g.fill(); g.fillStyle = '#1f3a66'; g.fillRect(60, 116, 190, 26);
    g.lineWidth = 22; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(155, 152, 100, 0, 7); g.moveTo(84, 82); g.lineTo(226, 222); g.stroke();
    label(g, 'NO CREDIT', 650, 110, 108, '#f6e7b4', 640); label(g, 'CARD ORDERS', 650, 224, 108, '#ffffff', 640);
  }), {emissive: '#2a0c08'});
  const wood = flat('signWood', '#6e3b22'), brass = flat('signBrass', '#d9a84a');
  const drop = Math.max(0, 1 - Math.min(1, banned) * 1.0) * 0.9 * (banned > 0 ? 1 : 0);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      {[-0.78, 0.78].map((x) => <group key={x}>
        <B m={wood} p={[x, 1.2, 0]} s={[0.07, 2.4, 0.07]} /><B m={wood} p={[x, 0.025, 0]} s={[0.14, 0.05, 0.42]} /><B m={brass} g={sph} p={[x, 2.44, 0]} s={[0.055, 0.055, 0.055]} />
      </group>)}
      <B m={wood} p={[0, 2.04, 0]} s={[1.56, 0.6, 0.045]} />
      <B m={face} g={plane} p={[0, 2.04, 0.025]} s={[1.48, 0.555, 1]} sh={false} />
      <B m={face} g={plane} p={[0, 2.04, -0.025]} r={[0, Math.PI, 0]} s={[1.48, 0.555, 1]} sh={false} />
      {banned > 0 && <group position={[0, 1.66 + drop, 0.04]} rotation={[0, 0, drop * 0.5]}>
        <B m={wood} s={[1.5, 0.48, 0.03]} /><B m={no} g={plane} p={[0, 0, 0.017]} s={[1.44, 0.45, 1]} sh={false} />
      </group>}
    </group>
  );
};

// ====================================================================================================================
// 9. champagne flute
// ====================================================================================================================
/** flute standing on a surface at p; fill 0..1 of champagne */
export const Flute: React.FC<Place & {fill?: number}> = ({p, ry = 0, s = 1, fill = 0.7}) => {
  const glass = lazy('fluteGlass', () => new THREE.MeshToonMaterial({color: '#e6f2f8', transparent: true, opacity: 0.45, depthWrite: false}));
  const wine = flat('champagne', '#f2d27a');
  const bowl = lazy('fluteBowl', () => new THREE.CylinderGeometry(0.034, 0.022, 0.14, 16, 1, true).translate(0, 0.17, 0));
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={glass} g={cyl} p={[0, 0.004, 0]} s={[0.034, 0.008, 0.034]} /><B m={glass} g={cyl} p={[0, 0.05, 0]} s={[0.006, 0.09, 0.006]} />
      <mesh geometry={bowl} material={glass} />
      <B m={wine} g={cyl} p={[0, 0.1 + 0.07 * fill, 0]} s={[0.029 - 0.006 * (1 - fill), 0.14 * fill, 0.029 - 0.006 * (1 - fill)]} sh={false} />
    </group>
  );
};

// ====================================================================================================================
// car glass: raked windshield + rear window for the engine's 1930s car (its cabin is an open hole). Lives in the car's frame
// (x = length, front at +x, z = width), same cabin outline as WIN in street.tsx. Tinted, semi-transparent, reflective.
// ====================================================================================================================
const glassQuad = (a: V3, b: V3, c: V3, d: V3) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g; };
const WS_GEO = glassQuad([0.85, 1.23, -0.56], [0.85, 1.23, 0.56], [0.56, 1.6, 0.56], [0.56, 1.6, -0.56]);   // lies on the raked front slope of the body
const RW_GEO = glassQuad([-1.24, 1.2, 0.5], [-1.24, 1.2, -0.5], [-1.13, 1.5, -0.5], [-1.13, 1.5, 0.5]);
export const CarGlass: React.FC<{p: V3; ry?: number; col?: string}> = ({p, ry = 0, col = '#3f6a4a'}) => {
  // clear automotive glass: no metalness (without an environment map a metal surface just renders black), glossy specular, 24 % opacity
  const glass = lazy('carGlass2', () => new THREE.MeshPhysicalMaterial({color: '#dff1f6', metalness: 0.05, roughness: 0.06, transparent: true, opacity: 0.24, clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 1, emissive: '#7fb0c0', emissiveIntensity: 0.05, side: THREE.DoubleSide, depthWrite: false}));
  const frame = flat('carGlassFrame:' + col, col), seat = flat('carSeatIn', '#5a3a2a'), dash = flat('carDashIn', '#2c2a30');  return (
    <group position={p} rotation={[0, ry, 0]}>
      {/* interior seen through the glass: dashboard, steering wheel, two seats */}
      <B m={dash} p={[0.62, 1.12, 0]} s={[0.22, 0.14, 1.0]} sh={false} />
      <B m={dash} g={cyl} p={[0.46, 1.28, 0.28]} r={[0, 0, 1.2]} s={[0.1, 0.02, 0.1]} sh={false} />
      {[-0.28, 0.28].map((z) => <group key={'s' + z}><B m={seat} p={[-0.25, 1.02, z]} s={[0.4, 0.14, 0.46]} sh={false} /><B m={seat} p={[-0.45, 1.3, z]} s={[0.1, 0.5, 0.46]} sh={false} /></group>)}
      <mesh geometry={WS_GEO} material={glass} />
      <mesh geometry={RW_GEO} material={glass} />
      {[-1, 1].map((k) => <B key={'a' + k} m={frame} p={[0.708, 1.415, k * 0.59]} r={[0, 0, 0.9]} s={[0.05, 0.5, 0.05]} sh={false} />)}
      <B m={frame} p={[0.855, 1.235, 0]} r={[0, 0, 0.9]} s={[0.04, 0.04, 1.18]} sh={false} /><B m={frame} p={[0.565, 1.6, 0]} r={[0, 0, 0.9]} s={[0.04, 0.04, 1.18]} sh={false} />
    </group>
  );
};
