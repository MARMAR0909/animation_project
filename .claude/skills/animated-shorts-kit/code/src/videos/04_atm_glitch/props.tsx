// STORY props for Short #3 (ATM glitch). Toon materials + painted canvas textures, metres, y = 0 at each prop's base.
// Rules kept by every prop here: (1) it rests on something (its base touches the floor, a table, a shelf or a wall), no floating
// surfaces; (2) every painted text is on a plane that faces +z (the camera side) with the canvas upright, so text is never mirrored,
// sideways or upside down; (3) poses are pure functions of the parameters (stage.ts computes them from the frame number).
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {drawMatcap, INK} from '../../engine/look/draw';
import type {V3} from '../../engine/core/clock';

// ---------- shared (lazy: no canvas at import time, the checkers run in node) ----------
const CACHE: Record<string, any> = {};
export const lazy = <T,>(k: string, f: () => T): T => (CACHE[k] ??= f());
export const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 24), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(1, 24, 16), circ = new THREE.CircleGeometry(1, 32);
const FONT = '"Archivo Black", Impact, sans-serif';
export const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
export const label = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col = INK, maxW?: number) => {
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y, maxW);
};
export const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const flat = (k: string, color: string, o: THREE.MeshToonMaterialParameters = {}) => lazy(k, () => lookToon({color, ...o}));
export const textured = (k: string, f: () => THREE.Texture, o: THREE.MeshToonMaterialParameters = {}) => lazy(k, () => lookToon({map: f(), ...o}));
/** unlit (screens, lamps, light boxes): the texture shows exactly as painted, and blooms a little */
export const lit = (k: string, f: () => THREE.Texture) => lazy('lit' + k, () => new THREE.MeshBasicMaterial({map: f(), toneMapped: true}));
export const glow = (k: string, r: number, g: number, b: number) => lazy('glow' + k, () => new THREE.MeshBasicMaterial({color: new THREE.Color(r, g, b), toneMapped: true}));
export const glass = (k: string, color: string, opacity: number) => lazy('glass' + k, () => new THREE.MeshPhysicalMaterial({color, transparent: true, opacity, roughness: 0.06, metalness: 0.05, clearcoat: 1, depthWrite: false}));
export const brassM = () => lazy('brassM', () => new THREE.MeshMatcapMaterial({matcap: drawMatcap('brass')}));
export const chromeM = () => lazy('chromeM', () => new THREE.MeshMatcapMaterial({matcap: drawMatcap('chrome')}));

/** `sh` false = no shadow casting (thin things, lights, trims). Walls and ceilings never cast (the sun must not black a room out). */
export const B: React.FC<{m: THREE.Material | THREE.Material[]; p?: V3; s: V3; r?: V3; g?: THREE.BufferGeometry; sh?: boolean; rc?: boolean}> = ({m, p, s, r, g = box, sh = true, rc = true}) =>
  <mesh geometry={g} material={m} position={p} scale={s} rotation={r} castShadow={sh} receiveShadow={rc} />;
export type Place = {p: V3; ry?: number; s?: number};
export const geo = (k: string, f: () => THREE.BufferGeometry) => lazy('geo' + k, f);   // shared geometry (never allocated per frame)

// ====================================================================================================================
// 1. ATM machine (the hero prop): steel body, glowing readable screen, keypad, card + receipt slots, cash shutter and tray
// ====================================================================================================================
export type AtmScreen = 0 | 1 | 2 | 3 | 4;   // 0 menu, 1 OFFLINE 1-3 AM, 2 TRANSACTION CANCELLED, 3 balance, 4 transfer
const screenArt = (k: AtmScreen) => paint(512, 400, (g) => {
  const bg = g.createLinearGradient(0, 0, 0, 400);
  const pal: Record<number, [string, string]> = {0: ['#1d6fb8', '#0d3d78'], 1: ['#c9791a', '#7a3d08'], 2: ['#b3262e', '#6a0f18'], 3: ['#1f8f5b', '#0c4a32'], 4: ['#1d6fb8', '#0d3d78']};
  bg.addColorStop(0, pal[k][0]); bg.addColorStop(1, pal[k][1]); g.fillStyle = bg; g.fillRect(0, 0, 512, 400);
  g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 0, 512, 70); label(g, 'SOUTHERN CROSS BANK', 256, 36, 30, '#ffffff', 460);
  const btn = (x: number, y: number, t: string, w = 200) => { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x - w / 2, y - 26, w, 52); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(x - w / 2, y - 26, w, 52); label(g, t, x, y + 2, 26, '#ffffff', w - 16); };
  if (k === 0) { label(g, 'WELCOME', 256, 120, 54, '#ffffff', 440); label(g, 'SELECT A TRANSACTION', 256, 172, 28, '#cfe6ff', 460);
    btn(130, 250, 'WITHDRAW'); btn(382, 250, 'TRANSFER'); btn(130, 330, 'BALANCE'); btn(382, 330, 'DEPOSIT'); }
  if (k === 4) { label(g, 'TRANSFER', 256, 112, 54, '#ffffff', 440); label(g, 'FROM  CREDIT ACCOUNT', 256, 190, 32, '#ffffff', 470); label(g, 'TO  SAVINGS', 256, 242, 32, '#ffe9a8', 470); btn(256, 330, 'CONFIRM', 260); }
  if (k === 1) { label(g, 'OFFLINE', 256, 126, 78, '#fff3d6', 440); label(g, 'NIGHTLY PROCESSING', 256, 206, 34, '#ffffff', 460); label(g, '1 AM - 3 AM', 256, 290, 66, '#ffe08a', 440); }
  if (k === 2) { label(g, 'TRANSACTION', 256, 130, 60, '#ffffff', 460); label(g, 'CANCELLED', 256, 208, 78, '#ffffff', 460); label(g, 'PLEASE TRY LATER', 256, 310, 30, '#ffd2d6', 440); }
  if (k === 3) { label(g, 'BALANCE', 256, 120, 52, '#d7ffe9', 440); label(g, '$1,600,000', 256, 214, 84, '#ffffff', 470); label(g, 'AVAILABLE FUNDS', 256, 300, 30, '#d7ffe9', 440); }
});
const keypadArt = () => paint(256, 320, (g) => {
  g.fillStyle = '#2b323c'; g.fillRect(0, 0, 256, 320);
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  keys.forEach((s, i) => { const x = 28 + (i % 3) * 66, y = 22 + Math.floor(i / 3) * 72; g.fillStyle = '#c7ccd4'; g.fillRect(x, y, 58, 58); g.strokeStyle = '#8a929e'; g.lineWidth = 3; g.strokeRect(x, y, 58, 58); label(g, s, x + 29, y + 31, 34, '#1a2028', 50); });
  g.fillStyle = '#2f9a5a'; g.fillRect(226, 22, 24, 58); g.fillStyle = '#c4362e'; g.fillRect(226, 94, 24, 58); g.fillStyle = '#e0b030'; g.fillRect(226, 166, 24, 58);
});
const atmSign = () => paint(512, 128, (g) => { g.fillStyle = '#0c3a5a'; g.fillRect(0, 0, 512, 128); label(g, 'ATM', 256, 64, 96, '#7dffb0', 460); });
const receiptArt = () => paint(256, 512, (g) => {
  g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, 256, 512);
  g.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 8; y < 512; y += 8) g.fillRect(0, y, 256, 1);
  label(g, 'SOUTHERN CROSS', 128, 44, 26, '#1a1a1a', 230); label(g, 'BANK', 128, 80, 30, '#1a1a1a', 230);
  label(g, '02:14 AM', 128, 140, 28, '#333', 230); label(g, 'TRANSFER', 128, 192, 26, '#333', 230); label(g, 'CANCELLED', 128, 226, 26, '#b3262e', 230);
  g.fillStyle = '#1a1a1a'; g.fillRect(24, 262, 208, 3);
  label(g, 'BALANCE', 128, 306, 28, '#1a1a1a', 230); label(g, '$1,600,000', 128, 366, 40, '#0c5a36', 232); label(g, '.00', 128, 408, 26, '#0c5a36', 232);
  label(g, 'THANK YOU', 128, 470, 22, '#555', 230);
});
/**
 * ATM: base on the floor at p, front faces +z, back against the wall. Height 2.05 m.
 * screen 0..4 (AtmScreen), glow 0..1 (screen light on the room), cash 0..1 (bills slide out of the shutter onto the tray),
 * receipt 0..1 (paper prints out of the receipt slot and hangs down the front), on = false is a dark, switched-off machine.
 */
export const Atm: React.FC<Place & {screen?: AtmScreen; glow?: number; cash?: number; receipt?: number; on?: boolean}> = ({p, ry = 0, s = 1, screen = 0, glow: gl = 1, cash = 0, receipt = 0, on = true}) => {
  const body = flat('atmBody', '#566272'), dark = flat('atmDark', '#1e242c'), steel = flat('atmSteel', '#8892a0'), trim = flat('atmTrim', '#32404f');
  const scr = on ? lit('atmScr' + screen, () => screenArt(screen)) : flat('atmOff', '#10161c');
  const bill = flat('atmBill', '#6fb27a'), band = flat('atmBand', '#f1e7c8');
  const nBills = cash > 0.02 ? 8 : 0, reach = 0.06 + 0.26 * cash;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={dark} p={[0, 0.05, 0]} s={[0.98, 0.1, 0.66]} />
      <B m={body} p={[0, 0.98, 0]} s={[0.92, 1.76, 0.6]} />
      <B m={trim} p={[0, 1.93, 0.01]} s={[1.0, 0.24, 0.66]} />
      <B m={on ? lit('atmSign', atmSign) : dark} g={plane} p={[0, 1.93, 0.345]} s={[0.78, 0.19, 1]} sh={false} />
      {/* screen: bezel + panel (faces +z, upright) */}
      <B m={dark} p={[0, 1.5, 0.3]} s={[0.66, 0.54, 0.05]} />
      <B m={scr} g={plane} p={[0, 1.5, 0.3265]} s={[0.56, 0.44, 1]} sh={false} />
      {on && gl > 0.02 && <pointLight position={[0, 1.5, 0.95]} intensity={5.5 * gl} distance={4.2} decay={1.6} color={screen === 2 ? '#ff7a7a' : screen === 1 ? '#ffc070' : screen === 3 ? '#8dffc0' : '#8cc8ff'} />}
      {/* keypad panel + ledge, card slot (left), receipt slot (right) */}
      <B m={dark} p={[0, 1.07, 0.3]} s={[0.46, 0.36, 0.04]} />
      <B m={textured('atmKeys', keypadArt)} g={plane} p={[0, 1.07, 0.3215]} s={[0.4, 0.31, 1]} sh={false} />
      <B m={steel} p={[0, 0.87, 0.34]} s={[0.5, 0.04, 0.12]} />
      <B m={dark} p={[-0.34, 1.12, 0.31]} s={[0.17, 0.06, 0.04]} />
      <B m={on ? glow('atmGreen', 0.3, 1.5, 0.6) : dark} p={[-0.34, 1.17, 0.335]} s={[0.12, 0.012, 0.012]} sh={false} />
      <B m={dark} p={[0.34, 1.02, 0.31]} s={[0.17, 0.035, 0.04]} />
      {/* cash shutter, tray (attached to the body) and the bills that slide out */}
      <B m={dark} p={[0, 0.7, 0.3]} s={[0.56, 0.13, 0.05]} />
      <B m={steel} p={[0, 0.58, 0.4]} s={[0.56, 0.03, 0.26]} />
      <B m={steel} p={[-0.27, 0.62, 0.4]} s={[0.02, 0.07, 0.26]} /><B m={steel} p={[0.27, 0.62, 0.4]} s={[0.02, 0.07, 0.26]} />
      <B m={steel} p={[0, 0.61, 0.525]} s={[0.56, 0.06, 0.02]} />
      {Array.from({length: nBills}, (_, i) => <B key={i} m={bill} p={[(i % 2 ? 0.012 : -0.012), 0.6 + i * 0.0052, 0.3 + reach / 2 + 0.07]} s={[0.4, 0.005, reach]} r={[0, (i - 3.5) * 0.012, 0]} sh={false} />)}
      {nBills > 0 && <B m={band} p={[0, 0.6 + 0.0052 * 8 + 0.004, 0.3 + reach * 0.5 + 0.07]} s={[0.05, 0.004, reach * 0.9]} sh={false} />}
      {/* printed receipt: hangs from the slot, tilted a touch away from the machine, text upright */}
      {receipt > 0.02 && <group position={[0.34, 1.0, 0.335]} rotation={[0.1, 0, 0]}>
        <B m={textured('receiptPaper', receiptArt)} g={plane} p={[0, -0.14 * receipt, 0.002]} s={[0.15, 0.28 * receipt, 1]} sh={false} />
      </group>}
    </group>
  );
};

// ====================================================================================================================
// 2. cash: banded stacks that grow with `count`, and a loose fan of bills (both lie on a surface at p)
// ====================================================================================================================
export const CashStack: React.FC<Place & {n?: number; count?: number; cols?: number}> = ({p, ry = 0, s = 1, n = 12, count, cols = 3}) => {
  const green = flat('cashGreen', '#5da872'), band = flat('cashBand', '#efe2bb'), shown = count === undefined ? n : Math.max(0, Math.min(n, Math.round(count)));
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      {Array.from({length: shown}, (_, i) => { const layer = Math.floor(i / cols), c = i % cols;
        return <group key={i} position={[(c - (cols - 1) / 2) * 0.178, 0.0225 + layer * 0.047, (layer % 2 ? 0.01 : -0.01)]} rotation={[0, (layer % 2 ? 0.05 : -0.04), 0]}>
          <B m={green} s={[0.16, 0.045, 0.07]} /><B m={band} p={[0, 0, 0]} s={[0.04, 0.047, 0.072]} sh={false} /></group>; })}
    </group>
  );
};
export const BillFan: React.FC<Place & {n?: number}> = ({p, ry = 0, s = 1, n = 6}) => {
  const bill = flat('cashGreen', '#5da872');
  return <group position={p} rotation={[0, ry, 0]} scale={s}>{Array.from({length: n}, (_, i) => <B key={i} m={bill} p={[0, 0.003 + i * 0.0045, 0]} r={[0, (i - (n - 1) / 2) * 0.22, 0]} s={[0.155, 0.004, 0.066]} sh={false} />)}</group>;
};

// ====================================================================================================================
// 3. readable wall plaques / wall clock (flush on a wall, text upright, face +z) and a floor-standing signpost
// ====================================================================================================================
/** plaque screwed flat to a wall facing +z: `lines` [text, size, colour]; lit = unlit (glows) */
export const Plaque: React.FC<Place & {id: string; lines: [string, number, string][]; w: number; h: number; bg: string; edge?: string; lit?: boolean}> = ({p, id, lines, w, h, bg, edge = '#222a33', lit: isLit = false, s = 1}) => {
  const tex = () => paint(512, Math.round(512 * h / w), (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 512); const H = Math.round(512 * h / w);
    g.fillStyle = bg; g.fillRect(0, 0, 512, H); g.strokeStyle = edge; g.lineWidth = 10; g.strokeRect(6, 6, 500, H - 12);
    const tot = lines.length; lines.forEach(([t, sz, c], i) => label(g, t, 256, H * (i + 0.5) / tot, sz, c, 470)); });
  const m = isLit ? lit('pl' + id, tex) : textured('pl' + id, tex);
  return <group position={p} scale={s}><B m={flat('plBack', '#20262e')} p={[0, 0, 0.012]} s={[w + 0.04, h + 0.04, 0.024]} /><B m={m} g={plane} p={[0, 0, 0.0262]} s={[w, h, 1]} sh={false} /></group>;
};
const clockArt = (h: number, m: number) => paint(512, 512, (g) => {
  g.fillStyle = '#f6f1e3'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.strokeStyle = '#1b1b1b'; g.lineWidth = 6; for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, r0 = i % 5 ? 232 : 214; g.lineWidth = i % 5 ? 3 : 7; g.beginPath(); g.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); g.lineTo(256 + Math.sin(a) * 242, 256 - Math.cos(a) * 242); g.stroke(); }
  for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; label(g, String(i), 256 + Math.sin(a) * 176, 256 - Math.cos(a) * 176 + 3, 52, '#1b1b1b', 70); }   // numerals drawn upright
  const hand = (ang: number, len: number, wid: number, col: string) => { g.strokeStyle = col; g.lineWidth = wid; g.lineCap = 'round'; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.sin(ang) * len, 256 - Math.cos(ang) * len); g.stroke(); };
  hand(((h % 12) + m / 60) * Math.PI / 6, 112, 16, '#1b1b1b'); hand(m * Math.PI / 30, 168, 10, '#1b1b1b');
  g.fillStyle = '#b3262e'; g.beginPath(); g.arc(256, 256, 14, 0, 7); g.fill();
});
/** round wall clock (face painted with upright numerals) showing h:m, mounted on a wall facing +z */
export const WallClock: React.FC<Place & {h: number; m: number}> = ({p, s = 1, h, m}) => (
  <group position={p} scale={s}>
    <B m={flat('clockRim', '#2a2420')} g={cyl} r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.03]} s={[0.31, 0.06, 0.31]} />
    <B m={textured('clock' + h + ':' + m, () => clockArt(h, m))} g={circ} p={[0, 0, 0.0615]} s={[0.28, 0.28, 1]} sh={false} />
  </group>
);

// ====================================================================================================================
// 4. luxury props: gold watch (on a velvet cushion), champagne in a bucket, flute, toy private jet on a plinth
// ====================================================================================================================
const dialArt = () => paint(256, 256, (g) => { g.fillStyle = '#1b2a48'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#f5d98a'; g.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); g.lineTo(128 + Math.sin(a) * 116, 128 - Math.cos(a) * 116); g.stroke(); }
  g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 40, 128 - 28); g.stroke(); g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 6, 128 - 84); g.stroke(); });
/** gold watch lying face-up on a velvet cushion (base on the surface at p); glint 0..1 flashes a star on the case */
export const LuxWatch: React.FC<Place & {glint?: number}> = ({p, ry = 0, s = 1, glint = 0}) => {
  const gold = lazy('goldWatch', () => new THREE.MeshMatcapMaterial({matcap: drawMatcap('brass')})), velvet = flat('velvet', '#6e1626');
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={velvet} p={[0, 0.02, 0]} s={[0.2, 0.04, 0.14]} />
      <B m={gold} g={geo('torusW', () => new THREE.TorusGeometry(1, 0.17, 10, 28))} r={[Math.PI / 2, 0, 0]} p={[0, 0.062, 0]} s={[0.075, 0.075, 0.1]} />
      <B m={gold} g={cyl} p={[0, 0.056, 0]} s={[0.044, 0.018, 0.044]} />
      <B m={textured('dial', dialArt)} g={circ} r={[-Math.PI / 2, 0, 0]} p={[0, 0.0662, 0]} s={[0.037, 0.037, 1]} sh={false} />
      {glint > 0.02 && <B m={glow('wGlint', 2.0, 1.8, 1.2)} g={circ} r={[-Math.PI / 2, 0, 0]} p={[0.02, 0.075, -0.015]} s={[0.026 * glint, 0.026 * glint, 1]} sh={false} />}
    </group>
  );
};
/** ice bucket with a champagne bottle in it, standing on a surface at p */
export const ChampBucket: React.FC<Place> = ({p, ry = 0, s = 1}) => {
  const steel = chromeM(), green = flat('bottleG', '#16452c'), foil = flat('foil', '#e0b536'), ice = flat('ice', '#dff1fb'), lab = flat('bottleLab', '#f3ead0');
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={steel} g={cyl} p={[0, 0.11, 0]} s={[0.11, 0.22, 0.11]} />
      <B m={ice} g={cyl} p={[0, 0.215, 0]} s={[0.1, 0.03, 0.1]} sh={false} />
      {[[0.05, 0.03], [-0.04, 0.05], [0.0, -0.06], [-0.06, -0.02]].map(([x, z], i) => <B key={i} m={ice} p={[x, 0.245, z]} s={[0.04, 0.04, 0.04]} r={[0.4 * i, 0.5 * i, 0.3]} sh={false} />)}
      <B m={green} g={cyl} p={[0, 0.2, 0]} s={[0.04, 0.36, 0.04]} />
      <B m={green} g={cyl} p={[0, 0.44, 0]} s={[0.018, 0.12, 0.018]} />
      <B m={foil} g={cyl} p={[0, 0.5, 0]} s={[0.021, 0.07, 0.021]} />
      <B m={lab} g={plane} p={[0, 0.27, 0.0405]} s={[0.05, 0.07, 1]} sh={false} />
    </group>
  );
};
/** champagne flute standing on a surface at p (fill 0..1 = how full) */
export const Flute: React.FC<Place & {fill?: number}> = ({p, s = 1, fill = 0.7}) => (
  <group position={p} scale={s}>
    <B m={glass('flute', '#e8f2ff', 0.35)} g={cyl} p={[0, 0.005, 0]} s={[0.034, 0.01, 0.034]} />
    <B m={glass('flute', '#e8f2ff', 0.35)} g={cyl} p={[0, 0.07, 0]} s={[0.004, 0.12, 0.004]} />
    <B m={glass('flute', '#e8f2ff', 0.35)} g={geo('fluteGlass', () => new THREE.CylinderGeometry(1, 0.35, 1, 18, 1, true))} p={[0, 0.2, 0]} s={[0.026, 0.14, 0.026]} sh={false} />
    <B m={flat('champ', '#f0c85a')} g={geo('fluteFill', () => new THREE.CylinderGeometry(1, 0.35, 1, 18))} p={[0, 0.13 + 0.07 * fill, 0]} s={[0.0255 * (0.55 + 0.45 * fill), 0.14 * fill, 0.0255 * (0.55 + 0.45 * fill)]} sh={false} />
  </group>
);
/** toy private jet resting on a small plinth (base on the surface at p, nose toward +x) */
export const JetModel: React.FC<Place> = ({p, ry = 0, s = 1}) => {
  const white = flat('jetW', '#f4f4f0'), navy = flat('jetN', '#1f3a66'), gold = brassM(), plin = flat('jetPlinth', '#2a2f38');
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={plin} p={[0, 0.02, 0]} s={[0.56, 0.04, 0.24]} />
      <B m={gold} p={[0, 0.045, 0]} s={[0.52, 0.01, 0.2]} />
      <B m={plin} p={[-0.05, 0.1, 0]} s={[0.03, 0.12, 0.03]} /><B m={plin} p={[0.12, 0.1, 0]} s={[0.03, 0.12, 0.03]} />
      <group position={[0, 0.2, 0]}>
        <B m={white} g={sph} s={[0.27, 0.042, 0.042]} />
        <B m={navy} p={[0.24, 0.004, 0]} g={sph} s={[0.04, 0.03, 0.03]} />
        <B m={white} p={[0.02, -0.005, 0]} s={[0.12, 0.008, 0.46]} r={[0, 0.0, 0]} />
        <B m={white} p={[-0.2, 0.05, 0]} s={[0.07, 0.1, 0.008]} />
        <B m={white} p={[-0.2, 0.01, 0]} s={[0.07, 0.008, 0.2]} />
        <B m={navy} g={cyl} r={[0, 0, Math.PI / 2]} p={[-0.17, 0.02, 0.05]} s={[0.022, 0.07, 0.022]} /><B m={navy} g={cyl} r={[0, 0, Math.PI / 2]} p={[-0.17, 0.02, -0.05]} s={[0.022, 0.07, 0.022]} />
        {[0.12, 0.06, 0, -0.06, -0.12].map((x, i) => <B key={i} m={navy} p={[x, 0.014, 0.0408]} s={[0.022, 0.014, 0.004]} sh={false} />)}
      </group>
    </group>
  );
};

// ====================================================================================================================
// 5. interview-room props lying on the table: handcuffs, case file, bank statement
// ====================================================================================================================
/** handcuffs flat on a surface at p; open 0..1 opens the right cuff */
export const Handcuffs: React.FC<Place & {open?: number}> = ({p, ry = 0, s = 1, open = 0}) => {
  const steel = chromeM();
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={steel} g={geo('torusC', () => new THREE.TorusGeometry(1, 0.2, 8, 24))} r={[Math.PI / 2, 0, 0]} p={[-0.075, 0.009, 0]} s={[0.045, 0.045, 0.045]} />
      {[0, 1, 2, 3].map((i) => <B key={i} m={steel} p={[-0.03 + i * 0.016, 0.005, 0]} s={[0.014, 0.008, 0.009]} />)}
      <B m={steel} g={geo('torusO' + Math.round(open * 10), () => new THREE.TorusGeometry(1, 0.2, 8, 24, Math.PI * 2 * (1 - 0.2 * Math.round(open * 10) / 10)))} r={[Math.PI / 2, 0, open * 0.6]} p={[0.075, 0.009, 0]} s={[0.045, 0.045, 0.045]} />
      <B m={steel} p={[-0.075, 0.009, 0.05]} s={[0.03, 0.016, 0.02]} />
    </group>
  );
};
const fileArt = () => paint(512, 384, (g) => {
  g.fillStyle = '#d8b878'; g.fillRect(0, 0, 512, 384); g.strokeStyle = 'rgba(120,80,30,.35)'; g.lineWidth = 3; g.strokeRect(10, 10, 492, 364);
  g.fillStyle = '#fbf6e6'; g.fillRect(96, 110, 320, 130); g.strokeStyle = '#7a5a2a'; g.lineWidth = 4; g.strokeRect(96, 110, 320, 130);
  label(g, 'SAUNDERS', 256, 160, 56, '#1a1a1a', 290); label(g, 'CASE 11-0402', 256, 212, 28, '#7a1a1a', 290);
  label(g, 'CONFIDENTIAL', 256, 300, 34, '#a32a2a', 400);
});
/** manila case file lying closed on a surface at p, label upright toward the camera (+z) */
export const CaseFile: React.FC<Place> = ({p, ry = 0, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={flat('fileSide', '#caa868')} p={[0, 0.008, 0]} s={[0.32, 0.016, 0.24]} />
    <B m={flat('fileSide', '#caa868')} p={[-0.07, 0.008, -0.126]} s={[0.1, 0.014, 0.012]} />
    <B m={textured('caseFile', fileArt)} g={plane} r={[-Math.PI / 2, 0, 0]} p={[0, 0.0166, 0]} s={[0.31, 0.23, 1]} sh={false} />
  </group>
);
const stmtArt = () => paint(384, 512, (g) => {
  g.fillStyle = '#fbfaf2'; g.fillRect(0, 0, 384, 512); g.fillStyle = '#1f3a66'; g.fillRect(0, 0, 384, 78); label(g, 'BANK STATEMENT', 192, 40, 34, '#f6e7b4', 350);
  for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(30, 118 + i * 30, 324, 5); }
  label(g, 'BALANCE', 192, 300, 34, '#1a1a1a', 330); label(g, '$1.6M', 192, 372, 84, '#0c5a36', 340);
  label(g, 'ALERTS: 0', 192, 450, 34, '#b3262e', 330);
});
/** bank statement lying flat on a surface at p (text upright toward +z) */
export const Statement: React.FC<Place> = ({p, ry = 0, s = 1}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={flat('paperW', '#fbfaf2')} p={[0, 0.0035, 0]} s={[0.21, 0.007, 0.28]} />
    <B m={textured('stmt', stmtArt)} g={plane} r={[-Math.PI / 2, 0, 0]} p={[0, 0.0076, 0]} s={[0.2, 0.27, 1]} sh={false} />
  </group>
);
/** pint glass with beer and foam head standing on a surface at p */
export const Pint: React.FC<Place & {fill?: number}> = ({p, s = 1, fill = 0.85}) => (
  <group position={p} scale={s}>
    <B m={glass('pint', '#f4f8ff', 0.28)} g={geo('pintGlass', () => new THREE.CylinderGeometry(0.04, 0.03, 0.15, 16, 1, true))} p={[0, 0.075, 0]} s={[1, 1, 1]} sh={false} />
    <B m={flat('beer', '#d89a1c')} g={geo('pintBeer', () => new THREE.CylinderGeometry(0.038, 0.03, 1, 16))} p={[0, 0.005 + 0.06 * fill, 0]} s={[1, 0.12 * fill, 1]} sh={false} />
    <B m={flat('foam', '#fbf6e4')} g={cyl} p={[0, 0.005 + 0.12 * fill + 0.007, 0]} s={[0.038, 0.016, 0.038]} sh={false} />
    <B m={glass('pint', '#f4f8ff', 0.28)} g={cyl} p={[0, 0.003, 0]} s={[0.031, 0.006, 0.031]} sh={false} />
  </group>
);

// ====================================================================================================================
// 6. furniture (every piece stands on the floor): stools, pub table, steel table, chairs, sofa, glass table, sideboard
// ====================================================================================================================
export const Barstool: React.FC<Place> = ({p, s = 1}) => {
  const wood = flat('stoolW', '#6e3b22'), steel = chromeM(), seat = flat('stoolSeat', '#7a1f1f');
  return (
    <group position={p} scale={s}>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <B key={i} m={wood} g={cyl} p={[a * 0.14, 0.35, b * 0.14]} s={[0.018, 0.7, 0.018]} r={[b * 0.06, 0, -a * 0.06]} />)}
      <B m={steel} g={geo('torusS', () => new THREE.TorusGeometry(1, 0.06, 6, 20))} r={[Math.PI / 2, 0, 0]} p={[0, 0.25, 0]} s={[0.16, 0.16, 0.16]} />
      <B m={wood} g={cyl} p={[0, 0.7, 0]} s={[0.2, 0.03, 0.2]} /><B m={seat} g={cyl} p={[0, 0.735, 0]} s={[0.19, 0.04, 0.19]} />
    </group>
  );
};
export const RoundTable: React.FC<Place & {h?: number; r?: number; top?: THREE.Material}> = ({p, s = 1, h = 0.74, r = 0.42, top}) => {
  const wood = top ?? flat('rtTop', '#5a301c'), metal = flat('rtMetal', '#2a2f38');
  return (
    <group position={p} scale={s}>
      <B m={metal} g={cyl} p={[0, 0.02, 0]} s={[r * 0.55, 0.04, r * 0.55]} /><B m={metal} g={cyl} p={[0, h / 2, 0]} s={[0.035, h, 0.035]} />
      <B m={wood} g={cyl} p={[0, h - 0.02, 0]} s={[r, 0.04, r]} />
    </group>
  );
};
/** table with four legs reaching the floor; top surface at y = h */
export const LegTable: React.FC<Place & {w: number; d: number; h: number; top: THREE.Material; leg: THREE.Material}> = ({p, ry = 0, s = 1, w, d, h, top, leg}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={top} p={[0, h - 0.025, 0]} s={[w, 0.05, d]} />
    {[-1, 1].map((a) => [-1, 1].map((b) => <B key={a + ':' + b} m={leg} p={[a * (w / 2 - 0.05), (h - 0.05) / 2, b * (d / 2 - 0.05)]} s={[0.05, h - 0.05, 0.05]} />))}
    <B m={leg} p={[0, h - 0.09, 0]} s={[w - 0.1, 0.06, d - 0.1]} sh={false} />
  </group>
);
export const Chair: React.FC<Place & {col?: string}> = ({p, ry = 0, s = 1, col = '#4a5360'}) => {
  const m = flat('chair' + col, col), leg = flat('chairLeg', '#1f242b');
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      {[-1, 1].map((a) => [-1, 1].map((b) => <B key={a + ':' + b} m={leg} p={[a * 0.19, 0.22, b * 0.19]} s={[0.03, 0.44, 0.03]} />))}
      <B m={m} p={[0, 0.46, 0]} s={[0.46, 0.05, 0.46]} />
      <B m={m} p={[0, 0.76, -0.215]} s={[0.46, 0.5, 0.04]} />
    </group>
  );
};
/** low sofa on a plinth (floor-standing), front toward +z */
export const Sofa: React.FC<Place & {w?: number}> = ({p, ry = 0, s = 1, w = 2.6}) => {
  const fab = flat('sofaFab', '#c7bba4'), cush = flat('sofaCush', '#e6dcc4'), leg = brassM();
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      {[-1, 1].map((a) => <B key={a} m={leg} p={[a * (w / 2 - 0.1), 0.05, 0]} s={[0.05, 0.1, 0.78]} />)}
      <B m={fab} p={[0, 0.2, 0]} s={[w, 0.22, 0.86]} />
      <B m={fab} p={[0, 0.58, -0.36]} s={[w, 0.54, 0.16]} />
      {[-1, 1].map((a) => <B key={a} m={fab} p={[a * (w / 2 - 0.1), 0.42, 0]} s={[0.2, 0.34, 0.86]} />)}
      {[-1, 0, 1].map((i) => <B key={i} m={cush} p={[i * ((w - 0.4) / 3), 0.4, 0.04]} s={[(w - 0.4) / 3 - 0.02, 0.14, 0.7]} />)}
      {[-1, 0, 1].map((i) => <B key={'b' + i} m={cush} p={[i * ((w - 0.4) / 3), 0.64, -0.24]} s={[(w - 0.4) / 3 - 0.02, 0.4, 0.14]} r={[-0.12, 0, 0]} />)}
    </group>
  );
};
/** cocktail table: solid drum base standing on the floor, glass top resting on it; top surface at y = TOP */
export const GlassTable: React.FC<Place & {h?: number; r?: number}> = ({p, s = 1, h = 0.46, r = 0.62}) => (
  <group position={p} scale={s}>
    <B m={flat('gtBase', '#2a2f38')} g={cyl} p={[0, (h - 0.02) / 2, 0]} s={[0.22, h - 0.02, 0.22]} />
    <B m={brassM()} g={cyl} p={[0, 0.02, 0]} s={[0.3, 0.04, 0.3]} />
    <B m={glass('gtTop', '#cfe8f2', 0.42)} g={cyl} p={[0, h - 0.01, 0]} s={[r, 0.02, r]} sh={false} />
    <B m={brassM()} g={cyl} p={[0, h - 0.025, 0]} s={[r + 0.012, 0.012, r + 0.012]} sh={false} />
  </group>
);
/** low sideboard standing on the floor, top surface at y = h */
export const Sideboard: React.FC<Place & {w?: number; d?: number; h?: number}> = ({p, ry = 0, s = 1, w = 1.6, d = 0.5, h = 0.85}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B m={flat('sbBody', '#2c2420')} p={[0, (h - 0.04) / 2 + 0.06, 0]} s={[w, h - 0.1, d]} />
    <B m={flat('sbTop', '#d9d2c4')} p={[0, h - 0.02, 0]} s={[w + 0.04, 0.04, d + 0.04]} />
    <B m={brassM()} p={[0, 0.03, 0]} s={[w - 0.1, 0.06, d - 0.1]} />
    {[-1, 0, 1].map((i) => <B key={i} m={brassM()} p={[i * w / 3, h * 0.52, d / 2 + 0.008]} s={[0.04, 0.16, 0.012]} sh={false} />)}
  </group>
);
/** square pendant lamp: cord from the ceiling at y = top, shade and glowing bulb underneath (a real light is added by the set) */
export const Pendant: React.FC<{p: V3; drop: number; shade?: string; r?: number}> = ({p, drop, shade = '#1f4a37', r = 0.2}) => (
  <group position={p}>
    <B m={flat('cord', '#15181c')} p={[0, -drop / 2, 0]} s={[0.012, drop, 0.012]} sh={false} />
    <B m={flat('shade' + shade, shade)} g={geo('pendShade', () => new THREE.CylinderGeometry(0.35, 1, 0.55, 20, 1, true))} p={[0, -drop - 0.12, 0]} s={[r, 0.34, r]} sh={false} />
    <B m={glow('bulb', 2.4, 1.9, 1.1)} g={sph} p={[0, -drop - 0.17, 0]} s={[0.05, 0.05, 0.05]} sh={false} />
  </group>
);

// ====================================================================================================================
// 7. street props: patrol car, streetlamp
// ====================================================================================================================
const policeSide = () => paint(1024, 256, (g) => {
  g.fillStyle = '#f2f4f8'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#1f3a8a'; g.fillRect(0, 128, 1024, 56);
  label(g, 'POLICE', 512, 78, 92, '#1f3a8a', 520); g.fillStyle = '#2a3140'; g.fillRect(300, 14, 4, 230); g.fillRect(704, 14, 4, 230);
});
/** patrol car on the road (wheels on the ground at p), nose toward +x so the painted text reads correctly from +z; flash 0..1 swaps red/blue */
export const PatrolCar: React.FC<Place & {flash?: number}> = ({p, s = 1, flash = 0}) => {
  const body = flat('pcBody', '#f2f4f8'), tyre = flat('pcTyre', '#15171c'), glassM = flat('pcGlass', '#26364a'), side = textured('pcSide', policeSide);
  const red = flash < 0.5 ? glow('pcR1', 3.0, 0.2, 0.2) : flat('pcR0', '#5a1010'), blue = flash >= 0.5 ? glow('pcB1', 0.3, 0.6, 3.0) : flat('pcB0', '#10224a');
  return (
    <group position={p} scale={s}>
      {[[-1.35, 0.78], [-1.35, -0.78], [1.4, 0.78], [1.4, -0.78]].map(([x, z], i) => <B key={i} m={tyre} g={cyl} r={[Math.PI / 2, 0, 0]} p={[x, 0.34, z]} s={[0.34, 0.24, 0.34]} />)}
      <B m={[body, body, body, body, side, side]} p={[0, 0.66, 0]} s={[4.5, 0.62, 1.74]} />
      <B m={body} p={[-0.25, 1.18, 0]} s={[2.3, 0.5, 1.58]} />
      <B m={glassM} p={[-0.25, 1.19, 0]} s={[2.34, 0.34, 1.6]} sh={false} />
      <B m={body} p={[-0.25, 1.46, 0]} s={[2.15, 0.06, 1.5]} />
      <B m={red} p={[-0.25, 1.53, 0.4]} s={[0.4, 0.09, 0.32]} sh={false} /><B m={blue} p={[-0.25, 1.53, -0.4]} s={[0.4, 0.09, 0.32]} sh={false} />
      <B m={glow('pcHead', 2.6, 2.4, 1.6)} p={[2.26, 0.7, 0.55]} s={[0.04, 0.12, 0.3]} sh={false} /><B m={glow('pcHead', 2.6, 2.4, 1.6)} p={[2.26, 0.7, -0.55]} s={[0.04, 0.12, 0.3]} sh={false} />
      <B m={glow('pcTail', 2.2, 0.15, 0.15)} p={[-2.26, 0.74, 0.6]} s={[0.04, 0.1, 0.34]} sh={false} /><B m={glow('pcTail', 2.2, 0.15, 0.15)} p={[-2.26, 0.74, -0.6]} s={[0.04, 0.1, 0.34]} sh={false} />
      {flash > 0.02 && <pointLight position={[-0.25, 2.0, 0]} intensity={flash < 0.5 ? 6 : 6} distance={9} decay={1.6} color={flash < 0.5 ? '#ff3030' : '#3a6bff'} />}
    </group>
  );
};
/** sodium streetlamp: pole on the pavement, arm toward +x, lamp head at y 5.2 */
export const Streetlamp: React.FC<Place> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <B m={flat('slPole', '#2b3038')} g={cyl} p={[0, 2.6, 0]} s={[0.07, 5.2, 0.07]} /><B m={flat('slPole', '#2b3038')} g={cyl} p={[0, 0.12, 0]} s={[0.14, 0.24, 0.14]} />
    <B m={flat('slPole', '#2b3038')} p={[-0.45, 5.18, 0]} s={[1.0, 0.06, 0.06]} />
    <B m={flat('slHead', '#3a4048')} p={[-1.0, 5.18, 0]} s={[0.5, 0.1, 0.22]} />
    <B m={glow('slLamp', 3.0, 1.9, 0.6)} p={[-1.0, 5.1, 0]} s={[0.42, 0.04, 0.17]} sh={false} />
  </group>
);

export const wallPaint = (k: string, base: string, f: (g: CanvasRenderingContext2D, w: number, h: number) => void, rx = 1, ry = 1) =>
  lazy('wp' + k, () => { const t = paint(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); f(g, 256, 256); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return lookToon({map: t}); });
