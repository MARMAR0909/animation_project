// The cut-paper scenes, one per beat of the approved shot plan. Units: paper-kit units (M = 0.2 m each), feet at y 0.
// `f` is already stepped on twos by set.tsx; the engine camera runs on ones.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Mat, PaperShadow} from './paper/shapes';
import {PaperCut, ridge} from './paper/paper';
import {snap} from './paper/anim';
import {pose, EXPR} from './paper/types';
import {Witness} from './paper/Witness';
import {Culprit} from './paper/Culprit';
import {Investigator} from './paper/Investigator';
import {CUE} from './layout';

type Pt = [number, number];
const CLUE = '#F2A93B';
const NOTE = '#E8DCC4';
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const prog = (f: number, a: number, dur: number) => clamp((f - a) / dur);
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- paper primitives (world units) ----------
const Box: React.FC<{x: number; y: number; w: number; h: number; c: string; z?: number; r?: number; shadow?: boolean; rot?: number}> = ({x, y, w, h, c, z = 0, shadow = true, rot = 0}) => (
  <group position={[x, y, z]} rotation={[0, 0, rot]}>
    <PaperCut pts={[[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]} color={c} rough={0.012} seed={`box${w}-${h}-${c}`} shadow={shadow} />
  </group>
);
const Disc: React.FC<{x: number; y: number; r: number; c: string; z?: number; sx?: number; sy?: number; o?: number}> = ({x, y, r, c, z = 0, sx = 1, sy = 1, o = 1}) => (
  <mesh position={[x, y, z]} scale={[sx, sy, 1]}><circleGeometry args={[r, 32]} /><Mat color={c} flat opacity={o} /></mesh>
);

/** a printed paper label (canvas text, deterministic) */
const Label: React.FC<{lines: string[]; x: number; y: number; w: number; h: number; z?: number; bg?: string | null; fg?: string; rot?: number; mono?: boolean}> = ({lines, x, y, w, h, z = 0, bg = NOTE, fg = '#14182C', rot = 0, mono}) => {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const px = 1024, py = Math.max(64, Math.round((px * h) / w));
    const c = document.createElement('canvas'); c.width = px; c.height = py;
    const g = c.getContext('2d')!;
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, px, py); }
    const font = mono ? '"Courier New", monospace' : 'Impact, "Arial Black", sans-serif';
    const lh = py / (lines.length + 0.4);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((t, i) => {
      let size = lh * 0.82;
      g.font = `bold ${size}px ${font}`;
      const wide = g.measureText(t).width;
      if (wide > px * 0.9) { size *= (px * 0.9) / wide; g.font = `bold ${size}px ${font}`; }
      g.fillText(t, px / 2, lh * (i + 0.7));
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, [lines.join('|'), w, h, bg, fg, mono]);
  return (
    <mesh position={[x, y, z]} rotation={[0, 0, rot]}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} transparent />
    </mesh>
  );
};

/** stepped paper sky */
const Sky: React.FC<{top: string; bottom: string}> = ({top, bottom}) => (
  <group>
    {Array.from({length: 12}).map((_, i) => (
      <mesh key={i} position={[0, 38 - i * 5, -16]}>
        <planeGeometry args={[120, 5.1]} />
        <Mat color={'#' + new THREE.Color(top).lerp(new THREE.Color(bottom), clamp((i - 3) / 5)).getHexString()} flat />
      </mesh>
    ))}
  </group>
);
const Ground: React.FC<{c: string; y?: number; z?: number}> = ({c, y = 0.15, z = -0.6}) => (
  <PaperCut pts={[[-40, -40], [40, -40], [40, y], [-40, y]]} color={c} z={z} rough={0.03} seed={`ground${c}`} />
);
/** rounded cloud outline: a row of half-circle puffs over a flat base */
const puffs = (x: number, y: number, w: number): Pt[] => {
  const n = Math.max(3, Math.round(w / 2.6)), r = w / n / 2;
  const pts: Pt[] = [[x - w / 2, y - 0.8]];
  for (let i = 0; i < n; i++) for (let k = 0; k <= 8; k++) {
    const a = Math.PI * (1 - k / 8);
    pts.push([x - w / 2 + r * (2 * i + 1) + Math.cos(a) * r, y + Math.sin(a) * r * (0.7 + 0.5 * rnd(i + w))]);
  }
  pts.push([x + w / 2, y - 0.8]);
  return pts;
};
const Cloud: React.FC<{x: number; y: number; w: number; z: number; c: string; seed: string}> = ({x, y, w, z, c, seed}) => (
  <PaperCut pts={puffs(x, y, w)} color={c} z={z} rough={0.03} seed={seed} />
);
const Rain: React.FC<{f: number}> = ({f}) => (
  <group>
    {Array.from({length: 70}).map((_, i) => {
      const y = 22 - ((rnd(i + 40) * 26 + f * 0.9) % 26);
      return (<mesh key={i} position={[-12 + rnd(i) * 24 - (22 - y) * 0.12, y, 1.5]} rotation={[0, 0, -0.14]}><planeGeometry args={[0.035, 0.8]} /><Mat color="#B9C8F0" flat opacity={0.45} /></mesh>);
    })}
  </group>
);

/** a 1970s airliner cut-out, nose to the right, centred on its fuselage */
const Plane: React.FC<{x: number; y: number; s?: number; rot?: number; z?: number}> = ({x, y, s = 1, rot = 0, z = -3}) => (
  <group position={[x, y, z]} rotation={[0, 0, rot]} scale={[s, s, 1]}>
    <PaperCut pts={[[-5, 0.4], [-4.4, 0.7], [-5.4, 3], [-4.4, 3.1], [-3, 0.7]]} color="#9AA3BC" z={-0.02} rough={0.02} seed="fin" />
    <PaperCut pts={[[-5.6, 0.2], [-3.6, -0.75], [3.6, -0.75], [4.8, -0.2], [5, 0.15], [3.8, 0.75], [-5, 0.75]]} color="#E7E2D4" rough={0.02} seed="fus" />
    <PaperCut pts={[[-0.6, -0.2], [1.2, -0.2], [-1.4, -2.1], [-2.2, -2.1]]} color="#8A93AD" z={0.03} rough={0.02} seed="wing" />
    <Box x={-3.5} y={1.1} w={1.8} h={0.55} c="#7F88A2" z={0.02} />
    {Array.from({length: 9}).map((_, i) => <Disc key={i} x={-2.4 + i * 0.62} y={0.15} r={0.17} c="#2B3252" z={0.05} />)}
  </group>
);

const Cooper: React.FC<{x: number; y?: number; s?: number; z?: number; rot?: number; bag?: boolean; tilt?: number; armR?: number; pupils?: number}> = ({x, y = 0, s = 1, z = 0, rot = 0, bag, tilt = 0, armR = 0, pupils = 0}) => (
  <group position={[x, y, z]} rotation={[0, 0, rot]} scale={[s, s, 1]}>
    <PaperShadow>
      <Culprit pose={pose({headTilt: tilt, armR, pupils})} holding={bag ? 'bag' : null} />
      {/* dark suit: white collar + thin tie on the kit silhouette (rig units -> world: 40 px = 1) */}
      <PaperCut pts={[[-0.42, 5.55], [0.42, 5.55], [0, 4.5]]} color="#E7E2D4" z={0.06} rough={0.005} shadow={false} seed="collar" />
      <PaperCut pts={[[-0.11, 5.45], [0.11, 5.45], [0.19, 4.0], [0, 3.7], [-0.19, 4.0]]} color="#14172A" z={0.07} rough={0.005} shadow={false} seed="tie" />
    </PaperShadow>
  </group>
);
const Person: React.FC<{x: number; y?: number; s?: number; z?: number; children: React.ReactNode}> = ({x, y = 0, s = 1, z = 0, children}) => (
  <group position={[x, y, z]} scale={[s, s, 1]}><PaperShadow>{children}</PaperShadow></group>
);

const Bundle: React.FC<{x: number; y: number; w?: number; rot?: number; z?: number; old?: boolean}> = ({x, y, w = 1.2, rot = 0, z = 0.8, old}) => (
  <group position={[x, y, z]} rotation={[0, 0, rot]}>
    <Box x={0} y={0} w={w} h={w * 0.46} c={old ? '#8E9468' : '#9DBE86'} />
    <Box x={0} y={0} w={w * 0.24} h={w * 0.48} c={NOTE} z={0.02} shadow={false} />
    <Disc x={-w * 0.3} y={0} r={w * 0.1} c="#4E6A45" z={0.03} />
    <Disc x={w * 0.3} y={0} r={w * 0.1} c="#4E6A45" z={0.03} />
  </group>
);
const Chute: React.FC<{x: number; y: number; z?: number}> = ({x, y, z = 0.5}) => (
  <group position={[x, y, z]}>
    <Box x={0} y={0} w={1.5} h={1.9} c="#7C8A55" />
    <Box x={0} y={0.35} w={1.52} h={0.2} c="#3F4630" z={0.02} shadow={false} />
    <Box x={0} y={-0.35} w={1.52} h={0.2} c="#3F4630" z={0.02} shadow={false} />
    <Disc x={0} y={0} r={0.17} c={NOTE} z={0.04} />
  </group>
);

// ---------- frame 0 ----------
const Thumb: React.FC = () => (
  <group>
    <Sky top="#FFE7B0" bottom="#FFD27A" />
    {Array.from({length: 12}).map((_, i) => (
      <group key={i} position={[0, 6.4, -12]} rotation={[0, 0, (i / 12) * Math.PI * 2]}>
        <PaperCut pts={[[0, 0], [30, -3], [30, 3]]} color="#FFF3D2" rough={0.02} shadow={false} seed={`ray${i}`} />
      </group>
    ))}
    {/* open canopy above him */}
    <PaperCut pts={[[-3.6, 9.6], [-2.6, 10.9], [-1, 11.5], [1, 11.5], [2.6, 10.9], [3.6, 9.6], [1.8, 10], [0, 9.6], [-1.8, 10]]} color="#C94F3D" z={-1} rough={0.03} seed="canopy" />
    {[-3.4, -1.7, 1.7, 3.4].map((x) => <mesh key={x} position={[x / 2, 7.9, -1.05]} rotation={[0, 0, Math.atan2(-x, 3.6)]}><planeGeometry args={[0.06, 4]} /><Mat color="#14172A" flat /></mesh>)}
    <Cooper x={0} y={1.4} s={1.05} bag armR={0.25} pupils={1} />
    <Bundle x={-2.6} y={4.2} rot={0.4} w={1.5} />
    <Bundle x={2.5} y={7.4} rot={-0.5} w={1.3} />
    <Bundle x={-2.3} y={8} rot={-0.2} w={1.1} />
    <Bundle x={2.4} y={2.7} rot={0.3} w={1.4} />
  </group>
);

// ---------- s01 / s20: the Portland gate ----------
const Gate: React.FC<{f: number; walk: number}> = ({f, walk}) => {
  const step = Math.floor(f / 6) % 2;
  return (
    <group>
      <Sky top="#33406B" bottom="#D58E6A" />
      <Cloud x={-5} y={10} w={8} z={-14} c="#8C7390" seed="g1" />
      <Cloud x={6} y={12} w={9} z={-13} c="#6E6289" seed="g2" />
      <Plane x={2.2} y={3.4} s={1.15} z={-4} />
      <Box x={0.6} y={0.9} w={0.35} h={1.8} c="#2B3252" z={-3.5} />
      <Box x={3.4} y={0.9} w={0.35} h={1.8} c="#2B3252" z={-3.5} />
      <Ground c="#4A4560" z={-2} />
      <Box x={-1.9} y={10.2} w={5.2} h={1.7} c="#1E2748" z={-1.5} />
      <Label x={-1.9} y={10.2} z={-1.4} w={4.9} h={1.5} lines={['PORTLAND', 'FLIGHT 305 → SEATTLE']} bg="#1E2748" fg="#F4F1E8" />
      <Cooper x={-2.6 + walk * 2.8} y={step * 0.12} rot={step ? -0.03 : 0.02} />
      <Box x={-1.7 + walk * 2.8} y={1.35 + step * 0.12} w={1.15} h={0.85} c="#6B4A32" z={0.6} />
    </group>
  );
};

// ---------- s02: the ticket ----------
const Ticket: React.FC<{f: number}> = ({f}) => {
  const named = f >= CUE.dan;
  return (
    <group>
      <Sky top="#2A335C" bottom="#4B5788" />
      <group position={[0, 5.25, 0]} rotation={[0, 0, -0.04]}>
        <Box x={0} y={0} w={6.4} h={4.2} c={NOTE} />
        <Box x={0} y={1.65} w={6.4} h={0.9} c="#A8443A" z={0.02} shadow={false} />
        <Label x={0} y={1.65} z={0.04} w={5.8} h={0.8} lines={['AIRLINE TICKET']} bg="#A8443A" fg="#F4F1E8" />
        <Label x={0} y={0.45} z={0.04} w={5.8} h={1.1} lines={['FLIGHT 305', 'PORTLAND → SEATTLE']} bg={null} mono />
        {named && <Box x={0} y={-1.05} w={5.4} h={1.25} c={CLUE} z={0.03} shadow={false} />}
        <Label x={0} y={-1.05} z={0.06} w={5.2} h={1.15} lines={['PASSENGER', 'DAN COOPER']} bg={null} mono />
      </group>
    </group>
  );
};

// ---------- cabin (s03-s05) ----------
const CabinShell: React.FC = () => (
  <group>
    <Box x={0} y={6} w={40} h={30} c="#B9A27F" z={-5} shadow={false} />
    <PaperCut pts={[[-20, 20], [20, 20], [20, 9.6], [6, 10.7], [0, 11], [-6, 10.7], [-20, 9.6]]} color="#6E5C48" z={-4.5} rough={0.02} seed="ceil" />
    {[-7.5, -3.75, 0, 3.75, 7.5].map((x) => (
      <group key={x}>
        <Disc x={x} y={7.6} r={1.05} c="#7A664F" z={-4.4} sx={0.85} sy={1.2} />
        <Disc x={x} y={7.6} r={0.85} c="#33406B" z={-4.35} sx={0.85} sy={1.2} />
      </group>
    ))}
    {[-5.6, 5.6].map((x) => (
      <group key={x}>
        <Box x={x} y={2.9} w={2.8} h={4.6} c="#8E4B3A" z={-2.5} />
        <Box x={x} y={5} w={1.8} h={0.9} c={NOTE} z={-2.4} shadow={false} />
      </group>
    ))}
    <Ground c="#4F3C33" z={-1.5} />
  </group>
);
const Note3: React.FC<{f: number}> = ({f}) => {
  const bomb = f >= CUE.bomb;
  const give = prog(f, CUE.note, 12);
  return (
    <group>
      <CabinShell />
      <Person x={-2.1}>
        <Witness pose={pose({...(bomb ? EXPR.fear : EXPR.neutral), armR: snap(f, [[CUE.note - 10, 0.2], [CUE.note, 1.2]]), lean: bomb ? 0.07 : 0})} body="#3E5A87" hair="#8A4B2C" />
      </Person>
      <Cooper x={2.1} tilt={-0.06} />
      <group position={[1.0 - give * 1.7, 3.3, 1]} rotation={[0, 0, 0.15]}>
        <Box x={0} y={0} w={1.15} h={0.8} c="#F4F1E8" />
        <Box x={0} y={0.2} w={1.15} h={0.06} c="#A3ABC4" z={0.02} shadow={false} />
      </group>
      {bomb && (
        <group position={[1.2, 1.7, 1.2]}>
          <Box x={0} y={0} w={3} h={1.7} c="#3A2A20" />
          <Box x={0} y={1.2} w={3} h={0.6} c="#5A4332" />
          {[-0.75, 0, 0.75].map((x) => <Box key={x} x={x} y={0} w={0.55} h={1.35} c="#C94F3D" z={0.04} />)}
          <Box x={0} y={0} w={2.4} h={0.22} c="#14172A" z={0.07} shadow={false} />
          <Disc x={0.9} y={0.5} r={0.13} c={Math.floor(f / 4) % 2 ? '#FF6A4D' : '#5A1D14'} z={0.1} />
        </group>
      )}
    </group>
  );
};
const Demand: React.FC<{f: number}> = ({f}) => {
  const shown = Math.floor(prog(f, CUE.cash, 36) * 9);
  return (
    <group>
      <CabinShell />
      <Cooper x={0} y={2.2} s={0.85} tilt={0.04} />
      <Box x={0} y={1.9} w={7} h={0.5} c="#6B4A32" z={0.5} />
      <Box x={0} y={0.9} w={0.5} h={1.7} c="#4F3C33" z={0.45} />
      {Array.from({length: shown}).map((_, i) => <Bundle key={i} x={-2 + (i % 3) * 2} y={2.55 + Math.floor(i / 3) * 0.78} w={1.75} z={1 + i * 0.01} />)}
      <Label x={0} y={10} z={0.8} w={5.2} h={1.5} lines={['$200,000']} bg={CLUE} rot={-0.03} />
    </group>
  );
};
const Chutes: React.FC<{f: number}> = ({f}) => (
  <group>
    <CabinShell />
    <Cooper x={0} y={2.1} s={0.8} />
    {[-2.7, -0.9, 0.9, 2.7].map((x, i) => (f >= CUE.chutes + i * 5 ? <Chute key={x} x={x} y={2.3} z={1} /> : null))}
    <Box x={0} y={1.1} w={8} h={0.4} c="#6B4A32" z={0.8} />
  </group>
);

// ---------- Seattle (s06, s07) ----------
const Seattle: React.FC = () => (
  <group>
    <Sky top="#1D2747" bottom="#55679C" />
    <PaperCut pts={ridge(-40, 40, 2.5, 3.5, 20, -4, 'sea-hills')} color="#313E66" z={-12} rough={0.04} seed="sh" />
    {/* space needle */}
    <PaperCut pts={[[-5.2, 2], [-4.3, 2], [-4.6, 9], [-4.9, 9]]} color="#222C50" z={-10} rough={0.01} seed="needle" />
    <PaperCut pts={[[-6.1, 9], [-3.4, 9], [-4, 9.7], [-5.5, 9.7]]} color="#222C50" z={-9.9} rough={0.01} seed="saucer" />
    <Plane x={3.2} y={4} s={1.05} z={-4} />
    <Ground c="#2E3454" z={-2} />
    <Label x={-2.2} y={9.4} z={-1.5} w={3.8} h={1.1} lines={['SEATTLE']} bg="#E7E2D4" />
  </group>
);
const Handover: React.FC<{f: number; lf: number}> = ({f, lf}) => {
  const give = prog(lf, 24, 20);
  return (
    <group>
      <Seattle />
      <Person x={-2.2}><Investigator pose={pose({armR: 0.9})} /></Person>
      <Cooper x={2.3} />
      <group position={[-0.5 + give * 1.5, 2.9, 1]}>
        <Disc x={0} y={0} r={0.9} c={CLUE} sx={1.15} />
        <Label x={0} y={0} z={0.05} w={0.8} h={0.8} lines={['$']} bg={null} />
      </group>
      <Chute x={-0.9} y={1} /><Chute x={0.8} y={1} z={0.7} />
    </group>
  );
};
const Released: React.FC<{f: number; lf: number}> = ({f, lf}) => {
  const step = Math.floor(f / 6) % 2;
  const people: [number, string, string][] = [[1.6, '#8E4B3A', '#3A2A20'], [-0.7, '#5E7F7A', '#7A4E3A'], [-3, '#7A6A9A', '#C9A25A']];
  return (
    <group>
      <Seattle />
      {people.map(([x, body, hair], i) => (
        <Person key={i} x={x - lf * 0.045} y={(step + i) % 2 ? 0.14 : 0} z={i * 0.05}>
          <Witness pose={pose({lean: 0.05, armL: (step + i) % 2 ? 0.3 : -0.3, armR: (step + i) % 2 ? -0.3 : 0.3})} body={body} hair={hair} />
        </Person>
      ))}
    </group>
  );
};

// ---------- storm (s08-s10) ----------
const Takeoff: React.FC<{f: number; lf: number}> = ({f, lf}) => (
  <group>
    <Sky top="#141B36" bottom="#3D4C7C" />
    <Cloud x={-6} y={13} w={11} z={-12} c="#2A345A" seed="to1" />
    <Cloud x={7} y={11} w={10} z={-11} c="#354070" seed="to2" />
    <PaperCut pts={ridge(-40, 40, 0, 2.5, 24, -30, 'to-ridge')} color="#1C2444" z={-8} rough={0.05} seed="tor" />
    <Plane x={-4 + lf * 0.055} y={4.5 + lf * 0.025} s={1.05} rot={0.2} />
    <Label x={1.8} y={9.6} z={0} w={3.6} h={1} lines={['RENO →']} bg="#E7E2D4" />
    <Rain f={f} />
  </group>
);
const Forest: React.FC<{y?: number}> = ({y = 0}) => (
  <group position={[0, y, 0]}>
    <PaperCut pts={ridge(-40, 40, 2.4, 3.2, 34, -40, 'f1')} color="#33436E" z={-11} rough={0.05} seed="f1" />
    <PaperCut pts={ridge(-40, 40, 0.2, 3.8, 28, -40, 'f2')} color="#243256" z={-8} rough={0.06} seed="f2" />
    <PaperCut pts={ridge(-40, 40, -2, 3.6, 24, -40, 'f3')} color="#162142" z={-5} rough={0.07} seed="f3" />
  </group>
);
const OverForest: React.FC<{f: number; lf: number}> = ({f, lf}) => (
  <group>
    <Sky top="#161E3C" bottom="#475A90" />
    <Disc x={-4} y={12} r={1.5} c="#E2E8F6" z={-14} />
    <Plane x={-2.5 + lf * 0.045} y={9} s={0.6} rot={0.02} />
    <Forest />
    <Rain f={f} />
  </group>
);
const Storm: React.FC<{f: number; lf: number}> = ({f, lf}) => {
  const flash = (lf >= 24 && lf < 28) || (lf >= 68 && lf < 72);
  return (
    <group>
      <Sky top={flash ? '#8E9CD0' : '#070A18'} bottom={flash ? '#B9C4EA' : '#232C52'} />
      <Plane x={-1.5 + lf * 0.03} y={9.6} s={0.62} />
      {flash && <PaperCut pts={[[2, 18], [3.2, 18], [1.8, 12.5], [2.9, 12.5], [0.6, 6.5], [1.4, 11.4], [0.4, 11.4]]} color="#F4F1E8" z={-9} rough={0.02} shadow={false} seed="bolt" />}
      <Cloud x={-5 + lf * 0.02} y={13.5} w={13} z={-7} c="#1B2342" seed="s1" />
      <Cloud x={5 - lf * 0.02} y={12} w={12} z={-5} c="#252E52" seed="s2" />
      <Cloud x={-3 - lf * 0.015} y={6.4} w={12} z={-2} c="#1B2342" seed="s3" />
      <Cloud x={5 + lf * 0.015} y={4.5} w={13} z={0.5} c="#10162E" seed="s4" />
      <Rain f={f} />
    </group>
  );
};

// ---------- the aft stairs (s11-s13) ----------
const STAIR_TOP: Pt = [-1.4, 15.2];
const Stairs: React.FC<{f: number; empty?: boolean}> = ({f, empty}) => {
  const open = empty ? 1 : prog(f, CUE.lowers, 30);
  const ang = -0.05 - open * 0.72 + (empty ? Math.sin(f / 9) * 0.03 : 0);
  const len = 5.2;
  const fall = empty ? 0 : prog(f, CUE.jumps, 34);
  const tip: Pt = [STAIR_TOP[0] + Math.cos(ang) * len, STAIR_TOP[1] + Math.sin(ang) * len];
  const x = tip[0] - 0.9 + fall * 0.9;
  const y = tip[1] + 0.1 - fall * fall * (tip[1] - 2.2);
  return (
    <group>
      <Sky top="#10172F" bottom="#40528A" />
      <Disc x={4.5} y={9} r={1.2} c="#D9E0F2" z={-14} />
      <Cloud x={-6} y={9} w={10} z={-12} c="#2A345A" seed="st1" />
      <Cloud x={7} y={6} w={9} z={-11.5} c="#303B66" seed="st2" />
      <Forest y={-2.5} />
      {/* tail section of the 727 */}
      <PaperCut pts={[[-5.2, 17.4], [-3.4, 17.4], [-4.2, 21.5], [-5.8, 21.5]]} color="#9AA3BC" z={-0.9} rough={0.02} seed="tfin" />
      <PaperCut pts={[[-30, 15], [-2, 15], [2.6, 16.3], [2.6, 17], [-30, 17.8]]} color="#E7E2D4" z={-0.7} rough={0.02} seed="tbody" />
      {Array.from({length: 8}).map((_, i) => <Disc key={i} x={-10 + i * 0.95} y={16.5} r={0.24} c="#2B3252" z={-0.65} />)}
      <Box x={-3.4} y={17.5} w={3} h={0.9} c="#7F88A2" z={-0.6} />
      <Box x={-1.2} y={15.25} w={1.6} h={0.5} c="#FFD98A" z={-0.55} shadow={false} />
      <group position={[STAIR_TOP[0], STAIR_TOP[1], -0.3]} rotation={[0, 0, ang]}>
        <Box x={len / 2} y={0} w={len} h={0.45} c="#8A93AD" />
        {Array.from({length: 8}).map((_, i) => <Box key={i} x={0.5 + i * 0.62} y={0.34} w={0.42} h={0.16} c="#C9CEDD" z={0.02} shadow={false} rot={-ang} />)}
        <Box x={len / 2} y={1.25} w={len} h={0.12} c="#9AA3BC" z={0.03} />
      </group>
      {!empty && <Cooper x={x} y={y} s={0.55} rot={fall * 2.4} bag z={0.5} />}
      <Rain f={f} />
    </group>
  );
};

// ---------- the river (s14, s15) ----------
const River: React.FC<{f: number}> = ({f}) => (
  <group>
    <Sky top="#8FB6D8" bottom="#F5D9A8" />
    <Disc x={3.6} y={9.5} r={1.1} c="#FFF1C4" z={-14} />
    <PaperCut pts={ridge(-40, 40, 4, 3, 30, -4, 'rv-trees')} color="#5E8271" z={-11} rough={0.05} seed="rvt" />
    <PaperCut pts={[[-40, -10], [40, -10], [40, 3], [-40, 3.4]]} color="#4F86A6" z={-8} rough={0.04} seed="water" />
    {Array.from({length: 14}).map((_, i) => <Box key={i} x={-10 + rnd(i) * 20 + Math.sin(f / 10 + i) * 0.2} y={0.9 + rnd(i + 9) * 1.9} w={1.1} h={0.08} c="#BFDDEB" z={-7.8} shadow={false} />)}
    <PaperCut pts={[[-40, -40], [40, -40], [40, 0.7], [8, 0.4], [0, 0.55], [-8, 0.25], [-40, 0.6]]} color="#D8B77C" z={-0.8} rough={0.06} seed="sand" />
  </group>
);
const Camp: React.FC<{f: number; lf: number}> = ({f, lf}) => {
  const dig = Math.floor(f / 8) % 2;
  return (
    <group>
      <River f={f} />
      <PaperCut pts={[[-5.4, 0.4], [-1.9, 0.4], [-3.6, 3.6]]} color="#C0583F" z={-0.5} rough={0.02} seed="tent" />
      <PaperCut pts={[[-4.2, 0.4], [-3, 0.4], [-3.6, 2.4]]} color="#5A2A20" z={-0.45} rough={0.01} seed="flap" />
      <Person x={0.7} s={0.92}>
        <Witness pose={pose({lean: -0.12 - dig * 0.06, armR: dig ? 0.9 : 0.4, armL: dig ? -0.5 : -0.2})} body="#6B6A3E" hair="#5A3A28" />
      </Person>
      <PaperCut pts={[[1.6, 0.2], [4, 0.2], [2.9, 1 + dig * 0.15]]} color="#BF9C62" z={0.6} rough={0.08} seed="mound" />
    </group>
  );
};
/** s15: EXPR.reveal (pupils: 1) from the first frame of the hard cut */
const CashReveal: React.FC<{f: number}> = ({f}) => (
  <group>
    <River f={f} />
    <Person x={0}>
      <Witness pose={pose({...EXPR.reveal, armL: 0.55, armR: -0.55})} body="#6B6A3E" hair="#5A3A28" />
    </Person>
    <Bundle x={-0.95} y={2.65} w={1.05} rot={0.16} old />
    <Bundle x={0.95} y={2.65} w={1.05} rot={-0.16} old z={0.82} />
    <Bundle x={0} y={2.8} w={1.15} old z={0.9} />
    <PaperCut pts={ridge(-4, 4, 1.5, 0.35, 12, -6, 'dune')} color="#C8A468" z={1.1} rough={0.07} seed="dune" />
  </group>
);

// ---------- s16-s19 ----------
const Serials: React.FC<{f: number}> = ({f}) => {
  const hit = f >= CUE.matched;
  const note = (y: number, head: string) => (
    <group position={[0, y, 0]}>
      <Box x={0} y={0} w={6} h={2.3} c="#9DBE86" />
      <Label x={0} y={0.55} z={0.05} w={4.8} h={0.7} lines={[head]} bg={null} />
      {hit && <Box x={0} y={-0.4} w={4.8} h={0.95} c={CLUE} z={0.03} shadow={false} />}
      {/* illustrative number, not the real serial */}
      <Label x={0} y={-0.4} z={0.07} w={4.6} h={0.9} lines={['L 00000000 A']} bg={null} mono />
    </group>
  );
  return (
    <group>
      <Sky top="#1C2547" bottom="#3A4776" />
      {note(8.1, 'RIVER BILL')}
      {note(4.9, 'FBI RANSOM LIST')}
      {hit && <Label x={0} y={6.5} z={0.5} w={3.8} h={1.2} lines={['MATCH']} bg="#C94F3D" fg="#F4F1E8" rot={0.12} />}
    </group>
  );
};
const Search: React.FC<{f: number; lf: number}> = ({f, lf}) => (
  <group>
    <Sky top="#1A2342" bottom="#55679C" />
    <Disc x={4} y={11} r={1.4} c="#E2E8F6" z={-14} />
    <Forest />
    <Ground c="#1E2A48" z={-1.5} />
    <PaperCut pts={[[-1.4, 3], [3.8, 0.2], [0.8, 0.2]]} color="#7C7A5A" z={-0.4} rough={0.01} shadow={false} seed="beam" />
    <Person x={-2.1}><Investigator pose={pose({...EXPR.deadpan, armR: 1.0, headTilt: snap(f, [[0, 0], [CUE.matched + 60, 0.1]])})} /></Person>
    <Label x={2.2} y={4.4} z={0.6} w={2} h={2} lines={['?']} bg={null} fg="#F4F1E8" />
  </group>
);
const FileDesk: React.FC<{f: number; lf: number}> = ({f, lf}) => {
  const years = Math.round(prog(lf, 24, 36) * 45);
  return (
    <group>
      <Sky top="#161D38" bottom="#2C3760" />
      <group position={[0, 6, 0]} rotation={[0, 0, 0.025]}>
        <Box x={-1.7} y={2.9} w={2.4} h={0.8} c="#C79E62" />
        <Box x={0} y={0} w={6.2} h={5.4} c="#D8B275" />
        <Label x={0} y={1.55} z={0.05} w={5} h={1.5} lines={['FBI CASE FILE', 'NORJAK']} bg={NOTE} mono />
        <Label x={0} y={-0.2} z={0.05} w={4.2} h={1.1} lines={[`${years} YEARS`]} bg={null} />
        {f >= CUE.unsolved && <Label x={0.2} y={-1.6} z={0.3} w={4.8} h={1.4} lines={['UNSOLVED']} bg="#B23A2C" fg="#F4F1E8" rot={0.14} />}
      </group>
    </group>
  );
};
const Question: React.FC<{lf: number}> = ({lf}) => (
  <group>
    <Sky top="#0C1022" bottom="#232C52" />
    <Disc x={0} y={6.5} r={4.2} c="#3A4776" z={-3} />
    <Cooper x={0} y={1.2} s={1.05} pupils={lf > 24 ? 1 : 0} />
    <Label x={2.1} y={8.9} z={0.6} w={2.2} h={2.2} lines={['?']} bg={null} fg={CLUE} rot={-0.15} />
  </group>
);

export const Scene: React.FC<{shot: string; f: number; lf: number; dur: number}> = ({shot, f, lf, dur}) => {
  switch (shot) {
    case 'thumb': return <Thumb />;
    case 's01': return <Gate f={f} walk={clamp(lf / dur)} />;
    case 's02': return <Ticket f={f} />;
    case 's03': return <Note3 f={f} />;
    case 's04': return <Demand f={f} />;
    case 's05': return <Chutes f={f} />;
    case 's06': return <Handover f={f} lf={lf} />;
    case 's07': return <Released f={f} lf={lf} />;
    case 's08': return <Takeoff f={f} lf={lf} />;
    case 's09': return <OverForest f={f} lf={lf} />;
    case 's10': return <Storm f={f} lf={lf} />;
    case 's11': case 's12': return <Stairs f={f} />;
    case 's13': return <Stairs f={f} empty />;
    case 's14': return <Camp f={f} lf={lf} />;
    case 's15': return <CashReveal f={f} />;
    case 's16': return <Serials f={f} />;
    case 's17': return <Search f={f} lf={lf} />;
    case 's18': return <FileDesk f={f} lf={lf} />;
    case 's19': return <Question lf={lf} />;
    default: return <Gate f={f} walk={0} />;   // s20: the loop back to frame 1
  }
};
