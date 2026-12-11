// STORY set for Short #5: the set of the current frame (cabin, 1987 airline HQ or ticket counter) with its story props, and the 2D overlay
// (frame-0 thumbnail lettering, status pills, the UNLIMITED stamp).
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {NoxbitPillHUD, type NoxbitPillHUDProps} from '../../engine/noxbit/NoxbitFX';
import {shotAt} from '../../engine/core/clock';
import {CUES, THUMBNAIL, SHOT_START} from './timeline';
import {Cabin, AirlineHQ} from './sets';
import {TrayTable, Footrest, PassSlam, PassFan, PassBurst, BoardingPass, Glow, GoldPass, Crt, Phone, Ledgers, CashDrawer, FileBoard, CashChart, DeskPass} from './props';
import {CounterKit, WindowBay, SillCat, LuxuryTray, GiftPass} from './chunk2';
import {GateKit, GatePasses, BuffetWorld} from './chunk3';
import {Odometer, ColdLights, WarRoom, Goose, ColdPass, StampRig, LoneSpot} from './chunk4';
import {SNAP} from './timing4';
import {ColdGrade, SpotVignette, Contract, VoidSlam} from './overlay4';
import {CTR_DX, GATE_DX, WAR_DX, SEAT_YAW, FOOTREST_P, FOOTREST_TOP, STEVE_P, PASS_P, TRAY_P, TRAY_TOP, AZ, byS, FILE_P, CHART_P, CRT_P, PHONE_P, LEDGER_P, DRAWER_P, CARD_FROM, CARD_TO, REVEAL_P} from './layout';
import type {Stage} from './stage';
/** bed = music + SFX, synthesised and levelled under the voice by 06_infinite_ticket/tools/mix.py */
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '06_infinite_ticket/voiceover.mp3', bed: '06_infinite_ticket/bed.wav'};
export const useSetData = () => ({});
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
const YAW = AZ * Math.PI / 180;

/** frame 0: the pass held big and square to the lens, passes fanned behind him and strewn below */
const ThumbProps: React.FC = () => {
  const c = byS(0, 1.08, -0.2), at = byS(0.27, 0.875, 0.46);
  return (<>
    <PassFan c={c} rad={0.5} />
    {([[-0.5, 0.52, 0.2, 0.5], [-0.36, 0.34, 0.42, -0.35], [0.62, 0.38, 0.3, 0.3], [0.7, 1.28, -0.1, -0.5], [-0.58, 0.8, 0.12, -0.2]] as const).map(([r, y, d, a], i) =>
      <BoardingPass key={i} p={byS(r, y, d)} r={[0, YAW, a]} s={0.95} />)}
    <Glow k="thumbHalo" p={byS(0, 1.1, -0.32)} ry={YAW} s={2.1} a={0.32} />
    <Glow k="thumbPass" p={byS(0.27, 0.8, 0.42)} ry={YAW} s={0.95} a={0.3} />
    <group position={at} rotation={[0, YAW, 0]}><group rotation={[-0.1, 0, 0.1]}><GoldPass w={0.51} /></group></group>
    <pointLight position={byS(0.05, 0.42, 0.95)} color="#ffe2b0" intensity={0.75} distance={1.8} decay={1.4} />
    <pointLight position={byS(-0.5, 1.5, 0.9)} color="#ffd48a" intensity={0.9} distance={3} decay={1.5} />
    <pointLight position={byS(0.75, 1.35, -0.15)} color="#4f7cff" intensity={3.2} distance={2.4} decay={1.5} />
  </>);
};
export const SetBefore: React.FC<P> = ({st, f, cam, vel}) => {
  const S = st.story;
  return (<>
    {S.set === 'cabin' && <>
      <Cabin cold={S.cold} />
      <Footrest p={FOOTREST_P} ry={SEAT_YAW} top={FOOTREST_TOP} />
      {S.odo ? <><Odometer f={f} />{S.cold && <ColdLights p={byS(-0.9, 2.2, 0.9)} q={byS(0.9, 1.6, -0.5)} k={0.7} />}</> : <TrayTable />}
      {S.thumb ? <ThumbProps />
        : S.slam ? <PassSlam f={f} from={CUES.hookWhipZoom - 3} land={CUES.goldenPassLand} p={PASS_P} />
        : !S.window && !S.odo ? <PassSlam f={999} from={0} land={1} p={PASS_P} /> : null}
      {S.burst && <PassBurst f={f} at={CUES.boardingPassBurst} o={byS(0.46, TRAY_TOP + 0.08, -0.08)} />}
      {S.window && <>
        <WindowBay view={S.window} f={f} jetFrom={S.window === 'paris' ? CUES.skyUber - 22 : undefined} />
        <LuxuryTray f={f} lift={S.window === 'paris' ? 0 : (f - CUES.sandwich + 8) / 16} />
        {S.window === 'ontario' && <GiftPass f={f} at={CUES.freeSeats} />}
      </>}
      {S.cat && <SillCat f={f} />}
    </>}
    {S.set === 'counter' && <>
      <group position={[CTR_DX, 0, 0]}><AirlineHQ counter /></group>
      <CounterKit f={f} />
    </>}
    {S.set === 'gate' && <>
      <group position={[GATE_DX, 0, 0]}><AirlineHQ gate cold={S.cold} /></group>
      <GateKit f={f} cold={S.cold} />
      {!S.cold && <GatePasses f={f} st={st} cam={cam} vel={vel} />}
      {S.cold && !S.solo && <><Goose f={f} /><StampRig f={f} /></>}
      {S.cold && <ColdPass f={f} st={st} cam={cam} vel={vel} solo={!!S.solo} />}
      {S.solo && <LoneSpot />}
    </>}
    {S.set === 'war' && <>
      <group position={[WAR_DX, 0, 0]}><AirlineHQ war /></group>
      <WarRoom f={f} />
    </>}
    {S.set === 'buffet' && <BuffetWorld f={f} />}
    {S.set === 'hq' && <>
      <AirlineHQ />
      <FileBoard p={FILE_P} ry={0.18} f={f} at={CUES.bannedStamp} />
      <CashChart p={CHART_P} ry={-0.22} t={S.chart} />
      <Crt p={CRT_P} ry={0.3} />
      <Phone p={PHONE_P} ry={-0.35} ring={f > 196 && f < 226 ? 0.008 * Math.abs(Math.sin(f * 2.1)) : 0} />
      <Ledgers p={LEDGER_P} />
      <CashDrawer p={DRAWER_P} open={S.drawer} f={f} since={shotAt(f).name === 's02' ? CUES.cashDrawerEmpty : -999} />
      {shotAt(f).name === 's03' && f >= SHOT_START.s03 + 40 && <DeskPass f={f} from={CARD_FROM} to={CARD_TO} up={REVEAL_P} slide={S.slide} rise={S.rise} />}
    </>}
  </>);
};
export const SetAfter: React.FC<P> = () => null;

const pillAt = (f: number): NoxbitPillHUDProps | null => {
  const n = shotAt(f).name;
  if (f < 1) return null;
  if (n === 's01') return f < 116 ? {label: 'Paid: $250,000', state: 'active', accent: 'amber', enterFrame: 36, exitFrame: 106}
    : {label: '10,000 flights', state: 'pass', enterFrame: 121, exitFrame: SHOT_START.s02 - 6};
  if (n === 's02') return {label: f < CUES.cashDrawerEmpty ? 'Airline HQ · 1987' : 'Cash: empty', state: f < CUES.cashDrawerEmpty ? 'active' : 'fail', accent: 'cyan', enterFrame: CUES.year1987, stateFrame: CUES.cashDrawerEmpty, exitFrame: SHOT_START.s03 - 1};
  if (n === 's03') return f < CUES.aairpassReveal ? {label: 'For sale: lifetime pass', state: 'active', accent: 'amber', enterFrame: 306, exitFrame: CUES.aairpassReveal - 8}
    : {label: 'The AAirpass', state: 'pass', enterFrame: CUES.aairpassReveal + 4, exitFrame: SHOT_START.s04 - 5};
  if (n === 's04') return f < CUES.companionPass ? {label: 'Buyer: Steve', state: 'active', accent: 'amber', enterFrame: SHOT_START.s04 + 6, exitFrame: CUES.companionPass - 8}
    : {label: f < CUES.companionPrice + 4 ? '+ Companion pass' : 'Passes: 2 of 2', state: f < CUES.companionPrice + 4 ? 'active' : 'pass', accent: 'cyan', enterFrame: CUES.companionPass, stateFrame: CUES.companionPrice + 4, exitFrame: SHOT_START.s05 - 4};
  if (n === 's05') return f < CUES.parisWindow ? {label: 'Sky ride: requested', state: 'active', accent: 'amber', enterFrame: CUES.skyUber - 30, exitFrame: CUES.parisWindow - 7}
    : {label: 'Paris: 1 meeting', state: 'pass', enterFrame: CUES.parisWindow + 2, exitFrame: SHOT_START.s06 - 4};
  if (n === 's06') return f < CUES.freeSeats ? {label: 'Ontario: 1 sandwich', state: 'active', accent: 'amber', enterFrame: SHOT_START.s06 + 6, exitFrame: CUES.freeSeats - 6}
    : {label: 'Free seat: a stranger', state: 'pass', enterFrame: CUES.freeSeats + 4, exitFrame: SHOT_START.s07 - 4};
  if (n === 's07') return f < CUES.perk - 6 ? {label: 'Gate: free seat', state: 'active', accent: 'amber', enterFrame: SHOT_START.s07 + 5, exitFrame: CUES.perk - 12}
    : {label: f < CUES.busPass ? 'Airline: just a perk' : 'Used like a bus pass', state: f < CUES.busPass ? 'active' : 'pass', accent: 'cyan', enterFrame: CUES.perk - 4, stateFrame: CUES.busPass, exitFrame: SHOT_START.s08 - 3};
  if (n === 's08') return f < CUES.bedRollsIn - 6 ? {label: 'All you can eat', state: 'active', accent: 'amber', enterFrame: SHOT_START.s08 + 6, exitFrame: CUES.bedRollsIn - 12}
    : {label: 'Bed: beside the shrimp', state: 'pass', enterFrame: CUES.bedRollsIn, exitFrame: SHOT_START.s09 - 4};
  if (n === 's09') return {label: f < CUES.costCounter ? '20 years later' : 'Meter: still running', state: f < CUES.costCounter ? 'active' : 'fail', accent: 'cyan', enterFrame: SNAP + 3, stateFrame: CUES.costCounter, exitFrame: SHOT_START.s10 - 4};
  if (n === 's10') return f < CUES.year2008 ? {label: 'Airline HQ', state: 'active', accent: 'cyan', enterFrame: SHOT_START.s10 + 6, exitFrame: CUES.year2008 - 7}
    : {label: 'Year: 2008', state: 'fail', enterFrame: CUES.year2008, exitFrame: SHOT_START.s11 - 4};
  if (n === 's11') return f < CUES.ambush ? {label: 'Golden goose: hungry', state: 'active', accent: 'amber', enterFrame: SHOT_START.s11 + 6, exitFrame: CUES.ambush - 7}
    : {label: f < CUES.passVoided ? 'Gate: ambush' : 'Pass: terminated', state: f < CUES.passVoided ? 'active' : 'fail', accent: 'cyan', enterFrame: CUES.ambush, stateFrame: CUES.passVoided, exitFrame: SHOT_START.s12 - 4};
  return null;
};
const FONT = '"Archivo Black", Impact, sans-serif';
/** frame-0 lettering: inside the mobile safe box (clear of the bottom 22 % and the right-hand buttons) */
const Thumb: React.FC<{width: number; height: number}> = ({width, height}) => {
  const k = width / 1080;
  const line = (size: number, color: string): React.CSSProperties => ({fontFamily: FONT, fontSize: size * k, lineHeight: 0.98, color, WebkitTextStroke: `${22 * k}px #0a0d1c`, paintOrder: 'stroke fill', textShadow: `0 ${14 * k}px ${22 * k}px rgba(0,0,0,.65)`, whiteSpace: 'nowrap'});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 88% 62% at 48% 58%, rgba(6,10,28,0) 58%, rgba(6,10,28,.5) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(6,10,28,.82) 0%, rgba(6,10,28,.55) 20%, rgba(6,10,28,0) 36%)'}} />
      <div style={{position: 'absolute', top: height * 0.115, left: 0, width: width * 0.97, textAlign: 'center'}}>
        <div style={line(262, '#ffd23c')}>{THUMBNAIL.headline.split(' ')[0]}</div>
        <div style={line(176, '#ffffff')}>{THUMBNAIL.headline.split(' ')[1]}</div>
      </div>
      <div style={{position: 'absolute', top: height * 0.712, left: 0, width: width * 1.04, display: 'flex', justifyContent: 'center'}}>
        <div style={{transform: 'rotate(-5deg)', fontFamily: FONT, fontSize: 108 * k, lineHeight: 1, color: '#fff', background: '#d3170d', border: `${12 * k}px solid #fff`, outline: `${10 * k}px solid #d3170d`, borderRadius: 20 * k, padding: `${10 * k}px ${34 * k}px`, boxShadow: `0 ${18 * k}px ${30 * k}px rgba(0,0,0,.6)`}}>{THUMBNAIL.stamp}</div>
      </div>
    </AbsoluteFill>
  );
};
/** s03: the UNLIMITED rubber stamp slams on the word */
const Unlimited: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  const at = CUES.unlimitedStamp, out = CUES.aairpassReveal - 10;
  if (f < at || f >= out) return null;
  const k = width / 1080, u = Math.min(1, (f - at) / 5), s = 1 + 1.1 * (1 - u) * (1 - u), fade = Math.min(1, (out - f) / 5);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top: height * 0.2, left: 0, width: width * 0.96, display: 'flex', justifyContent: 'center'}}>
        <div style={{transform: `rotate(-7deg) scale(${s})`, opacity: (0.35 + 0.65 * u) * fade, fontFamily: FONT, fontSize: 112 * k, lineHeight: 1, color: '#8a2a0a', background: 'linear-gradient(135deg,#ffe58a,#f2b21c)', border: `${12 * k}px double #8a2a0a`, borderRadius: 20 * k, padding: `${20 * k}px ${34 * k}px`, boxShadow: `0 ${12 * k}px ${24 * k}px rgba(0,0,0,.45)`}}>UNLIMITED</div>
      </div>
    </AbsoluteFill>
  );
};
export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, width, height}) => {
  if (f < 0.5) return <Thumb width={width} height={height} />;
  const pill = pillAt(f);
  return <>
    <ColdGrade f={f} />
    <SpotVignette f={f} />
    <VoidSlam f={f} />
    <Unlimited f={f} width={width} height={height} />
    <Contract f={f} width={width} height={height} />
    {pill && <NoxbitPillHUD {...pill} frame={f} />}
  </>;
};
