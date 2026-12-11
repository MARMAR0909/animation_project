import React, { useMemo } from 'react';
import { random } from 'remotion';
import { Mat } from '../lib/shapes';

// Endless archive: rows of shelving at two depths, so the camera push
// produces real parallax between the layers.

type Box = { x: number; y: number; w: number; h: number; color: string };

const Shelf: React.FC<{ x: number; z: number; seed: string; tone: number }> = ({ x, z, seed, tone }) => {
  const width = 3.4;
  const height = 12;
  const boxes = useMemo(() => {
    const out: Box[] = [];
    const colors = tone === 0 ? ['#2A3150', '#323B5E', '#262C47', '#3A3550'] : ['#1E2338', '#232944', '#1B2036'];
    for (let row = 0; row < 7; row++) {
      let cx = -width / 2 + 0.12;
      let i = 0;
      while (cx < width / 2 - 0.4) {
        const w = 0.28 + random(`${seed}-w-${row}-${i}`) * 0.4;
        const h = 0.9 + random(`${seed}-h-${row}-${i}`) * 0.45;
        if (random(`${seed}-gap-${row}-${i}`) > 0.12) {
          out.push({
            x: cx + w / 2,
            y: row * 1.7 + 0.25 + h / 2,
            w: w - 0.04,
            h,
            color: colors[Math.floor(random(`${seed}-c-${row}-${i}`) * colors.length)],
          });
        }
        cx += w;
        i++;
      }
    }
    return out;
  }, [seed, tone]);

  const frame = tone === 0 ? '#1B2238' : '#151A2E';
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, height / 2, -0.02]}>
        <planeGeometry args={[width, height]} />
        <Mat color={tone === 0 ? '#141a30' : '#10152a'} />
      </mesh>
      {Array.from({ length: 8 }).map((_, row) => (
        <mesh key={row} position={[0, row * 1.7 + 0.18, 0.01]}>
          <planeGeometry args={[width, 0.12]} />
          <Mat color={frame} />
        </mesh>
      ))}
      {[-width / 2, width / 2].map((sx, i) => (
        <mesh key={i} position={[sx, height / 2, 0.015]}>
          <planeGeometry args={[0.14, height]} />
          <Mat color={frame} />
        </mesh>
      ))}
      {boxes.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, 0]}>
          <planeGeometry args={[b.w, b.h]} />
          <Mat color={b.color} />
        </mesh>
      ))}
    </group>
  );
};

export const Archive: React.FC = () => (
  <group>
    {/* back wall */}
    <mesh position={[0, 10, -16]}>
      <planeGeometry args={[80, 40]} />
      <Mat color="#0D1123" flat />
    </mesh>
    {/* far shelves */}
    {[-9, -5.2, -1.4, 2.4, 6.2, 10].map((x, i) => (
      <Shelf key={`f${i}`} x={x} z={-10} seed={`far${i}`} tone={1} />
    ))}
    {/* near shelves, with an aisle behind the Archivist */}
    {[-6.4, -2.8, 2.8, 6.4].map((x, i) => (
      <Shelf key={`n${i}`} x={x} z={-4} seed={`near${i}`} tone={0} />
    ))}
    {/* Open Files cabinet, with the drawer he never opens */}
    <OpenFiles x={5.2} z={-1.6} />
    {/* floor */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]}>
      <planeGeometry args={[60, 40]} />
      <Mat color="#0E1222" />
    </mesh>
  </group>
);

const OpenFiles: React.FC<{ x: number; z: number }> = ({ x, z }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0.1, 2.1, -0.05]}><planeGeometry args={[3.2, 4.2]} /><meshBasicMaterial color="#06080F" /></mesh>
    <mesh position={[0, 2.2, 0]}><planeGeometry args={[3.2, 4.4]} /><Mat color="#232B47" /></mesh>
    <mesh position={[0, 4.38, 0.01]}><planeGeometry args={[3.2, 0.08]} /><Mat color="#8C96C8" flat /></mesh>
    {[3.4, 2.1, 0.8].map((y, i) => (
      <mesh key={i} position={[0, y, 0.01]}><planeGeometry args={[2.8, 1.15]} /><Mat color="#2B3456" /></mesh>
    ))}
    <mesh position={[0, 3.55, 0.02]}><planeGeometry args={[2, 0.45]} /><Mat color="#F2A93B" flat /></mesh>
    <mesh position={[0, 2.1, 0.02]}><planeGeometry args={[0.7, 0.14]} /><Mat color="#8A8F9E" /></mesh>
    {/* chained drawer */}
    <mesh position={[0, 0.8, 0.02]}><planeGeometry args={[2.6, 0.06]} /><Mat color="#8A8F9E" flat /></mesh>
    <mesh position={[0, 0.8, 0.03]}><planeGeometry args={[0.45, 0.4]} /><Mat color="#8A8F9E" /></mesh>
  </group>
);
