// ENGINE characters/ClerkCharacter: "THE CLERK", the tall side character of the Noodle family (opt-in: PersonP.model 'clerk'; from the
// "Lamp Post" sketch on the design canvas: very tall, narrow head, long coat and legs = officials, bosses, experts).
//
//   cast.ts:   import '../../engine/characters/ClerkCharacter';  applyOutfit(LOOKS, CLERK, 'grey_suit', {scale: 1.3});  (the Look only gives the scale)
//   stage.ts:  P.push({who: CLERK, model: 'clerk', p, act: 'idle', beats: ..., talk: ...});     held: 'tag' + heldK = the paper tag in his right hand (screen left)
//
// LOOK: the same family as Noodle 2.0 (flat 2.5D cut-out, off-white head, navy #1B2340 ink, stick limbs, white mitts, same talking mouths) but
// the opposite silhouette: a long narrow head, a slim A-line coat to the knees, shoulders narrower than the head. GREY-BROWN coat, cream
// shirt, thin mustard tie, dark brown shoes. The ONE cyan item = his round glasses frames (Noodle: scarf + shoes). No cowlick: two thin
// comb-over strands. No scarf. Calm face: both eyes half-lidded the same (Noodle's one-eye squint stays his own), thin brows over the rims.
// ~3.8 heads tall; at the same Look.scale he stands ~13 % taller than Noodle. Upright: no contrapposto.
// Same pose rig (computePose), so beats / REACT / gaze / listen / lip sync / charPts / shadow proxies all work. Deterministic.
import React from 'react';
import type {Look, View, HandK, PartTex} from '../chars_full/charparts';
import type {Pose} from '../chars_full/rig';
import {BROWS, NOODLE_STYLE, SHADOW_LAYERS, browTexN, darker, eyeTex, jointTexN, limbTexN, mittTex, mkTex, registerSkel, shadowMat, unitPlane, type EyeShape} from './NoodleCharacter';
import {jawScale, talkMouthTex} from './mouths';

type V3 = [number, number, number];
type G = CanvasRenderingContext2D;
/** metres before Look.scale (sketch: 440 px = 1.574 m). Hips 0.707, coat top 0.43 above them, head 0.284 x 0.41, total 1.574 = 3.84 heads.
 *  BOT = how far the coat hangs below the hips. PX / PY: the Noodle key poses' hand targets scaled to these shoulders. */
export const CLERK_SK = {T: 0.33, S: 0.327, FH: 0.05, HX: 0.042, NECK: 0.43, HC: 0.228, SX: 0.1, SY: 0.375, UA: 0.212, FA: 0.2,
  RX: 0.142, RY: 0.205, TOP: 0.424, BOT: 0.335, CURL: 0.012, FK: 0.8, NK: 0.64, NB: 0.5, TR: 0.12, PX: 0.85, PY: 1.45};
registerSkel('clerk', CLERK_SK);
const K = CLERK_SK;
/** coat: drawn greyer than it should read, because the cinematic lamps + vibrance push every brown toward orange */
export const CLERK_STYLE = {coat: '#85786A', hem: 0.8, shirt: '#F4EAD6', tie: '#E2A72E', shoe: '#6B4632', sole: '#432C22', rims: '#22D3EE', button: '#4F4136', glasses: true, tag: '1971'};
export type TallCoatStyle = typeof CLERK_STYLE;
/** PRESET 'tallCoat': the Clerk build as a reusable supporting character. The build (tall, narrow head, long coat) is fixed; the colours,
 *  glasses and tag text change every Short (fresh-cast rule). Unset fields = the lab Clerk.
 *    cast.ts:  tallCoat(LOOKS, BOSS, {coat: '#4f6b57', tie: '#b8433a', glasses: false});
 *    stage.ts: {who: BOSS, model: 'clerk', ...}  (the model must be set per person) */
export const tallCoat = (looks: object, who: string, style: Partial<TallCoatStyle> = {}, scale = 1.3) => {
  const L = looks as Record<string, any>;
  L[who] = {...(L[who] ?? {}), scale, tallCoat: {...CLERK_STYLE, ...style}};
};
const styleOf = (L: unknown): TallCoatStyle => (L as {tallCoat?: TallCoatStyle}).tallCoat ?? CLERK_STYLE;
const keyOf = (...c: (string | number)[]) => c.join(',');
const INK = () => NOODLE_STYLE.ink;

// ---------------- textures ----------------
const path = (g: G, pts: [number, number][]) => { g.beginPath(); g.moveTo(pts[0][0], -pts[0][1]); for (const q of pts.slice(1)) g.lineTo(q[0], -q[1]); g.closePath(); };
/** long narrow egg: widest a little above the middle */
const headTexC = () => mkTex('headC:long', K.RX * 2.3 + 0.05, K.RY * 2 + 0.05, K.RX * 1.15 + 0.025, K.RY + 0.025, 1500, (g) => {
  const pts: [number, number][] = []; for (let i = 0; i < 80; i++) { const t = (i / 80) * Math.PI * 2, s = Math.sin(t); pts.push([K.RX * Math.cos(t) * (1 + 0.05 * s), K.RY * s]); }
  path(g, pts); g.fillStyle = NOODLE_STYLE.head; g.fill(); g.lineWidth = 0.014; g.strokeStyle = INK(); g.stroke();
});
/** comb-over: two thin strands laid across the crown (slides with the 3/4 turn) */
const combTex = () => mkTex('headC:comb', 0.26, 0.1, 0.13, 0.07, 1600, (g) => {
  g.strokeStyle = INK(); g.lineWidth = 0.0105;
  g.beginPath(); g.moveTo(-0.082, 0.012); g.quadraticCurveTo(-0.012, -0.034, 0.082, -0.004); g.stroke();
  g.lineWidth = 0.007; g.beginPath(); g.moveTo(-0.062, 0.022); g.quadraticCurveTo(0.0, -0.014, 0.066, 0.012); g.stroke();
});
/** coat outline, right half from the top centre down (y up, hips = 0): narrow rounded shoulders, slim A-line, softly curved hem */
const coatHalf = (view: View) => {
  const sh = view === 'side' ? 0.078 : 0.104, hem = view === 'side' ? 0.105 : 0.137, out: [number, number][] = [[0, K.TOP], [0.05, K.TOP]];
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; out.push([sh - 0.05 + 0.05 * Math.sin(a), K.TOP - 0.06 + 0.06 * Math.cos(a)]); }
  for (let i = 1; i <= 12; i++) { const u = i / 12; out.push([sh + (hem - sh) * Math.pow(u, 1.25), K.TOP - 0.06 - (K.TOP - 0.06 + K.BOT - 0.02) * u]); }
  for (let i = 1; i <= 6; i++) { const u = i / 6; out.push([hem * (1 - u), -K.BOT + 0.02 * (1 - u) * (1 - u) - 0.0]); }
  return out;
};
const coatPts = (view: View): [number, number][] => { const r = coatHalf(view); return [...r, ...r.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number])]; };
/** the coat card; anchor = hips. front: slim open collar is a separate card (collarTex), here the seam, buttons, pocket flaps, hem band */
const coatTex = (view: View, C: TallCoatStyle) => mkTex(`bodyC:${view}:${keyOf(C.coat, C.hem, C.button)}`, 0.36, K.TOP + K.BOT + 0.06, 0.18, K.TOP + 0.03, 1100, (g) => {
  const pts = coatPts(view), dk = darker(C.coat, 0.7);
  path(g, pts); g.fillStyle = C.coat; g.fill();
  g.save(); path(g, pts); g.clip();
  g.fillStyle = darker(C.coat, C.hem); g.fillRect(-0.2, K.BOT - 0.052, 0.4, 0.1);
  g.strokeStyle = dk; g.lineWidth = 0.007;
  if (view === 'front') {
    g.beginPath(); g.moveTo(0.012, -0.2); g.quadraticCurveTo(0.016, 0.1, 0.02, K.BOT + 0.02); g.stroke();   // front edge of the buttoned coat
    for (const y of [-0.165, -0.085, -0.005]) { g.beginPath(); g.arc(-0.016, y, 0.0105, 0, Math.PI * 2); g.fillStyle = C.button; g.fill(); }
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.05, 0.052); g.lineTo(s * 0.107, 0.06); g.lineTo(s * 0.106, 0.084); g.lineTo(s * 0.05, 0.077); g.closePath(); g.fillStyle = darker(C.coat, 0.88); g.fill(); g.stroke(); }   // pocket flaps
  } else if (view === 'back') { g.beginPath(); g.moveTo(0, -K.TOP + 0.05); g.lineTo(0, K.BOT); g.stroke(); g.beginPath(); g.moveTo(-0.06, -0.02); g.lineTo(0.06, -0.02); g.lineWidth = 0.02; g.stroke(); }
  else { g.beginPath(); g.moveTo(0.045, -0.22); g.quadraticCurveTo(0.06, 0.1, 0.075, K.BOT); g.stroke(); g.beginPath(); g.moveTo(-0.03, 0.06); g.lineTo(0.03, 0.066); g.stroke(); }
  g.restore();
  path(g, pts); g.lineWidth = 0.015; g.strokeStyle = INK(); g.stroke();
});
/** shirt V + thin tie + lapels (front view; its own card so it slides toward the look side in a 3/4 turn). Anchor = hips */
const collarTex = (C: TallCoatStyle) => mkTex(`bodyC:collar:${keyOf(C.coat, C.shirt, C.tie)}`, 0.2, 0.34, 0.1, K.TOP + 0.02, 1300, (g) => {
  const T = -K.TOP, dk = darker(C.coat, 0.82);
  g.beginPath(); g.moveTo(-0.05, T + 0.004); g.lineTo(0.05, T + 0.004); g.lineTo(0.004, T + 0.222); g.lineTo(-0.004, T + 0.222); g.closePath(); g.fillStyle = C.shirt; g.fill();
  // tie: small knot, thin blade widening to a point (sketch: 8 px -> 16 px)
  g.beginPath(); g.moveTo(-0.0125, T + 0.026); g.lineTo(0.0125, T + 0.026); g.lineTo(0.018, T + 0.168); g.lineTo(0, T + 0.2); g.lineTo(-0.018, T + 0.168); g.closePath(); g.fillStyle = C.tie; g.fill(); g.lineWidth = 0.007; g.strokeStyle = INK(); g.stroke();
  g.beginPath(); g.moveTo(-0.017, T + 0.004); g.lineTo(0.017, T + 0.004); g.lineTo(0.011, T + 0.031); g.lineTo(-0.011, T + 0.031); g.closePath(); g.fillStyle = darker(C.tie, 0.86); g.fill(); g.stroke();
  for (const s of [-1, 1]) {   // lapels: long narrow leaves meeting at the first button
    g.beginPath(); g.moveTo(s * 0.05, T + 0.0); g.lineTo(s * 0.084, T + 0.078); g.lineTo(s * 0.064, T + 0.094); g.lineTo(s * 0.066, T + 0.112); g.quadraticCurveTo(s * 0.04, T + 0.18, 0, T + 0.24); g.quadraticCurveTo(s * 0.022, T + 0.13, s * 0.03, T + 0.004); g.closePath();
    g.fillStyle = dk; g.fill(); g.lineWidth = 0.0085; g.stroke();
  }
});
const neckTexC = () => limbTexN(0.05, 0.054, K.HC - K.RY + 0.03 + 0.03);
/** plain leather shoe, smaller and flatter than Noodle's; anchor = ankle, the sole sits FH below */
const shoeTexC = (side: boolean, C: TallCoatStyle) => mkTex(`footC:${side ? 'side' : 'front'}:${keyOf(C.shoe, C.sole)}`, 0.22, 0.1, 0.085, 0.03, 1400, (g) => {
  const rx = side ? 0.082 : 0.06, cx = side ? 0.026 : 0, top = side ? 0.004 : -0.002;
  const P = () => { g.beginPath(); g.moveTo(cx - rx, 0.044); g.bezierCurveTo(cx - rx - 0.004, top, cx - rx * 0.3, top - 0.014, cx + rx * 0.1, top - 0.008); g.bezierCurveTo(cx + rx * 0.75, top + 0.004, cx + rx + 0.006, 0.018, cx + rx, 0.044); g.closePath(); };
  P(); g.fillStyle = C.shoe; g.fill(); g.save(); P(); g.clip(); g.fillStyle = C.sole; g.fillRect(-0.15, 0.033, 0.3, 0.03); g.restore();
  P(); g.lineWidth = 0.012; g.strokeStyle = INK(); g.stroke();
});
/** round cyan frames: one rim per eye + the bridge (and a temple arm in side view); a hair of navy outside keeps them crisp on the pale face */
const glassesTexC = (side: boolean, C: TallCoatStyle) => mkTex(`accC:glasses:${side ? 'side' : 'front'}:${C.rims}`, 0.36, 0.14, 0.18, 0.07, 1800, (g) => {
  const R = 0.049, X = side ? [0.0] : [-EXC, EXC];
  const draw = (w: number, col: string) => { g.lineWidth = w; g.strokeStyle = col;
    for (const x of X) { g.beginPath(); g.arc(x, 0.002, R, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); if (side) { g.moveTo(-R, -0.004); g.lineTo(-0.14, -0.012); } else { g.moveTo(-EXC + R - 0.002, -0.008); g.quadraticCurveTo(0, -0.02, EXC - R + 0.002, -0.008); } g.stroke(); };
  draw(0.0185, INK()); draw(0.0115, C.rims);
});
/** the paper service tag he hands over: cream card, punched hole, navy "1971", a rule and a tick box. Anchor = where the fingers pinch it */
const tagTex = (C: TallCoatStyle) => mkTex(`accC:tag:${C.tag}`, 0.2, 0.15, 0.03, 0.075, 1800, (g) => {
  const P = () => { g.beginPath(); g.moveTo(-0.012, -0.03); g.lineTo(0.012, -0.056); g.lineTo(0.156, -0.056); g.lineTo(0.156, 0.056); g.lineTo(0.012, 0.056); g.lineTo(-0.012, 0.03); g.closePath(); };
  P(); g.fillStyle = '#FBF3DF'; g.fill(); g.save(); P(); g.clip(); g.fillStyle = '#E2A72E'; g.fillRect(-0.02, -0.06, 0.2, 0.024); g.restore();
  P(); g.lineWidth = 0.0095; g.strokeStyle = INK(); g.stroke();
  g.fillStyle = INK(); g.font = 'bold 0.052px "Archivo Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(C.tag, 0.083, -0.003);
  g.lineWidth = 0.006; g.beginPath(); g.moveTo(0.03, 0.036); g.lineTo(0.136, 0.036); g.stroke();
});

// ---------------- face ----------------
const EXC = 0.068, FSC = 1.1;
/** [eye shape, lid] per expression eye kind; both eyes the same (wink: the right one closes) */
const EYES_C: Record<string, [EyeShape, number]> = {lid: ['oval', 0.36], dot: ['oval', 0.12], wide: ['oval', 0], half: ['oval', 0.5], tired: ['oval', 0.6], happy: ['happy', 0], closed: ['closed', 0], wink: ['oval', 0.3], blink: ['line', 0]};

export type ClerkProps = {
  p: Pose; L: Look; f: number; view: View; dir: number; yaw: number; pos: V3; pk: number; zl: number;
  Part: React.FC<{p: PartTex; x?: number; y?: number; z?: number; sx?: number; sy?: number; far?: boolean}>;
  eyeK: string; lid: number; blink: boolean; mouth: PartTex; mouthK?: string; brow: string; browFrom?: string; browT?: number; showFace: boolean; headFx: React.ReactNode;
  /** the paper tag in his right hand (screen left), 0 = hidden .. 1 = out */
  held: number;
};
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
type Leg = [number, number, number, number];

export const ClerkHero: React.FC<ClerkProps> = (P) => {
  const {view, Part, L, p, zl, dir} = P, C = styleOf(L), S = L.scale ?? 1, side = view === 'side', back = view === 'back', sg = side ? 1 : -1;
  const Z = back ? {aL: 0.003, aR: 0.006} : side ? {aL: -0.004, aR: 0.026} : {aL: 0.02, aR: 0.026};
  const drop = (l: Leg) => K.T * (1 - l[3]) * Math.cos(l[0]) + K.S * Math.cos(l[0] + l[1]) + K.FH;
  const dL = drop(p.lL), dR = drop(p.lR), hipY = (p.gy ?? Math.max(dL, dR)) + p.y, torsoRot = -p.lean + p.tilt, sr = Math.sin(p.rz), piv = p.pv * hipY * S * p.sq;
  const hipx = side ? [-0.012, 0.012] : [-K.HX, K.HX], shx = side ? [-0.025, 0.02] : [-K.SX, K.SX];
  const LW = {hip: 0.044, knee: 0.033, ankle: 0.021, sh: 0.036, elbow: 0.027, wrist: 0.018};
  const joint = (w: number, phi: number, far: boolean) => (Math.abs(phi) < 0.06 ? null : <Part p={jointTexN(w, phi)} far={far} z={0.0001} />);
  const leg = (l: Leg, s: number, x: number, z: number, far: boolean, k: 0 | 1) => (
    <group position={[x, p.gy !== undefined ? p.hk?.[k] ?? 0 : 0, z]} rotation={[0, 0, s * l[0]]}>
      <Part p={limbTexN(LW.hip, LW.knee, K.T)} sy={1 - l[3]} far={far} />
      <group position={[0, -K.T * (1 - l[3]), 0]}>{joint(LW.knee, s * l[1], far)}</group>
      <group position={[0, -K.T * (1 - l[3]), 0]} rotation={[0, 0, s * l[1]]}>
        <Part p={limbTexN(LW.knee, LW.ankle, K.S)} far={far} z={0.0002} />
        <group position={[0, -K.S, 0]} rotation={[0, 0, -s * (l[0] + l[1]) + s * l[2]]}><Part p={shoeTexC(side, C)} far={far} z={0.0006} x={side ? 0 : (k === 0 ? -1 : 1) * 0.008} /></group>
      </group>
    </group>);
  const arm = (a: [number, number, number], s: number, x: number, z: number, far: boolean, st: number, hand: HandK, tag: boolean) => {
    const comp = -(torsoRot + s * (a[0] + a[1] + a[2])) - p.rz;
    return (
      <group position={[x, K.SY * p.tsy + p.sh, z]} rotation={[0, 0, s * a[0]]}>
        <Part p={limbTexN(LW.sh, LW.elbow, K.UA)} sy={st} far={far} />
        <group position={[0, -K.UA * st, 0]}>{joint(LW.elbow, s * a[1], far)}</group>
        <group position={[0, -K.UA * st, 0]} rotation={[0, 0, s * a[1]]}>
          <Part p={limbTexN(LW.elbow, LW.wrist, K.FA)} sy={st} far={far} z={0.0002} />
          <group position={[0, -K.FA * st, 0]} rotation={[0, 0, s * a[2]]}>
            {tag && P.held > 0.01 && <group position={[0, -0.034, 0.0012]} rotation={[0, 0, comp + 0.06]}><Part p={tagTex(C)} x={-0.148 * P.held} sx={P.held} sy={P.held} /></group>}
            <Part p={mittTex(hand)} far={far} z={0.0006} />
          </group>
        </group>
      </group>);
  };
  // ---- face
  const turn = side ? 1.15 : p.turn, fk = K.FK, lidB = P.blink ? 1 : cl(P.lid), spec = EYES_C[P.eyeK] ?? EYES_C.lid;
  const eyeOf = (s: number): [EyeShape, number] => {
    const shape: EyeShape = P.eyeK === 'wink' && s > 0 ? 'happy' : spec[0];
    if (shape !== 'oval') return [lidB >= 0.7 ? 'line' : shape, 0];
    const lid = Math.max(spec[1], lidB); return lid >= 0.88 ? ['line', 0] : ['oval', Math.round(lid * 10) / 10];
  };
  const browAt = (s: number): [number, number] => { const b = (BROWS[P.brow] ?? BROWS.flat)(s), a = P.browFrom ? (BROWS[P.browFrom] ?? BROWS.flat)(s) : b, t = cl(P.browT ?? 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const sides = side ? [-1] : [-1, 1], eyeX = p.look * 0.018;
  const face = P.showFace && (
    <group position={[side ? 0.088 : 0.078 * turn, p.lookY * 0.6 + 0.004, 0.002 * zl]} scale={[fk * (1 - 0.2 * Math.min(1, Math.abs(turn))), fk, 1]}>
      {sides.map((s) => { const [sh, lid] = eyeOf(s); return <Part key={`e${s}`} p={eyeTex(sh, lid, 1, false)} x={(side ? 0.03 : s * EXC) + eyeX} y={-0.004} z={0.001 * zl} sx={FSC * 0.94} sy={FSC * 0.94} />; })}
      {C.glasses && <Part p={glassesTexC(side, C)} x={side ? 0.03 : 0} y={-0.002} z={0.0016 * zl} />}
      {sides.map((s) => { const [yi, yo] = browAt(s), ang = Math.atan2(yo - yi, 0.05) * (side ? 1 : s) * 0.9;
        return <group key={`b${s}`} position={[(side ? 0.03 : s * EXC) + p.look * 0.012, 0.083 + (yi + yo) * 0.55 + p.brow * 1.15, 0.0018 * zl]} rotation={[0, 0, ang]}><Part p={browTexN()} sx={(side ? -1 : s) * 0.95} sy={0.62} /></group>; })}
      <Part p={p.mv ? talkMouthTex(p.mv, P.mouthK) : P.mouth} x={p.look * 0.014 + (side ? 0.02 : 0)} y={-0.122} z={0.001 * zl} sx={FSC} sy={FSC * (p.mv ? jawScale(p.mv, p.jaw) : 1)} />
    </group>);
  const lying = cl(Math.abs(sr) * 2), lift = cl(Math.max(0, p.y) / 0.12), o = 0.5 * (1 - 0.75 * lift) * (1 - lying);
  const fx = (l: Leg, s: number, x: number) => x + K.T * (1 - l[3]) * Math.sin(s * l[0]) + K.S * Math.sin(s * (l[0] + l[1]));
  return (
    <group position={P.pos} rotation={[0, P.yaw, 0]}>
      <group position={[piv * sr, p.hw * S * Math.abs(sr), 0]} rotation={[0, 0, p.rz]} scale={[dir * S * P.pk * p.sx / Math.sqrt(p.sq), S * P.pk * p.sq, S * P.pk]}>
        {o > 0.03 && [fx(p.lL, sg, hipx[0]), fx(p.lR, 1, hipx[1])].map((x, i) => <mesh key={i} geometry={unitPlane} material={shadowMat(o)} position={[x, 0.004, 0.01]} rotation={[-Math.PI / 2, 0, 0]} scale={[side ? 0.2 : 0.15, 0.08, 1]} layers-mask={SHADOW_LAYERS} frustumCulled={false} renderOrder={-1} />)}
        <group position={[0, hipY, 0]}>
          {leg(p.lL as Leg, sg, hipx[0], side ? -0.009 : 0, side, 0)}
          {leg(p.lR as Leg, 1, hipx[1], side ? 0.004 : 0.0004, false, 1)}
          <group position={[p.x, 0, 0]} rotation={[0, 0, torsoRot]}>
            <Part p={coatTex(view, C)} z={0.012} sy={p.tsy} />
            {!side && !back && <Part p={collarTex(C)} x={0.028 * p.turn} z={0.0135} sx={1 - 0.12 * Math.abs(p.turn)} sy={p.tsy} />}
            {arm(p.aL as [number, number, number], sg, shx[0], Z.aL, side, p.stL, p.hL, true)}
            {arm(p.aR as [number, number, number], 1, shx[1], Z.aR, false, p.stR, p.hR, false)}
            <group position={[0, K.NECK * p.tsy + p.sh * 0.6 + p.hy, 0.036]} rotation={[0, 0, p.hd]}>
              <Part p={neckTexC()} y={K.HC - K.RY + 0.03} z={-0.03} />
              <group position={[0, K.HC, 0]}>
                <Part p={headTexC()} />
                {!back && <Part p={combTex()} x={0.05 * turn} y={K.RY * 0.74} z={0.001 * zl} sx={side ? 0.8 : 1} />}
                {face}
                {P.headFx}
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>);
};
