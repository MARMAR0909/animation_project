// ENGINE noxbit/reuseSkins: STUDIO V3 Chunk 4 retrofit of the shared Reuse Sets (ENVIRONMENTS).
// Every shared set component takes an optional `v3` prop. Default false = the original flat-painted look, so Shorts #1-#7 render unchanged.
// `v3` swaps the set's flat walls / floors / ceilings / wood for ProceduralMaterials and adds VolumetricSunbeam shafts where the room has a light source.
//   <BankLobby v3 />  <MintHall v3 />  <FirstClassCabin v3 />  (03_dollar_coin/sets.tsx)
//   <SetA v3 /> ATM street   <SetB v3 /> pub   <SetC v3 /> penthouse   <SetD v3 /> interview room   (04_atm_glitch/sets.tsx)
//   <Cabin v3 />  <AirlineHQ v3 /> office / HQ (+ gate / war / counter flags)   (06_infinite_ticket/sets.tsx)
// Materials are cached by ProceduralMaterials (safe to call in render, never mutate them). Pure functions of the frame; no clocks.
import React from 'react';
import * as THREE from 'three';
import {brickWall, woodPlank, metalRivet, cobblestone, carpetPattern, plasterWall} from '../look/ProceduralMaterials';
import {VolumetricSunbeam} from './comicfx';
import type {EnvId} from './environments';
import type {V3} from '../core/clock';

export type SkinSlot = 'floor' | 'wall' | 'wainscot' | 'ceil' | 'wood' | 'woodV' | 'metal' | 'rug' | 'pave' | 'brick' | 'roof';
type Mk = () => THREE.Material;

// palettes sit a little below their on-screen look (the full grade adds ~1.3x mid saturation, see ProceduralMaterials)
const darkWood = {base: '#5e3320', alt: '#6e3b22', dark: '#24120a', accent: '#4a2616', light: '#8d5a3a'};
const walnut = {base: '#4a2e1e', alt: '#51321f', dark: '#1e120a', accent: '#3c2316', light: '#6a4630'};
const cream = {base: '#e6d9bc', alt: '#d9caa8', dark: '#9c8a6a', accent: '#cdb990', light: '#f2eadb'};

export const V3_SKIN: Partial<Record<EnvId, Partial<Record<SkinSlot, Mk>>>> = {
  bank: {
    wall: () => plasterWall({colors: cream, seed: 11}),
    wainscot: () => woodPlank({turn: true, colors: darkWood, gloss: 0.25}),
    ceil: () => plasterWall({colors: {base: '#e6dcc2'}, seed: 12, bump: 0.5}),
    wood: () => woodPlank({colors: darkWood}),
  },
  mint: {
    wall: () => brickWall({tile: 2.4, seed: 21, colors: {base: '#cfc4ad', alt: '#c4b89f', dark: '#9a8d74', accent: '#d8cdb6', light: '#e6dcc8'}}),   // big limestone ashlar
    ceil: () => plasterWall({colors: {base: '#e9dfc6'}, seed: 22, bump: 0.5}),
    wood: () => woodPlank({colors: {base: '#8d4a2a', alt: '#9a5532', dark: '#3a1c0e', accent: '#6e3a20', light: '#b8784a'}}),
    woodV: () => woodPlank({turn: true, seed: 23, colors: {base: '#b98a4e', alt: '#c49558', dark: '#5a3a18', accent: '#a07440', light: '#d8b07a'}}),   // crates
    rug: () => carpetPattern({colors: {base: '#a8353a', alt: '#1e3a5f'}, seed: 24}),
  },
  cabin: {
    floor: () => carpetPattern({tile: 0.8, seed: 31, colors: {base: '#2a3556', alt: '#6e5d4c', dark: '#1a2238', accent: '#b8955a'}}),
    wall: () => plasterWall({colors: {base: '#d8c9a6', alt: '#cbb994', light: '#e6dac0'}, seed: 32, bump: 0.4}),
    wainscot: () => woodPlank({turn: true, colors: {base: '#8a6c44', alt: '#9a7a4e', dark: '#3a2a16', accent: '#76593a', light: '#b8975f'}, gloss: 0.3}),   // dado
    ceil: () => plasterWall({colors: {base: '#e2d6b8'}, seed: 33, bump: 0.4}),
  },
  atm: {
    pave: () => cobblestone({seed: 41, colors: {base: '#5f5f6c', alt: '#6c6c7a', dark: '#2a2a33', accent: '#4a5340', light: '#7c7c8a'}}),
    brick: () => brickWall({seed: 42, colors: {base: '#6a3b32', alt: '#5e352d', dark: '#3a201b', accent: '#7a4a3c'}}),
    wall: () => metalRivet({seed: 43, colors: {base: '#2f5a63', alt: '#376a74', dark: '#16292d', accent: '#4a3a2a', light: '#7fa8b0'}}),
    roof: () => metalRivet({seed: 44, colors: {base: '#23262e', alt: '#2b2f38', dark: '#101216', light: '#4a4f5a'}}),
  },
  pub: {
    floor: () => woodPlank({seed: 51, colors: {base: '#6b4326', alt: '#7a4c2c', dark: '#24140a', accent: '#5a3820', light: '#9a6a40'}}),
    wall: () => brickWall({seed: 52, colors: {base: '#7a4434', alt: '#6c3c2e', dark: '#3a1f18', accent: '#8a5440', light: '#b8a890'}}),
    ceil: () => woodPlank({seed: 53, colors: darkWood}),
    woodV: () => woodPlank({turn: true, seed: 54, colors: darkWood, gloss: 0.3}),   // bar front
  },
  penthouse: {
    wall: () => woodPlank({turn: true, seed: 61, colors: walnut, gloss: 0.35}),
    ceil: () => plasterWall({colors: {base: '#bdb4a6', alt: '#b2a998'}, seed: 62, bump: 0.4}),
    rug: () => carpetPattern({seed: 63, colors: {base: '#2c3a4a', alt: '#3b4a5c', dark: '#1a2430', accent: '#c9a24a'}}),
  },
  interview: {
    wall: () => plasterWall({seed: 71, colors: {base: '#8a9b90', alt: '#7f9086', dark: '#5f7066', accent: '#93a398', light: '#a9b8ad'}}),
    floor: () => plasterWall({tile: 3, seed: 72, bump: 0.6, colors: {base: '#6a6e72', alt: '#62666a', dark: '#44484c', accent: '#74787c', light: '#84888c'}}),   // poured concrete
    metal: () => metalRivet({seed: 73, colors: {base: '#4a5350', alt: '#525c58', dark: '#22282a'}}),
  },
  hq: {
    wall: () => plasterWall({colors: {base: '#cdbb94', alt: '#c2ae86', dark: '#8a7652', accent: '#d6c6a0', light: '#e6dabc'}, seed: 81}),
    wainscot: () => woodPlank({turn: true, colors: darkWood, gloss: 0.25}),
    floor: () => woodPlank({seed: 82, colors: {base: '#7a4e2c', alt: '#8a5a34', dark: '#2a180c', accent: '#6a4024', light: '#a87850'}, gloss: 0.3}),   // office parquet
    ceil: () => plasterWall({colors: {base: '#cfc2a2'}, seed: 83, bump: 0.4}),
    metal: () => metalRivet({seed: 84, colors: {base: '#7d8794', alt: '#86909c'}}),
    wood: () => woodPlank({seed: 85, colors: darkWood, gloss: 0.3}),
  },
  gate: {
    wall: () => plasterWall({colors: {base: '#c9d2dc', alt: '#bcc6d2', dark: '#7a8696', accent: '#d4dce6', light: '#e8eef4'}, seed: 91}),
    wainscot: () => metalRivet({turn: true, seed: 92, colors: {base: '#3d5478', alt: '#44608a', dark: '#1a2438'}}),
    floor: () => carpetPattern({seed: 93, colors: {base: '#2f3f66', alt: '#263456', dark: '#1a2238', accent: '#c9a24a'}}),
    ceil: () => plasterWall({colors: {base: '#cfd6de'}, seed: 94, bump: 0.4}),
  },
};
/** the War-room variant of the HQ (06 AirlineHQ war): cool panels + slate carpet */
const WAR: Partial<Record<SkinSlot, Mk>> = {
  wall: () => plasterWall({colors: {base: '#b9c6da', alt: '#aebbd0', dark: '#6a7890'}, seed: 86}),
  floor: () => carpetPattern({seed: 87, colors: {base: '#39445c', alt: '#46526c', dark: '#262e40', accent: '#8fa6c8'}}),
};

/** material for `slot` of set `env`: the procedural one when `on`, else (or when the set has no such slot) the set's own legacy material */
export function skin(env: EnvId | 'hqWar', on: boolean | undefined, slot: SkinSlot, legacy: THREE.Material): THREE.Material {
  if (!on) return legacy;
  const mk = env === 'hqWar' ? (WAR[slot] ?? V3_SKIN.hq?.[slot]) : V3_SKIN[env]?.[slot];
  return mk ? mk() : legacy;
}

// ==================================================================================================================== sunbeams
/** one shaft: source window `from` (+ an optional glowing pane drawn there, size [w, h], yaw ry), aimed at `to`. Coordinates = the set's ORIGINAL world metres. */
export type BeamSpec = {from: V3; to: V3; width?: number; spread?: number; color?: string; intensity?: number; pool?: boolean; motes?: number; pane?: {size: [number, number]; ry: number}};
const paneM = new Map<string, THREE.MeshBasicMaterial>();
const pane = (c: string) => paneM.get(c) ?? (paneM.set(c, new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(1.6), toneMapped: true})), paneM.get(c)!);
const unitPlane = new THREE.PlaneGeometry(1, 1);

export const V3_BEAMS: Partial<Record<EnvId, BeamSpec[]>> = {
  // bank: a high clerestory window in the left wall between the two columns, one shaft onto the queue line
  // STUDIO V3.1: hotter, warmer shaft (was intensity 0.45, default colour) for more warm-vs-cool contrast against the slate fill
  bank: [{from: [6.95, 2.9, -18.0], to: [9.9, 0, -17.2], width: 1.0, spread: 1.6, color: '#ffd28a', intensity: 0.65, pool: true, motes: 70, pane: {size: [1.1, 0.75], ry: Math.PI / 2}}],
  // mint: high windows in both side walls, crossing shafts over the shipping tables
  mint: [
    {from: [-5.45, 3.4, -56.8], to: [-2.2, 0, -55.8], width: 1.1, spread: 1.6, intensity: 0.42, pool: true, pane: {size: [1.2, 0.8], ry: Math.PI / 2}},
    {from: [5.45, 3.4, -54.4], to: [2.0, 0, -55.0], width: 1.1, spread: 1.6, intensity: 0.38, pool: true, pane: {size: [1.2, 0.8], ry: -Math.PI / 2}},
  ],
  // atm: the streetlamp throws an amber cone onto the wet pavement
  atm: [{from: [-27.6, 4.75, 8.2], to: [-27.9, 0, 8.4], width: 0.45, spread: 3.2, color: '#ffb765', intensity: 0.5, pool: true, motes: 50}],
  // interview room: the cone lamp over the steel table
  interview: [{from: [33, 1.82, 4.4], to: [33, 0.77, 4.4], width: 0.22, spread: 3.6, color: '#ffdcae', intensity: 0.45, motes: 40}],
  // office / HQ: sun through the two apron windows onto the parquet (06 AirlineHQ; cx 12.2, back wall z 2)
  hq: [
    {from: [10.0, 1.62, 2.06], to: [10.6, 0, 4.9], width: 1.0, spread: 1.4, intensity: 0.4, pool: true},
    {from: [14.4, 1.62, 2.06], to: [15.0, 0, 4.9], width: 1.0, spread: 1.4, intensity: 0.4, pool: true},
  ],
};
// gate / counter / war rooms are the same AirlineHQ component slid along x by a parent <group>: they reuse the hq shafts (drawn inside the component).

/** draws the shafts (and their window panes) of one set; put it INSIDE the set component so its <group position> offset applies.
 *  `beams` overrides the table (the curved cabin computes its own from the window geometry); `shift` moves the table entries (a re-used set slid elsewhere). */
export const ReuseSunbeams: React.FC<{env?: EnvId; beams?: BeamSpec[]; shift?: V3; frame?: number}> = ({env, beams, shift = [0, 0, 0], frame}) => {
  const list = beams ?? (env ? V3_BEAMS[env] : undefined) ?? [];
  const sh = (p: V3): V3 => [p[0] + shift[0], p[1] + shift[1], p[2] + shift[2]];
  return (<>{list.map((b, i) => (<React.Fragment key={i}>
    {b.pane && <mesh geometry={unitPlane} material={pane(b.color ?? '#ffe6b8')} position={sh(b.from)} rotation={[0, b.pane.ry, 0]} scale={[b.pane.size[0], b.pane.size[1], 1]} />}
    <VolumetricSunbeam from={sh(b.from)} to={sh(b.to)} width={b.width} spread={b.spread} color={b.color} intensity={b.intensity} pool={b.pool} motes={b.motes} seed={7 + i * 13} frame={frame} />
  </React.Fragment>))}</>);
};
