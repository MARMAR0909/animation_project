// NOXBIT transitions / modes (Studio v3 Chunk 2). Pure functions of the frame; nothing touches document at import time.
//   IrisWipe      2D  circular reveal overlay (close to navy, cut, open). render/Video.tsx draws every irisWipe() in the story's
//                     CAM_FX automatically; use the component by hand only for one-off overlays.
//   xrayCutaway   material: translucent blue / amber architectural shell (fresnel rim + world-space blueprint grid + scan band)
//   XRayShell     3D  box shell (walls + roof, optional floor) in that material with glowing edges, for underground / interior
//                     cutaway shots. Put the interior next to it as a sibling. (XRayCutaway in NoxbitFX.tsx still turns an
//                     EXISTING modelled shell see-through; XRayShell is a ready-made one.)
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {NOINK} from '../look/ink';
import {irisAt, type CamFx} from '../camera/punch';

type V3 = [number, number, number];
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (u: number) => { u = cl(u); return u * u * (3 - 2 * u); };

// ==================================================================================================================== iris
export type IrisSpec = Extract<CamFx, {k: 'iris'}>;
/** 2D iris for one CamFx iris entry at real frame `frame` (null outside its window). width/height = composition px. */
export const IrisWipe: React.FC<{spec: IrisSpec; frame?: number; width: number; height: number}> = ({spec, frame: fp, width, height}) => {
  const cur = useCurrentFrame(), r = irisAt(fp ?? cur, spec);
  if (r === null || r >= 0.999) return null;
  const diag = Math.hypot(width, height), cx = spec.center[0] * width, cy = spec.center[1] * height;
  const far = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));   // radius that just clears the farthest corner
  const R = r * far * 1.04;
  return (<AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
    {R < 1 ? <AbsoluteFill style={{backgroundColor: spec.color}} /> :
      <div style={{position: 'absolute', left: cx - R, top: cy - R, width: 2 * R, height: 2 * R, borderRadius: '50%',
        boxShadow: `0 0 0 ${diag * 2}px ${spec.color}, inset 0 0 ${Math.max(6, R * 0.08)}px ${spec.ring}`,
        border: `${Math.max(3, Math.round(width / 180))}px solid ${spec.ring}`, boxSizing: 'border-box'}} />}
  </AbsoluteFill>);
};
/** every iris of a CamFx list (used by render/Video.tsx) */
export const IrisLayer: React.FC<{fx: readonly CamFx[]; frame: number; width: number; height: number}> = ({fx, frame, width, height}) => (<>
  {fx.filter((e): e is IrisSpec => e.k === 'iris').map((e, i) => <IrisWipe key={i} spec={e} frame={frame} width={width} height={height} />)}
</>);

// ==================================================================================================================== x-ray
export type XRayAccent = 'cyan' | 'blue' | 'amber';
const XCOL: Record<XRayAccent, {base: string; edge: string}> = {
  cyan: {base: '#1e6fb8', edge: '#7fdcff'}, blue: {base: '#1e3a8f', edge: '#8fb4ff'}, amber: {base: '#8a4a10', edge: '#ffc46b'}};
/** reveal level 0..1 (eased over `dur` frames after `reveal`, back to 0 after `hide`) */
export const xrayLevel = (frame: number, reveal: number, hide?: number, dur = 14) =>
  smooth((frame - reveal) / dur) * (hide === undefined ? 1 : 1 - smooth((frame - hide) / dur));

const VERT = /* glsl */`
varying vec3 vW; varying vec3 vN; varying vec3 vV;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
uniform vec3 uBase; uniform vec3 uEdge; uniform float uLevel; uniform float uOpacity; uniform float uGrid; uniform float uScan; uniform float uScanY0; uniform float uScanH;
varying vec3 vW; varying vec3 vN; varying vec3 vV;
float gl1(float x) { float d = abs(fract(x / uGrid + 0.5) - 0.5) * uGrid; return 1.0 - smoothstep(0.0, 0.018, d); }
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float fr = pow(1.0 - abs(dot(n, v)), 2.2);
  vec3 an = abs(n);
  float line = max(max(gl1(vW.x) * (1.0 - an.x), gl1(vW.y) * (1.0 - an.y)), gl1(vW.z) * (1.0 - an.z));
  float sy = uScanY0 + fract(uScan) * uScanH, scan = exp(-pow((vW.y - sy) / 0.12, 2.0));
  vec3 col = mix(uBase, uEdge, clamp(0.55 * fr + 0.8 * line + 0.7 * scan, 0.0, 1.0));
  float a = uLevel * clamp(uOpacity + 0.45 * fr + 0.5 * line + 0.35 * scan, 0.0, 0.92);
  gl_FragColor = vec4(col * (1.0 + 0.6 * line + 0.5 * scan), a);
}`;
/** the x-ray "mode": a translucent architectural shell material. Update `.uniforms.uLevel / uScan` per frame (XRayShell does). */
export const xrayCutaway = (accent: XRayAccent = 'cyan', o: {opacity?: number; grid?: number; scanY0?: number; scanH?: number} = {}) =>
  new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: {uBase: {value: new THREE.Color(XCOL[accent].base)}, uEdge: {value: new THREE.Color(XCOL[accent].edge)}, uLevel: {value: 1},
      uOpacity: {value: o.opacity ?? 0.16}, uGrid: {value: o.grid ?? 0.5}, uScan: {value: 0}, uScanY0: {value: o.scanY0 ?? 0}, uScanH: {value: o.scanH ?? 4}},
  });

export type XRayShellProps = {
  size: V3;                        // outer w, h, d (m); the box sits on its base (y 0 .. h) around `position`
  position?: V3; rotation?: V3;
  mode?: 'interior' | 'underground';   // underground: amber, floor on, top face = ground surface (a little denser)
  accent?: XRayAccent;
  revealFrame?: number; hideFrame?: number; durationInFrames?: number;
  roof?: boolean; floor?: boolean; opacity?: number; grid?: number; edgeWidth?: number;
  frame?: number;                  // pass the story's warped f in sets that cue on it
};
/** ready-made x-ray shell (walls + roof, optional floor) with glowing edges and a rising scan band. Pure function of the frame. */
export const XRayShell: React.FC<XRayShellProps> = ({size, position = [0, 0, 0], rotation = [0, 0, 0], mode = 'interior', accent, revealFrame = 0, hideFrame,
  durationInFrames = 14, roof = true, floor, opacity, grid, edgeWidth = 3, frame: fp}) => {
  const cur = useCurrentFrame(), frame = fp ?? cur, camera = useThree((s) => s.camera), sz = useThree((s) => s.size);
  const ac: XRayAccent = accent ?? (mode === 'underground' ? 'amber' : 'cyan'), fl = floor ?? mode === 'underground';
  const [w, h, d] = size;
  const mat = useMemo(() => xrayCutaway(ac, {opacity, grid, scanY0: position[1], scanH: h}), [ac, opacity, grid, position[1], h]);
  const topMat = useMemo(() => { const m = xrayCutaway(ac, {opacity: (opacity ?? 0.16) * (mode === 'underground' ? 1.8 : 1), grid, scanY0: position[1], scanH: h}); return m; }, [ac, opacity, grid, mode, position[1], h]);
  const faces = useMemo(() => {   // [geometry size, position, rotation] of each open-box face
    const F: {s: [number, number]; p: V3; r: V3; top?: boolean}[] = [
      {s: [w, h], p: [0, h / 2, d / 2], r: [0, 0, 0]}, {s: [w, h], p: [0, h / 2, -d / 2], r: [0, Math.PI, 0]},
      {s: [d, h], p: [w / 2, h / 2, 0], r: [0, Math.PI / 2, 0]}, {s: [d, h], p: [-w / 2, h / 2, 0], r: [0, -Math.PI / 2, 0]}];
    if (roof) F.push({s: [w, d], p: [0, h, 0], r: [-Math.PI / 2, 0, 0], top: true});
    if (fl) F.push({s: [w, d], p: [0, 0.002, 0], r: [-Math.PI / 2, 0, 0]});
    return F;
  }, [w, h, d, roof, fl]);
  const edge = useMemo(() => {
    const src = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)); const pos = src.getAttribute('position');
    const g = new LineSegmentsGeometry().setPositions(pos.array as Float32Array); src.dispose();
    const m = new LineMaterial({color: new THREE.Color(XCOL[ac].edge).getHex(), linewidth: edgeWidth, transparent: true, depthWrite: false, fog: false});
    const l = new LineSegments2(g, m); l.position.set(0, h / 2, 0); l.raycast = () => {}; return l;
  }, [w, h, d, ac, edgeWidth]);
  const root = useRef<THREE.Group>(null);
  const lv = xrayLevel(frame, revealFrame, hideFrame, durationInFrames);
  for (const m of [mat, topMat]) { m.uniforms.uLevel.value = lv; m.uniforms.uScan.value = frame / 75; }
  const lm = edge.material as LineMaterial; lm.opacity = lv * 0.95; lm.resolution.set(sz.width, sz.height);
  useLayoutEffect(() => {   // keep the shell out of the ink-outline pass when that pass exists (same rule as XRayCutaway)
    const inkOn = camera.layers.isEnabled(NOINK);
    root.current?.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as any).isLineSegments2) { if (inkOn) o.layers.set(NOINK); else o.layers.set(0); } });
  });
  if (lv <= 0.001) return null;
  return (<group ref={root} position={position} rotation={rotation}>
    {faces.map((q, i) => <mesh key={i} position={q.p} rotation={q.r} material={q.top ? topMat : mat} renderOrder={5} frustumCulled={false}><planeGeometry args={q.s} /></mesh>)}
    <primitive object={edge} />
  </group>);
};
