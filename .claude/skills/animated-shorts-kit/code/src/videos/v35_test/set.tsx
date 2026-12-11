// v3.5 showcase set: 04 pub (SetB, v3) + a grounded side table carrying the official NoxbitCat.
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {makeThumbnail} from '../../engine/noxbit/NoxbitFX';
import {NoxbitCat} from '../../engine/props/NoxbitCat';
import {woodPlank} from '../../engine/look/ProceduralMaterials';
import {recordScratchSfx, slideWhistleSfx, stampSlamSfx, type SfxCue} from '../../engine/audio/sfxSync';
import {SetB} from '../04_atm_glitch/sets';
import {THUMBNAIL, SHOT_START} from './timeline';
import {THUMB, TABLE_P, TABLE_H, CAT_P} from './layout';
import {PUNCH} from './takes';
import type {Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: 'v35_test/voice.wav', bed: 'v35_test/bed.wav'};
export const useSetData = () => ({});
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
/** only the three new v3.5 sounds play (auto pop / crash / sting off), so each is easy to judge by ear */
export const AUTO_SFX = false;
export const SFX_EVENTS: SfxCue[] = [
  slideWhistleSfx(34),                      // detective hops in
  recordScratchSfx(SHOT_START.s02),        // mood flips to chaosRed
  stampSlamSfx(PUNCH.stamp),               // OFFICIAL stamp
];
const TH = makeThumbnail({...THUMB, badge: THUMBNAIL.headline});

const Table: React.FC = () => (<group position={TABLE_P}>
  <mesh position={[0, TABLE_H - 0.02, 0]} material={woodPlank()} castShadow receiveShadow><boxGeometry args={[0.36, 0.04, 0.3]} /></mesh>
  {[-1, 1].map((x) => [-1, 1].map((z) => <mesh key={`${x}${z}`} position={[x * 0.15, (TABLE_H - 0.04) / 2, z * 0.12]} material={woodPlank({turn: true})} castShadow><boxGeometry args={[0.035, TABLE_H - 0.04, 0.035]} /></mesh>))}
</group>);

export const SetBefore: React.FC<P> = ({f, st}) => (<>
  <SetB v3 />
  <Table />
  {(st.story.cat || st.story.thumb) && <NoxbitCat position={CAT_P} rotationY={-0.15} scale={0.7} />}
  {st.story.thumb && <TH.Scene frame={f} />}
</>);
export const SetAfter: React.FC<P> = () => null;

const Stamp: React.FC<{width: number}> = ({width}) => {
  const t = useCurrentFrame() - PUNCH.stamp;
  if (t < -3) return null;
  const u = width / 1080, k = Math.min(1, (t + 3) / 3);
  return (<div style={{position: 'absolute', top: '9%', left: '8%', transform: `rotate(-8deg) scale(${2.2 - 1.2 * k})`, opacity: k,
    border: `${10 * u}px solid #38BDF8`, borderRadius: 18 * u, padding: `${10 * u}px ${28 * u}px`, background: 'rgba(8,14,32,.82)',
    color: '#ffffff', fontFamily: "Impact, 'Arial Black', sans-serif", fontSize: 92 * u, letterSpacing: 3 * u}}>OFFICIAL</div>);
};
export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, width}) => (<AbsoluteFill style={{pointerEvents: 'none'}}>
  <TH.Badge f={f} width={width} />
  <Stamp width={width} />
</AbsoluteFill>);
