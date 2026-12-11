import React from 'react';
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';

/** Film grain, re-seeded on twos. Put it last, over everything. */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.11 }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <svg width={width} height={height} style={{ position: 'absolute', inset: 0, opacity, mixBlendMode: 'overlay', pointerEvents: 'none' }}>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={Math.floor(frame / 2)} />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
};

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.75 }) => (
  <AbsoluteFill style={{ pointerEvents: 'none', background: `radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(5,7,15,${strength}) 100%)` }} />
);

/** Paper-cut rain: short slanted strokes, redrawn on twos. */
export const Rain: React.FC<{ count?: number; color?: string; opacity?: number }> = ({ count = 120, color = '#A8957A', opacity = 0.45 }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = Math.floor(frame / 2);
  return (
    <svg width={width} height={height} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity }}>
      {Array.from({ length: count }).map((_, i) => {
        const speed = 90 + random(`rs${i}`) * 60;
        const x0 = random(`rx${i}`) * (width + 300);
        const y = (random(`ry${i}`) * height + f * speed) % (height + 100) - 50;
        const x = x0 - (y / height) * 260;
        const len = 30 + random(`rl${i}`) * 40;
        return <line key={i} x1={x} y1={y} x2={x - len * 0.35} y2={y + len} stroke={color} strokeWidth={3} strokeLinecap="round" />;
      })}
    </svg>
  );
};

/** Small case tag at the top of the frame. */
export const CaseTag: React.FC<{ text: string; unverified?: boolean }> = ({ text, unverified }) => (
  <div style={{ position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
    <div style={{ color: unverified ? '#CFC6D8' : '#A3ABC4', fontFamily: 'Inter, sans-serif', fontSize: 32, letterSpacing: '0.3em', fontWeight: 700, borderTop: `3px solid ${unverified ? '#D2493F' : '#8C96C8'}`, borderBottom: `3px solid ${unverified ? '#D2493F' : '#8C96C8'}`, padding: '10px 24px' }}>
      {text}
    </div>
  </div>
);
