// ENGINE props/NoxbitCat: the channel's official hidden Dark Blue Cat (CLAUDE.md s7.3 Easter egg), one-line drop-in for any set:
//   import {NoxbitCat} from '../../engine/props/NoxbitCat';
//   {st.story.cat && <NoxbitCat position={CAT_P} rotationY={-0.4} />}
// - Seated mascot cat, royal / midnight blue #1E3A8A with the characters' bold black toon outline (inverted hull), faces local +z.
//   Local origin = the floor point under its centre (y = 0): place it ON a floor, shelf, table top or fence-post top and it sits
//   flush. Height at scale 1 = 0.50 m to the ear tips (~0.30 m wide incl. the tail). NOTE: Noxbit characters are ~1.25 m tall, so
//   the cat at 1 reads as a big house cat next to them; use scale 0.6-0.8 beside a person, 1 when it sits alone on a post / shelf.
// - Outline width is in WORLD metres (the rig's 15.5 mm silhouette / 12 mm limb ink), so it matches the characters at any `scale`.
//   Every mesh sits on the NOINK layer like the rig, so the world ink pass never doubles the lines.
// - Life (pure functions of the frame, no clocks / random): Noxbit Cyan #38BDF8 eyes with white catch-lights that blink every
//   ~3-4 s (sometimes a double blink), a tail that curls round the right side and swishes its tip, an occasional ear twitch,
//   a slow breathing swell. `seed` de-syncs two cats; `frame` = the timeline to animate on (default useCurrentFrame(); sets that
//   cue on the story's warped f pass frame={f}).
// - `light` (default true) adds a faint cool back rim light. Fur meshes cast shadows; face details and ink shells do not.
import React from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {NOINK} from '../look/ink';
import {breathAt} from '../characters/NoxbitCharacter';   // STUDIO V4 C4: shared 0.8 Hz idle breathing

type V3 = [number, number, number];
export type NoxbitCatProps = {
  position?: V3; rotationY?: number; scale?: number;
  /** timeline to animate on (default useCurrentFrame()) */
  frame?: number;
  /** de-sync blinks / tail / ears between two cats (any integer) */
  seed?: number;
  /** cool back rim light (default true) */
  light?: boolean;
  /** fur colour override (default #1E3A8A royal / midnight blue: keep it for the Easter egg) */
  color?: string;
  /** self-lit strength of the fur (default 0.66); lower it when the cat reads too bright in a night shot */
  glow?: number;
};

export const NOXBIT_CAT_COLOR = '#1E3A8A';
export const NOXBIT_CYAN = '#38BDF8';
/** STUDIO V4: self-lit glow tone mixed into the fur so the navy stays vibrant */
export const NOXBIT_CAT_GLOW = '#224488';
/** height of the cat at scale 1 (ear tip), metres */
export const NOXBIT_CAT_HEIGHT = 0.5;
/** world-space ink widths, same as chars/charparts.ts OUT and LIMB_INK */
const INK_OUT = 0.0155, INK_LIMB = 0.012;

const TAU = Math.PI * 2;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const frac = (x: number) => x - Math.floor(x);
const h1 = (n: number) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);
/** STUDIO V4 C4: tail-tip twitch (rad added to the last third of the tail): one quick snap every 75-135 frames, de-synced by seed */
export const tailTwitch = (f: number, seed = 0): number => {
  let t = Math.floor(h1(seed * 3.3 + 1) * 60), i = 0; const fi = Math.floor(f);
  while (t + 135 <= fi && i < 4000) { t += 75 + Math.floor(h1(seed + i * 0.77) * 61); i++; }
  for (let n = 0; n < 3; n++, i++) { const d = fi - t, s = h1(seed + i * 2.1) > 0.5 ? 1 : -1;
    if (d >= 0 && d < 8) return s * 0.22 * (d < 2 ? (d + 1) / 2 : 1 - (d - 1) / 7);
    t += 75 + Math.floor(h1(seed + i * 0.77) * 61); }
  return 0;
};

/** eye openness 0..1: a 6-frame blink every 96-140 frames (period varies per blink), every third blink is a double blink */
export const catBlink = (f: number, seed = 0): number => {
  let t = f + seed * 53, i = 0, start = 0;
  // walk the variable-length blink cycles (bounded: frames are < ~10k, cycles >= 96)
  const per = (k: number) => 96 + Math.floor(h1(k + seed * 7.1) * 44);
  if (t < 0) t = 0;
  while (start + per(i) <= t && i < 400) { start += per(i); i++; }
  const ph = t - start, one = (p: number) => (p < 0 || p > 6 ? 1 : 1 - Math.sin((p / 6) * Math.PI));
  return Math.max(0.06, i % 3 === 2 ? Math.min(one(ph), one(ph - 8)) : one(ph));
};

/** ear twitch angle (rad) for ear side s (-1 left, 1 right): a quick 10-frame flick roughly every 5 s, ears on different beats */
const earTwitch = (f: number, seed: number, s: number) => {
  const P = s < 0 ? 151 : 197, ph = (f + seed * 31 + (s < 0 ? 40 : 0)) % P;
  return ph < 10 ? Math.sin((ph / 10) * Math.PI) * Math.sin((ph / 10) * TAU * 1.5) * 0.45 : 0;
};

const sphere = new THREE.SphereGeometry(1, 28, 20);

/** ear: elliptic cone, base at y = 0. `t` > 0 = the ink shell, offset outward by t (sharp tip kept) */
const EAR = {rx: 0.047, rz: 0.03, h: 0.105};
const earGeo = (t: number) => {
  const a = Math.atan(EAR.rx / EAR.h), top = EAR.h + (t ? t / Math.sin(a) : 0), bot = -t;
  const r = (top - bot) * Math.tan(a);
  const g = new THREE.ConeGeometry(1, top - bot, 24);
  g.scale(r, 1, r * EAR.rz / EAR.rx);
  g.translate(0, (top + bot) / 2, 0);
  return g;
};
const triangle = (a: V3, b: V3, c: V3) => {
  const g = new THREE.BufferGeometry().setFromPoints([a, b, c].map((p) => new THREE.Vector3(...p)));
  g.computeVertexNormals();
  return g;
};
const innerEarGeo = triangle([-0.027, 0.014, 0.031], [0.027, 0.014, 0.031], [0, 0.078, 0.012]);
const noseGeo = triangle([-0.013, 0.007, 0], [0, -0.008, 0.002], [0.013, 0.007, 0]);
/** three gently drooping whiskers per cheek, head-local, mirrored by side */
const whiskerGeos = [-1, 1].map((s) => [0.012, -0.008, -0.028].map((dy, i) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
  new THREE.Vector3(s * 0.05, -0.036 - i * 0.007, 0.103),
  new THREE.Vector3(s * 0.11, -0.036 + dy * 0.8, 0.108),
  new THREE.Vector3(s * 0.168, -0.044 + dy * 1.5, 0.07),
), 12, 0.0033, 5)));

/** smooth tapered tube through `pts` (radius r0 -> r1) */
const taperTube = (pts: THREE.Vector3[], r0: number, r1: number) => {
  const curve = new THREE.CatmullRomCurve3(pts), S = 32, R = 14;
  const g = new THREE.TubeGeometry(curve, S, 1, R, false);
  const pos = g.attributes.position as THREE.BufferAttribute, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= S; i++) {
    curve.getPointAt(i / S, c);
    const r = r0 + (r1 - r0) * (i / S);
    for (let j = 0; j <= R; j++) {
      const k = i * (R + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  return g;
};

export const NoxbitCat: React.FC<NoxbitCatProps> = ({position = [0, 0, 0], rotationY = 0, scale = 1, frame, seed = 0, light = true, color = NOXBIT_CAT_COLOR, glow = 0.66}) => {
  const current = useCurrentFrame(), f = frame ?? current;
  const mats = React.useMemo(() => {
    // fur is mostly self-lit so every mood (warm key, red haze, noir) still reads it as blue, never black
    // STUDIO V4: brighter, more saturated navy (#1E3A8A lit + #224488 glow) so it never reads pitch black in noir / night moods
    const fur = (c: THREE.Color) => new THREE.MeshToonMaterial({color: c.clone().multiplyScalar(0.55), emissive: c.clone().lerp(new THREE.Color(NOXBIT_CAT_GLOW), 0.35), emissiveIntensity: glow});
    const base = new THREE.Color(color);
    const flat = (c: string, side: THREE.Side = THREE.FrontSide) => new THREE.MeshBasicMaterial({color: c, side, toneMapped: false});
    return {
      body: fur(base),
      muzzle: fur(base.clone().lerp(new THREE.Color('#6f95e8'), 0.3)),
      ink: flat('#05040a', THREE.BackSide),
      line: flat('#05040a'),
      innerEar: flat('#16224a', THREE.DoubleSide),
      eye: flat(NOXBIT_CYAN),
      iris: flat('#9be3ff'),
      pupil: flat('#061022'),
      shine: flat('#ffffff'),
      nose: flat('#e58aa6', THREE.DoubleSide),
    };
  }, [color, glow]);

  const out = INK_OUT / scale, limb = INK_LIMB / scale;   // local widths that land on the world ink width
  const ears = React.useMemo(() => ({fill: earGeo(0), ink: earGeo(out)}), [out]);

  // STUDIO V4 C4: inherits the Capsule Hero idle micro-breathing (shared 0.8 Hz breathAt) on top of the slow body swell
  const breathe = 1 + 0.01 * Math.sin((f + seed * 17) * TAU / 84) + 0.009 * breathAt(f, seed + 3);
  const blink = catBlink(f, seed);
  const headTilt = 0.06 * Math.sin((f + seed * 23) * TAU / 260);   // slow curious head tilt

  // tail: curls from the rump round the right side toward the front paws; the tip lifts and swishes
  const sway = 0.32 * Math.sin((f + seed * 11) * TAU / 66) + 0.12 * Math.sin((f + seed * 5) * TAU / 23);
  // STUDIO V4 micro-sway: a small fast flick that lives only in the last third of the tail (tip quivers, base stays put)
  // STUDIO V4 C4 + 'twitch': every 2.5-4.5 s the tip snaps once (2 frames out, 6 frames back) on top of the micro-sway
  const micro = 0.07 * Math.sin((f + seed * 3) * TAU / 14) + 0.035 * Math.sin((f + seed * 7) * TAU / 9.5) + tailTwitch(f, seed);
  const tail = React.useMemo(() => {
    const N = 10, pts: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, a = -0.15 + u * 1.75 + sway * u * u * 0.7 + micro * u * u * u;
      const R = 0.17 + 0.035 * u, lift = sm((u - 0.4) / 0.6) * (0.2 + 0.03 * Math.sin((f + seed * 11) * TAU / 66 + 0.8));
      pts.push(new THREE.Vector3(R * Math.sin(a) + sway * 0.05 * u * u * u, 0.033 + lift + 0.012 * Math.sin(u * Math.PI), -0.02 - R * Math.cos(a) * 0.9));
    }
    const r0 = 0.032, r1 = 0.025;
    return {fill: taperTube(pts, r0, r1), ink: taperTube(pts, r0 + limb, r1 + limb), ends: [{p: pts[0], r: r0}, {p: pts[N], r: r1}]};
  }, [f, seed, sway, micro, limb]);
  const whiskerTwitch = (s: number) => 0.05 * Math.pow(Math.max(0, Math.sin((f + seed * 13 + (s < 0 ? 0 : 9)) * TAU / 71)), 6);
  React.useEffect(() => () => { tail.fill.dispose(); tail.ink.dispose(); }, [tail]);

  /** flat detail mesh (no ink shell) */
  const D = (p: V3, s: V3, m: THREE.Material) => <mesh geometry={sphere} material={m} position={p} scale={s} layers={NOINK} />;
  /** fur ellipsoid + its inverted-hull ink shell, `t` thick */
  const B = (p: V3, s: V3, t = out, m: THREE.Material = mats.body) => (
    <group position={p}>
      <mesh geometry={sphere} material={m} scale={s} layers={NOINK} castShadow />
      <mesh geometry={sphere} material={mats.ink} scale={[s[0] + t, s[1] + t, s[2] + t]} layers={NOINK} />
    </group>
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* body: seated pear + haunches (bottoms touch y = 0) */}
      <group scale={[1, breathe, 1]}>
        {B([0, 0.135, -0.02], [0.11, 0.135, 0.1])}
        {B([-0.078, 0.062, -0.015], [0.062, 0.062, 0.082])}
        {B([0.078, 0.062, -0.015], [0.062, 0.062, 0.082])}
      </group>
      {/* STUDIO V4: lighter chest tuft between the front legs (they read as one chest, not two separate sausages) */}
      {B([0, 0.17, 0.062], [0.066, 0.085, 0.045], out, mats.muzzle)}
      {/* front legs + paws */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {B([s * 0.04, 0.095, 0.072], [0.032, 0.09, 0.032], limb)}
          {B([s * 0.046, 0.026, 0.1], [0.04, 0.026, 0.046], limb)}
        </group>
      ))}
      {/* tail */}
      <mesh geometry={tail.fill} material={mats.body} layers={NOINK} frustumCulled={false} castShadow />
      <mesh geometry={tail.ink} material={mats.ink} layers={NOINK} frustumCulled={false} />
      {tail.ends.map((e, i) => <React.Fragment key={i}>{B([e.p.x, e.p.y, e.p.z], [e.r, e.r, e.r], limb)}</React.Fragment>)}
      {/* head */}
      <group position={[0, 0.315, 0.045]} rotation={[0.02, 0, headTilt]}>
        {B([0, 0, 0], [0.122, 0.108, 0.102])}
        {D([-0.022, -0.043, 0.083], [0.027, 0.021, 0.022], mats.muzzle)}
        {D([0.022, -0.043, 0.083], [0.027, 0.021, 0.022], mats.muzzle)}
        <mesh geometry={noseGeo} material={mats.nose} position={[0, -0.028, 0.108]} layers={NOINK} />
        {whiskerGeos.map((side, i) => (
          <group key={`w${i}`} position={[0, -0.036, 0.103]} rotation={[0, 0, (i ? 1 : -1) * whiskerTwitch(i ? 1 : -1)]}>
            {side.map((g, j) => <mesh key={`w${i}${j}`} geometry={g} material={mats.line} position={[0, 0.036, -0.103]} layers={NOINK} />)}
          </group>))}
        {/* ears (twitch about their base) */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.07, 0.07, -0.005]} rotation={[earTwitch(f, seed, s) * 0.5, 0, -s * (0.36 + earTwitch(f, seed, s))]}>
            <mesh geometry={ears.fill} material={mats.body} layers={NOINK} castShadow />
            <mesh geometry={ears.ink} material={mats.ink} layers={NOINK} />
            <mesh geometry={innerEarGeo} material={mats.innerEar} layers={NOINK} />
          </group>
        ))}
        {/* eyes: black rim, cyan iris, big pupil, two white catch-lights; blink squashes them vertically */}
        {[-1, 1].map((s) => (
          <group key={'e' + s} position={[s * 0.047, 0.006, 0.09]} rotation={[0, s * 0.36, 0]} scale={[1, blink, 1]}>
            {D([0, 0, 0], [0.037, 0.039, 0.011], mats.line)}
            {D([0, 0, 0.004], [0.031, 0.033, 0.011], mats.eye)}
            {D([0, -0.012, 0.0095], [0.022, 0.014, 0.006], mats.iris)}
            {D([0, -0.001, 0.0105], [0.015, 0.022, 0.006], mats.pupil)}
            {blink > 0.5 && <>
              {D([-0.01, 0.012, 0.017], [0.0095, 0.0095, 0.003], mats.shine)}
              {D([0.009, -0.011, 0.017], [0.0045, 0.0045, 0.002], mats.shine)}
            </>}
          </group>
        ))}
      </group>
      {light && <pointLight position={[-0.25, 0.55, -0.35]} color="#b8c8e8" intensity={0.35} distance={1.2} decay={1.6} />}
    </group>
  );
};
