import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, random } from 'remotion';
import { Stage } from '../kit/Stage';
import { CaseFile } from '../kit/CaseFile';
import { TitleCard, Timeline, EvidenceBoard, MapCard, EndCard } from '../kit/LongForm';
import { Grain, Vignette, Rain } from '../kit/Overlays';
import { mouthAt, Word } from '../kit/voice';
import { onTwos, snap } from '../lib/anim';
import { PaperShadow } from '../lib/shapes';
import { Archivist } from '../characters/Archivist';
import { Investigator } from '../characters/Investigator';
import { Witness } from '../characters/Witness';
import { Culprit } from '../characters/Culprit';
import { pose, EXPR, Pose } from '../characters/types';
import { Archive } from '../sets/Archive';
import { pushIn, pullBack, slide, tilt, revealCut, locked, rack, HEIGHT } from '../kit/camera';
import { SkyBackdrop, StreetBackdrop, InteriorBackdrop, ForestBackdrop } from '../sets/Backdrops';

// ---------------------------------------------------------------------------
// CAST DEMO (1920 x 1080, 10 s): every rig cycles through the expression set
// and lip-syncs to a test line. Use it to check rigs after any change.

const EXPR_CYCLE = ['neutral', 'reveal', 'deadpan', 'fear', 'suspicious'] as const;
const TEST_LINE: Word[] = 'This file was never verified. Nobody believed them.'.split(' ').map((w, i) => ({
  word: w, start: 0.3 + i * 0.42, end: 0.3 + i * 0.42 + 0.36,
}));

export const CastDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const t = f / 30;
  const name = EXPR_CYCLE[Math.floor(f / 60) % EXPR_CYCLE.length];
  const talking = t < 4;
  const base: Partial<Pose> = { ...EXPR[name], ...(talking ? { mouth: mouthAt(TEST_LINE, t) } : {}) };
  const sway = (k: number) => snap((f + k * 7) % 60, [[0, 0], [20, 0.05], [44, -0.03]]);
  const lamp = 0.85 + random(`l${Math.floor(frame / 3)}`) * 0.3;
  return (
    <AbsoluteFill>
      <Stage dur={300} from={[0, 4.6, 24]} look={[0, 4.2, 0]} lamp={{ pos: [-5.3, 2.6, 1.1], intensity: 18 * lamp }}>
        <Archive />
        <group position={[-7.2, 0, 0]}><PaperShadow><Archivist pose={pose({ ...base, headTilt: sway(0), armR: 0.4, lamp })} /></PaperShadow></group>
        <group position={[-2.5, 0, 0]}><PaperShadow><Investigator pose={pose({ ...base, headTilt: sway(1), armL: 0.15 })} /></PaperShadow></group>
        <group position={[2.2, 0, 0]}><PaperShadow><Witness pose={pose({ ...base, headTilt: sway(2), armR: sway(2) * 4 })} /></PaperShadow></group>
        <group position={[7, 0, 0]}><PaperShadow><Culprit pose={pose({ ...base, mouth: name === 'fear' ? 'wide' : 'closed', headTilt: sway(3) })} /></PaperShadow></group>
      </Stage>
      <div style={{ position: 'absolute', top: 60, left: 0, right: 0, textAlign: 'center', fontFamily: 'Inter, sans-serif', color: '#A3ABC4', fontSize: 34, letterSpacing: '0.3em', fontWeight: 700 }}>
        EXPRESSION: {name.toUpperCase()}
      </div>
      <Vignette strength={0.5} />
      <Grain />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SETS DEMO (1920 x 1080, 12 s): the four backdrops in four era palettes.

export const SetsDemo: React.FC = () => {
  const shots: [React.ReactNode, string, boolean][] = [
    [<SkyBackdrop era="1970s" />, 'SKY · 1970s', true],
    [<StreetBackdrop era="1950s" clueWindow={4} />, 'STREET · 1950s', false],
    [<InteriorBackdrop era="modern" clueOnTable />, 'INTERIOR · MODERN', false],
    [<ForestBackdrop era="unverified" />, 'FOREST · UNVERIFIED', false],
  ];
  return (
    <AbsoluteFill>
      {shots.map(([bd, label, rain], i) => (
        <Sequence key={i} from={i * 90} durationInFrames={90}>
          <Stage dur={90} from={[-2, 5, 26]} to={[2, 5.4, 22]} look={[0, 4.8, 0]}>
            {bd}
            <group position={[0, 0, 0]}><PaperShadow><Witness pose={pose(EXPR.neutral)} /></PaperShadow></group>
          </Stage>
          {rain && <Rain />}
          <div style={{ position: 'absolute', bottom: 60, left: 0, right: 0, textAlign: 'center', fontFamily: 'Inter, sans-serif', color: '#E8E4D8', fontSize: 34, letterSpacing: '0.3em', fontWeight: 700, textShadow: '3px 3px 0 #000' }}>{label}</div>
        </Sequence>
      ))}
      <Grain />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// LONG-FORM PIECES (1920 x 1080, ~22 s): every reusable long-form element,
// filled with sample D.B. Cooper data. Check facts before using in an episode.

// A deliberately rough sketch of the US Pacific Northwest coast for the demo.
// For real episodes, trace from a public-domain map such as Natural Earth.
const PNW_LAND = [
  'M180,0 L1000,0 L1000,1000 L260,1000 L240,900 L210,820 L230,760 L200,690 L215,610 L190,540 L205,470 L170,400 L185,330 L150,260 L175,190 L140,120 L160,60 Z',
];

export const LongFormDemo: React.FC = () => (
  <AbsoluteFill style={{ background: '#12172B' }}>
    <Sequence durationInFrames={40}><CaseFile mode="open" caseNo="001" title="The man who jumped" /></Sequence>
    <Sequence from={40} durationInFrames={110}><TitleCard part="PART 2" title="The note" /></Sequence>
    <Sequence from={150} durationInFrames={150}>
      <Timeline
        title="NORTHWEST ORIENT FLIGHT 305"
        events={[
          { date: 'Nov 24, 1971', label: 'Boards in Portland as "Dan Cooper"' },
          { date: 'Mid-flight', label: 'Hands a note: he has a bomb' },
          { date: 'Seattle', label: 'Ransom and parachutes delivered' },
          { date: 'That night', label: 'Jumps from the rear stairs' },
          { date: '1980', label: 'Some of the money found by a river', clue: true },
        ]}
      />
    </Sequence>
    <Sequence from={300} durationInFrames={160}>
      <EvidenceBoard
        cards={[
          { id: 'ticket', title: 'Ticket', note: 'Bought as "Dan Cooper"', x: 22, y: 30 },
          { id: 'note', title: 'The note', note: 'Bomb threat, ransom demand', x: 50, y: 22 },
          { id: 'chutes', title: 'Parachutes', note: 'Four requested', x: 78, y: 32 },
          { id: 'tie', title: 'Black tie', note: 'Left on his seat', x: 30, y: 70 },
          { id: 'money', title: 'The money', note: 'Some found in 1980', x: 68, y: 72, clue: true },
        ]}
        links={[['ticket', 'note'], ['note', 'chutes'], ['ticket', 'tie'], ['chutes', 'money']]}
      />
    </Sequence>
    <Sequence from={460} durationInFrames={120}>
      <MapCard
        title="FLIGHT PATH (ILLUSTRATIVE)"
        land={PNW_LAND}
        route={[[520, 820], [470, 520], [520, 240], [560, 520], [590, 860]]}
        pins={[
          { x: 520, y: 820, label: 'Portland' },
          { x: 520, y: 240, label: 'Seattle' },
          { x: 575, y: 690, label: 'Jump zone?', clue: true },
        ]}
      />
    </Sequence>
    <Sequence from={580} durationInFrames={44}>
      <CaseFile mode="close" caseNo="001" title="The man who jumped" stamp="UNSOLVED" />
      <Sequence from={26}><Audio src={staticFile('sfx/drawer-close.wav')} /></Sequence>
    </Sequence>
    <Sequence from={624} durationInFrames={90}>
      <EndCard line="Filed. Goodnight from Noxbit." next="Case 002" />
      <Audio src={staticFile('sfx/sound-logo.wav')} />
    </Sequence>
    <Grain />
  </AbsoluteFill>
);

// ---------------------------------------------------------------------------
// THUMBNAIL (1280 x 720 still). Same layout every time: Archivist close-up
// with pupils in, big two-line hook, one amber word.

export const Thumbnail: React.FC<{ line1: string; line2: string; amberWord: string; caseNo: string }> = ({
  line1, line2, amberWord, caseNo,
}) => {
  const word = (w: string) =>
    w.toLowerCase().replace(/[^a-z]/g, '') === amberWord.toLowerCase() ? <span style={{ color: '#F2A93B' }}>{w} </span> : <span>{w} </span>;
  return (
    <AbsoluteFill style={{ background: '#0D1123' }}>
      <Stage dur={1} from={[2.2, 6.9, 8.2]} look={[1.25, 6.9, 0]} lamp={{ pos: [1.2, 5.4, 2.2], intensity: 16 }}>
        <Archive />
        <PaperShadow><Archivist pose={pose({ ...EXPR.reveal, armR: 0.55, headTilt: 0.05 })} /></PaperShadow>
      </Stage>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, transparent 30%, rgba(7,9,15,0.85) 62%)' }} />
      <div style={{ position: 'absolute', right: 56, top: 70, width: 640, fontFamily: 'Inter, sans-serif', fontWeight: 900, textTransform: 'uppercase', color: '#F4F1E8', lineHeight: 1.0 }}>
        <div style={{ fontSize: 26, letterSpacing: '0.3em', color: '#8C96C8', marginBottom: 22 }}>NOXBIT · CASE {caseNo}</div>
        <div style={{ fontSize: 96, WebkitTextStroke: '6px #07090F', paintOrder: 'stroke fill' }}>{line1.split(' ').map(word)}</div>
        <div style={{ fontSize: 96, marginTop: 10, WebkitTextStroke: '6px #07090F', paintOrder: 'stroke fill' }}>{line2.split(' ').map(word)}</div>
      </div>
      <Grain opacity={0.08} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// CAMERA DEMO (1080 x 1920, 14 s): every preset in src/kit/camera.ts.


const CamLabel: React.FC<{ name: string; use: string }> = ({ name, use }) => (
  <div style={{ position: 'absolute', top: 150, left: 0, right: 0, textAlign: 'center', fontFamily: 'Inter, sans-serif' }}>
    <div style={{ color: '#E8E4D8', fontSize: 64, fontWeight: 900, letterSpacing: '0.04em', textShadow: '4px 4px 0 #07090F' }}>{name}</div>
    <div style={{ color: '#A3ABC4', fontSize: 34, fontWeight: 600, marginTop: 10, textShadow: '3px 3px 0 #07090F' }}>{use}</div>
  </div>
);

const ArchShot: React.FC<{ p: Partial<Pose> }> = ({ p }) => {
  const frame = useCurrentFrame();
  const lamp = 0.85 + random(`cl${Math.floor(frame / 3)}`) * 0.3;
  return (
    <>
      <pointLight position={[0.6, 5.6, 2.2]} color="#F6B860" intensity={7 * lamp} distance={0} decay={2} />
      <Archive />
      <PaperShadow><Archivist pose={pose({ armR: 0.5, lamp, ...p })} /></PaperShadow>
    </>
  );
};

export const CameraDemo: React.FC = () => {
  const L = 60;
  const lamp = { pos: [1.2, 2.5, 1.1] as [number, number, number], intensity: 22 };
  const A = { x: 0, height: HEIGHT.archivist };
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={L}>
        <Stage dur={L} {...pushIn(A, 'close')} lamp={lamp}><ArchShot p={{}} /></Stage>
        <CamLabel name="PUSH IN" use="Narration, building tension" />
      </Sequence>
      <Sequence from={L} durationInFrames={L}>
        <Stage dur={L} {...pullBack(A, 'medium')} lamp={lamp}><ArchShot p={EXPR.neutral} /></Stage>
        <CamLabel name="PULL BACK" use="Reveal the room, or a lonely ending" />
      </Sequence>
      <Sequence from={L * 2} durationInFrames={L}>
        <Stage dur={L} {...slide({ x: 0, height: HEIGHT.witness }, 'wide')}>
          <StreetBackdrop era="1950s" />
          <PaperShadow><Witness pose={pose(EXPR.neutral)} /></PaperShadow>
        </Stage>
        <CamLabel name="SLIDE" use="Arriving somewhere new: shows depth" />
      </Sequence>
      <Sequence from={L * 3} durationInFrames={L}>
        <Stage dur={L} {...tilt({ x: 0, height: HEIGHT.culprit }, 13, 4.5)}>
          <ForestBackdrop era="unverified" />
          <PaperShadow><Culprit pose={pose({})} /></PaperShadow>
        </Stage>
        <Rain color="#CFC6D8" opacity={0.3} />
        <CamLabel name="TILT" use="Falls, heights, following" />
      </Sequence>
      <Sequence from={L * 4} durationInFrames={L}>
        <Stage dur={L} {...revealCut(A)} lamp={lamp}><RevealArch /></Stage>
        <Audio src={staticFile('sfx/reveal-stinger.wav')} startFrom={13} volume={0.8} />
        <CamLabel name="REVEAL CUT" use="Hard cut + shake + pupils snap" />
      </Sequence>
      <Sequence from={L * 5} durationInFrames={L}>
        <Stage dur={L} {...locked(A)} lamp={lamp}><ArchShot p={EXPR.deadpan} /></Stage>
        <CamLabel name="LOCKED" use="Rare: stillness is the joke" />
      </Sequence>
      <Sequence from={L * 6} durationInFrames={L * 1.5}>
        <Stage dur={L * 1.5} {...rack({ x: -2.6, height: HEIGHT.witness }, { x: 2.7, height: HEIGHT.culprit })}>
          <InteriorBackdrop era="1970s" />
          <group position={[-2.6, 0, 0.3]}><PaperShadow><Witness pose={pose(EXPR.fear)} body="#7A5B4A" hair="#3A2A20" /></PaperShadow></group>
          <group position={[2.7, 0, 0]}><PaperShadow><Culprit pose={pose({})} /></PaperShadow></group>
        </Stage>
        <CamLabel name="RACK" use="From one character to another" />
      </Sequence>
      <Audio src={staticFile('sfx/archive-drone.wav')} loop volume={0.3} />
      <Vignette strength={0.6} />
      <Grain />
    </AbsoluteFill>
  );
};

const RevealArch: React.FC = () => {
  const f = onTwos(useCurrentFrame());
  const pupils = snap(f, [[0, 0], [2, 1.25], [6, 1]], 2);
  return <ArchShot p={{ ...EXPR.reveal, pupils }} />;
};
