// NOXBIT FX: reusable story-beat components (dark navy + amber / cyan). Chunk C adds Sparks, BreakerSnap, RevokedStamp, Clipboard, AnalogyCutaway, makeThumbnail (end of file).
// Studio v3 re-exports: transitions.tsx (IrisWipe, XRayShell, ...) and comicfx.tsx (SpeedLines, RadialStarburst, VolumetricSunbeam).
//   XRayCutaway    3D  wraps a shell / roof: solid -> translucent X-ray with glowing edges
//   NoxbitPillHUD  2D  status pill + optional 2-4 step bar in the top safe zone (DOM: render from set.tsx `export const Overlay`)
//   StatBoard3D    3D  in-world signboard with a counter or before / after stats (canvas texture 1024x512)
// Every animated value is a pure function of the frame (useCurrentFrame() + spring()). All frame props are on the same
// timeline as `frame`, which defaults to useCurrentFrame(); a set that cues on the story's warped `f` passes frame={f}.
// Nothing touches document / canvas at import time (the checkers run in node). The "Archivo Black" face is registered by
// the composition (engine/render/Video.tsx imports its css).
import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {NOINK} from '../look/ink';
import {lookToon} from '../look/look';
import {SAFE_BOX, thumbnailCamera, type ThumbnailSpec} from './thumbnail';

export const NOXBIT = {navy: '#0b1630', navyLight: '#1e3a5f', amber: '#ffbe55', cyan: '#38bdf8', red: '#ff6b6b', white: '#f4f7ff', muted: '#9fb2d8'} as const;
export type NoxbitAccent = 'amber' | 'cyan';
const FONT = '"Archivo Black", Impact, sans-serif';
type V3 = [number, number, number];
type Place = {position?: V3; rotation?: V3; scale?: number | V3};
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** 0 -> 1 spring that starts at frame `at`, without overshoot */
const ease = (frame: number, at: number, fps: number, dur: number) =>
  frame <= at ? 0 : clamp(spring({frame: frame - at, fps, durationInFrames: dur, config: {damping: 200}}), 0, 1);
/** 0 -> 1 spring with a small overshoot (entrances, icon pops) */
const pop = (frame: number, at: number, fps: number, dur: number) =>
  frame <= at ? 0 : spring({frame: frame - at, fps, durationInFrames: dur, config: {damping: 13, stiffness: 160, mass: 0.7}});

// ====================================================================================================================
// 1. XRayCutaway
// ====================================================================================================================
export type XRayCutawayProps = Place & {
  children: React.ReactNode;
  revealFrame: number;
  hideFrame?: number;
  durationInFrames?: number;
  accent?: NoxbitAccent;
  opacity?: number;
  edgeWidth?: number;
  edgeGlow?: number;
  edgeThreshold?: number;
  wireframe?: boolean;
  frame?: number;
};

type XRec = {
  geometry: THREE.BufferGeometry;
  original: THREE.Material | THREE.Material[];
  applied: THREE.Material | THREE.Material[];
  clones: THREE.Material[];
  layers: number;
  castShadow: boolean;
  edge: LineSegments2 | null;
  edgeKey: string;
};

/** private copy of a (usually shared, cached) material, keeping the kit's toon shader patch, which clone() drops */
const cloneMat = (m: THREE.Material) => {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
};
const dropEdge = (mesh: THREE.Mesh, r: XRec) => {
  if (!r.edge) return;
  mesh.remove(r.edge); r.edge.geometry.dispose(); (r.edge.material as THREE.Material).dispose(); r.edge = null;
};
const release = (mesh: THREE.Mesh, r: XRec) => {
  dropEdge(mesh, r);
  if (mesh.material === r.applied) mesh.material = r.original;
  mesh.layers.mask = r.layers; mesh.castShadow = r.castShadow;
  r.clones.forEach((c) => c.dispose());
};
const makeEdge = (g: THREE.BufferGeometry, wire: boolean, threshold: number) => {
  const src: THREE.BufferGeometry = wire ? new THREE.WireframeGeometry(g) : new THREE.EdgesGeometry(g, threshold);
  const pos = src.getAttribute('position');
  if (!pos || pos.count === 0) { src.dispose(); return null; }   // smooth shapes (sphere) have no hard edges
  const lg = new LineSegmentsGeometry().setPositions(pos.array as Float32Array);
  src.dispose();
  const line = new LineSegments2(lg, new LineMaterial({transparent: true, depthWrite: false, fog: false}));
  line.userData.noxbitEdge = true; line.raycast = () => {};
  return line;
};

/**
 * Put ONLY the outer shell / roof inside; the interior it reveals stays outside, as a sibling.
 * Before revealFrame the shell is untouched-looking and solid. After it, opacity springs to `opacity` (clamped 0.15-0.22),
 * depthWrite turns off once the shell is see-through enough (below 0.6), it stops casting shadows from the half-way point
 * (so the interior is lit), leaves the ink-outline pass, and the glowing edges fade in. Shared materials are never mutated.
 * A mesh with userData={{xraySkip: true}} stays solid (door frames, a hero detail). InstancedMesh fades but gets no edges.
 */
export const XRayCutaway: React.FC<XRayCutawayProps> = ({children, revealFrame, hideFrame, durationInFrames = 20, accent = 'cyan', opacity = 0.18,
  edgeWidth = 3, edgeGlow = 1.2,edgeThreshold = 20, wireframe = false, frame: frameProp, position, rotation, scale}) => {
  const current = useCurrentFrame(), {fps} = useVideoConfig();
  const frame = frameProp ?? current;
  const camera = useThree((s) => s.camera), height = useThree((s) => s.size.height);
  const root = useRef<THREE.Group>(null);
  const recs = useRef(new Map<THREE.Mesh, XRec>());
  const t = ease(frame, revealFrame, fps, durationInFrames) * (hideFrame === undefined ? 1 : 1 - ease(frame, hideFrame, fps, durationInFrames));
  const target = clamp(opacity, 0.15, 0.22);

  // runs after every commit, before ThreeCanvas draws the frame (it advances in a passive effect)
  useLayoutEffect(() => {
    const g = root.current; if (!g) return;
    const meshes: THREE.Mesh[] = [];
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.userData.noxbitEdge && !o.userData.xraySkip) meshes.push(o as THREE.Mesh); });
    for (const [m, r] of recs.current) if (!meshes.includes(m)) { release(m, r); recs.current.delete(m); }
    const inkOn = camera.layers.isEnabled(NOINK);   // only then is the NOINK layer drawn at all
    for (const mesh of meshes) {
      let r = recs.current.get(mesh);
      if (r && (mesh.material !== r.applied || mesh.geometry !== r.geometry)) { release(mesh, r); r = undefined; }
      if (!r) {
        const original = mesh.material;
        const clones = (Array.isArray(original) ? original : [original]).map(cloneMat);
        const applied = Array.isArray(original) ? clones : clones[0];
        r = {geometry: mesh.geometry, original, applied, clones, layers: mesh.layers.mask, castShadow: mesh.castShadow, edge: null, edgeKey: ''};
        mesh.material = applied; recs.current.set(mesh, r);
      }
      const originals = Array.isArray(r.original) ? r.original : [r.original];
      let seeThrough = false;
      r.clones.forEach((c, i) => {
        const o = originals[i], op = THREE.MathUtils.lerp(o.opacity, Math.min(o.opacity, target), t);
        const transparent = t > 0.001 || o.transparent, depthWrite = t > 0.001 && op < 0.6 ? false : o.depthWrite;
        if (c.transparent !== transparent) { c.transparent = transparent; c.needsUpdate = true; }
        c.opacity = op; c.depthWrite = depthWrite;
        const col = (o as THREE.MeshBasicMaterial).color; if (col) (c as THREE.MeshBasicMaterial).color.copy(col);
        if (!depthWrite) seeThrough = true;
      });
      mesh.layers.mask = seeThrough && inkOn ? 1 << NOINK : r.layers;
      mesh.castShadow = r.castShadow && t < 0.5;

      const key = `${wireframe}:${edgeThreshold}`;
      if (r.edgeKey !== key) { dropEdge(mesh, r); r.edgeKey = key; r.edge = (mesh as THREE.InstancedMesh).isInstancedMesh ? null : makeEdge(mesh.geometry, wireframe, edgeThreshold); if (r.edge) mesh.add(r.edge); }
      if (r.edge) {
        const lm = r.edge.material as LineMaterial;
        lm.color.set(NOXBIT[accent]).multiplyScalar(edgeGlow);   // above 1 = picked up by the bloom pass
        lm.linewidth = edgeWidth * (height / 1920); lm.opacity = t;
        r.edge.visible = t > 0.001;
        r.edge.layers.set(inkOn ? NOINK : 0);
      }
    }
  });
  useLayoutEffect(() => () => { for (const [m, r] of recs.current) release(m, r); recs.current.clear(); }, []);

  return <group ref={root} position={position} rotation={rotation} scale={scale}>{children}</group>;
};

// ====================================================================================================================
// 2. NoxbitPillHUD
// ====================================================================================================================
export type NoxbitPillState = 'pass' | 'fail' | 'active';
export type NoxbitSteps = {total: 2 | 3 | 4; current?: number; atFrames?: number[]; title?: string};
export type NoxbitPillHUDProps = {
  label: string;
  state?: NoxbitPillState;
  enterFrame?: number;
  exitFrame?: number;
  stateFrame?: number;
  accent?: NoxbitAccent;
  steps?: NoxbitSteps;
  top?: string | number;
  frame?: number;
};

const Icon: React.FC<{state: NoxbitPillState; color: string; size: number; pulse: number}> = ({state, color, size, pulse}) => (
  <svg width={size} height={size} viewBox="0 0 64 64" style={{flexShrink: 0, display: 'block'}}>
    <circle cx="32" cy="32" r="30" fill={color} opacity={state === 'active' ? 0.18 + 0.2 * pulse : 1} />
    {state === 'pass' && <path d="M17 33 L28 44 L48 22" fill="none" stroke={NOXBIT.navy} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />}
    {state === 'fail' && <path d="M21 21 L43 43 M43 21 L21 43" fill="none" stroke={NOXBIT.navy} strokeWidth="8" strokeLinecap="round" />}
    {state === 'active' && <circle cx="32" cy="32" r={12 + 3 * pulse} fill={color} />}
  </svg>
);

/**
 * state colours: active = accent (pulsing dot), pass = cyan check, fail = red cross. stateFrame pops the icon when the
 * verdict changes. steps.current is 1-based; or give steps.atFrames (frame at which step 1, 2, ... begins).
 */
export const NoxbitPillHUD: React.FC<NoxbitPillHUDProps> = ({label, state = 'active', enterFrame = 0, exitFrame, stateFrame, accent = 'amber', steps, top = '12%', frame: frameProp}) => {
  const current = useCurrentFrame(), {fps, width} = useVideoConfig();
  const frame = frameProp ?? current, k = width / 1080;
  const out = exitFrame === undefined ? 0 : ease(frame, exitFrame, fps, 12);
  if (frame < enterFrame || out >= 0.999) return null;
  const into = pop(frame, enterFrame, fps, 18);
  const color = state === 'pass' ? NOXBIT.cyan : state === 'fail' ? NOXBIT.red : NOXBIT[accent];
  const iconK = stateFrame === undefined || frame < stateFrame ? 1 : 0.4 + 0.6 * pop(frame, stateFrame, fps, 16);
  const pulse = 0.5 + 0.5 * Math.sin((frame / fps) * Math.PI * 2.4);
  const fontSize = clamp(620 / (Math.max(1, label.length) * 0.74), 30, 50);   // shrinks long labels to stay on one line

  const total = steps?.total ?? 0;
  const cur = !steps ? 0 : steps.atFrames ? steps.atFrames.slice(0, total).filter((a) => frame >= a).length : clamp(steps.current ?? 1, 0, total);
  const stepAt = steps?.atFrames?.[cur - 1] ?? enterFrame;
  const fill = cur > 0 ? ease(frame, stepAt, fps, 14) : 0;

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 * k,
        opacity: clamp(into, 0, 1) * (1 - out), transform: `translateY(${((1 - into) * -60 - out * 50) * k}px) scale(${0.85 + 0.15 * into - 0.1 * out})`, fontFamily: FONT}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22 * k, maxWidth: 860 * k, padding: `${18 * k}px ${40 * k}px ${18 * k}px ${22 * k}px`, borderRadius: 999,
          background: 'rgba(11,22,48,.94)', border: `${4 * k}px solid ${color}`, boxShadow: `0 0 ${28 * k}px ${color}66, 0 ${10 * k}px ${24 * k}px rgba(0,0,0,.45)`}}>
          <div style={{transform: `scale(${iconK})`}}><Icon state={state} color={color} size={64 * k} pulse={pulse} /></div>
          <div style={{fontSize: fontSize * k, lineHeight: 1.15, color: NOXBIT.white, textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{label}</div>
        </div>
        {steps && <div style={{width: 600 * k, padding: `${14 * k}px ${22 * k}px ${18 * k}px`, borderRadius: 24 * k, background: 'rgba(11,22,48,.9)', border: `${2 * k}px solid ${NOXBIT.navyLight}`}}>
          <div style={{fontSize: 28 * k, color: NOXBIT.muted, textAlign: 'center', marginBottom: 12 * k, letterSpacing: 2 * k, textTransform: 'uppercase', whiteSpace: 'nowrap'}}>{steps.title ?? 'step'} {Math.max(1, cur)} / {total}</div>
          <div style={{display: 'flex', gap: 10 * k}}>
            {Array.from({length: total}, (_, i) => <div key={i} style={{flex: 1, height: 16 * k, borderRadius: 999, background: NOXBIT.navyLight, overflow: 'hidden'}}>
              <div style={{height: '100%', width: `${(i < cur - 1 ? 1 : i === cur - 1 ? fill : 0) * 100}%`, background: color}} />
            </div>)}
          </div>
        </div>}
      </div>
    </AbsoluteFill>
  );
};

// ====================================================================================================================
// 3. StatBoard3D
// ====================================================================================================================
export type StatCounter = {to: number; from?: number; prefix?: string; suffix?: string; decimals?: number; caption?: string};
export type StatCompare = {before: {label: string; value: string}; after: {label: string; value: string}};
export type StatBoard3DProps = Place & {
  title: string;
  counter?: StatCounter;
  compare?: StatCompare;
  revealFrame?: number;
  durationInFrames?: number;
  accent?: NoxbitAccent;
  mount?: 'legs' | 'wall' | 'none';
  width?: number;
  legHeight?: number;
  frame?: number;
};

const fmt = (v: number, decimals: number) => { const [a, b] = Math.abs(v).toFixed(decimals).split('.'); return (v < 0 && Number(v.toFixed(decimals)) !== 0 ? '-' : '') + a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : ''); };
/** draws centred text, reducing the font size (never squashing the glyphs) until it fits maxW */
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, maxW: number) => {
  g.font = `400 ${size}px ${FONT}`;
  const w = g.measureText(s).width; if (w > maxW) g.font = `400 ${Math.floor(size * maxW / w)}px ${FONT}`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y);
};
type Art = {title: string; accent: string; value?: string; caption?: string; compare?: StatCompare; k: number};
const drawBoard = (g: CanvasRenderingContext2D, a: Art) => {
  g.globalAlpha = 1; g.fillStyle = NOXBIT.navy; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = a.accent; g.lineWidth = 10; g.strokeRect(17, 17, 990, 478);
  text(g, a.title.toUpperCase(), 512, 96, 72, NOXBIT.white, 920);
  g.fillStyle = a.accent; g.fillRect(72, 160, 880, 8);
  if (a.compare) {
    const {before, after} = a.compare;
    text(g, before.label.toUpperCase(), 268, 230, 40, NOXBIT.muted, 400);
    text(g, before.value, 268, 350, 118, NOXBIT.muted, 400);
    g.fillStyle = NOXBIT.navyLight; g.fillRect(509, 205, 6, 250);
    g.globalAlpha = clamp(a.k, 0, 1);
    const dy = (1 - a.k) * 40;
    text(g, after.label.toUpperCase(), 756, 230 + dy, 40, NOXBIT.white, 400);
    text(g, after.value, 756, 350 + dy, 118, a.accent, 400);
    g.globalAlpha = 1;
  } else if (a.value !== undefined) {
    text(g, a.value, 512, a.caption ? 295 : 330, a.caption ? 180 : 220, a.accent, 900);
    if (a.caption) text(g, a.caption.toUpperCase(), 512, 436, 46, NOXBIT.white, 900);
  }
};

const unitBox = new THREE.BoxGeometry(1, 1, 1), unitPlane = new THREE.PlaneGeometry(1, 1);
let boardMats: {panel: THREE.Material; metal: THREE.Material} | null = null;
const mats = () => (boardMats ??= {panel: lookToon({color: NOXBIT.navyLight}), metal: lookToon({color: '#5b6b8c'})});
const Box: React.FC<{m: THREE.Material; p: V3; s: V3}> = ({m, p, s}) => <mesh geometry={unitBox} material={m} position={p} scale={s} castShadow receiveShadow />;

/**
 * The face is 2:1 (width x width/2), matching the 1024x512 canvas, so text is never stretched; it faces +z, upright, and
 * is single-sided (the back is a plain panel, so text is never mirrored). Keep rotation to yaw (rotation[1]).
 * Origin: mount 'legs' = floor under the board; 'wall' = the wall surface behind the board centre; 'none' = board centre.
 * Give counter OR compare (compare wins). `before` shows from the start; the counter / `after` animate from revealFrame.
 */
export const StatBoard3D: React.FC<StatBoard3DProps> = ({title, counter, compare, revealFrame = 0, durationInFrames = 30, accent = 'amber',
  mount = 'legs', width = 1.6, legHeight = 0.9, frame: frameProp, position, rotation, scale}) => {
  const current = useCurrentFrame(), {fps} = useVideoConfig();
  const frame = frameProp ?? current;
  const advance = useThree((s) => s.advance), maxAniso = useThree((s) => s.gl.capabilities.getMaxAnisotropy());

  // a canvas does not wait for web fonts: hold the render, then repaint
  const [fontReady, setFontReady] = useState(() => document.fonts.check('400 80px "Archivo Black"'));
  const [hold] = useState(() => (fontReady ? null : delayRender('StatBoard3D font')));
  useEffect(() => {
    if (hold === null) return;
    document.fonts.load('400 80px "Archivo Black"').catch(() => []).then(() => setFontReady(true));
    return () => continueRender(hold);
  }, [hold]);

  const {canvas, tex, face} = useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    // just under white, so the bloom pass does not smear the lettering
    const face = new THREE.MeshBasicMaterial({map: tex, color: '#e4e4e4', fog: false});
    return {canvas, tex, face};
  }, []);
  useEffect(() => () => { tex.dispose(); face.dispose(); }, [tex, face]);

  const k = compare ? pop(frame, revealFrame, fps, durationInFrames) : ease(frame, revealFrame, fps, durationInFrames);
  const from = counter?.from ?? 0;
  const value = counter ? `${counter.prefix ?? ''}${fmt(from + (counter.to - from) * k, counter.decimals ?? 0)}${counter.suffix ?? ''}` : undefined;
  useLayoutEffect(() => {
    tex.anisotropy = maxAniso;
    drawBoard(canvas.getContext('2d')!, {title, accent: NOXBIT[accent], value, caption: counter?.caption, compare, k});
    tex.needsUpdate = true;
  });
  // if the font arrived after this frame was already drawn, draw the frame again before releasing the hold
  useEffect(() => { if (hold !== null && fontReady) { advance(performance.now()); continueRender(hold); } }, [hold, fontReady, advance]);

  const w = width, h = width / 2, b = w * 0.035, depth = 0.06;
  const m = mats();
  const cy = mount === 'legs' ? legHeight + h / 2 + b : 0, cz = mount === 'wall' ? depth / 2 : 0;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[0, cy, cz]}>
        <Box m={m.panel} p={[0, 0, 0]} s={[w + b, h + b, depth]} />
        <mesh geometry={unitPlane} material={face} position={[0, 0, depth / 2 + 0.004]} scale={[w, h, 1]} />
        {/* frame: four rails standing proud of the face */}
        <Box m={m.metal} p={[0, h / 2 + b / 2, 0.012]} s={[w + 2 * b, b, depth + 0.024]} />
        <Box m={m.metal} p={[0, -h / 2 - b / 2, 0.012]} s={[w + 2 * b, b, depth + 0.024]} />
        <Box m={m.metal} p={[-w / 2 - b / 2, 0, 0.012]} s={[b, h, depth + 0.024]} />
        <Box m={m.metal} p={[w / 2 + b / 2, 0, 0.012]} s={[b, h, depth + 0.024]} />
        {mount === 'wall' && [-1, 1].map((sx) => [-1, 1].map((sy) =>
          <Box key={`${sx}${sy}`} m={m.metal} p={[sx * (w / 2 + b * 1.5), sy * (h / 2 - b), -depth / 2 + 0.012]} s={[b * 1.6, b * 1.6, 0.024]} />))}
      </group>
      {mount === 'legs' && [-1, 1].map((sx) => <group key={sx} position={[sx * w * 0.36, 0, -depth / 2 - b / 2]}>
        <Box m={m.metal} p={[0, (legHeight + h * 0.5) / 2, 0]} s={[b * 1.3, legHeight + h * 0.5, b]} />
        <Box m={m.metal} p={[0, 0.02, 0]} s={[b * 3, 0.04, w * 0.22]} />
      </group>)}
    </group>
  );
};

// ====================================================================================================================
// CHUNK C: standalone FX promoted from Shorts #4/#5 + the frame-0 thumbnail template (all deterministic, frame-driven)
//   Sparks          3D  spark shower (was 05_fake_suburb Sparks)            BreakerSnap   3D  breaker lever + light flip (+ breakerLevel())
//   RevokedStamp    3D  rubber stamp slam + lettering + shock ring          Clipboard     3D  clipboard prop (was 05 env.tsx)
//   AnalogyCutaway  3D  ~0:35 everyday-picture template (+ analogyLevel())  makeThumbnail frame-0 visual shock (3D lights/prop + 2D badge)
// ====================================================================================================================
const hash = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const hotMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({color: new THREE.Color(r, g, b), toneMapped: false, fog: false});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** a canvas texture that waits for "Archivo Black" (same hold as StatBoard3D). draw(g) paints a w x h canvas. */
const useArt = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, key: string) => {
  const [ready, setReady] = useState(() => typeof document !== 'undefined' && document.fonts.check('400 80px "Archivo Black"'));
  const [hold] = useState(() => (ready ? null : delayRender('NoxbitFX font ' + key)));
  useEffect(() => {
    if (hold === null) return;
    document.fonts.load('400 80px "Archivo Black"').catch(() => []).then(() => { setReady(true); continueRender(hold); });
  }, [hold]);
  return useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    draw(canvas.getContext('2d')!);
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return tex;
  }, [ready, key]);   // eslint-disable-line react-hooks/exhaustive-deps
};

// ---- 1. Sparks ---------------------------------------------------------------------------------------------------
export type SparksProps = Place & {n?: number; seed?: number; startFrame?: number; endFrame?: number; frame?: number};
/** spark shower from `position`; each spark re-launches on its own 9-16 frame cycle. Active between startFrame and endFrame (default always). */
export const Sparks: React.FC<SparksProps> = ({n = 22, seed = 91, startFrame = 0, endFrame = Infinity, frame: fp, position, rotation, scale}) => {
  const cur = useCurrentFrame(), f = fp ?? cur;
  const hot = useMemo(() => hotMat(4.2, 2.2, 0.35), []);
  const sparks = useMemo(() => { const r = hash(seed); return Array.from({length: n}, () => { const per = 9 + Math.floor(r() * 8); return {per, off: Math.floor(r() * per), a: r() * 6.283, sp: 0.5 + r() * 1.1, up: 0.3 + r() * 1.3}; }); }, [n, seed]);
  if (f < startFrame || f >= endFrame) return null;
  const up = new THREE.Vector3(1, 0, 0);
  return (<group position={position} rotation={rotation} scale={scale}>
    {sparks.map((s, i) => {
      const u = ((((f + s.off) % s.per) + s.per) % s.per) / 30, v = new THREE.Vector3(Math.cos(s.a) * s.sp * 0.6 + 0.5, s.up - 9.8 * u, Math.sin(s.a) * s.sp);
      const q = new THREE.Quaternion().setFromUnitVectors(up, v.clone().normalize()), k = 1 - u * 30 / s.per;
      return <mesh key={i} geometry={unitBox} material={hot} position={[v.x * u, s.up * u - 4.9 * u * u, v.z * u]} quaternion={q} scale={[0.1 * k + 0.016, 0.014, 0.014]} />;
    })}
    <mesh geometry={unitBox} material={hot} scale={0.022 + 0.012 * Math.abs(Math.sin(f * 2.1))} />
  </group>);
};

// ---- 2. BreakerSnap ----------------------------------------------------------------------------------------------
/** 1 before the snap, 0 after (two 2-frame flickers in between). Use it to scale a set's own lights: `lamp.intensity = base * breakerLevel(f, SNAP)`. */
export const breakerLevel = (frame: number, snapFrame: number): number => {
  const d = frame - snapFrame;
  return d < 0 ? 1 : d < 2 ? 0.25 : d < 4 ? 0.85 : d < 6 ? 0.1 : 0;
};
export type BreakerSnapProps = Place & {snapFrame: number; /** light colour before / after the flip */ warm?: string; cold?: string; intensity?: number; light?: boolean; frame?: number};
/** wall breaker box with a lever that snaps down at snapFrame, a status LED, and (light = true) a pointLight that flips warm -> cold with the flicker. */
export const BreakerSnap: React.FC<BreakerSnapProps> = ({snapFrame, warm = '#ffdfa8', cold = '#7fa8ff', intensity = 1.6, light = true, frame: fp, position, rotation, scale}) => {
  const cur = useCurrentFrame(), f = fp ?? cur, lvl = breakerLevel(f, snapFrame), off = f >= snapFrame + 1;
  const k = sstep((f - snapFrame) / 3), lever = lerp(0.5, -0.5, k);
  const led = useMemo(() => [hotMat(0.3, 2.4, 0.5), hotMat(2.6, 0.25, 0.2)], []);
  return (<group position={position} rotation={rotation} scale={scale}>
    <Box m={mats().metal} p={[0, 0, 0]} s={[0.34, 0.5, 0.07]} />
    <Box m={mats().panel} p={[0, 0, 0.04]} s={[0.26, 0.4, 0.02]} />
    <group position={[0, 0, 0.06]} rotation={[0, 0, lever]}><Box m={lookToon({color: NOXBIT.red})} p={[0, 0.08, 0]} s={[0.05, 0.2, 0.04]} /></group>
    <mesh geometry={unitBox} material={off ? led[1] : led[0]} position={[0.09, 0.19, 0.055]} scale={[0.035, 0.035, 0.02]} />
    {light && <pointLight position={[0, 0.6, 1.2]} color={off ? cold : warm} intensity={intensity * (off ? 0.55 + 0.45 * lvl : lvl)} distance={6} decay={1.5} />}
  </group>);
};

// ---- 3. RevokedStamp ---------------------------------------------------------------------------------------------
export type RevokedStampProps = Place & {hitFrame: number; text?: string; sub?: string; color?: string; width?: number; frame?: number};
/** rubber stamp that slams onto a (width x width*0.44) area facing +z at hitFrame: the block drops in 7 frames, the red lettering lands with a small
 *  overshoot and a shock ring. Place it just in front of the surface it stamps (z + 0.01). */
export const RevokedStamp: React.FC<RevokedStampProps> = ({hitFrame, text = 'REVOKED', sub = 'Â· PASS VOID Â·', color = '#c4160c', width = 0.4, frame: fp, position, rotation, scale}) => {
  const cur = useCurrentFrame(), f = fp ?? cur, {fps} = useVideoConfig();
  const tex = useArt(640, 280, (g) => { g.clearRect(0, 0, 640, 280); g.strokeStyle = color; g.lineWidth = 14; g.strokeRect(10, 10, 620, 260); text_(g, text.toUpperCase(), 320, 122, 118, color, 520); text_(g, sub, 320, 204, 46, color, 480); }, 'rv' + text + sub + color);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(1.05, 1.0, 1.0)}), [tex]);
  const ring = useMemo(() => new THREE.MeshBasicMaterial({color: new THREE.Color(color), transparent: true, depthWrite: false, toneMapped: false}), [color]);
  const h = width * 0.44, d = f - hitFrame;
  const drop = d >= 0 ? 0 : sstep((d + 7) / 7), hover = (1 - drop) * 0.35;                  // stamp block height above the surface
  const hit = d >= 0 ? pop(f, hitFrame, fps, 14) : 0;
  ring.opacity = d >= 0 && d < 10 ? 0.7 * (1 - d / 10) : 0;
  return (<group position={position} rotation={rotation} scale={scale}>
    {d >= -7 && d < 6 && <group position={[0, hover + 0.05, 0.02]}><Box m={lookToon({color: '#6a4a2c'})} p={[0, 0.07, 0]} s={[width * 0.8, 0.1, h * 0.8]} /><Box m={lookToon({color: '#2b2b30'})} p={[0, 0.18, 0]} s={[0.05, 0.14, 0.05]} /></group>}
    {d >= 0 && <mesh geometry={unitPlane} material={mat} position={[0, 0, 0.005]} scale={[width * (0.9 + 0.1 * hit), h * (0.9 + 0.1 * hit), 1]} />}
    {d >= 0 && d < 10 && <mesh geometry={unitPlane} material={ring} position={[0, 0, 0.004]} scale={[width * (1 + d * 0.12), h * (1 + d * 0.12), 1]} />}
  </group>);
};
const text_ = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, maxW: number) => text(g, s, x, y, size, color, maxW);

// ---- 4. Clipboard ------------------------------------------------------------------------------------------------
/** clipboard prop (0.34 x 0.44 board, paper with a red header and text lines), facing +z, centre at `position`. */
export const Clipboard: React.FC<Place & {accent?: string}> = ({accent = '#b3262e', position, rotation, scale}) => {
  const paper = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 340; const g = c.getContext('2d')!;
    g.fillStyle = '#f6f1de'; g.fillRect(0, 0, 256, 340); g.strokeStyle = '#2a2a2e'; g.lineWidth = 6; g.strokeRect(28, 70, 200, 130); g.strokeRect(60, 100, 46, 40); g.strokeRect(140, 100, 46, 40);
    g.fillStyle = '#8a8472'; for (let i = 0; i < 4; i++) g.fillRect(28, 224 + i * 26, 200 - (i % 2) * 50, 9); g.fillStyle = accent; g.fillRect(28, 24, 120, 22);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshToonMaterial({map: t});
  }, [accent]);
  return (<group position={position} rotation={rotation} scale={scale}>
    <Box m={lookToon({color: '#5c432c'})} p={[0, 0, 0]} s={[0.34, 0.44, 0.025]} />
    <mesh geometry={unitPlane} material={paper} position={[0, -0.012, 0.0145]} scale={[0.29, 0.38, 1]} />
    <Box m={lookToon({color: '#b9bec2'})} p={[0, 0.205, 0.022]} s={[0.14, 0.055, 0.025]} />
  </group>);
};

// ---- 5. AnalogyCutaway (~0:35) -----------------------------------------------------------------------------------
/** 0..1 visibility of the analogy at `frame` (eases in over 12 frames, out over 8): drive set props / the pill with it. */
export const analogyLevel = (frame: number, from: number, to: number) => Math.min(sstep((frame - from) / 12), sstep((to - frame) / 8));
export type AnalogyCutawayProps = Place & {from: number; to: number; accent?: NoxbitAccent; stage?: boolean; children?: React.ReactNode; frame?: number};
/** The 5-8 s everyday-picture template: children (the picture; default = a placeholder cube) scale in at `from`, bob gently, scale out at `to`, on a
 *  glowing disc with an accent light so it reads against the set. Pair it with <NoxbitPillHUD label="IT'S LIKE..." enterFrame={from} exitFrame={to}/> in the Overlay. */
export const AnalogyCutaway: React.FC<AnalogyCutawayProps> = ({from, to, accent = 'cyan', stage = true, children, frame: fp, position, rotation, scale}) => {
  const cur = useCurrentFrame(), f = fp ?? cur, k = analogyLevel(f, from, to);
  const disc = useMemo(() => new THREE.MeshBasicMaterial({color: new THREE.Color(NOXBIT[accent]), transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false}), [accent]);
  if (k <= 0.001) return null;
  return (<group position={position} rotation={rotation} scale={scale}>
    {stage && <mesh geometry={new THREE.CylinderGeometry(1.15, 1.15, 0.03, 40)} material={disc} position={[0, -0.45, 0]} />}
    <group scale={k} position={[0, Math.sin(f / 14) * 0.02, 0]}>
      {children ?? <Box m={lookToon({color: NOXBIT[accent]})} p={[0, 0, 0]} s={[1.0, 0.7, 0.5]} />}
    </group>
    <pointLight position={[0, 1.1, 1.1]} color={NOXBIT[accent]} intensity={1.1 * k} distance={4.5} decay={1.5} />
  </group>);
};

// ---- 6. makeThumbnail: frame-0 VISUAL SHOCK -------------------------------------------------------------------------
export type {ThumbnailSpec}; export {SAFE_BOX, thumbnailCamera};
/**
 * makeThumbnail({hero, prop, badge}) -> {active, Scene, Badge, camera}. Everything renders on frame 0 only and nowhere else:
 *   Scene   3D (SetBefore): bright hero spotlight + rim light + prop key + the prop node. Gives frame-0 mean luma >> 85.
 *   Badge   2D (Overlay):   the badge text, top safe zone, never over the face / prop. Also the single place the caption layer is told to stay off
 *           (engine Video.tsx hides captions for f < 0.5 as well).
 *   camera  PROPS entry for takes.ts t00: `PROPS.thumb = th.camera` + `K(0, 'prop:thumb', 'FS', 15, 6, 36, {...})`. Its box is the hero + prop union
 *           padded 1.3x so the solved framing keeps both inside the 65 % safe box.
 * stage.ts: `if (th.active(f)) {S.thumb = true; hero pose 'present' / 'surprised', gaze 'cam'}`.
 */
export const makeThumbnail = ({hero, prop, badge}: ThumbnailSpec) => {
  const hh = hero.height ?? 1.7, ps = prop.size ?? [1.6, 1.2, 0.8];
  const [centre, half] = thumbnailCamera({hero, prop});
  const active = (f: number) => f < 0.5;
  const Scene: React.FC<{frame?: number}> = ({frame}) => {
    const cur = useCurrentFrame(), f = frame ?? cur;
    if (!active(f)) return null;
    return (<group>
      <pointLight position={[hero.p[0] + 1.2, hh + 1.6, hero.p[2] + 3.2]} color="#fff0d2" intensity={28} distance={12} decay={1.4} />{/* hero spotlight (key) */}
      <pointLight position={[hero.p[0] - 1.1, hh + 0.6, hero.p[2] - 1.8]} color="#cfe0ff" intensity={5} distance={7} decay={1.5} />{/* rim */}
      <pointLight position={[prop.p[0] + 0.3, prop.p[1] + ps[1], prop.p[2] + 1.8]} color="#ffdfa8" intensity={4} distance={6} decay={1.5} />
      <pointLight position={[centre[0], hh + 1, centre[2] + 3.5]} color="#ffffff" intensity={3} distance={12} decay={1.2} />
      {prop.node as React.ReactNode}
    </group>);
  };
  // Studio v3.5 "unbreakable" badge: on when the REAL frame is 0 (or the story frame is), so a time-warped / offset story clock can never
  // hide it; system Impact / Arial Black stack (no web-font load, no delayRender); every size is a fraction of `width`, so the
  // 540-px Preview and the 1080-px Video are the same picture. Noxbit signature: dark navy slab + thick black edge, crisp white
  // uppercase with a dark stroke, Noxbit Cyan (#38BDF8) left bar + underline. Top-left safe zone (CLAUDE.md s7.5 / s8.4).
  const Badge: React.FC<{f: number; width: number}> = ({f, width}) => {
    const real = useCurrentFrame();
    if (!badge || !(real === 0 || active(f))) return null;
    const u = width / 1080, fs = 92 * u;
    return (<div style={{position: 'absolute', top: '8%', left: '6%', maxWidth: width * 0.62, zIndex: 50, pointerEvents: 'none'}}>
      <div style={{position: 'relative', padding: `${14 * u}px ${30 * u}px ${20 * u}px ${38 * u}px`, background: NOXBIT.navy, border: `${7 * u}px solid #02040a`, borderRadius: 16 * u,
        boxShadow: `0 ${12 * u}px ${26 * u}px rgba(0,0,0,.6)`, transform: 'rotate(-2deg)'}}>
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 14 * u, background: NOXBIT.cyan, borderRadius: `${9 * u}px 0 0 ${9 * u}px`}} />
        <div style={{fontFamily: "Impact, 'Arial Black', 'Helvetica Neue', Arial, sans-serif", fontWeight: 900, fontSize: fs, lineHeight: 1.0, letterSpacing: 2 * u, color: '#ffffff',
          textTransform: 'uppercase', WebkitTextStroke: `${6 * u}px #02040a`, paintOrder: 'stroke fill', textShadow: `0 ${4 * u}px 0 #02040a`}}>{badge}</div>
        <div style={{marginTop: 10 * u, height: 10 * u, width: '72%', background: NOXBIT.cyan, borderRadius: 5 * u, boxShadow: `0 0 ${14 * u}px ${NOXBIT.cyan}`}} />
      </div>
    </div>);
  };
  return {active, Scene, Badge, camera: [centre, half] as [V3, V3], badge, hideCaptions: true as const};
};

// Studio v3 Chunk 2: transitions / modes (IrisWipe, IrisLayer, xrayCutaway material, XRayShell, xrayLevel)
export * from './transitions';
// Studio v3 Chunk 3: comic FX (SpeedLines 2D, RadialStarburst 3D, VolumetricSunbeam 3D + their *Level helpers)
export * from './comicfx';
// Studio v3.5: the official hidden Dark Blue Cat (also importable from engine/props/NoxbitCat)
export {NoxbitCat, catBlink, NOXBIT_CAT_COLOR, NOXBIT_CAT_HEIGHT} from '../props/NoxbitCat';
