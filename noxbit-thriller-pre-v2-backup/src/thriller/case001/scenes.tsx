import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { Stage } from '../../kit/Stage';
import { pushIn, pullBack, slide, tilt, revealCut, HEIGHT, CameraProps } from '../../kit/camera';
import { onTwos, snap } from '../../lib/anim';
import { PaperShadow, Mat } from '../../lib/shapes';
import { PaperCut, ridge } from '../../lib/paper';
import { Witness } from '../../characters/Witness';
import { Investigator } from '../../characters/Investigator';
import { pose, EXPR } from '../../characters/types';
import { StreetBackdrop, ForestBackdrop, SkyBackdrop } from '../../sets/Backdrops';
import { Box, Disc, Label, Plane727, ParachutePack, CashBundle, Cooper, PaperCat, StormCloud } from '../props';
import { CAST, MOONLIGHT, NIGHT } from '../rules';

// Case 001 reconstructions. Each scene gets its length and `cue(i)` = the
// local frame where narration word i starts, so retiming = new words.json.
// Characters on twos (onTwos / snap), camera on ones (Stage + camera.ts presets).

export type SceneProps = { dur: number; cue: (i: number) => number };
const ERA = 'thriller' as const;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const prog = (f: number, a: number, len: number) => clamp01((f - a) / len);

/** A night reconstruction stage: ink-navy background + fog, cold moon key. */
const Night: React.FC<{ dur: number; cam: CameraProps; fog?: [number, number]; children: React.ReactNode }> = ({ dur, cam, fog = [40, 100], children }) => (
  <Stage dur={dur} {...cam} bg={NIGHT.ink} fog={fog} ambient={0.95}>
    <directionalLight position={[-6, 12, 9]} color={MOONLIGHT.color} intensity={MOONLIGHT.intensity * 0.5} />
    {children}
  </Stage>
);

const Person: React.FC<{ x: number; y?: number; z?: number; s?: number; children: React.ReactNode }> = ({ x, y = 0, z = 0, s = 1, children }) => (
  <group position={[x, y, z]} scale={[s, s, 1]}>
    <PaperShadow>{children}</PaperShadow>
  </group>
);

/** Foreground tree canopy (in front of the action, so falling things vanish into it). */
const Canopy: React.FC<{ y?: number; z?: number; seed: string }> = ({ y = 0.5, z = 1.5, seed }) => (
  <PaperCut pts={ridge(-30, 30, y, 3.2, 26, -12, seed)} color="#060A14" z={z} rough={0.06} seed={seed} />
);

// ---------------------------------------------------------------- cabin shell
const CabinShell: React.FC<{ rain?: number }> = ({ rain = 0 }) => (
  <group>
    <Box x={0} y={5} w={40} h={20} c={NIGHT.slate} z={-4} shadow={false} />
    {/* ceiling (enclosed) + overhead bins */}
    <PaperCut pts={[[-20, 20], [20, 20], [20, 8.6], [6, 9.4], [0, 9.6], [-6, 9.4], [-20, 8.6]]} color={NIGHT.navy} z={-3.6} rough={0.02} seed="ceil" />
    <Box x={0} y={7.7} w={40} h={1.3} c="#1A2338" z={-3.5} />
    {/* oval windows onto the storm */}
    {[-7.5, -3.75, 0, 3.75, 7.5].map((x) => (
      <group key={x}>
        <Disc x={x} y={5.2} r={0.95} c="#22304D" z={-3.9} sx={0.8} sy={1.2} />
        <Disc x={x} y={5.2} r={0.75} c={NIGHT.ink} z={-3.85} sx={0.8} sy={1.2} />
        {[0, 1, 2].map((k) => (
          <mesh key={k} position={[x - 0.3 + k * 0.3, 5.2 - ((rain + k * 9) % 18) / 12 + 0.6, -3.8]} rotation={[0, 0, -0.35]}>
            <planeGeometry args={[0.03, 0.4]} />
            <Mat color={NIGHT.rain} flat opacity={0.6} />
          </mesh>
        ))}
      </group>
    ))}
    {/* floor */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]}>
      <planeGeometry args={[60, 14]} />
      <Mat color={NIGHT.navy} />
    </mesh>
  </group>
);

/** A seat seen from the aisle: back + cushion front, both resting on the floor. */
const Seat: React.FC<{ x: number; z?: number }> = ({ x, z = -0.4 }) => (
  <group>
    <Box x={x} y={2.6} w={2.4} h={5.2} c="#1E2A4A" z={z} />
    <Box x={x} y={5.0} w={2.0} h={0.5} c="#2A3A60" z={z + 0.01} shadow={false} />
    <Box x={x} y={0.9} w={2.8} h={1.8} c="#18223D" z={0.6} />
  </group>
);

// ---------------------------------------------------------------- s02 terminal
export const Terminal: React.FC<SceneProps> = ({ dur }) => {
  const f = onTwos(useCurrentFrame());
  const walk = f / dur;
  const step = Math.floor(f / 6) % 2;
  return (
    <Night dur={dur} cam={slide({ x: 0, height: HEIGHT.culprit }, 'wide')}>
      <StreetBackdrop era={ERA} />
      <Plane727 x={0.5} y={2.2} z={-4.5} s={1.0} />
      {/* terminal canopy (roof) with the hanging gate sign */}
      <Box x={0} y={11.6} w={30} h={1.4} c={NIGHT.navy} z={-1} />
      {[-1.6, 1.6].map((x) => <Box key={x} x={x - 1} y={10.0} w={0.08} h={2.6} c="#1F2A42" z={-1.05} shadow={false} />)}
      <Box x={-1} y={8.3} w={4.4} h={1.3} c="#141D31" z={-1} />
      <Label x={-1} y={8.3} z={-0.95} w={4.2} h={1.15} lines={['PORTLAND', 'GATE · FLIGHT 305']} bg="#141D31" fg={NIGHT.moon} />
      <Cooper x={-1.8 + walk * 3.4} y={step * 0.1} rot={step ? -0.025 : 0.015} p={{ headTilt: snap(f, [[0, 0], [40, -0.06]]) }} />
      {/* his briefcase */}
      <Box x={-0.95 + walk * 3.4} y={1.7 + step * 0.1} w={1.1} h={0.8} c="#141A22" z={0.6} />
    </Night>
  );
};

// ---------------------------------------------------------------- s03 ticket
export const Ticket: React.FC<SceneProps> = ({ dur, cue }) => {
  const f = onTwos(useCurrentFrame());
  const NAME = 'DAN COOPER';
  const typed = Math.max(0, Math.min(NAME.length, Math.floor((f - cue(18)) / 2) + 1));
  return (
    <Night dur={dur} cam={pushIn({ x: 0, y: 0, height: 6.2 }, 'close')}>
      <Box x={0} y={5} w={12} h={12} c="#0B1220" z={-0.5} shadow={false} />
      <group position={[0, 5.95, 0.3]} rotation={[0, 0, -0.05]}>
        <Box x={0} y={0} w={2.1} h={1.35} c="#9AA1AE" />
        <Box x={0} y={0.5} w={2.1} h={0.34} c="#141D31" z={0.02} shadow={false} />
        <Label x={0} y={0.5} z={0.04} w={1.95} h={0.3} lines={['NORTHWEST ORIENT · FLIGHT 305']} bg={null} fg={NIGHT.moon} />
        <Label x={0} y={0.08} z={0.04} w={1.9} h={0.42} lines={['PORTLAND → SEATTLE', 'NOV 24 1971']} bg={null} fg="#141D31" mono />
        <Label x={0} y={-0.38} z={0.04} w={1.9} h={0.36} lines={[`PASSENGER: ${typed > 0 ? NAME.slice(0, typed) : '__________'}`]} bg={null} fg="#050811" mono />
      </group>
    </Night>
  );
};

// ---------------------------------------------------------------- s04 cabin + note
export const Cabin: React.FC<SceneProps> = ({ dur, cue }) => {
  const f = onTwos(useCurrentFrame());
  const give = prog(f, cue(22), 14);
  const took = f >= cue(22) + 12;
  return (
    <Night dur={dur} cam={pushIn({ x: 0, height: 6.6 }, 'wide')}>
      <CabinShell rain={f} />
      <Seat x={-4.6} z={-1.2} />
      <Seat x={1.9} />
      <Cooper x={1.9} y={-0.7} s={0.82} z={-0.2} p={{ headTilt: snap(f, [[0, 0], [cue(22), -0.08]]), armL: snap(f, [[0, 0], [cue(22) - 4, -0.5], [cue(22) + 12, 0]]) }} />
      <Person x={-1.7}>
        <Witness
          pose={pose({ ...(took ? EXPR.suspicious : EXPR.neutral), armR: snap(f, [[0, 0], [cue(22) + 6, 0.9]]), headTilt: snap(f, [[0, 0], [cue(25), 0.06]]) })}
          body={CAST.uniform} stripe="#1A2546" hair={CAST.hair} skin={CAST.skin} cheek={null}
        />
      </Person>
      {/* the folded note travels from his hand to hers */}
      <group position={[0.9 - give * 1.4, 2.7 + give * 0.4, 0.9]} rotation={[0, 0, 0.15 - give * 0.3]}>
        <Box x={0} y={0} w={0.7} h={0.45} c={NIGHT.moon} />
        <Box x={0} y={0.1} w={0.7} h={0.03} c="#5B6B8C" z={0.02} shadow={false} />
      </group>
    </Night>
  );
};

// ---------------------------------------------------------------- s05 reveal: the bomb
export const Bomb: React.FC<SceneProps> = ({ dur }) => {
  const f = onTwos(useCurrentFrame());
  const pupils = snap(f, [[0, 0], [2, 1.25], [6, 1]], 2);
  return (
    <Night dur={dur} cam={revealCut({ x: 0, height: HEIGHT.witness })}>
      <CabinShell rain={f} />
      <Person x={0}>
        <Witness pose={pose({ ...EXPR.reveal, pupils, armR: 0.9 })} body={CAST.uniform} stripe="#1A2546" hair={CAST.hair} skin={CAST.skin} cheek={null} />
      </Person>
      <group position={[0.42, 3.15, 0.8]} rotation={[0, 0, 0.12]}>
        <Box x={0} y={0} w={1.15} h={0.66} c={NIGHT.moon} />
        <Label x={0} y={0} z={0.03} w={1.05} h={0.56} lines={['I HAVE', 'A BOMB']} bg={null} fg="#050811" mono />
      </group>
    </Night>
  );
};

// ---------------------------------------------------------------- s06 demands
export const Demands: React.FC<SceneProps> = ({ dur, cue }) => {
  const f = onTwos(useCurrentFrame());
  const shown = Math.floor(prog(f, cue(35), Math.max(8, cue(41) - cue(35) + 4)) * 6);
  return (
    <Night dur={dur} cam={pushIn({ x: 0, height: 7 }, 'medium')}>
      <CabinShell rain={f} />
      <Seat x={0} z={-0.8} />
      <Cooper x={0} y={-0.8} s={0.85} z={-0.5} p={{ headTilt: snap(f, [[0, 0], [30, 0.05]]) }} />
      {/* tray table on a stem down to the floor */}
      <Box x={0} y={3.55} w={3.8} h={0.22} c="#2A3A60" z={1.1} />
      <Box x={0} y={1.75} w={0.22} h={3.5} c="#141A22" z={1.05} />
      <Box x={0} y={0.06} w={1.4} h={0.12} c="#141A22" z={1.05} />
      {Array.from({ length: shown }).map((_, i) => (
        <CashBundle key={i} x={-1.2 + (i % 3) * 1.2} y={3.88 + Math.floor(i / 3) * 0.5} w={1.05} z={1.2 + i * 0.01} clue />
      ))}
      {/* the demand note, taped under the overhead bin */}
      <group position={[0, 7.0, 0.4]} rotation={[0, 0, -0.03]}>
        <Box x={0} y={0} w={3.4} h={1.5} c={NIGHT.moon} />
        <Label x={0} y={0} z={0.03} w={3.2} h={1.35} lines={['$200,000', 'UNMARKED BILLS', '+ 4 PARACHUTES']} bg={null} fg="#050811" mono />
        <Box x={-1.3} y={0.75} w={0.5} h={0.16} c="#5B6B8C" z={0.04} shadow={false} rot={0.2} />
        <Box x={1.3} y={0.75} w={0.5} h={0.16} c="#5B6B8C" z={0.04} shadow={false} rot={-0.2} />
      </group>
    </Night>
  );
};

// ---------------------------------------------------------------- s07 parachutes + the cat
export const Chutes: React.FC<SceneProps> = ({ dur, cue }) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const pops = [0, cue(43), cue(44), cue(45)];
  const xs = [-1.8, -0.6, 0.6, 1.8];
  return (
    <Night dur={dur} cam={pullBack({ x: 0, height: 5 }, 'medium')}>
      <CabinShell rain={f} />
      <Seat x={-4.2} z={-1.4} />
      <Seat x={4.2} z={-1.4} />
      {/* luggage cart: top + legs + wheels on the floor */}
      <Box x={0} y={2.9} w={5.2} h={0.2} c="#2A3A60" z={0.3} />
      {[-2.4, 2.4].map((x) => <Box key={x} x={x} y={1.45} w={0.16} h={2.9} c="#141A22" z={0.28} />)}
      <Box x={0} y={0.7} w={4.8} h={0.12} c="#141A22" z={0.28} shadow={false} />
      {[-2.4, 2.4].map((x) => <Disc key={x} x={x} y={0.18} r={0.18} c="#0B0E14" z={0.32} />)}
      {xs.map((x, i) => (f >= pops[i] ? <ParachutePack key={x} x={x} y={3.0} z={0.5 + i * 0.01} w={1.0} /> : null))}
      {/* NOXBIT EASTER EGG: the dark blue cat on the LEFT parachute pack (in frame from 15.51 s) */}
      <PaperCat x={-1.85} y={4.25} z={0.62} s={0.95} f={f} />
    </Night>
  );
};

// ---------------------------------------------------------------- s08 Seattle tarmac
export const Seattle: React.FC<SceneProps> = ({ dur }) => {
  const f = onTwos(useCurrentFrame());
  const walk = f / dur;
  const step = Math.floor(f / 6) % 2;
  return (
    <Night dur={dur} cam={slide({ x: 0, height: HEIGHT.investigator }, 'wide', 1)}>
      <SkyBackdrop era={ERA} moon={false} />
      {/* control tower */}
      <Box x={-5.2} y={4} w={0.9} h={8} c={NIGHT.navy} z={-8} />
      <Box x={-5.2} y={8.4} w={2.2} h={1.1} c="#141D31" z={-7.9} />
      <Box x={-5.2} y={8.4} w={1.9} h={0.5} c="#3A4762" z={-7.85} shadow={false} />
      <Label x={-1.2} y={8.6} z={-2} w={4.6} h={0.9} lines={['SEATTLE–TACOMA']} bg="#141D31" fg={NIGHT.moon} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]}><planeGeometry args={[80, 14]} /><Mat color="#0A0F1A" /></mesh>
      {Array.from({ length: 14 }).map((_, i) => <Disc key={i} x={-13 + i * 2} y={0.15} r={0.07} c={NIGHT.moon} z={-1.5} />)}
      <Plane727 x={3.4} y={2.3} z={-3.5} s={1.0} stairs={1} />
      <Person x={-2.6 + walk * 2.4} y={step * 0.08}>
        <Investigator pose={pose({ ...EXPR.neutral, armR: 0.15, lean: step ? 0.02 : -0.01 })} coat={CAST.coat} skin={CAST.skin} />
      </Person>
      {/* the ransom bag (amber clue) + two chutes under his arm */}
      <CashBundle x={-1.0 + walk * 2.4} y={2.0 + step * 0.08} w={1.1} z={0.7} clue />
      <ParachutePack x={-4.0 + walk * 2.4} y={1.6 + step * 0.08} z={0.65} w={0.8} />
    </Night>
  );
};

// ---------------------------------------------------------------- s09 passengers released
export const Released: React.FC<SceneProps> = ({ dur }) => {
  const f = onTwos(useCurrentFrame());
  const step = Math.floor(f / 6) % 2;
  const people: [number, string, string][] = [[2.6, CAST.coat, CAST.hair], [0.9, '#2E2A44', '#2A2230'], [-0.8, '#1F3346', '#3A3346']];
  return (
    <Night dur={dur} cam={pullBack({ x: 0, height: 6 }, 'wide')}>
      <SkyBackdrop era={ERA} moon={false} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]}><planeGeometry args={[80, 14]} /><Mat color="#0A0F1A" /></mesh>
      <Plane727 x={2.6} y={2.6} z={-5} s={1.1} stairs={1} />
      {people.map(([x, body, hair], i) => (
        <Person key={i} x={x - (f / dur) * 1.2} y={(step + i) % 2 ? 0.1 : 0} z={i * 0.05}>
          <Witness pose={pose({ ...EXPR.neutral, lean: -0.03, headTilt: i === 1 ? 0.08 : 0 })} body={body} stripe="#151C2C" hair={hair} skin={CAST.skin} cheek={null} />
        </Person>
      ))}
    </Night>
  );
};

// ---------------------------------------------------------------- s10 takeoff (tilt up)
export const Takeoff: React.FC<SceneProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const k = interpolate(frame, [0, dur], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <Night dur={dur} cam={tilt({ x: 0, height: 8 }, 3.2, 11.2, 'wide')}>
      <SkyBackdrop era={ERA} />
      <StormCloud x={-5} y={15} w={12} z={-9} c="#1D2A45" seed="tk1" />
      <StormCloud x={6} y={18} w={14} z={-10} c="#16213A" seed="tk2" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]}><planeGeometry args={[80, 14]} /><Mat color="#0A0F1A" /></mesh>
      {Array.from({ length: 16 }).map((_, i) => <Disc key={i} x={-15 + i * 2} y={0.15} r={0.07} c={NIGHT.moon} z={-1.5} />)}
      <Plane727 x={-3.6 + k * 6.6} y={2.0 + k * 10.6} z={-1} s={0.7} rot={0.08 + k * 0.14} />
    </Night>
  );
};

// ---------------------------------------------------------------- s11 over the forests
export const Forest: React.FC<SceneProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const k = frame / dur;
  return (
    <Night dur={dur} cam={slide({ x: 0, height: 8 }, 'wide')}>
      <ForestBackdrop era={ERA} />
      <Plane727 x={-5 + k * 10} y={9.8} z={-7} s={0.45} rot={0.02} />
      <group position={[0, 7.2, -1]} rotation={[0, 0, -0.02]}>
        <Box x={0} y={0} w={5.4} h={0.8} c="#141D31" />
        <Label x={0} y={0} z={0.03} w={5.2} h={0.66} lines={['SW WASHINGTON  ·  → RENO']} bg={null} fg={NIGHT.moon} />
      </group>
      <Canopy y={-0.5} z={1.2} seed="fcan" />
    </Night>
  );
};

// ---------------------------------------------------------------- s12 storm, 10,000 ft
export const Storm: React.FC<SceneProps> = ({ dur, cue }) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const flashAt = [cue(85) - 2, cue(86)];
  const flash = flashAt.some((a) => f >= a && f < a + 4) ? 0.32 : 0;
  return (
    <Night dur={dur} cam={pushIn({ x: 0, y: 0, height: 10 }, 'wide')}>
      <SkyBackdrop era={ERA} moon={false} />
      <mesh position={[0, 8, -10.5]}><planeGeometry args={[80, 40]} /><Mat color={NIGHT.moon} flat opacity={flash} /></mesh>
      <StormCloud x={-4} y={9} w={14} z={-9} c="#1D2A45" seed="st1" />
      <StormCloud x={5} y={4} w={12} z={-7} c="#16213A" seed="st2" />
      <Plane727 x={-1.5 + (f / dur) * 2.4} y={5.3} z={-2} s={0.62} rot={0.02} />
      <StormCloud x={-4.5} y={1.6} w={8} z={1} c="#0B1220" seed="st3" />
      <StormCloud x={4.8} y={0.6} w={8} z={1.2} c="#080C17" seed="st4" />
      <group position={[0, 9.0, 0.5]}>
        <Box x={0} y={0} w={3.6} h={0.7} c="#141D31" />
        <Label x={0} y={0} z={0.03} w={3.4} h={0.56} lines={['ALT  10,000 FT']} bg={null} fg={NIGHT.moon} mono />
      </group>
    </Night>
  );
};

// ---------------------------------------------------------------- s13 the aft stairs
export const Stairs: React.FC<SceneProps> = ({ dur, cue }) => {
  const f = onTwos(useCurrentFrame());
  const down = prog(f, cue(89), 22);
  const onStairs = f >= cue(92);
  return (
    <Night dur={dur} cam={pushIn({ x: 0.4, height: 8 }, 'medium')}>
      <SkyBackdrop era={ERA} moon={false} />
      <StormCloud x={-3} y={0} w={14} z={-8} c="#1D2A45" seed="sr1" />
      <Plane727 x={8.4} y={8.0} z={-1} s={2.0} stairs={Math.round(down * 4) / 4} beacon={Math.floor(f / 8) % 2 === 0} />
      {onStairs && <Cooper x={0.75} y={5.25} s={0.5} z={-0.6} bag p={{ armR: -0.2, lean: 0.06 }} />}
    </Night>
  );
};

// ---------------------------------------------------------------- s14 the jump (tilt down)
export const Jump: React.FC<SceneProps> = ({ dur, cue }) => {
  const f = onTwos(useCurrentFrame());
  const j = cue(95);
  const t = Math.max(0, f - j);
  const y = 12.9 - 12 * Math.pow(Math.min(t, 70) / 50, 2);
  const x = -0.5 + t * 0.03;
  return (
    <Night dur={dur} cam={tilt({ x: 0, height: 8 }, 13, 3, 'wide')}>
      <ForestBackdrop era={ERA} moon={false} />
      <StormCloud x={0} y={17} w={20} z={-6} c="#1D2A45" seed="jc" />
      <Plane727 x={5.0} y={16.3} z={-1.2} s={1.6} stairs={1} />
      {y > -3 && <Cooper x={x} y={y} s={0.65} z={-0.4} rot={t * 0.06} bag p={{ armR: t > 0 ? -0.6 : -0.2, armL: t > 0 ? 0.5 : 0 }} />}
      <Canopy y={0.6} z={1.4} seed="jcan" />
    </Night>
  );
};

// ---------------------------------------------------------------- river (s15-s17)
const RiverBank: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <ForestBackdrop era={ERA} />
    <Box x={0} y={0.4} w={70} h={1.6} c="#0B1628" z={-4} shadow={false} />
    {Array.from({ length: 9 }).map((_, i) => (
      <Box key={i} x={-5.5 + ((i * 1.37 + (Math.floor(f / 8) % 2) * 0.3) % 1) * 0.2 + (i % 2) * 0.4} y={0.25 + i * 0.12} w={0.5 + (i % 3) * 0.35} h={0.04} c={NIGHT.moon} z={-3.9} shadow={false} rough={0} />
    ))}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}><planeGeometry args={[80, 8]} /><Mat color="#1C1F27" /></mesh>
    <PaperCut pts={[[-30, -0.4], [30, -0.4], [30, 0.12], [-30, 0.18]]} color="#1C1F27" z={-2.5} rough={0.05} seed="sand" />
  </group>
);

const BOY = { body: CAST.kid, stripe: '#26304A', hair: '#2A2230', skin: CAST.skin, cheek: null };

export const River: React.FC<SceneProps> = ({ dur }) => {
  const f = onTwos(useCurrentFrame());
  return (
    <Night dur={dur} cam={slide({ x: 0, height: 6 }, 'wide')}>
      <RiverBank f={f} />
      {/* tent: two panels + dark flap, pegged to the sand */}
      <PaperCut pts={[[-4.4, 0], [-2.4, 3.2], [-0.4, 0]]} color="#22304D" z={-1.2} rough={0.02} seed="tent" />
      <PaperCut pts={[[-2.9, 0], [-2.4, 2.2], [-1.9, 0]]} color="#0B1220" z={-1.15} rough={0.01} seed="flap" />
      <Person x={1.0} s={0.8}>
        <Witness pose={pose({ ...EXPR.neutral, headTilt: snap(f, [[0, 0], [40, -0.08]]), armR: snap(f, [[0, 0], [50, 0.3]]) })} {...BOY} />
      </Person>
    </Night>
  );
};

export const Dig: React.FC<SceneProps> = ({ dur }) => {
  const f = onTwos(useCurrentFrame());
  const beat = Math.floor(f / 6) % 2;
  return (
    <Night dur={dur} cam={pushIn({ x: 0.4, height: 5 }, 'medium')}>
      <RiverBank f={f} />
      <PaperCut pts={[[0.6, 0], [1.4, 0.55], [2.6, 0.5], [3.2, 0]]} color="#2A2D35" z={0.4} rough={0.04} seed="mound" />
      <Person x={0} s={0.85}>
        <Witness pose={pose({ ...EXPR.neutral, lean: -0.22, armR: beat ? 1.0 : 0.6, armL: beat ? -0.2 : 0.1, headTilt: -0.1 })} {...BOY} />
      </Person>
      {beat === 1 && [0, 1, 2].map((i) => <Disc key={i} x={1.6 + i * 0.35} y={0.7 + (i % 2) * 0.3} r={0.07} c="#3A3D46" z={0.5} />)}
    </Night>
  );
};

export const Found: React.FC<SceneProps> = ({ dur }) => {
  const f = onTwos(useCurrentFrame());
  const pupils = snap(f, [[0, 0], [2, 1.25], [6, 1]], 2);
  return (
    <Night dur={dur} cam={revealCut({ x: 0, height: 4.83 })}>
      <RiverBank f={f} />
      <Person x={0} s={0.85}>
        <Witness pose={pose({ ...EXPR.reveal, pupils, armR: 0.7, armL: -0.7 })} {...BOY} />
      </Person>
      {/* the ransom cash, decayed: the one amber clue */}
      <CashBundle x={-0.45} y={2.35} w={0.8} rot={0.15} z={0.7} clue old />
      <CashBundle x={0.4} y={2.25} w={0.8} rot={-0.1} z={0.72} clue old />
      <CashBundle x={0} y={2.65} w={0.75} rot={0.05} z={0.74} clue old />
    </Night>
  );
};

// ---------------------------------------------------------------- s18 serial numbers
export const Serial: React.FC<SceneProps> = ({ dur, cue }) => {
  const f = onTwos(useCurrentFrame());
  const match = f >= cue(130);
  const stamp = match ? (f < cue(130) + 2 ? 1.3 : 1) : 0;
  return (
    <Night dur={dur} cam={pushIn({ x: 0, y: 0, height: 6.2 }, 'close')}>
      <Box x={0} y={5} w={12} h={12} c="#0B1220" z={-0.5} shadow={false} />
      {/* a decayed $20 from the sand */}
      <group position={[0, 6.35, 0.2]} rotation={[0, 0, 0.04]}>
        <Box x={0} y={0} w={2.1} h={0.92} c="#5A6456" rough={0.05} />
        <Disc x={0} y={0} r={0.3} c="#6B7466" sx={0.8} sy={1} z={0.02} />
        <Label x={0} y={0.3} z={0.03} w={1.8} h={0.22} lines={['L  · · · · · · · ·  A']} bg={null} fg="#11161E" mono />
        <Box x={0.75} y={-0.25} w={0.5} h={0.4} c="#0B1220" z={0.03} shadow={false} rot={0.5} />
      </group>
      {/* the FBI ransom list */}
      <group position={[0, 5.3, 0.25]} rotation={[0, 0, -0.03]}>
        <Box x={0} y={0} w={2.15} h={1.15} c="#8E95A3" />
        <Label x={0} y={0.32} z={0.03} w={1.95} h={0.32} lines={['FBI · RANSOM SERIALS']} bg={null} fg="#11161E" />
        <Label x={0} y={-0.12} z={0.03} w={1.9} h={0.5} lines={['L · · · · · · · · A', 'L · · · · · · · · A']} bg={null} fg="#11161E" mono />
      </group>
      {stamp > 0 && (
        <group position={[0.35, 5.75, 0.5]} rotation={[0, 0, -0.16]} scale={[stamp, stamp, 1]}>
          <Box x={0} y={0} w={1.5} h={0.5} c="#B3261E" rough={0.03} />
          <Box x={0} y={0} w={1.35} h={0.37} c="#0B1220" z={0.01} shadow={false} rough={0.02} />
          <Label x={0} y={0} z={0.02} w={1.3} h={0.34} lines={['MATCH']} bg={null} fg="#D2493F" />
        </group>
      )}
    </Night>
  );
};

// ---------------------------------------------------------------- s19 still no body
export const Empty: React.FC<SceneProps> = ({ dur }) => {
  const f = onTwos(useCurrentFrame());
  return (
    <Night dur={dur} cam={pullBack({ x: 0, height: 8 }, 'wide')}>
      <ForestBackdrop era={ERA} />
      {[0, 1].map((i) => (
        <mesh key={i} position={[((f * 0.01 + i * 7) % 14) - 7, 2.2 + i * 1.4, -3 + i]}>
          <planeGeometry args={[18, 0.9]} />
          <Mat color={NIGHT.moon} flat opacity={0.06} />
        </mesh>
      ))}
      <Canopy y={-0.2} z={1.3} seed="ecan" />
    </Night>
  );
};
