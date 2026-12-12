// TEMPLATE set: the cinematic set kits (engine/kits/cine: wetStreetNight, cosyInterior, autumnPark, backStreetNight) + story props.
// Rendered before (SetBefore) and after (SetAfter) the characters. Pick the kit per shot in layout.ts KIT_OF.
// Pre-wired slots (search "SLOT"): frame-0 ShockProp + thumbnail badge, AnalogyProp (~0:35), BlueCat (one shot), status pill in the Overlay.
// Everything is a pure function of the frame. Overlay = optional 2D DOM layer under the captions (props f, rt, width, height).
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {CINE_KITS} from '../../engine/kits/cine';
import {NoxbitPillHUD, makeThumbnail, SpeedLines, RadialStarburst, VolumetricSunbeam, Clipboard, RevokedStamp, NoxbitCat} from '../../engine/noxbit/NoxbitFX';
import {ActionFX} from '../../engine/noxbit/ActionFX';   // dust on jump landings, impact stars on hits
import {StickCrowd} from '../../engine/environment/StickCrowd';
import {THUMBNAIL, ANALOGY, SHOT_START} from './timeline';
import {parkWalk, DROP, MOUND_P, CAT_P, THUMB, CROWD_C, HELI_C, CLIPBOARD_P, OFFICIAL_P, SEA_O, HARBOUR_O, BARGE_H, add, kitOf, spotOf} from './layout';
import {shotAt} from '../../engine/core/clock';
import {PUNCH} from './takes';
import {BurstHit, burstSfx} from '../../engine/noxbit/BurstHit';
import {wordF} from './cues';
import {HarbourWorld, SeaWorld, Helicopters, Tshirt, PartyDress, PartyHall, Incinerator, Mound, Bin, FlatGround, ParkGround, Dog, Leash} from './world';
import {SUPPORT_COLOURS, SIDE} from './cast';
import type {Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '13_garbage_barge/voice.wav', bed: '13_garbage_barge/bed.wav'};   // after audio.cmd: {voice: '13_garbage_barge/voice.wav', bed: '13_garbage_barge/bed.wav'} (files in public/)
/** Files that must load before frame 0. EMPTY on purpose (decision 5): the harbour, the sea, the barge, the pile, the helicopters, the gulls and every prop are procedural,
 *  and the kits' own HDRIs / textures (venice_sunset, brown_planks_05, Barrel_01 ...) are preloaded by the engine, so nothing here can block a render. */
const PH = (id: string) => `assets/models/polyhaven/${id}/${id}_1k.gltf`;
export const ASSETS: string[] = ['trashbag', 'compost_bags', 'compost_bag_02', 'cardboard_box_01', 'old_tyre', 'lifebuoy', 'ocean_buoy', 'street_rat'].map(PH);
export const useSetData = () => null;
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

// frame 0: the world already holds the hero prop (the pile + barge), so the thumbnail's own prop node is empty
const TH = makeThumbnail({...THUMB, prop: {...THUMB.prop, node: <group />}, badge: THUMBNAIL.headline});

export const SetBefore: React.FC<P> = ({f, st, cam}) => {
  const shot = f < 0.5 ? 's01' : shotAt(f).name, kit = kitOf(shot), here = spotOf(shot);
  const hf = wordF('s05', 'helicopters'), n0 = wordF('s05', 'no', 0), n1 = wordF('s05', 'no', 1);
  // the clipboard travels with the official (his s02 walk-in) and only exists while he is on stage (it used to float alone on the quay in s03)
  const offP = st.people.find((q) => q.who === SIDE)?.p, CB = offP ? add(CLIPBOARD_P, [offP[0] - OFFICIAL_P[0], 0, offP[2] - OFFICIAL_P[2]]) : CLIPBOARD_P;
  return (<>
    {kit === 'harbourNight' && <>
      <HarbourWorld f={f} shot={shot} />
      {offP && (shot === 's02' || shot === 's05') && <group position={CB}><Clipboard /></group>}
      {shot === 's05' && <>
        <RevokedStamp position={add(CB, [0, 0.07, 0.03])} hitFrame={n0} text="NO" sub="" width={0.22} frame={f} />
        <RevokedStamp position={add(CB, [0.01, -0.07, 0.03])} hitFrame={n1} text="NO" sub="" width={0.22} frame={f} />
        <Helicopters f={f} base={HELI_C} />
        <StickCrowd frame={f} cam={cam} layout={{kind: 'area', center: CROWD_C, size: [5, 3], count: 24}} action="watch" face={add(BARGE_H, [0, 1, 0])} react={hf} palette={SUPPORT_COLOURS.concat(['#2b3a67', '#d8d3c6'])} hats={{color: '#1b1b1b', share: 0.3}} />
      </>}
    </>}
    {kit === 'bargeSea' && <>
      <SeaWorld f={f} shot={shot} cam={cam} />
      {shot === 's09' && <Tshirt />}
      {shot !== 's04' && shot !== 's06' && !(shot === 's08' && f >= wordF('s08', 'garbage')) && <VolumetricSunbeam from={add(SEA_O, [-14, 16, 10])} to={add(SEA_O, [3, 0, -2])} width={3} spread={1.6} shafts={5} intensity={0.28} color="#ffd9a0" frame={f} />}
    </>}
    {kit === 'partyHall' && <><PartyHall f={f} /><PartyDress f={f} /></>}
    {kit === 'cosyInterior' && <>
      <CINE_KITS.cosyInterior.Set f={f} cam={cam} talk />
      <PartyDress f={f} />
      <VolumetricSunbeam from={add(here, [2.6, 2.6, -1.4])} to={add(here, [0.4, 0, 0.2])} width={0.9} spread={1.5} shafts={4} intensity={0.22} color="#7aa8ff" frame={f} />
    </>}
    {kit === 'backStreetNight' && <><CINE_KITS.backStreetNight.Set f={f} cam={cam} /><FlatGround at={here} color="#6d6460" size={40} /><Incinerator f={f} /></>}
    {kit === 'autumnPark' && <>
      <CINE_KITS.autumnPark.Set f={f} cam={cam} /><ParkGround at={here} /><Mound /><Bin />
      {(() => { const w = parkWalk(f, SHOT_START.s11), u = w.dir, n: [number, number] = [-u[1], u[0]], d = add(w.p, [u[0] * 0.75 + n[0] * 0.55, 0, u[1] * 0.75 + n[1] * 0.55]);
        return <><Dog f={f} p={d} yaw={Math.atan2(-u[1], u[0])} /><Leash a={add(w.p, [n[0] * 0.3 + u[0] * 0.1, 0.7, n[1] * 0.3 + u[1] * 0.1])} b={add(d, [u[0] * 0.27, 0.47, u[1] * 0.27])} /></>; })()}
      {/* the mound sits in the low sun's shadow: a soft cool fill so its bags read instead of going navy */}
      <pointLight position={add(MOUND_P, [0.5, 3.2, 5.5])} intensity={18} distance={16} decay={1.3} color="#dfe6ff" />
    </>}
    <ActionFX f={f} people={st.people} cam={cam} dust={{soft: true, color: '#b9b4a8'}} />
    {st.story.cat && <NoxbitCat position={CAT_P} rotationY={-0.5} scale={0.75} />}
  </>);
};
export const SetAfter: React.FC<P> = () => null;

/** 2D overlay: the frame-0 badge, speed lines on the hook crash, the analogy pill */
export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, rt, width}) => (<AbsoluteFill style={{pointerEvents: 'none'}}>
  <TH.Badge f={f} width={width} />
  <SpeedLines startFrame={PUNCH.hook} tone="light" flash frame={Math.round(rt * 30)} />
  <SpeedLines startFrame={PUNCH.belize} tone="amber" frame={Math.round(rt * 30)} />
  {/* DIRECTING KIT: full-screen burst on the 2 biggest beats (CLAUDE.md s15): "Belize" (the board hits 9) and the landfill reveal */}
  <BurstHit startFrame={PUNCH.belize} frame={Math.round(rt * 30)} len={7} fade={4} color="#2563EB" center={[0.42, 0.43]} />
  <BurstHit startFrame={PUNCH.exact} frame={Math.round(rt * 30)} len={7} fade={4} color="#38BDF8" center={[0.45, 0.45]} />
  {f >= ANALOGY.from && f < ANALOGY.to && <NoxbitPillHUD label="IMAGINE..." state="active" enterFrame={ANALOGY.from} exitFrame={ANALOGY.to} accent="cyan" frame={f} />}
</AbsoluteFill>);
void HARBOUR_O;

/** every body action gets its sound (jump whoosh + landing thud, impact thud + pop, head-overlay pops): engine audio/sfxSync actionTriggers */
export const ACTION_SFX = true;
/** the burst hits' pop + sting (real frames) */
export const SFX_EVENTS = [...burstSfx(PUNCH.belize), ...burstSfx(PUNCH.exact),
  {frame: SHOT_START.s03 + DROP.t0, sound: 'whoosh', gainDb: -11}, {frame: SHOT_START.s03 + DROP.land, sound: 'thud', gainDb: -3}];   // E: the bag drop (story = real frames)
