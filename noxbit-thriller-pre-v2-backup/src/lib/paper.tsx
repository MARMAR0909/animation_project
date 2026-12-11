import React, { useMemo } from 'react';
import * as THREE from 'three';
import { random } from 'remotion';
import { Mat } from './shapes';

/**
 * A torn paper cut-out in WORLD units (not SVG units): a polygon whose edges
 * are subdivided and jittered so they look hand-cut, with a drop shadow on
 * the layer behind. Use for backdrops: hills, clouds, buildings, walls.
 *
 *   rough  – how ragged the edge is (0 = clean cut, 0.08 = torn)
 *   step   – edge subdivision length
 */
export const PaperCut: React.FC<{
  pts: [number, number][];
  color: string;
  z?: number;
  rough?: number;
  step?: number;
  seed?: string;
  shadow?: boolean;
  shadowColor?: string;
}> = ({ pts, color, z = 0, rough = 0.04, step = 0.22, seed = 'cut', shadow = true, shadowColor = '#06080F' }) => {
  const key = JSON.stringify(pts) + rough + step + seed;
  const geo = useMemo(() => {
    const out: THREE.Vector2[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      const len = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.round(len / step));
      const nx = -(by - ay) / (len || 1);
      const ny = (bx - ax) / (len || 1);
      for (let k = 0; k < n; k++) {
        const t = k / n;
        const j = k === 0 ? 0 : (random(`${seed}-${i}-${k}`) - 0.5) * 2 * rough;
        out.push(new THREE.Vector2(ax + (bx - ax) * t + nx * j, ay + (by - ay) * t + ny * j));
      }
    }
    return new THREE.ShapeGeometry(new THREE.Shape(out));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <group>
      {shadow && (
        <mesh geometry={geo} position={[0.1, -0.1, z - 0.02]}>
          <meshBasicMaterial color={shadowColor} transparent opacity={0.7} depthWrite={false} />
        </mesh>
      )}
      <mesh geometry={geo} position={[0, 0, z]}>
        <Mat color={color} />
      </mesh>
    </group>
  );
};

/** A zig-zag ridge (hills, tree lines, grass) spanning x0..x1, filled down to yBottom. */
export function ridge(
  x0: number, x1: number, yBase: number, amp: number, teeth: number, yBottom: number, seed: string,
): [number, number][] {
  const pts: [number, number][] = [[x0, yBottom]];
  for (let i = 0; i <= teeth * 2; i++) {
    const x = x0 + ((x1 - x0) * i) / (teeth * 2);
    const up = i % 2 === 1;
    const y = yBase + (up ? amp * (0.6 + 0.6 * random(`${seed}-${i}`)) : amp * 0.1 * random(`${seed}-d${i}`));
    pts.push([x, y]);
  }
  pts.push([x1, yBottom]);
  return pts;
}
