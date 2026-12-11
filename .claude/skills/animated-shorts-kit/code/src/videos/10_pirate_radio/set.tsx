// Short #10 set (Studio v3/v4): BBC office, MV Caroline on a stormy North Sea, cramped radio cabin. One location per shot (st.story.loc).
// Chunk 1 = sets, cast, frame 0, s01-s08. s09-s20 reuse these sets as placeholders (Chunks 2-3).
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {useMats, type Mats} from '../../engine/kits/grocery/store';
import {NoxbitPillHUD, makeThumbnail, SpeedLines, RadialStarburst, VolumetricSunbeam} from '../../engine/noxbit/NoxbitFX';
import {woodPlank, plasterWall, carpetPattern} from '../../engine/look/ProceduralMaterials';
import {StudioSky, SKY_PRESETS} from '../../engine/environment/StudioSky';
import {ContactAO, HangingLamp} from '../../engine/environment/AmbientLife';
import {NoxbitCat} from '../../engine/props/NoxbitCat';
import {stampSlamSfx, speedLinesSfx, popSfx, whooshSfx, type SfxCue} from '../../engine/audio/sfxSync';
import {THUMBNAIL, ANALOGY, SHOT_START, LIGHT_SHIFT, WORDS_REAL} from './timeline';
import {DemandSign, Bedroom, OpsRoom, Warship, Standoff, AnalogyVoid} from './sets2';
import {NavyBridge, Party} from './sets3';
import {OFFICE, DESK, RECORD, CABINET, BOOKCASE, QUOTA_P, SEA_Y, CAT_P, THUMB, CABIN, CONSOLE, SHELVES, SHELF, BULB, BUOY_P, BUREAU_P, CABIN_DJ_P, LOOP_CUT} from './layout';
import {B, Painted, text, toon, Vinyl, BannedPrint, Ocean, SeaSpray, Ship, Coast, Buoy} from './props';
import {PUNCH} from './takes';
import type {Stage} from './stage';

export const AUDIO: {voice: string | null; bed: string | null} = {voice: '10_pirate_radio/voice.wav', bed: '10_pirate_radio/bed.wav'};
const FISH_F = Math.round(WORDS_REAL.find((w) => w[0] === 'fish')![1] * 30);
export const SFX_EVENTS: SfxCue[] = [stampSlamSfx(PUNCH.hook), speedLinesSfx(PUNCH.hook), popSfx(FISH_F), stampSlamSfx(PUNCH.denied), popSfx(PUNCH.snap), stampSlamSfx(PUNCH.badge + 4), whooshSfx(LOOP_CUT)];
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
type V3 = [number, number, number];
const h01 = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

// ====================================================================================================================
// BBC office (enclosed: floor, 4 walls, ceiling)
// ====================================================================================================================
const Office: React.FC<{f: number; thumb: boolean; quota: boolean}> = ({f, thumb, quota}) => {
  // after "military action" the warm key drains out of the office
  const warm = 1 - 0.8 * Math.min(1, Math.max(0, (f - SHOT_START.s10) / 24));
  const {x0, x1, h, z0, z1} = OFFICE, w = x1 - x0, d = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  const wall = plasterWall(warm < 0.9 ? {colors: {base: '#4c5052', alt: '#55595b', dark: '#33373a', accent: '#484c4e', light: '#656a6c'}, seed: 31} : {colors: {base: '#7fa89a', alt: '#8ab3a5', dark: '#628579', accent: '#789f92', light: '#9cc2b4'}, seed: 31});
  const wains = woodPlank({colors: {base: '#6e3f2a', alt: '#7c4a32', dark: '#47261a', accent: '#8a5438', light: '#9a6446'}, turn: true, tile: 0.8, seed: 32});
  const floor = carpetPattern(warm < 0.9 ? {colors: {base: '#3a2c30', alt: '#443438', dark: '#261c20', accent: '#7a6a48', light: '#54444a'}, seed: 33} : {colors: {base: '#7a2630', alt: '#8c303a', dark: '#561a22', accent: '#c9a24a', light: '#a04a50'}, seed: 33});
  const [dx, , dz] = DESK.p, [dw, dh, dd] = DESK.size, hit = PUNCH.hook;
  // the stamp is in the bureaucrat's hand (stage.ts slam()); the print appears on the hit. Frame 0 = just struck, print down.
  const printed = thumb || f >= hit;
  return (<group>
    <B m={floor} p={[mx, -0.05, mz]} s={[w, 0.1, d]} shadow={false} />
    <B m={plasterWall()} p={[mx, h + 0.05, mz]} s={[w, 0.1, d]} shadow={false} />
    <B m={wall} p={[mx, h / 2, z0 - 0.05]} s={[w, h, 0.1]} shadow={false} />
    <B m={wall} p={[mx, h / 2, z1 + 0.05]} s={[w, h, 0.1]} shadow={false} />
    <B m={wall} p={[x0 - 0.05, h / 2, mz]} s={[0.1, h, d]} shadow={false} />
    <B m={wall} p={[x1 + 0.05, h / 2, mz]} s={[0.1, h, d]} shadow={false} />
    <B m={wains} p={[mx, 0.36, z0 + 0.02]} s={[w, 0.72, 0.05]} />
    <B m={toon('#c9a24a')} p={[mx, 0.74, z0 + 0.03]} s={[w, 0.05, 0.06]} />
    {/* tall window with a grey London skyline */}
    <group position={[-29.1, 1.5, z0 + 0.04]}>
      <Painted k="london" w={256} h={384} size={[0.9, 1.35]} draw={(g) => {
        const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#bfe0ff'); gr.addColorStop(1, '#fff1d0'); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
        g.fillStyle = '#5a6c8c'; for (let i = 0; i < 8; i++) g.fillRect(i * 34, 280 - h01(i) * 70, 30, 140);
        g.fillRect(150, 90, 34, 300); g.beginPath(); g.moveTo(150, 92); g.lineTo(167, 40); g.lineTo(184, 92); g.fill(); g.fillStyle = '#fff4cf'; g.beginPath(); g.arc(167, 118, 12, 0, 7); g.fill();
      }} />
      {[[0, 0.7, 1.02, 0.07], [0, -0.7, 1.02, 0.07], [0, 0, 0.92, 0.035]].map(([x, y, ww, hh], i) => <B key={i} m={wains} p={[x, y, 0.02]} s={[ww, hh, 0.05]} />)}
      {[-0.48, 0, 0.48].map((x) => <B key={x} m={wains} p={[x, 0, 0.02]} s={[x ? 0.07 : 0.035, 1.46, 0.05]} />)}
    </group>
    {/* B.B.C. plaque */}
    <group position={[-30.55, 1.72, z0 + 0.05]}>
      <B m={toon('#c9a24a')} p={[0, 0, 0]} s={[0.96, 0.46, 0.04]} />
      <Painted k="bbc" w={512} h={230} size={[0.88, 0.395]} p={[0, 0, 0.024]} draw={(g) => { g.fillStyle = '#14243f'; g.fillRect(0, 0, 512, 230); text(g, 'B.B.C.', 256, 90, 108, '#fff4cf'); text(g, 'PROGRAMME STANDARDS', 256, 180, 34, '#e6c46a'); }} />
    </group>
    {/* filing cabinet + bookcase, standing on the floor */}
    <group>
      <B m={toon('#58705f')} p={[CABINET.p[0], CABINET.size[1] / 2, CABINET.p[2]]} s={CABINET.size} />
      {[0.25, 0.6, 0.95].map((y) => <B key={y} m={toon('#c9a24a')} p={[CABINET.p[0], y, CABINET.p[2] + CABINET.size[2] / 2 + 0.012]} s={[0.2, 0.035, 0.02]} />)}
      <ContactAO position={CABINET.p} size={[CABINET.size[0], CABINET.size[2]]} />
      <B m={wains} p={[BOOKCASE.p[0], BOOKCASE.size[1] / 2, BOOKCASE.p[2]]} s={BOOKCASE.size} />
      {[0.2, 0.65, 1.1].map((y, r) => Array.from({length: 11}, (_, i) => <B key={`${r}_${i}`} m={toon(['#a8443a', '#2f5a7a', '#c9a24a', '#3f7a46', '#6b2f6e'][(i + r) % 5])} p={[BOOKCASE.p[0] - 0.5 + i * 0.1, y + 0.13, BOOKCASE.p[2] + BOOKCASE.size[2] / 2 + 0.01]} s={[0.075, 0.24 + 0.08 * h01(i + r * 11), 0.04]} />))}
      <ContactAO position={BOOKCASE.p} size={[BOOKCASE.size[0], BOOKCASE.size[2]]} />
    </group>
    {/* desk: top + 4 legs flush on the floor */}
    <B m={woodPlank({seed: 35, tile: 0.7})} p={[dx, dh - 0.035, dz]} s={[dw, 0.07, dd]} />
    {[-1, 1].map((sx) => [-1, 1].map((sz) => <B key={`${sx}${sz}`} m={wains} p={[dx + sx * (dw / 2 - 0.08), (dh - 0.07) / 2, dz + sz * (dd / 2 - 0.07)]} s={[0.09, dh - 0.07, 0.09]} />))}
    <B m={wains} p={[dx, dh - 0.14, dz - dd / 2 + 0.05]} s={[dw - 0.2, 0.14, 0.03]} />
    <ContactAO position={DESK.p} size={[dw, dd]} />
    {/* desk dressing: record sleeves, ink pad */}
    {[0, 1, 2].map((i) => <B key={i} m={toon(['#2f8fbf', '#e0452e', '#f2b632'][i])} p={[dx - 0.52, dh + 0.014 + i * 0.026, dz]} r={[0, 0.25 - i * 0.22, 0]} s={[0.36, 0.024, 0.36]} />)}
    <B m={toon('#14141a')} p={[dx + 0.55, dh + 0.02, dz + 0.05]} s={[0.24, 0.04, 0.17]} />
    <B m={toon('#c4141c')} p={[dx + 0.55, dh + 0.045, dz + 0.05]} s={[0.2, 0.012, 0.13]} />
    {/* THE record, leaning toward the camera on a little stand, and the BANNED print */}
    <B m={wains} p={[RECORD.p[0], dh + 0.03, RECORD.p[2] - 0.1]} s={[0.3, 0.06, 0.12]} />
    <group position={RECORD.p} rotation={[RECORD.tilt, 0, 0]}>
      <Vinyl r={RECORD.r} />
      {printed && <group position={[-0.13, 0.02, 0.034]} rotation={[0, 0, 0.14]}><BannedPrint w={0.56} /></group>}
    </group>
    <RadialStarburst position={[RECORD.p[0], RECORD.p[1] + 0.12, RECORD.p[2]]} revealFrame={thumb ? -20 : hit} hideFrame={thumb ? 1 : hit + 26} style="comic" radius={0.75} behind={0.9} frame={thumb ? 0 : f} />
    {/* quota board on a grounded easel (s02) */}
    {quota && <group position={[QUOTA_P[0], 0, QUOTA_P[2]]}>
      {[-0.3, 0.3].map((x) => <B key={x} m={wains} p={[x, 0.45, -0.03]} s={[0.05, 0.9, 0.05]} r={[0, 0, x * 0.18]} />)}
      <B m={wains} p={[0, QUOTA_P[1], 0]} s={[0.86, 0.68, 0.05]} />
      <Painted k="quota" w={640} h={500} size={[0.8, 0.62]} p={[0, QUOTA_P[1], 0.03]} draw={(g) => {
        g.fillStyle = '#fff6dc'; g.fillRect(0, 0, 640, 500); text(g, 'POP: UNDER', 320, 80, 82, '#14243f'); text(g, '1 HOUR', 320, 252, 150, '#c4141c'); text(g, 'A DAY', 320, 412, 82, '#14243f');
      }} />
      <ContactAO position={[0, 0, 0]} size={[0.7, 0.2]} />
    </group>}
    <VolumetricSunbeam from={[-28.6, 2.35, 6.4]} to={[-30.4, 0, 8.8]} width={0.35} spread={1.2} pool={false} frame={f} intensity={0.5 * warm} />
    {/* high-contrast key on the record + toon rim from behind (cyan) and the side (amber) */}
    <pointLight position={[-29.2, 2.0, 10.2]} color={warm < 0.9 ? '#b8c8dc' : '#fff0d2'} intensity={7 * (0.4 + 0.6 * warm)} distance={7} decay={1.4} />
    <pointLight position={[BUREAU_P[0] - 0.9, 1.7, BUREAU_P[2] - 0.8]} color="#38bdf8" intensity={7 * (0.35 + 0.65 * warm)} distance={4} decay={1.5} />
    <pointLight position={[BUREAU_P[0] + 1.0, 1.5, BUREAU_P[2] - 0.6]} color="#ffb35c" intensity={5 * warm} distance={4} decay={1.5} />
  </group>);
};

// ====================================================================================================================
// stormy North Sea + MV Caroline
// ====================================================================================================================
const Sea: React.FC<{f: number; buoy: boolean}> = ({f, buoy}) => (<group>
  <Ocean f={f} />
  <Coast />
  <Ship f={f} />
  <SeaSpray f={f} />
  {buoy && <Buoy p={BUOY_P} f={f} />}
  <pointLight position={[3, 3.5, 12]} color="#ffdfa8" intensity={14} distance={14} decay={1.3} />
</group>);

// ====================================================================================================================
// radio cabin (enclosed: floor, 4 walls, ceiling)
// ====================================================================================================================
const SLEEVES = ['#c4432c', '#2f8fbf', '#f2b632', '#3f7a46', '#8a4a9a', '#e9e4d6', '#1f2a44'];
const RecordShelf: React.FC<{x: number; w: number; seed: number}> = ({x, w, seed}) => {
  const {z, h, d} = SHELF, m = woodPlank({colors: {base: '#6a4a30', alt: '#76543a', dark: '#40291a', accent: '#82603e', light: '#946e4a'}, tile: 0.7, seed: 41}), n = Math.floor(w / 0.062) - 1;
  return (<group position={[x, 0, z]}>
    {[-w / 2, w / 2].map((s) => <B key={s} m={m} p={[s, h / 2, 0]} s={[0.05, h, d]} />)}
    {[0.03, 0.46, 0.89, 1.32, h].map((y) => <B key={y} m={m} p={[0, y, 0]} s={[w, 0.05, d]} />)}
    {[0.055, 0.485, 0.915, 1.345].map((y, r) => Array.from({length: n}, (_, i) => <B key={`${r}_${i}`} m={toon(SLEEVES[Math.floor(h01(seed + r * 31 + i) * SLEEVES.length)])}
      p={[-w / 2 + 0.07 + i * 0.062, y + 0.17, 0.02]} r={[0, 0, h01(seed + i + r) > 0.86 ? -0.14 : 0]} s={[0.044, 0.33, d - 0.08]} />))}
    <ContactAO position={[0, 0, 0]} size={[w, d]} />
  </group>);
};
const RadioCabin: React.FC<{f: number}> = ({f}) => {
  const {x0, x1, h, z0, z1} = CABIN, w = x1 - x0, d = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  const planks = woodPlank({colors: {base: '#8a6244', alt: '#79543a', dark: '#4c3222', accent: '#9a7250', light: '#ac8460'}, turn: true, tile: 0.9, seed: 43});
  const floor = woodPlank({colors: {base: '#5e4230', alt: '#6a4c38', dark: '#38261a', accent: '#745640', light: '#86664c'}, seed: 44});
  const beam = woodPlank({colors: {base: '#4a3020', alt: '#563828', dark: '#2c1a10', accent: '#604030', light: '#6e4c38'}, seed: 45});
  const [cx, , cz] = CONSOLE.p, [cw, ch, cd] = CONSOLE.size, roll = Math.sin(f / 22);
  const front = cz + cd / 2;
  return (<group>
    <B m={floor} p={[mx, -0.05, mz]} s={[w, 0.1, d]} shadow={false} />
    <B m={planks} p={[mx, h + 0.05, mz]} s={[w, 0.1, d]} shadow={false} />
    <B m={planks} p={[mx, h / 2, z0 - 0.05]} s={[w, h, 0.1]} shadow={false} />
    <B m={planks} p={[mx, h / 2, z1 + 0.05]} s={[w, h, 0.1]} shadow={false} />
    <B m={planks} p={[x0 - 0.05, h / 2, mz]} s={[0.1, h, d]} shadow={false} />
    <B m={planks} p={[x1 + 0.05, h / 2, mz]} s={[0.1, h, d]} shadow={false} />
    {[6.9, 8.3, 9.7].map((z) => <B key={z} m={beam} p={[mx, h - 0.06, z]} s={[w, 0.12, 0.14]} />)}
    {SHELVES.map((s, i) => <RecordShelf key={i} x={s.x} w={s.w} seed={50 + i * 7} />)}
    {/* porthole: storm sea rocking outside */}
    <group position={[29.7, 1.5, z0 + 0.03]}>
      <mesh><circleGeometry args={[0.36, 32]} /><meshBasicMaterial color="#8d9aa6" toneMapped={false} /></mesh>
      <group rotation={[0, 0, roll * 0.16]}>
        <mesh position={[0, -0.06, 0.004]}><circleGeometry args={[0.3, 32, Math.PI, Math.PI]} /><meshBasicMaterial color="#22334a" toneMapped={false} /></mesh>
        {[-0.2, -0.04, 0.14].map((x, i) => <mesh key={i} position={[x, -0.06 + 0.025 * Math.sin(f / 8 + i * 2), 0.007]}><circleGeometry args={[0.09, 12, 0, Math.PI]} /><meshBasicMaterial color={i === 1 ? '#e8eef0' : '#31455c'} toneMapped={false} /></mesh>)}
      </group>
      <mesh position={[0, 0, 0.02]}><torusGeometry args={[0.37, 0.055, 12, 40]} /><meshStandardMaterial color="#c9a24a" roughness={0.28} metalness={0.7} /></mesh>
    </group>
    {/* ON AIR lamp */}
    <group position={[30.65, 1.82, z0 + 0.06]}>
      <B m={toon('#15171c')} p={[0, 0, 0]} s={[0.66, 0.26, 0.08]} />
      <Painted k="onair" w={384} h={140} size={[0.6, 0.22]} p={[0, 0, 0.044]} draw={(g) => { g.fillStyle = '#e0231c'; g.fillRect(0, 0, 384, 140); text(g, 'ON AIR', 192, 74, 82, '#fff4e0'); }} />
    </group>
    {/* tube amplifier console: cabinet on the floor, VU meters, knobs, glowing valves */}
    <B m={woodPlank({colors: {base: '#7a4a2c', alt: '#885636', dark: '#4e2c18', accent: '#966440', light: '#a8764e'}, seed: 46, tile: 0.7})} p={[cx, ch / 2, cz]} s={CONSOLE.size} />
    <B m={toon('#2b3440')} p={[cx, ch - 0.16, front + 0.012]} s={[cw - 0.14, 0.26, 0.025]} />
    {[-0.82, -0.46].map((x, i) => <group key={x} position={[cx + x, ch - 0.14, front + 0.03]}>
      <mesh><planeGeometry args={[0.26, 0.16]} /><meshBasicMaterial color="#ffe8b0" toneMapped={false} /></mesh>
      <group position={[0, -0.06, 0.004]} rotation={[0, 0, 0.5 * Math.sin(f / (3.1 + i) + i * 2) * Math.sin(f / 11)]}><mesh position={[0, 0.06, 0]}><boxGeometry args={[0.008, 0.12, 0.002]} /><meshBasicMaterial color="#b3141c" /></mesh></group>
    </group>)}
    {[-0.1, 0.12, 0.34, 0.56, 0.78].map((x) => <mesh key={x} position={[cx + x, ch - 0.16, front + 0.04]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.05, 0.05, 14]} /><meshStandardMaterial color="#e9e4d6" roughness={0.3} metalness={0.4} /></mesh>)}
    {[0.76, 0.9, 1.04].map((x, i) => <group key={x} position={[cx + x, ch, cz - 0.1]}>
      <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.045, 0.05, 0.06, 12]} /><meshStandardMaterial color="#15171c" /></mesh>
      <mesh position={[0, 0.13, 0]}><capsuleGeometry args={[0.038, 0.08, 4, 10]} /><meshBasicMaterial color="#ffb04a" transparent opacity={0.75 + 0.2 * Math.sin(f / 4 + i * 2)} toneMapped={false} /></mesh>
    </group>)}
    {/* turntable with a spinning record + microphone */}
    <B m={toon('#15171c')} p={[cx - 0.62, ch + 0.035, cz]} s={[0.56, 0.07, 0.44]} />
    <group position={[cx - 0.65, ch + 0.082, cz]} rotation={[-Math.PI / 2, 0, 0]}><group rotation={[0, 0, -f * 0.26]}><Vinyl r={0.19} /><mesh position={[0.11, 0, 0.02]}><circleGeometry args={[0.022, 8]} /><meshBasicMaterial color="#ffffff" /></mesh></group></group>
    <mesh position={[cx - 0.2, ch + 0.2, cz + 0.12]}><cylinderGeometry args={[0.012, 0.012, 0.4, 8]} /><meshStandardMaterial color="#c8ccd4" metalness={0.8} roughness={0.25} /></mesh>
    <mesh position={[cx - 0.2, ch + 0.44, cz + 0.12]} castShadow><capsuleGeometry args={[0.055, 0.07, 6, 14]} /><meshStandardMaterial color="#c8ccd4" metalness={0.75} roughness={0.28} /></mesh>
    <ContactAO position={CONSOLE.p} size={[cw, cd]} />
    <HangingLamp frame={f} position={BULB.p} length={BULB.length} shade="#33503f" light={9} amp={0.16} />
    <pointLight position={[CABIN_DJ_P[0] + 0.9, 1.6, CABIN_DJ_P[2] + 1.4]} color="#ffdfa8" intensity={4} distance={5} decay={1.4} />
    <pointLight position={[28.2, 1.6, 8.4]} color="#38bdf8" intensity={4} distance={4.5} decay={1.5} />
  </group>);
};

/** hidden Dark Blue Cat with headphones, sitting on the console (s08 only) */
const BlueCat: React.FC<{f: number}> = ({f}) => (<>
  <NoxbitCat position={CAT_P} rotationY={0.1} scale={0.7} frame={f} />
  <group position={CAT_P} rotation={[0, 0.1, 0]} scale={0.7}>
    <group position={[0, 0.315, 0.03]}>
      <mesh><torusGeometry args={[0.14, 0.014, 10, 32, Math.PI]} /><meshStandardMaterial color="#15171c" roughness={0.35} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 0.042, 20]} /><meshStandardMaterial color="#d2453a" roughness={0.3} /></mesh>)}
    </group>
  </group>
</>);

/** overcast storm: grey-green slate, heavy dark clouds (the full grade adds saturation, so these are near-neutral) */
const STORM = {...SKY_PRESETS.tension, top: '#262b30', horizon: '#8d9894', bottom: '#303a3c', sun: '#dfe6e4', sunGlow: 0.25, cloud: '#737b80', cloudShadow: '#2f353a', cloudRim: '#cfd8d8', rimI: 0.4};
const TH = makeThumbnail({...THUMB, badge: THUMBNAIL.headline});
/** after "military action": heavy gunmetal slate */
const GUNMETAL = {...STORM, top: '#12171f', horizon: '#56626e', bottom: '#18222c', sun: '#aebccb', sunGlow: 0.12, cloud: '#46505c', cloudShadow: '#171c24', cloudRim: '#8fa4ba'};
/** the party wins: the storm breaks into a warm evening */
const VICTORY = {...STORM, top: '#24406e', horizon: '#f0b27a', bottom: '#2c3a52', sun: '#ffd49a', sunGlow: 0.7, cloud: '#b98f96', cloudShadow: '#4a4668', cloudRim: '#ffd9a0'};
const SKY = [{at: 0, preset: STORM}, {at: LIGHT_SHIFT.frame, preset: GUNMETAL}, {at: SHOT_START.s18, preset: VICTORY}];

export const SetBefore: React.FC<P> = ({f, st, cam}) => {
  const {loc, thumb, quota, buoy, demand, warship, party, gunEl} = st.story;
  return (<>
    {(loc === 'sea' || loc === 'standoff' || loc === 'navy') && <StudioSky frame={f} cam={cam} shift={SKY} ramp={24} clouds={{count: 36}} motes={false} />}
    {loc === 'sea' && <Sea f={f} buoy={!!buoy} />}
    {warship && <Warship p={[-9, SEA_Y, -13]} ry={0.35} f={f} />}
    {loc === 'standoff' && <Standoff f={f} />}
    {loc === 'navy' && <NavyBridge f={f} el={gunEl!} />}
    {party && <Party f={f} />}
    {/* thumb = frame 0 and the s20 loop landing: both draw the office at clock 0 */}
    {loc === 'office' && <Office f={thumb ? 0 : f} thumb={!!thumb} quota={!!quota} />}
    {demand && <DemandSign />}
    {loc === 'cabin' && <RadioCabin f={f} />}
    {loc === 'bedroom' && <Bedroom f={f} />}
    {loc === 'ops' && <OpsRoom f={f} />}
    {loc === 'void' && <AnalogyVoid f={f} popAt={FISH_F} />}
    {thumb && <TH.Scene frame={0} />}
    {st.story.cat && <BlueCat f={f} />}
  </>);
};
export const SetAfter: React.FC<P> = () => null;

/** s19 graphic beat: the final score, slammed on like a stamp */
const Score: React.FC<{d: number; width: number; height: number}> = ({d, width, height}) => {
  if (d < 0) return null;
  const k = d < 4 ? 2 - (d / 4) ** 2 : 1 + 0.05 * Math.max(0, 1 - (d - 4) / 5);
  const row = (label: string, n: string, col: string) => (<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: width * 0.04}}>
    <span style={{fontSize: width * 0.058, color: '#f4f7ff'}}>{label}</span><span style={{fontSize: width * 0.13, lineHeight: 1.05, color: col}}>{n}</span>
  </div>);
  return (<div style={{position: 'absolute', left: width * 0.06, width: width * 0.77, top: height * 0.13}}>
    <div style={{transform: `rotate(-4deg) scale(${k})`, opacity: Math.min(1, 0.3 + d / 4), background: '#0b1630', border: `${width * 0.014}px solid #38bdf8`, borderRadius: width * 0.035,
      boxShadow: `0 ${width * 0.015}px ${width * 0.04}px rgba(0,0,0,.6)`, padding: `${width * 0.015}px ${width * 0.045}px`, font: '900 10px "Arial Black", Impact, sans-serif'}}>
      {row('INTERNATIONAL WATERS', '1', '#ffbe55')}
      <div style={{height: width * 0.008, background: '#38bdf8', opacity: 0.5}} />
      {row('NAVY', '0', '#ff6b6b')}
    </div>
  </div>);
};
/** the DENIED rubber-stamp hit of the analogy */
const Denied: React.FC<{d: number; width: number; height: number}> = ({d, width, height}) => {
  if (d < 0) return null;
  const k = d < 4 ? 2.2 - 1.2 * (d / 4) ** 2 : 1 + 0.06 * Math.max(0, 1 - (d - 4) / 5);
  return (<div style={{position: 'absolute', left: 0, width: width * 0.94, top: height * 0.19, display: 'flex', justifyContent: 'center'}}>
    <div style={{transform: `rotate(-11deg) scale(${k})`, opacity: Math.min(1, 0.3 + d / 4), border: `${width * 0.018}px solid #d3121c`, borderRadius: width * 0.025,
      background: 'rgba(255,244,230,0.95)', color: '#d3121c', font: `900 ${width * 0.15}px "Arial Black", Impact, sans-serif`, padding: `0 ${width * 0.035}px`}}>DENIED</div>
  </div>);
};

export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, rt, width, height}) => {
  const real = Math.round(rt * 30);
  return (<AbsoluteFill style={{pointerEvents: 'none'}}>
    {f >= ANALOGY.from && f < ANALOGY.to && <Denied d={real - PUNCH.denied} width={width} height={height} />}
    <TH.Badge f={f} width={width} />
    {f >= SHOT_START.s19 && f < LOOP_CUT && <Score d={real - PUNCH.badge} width={width} height={height} />}
    <SpeedLines startFrame={PUNCH.hook} endFrame={PUNCH.hook + 16} tone="light" flash frame={real} />
    {f >= SHOT_START.s04 && f < SHOT_START.s05 && <NoxbitPillHUD label="168 FT MAST" state="active" enterFrame={SHOT_START.s04 + 8} exitFrame={SHOT_START.s05} accent="cyan" frame={f} />}
    {f >= ANALOGY.from && f < ANALOGY.to && <NoxbitPillHUD label="IT'S LIKE..." state="active" enterFrame={ANALOGY.from} exitFrame={ANALOGY.to} accent="cyan" frame={f} />}
  </AbsoluteFill>);
};
