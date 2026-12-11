import React from 'react';
import { random, useCurrentFrame } from 'remotion';
import { Stage } from '../kit/Stage';
import { mouthAt, Word } from '../kit/voice';
import { onTwos, snap, between } from '../lib/anim';
import { PaperShadow } from '../lib/shapes';
import { Archivist } from '../characters/Archivist';
import { pose, EXPR, Pose } from '../characters/types';
import { Archive } from '../sets/Archive';
import { pushIn, pullBack, revealCut, HEIGHT, Framing, CameraProps } from '../kit/camera';
import { LANTERN } from './rules';

// THE ARCHIVIST AS HOST. Every thriller Short opens and closes here: the dark
// Archive, the Archivist holding the amber lantern (the only light in the room).
// The camera uses the benchmark presets only.

export type HostMove = 'pushIn' | 'pullBack' | 'revealCut';

const A = { x: 0, height: HEIGHT.archivist };

const cam = (move: HostMove, framing: Framing): CameraProps =>
  move === 'pushIn' ? pushIn(A, framing) : move === 'pullBack' ? pullBack(A, framing) : revealCut(A);

export const ArchiveHost: React.FC<{
  start: number; // absolute frame the shot starts at (for voice + flicker seeds)
  dur: number;
  words: Word[];
  move?: HostMove;
  framing?: Framing;
  expr?: Partial<Pose>;
  flickerAt?: number; // local frame: the lantern stutters for 10 frames
  dimFrom?: number; // local frame: the lantern starts to fade (story frays)
  dimTo?: number; // lantern level reached at the end of the shot
  lightOnAt?: number; // local frame the lantern clicks on (frame-0 hook)
  pupilsAt?: number; // local frame: pupils snap in (reveal)
}> = ({ start, dur, words, move = 'pushIn', framing = 'close', expr = EXPR.neutral, flickerAt, dimFrom, dimTo = 0.45, lightOnAt, pupilsAt }) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const t = (start + f) / 30;
  let lamp = 0.85 + random(`lantern-${Math.floor((start + frame) / 3)}`) * 0.3;
  if (lightOnAt !== undefined) lamp *= frame < lightOnAt ? 0.35 : 1;
  if (flickerAt !== undefined && between(frame, flickerAt, flickerAt + 10)) lamp = frame % 4 < 2 ? 0.08 : 0.4;
  if (dimFrom !== undefined && frame >= dimFrom) lamp *= 1 - (1 - dimTo) * Math.min(1, (frame - dimFrom) / Math.max(1, dur - dimFrom));
  const spoken = mouthAt(words, t);
  const pupils = pupilsAt === undefined ? expr.pupils ?? 0 : snap(f, [[pupilsAt, 0], [pupilsAt + 2, 1.25], [pupilsAt + 6, 1]], 2);
  const p = pose({
    ...expr,
    pupils,
    mouth: spoken === 'closed' ? expr.mouth ?? 'closed' : spoken,
    headTilt: snap(f, [[0, 0], [12, 0.05], [44, -0.03]]),
    armR: 0.55, // lantern held up to the face
    lamp,
  });
  return (
    <Stage dur={dur} {...cam(move, framing)} lamp={{ pos: [1.2, 2.5, 1.1], intensity: 22 * lamp, color: LANTERN }} ambient={0.8}>
      <pointLight position={[0.6, 5.6, 2.2]} color={LANTERN} intensity={7 * lamp} distance={0} decay={2} />
      <Archive />
      <PaperShadow>
        <Archivist pose={p} hold="raised" />
      </PaperShadow>
    </Stage>
  );
};
