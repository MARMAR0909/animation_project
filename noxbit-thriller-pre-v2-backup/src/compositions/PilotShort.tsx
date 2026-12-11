import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Stage } from '../kit/Stage';
import { CaseFile } from '../kit/CaseFile';
import { Captions } from '../kit/Captions';
import { Grain, Vignette, Rain, CaseTag } from '../kit/Overlays';
import { Timing, mouthAt } from '../kit/voice';
import { onTwos, snap, between } from '../lib/anim';
import { PaperShadow } from '../lib/shapes';
import { PaperCut } from '../lib/paper';
import { Archivist } from '../characters/Archivist';
import { Investigator } from '../characters/Investigator';
import { Witness } from '../characters/Witness';
import { Culprit } from '../characters/Culprit';
import { pose, EXPR } from '../characters/types';
import { Archive } from '../sets/Archive';
import { SkyBackdrop, StreetBackdrop, InteriorBackdrop, ForestBackdrop } from '../sets/Backdrops';
import timingJson from '../../public/voice/case-001-pilot.json';

// PILOT SHORT – "Case 001: The man who jumped" (vertical 1080 x 1920, ~51 s)
// A template: every shot is a Sequence placed on the narration's word times,
// so re-timing to a real voiceover only means replacing the timing JSON.
// Narration audio: drop your recording in public/voice/ and enable <Audio>
// below. Until then, captions run from the rough timing file.

const timing = timingJson as Timing;
const W = timing.words;
const FPS = 30;
const at = (i: number) => Math.round(W[i].start * FPS); // frame where word i starts
const END_VOICE = Math.round(W[W.length - 1].end * FPS);
export const PILOT_DURATION = END_VOICE + 60;

const lampFlicker = (frame: number) => 0.85 + random(`lamp-${Math.floor(frame / 3)}`) * 0.3;

/** The Archivist in the Archive, speaking (mouth follows the narration). */
const ArchiveShot: React.FC<{ start: number; dur: number; close?: boolean; expr?: Partial<typeof EXPR.neutral>; flickerAt?: number }> = ({
  start, dur, close = false, expr = EXPR.neutral, flickerAt,
}) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const t = (start + f) / FPS;
  let lamp = lampFlicker(start + frame);
  if (flickerAt !== undefined && between(frame, flickerAt, flickerAt + 10)) lamp = frame % 4 < 2 ? 0.08 : 0.4;
  const p = pose({
    ...expr,
    mouth: mouthAt(W, t) === 'closed' ? expr.mouth ?? 'closed' : mouthAt(W, t),
    headTilt: snap(f, [[0, 0], [12, 0.06], [40, -0.03]]),
    armR: close ? 0.55 : snap(f, [[0, 0.2], [16, 0.5]]),
    lamp,
  });
  const cam = close
    ? { from: [0.35, 7.2, 8.4] as [number, number, number], to: [0.3, 7.1, 7.4] as [number, number, number], look: [0, 7.0, 0] as [number, number, number] }
    : { from: [0.4, 5.2, 21] as [number, number, number], to: [0.2, 5.6, 18] as [number, number, number], look: [0, 5.0, 0] as [number, number, number] };
  return (
    <Stage dur={dur} {...cam} lamp={{ pos: [1.2, 2.5, 1.1], intensity: 22 * lamp }}>
      <pointLight position={[0.6, 5.6, 2.2]} color="#F6B860" intensity={7 * lamp} distance={0} decay={2} />
      <Archive />
      <PaperShadow>
        <Archivist pose={p} />
      </PaperShadow>
    </Stage>
  );
};

/** Wraps a reconstruction shot with the rain, tag and paper overlays. */
const Recon: React.FC<{ children: React.ReactNode; rain?: boolean }> = ({ children, rain }) => (
  <AbsoluteFill>
    {children}
    {rain && <Rain />}
    <CaseTag text="CASE 001 · 1971" />
  </AbsoluteFill>
);

const StreetShot: React.FC<{ dur: number }> = ({ dur }) => {
  const f = onTwos(useCurrentFrame());
  return (
    <Recon>
      <Stage dur={dur} from={[-1.5, 5, 24]} to={[0.5, 5.2, 19]} look={[0, 4.6, 0]}>
        <StreetBackdrop era="1970s" />
        <group position={[0.4, 0, 0]}>
          <PaperShadow><Culprit pose={pose({ lean: snap(f, [[0, 0], [30, 0.03]]), headTilt: snap(f, [[0, 0], [60, -0.08]]) })} /></PaperShadow>
        </group>
      </Stage>
    </Recon>
  );
};

const CabinShot: React.FC<{ dur: number; bombAt: number }> = ({ dur, bombAt }) => {
  const f = onTwos(useCurrentFrame());
  const scared = f >= bombAt;
  return (
    <Recon>
      <Stage dur={dur} from={[0, 4.6, 30]} to={[0, 4.4, 26]} look={[0, 4.2, 0]} shake={0}>
        <InteriorBackdrop era="1970s" />
        <group position={[-2.6, 0, 0.3]}>
          <PaperShadow>
            <Witness pose={pose({ ...(scared ? EXPR.fear : EXPR.neutral), armR: snap(f, [[0, 0], [20, 0.5]]), lean: scared ? -0.05 : 0 })} body="#7A5B4A" hair="#3A2A20" />
          </PaperShadow>
        </group>
        <group position={[2.7, 0, 0]}>
          <PaperShadow><Culprit pose={pose({ headTilt: snap(f, [[0, 0], [24, -0.1]]), pupils: 0 })} /></PaperShadow>
        </group>
      </Stage>
    </Recon>
  );
};

const AgentShot: React.FC<{ dur: number }> = ({ dur }) => {
  const f = onTwos(useCurrentFrame());
  return (
    <Recon>
      <Stage dur={dur} from={[1.5, 5.6, 17]} to={[0.4, 5.4, 14]} look={[0, 5.0, 0]}>
        <StreetBackdrop era="1970s" />
        <PaperShadow>
          <Investigator pose={pose({ ...EXPR.suspicious, armL: snap(f, [[0, 0], [30, 0.25]]), headTilt: snap(f, [[0, 0], [50, 0.06]]) })} />
        </PaperShadow>
      </Stage>
    </Recon>
  );
};

/** A paper airliner cut-out crossing the sky. */
const PaperPlane: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <group position={[x, y, -3]} rotation={[0, 0, 0.12]} scale={1.3}>
    <PaperCut pts={[[-4, -0.5], [3.2, -0.5], [4, 0], [3.2, 0.5], [-4, 0.5]]} color="#C2AF8E" z={0} rough={0.02} seed="fuse" />
    <PaperCut pts={[[-3.8, 0.4], [-3, 0.4], [-3.6, 2], [-4.2, 2]]} color="#A8977A" z={-0.01} rough={0.02} seed="tail" />
    <PaperCut pts={[[-0.5, -0.2], [0.8, -0.2], [-1.2, -2], [-2, -2]]} color="#968468" z={0.01} rough={0.02} seed="wing" />
  </group>
);

const TakeoffShot: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const x = interpolate(f, [0, dur], [-14, 12]);
  const y = interpolate(f, [0, dur], [6, 12]);
  return (
    <Recon rain>
      <Stage dur={dur} from={[0, 6, 26]} to={[0, 8, 24]} look={[0, 8, 0]} lookTo={[0, 10, 0]}>
        <SkyBackdrop era="1970s" />
        <PaperPlane x={x} y={y} />
      </Stage>
    </Recon>
  );
};

const JumpShot: React.FC<{ dur: number; jumpAt: number }> = ({ dur, jumpAt }) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const fall = f < jumpAt ? 0 : interpolate(f, [jumpAt, jumpAt + 24], [0, 1], { extrapolateRight: 'clamp' });
  const y = 7.4 - fall * fall * 20;
  return (
    <Recon rain>
      <Stage dur={dur} from={[0, 10.5, 32]} to={[0, 8, 30]} look={[0, 10.5, 0]} lookTo={[0, 7, 0]} fog={[48, 110]}>
        <ForestBackdrop era="1970s" />
        {/* the plane's belly and the lowered rear stairs */}
        <PaperCut pts={[[-9, 16.4], [3, 16.4], [4.6, 15.2], [-9, 15.2]]} color="#C2AF8E" z={0.5} rough={0.02} seed="belly" />
        <PaperCut pts={[[-1.2, 15.4], [0.4, 15.4], [4.4, 7.2], [3, 7.0]]} color="#968468" z={0.4} rough={0.02} seed="stairs" />
        <group position={[2.6, y, 1]} rotation={[0, 0, fall * 0.6]} scale={0.8}>
          <PaperShadow><Culprit pose={pose({ armR: snap(f, [[0, 0], [20, -0.2]]) })} holding="bag" /></PaperShadow>
        </group>
      </Stage>
    </Recon>
  );
};

const MoneyShot: React.FC<{ dur: number; moneyAt: number }> = ({ dur, moneyAt }) => {
  const f = onTwos(useCurrentFrame());
  const found = f >= moneyAt;
  return (
    <Recon>
      <Stage dur={dur} from={[0.8, 4, 20]} to={[0.9, 3.4, 15.5]} look={[0.8, 3.2, 0]} lookTo={[0.9, 3.2, 0]}>
        <ForestBackdrop era="1970s" moon={false} />
        {/* river bank */}
        <PaperCut pts={[[-30, -0.3], [30, -0.3], [30, 0.9], [-30, 0.6]]} color="#3B4A52" z={-1.5} rough={0.05} seed="river" />
        <group position={[-0.4, 0, 0]}>
          <PaperShadow>
            <Witness pose={pose({ ...(found ? EXPR.reveal : EXPR.neutral), armR: snap(f, [[0, 0.3], [moneyAt, 0.9]]), lean: found ? -0.04 : 0.05 })} body="#6B6A3E" hair="#5A3A28" />
          </PaperShadow>
        </group>
        {found && (
          <PaperCut pts={[[1.6, 0.1], [3.2, 0.1], [3.1, 0.8], [1.7, 0.85]]} color="#F2A93B" z={0.5} rough={0.03} seed="bills" />
        )}
      </Stage>
    </Recon>
  );
};

export const PilotShort: React.FC = () => {
  const { fps } = useVideoConfig();
  // shot boundaries, from the narration
  const s = {
    hook: 34,
    street: at(2),
    ticket: at(15),
    cabin: at(20),
    agent: at(32),
    takeoff: at(46),
    jump: at(54),
    never: at(67),
    money: at(72),
    still: at(87),
    close: END_VOICE + 6,
    end: PILOT_DURATION,
  };
  const shots: [number, number, React.ReactNode][] = [
    [s.hook, s.street, <ArchiveShot start={s.hook} dur={s.street - s.hook} />],
    [s.street, s.ticket, <StreetShot dur={s.ticket - s.street} />],
    [s.ticket, s.cabin, <ArchiveShot start={s.ticket} dur={s.cabin - s.ticket} close />],
    [s.cabin, s.agent, <CabinShot dur={s.agent - s.cabin} bombAt={at(31) - s.cabin} />],
    [s.agent, s.takeoff, <AgentShot dur={s.takeoff - s.agent} />],
    [s.takeoff, s.jump, <TakeoffShot dur={s.jump - s.takeoff} />],
    [s.jump, s.never, <JumpShot dur={s.never - s.jump} jumpAt={at(66) - s.jump} />],
    [s.never, s.money, <ArchiveShot start={s.never} dur={s.money - s.never} close expr={EXPR.neutral} />],
    [s.money, s.still, <MoneyShot dur={s.still - s.money} moneyAt={at(86) - s.money} />],
    [s.still, s.close, <ArchiveShot start={s.still} dur={s.close - s.still} close expr={EXPR.deadpan} flickerAt={at(90) - s.still} />],
  ];

  return (
    <AbsoluteFill style={{ background: '#0D1123' }}>
      {/* sound bed */}
      <Audio src={staticFile('sfx/archive-drone.wav')} loop volume={0.35} />
      {/* <Audio src={staticFile('voice/case-001-pilot.wav')} /> */}

      <Sequence durationInFrames={s.hook + 2}>
        <CaseFile mode="open" caseNo="001" title="The man who jumped" />
      </Sequence>

      {shots.map(([a, b, node], i) => (
        <Sequence key={i} from={a} durationInFrames={b - a}>
          {node}
          {i > 0 && <Audio src={staticFile('sfx/whoosh.wav')} volume={0.25} />}
        </Sequence>
      ))}

      {/* sound cues on the story beats */}
      <Sequence from={s.hook}><Audio src={staticFile('sfx/lamp-click.wav')} volume={0.8} /></Sequence>
      <Sequence from={at(31) - 13}><Audio src={staticFile('sfx/reveal-stinger.wav')} volume={0.8} /></Sequence>
      <Sequence from={at(66) - 6} durationInFrames={fps * 2}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.6} /></Sequence>
      <Sequence from={at(86) - 13}><Audio src={staticFile('sfx/reveal-stinger.wav')} volume={0.7} /></Sequence>
      <Sequence from={at(90)}><Audio src={staticFile('sfx/lamp-flicker.wav')} volume={0.7} /></Sequence>
      <Sequence from={s.close + 26}><Audio src={staticFile('sfx/drawer-close.wav')} volume={0.9} /></Sequence>

      <Sequence from={s.close} durationInFrames={s.end - s.close}>
        <CaseFile mode="close" caseNo="001" title="The man who jumped" stamp="UNSOLVED" />
      </Sequence>

      <Sequence from={s.hook} durationInFrames={s.close - s.hook}>
        <Captions words={timing.words.map((w) => ({ ...w, start: w.start - s.hook / FPS, end: w.end - s.hook / FPS }))} highlight={['money']} />
      </Sequence>
      <Vignette />
      <Grain />
    </AbsoluteFill>
  );
};
