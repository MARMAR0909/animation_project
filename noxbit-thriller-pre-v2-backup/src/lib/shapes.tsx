import React, { createContext, useContext, useMemo } from 'react';
import * as THREE from 'three';
import { paperTexture } from './paper-texture';

// The character sheets were drawn in SVG units (160 x 350, feet at y = 350).
// These helpers let rigs reuse those exact numbers: 40 SVG px = 1 world unit.
export const S = 1 / 40;
export const X = (x: number) => (x - 80) * S;
export const Y = (y: number) => (350 - y) * S;

// 3-step toon ramp for MeshToonMaterial (stepped, hand-painted lighting).
const ramp = (() => {
  const data = new Uint8Array([90, 170, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
})();

/**
 * When set, every shape below renders as a flat silhouette in this colour.
 * <PaperShadow> uses it to draw the drop shadow a paper cut-out casts on the
 * layer behind it.
 */
export const SilhouetteCtx = createContext<string | null>(null);

type MatProps = { color: string; flat?: boolean; opacity?: number; additive?: boolean };

export const Mat: React.FC<MatProps> = ({ color, flat, opacity = 1, additive }) => {
  const sil = useContext(SilhouetteCtx);
  if (sil) {
    // glows and highlights cast no shadow
    if (additive || opacity < 0.5) return <meshBasicMaterial visible={false} />;
    return <meshBasicMaterial color={sil} />;
  }
  if (flat) {
    return (
      <meshBasicMaterial
        color={color}
        transparent={opacity < 1 || additive}
        opacity={opacity}
        blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending}
        depthWrite={!additive}
      />
    );
  }
  return (
    <meshToonMaterial
      color={color}
      gradientMap={ramp}
      map={paperTexture}
      transparent={opacity < 1}
      opacity={opacity}
    />
  );
};

/** Draws its children twice: once as an offset dark silhouette (the paper's drop shadow), once normally. */
export const PaperShadow: React.FC<{
  children: React.ReactNode;
  dx?: number;
  dy?: number;
  color?: string;
}> = ({ children, dx = 0.09, dy = -0.09, color = '#06080F' }) => (
  <>
    <SilhouetteCtx.Provider value={color}>
      <group position={[dx, dy, -0.25]}>{children}</group>
    </SilhouetteCtx.Provider>
    {children}
  </>
);

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

type Common = { color: string; z?: number; flat?: boolean; opacity?: number; additive?: boolean };

/** Rectangle from SVG coords (x, y = top-left). */
export const Rect: React.FC<Common & { x: number; y: number; w: number; h: number; r?: number }> = ({
  x, y, w, h, r = 0, z = 0, ...m
}) => {
  const geo = useMemo(() => new THREE.ShapeGeometry(roundedRect(w * S, h * S, r * S), 8), [w, h, r]);
  return (
    <mesh geometry={geo} position={[X(x + w / 2), Y(y + h / 2), z]}>
      <Mat {...m} />
    </mesh>
  );
};

export const Poly: React.FC<Common & { pts: [number, number][] }> = ({ pts, z = 0, ...m }) => {
  const key = JSON.stringify(pts);
  const geo = useMemo(() => {
    const s = new THREE.Shape(pts.map(([px, py]) => new THREE.Vector2(X(px), Y(py))));
    return new THREE.ShapeGeometry(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <mesh geometry={geo} position={[0, 0, z]}>
      <Mat {...m} />
    </mesh>
  );
};

export const Circle: React.FC<
  Common & { cx: number; cy: number; r: number; sx?: number; sy?: number; start?: number; length?: number }
> = ({ cx, cy, r, sx = 1, sy = 1, start = 0, length = Math.PI * 2, z = 0, ...m }) => (
  <mesh position={[X(cx), Y(cy), z]} scale={[sx, sy, 1]}>
    <circleGeometry args={[r * S, 40, start, length]} />
    <Mat {...m} />
  </mesh>
);

export const Ring: React.FC<Common & { cx: number; cy: number; r: number; width: number }> = ({
  cx, cy, r, width, z = 0, ...m
}) => (
  <mesh position={[X(cx), Y(cy), z]}>
    <ringGeometry args={[(r - width / 2) * S, (r + width / 2) * S, 40]} />
    <Mat {...m} />
  </mesh>
);

/** A stroke between two SVG points. */
export const Line: React.FC<Common & { x1: number; y1: number; x2: number; y2: number; width: number }> = ({
  x1, y1, x2, y2, width, z = 0, ...m
}) => {
  const dx = X(x2) - X(x1);
  const dy = Y(y2) - Y(y1);
  const len = Math.hypot(dx, dy);
  return (
    <mesh position={[(X(x1) + X(x2)) / 2, (Y(y1) + Y(y2)) / 2, z]} rotation={[0, 0, Math.atan2(dy, dx)]}>
      <planeGeometry args={[len + width * S, width * S]} />
      <Mat {...m} />
    </mesh>
  );
};

/** Rotates its children around an SVG point (a joint of the cut-out rig). */
export const Pivot: React.FC<{ px: number; py: number; rot: number; children: React.ReactNode }> = ({
  px, py, rot, children,
}) => (
  <group position={[X(px), Y(py), 0]} rotation={[0, 0, rot]}>
    <group position={[-X(px), -Y(py), 0]}>{children}</group>
  </group>
);

/** A rim-light copy behind a shape: same shape, nudged up-right, in the rim colour. */
export const RIM = '#8C96C8';
