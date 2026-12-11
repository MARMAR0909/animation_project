// ENGINE chars/ScarfMesh: draws PersonP.scarf (simulation: chars/scarf.ts). Mounted by render/Video.tsx and render/cinematic/CineVideo.tsx;
// renders nothing (no hooks, no cost) when nobody on stage wears a scarf, so every older video is unchanged.
//   - tail: a flat ribbon along a Catmull-Rom curve through the 12 chain points (4 samples a segment), width 100 % at the knot -> 2/3 at
//     the tip, a short 4-strand fringe at the end. The width direction is parallel-transported from the knot (broadside, facing
//     between outward and forward) and twisted per point (slow roll / flutter / whip from the sim), so the BACK comes into view.
//   - neck: a flat wrapped loop under the chin, a diagonal wrap crease and a small FOLD flap that the tail comes out from under.
//   - two-sided: front material (cyan) on the front faces, back material (darker cyan) on the back faces; both lit by the scene
//     (MeshStandardMaterial: practicals, HDRI env, fog) + a small self-lit share of their own colour (like the relit character cards);
//     casts a shadow (no self-shadow: no acne on a thin ribbon).
//   - ink: navy EDGE STRIPS that continue the ribbon / band outward from its edges (they never overlap the coloured surface, so a twisted
//     ribbon cannot z-fight); the fringe strands get slightly larger planar ink quads behind them (polygon offset).
//   - all meshes on the NOINK layer (the world ink pass never doubles the line; the cameras enable it) + an optional extra layer
//     (CineVideo passes its card layer, so the scarf counts as character coverage for the silhouette rim), frustumCulled off.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {PersonP} from '../chars/rig';
import {SCARF_DEFAULT, SCARF_N, isOver, scarfShape, secondTail, setScarfCamera, type ScarfShape} from './scarf';

const NOINK = 3;
const SUBS = 4;                                   // curve samples per chain segment
const NS = (SCARF_N - 1) * SUBS + 1;              // tail samples
const FR = 4;                                     // fringe strands
const FOLD = 7;                                   // columns of the fold flap
const CREASE = 12;                                // samples of the wrap crease
const RING = 36;                                  // neck band samples
type Vec = [number, number, number];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec, fb: Vec = [0, 1, 0]): Vec => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : fb; };
/** rotate v about unit axis k by angle a (Rodrigues) */
const rot = (v: Vec, k: Vec, a: number): Vec => { const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))); };
const cr = (p0: number, p1: number, p2: number, p3: number, t: number) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);

// ---------- materials (cached per colour) ----------
const MATS = new Map<string, THREE.Material>();
/** fabric: lit by the scene, plus `self` x its own colour as emissive (keeps the brand cyan readable in night grades) */
const lit = (col: string, side: THREE.Side, self = 0.3) => { const k = `l${col}${side}${self}`; let m = MATS.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({color: col, roughness: 0.85, metalness: 0, side, shadowSide: THREE.DoubleSide, emissive: col, emissiveIntensity: self}); MATS.set(k, m); } return m; };
const ink = (col: string, kind: 'strip' | 'behind') => { const k = `i${col}${kind}`; let m = MATS.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({color: col, side: THREE.DoubleSide, polygonOffset: kind === 'behind', polygonOffsetFactor: 2, polygonOffsetUnits: 6}); MATS.set(k, m); } return m; };

// ---------- geometry buffers (fixed topology, positions / normals rewritten every frame) ----------
function stripGeo(nVerts: number, index: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nVerts * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nVerts * 3), 3));
  g.setIndex(index); return g;
}
const quad = (ix: number[], a: number, b: number, c: number, d: number) => ix.push(a, b, c, c, b, d);   // a-b = one edge, c-d = the next
/** tail fill: NS sample pairs (L, R) + FR fringe quads (4 verts each) */
const TAIL_V = 2 * NS + 4 * FR;
function tailIndex() {
  const ix: number[] = [];
  for (let k = 0; k < NS - 1; k++) { const l0 = 2 * k, r0 = l0 + 1, l1 = l0 + 2, r1 = l0 + 3; ix.push(l0, l1, r0, r0, l1, r1); }
  for (let s = 0; s < FR; s++) { const b = 2 * NS + 4 * s; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  return ix;
}
/** tail ink: NS x (Lo, Li, Ri, Ro) edge strips */
const TAIL_INK_V = 4 * NS;
function tailInkIndex() {
  const ix: number[] = [];
  for (let k = 0; k < NS - 1; k++) { const a = 4 * k, b = a + 4; quad(ix, a, a + 1, b, b + 1); quad(ix, a + 2, a + 3, b + 2, b + 3); }
  return ix;
}
/** fringe ink (drawn behind, polygon offset): FR planar quads behind the strands + a tip cap (4) under their roots */
const FRINGE_INK_V = 4 * FR + 4;
const fringeInkIndex = () => { const ix: number[] = []; for (let s = 0; s <= FR; s++) { const b = 4 * s; quad(ix, b, b + 1, b + 2, b + 3); } return ix; };
/** band fill: closed ring of RING (bottom, top) pairs */
function bandIndex() {
  const ix: number[] = [];
  for (let k = 0; k < RING; k++) { const b0 = 2 * k, t0 = b0 + 1, b1 = (2 * (k + 1)) % (2 * RING), t1 = b1 + 1; ix.push(b0, t0, b1, t0, t1, b1); }
  return ix;
}
/** band ink: RING x (bottom outer, bottom inner, top inner, top outer), strips along both edges */
function bandInkIndex() {
  const ix: number[] = [];
  for (let k = 0; k < RING; k++) { const a = 4 * k, b = (4 * (k + 1)) % (4 * RING); quad(ix, a, a + 1, b, b + 1); quad(ix, a + 2, a + 3, b + 2, b + 3); }
  return ix;
}
/** fold flap: FOLD (bottom, top) pairs */
const foldIndex = () => { const ix: number[] = []; for (let j = 0; j < FOLD - 1; j++) { const b0 = 2 * j; ix.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2); } return ix; };
/** fold ink: FOLD x (below, bottom, top, above) strips along both edges, then 2 side quads */
const FOLD_INK_V = 4 * FOLD + 8;
function foldInkIndex() {
  const ix: number[] = [];
  for (let j = 0; j < FOLD - 1; j++) { const a = 4 * j, b = a + 4; quad(ix, a, a + 1, b, b + 1); quad(ix, a + 2, a + 3, b + 2, b + 3); }
  for (let e = 0; e < 2; e++) { const a = 4 * FOLD + 4 * e; quad(ix, a, a + 1, a + 2, a + 3); }
  return ix;
}
/** wrap crease: CREASE pairs */
const creaseIndex = () => { const ix: number[] = []; for (let j = 0; j < CREASE - 1; j++) quad(ix, 2 * j, 2 * j + 1, 2 * j + 2, 2 * j + 3); return ix; };
const setV = (a: THREE.BufferAttribute, i: number, v: Vec) => a.setXYZ(i, v[0], v[1], v[2]);
const done = (g: THREE.BufferGeometry) => { (g.attributes.position as THREE.BufferAttribute).needsUpdate = true; (g.attributes.normal as THREE.BufferAttribute).needsUpdate = true; g.computeBoundingSphere(); };

/** the tail ribbon + fringe + their ink (one pass: the ink shares the fill's edge vertices exactly) */
function writeTail(fill: THREE.BufferGeometry, inkG: THREE.BufferGeometry, fringeInk: THREE.BufferGeometry, sh: ScarfShape, W0: number, iw: number, cam: THREE.Vector3) {
  const P = fill.attributes.position as THREE.BufferAttribute, Nn = fill.attributes.normal as THREE.BufferAttribute;
  const IP = inkG.attributes.position as THREE.BufferAttribute, IN = inkG.attributes.normal as THREE.BufferAttribute;
  const FP = fringeInk.attributes.position as THREE.BufferAttribute, FN = fringeInk.attributes.normal as THREE.BufferAttribute;
  const pts = sh.pts, fr = sh.fr, at = (i: number) => pts[Math.max(0, Math.min(SCARF_N - 1, i))];
  // samples along the curve
  const pos: Vec[] = [], tw: number[] = [];
  for (let k = 0; k < NS; k++) {
    const u = k / SUBS, i = Math.min(SCARF_N - 2, Math.floor(u)), t = u - i, p0 = i === 0 ? add(at(0), sub(at(0), at(1))) : at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = i + 2 > SCARF_N - 1 ? add(at(SCARF_N - 1), sub(at(SCARF_N - 1), at(SCARF_N - 2))) : at(i + 2);
    pos.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t), cr(p0[2], p1[2], p2[2], p3[2], t)]);
    tw.push(sh.twist[i] + (sh.twist[i + 1] - sh.twist[i]) * t);
  }
  // root frame: broadside, front normal (t x b) between "outward from the neck" and "the way the body faces" (a scarf end hanging from
  // a front-side knot faces forward; purely outward from a side knot would show the ribbon edge-on to a front camera)
  const T0 = norm(sub(pos[1], pos[0]), [0, -1, 0]);
  let b = norm(cross(norm(add(mul(fr.o, 0.5), fr.F)), T0), fr.U), lastT = T0, lastB = b, lastN: Vec = cross(T0, b), lastBt = b, lastBB = b;
  const cv: Vec = [cam.x, cam.y, cam.z];
  for (let k = 0; k < NS; k++) {
    const T = norm(sub(pos[Math.min(NS - 1, k + 1)], pos[Math.max(0, k - 1)]), lastT);
    b = norm(sub(b, mul(T, dot(b, T))), lastB);   // parallel transport
    // round 2: lean the width toward the screen plane (the body is a flat cut-out facing the camera): a tail down the back or the chest
    // stays broadside in side view instead of a thin edge. The sign follows the previous sample, so it never flips along the strip.
    let bb = b; { const bc0 = cross(norm(sub(cv, pos[k])), T), m = Math.hypot(bc0[0], bc0[1], bc0[2]);
      if (m > 1e-3) { let bc = mul(bc0, 1 / m); if (dot(bc, lastBB) < 0) bc = mul(bc, -1); const w = 0.85 * Math.min(1, m); bb = norm(add(mul(b, 1 - w), mul(bc, w)), b); } }
    lastBB = bb;
    const bt = rot(bb, T, tw[k]), n = cross(T, bt), uu = k / (NS - 1), p = pos[k];
    const hw = ((W0 * (1 - SCARF_DEFAULT.taper * uu)) / 2) * (k === 0 ? 0.85 : 1);
    const Li = sub(p, mul(bt, hw)), Ri = add(p, mul(bt, hw));
    setV(P, 2 * k, Li); setV(P, 2 * k + 1, Ri); setV(Nn, 2 * k, n); setV(Nn, 2 * k + 1, n);
    setV(IP, 4 * k, sub(Li, mul(bt, iw))); setV(IP, 4 * k + 1, Li); setV(IP, 4 * k + 2, Ri); setV(IP, 4 * k + 3, add(Ri, mul(bt, iw)));
    for (let m = 0; m < 4; m++) setV(IN, 4 * k + m, n);
    lastT = T; lastB = b; lastN = n; lastBt = bt;
  }
  // tip cap: a thin ink band beyond the tip edge (planar, behind; the fringe strands sit on top of it)
  { const p = pos[NS - 1], hw = (W0 * (1 - SCARF_DEFAULT.taper)) / 2 + iw, c = 4 * FR;
    setV(FP, c, sub(p, mul(lastBt, hw))); setV(FP, c + 1, add(p, mul(lastBt, hw))); setV(FP, c + 2, add(sub(p, mul(lastBt, hw)), mul(lastT, iw * 0.9))); setV(FP, c + 3, add(add(p, mul(lastBt, hw)), mul(lastT, iw * 0.9)));
    for (let m = 0; m < 4; m++) setV(FN, c + m, lastN); }
  // fringe: FR strands off the tip edge, fanned a little and curling with the tip's twist; each with a larger planar ink quad behind it
  const tipW = W0 * (1 - SCARF_DEFAULT.taper), FL = 0.032 * fr.S, sw = (tipW / FR) * 0.34, tip = pos[NS - 1], iwF = iw * 0.7;
  for (let s = 0; s < FR; s++) {
    const off = (s / (FR - 1) - 0.5) * tipW * 0.84, base = add(tip, mul(lastBt, off));
    const fan = (s / (FR - 1) - 0.5) * 0.5 + 0.18 * Math.sin(sh.t * 9 + s * 1.7 + fr.seed) * Math.min(1, Math.abs(tw[NS - 1]) + 0.3);
    const d = norm(rot(lastT, lastN, fan)), L = FL * (0.85 + 0.15 * ((s * 7) % 3) / 2), end = add(base, mul(d, L)), endI = add(base, mul(d, L + iwF));
    const q = norm(cross(lastN, d), lastBt), v = 2 * NS + 4 * s, w = 4 * s;
    setV(P, v, sub(base, mul(q, sw))); setV(P, v + 1, add(base, mul(q, sw))); setV(P, v + 2, sub(end, mul(q, sw * 0.7))); setV(P, v + 3, add(end, mul(q, sw * 0.7)));
    setV(FP, w, sub(base, mul(q, sw + iwF))); setV(FP, w + 1, add(base, mul(q, sw + iwF))); setV(FP, w + 2, sub(endI, mul(q, sw * 0.7 + iwF))); setV(FP, w + 3, add(endI, mul(q, sw * 0.7 + iwF)));
    for (let m = 0; m < 4; m++) { setV(Nn, v + m, lastN); setV(FN, w + m, lastN); }
  }
  done(fill); done(inkG); done(fringeInk);
}
/** the neck band (an elliptic ring in the body frame, front face outward) + its top / bottom ink strips */
function writeBand(fill: THREE.BufferGeometry, inkG: THREE.BufferGeometry, sh: ScarfShape, iw: number) {
  const P = fill.attributes.position as THREE.BufferAttribute, Nn = fill.attributes.normal as THREE.BufferAttribute;
  const IP = inkG.attributes.position as THREE.BufferAttribute, IN = inkG.attributes.normal as THREE.BufferAttribute, fr = sh.fr, h = fr.bh / 2;
  for (let k = 0; k < RING; k++) {
    const a = (k / RING) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    // dips a little at the front, fuller at the knot side (wrapped fabric)
    const bulge = 1 + 0.08 * Math.max(0, c * fr.side) - 0.03 * Math.max(0, -s), p = add(fr.c, add(add(mul(fr.L, fr.rx * c * bulge), mul(fr.F, fr.rz * s * bulge)), mul(fr.U, -0.014 * fr.S * Math.max(0, s) ** 2)));
    const n = norm(add(mul(fr.L, c / fr.rx), mul(fr.F, s / fr.rz)));
    const tilt = mul(n, 0.006 * fr.S);   // top edge leans out a touch (cone): reads as a wrap, not a ring
    const bot = sub(p, mul(fr.U, h)), top = add(add(p, mul(fr.U, h)), tilt);
    setV(P, 2 * k, bot); setV(P, 2 * k + 1, top); setV(Nn, 2 * k, n); setV(Nn, 2 * k + 1, n);
    setV(IP, 4 * k, sub(bot, mul(fr.U, iw))); setV(IP, 4 * k + 1, bot); setV(IP, 4 * k + 2, top); setV(IP, 4 * k + 3, add(top, mul(fr.U, iw)));
    for (let m = 0; m < 4; m++) setV(IN, 4 * k + m, n);
  }
  done(fill); done(inkG);
}

/** point on the neck loop: angle a, radius factor m, height y along the neck axis (+ its outward normal) */
function loopPt(fr: ScarfShape['fr'], a: number, m: number, y: number): [Vec, Vec] {
  const c = Math.cos(a), s = Math.sin(a);
  m *= 1 + 0.08 * Math.max(0, c * fr.side) - 0.03 * Math.max(0, -s);   // same bulge as the loop: stay on top of it
  const p = add(fr.c, add(add(mul(fr.L, fr.rx * m * c), mul(fr.F, fr.rz * m * s)), mul(fr.U, y - 0.014 * fr.S * Math.max(0, s) ** 2)));
  return [p, norm(add(mul(fr.L, c / fr.rx), mul(fr.F, s / fr.rz)))];
}
/** the small fold: a flat flap over the loop where the tail comes out, slanted bottom edge, inked all round; + the wrap crease */
function writeFold(fill: THREE.BufferGeometry, inkG: THREE.BufferGeometry, crease: THREE.BufferGeometry, sh: ScarfShape, iw: number, cam: THREE.Vector3) {
  const P = fill.attributes.position as THREE.BufferAttribute, Nn = fill.attributes.normal as THREE.BufferAttribute;
  const IP = inkG.attributes.position as THREE.BufferAttribute, IN = inkG.attributes.normal as THREE.BufferAttribute;
  const CP = crease.attributes.position as THREE.BufferAttribute, CN = crease.attributes.normal as THREE.BufferAttribute;
  const fr = sh.fr, h = fr.bh / 2, S = fr.S * fr.nk, dir = fr.side === 1 ? 1 : -1;   // nk: Noodle's smaller neck loop   // dir: from the fold toward the front of the neck
  const bots: Vec[] = [], tops: Vec[] = [];
  for (let j = 0; j < FOLD; j++) {
    const q = j / (FOLD - 1) - 0.5, front = q * dir + 0.5;   // 0 = side edge, 1 = front edge
    const [top, nt] = loopPt(fr, fr.ka + q * 0.62, 1.1, h * 0.8);
    const [bot, nb] = loopPt(fr, fr.ka + q * 0.48, 1.2, -h - (0.012 + 0.022 * (1 - front)) * S);
    bots.push(bot); tops.push(top);
    setV(P, 2 * j, bot); setV(P, 2 * j + 1, top); setV(Nn, 2 * j, nb); setV(Nn, 2 * j + 1, nt);
    setV(IP, 4 * j, sub(bot, mul(fr.U, iw))); setV(IP, 4 * j + 1, bot); setV(IP, 4 * j + 2, top); setV(IP, 4 * j + 3, add(top, mul(fr.U, iw)));
    for (let m = 0; m < 4; m++) setV(IN, 4 * j + m, nt);
  }
  for (let e = 0; e < 2; e++) {
    const j = e ? FOLD - 1 : 0, out = mul(norm(sub(tops[j], tops[e ? FOLD - 2 : 1])), iw), v = 4 * FOLD + 4 * e;
    setV(IP, v, add(sub(bots[j], mul(fr.U, iw)), out)); setV(IP, v + 1, bots[j]); setV(IP, v + 2, add(add(tops[j], mul(fr.U, iw)), out)); setV(IP, v + 3, tops[j]);
    for (let m = 0; m < 4; m++) setV(IN, v + m, fr.F);
  }
  for (let j = 0; j < CREASE; j++) {
    const w = j / (CREASE - 1), a = fr.ka + dir * (0.2 + 1.55 * w), y = h * (-0.55 + 1.2 * w), t = (0.0012 + 0.0042 * Math.sin(Math.PI * Math.min(0.95, 0.12 + 0.88 * w))) * S;
    const [lo, n] = loopPt(fr, a, 1.07, y - t), [hi] = loopPt(fr, a, 1.07, y + t);
    setV(CP, 2 * j, lo); setV(CP, 2 * j + 1, hi); setV(CN, 2 * j, n); setV(CN, 2 * j + 1, n);
  }
  // depth lead: slide the flap toward the lens (same place on screen) so the tail comes out from UNDER it; not when it faces away
  const toCam: Vec = [cam.x - fr.knot[0], cam.y - fr.knot[1], cam.z - fr.knot[2]];
  if (dot(fr.o, norm(toCam)) > -0.2) for (const a of [P, IP]) for (let i = 0; i < a.count; i++) {
    const p: Vec = [a.getX(i), a.getY(i), a.getZ(i)];
    setV(a, i, add(p, mul(norm(sub([cam.x, cam.y, cam.z], p)), 0.055 * S)));
  }
  done(fill); done(inkG); done(crease);
}

const ScarfMesh: React.FC<{c: PersonP; f: number; cam: THREE.Vector3; vel?: THREE.Vector3 | null; mask: number}> = ({c, f, cam, vel, mask}) => {
  const g = useMemo(() => ({tail: stripGeo(TAIL_V, tailIndex()), tailInk: stripGeo(TAIL_INK_V, tailInkIndex()), fringeInk: stripGeo(FRINGE_INK_V, fringeInkIndex()),
    band: stripGeo(2 * RING, bandIndex()), bandInk: stripGeo(4 * RING, bandInkIndex()),
    fold: stripGeo(2 * FOLD, foldIndex()), foldInk: stripGeo(FOLD_INK_V, foldInkIndex()), crease: stripGeo(2 * CREASE, creaseIndex()),
    tail2: stripGeo(TAIL_V, tailIndex()), tailInk2: stripGeo(TAIL_INK_V, tailInkIndex()), fringeInk2: stripGeo(FRINGE_INK_V, fringeInkIndex())}), []);
  const sp = c.scarf ?? {}, sh = scarfShape(c, f, cam, vel), S = sh.fr.S;
  const col = sp.color ?? SCARF_DEFAULT.color, back = sp.back ?? SCARF_DEFAULT.back, inkC = sp.ink ?? SCARF_DEFAULT.ink;
  const W0 = (sp.width ?? SCARF_DEFAULT.width) * S, iw = 0.0092 * S;   // ink ~13 mm at scale 1.4: a little thinner than the body line
  // round 3: the over-the-shoulder main tail is 60 % as wide (it must never read as a sleeve); the short front end keeps its width
  writeTail(g.tail, g.tailInk, g.fringeInk, sh, W0 * (isOver(c) ? 0.6 : 1), iw, cam);
  // second, shorter end from the same knot (ScarfSpec.second; default 0.3 x the main tail = ends mid-chest), narrower (round 2: 0.72 x,
  // ~15 % of the Noodle torso width)
  const two = secondTail(c) > 0;
  if (two) writeTail(g.tail2, g.tailInk2, g.fringeInk2, scarfShape(c, f, cam, vel, 1), W0 * 0.72, iw, cam);
  writeBand(g.band, g.bandInk, sh, iw); writeFold(g.fold, g.foldInk, g.crease, sh, iw, cam);
  const cast = sp.shadow ?? true, self = sp.selfLit ?? 0.3;
  const common = {'layers-mask': mask, frustumCulled: false} as const;
  return (
    <group>
      <mesh geometry={g.tail} material={lit(col, THREE.FrontSide, self)} castShadow={cast} {...common} />
      <mesh geometry={g.tail} material={lit(back, THREE.BackSide, self)} {...common} />
      <mesh geometry={g.tailInk} material={ink(inkC, 'strip')} {...common} />
      <mesh geometry={g.fringeInk} material={ink(inkC, 'behind')} {...common} />
      {two && <>
        <mesh geometry={g.tail2} material={lit(col, THREE.FrontSide, self)} castShadow={cast} {...common} />
        <mesh geometry={g.tail2} material={lit(back, THREE.BackSide, self)} {...common} />
        <mesh geometry={g.tailInk2} material={ink(inkC, 'strip')} {...common} />
        <mesh geometry={g.fringeInk2} material={ink(inkC, 'behind')} {...common} />
      </>}
      <mesh geometry={g.band} material={lit(col, THREE.FrontSide, self)} castShadow={cast} {...common} />
      <mesh geometry={g.band} material={lit(back, THREE.BackSide, self)} {...common} />
      <mesh geometry={g.bandInk} material={ink(inkC, 'strip')} {...common} />
      <mesh geometry={g.crease} material={lit(back, THREE.DoubleSide, self)} {...common} />
      <mesh geometry={g.fold} material={lit(col, THREE.FrontSide, self)} castShadow={cast} {...common} />
      <mesh geometry={g.fold} material={lit(back, THREE.BackSide, self)} {...common} />
      <mesh geometry={g.foldInk} material={ink(inkC, 'strip')} {...common} />
    </group>
  );
};

/** every scarf on stage this frame. camOf(storyFrame) = the camera position the bodies faced at any story frame (history steps).
 *  extraLayer: also put the meshes on this layer (CineVideo: its card layer, so the silhouette rim treats the scarf as character). */
export const Scarves: React.FC<{f: number; people: PersonP[]; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; camOf: (f: number) => THREE.Vector3; extraLayer?: number}> = ({f, people, cam, vel, camOf, extraLayer}) => {
  if (!people.some((p) => p.scarf)) return null;
  setScarfCamera(camOf);
  const mask = (1 << NOINK) | (extraLayer !== undefined ? 1 << extraLayer : 0);
  return <>{people.map((c, i) => (c.scarf ? <ScarfMesh key={`${c.who}:${c.scarf.id ?? ''}`} c={c} f={f} cam={cam} vel={vel[i]} mask={mask} /> : null))}</>;
};
