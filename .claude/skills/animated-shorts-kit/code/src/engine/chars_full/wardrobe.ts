// WARDROBE: optional, reusable clothing + accessory layers for the character rig. Pure texture overlays - the IK / pose solver is untouched.
//   outfit      'casual' | 'suit' | 'teller'      repaints the torso (shirt / jacket / collared shirt + waistcoat)
//   accessories {glasses, tie, idBadge, hat}      hat: 'none' | 'cap' | 'pilot'
// rig.tsx parents torso layers (outfit, tie, badge) to the torso group and head layers (glasses, hat) to the head group,
// so everything moves with the rig for free. Every texture is cached via mk() like the rest of charparts.
import {INK, SK, LOOKS, SHAPES, Who, View, PartTex, mk, fillInk, ell, poly, sackFor, sackPts, bodyDims} from './charparts';

export type OutfitKind = 'casual' | 'suit' | 'teller';
export type HatKind2 = 'none' | 'cap' | 'pilot' | 'scarf' | 'helmet';
export type Accessories = {glasses?: boolean; tie?: boolean; idBadge?: boolean; hat?: HatKind2; neckerchief?: string; paint?: boolean; chevrons?: boolean};   // neckerchief = colour; paint = paint dabs on the clothes

const EX = 0.075;   // same eye spacing the face uses
const dims = (who: Who, view: View) => {
  const L = LOOKS[who], {wt, wb} = bodyDims(L, view), W = Math.max(wt, wb) * 1.3 + 0.1;
  return {L, W, top: -SK.TOP, H: SK.TOP + SK.BOT + 0.1, ay: SK.TOP + 0.04};
};

/** does `outfit` need an overlay on top of this character's own body texture? (same-as-base suit / teller-less looks need none) */
export function needsOutfit(who: Who, outfit?: OutfitKind): outfit is OutfitKind {
  if (!outfit) return false;
  return !(outfit === 'suit' && LOOKS[who].outfit === 'suit');
}

/** torso repaint, same canvas frame as bodyTex so it registers exactly; clipped to the body silhouette, ends at the waist */
export function outfitTex(who: Who, view: View, outfit: OutfitKind): PartTex {
  const {L, W, top, H, ay} = dims(who, view), side = view === 'side', back = view === 'back', waist = -0.075;
  const pts = sackPts(top, SK.BOT, sackFor(who, view));
  return mk(`outfit:${outfit}:${who}:${view}`, W, H, W / 2, ay, 900, (g) => {
    g.save(); g.beginPath(); poly(g, pts); g.clip();
    g.beginPath(); g.rect(-0.5, top - 0.1, 1, waist - top + 0.1); g.clip();
    const fx = side ? 0.09 : 0, line = (a: [number, number][], w = 0.0075, c = INK) => { g.beginPath(); g.moveTo(...a[0]); for (const p of a.slice(1)) g.lineTo(...p); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
    const tri = (a: [number, number], b: [number, number], c: [number, number], col: string, w = 0.006) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.closePath(); fillInk(g, col, w); };
    if (outfit === 'casual') {            // tee + hoodie: hood ring at the neck, kangaroo pocket, drawstrings
      g.fillStyle = L.main; g.fillRect(-0.5, top - 0.1, 1, 1);
      if (back) { g.beginPath(); ell(g, 0, top + 0.07, 0.11, 0.07); fillInk(g, L.main, 0.0075); }
      else {
        g.beginPath(); ell(g, fx, top + 0.04, side ? 0.07 : 0.125, 0.07); fillInk(g, L.main, 0.0075);
        g.beginPath(); ell(g, fx, top + 0.03, side ? 0.045 : 0.085, 0.05); fillInk(g, '#2a2430', 0.005);
        if (!side) { line([[-0.045, top + 0.08], [-0.05, top + 0.24]], 0.006); line([[0.045, top + 0.08], [0.05, top + 0.24]], 0.006); }
        g.beginPath(); g.moveTo(fx - 0.13, waist - 0.14); g.lineTo(fx + 0.13, waist - 0.14); g.lineTo(fx + 0.15, waist); g.lineTo(fx - 0.15, waist); g.closePath(); fillInk(g, L.main, 0.006);
      }
    } else if (outfit === 'suit') {       // jacket: shirt wedge, two lapels, button
      g.fillStyle = L.main; g.fillRect(-0.5, top - 0.1, 1, 1);
      if (!back) {
        tri([fx - 0.07, top], [fx + 0.07, top], [fx, top + 0.27], L.second);
        tri([fx - 0.075, top - 0.005], [fx, top + 0.27], [fx - 0.13, top + 0.17], L.main);
        tri([fx + 0.075, top - 0.005], [fx, top + 0.27], [fx + 0.13, top + 0.17], L.main);
        g.beginPath(); g.arc(fx, top + 0.36, 0.009, 0, 7); fillInk(g, INK, 0.003);
      } else line([[0, top + 0.05], [0, waist]], 0.006);
    } else {                              // teller: white collared shirt + waistcoat (V-neck, buttons, pointed hem)
      g.fillStyle = L.second; g.fillRect(-0.5, top - 0.1, 1, 1);
      if (!back) {
        g.beginPath(); g.moveTo(-0.5, top + 0.02); g.lineTo(fx - 0.075, top + 0.03); g.lineTo(fx, top + 0.24); g.lineTo(fx + 0.075, top + 0.03); g.lineTo(0.5, top + 0.02);
        g.lineTo(0.5, waist); g.lineTo(fx + 0.04, waist + 0.02); g.lineTo(fx, waist - 0.02); g.lineTo(fx - 0.04, waist + 0.02); g.lineTo(-0.5, waist); g.closePath(); fillInk(g, L.main, 0.0075);
        if (!side) for (const y of [top + 0.3, top + 0.37, top + 0.44]) { g.beginPath(); g.arc(0, y, 0.01, 0, 7); fillInk(g, L.accent, 0.004); }
        tri([fx - 0.01, top + 0.02], [fx - 0.09, top + 0.0], [fx - 0.07, top + 0.1], '#fbf6ea');   // collar points
        tri([fx + 0.01, top + 0.02], [fx + 0.09, top + 0.0], [fx + 0.07, top + 0.1], '#fbf6ea');
      } else { g.beginPath(); g.rect(-0.5, top + 0.05, 1, waist - top - 0.05); fillInk(g, L.main, 0.0075); }
    }
    g.restore();
  });
}

/** torso accessories drawn over the outfit: tie (front/side) and a lanyard + ID badge. Same frame as bodyTex. */
export function torsoAccTex(who: Who, view: View, tie: boolean, badge: boolean, kerchief?: string, paint?: boolean, chevrons?: boolean): PartTex | null {
  if (view === 'back' || (!tie && !badge && !kerchief && !paint && !chevrons)) return null;
  const {L, W, top, H, ay} = dims(who, view), side = view === 'side', fx = side ? 0.09 : 0;
  return mk(`tacc:${who}:${view}:${+tie}${+badge}:${kerchief ?? ''}:${+!!paint}${chevrons ? ':chev' : ''}`, W, H, W / 2, ay, 900, (g) => {
    if (chevrons) {   // sergeant's three stripes on the chest
      const x = side ? fx - 0.03 : 0.075;
      for (let i = 0; i < 3; i++) { const y = top + 0.13 + i * 0.036; g.beginPath(); g.moveTo(x - 0.045, y + 0.028); g.lineTo(x, y); g.lineTo(x + 0.045, y + 0.028); g.lineWidth = 0.02; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.012; g.strokeStyle = L.accent; g.stroke(); }
    }
    if (paint) {   // paint dabs on the bib and legs
      ([[-0.07, 0.3, '#d0532f'], [0.06, 0.37, '#f2d26a'], [0.02, 0.24, '#f6f2e8'], [-0.04, 0.45, '#3f8a5a'], [0.09, 0.47, '#d0532f']] as [number, number, string][]).forEach(([x, y, c], i) => {
        g.fillStyle = c; g.beginPath(); ell(g, fx + x * (side ? 0.6 : 1), top + y, 0.019 - (i % 2) * 0.005, 0.013); g.fill(); g.beginPath(); g.arc(fx + x * (side ? 0.6 : 1) + 0.022, top + y + 0.014, 0.005, 0, 7); g.fill(); });
    }
    if (kerchief) {   // knotted neckerchief: band round the neck, point down the chest, two short tails
      g.beginPath(); g.moveTo(fx - 0.1, top + 0.005); g.quadraticCurveTo(fx, top + 0.075, fx + 0.1, top + 0.005); g.lineTo(fx + 0.025, top + 0.16); g.lineTo(fx, top + 0.19); g.lineTo(fx - 0.025, top + 0.16); g.closePath(); fillInk(g, kerchief, 0.007);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(fx, top + 0.065); g.lineTo(fx + s * 0.075, top + 0.14); g.lineTo(fx + s * 0.035, top + 0.15); g.closePath(); fillInk(g, kerchief, 0.006); }
      g.beginPath(); ell(g, fx, top + 0.065, 0.022, 0.018); fillInk(g, kerchief, 0.006);
    }
    if (tie) {
      const col = L.outfit === 'suit' || L.accent === L.second ? '#c4241c' : L.accent;
      g.beginPath(); g.moveTo(fx - 0.022, top + 0.03); g.lineTo(fx + 0.022, top + 0.03); g.lineTo(fx + 0.016, top + 0.075); g.lineTo(fx - 0.016, top + 0.075); g.closePath(); fillInk(g, col, 0.005);      // knot
      g.beginPath(); g.moveTo(fx - 0.015, top + 0.075); g.lineTo(fx + 0.015, top + 0.075); g.lineTo(fx + 0.038, top + 0.3); g.lineTo(fx, top + 0.34); g.lineTo(fx - 0.038, top + 0.3); g.closePath(); fillInk(g, col, 0.006);   // blade
    }
    if (badge) {
      const bx = side ? fx + 0.02 : -0.075, by = top + 0.34;
      g.beginPath(); g.moveTo(fx - 0.06, top + 0.01); g.lineTo(bx + 0.002, by - 0.012); g.moveTo(fx + 0.06, top + 0.01); g.lineTo(bx + 0.002, by - 0.012); g.lineWidth = 0.006; g.strokeStyle = '#2f6fb5'; g.stroke();   // lanyard
      g.beginPath(); g.roundRect(bx - 0.034, by - 0.01, 0.068, 0.088, 0.008); fillInk(g, '#f4f1e6', 0.005);
      g.beginPath(); g.rect(bx - 0.034, by - 0.01, 0.068, 0.02); g.fillStyle = '#2f6fb5'; g.fill();
      g.beginPath(); g.arc(bx, by + 0.034, 0.011, 0, 7); g.fillStyle = '#d9b48f'; g.fill();
      g.beginPath(); g.moveTo(bx - 0.022, by + 0.074); g.lineTo(bx + 0.022, by + 0.074); g.lineWidth = 0.004; g.strokeStyle = INK; g.stroke();
    }
  });
}

/** round glasses in the face frame (anchor = head centre, same as accTex) - for characters whose Look has none */
export function glassesTex(): PartTex {
  return mk('wardrobe:glasses', 0.44, 0.32, 0.22, 0.16, 1200, (g) => {
    for (const s of [-1, 1]) { g.beginPath(); g.arc(s * EX, 0.006, 0.043, 0, 7); g.lineWidth = 0.0095; g.strokeStyle = INK; g.stroke(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(); }
    g.beginPath(); g.moveTo(-EX + 0.043, 0.001); g.quadraticCurveTo(0, -0.011, EX - 0.043, 0.001); g.lineWidth = 0.0065; g.stroke();
  });
}

/** replacement headwear in the same frame as hatTex (anchor = head centre). cap = baseball cap, pilot = leather aviator cap + goggles */
export function headwearTex(who: Who, view: View, kind: 'cap' | 'pilot' | 'scarf' | 'helmet'): PartTex {
  const L = LOOKS[who], k = L.headK ?? 1, rx = SK.RX * k, ry = SK.RY * k, by = -ry * 0.58, tilt = view === 'back' ? -SHAPES[who].tilt : SHAPES[who].tilt;
  const col = kind === 'pilot' ? '#7a5232' : (L.hatCol ?? L.accent), dark = kind === 'pilot' ? '#4a3120' : (L.hatBand ?? INK), side = view === 'side', back = view === 'back';
  return mk(`wardrobe:hat:${kind}:${who}:${view}`, rx * 3.2, ry * 2.6, rx * 1.6, ry * 1.85, 1100, (g) => {
    g.translate(0, by); g.rotate(tilt); g.translate(0, -by);
    if (kind === 'helmet') {   // round steel helmet with a flat brim, chin strap
      if (!back) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * rx * 0.96, by + 0.02); g.quadraticCurveTo(s * rx * 0.98, by + 0.14, s * rx * 0.55, by + 0.24); g.lineWidth = 0.011; g.strokeStyle = dark; g.stroke(); }
      g.beginPath(); g.moveTo(-rx * 1.08, by + 0.01); g.bezierCurveTo(-rx * 1.08, by - 0.31, rx * 1.08, by - 0.31, rx * 1.08, by + 0.01); g.closePath(); fillInk(g, col);
      g.beginPath(); g.moveTo(-rx * 1.24, by + 0.015); g.quadraticCurveTo(0, by - 0.045, rx * 1.24, by + 0.015); g.quadraticCurveTo(0, by + 0.045, -rx * 1.24, by + 0.015); g.closePath(); fillInk(g, col, 0.009);
      g.beginPath(); ell(g, -rx * 0.42, by - 0.145, 0.032, 0.014); g.fillStyle = 'rgba(255,255,255,.3)'; g.fill();
    } else if (kind === 'scarf') {   // tied headscarf over the crown, knot with two ears on top, dots
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(rx * 0.1, by - 0.165); g.quadraticCurveTo(rx * 0.1 + s * 0.05, by - 0.28, rx * 0.1 + s * 0.12, by - 0.24); g.quadraticCurveTo(rx * 0.1 + s * 0.08, by - 0.18, rx * 0.1, by - 0.15); g.closePath(); fillInk(g, col, 0.007); }
      const C = () => { g.moveTo(-rx * 1.06, by + 0.06); g.bezierCurveTo(-rx * 1.14, by - 0.24, rx * 1.14, by - 0.24, rx * 1.06, by + 0.06); g.quadraticCurveTo(0, by - 0.045, -rx * 1.06, by + 0.06); g.closePath(); };
      g.beginPath(); C(); g.fillStyle = col; g.fill();
      g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = '#f6eedc'; for (let r = 0; r < 4; r++) for (let x = -rx * 1.1 + (r % 2) * 0.03; x < rx * 1.1; x += 0.06) { g.beginPath(); g.arc(x, by - 0.15 + r * 0.048, 0.008, 0, 7); g.fill(); } g.restore();
      g.beginPath(); C(); g.lineWidth = 0.01; g.strokeStyle = INK; g.stroke();
      g.beginPath(); ell(g, rx * 0.1, by - 0.165, 0.024, 0.019); fillInk(g, col, 0.007);
    } else if (kind === 'cap') {
      g.beginPath(); g.moveTo(-rx * 0.98, by + 0.01); g.bezierCurveTo(-rx * 0.98, by - 0.27, rx * 0.98, by - 0.27, rx * 0.98, by + 0.01); g.quadraticCurveTo(0, by + 0.04, -rx * 0.98, by + 0.01); g.closePath(); fillInk(g, col);
      g.beginPath(); g.arc(0, by - 0.205, 0.012, 0, 7); fillInk(g, dark, 0.005);   // button
      if (!back) {   // bill: front = short lens under the crown, side = pushed forward
        g.beginPath();
        if (side) { g.moveTo(rx * 0.5, by - 0.01); g.quadraticCurveTo(rx * 1.35, by - 0.01, rx * 1.4, by + 0.035); g.quadraticCurveTo(rx * 0.9, by + 0.045, rx * 0.4, by + 0.03); }
        else { g.moveTo(-rx * 0.62, by + 0.01); g.quadraticCurveTo(0, by + 0.1, rx * 0.62, by + 0.01); g.quadraticCurveTo(0, by + 0.045, -rx * 0.62, by + 0.01); }
        g.closePath(); fillInk(g, dark);
      }
    } else {
      // leather cap hugging the skull, ear flaps, chin strap, goggles pushed up on the forehead
      g.beginPath(); g.moveTo(-rx * 1.0, by + 0.09); g.bezierCurveTo(-rx * 1.05, by - 0.28, rx * 1.05, by - 0.28, rx * 1.0, by + 0.09); g.lineTo(rx * 0.9, by + 0.03); g.quadraticCurveTo(0, by + 0.0, -rx * 0.9, by + 0.03); g.closePath(); fillInk(g, col);
      for (const s of [-1, 1]) { g.beginPath(); ell(g, s * rx * (side ? 0.2 : 0.97), by + 0.12, 0.04, 0.085); fillInk(g, col, 0.008); }
      if (!back) {
        g.beginPath(); g.rect(-rx * 0.96, by - 0.012, rx * 1.92, 0.032); fillInk(g, dark, 0.005);   // goggle strap
        const gx = side ? [rx * 0.4] : [-rx * 0.34, rx * 0.34];
        for (const x of gx) { g.beginPath(); g.arc(x, by + 0.004, 0.04, 0, 7); fillInk(g, '#9fd3e6', 0.007); g.beginPath(); g.arc(x - 0.01, by - 0.006, 0.01, 0, 7); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); }
      }
    }
  });
}
