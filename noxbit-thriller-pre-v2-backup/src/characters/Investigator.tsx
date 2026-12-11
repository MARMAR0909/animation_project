import React from 'react';
import { Rect, Poly, Circle, Line, Pivot, RIM, S } from '../lib/shapes';
import { MouthShape } from './Archivist';
import { Pose } from './types';

// Detectives, agents, reporters. Boxy squares, slit eyes, notebook in hand.
// Drawn in the cast sheet's 200 x 380 box (centre x = 100, floor y = 364);
// the outer group moves that box onto the rig origin.

const C = {
  coat: '#7A6A4F', lapel: '#66583F', belt: '#5A4C37', arm: '#706148',
  skin: '#C9A98A', hat: '#3A3226', legs: '#323B63', shoe: '#0E1222',
  eye: '#F4F1E8', pupil: '#12172B', mouth: '#6E5440', paper: '#E8DCC4', ink: '#A3ABC4', shadow: '#0B0E1A',
};

export const Investigator: React.FC<{ pose: Pose; coat?: string; skin?: string }> = ({ pose: p, coat = C.coat, skin = C.skin }) => (
  <group position={[-20 * S, 14 * S, 0]}>
    <Circle cx={100} cy={364} r={56} sy={0.12} color={C.shadow} flat z={0.001} />
    <Pivot px={100} py={360} rot={p.lean}>
      <Rect x={80} y={314} w={14} h={44} color={C.legs} z={0} />
      <Rect x={108.5} y={313} w={14} h={44} color={RIM} flat z={-0.001} />
      <Rect x={106} y={314} w={14} h={44} color={C.legs} z={0} />
      <Rect x={74} y={352} w={24} h={10} r={3} color={C.shoe} z={0.01} />
      <Rect x={102} y={352} w={24} h={10} r={3} color={C.shoe} z={0.01} />

      <Rect x={60.5} y={167} w={84} h={152} r={4} color={RIM} flat z={0.019} />
      <Rect x={58} y={168} w={84} h={152} r={4} color={coat} z={0.02} />
      <Poly pts={[[72, 168], [100, 206], [128, 168]]} color={C.lapel} z={0.03} />
      <Rect x={58} y={252} w={84} h={8} color={C.belt} z={0.03} />
      <Circle cx={92} cy={222} r={3} color={C.belt} z={0.03} />
      <Circle cx={92} cy={238} r={3} color={C.belt} z={0.03} />

      {/* notebook arm */}
      <Pivot px={51} py={178} rot={p.armL}>
        <Rect x={42} y={174} w={18} h={112} r={6} color={C.arm} z={0.04} />
        <Rect x={34} y={280} w={24} h={30} r={2} color={C.paper} z={0.045} />
        <Line x1={38} y1={288} x2={54} y2={288} width={1.5} color={C.ink} flat z={0.046} />
        <Line x1={38} y1={294} x2={54} y2={294} width={1.5} color={C.ink} flat z={0.046} />
        <Circle cx={51} cy={292} r={8} color={skin} z={0.05} />
      </Pivot>

      <Pivot px={149} py={178} rot={p.armR}>
        <Rect x={142.5} y={173} w={18} h={112} r={6} color={RIM} flat z={0.039} />
        <Rect x={140} y={174} w={18} h={112} r={6} color={C.arm} z={0.04} />
        <Circle cx={149} cy={290} r={8} color={skin} z={0.05} />
      </Pivot>

      <Pivot px={100} py={170} rot={p.headTilt}>
        <Rect x={68.5} y={97} w={68} h={72} r={8} color={RIM} flat z={0.059} />
        <Rect x={66} y={98} w={68} h={72} r={8} color={skin} z={0.06} />
        <Rect x={70.5} y={69} w={64} h={32} r={4} color={RIM} flat z={0.064} />
        <Rect x={68} y={70} w={64} h={32} r={4} color={C.hat} z={0.065} />
        <Rect x={68} y={92} w={64} h={6} color={C.belt} z={0.066} />
        <Rect x={54.5} y={97} w={96} h={8} r={3} color={RIM} flat z={0.067} />
        <Rect x={52} y={98} w={96} h={8} r={3} color={C.hat} z={0.068} />

        {/* stern brows; raised on big reactions */}
        <Rect x={76} y={114 - 5 * p.brows} w={20} h={4} color={C.hat} z={0.07} />
        <Rect x={104} y={114 - 5 * p.brows} w={20} h={4} color={C.hat} z={0.07} />

        {[86, 114].map((cx, i) => (
          <group key={i}>
            <Rect x={cx - 8} y={122 - 2 * p.brows} w={16} h={9 + 3 * p.brows} r={2} color={C.eye} flat z={0.07} />
            {p.pupils > 0 && (
              <Circle cx={cx} cy={126.5} r={Math.min(4, p.pupilSize * 0.8) * p.pupils} color={C.pupil} flat z={0.075} />
            )}
            {p.lids > 0 && <Rect x={cx - 9} y={121} w={18} h={5 * p.lids} color={skin} z={0.08} />}
          </group>
        ))}
        <MouthShape m={p.mouth} cx={100} cy={152} w={20} color={C.mouth} z={0.07} />
      </Pivot>
    </Pivot>
  </group>
);
