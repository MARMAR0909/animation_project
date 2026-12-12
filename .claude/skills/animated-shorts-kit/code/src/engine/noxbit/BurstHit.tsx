// BURST HIT (DIRECTING KIT, CLAUDE.md s15): the full-screen comic burst the reference Shorts cut to on their biggest beat (the
// submarine's blue starburst): coloured rays fill the screen edges for ~7 frames around a see-through window on the subject.
// 2D: render it from set.tsx `Overlay` with REAL frames (like SpeedLines). Use it on 1-2 beats per Short, never more.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {SfxCue} from '../audio/sfxSync';

/** `fade` (opt-in, Short #13): fade-out frames at the end of `len` (omitted = the original ~30 % of len, which snapped off in 1-2 frames) */
export const BurstHit: React.FC<{startFrame: number; frame: number; len?: number; color?: string; rays?: number; center?: [number, number]; fade?: number}> =
  ({startFrame, frame, len = 8, color = '#2563EB', rays = 28, center = [0.5, 0.42], fade}) => {
  const d = frame - startFrame; if (d < 0 || d >= len) return null;
  // the rays fill the screen EDGES; the middle is a see-through window that opens up, so the character (crash-zoomed) stays visible
  const k = d / len, spin = d * 2.2, hole = 30 + 8 * Math.min(1, d / 3), op = fade ? Math.min(1, (len - d) / (fade + 1)) : k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
  const cx = center[0] * 100, cy = center[1] * 100, id = `burst${startFrame}`;
  return (<AbsoluteFill style={{opacity: op}}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">
      <defs><mask id={id}><rect width="100" height="100" fill="#fff" /><ellipse cx={cx} cy={cy} rx={hole} ry={hole * 0.62} fill="#000" /></mask></defs>
      <g mask={`url(#${id})`}>
        <rect width="100" height="100" fill="#ffffff" fillOpacity={0.92} />
        {Array.from({length: rays}, (_, i) => {
          const a0 = ((i / rays) * 360 + spin) * Math.PI / 180, a1 = (((i + 0.5) / rays) * 360 + spin) * Math.PI / 180, R = 160;
          return <polygon key={i} fill={color} points={`${cx},${cy} ${cx + Math.cos(a0) * R},${cy + Math.sin(a0) * R} ${cx + Math.cos(a1) * R},${cy + Math.sin(a1) * R}`} />;
        })}
      </g>
      <ellipse cx={cx} cy={cy} rx={hole} ry={hole * 0.62} fill="none" stroke="#ffffff" strokeWidth={1.6} />
    </svg>
  </AbsoluteFill>);
};
/** its sound (set.tsx SFX_EVENTS, real frames): a bright pop + a short sting under the flash */
export const burstSfx = (frame: number): SfxCue[] => [{frame, sound: 'pop', gainDb: -9}, {frame, sound: 'sting', gainDb: -14}];
