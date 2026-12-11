// Short #10 story props. Every animated value is a pure function of the story frame `f`; canvas textures are built lazily (node-safe).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {woodPlank, metalRivet} from '../../engine/look/ProceduralMaterials';
import {ContactAO} from '../../engine/environment/AmbientLife';
import {SHIP, SEA_Y, MAST, HOUSE, BRIDGE, CRATES} from './layout';

type V3 = [number, number, number];
const fr = (x: number) => x - Math.floor(x);
const h01 = (n: number) => fr(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const toons = new Map<string, THREE.Material>();
export const toon = (c: string) => { let m = toons.get(c); if (!m) { m = lookToon({color: c}); toons.set(c, m); } return m; };

export const B: React.FC<{m: THREE.Material; p: V3; s: V3; r?: V3; shadow?: boolean}> = ({m, p, s, r, shadow = true}) =>
  <mesh position={p} rotation={r} material={m} castShadow={shadow} receiveShadow><boxGeometry args={s} /></mesh>;

/** canvas decal: draw(g) on a w x h canvas, shown on a size[0] x size[1] plane facing +z */
export const Painted: React.FC<{k: string; w: number; h: number; size: [number, number]; draw: (g: CanvasRenderingContext2D) => void; p?: V3; r?: V3; lit?: boolean}> = ({k, w, h, size, draw, p, r, lit = false}) => {
  const mat = useMemo(() => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    return lit ? new THREE.MeshStandardMaterial({map, transparent: true, roughness: 0.7}) : new THREE.MeshBasicMaterial({map, transparent: true, toneMapped: false});
  }, [k]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh position={p} rotation={r} material={mat}><planeGeometry args={size} /></mesh>;
};
export const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, font = 'Arial Black, Arial, sans-serif') => {
  g.fillStyle = col; g.font = `900 ${px}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y);
};

// ====================================================================================================================
// office props
// ====================================================================================================================
/** oversized vinyl: grooves, red label; faces +z */
export const Vinyl: React.FC<{r: number}> = ({r}) => (<group>
  <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[r, r, 0.024, 48]} /><meshStandardMaterial color="#0d0d12" roughness={0.22} metalness={0.35} /></mesh>
  {[0.9, 0.78, 0.66, 0.54].map((k) => <mesh key={k} position={[0, 0, 0.014]}><torusGeometry args={[r * k, 0.0022, 6, 56]} /><meshBasicMaterial color="#59607a" /></mesh>)}
  <mesh position={[0, 0, 0.014]}><circleGeometry args={[r * 0.36, 32]} /><meshStandardMaterial color="#f2b632" roughness={0.45} /></mesh>
  <mesh position={[0, 0, 0.016]}><circleGeometry args={[0.014, 12]} /><meshBasicMaterial color="#14141a" /></mesh>
</group>);

/** the red BANNED ink print */
export const BannedPrint: React.FC<{w: number}> = ({w}) => <Painted k="banned" w={640} h={220} size={[w, w * 220 / 640]} draw={(g) => {
  g.fillStyle = 'rgba(255,244,230,0.96)'; g.fillRect(12, 12, 616, 196);
  g.strokeStyle = '#d3121c'; g.lineWidth = 20; g.strokeRect(22, 22, 596, 176); g.lineWidth = 5; g.strokeRect(46, 46, 548, 128);
  text(g, 'BANNED', 320, 116, 116, '#d3121c');
}} />;

// ====================================================================================================================
// sea
// ====================================================================================================================
export const waveAt = (x: number, z: number, f: number) => {
  const t = f / 30;
  return 0.27 * Math.sin(0.42 * x + 0.23 * z + 1.7 * t) + 0.17 * Math.sin(-0.21 * x + 0.66 * z + 2.3 * t + 1.3) + 0.09 * Math.sin(1.15 * x + 0.9 * z + 3.4 * t + 4);
};
const capGeo = new THREE.IcosahedronGeometry(1, 0);
const capMat = new THREE.MeshBasicMaterial({color: '#eef3f4', transparent: true, opacity: 0.85, depthWrite: false});   // depthWrite off = no ink outline
const CAPS_N = 1350;
/** white foam streaks: fixed seeded spots that swell up while a wave peak passes under them, laid along the wave front */
const FoamCaps: React.FC<{f: number}> = ({f}) => {
  const set = (im: THREE.InstancedMesh | null) => {
    if (!im) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < CAPS_N; i++) {
      const near = i >= 900;   // extra streaks in front of the ship, where the close shots look
      const x = (h01(i + 501) - 0.5) * (near ? 26 : 80), z = near ? 8.8 + h01(i + 1501) * 13 : -42 + h01(i + 1501) * 70, y = waveAt(x, z, f), k = THREE.MathUtils.clamp((y - 0.2) / 0.18, 0, 1);
      q.setFromAxisAngle(up, 1.07 + (h01(i + 2501) - 0.5) * 0.7);
      p.set(x, SEA_Y + y + 0.03, z); const w = near ? 0.45 : 1; s.set(w * k * (0.25 + 0.4 * h01(i + 3501)), k * 0.015, w * k * 0.07);
      im.setMatrixAt(i, m.compose(p, q, s));
    }
    im.instanceMatrix.needsUpdate = true;
  };
  return <instancedMesh ref={set} args={[capGeo, capMat, CAPS_N]} frustumCulled={false} />;
};
/** low-poly rolling ocean: one grid, vertices displaced from the frame, flat shaded, slate / navy with white foam crests */
export const Ocean: React.FC<{f: number}> = ({f}) => {
  const NX = 110, NZ = 100, W = 150, D = 130, CZ = -12;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, D, NX, NZ); g.rotateX(-Math.PI / 2); g.translate(0, 0, CZ);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (h01(i) - 0.5) * 0.55, 0, p.getZ(i) + (h01(i + 7777) - 0.5) * 0.55);   // jitter = irregular facets
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.count * 3), 3));
    return g;
  }, []);
  useMemo(() => {
    const p = geo.attributes.position as THREE.BufferAttribute, c = geo.attributes.color as THREE.BufferAttribute;
    const deep = new THREE.Color('#080f1c'), mid = new THREE.Color('#2a3a4e'), foam = new THREE.Color('#f2f5f4').multiplyScalar(1.5), col = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const y = waveAt(p.getX(i), p.getZ(i), f), u = THREE.MathUtils.clamp((y + 0.4) / 0.8, 0, 1);
      p.setY(i, y); col.copy(deep).lerp(mid, u); const crest = y - 0.19 - 0.12 * h01(i + 313); if (crest > 0) col.lerp(foam, Math.min(1, crest / 0.07));   // ragged white caps c.setXYZ(i, col.r, col.g, col.b);
    }
    p.needsUpdate = true; c.needsUpdate = true;
  }, [geo, f]);
  return (<>
    <mesh geometry={geo} position={[0, SEA_Y, 0]} frustumCulled={false} receiveShadow><meshStandardMaterial vertexColors flatShading roughness={0.52} metalness={0.08} /></mesh>
    <FoamCaps f={f} />
  </>);
};

const sprayGeo = new THREE.IcosahedronGeometry(1, 0);
const sprayMat = new THREE.MeshBasicMaterial({color: '#e8f6fa', transparent: true, opacity: 0.8, depthWrite: false});
/** bursts of sea spray where the waves hit the hull: both flanks near the bow + along the front waterline */
export const SeaSpray: React.FC<{f: number}> = ({f}) => {
  const bursts: V3[] = [[8.6, 0, SHIP.cz + 0.8], [6.6, 0, SHIP.cz + 2.0], [3.4, 0, SHIP.cz + SHIP.hw + 0.15], [-1.8, 0, SHIP.cz + SHIP.hw + 0.15], [-6.4, 0, SHIP.cz + SHIP.hw + 0.15]];
  return (<group>{bursts.map(([x, , z], b) => {
    const per = 40 + b * 7, u = fr((f + b * 19) / per), t = u * per / 30;
    if (t > 1) return null;
    return Array.from({length: 22}, (_, i) => {
      const a = h01(b * 31 + i), v = h01(b * 17 + i * 3), s = (0.018 + 0.035 * h01(i * 5 + b)) * (1 - t);
      return <mesh key={`${b}_${i}`} geometry={sprayGeo} material={sprayMat} scale={s} position={[x + (a - 0.5) * 1.6 * (0.3 + t), SEA_Y + 0.15 + (1.4 + 1.8 * v) * t - 2.6 * t * t, z + (h01(i + b * 5) * 0.7) * t]} />;
    });
  })}</group>);
};

// ====================================================================================================================
// MV Caroline
// ====================================================================================================================
const RUST = {base: '#7d2f28', alt: '#8c3a2c', dark: '#53201d', accent: '#a34a24', light: '#a65545'};
const BLACKHULL = {base: '#2a3442', alt: '#333f50', dark: '#1a2029', accent: '#8a4a2c', light: '#4a586c'};
const hullShape = (grow: number) => {
  const {x0, xs, x1, hw} = SHIP, w = hw + grow, s = new THREE.Shape();
  s.moveTo(x0 - grow, -w); s.lineTo(xs, -w); s.quadraticCurveTo(x1 - 1.2, -w, x1 + grow, 0); s.quadraticCurveTo(x1 - 1.2, w, xs, w); s.lineTo(x0 - grow, w); s.closePath();
  return s;
};
/** extrude a deck outline downwards: top face at y = top */
const slab = (grow: number, top: number, depth: number) => { const g = new THREE.ExtrudeGeometry(hullShape(grow), {depth, bevelEnabled: false, curveSegments: 10}); g.rotateX(Math.PI / 2); g.translate(0, top, SHIP.cz); return g; };

const Lattice: React.FC = () => {
  const mats = useMemo(() => {
    const red: THREE.Matrix4[] = [], white: THREE.Matrix4[] = [], N = 12, up = new THREE.Vector3(0, 1, 0);
    const corner = (i: number, k: number): THREE.Vector3 => { const y = MAST.h * i / N, w = THREE.MathUtils.lerp(MAST.base, MAST.top, i / N); return new THREE.Vector3(MAST.x + (k === 1 || k === 2 ? w : -w), y, MAST.z + (k >= 2 ? w : -w)); };
    const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, to: THREE.Matrix4[]) => {
      const d = b.clone().sub(a), L = d.length();
      to.push(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(r, L, r)));
    };
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) {
      const to = Math.floor(i / 2) % 2 ? white : red;
      rod(corner(i, k), corner(i + 1, k), 0.055, to);
      rod(corner(i, k), corner(i + 1, (k + 1) % 4), 0.026, to);
      rod(corner(i, (k + 1) % 4), corner(i + 1, k), 0.026, to);
      rod(corner(i + 1, k), corner(i + 1, (k + 1) % 4), 0.03, to);
    }
    // guy wires to the deck edges + the aerial wire to the bow
    for (const [x, z] of [[-7.6, SHIP.cz - 2.2], [-7.6, SHIP.cz + 2.2], [4.6, SHIP.cz - 2.2], [4.6, SHIP.cz + 2.2]]) rod(new THREE.Vector3(MAST.x, MAST.h * 0.82, MAST.z), new THREE.Vector3(x, 0, z), 0.012, white);
    rod(new THREE.Vector3(MAST.x, MAST.h, MAST.z), new THREE.Vector3(8.7, 0.6, SHIP.cz), 0.012, white);
    return {red, white};
  }, []);
  const geo = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 5), []);
  const set = (list: THREE.Matrix4[]) => (im: THREE.InstancedMesh | null) => { if (im) { list.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; } };
  return (<group>
    <instancedMesh ref={set(mats.red)} args={[geo, toon('#d9402c'), mats.red.length]} frustumCulled={false} castShadow />
    <instancedMesh ref={set(mats.white)} args={[geo, toon('#e9e4d6'), mats.white.length]} frustumCulled={false} castShadow />
  </group>);
};

const Porthole: React.FC<{p: V3; r?: number}> = ({p, r = 0.15}) => (<group position={p}>
  <mesh><circleGeometry args={[r, 20]} /><meshBasicMaterial color="#ffd58a" toneMapped={false} /></mesh>
  <mesh position={[0, 0, 0.01]}><torusGeometry args={[r, 0.03, 8, 24]} /><meshStandardMaterial color="#c9a24a" roughness={0.3} metalness={0.6} /></mesh>
</group>);

export const Ship: React.FC<{f: number}> = ({f}) => {
  const {x0, xs, cz, hw, keel} = SHIP;
  const geo = useMemo(() => ({upper: slab(0, 0, 1.15), lower: slab(0.02, -1.15, -keel - 1.15), trim: slab(0.07, -0.02, 0.09)}), [keel]);
  const deck = woodPlank({colors: {base: '#8f6f4e', alt: '#7d6044', dark: '#55402c', accent: '#a5835c', light: '#b99a70'}, tile: 1.1, seed: 11});
  const hull = metalRivet({colors: BLACKHULL, tile: 1.4, seed: 12}), keelM = metalRivet({colors: RUST, tile: 1.4, seed: 13});
  const paint = metalRivet({colors: {base: '#cfc8b6', alt: '#d9d3c2', dark: '#9a9486', accent: '#b0623a', light: '#ebe6d8'}, tile: 1.3, seed: 14});
  const side = cz + hw + 0.025, blink = fr(f / 36) < 0.5;
  return (<group>
    <mesh geometry={geo.upper} material={[deck, hull]} receiveShadow />
    <mesh geometry={geo.lower} material={[hull, keelM]} />
    <mesh geometry={geo.trim} material={[deck, toon('#e9e4d6')]} />
    {/* hand-painted hull lettering (camera side) */}
    <Painted k="notbritain" w={1024} h={192} size={[4.6, 0.86]} p={[0.15, -0.62, side]} r={[0, 0, 0.012]} draw={(g) => {
      text(g, 'NOT BRITAIN :)', 512, 100, 112, '#fdf6e3', 'Segoe Print, Comic Sans MS, cursive');
      for (const [x, y, L] of [[212, 150, 30], [598, 152, 22], [806, 148, 38]]) { g.fillStyle = '#fdf6e3'; g.fillRect(x, y, 7, L); g.beginPath(); g.arc(x + 3.5, y + L, 6, 0, 7); g.fill(); }
    }} />
    <Painted k="mvcaroline" w={640} h={128} size={[2.3, 0.46]} p={[3.8, -0.55, side]} draw={(g) => text(g, 'MV CAROLINE', 320, 66, 68, '#ffffff')} />
    <Painted k="rust" w={1024} h={256} size={[12.6, 1.5]} p={[(x0 + xs) / 2, -0.75, side - 0.008]} draw={(g) => {
      for (let i = 0; i < 70; i++) { const x = h01(i) * 1024, y = h01(i + 40) * 50, L = 40 + h01(i + 90) * 190, gr = g.createLinearGradient(0, y, 0, y + L);
        gr.addColorStop(0, 'rgba(190,84,34,0.75)'); gr.addColorStop(1, 'rgba(150,66,30,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + h01(i + 7) * 9, L); }
    }} />
    {[-7.2, -6.2, -5.2, -4.2, -3.2].map((x) => <Porthole key={x} p={[x, -0.5, side + 0.005]} r={0.13} />)}
    {/* rails */}
    {[cz - hw + 0.06, cz + hw - 0.06].map((z) => <group key={z}>
      {Array.from({length: 14}, (_, i) => <B key={i} m={toon('#d8d3c4')} p={[x0 + 0.1 + i * 0.99, 0.2, z]} s={[0.035, 0.4, 0.035]} />)}
      <B m={toon('#d8d3c4')} p={[(x0 + xs) / 2, 0.4, z]} s={[xs - x0, 0.035, 0.05]} />
    </group>)}
    {/* aft deck house + funnel */}
    <B m={paint} p={[HOUSE.p[0], HOUSE.size[1] / 2, HOUSE.p[2]]} s={HOUSE.size} />
    <B m={toon('#7d2f28')} p={[HOUSE.p[0], HOUSE.size[1] + 0.06, HOUSE.p[2]]} s={[HOUSE.size[0] + 0.25, 0.12, HOUSE.size[2] + 0.25]} />
    {[-0.9, 0, 0.9].map((x) => <Porthole key={x} p={[HOUSE.p[0] + x, 1.05, HOUSE.p[2] + HOUSE.size[2] / 2 + 0.01]} />)}
    <mesh position={[HOUSE.p[0] - 0.3, 2.45, HOUSE.p[2]]} castShadow><cylinderGeometry args={[0.42, 0.48, 1.4, 20]} /><meshStandardMaterial color="#c4432c" roughness={0.4} /></mesh>
    <mesh position={[HOUSE.p[0] - 0.3, 3.2, HOUSE.p[2]]}><cylinderGeometry args={[0.44, 0.44, 0.22, 20]} /><meshStandardMaterial color="#15171c" roughness={0.5} /></mesh>
    {/* wheelhouse */}
    <B m={paint} p={[BRIDGE.p[0], BRIDGE.size[1] / 2, BRIDGE.p[2]]} s={BRIDGE.size} />
    <B m={toon('#7d2f28')} p={[BRIDGE.p[0], BRIDGE.size[1] + 0.06, BRIDGE.p[2]]} s={[BRIDGE.size[0] + 0.25, 0.12, BRIDGE.size[2] + 0.25]} />
    {[-0.66, 0, 0.66].map((x) => <mesh key={x} position={[BRIDGE.p[0] + x, 1.0, BRIDGE.p[2] + BRIDGE.size[2] / 2 + 0.006]}><planeGeometry args={[0.52, 0.48]} /><meshStandardMaterial color="#7fd0e8" roughness={0.12} metalness={0.5} /></mesh>)}
    {/* deck clutter, grounded on y 0 */}
    {CRATES.map((c, i) => <group key={i}>
      <B m={woodPlank({turn: i % 2 === 0, tile: 0.6, seed: 20 + i})} p={[c.p[0], c.s / 2, c.p[2]]} s={[c.s, c.s, c.s]} />
      <ContactAO position={c.p} size={[c.s, c.s]} />
    </group>)}
    <group position={[4.4, 0, 7.7]}>
      <mesh position={[0, 0.27, 0]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.54, 16]} /><meshStandardMaterial color="#2f6f73" roughness={0.45} metalness={0.3} /></mesh>
      <ContactAO position={[0, 0, 0]} size={[0.4, 0.4]} />
    </group>
    <ContactAO position={[HOUSE.p[0], 0, HOUSE.p[2]]} size={[HOUSE.size[0], HOUSE.size[2]]} strength={0.7} />
    <ContactAO position={[BRIDGE.p[0], 0, BRIDGE.p[2]]} size={[BRIDGE.size[0], BRIDGE.size[2]]} strength={0.7} />
    <ContactAO position={[MAST.x, 0, MAST.z]} size={[MAST.base * 2, MAST.base * 2]} strength={0.6} />
    <Lattice />
    {/* beacon + broadcast rings */}
    <mesh position={[MAST.x, MAST.h + 0.18, MAST.z]}><sphereGeometry args={[0.17, 14, 10]} /><meshBasicMaterial color={blink ? '#ff4a36' : '#6a1a14'} toneMapped={false} /></mesh>
    {[0, 1, 2].map((i) => { const u = fr(f / 45 + i / 3); return <mesh key={i} position={[MAST.x, MAST.h + 0.18, MAST.z]} scale={0.4 + u * 2.4}><torusGeometry args={[1, 0.022, 6, 48]} /><meshBasicMaterial color="#38bdf8" transparent opacity={0.85 * (1 - u)} depthWrite={false} toneMapped={false} /></mesh>; })}
  </group>);
};

/** the far English coast: white cliffs with a green top, hazed */
export const Coast: React.FC = () => (<group position={[0, SEA_Y, -52]}>
  {Array.from({length: 22}, (_, i) => { const x = -63 + i * 6, h = 2.6 + h01(i + 3) * 2.6; return <group key={i} position={[x, 0, h01(i) * 3]}>
    <mesh position={[0, h / 2, 0]} rotation={[0, h01(i + 9) * 3, 0]}><cylinderGeometry args={[3.3, 4.1, h, 7]} /><meshBasicMaterial color={i % 2 ? '#b9ad94' : '#a39880'} fog /></mesh>
    <mesh position={[0, h + 0.65, 0]} rotation={[0, h01(i + 9) * 3, 0]}><cylinderGeometry args={[1.9, 3.5, 1.3, 7]} /><meshBasicMaterial color="#3d5230" fog /></mesh>
  </group>; })}
</group>);

/** channel buoy with the distance sign, bobbing on the swell */
export const Buoy: React.FC<{p: V3; f: number}> = ({p, f}) => {
  const y = waveAt(p[0], p[2], f), roll = 0.06 * Math.sin(f / 13);
  return (<group position={[p[0], p[1] + y * 0.6, p[2]]} rotation={[0, 0, roll]}>
    <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.42, 0.55, 0.6, 18]} /><meshStandardMaterial color="#e0452e" roughness={0.35} /></mesh>
    <mesh position={[0, 0.86, 0]}><cylinderGeometry args={[0.06, 0.06, 0.72, 10]} /><meshStandardMaterial color="#d8d3c4" /></mesh>
    <B m={toon('#14243f')} p={[0, 1.62, 0]} s={[1.5, 0.82, 0.08]} />
    <Painted k="miles" w={640} h={350} size={[1.46, 0.8]} p={[0, 1.62, 0.046]} draw={(g) => {
      g.fillStyle = '#fff4cf'; g.fillRect(10, 10, 620, 330); text(g, '3 MILES', 320, 118, 128, '#c4141c'); text(g, '← BRITAIN', 320, 256, 78, '#14243f');
    }} />
  </group>);
};
