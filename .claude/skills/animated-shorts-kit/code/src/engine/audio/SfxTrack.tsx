// Day 2: renders the auto-synced Studio v3 SFX (sfxSync.ts) as Remotion <Audio> clips. Mounted once in render/Video.tsx.
import React, {useMemo} from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import type {CamFx} from '../camera/punch';
import {collectSfx, cueWindow, type SfxCue} from './sfxSync';

export const SfxTrack: React.FC<{camFx: readonly CamFx[]; total: number; storyF: (r: number) => number; stage: (f: number) => {people: any[]};
  extra?: readonly SfxCue[]; enabled?: boolean; poseSfx?: boolean; actionSfx?: boolean}> = ({camFx, total, storyF, stage, extra, enabled = true, poseSfx = false, actionSfx = false}) => {
  const cues = useMemo(() => enabled ? collectSfx({camFx, total, storyF, stage, extra, poseSfx, actionSfx}) : [], [camFx, total, storyF, stage, extra, enabled, poseSfx, actionSfx]);
  return (<>{cues.map((c, i) => { const w = cueWindow(c);
    return (<Sequence key={i} from={w.from} durationInFrames={w.frames} layout="none" name={'sfx ' + c.sound}>
      <Audio src={staticFile(w.file)} startFrom={w.trim} volume={w.volume} />
    </Sequence>); })}</>);
};
