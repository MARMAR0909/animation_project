// ACTION FX (kit upgrade, opt-in; _template + Short #13): the visual half of ACTION_SFX. Reads the people's own `jump` / `impact` triggers,
// so a story never places these by hand:
//   jump   -> a ring of dust puffs at the feet on the landing squash (trigger + 20), 14 frames
//   impact -> a white / yellow comic impact star at chest height on the hit, 9 frames, facing the camera
// Mount once in set.tsx SetBefore: <ActionFX f={f} people={st.people} cam={cam} />. Deterministic (frame-driven only).
// Opt-in `dust={{soft: true, color}}` (Short #13): small, faint, FLAT discs on the ground that fade IN over 3 frames in the ground's colour,
// so the landing does not pop white balls onto the screen (a motion-check POP). Omitted = the original dust.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {PersonP} from '../chars/rig';

const arr = (v: number | number[] | undefined) => v === undefined ? [] : Array.isArray(v) ? v : [v];
const DUST = new THREE.MeshBasicMaterial({color: '#e9e4d8', transparent: true, depthWrite: false});
const PUFF = new THREE.SphereGeometry(1, 10, 8);

function starGeo(points: number, rOut: number, rIn: number) {
  const s = new THREE.Shape();
  for (let i = 0; i <= points * 2; i++) { const a = (i / (points * 2)) * Math.PI * 2, r = i % 2 ? rIn : rOut; const x = Math.sin(a) * r, y = Math.cos(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  return new THREE.ShapeGeometry(s);
}

export type DustStyle = {soft?: boolean; color?: string};
const Dust: React.FC<{p: [number, number, number]; t: number; seed: number; st?: DustStyle}> = ({p, t, seed, st}) => {
  const soft = !!st?.soft, k = t / 14, m = useMemo(() => { const c = DUST.clone(); if (st?.color) c.color.set(st.color); return c; }, [st?.color]);
  m.opacity = soft ? Math.max(0, 1 - k) * 0.3 * Math.min(1, (t + 1) / 3) : Math.max(0, 1 - k) * 0.85;
  const sz = soft ? 0.6 : 1, fy = soft ? 0.35 : 1, rise = soft ? 0 : 1;   // soft: flat discs that hug the ground (round puffs read as balls)
  return (<group position={[p[0], p[1] + (soft ? 0.02 : 0.06), p[2]]}>
    {Array.from({length: 7}, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + seed, r = 0.18 + k * 0.55, s = 0.07 + k * 0.1 + (i % 3) * 0.015;
      return <mesh key={i} geometry={PUFF} material={m} position={[Math.cos(a) * r, (k * 0.12 + (i % 2) * 0.03) * rise, Math.sin(a) * r * 0.6]} scale={[s * sz, s * 0.8 * sz * fy, s * sz]} />;
    })}
  </group>);
};

const Star: React.FC<{p: [number, number, number]; t: number; cam: THREE.Vector3}> = ({p, t, cam}) => {
  const outer = useMemo(() => starGeo(8, 0.42, 0.17), []), inner = useMemo(() => starGeo(8, 0.26, 0.11), []);
  const g = useMemo(() => new THREE.Object3D(), []);
  // beside the body (screen-side of the hit, toward the frame centre), never over the face
  const toCam = new THREE.Vector3(cam.x - p[0], 0, cam.z - p[2]).normalize(), side = new THREE.Vector3(toCam.z, 0, -toCam.x);
  g.position.set(p[0] + side.x * 0.42, p[1], p[2] + side.z * 0.42); g.lookAt(cam);
  const k = t / 9, s = 0.62 * (k < 0.3 ? 0.4 + (k / 0.3) * 0.8 : 1.2 - (k - 0.3) * 0.5), o = k < 0.6 ? 1 : Math.max(0, 1 - (k - 0.6) / 0.4);
  return (<group position={g.position} quaternion={g.quaternion} scale={s}>
    {/* pushed toward the camera so it reads in front of the body */}
    <mesh geometry={outer} position={[0, 0, 0.35]} rotation={[0, 0, t * 0.08]}><meshBasicMaterial color="#ffd23d" transparent opacity={o} depthTest={false} toneMapped={false} /></mesh>
    <mesh geometry={inner} position={[0, 0, 0.36]} rotation={[0, 0, t * 0.08]} renderOrder={1}><meshBasicMaterial color="#ffffff" transparent opacity={o} depthTest={false} toneMapped={false} /></mesh>
  </group>);
};

export const ActionFX: React.FC<{f: number; people: PersonP[]; cam: THREE.Vector3; chest?: number; dust?: DustStyle}> = ({f, people, cam, chest = 0.85, dust}) => (<>
  {people.flatMap((c, i) => [
    ...arr(c.jump).filter((t) => f >= t + 20 && f < t + 34).map((t) => <Dust key={`d${i}-${t}`} p={c.p} t={f - t - 20} seed={i + t * 0.13} st={dust} />),
    ...arr(c.impact).filter((t) => f >= t && f < t + 9).map((t) => <Star key={`s${i}-${t}`} p={[c.p[0], c.p[1] + chest, c.p[2]]} t={f - t} cam={cam} />),
  ])}
</>);
