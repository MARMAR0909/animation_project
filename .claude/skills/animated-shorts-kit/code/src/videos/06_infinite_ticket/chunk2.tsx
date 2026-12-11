// STORY props for Short #5, s04-s06: the 1987 ticket-counter kit, the cabin window bay (Paris / Ontario view, sill ledge,
// clear glass), the hidden blue cat, and the luxury tray (champagne + club sandwiches). Every pose is a function of the frame.
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {drawPlaque, INK} from '../../engine/look/draw';
import {lazy, paint, label, flat, textured, B, brassM, chromeM, seeded} from '../03_dollar_coin/props';
import type {V3} from '../../engine/core/clock';
import {GoldPass, Glow, Crt, Phone, BoardingPass} from './props';
import {CTR, CTR_W, CTR_D, CTR_TOP, PASS1_P, PASS2_P, HQ, CTR_DX, WIN_P, LEDGE_TOP, CAT_P, TRAY_P, TRAY_TOP, AZ, byS} from './layout';
import {CUES} from './timeline';

const cyl = new THREE.CylinderGeometry(1, 1, 1, 28), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(1, 20, 14);
const dome = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cone = new THREE.ConeGeometry(1, 1, 10), wedge = new THREE.CylinderGeometry(1, 1, 1, 3);
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
const back = (x: number) => { x = cl(x); return 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2); };

// ====================================================================================================================
// 1987 TICKET COUNTER
// ====================================================================================================================
/** frame the main pass lands on its stand ("bought", 14.58 s) */
export const BOUGHT = 437;
const flapArt = () => paint(1024, 330, (g) => {
  g.fillStyle = '#15161c'; g.fillRect(0, 0, 1024, 330); g.fillStyle = '#e9b64a'; g.fillRect(0, 0, 1024, 70);
  label(g, 'DEPARTURES  ·  1987', 512, 38, 46, '#14284a', 960);
  [['NEW YORK', '08:15', '4'], ['CHICAGO', '09:40', '7'], ['LOS ANGELES', '11:05', '2'], ['DALLAS', '12:30', '9']].forEach((row, i) => {
    const y = 106 + i * 60;
    g.fillStyle = '#23252f'; g.fillRect(24, y - 25, 976, 50); g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(24, y - 1, 976, 3);
    label(g, row[0], 240, y, 36, '#f4f0dc', 400); label(g, row[1], 640, y, 36, '#ffd24a', 160); label(g, 'GATE ' + row[2], 876, y, 32, '#f4f0dc', 200);
  });
});
const calArt = () => paint(256, 300, (g) => {
  g.fillStyle = '#f6efdc'; g.fillRect(0, 0, 256, 300); g.fillStyle = '#b2231c'; g.fillRect(0, 0, 256, 84); label(g, '1987', 128, 45, 58, '#fff4e0', 230);
  g.fillStyle = '#3a3048'; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) g.fillRect(20 + c * 32, 110 + r * 36, 20, 16);
});
const tagArt = (price: string, sub: string, bg: string) => () => paint(512, 256, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 512, 256); g.strokeStyle = INK; g.lineWidth = 14; g.strokeRect(10, 10, 492, 236);
  label(g, price, 256, 108, 108, '#14284a', 460); label(g, sub, 256, 200, 42, '#7a2a10', 440);
});
const companionArt = () => paint(1024, 646, (g) => {
  const gr = g.createLinearGradient(0, 0, 1024, 646); gr.addColorStop(0, '#eef3fb'); gr.addColorStop(0.4, '#b9c8de'); gr.addColorStop(0.6, '#f6f9ff'); gr.addColorStop(1, '#a9bbd6');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 646); g.strokeStyle = '#1f3a66'; g.lineWidth = 18; g.strokeRect(22, 22, 980, 602);
  label(g, 'COMPANION', 512, 188, 150, '#14284a', 900); label(g, 'PASS', 512, 362, 150, '#14284a', 640);
  g.fillStyle = '#14284a'; g.fillRect(92, 458, 840, 10); label(g, '★  FIRST CLASS  ★', 512, 540, 72, '#8a2a10', 820);
});
const CompanionCard: React.FC<{w: number}> = ({w}) => {
  const h = w * 0.63, edge = flat('cp_edge', '#5a729c'), face = textured('cp_face', companionArt, {emissive: '#141a28'});
  return (<group><B m={edge} s={[w, h, 0.016]} /><mesh geometry={plane} material={face} position={[0, 0, 0.0115]} scale={[w * 0.975, h * 0.96, 1]} /></group>);
};
/** brass display stand: foot on the counter, stem, lip the card sits on */
const Stand: React.FC<{p: V3}> = ({p}) => {
  const brass = brassM();
  return (<group position={p}>
    <B m={brass} g={cyl} p={[0, 0.012, 0]} s={[0.085, 0.024, 0.085]} />
    <B m={brass} g={cyl} p={[0, 0.045, -0.015]} s={[0.016, 0.07, 0.016]} />
    <B m={brass} p={[0, 0.074, 0]} s={[0.2, 0.014, 0.05]} />
  </group>);
};
/** a pass dropping onto its stand at frame `at`, squashing, then resting there */
const StandPass: React.FC<{p: V3; w: number; f: number; at: number; companion?: boolean}> = ({p, w, f, at, companion}) => {
  const u = cl((f - at + 9) / 9), d = f - at;
  if (f < at - 9) return null;
  const sq = d >= 0 ? 0.2 * Math.exp(-d / 4) * Math.cos(d * 0.9) : 0, h = w * 0.63, rest = 0.081 + h / 2;
  return (<>
    <Glow k={companion ? 'cpHalo' : 'p1Halo'} p={[p[0], p[1] + rest, p[2] - 0.05]} s={w * 2.1 + (d >= 0 ? 0.4 * Math.exp(-d / 6) : 0)} a={0.2 + (d >= 0 ? 0.35 * Math.exp(-d / 7) : 0)} />
    <group position={[p[0], p[1] + rest + 0.7 * (1 - u * u) - sq * h * 0.5, p[2]]} rotation={[0, 0, (companion ? -0.5 : 0.5) * (1 - u)]} scale={[1 + sq, 1 - sq, 1]}>
      {companion ? <CompanionCard w={w} /> : <GoldPass w={w} />}
    </group>
  </>);
};
/** price plaque on the front face of the counter, stamped on at frame `at` */
const PriceTag: React.FC<{x: number; f: number; at: number; k: string; price: string; sub: string; bg: string}> = ({x, f, at, k, price, sub, bg}) => {
  if (f < at) return null;
  const face = textured('tag' + k, tagArt(price, sub, bg), {emissive: '#2a2414'}), s = 1 + 0.7 * Math.exp(-(f - at) / 2.5);
  return <mesh geometry={plane} material={face} position={[x, 0.37, CTR[2] + CTR_D / 2 + 0.034 + 0.05 * (s - 1)]} scale={[0.47 * s, 0.235 * s, 1]} />;
};
export const CounterKit: React.FC<{f: number}> = ({f}) => {
  const body = flat('ctrBody', '#1d3158'), top = flat('ctrTop', '#d9cfb4'), kick = flat('ctrKick', '#17141a'), brass = brassM(), chrome = chromeM();
  const flap = lazy('flapM', () => new THREE.MeshBasicMaterial({map: flapArt()})), cal = textured('calM', calArt, {emissive: '#2a2418'});
  const paper = flat('prPaper', '#f4efdc'), printer = flat('prBody', '#cfc3a0'), dark = flat('prDark', '#2a2630'), steel = flat('scaleSteel', '#8c94a4');
  const caseA = flat('caseA', '#8a3a22'), caseB = flat('caseB', '#2f5a6a'), rope = flat('ropeRed', '#8a1a24'), frame = flat('flapFrame', '#4a2a18');
  const cx = HQ.cx + CTR_DX;
  return (<>
    {/* counter: kick plate on the floor, navy body, brass stripes, laminate top */}
    <group position={CTR}>
      <B m={kick} p={[0, 0.035, -0.02]} s={[CTR_W - 0.04, 0.07, CTR_D - 0.06]} />
      <B m={body} p={[0, (CTR_TOP - 0.05 + 0.07) / 2, 0]} s={[CTR_W, CTR_TOP - 0.12, CTR_D]} />
      <B m={top} p={[0, CTR_TOP - 0.025, 0]} s={[CTR_W + 0.1, 0.05, CTR_D + 0.08]} />
      {[0.11, CTR_TOP - 0.085].map((y) => <B key={y} m={brass} p={[0, y, CTR_D / 2 + 0.008]} s={[CTR_W + 0.012, 0.02, 0.012]} sh={false} />)}
    </group>
    <Stand p={PASS1_P} /><Stand p={PASS2_P} />
    <StandPass p={PASS1_P} w={0.46} f={f} at={BOUGHT} />
    <StandPass p={PASS2_P} w={0.42} f={f} at={CUES.companionPass} companion />
    <PriceTag x={PASS1_P[0]} f={f} at={BOUGHT + 8} k="a" price="$250,000" sub="LIFETIME PASS" bg="#ffd957" />
    <PriceTag x={PASS2_P[0]} f={f} at={CUES.companionPrice} k="b" price="$150,000" sub="COMPANION" bg="#e6eefc" />
    {/* terminal, push-button phone, dot-matrix ticket printer */}
    <Crt p={[CTR[0] + 0.86, CTR_TOP, CTR[2] - 0.08]} ry={-0.45} />
    <Phone p={[CTR[0] - 0.9, CTR_TOP, CTR[2] - 0.07]} ry={0.4} />
    <group position={[CTR[0] - 0.12, CTR_TOP, CTR[2] - 0.17]}>
      <B m={printer} p={[0, 0.035, 0]} s={[0.22, 0.07, 0.14]} /><B m={dark} p={[0, 0.073, -0.01]} s={[0.18, 0.008, 0.02]} sh={false} />
      <B m={paper} p={[0, 0.115, -0.025]} r={[-0.25, 0, 0]} s={[0.15, 0.09, 0.004]} sh={false} />
    </group>
    {/* split-flap departures board and the 1987 wall calendar on the back wall */}
    <B m={frame} p={[cx - 0.35, 1.16, HQ.back + 0.03]} s={[1.76, 0.62, 0.05]} sh={false} />
    <B m={flap} g={plane} p={[cx - 0.35, 1.16, HQ.back + 0.062]} s={[1.68, 0.54, 1]} sh={false} />
    <B m={cal} g={plane} p={[cx + 0.9, 1.18, HQ.back + 0.03]} s={[0.4, 0.47, 1]} sh={false} />
    {/* luggage scale with two hard-shell cases, beside the counter */}
    <group position={[CTR[0] + CTR_W / 2 + 0.42, 0, CTR[2] - 0.05]}>
      <B m={steel} p={[0, 0.06, 0]} s={[0.56, 0.12, 0.42]} />
      <B m={caseA} p={[0, 0.27, 0]} s={[0.46, 0.3, 0.18]} /><B m={chrome} p={[0, 0.44, 0]} s={[0.14, 0.04, 0.03]} />
      <B m={caseB} p={[0.02, 0.2, 0.17]} s={[0.3, 0.16, 0.08]} />
    </group>
    {/* queue posts with a red rope, off to the left of the buyer */}
    {[5.9, 7.1].map((z) => <group key={z} position={[CTR[0] - 2.05, 0, z]}>
      <B m={brass} g={cyl} p={[0, 0.015, 0]} s={[0.12, 0.03, 0.12]} /><B m={brass} g={cyl} p={[0, 0.34, 0]} s={[0.025, 0.66, 0.025]} /><B m={brass} g={sph} p={[0, 0.69, 0]} s={[0.045, 0.045, 0.045]} />
    </group>)}
    <B m={rope} g={cyl} p={[CTR[0] - 2.05, 0.6, 6.5]} r={[Math.PI / 2, 0, 0]} s={[0.022, 1.2, 0.022]} />
    <pointLight position={[CTR[0] + 0.1, 1.5, CTR[2] + 1.1]} color="#ffd48a" intensity={0.8} distance={3.2} decay={1.5} />
  </>);
};

// ====================================================================================================================
// CABIN WINDOW BAY: a boxed-in window standing from the floor, with a raised shade, a deep sill ledge and clear glass
// ====================================================================================================================
const parisArt = () => paint(512, 488, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 488); sky.addColorStop(0, '#0e1a4c'); sky.addColorStop(0.55, '#223f82'); sky.addColorStop(1, '#3a5ea6');
  g.fillStyle = sky; g.fillRect(0, 0, 512, 488); const rnd = seeded(61);
  g.fillStyle = '#fff6d8'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * 512, rnd() * 220, 3, 3);
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(112, 92, 34, 0, 7); g.fill();
  // Eiffel tower, lit gold
  const x = 348; g.fillStyle = '#ffc64a'; g.beginPath(); g.moveTo(x - 4, 70); g.lineTo(x + 4, 70); g.quadraticCurveTo(x + 18, 330, x + 100, 452); g.lineTo(x + 52, 452); g.quadraticCurveTo(x, 356, x - 52, 452); g.lineTo(x - 100, 452); g.quadraticCurveTo(x - 18, 330, x - 4, 70); g.closePath(); g.fill();
  g.fillRect(x - 3, 34, 6, 40); g.fillStyle = '#ffe08a'; g.fillRect(x - 30, 236, 60, 14); g.fillRect(x - 56, 344, 112, 18);
  g.strokeStyle = '#b4761c'; g.lineWidth = 4; for (let y = 120; y < 340; y += 34) { const w = 6 + (y - 70) * 0.1; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y + 30); g.moveTo(x + w, y); g.lineTo(x - w, y + 30); g.stroke(); }
  // rooftops
  g.fillStyle = '#172a5c'; for (let i = 0; i < 16; i++) { const bx = i * 34 - 8, h = 22 + rnd() * 34; g.fillRect(bx, 488 - h, 32, h); }
  g.fillStyle = '#ffd470'; for (let i = 0; i < 46; i++) g.fillRect(rnd() * 512, 456 + rnd() * 28, 6, 5);
  g.fillStyle = 'rgba(14,26,76,.82)'; g.fillRect(30, 150, 196, 66); label(g, 'PARIS', 128, 184, 52, '#ffe9a8', 180);
});
const ontarioArt = () => paint(512, 488, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, '#4a8ede'); sky.addColorStop(1, '#cfe8fb'); g.fillStyle = sky; g.fillRect(0, 0, 512, 488);
  g.fillStyle = '#fff'; for (const [cx, cy] of [[110, 90], [390, 150]]) for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(cx + k * 30 - 45, cy - (k % 2) * 14, 42, 24, 0, 0, 7); g.fill(); }
  g.fillStyle = '#6a8aa8'; g.beginPath(); g.moveTo(0, 320); g.lineTo(130, 232); g.lineTo(250, 300); g.lineTo(380, 214); g.lineTo(512, 306); g.lineTo(512, 360); g.lineTo(0, 360); g.fill();
  g.fillStyle = '#3f86c4'; g.fillRect(0, 340, 512, 148); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 9; i++) g.fillRect(40 + i * 52, 370 + (i % 3) * 30, 34, 5);
  g.fillStyle = '#22573c'; for (let i = 0; i < 13; i++) { const px = i * 42 + (i % 2) * 12, base = 356 + (i % 3) * 8; if (px > 150 && px < 350) continue; g.beginPath(); g.moveTo(px, base - 78); g.lineTo(px + 26, base); g.lineTo(px - 26, base); g.fill(); }
  g.fillStyle = 'rgba(20,40,70,.82)'; g.fillRect(150, 40, 220, 66); label(g, 'ONTARIO', 260, 74, 46, '#fff', 204);
});
const jetArt = () => paint(256, 96, (g) => {
  g.clearRect(0, 0, 256, 96); g.fillStyle = '#f4f7ff'; g.beginPath(); g.ellipse(128, 52, 104, 14, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(40, 52); g.lineTo(22, 14); g.lineTo(52, 14); g.lineTo(82, 46); g.fill(); g.beginPath(); g.moveTo(104, 56); g.lineTo(150, 56); g.lineTo(104, 92); g.lineTo(86, 92); g.fill();
  g.fillStyle = '#ffd23c'; for (let i = 0; i < 8; i++) g.fillRect(96 + i * 14, 46, 7, 7);
});
export const VIEW_W = 0.86, VIEW_H = 0.8;
export const WindowBay: React.FC<{view: 'paris' | 'ontario'; f: number; jetFrom?: number}> = ({view, f, jetFrom}) => {
  const cream = flat('wbCream', '#e6d8b4'), dado = flat('wbDado', '#8a6c44'), gold = brassM(), shade = flat('wbShade', '#c9b48a'), sill = flat('wbSill', '#6a3a1e');
  const pic = view === 'paris' ? lazy('wbParis', () => new THREE.MeshBasicMaterial({map: parisArt()})) : lazy('wbOntario', () => new THREE.MeshBasicMaterial({map: ontarioArt()}));
  const glass = lazy('wbGlass', () => new THREE.MeshBasicMaterial({color: '#bfe0ff', transparent: true, opacity: 0.1, depthWrite: false}));
  const glint = lazy('wbGlint', () => new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false}));
  const jet = lazy('wbJet', () => new THREE.MeshBasicMaterial({map: jetArt(), transparent: true, depthWrite: false}));
  const cy = LEDGE_TOP + 0.04 + VIEW_H / 2, u = jetFrom === undefined ? -1 : (f - jetFrom) / 40;
  return (<group position={WIN_P}>
    {/* boxed-in reveal: reaches back into the curved wall and down to the floor */}
    <B m={cream} p={[0, 1.55, -0.18]} s={[1.1, 1.06, 0.36]} sh={false} />
    <B m={dado} p={[0, 0.51, -0.18]} s={[1.1, 1.02, 0.36]} sh={false} />
    <mesh geometry={plane} material={pic} position={[0, cy, 0.004]} scale={[VIEW_W, VIEW_H, 1]} />
    {u > 0 && u < 1 && <mesh geometry={plane} material={jet} position={[0.3 - 0.52 * u, cy + 0.2 + 0.07 * u, 0.008]} scale={[-0.22, 0.083, 1]} />}
    {/* clear glass in a brass frame, two soft glints */}
    <mesh geometry={plane} material={glass} position={[0, cy, 0.016]} scale={[VIEW_W, VIEW_H, 1]} renderOrder={2} />
    {[[0.24, 0.016], [0.31, 0.007]].map(([x, w]) => <mesh key={x} geometry={plane} material={glint} position={[x, cy + 0.19, 0.021]} rotation={[0, 0, -0.62]} scale={[w, 0.27, 1]} renderOrder={3} />)}
    {[-1, 1].map((k) => <B key={'v' + k} m={gold} p={[k * (VIEW_W / 2 + 0.025), cy, 0.025]} s={[0.05, VIEW_H + 0.1, 0.05]} sh={false} />)}
    <B m={gold} p={[0, cy + VIEW_H / 2 + 0.025, 0.027]} s={[VIEW_W, 0.05, 0.05]} sh={false} />
    <B m={gold} p={[0, cy - VIEW_H / 2 - 0.018, 0.027]} s={[VIEW_W, 0.036, 0.05]} sh={false} />
    {/* shade rolled up: the window is open to the view */}
    <B m={shade} g={cyl} p={[0, cy + VIEW_H / 2 + 0.035, 0.075]} r={[0, 0, Math.PI / 2]} s={[0.026, VIEW_W + 0.04, 0.026]} />
    {/* sill ledge with a brass lip and two brackets into the reveal */}
    <B m={sill} p={[0, LEDGE_TOP - 0.025, 0.12]} s={[1.1, 0.05, 0.24]} />
    <B m={gold} p={[0, LEDGE_TOP - 0.025, 0.245]} s={[1.11, 0.022, 0.012]} sh={false} />
    {[-0.44, 0.44].map((x) => <B key={x} m={sill} p={[x, LEDGE_TOP - 0.1, 0.06]} s={[0.05, 0.1, 0.12]} />)}
  </group>);
};

// ---------- the hidden Noxbit cat ----------
/** dark blue (#0A1128) cat sitting on the sill: unlit body, a slightly larger back-face shell gives the rim light */
export const SillCat: React.FC<{f: number}> = ({f}) => {
  const body = lazy('catBody', () => new THREE.MeshBasicMaterial({color: '#0A1128', toneMapped: false, fog: false}));
  const rim = lazy('catRim', () => new THREE.MeshBasicMaterial({color: '#7fa8ff', side: THREE.BackSide, toneMapped: false, fog: false}));
  const eye = lazy('catEye', () => new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 1.25, 0.3)}));
  const blink = f % 62 < 3 ? 0.15 : 1, sway = Math.sin(f / 11), R = 0.009;
  const Part: React.FC<{g?: THREE.BufferGeometry; p: V3; s: V3; r?: V3}> = ({g = sph, p, s, r}) => (<>
    <mesh geometry={g} material={body} position={p} rotation={r} scale={s} />
    <mesh geometry={g} material={rim} position={p} rotation={r} scale={[s[0] + R, s[1] + (g === sph ? R : 2 * R), s[2] + R]} />
  </>);
  return (<group position={CAT_P} rotation={[0, AZ * Math.PI / 180, 0]}>
    <Part p={[0, 0.082, 0]} s={[0.07, 0.082, 0.06]} />
    <Part p={[0.012, 0.195, 0.015]} s={[0.064, 0.056, 0.05]} />
    {[-0.028, 0.052].map((x) => <Part key={x} g={cone} p={[x, 0.258, 0.015]} s={[0.022, 0.054, 0.018]} r={[0, 0, x < 0 ? 0.22 : -0.22]} />)}
    {[-0.025, 0.035].map((x) => <Part key={'paw' + x} p={[x, 0.018, 0.058]} s={[0.022, 0.018, 0.024]} />)}
    {/* tail curls along the ledge, tip flicking */}
    <Part p={[-0.092, 0.016, 0.02]} s={[0.058, 0.014, 0.016]} />
    <group position={[-0.14, 0.018, 0.02]} rotation={[0, 0, 0.55 + 0.25 * sway]}><Part p={[-0.032, 0, 0]} s={[0.042, 0.013, 0.014]} /></group>
    {[-0.012, 0.036].map((x) => <mesh key={'e' + x} geometry={sph} material={eye} position={[x, 0.202, 0.074]} scale={[0.0085, 0.0105 * blink, 0.004]} />)}
  </group>);
};

// ====================================================================================================================
// LUXURY TRAY (s05-s06): champagne in its bucket, a flute with rising bubbles, a plate of club sandwiches under a cloche
// ====================================================================================================================
const Sandwich: React.FC<{p: V3; ry: number}> = ({p, ry}) => {
  const bread = flat('swBread', '#e8b768'), crumb = flat('swCrumb', '#f8e4b4'), leaf = flat('swLeaf', '#5aa83c'), tom = flat('swTom', '#d9402c'), ham = flat('swHam', '#e8928a'), stick = flat('swStick', '#8a6a3a'), olive = flat('swOlive', '#6a8a2c');
  const layers: [THREE.Material, number, number, number][] = [[bread, 0.006, 0.012, 1], [leaf, 0.015, 0.006, 1.12], [ham, 0.022, 0.008, 1.05], [crumb, 0.031, 0.01, 1], [tom, 0.04, 0.008, 1.06], [leaf, 0.047, 0.006, 1.1], [bread, 0.056, 0.012, 1]];
  return (<group position={p} rotation={[0, ry, 0]}>
    {layers.map(([m, y, h, s], i) => <B key={i} m={m} g={wedge} p={[0, y, 0]} s={[0.047 * s, h, 0.047 * s]} />)}
    <B m={stick} g={cyl} p={[0, 0.084, 0]} s={[0.002, 0.046, 0.002]} sh={false} /><B m={olive} g={sph} p={[0, 0.11, 0]} s={[0.011, 0.011, 0.011]} sh={false} />
  </group>);
};
export const LuxuryTray: React.FC<{f: number; lift: number}> = ({f, lift}) => {
  const china = flat('lxChina', '#f8f6ee'), brass = brassM(), chrome = chromeM(), bottle = flat('lxBottle', '#1f4a2c'), foil = flat('lxFoil', '#e9b64a'), ice = flat('lxIce', '#dcefff');
  const glass = lazy('lxGlass', () => new THREE.MeshBasicMaterial({color: '#e8f6ff', transparent: true, opacity: 0.28, depthWrite: false}));
  const wine = lazy('lxWine', () => new THREE.MeshBasicMaterial({color: new THREE.Color(1.25, 0.95, 0.35)}));
  const fizz = lazy('lxFizz', () => new THREE.MeshBasicMaterial({color: new THREE.Color(1.8, 1.7, 1.2)}));
  const y = TRAY_TOP + 0.003, up = sm(lift);
  return (<group position={[TRAY_P[0], y, TRAY_P[2]]} rotation={[0, AZ * Math.PI / 180, 0]}>
    {/* sandwich plate */}
    <group position={[-0.09, 0, 0.04]}>
      <B m={brass} g={cyl} p={[0, 0.004, 0]} s={[0.126, 0.008, 0.126]} /><B m={china} g={cyl} p={[0, 0.012, 0]} s={[0.115, 0.008, 0.115]} />
      <Sandwich p={[-0.052, 0.017, 0.018]} ry={0.2} /><Sandwich p={[0.052, 0.017, 0.022]} ry={-0.5} /><Sandwich p={[0.002, 0.017, -0.05]} ry={1.2} />
      {lift < 1 && <group position={[-0.05 * up, 0.014 + 0.55 * up, -0.12 * up]} rotation={[-0.5 * up, 0, 0.5 * up]} scale={1 - 0.35 * up}>
        <B m={chrome} g={dome} p={[0, 0, 0]} s={[0.118, 0.1, 0.118]} /><B m={brass} g={sph} p={[0, 0.11, 0]} s={[0.018, 0.018, 0.018]} />
      </group>}
    </group>
    {/* champagne in a bucket */}
    <group position={[0.175, 0, -0.065]}>
      <B m={chrome} g={cyl} p={[0, 0.048, 0]} s={[0.058, 0.096, 0.058]} />
      {[[-0.028, 0.015], [0.026, 0.022], [0.006, -0.03]].map(([x, z]) => <B key={x} m={ice} p={[x, 0.102, z]} r={[0.5, x * 30, 0.4]} s={[0.024, 0.024, 0.024]} sh={false} />)}
      <group position={[0, 0.07, 0]} rotation={[0, 0, -0.2]}>
        <B m={bottle} g={cyl} p={[0, 0.065, 0]} s={[0.032, 0.13, 0.032]} /><B m={bottle} g={cone} p={[0, 0.151, 0]} s={[0.032, 0.042, 0.032]} />
        <B m={foil} g={cyl} p={[0, 0.19, 0]} s={[0.012, 0.056, 0.012]} /><B m={china} g={cyl} p={[0, 0.065, 0]} s={[0.033, 0.05, 0.033]} />
      </group>
    </group>
    {/* flute */}
    <group position={[0.14, 0, 0.09]}>
      <B m={chrome} g={cyl} p={[0, 0.004, 0]} s={[0.03, 0.008, 0.03]} /><B m={chrome} g={cyl} p={[0, 0.036, 0]} s={[0.004, 0.058, 0.004]} />
      <B m={wine} g={cyl} p={[0, 0.108, 0]} s={[0.0215, 0.08, 0.0215]} sh={false} />
      {Array.from({length: 6}, (_, i) => { const t = ((f + i * 7) % 28) / 28; return <mesh key={i} geometry={sph} material={fizz} position={[Math.sin(i * 2.4) * 0.011, 0.074 + 0.068 * t, 0.023]} scale={0.0035} />; })}
      <mesh geometry={cyl} material={glass} position={[0, 0.119, 0]} scale={[0.025, 0.108, 0.025]} renderOrder={2} />
    </group>
  </group>);
};
/** the free first-class seat: a gold boarding pass flying from Steve to the stranger, then held up there */
export const GiftPass: React.FC<{f: number; at: number}> = ({f, at}) => {
  if (f < at) return null;
  const u = sm((f - at) / 18), a = byS(-0.16, 0.74, 0.22), b = byS(-0.62, 0.8, 0.62);
  const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 0.34 * Math.sin(Math.PI * u), a[2] + (b[2] - a[2]) * u];
  return (<>
    <Glow k="gift" p={[p[0] + 0.02, p[1], p[2] - 0.03]} ry={AZ * Math.PI / 180} s={0.5} a={0.3} />
    <BoardingPass p={p} r={[0, AZ * Math.PI / 180, Math.PI * 2 * (1 - u) + 0.1 * Math.sin(f / 6) * u]} s={0.9} />
  </>);
};
export {drawPlaque, lookToon};
