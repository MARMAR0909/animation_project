// Torso paintings for the modern presets (Look.style). Shared by chars/ and chars_full/: the ink helpers come in as `kit`, so each
// tier keeps its own line weight. Called from bodyTex inside the body-silhouette clip; Looks without `style` never reach this file.
// The head covers roughly the top 0.12 m of the torso, so details start below that.

export type BodyStyle = 'openJacket' | 'hoodie' | 'blazer' | 'workVest' | 'business' | 'trench' | 'peacoat';   // V3.5: + business (suit + tie), trench (belted coat); LOOK LAB: + peacoat
type Pt = [number, number];
type Kit = {ink: string; fillInk: (g: CanvasRenderingContext2D, col: string, lw?: number) => void};
type Cols = {main: string; second: string; accent: string; pants?: string; trim?: string};

export function paintStyle(g: CanvasRenderingContext2D, style: BodyStyle, L: Cols, view: 'front' | 'side' | 'back', top: number, bot: number, kit: Kit) {
  const side = view === 'side', back = view === 'back', fx = side ? 0.09 : 0, waist = -0.075, trim = L.trim ?? L.main;
  const line = (a: Pt[], w = 0.0075, c = kit.ink) => { g.beginPath(); g.moveTo(...a[0]); for (const p of a.slice(1)) g.lineTo(...p); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const shape = (a: Pt[], col: string, w = 0.006) => { g.beginPath(); g.moveTo(...a[0]); for (const p of a.slice(1)) g.lineTo(...p); g.closePath(); kit.fillInk(g, col, w); };
  const dot = (x: number, y: number, r: number, col: string) => { g.beginPath(); g.arc(x, y, r, 0, 7); kit.fillInk(g, col, 0.004); };
  const trousers = (y: number) => { g.fillStyle = L.pants ?? L.main; g.fillRect(-0.5, y, 1, bot - y + 0.1); line([[-0.5, y], [0.5, y]]); };
  /** the two collar points of a shirt, opening at cx */
  const collar = (cx: number, col: string) => { for (const s of [-1, 1]) shape([[cx + s * 0.008, top + 0.125], [cx + s * 0.085, top + 0.085], [cx + s * 0.062, top + 0.175]], col); };

  if (style === 'business') {   // V3.5 crisp banker suit: white shirt wedge, long tie (accent) with a dimple, notched lapels, pocket square
    trousers(waist);
    if (back) { line([[0, top + 0.08], [0, bot - 0.02]], 0.005, 'rgba(36,23,38,.45)'); g.beginPath(); g.ellipse(0, top + 0.1, 0.08, 0.03, 0, 0, Math.PI); kit.fillInk(g, trim, 0.006); return; }
    const w = side ? 0.045 : 0.075;
    shape([[fx - w, top], [fx + w, top], [fx, top + 0.33]], L.second, 0.0075);
    shape([[fx - 0.019, top + 0.118], [fx + 0.019, top + 0.118], [fx + 0.013, top + 0.152], [fx - 0.013, top + 0.152]], L.accent, 0.005);   // knot
    shape([[fx - 0.013, top + 0.152], [fx + 0.013, top + 0.152], [fx + 0.022, top + 0.31], [fx, top + 0.345], [fx - 0.022, top + 0.31]], L.accent, 0.005);
    line([[fx - 0.004, top + 0.158], [fx - 0.001, top + 0.2]], 0.003, 'rgba(36,23,38,.45)');   // tie dimple
    collar(fx, L.second);
    for (const s of side ? [1] : [-1, 1]) { const x = (d: number) => fx + s * d;
      shape([[x(w - 0.004), top + 0.025], [x(w + 0.045), top + 0.1], [x(w + 0.022), top + 0.165], [x(w + 0.052), top + 0.185], [x(0.006), top + 0.345]], trim); }
    for (const y of [top + 0.38, top + 0.43]) dot(fx + (side ? 0.02 : 0), y, 0.009, '#2a2630');
    if (!side) {
      line([[0, top + 0.4], [0, bot]], 0.005, 'rgba(36,23,38,.55)');
      shape([[-0.14, top + 0.222], [-0.13, top + 0.198], [-0.115, top + 0.215], [-0.1, top + 0.196], [-0.088, top + 0.222]], '#f8f4ea', 0.004);   // pocket square
      line([[-0.145, top + 0.226], [-0.08, top + 0.226]], 0.006);
      for (const s of [-1, 1]) line([[s * 0.07, waist + 0.01], [s * 0.15, waist + 0.005]], 0.005, 'rgba(36,23,38,.5)');
    }
  } else if (style === 'trench') {   // V3.5 detective / spy trench: wide collar + storm flap, double-breasted buttons, cinched belt + buckle, epaulettes
    trousers(waist + 0.06);
    g.fillStyle = L.main; g.fillRect(-0.5, waist - 0.01, 1, 0.09); line([[-0.5, waist + 0.08], [0.5, waist + 0.08]], 0.006);   // coat skirt over the hips
    if (!side) line([[0.0, waist + 0.01], [0.0, waist + 0.08]], 0.005, 'rgba(36,23,38,.55)');
    for (const s of side ? [1] : [-1, 1]) shape([[s * 0.11, top + 0.04], [s * 0.2, top + 0.055], [s * 0.2, top + 0.085], [s * 0.11, top + 0.075]], trim, 0.005);   // epaulettes
    if (back) { shape([[-0.17, top + 0.1], [0.17, top + 0.1], [0.15, top + 0.22], [-0.15, top + 0.22]], trim, 0.006); line([[-0.5, waist - 0.035], [0.5, waist - 0.035]], 0.03, trim); return; }   // back yoke + belt
    const w = side ? 0.04 : 0.065;
    shape([[fx - w, top], [fx + w, top], [fx, top + 0.24]], L.second, 0.0075);
    if (L.accent) shape([[fx - 0.016, top + 0.12], [fx + 0.016, top + 0.12], [fx + 0.018, top + 0.21], [fx, top + 0.235], [fx - 0.018, top + 0.21]], L.accent, 0.005);
    for (const s of side ? [1] : [-1, 1]) { const x = (d: number) => fx + s * d;   // big pointed collar + wide lapels
      shape([[x(w - 0.006), top + 0.0], [x(w + 0.09), top + 0.06], [x(w + 0.05), top + 0.19], [x(w + 0.085), top + 0.21], [x(0.02), top + 0.3]], trim); }
    if (!side) shape([[0.03, top + 0.2], [0.17, top + 0.18], [0.17, top + 0.27], [0.06, top + 0.3]], L.main, 0.005);   // storm flap
    for (const y of [top + 0.33, top + 0.4]) for (const x of side ? [0.03] : [-0.055, 0.055]) dot(fx + x, y, 0.01, trim);
    line([[-0.5, waist - 0.035], [0.5, waist - 0.035]], 0.032, trim);   // belt
    g.beginPath(); g.rect(fx - 0.028, waist - 0.055, 0.056, 0.04); g.lineWidth = 0.008; g.strokeStyle = '#3a2e22'; g.stroke();   // buckle
    if (!side) { line([[0.03, waist - 0.035], [0.075, waist + 0.03]], 0.026, trim); for (const s of [-1, 1]) line([[s * 0.09, waist - 0.12], [s * 0.15, waist - 0.07]], 0.006, 'rgba(36,23,38,.5)'); }   // belt tail, slash pockets
  } else if (style === 'peacoat') {   // LOOK LAB: double-breasted wool peacoat (main) with darker collar / belt (trim), 2x3 brass buttons, flap pockets,
    // stitched seams, and a knitted scarf (accent, stripes in second) wrapped at the neck with a fringed tail hanging over the chest
    const brass = '#c9a54a', seam = 'rgba(20,14,22,.38)';
    trousers(waist + 0.075);
    g.fillStyle = L.main; g.fillRect(-0.5, waist - 0.01, 1, 0.095); line([[-0.5, waist + 0.085], [0.5, waist + 0.085]], 0.006);   // coat skirt over the hips
    for (const s of side ? [1] : [-1, 1]) line([[s * 0.13, top + 0.06], [s * 0.2, top + 0.09]], 0.0035, seam);                      // shoulder seams
    if (back) {
      shape([[-0.15, top + 0.02], [0.15, top + 0.02], [0.13, top + 0.13], [-0.13, top + 0.13]], trim, 0.006);                        // turned-up collar
      line([[0, top + 0.14], [0, waist + 0.085]], 0.004, seam);                                                                       // centre back seam + vent
      line([[-0.16, waist - 0.035], [0.16, waist - 0.035]], 0.028, trim); dot(-0.13, waist - 0.035, 0.01, brass); dot(0.13, waist - 0.035, 0.01, brass);   // half-belt
      g.fillStyle = L.accent; g.fillRect(-0.5, top + 0.075, 1, 0.05); line([[-0.5, top + 0.075], [0.5, top + 0.075]], 0.005); line([[-0.5, top + 0.125], [0.5, top + 0.125]], 0.005);   // scarf band
      return;
    }
    const ox = side ? fx + 0.03 : 0.055;                                                                                              // front overlap edge (double-breasted, closes to the wearer's left)
    g.beginPath(); g.moveTo(ox - 0.11, top + 0.13); g.quadraticCurveTo(ox + 0.02, top + 0.2, ox, top + 0.3); g.lineTo(ox + 0.012, waist + 0.085); g.lineWidth = 0.006; g.strokeStyle = kit.ink; g.stroke();
    for (const s of side ? [1] : [-1, 1]) { const x = (d: number) => fx + s * d;                                                     // wide pointed collar + notched lapels
      shape([[x(0.02), top + 0.02], [x(0.17), top + 0.035], [x(0.14), top + 0.13], [x(0.16), top + 0.155], [x(0.045), top + 0.245]], trim, 0.006);
      line([[x(0.145), top + 0.13], [x(0.115), top + 0.142]], 0.0035, seam); }
    for (const y of [top + 0.27, top + 0.345, top + 0.42]) for (const x of side ? [0.05] : [-0.065, 0.075]) {                         // 2 x 3 brass buttons + thread cross
      const bx = fx + x; dot(bx, y, 0.012, brass); line([[bx - 0.004, y - 0.004], [bx + 0.004, y + 0.004]], 0.0022, 'rgba(60,40,10,.7)'); }
    line([[-0.5, waist - 0.035], [0.5, waist - 0.035]], 0.03, trim);                                                                  // belt
    g.beginPath(); g.rect(fx - 0.03, waist - 0.055, 0.06, 0.04); g.lineWidth = 0.007; g.strokeStyle = brass; g.stroke(); line([[fx, waist - 0.052], [fx, waist - 0.018]], 0.004, brass);   // buckle + prong
    for (const s of side ? [1] : [-1, 1]) {                                                                                           // flap pockets (flap, welt, button)
      const px = fx + s * (side ? 0.07 : 0.125), py = waist + 0.012;
      shape([[px - 0.055, py], [px + 0.055, py], [px + 0.05, py + 0.032], [px - 0.05, py + 0.032]], trim, 0.005);
      dot(px, py + 0.022, 0.007, brass); line([[px - 0.055, py + 0.06], [px + 0.055, py + 0.06]], 0.003, seam);
    }
    if (!side) line([[-0.14, top + 0.2], [-0.075, top + 0.205]], 0.005, seam);                                                       // breast welt pocket
    // knitted scarf: wrap at the neck (rib lines) + tail down the chest with 3 stripes and a fringe
    const sx = side ? fx + 0.02 : 0, tx = side ? fx + 0.05 : 0.095;
    shape([[sx - 0.17, top + 0.06], [sx + 0.17, top + 0.06], [sx + 0.15, top + 0.155], [sx, top + 0.175], [sx - 0.15, top + 0.155]], L.accent, 0.0065);
    for (let x = -0.15; x <= 0.15; x += 0.022) line([[sx + x, top + 0.07], [sx + x * 0.97, top + 0.16]], 0.0028, 'rgba(90,50,10,.35)');
    shape([[tx - 0.045, top + 0.12], [tx + 0.04, top + 0.12], [tx + 0.05, top + 0.42], [tx - 0.035, top + 0.425]], L.accent, 0.006);
    for (const y of [0.33, 0.36, 0.39]) { g.beginPath(); g.moveTo(tx - 0.038, top + y); g.lineTo(tx + 0.047, top + y - 0.002); g.lineTo(tx + 0.048, top + y + 0.014); g.lineTo(tx - 0.037, top + y + 0.016); g.closePath(); g.fillStyle = L.second; g.fill(); }
    for (let x = -0.03; x <= 0.045; x += 0.012) line([[tx + x, top + 0.425], [tx + x + 0.002, top + 0.455]], 0.0045, L.accent);       // fringe
    for (let y = top + 0.15; y < top + 0.32; y += 0.03) line([[tx - 0.035, y], [tx + 0.042, y + 0.004]], 0.0022, 'rgba(90,50,10,.3)');   // knit rows
  } else if (style === 'openJacket' || style === 'blazer') {
    const evening = style === 'blazer';
    trousers(waist);
    if (back) { line([[0, top + 0.08], [0, bot - 0.02]], 0.005, 'rgba(36,23,38,.45)'); g.beginPath(); g.ellipse(0, top + 0.1, 0.085, 0.035, 0, 0, Math.PI); kit.fillInk(g, trim, 0.006); return; }
    const w = side ? 0.05 : 0.085;
    shape([[fx - w, top], [fx + w, top], [fx, top + 0.34]], L.second, 0.0075);                       // crisp shirt wedge
    if (evening) {                                                                                  // slim tie + gold bar
      shape([[fx - 0.017, top + 0.12], [fx + 0.017, top + 0.12], [fx + 0.012, top + 0.15], [fx - 0.012, top + 0.15]], L.accent, 0.005);
      shape([[fx - 0.012, top + 0.15], [fx + 0.012, top + 0.15], [fx + 0.019, top + 0.285], [fx, top + 0.325], [fx - 0.019, top + 0.285]], L.accent, 0.005);
      line([[fx - 0.017, top + 0.235], [fx + 0.017, top + 0.235]], 0.007, '#e8c060');
    } else {
      line([[fx, top + 0.16], [fx, top + 0.33]], 0.004, 'rgba(36,23,38,.4)');                        // open placket
      for (const y of [top + 0.2, top + 0.26]) dot(fx, y, 0.007, '#c9d2dc');
    }
    collar(fx, L.second);
    for (const s of side ? [1] : [-1, 1]) {                                                          // lapels: satin shawl (blazer) or notched
      const x = (d: number) => fx + s * d;
      if (evening) shape([[x(w - 0.005), top + 0.03], [x(w + 0.055), top + 0.09], [x(w + 0.03), top + 0.24], [x(0.004), top + 0.355], [x(0.012), top + 0.31]], trim);
      else shape([[x(w - 0.005), top + 0.03], [x(w + 0.045), top + 0.1], [x(w + 0.02), top + 0.17], [x(w + 0.05), top + 0.19], [x(0.004), top + 0.355]], trim);
    }
    dot(fx + (side ? 0.02 : 0), top + 0.385, 0.011, evening ? '#e8c060' : '#8a93a6');
    if (!side) {
      line([[0, top + 0.4], [0, bot]], 0.005, 'rgba(36,23,38,.55)');
      if (evening) shape([[-0.14, top + 0.225], [-0.128, top + 0.19], [-0.112, top + 0.215], [-0.095, top + 0.188], [-0.08, top + 0.225]], L.second, 0.004);   // pocket square
      line([[-0.145, top + 0.228], [-0.072, top + 0.228]], 0.006);
      for (const s of [-1, 1]) line([[s * 0.07, waist + 0.01], [s * 0.15, waist + 0.005]], 0.005, 'rgba(36,23,38,.5)');                                       // pocket flaps
    }
  } else if (style === 'hoodie') {
    trousers(waist + 0.02);
    g.fillStyle = trim; g.fillRect(-0.5, waist - 0.015, 1, 0.035); line([[-0.5, waist - 0.015], [0.5, waist - 0.015]], 0.005);   // ribbed hem
    if (back) { g.beginPath(); g.ellipse(0, top + 0.14, 0.12, 0.085, 0, 0, 7); kit.fillInk(g, trim, 0.0075); return; }
    g.beginPath(); g.ellipse(fx, top + 0.085, side ? 0.08 : 0.135, 0.075, 0, 0, 7); kit.fillInk(g, trim, 0.0075);             // hood ring
    g.beginPath(); g.ellipse(fx, top + 0.075, side ? 0.05 : 0.085, 0.05, 0, 0, 7); kit.fillInk(g, L.second, 0.005);           // tee
    if (!side) {
      for (const s of [-1, 1]) { line([[s * 0.05, top + 0.145], [s * 0.056, top + 0.25]], 0.007, L.second); dot(s * 0.056, top + 0.258, 0.007, L.second); }
      shape([[-0.095, waist - 0.125], [0.095, waist - 0.125], [0.135, waist - 0.025], [-0.135, waist - 0.025]], L.main);       // kangaroo pocket
    }
    const bx = side ? fx + 0.02 : 0.095, by = top + 0.25;                                                                     // clipped staff badge
    line([[bx, by - 0.05], [bx, by]], 0.006, L.accent);
    g.beginPath(); g.rect(bx - 0.033, by, 0.066, 0.082); kit.fillInk(g, '#f4f1e6', 0.005);
    g.fillStyle = L.accent; g.fillRect(bx - 0.033, by, 0.066, 0.02);
    g.fillStyle = '#d9b48f'; g.beginPath(); g.arc(bx, by + 0.042, 0.012, 0, 7); g.fill();
    line([[bx - 0.02, by + 0.067], [bx + 0.02, by + 0.067]], 0.005);
  } else {                                                                                                                    // workVest: 1940s work shirt + waistcoat
    g.fillStyle = L.second; g.fillRect(-0.5, top - 0.1, 1, 1);
    trousers(waist);
    if (back) {
      g.beginPath(); g.rect(-0.5, top + 0.13, 1, waist - top - 0.13); kit.fillInk(g, L.main, 0.0075);
      line([[-0.09, waist - 0.07], [0.09, waist - 0.07]], 0.018, trim); dot(0, waist - 0.07, 0.012, '#b9a77a');                  // cinch strap
    } else {
      shape([[-0.5, top + 0.1], [fx - 0.085, top + 0.08], [fx, top + 0.27], [fx + 0.085, top + 0.08], [0.5, top + 0.1], [0.5, waist],
        [fx + 0.05, waist], [fx, waist - 0.035], [fx - 0.05, waist], [-0.5, waist]], L.main, 0.0075);
      collar(fx, L.second);
      shape([[fx - 0.013, top + 0.13], [fx + 0.013, top + 0.13], [fx + 0.022, top + 0.245], [fx, top + 0.275], [fx - 0.022, top + 0.245]], L.accent, 0.005);   // knit tie tucked into the vest
      if (!side) {
        for (const y of [top + 0.31, top + 0.365, top + 0.42]) dot(0, y, 0.01, '#b9a77a');
        for (const s of [-1, 1]) line([[s * 0.05, top + 0.37], [s * 0.135, top + 0.355]], 0.008);                                 // welt pockets
        g.beginPath(); g.moveTo(0.005, top + 0.368); g.quadraticCurveTo(0.05, top + 0.43, 0.095, top + 0.362); g.lineWidth = 0.006; g.strokeStyle = '#e8c060'; g.stroke();   // watch chain
        line([[-0.11, top + 0.19], [-0.103, top + 0.25]], 0.009, '#d8b040'); line([[-0.088, top + 0.2], [-0.084, top + 0.25]], 0.009, '#a8443a');                             // pencils
        shape([[-0.13, top + 0.24], [-0.065, top + 0.24], [-0.068, top + 0.29], [-0.127, top + 0.29]], trim, 0.005);             // breast pocket
      }
    }
    line([[-0.5, waist + 0.012], [0.5, waist + 0.012]], 0.018, '#3a2a1e');                                                    // belt
  }
}
