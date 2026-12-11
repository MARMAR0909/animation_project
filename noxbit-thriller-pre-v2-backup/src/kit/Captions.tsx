import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { onTwos } from '../lib/anim';
import { Word, chunks } from './voice';

/**
 * Word-by-word captions for Shorts. Shows one short chunk at a time; the word
 * being spoken is bright, the rest dimmed. Kept inside the Shorts safe area:
 * clear of the like/comment buttons on the right and the title and channel
 * text along the bottom.
 *
 * `highlight` words (lower-case, no punctuation) get the amber clue colour –
 * use it for the ONE clue word in a story, nowhere else.
 */
export const Captions: React.FC<{
  words: Word[];
  highlight?: string[];
  y?: number; // vertical centre as a fraction of height (default 0.62)
}> = ({ words, highlight = [], y = 0.62 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = onTwos(frame) / fps; // captions pop on twos too
  const groups = React.useMemo(() => chunks(words), [words]);
  const group = groups.find((g) => t >= g[0].start - 0.05 && t < g[g.length - 1].end + 0.25);
  if (!group) return null;

  const vertical = height > width;
  const size = vertical ? 78 : 56;
  const since = t - group[0].start;
  const pop = since < 1 / 15 ? 0.9 : since < 2 / 15 ? 1.05 : 1;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          top: `${y * 100}%`,
          left: vertical ? 70 : 160,
          right: vertical ? 170 : 160, // keep clear of the Shorts action buttons
          transform: `translateY(-50%) scale(${pop})`,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0 0.28em',
          fontFamily: 'Inter, sans-serif',
          fontWeight: 900,
          fontSize: size,
          lineHeight: 1.1,
          textTransform: 'uppercase',
          letterSpacing: '0.01em',
          textAlign: 'center',
        }}
      >
        {group.map((w, i) => {
          const active = t >= w.start && t < w.end + 0.08;
          const said = t >= w.start;
          const clean = w.word.toLowerCase().replace(/[^a-z0-9']/g, '');
          const clue = highlight.includes(clean);
          return (
            <span
              key={i}
              style={{
                color: clue ? '#F2A93B' : '#F4F1E8',
                opacity: said ? 1 : 0.35,
                transform: active ? 'translateY(-4px)' : 'none',
                display: 'inline-block',
                WebkitTextStroke: '10px #07090F',
                paintOrder: 'stroke fill',
                textShadow: '6px 6px 0 #07090F',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Debug overlay: draws the Shorts UI zones so you can check framing. */
export const ShortsSafeZones: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    <div style={{ position: 'absolute', right: 0, top: '38%', width: 150, bottom: '14%', background: 'rgba(255,0,0,0.18)' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '20%', background: 'rgba(255,0,0,0.18)' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '7%', background: 'rgba(255,0,0,0.12)' }} />
  </AbsoluteFill>
);
