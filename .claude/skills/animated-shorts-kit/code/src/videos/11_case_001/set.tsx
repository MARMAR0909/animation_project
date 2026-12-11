// Cut-paper set: picks the scene for the shot, steps it on twos, adds the engine accents + 2D overlay.
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {useMats, type Mats} from '../../engine/kits/grocery/store';
import {NoxbitPillHUD, makeThumbnail, SpeedLines, RadialStarburst} from '../../engine/noxbit/NoxbitFX';
import {woodPlank} from '../../engine/look/ProceduralMaterials';
import {NoxbitCat} from '../../engine/props/NoxbitCat';
import {shotAt} from '../../engine/core/clock';
import {THUMBNAIL, SHOT_START, OLD_TOTAL} from './timeline';
import {M, CUE} from './layout';
import {PUNCH} from './takes';
import {onTwos} from './paper/anim';
import {Scene} from './scenes';
import type {Stage} from './stage';

export const AUDIO: {voice: string | null; bed: string | null} = {voice: '11_case_001/voice.wav', bed: '11_case_001/bed.wav'};
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

const ORDER = Object.keys(SHOT_START).sort((a, b) => SHOT_START[a] - SHOT_START[b]);
const durOf = (s: string) => (SHOT_START[ORDER[ORDER.indexOf(s) + 1]] ?? OLD_TOTAL) - SHOT_START[s];
const TH = makeThumbnail({hero: {p: [0, 0, 0]}, prop: {p: [0, 1, 0], size: [1, 1, 0.1], node: <group />}, badge: THUMBNAIL.headline});

export const SetBefore: React.FC<P> = ({f, st}) => {
  const shot = shotAt(f).name;
  const two = onTwos(Math.round(f));
  const lf = Math.max(0, two - SHOT_START[shot]);
  return (<>
    <group scale={M}>
      <Scene shot={st.story.thumb ? 'thumb' : shot} f={two} lf={lf} dur={durOf(shot)} />
    </group>
    {/* the FBI file lies on a plank desk */}
    {!st.story.thumb && shot === 's18' && (
      <mesh position={[0, 0.2, 0.05]} material={woodPlank()}><boxGeometry args={[4, 0.4, 0.1]} /></mesh>
    )}
    {/* hidden dark-blue cat: s05 only, sitting on the left parachute pack */}
    {st.story.cat && <NoxbitCat position={[-0.54, 0.65, 0.25]} rotationY={0.4} scale={0.5} frame={f} />}
    <RadialStarburst position={[0, 0.8, -0.05]} revealFrame={PUNCH.cash} hideFrame={SHOT_START.s16} style="glow" radius={0.8} frame={f} />
  </>);
};
export const SetAfter: React.FC<P> = () => null;

const pill = (f: number, from: number, to: number, label: string) =>
  f >= from && f < to ? <NoxbitPillHUD label={label} state="active" enterFrame={from} exitFrame={to} accent="cyan" frame={f} /> : null;

export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, rt, width}) => (<AbsoluteFill style={{pointerEvents: 'none'}}>
  <TH.Badge f={f} width={width} />
  <SpeedLines startFrame={PUNCH.jump} endFrame={PUNCH.jump + 22} tone="light" frame={Math.round(rt * 30)} />
  {pill(f, 1, SHOT_START.s02, 'NOVEMBER 1971')}
  {pill(f, CUE.chutes, SHOT_START.s06, '4 PARACHUTES')}
  {pill(f, CUE.ten, SHOT_START.s11, '10,000 FEET')}
  {pill(f, SHOT_START.s14, SHOT_START.s15, '1980')}
</AbsoluteFill>);
