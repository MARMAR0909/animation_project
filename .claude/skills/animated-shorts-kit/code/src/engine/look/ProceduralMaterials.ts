// ENGINE look/ProceduralMaterials (Studio v3 Chunk 3): textured set surfaces instead of flat plastic colour.
// Six seeded, tileable canvas textures (albedo + bump height), generated once per (kind, seed, size, colours) and cached:
//   brickWall  woodPlank  metalRivet  cobblestone  carpetPattern  plasterWall
//
// Use (set.tsx / any kit):
//   import {proceduralMaterial, brickWall} from '../../engine/look/ProceduralMaterials';
//   <mesh geometry={unitBox} material={brickWall()} position={...} scale={[6, 3, 0.2]} />      // shortcut, default look
//   proceduralMaterial('woodPlank', {tile: 1.0, colors: {base: '#6b4226'}, bump: 0.8, seed: 3})  // full options
//
// Mapping (why it is not plain UVs): the kits build sets from ONE unit box scaled per wall (StatBoard3D, store.tsx, ...), so a
// UV texture would stretch with every scale. Default mapping 'world' projects the texture in world metres instead:
// floors / ceilings use (x, z), walls use (along-the-wall, y) for ANY yaw, so bricks keep their size on every wall and line
// up across neighbouring boxes; brick courses start at y = 0. 'box' = dominant-axis projection (use it on curved shapes:
// columns, barrels). 'object' anchor makes the pattern travel with a moving prop. 'uv' = classic geometry UVs x `repeat`.
// The material is the kit's lookToon (toon ramp + premium macro variation / ground contact / sun cookie), so textured
// surfaces get the same light as everything else. Bump strength is resolution-dependent (three's screen-space bump): the
// defaults are tuned at the 1080x1920 final; at the 540x960 Preview it reads ~2x stronger.
//
// Determinism: own seeded PRNG (mulberry32), no clock. Node-safe: without `document` (checkers / gates) it returns a flat
// lookToon in the kind's average colour, never touching canvas at import time.
import * as THREE from 'three';
import {lookToon} from './look';

export type ProcKind = 'brickWall' | 'woodPlank' | 'metalRivet' | 'cobblestone' | 'carpetPattern' | 'plasterWall';
export const PROC_KINDS: ProcKind[] = ['brickWall', 'woodPlank', 'metalRivet', 'cobblestone', 'carpetPattern', 'plasterWall'];

/** colour slots per kind (any subset can be overridden with `colors`) */
export type ProcColors = {base: string; alt: string; dark: string; accent: string; light: string};
export const PROC_COLORS: Record<ProcKind, ProcColors> = {
  // values sit below what they look like on screen: the full-look grade adds ~1.3x mid saturation (tuned by eye, 2026-12-06)
  brickWall:     {base: '#8e4f40', alt: '#7c463b', dark: '#5a2f28', accent: '#a16a55', light: '#c9c0b0'},   // light = mortar
  woodPlank:     {base: '#7a614c', alt: '#8d7259', dark: '#2a1c12', accent: '#5e4a3a', light: '#a88d70'},   // dark = gaps / knots
  metalRivet:    {base: '#7d8896', alt: '#8e99a6', dark: '#2b3038', accent: '#6e4a35', light: '#c9d2dc'},   // accent = rust
  cobblestone:   {base: '#8d8478', alt: '#a0958a', dark: '#4a443c', accent: '#5f6b3e', light: '#b3a998'},   // dark = gaps, accent = moss
  carpetPattern: {base: '#7a1f2b', alt: '#1e3a5f', dark: '#4d1119', accent: '#d6a548', light: '#ead9b5'},   // alt = navy inlay, accent = gold
  plasterWall:   {base: '#e2d5bf', alt: '#cdbb9d', dark: '#8c7b63', accent: '#c9b28c', light: '#f1e9da'},
};
/** metres one texture repeat covers (world mapping). brick: 10 courses of 0.1 m, 4 bricks of 0.25 m; wood: 6 planks of 0.2 m */
export const PROC_TILE: Record<ProcKind, number> = {brickWall: 1.0, woodPlank: 1.2, metalRivet: 1.0, cobblestone: 1.2, carpetPattern: 1.0, plasterWall: 2.0};
const PROC_BUMP: Record<ProcKind, number> = {brickWall: 1.2, woodPlank: 0.7, metalRivet: 0.9, cobblestone: 1.4, carpetPattern: 0.5, plasterWall: 0.6};
const PROC_GLOSS: Record<ProcKind, number> = {brickWall: 0, woodPlank: 0.15, metalRivet: 0.6, cobblestone: 0, carpetPattern: 0, plasterWall: 0};

export type ProcTexOpts = {seed?: number; size?: 256 | 512 | 1024; colors?: Partial<ProcColors>};
export type ProcMatOpts = ProcTexOpts & {
  mapping?: 'world' | 'box' | 'uv';
  anchor?: 'world' | 'object';            // world mappings only: 'object' = pattern moves with the mesh (moving props)
  tile?: number | [number, number];       // metres per repeat (world mappings); default PROC_TILE[kind]
  offset?: [number, number];              // shift the pattern, in repeats ([0.5, 0] = half a tile along u)
  turn?: boolean;                         // world mappings: rotate the pattern 90 deg (vertical boards / barrel staves, upright rivet rows)
  repeat?: [number, number];              // 'uv' mapping only
  bump?: number;                          // bump strength (0 = off); default per kind
  gloss?: number;                         // lookToon gloss (0 matte .. 1 car paint .. 1.5 chrome)
  tint?: string;                          // multiplies the texture (weathering, a colder variant, ...)
};
export type ProcTex = {kind: ProcKind; map: THREE.CanvasTexture | null; bump: THREE.CanvasTexture | null; average: string};

// =============================================================================================== noise / rng helpers
const mulberry = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** integer hash -> 0..1 (per brick / plank / stone ids) */
const hash1 = (n: number, seed: number) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(seed + 0x27d4eb2f, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const sm = (t: number) => t * t * (3 - 2 * t);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a: number, b: number, x: number) => sm(clamp((x - a) / (b - a)));
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** periodic value noise over the unit tile: px x py lattice cells (anisotropic for wood grain / brushed metal). x, y in tile units. */
const noise2 = (rnd: () => number, px: number, py = px) => {
  const v = new Float32Array(px * py); for (let i = 0; i < v.length; i++) v[i] = rnd();
  const q = (i: number, j: number) => v[mod(j, py) * px + mod(i, px)];
  return (x: number, y: number) => {
    const fx = x * px, fy = y * py, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
    return (q(x0, y0) * (1 - tx) + q(x0 + 1, y0) * tx) * (1 - ty) + (q(x0, y0 + 1) * (1 - tx) + q(x0 + 1, y0 + 1) * tx) * ty;
  };
};
/** periodic fbm 0..1 with octaves at base, 2x base, ... */
const fbm = (rnd: () => number, base: number, oct = 4, gain = 0.5) => {
  const ns = Array.from({length: oct}, (_, i) => noise2(rnd, base << i));
  return (x: number, y: number) => { let s = 0, w = 0, a = 1; for (const n of ns) { s += n(x, y) * a; w += a; a *= gain; } return s / w; };
};
type RGB = [number, number, number];
const hex = (c: string): RGB => { const n = parseInt(c.replace('#', ''), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const mix3 = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul3 = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];

/** one painter = fills albedo (rgb 0..1, sRGB) + height (0..1) for an N x N tile. (x, y) pixel; y grows downward on the canvas = down the wall. */
type Painter = (N: number, rnd: () => number, seed: number, c: Record<keyof ProcColors, RGB>, put: (i: number, col: RGB, h: number) => void) => void;

// =============================================================================================== painters
const brick: Painter = (N, rnd, seed, c, put) => {
  const rows = 10, per = 4, rh = N / rows, bw = N / per, k = N / 512;
  const grain = fbm(rnd, 8, 4), fine = noise2(rnd, 128), edgeN = noise2(rnd, 64), stain = fbm(rnd, 3, 3);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, row = Math.floor(y / rh), yIn = y - row * rh;
    const xx = mod(x + (row % 2) * bw * 0.5, N), col = Math.floor(xx / bw), xIn = xx - col * bw, id = row * per + col;
    const d = Math.min(xIn, bw - xIn, yIn, rh - yIn);                              // px to this brick's edge
    const mortar = (2.6 + (edgeN(u, v) - 0.5) * 2.4) * k;                          // ragged mortar joint half-width
    const g = grain(u, v), f = fine(u, v);
    if (d < mortar) {
      put(y * N + x, mul3(c.light, 0.86 + 0.16 * g + 0.06 * (f - 0.5)), 0.12 + 0.12 * g);
      continue;
    }
    const r = hash1(id, seed), r2 = hash1(id + 7777, seed);
    let col3 = r < 0.34 ? c.base : r < 0.62 ? c.alt : r < 0.8 ? c.accent : c.dark;   // mostly reds, some burnt, some weathered
    col3 = mul3(col3, 0.9 + 0.2 * r2);
    const bevel = sstep(mortar, mortar + 4 * k, d);                                 // rounded, slightly darker arris
    const sh = (0.84 + 0.12 * bevel) * (0.88 + 0.24 * g) * (0.95 + 0.1 * f) * (0.94 + 0.08 * stain(u, v));
    put(y * N + x, mul3(col3, sh), 0.45 + 0.4 * bevel + 0.15 * (g - 0.5) + 0.05 * f);
  }
};

const wood: Painter = (N, rnd, seed, c, put) => {
  const planks = 6, ph = N / planks, k = N / 512;
  const warp = fbm(rnd, 2, 3), streak = noise2(rnd, 3, 96), fine = noise2(rnd, 6, 160), blot = fbm(rnd, 3, 3);
  // per plank row: one end joint (staggered) + optional knot per piece
  const joints = Array.from({length: planks}, (_, i) => hash1(i * 31 + 5, seed) * N);
  const knots = Array.from({length: planks * 2}, (_, i) => ({on: hash1(i * 13 + 1, seed) < 0.55, x: hash1(i * 13 + 2, seed) * N, y: (0.3 + 0.4 * hash1(i * 13 + 3, seed)) * ph,
    a: (10 + 10 * hash1(i * 13 + 4, seed)) * k, b: (4 + 4 * hash1(i * 13 + 6, seed)) * k}));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, row = Math.floor(y / ph), yIn = y - row * ph;
    const dj = mod(x - joints[row], N), piece = row * 2 + (dj < N / 2 ? 0 : 1);
    const jointD = Math.min(dj, N - dj);                                            // px to the end joint
    const kn = knots[piece];
    let kr = 99;
    if (kn.on) { const dx = mod(x - kn.x + N / 2, N) - N / 2, dy = yIn - kn.y; kr = Math.sqrt((dx / kn.a) ** 2 + (dy / kn.b) ** 2); }
    // grain lines: rows of wavy lines along the plank, pushed around the knot
    const ph2 = yIn / ph * 9 + warp(u, v) * 4 + hash1(piece, seed) * 7 + 2.2 * Math.exp(-kr * kr * 0.35);
    const line = 0.5 + 0.5 * Math.sin(ph2 * Math.PI * 2), lineS = Math.pow(line, 3);
    const r = hash1(piece + 99, seed), base = mix3(c.base, r < 0.5 ? c.alt : c.accent, Math.abs(r - 0.5) * 1.4);
    let col3 = mul3(base, (0.86 + 0.22 * streak(u, v)) * (0.94 + 0.1 * fine(u, v)) * (1 - 0.24 * lineS) * (0.95 + 0.1 * blot(u, v)));
    let h = 0.62 + 0.08 * streak(u, v) - 0.08 * lineS;
    if (kr < 1.6) { const ring = 0.5 + 0.5 * Math.cos(kr * 9); const t = sstep(1.6, 0.4, kr); col3 = mix3(col3, mix3(c.accent, c.dark, 0.55), t * (0.45 + 0.4 * ring)); h -= 0.12 * t; }
    // edges: plank gap (top / bottom) + end joint, soft bevel next to them
    const gapD = Math.min(yIn, ph - yIn), ed = Math.min(gapD, jointD);
    if (ed < 1.6 * k) { col3 = c.dark; h = 0; }
    else { const b = sstep(1.6 * k, 6 * k, ed); col3 = mul3(col3, 0.8 + 0.2 * b); h *= 0.65 + 0.35 * b; }
    // nails: two per joint
    for (const ny of [ph * 0.28, ph * 0.72]) { const dn = Math.hypot(jointD - 7 * k, yIn - ny); if (dn < 2.4 * k) { col3 = mix3(c.dark, [0.35, 0.36, 0.38], 0.4 + 0.4 * (1 - dn / (2.4 * k))); h = 0.8; } }
    put(y * N + x, col3, h);
  }
};

const metal: Painter = (N, rnd, seed, c, put) => {
  const panels = 2, pw = N / panels, k = N / 512, inset = 14 * k, pitch = 32 * k, rr = 4.6 * k;
  const brushed = noise2(rnd, 2, 220), brushed2 = noise2(rnd, 5, 90), grime = fbm(rnd, 4, 4), rustN = fbm(rnd, 6, 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, px = Math.floor(x / pw), py = Math.floor(y / pw), xi = x - px * pw, yi = y - py * pw, id = py * panels + px;
    const seamD = Math.min(xi, pw - xi, yi, pw - yi);
    const tone = 0.92 + 0.12 * hash1(id, seed);
    const g = grime(u, v), downward = yi / pw;                                       // grime collects toward each panel's bottom
    let col3 = mix3(c.base, c.alt, hash1(id + 3, seed));
    col3 = mul3(col3, tone * (0.9 + 0.12 * brushed(u, v) + 0.05 * brushed2(u, v)) * (1 - 0.22 * sstep(0.45, 0.95, g * 0.6 + downward * 0.5)));
    let h = 0.55 + 0.04 * brushed(u, v);
    // rust: blotches, stronger near seams and rivets
    const rust = sstep(0.68, 0.84, rustN(u, v) + 0.08 * (1 - sstep(0, 24 * k, seamD)));
    col3 = mix3(col3, mul3(c.accent, 0.8 + 0.3 * g), rust * 0.7); h -= 0.06 * rust;
    // seam groove + raised plate lip
    if (seamD < 2 * k) { col3 = c.dark; h = 0.05; }
    else if (seamD < 6 * k) { const t = (seamD - 2 * k) / (4 * k); col3 = mul3(col3, 0.75 + 0.3 * t + (t < 0.5 ? 0.12 : 0)); h = 0.4 + 0.15 * t; }
    // rivets along each panel edge (inset), domed with a painted highlight upper-left
    const ex = Math.min(xi, pw - xi), ey = Math.min(yi, pw - yi);
    const along = ex < ey ? yi : xi, across = Math.min(ex, ey);
    const nearest = Math.round((along - inset) / pitch) * pitch + inset;
    if (nearest >= inset - 0.5 && nearest <= pw - inset + 0.5) {
      const da = along - nearest, dc = across - inset, dr = Math.hypot(da, dc);
      if (dr < rr + 1.5 * k) {
        const dome = Math.sqrt(clamp(1 - (dr / rr) ** 2));
        // highlight toward the light (top-left in tile space): sign of the offsets in canvas space
        const lx = ex < ey ? (xi < pw / 2 ? dc : -dc) : da, ly = ex < ey ? da : (yi < pw / 2 ? dc : -dc);
        const lit = clamp(0.75 + 0.6 * dome - 0.35 * (lx + ly) / rr, 0.4, 1.5);
        col3 = dr < rr ? mul3(c.light, 0.55 * lit) : mul3(col3, 0.6);                 // dark ring = contact shadow
        h = dr < rr ? 0.6 + 0.4 * dome : 0.45;
      }
    }
    put(y * N + x, col3, h);
  }
};

const cobble: Painter = (N, rnd, seed, c, put) => {
  const cells = 6, cs = N / cells, k = N / 512;
  const pts: [number, number][] = [];
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    const st = (j % 2) * 0.5;                                                          // staggered courses
    pts.push([(i + st + 0.5 + (hash1(j * cells + i, seed) - 0.5) * 0.5) * cs, (j + 0.5 + (hash1(j * cells + i + 500, seed) - 0.5) * 0.45) * cs]);
  }
  const mott = fbm(rnd, 6, 4), fine = noise2(rnd, 96), gapN = noise2(rnd, 24), moss = fbm(rnd, 5, 3);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, cx = Math.floor(x / cs), cy = Math.floor(y / cs);
    let f1 = 1e9, f2 = 1e9, id = 0;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const jj = mod(cy + dj, cells), ii = mod(cx + di, cells), p = pts[jj * cells + ii];
      // the cell's point, moved to the tile copy nearest this pixel
      const px = p[0] + Math.round((x - p[0]) / N) * N, py = p[1] + Math.round((y - p[1]) / N) * N;
      const d = Math.hypot((x - px) * 1.0, (y - py) * 1.15);                         // slightly wide stones
      if (d < f1) { f2 = f1; f1 = d; id = jj * cells + ii; } else if (d < f2) f2 = d;
    }
    const edge = (f2 - f1) * 0.5, gap = (3.2 + 3 * gapN(u, v)) * k;
    const m = mott(u, v), fn = fine(u, v);
    if (edge < gap) {                                                                  // sand / dirt joint, some moss
      const mo = sstep(0.55, 0.75, moss(u, v));
      put(y * N + x, mul3(mix3(c.dark, c.accent, mo * 0.8), 0.85 + 0.25 * m + 0.08 * fn), 0.05 + 0.08 * m);
      continue;
    }
    const r = hash1(id, seed), r2 = hash1(id + 31, seed);
    const base = r < 0.4 ? c.base : r < 0.7 ? c.alt : r < 0.9 ? c.light : mix3(c.base, c.dark, 0.4);
    const round = sstep(gap, gap + 22 * k, edge);                                       // worn, rounded crown
    const col3 = mul3(base, (0.78 + 0.22 * round) * (0.86 + 0.26 * m) * (0.95 + 0.1 * fn) * (0.92 + 0.16 * r2));
    put(y * N + x, col3, 0.2 + 0.7 * Math.sqrt(round) + 0.08 * (m - 0.5));
  }
};

const carpet: Painter = (N, rnd, seed, c, put) => {
  const cells = 2, cs = N / cells, k = N / 512;
  const fiber = noise2(rnd, 256), pile = noise2(rnd, 64, 6), wear = fbm(rnd, 3, 3);
  const aa = 1.4 / (cs / 2);                                                            // 1.4 px in cell units
  const band = (dm: number, at: number, w: number) => sstep(w + aa, w - aa, Math.abs(dm - at));
  const disc = (d: number, r: number) => sstep(r + aa, r - aa, d);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N;
    const lu = (mod(x, cs) / cs) * 2 - 1, lv = (mod(y, cs) / cs) * 2 - 1;                // -1..1 inside a motif cell
    const dm = Math.abs(lu) + Math.abs(lv), dc = Math.hypot(1 - Math.abs(lu), 1 - Math.abs(lv));
    let col3: RGB = c.base, raised = 0;
    const lattice = band(dm, 0.9, 0.045); col3 = mix3(col3, c.accent, lattice); raised += lattice;             // gold diamond lattice
    const inlay = sstep(0.52 + aa, 0.52 - aa, dm); col3 = mix3(col3, c.alt, inlay);                           // navy diamond
    const trim = band(dm, 0.52, 0.025); col3 = mix3(col3, c.light, trim); raised += trim;                     // cream trim
    const med = sstep(0.2 + aa, 0.2 - aa, Math.max(Math.abs(lu), Math.abs(lv)) * 0.8 + dm * 0.2); col3 = mix3(col3, c.accent, med); raised += med;   // medallion
    const pip = disc(Math.hypot(lu, lv), 0.07); col3 = mix3(col3, c.base, pip);
    const corner = disc(dc, 0.13); col3 = mix3(col3, c.light, corner); raised += corner;                      // corner rosettes (shared by 4 cells)
    const mid = disc(Math.hypot(Math.abs(lu) - 1, lv), 0.06) + disc(Math.hypot(lu, Math.abs(lv) - 1), 0.06); col3 = mix3(col3, c.alt, clamp(mid));
    const fb = fiber(u, v), pl = pile(u, v), w = wear(u, v);
    col3 = mul3(col3, (0.9 + 0.14 * fb) * (0.94 + 0.1 * pl) * (0.93 + 0.12 * w));
    put(y * N + x, col3, 0.45 + 0.12 * clamp(raised) + 0.3 * (fb - 0.5) + 0.1 * (pl - 0.5));
  }
};

const plaster: Painter = (N, rnd, seed, c, put) => {
  const k = N / 512, blot = fbm(rnd, 3, 4), fine = noise2(rnd, 128), mid = fbm(rnd, 12, 3);
  const H = new Float32Array(N * N), A = new Float32Array(N * N);                     // trowel height / tone accumulators
  const strokes = Array.from({length: 22}, () => ({x: rnd() * N, y: rnd() * N, a: (rnd() - 0.5) * 1.2 + (rnd() < 0.5 ? 0 : Math.PI / 2) * 0.3, L: (70 + rnd() * 120) * k, W: (22 + rnd() * 30) * k, s: rnd() < 0.5 ? -1 : 1}));
  for (const s of strokes) {
    const ca = Math.cos(s.a), sa = Math.sin(s.a), R = Math.ceil(s.L / 2 + s.W * 2);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const al = dx * ca + dy * sa, pe = -dx * sa + dy * ca;
      if (Math.abs(al) > s.L / 2 + s.W) continue;
      const ends = sstep(s.L / 2 + s.W, s.L / 2 - s.W * 0.3, Math.abs(al)), q = pe / s.W;
      const body = Math.exp(-q * q * 1.4), ridge = Math.exp(-((Math.abs(q) - 1.05) ** 2) * 18);   // flat swipe with a raised lip on its edges
      const i = mod(Math.round(s.y + dy), N) * N + mod(Math.round(s.x + dx), N);
      H[i] += ends * (0.22 * ridge - 0.08 * body); A[i] += ends * s.s * 0.035 * body;
    }
  }
  // two hairline cracks (random walks, wrapped)
  const crack = new Float32Array(N * N);
  for (let n = 0; n < 2; n++) {
    let x = rnd() * N, y = rnd() * N, a = rnd() * Math.PI * 2; const steps = Math.floor((50 + rnd() * 60) * k);
    for (let s = 0; s < steps; s++) {
      a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 2 * k; y += Math.sin(a) * 2 * k;
      const w = 1 - s / steps;
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1]]) { const i = mod(Math.round(y) + oy, N) * N + mod(Math.round(x) + ox, N); crack[i] = Math.max(crack[i], w * (ox || oy ? 0.35 : 0.8)); }
      if (rnd() < 0.04) { const b = a + (rnd() < 0.5 ? 0.9 : -0.9); let bx = x, by = y; for (let t = 0; t < 10 * k; t++) { bx += Math.cos(b) * 2 * k; by += Math.sin(b) * 2 * k; const i = mod(Math.round(by), N) * N + mod(Math.round(bx), N); crack[i] = Math.max(crack[i], 0.5 * w); } }
    }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = y * N + x, b = blot(u, v), m = mid(u, v), f = fine(u, v);
    let col3 = b < 0.5 ? mix3(c.alt, c.base, sstep(0.15, 0.5, b)) : mix3(c.base, c.light, sstep(0.5, 0.85, b));
    col3 = mul3(col3, (0.97 + 0.06 * m) * (0.985 + 0.03 * f) * (1 + A[i]));
    col3 = mix3(col3, c.dark, crack[i] * 0.55);
    put(i, col3, clamp(0.5 + 0.25 * (b - 0.5) + 0.12 * (m - 0.5) + H[i] - 0.3 * crack[i]));
  }
};

const PAINTERS: Record<ProcKind, Painter> = {brickWall: brick, woodPlank: wood, metalRivet: metal, cobblestone: cobble, carpetPattern: carpet, plasterWall: plaster};

// =============================================================================================== textures (cached)
const texCache = new Map<string, ProcTex>();
const keyOf = (kind: ProcKind, o: ProcTexOpts) => `${kind}|${o.seed ?? 1}|${o.size ?? 512}|${JSON.stringify(o.colors ?? {})}`;
const averageOf = (c: ProcColors, kind: ProcKind) => kind === 'carpetPattern' ? c.base : kind === 'plasterWall' ? c.base : '#' + new THREE.Color(c.base).lerp(new THREE.Color(c.alt), 0.4).getHexString();

/** the albedo (sRGB) + bump (linear) canvas textures of one kind, RepeatWrapping, mipmapped. Null maps without `document`. */
export function proceduralTexture(kind: ProcKind, o: ProcTexOpts = {}): ProcTex {
  const key = keyOf(kind, o), hit = texCache.get(key); if (hit) return hit;
  const pal = {...PROC_COLORS[kind], ...(o.colors ?? {})};
  const average = averageOf(pal, kind);
  if (typeof document === 'undefined') { const t = {kind, map: null, bump: null, average}; texCache.set(key, t); return t; }
  const N = o.size ?? 512, seed = (o.seed ?? 1) * 7919 + PROC_KINDS.indexOf(kind) * 104729;
  const cols = Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, hex(v)])) as Record<keyof ProcColors, RGB>;
  const ca = document.createElement('canvas'), cb = document.createElement('canvas'); ca.width = ca.height = cb.width = cb.height = N;
  const ga = ca.getContext('2d')!, gb = cb.getContext('2d')!, ia = ga.createImageData(N, N), ib = gb.createImageData(N, N);
  const A = ia.data, B = ib.data;
  PAINTERS[kind](N, mulberry(seed), seed, cols, (i, col, h) => {
    const j = i * 4;
    A[j] = Math.round(clamp(col[0]) * 255); A[j + 1] = Math.round(clamp(col[1]) * 255); A[j + 2] = Math.round(clamp(col[2]) * 255); A[j + 3] = 255;
    const hv = Math.round(clamp(h) * 255); B[j] = B[j + 1] = B[j + 2] = hv; B[j + 3] = 255;
  });
  ga.putImageData(ia, 0, 0); gb.putImageData(ib, 0, 0);
  const mk = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.name = `proc:${kind}${srgb ? '' : ':bump'}`; return t;
  };
  const t: ProcTex = {kind, map: mk(ca, true), bump: mk(cb, false), average};
  texCache.set(key, t); return t;
}

// =============================================================================================== world-space mapping patch
// Chained AFTER the premium patch (patchToon): reuses its world-position varying vPremW. procUv is a fragment global, so
// the bump chunk's dHdxy_fwd() (outside main) can sample it too.
const MAP_UV = /* glsl */ `
  { vec3 pp = vPremW - PROC_ORIGIN;
    vec3 pn = normalize(cross(dFdx(vPremW), dFdy(vPremW)));   // flat face normal (constant across a face: no swimming)
    vec2 q;
    if (procMode < 0.5) {                                       // world: floors (x, z), walls (along the wall, y) for any yaw
      if (abs(pn.y) > 0.7) q = vec2(pp.x, -pp.z);
      else { vec2 t = normalize(vec2(-pn.z, pn.x)); q = vec2(dot(pp.xz, t), pp.y); }
    } else {                                                    // box: dominant axis
      vec3 an = abs(pn);
      q = an.y > max(an.x, an.z) ? vec2(pp.x, -pp.z) : (an.x > an.z ? vec2(pp.z, pp.y) : vec2(pp.x, pp.y));
    }
    if (procTurn > 0.5) q = vec2(q.y, -q.x);
    procUv = q / procTile + procOff; }
`;
function worldMap(m: THREE.Material, tile: [number, number], offset: [number, number], mode: 'world' | 'box', anchor: 'world' | 'object', turn: boolean) {
  const prev = m.onBeforeCompile;
  const u = {procTile: {value: new THREE.Vector2(...tile)}, procOff: {value: new THREE.Vector2(...offset)}, procMode: {value: mode === 'box' ? 1 : 0}, procTurn: {value: turn ? 1 : 0}};
  const obj = anchor === 'object';
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    Object.assign(sh.uniforms, u);
    if (obj) sh.vertexShader = 'varying vec3 vProcO;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 po = vec4(0.0, 0.0, 0.0, 1.0);
  #ifdef USE_INSTANCING
    po = instanceMatrix * po;
  #endif
    vProcO = (modelMatrix * po).xyz; }`);
    sh.fragmentShader = `vec2 procUv;\nuniform vec2 procTile;\nuniform vec2 procOff;\nuniform float procMode;\nuniform float procTurn;\n${obj ? 'varying vec3 vProcO;\n#define PROC_ORIGIN vProcO' : '#define PROC_ORIGIN vec3(0.0)'}\n` + sh.fragmentShader
      .replace('#include <map_fragment>', MAP_UV + THREE.ShaderChunk.map_fragment.replace(/vMapUv/g, 'procUv'))
      .replace('#include <bumpmap_pars_fragment>', THREE.ShaderChunk.bumpmap_pars_fragment.replace(/vBumpMapUv/g, 'procUv'));
  };
  const key = `prem1+proc:${mode}:${anchor}`;   // own program: never shares one with a plain UV-mapped toon material
  m.customProgramCacheKey = () => key;
  m.needsUpdate = true;
}

// =============================================================================================== materials (cached)
const matCache = new Map<string, THREE.MeshToonMaterial>();
const withRepeat = (t: THREE.Texture, rep: [number, number]) => { const c = t.clone(); c.repeat.set(...rep); c.needsUpdate = true; return c; };   // clone shares the image (one upload)

/**
 * A cached lookToon material with the kind's texture + bump. Same options -> same material instance (safe to call in render).
 * Do not mutate the returned material (it is shared); ask for a variant with different options instead.
 */
export function proceduralMaterial(kind: ProcKind, o: ProcMatOpts = {}): THREE.MeshToonMaterial {
  const mapping = o.mapping ?? 'world', anchor = o.anchor ?? 'world';
  const tile: [number, number] = Array.isArray(o.tile) ? o.tile : [o.tile ?? PROC_TILE[kind], o.tile ?? PROC_TILE[kind]];
  const bump = o.bump ?? PROC_BUMP[kind], gloss = o.gloss ?? PROC_GLOSS[kind];
  const key = `${keyOf(kind, o)}|${mapping}|${anchor}|${tile}|${o.offset ?? ''}|${o.turn ? 1 : 0}|${o.repeat ?? ''}|${bump}|${gloss}|${o.tint ?? ''}`;
  const hit = matCache.get(key); if (hit) return hit;
  const t = proceduralTexture(kind, o);
  let m: THREE.MeshToonMaterial;
  if (!t.map || !t.bump) m = lookToon({color: o.tint ?? t.average}, gloss);   // node (checkers): flat stand-in colour
  else {
    const uv = mapping === 'uv', rep = o.repeat ?? [1, 1];
    const p: THREE.MeshToonMaterialParameters = {color: o.tint ?? '#ffffff', map: uv ? withRepeat(t.map, rep) : t.map};
    if (bump > 0) { p.bumpMap = uv ? withRepeat(t.bump, rep) : t.bump; p.bumpScale = bump; }
    m = lookToon(p, gloss);
    if (!uv) worldMap(m, tile, o.offset ?? [0, 0], mapping, anchor, !!o.turn);
  }
  m.name = `proc:${kind}`; m.userData.procedural = kind;
  matCache.set(key, m); return m;
}

/** shortcuts with the kind's defaults (any ProcMatOpts still apply) */
export const brickWall = (o?: ProcMatOpts) => proceduralMaterial('brickWall', o);
export const woodPlank = (o?: ProcMatOpts) => proceduralMaterial('woodPlank', o);
export const metalRivet = (o?: ProcMatOpts) => proceduralMaterial('metalRivet', o);
export const cobblestone = (o?: ProcMatOpts) => proceduralMaterial('cobblestone', o);
export const carpetPattern = (o?: ProcMatOpts) => proceduralMaterial('carpetPattern', o);
export const plasterWall = (o?: ProcMatOpts) => proceduralMaterial('plasterWall', o);
