// "The shopping cart nobody would touch" - Ricks-Clips-style short (formula C). v1: no voice, estimated word timings.
import '@fontsource/archivo-black/400.css';
import React, {Suspense, useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, Audio, staticFile, delayRender, continueRender, cancelRender, getInputProps} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {EffectComposer} from '@react-three/postprocessing';
import {BlendFunction, BloomEffect, NoiseEffect, ToneMappingEffect, ToneMappingMode} from 'postprocessing';
import * as THREE from 'three';
import {InkPass, GradeEffect, GradeParams, LensBlur} from '../look/ink';
import {LOOK_LIGHT, LOOK_FOG, LOOK_CHAR_TINT, LOOK_HALO, LOOK_GRADE, LOOK_BLACK, LOOK_BLOOM, LOOK_NOISE, LOOK_DOF, LOOK_BG, LOOK_PREM, LOOK_COLOUR, ACTIVE_PRESET, presetGrade, todAt, X, XV} from '../look/look';
import {AOPass, PREM, ColourEffect, paintNight} from '../look/premium';
import {TOTAL, shotAt, type V3, warp, realOf} from '../core/clock';
import {stage, velocities} from '../core/staging';
import {camAt, applyCam, flashAt, Cam, CAM_FX} from '../camera/camera';
import {hitStopFrame} from '../camera/punch';   // STUDIO V4 C4: hitStop() freezes the story clock (camera stays on the real clock)
import {IrisLayer} from '../noxbit/transitions';   // STUDIO V3 Chunk 2: irisWipe() entries of the story's CAM_FX
import {Character, setCharTint} from '../chars/rig';
import {Scarves} from '../chars/ScarfMesh';   // cloth scarf (opt-in PersonP.scarf; renders nothing when nobody wears one)
import {setFaceLight, sunOffset} from '../chars/faceLight';   // engine v2: face light (no-op in the lite tier)
import {WORDS, CAPS} from '@story/timeline';
import {INTERIOR} from '@story/look';
import * as STORY_LOOK from '@story/look';
/** optional story hook (Short #2): per-shot shadow bounds / bias / fill / shadows-off. Stories that do not export LIGHT_FX are unchanged. */
type LightFx = {fog?: {near: number; far: number}; ink?: {farOpacity: number; fadeNear: number; fadeFar: number}; aoRadius?: number; shadows: boolean; extent: number; bias: number; normalBias: number; fill: number; fillSky: string; fillGround: string};
const lightFx = (shot: string): LightFx | null => { const h = (STORY_LOOK as any)['LIGHT_FX']; return typeof h === 'function' ? h(shot) : null; };
import {AUDIO, SetBefore, SetAfter, useSetData} from '@story/set';
import * as STORY_SET from '@story/set';
/** optional story hook: a 2D (DOM) overlay drawn over the 3D picture, under the captions (e.g. NoxbitPillHUD). f = the story's
 *  warped frame, rt = real seconds. Stories that do not export Overlay are unchanged. */
type OverlayProps = {f: number; rt: number; width: number; height: number};
const Overlay = (STORY_SET as any)['Overlay'] as React.FC<OverlayProps> | undefined;
/** Day 2: auto-synced Studio v3 SFX (engine/audio/sfxSync.ts). Optional story hooks in set.tsx: SFX_EVENTS (extra cues), AUTO_SFX = false (off). */
import {SfxTrack} from '../audio/SfxTrack';
import type {SfxCue} from '../audio/sfxSync';
const SFX_EVENTS = ((STORY_SET as any)['SFX_EVENTS'] as SfxCue[] | undefined) ?? [];
const AUTO_SFX = (STORY_SET as any)['AUTO_SFX'] !== false;
/** STUDIO V5: pose snap / contact sounds from PersonP.beats (sfxSync beatTriggers). set.tsx POSE_SFX = false turns them off. */
const POSE_SFX = (STORY_SET as any)['POSE_SFX'] !== false;
/** ACTION SFX (opt-in): set.tsx `export const ACTION_SFX = true` = sounds on jump / impact / comic head overlays (sfxSync actionTriggers) */
const ACTION_SFX = (STORY_SET as any)['ACTION_SFX'] === true;
const storyFrameAt = (r: number) => warp(r / 30) * 30;
import {moodAt} from '../kits/grocery/store';
import {moodPaletteAt, type ToonLight} from '../look/studio';   // Studio v3.5: MOOD target palette (noirBlue = the pre-v3.5 constants)
/** STUDIO V4 Chunk 2: optional story hook look.ts `export const TOON_LIGHT = toonLight()` = stylized 3-point toon rig (key / warm fill / rim + Fresnel) */
import {setCapsuleLight, setCapsuleRamp} from '../characters/NoxbitCharacter';
const TOON = (STORY_LOOK as any)['TOON_LIGHT'] as ToonLight | undefined;
/** STUDIO V4 Chunk 3: optional story hook look.ts `export const CONTACT_AO = contactAO()` = soft contact AO under the feet that follows hops / squash (both rigs) */
import {setContactAO, type ContactAOOpts} from '../environment/AmbientLife';
/** optional story hook look.ts `SHOT_LOOK(shot)`: final chroma + key / rim / ambient-fill multipliers for single shots. Unset = unchanged. */
type ShotLook = {chroma: number; key: number; rim: number; fill: number};
const shotLook = (shot: string): ShotLook | null => { const h = (STORY_LOOK as any)['SHOT_LOOK']; return typeof h === 'function' ? h(shot) : null; };
const CONTACT = (STORY_LOOK as any)['CONTACT_AO'] as Required<ContactAOOpts> | undefined;
setContactAO(CONTACT ?? null);
export {TOTAL};
const plane = new THREE.PlaneGeometry(1, 1);

// <CAM>  camera v3 lives in ./camera.ts (subject-driven framing solver, real-time clock, shot list in SHOTLIST.md)
const Rig: React.FC<{c: Cam}> = ({c}) => {
  const {camera} = useThree(); applyCam(camera as THREE.PerspectiveCamera, c);
  return null;
};
// </CAM>

// ---------- mood: 0 = warm store, 1 = blue night (day 3 + dust) ----------

// ---------- lights ----------
const col = (h: string) => new THREE.Color(h);
const mix = (a: string, b: string, k: number) => col(a).lerp(col(b), k);
const glowTex = (() => { if (typeof document === 'undefined') return null as any; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const shaftTex = (() => { if (typeof document === 'undefined') return null as any; const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d')!;
  const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(255,255,255,0.9)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const LAMPS: V3[] = [[0, 2.95, -10], [0, 2.95, -6], [0, 2.95, -2], [0, 2.95, 1.5]];

// ---------- STUDIO V5 practicals: optional story hook `export const PRACTICALS = (shot, f) => Practical[]` in look.ts ----------
/** p = position, color (default warm #ffb35e), i = intensity (default 10), dist (6), flicker 0..1 (0 = steady, 0.3 = candle / torch),
 *  glow = draw a soft additive halo + bright core at the light (default true), shadow = cast shadows (one per shot at most: costly) */
export type PracticalLight = {p: V3; color?: string; i?: number; dist?: number; flicker?: number; glow?: boolean | number; shadow?: boolean};
const practicalsAt = (shot: string, f: number): PracticalLight[] => { const P = (STORY_LOOK as any)['PRACTICALS']; return typeof P === 'function' ? (P(shot, f) ?? []) : []; };
const flick = (f: number, i: number) => 0.55 * Math.sin(f * 0.83 + i * 1.7) + 0.3 * Math.sin(f * 2.31 + i * 0.6) + 0.15 * Math.sin(f * 5.7 + i * 2.9);
const prGlowTex = (() => { if (typeof document === 'undefined') return null as any; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,0.55)'); r.addColorStop(0.5, 'rgba(255,255,255,0.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const Practical: React.FC<{q: PracticalLight; f: number; i: number}> = ({q, f, i}) => {
  const col = q.color ?? '#ffb35e', fl = 1 + (q.flicker ?? 0) * flick(f, i) * 0.5, I = (q.i ?? 10) * fl, gs = q.glow === false ? 0 : typeof q.glow === 'number' ? q.glow : 1;
  return (<>
    <pointLight position={q.p} color={col} intensity={I} distance={q.dist ?? 6} decay={1.5} castShadow={!!q.shadow} shadow-bias={-0.0004} shadow-radius={3} />
    {gs > 0 && prGlowTex && <sprite position={q.p} scale={[0.9 * gs * fl, 0.9 * gs * fl, 1]}><spriteMaterial map={prGlowTex} color={col} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></sprite>}
  </>);
};

const Lights: React.FC<{f: number; extra: string[]; at: THREE.Vector3; cam?: THREE.Vector3}> = ({f, extra, at, cam}) => {
  const k = moodAt(f), MP = moodPaletteAt(moodAt, f), spotT = useMemo(() => new THREE.Object3D(), []), keyT = useMemo(() => new THREE.Object3D(), []), poolT = useMemo(() => new THREE.Object3D(), []);
  const sh = shotAt(f), wk = !!INTERIOR && INTERIOR.shots.includes(sh.name), ox = wk ? INTERIOR.centre[0] : Math.max(-40, Math.min(40, at.x)), oz = wk ? INTERIOR.centre[1] : Math.max(2, Math.min(16, at.z));
  const sw = extra.includes('sunsweep') ? (sh.t - 0.5) * 2 : 0;   // time-lapse: the sun swings across the street
  const P = LOOK_PREM, IN = wk ? P.interior : null;   // PREMIUM: the workshop is an interior lit by its practical lamp
  keyT.position.set(ox, 0, oz); poolT.position.set(...(IN ? INTERIOR.pool : [2.6, 0, 2.7]) as V3);
  const NP = ACTIVE_PRESET, L0 = NP ? NP.light : LOOK_LIGHT[todAt(f)];   // LOOK rig (or the story's optional preset)
  const L = {...L0, hemiI: L0.hemiI * XV('fill', 1), ambI: L0.ambI * XV('fill', 1), sunI: L0.sunI * XV('sun', 1)};   // XV: A/B overrides only
  { const ev = XV('ev', 1); L.sunI *= ev; L.hemiI *= ev; L.ambI *= ev; L.rimI *= ev; L.bounceI *= ev; }
  const T = TOON;
  if (T) { L.sun = T.key.color; L.sunI = T.key.intensity * XV('ev', 1); L.shadowRadius = T.key.shadowRadius; L.hemiI *= T.fill.ambient; L.ambI *= T.fill.ambient; L.rim = T.rim.color; L.rimI = T.rim.intensity * XV('ev', 1); }
  if (IN) { L.sunI *= IN.sun; L.hemiI *= IN.sky; L.ambI *= IN.amb; L.rimI *= IN.rim; }
  const SL = shotLook(sh.name);
  if (SL) { L.sunI *= SL.key; L.rimI *= SL.rim; L.hemiI *= SL.fill; L.ambI *= SL.fill; }
  // PREMIUM shadows: the light sits P.shadow.dist m away along the sun direction and its shadow camera covers +-extent m, so
  // off-screen buildings / awnings / cars throw their shadows into the frame (v4: dist 0 = 13 m, +-11 m)
  const FX = lightFx(sh.name);
  const SH = FX ? FX.extent : P.shadow.extent, SM = P.shadow.mapSize;
  const sunD = sunOffset(L.sunOff, sw); PREM.premSunDir.value.copy(sunD).normalize();
  const sd = PREM.premSunDir.value, sunP: V3 = P.shadow.dist > 0 ? [ox + sd.x * P.shadow.dist, sd.y * P.shadow.dist, oz + sd.z * P.shadow.dist] : [ox + sunD.x, sunD.y, oz + sunD.z];
  const sun = mix(L.sun, MP.sun, k), amb = mix(L.amb, MP.amb, k);
  const spot = extra.includes('spot') || extra.includes('spot2');
  // rim: fixed back light; a preset may keep it behind the subject as seen from the camera (the light's target is the origin)
  let rimP: V3 = [ox - 4, 4, oz - 9];
  if (NP?.rimFollowsCamera && cam) { const dx = at.x - cam.x, dz = at.z - cam.z, n = Math.hypot(dx, dz) || 1; rimP = [(dx / n) * 9 + (dz / n) * 4, 4, (dz / n) * 9 - (dx / n) * 4]; }
  // STUDIO V4 toon rig: rim always behind the subject (from the camera), fill from the camera side opposite the key, low + warm
  let fillP: V3 = [0, 1, 8];
  if (T && cam) {
    const dx = at.x - cam.x, dz = at.z - cam.z, n = Math.hypot(dx, dz) || 1, ux = dx / n, uz = dz / n;
    rimP = [ux * 9 + uz * 3, T.rim.height, uz * 9 - ux * 3];
    const side = Math.sign(ux * sunD.z - uz * sunD.x) || 1, a = side * 0.9, cx = -ux, cz = -uz;   // camera-ward vector rotated ~50 deg away from the key
    fillP = [(cx * Math.cos(a) - cz * Math.sin(a)) * 8, T.fill.height, (cx * Math.sin(a) + cz * Math.cos(a)) * 8];
    setCapsuleRamp(T.ramp);
    setCapsuleLight({rimColor: mix(T.rim.color, MP.rim, k), rim: T.rim.fresnel * (1 + 0.6 * k) * (SL?.rim ?? 1), edge: T.rim.edge, dir: new THREE.Vector3(...rimP)});
  }
  spotT.position.set(...(extra.includes('spot2') ? [1.2, 0, 1.2] as V3 : [0, 0, 1.2] as V3));
  return (<>
    <primitive object={spotT} /><primitive object={keyT} /><primitive object={poolT} />
    <ambientLight intensity={L.ambI + MP.ambI * k} color={amb} />
    {/* sky = warm, floor bounce = teal tile / blue at night */}
    <hemisphereLight args={[mix(L.skyFill, MP.sky, k), mix(L.groundFill, MP.ground, k), L.hemiI + MP.hemiI * k]} />
    {/* key: high warm sun (open roof, so the facade only shades the front strip) */}
    {FX && FX.fill > 0 && <hemisphereLight args={[FX.fillSky, FX.fillGround, FX.fill]} />}
    <directionalLight position={sunP} target={keyT} intensity={L.sunI + MP.sunI * k} color={sun} castShadow={FX ? FX.shadows : true} shadow-mapSize={[SM, SM]}
      shadow-camera-left={-SH} shadow-camera-right={SH} shadow-camera-top={SH} shadow-camera-bottom={-SH} shadow-camera-near={1} shadow-camera-far={P.shadow.far} shadow-bias={FX ? FX.bias : NP ? NP.shadow.bias : -0.0004} shadow-normalBias={FX ? FX.normalBias : NP ? NP.shadow.normalBias : 0.03} shadow-radius={L.shadowRadius} />
    {/* rim / back light: cool in the day, ice-blue at night */}
    <directionalLight position={rimP} intensity={L.rimI + MP.rimI * k} color={mix(L.rim, MP.rim, k)} />
    {/* STUDIO V4 toon rig: warm soft fill (no shadow); in a mood shift it cools toward the palette sky and dims a little */}
    {T && <directionalLight position={fillP} intensity={T.fill.intensity * (1 - 0.35 * k)} color={mix(T.fill.color, MP.sky, k)} />}
    {/* warm bounce from the floor side facing the camera */}
    <directionalLight position={[0, -2, 6]} intensity={L.bounceI * (1 - k + MP.bounce * k)} color={L.bounce} />
    {spot && <spotLight position={[0.3, 3.4, 1.6]} target={spotT} angle={0.38} penumbra={0.9} intensity={70} color={'#fff0d4'} castShadow shadow-bias={-0.0004} />}
    {/* practical lamp pool for the blue evening */}
    {k > 0.02 && MP.practicals > 0 && <spotLight position={[2.6, 3.0, 2.3]} target={poolT} angle={0.62} penumbra={1} decay={1.6} distance={9} intensity={22 * k} color={'#ffb35e'} />}
    {k > 0.02 && MP.practicals > 0 && <pointLight position={[2.6, 2.6, 4.6]} intensity={4 * k} distance={7} color={'#7f9cff'} />}
    {k < 0.98 && <pointLight position={[0, 2.8, 1.5]} intensity={5 * (1 - k)} distance={9} color={'#ffcf8a'} />}
    {wk && !IN && <pointLight position={INTERIOR.warm} intensity={14} distance={9} decay={1.4} color={'#ffd9a0'} />}
    {IN && <spotLight position={INTERIOR.lamp} target={poolT} angle={0.95} penumbra={0.85} intensity={IN.lamp} distance={8} decay={1.5} color={'#ffcf8a'} castShadow shadow-bias={-0.0004} shadow-radius={4} />}
    {IN && <pointLight position={INTERIOR.lampPt} intensity={4} distance={5} decay={1.6} color={'#ffcf8a'} />}
    {/* COLOUR v2: cool daylight from the street side of the workshop (complementary to the warm lamp pool) */}
    {IN && IN.cool > 0 && <pointLight position={INTERIOR.cool} intensity={IN.cool} distance={8} decay={1.4} color={'#8eaaf0'} />}
    {/* STUDIO V5: story practicals (look.ts PRACTICALS): street lamps, torches, lanterns, monitor glow; deterministic flicker */}
    {practicalsAt(sh.name, f).map((q, i) => <Practical key={`pr${i}`} q={q} f={f} i={i} />)}
  </>);
};

// ---------- fx: contact shadows, character halos, lamp glows, light shafts ----------
const addMat = (c: string, o: number, map: THREE.Texture) => new THREE.MeshBasicMaterial({color: c, map, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
const FX: React.FC<{f: number; people: {p: V3}[]; carts: {p: V3}[]; cam: THREE.Vector3}> = ({f, people, carts, cam}) => {
  const k = moodAt(f), MP = moodPaletteAt(moodAt, f);
  const mats = useMemo(() => ({
    contact: new THREE.MeshBasicMaterial({color: '#0a0818', map: glowTex, transparent: true, opacity: 0.6, depthWrite: false, fog: false}),
    halo: addMat('#ffffff', 0.2, glowTex), lamp: addMat('#ffffff', 0.8, glowTex), shaft: addMat('#ffffff', 0.1, shaftTex),
  }), []);
  const H = ACTIVE_PRESET ? ACTIVE_PRESET.halo : LOOK_HALO[todAt(f)]; mats.halo.color.set(mix(H.color, MP.halo, k)); mats.halo.opacity = (H.opacity + MP.haloO * k) * (TOON ? TOON.rim.halo : 1);   // LOOK (+ V4 toon rig: stronger card rim halo)
  mats.lamp.color.set(mix('#ffd490', MP.lamp, k)); mats.lamp.opacity = 0.5 + 0.2 * k;
  mats.shaft.color.set(mix('#ffe0a8', MP.shaft, k)); mats.shaft.opacity = 0.11 * (1 - k + MP.shaftKeep * k);
  mats.contact.opacity = 0.55 + 0.1 * k;
  const ry = (p: V3) => Math.atan2(cam.x - p[0], cam.z - p[2]);
  return (<>
    {carts.map((c, i) => <mesh key={'c' + i} geometry={plane} material={mats.contact} rotation={[-Math.PI / 2, 0, 0]} position={[c.p[0], 0.008, c.p[2]]} scale={[1.0, 0.7, 1]} renderOrder={1} />)}
    {people.map((p, i) => <group key={'p' + i}>
      {(!CONTACT || CONTACT.keepLegacy) && <mesh geometry={plane} material={mats.contact} rotation={[-Math.PI / 2, 0, 0]} position={[p.p[0], 0.009, p.p[2]]} scale={[0.95, 0.55, 1]} renderOrder={1} />}
      <mesh geometry={plane} material={mats.halo} rotation={[0, ry(p.p), 0]} position={[p.p[0] - Math.sin(ry(p.p)) * 0.12, 0.95, p.p[2] - Math.cos(ry(p.p)) * 0.12]} scale={[1.7, 2.3, 1]} renderOrder={-1} />
    </group>)}
    {!(STORY_LOOK as any)['NO_STORE_FX'] && LAMPS.map((l, i) => <mesh key={'l' + i} geometry={plane} material={mats.lamp} position={[l[0], l[1] - 0.12, l[2] + 0.2]} rotation={[0, ry(l), 0]} scale={1.3} />)}
    {!(STORY_LOOK as any)['NO_STORE_FX'] && [[-0.9, -3], [0.7, -7], [0.2, 0]].map(([x, z], i) => <mesh key={'s' + i} geometry={plane} material={mats.shaft} position={[x, 1.8, z]} rotation={[0, 0.5, 0.28]} scale={[0.9, 4, 1]} />)}
  </>);
};

// ---------- post ----------
const GRADE_DAY: GradeParams = {ky: [0.02, 0.11, 0.25, 0.52, 0.8, 0.94, 1], sat: [1.05, 1.16, 1.0], tintS: [0.022, -0.012], tintM: [0.0, 0.006], tintH: [-0.012, 0.014], vig: [0.3, 0.42]};
const GRADE_NIGHT: GradeParams = {ky: [0.02, 0.1, 0.25, 0.5, 0.78, 0.93, 1], sat: [1.1, 1.0, 0.85], tintS: [0.05, -0.02], tintM: [0.045, -0.02], tintH: [0.015, 0.0], vig: [0.42, 0.36]};
const GRADE = GRADE_DAY;
// DOF (v3): LensBlur from src/v3 after the ink pass; focus = view distance to the current camera subject, blur at
// infinity by shot size (CU 28 px .. WS 7 px @1080), so subjects are sharp and background signs go soft.
const _sv = new THREE.Vector3();
const Post: React.FC<{k: number; mood: ReturnType<typeof moodPaletteAt>; focus: number; cInf: number; tod: ReturnType<typeof todAt>; anchor: THREE.Vector3}> = ({k, mood, focus, cInf, tod, anchor}) => {
  const {camera, scene} = useThree(), f0 = useCurrentFrame();
  const fx = useMemo(() => {
    const b = new BloomEffect({blendFunction: BlendFunction.ADD, intensity: LOOK_BLOOM.intensity, luminanceThreshold: LOOK_BLOOM.threshold, luminanceSmoothing: LOOK_BLOOM.smoothing, mipmapBlur: true, levels: 6, radius: LOOK_BLOOM.radius});   // LOOK
    const g = new GradeEffect(LOOK_GRADE.day, 1); g.black = LOOK_BLACK;
    const n = new NoiseEffect({blendFunction: BlendFunction.OVERLAY, premultiply: true}); n.blendMode.opacity.value = LOOK_NOISE;
    const tm = X('agx') ? ToneMappingMode.AGX : X('aces') ? ToneMappingMode.ACES_FILMIC : X('reinhard') ? ToneMappingMode.REINHARD2 : ToneMappingMode.NEUTRAL;
    const A = LOOK_PREM.ao, ao = new AOPass(camera as THREE.PerspectiveCamera, {radius: XV('aor', A.radius), strength: XV('ao', A.strength), bias: 0.004, color: A.color, scale: A.scale, gain: XV('aog', A.gain)});
    const cv = LOOK_COLOUR ? new ColourEffect(LOOK_COLOUR.day) : null;   // COLOUR v2 hue-aware vibrance (null = v5)
    return {ao, ink: new InkPass(scene, camera as THREE.PerspectiveCamera), bloom: b, tone: new ToneMappingEffect({mode: tm}), grade: g, noise: n, lens: new LensBlur({maxCoC: 18, nearScale: 1.1}), cv};
  }, [camera, scene]);
  fx.lens.focus = Math.max(0.3, focus); fx.lens.cInf = cInf * LOOK_DOF.cInfScale; fx.lens.farDim = 0.08;
  { const G = presetGrade(LOOK_GRADE[tod]); fx.grade.set({...G, sat: [G.sat[0], G.sat[1], XV('hsat', G.sat[2])]}, mood.grade, k); } fx.bloom.intensity = LOOK_BLOOM.intensity + mood.bloom * k;   // LOOK
  fx.grade.chroma = shotLook(shotAt(useCurrentFrame()).name)?.chroma ?? 1;
  // PREMIUM experiments (values move to look.ts once chosen)
  const P = LOOK_PREM;
  // STUDIO V5 optional story hook look.ts `SET_PAINT`: a number 0..1, {amount, desat?, top?: [from, to] m}, or (shot, f) => one of those | null
  { const h = (STORY_LOOK as any)['SET_PAINT'], v = typeof h === 'function' ? h(shotAt(f0).name, f0) : h, o = typeof v === 'number' ? {amount: v} : v;
    PREM.premNight.value.set(o?.amount ?? 0, o?.desat ?? 0.5, o?.top?.[0] ?? 1.6, o?.top?.[1] ?? 4.5); }
  // the story sets' own lit materials get the same paint (once each) right after the scene is assembled, before the frame is drawn:
  // not characters / crowds (NOINK layer only), not unlit (MeshBasic: sky, glows, ink), not glowing materials (lamps, screens)
  useLayoutEffect(() => {
    if (!(STORY_LOOK as any)['SET_PAINT']) return;
    scene.traverse((ob: any) => {
      if (!ob.material || ob.layers.mask === (1 << 3)) return;
      for (const m of Array.isArray(ob.material) ? ob.material : [ob.material]) {
        if (!m || m.userData.premium || m.userData.night || m.isMeshBasicMaterial || m.isSpriteMaterial || m.isShaderMaterial || m.isLineBasicMaterial || m.isPointsMaterial) continue;
        if (m.emissive && m.emissive.getHex() !== 0 && (m.emissiveIntensity ?? 1) > 0.05) { m.userData.night = true; continue; }
        paintNight(m);
      }
    });
  });
  PREM.premCookie.value.x = XV('cookie', P.cookie.strength); PREM.premCookie.value.y = XV('ck', P.cookie.tile); PREM.premMacro.value.x = XV('macro', P.macro); PREM.premMacro.value.w = XV('macroh', P.macroGround); PREM.premGround.value.x = XV('ground', P.ground);
  fx.ao.enabledAO = XV('ao', P.ao.strength) > 0; fx.ao.debug = XV('aodbg', 0);
  { const r = lightFx(shotAt(useCurrentFrame()).name)?.aoRadius; if (r !== undefined) fx.ao.set({radius: XV('aor', r)}); }   // optional story hook: tighter AO radius for small props (laptop)
  { camera.updateMatrixWorld(); _sv.copy(anchor).project(camera); }   // subject light pool follows the camera subject on screen
  // STUDIO V5 optional story hook look.ts `SUBJECT_POOL = {gain, edge, radius}` (or (shot, f) => {...} | null): a light pool on the camera
  // subject + darker frame edges (edge 0.4-0.6 = the moody reference look). Unset / null = the look tier's pool (unchanged).
  const SPh = (STORY_LOOK as any)['SUBJECT_POOL'], SP = typeof SPh === 'function' ? SPh(shotAt(f0).name, f0) : SPh;
  const pool: [number, number, number] = SP ? [SP.gain ?? P.pool.gain, SP.edge ?? P.pool.edge, SP.radius ?? P.pool.radius] : [XV('pool', P.pool.gain), XV('edge', P.pool.edge), XV('poolr', P.pool.radius)];
  fx.ao.set({subj: new THREE.Vector2(_sv.x * 0.5 + 0.5, _sv.y * 0.5 + 0.5), pool, fg: [XV('fg', 0), 0.35, 0.85], focus});
  fx.bloom.luminanceMaterial.threshold = XV('bt', LOOK_BLOOM.threshold); fx.bloom.intensity *= XV('bi', 1);
  fx.ink.set(lightFx(shotAt(useCurrentFrame()).name)?.ink ?? P.ink);   // optional story hook: ink fade distance (aerials)
  if (fx.cv && LOOK_COLOUR) fx.cv.set(LOOK_COLOUR[tod]);
  if (X('nograde')) fx.grade.amount = 0; if (X('nolens')) fx.lens.cInf = 0; if (X('nonoise')) fx.noise.blendMode.opacity.value = 0; if (X('nobloom')) fx.bloom.intensity = 0;
  useEffect(() => () => { fx.ink.dispose(); fx.lens.dispose(); fx.ao.dispose(); }, [fx]);
  return useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ao} dispose={null} /><primitive object={fx.bloom} dispose={null} />{!X('noink') && <primitive object={fx.ink} dispose={null} />}
      <primitive object={fx.lens.pre} dispose={null} /><primitive object={fx.lens.main} dispose={null} />
      {!X('notone') && <primitive object={fx.tone} dispose={null} />}{fx.cv && !X('nocolour') && <primitive object={fx.cv} dispose={null} />}<primitive object={fx.grade} dispose={null} /><primitive object={fx.noise} dispose={null} />
    </EffectComposer>), [fx]);
};

// ---------- captions (matched to Ricks Clips: 1-3 words, lowercase, white heavy + black outline, ~74px@1080 ascender 54px, centre 70 % height, hard swap) ----------
// 1-2 words per caption (a 3rd only if the three are very short, <= 9 letters), break after punctuation or a pause > 0.25 s; synced to WORDS (words.json)
const CAPS12: [number, number][] = (() => {
  const out: [number, number][] = [], len = (i: number) => WORDS[i][0].replace(/[^A-Za-z0-9]/g, '').length;
  let i = 0;
  while (i < WORDS.length) {
    let j = i;
    const stop = (x: number) => /[.,!?;:\u201d"]$/.test(WORDS[x][0]) || (WORDS[x + 1] && WORDS[x + 1][1] - WORDS[x][2] > 0.25);
    while (j + 1 < WORDS.length && j - i < 1 && !stop(j)) j++;
    if (j - i === 1 && j + 1 < WORDS.length && !stop(j) && len(i) + len(j) + len(j + 1) <= 9) j++;
    out.push([i, j]); i = j + 1;
  }
  return out;
})();
/** STUDIO V5 look.ts `CAPTION_STYLE = 'single'`: ONE word at a time, white, smaller, small pop on each word (the reference-channel
 *  caption: it stays out of the way of the acting). Unset / 'kinetic' = the v3.5 two-word Noxbit Cyan caption below. */
const SingleCaption: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  if (f < 0.5) return null;
  const t = f / 30; let wi = -1;
  for (let i = 0; i < WORDS.length; i++) if (WORDS[i][1] <= t) wi = i;
  if (wi < 0) return null;
  const end = WORDS[wi][2] + 0.25, next = WORDS[wi + 1] ? WORDS[wi + 1][1] : 1e9;
  if (t > Math.min(end, next)) return null;
  const k = width / 1080, age = (t - WORDS[wi][1]) * 30, pop = age < 2 ? 0.9 + 0.1 * (age / 2) : 1;
  const txt = WORDS[wi][0].replace(/["\u201d\u201c]/g, '');
  const y = (STORY_LOOK as any)['CAPTION_Y'] ?? 0.7;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: height * y, transform: `translateY(-50%) scale(${pop})`, textAlign: 'center', whiteSpace: 'nowrap',
      fontFamily: '"Archivo Black", Impact, "Arial Black", sans-serif', fontWeight: 400, fontSize: 64 * k, lineHeight: 1.1, color: '#fff', letterSpacing: 0.5 * k,
      WebkitTextStroke: `${10 * k}px #05070f`, paintOrder: 'stroke fill', textShadow: `0 ${5 * k}px ${7 * k}px rgba(0,0,0,.55)`}}>{txt}</div>);
};
/** no real words yet (an empty list, or the _template timeline's dummy beatNN / wNN_N labels): draw no caption at all */
const NO_WORDS = WORDS.every(([w]) => /^(beat\d\d|w\d\d_\d+)$/.test(w));
const Caption: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  if (NO_WORDS) return null;
  if ((STORY_LOOK as any)['CAPTION_STYLE'] === 'single') return <SingleCaption f={f} width={width} height={height} />;
  if (f < 0.5) return null;   // frame 0 is the caption-free thumbnail (CLAUDE.md s8.2)
  const t = f / 30; let ci = -1;
  for (let i = 0; i < CAPS12.length; i++) if (WORDS[CAPS12[i][0]][1] <= t) ci = i;
  if (ci < 0) return null;
  const [a, b] = CAPS12[ci], end = WORDS[b][2] + 0.4, next = CAPS12[ci + 1] ? WORDS[CAPS12[ci + 1][0]][1] : 1e9;
  if (t > Math.min(end, next)) return null;
  const k = width / 1080;
  // optional story hook look.ts `CAPTION_FIT = true`: long captions shrink to fit the width. Unset = unchanged.
  const fit = (STORY_LOOK as any)['CAPTION_FIT'] ? Math.min(1, 19 / WORDS.slice(a, b + 1).map((w) => w[0]).join(' ').length) : 1;
  // Studio v3.5 Noxbit kinetic caption: the word being spoken turns Noxbit Cyan and pops 1.0 -> 1.12 -> 1.0 over 4 frames from its
  // start (pure function of f); the other words stay white. Thick dark outline + drop shadow read on any background. No watermark.
  let cur = a; for (let i = a; i <= b; i++) if (WORDS[i][1] <= t) cur = i;
  const age = (t - WORDS[cur][1]) * 30, pop = age < 0 ? 1 : age < 2 ? 1 + 0.12 * (age / 2) : age < 4 ? 1.12 - 0.12 * ((age - 2) / 2) : 1;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: height * 0.68, transform: 'translateY(-50%)', textAlign: 'center', whiteSpace: 'nowrap',
      fontFamily: '"Archivo Black", Impact, "Arial Black", sans-serif', fontWeight: 400, fontSize: 84 * k * fit, lineHeight: 1.1, color: '#fff', letterSpacing: 0.5 * k,
      WebkitTextStroke: `${13 * k}px #05070f`, paintOrder: 'stroke fill', textShadow: `0 ${6 * k}px ${8 * k}px rgba(0,0,0,.6), 0 0 ${3 * k}px rgba(0,0,0,.5)`}}>
      {WORDS.slice(a, b + 1).map((w, j) => {
        const txt = w[0].replace(/["\u201d\u201c]/g, '').toLowerCase(), on = a + j === cur;
        return <React.Fragment key={j}><span style={{display: 'inline-block', marginLeft: j > 0 ? 0.28 * 84 * k * fit : 0, color: on ? NOXBIT_CYAN : '#fff', transform: on ? `scale(${pop})` : undefined, transformOrigin: '50% 60%'}}>{txt}</span></React.Fragment>;
      })}
    </div>
  );
};
/** Studio v3.5 brand accent (= NoxbitFX NOXBIT.cyan): kinetic caption highlight + frame-0 badge accent */
const NOXBIT_CYAN = '#38BDF8';

// ---------- main ----------
const FONT_TIMEOUT = 25000;
const fontsReady: Promise<unknown> = typeof document !== 'undefined' ? Promise.race([document.fonts.load('400 80px "Archivo Black"').then((f) => { if (!f.length) throw new Error('no such font face'); return document.fonts.ready; }),
  new Promise((_, no) => setTimeout(() => no(new Error(`not loaded after ${FONT_TIMEOUT / 1000} s`)), FONT_TIMEOUT))]) : Promise.resolve();
fontsReady.catch(() => undefined);   // reported by the component below
/** stop the render with this message (never a frame without the font / the look) */
const stop = (what: string) => (e: unknown) => { try { cancelRender(new Error(`${what}: ${(e as Error)?.message ?? e}`)); } catch { /* cancelRender throws by design */ } };
/** LOOK LAB (opt-in): look.ts `export const LOOK_PRESET = 'cinematic'` hands the whole frame to render/cinematic/CineVideo (HDRI + practicals,
 *  lit 2.5D cards, wet reflections, N8AO / DOF / bloom / grain). Loaded as a separate chunk ONLY for such stories: every other video never
 *  loads that code and renders exactly as before. */
const CINEMATIC = (STORY_LOOK as any)['LOOK_PRESET'] === 'cinematic';
const cineModule: Promise<typeof import('./cinematic/CineVideo')> | null = CINEMATIC ? import('./cinematic/CineVideo') : null;
/** the composition every video renders (story = @story) */
export const Video: React.FC = () => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig();
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender('font Archivo Black'));
  useEffect(() => { fontsReady.then(() => setReady(true), stop('FONT FAILED: Archivo Black')); }, []);
  const [Cine, setCine] = useState<React.FC<any> | null>(null);
  const [hc] = useState(() => (cineModule ? delayRender('cinematic look') : null));
  useEffect(() => { cineModule?.then((m) => setCine(() => m.CineInner), stop('CINEMATIC LOOK FAILED to load')); }, []);
  // Let go only once the picture tree is committed: child effects run first, so the scene has taken its own holds by then. (Releasing next
  // to setReady() left a moment with no hold and nothing on screen: a black still.)
  const mounted = ready && (!CINEMATIC || !!Cine);
  useLayoutEffect(() => { if (mounted) { continueRender(h); if (hc !== null) continueRender(hc); } }, [mounted, h, hc]);
  if (!mounted) return null;
  if (CINEMATIC && Cine) return <Suspense fallback={null}><Cine f={warp(hitStopFrame(f, CAM_FX) / 30) * 30} rt={f / 30} width={width} height={height} Caption={Caption} /></Suspense>;
  return <Inner f={warp(hitStopFrame(f, CAM_FX) / 30) * 30} rt={f / 30} width={width} height={height} />;
};
/** camera position at any story frame (the scarf sim's history steps need the camera each body faced) */
const scarfCamOf = (sf: number) => camAt(realOf(sf / 30)).p;
const Inner: React.FC<{f: number; rt: number; width: number; height: number}> = ({f, rt, width, height}) => {
  const d = useSetData(), st = stage(f), cc = camAt(rt), cam = cc.p, k = moodAt(f), MP = moodPaletteAt(moodAt, f), fl = flashAt(rt), vel = velocities(f, st);
  const tod = todAt(f), NP = ACTIVE_PRESET, FG = NP ? NP.fog : LOOK_FOG[tod];   // LOOK
  setCharTint(new THREE.Color(NP ? NP.charTint : LOOK_CHAR_TINT[tod]).lerp(new THREE.Color(MP.tint), k));
  { const sh = shotAt(f), sw = st.extra.includes('sunsweep') ? (sh.t - 0.5) * 2 : 0; setFaceLight(tod, k * MP.face, sunOffset((NP ? NP.light : LOOK_LIGHT[tod]).sunOff, sw)); }   // engine v2
  const bg = new THREE.Color(NP ? NP.bg : LOOK_BG[tod]).lerp(new THREE.Color(MP.fog), k), fogC = new THREE.Color(FG.color).lerp(new THREE.Color(MP.fog), k);
  const voice = (getInputProps() as any).voice !== false;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {voice && AUDIO.voice && <Audio src={staticFile(AUDIO.voice)} />}
      {AUDIO.bed && <Audio src={staticFile(AUDIO.bed)} />}
      {AUTO_SFX && <SfxTrack camFx={CAM_FX} total={TOTAL} storyF={storyFrameAt} stage={stage} extra={SFX_EVENTS} poseSfx={POSE_SFX} actionSfx={ACTION_SFX} />}
      <div style={{position: 'absolute', inset: 0, filter: cc.blur > 0.5 ? `blur(${cc.blur}px)` : undefined, transform: cc.blur > 0.5 ? `scale(${1 + cc.blur * 0.004})` : undefined}}>
      <ThreeCanvas width={width} height={height} shadows="percentage" gl={{antialias: false}} camera={{fov: 38, near: 0.05, far: 450}}>
        <color attach="background" args={[bg]} />
        {!X('nofog') && <fog attach="fog" args={[fogC, lightFx(shotAt(f).name)?.fog?.near ?? FG.near, lightFx(shotAt(f).name)?.fog?.far ?? FG.far]} />}
        <Rig c={cc} />
        <Lights f={f} extra={st.extra} at={cc.anchor} cam={cam} />
        <SetBefore d={d} f={f} st={st} cam={cam} vel={vel} tod={tod} />
        {st.people.map((p, i) => (!p.bg || Math.abs(p.p[0] - cam.x) < 32) && <Character key={i} c={p} f={f} cam={cam} vel={vel[i]} />)}
        <Scarves f={f} people={st.people} cam={cam} vel={vel} camOf={scarfCamOf} />
        <SetAfter d={d} f={f} st={st} cam={cam} vel={vel} tod={tod} />
        <FX f={f} people={st.people} carts={st.carts} cam={cam} />
        <Post k={k} mood={MP} focus={cc.focus} cInf={cc.cInf} tod={tod} anchor={cc.anchor} />
      </ThreeCanvas>
      </div>
      {fl > 0 && <AbsoluteFill style={{backgroundColor: '#fff', opacity: fl}} />}
      {Overlay && <Overlay f={f} rt={rt} width={width} height={height} />}
      {CAM_FX.length > 0 && <IrisLayer fx={CAM_FX} frame={Math.round(rt * 30)} width={width} height={height} />}
      <Caption f={f} width={width} height={height} />
    </AbsoluteFill>
  );
};

