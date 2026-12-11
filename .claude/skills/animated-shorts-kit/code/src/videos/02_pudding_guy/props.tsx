// STORY props for Short #1 (pudding guy): the 7 new props of the approved plan. Not staged yet.
// Same style as the kits: toon materials from the look, painted canvas textures, metres, y = 0 at the prop's base.
// Everything is posed by props only (no clocks inside), so every frame is deterministic.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {drawPlaque, drawMatcap, INK} from '../../engine/look/draw';
import type {V3} from '../../engine/core/clock';

// ---------- shared (built lazily: no canvas at import time, the checkers run in node) ----------
const CACHE: Record<string, any> = {};
const lazy = <T,>(k: string, f: () => T): T => (CACHE[k] ??= f());
const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 18), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(1, 32, 22), circ = new THREE.CircleGeometry(1, 24);
const FONT = '"Archivo Black", Impact, sans-serif';
const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const label = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col = INK, maxW?: number) => {
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y, maxW);
};
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const flat = (k: string, color: string) => lazy(k, () => lookToon({color}));
const textured = (k: string, f: () => THREE.Texture, o: THREE.MeshToonMaterialParameters = {}) => lazy(k, () => lookToon({map: f(), ...o}));
const B: React.FC<{m: THREE.Material | THREE.Material[]; p?: V3; s: V3; r?: V3; g?: THREE.BufferGeometry; sh?: boolean}> = ({m, p, s, r, g = box, sh = true}) =>
  <mesh geometry={g} material={m} position={p} scale={s} rotation={r} castShadow={sh} receiveShadow />;
type Place = {p: V3; ry?: number; s?: number};

// ====================================================================================================================
// 1. pudding cups and stacks
// ====================================================================================================================
export const CUP_H = 0.125, CUP_R = 0.062;
const cupBodyG = () => lazy('cupBody', () => new THREE.CylinderGeometry(CUP_R, CUP_R * 0.76, CUP_H, 20, 1, true).rotateY(-Math.PI / 2).translate(0, CUP_H / 2, 0));
const cupRimG = () => lazy('cupRim', () => new THREE.CylinderGeometry(CUP_R * 1.12, CUP_R * 1.12, 0.012, 20).translate(0, CUP_H + 0.004, 0));
const cupLidG = () => lazy('cupLid', () => new THREE.CylinderGeometry(CUP_R * 0.94, CUP_R * 0.94, 0.006, 20).translate(0, CUP_H + 0.013, 0));
const cupBaseG = () => lazy('cupBase', () => new THREE.CircleGeometry(CUP_R * 0.76, 20).rotateX(Math.PI / 2).translate(0, 0.001, 0));
/** wrap-around label: light art, multiplied by the flavour colour */
const cupArt = () => paint(512, 128, (g) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#fbf3e0'; g.fillRect(0, 30, 512, 68);
  g.fillStyle = INK; g.fillRect(0, 26, 512, 6); g.fillRect(0, 96, 512, 6);
  for (let i = 0; i < 2; i++) label(g, 'PUDDING', 128 + i * 256, 66, 38, INK, 170);   // one word faces +z
});
const FLAVOURS = ['#8a4a2a', '#e8a02a', '#c8432a'];   // chocolate, butterscotch, cherry
type CupIt = {p: V3; ry: number; c: string};
/** lift > 1 brightens the label colour (for stacks that sit in shade) */
const cupMeshes = (items: CupIt[], lift = 1) => {
  const mats: [THREE.BufferGeometry, THREE.Material, boolean][] = [
    [cupBodyG(), textured('cupArt', cupArt), true], [cupRimG(), flat('cupWhite', '#fbf6ea'), false],
    [cupLidG(), flat('cupFoil', '#c9d1da'), false], [cupBaseG(), flat('cupWhite', '#fbf6ea'), false],
  ];
  const o = new THREE.Object3D();
  return mats.map(([g, m, tint], j) => {
    const mesh = new THREE.InstancedMesh(g, m, Math.max(1, items.length)); mesh.count = items.length;
    items.forEach((it, i) => { o.position.set(...it.p); o.rotation.set(0, it.ry, 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (tint) mesh.setColorAt(i, new THREE.Color(it.c).multiplyScalar(lift)); });
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; mesh.castShadow = j < 2; mesh.receiveShadow = true; return mesh;
  });
};
/** one cup; flavour 0 chocolate, 1 butterscotch, 2 cherry */
export const PuddingCup: React.FC<Place & {flavour?: number; tilt?: number}> = ({p, ry = 0, s = 1, flavour = 0, tilt = 0}) => {
  const meshes = useMemo(() => cupMeshes([{p: [0, 0, 0], ry: 0, c: FLAVOURS[flavour % 3]}]), [flavour]);
  return <group position={p} rotation={[0, ry, tilt]} scale={s}>{meshes.map((m, i) => <primitive key={i} object={m} />)}</group>;
};
/**
 * a stack of nx × ny × nz cups, centred on x/z. taper = cups removed per side per layer (0 block, 0.5 pyramid).
 * count shows only the first `count` cups, bottom layer first (a stack that grows or empties).
 */
export const PuddingStack: React.FC<Place & {nx: number; ny: number; nz: number; taper?: number; count?: number; seed?: number; lift?: number}> = ({p, ry = 0, s = 1, nx, ny, nz, taper = 0, count, seed = 7, lift = 1}) => {
  const meshes = useMemo(() => {
    const rnd = seeded(seed), items: CupIt[] = [], dx = CUP_R * 2.32, dy = CUP_H + 0.019;
    for (let l = 0; l < ny; l++) {
      const w = nx - Math.floor(l * taper * 2), d = nz - Math.floor(l * taper * 2);
      if (w < 1 || d < 1) break;
      const flavour = Math.floor(rnd() * 3);
      for (let i = 0; i < w; i++) for (let k = 0; k < d; k++)
        items.push({p: [(i - (w - 1) / 2) * dx + (rnd() - 0.5) * 0.008, l * dy, (k - (d - 1) / 2) * dx + (rnd() - 0.5) * 0.008], ry: (rnd() - 0.5) * 0.7, c: FLAVOURS[rnd() < 0.82 ? flavour : Math.floor(rnd() * 3)]});
    }
    return cupMeshes(items, lift);
  }, [nx, ny, nz, taper, seed, lift]);
  const shown = count === undefined ? Infinity : Math.max(0, Math.round(count));
  meshes.forEach((m) => { m.count = Math.min(shown, m.instanceMatrix.count); });
  return <group position={p} rotation={[0, ry, 0]} scale={s}>{meshes.map((m, i) => <primitive key={i} object={m} />)}</group>;
};
/** small card for a cup or shelf, e.g. "25¢" or "≈100 MILES". Mount it off the floor (p.y >= 0.4 tested clear): on the ground the AO pass blacks it out */
export const PuddingTag: React.FC<Place & {text: string}> = ({p, ry = 0, s = 1, text}) => {
  // unlit face: a price has to stay readable even inside a stack's contact shadow
  const m = lazy('tag:' + text, () => new THREE.MeshBasicMaterial({map: drawPlaque([[text, 1, '#b2391f']], {w: 512, h: 256, bg: '#fbf3e0', border: INK}), color: '#e8e2d6'}));
  const side = flat('tagSide', '#e9d8b0');
  return <group position={p} rotation={[0, ry, 0]} scale={s}><B m={[side, side, side, side, m, side]} p={[0, 0.06, 0]} s={[0.24, 0.12, 0.012]} /></group>;
};

// ====================================================================================================================
// wall clock and deadline calendar (s13)
// ====================================================================================================================
const clockArt = () => paint(256, 256, (g) => {
  g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fillStyle = '#fbf3e0'; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; label(g, String(i), 128 + Math.sin(a) * 90, 128 - Math.cos(a) * 90, 28); }
});
/** wall clock facing +z, centred on p; hours = time on the dial */
export const WallClock: React.FC<Place & {hours: number}> = ({p, ry = 0, s = 1, hours}) => {
  const face = lazy('clockFace', () => new THREE.MeshBasicMaterial({map: clockArt(), color: '#e8e2d6'}));
  const ink = flat('clockHand', '#241726'), wood = flat('signWood', '#6e3b22');
  const Hand: React.FC<{a: number; l: number; w: number}> = ({a, l, w}) =>
    <group rotation={[0, 0, -a * Math.PI * 2]}><B m={ink} p={[0, l / 2 - 0.015, 0.032]} s={[w, l, 0.006]} sh={false} /></group>;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={wood} g={cyl} r={[Math.PI / 2, 0, 0]} s={[0.245, 0.04, 0.245]} />
      <B m={face} g={circ} p={[0, 0, 0.022]} s={[0.215, 0.215, 1]} sh={false} />
      <Hand a={hours / 12} l={0.12} w={0.022} /><Hand a={hours % 1} l={0.18} w={0.012} />
    </group>
  );
};
const calendarArt = (close: boolean) => paint(384, 448, (g) => {
  g.fillStyle = '#fbf3e0'; g.fillRect(0, 0, 384, 448); g.fillStyle = '#b2391f'; g.fillRect(0, 0, 384, 112);
  g.lineWidth = 12; g.strokeStyle = INK; g.strokeRect(6, 6, 372, 436);
  label(g, 'DEADLINE', 192, 62, 56, '#fbf3e0', 340);
  label(g, close ? '1' : '2', 192, 250, 200, INK); label(g, close ? 'DAY LEFT' : 'DAYS LEFT', 192, 388, 46, '#b2391f', 330);
  if (close) { g.lineWidth = 14; g.strokeStyle = '#c4241c'; g.beginPath(); g.ellipse(192, 244, 128, 112, -0.12, 0, Math.PI * 2); g.stroke(); }
});
/** deadline calendar facing +z, centred on p; day 0 = "2 days left", 1 = "1 day left" circled */
export const DeadlineCalendar: React.FC<Place & {day: number}> = ({p, ry = 0, s = 1, day}) => {
  const m = lazy('deadline' + day, () => new THREE.MeshBasicMaterial({map: calendarArt(day > 0), color: '#e8e2d6'}));
  const side = flat('paperSide', '#e9d8b0');
  return <group position={p} rotation={[0, ry, 0]} scale={s}><B m={[side, side, side, side, m, side]} s={[0.42, 0.49, 0.025]} /></group>;
};

// ====================================================================================================================
// 2. barcode labels
// ====================================================================================================================
const barcodeArt = () => paint(256, 160, (g) => {
  g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, 256, 160); g.lineWidth = 8; g.strokeStyle = INK; g.strokeRect(4, 4, 248, 152);
  const rnd = seeded(41); g.fillStyle = INK;
  for (let x = 24; x < 226;) { const w = 3 + Math.floor(rnd() * 3) * 3; g.fillRect(x, 22, Math.min(w, 232 - x), 92); x += w + 4 + Math.floor(rnd() * 2) * 3; }
  label(g, '0 12150 00025', 128, 137, 24);
});
const labelMat = () => textured('barcode', barcodeArt, {side: THREE.DoubleSide, emissive: '#201810'});
/** one cut-out label standing in the x/y plane, centred on p (hold it up, or tip it with rx) */
export const BarcodeLabel: React.FC<Place & {rx?: number; rz?: number}> = ({p, ry = 0, s = 1, rx = 0, rz = 0}) =>
  <group position={p} rotation={[rx, ry, rz]} scale={s}><mesh geometry={plane} material={labelMat()} scale={[0.16, 0.1, 1]} castShadow /></group>;
/** a heap of loose labels on a flat surface: n labels within radius r, up to height h in the middle */
export const BarcodePile: React.FC<Place & {n?: number; r?: number; h?: number; seed?: number}> = ({p, ry = 0, s = 1, n = 120, r = 0.5, h = 0.18, seed = 3}) => {
  const mesh = useMemo(() => {
    const rnd = seeded(seed), m = new THREE.InstancedMesh(plane, labelMat(), n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, y = 0.004 + rnd() * h * (1 - d / r);
      o.position.set(Math.cos(a) * d, y, Math.sin(a) * d); o.rotation.set(-Math.PI / 2 + (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.7, rnd() * Math.PI * 2, 'YXZ'); o.scale.set(0.16, 0.1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; return m;
  }, [n, r, h, seed]);
  return <group position={p} rotation={[0, ry, 0]} scale={s}><primitive object={mesh} /></group>;
};

// ====================================================================================================================
// 3. offer sign (flips to "EARLY = DOUBLE")
// ====================================================================================================================
/** counter-top sign on a stand. flip 0 = the offer, 1 = the double bonus (the board turns half a turn) */
export const OfferSign: React.FC<Place & {flip?: number}> = ({p, ry = 0, s = 1, flip = 0}) => {
  const front = textured('offerA', () => drawPlaque([['MAIL IN', 0.7, '#241726'], ['10 BARCODES', 1, '#b2391f'], ['GET 500', 1.25, '#241726'], ['AIRLINE MILES', 0.8, '#241726']], {w: 768, h: 576, bg: '#fbf3e0', border: '#b2391f', inner: '#241726'}));
  const back = textured('offerB', () => drawPlaque([['MAIL EARLY', 0.9, '#f6e7b4'], ['EARLY =', 1.1, '#ffffff'], ['DOUBLE', 1.7, '#ffd23a']], {w: 768, h: 576, bg: '#b2391f', border: '#f6e7b4', inner: '#ffd23a', rivets: true}), {emissive: '#2a1008'});
  const wood = flat('signWood', '#6e3b22'), brass = flat('signBrass', '#d9a84a');
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={wood} p={[0, 0.02, 0]} s={[0.34, 0.04, 0.22]} />
      <B m={brass} g={cyl} p={[0, 0.14, 0]} s={[0.016, 0.22, 0.016]} />
      <group position={[0, 0.49, 0]} rotation={[0, flip * Math.PI, 0]}>
        <B m={wood} s={[0.68, 0.52, 0.03]} />
        <B m={front} g={plane} p={[0, 0, 0.017]} s={[0.64, 0.48, 1]} sh={false} />
        <B m={back} g={plane} p={[0, 0, -0.017]} r={[0, Math.PI, 0]} s={[0.64, 0.48, 1]} sh={false} />
      </group>
      <B m={brass} g={sph} p={[0, 0.765, 0]} s={[0.025, 0.025, 0.025]} />
    </group>
  );
};

// ====================================================================================================================
// 4. volunteer sign
// ====================================================================================================================
/** free-standing banner on two posts; the board's lower edge is at 1.75 m so people can stand under it */
export const VolunteerSign: React.FC<Place> = ({p, ry = 0, s = 1}) => {
  const face = textured('volunteer', () => drawPlaque([['THE SALVATION ARMY', 1, '#f6e7b4'], ['VOLUNTEERS', 1.35, '#ffffff']], {w: 1024, h: 384, bg: '#a82a22', border: '#f6e7b4', inner: '#f6e7b4', rivets: true}), {emissive: '#2a0c08'});
  const wood = flat('signWood', '#6e3b22'), brass = flat('signBrass', '#d9a84a');
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      {[-0.78, 0.78].map((x) => <group key={x}>
        <B m={wood} p={[x, 1.2, 0]} s={[0.07, 2.4, 0.07]} /><B m={wood} p={[x, 0.025, 0]} s={[0.14, 0.05, 0.42]} /><B m={brass} g={sph} p={[x, 2.44, 0]} s={[0.055, 0.055, 0.055]} />
      </group>)}
      <B m={wood} p={[0, 2.04, 0]} s={[1.56, 0.6, 0.045]} />
      <B m={face} g={plane} p={[0, 2.04, 0.025]} s={[1.48, 0.555, 1]} sh={false} />
      <B m={face} g={plane} p={[0, 2.04, -0.025]} r={[0, Math.PI, 0]} s={[1.48, 0.555, 1]} sh={false} />
    </group>
  );
};

// ====================================================================================================================
// 5. globe and plane
// ====================================================================================================================
const globeArt = () => paint(1024, 512, (g) => {
  g.fillStyle = '#4a8fc4'; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3;
  for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(i * 85.33, 0); g.lineTo(i * 85.33, 512); g.stroke(); }
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 85.33); g.lineTo(1024, i * 85.33); g.stroke(); }
  // simplified continents (equirectangular, x = longitude, y = latitude)
  const land: [number, number][][] = [
    [[60, 90], [170, 60], [300, 80], [330, 130], [285, 175], [270, 225], [235, 235], [250, 265], [205, 235], [150, 185], [110, 140], [50, 125]],
    [[270, 265], [330, 275], [385, 315], [360, 375], [320, 430], [300, 465], [292, 390], [262, 315]],
    [[480, 175], [545, 150], [610, 170], [645, 225], [665, 235], [625, 290], [610, 350], [570, 385], [550, 310], [530, 265], [475, 245], [455, 205]],
    [[480, 145], [500, 95], [580, 65], [720, 55], [880, 75], [960, 100], [900, 150], [860, 215], [815, 260], [790, 215], [735, 265], [710, 210], [640, 200], [590, 145], [520, 155]],
    [[830, 330], [895, 305], [945, 345], [935, 395], [890, 385], [840, 390]],
    [[360, 50], [430, 40], [445, 80], [395, 115]],
  ];
  for (const poly of land) { g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = '#7aa04a'; g.fill(); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }
  g.fillStyle = '#fbf6ea'; g.fillRect(0, 478, 1024, 34);
});
const Plane: React.FC = () => {
  const body = flat('planeBody', '#f4ecd2'), trim = flat('planeTrim', '#c8432a'), glass = flat('planeGlass', '#2a3a5a');
  const fus = lazy('fuselage', () => new THREE.CapsuleGeometry(0.055, 0.24, 6, 16).rotateZ(Math.PI / 2));
  const wing = lazy('wing', () => {   // swept wing, root at the fuselage, tip toward -x; drawn in x/z
    const sh = new THREE.Shape([new THREE.Vector2(0.07, 0), new THREE.Vector2(-0.07, 0.23), new THREE.Vector2(-0.115, 0.23), new THREE.Vector2(-0.055, 0), new THREE.Vector2(-0.115, -0.23), new THREE.Vector2(-0.07, -0.23)]);
    return new THREE.ExtrudeGeometry(sh, {depth: 0.012, bevelEnabled: false}).rotateX(Math.PI / 2);
  });
  return (
    <group>{/* nose = +x, up = +y */}
      <mesh geometry={fus} material={body} castShadow />
      <mesh geometry={wing} material={trim} position={[0, 0.006, 0]} castShadow />
      <mesh geometry={wing} material={trim} position={[-0.145, 0.016, 0]} scale={[0.48, 0.8, 0.45]} castShadow />
      <B m={trim} p={[-0.15, 0.08, 0]} r={[0, 0, 0.55]} s={[0.055, 0.12, 0.012]} />
      {[-0.1, 0.1].map((z) => <B key={z} m={glass} g={cyl} p={[0.025, -0.028, z]} r={[0, 0, Math.PI / 2]} s={[0.022, 0.07, 0.022]} />)}
      {[-0.05, 0, 0.05, 0.1].map((x) => [-1, 1].map((k) => <B key={x + ':' + k} m={glass} g={sph} p={[x, 0.014, k * 0.052]} s={[0.012, 0.012, 0.006]} sh={false} />))}
      <B m={glass} g={sph} p={[0.14, 0.025, 0]} s={[0.03, 0.022, 0.038]} sh={false} />
    </group>
  );
};
/**
 * desk globe with a plane flying round it. p = base on the floor/table; globe centre is 0.62 above it (at s = 1).
 * spin = globe turn in radians, orbit = plane laps (0..1 = once round), trail = dashed flight path.
 */
export const GlobePlane: React.FC<Place & {spin?: number; orbit?: number; trail?: boolean}> = ({p, ry = 0, s = 1, spin = 0, orbit = 0, trail = true}) => {
  const globe = textured('globe', globeArt, {emissive: '#0a1420'});
  const wood = flat('signWood', '#6e3b22'), brass = flat('signBrass', '#d9a84a'), dash = flat('dash', '#fbf6ea');
  const R = 0.36, ORB = 0.56, a = orbit * Math.PI * 2;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <B m={wood} g={cyl} p={[0, 0.025, 0]} s={[0.2, 0.05, 0.2]} /><B m={brass} g={cyl} p={[0, 0.16, 0]} s={[0.022, 0.24, 0.022]} />
      <group position={[0, 0.62, 0]}>
        <group rotation={[0, 0, 0.32]}><mesh geometry={sph} material={globe} rotation={[0, spin, 0]} scale={R} castShadow receiveShadow /></group>
        {/* the flight path: a ring tipped toward the viewer so the near side passes in front of the globe */}
        <group rotation={[0.38, 0, -0.18]}>
          {trail && Array.from({length: 40}, (_, i) => { const t = (i / 40) * Math.PI * 2;
            return <B key={i} m={dash} p={[Math.cos(t) * ORB, 0, -Math.sin(t) * ORB]} r={[0, t + Math.PI / 2, 0]} s={[0.04, 0.008, 0.008]} sh={false} />; })}
          <group position={[Math.cos(a) * ORB, 0, -Math.sin(a) * ORB]} rotation={[0, a + Math.PI / 2, 0]} scale={0.75}><Plane /></group>
        </group>
      </group>
    </group>
  );
};

// ====================================================================================================================
// 6. gold card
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
  const gr = g.createLinearGradient(0, 0, 1000, 620); gr.addColorStop(0, '#f6d25a'); gr.addColorStop(0.4, '#fff0b0'); gr.addColorStop(0.55, '#f2bc32'); gr.addColorStop(1, '#d99a1c');
  g.fillStyle = gr; g.fillRect(0, 0, 1000, 620);
  g.lineWidth = 14; g.strokeStyle = '#8a5a10'; g.strokeRect(42, 42, 916, 536);
  label(g, 'ELITE', 500, 190, 210, INK, 820);
  label(g, 'STATUS  ·  FOR LIFE', 500, 355, 74, INK, 820);
  label(g, 'DAVID PHILLIPS', 500, 490, 58, '#5a3a08', 820);
});
/** card centred on p, facing +z; tilt = lean in radians, glint 0..1 sweeps a highlight across it (0 or 1 = none) */
export const GoldCard: React.FC<Place & {tilt?: number; glint?: number}> = ({p, ry = 0, s = 1, tilt = 0, glint = 0}) => {
  const g = cardG();
  const face = textured('goldFace', cardArt, {emissive: '#1a1204'});
  const edge = lazy('goldEdge', () => new THREE.MeshMatcapMaterial({matcap: drawMatcap('brass')}));
  const shine = lazy('goldShine', () => new THREE.MeshBasicMaterial({color: '#fffbe6', transparent: true, opacity: 0.45, depthWrite: false}));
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
// 7. tax form (with rubber stamp)
// ====================================================================================================================
const formArt = () => paint(640, 848, (g) => {
  g.fillStyle = '#fbf3e0'; g.fillRect(0, 0, 640, 848); g.lineWidth = 12; g.strokeStyle = INK; g.strokeRect(6, 6, 628, 836);
  g.fillStyle = '#27493f'; g.fillRect(28, 28, 584, 150); label(g, 'TAX FORM', 320, 106, 92, '#f6e7b4', 540);
  label(g, 'CHARITABLE DONATION', 320, 238, 42, INK, 560);
  label(g, 'PUDDING  ·  12,150 CUPS', 320, 306, 38, '#b2391f', 560);
  g.strokeStyle = INK; g.lineWidth = 6;
  for (let i = 0; i < 6; i++) { const y = 380 + i * 74; g.beginPath(); g.moveTo(50, y + 30); g.lineTo(590, y + 30); g.stroke(); g.fillStyle = 'rgba(36,23,38,.55)'; g.fillRect(56, y, 190 + ((i * 97) % 150), 16); g.strokeRect(490, y - 14, 90, 36); }
});
const markArt = () => paint(512, 256, (g) => {
  g.strokeStyle = '#c4241c'; g.lineWidth = 22; g.strokeRect(14, 14, 484, 228); g.lineWidth = 7; g.strokeRect(44, 44, 424, 168);
  label(g, 'DEDUCTED', 256, 132, 76, '#c4241c', 390);
});
/**
 * tax form lying flat on a surface at p (top of the page toward -z; tip it up with tilt, radians).
 * stamp 0..1: the rubber stamp comes down, hits at 0.5 (the red mark appears) and lifts away to the right. stamp < 0 hides the stamp.
 */
export const TaxForm: React.FC<Place & {stamp?: number; tilt?: number}> = ({p, ry = 0, s = 1, stamp = -1, tilt = 0}) => {
  const form = textured('taxForm', formArt, {emissive: '#2a2418'});
  const mark = lazy('taxMark', () => new THREE.MeshBasicMaterial({map: markArt(), transparent: true, alphaTest: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
  const paper = flat('paperSide', '#e9d8b0'), wood = flat('signWood', '#6e3b22'), brass = flat('signBrass', '#d9a84a'), rubber = flat('rubber', '#2a2430');
  const t = Math.min(1, Math.max(0, stamp)), lift = Math.pow(Math.abs(t - 0.5) * 2, 1.6) * 0.3;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <group rotation={[tilt, 0, 0]}>
        <B m={[paper, paper, form, paper, paper, paper]} p={[0, 0.006, 0]} s={[0.46, 0.012, 0.61]} />
        {stamp >= 0.5 && <mesh geometry={plane} material={mark} position={[0.02, 0.0135, 0.1]} rotation={[-Math.PI / 2, 0, 0.22]} scale={[0.3, 0.15, 1]} />}
        {stamp >= 0 && stamp < 1 && <group position={[0.02 + Math.max(0, t - 0.5) * 0.7, 0.013 + lift, 0.1]} rotation={[0, 0.22, 0]}>
          <B m={rubber} p={[0, 0.012, 0]} s={[0.28, 0.024, 0.13]} /><B m={wood} p={[0, 0.05, 0]} s={[0.3, 0.055, 0.15]} />
          <B m={brass} g={cyl} p={[0, 0.095, 0]} s={[0.04, 0.035, 0.04]} /><B m={wood} g={cyl} p={[0, 0.15, 0]} s={[0.025, 0.09, 0.025]} /><B m={wood} g={sph} p={[0, 0.21, 0]} s={[0.055, 0.045, 0.055]} />
        </group>}
      </group>
    </group>
  );
};
