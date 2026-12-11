// Short #8 set: 1933 Bronx speakeasy = 04 SetB (Pub, v3) for the whole story, InterviewRoom (SetD, v3) for the ending.
// Both reuse sets are fully enclosed (floor, 4 walls, ceiling slab; legs / bases on the floor). Story props are in props.tsx.
// Everything is a pure function of the frame. Overlay = optional 2D DOM layer under the captions (props f, rt, width, height).
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {NoxbitPillHUD, analogyLevel, makeThumbnail} from '../../engine/noxbit/NoxbitFX';
import {SpeedLines, RadialStarburst} from '../../engine/noxbit/NoxbitFX';
import {woodPlank, cobblestone, brickWall} from '../../engine/look/ProceduralMaterials';
import {speedLinesSfx, stampSfx, type SfxCue} from '../../engine/audio/sfxSync';
import {SetB, SetD} from '../04_atm_glitch/sets';
import {B, paint, flat, glow, lit, cyl, sph, plane, Chair} from '../04_atm_glitch/props';
import {AntifreezeJug, PoisonBottle, PolicyFlat, TabCard, ShotGlass, GlassStack, BlueCat, TurpentineJug, SardineTin, StinkWaves, PoisonShaker, PourStream, BrickPhone, Pillow, Feathers, Cab, Handcuffs} from './props';
import {ANALOGY, SHOT_START} from './timeline';
import {THUMB, JUG_P, POISON_P, POLICY_P, TAB_Y, TAB_Z, GLASS_STACK_P, SHOTS_P, CAT_P, CAT_S, SHOCK_JUG, SHOCK_BOTTLE, PUB, BAR_TOP, BARTENDER_P, DOOR_P, DOOR_W, DOOR_H, JUG_REST, POUR_SPOUT_Y, MONTAGE_P, VOID_C, MIKE_ENTER_Z, VOID_T, CAB_P, CAB_RY, CAB_ROLL, STREET_X, ROOM, ROOM_SEAT_X, ROOM_SEAT_Z} from './layout';
import {PUNCH} from './takes';
import {POUR_AT, CUFF_Y, type Stage, type GlassS} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '08_iron_mike/voice.wav', bed: '08_iron_mike/bed.wav'};
export const useSetData = () => ({});
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
/** extra SFX the engine cannot see (sfxSync auto-cues crashZoom / punch / whip / shockLines / camShake=thud; SpeedLines + the 2D stamp are declared here) */
export const SFX_EVENTS: SfxCue[] = [speedLinesSfx(PUNCH.hook),
  {frame: SHOT_START.s08 + 2, sound: 'thud', gainDb: -8},      // s08: the pub door bangs open
  {frame: PUNCH.pillow, sound: 'thud'},                         // s11-s12: the brick phone lands on the pillow (crash_hit comes from the crashZoom)
  {frame: PUNCH.pillow + 3, sound: 'pop', gainDb: -6},          // s12: the pillow bursts into feathers on "pillow broke first"
  {frame: SHOT_START.s13 + 2, sound: 'sting', gainDb: -9},      // s13: the first headlight flash (the cab's camShake thud is automatic)
  {frame: SHOT_START.s15 + 12, sound: 'riser', gainDb: -10},    // s15: the police sirens sweep in
  ...stampSfx(PUNCH.twist)];                                    // s16: the GUILTY stamp slams (thud + stamp; the camShake thud at the same frame dedupes)
const BADGE = 'UNKILLABLE MIKE';

/** frame 0 VISUAL SHOCK: the oversized glowing ANTIFREEZE jug + RAT POISON bottle on the bar, bright and absurd (makeThumbnail adds the spotlight + rim) */
const ShockProp: React.FC = () => (<group>
  <AntifreezeJug p={SHOCK_JUG} s={1.6} />
  <PoisonBottle p={SHOCK_BOTTLE} s={1.6} />
</group>);
const GREEN = '#6dff4a';
const sstep = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
/** bar-top dressing in every pub shot: a plank tray with 3 shots (amber whiskey until s06 swaps them for glowing green antifreeze; `tray` = per-glass fill + liquid) */
const BarDressing: React.FC<{glasses?: boolean; tray?: GlassS[]}> = ({glasses, tray}) => {
  const lit = Math.max(0, ...(tray ?? []).map((g) => (g.green ? g.fill : 0)));
  return (<>
    <B m={woodPlank()} p={[SHOTS_P[1][0], BAR_TOP + 0.012, SHOTS_P[1][2]]} s={[0.62, 0.024, 0.3]} />
    {SHOTS_P.map((p, i) => <ShotGlass key={i} p={[p[0], BAR_TOP + 0.024, p[2]]} fill={tray ? tray[i].fill : 0.8} col={tray && tray[i].green ? GREEN : undefined} s={1.25} />)}
    {lit > 0.05 && <pointLight position={[SHOTS_P[1][0], BAR_TOP + 0.35, SHOTS_P[1][2] + 0.25]} color={GREEN} intensity={3 * lit} distance={2.2} decay={1.6} />}
    {glasses && <GlassStack p={GLASS_STACK_P} s={1.3} rows={4} />}
  </>);
};

/** s06: the antifreeze jug rises off the bar, tips over each tray glass in turn (spout 0.3 m above the bar) and goes back. Returns pose + which glass is streaming. */
const JUG_S = 1.2, TILT = 1.75;
function jugPose(lf: number, tray: GlassS[]) {
  const idx = Math.min(2, Math.max(0, (lf - POUR_AT(0)) / 18)), j = Math.min(2, Math.floor(idx)), q = idx - j, mv = j < 2 ? sstep((q * 18 - 14) / 4) : 0;
  const gx = SHOTS_P[j][0] + (j < 2 ? (SHOTS_P[j + 1][0] - SHOTS_P[j][0]) * mv : 0), gz = SHOTS_P[j][2] + (j < 2 ? (SHOTS_P[j + 1][2] - SHOTS_P[j][2]) * mv : 0);
  const e = sstep(lf / 10) * (1 - sstep((lf - 66) / 10)), ox = -Math.sin(TILT) * 0.475 * JUG_S, oy = Math.cos(TILT) * 0.475 * JUG_S;
  const px = JUG_REST[0] + (gx - ox - JUG_REST[0]) * e, py = JUG_REST[1] + (POUR_SPOUT_Y - oy - JUG_REST[1]) * e, pz = JUG_REST[2] + (gz - JUG_REST[2]) * e;
  const streaming = e > 0.98 && lf >= POUR_AT(j) && lf < POUR_AT(j) + 15;
  return {p: [px, py, pz] as [number, number, number], a: TILT * e, streaming, gx, gz, top: BAR_TOP + 0.05 + 0.045 * tray[j].fill};
}
/** the pub door in the left wall (hinge on the +z edge, swings into the room). open 0..1; behind it the noon street glows. */
const PubDoor: React.FC<{open: number; out?: boolean}> = ({open, out}) => {
  const x = DOOR_P[0], z = DOOR_P[2], th = (out ? 1.5 : -1.5) * open;   // out: the leaf swings OUT into the street (s13: Mike steps back in and the leaf does not hide him)
  return (<group>
    <B m={flat('doorFrame', '#2a160c')} p={[x + 0.04, DOOR_H / 2 + 0.04, z]} s={[0.08, DOOR_H + 0.08, DOOR_W + 0.18]} sh={false} />
    {open > 0.01 && <B m={glow('noonDoor', 3.4, 3.0, 2.1)} p={[x + 0.075, DOOR_H / 2, z]} s={[0.01, DOOR_H, DOOR_W]} sh={false} rc={false} />}
    <group position={[x + 0.08, 0, z + DOOR_W / 2]} rotation={[0, th, 0]}>
      <B m={flat('doorLeaf', '#5b3318')} p={[0, DOOR_H / 2, -DOOR_W / 2]} s={[0.05, DOOR_H, DOOR_W]} />
      <B m={flat('doorPanel', '#43250f')} p={[0.03, DOOR_H * 0.72, -DOOR_W / 2]} s={[0.012, 0.6, DOOR_W - 0.22]} sh={false} />
      <B m={flat('doorPanel', '#43250f')} p={[0.03, DOOR_H * 0.28, -DOOR_W / 2]} s={[0.012, 0.6, DOOR_W - 0.22]} sh={false} />
      <B m={flat('doorKnob', '#c8a24a')} g={sph} p={[0.05, 1.0, -DOOR_W + 0.1]} s={[0.04, 0.04, 0.04]} sh={false} />
    </group>
    {open > 0.01 && <pointLight position={[x + 0.7, 1.6, z]} color="#fff1c8" intensity={14 * open} distance={6} decay={1.5} />}
  </group>);
};

/** ~0:35 ANALOGY VOID (s11): no pub, no people. A dark gradient dome + a pale stage disc; the indestructible brick phone drops onto a fluffy pillow,
 *  the pillow bursts into feathers (the phone is untouched). lf = local frame of s11; impact at 38, burst at 41. */
const FALL = VOID_T.fall, IMPACT = VOID_T.impact, BURST = VOID_T.burst, PIL_S = 1.1, PIL_TOP = 0.34 * PIL_S, PH_S = 2.8, PH_HALF = 0.0225 * PH_S;
const VoidScene: React.FC<{f: number; lf: number}> = ({f, lf}) => {
  const k = Math.max(0.001, analogyLevel(f, ANALOGY.from, ANALOGY.to));
  const tex = React.useMemo(() => paint(8, 256, (g) => { const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#3a5fae'); v.addColorStop(0.5, '#1c2f60'); v.addColorStop(1, '#0a1230'); g.fillStyle = v; g.fillRect(0, 0, 8, 256); }), []);
  const dome = React.useMemo(() => new THREE.MeshBasicMaterial({map: tex, side: THREE.BackSide, fog: false, toneMapped: false}), [tex]);
  const u = Math.min(1, Math.max(0, (lf - FALL) / (IMPACT - FALL))), land = PIL_TOP + PH_HALF, sq = lf >= IMPACT ? sstep((lf - IMPACT) / 3) : 0, v = Math.min(1, Math.max(0, (lf - BURST) / 9));
  const hover = 0.05 * Math.sin(lf * 0.13) * (1 - u);   // s11: the brick phone floats over the pillow until it is thrown ("throwing it at a pillow")
  const y = lf < IMPACT ? 1.7 + hover + (land - 1.7 - hover) * u * u : lf < BURST ? land - (land - (PIL_TOP * 0.55 + PH_HALF)) * sq : (PIL_TOP * 0.55 + PH_HALF) + (PH_HALF - (PIL_TOP * 0.55 + PH_HALF)) * (1 - (1 - v) * (1 - v)) + 0.04 * Math.sin(Math.PI * Math.min(1, Math.max(0, (lf - BURST - 9) / 6)));
  const rx = lf < IMPACT ? -Math.PI / 2 - (1 - u) * 2 * Math.PI : -Math.PI / 2, rz = lf < IMPACT ? 0.14 * Math.sin(lf * 0.5) * (1 - u) : 0;
  return (<group position={VOID_C}>
    <mesh geometry={sph.clone()} material={dome} scale={[18, 18, 18]} position={[0, 4, 0]} />
    <B m={flat('voidFloor', '#e8edf7')} g={cyl} p={[0, -0.02, 0]} s={[3.4, 0.04, 3.4]} />
    <B m={flat('voidRing', '#38bdf8')} g={cyl} p={[0, -0.005, 0]} s={[3.5, 0.02, 3.5]} sh={false} />
    <group scale={k}>
      {lf < BURST && <Pillow p={[0, 0, 0]} s={PIL_S} sx={lf >= IMPACT ? 1 + 0.15 * sq : 1} sy={lf >= IMPACT ? 1 - 0.45 * sq : 1} />}
      <BrickPhone p={[0, y, 0]} r={[rx, 0, rz]} s={PH_S} />
    </group>
    <Feathers o={[0, 0.3, 0]} burst={SHOT_START.s11 + BURST} f={f} />
    <RadialStarburst position={[0, 0.4, 0.3]} revealFrame={SHOT_START.s11 + IMPACT} hideFrame={SHOT_START.s11 + IMPACT + 16} style="comic" radius={1.1} frame={f} />
    <pointLight position={[1.4, 3.4, 2.4]} color="#fff2dc" intensity={9} distance={11} decay={1.5} />
    <pointLight position={[-2.2, 2.0, 2.0]} color="#9ac0ff" intensity={3} distance={9} decay={1.5} />
    <pointLight position={[0, 1.2, -2.5]} color="#ffffff" intensity={3} distance={8} decay={1.5} />
  </group>);
};

/** s13: the night street outside the pub's left wall: dark sky dome, cobblestones, the brick facade (door opening, BAR sign), a lamp post, far buildings,
 *  and the yellow cab whose headlights flash 3 times (lf 2-5, 8-11, 14+) while it lunges at the camera (= Mike's view). lf = local frame of s13. */
const CAB_FLASH = (lf: number) => (lf >= 2 && lf < 5) || (lf >= 8 && lf < 11) || lf >= 14 ? 1 : 0;
const Street: React.FC<{lf: number}> = ({lf}) => {
  const tex = React.useMemo(() => paint(8, 256, (g) => { const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#0a1230'); v.addColorStop(0.6, '#1c2f60'); v.addColorStop(1, '#2a3a66'); g.fillStyle = v; g.fillRect(0, 0, 8, 256); }), []);
  const dome = React.useMemo(() => new THREE.MeshBasicMaterial({map: tex, side: THREE.BackSide, fog: false, toneMapped: false}), [tex]);
  const sign = lit('barNeon', () => paint(256, 96, (g) => { g.fillStyle = '#1a0c06'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#ffb347'; g.lineWidth = 6; g.strokeRect(6, 6, 244, 84); g.fillStyle = '#ffd27a'; g.font = '800 64px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BAR', 128, 52); }));
  const roll = sstep((lf - 6) / 10) * CAB_ROLL, X = STREET_X, H = 4.3, DZ = DOOR_P[2], hw = DOOR_W / 2 + 0.09;
  const brick = brickWall(), trim = flat('streetTrim', '#2a160c');
  return (<group>
    <mesh geometry={sph.clone()} material={dome} scale={[60, 60, 60]} position={[X - 14, 8, 8]} />
    <B m={cobblestone()} p={[X - 15, -0.06, 8]} s={[30, 0.12, 40]} />
    {/* facade = the pub's outer face (the reused Shell is single-sided): two brick piers + a lintel over the door opening */}
    <B m={brick} p={[X - 0.07, H / 2, (DZ - hw) / 2]} s={[0.14, H, DZ - hw]} />
    <B m={brick} p={[X - 0.07, H / 2, (DZ + hw + 17) / 2]} s={[0.14, H, 17 - DZ - hw]} />
    <B m={brick} p={[X - 0.07, (DOOR_H + 0.1 + H) / 2, DZ]} s={[0.14, H - DOOR_H - 0.1, 2 * hw]} />
    <B m={trim} p={[X - 0.12, DOOR_H + 0.05, DZ]} s={[0.1, 0.1, 2 * hw]} /><B m={trim} p={[X - 0.12, H - 0.08, 8.5]} s={[0.16, 0.16, 17]} />
    <B m={sign} g={plane} p={[X - 0.2, 2.85, DZ]} r={[0, -Math.PI / 2, 0]} s={[1.6, 0.6, 1]} sh={false} rc={false} />
    <pointLight position={[X - 1.0, 2.6, DZ]} color="#ffb25a" intensity={7} distance={5} decay={1.6} />
    {/* lamp post (grounded base, glowing bulb) + far buildings */}
    <B m={flat('lampPost', '#14181e')} g={cyl} p={[X - 3.2, 1.7, 9.8]} s={[0.06, 3.4, 0.06]} /><B m={flat('lampBase', '#14181e')} g={cyl} p={[X - 3.2, 0.15, 9.8]} s={[0.16, 0.3, 0.16]} />
    <B m={glow('lampBulb', 3.0, 2.4, 1.4)} g={sph} p={[X - 3.2, 3.45, 9.8]} s={[0.17, 0.17, 0.17]} sh={false} rc={false} />
    <pointLight position={[X - 3.2, 3.2, 9.8]} color="#ffc878" intensity={9} distance={9} decay={1.5} />
    {[[-24, 0], [-24, 12], [-24, 24]].map(([dx, z], i) => <B key={i} m={flat('farBld' + i, ['#10172a', '#151d36', '#0d1426'][i])} p={[X + dx, 5, z]} s={[6, 10, 9]} />)}
    <Cab p={[CAB_P[0] - roll, 0, CAB_P[2]]} ry={CAB_RY} flash={CAB_FLASH(lf)} />
  </group>);
};

/** s15: police sirens sweep across the pub: a red and a blue point light trade places along the room (the 2D wash is in the Overlay) */
const SIREN_ON = SHOT_START.s15 + 12;   // sirens fade in as the 4 panic, then fade out over the first 14 frames of s16
const sirenPhase = (f: number) => f < SIREN_ON ? 0 : f - SIREN_ON;
/** s04: 3 small floating music notes trail Mike while he whistles out (pure function of the shot-local frame) */
const WhistleNotes: React.FC<{lf: number; x: number}> = ({lf, x}) => (<>
  {[0, 1, 2].map((i) => {
    const age = (lf - 6 - i * 16) % 48, on = lf >= 6 + i * 16 && age >= 0;
    if (!on) return null;
    const k = age / 48, a = Math.sin(Math.PI * Math.min(1, k * 1.15)), sw = Math.sin(age * 0.2 + i * 2) * 0.05;
    const s = 1.0 * a + 0.05;
    return (<group key={i} position={[x + 0.3 + 0.22 * i + 0.18 * k, 1.95 + 0.38 * k + 0.06 * i, 4.9 + sw]} rotation={[0, 0, 0.18 * (i - 1)]} scale={[s, s, s]}>
      <B m={glow('noteG', 2.4, 2.0, 0.5)} g={sph} p={[0, 0, 0]} s={[0.07, 0.05, 0.03]} sh={false} rc={false} />
      <B m={glow('noteG', 2.4, 2.0, 0.5)} p={[0.06, 0.1, 0]} s={[0.013, 0.2, 0.013]} sh={false} rc={false} />
      <B m={glow('noteG', 2.4, 2.0, 0.5)} p={[0.105, 0.19, 0]} s={[0.07, 0.02, 0.013]} sh={false} rc={false} />
    </group>);
  })}
</>);
const SirenLights: React.FC<{f: number}> = ({f}) => {
  const d = sirenPhase(f), r = Math.max(0, Math.sin(d * 0.55)), b = Math.max(0, -Math.sin(d * 0.55)), sw = Math.sin(d * 0.14);
  return (<>
    <pointLight position={[PUB - 3 * sw, 2.3, 6.6]} color="#ff2a2a" intensity={260 * r} distance={14} decay={1.3} />
    <pointLight position={[PUB + 3 * sw, 2.3, 6.6]} color="#2a5aff" intensity={260 * b} distance={14} decay={1.3} />
  </>);
};

/** s16: two extra chairs (SetD has two) + a harsh overhead bulb on the suspect row + handcuffs on each raised pair of hands */
const RoomExtras: React.FC<{cuffs: number}> = ({cuffs}) => (<>
  {[ROOM_SEAT_X[0], ROOM_SEAT_X[3]].map((x) => <Chair key={x} p={[ROOM + x, 0, ROOM_SEAT_Z]} col="#4a5360" />)}
  <B m={glow('harshBulb', 3.4, 3.2, 2.6)} g={sph} p={[ROOM, 2.55, 3.7]} s={[0.1, 0.1, 0.1]} sh={false} rc={false} />
  <B m={flat('harshCord', '#15181c')} p={[ROOM, 2.85, 3.7]} s={[0.014, 0.6, 0.014]} sh={false} />
  <pointLight position={[ROOM, 2.4, 3.7]} color="#fff3d2" intensity={34} distance={7} decay={1.5} />
  {cuffs > 0 && ROOM_SEAT_X.map((x) => <Handcuffs key={x} p={[ROOM + x, CUFF_Y, ROOM_SEAT_Z + 0.34]} s={1.5} />)}
</>);

/** 2D overlay stamp: a bold red "GUILTY" slams down (3.2x -> 0.88x -> 1.04x -> 1x in 9 frames) with a white flash + shock ring */
const GuiltyStamp: React.FC<{f: number; hit: number; width: number}> = ({f, hit, width}) => {
  const d = f - hit; if (d < 0) return null;
  const sc = d < 5 ? 3.2 - 2.32 * Math.pow(d / 5, 2) : d < 9 ? 0.88 + 0.16 * sstep((d - 5) / 2) - 0.04 * sstep((d - 7) / 2) : 1;
  const fs = width * 0.205;
  return (<AbsoluteFill style={{pointerEvents: 'none'}}>
    {d < 4 && <AbsoluteFill style={{background: '#fff', opacity: 0.55 * (1 - d / 4)}} />}
    {d >= 4 && d < 14 && <div style={{position: 'absolute', left: '50%', top: '31%', width: width * 0.9 * (1 + (d - 4) * 0.05), height: fs * 1.3 * (1 + (d - 4) * 0.05), transform: 'translate(-50%,-50%) rotate(-8deg)', border: `${width * 0.01}px solid rgba(255,70,50,${0.6 * (1 - (d - 4) / 10)})`, borderRadius: 14}} />}
    <div style={{position: 'absolute', left: '50%', top: '31%', transform: `translate(-50%,-50%) rotate(-8deg) scale(${sc})`, padding: `${fs * 0.04}px ${fs * 0.14}px`, border: `${fs * 0.07}px solid #d4150c`, borderRadius: fs * 0.12, color: '#d4150c', background: 'rgba(255,244,230,0.9)',
      font: `900 ${fs}px Impact, 'Arial Black', sans-serif`, letterSpacing: fs * 0.04, lineHeight: 1.05, textShadow: '0 0 0 #d4150c', boxShadow: `0 ${fs * 0.05}px ${fs * 0.2}px rgba(0,0,0,0.55)`}}>GUILTY</div>
  </AbsoluteFill>);
};
/** 2D siren wash (s15): a red and a blue soft glow slide across the frame, alternating with the point lights */
const SirenWash: React.FC<{f: number}> = ({f}) => {
  if (f < SIREN_ON || f >= SHOT_START.s16 + 14) return null;   // carries 14 frames into the InterviewRoom, fading out under the GUILTY slam
  const d = sirenPhase(f), x = 50 + 55 * Math.sin(d * 0.14), fade = f < SHOT_START.s16 ? 1 : 1 - (f - SHOT_START.s16) / 14, ramp = 0.8 + 0.5 * Math.min(1, d / 60);
  const r = fade * ramp * Math.max(0, Math.sin(d * 0.55)), b = fade * ramp * Math.max(0, -Math.sin(d * 0.55));
  return (<AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen'}}>
    <AbsoluteFill style={{background: `radial-gradient(ellipse 70% 90% at ${x}% 38%, rgba(255,30,30,${0.72 * r}), transparent 72%)`}} />
    <AbsoluteFill style={{background: `radial-gradient(ellipse 70% 90% at ${100 - x}% 38%, rgba(40,90,255,${0.72 * b}), transparent 72%)`}} />
  </AbsoluteFill>);
};

const TH = makeThumbnail({...THUMB, prop: {...THUMB.prop, node: <ShockProp />}, badge: BADGE});

export const SetBefore: React.FC<P> = ({f, st}) => {
  const S = st.story, t = (S.tab ?? 0), lf6 = S.pour ?? -1, tray = S.tray, jug = lf6 >= 0 && tray ? jugPose(lf6, tray) : null;
  if (S.set === 'V') return <VoidScene f={f} lf={S.voidLf ?? 0} />;
  return (<>
    {S.set === 'D' ? <SetD v3 /> : <SetB v3 />}
    {S.set === 'D' && <RoomExtras cuffs={S.cuffs ?? 0} />}
    {S.street !== undefined && <Street lf={S.street} />}
    {S.siren && <SirenLights f={f} />}
    {S.note !== undefined && <WhistleNotes lf={S.note} x={S.noteX ?? PUB} />}
    {S.set !== 'D' && <BarDressing glasses={S.glasses} tray={tray} />}
    {S.set !== 'D' && <PubDoor open={S.door ?? 0} out={S.doorOut} />}
    {S.thumb && <TH.Scene frame={f} />}
    {S.hook && <><AntifreezeJug p={JUG_P} s={1.5} /><PoisonBottle p={POISON_P} s={1.5} /></>}
    {(S.policy ?? 0) > 0 && <PolicyFlat p={POLICY_P} ry={Math.PI} s={1.5} signed={S.policy === 2 ? 1 : 0} />}
    {S.tab !== undefined && <TabCard p={[PUB + 0.45 + 0.3 * t, TAB_Y, 3.0 + 0.45 * t]} s={1.8} />}
    {S.cat && <BlueCat p={CAT_P} s={CAT_S} />}
    {/* s06: the pour (jug tips over each glass, green stream); s07+: the jug stands at the end of the bar */}
    {jug && <group position={jug.p} rotation={[0, 0, jug.a]}><AntifreezeJug p={[0, 0, 0]} s={JUG_S} /></group>}
    {jug && jug.streaming && <PourStream x={jug.gx} z={jug.gz} y0={jug.top} y1={POUR_SPOUT_Y} />}
    {S.jugRest && <AntifreezeJug p={JUG_REST} s={JUG_S} />}
    {/* s09 montage: one poison at a time on the bar */}
    {S.montage === 0 && <TurpentineJug p={MONTAGE_P} s={1.5} />}
    {S.montage === 1 && <><SardineTin p={MONTAGE_P} s={2.2} /><StinkWaves p={[MONTAGE_P[0], MONTAGE_P[1] + 0.1, MONTAGE_P[2]]} f={f} s={2.0} /></>}
    {S.montage === 2 && <PoisonShaker p={MONTAGE_P} s={2.6} />}
    {/* comic accent 2 (3D): starburst behind the shocked bartender at "tenure" (s05) */}
    <RadialStarburst position={[BARTENDER_P[0] + 0.1, 1.5, BARTENDER_P[2]]} revealFrame={PUNCH.joke1} hideFrame={SHOT_START.s06} style="comic" radius={1.0} frame={f} />
    {/* s08: noon glow behind Mike as he beams through the door (follows him) */}
    {S.door !== undefined && <RadialStarburst position={[S.mikeX ?? DOOR_P[0] + 0.4, 1.3, MIKE_ENTER_Z]} revealFrame={SHOT_START.s08 + 24} hideFrame={SHOT_START.s09} style="glow" radius={1.2} frame={f} />}
    {/* Chunk 2 noir (s09+): sickly green-blue light over the amber pendants */}
    {S.shifted && S.set !== 'D' && <><pointLight position={[PUB, 2.7, 3.4]} color="#3dffb4" intensity={50} distance={9} decay={1.5} /><pointLight position={[PUB - 2.5, 2.3, 6.5]} color="#4aa8ff" intensity={25} distance={9} decay={1.6} /></>}
  </>);
};export const SetAfter: React.FC<P> = () => null;

/** 2D overlay: thumbnail badge on frame 0, SpeedLines on the "another round" crash, status pill during the analogy. */
export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, rt, width}) => (<AbsoluteFill style={{pointerEvents: 'none'}}>
  <TH.Badge f={f} width={width} />
  <SpeedLines startFrame={PUNCH.hook} tone="light" flash frame={Math.round(rt * 30)} />
  <SpeedLines startFrame={PUNCH.pillow} tone="light" flash frame={Math.round(rt * 30)} />
  <SirenWash f={f} />
  <GuiltyStamp f={f} hit={PUNCH.twist} width={width} />
  {f >= ANALOGY.from && f < ANALOGY.to && <NoxbitPillHUD label="IT'S LIKE..." state="active" enterFrame={ANALOGY.from} exitFrame={ANALOGY.to} accent="cyan" frame={f} />}
</AbsoluteFill>);
