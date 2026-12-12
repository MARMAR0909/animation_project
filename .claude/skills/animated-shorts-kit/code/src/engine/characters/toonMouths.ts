// TOON CAST mouths (CLAUDE.md s15): the reference cartoons keep the mouth SMALL and simple (a thin ink curve, a little smirk, a wavy line
// when worried, a small dark "o" while talking) and let the eyes and brows act. The Noodle set (big open mouths with teeth + tongue) read
// as "horrid" on the big round toon heads, so every toon-cast person draws these instead: expression mouths (EXPR .m kinds) and the
// Rhubarb talking shapes ('T' + cue). Face units, anchor = the mouth centre, canvas y down (same anchor as the Noodle mouths).
import {mkTex, NOODLE_STYLE} from './NoodleCharacter';

const DARK = '#3A1422', LW = 0.0095;
/** k = an expression mouth (line smile grin teeth frown smirk o wavy pant grit) or a talking cue 'TX' .. 'TH' */
export function toonMouthTex(k: string) {
  return mkTex(`toonMouth:${k}`, 0.12, 0.08, 0.06, 0.04, 2000, (g) => {
    const ink = NOODLE_STYLE.ink;
    g.strokeStyle = ink; g.lineWidth = LW; g.lineCap = 'round'; g.lineJoin = 'round';
    const curve = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); };
    const dimples = (w: number, y: number) => { g.lineWidth = LW * 0.75; curve(-w - 0.006, y - 0.007, -w - 0.002, y, -w + 0.001, y + 0.006); curve(w + 0.006, y - 0.007, w + 0.002, y, w - 0.001, y + 0.006); g.lineWidth = LW; };
    const hole = (rx: number, ry: number, rot = 0) => { g.beginPath(); g.ellipse(0, 0, rx, ry, rot, 0, Math.PI * 2); g.fillStyle = DARK; g.fill(); g.lineWidth = LW * 0.9; g.stroke(); };
    switch (k) {
      case 'smile': curve(-0.038, -0.011, 0, 0.022, 0.038, -0.011); dimples(0.038, -0.011); break;   // a wide upturned U with the corners tucked
      case 'smirk': curve(-0.022, 0.004, 0.006, 0.01, 0.032, -0.01); break;
      case 'frown': curve(-0.026, 0.008, 0, -0.008, 0.026, 0.008); break;
      case 'wavy': g.beginPath(); g.moveTo(-0.03, 0.002);
        for (let i = 1; i <= 24; i++) { const x = -0.03 + (0.06 * i) / 24; g.lineTo(x, 0.002 + 0.0045 * Math.sin((i / 24) * Math.PI * 4)); }
        g.stroke(); break;
      case 'grin': {   // a wide open crescent smile: the top lip curves UP into raised corners, a deep round bottom, dark inside, tongue
        const W = 0.044, C = -0.015;
        const lips = () => { g.beginPath(); g.moveTo(-W, C); g.quadraticCurveTo(0, 0.004, W, C); g.bezierCurveTo(0.036, 0.03, -0.036, 0.03, -W, C); g.closePath(); };
        lips(); g.fillStyle = DARK; g.fill(); g.save(); g.clip(); g.beginPath(); g.ellipse(0.004, 0.027, 0.021, 0.011, 0, 0, Math.PI * 2); g.fillStyle = '#C2596A'; g.fill(); g.restore();
        lips(); g.lineWidth = LW * 0.9; g.stroke(); dimples(W, C); break; }   // restore() keeps the tongue path: rebuild the lips before the outline
      case 'o': hole(0.011, 0.014); break;
      case 'teeth': hole(0.016, 0.019); break;            // shock / fake: a bigger "o"
      case 'pant': hole(0.014, 0.01, 0.15); break;
      case 'grit': g.beginPath(); g.roundRect(-0.026, -0.008, 0.052, 0.016, 0.005); g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = LW * 0.9; g.stroke();
        g.lineWidth = LW * 0.5; g.beginPath(); g.moveTo(-0.024, 0); g.lineTo(0.024, 0); g.stroke(); break;
      // talking (Rhubarb cues): small and dark, the size follows the vowel
      case 'TA': curve(-0.022, 0, 0, 0.002, 0.022, 0); break;
      case 'TB': hole(0.02, 0.005); break;
      case 'TC': hole(0.019, 0.011); break;
      case 'TD': hole(0.022, 0.016); break;
      case 'TE': hole(0.014, 0.014); break;
      case 'TF': hole(0.009, 0.009); break;
      case 'TG': hole(0.017, 0.007); break;
      case 'TH': hole(0.017, 0.012); break;
      case 'TX': default: curve(-0.022, 0, 0, 0.004, 0.022, 0); break;   // 'line', rest
    }
  });
}
