// TEMPLATE set: the cinematic set kits (engine/kits/cine: wetStreetNight, cosyInterior, autumnPark, backStreetNight) + story props.
// Rendered before (SetBefore) and after (SetAfter) the characters. Pick the kit per shot in layout.ts KIT_OF.
// Pre-wired slots (search "SLOT"): frame-0 ShockProp + thumbnail badge, AnalogyProp (~0:35), BlueCat (one shot), status pill in the Overlay.
// Everything is a pure function of the frame. Overlay = optional 2D DOM layer under the captions (props f, rt, width, height).
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill} from 'remotion';
import type {Tod} from '../../engine/look/look';
import {CINE_KITS} from '../../engine/kits/cine';
import {NoxbitPillHUD, AnalogyCutaway, makeThumbnail} from '../../engine/noxbit/NoxbitFX';   // also available: Sparks, BreakerSnap, RevokedStamp, Clipboard, StatBoard3D, XRayCutaway
// STUDIO V3 (CLAUDE.md s10, gate V3): ProceduralMaterials on every major wall / floor, >= 2 comic accents, XRayShell for engineering cutaways.
// Reusing a shared set? import it from ENVIRONMENTS' `source` and ALWAYS pass v3: <BankLobby v3 /> (textures + sunbeams; engine/noxbit/reuseSkins.tsx).
import {SpeedLines, RadialStarburst, VolumetricSunbeam, XRayShell} from '../../engine/noxbit/NoxbitFX';
import {brickWall, woodPlank, metalRivet, cobblestone, carpetPattern, plasterWall} from '../../engine/look/ProceduralMaterials';
import {THUMBNAIL, ANALOGY, SHOT_START, LIGHT_SHIFT} from './timeline';
import {SHOCK_P, ANALOGY_P, CAT_P, THUMB, OFFER_P, kitOf, spotOf} from './layout';
import {shotAt} from '../../engine/core/clock';
import {PUNCH} from './takes';
import {BurstHit, burstSfx} from '../../engine/noxbit/BurstHit';   // DIRECTING KIT (CLAUDE.md s15): full-screen burst on the 1-2 biggest beats
import {NoxbitCat} from '../../engine/props/NoxbitCat';
import {ActionFX} from '../../engine/noxbit/ActionFX';   // dust on jump landings, impact stars on hits (pairs with ACTION_SFX)
import {ContactAO} from '../../engine/environment/AmbientLife';
import {FlatGround, FLAT_GROUND_COLOURS} from '../../engine/environment/FlatGround';
void VolumetricSunbeam; void XRayShell; void brickWall; void metalRivet; void carpetPattern; void plasterWall; void cobblestone;   // pre-imported for story props
import type {Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};   // e.g. {voice: '<id>/voice.wav', bed: '<id>/bed.wav'} (files in public/)
export const useSetData = () => null;
type P = {d: unknown; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

/** SLOT 1: Frame 0 VISUAL SHOCK (engine makeThumbnail: frame-0-only hero spotlight + rim light, badge, safe-box camera). Replace the stack of gold blocks with the story's absurd hero prop (bright, high contrast, huge). */
const ShockProp: React.FC = () => (<group position={SHOCK_P}>
  {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[(i % 2) * 0.05, i * 0.42, 0]} castShadow><boxGeometry args={[0.9 - i * 0.1, 0.4, 0.6]} /><meshStandardMaterial color="#ffc94a" roughness={0.3} emissive="#ff9a1f" emissiveIntensity={0.25} /></mesh>)}
  <pointLight position={[0, 1.4, 1]} color="#ffe2b0" intensity={1.2} distance={4} decay={1.5} />
</group>);
/** SLOT 4: ~0:35 ANALOGY. engine AnalogyCutaway scales this picture in at ANALOGY.from and out at ANALOGY.to; replace the children with a real prop / mini-scene. */
const AnalogyProp: React.FC<{f: number}> = ({f}) => (
  <AnalogyCutaway from={ANALOGY.from} to={ANALOGY.to} frame={f} position={ANALOGY_P} accent="cyan">
    <mesh castShadow><boxGeometry args={[1.2, 0.8, 0.5]} /><meshStandardMaterial color="#38bdf8" roughness={0.3} /></mesh>
  </AnalogyCutaway>
);/** SLOT 3: the official hidden Dark Blue Cat (engine/props/NoxbitCat: #1E3A8A + toon outline, cyan blinking eyes, swishing tail, grounded at y 0).
 *  Background, low, never over the action. Put CAT_P on a floor / shelf / post top; rotationY turns it toward the camera. */
const BlueCat: React.FC = () => <NoxbitCat position={CAT_P} rotationY={-0.5} />;

/** SLOT 6: the key prop of s04 on a plank stand (filmed by takes.ts povProp over the hero's shoulder). Replace with the story's note / ticket / coin. */
const OfferCard: React.FC = () => (<group position={[OFFER_P[0], 0, OFFER_P[2]]}>
  <mesh position={[0, (OFFER_P[1] - 0.12) / 2, 0]} material={woodPlank({turn: true})} castShadow><boxGeometry args={[0.08, OFFER_P[1] - 0.12, 0.08]} /></mesh>
  <mesh position={[0, 0.02, 0]} material={woodPlank()} castShadow><boxGeometry args={[0.4, 0.04, 0.4]} /></mesh>
  <ContactAO position={[0, 0, 0]} size={[0.4, 0.4]} />
  <mesh position={[0, OFFER_P[1], 0]} rotation={[0, Math.PI / 2, 0.35]} castShadow><boxGeometry args={[0.32, 0.22, 0.02]} /><meshStandardMaterial color="#ffc94a" roughness={0.3} emissive="#ff9a1f" emissiveIntensity={0.3} /></mesh>
</group>);

const TH = makeThumbnail({...THUMB, prop: {...THUMB.prop, node: <ShockProp />}, badge: THUMBNAIL.headline});

export const SetBefore: React.FC<P> = ({f, st, cam}) => {
  const shot = f < 0.5 ? 's01' : shotAt(f).name, Kit = CINE_KITS[kitOf(shot)].Set, here = spotOf(shot);
  return (<>
    <Kit f={f} cam={cam} talk={kitOf(shot) === 'cosyInterior'} />
    {/* FLAT CARTOON LOOK (CLAUDE.md s14): flat colour over the outdoor kits' photo floors (interiors keep theirs) */}
    {FLAT_GROUND_COLOURS[kitOf(shot)] && <FlatGround at={here} color={FLAT_GROUND_COLOURS[kitOf(shot)]} />}
    {/* the prop only: frame 0 is lit by look.ts CINE (TH.Scene's own key light would sit inside a kit's walls) */}
    {st.story.thumb && <ShockProp />}
    {st.story.analogy && <AnalogyProp f={f} />}
    <ActionFX f={f} people={st.people} cam={cam} dust={{soft: true, color: '#b9b4a8'}} />   {/* Short #13: soft flat dust (white puffs read as balls) */}
    {st.story.cat && <BlueCat />}
    {st.story.offer && <OfferCard />}
    {/* SLOT 7: comic accent 2 (3D) behind the hero on the twist punch (story frames; the crash itself is takes.ts PUNCH.twist) */}
    <RadialStarburst position={[here[0], 1.6, here[2]]} revealFrame={SHOT_START.s16 + 4} hideFrame={SHOT_START.s17} style="comic" radius={1.3} frame={f} />
  </>);
};
export const SetAfter: React.FC<P> = () => null;

/** 2D overlay. SLOT 1: badge on frame 0 (2-4 bold words, top safe zone, never over the face / prop). SLOT 4: status pill during the analogy. */
export const Overlay: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, rt, width}) => (<AbsoluteFill style={{pointerEvents: 'none'}}>
  <TH.Badge f={f} width={width} />
  {/* SLOT 7: comic accent 1 (2D): speed lines on the hook crash zoom (real frames, same as CAM_FX) */}
  <SpeedLines startFrame={PUNCH.hook} tone="light" flash frame={Math.round(rt * 30)} />
  {/* DIRECTING KIT: the burst hit on the twist (rays on the screen edges, the hero visible in the middle); max 2 per Short */}
  <BurstHit startFrame={PUNCH.twist} frame={Math.round(rt * 30)} len={7} fade={4} color="#2563EB" />
  {f >= ANALOGY.from && f < ANALOGY.to && <NoxbitPillHUD label="IT'S LIKE..." state="active" enterFrame={ANALOGY.from} exitFrame={ANALOGY.to} accent="cyan" frame={f} />}
</AbsoluteFill>);
/** every body action gets its sound (jump whoosh + landing thud, impact thud + pop, head-overlay pops): engine audio/sfxSync actionTriggers */
export const ACTION_SFX = true;
/** extra sounds (real frames): the burst hit's pop + sting */
export const SFX_EVENTS = [...burstSfx(PUNCH.twist)];
