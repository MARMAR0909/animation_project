import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { CaseFile } from '../../kit/CaseFile';
import { Captions } from '../../kit/Captions';
import { Grain, Vignette, Rain, CaseTag } from '../../kit/Overlays';
import { Timing } from '../../kit/voice';
import { EXPR } from '../../characters/types';
import { ArchiveHost } from '../ArchiveHost';
import { NIGHT } from '../rules';
import * as S from './scenes';
import plan from './shots.json';
import timingJson from '../../../public/voice/case-001.words.json';

// CASE 001 "The Man Who Jumped" (vertical 1080 x 1920, 57.2 s).
// Shots come from shots.json (word index -> start frame), so a new voice only
// needs a new words.json. Opens and closes in the Archive with the Archivist.

const FPS = 30;
const W = (timingJson as Timing).words;
const at = (i: number) => Math.round(W[i].start * FPS);
export const CASE001_DURATION = Math.round(plan.voiceSeconds * FPS) + plan.tailFrames;

type Shot = (typeof plan.shots)[number] & { stinger?: boolean };
const SHOTS = plan.shots as Shot[];
const startOf = (i: number) => (i === 0 ? 0 : at(SHOTS[i].word));
const endOf = (i: number) => (i + 1 < SHOTS.length ? startOf(i + 1) : CASE001_DURATION);

const RECON: Record<string, React.FC<S.SceneProps>> = {
  terminal: S.Terminal, ticket: S.Ticket, cabin: S.Cabin, bomb: S.Bomb, demands: S.Demands, chutes: S.Chutes,
  seattle: S.Seattle, released: S.Released, takeoff: S.Takeoff, forest: S.Forest, storm: S.Storm, stairs: S.Stairs,
  jump: S.Jump, river: S.River, dig: S.Dig, found: S.Found, serial: S.Serial, empty: S.Empty,
};
const RAIN = new Set(['terminal', 'seattle', 'released', 'takeoff', 'forest', 'storm', 'stairs', 'jump', 'empty']);
const CLOSEUP = new Set(['ticket', 'serial']); // prop close-ups: keep the top clear
const YEAR: Record<string, string> = { river: '1980', dig: '1980', found: '1980', serial: '1980' };

const ShotView: React.FC<{ i: number }> = ({ i }) => {
  const s = SHOTS[i];
  const a = startOf(i);
  const dur = endOf(i) - a;
  const cue = (w: number) => at(w) - a;
  if (s.set === 'archive') {
    const first = i === 0;
    const last = i === SHOTS.length - 1;
    return (
      <ArchiveHost
        start={a}
        dur={dur}
        words={W}
        move={s.move as 'pushIn'}
        framing={first || last ? 'close' : 'medium'}
        expr={last ? EXPR.deadpan : EXPR.neutral}
        flickerAt={last ? cue(152) : undefined}
        dimFrom={last ? cue(154) : undefined}
      />
    );
  }
  if (s.set === 'file') return <CaseFile mode="close" caseNo={plan.case} title={plan.title} stamp="UNSOLVED" night />;
  const Scene = RECON[s.scene];
  return (
    <AbsoluteFill>
      <Scene dur={dur} cue={cue} />
      {RAIN.has(s.scene) && <Rain color={NIGHT.rain} opacity={s.scene === 'stairs' || s.scene === 'jump' ? 0.5 : 0.35} count={s.scene === 'storm' ? 160 : 120} />}
      {s.move !== 'revealCut' && !CLOSEUP.has(s.scene) && <CaseTag text={`CASE ${plan.case} · ${YEAR[s.scene] ?? '1971'}`} />}
    </AbsoluteFill>
  );
};

/** Captions: never on frame 0 (thumbnail frame), never over the case-file stamp. */
const CaptionTrack: React.FC = () => {
  const frame = useCurrentFrame();
  const file = SHOTS.findIndex((s) => s.set === 'file');
  if (frame === 0) return null;
  if (file >= 0 && frame >= startOf(file) && frame < endOf(file)) return null;
  return <Captions words={W} highlight={plan.clueWords} />;
};

const Sfx: React.FC<{ at: number; src: string; volume: number; len?: number }> = ({ at: from, src, volume, len }) => (
  <Sequence from={Math.max(0, from)} durationInFrames={len}>
    <Audio src={staticFile(`sfx/${src}.wav`)} volume={volume} />
  </Sequence>
);

export const Case001: React.FC = () => {
  const byScene = (scene: string) => SHOTS.findIndex((s) => s.scene === scene);
  const last = SHOTS.length - 1;
  return (
    <AbsoluteFill style={{ background: NIGHT.ink }}>
      {SHOTS.map((s, i) => (
        <Sequence key={s.id} from={startOf(i)} durationInFrames={endOf(i) - startOf(i)} name={`${s.id} ${s.scene} · ${s.move}`}>
          <ShotView i={i} />
        </Sequence>
      ))}

      {/* voice + beds */}
      <Audio src={staticFile(plan.voice)} />
      <Audio src={staticFile('sfx/archive-drone.wav')} loop volume={0.22} />
      {SHOTS.map((s, i) =>
        RAIN.has(s.scene) ? (
          <Sequence key={`rain${i}`} from={startOf(i)} durationInFrames={endOf(i) - startOf(i)}>
            <Audio src={staticFile('sfx/rain-bed.wav')} volume={0.28} />
          </Sequence>
        ) : null,
      )}

      {/* cut grammar: whoosh on hard cuts, stinger 13 frames ahead of each reveal cut */}
      {SHOTS.map((s, i) =>
        i === 0 ? null : s.stinger ? (
          <Sfx key={`c${i}`} at={startOf(i) - 13} src="reveal-stinger" volume={0.75} />
        ) : s.set === 'file' ? null : (
          <Sfx key={`c${i}`} at={startOf(i)} src="whoosh" volume={0.22} />
        ),
      )}

      {/* story beats */}
      <Sfx at={0} src="lamp-click" volume={0.8} />
      {Array.from({ length: 10 }).map((_, k) => <Sfx key={`t${k}`} at={at(18) + k * 2} src="type-tick" volume={0.5} />)}
      <Sfx at={at(85) - 2} src="thunder" volume={0.7} />
      <Sfx at={at(89)} src="wind-rush" volume={0.55} />
      <Sfx at={at(95)} src="wind-rush" volume={0.7} />
      <Sfx at={startOf(byScene('stamp')) + 26} src="drawer-close" volume={0.85} />
      <Sfx at={startOf(last) + (at(152) - startOf(last))} src="lamp-flicker" volume={0.6} />

      <CaptionTrack />
      <Vignette strength={0.5} />
      <Grain />
    </AbsoluteFill>
  );
};
