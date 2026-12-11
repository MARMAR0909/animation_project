// ENGINE environment/StickCrowd: STUDIO V5 crowd of cheap stickman extras for ONE big scale shot per Short (a packed plaza, soldiers
// on a wall, an audience). Opt-in set prop: nothing changes unless a set.tsx renders it.
//
//   <StickCrowd frame={f} cam={cam} layout={{kind: 'area', center: [0, 0, -6], size: [14, 8], count: 300}}
//               action="cheer" face={[0, 1.2, 4]} react={SHOT_START.s12 + 20} palette={['#2b3a67', '#7a2e2e']} hats={{color: '#1b1b1b', share: 0.3}} />
//
// Everything is drawn in 9 instanced meshes (head, head ink, eye dots, garment, garment ink, ink sticks, hands, hand ink, hat), so 500 extras cost
// about as much as one hero. Same look as setCharModel('stick'): white round head with a heavy ink outline, garment in a palette colour,
// ink stick limbs. Eyes show only on extras that face the camera. Pure function of the frame (seeded per extra, no clocks / random).
// Layouts: 'area' (jittered grid in a w x d rectangle), 'line' (rows along a wall / road: from -> to, rows deep), 'points' (explicit).
// Actions: 'idle' (breathing, slow weight shift), 'watch' (idle + heads follow `face`), 'cheer' (arms up, bouncing, staggered),
// 'march' (legs + arm swing, the whole block advances along `march`), 'sway' (slow side-to-side, concert / chanting).
// react: a story frame where every extra startles (hop + arms up + look up), each one 0-8 frames late: a crowd reaction wave.
import React, {useMemo} from 'react';
import * as THREE from 'three';

type V3 = [number, number, number];
export type CrowdLayout =
  | {kind: 'area'; center: V3; size: [number, number]; count: number}
  | {kind: 'line'; from: V3; to: V3; count: number; rows?: number; rowGap?: number}
  | {kind: 'points'; points: V3[]};
export type CrowdAction = 'idle' | 'watch' | 'cheer' | 'march' | 'sway';
export type StickCrowdProps = {
  frame: number; cam: THREE.Vector3; layout: CrowdLayout; action?: CrowdAction;
  /** what the crowd faces: 'cam' (default) or a world point (a stage, a screen, a speaker) */
  face?: 'cam' | V3;
  /** garment colours (picked per extra, seeded) */
  palette?: string[];
  /** share of extras with a hat (0..1), its colour, 'cap' (flat) or 'helmet' (dome) */
  hats?: {color: string; share?: number; kind?: 'cap' | 'helmet'};
  /** story frame of a crowd startle (staggered 0-8 frames per extra) */
  react?: number;
  /** march: metres per second along this direction (x, z), counted from story frame marchFrom (usually the shot start) */
  march?: [number, number]; marchFrom?: number;
  /** march: story frame of an about-turn (each extra 0-8 frames late): they turn on the spot and march back */
  turnAt?: number;
  /** overall size (1 = the hero's size) and per-extra size variation (0.08 = +-8 %) */
  scale?: number; vary?: number; seed?: number;
  /** extras farther than this from the camera are skipped (metres) */
  maxDist?: number;
};

const NOINK = 3;
const INK = '#05040a', FACE = '#f4efe9';
// skeleton (metres, scale 1): matches the stickman hero (SK in chars/charparts)
const HIP = 0.395, LEG = 0.36, HX = 0.042, SHY = 0.77, SHX = 0.1, ARM = 0.47, HEAD_Y = 1.09, HR = 0.255, BODY_Y = 0.6, BODY_H = 0.255, BODY_W = 0.11, BODY_D = 0.072;
const h01 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

/** rounded-box garment (unit, superellipsoid) */
const garmentGeo = () => {
  const g = new THREE.SphereGeometry(1, 16, 12), a = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), e = 2 / 3.4;
  const sg = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), e);
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); v.set(sg(v.x) * (1 + 0.07 * -v.y), sg(v.y), sg(v.z)); a.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};

export const StickCrowd: React.FC<StickCrowdProps> = (P) => {
  const seed = P.seed ?? 1;
  // ---- static per-extra data (positions, colours, sizes, phases)
  const D = useMemo(() => {
    const pts: V3[] = [];
    const L = P.layout;
    if (L.kind === 'points') pts.push(...L.points);
    else if (L.kind === 'area') {
      const n = Math.max(1, L.count), ar = L.size[0] / L.size[1], nx = Math.max(1, Math.round(Math.sqrt(n * ar))), nz = Math.max(1, Math.ceil(n / nx));
      const dx = L.size[0] / nx, dz = L.size[1] / nz;
      for (let i = 0; i < n; i++) { const ix = i % nx, iz = Math.floor(i / nx);
        pts.push([L.center[0] - L.size[0] / 2 + (ix + 0.5 + (h01(i * 3.1 + seed) - 0.5) * 0.7) * dx, L.center[1], L.center[2] - L.size[1] / 2 + (iz + 0.5 + (h01(i * 7.3 + seed) - 0.5) * 0.7) * dz]); }
    } else {
      const rows = L.rows ?? 1, per = Math.ceil(L.count / rows), ddx = L.to[0] - L.from[0], ddz = L.to[2] - L.from[2], len = Math.hypot(ddx, ddz) || 1, nx = -ddz / len, nz = ddx / len;
      for (let r = 0; r < rows; r++) for (let i = 0; i < per && pts.length < L.count; i++) { const u = per > 1 ? i / (per - 1) : 0.5, off = r * (L.rowGap ?? 0.7);
        pts.push([L.from[0] + ddx * u + nx * off + (h01(i + r * 31 + seed) - 0.5) * 0.08, L.from[1] + (L.to[1] - L.from[1]) * u, L.from[2] + ddz * u + nz * off + (h01(i * 1.7 + r * 13 + seed) - 0.5) * 0.08]); }
    }
    const pal = (P.palette?.length ? P.palette : ['#2f3f6e', '#6b2f3a', '#3c5a3a', '#5a4a6e', '#7a5a2e', '#2e5a6a', '#4a4a52']).map((c) => new THREE.Color(c));
    return pts.map((p, i) => ({p, col: pal[Math.floor(h01(i * 5.9 + seed) * pal.length)], s: (P.scale ?? 1) * (1 + ((h01(i * 2.3 + seed) - 0.5) * 2) * (P.vary ?? 0.08)),
      ph: h01(i * 9.1 + seed) * TAU, hat: P.hats ? h01(i * 4.4 + seed) < (P.hats.share ?? 1) : false, lag: Math.floor(h01(i * 6.7 + seed) * 9), sw: h01(i * 1.9 + seed) > 0.5 ? 1 : -1}));
  }, [P.layout, P.palette, P.scale, P.vary, P.hats, seed]);
  // ---- instanced meshes (created once)
  const M = useMemo(() => {
    const n = Math.max(1, D.length);
    const ball = new THREE.SphereGeometry(1, 18, 12), stick = new THREE.CylinderGeometry(1, 1, 1, 6), gar = garmentGeo();
    const toon = (c: string, em = 0) => new THREE.MeshToonMaterial({color: c, emissive: new THREE.Color(c).multiplyScalar(em)});
    const ink = new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide}), inkF = new THREE.MeshBasicMaterial({color: INK});
    const mk = (g: THREE.BufferGeometry, m: THREE.Material, k = 1) => { const o = new THREE.InstancedMesh(g, m, n * k); o.layers.set(NOINK); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return o; };
    const body = mk(gar, new THREE.MeshToonMaterial({color: '#ffffff'}));
    body.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    D.forEach((d, i) => body.setColorAt(i, d.col));
    const hat = mk(P.hats?.kind === 'helmet' ? ball : new THREE.CylinderGeometry(1, 1, 1, 16), toon(P.hats?.color ?? '#1b1b1b', 0.15));
    return {head: mk(ball, toon(FACE, 0.2)), headInk: mk(ball, ink), eyes: mk(ball, inkF, 2), body, bodyInk: mk(gar, ink), limbs: mk(stick, inkF, 4), hat,
      hands: mk(ball, toon(FACE, 0.2), 2), handInk: mk(ball, ink, 2)};
  }, [D, P.hats]);
  // ---- per-frame pose -> instance matrices
  const f = P.frame, cam = P.cam, act = P.action ?? 'idle', maxD = P.maxDist ?? 120;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), root = new THREE.Matrix4(), loc = new THREE.Matrix4(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const T = f / 30;
  let ie = 0, il = 0, ih = 0;
  D.forEach((d, i) => {
    let [x, y, z] = d.p;
    if (act === 'march' && P.march) { const tf = P.turnAt === undefined ? Infinity : P.turnAt + d.lag, mt = (Math.max(0, Math.min(f, tf) - (P.marchFrom ?? 0)) - Math.max(0, f - tf)) / 30; x += P.march[0] * mt; z += P.march[1] * mt; }
    const far = Math.hypot(x - cam.x, z - cam.z) > maxD;
    // facing: the camera, or a point (heads 'watch' it, bodies 3/4 toward it)
    const tgt = P.face && P.face !== 'cam' ? P.face : [cam.x, cam.y, cam.z] as V3;
    // marchers face the way they walk (legs swing across the screen); everyone else faces `face` / the camera
    const yaw = act === 'march' && P.march ? Math.atan2(P.march[0], P.march[1]) + (P.turnAt === undefined ? 0 : Math.PI * sm((f - P.turnAt - d.lag) / 6)) : Math.atan2(tgt[0] - x, tgt[2] - z), camYaw = Math.atan2(cam.x - x, cam.z - z);
    const facingCam = Math.cos(yaw - camYaw) > 0.15;
    // ---- motion (per extra phase / delay)
    const ph = d.ph, br = Math.sin(TAU * T / 3.4 + ph);
    let bob = 0, sway = 0.015 * Math.sin(TAU * T / 7 + ph * 1.3), armUp = 0, armSw = 0, legSw = 0, headY = 0;
    if (act === 'cheer') { const b = Math.max(0, Math.sin(TAU * 1.6 * T + ph)); bob = 0.06 * b; armUp = 0.82 + 0.07 * Math.sin(TAU * 1.6 * T + ph + 0.8); }   // a wide 'Y': hands clear of the big head
    else if (act === 'sway') sway = 0.09 * Math.sin(TAU * T / 2.2 + (x * 0.15));   // the whole crowd sways as one wave
    else if (act === 'march') { const w = TAU * 1.7 * T + (d.sw > 0 ? 0 : Math.PI); legSw = 0.45 * Math.sin(w); armSw = -0.5 * Math.sin(w); bob = 0.02 * Math.abs(Math.cos(w)); }
    if (P.react !== undefined) { const r = f - P.react - d.lag; if (r >= 0 && r < 26) { const k = r < 4 ? sm(r / 4) : 1 - sm((r - 10) / 16); bob += 0.12 * Math.sin(Math.PI * cl(r / 9)) * (r < 9 ? 1 : 0); armUp = Math.max(armUp, 0.8 * k); headY = 0.04 * k; } }
    const s = d.s;
    root.compose(pos.set(x, y + bob * s, z), q.setFromEuler(e.set(0, yaw, sway)), scl.set(s, s, s));
    const put = (mesh: THREE.InstancedMesh, idx: number, lp: V3, sx: number, sy: number, sz: number, rz = 0, ry = 0) => {
      if (far) { mesh.setMatrixAt(idx, hide); return; }
      loc.compose(pos.set(...lp), q.setFromEuler(e.set(0, ry, rz)), scl.set(sx, sy, sz)); m4.multiplyMatrices(root, loc); mesh.setMatrixAt(idx, m4);
    };
    // body + head (+ outlines)
    const bsy = BODY_H * (1 + 0.012 * br);
    put(M.body, i, [0, BODY_Y, 0], BODY_W, bsy, BODY_D);
    put(M.bodyInk, i, [0, BODY_Y, 0], BODY_W + 0.024, bsy + 0.024, BODY_D + 0.024);   // heavier than the hero's: extras are small on screen
    const hy = HEAD_Y + 0.004 * br;
    put(M.head, i, [0, hy, 0], HR, HR, HR * 0.88);
    put(M.headInk, i, [0, hy, 0], HR * 1.13, HR * 1.13, HR * 0.88 * 1.13);   // ink rim scales with the head so it reads at crowd distance
    // eyes: only toward the camera (tiny ink dots on the face, lifted when looking up)
    for (const sd of [-1, 1]) { if (facingCam && !far) put(M.eyes, ie, [sd * 0.075, hy + 0.01 + headY * 0.6, HR * 0.88], 0.02, 0.028, 0.012); else M.eyes.setMatrixAt(ie, hide); ie++; }
    // hat
    if (d.hat) { const helm = P.hats?.kind === 'helmet'; put(M.hat, i, [0, hy + (helm ? HR * 0.35 : HR * 0.78), 0], helm ? HR * 1.04 : HR * 0.95, helm ? HR * 0.75 : 0.06, helm ? HR * 0.95 : HR * 0.85); }
    else M.hat.setMatrixAt(i, hide);
    // limbs (ink sticks): angle from straight down, + = outward
    const limb = (ax: number, ay: number, ang: number, len: number, swingX = 0, hand = false) => {
      // segment from (ax, ay) along angle `ang` (rotation about z), swingX tilts it forward / back (rotation about x)
      if (far) { M.limbs.setMatrixAt(il++, hide); return; }
      q.setFromEuler(e.set(swingX, 0, ang)); const c = new THREE.Vector3(0, -len / 2, 0).applyQuaternion(q);   // segment centre hangs from the joint
      loc.compose(pos.set(ax + c.x, ay + c.y, c.z), q, scl.set(0.016, len, 0.016)); m4.multiplyMatrices(root, loc); M.limbs.setMatrixAt(il++, m4);
      if (hand) { const hx = ax + 2 * c.x, hy2 = ay + 2 * c.y, hz = 2 * c.z;   // ball hand at the end of the arm
        loc.compose(pos.set(hx, hy2, hz), q.identity(), scl.set(0.034, 0.034, 0.034)); m4.multiplyMatrices(root, loc); M.hands.setMatrixAt(ih, m4);
        loc.compose(pos.set(hx, hy2, hz), q, scl.set(0.047, 0.047, 0.047)); m4.multiplyMatrices(root, loc); M.handInk.setMatrixAt(ih++, m4); }
    };
    const armA = 0.12 + armUp * 2.5;   // hanging -> raised up-and-out, clear of the head
    if (far) { M.hands.setMatrixAt(ih, hide); M.handInk.setMatrixAt(ih++, hide); M.hands.setMatrixAt(ih, hide); M.handInk.setMatrixAt(ih++, hide); }
    limb(-SHX, SHY, -(armA + 0.04 * br), ARM, armSw, !far);
    limb(SHX, SHY, armA + 0.04 * br, ARM, -armSw, !far);
    limb(-HX, HIP, -0.03, LEG, legSw);
    limb(HX, HIP, 0.03, LEG, -legSw);
  });
  for (const k of ['head', 'headInk', 'eyes', 'body', 'bodyInk', 'limbs', 'hat', 'hands', 'handInk'] as const) M[k].instanceMatrix.needsUpdate = true;
  return (<group>
    <primitive object={M.bodyInk} /><primitive object={M.body} /><primitive object={M.headInk} /><primitive object={M.head} />
    <primitive object={M.eyes} /><primitive object={M.limbs} /><primitive object={M.handInk} /><primitive object={M.hands} />{P.hats && <primitive object={M.hat} />}
  </group>);
};
