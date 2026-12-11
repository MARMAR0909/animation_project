import React, { useLayoutEffect } from 'react';
import { AbsoluteFill, interpolate, Easing, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';

type V3 = [number, number, number];

const CameraMove: React.FC<{ from: V3; to: V3; look: V3; lookTo?: V3; dur: number; shake?: number }> = ({
  from, to, look, lookTo, dur, shake = 0,
}) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    // the camera runs on ones (smooth); characters run on twos
    const t = interpolate(frame, [0, Math.max(1, dur - 1)], [0, 1], {
      extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic),
    });
    const lt = lookTo ?? look;
    const k = Math.max(0, 1 - frame / 8) * shake;
    camera.position.set(
      from[0] + (to[0] - from[0]) * t + k * Math.sin(frame * 3.1),
      from[1] + (to[1] - from[1]) * t + k * Math.cos(frame * 2.3),
      from[2] + (to[2] - from[2]) * t,
    );
    camera.lookAt(look[0] + (lt[0] - look[0]) * t, look[1] + (lt[1] - look[1]) * t, look[2] + (lt[2] - look[2]) * t);
    camera.updateProjectionMatrix();
  }, [frame, camera, from, to, look, lookTo, dur, shake]);
  return null;
};

/**
 * One shot: a three.js scene with a camera move over `dur` frames.
 * Characters stand at z = 0, feet at y = 0; the Archivist is ~8.7 units tall.
 * Handy distances (fov 30): vertical close-up on a head ≈ 8, one character
 * full-body ≈ 20, two characters ≈ 30.
 */
export const Stage: React.FC<{
  dur: number;
  from: V3;
  to?: V3;
  look: V3;
  lookTo?: V3;
  shake?: number;
  bg?: string;
  fog?: [number, number];
  ambient?: number;
  lamp?: { pos: V3; intensity: number; color?: string };
  children: React.ReactNode;
}> = ({ dur, from, to, look, lookTo, shake, bg = '#0D1123', fog = [45, 110], ambient = 0.95, lamp, children }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      <ThreeCanvas width={width} height={height} flat linear camera={{ fov: 30, near: 0.1, far: 120, position: from }}>
        <CameraMove from={from} to={to ?? from} look={look} lookTo={lookTo} dur={dur} shake={shake} />
        <color attach="background" args={[bg]} />
        <fog attach="fog" args={[bg, fog[0], fog[1]]} />
        <ambientLight intensity={Math.PI * ambient} />
        {lamp && <pointLight position={lamp.pos} color={lamp.color ?? '#F2A93B'} intensity={lamp.intensity} distance={0} decay={2} />}
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
