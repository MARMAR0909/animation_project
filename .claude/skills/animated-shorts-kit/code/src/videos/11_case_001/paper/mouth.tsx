// MouthShape from the noxbit-animation-kit (Archivist.tsx); the Archivist himself is not in this Short.
import React from 'react';
import {Circle, Line} from './shapes';
import type {Mouth} from './types';

export const MouthShape: React.FC<{m: Mouth; cx: number; cy: number; w: number; color: string; z: number}> = ({m, cx, cy, w, color, z}) => {
  const h = w / 2;
  switch (m) {
    case 'open': return <Circle cx={cx} cy={cy + 1} r={h * 0.7} sy={0.8} color={color} z={z} />;
    case 'wide': return <Circle cx={cx} cy={cy + 1} r={h * 1.05} sy={0.55} color={color} z={z} />;
    case 'o': return <Circle cx={cx} cy={cy + 1} r={h * 0.6} sy={1.3} color={color} z={z} />;
    case 'crooked': return <Line x1={cx - h - 1} y1={cy + 1} x2={cx + h + 1} y2={cy - 2} width={2.5} color={color} z={z} />;
    case 'wavy': {
      const q = w / 4;
      return <>{[0, 1, 2, 3].map((i) => <Line key={i} x1={cx - h + i * q} y1={cy + (i % 2 ? -2 : 1)} x2={cx - h + (i + 1) * q} y2={cy + (i % 2 ? 1 : -2)} width={2.5} color={color} z={z} />)}</>;
    }
    default: return <Line x1={cx - h} y1={cy} x2={cx + h} y2={cy} width={2.5} color={color} z={z} />;
  }
};
