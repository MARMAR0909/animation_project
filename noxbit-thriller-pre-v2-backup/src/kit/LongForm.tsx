import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from 'remotion';
import { onTwos } from '../lib/anim';

// Reusable long-form pieces, all in the Archive palette. Everything that
// appears does so on twos, with one in-between, to match the characters.

const NAVY = '#12172B';
const PANEL = '#1A2036';
const TEXT = '#E8E4D8';
const MUTED = '#A3ABC4';
const RIM = '#8C96C8';
const CLUE = '#F2A93B';
const PAPER = '#E8DCC4';

const pop = (f: number, at: number) => (f < at ? 0 : f < at + 2 ? 1.12 : 1);

/* ------------------------------------------------------------------ */
/** Chapter card: small "PART n" then a title typed out letter by letter. */
export const TitleCard: React.FC<{ part: string; title: string; perLetter?: number }> = ({ part, title, perLetter = 2 }) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const shown = Math.max(0, Math.floor((f - 10) / perLetter));
  const text = title.slice(0, shown);
  return (
    <AbsoluteFill style={{ background: NAVY, alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter, sans-serif' }}>
      {title.split('').map((_, i) => (
        <Sequence key={i} from={10 + i * perLetter} durationInFrames={4}>
          {title[i] !== ' ' && <Audio src={staticFile('sfx/type-tick.wav')} volume={0.5} />}
        </Sequence>
      ))}
      <div style={{ color: MUTED, fontSize: 34, letterSpacing: '0.4em', fontWeight: 700, opacity: f >= 2 ? 1 : 0 }}>{part}</div>
      <div style={{ width: f >= 4 ? 160 : 0, height: 4, background: RIM, margin: '28px 0' }} />
      <div style={{ color: TEXT, fontSize: 96, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.02em', minHeight: 116 }}>
        {text}
        <span style={{ opacity: Math.floor(frame / 8) % 2 ? 1 : 0, color: RIM }}>▌</span>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
export type TLEvent = { date: string; label: string; clue?: boolean };

/** Horizontal timeline. The line draws, then each event pops in `every` frames apart. */
export const Timeline: React.FC<{ title: string; events: TLEvent[]; every?: number }> = ({ title, events, every = 18 }) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const draw = interpolate(frame, [0, 20], [0, 100], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: NAVY, fontFamily: 'Inter, sans-serif', padding: 120, boxSizing: 'border-box' }}>
      <div style={{ color: MUTED, fontSize: 30, letterSpacing: '0.3em', fontWeight: 700 }}>{title}</div>
      <div style={{ position: 'relative', flex: 1 }}>
        <div style={{ position: 'absolute', left: 0, top: '50%', height: 6, width: `${draw}%`, background: RIM, borderRadius: 3 }} />
        {events.map((e, i) => {
          const at = 14 + i * every;
          const s = pop(f, at);
          const x = events.length === 1 ? 50 : 4 + (i * 92) / (events.length - 1);
          const up = i % 2 === 0;
          return (
            <div key={i} style={{ position: 'absolute', left: `${x}%`, top: '50%', transform: `translate(-50%, -50%) scale(${s})`, opacity: s ? 1 : 0 }}>
              {f >= at && <Sequence from={at} durationInFrames={10}><Audio src={staticFile('sfx/type-tick.wav')} volume={0.7} /></Sequence>}
              <div style={{ width: 34, height: 34, borderRadius: 17, background: e.clue ? CLUE : TEXT, border: `6px solid ${NAVY}`, boxShadow: `0 0 0 4px ${e.clue ? CLUE : RIM}` }} />
              <div style={{ position: 'absolute', left: '50%', width: 320, transform: 'translateX(-50%)', textAlign: 'center', ...(up ? { bottom: 70 } : { top: 70 }) }}>
                <div style={{ color: e.clue ? CLUE : RIM, fontSize: 32, fontWeight: 800 }}>{e.date}</div>
                <div style={{ color: TEXT, fontSize: 30, fontWeight: 600, lineHeight: 1.25, marginTop: 8 }}>{e.label}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
export type Card = { id: string; title: string; note?: string; x: number; y: number; clue?: boolean }; // x,y in % of frame
export type Link = [string, string];

/** Evidence board: paper cards pinned to the Archive wall, joined by threads. */
export const EvidenceBoard: React.FC<{ cards: Card[]; links: Link[]; every?: number }> = ({ cards, links, every = 14 }) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const byId = Object.fromEntries(cards.map((c, i) => [c.id, { ...c, at: 6 + i * every }]));
  const linksAt = 6 + cards.length * every;
  return (
    <AbsoluteFill style={{ background: '#151B30', fontFamily: 'Inter, sans-serif' }}>
      <AbsoluteFill style={{ background: 'repeating-linear-gradient(90deg, #171E35 0 120px, #141A2E 120px 124px)' }} />
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0 }}>
        {links.map(([a, b], i) => {
          const A = byId[a];
          const B = byId[b];
          if (!A || !B) return null;
          const p = interpolate(frame, [linksAt + i * 8, linksAt + i * 8 + 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const clue = A.clue || B.clue;
          return <line key={i} x1={A.x} y1={A.y} x2={A.x + (B.x - A.x) * p} y2={A.y + (B.y - A.y) * p} stroke={clue ? CLUE : RIM} strokeWidth={0.35} vectorEffect="non-scaling-stroke" style={{ strokeWidth: 5 }} />;
        })}
      </svg>
      {cards.map((c, i) => {
        const at = 6 + i * every;
        const s = pop(f, at);
        const rot = ((i * 37) % 9) - 4;
        return (
          <div key={c.id} style={{ position: 'absolute', left: `${c.x}%`, top: `${c.y}%`, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${s})`, opacity: s ? 1 : 0 }}>
            {f >= at && <Sequence from={at} durationInFrames={20}><Audio src={staticFile('sfx/file-close.wav')} volume={0.35} /></Sequence>}
            <div style={{ width: 340, background: PAPER, padding: '28px 26px', boxShadow: '12px 14px 0 rgba(0,0,0,0.5)', borderTop: c.clue ? `12px solid ${CLUE}` : `12px solid ${RIM}` }}>
              <div style={{ color: '#2A211A', fontSize: 34, fontWeight: 900, textTransform: 'uppercase', lineHeight: 1.05 }}>{c.title}</div>
              {c.note && <div style={{ color: '#4A3F33', fontSize: 24, fontWeight: 500, marginTop: 10, lineHeight: 1.3 }}>{c.note}</div>}
            </div>
            <div style={{ position: 'absolute', top: -6, left: '50%', width: 26, height: 26, borderRadius: 13, background: c.clue ? CLUE : '#C9D0E6', transform: 'translateX(-50%)', boxShadow: '3px 3px 0 rgba(0,0,0,0.4)' }} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
export type Pin = { x: number; y: number; label: string; clue?: boolean }; // 0–1000 map units

/**
 * Paper map. `land` is one or more SVG path strings in a 1000 x 1000 box –
 * trace real coastlines from a public-domain map (e.g. Natural Earth) for
 * real cases. The route draws itself, then the pins drop.
 */
export const MapCard: React.FC<{ title: string; land: string[]; route: [number, number][]; pins: Pin[]; water?: string }> = ({
  title, land, route, pins, water = '#1B2340',
}) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const d = route.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  const len = route.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - route[i][0], y - route[i][1]), 0);
  const draw = interpolate(frame, [10, 50], [len, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: NAVY, alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ position: 'absolute', top: 60, left: 0, right: 0, textAlign: 'center', color: MUTED, fontSize: 30, letterSpacing: '0.3em', fontWeight: 700 }}>{title}</div>
      <svg viewBox="0 0 1000 1000" style={{ width: '62%', height: '80%', filter: 'drop-shadow(14px 16px 0 rgba(0,0,0,0.5))' }}>
        <rect x="0" y="0" width="1000" height="1000" fill={water} />
        {land.map((p, i) => <path key={i} d={p} fill={PAPER} stroke="#B9AD92" strokeWidth={3} />)}
        <path d={d} fill="none" stroke={RIM} strokeWidth={10} strokeDasharray={`${len} ${len}`} strokeDashoffset={draw} strokeLinecap="round" />
        {pins.map((p, i) => {
          const at = 54 + i * 10;
          const s = pop(f, at);
          return (
            <g key={i} transform={`translate(${p.x} ${p.y}) scale(${s})`} opacity={s ? 1 : 0}>
              {p.clue ? (
                <g stroke={CLUE} strokeWidth={14} strokeLinecap="round"><line x1={-22} y1={-22} x2={22} y2={22} /><line x1={22} y1={-22} x2={-22} y2={22} /></g>
              ) : (
                <circle r={16} fill={TEXT} stroke={NAVY} strokeWidth={6} />
              )}
              <text x={30} y={10} fill={p.clue ? CLUE : '#2A211A'} fontSize={38} fontWeight={800} fontFamily="Inter, sans-serif" stroke={p.clue ? NAVY : PAPER} strokeWidth={8} paintOrder="stroke">{p.label}</text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/** End screen for long form: leaves the right half clear for YouTube end-screen elements. */
export const EndCard: React.FC<{ line: string; next: string }> = ({ line, next }) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  return (
    <AbsoluteFill style={{ background: NAVY, fontFamily: 'Inter, sans-serif', padding: 120, boxSizing: 'border-box', justifyContent: 'center' }}>
      <div style={{ color: TEXT, fontSize: 64, fontWeight: 900, maxWidth: 760, lineHeight: 1.1, opacity: f >= 4 ? 1 : 0 }}>{line}</div>
      <div style={{ color: MUTED, fontSize: 32, fontWeight: 600, marginTop: 34, maxWidth: 760, opacity: f >= 14 ? 1 : 0 }}>Next file: <span style={{ color: RIM }}>{next}</span></div>
      <div style={{ position: 'absolute', right: 120, top: 150, bottom: 150, width: 760, border: `4px dashed ${PANEL}`, borderRadius: 24 }} />
    </AbsoluteFill>
  );
};
