// ENGINE characters/mouths: the full talking-mouth set of the Noodle family (Noodle + Clerk): one drawing per Rhubarb cue, in the same navy
// ink as the rest of the body. Used while Pose.mv is set (PersonP.talk + real mouth cues, chars/lipsync.ts lipShape); without talking the
// face keeps the expression's own mouth (charparts mouthTex).
//   X rest            closed, relaxed line                 A  P B M         pressed shut, a little shorter and thicker
//   B K S T EE ...    slightly open, teeth together        C  EH AE         open, upper teeth + tongue
//   D AA              wide open, upper teeth + tongue      E  AO ER         rounded, half open
//   F UW OW W         small pucker                         G  F V           upper teeth on the lower lip
//   H L               open, tongue tip up behind the teeth
// `mood` = the expression's closed mouth (EXPR .m): it bends the corners a little up (smile, smirk, grin) or down (frown, wavy, pant).
// Anchor = the mouth centre (same anchor as mouthTex), canvas y down, face units.
import {mkTex, NOODLE_STYLE} from './NoodleCharacter';

export const MOUTH_SHAPES = ['X', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;
export type MouthShape = (typeof MOUTH_SHAPES)[number];
const DARK = '#561a30', TONGUE = '#e8737a', TEETH = '#ffffff', LW = 0.0112;
const bendOf = (mood?: string) => (mood === 'smile' || mood === 'grin' || mood === 'smirk' ? 1 : mood === 'frown' || mood === 'wavy' || mood === 'pant' ? -1 : 0);

/** vertical stretch of an open shape from the voice loudness (0..1): closed shapes never stretch */
export const jawScale = (shape: string, jaw = 0.5) => (shape === 'X' || shape === 'A' ? 1 : 0.82 + 0.34 * Math.round(Math.min(1, Math.max(0, jaw)) * 20) / 20);

export function talkMouthTex(shape: string, mood?: string) {
  const s = ((MOUTH_SHAPES as readonly string[]).includes(shape) ? shape : 'X') as MouthShape, b = bendOf(mood);
  return mkTex(`mouthN:${s}:${b}`, 0.16, 0.16, 0.08, 0.06, 2000, (g) => {
    const ink = NOODLE_STYLE.ink, c = 0.007 * b;   // corner lift (m, up)
    g.strokeStyle = ink; g.lineWidth = LW;
    /** lips outline: half width w, upper lip height t, lower lip depth d (both from the corner line); corners lifted by c */
    const lips = (w: number, t: number, d: number) => {
      g.beginPath(); g.moveTo(-w, -c);
      g.bezierCurveTo(-w * 0.62, -t - 0.004, w * 0.62, -t - 0.004, w, -c);
      g.bezierCurveTo(w * 1.02, d * 0.72, w * 0.55, d, 0, d);
      g.bezierCurveTo(-w * 0.55, d, -w * 1.02, d * 0.72, -w, -c); g.closePath();
    };
    const open = (w: number, t: number, d: number, inside: () => void) => {
      lips(w, t, d); g.fillStyle = DARK; g.fill();
      g.save(); lips(w, t, d); g.clip(); inside(); g.restore();
      lips(w, t, d); g.strokeStyle = ink; g.lineWidth = LW; g.stroke();
    };
    const teeth = (h: number, t: number) => { g.fillStyle = TEETH; g.fillRect(-0.08, -t - 0.02, 0.16, h + 0.02); };
    const tongue = (w: number, d: number, up: number) => { g.beginPath(); g.ellipse(0, d + 0.004, w, up, 0, 0, Math.PI * 2); g.fillStyle = TONGUE; g.fill(); };
    const line = (w: number, bow: number, lw: number) => { g.beginPath(); g.moveTo(-w, -c); g.quadraticCurveTo(0, bow + c, w, -c - 0.001); g.lineWidth = lw; g.stroke(); };
    if (s === 'X') line(0.031, 0.004, LW);
    else if (s === 'A') {   // pressed lips: shorter, thicker, small pinch marks at the corners
      line(0.026, 0.001, LW * 1.25);
      for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 0.033, -c - 0.006); g.lineTo(k * 0.035, -c + 0.005); g.lineWidth = LW * 0.6; g.stroke(); }
    } else if (s === 'B') open(0.038, 0.009, 0.02, () => {
      g.fillStyle = TEETH; g.fillRect(-0.08, -0.05, 0.16, 0.1); g.beginPath(); g.moveTo(-0.05, 0.0062); g.lineTo(0.05, 0.0062); g.lineWidth = 0.0046; g.strokeStyle = ink; g.stroke(); });
    else if (s === 'C') open(0.037, 0.012, 0.04, () => { teeth(0.011, 0.012); tongue(0.024, 0.04, 0.014); });
    else if (s === 'D') open(0.042, 0.016, 0.066, () => { teeth(0.013, 0.016); tongue(0.029, 0.066, 0.025); });
    else if (s === 'E' || s === 'F') {   // rounded: the lips push forward, thicker ring
      const [rx, ry] = s === 'E' ? [0.026, 0.028] : [0.0145, 0.0165], cy = s === 'E' ? 0.013 : 0.008;
      g.beginPath(); g.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = DARK; g.fill();
      if (s === 'E') { g.save(); g.clip(); tongue(0.018, cy + ry, 0.011); g.restore(); g.beginPath(); g.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2); }
      g.lineWidth = LW * (s === 'F' ? 1.3 : 1.1); g.strokeStyle = ink; g.stroke();
    } else if (s === 'G') {   // upper teeth resting on the tucked lower lip
      open(0.035, 0.01, 0.019, () => { g.fillStyle = TEETH; g.fillRect(-0.027, -0.04, 0.054, 0.0545); g.beginPath(); g.moveTo(0, -0.012); g.lineTo(0, 0.012); g.lineWidth = 0.0036; g.strokeStyle = ink; g.stroke(); });
      g.beginPath(); g.moveTo(-0.02, 0.031); g.quadraticCurveTo(0, 0.036, 0.02, 0.031); g.lineWidth = LW * 0.6; g.stroke();   // lip crease
    } else open(0.037, 0.012, 0.045, () => {   // H: tongue tip lifted to the teeth
      teeth(0.011, 0.012); g.beginPath(); g.moveTo(-0.021, 0.06); g.quadraticCurveTo(-0.019, 0.004, 0, 0.001); g.quadraticCurveTo(0.019, 0.004, 0.021, 0.06); g.closePath(); g.fillStyle = TONGUE; g.fill();
      g.beginPath(); g.moveTo(0, 0.012); g.lineTo(0, 0.034); g.lineWidth = 0.0034; g.strokeStyle = '#b84a5a'; g.stroke(); });
  });
}
