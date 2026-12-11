// Short #10 Chunk 3 sets (s17-s19): the admiral's own bridge behind the buoy line, and the rock party on Caroline's deck.
// Every animated value is a pure function of the story frame `f`.
import React from 'react';
import * as THREE from 'three';
import {metalRivet, woodPlank} from '../../engine/look/ProceduralMaterials';
import {ContactAO} from '../../engine/environment/AmbientLife';
import {SEA_Y, SHIP, NAVY, PARTY} from './layout';
import {B, Painted, text, toon, Ocean, Ship, Vinyl} from './props';

// ====================================================================================================================
// s17: the warship's bridge wing. Nobody boards anybody: the buoy line is between the admiral and Caroline
// ====================================================================================================================
/** twin gun on a pedestal, barrels along -x so the elevation reads in profile. el = radians above level */
const BigGun: React.FC<{el: number}> = ({el}) => {
  const grey = toon('#8f9390'), light = toon('#b6b8b4'), dark = toon('#33373b'), [x, y, z] = NAVY.gun;
  return (<group position={[x, 0, z]}>
    <mesh position={[0, (y - 0.2) / 2, 0]} material={grey} castShadow><cylinderGeometry args={[0.24, 0.34, y - 0.2, 14]} /></mesh>
    <mesh position={[0.1, y, 0]} material={light} castShadow><cylinderGeometry args={[0.4, 0.52, 0.46, 8]} /></mesh>
    <group position={[-0.22, y, 0.22]} rotation={[0, 0, -el]}>
      {[0, -0.44].map((dz) => <group key={dz} position={[0, dz * -0.5, dz]}>
        <mesh position={[-0.68, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={dark} castShadow><cylinderGeometry args={[0.095, 0.075, 1.36, 14]} /></mesh>
        <mesh position={[-1.37, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={light}><cylinderGeometry args={[0.1, 0.1, 0.1, 14]} /></mesh>
      </group>)}
    </group>
    <ContactAO position={[0, 0, 0]} size={[0.7, 0.7]} />
  </group>);
};

export const NavyBridge: React.FC<{f: number; el: number}> = ({f, el}) => {
  const steel = metalRivet({colors: {base: '#6a7074', alt: '#737a7e', dark: '#45494d', accent: '#646a6e', light: '#8b9296'}, tile: 1.2, seed: 81});
  const rail = toon('#c9ccc8'), {x0, x1, z0, z1} = NAVY.deck, w = x1 - x0, mx = (x0 + x1) / 2;
  return (<group>
    <Ocean f={f} />
    {/* the warship's own deck, hull down to the waterline */}
    <B m={steel} p={[mx, (SEA_Y - 0.5) / 2, (z0 + z1) / 2]} s={[w, -(SEA_Y - 0.5), z1 - z0]} />
    {Array.from({length: 9}, (_, i) => <B key={i} m={rail} p={[x0 + 0.1 + i * (w - 0.2) / 8, 0.22, z0 + 0.05]} s={[0.035, 0.44, 0.035]} />)}
    <B m={rail} p={[mx, 0.44, z0 + 0.05]} s={[w, 0.045, 0.06]} />
    <Painted k="hms" w={640} h={120} size={[1.5, 0.28]} p={[mx, -0.3, z1 + 0.01]} draw={(g) => text(g, 'ROYAL NAVY  D 18', 320, 62, 54, '#f4f6f8')} />
    <BigGun el={el} />
    {/* the 3-mile line: floats across the water + its sign */}
    {Array.from({length: 17}, (_, i) => <mesh key={i} position={[-8 + i, SEA_Y + 0.24 + 0.09 * Math.sin(f / 11 + i), NAVY.lineZ]}>
      <sphereGeometry args={[0.24, 14, 10]} /><meshBasicMaterial color={i % 2 ? '#fff4e0' : '#ff4a36'} toneMapped={false} /></mesh>)}
    <group position={[NAVY.sign[0], 0, NAVY.sign[2]]} rotation={[0, 0, 0.025 * Math.sin(f / 13)]}>
      <B m={toon('#6e3f2a')} p={[0, (NAVY.sign[1] + SEA_Y) / 2, -0.05]} s={[0.1, NAVY.sign[1] - SEA_Y, 0.08]} />
      <B m={toon('#14243f')} p={[0, NAVY.sign[1], 0]} s={[2.28, 0.92, 0.08]} />
      <Painted k="intl" w={760} h={300} size={[2.2, 0.86]} p={[0, NAVY.sign[1], 0.045]} draw={(g) => {
        g.fillStyle = '#fff4cf'; g.fillRect(0, 0, 760, 300); text(g, 'INTERNATIONAL', 380, 92, 78, '#14243f'); text(g, 'WATERS', 380, 206, 112, '#c4141c');
      }} />
    </group>
    {/* Caroline, safely on the far side */}
    <group position={[NAVY.caroline[0], SEA_Y + 0.3 + 0.05 * Math.sin(f / 9), NAVY.caroline[2]]} rotation={[0, 0, 0.07 * Math.sin(f / 12)]} scale={0.2}>
      <group position={[-0.6, -SEA_Y, -SHIP.cz]}><Ship f={f} /></group>
    </group>
    <pointLight position={[1.4, 2.4, 11.2]} color="#ffdfa8" intensity={10} distance={9} decay={1.3} />
    <pointLight position={[-2.2, 2.6, 7.2]} color="#38bdf8" intensity={8} distance={7} decay={1.4} />
  </group>);
};

// ====================================================================================================================
// s18-s20: the offshore rock party (props on Caroline's deck)
// ====================================================================================================================
const NOTE_COLS = ['#ff4fa3', '#ffd23f', '#38bdf8', '#7cf06a', '#ff7a2f', '#c58bff'];
const noteMats = NOTE_COLS.map((c) => new THREE.MeshBasicMaterial({color: c, toneMapped: false}));
const inkMat = new THREE.MeshBasicMaterial({color: '#0c0a12', side: THREE.BackSide});
const fr = (x: number) => x - Math.floor(x);

/** one eighth note: head, stem, flag; inked so it reads on sky and sea */
const Note: React.FC<{m: THREE.Material}> = ({m}) => (<group>
  <mesh scale={[0.065, 0.048, 0.03]} material={m}><sphereGeometry args={[1, 16, 12]} /></mesh>
  <mesh scale={[0.078, 0.061, 0.043]} material={inkMat}><sphereGeometry args={[1, 16, 12]} /></mesh>
  <mesh position={[0.052, 0.095, 0]} material={m}><boxGeometry args={[0.022, 0.2, 0.02]} /></mesh>
  <mesh position={[0.095, 0.165, 0]} rotation={[0, 0, -0.55]} material={m}><boxGeometry args={[0.095, 0.036, 0.02]} /></mesh>
</group>);

/** notes streaming up from the speaker and the record, two columns either side of the DJ */
const Notes: React.FC<{f: number}> = ({f}) => (<group>
  {Array.from({length: 18}, (_, i) => {
    const u = fr(f / 54 + i * 0.618), s = i % 2 ? 1 : -1;
    const x = PARTY.dj[0] + s * (0.42 + 0.5 * fr(i * 0.381) + 0.25 * u) + 0.1 * Math.sin(f / 8 + i);
    return <group key={i} position={[x, 0.5 + u * 2.1, PARTY.dj[2] - 0.25 + 0.5 * fr(i * 0.233)]} rotation={[0, 0, 0.3 * Math.sin(f / 7 + i * 2)]}
      scale={Math.min(1, u * 6) * Math.min(1, (1 - u) * 4) * (0.85 + 0.45 * fr(i * 0.77))}><Note m={noteMats[i % noteMats.length]} /></group>;
  })}
</group>);

/** the giant spinning record on a grounded deck stand, and a thumping speaker */
export const Party: React.FC<{f: number}> = ({f}) => {
  const wood = woodPlank({colors: {base: '#6e3f2a', alt: '#7c4a32', dark: '#47261a', accent: '#8a5438', light: '#9a6446'}, seed: 82, tile: 0.6});
  const [rx, ry, rz] = PARTY.record, [sx, , sz] = PARTY.speaker, beat = Math.abs(Math.sin(f * Math.PI / 12));
  return (<group>
    <group position={[rx, 0, rz]}>
      {[-0.17, 0.17].map((x) => <B key={x} m={wood} p={[x, (ry - 0.3) / 2, -0.05]} s={[0.06, ry - 0.3, 0.06]} />)}
      <B m={wood} p={[0, ry - 0.31, -0.03]} s={[0.46, 0.06, 0.16]} />
      <group position={[0, ry, 0]} rotation={[-0.12, -0.18, 0]}>
        <group rotation={[0, 0, -f * 0.2]}>
          <Vinyl r={0.34} />
          <Painted k="partylabel" w={256} h={256} size={[0.23, 0.23]} p={[0, 0, 0.019]} draw={(g) => {
            g.fillStyle = '#c4141c'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); text(g, 'ROCK', 128, 72, 62, '#fff4cf'); text(g, '&ROLL', 128, 190, 50, '#fff4cf');
          }} />
          {[0, Math.PI].map((a) => <mesh key={a} rotation={[0, 0, a]} position={[0, 0, 0.017]}><ringGeometry args={[0.17, 0.31, 12, 1, 0.5, 0.3]} /><meshBasicMaterial color="#8b95b8" transparent opacity={0.7} /></mesh>)}
        </group>
      </group>
      <ContactAO position={[0, 0, 0]} size={[0.5, 0.2]} />
    </group>
    <group position={[sx, 0, sz]}>
      <B m={toon('#1b1e27')} p={[0, 0.33, 0]} s={[0.46, 0.66, 0.3]} />
      {[[0.2, 0.14], [0.49, 0.08]].map(([y, r]) => <group key={y} position={[0, y, 0.156]} scale={1 + 0.14 * beat}>
        <mesh><circleGeometry args={[r, 24]} /><meshBasicMaterial color="#3a4156" /></mesh>
        <mesh position={[0, 0, 0.004]}><torusGeometry args={[r, 0.016, 8, 28]} /><meshBasicMaterial color="#38bdf8" toneMapped={false} /></mesh>
        <mesh position={[0, 0, 0.006]}><circleGeometry args={[r * 0.35, 16]} /><meshBasicMaterial color="#c8ccd4" /></mesh>
      </group>)}
      <ContactAO position={[0, 0, 0]} size={[0.46, 0.3]} />
    </group>
    <Notes f={f} />
    <pointLight position={[PARTY.dj[0] - 1.3, 1.7, 9]} color="#ff4fa3" intensity={3 + 4 * beat} distance={4} decay={1.5} />
    <pointLight position={[PARTY.dj[0] + 1.3, 1.7, 9]} color="#38bdf8" intensity={7 - 4 * beat} distance={4} decay={1.5} />
  </group>);
};
