import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Mat, PaperShadow } from '../lib/shapes';
import { PaperCut } from '../lib/paper';
import { Culprit } from '../characters/Culprit';
import { pose, Pose } from '../characters/types';
import { LANTERN, NIGHT } from './rules';

// Paper props for thriller reconstructions, in WORLD units (feet / floor at y = 0).
// Everything stays inside the night palette; LANTERN amber only on the clue.

type Pt = [number, number];

export const Box: React.FC<{ x: number; y: number; w: number; h: number; c: string; z?: number; shadow?: boolean; rot?: number; rough?: number }> = ({
  x, y, w, h, c, z = 0, shadow = true, rot = 0, rough = 0.012,
}) => (
  <group position={[x, y, z]} rotation={[0, 0, rot]}>
    <PaperCut pts={[[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]} color={c} rough={rough} seed={`box${w}-${h}-${c}`} shadow={shadow} />
  </group>
);

export const Disc: React.FC<{ x: number; y: number; r: number; c: string; z?: number; sx?: number; sy?: number; o?: number }> = ({
  x, y, r, c, z = 0, sx = 1, sy = 1, o = 1,
}) => (
  <mesh position={[x, y, z]} scale={[sx, sy, 1]}>
    <circleGeometry args={[r, 32]} />
    <Mat color={c} flat opacity={o} />
  </mesh>
);

/** A printed paper label (canvas text, deterministic). Text always upright, facing camera. */
export const Label: React.FC<{
  lines: string[]; x: number; y: number; w: number; h: number; z?: number;
  bg?: string | null; fg?: string; rot?: number; mono?: boolean;
}> = ({ lines, x, y, w, h, z = 0, bg = NIGHT.moon, fg = NIGHT.ink, rot = 0, mono }) => {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const px = 1024;
    const py = Math.max(64, Math.round((px * h) / w));
    const c = document.createElement('canvas');
    c.width = px;
    c.height = py;
    const g = c.getContext('2d')!;
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, px, py);
    }
    const font = mono ? '"Courier New", monospace' : 'Impact, "Arial Black", sans-serif';
    const lh = py / (lines.length + 0.4);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((t, i) => {
      let size = lh * 0.8;
      g.font = `bold ${size}px ${font}`;
      const wide = g.measureText(t).width;
      if (wide > px * 0.9) {
        size *= (px * 0.9) / wide;
        g.font = `bold ${size}px ${font}`;
      }
      g.fillText(t, px / 2, lh * (i + 0.7));
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines.join('|'), w, h, bg, fg, mono]);
  return (
    <mesh position={[x, y, z]} rotation={[0, 0, rot]}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} transparent />
    </mesh>
  );
};

/**
 * Boeing 727 side view (nose right, T-tail, three rear engines), night silhouette.
 * Centred on the fuselage; ~11 units long at s = 1. `stairs` 0..1 lowers the
 * ventral aft airstair under the tail. `beacon` blinks the red anti-collision light.
 */
export const Plane727: React.FC<{
  x: number; y: number; z?: number; s?: number; rot?: number; stairs?: number; beacon?: boolean; windows?: boolean;
}> = ({ x, y, z = -3, s = 1, rot = 0, stairs = 0, beacon = true, windows = true }) => (
  <group position={[x, y, z]} rotation={[0, 0, rot]} scale={[s, s, 1]}>
    {/* T-tail: fin + stabiliser on top */}
    <PaperCut pts={[[-5.4, 0.6], [-4.0, 0.6], [-4.9, 3.2], [-5.9, 3.2]]} color="#34446A" z={-0.03} rough={0.015} seed="fin" />
    <PaperCut pts={[[-6.7, 3.05], [-4.6, 3.05], [-4.8, 3.35], [-6.5, 3.35]]} color="#2A3858" z={-0.02} rough={0.01} seed="stab" />
    {/* fuselage + moon rim along the crown */}
    <PaperCut pts={[[-5.8, 0.35], [-4.6, -0.6], [4.0, -0.6], [5.3, -0.25], [5.7, 0.1], [4.6, 0.6], [-5.6, 0.6]]} color="#3A4A6E" rough={0.015} seed="fus" />
    <PaperCut pts={[[-5.6, 0.6], [4.6, 0.6], [4.4, 0.5], [-5.5, 0.5]]} color={NIGHT.rimMoon} z={0.008} rough={0.004} shadow={false} seed="crown" />
    <PaperCut pts={[[-4.6, -0.6], [4.0, -0.6], [4.4, -0.45], [-4.4, -0.42]]} color="#1C2640" z={0.01} rough={0.01} shadow={false} seed="belly" />
    {/* rear engines (side two + centre intake) */}
    <Box x={-3.7} y={0.75} w={1.5} h={0.5} c="#2A3858" z={0.03} />
    <Box x={-4.2} y={1.05} w={0.6} h={0.35} c="#2A3858" z={-0.01} shadow={false} />
    {/* wing (far side hint + near wing) */}
    <PaperCut pts={[[0.2, -0.25], [1.6, -0.25], [-0.8, -1.9], [-1.6, -1.9]]} color="#2E3C5E" z={0.04} rough={0.015} seed="wing" />
    {/* cockpit glass + cabin windows (lit, cold) */}
    <PaperCut pts={[[4.55, 0.18], [5.15, 0.05], [5.0, 0.32], [4.55, 0.36]]} color={NIGHT.windowLit} z={0.05} rough={0.004} shadow={false} seed="cock" />
    {windows && Array.from({ length: 11 }).map((_, i) => <Disc key={i} x={-2.9 + i * 0.62} y={0.12} r={0.11} c={NIGHT.windowLit} z={0.05} />)}
    {beacon && <Disc x={0.6} y={-0.66} r={0.09} c="#B3261E" z={0.06} />}
    {/* aft airstair, hinged at the tail cone */}
    <group position={[-4.5, -0.45, 0.02]} rotation={[0, 0, -stairs * 0.95]}>
      <PaperCut pts={[[0, 0.05], [1.9, 0.05], [1.9, -0.18], [0, -0.18]]} color="#5B6B8C" rough={0.006} seed="stair" />
      {Array.from({ length: 6 }).map((_, i) => <Box key={i} x={0.2 + i * 0.3} y={-0.06} w={0.05} h={0.2} c="#131B2E" z={0.01} shadow={false} />)}
    </group>
  </group>
);

/** A civilian parachute pack: canvas body, two straps, steel D-ring. Sits on the floor (y = bottom). */
export const ParachutePack: React.FC<{ x: number; y?: number; z?: number; w?: number }> = ({ x, y = 0, z = 0.5, w = 1.0 }) => {
  const h = w * 1.25;
  return (
    <group position={[x, y + h / 2, z]}>
      <Box x={0} y={0} w={w} h={h} c="#45535C" />
      <Box x={0} y={h * 0.18} w={w * 1.02} h={h * 0.1} c="#141A22" z={0.02} shadow={false} />
      <Box x={0} y={-h * 0.2} w={w * 1.02} h={h * 0.1} c="#141A22" z={0.02} shadow={false} />
      <Disc x={0} y={0} r={w * 0.11} c="#7A8499" z={0.04} />
      <Disc x={0} y={0} r={w * 0.06} c="#45535C" z={0.045} />
      <Box x={0} y={h * 0.44} w={w * 0.5} h={h * 0.12} c="#141A22" z={0.02} shadow={false} />
    </group>
  );
};

/** A bundle of bills. `clue` = the one amber clue (the ransom money). `old` = decayed. */
export const CashBundle: React.FC<{ x: number; y: number; w?: number; rot?: number; z?: number; clue?: boolean; old?: boolean }> = ({
  x, y, w = 1.2, rot = 0, z = 0.8, clue, old,
}) => (
  <group position={[x, y, z]} rotation={[0, 0, rot]}>
    <Box x={0} y={0} w={w} h={w * 0.46} c={clue ? LANTERN : old ? '#4A5044' : '#3F4A44'} />
    <Box x={0} y={0} w={w * 0.22} h={w * 0.48} c={clue ? '#7A4E12' : '#1B2230'} z={0.02} shadow={false} />
    {old && <Box x={w * 0.32} y={w * 0.12} w={w * 0.18} h={w * 0.14} c="#2A2E2A" z={0.03} shadow={false} rot={0.4} />}
  </group>
);

/** Cooper: the kit's Culprit silhouette (unsolved = stays dark) with a white collar + thin tie. */
export const Cooper: React.FC<{ x: number; y?: number; s?: number; z?: number; rot?: number; bag?: boolean; p?: Partial<Pose> }> = ({
  x, y = 0, s = 1, z = 0, rot = 0, bag, p = {},
}) => (
  <group position={[x, y, z]} rotation={[0, 0, rot]} scale={[s, s, 1]}>
    <PaperShadow>
      <Culprit pose={pose(p)} holding={bag ? 'bag' : null} />
      <PaperCut pts={[[-0.42, 5.55], [0.42, 5.55], [0, 4.5]]} color="#C3CAD6" z={0.06} rough={0.005} shadow={false} seed="collar" />
      <PaperCut pts={[[-0.11, 5.45], [0.11, 5.45], [0.19, 4.0], [0, 3.7], [-0.19, 4.0]]} color="#05070F" z={0.07} rough={0.005} shadow={false} seed="tie" />
    </PaperShadow>
  </group>
);

/**
 * The Noxbit cat, paper edition (the thriller kit has no 3D engine cat).
 * Sitting, royal/midnight blue #1E3A8A, steel eyes that blink, tail flick on twos.
 * Origin on the surface it sits on; ~0.5 units tall at s = 1.
 */
export const PaperCat: React.FC<{ x: number; y: number; z?: number; s?: number; f: number; flip?: boolean }> = ({ x, y, z = 0.6, s = 1, f, flip }) => {
  const BLUE = '#1E3A8A';
  const blink = f % 84 < 4; // ~2.8 s cycle, 2 drawings shut
  const tail = Math.floor(f / 12) % 2 ? 0.25 : -0.05;
  const body: Pt[] = [[-0.2, 0], [0.2, 0], [0.22, 0.12], [0.16, 0.3], [0.06, 0.36], [-0.1, 0.34], [-0.2, 0.2]];
  return (
    <group position={[x, y, z]} scale={[flip ? -s : s, s, 1]}>
      <PaperShadow dx={0.03} dy={-0.03}>
        <group position={[-0.18, 0.04, -0.01]} rotation={[0, 0, tail]}>
          <PaperCut pts={[[0, 0], [-0.24, 0.06], [-0.34, 0.2], [-0.3, 0.24], [-0.2, 0.12], [0, 0.06]]} color={BLUE} rough={0.004} shadow={false} seed="cattail" />
        </group>
        <PaperCut pts={body} color={BLUE} rough={0.004} shadow={false} seed="catbody" />
        <Disc x={0.1} y={0.42} r={0.12} c={BLUE} z={0.01} />
        <PaperCut pts={[[0.0, 0.47], [0.03, 0.6], [0.08, 0.5]]} color={BLUE} z={0.01} rough={0.002} shadow={false} seed="earL" />
        <PaperCut pts={[[0.12, 0.51], [0.19, 0.6], [0.21, 0.47]]} color={BLUE} z={0.01} rough={0.002} shadow={false} seed="earR" />
      </PaperShadow>
      {blink ? (
        <>
          <Box x={0.06} y={0.43} w={0.05} h={0.01} c={NIGHT.moon} z={0.03} shadow={false} rough={0} />
          <Box x={0.15} y={0.43} w={0.05} h={0.01} c={NIGHT.moon} z={0.03} shadow={false} rough={0} />
        </>
      ) : (
        <>
          <Disc x={0.06} y={0.43} r={0.022} sy={1.4} c={NIGHT.moon} z={0.03} />
          <Disc x={0.15} y={0.43} r={0.022} sy={1.4} c={NIGHT.moon} z={0.03} />
        </>
      )}
    </group>
  );
};

/** Stepped storm-cloud bank (paper puffs over a flat base). */
export const StormCloud: React.FC<{ x: number; y: number; w: number; z: number; c: string; seed: string }> = ({ x, y, w, z, c, seed }) => {
  const pts = useMemo(() => {
    const n = Math.max(3, Math.round(w / 2.4));
    const r = w / n / 2;
    const out: Pt[] = [[x - w / 2, y - 1.2]];
    for (let i = 0; i < n; i++) {
      for (let k = 0; k <= 8; k++) {
        const a = Math.PI * (1 - k / 8);
        const bump = 0.7 + 0.5 * Math.abs(Math.sin((i + 1) * 12.9898 + w));
        out.push([x - w / 2 + r * (2 * i + 1) + Math.cos(a) * r, y + Math.sin(a) * r * bump]);
      }
    }
    out.push([x + w / 2, y - 1.2]);
    return out;
  }, [x, y, w]);
  return <PaperCut pts={pts} color={c} z={z} rough={0.03} seed={seed} />;
};
