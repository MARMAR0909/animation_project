import React from 'react';
import { Rect, Poly, Circle, Ring, Line, Pivot, RIM } from '../lib/shapes';
import { Pose, Mouth } from './types';

// The narrator. Tall rectangles, face in shadow, glasses + lamp carry him.
// Drawn in the sheet's SVG units (160 wide, feet at y = 350).

const C = {
  coat: '#4A5788', coatDark: '#323B63', collar: '#3C4775', arm: '#424E7E',
  hand: '#8E7F86', shoe: '#0E1222', neck: '#3E3A4C', head: '#5A556C',
  hair: '#1E2236', lens: '#F4F1E8', amber: '#F2A93B', mouth: '#2A2638',
  pole: '#8A8F9E', pupil: '#12172B', shadow: '#0B0E1A',
};

const L = { x: 68, y: 64 };
const R = { x: 92, y: 64 };

export const MouthShape: React.FC<{ m: Mouth; cx: number; cy: number; w: number; color: string; z: number }> = ({
  m, cx, cy, w, color, z,
}) => {
  const h = w / 2;
  switch (m) {
    case 'open':
      return <Circle cx={cx} cy={cy + 1} r={h * 0.7} sy={0.8} color={color} z={z} />;
    case 'wide':
      return <Circle cx={cx} cy={cy + 1} r={h * 1.05} sy={0.55} color={color} z={z} />;
    case 'o':
      return <Circle cx={cx} cy={cy + 1} r={h * 0.6} sy={1.3} color={color} z={z} />;
    case 'crooked':
      return <Line x1={cx - h - 1} y1={cy + 1} x2={cx + h + 1} y2={cy - 2} width={2.5} color={color} z={z} />;
    case 'wavy': {
      const q = w / 4;
      return (
        <>
          {[0, 1, 2, 3].map((i) => (
            <Line key={i} x1={cx - h + i * q} y1={cy + (i % 2 ? -2 : 1)} x2={cx - h + (i + 1) * q} y2={cy + (i % 2 ? 1 : -2)} width={2.5} color={color} z={z} />
          ))}
        </>
      );
    }
    default:
      return <Line x1={cx - h} y1={cy} x2={cx + h} y2={cy} width={2.5} color={color} z={z} />;
  }
};

/** The lantern held up under the chin (thriller host pose): stays in frame in close-ups. */
const RaisedLantern: React.FC<{ lamp: number }> = ({ lamp }) => (
  <group>
    <Line x1={119} y1={122} x2={126} y2={186} width={14} color={RIM} flat z={0.049} />
    <Line x1={119} y1={122} x2={124} y2={186} width={14} color={C.arm} z={0.05} />
    <Line x1={124} y1={186} x2={110} y2={124} width={13} color={C.arm} z={0.052} />
    <Circle cx={110} cy={122} r={7} color={C.hand} z={0.06} />
    <Line x1={110} y1={126} x2={110} y2={131} width={2} color={C.pole} flat z={0.055} />
    <Poly pts={[[100, 131], [120, 131], [117, 145], [103, 145]]} color={C.amber} flat z={0.065} />
    <Line x1={101} y1={131} x2={119} y2={131} width={2.5} color={C.hair} flat z={0.066} />
    <Circle cx={110} cy={139} r={22 * (0.8 + 0.4 * lamp)} color={C.amber} flat additive opacity={0.24 * lamp} z={0.07} />
    <Circle cx={110} cy={139} r={58 * (0.8 + 0.4 * lamp)} color={C.amber} flat additive opacity={0.08 * lamp} z={0.07} />
  </group>
);

export const Archivist: React.FC<{ pose: Pose; halo?: boolean; hold?: 'side' | 'raised' }> = ({ pose: p, halo = true, hold = 'side' }) => (
  <group>
    {halo &&
      [200, 170, 140, 115, 95, 78].map((r, i) => (
        <Circle key={i} cx={80} cy={165} r={r} sy={1.3} color="#6C7BB8" flat additive opacity={0.03} z={-0.6 - i * 0.001} />
      ))}
    <Circle cx={80} cy={349} r={50} sy={0.14} color={C.shadow} flat z={0.001} />

    <Pivot px={80} py={345} rot={p.lean}>
      <Rect x={62} y={280} w={12} h={64} color={C.coatDark} z={0} />
      <Rect x={88.5} y={279} w={12} h={64} color={RIM} flat z={-0.001} />
      <Rect x={86} y={280} w={12} h={64} color={C.coatDark} z={0} />
      <Rect x={56} y={340} w={22} h={10} r={3} color={C.shoe} z={0.01} />
      <Rect x={82} y={340} w={22} h={10} r={3} color={C.shoe} z={0.01} />

      <Pivot px={41} py={122} rot={p.armL}>
        <Rect x={34} y={116} w={14} h={122} r={6} color={C.arm} z={0.015} />
        <Circle cx={41} cy={242} r={7} color={C.hand} z={0.02} />
      </Pivot>

      <Rect x={48.5} y={107} w={68} h={182} r={6} color={RIM} flat z={0.019} />
      <Rect x={46} y={108} w={68} h={182} r={6} color={C.coat} z={0.02} />
      <Line x1={80} y1={150} x2={80} y2={288} width={3} color={C.coatDark} z={0.03} />
      <Poly pts={[[50, 108], [80, 150], [110, 108]]} color={C.collar} z={0.035} />

      {hold === 'raised' ? <RaisedLantern lamp={p.lamp} /> : <Pivot px={119} py={122} rot={p.armR}>
        <Rect x={114.5} y={115} w={14} h={122} r={6} color={RIM} flat z={0.049} />
        <Rect x={112} y={116} w={14} h={122} r={6} color={C.arm} z={0.05} />
        <Circle cx={119} cy={242} r={7} color={C.hand} z={0.06} />
        <Line x1={119} y1={246} x2={119} y2={264} width={2} color={C.pole} flat z={0.055} />
        <Poly pts={[[108, 264], [130, 264], [126, 278], [112, 278]]} color={C.amber} flat z={0.065} />
        <Circle cx={119} cy={282} r={24 * (0.8 + 0.4 * p.lamp)} color={C.amber} flat additive opacity={0.22 * p.lamp} z={0.07} />
        <Circle cx={119} cy={282} r={60 * (0.8 + 0.4 * p.lamp)} color={C.amber} flat additive opacity={0.07 * p.lamp} z={0.07} />
      </Pivot>}

      <Rect x={72} y={96} w={16} h={16} color={C.neck} z={0.03} />
      <Pivot px={80} py={104} rot={p.headTilt}>
        <Rect x={54.5} y={29} w={56} h={74} r={14} color={RIM} flat z={0.079} />
        <Rect x={52} y={30} w={56} h={74} r={14} color={C.head} z={0.08} />
        <Rect x={52.5} y={20.5} w={60} h={22} r={10} color={RIM} flat z={0.085} />
        <Rect x={50} y={22} w={60} h={22} r={10} color={C.hair} z={0.09} />

        {p.brows > 0 && (
          <>
            <Line x1={58} y1={48 - 4 * p.brows} x2={75} y2={44 - 4 * p.brows} width={3} color={C.hair} z={0.095} />
            <Line x1={85} y1={44 - 4 * p.brows} x2={102} y2={48 - 4 * p.brows} width={3} color={C.hair} z={0.095} />
          </>
        )}

        {[L, R].map((e, i) => (
          <group key={i}>
            <Circle cx={e.x} cy={e.y} r={11} color={C.lens} flat z={0.1} />
            <Ring cx={e.x} cy={e.y} r={11} width={3} color={C.hair} flat z={0.11} />
            {p.pupils > 0 && <Circle cx={e.x} cy={e.y} r={p.pupilSize * p.pupils} color={C.pupil} flat z={0.12} />}
            {p.lids > 0 && (
              <Circle cx={e.x} cy={e.y} r={12.5} sy={p.lids} start={0} length={Math.PI} color={C.head} z={0.13} />
            )}
            {p.glint !== null && (
              <Line x1={e.x - 3 + p.glint} y1={e.y + 5} x2={e.x + 3 + p.glint} y2={e.y - 5} width={2.5} color={C.amber} flat opacity={0.85} z={0.125} />
            )}
          </group>
        ))}
        <Line x1={79} y1={64} x2={81} y2={64} width={3} color={C.hair} flat z={0.11} />
        <MouthShape m={p.mouth} cx={80} cy={88} w={12} color={C.mouth} z={0.1} />
      </Pivot>
    </Pivot>
  </group>
);
