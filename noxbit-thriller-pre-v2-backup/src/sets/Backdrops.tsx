import React from 'react';
import * as THREE from 'three';
import { random } from 'remotion';
import { Mat } from '../lib/shapes';
import { PaperCut, ridge } from '../lib/paper';
import { Era, PALETTES, CLUE } from './palettes';

// Reconstruction backdrops, built from torn paper layers at three depths so
// camera moves give parallax. Characters stand at z = 0 with feet at y = 0.
// Every backdrop takes an `era` palette; amber is reserved for clueWindow etc.

const lerp = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

/** Sky as stepped paper bands (banding is part of the paper look). */
const SkyBands: React.FC<{ top: string; bottom: string; z?: number }> = ({ top, bottom, z = -14 }) => (
  <group>
    {Array.from({ length: 6 }).map((_, i) => (
      <mesh key={i} position={[0, 22 - i * 4.2, z]}>
        <planeGeometry args={[90, 4.4]} />
        <Mat color={lerp(top, bottom, i / 5)} flat />
      </mesh>
    ))}
  </group>
);

const Moon: React.FC<{ x: number; y: number; z: number; color: string }> = ({ x, y, z, color }) => (
  <group>
    <mesh position={[x + 0.15, y - 0.15, z - 0.02]}>
      <circleGeometry args={[1.6, 40]} />
      <meshBasicMaterial color="#05060A" transparent opacity={0.6} />
    </mesh>
    <mesh position={[x, y, z]}>
      <circleGeometry args={[1.6, 40]} />
      <Mat color={color} flat />
    </mesh>
  </group>
);

const Cloud: React.FC<{ x: number; y: number; w: number; z: number; color: string; seed: string }> = ({ x, y, w, z, color, seed }) => {
  const top = ridge(x - w / 2, x + w / 2, y, 0.9, Math.max(3, Math.round(w / 1.4)), y - 0.8, seed);
  return <PaperCut pts={top} color={color} z={z} rough={0.05} seed={seed} />;
};

/** Open sky with clouds, a moon and two ridges of land. Planes, cliffs, rooftops. */
export const SkyBackdrop: React.FC<{ era: Era; moon?: boolean }> = ({ era, moon = true }) => {
  const p = PALETTES[era];
  return (
    <group>
      <SkyBands top={p.skyTop} bottom={p.skyBottom} />
      {moon && <Moon x={5} y={10.5} z={-13} color={p.light} />}
      <Cloud x={-7} y={14} w={10} z={-12} color={p.far} seed="c1" />
      <Cloud x={8} y={11.5} w={9} z={-11.5} color={p.far} seed="c2" />
      <Cloud x={0} y={17} w={14} z={-12.5} color={lerp(p.far, p.skyTop, 0.4)} seed="c3" />
      <PaperCut pts={ridge(-40, 40, -1, 3, 18, -12, 'farRidge')} color={p.mid} z={-10} rough={0.06} seed="fr" />
      <PaperCut pts={ridge(-40, 40, -3, 2, 26, -14, 'nearRidge')} color={p.near} z={-6} rough={0.06} seed="nr" />
    </group>
  );
};

/** Night street: a row of buildings with lit windows, pavement in front. */
export const StreetBackdrop: React.FC<{ era: Era; clueWindow?: number }> = ({ era, clueWindow = -1 }) => {
  const p = PALETTES[era];
  const buildings = Array.from({ length: 9 }).map((_, i) => {
    const w = 3 + random(`bw${i}`) * 2.5;
    const h = 6 + random(`bh${i}`) * 8;
    return { w, h, i };
  });
  let cx = -22;
  return (
    <group>
      <SkyBands top={p.skyTop} bottom={p.skyBottom} />
      <PaperCut pts={ridge(-40, 40, 4, 3, 30, -2, 'skyline')} color={lerp(p.far, p.skyTop, 0.3)} z={-12} rough={0.03} seed="sk" />
      {buildings.map(({ w, h, i }) => {
        const x = cx + w / 2;
        cx += w + 0.25;
        const cols = Math.max(2, Math.floor(w / 1.1));
        const rows = Math.floor(h / 1.6);
        return (
          <group key={i}>
            <PaperCut pts={[[x - w / 2, -0.5], [x + w / 2, -0.5], [x + w / 2, h], [x - w / 2, h]]} color={i % 2 ? p.mid : p.wall} z={-6} rough={0.02} seed={`b${i}`} />
            {Array.from({ length: rows * cols }).map((_, k) => {
              const r = Math.floor(k / cols);
              const c = k % cols;
              const lit = random(`win${i}-${k}`) > 0.62;
              const isClue = i === clueWindow && k === cols + 1;
              if (!lit && !isClue) return null;
              return (
                <mesh key={k} position={[x - w / 2 + (c + 0.5) * (w / cols), h - 1 - r * 1.6, -5.95]}>
                  <planeGeometry args={[0.45, 0.7]} />
                  <Mat color={isClue ? CLUE : p.light} flat opacity={isClue ? 1 : 0.85} />
                </mesh>
              );
            })}
          </group>
        );
      })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]}>
        <planeGeometry args={[80, 12]} />
        <Mat color={p.floor} />
      </mesh>
      <PaperCut pts={[[-40, -0.6], [40, -0.6], [40, 0.05], [-40, 0.05]]} color={p.trim} z={-5.5} rough={0.01} shadow={false} seed="kerb" />
    </group>
  );
};

/** A room: wall, wainscot, a window onto the night, a door and a table. */
export const InteriorBackdrop: React.FC<{ era: Era; clueOnTable?: boolean }> = ({ era, clueOnTable = false }) => {
  const p = PALETTES[era];
  return (
    <group>
      <mesh position={[0, 8, -5]}>
        <planeGeometry args={[60, 24]} />
        <Mat color={p.wall} />
      </mesh>
      <PaperCut pts={[[-30, -0.2], [30, -0.2], [30, 3], [-30, 3]]} color={p.trim} z={-4.9} rough={0.015} seed="wain" />
      {/* window */}
      <group position={[-5, 7.5, -4.95]}>
        <mesh position={[0, 0, -0.02]}><planeGeometry args={[4.6, 5.6]} /><Mat color={p.trim} /></mesh>
        <mesh position={[0, 0, 0]}><planeGeometry args={[4, 5]} /><Mat color={p.skyBottom} flat /></mesh>
        <mesh position={[0.9, 1.2, 0.01]}><circleGeometry args={[0.6, 30]} /><Mat color={p.light} flat /></mesh>
        <mesh position={[0, 0, 0.02]}><planeGeometry args={[0.18, 5]} /><Mat color={p.trim} /></mesh>
        <mesh position={[0, 0, 0.02]}><planeGeometry args={[4, 0.18]} /><Mat color={p.trim} /></mesh>
      </group>
      {/* door */}
      <PaperCut pts={[[4, 0], [7, 0], [7, 6.4], [4, 6.4]]} color={p.mid} z={-4.9} rough={0.015} seed="door" />
      <mesh position={[6.5, 3.2, -4.85]}><circleGeometry args={[0.14, 16]} /><Mat color={p.light} /></mesh>
      {/* table */}
      <PaperCut pts={[[-9.5, 2.6], [-3.5, 2.6], [-3.5, 3], [-9.5, 3]]} color={p.trim} z={-2} rough={0.01} seed="tt" />
      <PaperCut pts={[[-9.2, 0], [-8.8, 0], [-8.8, 2.6], [-9.2, 2.6]]} color={p.trim} z={-2.01} rough={0.01} seed="tl" />
      <PaperCut pts={[[-4.2, 0], [-3.8, 0], [-3.8, 2.6], [-4.2, 2.6]]} color={p.trim} z={-2.01} rough={0.01} seed="tr" />
      {clueOnTable && (
        <PaperCut pts={[[-7.2, 3], [-5.8, 3], [-6, 3.5], [-7, 3.5]]} color={CLUE} z={-1.98} rough={0.005} seed="clue" />
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[60, 14]} />
        <Mat color={p.floor} />
      </mesh>
    </group>
  );
};

/** Woods at night: three rows of paper tree lines. */
export const ForestBackdrop: React.FC<{ era: Era; moon?: boolean }> = ({ era, moon = true }) => {
  const p = PALETTES[era];
  return (
    <group>
      <SkyBands top={p.skyTop} bottom={p.skyBottom} />
      {moon && <Moon x={-5} y={11} z={-13} color={p.light} />}
      <PaperCut pts={ridge(-40, 40, 4, 5, 30, -6, 'trees1')} color={p.far} z={-11} rough={0.04} seed="t1" />
      <PaperCut pts={ridge(-40, 40, 1, 6, 24, -8, 'trees2')} color={p.mid} z={-8} rough={0.05} seed="t2" />
      <PaperCut pts={ridge(-40, 40, -1, 5, 20, -10, 'trees3')} color={p.near} z={-5} rough={0.06} seed="t3" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -2]}>
        <planeGeometry args={[80, 14]} />
        <Mat color={p.floor} />
      </mesh>
    </group>
  );
};
