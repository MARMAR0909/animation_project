// ENGINE kits/cine/sets: the four cinematic set kits (3D geometry only; light = ./looks.ts). Real assets in public/assets (all CC0,
// public/assets/LICENSES.md) + our own dressing (./dress.tsx). Everything animated reads the story frame `f`: no clocks.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {V3} from '../../core/clock';
import {WetGround, usePBRMaterial} from '../../render/cinematic/WetGround';
import {Model, RainStreaks, RainGlass, Halo, LightCone, NightSky} from '../../render/cinematic/CineFX';
import {kelvin} from '../../render/cinematic/cine';
import {ROOM_O, GOLD_O, ALLEY_O, FACADE_N, FACADE_S, HERO1_P, HERO4_P, LAMP1_P, LAMP2_P, LAMP3_P, LAMP4_P, LAMP_S, LAMP_HEAD, CAR_P, CAR_YAW, HYDRANT_P, BENCH_P,
  ROOM, TABLE_P, DESK_SCALE, DESK_TOP, DESK_LAMP_P, DESK_AIM, CHAIR_P, DESK_CHAIR_P, SHELF_P, WINDOW, ALLEY_LAMP_BACK, ALLEY_LAMP_FRONT, SUN_DIR, HERO3_FROM, HERO3_TO,
  ALLEY_LANTERNS, ALLEY_CAFE, FRIDGE_P, SHELF12_P, carPt} from './layout';
import {hash, winMat, pickWin, ShopFront, SHOPS, PowerPole, Wire, poleTip, Bollard, Bicycle, DeskLamp, Rug, Curtain, BookRow, FallenLeaves, GrassTufts, RailFence, House, LeafTree, PorchHouse, NightCar, OldFridge} from './dress';
// asset paths: ./assets.ts (one list, preloaded before the first frame)
import {PBR, PHM, KEN} from './assets';
const {ASPHALT, COBBLE, BRICK, PLASTER, WOODFLOOR, PLANKS, GRASS, ROOF_TILES, LEAF_GROUND} = PBR;

// ---------- helpers ----------
/** box whose UVs are in `tile`-metre units on every face (one shared tiling material, no stretching) */
function boxGeo(w: number, h: number, d: number, tile: number) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv as THREE.BufferAttribute;
  const faces: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  faces.forEach(([a, b], fi) => { for (let k = 0; k < 4; k++) { const i = fi * 4 + k; uv.setXY(i, uv.getX(i) * a / tile, uv.getY(i) * b / tile); } });
  uv.needsUpdate = true; return g;
}
const geoCache = new Map<string, THREE.BufferGeometry>();
const BoxT: React.FC<{size: V3; tile: number; position: V3; material: THREE.Material; rotationY?: number; cast?: boolean}> = ({size, tile, position, material, rotationY = 0, cast = true}) => {
  const k = `${size.join(',')}|${tile}`; let g = geoCache.get(k); if (!g) { g = boxGeo(size[0], size[1], size[2], tile); geoCache.set(k, g); }
  return <mesh geometry={g} material={material} position={position} rotation={[0, rotationY, 0]} castShadow={cast} receiveShadow />;
};
const mat = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const DARK_FRAME = mat({color: '#1c1714', roughness: 0.7});
const SILL = mat({color: '#8d857a', roughness: 0.85});
const STONE = mat({color: '#a39a8c', roughness: 0.9});
const CURB = mat({color: '#77736c', roughness: 0.8});
const SHUTTERS = ['#2f4f4a', '#3a4a66', '#5a3a2a', '#6b6b5e'].map((c) => mat({color: c, roughness: 0.6}));
const RAIL = mat({color: '#16181a', roughness: 0.4, metalness: 0.7});
/** tinted clones of a PBR material (shared textures) */
const useTints = (base: THREE.MeshStandardMaterial, tints: string[]) => useMemo(() => tints.map((t) => { const m = base.clone(); m.color.set(t); return m; }), [base]);   // eslint-disable-line react-hooks/exhaustive-deps
const BRICK_TINTS = ['#cdb8ae', '#b48c7c', '#9a7a6c', '#d6c2b0'];
const PLASTER_TINTS = ['#cfc3ab', '#a7b4a0', '#97a6ba', '#cfae80', '#c9a39b', '#b8ad9b'];

/** one window opening on a facade (local: +z out of the wall). style 0 plain, 1 tall + stone header, 2 paired, 3 shutters */
const Win: React.FC<{style: number; seed: number; lit: number; w?: number; h?: number}> = ({style, seed, lit, w = 1.05, h = 1.55}) => {
  const kind = pickWin(seed, lit), gm = winMat(kind, seed);
  const H = style === 1 ? h * 1.18 : h, W = style === 2 ? w * 1.35 : w;
  return (<group>
    <mesh position={[0, 0, -0.04]} material={DARK_FRAME}><boxGeometry args={[W, H, 0.12]} /></mesh>
    <mesh position={[0, 0, 0.025]} material={gm}><planeGeometry args={[W - 0.17, H - 0.17]} /></mesh>
    {style === 2 && <mesh position={[0, 0, 0.04]} material={DARK_FRAME}><boxGeometry args={[0.1, H, 0.05]} /></mesh>}
    {style === 1 && <mesh position={[0, H / 2 + 0.14, 0.05]} material={STONE} castShadow><boxGeometry args={[W + 0.3, 0.24, 0.16]} /></mesh>}
    {style === 3 && [-1, 1].map((s) => <mesh key={s} position={[s * (W / 2 + 0.24), 0, 0.03]} rotation={[0, s * 0.25, 0]} material={SHUTTERS[Math.floor(hash(seed * 2.2) * 4)]} castShadow><boxGeometry args={[0.44, H, 0.04]} /></mesh>)}
    <mesh position={[0, -H / 2 - 0.05, 0.08]} material={SILL} castShadow><boxGeometry args={[W + 0.15, 0.08, 0.22]} /></mesh>
  </group>);
};

/** a street-facing building: tinted brick / plaster, its own window style + floor height, a shop front on the ground floor, an
 *  entrance door, cornice, rooftop chimneys (closed roof = the box top). `side` = which way the building extends from its face. */
const Block: React.FC<{x0: number; x1: number; h: number; zFace: number; side: 1 | -1; bricks: THREE.Material[]; plasters: THREE.Material[]; seed: number; shop: number; awning?: boolean}> = ({x0, x1, h, zFace, side, bricks, plasters, seed, shop, awning = true}) => {
  const w = x1 - x0, d = 8, cx = (x0 + x1) / 2, useBrick = hash(seed) > 0.4;
  const m = useBrick ? bricks[Math.floor(hash(seed * 3.3) * bricks.length)] : plasters[Math.floor(hash(seed * 5.5) * plasters.length)];
  const style = Math.floor(hash(seed * 4.1) * 4), fh = hash(seed * 2.9) > 0.5 ? 2.8 : 3.15, lit = 0.42 + hash(seed * 8.8) * 0.3;
  const cols = Math.max(2, Math.floor(w / (style === 2 ? 2.6 : 2.1))), rows = Math.max(1, Math.floor((h - 3.9) / fh)), ry = side > 0 ? Math.PI : 0, zf = zFace - side * 0.02;
  const balcony = hash(seed * 6.6) > 0.55, out: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = x0 + (c + 0.5) * (w / cols), y = 3.9 + fh * 0.5 + r * fh;
    out.push(<group key={`w${r}_${c}`} position={[x, y, zf]} rotation={[0, ry, 0]}><Win style={style} seed={seed * 31 + r * 7 + c * 3} lit={lit} /></group>);
  }
  const shopW = Math.min(w - 1.6, 6.4), sx = x0 + 0.2 + shopW / 2, S = SHOPS[shop % SHOPS.length];
  const doorX = x0 + 0.2 + shopW + (w - shopW - 0.2) / 2;
  return (<group>
    <BoxT size={[w, h, d]} tile={2.6} position={[cx, h / 2, zFace + side * d / 2]} material={m} />
    <mesh position={[cx, h + 0.12, zFace - side * 0.12]} material={useBrick ? STONE : SILL} castShadow><boxGeometry args={[w + 0.1, 0.24, 0.5]} /></mesh>
    <mesh position={[cx, h + 0.45, zFace + side * 0.1]} material={m}><boxGeometry args={[w, 0.5, 0.25]} /></mesh>
    <mesh position={[cx, 3.55, zFace - side * 0.06]} material={STONE} castShadow><boxGeometry args={[w, 0.2, 0.25]} /></mesh>
    {hash(seed * 1.9) > 0.4 && <mesh position={[cx, 3.9 + fh + 0.05, zFace - side * 0.04]} material={STONE}><boxGeometry args={[w, 0.1, 0.12]} /></mesh>}
    {out}
    {balcony && rows > 0 && <group position={[cx, 3.9 + fh * 0.5 - 0.85, zFace - side * 0.45]}>
      <mesh material={STONE} castShadow receiveShadow><boxGeometry args={[Math.min(w - 1, 4.2), 0.12, 0.9]} /></mesh>
      <mesh position={[0, 0.5, -side * 0.42]} material={RAIL}><boxGeometry args={[Math.min(w - 1, 4.2), 0.04, 0.04]} /></mesh>
      {Array.from({length: Math.floor(Math.min(w - 1, 4.2) / 0.14)}, (_, i) => <mesh key={i} position={[-Math.min(w - 1, 4.2) / 2 + 0.07 + i * 0.14, 0.27, -side * 0.42]} material={RAIL}><boxGeometry args={[0.02, 0.5, 0.02]} /></mesh>)}
    </group>}
    {/* ground floor: shop + entrance */}
    <group position={[sx, 0, zf]} rotation={[0, ry, 0]}><ShopFront w={shopW} shop={S} seed={seed} awning={awning} /></group>
    {w - shopW > 1.5 && <group position={[doorX, 0, zf]} rotation={[0, ry, 0]}>
      <mesh position={[0, 1.25, 0.02]} material={DARK_FRAME} castShadow><boxGeometry args={[1.25, 2.55, 0.12]} /></mesh>
      <mesh position={[0, 1.12, 0.07]} material={mat({color: ['#2b3d2f', '#3a2420', '#1f2a3d'][Math.floor(hash(seed * 7) * 3)], roughness: 0.5})}><boxGeometry args={[1.0, 2.2, 0.05]} /></mesh>
      <mesh position={[0, 2.42, 0.09]} material={winMat(hash(seed * 4.4) > 0.3 ? 'curtain' : 'dark', seed + 5)}><planeGeometry args={[0.95, 0.24]} /></mesh>
    </group>}
    {/* rooftop: chimneys (silhouettes against the sky) */}
    {[0.2, 0.7].map((t, i) => hash(seed * 9 + i) > 0.35 && <mesh key={i} position={[x0 + w * t, h + 0.9, zFace + side * (2 + i * 2.5)]} material={bricks[0]} castShadow><boxGeometry args={[0.7, 1.4, 0.6]} /></mesh>)}
  </group>);
};
const N_BLOCKS: [number, number, number][] = [[-34, -25, 11], [-25, -17, 8.6], [-17, -8, 12.4], [-8, 0.5, 9.2], [0.5, 8.5, 13], [8.5, 16, 8.4], [16, 25, 11.4], [25, 34, 9.6], [34, 44, 14], [44, 54, 10.5]];
const S_BLOCKS: [number, number, number][] = [[-34, -24, 10], [-24, -14, 13], [-14, -6, 8.8], [-6, 3, 11.6], [3, 12, 9.4], [12, 21, 12.8], [21, 31, 9], [31, 42, 12], [42, 54, 10]];

const StreetLamp: React.FC<{base: V3; rot?: number}> = ({base, rot = 0}) => (
  <Model url={PHM('street_lamp_01')} position={base} rotationY={rot} scale={LAMP_S} shadows={false}
    tune={[{match: /glass/i, emissive: '#ffcf8f', emissiveIntensity: 2.2, roughness: 0.1}, {match: /bulb/i, emissive: '#fff1d6', emissiveIntensity: 30}]} />);
/** wall lantern (street_lamp_02): origin at the wall bracket, local +z = out of the wall; bulb at local (0, 0.675, 0.61) */
const WallLantern: React.FC<{p: V3; rotY: number}> = ({p, rotY}) => (
  <Model url={PHM('street_lamp_02')} position={p} rotationY={rotY} ground={false} shadows={false}
    tune={[{match: /glass/i, emissive: '#ffcf8f', emissiveIntensity: 1.8, roughness: 0.1}, {match: /bulb/i, emissive: '#fff1d6', emissiveIntensity: 24}]} />);
const TrashCan: React.FC<{p: V3; rot?: number}> = ({p, rot = 0}) => <Model url={PHM('metal_trash_can')} position={[p[0] - 0.5, p[1], p[2]]} rotationY={rot} hide={/rust/i} />;

// ---------- STREET (s01, s04) ----------
export const STREET_POLES: V3[] = [[10.8, 0, 4.75], [28.5, 0, 4.75], [46, 0, 4.75], [-8.5, 0, 4.75]];
export const StreetSet: React.FC<{f: number; cam: THREE.Vector3; rainAt?: V3}> = ({f, cam, rainAt}) => {
  const brick = usePBRMaterial(BRICK, [1, 1], {tint: '#ffffff', envIntensity: 0.5});
  const plaster = usePBRMaterial(PLASTER, [1, 1], {tint: '#ffffff', envIntensity: 0.5});
  const bricks = useTints(brick, BRICK_TINTS), plasters = useTints(plaster, PLASTER_TINTS);
  const paveN = usePBRMaterial(COBBLE, [70 / 1.1, 2.2 / 1.1], {tint: '#a9a49c', envIntensity: 0.5, roughness: 0.9});
  const lampC = kelvin(3000);
  const lamps = [LAMP1_P, LAMP2_P, LAMP3_P, LAMP4_P].map((b) => ({p: LAMP_HEAD(b), color: lampC, i: 2.2}));
  const headL = carPt(2.2, 0.66, 0.52), headR = carPt(2.2, 0.66, -0.52), tails = [carPt(-2.24, 0.78, 0.6), carPt(-2.24, 0.78, -0.6)];
  const rainC: V3 = rainAt ?? [HERO1_P[0] - 1.5, 3.5, HERO1_P[2] - 1.5];
  const wires: React.ReactNode[] = [];
  const poles = [...STREET_POLES].sort((a, b) => a[0] - b[0]);
  for (let i = 0; i + 1 < poles.length; i++) for (const k of [0, 1, 2, 3, 4, 5]) wires.push(<Wire key={`w${i}_${k}`} a={poleTip(poles[i], k, 9, Math.PI / 2)} b={poleTip(poles[i + 1], k, 9, Math.PI / 2)} sag={k < 4 ? 0.55 : 0.75} />);
  // service drops across the street to the south facades + a phone line to the north facade
  poles.forEach((p, i) => { wires.push(<Wire key={`d${i}`} a={poleTip(p, 3, 9, Math.PI / 2)} b={[p[0] + 2.5, 7.4, FACADE_S + 0.05]} sag={0.9} r={0.008} />);
    wires.push(<Wire key={`e${i}`} a={poleTip(p, 5, 9, Math.PI / 2)} b={[p[0] - 3, 6.2, FACADE_N - 0.05]} sag={0.25} r={0.008} />); });
  return (<group>
    <NightSky center={[cam.x, 0, cam.z]} moon={[0.55, 0.42, -0.72]} stars={0} moonI={0.7} />
    <WetGround set={ASPHALT} size={[100, 13]} tile={3.2} position={[10, 0, 0]} frame={f} opts={{wet: 0.75, puddles: 0.42, puddleScale: 2.4, rain: 1, reflDry: 0.22, blurDry: 4.2, blurWet: 0.6, envIntensity: 0.2}} />
    {/* sidewalks (pavers) + curbs */}
    <mesh position={[10, 0.012, 5.4]} rotation={[-Math.PI / 2, 0, 0]} material={paveN} receiveShadow><planeGeometry args={[70, 2.2]} /></mesh>
    <mesh position={[10, 0.012, -5.4]} rotation={[-Math.PI / 2, 0, 0]} material={paveN} receiveShadow><planeGeometry args={[70, 2.2]} /></mesh>
    {[4.25, -4.25].map((z) => <mesh key={z} position={[10, 0.06, z]} material={CURB} castShadow receiveShadow><boxGeometry args={[70, 0.12, 0.22]} /></mesh>)}
    {N_BLOCKS.map(([a, b, h], i) => <Block key={`n${i}`} x0={a} x1={b} h={h} zFace={FACADE_N} side={1} bricks={bricks} plasters={plasters} seed={i + 1} shop={i * 3 + 1} awning={i !== 5} />)}
    {S_BLOCKS.map(([a, b, h], i) => <Block key={`s${i}`} x0={a} x1={b} h={h} zFace={FACADE_S} side={-1} bricks={bricks} plasters={plasters} seed={i + 21} shop={i * 3 + 6} />)}
    <Model url={KEN('city-kit-commercial/building-e')} position={[64, 0, 5]} rotationY={-Math.PI / 2} fit={20} axis="y" envIntensity={0.3} />
    <Model url={KEN('city-kit-commercial/building-h')} position={[66, 0, -7]} rotationY={-Math.PI / 2} fit={26} axis="y" envIntensity={0.3} />
    <Model url={KEN('city-kit-commercial/building-k')} position={[-46, 0, -3]} rotationY={Math.PI / 2} fit={22} axis="y" envIntensity={0.3} />
    {/* lamps, poles + wires */}
    <StreetLamp base={LAMP1_P} /><StreetLamp base={LAMP2_P} /><StreetLamp base={LAMP3_P} /><StreetLamp base={LAMP4_P} />
    {poles.map((p, i) => <PowerPole key={i} base={p} yaw={Math.PI / 2} transformer={i === 1} />)}
    {wires}
    {/* parked sedan (round 3: our own model), headlights + tail lights on */}
    <NightCar p={CAR_P} yaw={CAR_YAW} />
    {[headL, headR].map((p, i) => <Halo key={`h${i}`} p={p} size={0.7} color={new THREE.Color('#fff2dc')} opacity={0.3} />)}
    {tails.map((p, i) => <Halo key={`t${i}`} p={p} size={0.6} color={new THREE.Color('#ff2a1c')} opacity={0.55} />)}
    {/* street furniture */}
    <Model url={PHM('fire_hydrant')} position={HYDRANT_P} rotationY={0.4} hide={/aged/i} />
    <Model url={PHM('painted_wooden_bench')} position={BENCH_P} rotationY={Math.PI} scale={1.25} />
    {[3.9, 5.2, 6.5, 17.2, 18.5, 19.8, 30.5, 31.8].map((x) => <Bollard key={x} p={[x, 0.012, 4.55]} />)}
    {[-3.9, -2.6, 13.6, 14.9].map((x) => <Bollard key={`s${x}`} p={[x, 0.012, -4.55]} />)}
    <TrashCan p={[-1.4, 0, 6.05]} /><TrashCan p={[21.6, 0, 6.05]} rot={0.6} /><TrashCan p={[8.9, 0, -6.05]} rot={2.2} />
    <Bicycle p={[7.6, 0.012, 5.95]} yaw={0.05} lean={0.17} color="#2d5f7a" />
    <Bicycle p={[23.8, 0.012, -5.95]} yaw={Math.PI + 0.1} lean={0.17} color="#8a2f2a" />
    <Model url={PHM('wooden_crate_01')} position={[-4.3, 0.012, 6.0]} rotationY={0.3} scale={1.2} />
    <Model url={PHM('planter_box_01')} position={[14.2, 0.012, 6.15]} />
    <Model url={PHM('Barrel_01')} position={[19.5, 0, -5.8]} />
    <RainStreaks center={rainC} box={[16, 7, 12]} count={3200} frame={f} cam={cam} lamps={[...lamps.slice(0, 2), {p: headL, color: new THREE.Color('#fff2dc'), i: 3}]} opacity={0.09} />
  </group>);
};

// ---------- ROOM (s02): desk lamp key, cool rainy window, dressed ----------
const nightCityTex = (() => {
  if (typeof document === 'undefined') return null as any;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#13213d'); bg.addColorStop(1, '#2a3a5c'); g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { const x = hash(i * 3.3) * 512, w = 40 + hash(i * 5.1) * 90, h = 120 + hash(i * 7.7) * 300; g.fillStyle = `rgba(10,14,24,${0.7 + hash(i) * 0.3})`; g.fillRect(x - w / 2, 512 - h, w, h); }
  for (let i = 0; i < 160; i++) { const x = hash(i * 1.7 + 4) * 512, y = 180 + hash(i * 2.9 + 1) * 330, r = 3 + hash(i * 4.1) * 9, warm = hash(i * 6.3) > 0.45;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, warm ? 'rgba(255,196,120,0.9)' : 'rgba(170,200,255,0.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
export const RoomSet: React.FC<{f: number; cam: THREE.Vector3; talk?: boolean; fridge?: boolean}> = ({f, cam, talk, fridge}) => {
  const SHELF = fridge ? SHELF12_P : SHELF_P;   // fridge: the shelf moves left, the old fridge stands between it and the desk
  const [ox, , oz] = ROOM_O, {w, d, h} = ROOM;
  const dz = ROOM.front + d / 2, mz = oz + (ROOM.front - d / 2) / 2;   // full depth + its middle
  const floor = usePBRMaterial(WOODFLOOR, [w / 1.8, dz / 1.8], {envIntensity: 0.5, roughness: 0.9});
  const wall = usePBRMaterial(PLASTER, [1, 1], {tint: '#d9ccb6', envIntensity: 0.35});
  const trim = usePBRMaterial(PLANKS, [1, 1], {tint: '#8a6448', envIntensity: 0.3});
  const W = WINDOW, wx0 = W.c[0] - W.w / 2, wx1 = W.c[0] + W.w / 2, wy0 = W.c[1] - W.h / 2, wy1 = W.c[1] + W.h / 2, bz = oz - d / 2, t = 0.2;
  const rod = useMemo(() => mat({color: '#2a2118', roughness: 0.4, metalness: 0.6}), []);
  return (<group>
    <mesh position={[ox, 0, mz]} rotation={[-Math.PI / 2, 0, 0]} material={floor} receiveShadow><planeGeometry args={[w, dz]} /></mesh>
    {/* ceiling (closed room) + walls */}
    <BoxT size={[w + 0.4, 0.2, dz + 0.4]} tile={2.4} position={[ox, h + 0.1, mz]} material={wall} cast={false} />
    <BoxT size={[t, h, dz]} tile={2.4} position={[ox - w / 2 - t / 2, h / 2, mz]} material={wall} />
    <BoxT size={[t, h, dz]} tile={2.4} position={[ox + w / 2 + t / 2, h / 2, mz]} material={wall} />
    <BoxT size={[w + 0.4, h, t]} tile={2.4} position={[ox, h / 2, oz + ROOM.front + t / 2]} material={wall} />
    <BoxT size={[wx0 - (ox - w / 2), h, t]} tile={2.4} position={[(ox - w / 2 + wx0) / 2, h / 2, bz - t / 2]} material={wall} />
    <BoxT size={[ox + w / 2 - wx1, h, t]} tile={2.4} position={[(wx1 + ox + w / 2) / 2, h / 2, bz - t / 2]} material={wall} />
    <BoxT size={[W.w, wy0, t]} tile={2.4} position={[W.c[0], wy0 / 2, bz - t / 2]} material={wall} />
    <BoxT size={[W.w, h - wy1, t]} tile={2.4} position={[W.c[0], (wy1 + h) / 2, bz - t / 2]} material={wall} />
    <BoxT size={[w, 0.12, 0.03]} tile={1.2} position={[ox, 0.06, bz + 0.015]} material={trim} cast={false} />
    <BoxT size={[0.03, 0.12, d]} tile={1.2} position={[ox - w / 2 + 0.015, 0.06, oz]} material={trim} cast={false} />
    <BoxT size={[w, 0.08, 0.04]} tile={1.2} position={[ox, h - 0.06, bz + 0.02]} material={trim} cast={false} />
    {/* window: frame, mullions, sill, rainy glass, night city + rain outside */}
    {[[W.w + 0.14, 0.09, 0, wy1 + 0.04], [W.w + 0.14, 0.09, 0, wy0 - 0.04]].map(([sx, sy, x, y], i) => <BoxT key={`fh${i}`} size={[sx, sy, 0.16]} tile={1} position={[W.c[0] + x, y, bz - 0.08]} material={trim} />)}
    {[wx0 - 0.04, wx1 + 0.04, W.c[0]].map((x, i) => <BoxT key={`fv${i}`} size={[i === 2 ? 0.05 : 0.09, W.h + 0.1, 0.16]} tile={1} position={[x, W.c[1], bz - 0.08]} material={trim} />)}
    <BoxT size={[W.w, 0.05, 0.12]} tile={1} position={[W.c[0], W.c[1], bz - 0.08]} material={trim} />
    <BoxT size={[W.w + 0.3, 0.06, 0.3]} tile={1} position={[W.c[0], wy0 - 0.08, bz + 0.07]} material={trim} />
    <RainGlass position={[W.c[0], W.c[1], bz - 0.1]} size={[W.w, W.h]} frame={f} opacity={0.1} tint="#a9c3e6" />
    <mesh position={[W.c[0], W.c[1] + 0.5, bz - 4]}><planeGeometry args={[9, 6]} /><meshBasicMaterial map={nightCityTex} color={'#b7c6dc'} toneMapped fog={false} /></mesh>
    <RainStreaks center={[W.c[0], W.c[1], bz - 1.4]} box={[4, 3.4, 2.2]} count={1100} frame={f} cam={cam} lamps={[{p: [W.c[0] + 1.2, W.c[1] + 1.5, bz - 2.2], color: new THREE.Color('#9fb9e0'), i: 1.6}]} opacity={0.3} seed={4} />
    {/* curtains + rod */}
    <mesh position={[W.c[0], wy1 + 0.22, bz + 0.12]} rotation={[0, 0, Math.PI / 2]} material={rod}><cylinderGeometry args={[0.015, 0.015, W.w + 1.1, 10]} /></mesh>
    <Curtain p={[wx0 - 0.18, (wy1 + 0.2 + 0.25) / 2 + 0.0, bz + 0.14]} w={0.5} h={wy1 + 0.2 - 0.25} color="#6e3a34" />
    <Curtain p={[wx1 + 0.18, (wy1 + 0.2 + 0.25) / 2 + 0.0, bz + 0.14]} w={0.5} h={wy1 + 0.2 - 0.25} color="#6e3a34" />
    {/* furniture: desk + arm lamp + books + mug, desk chair, bookshelf, armchair, nightstand, plant, rug, frames */}
    <Rug p={[ox - 0.1, 0, oz - 1.2]} size={[2.9, 2.0]} yaw={0.04} />
    <Model url={PHM('WoodenTable_01')} position={TABLE_P} scale3={DESK_SCALE} />
    <DeskLamp base={DESK_LAMP_P} aim={DESK_AIM} />
    <Model url={PHM('book_encyclopedia_set_01')} position={[TABLE_P[0] - 0.45, DESK_TOP, TABLE_P[2] - 0.12]} rotationY={0.1} ground={false} />
    <mesh position={[TABLE_P[0] - 0.1, DESK_TOP + 0.005, TABLE_P[2] + 0.05]} rotation={[-Math.PI / 2, 0, 0.3]} castShadow receiveShadow><planeGeometry args={[0.3, 0.21]} /><meshStandardMaterial color="#efe8d8" roughness={0.9} /></mesh>
    <mesh position={[TABLE_P[0] + 0.15, DESK_TOP + 0.05, TABLE_P[2] + 0.12]} castShadow><cylinderGeometry args={[0.04, 0.035, 0.1, 16]} /><meshStandardMaterial color="#2f5a6e" roughness={0.35} /></mesh>
    <Model url={PHM('painted_wooden_chair_01')} position={talk ? [DESK_CHAIR_P[0] + 2.35, 0, DESK_CHAIR_P[2] - 0.55] : DESK_CHAIR_P} rotationY={Math.PI - 0.55} scale={0.88} tune={[{match: /./, color: '#e3c9a4', roughness: 0.5}]} />
    <Model url={PHM('wooden_bookshelf_worn')} position={SHELF} />
    {fridge && <OldFridge p={FRIDGE_P} f={f} />}
    {[0.06, 0.41, 0.76, 1.11, 1.46].map((y, i) => <BookRow key={i} x0={SHELF[0] - 0.6} x1={SHELF[0] + 0.6} y={SHELF[1] + y + 0.03} z={SHELF[2] + 0.02} seed={i * 5 + 1} hMax={0.29} />)}
    <Model url={PHM('ArmChair_01')} position={CHAIR_P} rotationY={-0.6} />
    <Model url={PHM('ClassicNightstand_01')} position={[ox + w / 2 - 0.35, 0, oz - 0.9]} rotationY={-Math.PI / 2} />
    <Model url={PHM('potted_plant_01')} position={[ox - w / 2 + 0.5, 0, oz - 1.1]} fit={1.25} axis="y" />
    <Model url={PHM('potted_plant_02')} position={[ox + w / 2 - 0.55, 0, bz + 0.5]} fit={1.0} axis="y" />
    <Model url={PHM('hanging_picture_frame_03')} position={[SHELF_P[0] + (fridge ? 0.49 : 0.98), fridge ? 2.2 : 1.85, bz + 0.005]} ground={false} />
    <Model url={PHM('hanging_picture_frame_01')} position={[ox - w / 2 + 0.005, 1.65, oz - 0.6]} rotationY={Math.PI / 2} ground={false} />
  </group>);
};

// ---------- GOLD (s03): low orange sun, blue sky fill, long shadows, haze + shafts, autumn park ----------
/** painted sky: deep blue top -> pale blue -> warm only near the horizon on the sun side, HDR sun glow (off frame here) */
const SKY_V = 'varying vec3 vD; void main() { vD = normalize((modelMatrix * vec4(position, 0.0)).xyz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_F = `uniform vec3 uSun; varying vec3 vD;
void main() { vec3 d = normalize(vD); float h = clamp(d.y, -0.2, 1.0);
  vec3 sunH = normalize(vec3(uSun.x, 0.0, uSun.z)); float az = max(dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), sunH), 0.0);
  vec3 top = vec3(0.10, 0.24, 0.56), mid = vec3(0.32, 0.50, 0.78), hor = mix(vec3(0.70, 0.74, 0.80), vec3(1.0, 0.6, 0.32), pow(az, 2.0));
  vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.15, 0.75, h));
  c = mix(c, vec3(0.42, 0.38, 0.34), smoothstep(0.0, -0.12, h));
  float s = max(dot(d, uSun), 0.0);
  c += vec3(1.0, 0.62, 0.30) * (pow(s, 6.0) * 0.45 + pow(s, 60.0) * 1.1) + vec3(1.0, 0.85, 0.6) * smoothstep(0.9993, 0.9997, s) * 6.0;
  gl_FragColor = vec4(c * 0.84, 1.0); }`;
const SkyDome: React.FC<{center: V3; sun: V3}> = ({center, sun}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {uSun: {value: new THREE.Vector3(...sun).normalize()}}}), [sun]);
  return <mesh position={center} material={m} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[180, 48, 24]} /></mesh>;
};
/** the park path: a curved ribbon (uv u across, v along in metres) */
const PATH_PTS: [number, number][] = [[-16, 1.6], [-8, 0.8], [-2, 0.35], [3, 0.15], [8, -0.6], [14, -2.6], [22, -6]];
const PathRibbon: React.FC<{o: V3; material: THREE.Material; width: number}> = ({o, material, width}) => {
  const geo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(PATH_PTS.map(([x, z]) => new THREE.Vector3(o[0] + x, 0, o[2] + z))), n = 120, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const L = c.getLength();
    for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), tg = c.getTangentAt(t), nx = -tg.z, nz = tg.x, wob = 1 + 0.06 * Math.sin(t * 23.0);
      for (const s of [-1, 1]) { pos.push(p.x + nx * s * width / 2 * wob, 0.008, p.z + nz * s * width / 2 * wob); uv.push((s + 1) / 2 * width / 1.6, t * L / 1.6); } }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }   // counter-clockwise from above: normals up
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g; }, [o[0], o[2], width]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo} material={material} receiveShadow />;
};
/** grass ground: leafy_grass PBR with large world-space colour patches (green / olive / straw / russet) */
function useGrassMaterial() {
  const base = usePBRMaterial(GRASS, [80 / 2.6, 60 / 2.6], {envIntensity: 0.7, roughness: 1});
  return useMemo(() => {
    const m = base.clone();
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGw;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vGw;
        float gN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5), b = fract(sin(dot(i + vec2(1, 0), vec2(12.9898, 78.233))) * 43758.5),
          c = fract(sin(dot(i + vec2(0, 1), vec2(12.9898, 78.233))) * 43758.5), d = fract(sin(dot(i + vec2(1, 1), vec2(12.9898, 78.233))) * 43758.5); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        { float n1 = gN(vGw.xz * 0.18) * 0.65 + gN(vGw.xz * 0.6) * 0.35, n2 = gN(vGw.xz * 0.09 + 17.0);
          vec3 tint = mix(vec3(0.82, 1.0, 0.62), vec3(1.15, 1.02, 0.55), smoothstep(0.35, 0.75, n1));
          tint = mix(tint, vec3(1.2, 0.78, 0.48), smoothstep(0.6, 0.9, n2) * 0.7);
          diffuseColor.rgb *= tint; }`);
    };
    m.customProgramCacheKey = () => 'labGrass1';
    return m; }, [base]);
}
/** x, z, height (round 3: leaf-clump trees framing the house, none in front of it) */
/** x, z, height (round 3: leaf-clump trees framing the house, none in front of its door) */
export const GOLD_TREES: [number, number, number][] = [[-3.7, -5.0, 6.2], [4.5, -5.6, 6.2], [-2.8, -19.5, 10], [6.2, -18.5, 9.4], [-9, -9.5, 6.8], [10.5, -10, 6.2], [-12, -3.8, 5.4], [7.0, 6.8, 5.6]];
export const GoldSet: React.FC<{cam: THREE.Vector3; f: number}> = ({cam, f}) => {
  const [ox, , oz] = GOLD_O;
  const grass = useGrassMaterial();
  const path = usePBRMaterial(COBBLE, [1, 1], {tint: '#d8c4a6', envIntensity: 0.7, roughness: 0.95});
  const leafBed = usePBRMaterial(LEAF_GROUND, [1, 1], {tint: '#e0b080', envIntensity: 0.6});
  const planks = usePBRMaterial(PLANKS, [1, 1], {tint: '#9a7a5c', envIntensity: 0.4});
  const plaster = usePBRMaterial(PLASTER, [1, 1], {tint: '#efe2cc', envIntensity: 0.6});
  const brick = usePBRMaterial(BRICK, [1, 1], {tint: '#c9a08a', envIntensity: 0.5});
  const roof = usePBRMaterial(ROOF_TILES, [6, 3], {tint: '#d48a66', envIntensity: 0.5});
  const sun = new THREE.Vector3(...SUN_DIR).normalize();
  const shaft = (to: V3, r: number, o: number, k: number) => <LightCone key={k} from={[to[0] + sun.x * 26, to[1] + sun.y * 26, to[2] + sun.z * 26]} to={to} radius={r} opacity={o} color={new THREE.Color('#ffb36b')} frame={f} />;
  return (<group>
    <SkyDome center={[cam.x, 0, cam.z]} sun={SUN_DIR} />
    <mesh position={[ox, -0.01, oz]} rotation={[-Math.PI / 2, 0, 0]} material={grass} receiveShadow><planeGeometry args={[80, 60]} /></mesh>
    {/* leaf litter under the trees (texture beds) */}
    {GOLD_TREES.slice(0, 5).map(([x, z], i) => <mesh key={`lb${i}`} position={[ox + x, -0.004, oz + z + 0.6]} rotation={[-Math.PI / 2, 0, i]} material={leafBed} receiveShadow><circleGeometry args={[3.2, 32]} /></mesh>)}
    <PathRibbon o={GOLD_O} material={path} width={2.4} />
    <FallenLeaves n={2600} seed={2} areas={[[ox - 2, oz + 1.75, 24, 0.9, 3], [ox - 2, oz - 1.05, 24, 0.9, 3], [ox - 1, oz + 0.4, 18, 2.0, 1.2], [ox - 2, oz - 4.5, 22, 5, 2.5], [ox, oz + 4, 20, 4, 1.6]]} />
    <GrassTufts n={700} areas={[[ox - 3, oz - 2.4, 26, 1.4], [ox - 14, oz + 6, 8, 6], [ox + 13, oz + 6, 8, 6]]} />
    {GOLD_TREES.map(([x, z, h], i) => <LeafTree key={`t${i}`} p={[ox + x, 0, oz + z]} h={h} seed={i + 1} sun={SUN_DIR} />)}
    {[[-10.5, -3.3, 0.9, 0.3], [6.2, -3.4, 1.0, 1.4], [13, -4.2, 0.85, 2.6]].map(([x, z, s, r], i) => <Model key={`sh${i}`} url={PHM('shrub_02')} position={[ox + x, 0, oz + z]} rotationY={r} scale={s}
      tune={[{match: /./, recolor: ['#a8321e', '#c8571d', '#7e3a1c', '#d98a2a'], recolorSeed: 20 + i}]} />)}
    <RailFence a={[ox - 14, 0, oz - 2.75]} b={[ox + 16, 0, oz - 2.75]} material={planks} />
    <Model url={PHM('painted_wooden_bench')} position={[ox + 3.4, 0, oz - 1.85]} scale={1.25} />
    <Model url={PHM('street_lamp_01')} position={[ox - 3.4, 0, oz - 1.6]} scale={LAMP_S} />
    <Model url={PHM('metal_trash_can')} position={[ox + 4.9, 0, oz - 1.9]} hide={/rust/i} />
    <PorchHouse p={[ox + 1.0, 0, oz - 13]} yaw={0.1} wall={plaster} plinth={brick} />
    <House p={[ox - 14, 0, oz - 20]} yaw={-0.2} w={7} d={6} h={3.2} wall={plaster} plinth={brick} roof={roof} />
    {/* sun shafts through the canopy (additive, soft) */}
    {shaft([ox - 1.5, 0.2, oz - 3.5], 1.6, 0.15, 1)}{shaft([ox + 2.6, 0.2, oz - 6], 2.0, 0.13, 2)}{shaft([ox + 6.5, 0.4, oz - 4.2], 1.3, 0.12, 3)}{shaft([ox - 5.5, 0.4, oz - 7], 2.2, 0.12, 4)}
  </group>);
};

// ---------- ALLEY (s05): wet cobbles, a lamp behind the walker, wall lanterns, cafÃ©, wires ----------
export const AlleySet: React.FC<{f: number; cam: THREE.Vector3}> = ({f, cam}) => {
  const [ox, , oz] = ALLEY_O;
  const brick = usePBRMaterial(BRICK, [1, 1], {tint: '#ffffff', envIntensity: 0.5});
  const plaster = usePBRMaterial(PLASTER, [1, 1], {tint: '#ffffff', envIntensity: 0.5});
  const bricks = useTints(brick, BRICK_TINTS), plasters = useTints(plaster, PLASTER_TINTS);
  const L: [number, number, number][] = [[-30, -18, 9], [-18, -9, 7.4], [-9, 0, 8.6], [0, 10, 7.8]];
  const poleL: V3 = [ox - 3.9, 0, oz - 17.6];
  const holesR: [number, number][] = [[ALLEY_CAFE.z - ALLEY_CAFE.w / 2, ALLEY_CAFE.z + ALLEY_CAFE.w / 2], [oz - 4.6, oz - 3.0]];
  const holesL: [number, number][] = [[oz - 23.6, oz - 19.4], [oz - 14.3, oz - 12.7], [oz - 25.8, oz - 24.2], [oz - 9.8, oz - 3.8]];
  return (<group>
    <NightSky center={[cam.x, 0, cam.z]} moon={[0.3, 0.55, -0.78]} stars={0} moonI={0.6} />
    <WetGround set={COBBLE} size={[9, 44]} tile={2.0} position={[ox, 0, oz - 10]} frame={f} opts={{wet: 0.7, puddles: 0.3, puddleScale: 1.6, gapBias: 1.0, rain: 0.35, reflDry: 0.5, blurDry: 3.6, blurWet: 0.5, normalScale: 1.2, envIntensity: 0.35}} />
    {L.map(([a, b, hh], i) => <group key={`l${i}`}>
      <AlleyWall z0={oz + a} z1={oz + b} h={hh} x={ox - 4.5} side={1} material={i % 2 ? plasters[i % plasters.length] : bricks[i % bricks.length]} seed={i + 40} holes={holesL} />
      <AlleyWall z0={oz + a} z1={oz + b} h={hh + 1.2} x={ox + 4.5} side={-1} material={i % 2 ? bricks[(i + 1) % bricks.length] : plasters[(i + 2) % plasters.length]} seed={i + 60} holes={holesR} />
    </group>)}
    <BoxT size={[20, 14, 1]} tile={2.6} position={[ox, 7, oz - 31]} material={bricks[2]} />
    {/* far wall: lit windows so the end of the alley is not a black hole */}
    {[[-2.2, 3.2], [1.4, 3.2], [-2.2, 6], [1.4, 6], [3.6, 4.6]].map(([x, y], i) => <group key={`fw${i}`} position={[ox + x, y, oz - 30.48]}><Win style={i % 3} seed={300 + i} lit={0.7} /></group>)}
    <StreetLamp base={ALLEY_LAMP_BACK} /><StreetLamp base={ALLEY_LAMP_FRONT} />
    {ALLEY_LANTERNS.map((l, i) => <WallLantern key={i} p={l.p} rotY={l.rotY} />)}
    {/* cafÃ© on the right wall, a back door with a small lit sign on the left */}
    <group position={[ox + 4.48, 0, ALLEY_CAFE.z]} rotation={[0, -Math.PI / 2, 0]}><ShopFront w={ALLEY_CAFE.w} shop={SHOPS[6]} seed={77} /></group>
    <group position={[ox - 4.48, 0, oz - 21.5]} rotation={[0, Math.PI / 2, 0]}><ShopFront w={4.2} shop={SHOPS[9]} seed={78} /></group>
    {/* power pole against the left wall + wires zig-zagging overhead to the right wall */}
    <PowerPole base={poleL} h={8.4} yaw={0} />
    {[0, 1, 2, 3].map((k) => <Wire key={`aw${k}`} a={poleTip(poleL, k, 8.4, 0)} b={[ox + 4.45, 6.6 + k * 0.25, oz - 12 - k * 2.2]} sag={0.6} r={0.009} />)}
    <Wire a={[ox - 4.45, 6.0, oz - 6]} b={[ox + 4.45, 6.4, oz - 9]} sag={0.45} r={0.009} />
    <Wire a={[ox - 4.45, 6.9, oz - 2]} b={[ox + 4.45, 6.7, oz - 0.5]} sag={0.5} r={0.009} />
    <Wire a={[ox - 4.45, 5.4, oz - 8]} b={[ox + 4.45, 5.8, oz - 5.5]} sag={0.35} r={0.007} />
    {/* clutter: bins, barrels, crates, hydrant, bicycle, bollards at the mouth */}
    <TrashCan p={[ox - 3.85, 0, oz - 8.6]} rot={Math.PI / 2} /><TrashCan p={[ox - 3.9, 0, oz - 9.5]} rot={Math.PI / 2 + 0.4} />
    <Model url={PHM('Barrel_01')} position={[ox - 3.7, 0, oz - 4.6]} /><Model url={PHM('Barrel_01')} position={[ox - 3.5, 0, oz - 5.4]} rotationY={1} />
    <Model url={PHM('wooden_crate_01')} position={[ox + 3.6, 0, oz - 7.5]} rotationY={1.4} scale={1.2} /><Model url={PHM('wooden_crate_01')} position={[ox + 3.7, 0.41, oz - 7.5]} rotationY={1.6} scale={1.2} />
    <Model url={PHM('fire_hydrant')} position={[ox + 3.8, 0, oz - 2.2]} rotationY={-1.2} hide={/aged/i} />
    <Bicycle p={[ox + 4.05, 0, oz - 10.2]} yaw={Math.PI / 2} lean={0.17} color="#c9a12a" />
    {[-3.4, 3.4].map((x) => <Bollard key={x} p={[ox + x, 0, oz + 0.4]} />)}
    <Model url={PHM('planter_box_01')} position={[ox + 3.9, 0, oz - 14.2]} rotationY={Math.PI / 2} />
  </group>);
};
const AlleyWall: React.FC<{z0: number; z1: number; h: number; x: number; side: 1 | -1; material: THREE.Material; seed: number; holes?: [number, number][]}> = ({z0, z1, h, x, side, material, seed, holes = []}) => {
  const len = z1 - z0, cz = (z0 + z1) / 2, out: React.ReactNode[] = [];
  const n = Math.max(2, Math.floor(len / 2.2)), style = Math.floor(hash(seed * 4.1) * 4);
  for (let r = 0; r < 4; r++) for (let c = 0; c < n; c++) {
    const z = z0 + (c + 0.5) * (len / n), y = r === 0 ? 2.0 : 4.6 + (r - 1) * 2.6;
    if (y > h - 1.0) continue;
    if (r === 0 && holes.some(([a, b]) => z > a - 0.8 && z < b + 0.8)) continue;   // a shop front / lantern bracket owns the ground floor here
    out.push(<group key={`${r}_${c}`} position={[x + side * 0.02, y, z]} rotation={[0, side * Math.PI / 2, 0]}><Win style={style} seed={seed * 13 + r * 5 + c} lit={0.5} w={0.95} h={1.4} /></group>);
  }
  return (<group>
    <BoxT size={[6, h, len]} tile={2.6} position={[x - side * 3, h / 2, cz]} material={material} />
    <mesh position={[x + side * 0.15, 0.3, cz]} material={SILL} castShadow receiveShadow><boxGeometry args={[0.3, 0.06, len]} /></mesh>
    <mesh position={[x + side * 0.12, h / 2, z0 + 0.4]} material={mat({color: '#3a3f44', roughness: 0.5, metalness: 0.6})} castShadow><cylinderGeometry args={[0.06, 0.06, h, 12]} /></mesh>
    <mesh position={[x - side * 3, h + 0.15, cz]} material={STONE} castShadow><boxGeometry args={[6.2, 0.3, len]} /></mesh>
    {out}
  </group>);
};
