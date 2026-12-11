import React from 'react';
import { Poly, Circle, Pivot, RIM, S } from '../lib/shapes';
import { Pose } from './types';

// Hidden in silhouette until the file names who did it. Only the eyes show.
// pupils > 0 = the moment the truth comes out. mouth 'wide' = a thin white
// grin, for Unverified (fiction) files only.
// Same 200 x 380 box as the cast sheet (centre x = 100, floor y = 364).

const shift = (pts: [number, number][], dx = 2.5, dy = -1): [number, number][] =>
  pts.map(([x, y]) => [x + dx, y + dy]);

const COAT: [number, number][] = [[100, 120], [156, 362], [44, 362]];
const HOOD: [number, number][] = [[100, 44], [140, 142], [60, 142]];

export const Culprit: React.FC<{ pose: Pose; holding?: 'bag' | null }> = ({ pose: p, holding = null }) => (
  <group position={[-20 * S, 14 * S, 0]}>
    <Circle cx={100} cy={364} r={60} sy={0.12} color="#05070F" flat z={0.001} />
    <Pivot px={100} py={362} rot={p.lean}>
      <Poly pts={shift(COAT)} color={RIM} flat z={0.009} />
      <Poly pts={COAT} color="#0B0E1A" z={0.01} />
      <Pivot px={66} py={286} rot={p.armL}>
        <Poly pts={[[66, 286], [54, 312], [76, 306]]} color="#1E2340" z={0.02} />
      </Pivot>
      {holding === 'bag' && (
        <Pivot px={134} py={250} rot={p.armR}>
          <Poly pts={[[132, 250], [148, 292], [140, 294]]} color="#1E2340" z={0.02} />
          <Circle cx={150} cy={312} r={20} sx={1.1} color="#F2A93B" z={0.025} />
        </Pivot>
      )}
      <Pivot px={100} py={142} rot={p.headTilt}>
        <Poly pts={shift(HOOD)} color={RIM} flat z={0.029} />
        <Poly pts={HOOD} color="#0F1327" z={0.03} />
        <Poly pts={[[100, 82], [126, 138], [74, 138]]} color="#05070F" z={0.04} />
        <Poly pts={[[80, 108 - 3 * p.brows], [96, 116], [80, 120]]} color="#F4F1E8" flat z={0.05} />
        <Poly pts={[[120, 108 - 3 * p.brows], [104, 116], [120, 120]]} color="#F4F1E8" flat z={0.05} />
        {p.pupils > 0 && (
          <>
            <Circle cx={85} cy={115} r={Math.min(3, p.pupilSize * 0.6) * p.pupils} color="#12172B" flat z={0.055} />
            <Circle cx={115} cy={115} r={Math.min(3, p.pupilSize * 0.6) * p.pupils} color="#12172B" flat z={0.055} />
          </>
        )}
        {p.mouth === 'wide' && (
          <Poly pts={[[84, 126], [100, 131], [116, 126], [100, 129]]} color="#F4F1E8" flat z={0.05} />
        )}
      </Pivot>
    </Pivot>
  </group>
);
