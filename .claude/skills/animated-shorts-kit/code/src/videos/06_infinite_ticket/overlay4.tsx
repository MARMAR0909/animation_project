// STORY 2D layers for s09-s12: the cold fluorescent grade, the s12 darkness around the spotlight, the red REVOKED shock,
// and the contract with UNLIMITED circled. Every value is a pure function of the frame.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {CUES, SHOT_START} from './timeline';
import {SNAP} from './timing4';

const FONT = '"Archivo Black", Impact, sans-serif';
/** multiply pulls the warm reds out of everything under it; the faint screen lifts the shadows toward steel blue */
export const ColdGrade: React.FC<{f: number}> = ({f}) => f < SNAP ? null : (<>
  <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'multiply', backgroundColor: 'rgb(218,232,252)'}} />
  <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen', backgroundColor: 'rgb(8,11,22)'}} />
</>);
export const SpotVignette: React.FC<{f: number}> = ({f}) => f < SHOT_START.s12 ? null : (
  <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse 66% 44% at 50% 45%, rgba(2,6,20,0) 42%, rgba(2,6,20,.55) 72%, rgba(2,6,20,.86) 100%)'}} />
);
/** a red shock around the frame edge as the stamp hits */
export const VoidSlam: React.FC<{f: number}> = ({f}) => {
  const d = f - CUES.passVoided;
  if (d < 0 || d >= 16 || f >= SHOT_START.s12) return null;
  return <AbsoluteFill style={{pointerEvents: 'none', opacity: Math.exp(-d / 5), background: 'radial-gradient(ellipse 72% 52% at 50% 46%, rgba(214,20,10,0) 40%, rgba(214,20,10,.82) 100%)'}} />;
};
/** s12: the clause itself; a red pen circles UNLIMITED on the word */
export const Contract: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  const from = SHOT_START.s12 + 6, out = CUES.unlimitedCircle + 54;
  if (f < from || f >= out) return null;
  const k = width / 1080, inU = Math.min(1, (f - from) / 8), outU = Math.min(1, (out - f) / 7), draw = Math.min(1, Math.max(0, (f - CUES.unlimitedCircle) / 12));
  const line = (w: number) => <div style={{height: 14 * k, width: `${w}%`, background: '#aab6cc', borderRadius: 7 * k, margin: `${15 * k}px auto`}} />;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top: height * 0.095, left: width * 0.13, width: width * 0.7, opacity: inU * outU, transform: `translateY(${(1 - inU) * -40 * k}px) rotate(-2deg)`, background: '#f2f6fd', borderRadius: 16 * k, padding: `${22 * k}px ${34 * k}px ${26 * k}px`, boxShadow: `0 ${16 * k}px ${34 * k}px rgba(0,0,0,.55)`, textAlign: 'center'}}>
        <div style={{fontFamily: FONT, fontSize: 38 * k, color: '#13294d', letterSpacing: 5 * k}}>CONTRACT</div>
        {line(88)}
        <div style={{position: 'relative', display: 'inline-block', padding: `${8 * k}px ${34 * k}px`}}>
          <div style={{fontFamily: FONT, fontSize: 70 * k, color: '#13294d'}}>UNLIMITED</div>
          <svg viewBox="0 0 200 70" preserveAspectRatio="none" style={{position: 'absolute', left: -14 * k, top: -10 * k, width: `calc(100% + ${28 * k}px)`, height: `calc(100% + ${20 * k}px)`, overflow: 'visible'}}>
            <path d="M 152 8 C 100 -2, 12 6, 8 35 C 4 66, 110 70, 160 60 C 204 50, 202 16, 140 7 C 120 4, 96 6, 82 10" fill="none" stroke="#d3170d" strokeWidth={9 * k} vectorEffect="non-scaling-stroke" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} opacity={draw > 0 ? 1 : 0} />
          </svg>
        </div>
        {line(76)}
      </div>
    </AbsoluteFill>
  );
};
