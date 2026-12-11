// STORY set for Short #3: only the one fully enclosed set of the current shot is drawn (A street + ATM vestibule, B pub, C penthouse,
// D police interview room) plus the story props of the current frame (stage.ts `story`). Nothing here reads a clock.
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {Atm, CashStack, BillFan, Plaque, WallClock, LuxWatch, ChampBucket, Flute, JetModel, Handcuffs, CaseFile, Statement, Pint, PatrolCar, GlassTable, Sofa, Sideboard} from './props';
import {SetA, SetB, SetC, SetD, BoothFurniture} from './sets';
import {A, CX, ATM_P, ATM2_P, TRAY_P, TRAY_TOP, CLOCK_B, BAR_TOP, TABLE_C, TABLE_TOP, SOFA_C, SOFA_RY, SIDEBOARD_C, SIDEBOARD_TOP, TABLE_D, TABLE_D_TOP, PATROL_Z} from './layout';
import type {Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '04_atm_glitch/voice.wav', bed: null};
export const useSetData = () => ({});
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

export const SetBefore: React.FC<P> = ({st}) => {
  const S = st.story;
  return (<>
    {S.set === 'A' && <>
      <SetA />
      <BoothFurniture cx={A.cx} />
      <Atm p={ATM_P} screen={S.atm?.screen ?? 0} glow={S.atm?.glow ?? 1} cash={S.atm?.cash ?? 0} receipt={S.atm?.receipt ?? 0} />
      <Atm p={ATM2_P} on={false} />
      {(S.stack ?? 0) > 0 && <CashStack p={[TRAY_P[0], TRAY_TOP, TRAY_P[2]]} n={24} count={S.stack} cols={3} />}
      {(S.offline ?? 0) > 0.01 && <Plaque p={[A.cx - 0.95, 1.7, 0]} id="offline" w={0.74} h={0.5} bg="#7a3d08" edge="#ffd27a" lines={[['OFFLINE', 70, '#fff3d6'], ['1-3 AM', 78, '#ffe08a']]} s={S.offline} />}
      {(S.months ?? 0) > 0.01 && <Plaque p={[A.cx + 1.95, 1.75, 0]} id="months" w={0.82} h={0.62} bg="#f4efe0" edge="#b3262e" lines={[['4', 130, '#b3262e'], ['MONTHS', 66, '#1a1a1a']]} s={S.months} />}
      {S.patrol && <PatrolCar p={[A.cx + S.patrol.x, 0, PATROL_Z]} flash={S.patrol.flash} />}
    </>}
    {S.set === 'B' && <>
      <SetB />
      {S.pint && <Pint p={[CX.B + 0.35, BAR_TOP + 0.03, 3.2]} />}
      <BillFan p={[CX.B - 1.9, BAR_TOP + 0.03, 3.3]} n={3} s={1.1} />
    </>}
    {S.set === 'C' && <>
      <SetC siren={S.siren ?? 0} />
      <Sofa p={SOFA_C} ry={SOFA_RY} w={2.6} />
      <GlassTable p={TABLE_C} h={TABLE_TOP} />
      {S.champ && <ChampBucket p={[TABLE_C[0] - 0.22, TABLE_TOP, TABLE_C[2] - 0.1]} />}
      {S.champ && <Flute p={[TABLE_C[0] + 0.15, TABLE_TOP, TABLE_C[2] + 0.2]} fill={S.flutes ?? 0.7} s={1.4} />}
      {S.champ && <Flute p={[TABLE_C[0] + 0.32, TABLE_TOP, TABLE_C[2] - 0.05]} fill={S.flutes ?? 0.7} s={1.4} />}
      {S.watch !== undefined && <LuxWatch p={[TABLE_C[0] + 0.1, TABLE_TOP, TABLE_C[2] - 0.28]} s={1.3} glint={S.watch} />}
      {(S.tuition ?? 0) > 0.01 && <CashStack p={[TABLE_C[0] + 0.45, TABLE_TOP, TABLE_C[2] + 0.25]} n={6} count={6} cols={3} s={0.85 * Math.min(1, S.tuition!)} />}
      <Sideboard p={[SIDEBOARD_C[0], 0, SIDEBOARD_C[2]]} w={1.6} d={0.5} h={SIDEBOARD_TOP} />
      {S.jet && <JetModel p={[SIDEBOARD_C[0], SIDEBOARD_TOP, SIDEBOARD_C[2]]} s={1.5} />}
    </>}
    {S.set === 'D' && <>
      <SetD />
      {S.stmt && <Statement p={[TABLE_D[0] + 0.45, TABLE_D_TOP + 0.003, TABLE_D[2] + 0.1]} s={1.5} />}
      {S.file && <CaseFile p={[TABLE_D[0] + 0.45, TABLE_D_TOP + 0.003, TABLE_D[2] + 0.1]} s={1.6} />}
      {(S.cuffs ?? 0) > 0.01 && <Handcuffs p={[TABLE_D[0] - 0.3, TABLE_D_TOP + 0.003, TABLE_D[2] + 0.1]} s={2.2} open={Math.min(1, S.cuffs!)} />}
    </>}
  </>);
};
export const SetAfter: React.FC<P> = () => null;
void WallClock; void CLOCK_B;
