import React from 'react';
import { Composition, Still } from 'remotion';
import { PilotShort, PILOT_DURATION } from './compositions/PilotShort';
import { Case001, CASE001_DURATION } from './thriller/case001/Case001';
import { CastDemo,SetsDemo, LongFormDemo, Thumbnail, CameraDemo } from './compositions/Demos';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Case001Thriller" component={Case001} durationInFrames={CASE001_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="PilotShort"component={PilotShort} durationInFrames={PILOT_DURATION} fps={30} width={1080} height={1920} />
    <Composition id="CameraDemo" component={CameraDemo} durationInFrames={450} fps={30} width={1080} height={1920} />
    <Composition id="CastDemo" component={CastDemo} durationInFrames={300} fps={30} width={1920} height={1080} />
    <Composition id="SetsDemo" component={SetsDemo} durationInFrames={360} fps={30} width={1920} height={1080} />
    <Composition id="LongFormDemo" component={LongFormDemo} durationInFrames={714} fps={30} width={1920} height={1080} />
    <Still
      id="Thumbnail"
      component={Thumbnail}
      width={1280}
      height={720}
      defaultProps={{ line1: 'He jumped.', line2: 'Never found.', amberWord: 'jumped', caseNo: '001' }}
    />
  </>
);
