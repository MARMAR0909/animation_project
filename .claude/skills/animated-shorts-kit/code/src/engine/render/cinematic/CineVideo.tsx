// ENGINE render/cinematic/CineVideo: the whole frame for LOOK_PRESET = 'cinematic' (Look Lab). render/Video.tsx hands over here only
// when the story's look.ts says so; nothing in this file runs for any other video.
//   world: HDRI environment at low intensity (ambient only), exponential fog, practicals (warm 2700-3200 K spots / points) as the key,
//          a low cool hemisphere fill, PCF soft shadows (2048), volumetric cones + bulb halos
//   characters: the drawn 2D cards relit by the scene (cine.ts litCard: toon 2-step + rim), shadow proxies that turn their card to the
//          key light so the cut-out casts a real alpha-tested shadow, and they reflect in WetGround (mirror sees the NOINK layer)
//   post: N8AO -> DOF (auto-focus on the subject) -> mipmap bloom (only HDR lights pass the threshold) -> exposure -> ACES / AgX ->
//          split-tone grade + light vignette + frame-seeded grain
import React, {useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, Internals, Sequence, staticFile, getInputProps, getRemotionEnvironment, useCurrentFrame, cancelRender, continueRender, delayRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, N8AO} from '@react-three/postprocessing';
import {BloomEffect, DepthOfFieldEffect, ToneMappingEffect, ToneMappingMode} from 'postprocessing';
import {Environment} from '@react-three/drei';
import * as THREE from 'three';
import {shotAt, TOTAL, warp, type V3} from '../../core/clock';
import {stage, velocities} from '../../core/staging';
import {camAt, flashAt, CAM_FX} from '../../camera/camera';
import {SfxTrack} from '../../audio/SfxTrack';
import type {SfxCue} from '../../audio/sfxSync';
import {IrisLayer} from '../../noxbit/transitions';
import {Character, setCharTint} from '../../chars/rig';
import {Scarves} from '../../chars/ScarfMesh';
import {realOf} from '../../core/clock';
/** camera position at any story frame (the scarf sim's history steps need the camera each body faced) */
const scarfCamOf = (sf: number) => cineCamAt(realOf(sf / 30), sf).p;
import {AUDIO, SetBefore, SetAfter, useSetData} from '@story/set';
import * as STORY_SET from '@story/set';
import * as STORY_LOOK from '@story/look';
import * as STORY_TAKES from '@story/takes';
import {CARD_U, CARD_LAYER, isCardMesh, kelvin, lightColor, flicker, litCard, shadowCard, toonRamp, type CineCam, type CineLight, type CineLook} from './cine';
import {LightCone, Halo} from './CineFX';
import {releaseLoaded, useAsset, usePreload} from './assets';
import {KIT_ASSETS} from '../../kits/cine/assets';
import {CardRimEffect, ExposureEffect, FinishEffect} from './post';
import {NOODLE_STYLE} from '../../characters/NoodleCharacter';
import {X} from '../../look/look';   // A/B: --props='{"exp":"nopost+noao+nodof+nobloom"}'

type OverlayProps = {f: number; rt: number; width: number; height: number};
const Overlay = (STORY_SET as any)['Overlay'] as React.FC<OverlayProps> | undefined;
const cineLook = (shot: string, f: number): CineLook => { const h = (STORY_LOOK as any)['CINE']; return typeof h === 'function' ? h(shot, f) : (h ?? {lights: []}); };
/** same story hooks as render/Video.tsx: SFX_EVENTS, AUTO_SFX = false, POSE_SFX = false */
const SFX_EVENTS = ((STORY_SET as any)['SFX_EVENTS'] as SfxCue[] | undefined) ?? [];
const AUTO_SFX = (STORY_SET as any)['AUTO_SFX'] !== false, POSE_SFX = (STORY_SET as any)['POSE_SFX'] !== false;
const storyFrameAt = (r: number) => warp(r / 30) * 30;
/** optional story hooks: set.tsx `ASSETS` = extra files of this story (paths under public/), preloaded with the kits' own;
 *  look.ts `ALLOW_BLACK = (shot, f) => boolean` = shots that are black on purpose (DrawGate stops the render on any other black frame) */
const PRELOAD: string[] = [...new Set([...KIT_ASSETS, ...(((STORY_SET as any)['ASSETS'] as string[] | undefined) ?? [])])];
const ALLOW_BLACK = (STORY_LOOK as any)['ALLOW_BLACK'] as ((shot: string, f: number) => boolean) | undefined;
const CINE_CAM = (STORY_TAKES as any)['CINE_CAM'] as ((rt: number, f: number) => CineCam) | undefined;
const NOINK = 3;
/** set.tsx AUDIO.from: real frame where voice + bed start (lab clips whose sound belongs to one later shot); unset = 0 */
const AUDIO_FROM: number = (AUDIO as {from?: number}).from ?? 0;

/** camera for this frame: the story's explicit CINE_CAM, else the engine framing solver */
function cineCamAt(rt: number, f: number): {p: THREE.Vector3; l: THREE.Vector3; fov: number; roll: number; focus: THREE.Vector3} {
  if (CINE_CAM) { const c = CINE_CAM(rt, f); return {p: new THREE.Vector3(...c.p), l: new THREE.Vector3(...c.l), fov: c.fov, roll: c.roll ?? 0, focus: new THREE.Vector3(...(c.focus ?? c.l))}; }
  const c = camAt(rt); return {p: c.p.clone(), l: c.l.clone(), fov: c.fov, roll: c.roll, focus: c.anchor.clone()};
}
const Rig: React.FC<{p: THREE.Vector3; l: THREE.Vector3; fov: number; roll: number}> = ({p, l, fov, roll}) => {
  const {camera} = useThree(), cam = camera as THREE.PerspectiveCamera;
  if (X('topcam')) { cam.position.set(l.x, l.y + 14, l.z + 0.01); cam.up.set(0, 1, 0); cam.lookAt(l); } else { cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(l); if (roll) cam.rotateZ(roll); }
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  cam.layers.enable(NOINK); cam.updateMatrixWorld();
  return null;
};

// ---------- lights ----------
const Light: React.FC<{L: CineLight; f: number; i: number}> = ({L, f, i}) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  const col = lightColor(L), I = L.i * (L.flicker ? flicker(f, L.flicker, i + 1) : 1);
  const S = L.shadow ? (typeof L.shadow === 'object' ? L.shadow : {}) : null, map = S?.map ?? 2048;
  const sh = S ? {castShadow: true, 'shadow-mapSize': [map, map], 'shadow-bias': S.bias ?? -0.0002, 'shadow-normalBias': S.normalBias ?? 0.025, 'shadow-radius': S.radius ?? 5,
    'shadow-camera-near': S.near ?? 0.1, 'shadow-camera-far': S.far ?? 40} : {};
  if (L.target) tgt.position.set(...L.target);
  if (L.kind === 'dir') {
    const z = S?.size ?? 12;
    return <><primitive object={tgt} /><directionalLight position={L.p} target={tgt} color={col} intensity={I} {...sh} shadow-camera-left={-z} shadow-camera-right={z} shadow-camera-top={z} shadow-camera-bottom={-z} /></>;
  }
  if (L.kind === 'spot') return <><primitive object={tgt} /><spotLight position={L.p} target={tgt} color={col} intensity={I} distance={L.dist ?? 0} decay={L.decay ?? 2} angle={L.angle ?? 0.9} penumbra={L.penumbra ?? 0.6} {...sh} /></>;
  return <pointLight position={L.p} color={col} intensity={I} distance={L.dist ?? 0} decay={L.decay ?? 2} {...sh} />;
};
/** SUBJECT_POOL: soft spot from above / in front of the subject (toward the camera), aimed at its middle; no shadows */
function poolLight(C: CineLook, focus: THREE.Vector3, cam: THREE.Vector3): CineLight | null {
  const P = C.pool; if (!P || X('nopool')) return null;
  const dx = cam.x - focus.x, dz = cam.z - focus.z, n = Math.hypot(dx, dz) || 1, back = P.back ?? 1.2, h = P.height ?? 2.8, r = P.radius ?? 1.1;
  const p: V3 = [focus.x + (dx / n) * back, h, focus.z + (dz / n) * back], tgt: V3 = [focus.x, 0.55, focus.z];
  const dist = Math.hypot(p[0] - tgt[0], p[1] - tgt[1], p[2] - tgt[2]);
  return {kind: 'spot', p, target: tgt, kelvin: P.kelvin, color: P.color, i: P.i, angle: Math.min(1.2, Math.atan(r / dist) * 1.35), penumbra: 1};
}
const Lights: React.FC<{C: CineLook; f: number; pool: CineLight | null}> = ({C, f, pool}) => (<>
  {C.fill && !X('noenv') && <hemisphereLight args={[C.fill.sky, C.fill.ground, C.fill.i]} />}
  {pool && <Light L={pool} f={f} i={99} />}
  {C.lights.map((L, i) => <Light key={i} L={L} f={f} i={i} />)}
  {C.lights.map((L, i) => {
    const col = lightColor(L), fl = L.flicker ? flicker(f, L.flicker, i + 1) : 1, out: React.ReactNode[] = [];
    if (L.glow) out.push(<Halo key={`h${i}`} p={L.p} size={L.glow * fl} color={col} />);
    if (L.cone && L.target) out.push(<LightCone key={`c${i}`} from={L.p} to={L.target} length={L.cone.length} radius={L.cone.radius} opacity={(L.cone.opacity ?? 0.1) * fl} color={col} frame={f} />);
    return out;
  })}
</>);

// ---------- 2.5D card lighting: swap every drawn card's material to the lit toon card; proxies -> shadow-only ----------
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const SIL = new Map<string, THREE.MeshBasicMaterial>();   // exp 'sil' materials
const CardLighting: React.FC<{proxies: React.RefObject<THREE.Group>; C: CineLook; anchor: THREE.Vector3; people: {p: any}[]}> = ({proxies, C, anchor, people}) => {
  const {scene, camera} = useThree();
  // rim colour / strength / screen direction from the key light (first shadow light, else the first light)
  const key = C.lights.find((l) => l.key) ?? C.lights.find((l) => l.shadow) ?? C.lights[0];
  const rim = C.rim ?? {i: 0.5};
  CARD_U.cineRimColor.value.copy(rim.color ? new THREE.Color(rim.color) : rim.kelvin ? kelvin(rim.kelvin) : key ? lightColor(key) : new THREE.Color('#ffd7a0'));
  CARD_U.cineRimI.value = rim.i; CARD_U.cineBulge.value = C.toon?.bulge ?? 1.6;
  CARD_U.cineCharTint.value = C.char?.tint ?? 1; CARD_U.cineCharLift.value = C.char?.lift ?? 1; CARD_U.cineCharCol.value.set(C.char?.color ?? '#ffffff');
  const ramp = toonRamp(C.toon?.shade ?? 0.45, !!C.toon?.soft);
  const rimP = C.char?.rimFrom ?? key?.p;
  if (rimP) {
    camera.updateMatrixWorld();
    _v.set(...rimP).applyMatrix4(camera.matrixWorldInverse); _w.copy(anchor).applyMatrix4(camera.matrixWorldInverse);
    const dx = _v.x - _w.x, dy = _v.y - _w.y, n = Math.hypot(dx, dy) || 1; CARD_U.cineRimDir.value.set(dx / n, dy / n);
  }
  // round 3: gradient on the characters (feet / side away from the strongest practical)
  CARD_U.cineShade.value = C.char?.shade ?? 0; CARD_U.cineCharSat.value = C.char?.sat ?? 1;
  CARD_U.cinePeople.value.forEach((v, i) => { const q = people[i]?.p; if (q) v.set(q.x ?? q[0], q.y ?? q[1], q.z ?? q[2], C.char?.height ?? 1.8); else v.set(1e5, 0, 1e5, 1.8); });
  camera.updateMatrixWorld(); CARD_U.cineCamR.value.setFromMatrixColumn(camera.matrixWorld, 0);
  const from = C.silRim?.from ?? rimP;
  if (from) { _v.set(...from).applyMatrix4(camera.matrixWorldInverse); _w.copy(anchor).applyMatrix4(camera.matrixWorldInverse); CARD_U.cineKeyX.value = Math.max(-1, Math.min(1, (_v.x - _w.x) / 0.5)); }
  useLayoutEffect(() => {
    const shade = C.toon?.shade ?? 0.45, inProxy = new Set<THREE.Object3D>();
    let nProxy = 0;
    proxies.current?.traverse((o: any) => { inProxy.add(o);
      if (isCardMesh(o)) { nProxy++; const src = o.material.userData.cine ? null : o.material; if (src) o.material = shadowCard(src); o.castShadow = true; o.receiveShadow = false;
        if (X('proxyvis')) { o.material.colorWrite = true; o.material.depthTest = true; o.material.depthWrite = true; o.material.color?.set('#ff0000'); } }
      else if (o.isMesh) o.visible = false;   // the proxies' own contact blobs / fx would draw a second blob on the ground
    });
    if (X('proxyvis')) console.log('cine proxies: card meshes', nProxy);
    scene.traverse((o: any) => {
      if (inProxy.has(o) || !isCardMesh(o)) return;
      o.layers.enable(CARD_LAYER);
      if (!o.material.userData.cine) o.material = litCard(o.material, shade);
      if (o.material.gradientMap !== ramp) o.material.gradientMap = ramp;
      o.castShadow = false; o.receiveShadow = false;   // no self-shadowing on the characters (they still cast through the proxies)
    });
    // debug exp 'sil' (use with nopost + noenv): silhouette check = every character / scarf mesh solid black on white, the set hidden
    if (X('sil')) {
      scene.background = new THREE.Color('#ffffff'); scene.fog = null;
      scene.traverse((o: any) => {
        if (!o.isMesh || inProxy.has(o)) return;
        if (!o.layers.isEnabled(CARD_LAYER)) { o.visible = false; return; }
        const map = o.material?.map ?? null, k = map ? map.uuid : 'plain';
        let m = SIL.get(k); if (!m) { m = new THREE.MeshBasicMaterial({color: '#000000', map, alphaTest: map ? 0.5 : 0, side: THREE.DoubleSide, toneMapped: false}); SIL.set(k, m); }
        o.material = m;
      });
    }
  });
  return null;
};

// ---------- post ----------
const AO_COLOR = new THREE.Color('#0c0a10');
const Post: React.FC<{C: CineLook; f: number; focus: THREE.Vector3}> = ({C, f, focus}) => {
  const {camera, scene, size} = useThree();
  const fx = useMemo(() => {
    const dof = new DepthOfFieldEffect(camera, {focusDistance: 3, focusRange: 1.5, bokehScale: 3, resolutionScale: 0.5});
    const bloom = new BloomEffect({mipmapBlur: true, luminanceThreshold: 1.0, luminanceSmoothing: 0.25, intensity: 0.9, radius: 0.72, levels: 7});
    const tone = new ToneMappingEffect({mode: C.tone === 'agx' ? ToneMappingMode.AGX : ToneMappingMode.ACES_FILMIC});
    return {dof, bloom, tone, rim: new CardRimEffect(scene, camera, CARD_LAYER), exp: new ExposureEffect(1), fin: new FinishEffect()};
  }, [camera]);   // eslint-disable-line react-hooks/exhaustive-deps
  const D = C.dof === false ? null : {range: 1.6, bokeh: 3, ...(C.dof ?? {})}, B = {threshold: 1.0, intensity: 0.9, radius: 0.72, smoothing: 0.25, ...(C.bloom ?? {})};
  fx.dof.target = focus.clone(); fx.dof.cocMaterial.focusRange = D ? D.range : 1e4; fx.dof.bokehScale = D ? D.bokeh : 0;
  fx.bloom.luminanceMaterial.threshold = B.threshold; fx.bloom.luminanceMaterial.smoothing = B.smoothing; fx.bloom.intensity = B.intensity; (fx.bloom.mipmapBlurPass as any).radius = B.radius;
  fx.exp.exposure = C.exposure ?? 1;
  const SR = C.silRim, rimDir = new THREE.Vector2(0, 1);
  if (SR?.from) { camera.updateMatrixWorld(); _v.set(...SR.from).applyMatrix4(camera.matrixWorldInverse); _w.copy(focus).applyMatrix4(camera.matrixWorldInverse); rimDir.set(_v.x - _w.x, _v.y - _w.y).normalize(); }
  fx.rim.set(rimDir, SR?.width ?? 0.009, size.width / size.height, SR?.color ? new THREE.Color(SR.color) : kelvin(SR?.kelvin ?? 2900), SR?.i ?? 0);
  const G = {warm: 1, cool: 1, sat: 1, vignette: 0.22, grain: 0.028, ...(C.grade ?? {})};
  fx.fin.outfit(fx.rim.mask, NOODLE_STYLE.top);   // round 5: Noodle outfit stays near its colour through the grade
  fx.fin.set({seed: Math.round(f * 1.0) + 1, grain: G.grain, vignette: G.vignette, warm: G.warm, cool: G.cool, sat: G.sat, hiTint: G.hiTint, shadowTint: G.shadowTint, lift: G.lift, shadowSat: G.shadowSat, vib: G.vib});
  const A = C.ao === false || X('noao') ? null : {radius: 1.2, intensity: 2.2, falloff: 1.0, ...(C.ao ?? {})};
  if (X('nopost')) return null;
  return (
    <EffectComposer multisampling={4} frameBufferType={THREE.HalfFloatType}>
      {A && <N8AO aoRadius={A.radius} intensity={A.intensity} distanceFalloff={A.falloff} quality="high" halfRes={false} color={AO_COLOR} />}
      {!X('nodof') && <primitive object={fx.dof} dispose={null} />}
      <primitive object={fx.rim} dispose={null} />
      {!X('nobloom') && <primitive object={fx.bloom} dispose={null} />}
      <primitive object={fx.exp} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.fin} dispose={null} />
    </EffectComposer>);
};

// ---------- draw gate: no frame leaves this tab before the finished scene is in the canvas ----------
// <ThreeCanvas> alone is not enough: it takes no hold on frame 0, and draws once when the canvas is created, which can be before the scene
// is in it. So the cinematic path holds EVERY frame itself ("cinematic frame N"), and the first frame of each tab and of each shot is drawn a second time after
// all effects of the scene have run. The picture is then read back: an empty canvas is redrawn, and if it stays empty the render stops.
type Hold = {frame: number; h: number | null};
const drop = (H: Hold | null) => { if (H && H.h !== null) { continueRender(H.h); H.h = null; } };
/** share of the canvas that holds a picture (0..1): 24 strips x 9 segments, a segment counts when its brightness varies between 6 blocks of
 *  w/54 px. Blocks, not pixels: film grain over an empty scene varies from pixel to pixel too. Empty scene = 0, darkest template shot = 0.63.
 *  Call right after a draw. */
function pictureShare(gl: THREE.WebGLRenderer): number {
  const G = gl.getContext(), w = G.drawingBufferWidth, h = G.drawingBufferHeight, bs = Math.max(1, Math.floor(w / 54)), px = new Uint8Array(w * bs * 4); let live = 0;
  gl.setRenderTarget(null);
  for (let r = 0; r < 24; r++) {
    G.readPixels(0, Math.floor((r + 0.5) * h / 24), w, bs, G.RGBA, G.UNSIGNED_BYTE, px);
    const b = new Float32Array(54);
    for (let y = 0; y < bs; y++) for (let x = 0; x < bs * 54; x++) { const i = (y * w + x) * 4; b[Math.floor(x / bs)] += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]; }
    for (let s = 0; s < 9; s++) { let a = 0, q = 0; for (let k = 0; k < 6; k++) { const v = b[s * 6 + k] / (bs * bs); a += v; q += v * v; } a /= 6; if (Math.sqrt(Math.max(0, q / 6 - a * a)) > 2) live++; }
  }
  return live / (24 * 9);
}
const MIN_PICTURE = 0.08, REDRAWS = 5;
/** must be the LAST child of the canvas: its effect runs after the scene's own effects and after <ThreeCanvas>'s draw of this frame */
const DrawGate: React.FC<{frame: number; shot: string; mayBeBlack: boolean; hold: React.MutableRefObject<Hold | null>}> = ({frame, shot, mayBeBlack, hold}) => {
  const {advance, gl, scene} = useThree(), settled = useRef('');
  const video = Internals.useVideoEnabled();
  useEffect(() => {
    const H = hold.current; if (!H || H.frame !== frame || H.h === null) return;   // Studio, or a newer frame is already asked for
    const release = () => { releaseLoaded(); drop(H); };
    if (!video) { release(); return; }   // audio-only pass: nothing is drawn
    let off = false;
    const redraw = () => { if (X('empty')) scene.children.forEach((o) => { o.visible = false; }); advance(performance.now()); };   // exp 'empty' = test of this gate: nothing in the scene, the render must stop
    const presented = () => new Promise<void>((ok) => { const t = setTimeout(ok, 120); requestAnimationFrame(() => { clearTimeout(t); ok(); }); });   // (a background tab gets no animation frames)
    const check = async () => {
      const first = settled.current !== shot;
      if (first) redraw();
      let share = mayBeBlack ? 1 : pictureShare(gl), n = 0;
      while (share < MIN_PICTURE && n < REDRAWS) { n++; console.warn(`cinematic frame ${frame} (${shot}) came out empty (${Math.round(share * 100)} % picture), redraw ${n}`); await new Promise((ok) => setTimeout(ok, 150 * n)); if (off) return; redraw(); share = pictureShare(gl); }
      if (share < MIN_PICTURE) {
        const lost = gl.getContext().isContextLost();
        cancelRender(new Error(`BLACK FRAME: frame ${frame} (${shot}) is empty after ${n} redraws${lost ? ' (the WebGL context was lost: out of GPU memory?)' : ' (all files are loaded)'}. If this shot is meant to be black: look.ts export const ALLOW_BLACK = (shot, f) => ...`));
      }
      settled.current = shot;
      if (first) { await presented(); if (off) return; }
      release();
    };
    check().catch(() => undefined);   // cancelRender throws by design; the render is already stopped with its message
    return () => { off = true; };
  }, [frame, shot, mayBeBlack, video, advance, gl, scene, hold]);
  return null;
};
/** scene.environment (+ background) from a preloaded HDRI */
const Env: React.FC<{C: CineLook}> = ({C}) => {
  const map = useAsset<THREE.Texture>(C.hdri!), rot = new THREE.Euler(0, C.envRotation ?? 0, 0);
  return <Environment map={map} environmentIntensity={C.envIntensity ?? 0.25} background={!!C.background} backgroundIntensity={C.background?.intensity ?? 0.3}
    backgroundBlurriness={C.background?.blur ?? 0.04} environmentRotation={rot} backgroundRotation={rot} />;
};

// ---------- frame ----------
type InnerProps = {f: number; rt: number; width: number; height: number; Caption: React.FC<{f: number; width: number; height: number}>};
/** suspends (<Suspense> in render/Video.tsx) until every kit + story file is loaded, then mounts the whole scene in one go */
export const CineInner: React.FC<InnerProps> = (p) => { usePreload(PRELOAD); return <CineScene {...p} />; };
const CineScene: React.FC<InnerProps> = ({f, rt, width, height, Caption}) => {
  const frame = useCurrentFrame(), hold = useRef<Hold | null>(null);
  useLayoutEffect(() => {
    if (!getRemotionEnvironment().isRendering) return;
    const H: Hold = {frame, h: delayRender(`cinematic frame ${frame} to be drawn`)}; hold.current = H;
    return () => drop(H);
  }, [frame]);
  const d = useSetData(), st = stage(f), vel = velocities(f, st), cc = cineCamAt(rt, f), sh = shotAt(f), C = cineLook(sh.name, f);
  setCharTint(new THREE.Color('#ffffff'));   // relit by the scene instead of the global tint
  const key = C.lights.find((l) => l.key) ?? C.lights.find((l) => l.shadow), keyP = key ? new THREE.Vector3(...key.p) : null;
  const proxies = useRef<THREE.Group>(null);
  const voice = (getInputProps() as any).voice !== false;
  const bgCol = new THREE.Color(C.bg ?? '#0b0d12'), fl = flashAt(rt);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <Sequence from={AUDIO_FROM} layout="none">
        {voice && AUDIO.voice && <Audio src={staticFile(AUDIO.voice)} />}
        {AUDIO.bed && <Audio src={staticFile(AUDIO.bed)} />}
      </Sequence>
      {AUTO_SFX && <SfxTrack camFx={CAM_FX} total={TOTAL} storyF={storyFrameAt} stage={stage} extra={SFX_EVENTS} poseSfx={POSE_SFX} />}
      <ThreeCanvas width={width} height={height} shadows="percentage" gl={{antialias: false}} camera={{fov: cc.fov, near: 0.05, far: 400}}>
        <color attach="background" args={[bgCol]} />
        {C.fog && <fogExp2 attach="fog" args={[C.fog.color, C.fog.density]} />}
        <Rig p={cc.p} l={cc.l} fov={cc.fov} roll={cc.roll} />
        {C.hdri && !X('noenv') && <Env C={C} />}
        <Lights C={C} f={f} pool={poolLight(C, cc.focus, cc.p)} />
        <SetBefore d={d} f={f} st={st} cam={cc.p} vel={vel} tod={'day' as any} />
        {st.people.map((p, i) => <Character key={`c${i}`} c={p} f={f} cam={cc.p} vel={vel[i]} />)}
        {!X('noscarf') && <Scarves f={f} people={st.people} cam={cc.p} vel={vel} camOf={scarfCamOf} extraLayer={CARD_LAYER} />}{/* cloth scarf (opt-in PersonP.scarf; card layer = counts as character coverage for the silhouette rim); A/B: exp noscarf */}
        {/* shadow proxies: the same characters with their cards turned to the key light, drawn only into the shadow maps */}
        {/* (always the full-width front drawing: a side-view card seen edge-on from a low sun casts only a thin line) */}
        <group ref={proxies}>{keyP && st.people.map((p, i) => <Character key={`s${i}`} c={{...p, fx: undefined, view: 'front'}} f={f} cam={keyP} vel={vel[i]} />)}</group>
        <SetAfter d={d} f={f} st={st} cam={cc.p} vel={vel} tod={'day' as any} />
        <CardLighting proxies={proxies} C={C} anchor={cc.focus} people={st.people as any} />
        <Post C={C} f={f} focus={cc.focus} />
        <DrawGate frame={frame} shot={sh.name} mayBeBlack={!!ALLOW_BLACK?.(sh.name, f)} hold={hold} />
      </ThreeCanvas>
      {fl > 0 && <AbsoluteFill style={{backgroundColor: '#fff', opacity: fl}} />}
      {Overlay && <Overlay f={f} rt={rt} width={width} height={height} />}
      {CAM_FX.length > 0 && <IrisLayer fx={CAM_FX} frame={Math.round(rt * 30)} width={width} height={height} />}
      <Caption f={f} width={width} height={height} />
    </AbsoluteFill>
  );
};
export type {V3};
