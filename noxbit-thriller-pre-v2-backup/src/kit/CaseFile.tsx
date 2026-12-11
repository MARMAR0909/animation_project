import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, Easing } from 'remotion';
import { onTwos } from '../lib/anim';

/**
 * The case-file transition that opens and closes every story.
 * mode "open":  folder sits, cover flips open, camera dives into the page (36 frames).
 * mode "close": page fills screen, pulls back, cover slaps shut, stamp lands (40 frames).
 * Unverified files get violet-black paper, torn edges and a red stamp.
 */
export const CaseFile: React.FC<{
  mode: 'open' | 'close';
  caseNo?: string; // e.g. "001"; ignored for unverified
  title: string;
  unverified?: boolean;
  stamp?: string; // close only, e.g. "UNSOLVED" or "CLOSED"
  sound?: boolean;
  night?: boolean; // thriller tone: slate-navy folder, steel ink (no manila)
}> = ({ mode, caseNo = '001', title, unverified = false, stamp, sound = true, night = false }) => {
  const frame = useCurrentFrame();
  const f = onTwos(frame);
  const paper = unverified ? '#2C2540' : night ? '#1A2337' : '#D8C8A0';
  const paperInner = unverified ? '#3A3150' : night ? '#222C44' : '#EDE3C8';
  const ink = unverified ? '#CFC6D8' : night ? '#C3CAD6' : '#2A211A';
  const label = unverified ? 'NOXBIT · FILE ??? · DATE UNKNOWN' : `NOXBIT · CASE ${caseNo}`;
  const clip = unverified
    ? 'polygon(0% 2%, 8% 0%, 22% 1.5%, 37% 0%, 55% 2%, 71% 0.5%, 88% 2%, 100% 0%, 99% 30%, 100% 62%, 98.5% 100%, 76% 98.5%, 51% 100%, 30% 98%, 12% 100%, 0% 98.5%, 1.5% 64%, 0% 33%)'
    : 'none';

  let coverAngle: number; // 0 = closed, -165 = fully open
  let zoom: number;
  let fade: number;
  if (mode === 'open') {
    coverAngle = interpolate(f, [6, 18], [0, -165], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
    zoom = interpolate(frame, [20, 36], [1, 3.2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic) });
    fade = interpolate(frame, [28, 36], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  } else {
    zoom = interpolate(frame, [0, 14], [3.2, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
    fade = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: 'clamp' });
    coverAngle = interpolate(f, [14, 22], [-165, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad) });
  }
  const stampIn = mode === 'close' && stamp ? (f < 24 ? 0 : f < 26 ? 1.3 : 1) : 0;

  return (
    <AbsoluteFill style={{ background: night ? '#050811' : '#0D1123', opacity: fade, alignItems: 'center', justifyContent: 'center', perspective: 2200 }}>
      {sound && mode === 'open' && <Audio src={staticFile('sfx/file-open.wav')} startFrom={0} volume={0.8} />}
      {sound && mode === 'close' && (
        <>
          <Audio src={staticFile('sfx/file-close.wav')} startFrom={0} volume={0.9} />
        </>
      )}
      <div style={{ position: 'relative', width: 760, height: 980, transform: `scale(${zoom})` }}>
        {/* back of folder + page */}
        <div style={{ position: 'absolute', inset: 0, background: paper, borderRadius: 10, boxShadow: '18px 22px 0 rgba(0,0,0,0.45)', clipPath: clip }} />
        <div style={{ position: 'absolute', left: 40, right: 40, top: 60, bottom: 40, background: paperInner, padding: 48, boxSizing: 'border-box', fontFamily: 'Inter, sans-serif', color: ink, clipPath: clip }}>
          <div style={{ fontSize: 26, letterSpacing: '0.3em', fontWeight: 700, opacity: 0.7 }}>{label}</div>
          <div style={{ fontSize: 76, fontWeight: 900, lineHeight: 1.0, marginTop: 40, textTransform: 'uppercase' }}>{title}</div>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} style={{ height: 14, marginTop: i === 0 ? 60 : 26, width: `${88 - ((i * 23) % 35)}%`, background: ink, opacity: 0.18 }} />
          ))}
        </div>
        {/* cover */}
        <div
          style={{
            position: 'absolute', inset: 0, transformOrigin: 'left center', transform: `rotateY(${coverAngle}deg)`,
            backfaceVisibility: 'hidden', background: paper, borderRadius: 10, clipPath: clip,
            boxShadow: 'inset -6px 0 0 rgba(0,0,0,0.12)', fontFamily: 'Inter, sans-serif', color: ink,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28,
          }}
        >
          <div style={{ position: 'absolute', top: -46, left: 60, width: 260, height: 60, background: paper, borderRadius: '10px 10px 0 0' }} />
          <div style={{ fontSize: 30, letterSpacing: '0.35em', fontWeight: 800 }}>{label}</div>
          <div style={{ width: 120, height: 4, background: ink, opacity: 0.5 }} />
          <div style={{ fontSize: 64, fontWeight: 900, textAlign: 'center', padding: '0 60px', lineHeight: 1.05, textTransform: 'uppercase' }}>{title}</div>
          {unverified && (
            <div style={{ marginTop: 30, transform: 'rotate(-10deg)', border: '7px solid #D2493F', color: '#D2493F', padding: '10px 28px', fontSize: 60, fontWeight: 900, letterSpacing: '0.12em' }}>UNVERIFIED</div>
          )}
        </div>
        {stampIn > 0 && (
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 150, display: 'flex', justifyContent: 'center' }}>
            <div style={{ transform: `rotate(-9deg) scale(${stampIn})`, border: '8px solid #D2493F', color: '#D2493F', padding: '12px 34px', fontFamily: 'Inter, sans-serif', fontSize: 72, fontWeight: 900, letterSpacing: '0.14em', opacity: 0.92 }}>{stamp}</div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
