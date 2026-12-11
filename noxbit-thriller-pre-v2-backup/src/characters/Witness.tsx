import React from 'react';
import { Rect, Circle, Line, Pivot, RIM, S } from '../lib/shapes';
import { MouthShape } from './Archivist';
import { Pose } from './types';

// Bystanders and victims. Rounded squares, the biggest eyes in the cast.
// Same 200 x 380 box as the cast sheet (centre x = 100, floor y = 364).

const C = {
  body: '#5E7F7A', stripe: '#557370', skin: '#E0C4A8', hair: '#7A4E3A',
  legs: '#323B63', eye: '#F4F1E8', pupil: '#12172B', cheek: '#D9917A', shadow: '#0B0E1A',
};

export const Witness: React.FC<{ pose: Pose; body?: string; hair?: string; skin?: string; cheek?: string | null; stripe?: string }> = ({
  pose: p, body = C.body, hair = C.hair, skin = C.skin, cheek = C.cheek, stripe = C.stripe,
}) => (
  <group position={[-20 * S, 14 * S, 0]}>
    <Circle cx={100} cy={364} r={46} sy={0.12} color={C.shadow} flat z={0.001} />
    <Pivot px={100} py={360} rot={p.lean}>
      <Rect x={86} y={326} w={12} h={36} r={5} color={C.legs} z={0} />
      <Rect x={104.5} y={325} w={12} h={36} r={5} color={RIM} flat z={-0.001} />
      <Rect x={102} y={326} w={12} h={36} r={5} color={C.legs} z={0} />

      <Pivot px={57} py={240} rot={p.armL}>
        <Rect x={48} y={236} w={18} h={72} r={9} color={stripe} z={0.015} />
        <Circle cx={57} cy={310} r={8} color={skin} z={0.02} />
      </Pivot>

      <Rect x={64.5} y={227} w={76} h={106} r={30} color={RIM} flat z={0.019} />
      <Rect x={62} y={228} w={76} h={106} r={30} color={body} z={0.02} />
      <Rect x={90} y={236} w={20} h={90} r={4} color={stripe} z={0.03} />

      <Pivot px={143} py={240} rot={p.armR}>
        <Rect x={136.5} y={235} w={18} h={72} r={9} color={RIM} flat z={0.039} />
        <Rect x={134} y={236} w={18} h={72} r={9} color={stripe} z={0.04} />
        <Circle cx={143} cy={310} r={8} color={skin} z={0.045} />
      </Pivot>

      <Pivot px={100} py={224} rot={p.headTilt}>
        <Rect x={60.5} y={137} w={84} h={84} r={34} color={RIM} flat z={0.059} />
        <Rect x={58} y={138} w={84} h={84} r={34} color={skin} z={0.06} />
        <Circle cx={102.5} cy={127} r={14} color={RIM} flat z={0.061} />
        <Circle cx={100} cy={128} r={14} color={hair} z={0.062} />
        <Rect x={58.5} y={131} w={88} h={32} r={16} color={RIM} flat z={0.063} />
        <Rect x={56} y={132} w={88} h={32} r={16} color={hair} z={0.064} />

        {p.brows > 0 && (
          <>
            <Line x1={72} y1={167 - 4 * p.brows} x2={92} y2={164 - 4 * p.brows} width={3} color={hair} z={0.07} />
            <Line x1={108} y1={164 - 4 * p.brows} x2={128} y2={167 - 4 * p.brows} width={3} color={hair} z={0.07} />
          </>
        )}

        {[84, 116].map((cx, i) => (
          <group key={i}>
            <Circle cx={cx} cy={184} r={13} color={C.eye} flat z={0.07} />
            {p.pupils > 0 && <Circle cx={cx} cy={184} r={p.pupilSize * 1.1 * p.pupils} color={C.pupil} flat z={0.075} />}
            {p.lids > 0 && <Circle cx={cx} cy={184} r={14} sy={p.lids} start={0} length={Math.PI} color={skin} z={0.08} />}
          </group>
        ))}
        {cheek && <Circle cx={72} cy={204} r={6} color={cheek} flat opacity={0.5} z={0.07} />}
        {cheek && <Circle cx={128} cy={204} r={6} color={cheek} flat opacity={0.5} z={0.07} />}
        {p.mouth === 'closed' ? (
          <>
            <Line x1={94} y1={208} x2={100} y2={211} width={2.5} color={hair} z={0.07} />
            <Line x1={100} y1={211} x2={106} y2={208} width={2.5} color={hair} z={0.07} />
          </>
        ) : (
          <MouthShape m={p.mouth} cx={100} cy={209} w={14} color={hair} z={0.07} />
        )}
      </Pivot>
    </Pivot>
  </group>
);
