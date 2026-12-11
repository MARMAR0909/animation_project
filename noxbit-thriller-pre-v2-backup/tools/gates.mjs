// noxbit-thriller gates: checks every case against the Thriller Rulebook (CLAUDE.md).
//   node tools/gates.mjs            (all cases under src/thriller/case*/)
//   node tools/gates.mjs case001    (one case)
// Exit code 1 if any HARD check fails. Warnings never fail the run.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const FPS = 30;
const MOVES = ['pushIn', 'pullBack', 'slide', 'tilt', 'revealCut'];
const LANTERN = '#f2a93b';
const AMBER_OK = new Set([LANTERN, '#7a4e12']); // lantern + the clue's band shadow

let hard = 0;
let warn = 0;
const ok = (m) => console.log(`  PASS  ${m}`);
const bad = (m) => { hard++; console.log(`  FAIL  ${m}`); };
const meh = (m) => { warn++; console.log(`  WARN  ${m}`); };
const check = (cond, m, detail = '') => (cond ? ok(m) : bad(m + (detail ? ` -> ${detail}` : '')));

// ---------------------------------------------------------------- colour rules
function hsv(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) h = max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  if (h < 0) h += 360;
  return { h, s: max ? d / max : 0, v: max };
}
/** Why a colour is banned in the thriller look, or null. */
function banned(hex) {
  const c = hex.toLowerCase();
  if (AMBER_OK.has(c)) return null;
  const { h, s, v } = hsv(c);
  if (h >= 165 && h <= 205 && s > 0.3 && v > 0.4) return 'cyan';
  if (h <= 45 && s >= 0.15 && s <= 0.65 && v > 0.65) return 'peach';
  if (v > 0.8 && s >= 0.15 && s <= 0.5) return 'pastel';
  if (h >= 25 && h <= 50 && s > 0.6 && v > 0.7) return 'amber outside the lantern/clue';
  return null;
}
const inNightRange = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return r >= 0x05 && r <= 0x0b && g >= 0x08 && g <= 0x12 && b >= 0x11 && b <= 0x20;
};

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(tsx?|json)$/.test(e.name)) out.push(p);
  }
  return out;
}

// ---------------------------------------------------------------- shared checks
function houseChecks() {
  console.log('\n[house] palette, host, camera grammar');
  const files = walk(path.join(ROOT, 'src', 'thriller'));
  const pal = rd('src/sets/palettes.ts');
  const thr = pal.slice(pal.indexOf('thriller: {'));
  const block = thr.slice(0, thr.indexOf('}') + 1);
  const sources = [...files.map((f) => [path.relative(ROOT, f), fs.readFileSync(f, 'utf8')]), ['src/sets/palettes.ts#thriller', block]];

  const hits = [];
  for (const [name, src] of sources) {
    for (const m of src.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
      const why = banned(m[0]);
      if (why) hits.push(`${name}: ${m[0]} (${why})`);
    }
  }
  check(hits.length === 0, 'ZERO DAYLIGHT palette: no peach / cyan / pastel / stray amber', hits.slice(0, 8).join('; '));

  const words = sources.filter(([, s]) => /sunset|sunrise|daylight|golden.?hour|noon/i.test(s.replace(/zero daylight/gi, ''))).map(([n]) => n);
  check(words.length === 0, 'no sunset / daylight scenes in thriller code', words.join(', '));

  const eras = sources.flatMap(([n, s]) => [...s.matchAll(/era=\{?["']([\w]+)["']/g)].filter((m) => m[1] !== 'thriller').map((m) => `${n}: ${m[1]}`));
  const eraConst = sources.flatMap(([n, s]) => [...s.matchAll(/const ERA = ['"](\w+)['"]/g)].filter((m) => m[1] !== 'thriller').map((m) => `${n}: ${m[1]}`));
  check(eras.length + eraConst.length === 0, 'every backdrop uses era "thriller"', [...eras, ...eraConst].join(', '));

  const sil = ['skyTop', 'near', 'trim'].map((k) => [k, (block.match(new RegExp(`${k}: '(#[0-9A-Fa-f]{6})'`)) || [])[1]]);
  const out = sil.filter(([, v]) => !v || !inNightRange(v));
  check(out.length === 0, 'silhouette layers (skyTop / near / trim) inside #050811-#0B1220', out.map(([k, v]) => `${k}=${v}`).join(', '));

  const host = rd('src/thriller/ArchiveHost.tsx');
  check(/<Archive \/>/.test(host) && /hold="raised"/.test(host) && /color=\{LANTERN\}/.test(host),
    'ArchiveHost = dark Archive + Archivist holding the amber lantern (#F2A93B light)');
  check(rd('src/thriller/rules.ts').includes(`LANTERN = '#F2A93B'`), 'LANTERN is #F2A93B');

  const scenesSrc = files.filter((f) => /scenes\.tsx$/.test(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const rawCams = [...scenesSrc.matchAll(/<Stage[^>]*\bfrom=\{\[/g)].length + [...scenesSrc.matchAll(/cam=\{\{/g)].length;
  check(rawCams === 0, 'no hand-made camera paths: every shot camera comes from camera.ts presets', `${rawCams} raw camera(s)`);
  const presetsUsed = [...scenesSrc.matchAll(/cam=\{(\w+)\(/g)].map((m) => m[1]);
  const offList = presetsUsed.filter((p) => !MOVES.includes(p));
  check(offList.length === 0, `scene cameras use only ${MOVES.join(' / ')}`, offList.join(', '));
  check(!/useFrame|THREE\.Clock|Math\.random/.test(scenesSrc + host), 'deterministic: no useFrame / THREE.Clock / Math.random');
}

// ---------------------------------------------------------------- per-case checks
function wavSeconds(file) {
  const b = fs.readFileSync(file);
  let o = 12, rate = 0, align = 0, data = 0;
  while (o + 8 <= b.length) {
    const id = b.toString('ascii', o, o + 4), size = b.readUInt32LE(o + 4);
    if (id === 'fmt ') { rate = b.readUInt32LE(o + 12); align = b.readUInt16LE(o + 20); }
    if (id === 'data') { data = size; break; }
    o += 8 + size + (size & 1);
  }
  return data / (rate * align);
}

function caseChecks(dir) {
  const name = path.basename(dir);
  console.log(`\n[${name}]`);
  const plan = JSON.parse(fs.readFileSync(path.join(dir, 'shots.json'), 'utf8'));
  const W = JSON.parse(rd(path.join('public', plan.words))).words;
  const shots = plan.shots;
  const dur = Math.round(plan.voiceSeconds * FPS) + plan.tailFrames;
  const start = (i) => (i === 0 ? 0 : Math.round(W[shots[i].word].start * FPS));
  const end = (i) => (i + 1 < shots.length ? start(i + 1) : dur);

  // voice
  const wav = path.join(ROOT, 'public', plan.voice);
  check(fs.existsSync(wav), `voice file ${plan.voice} exists`);
  if (fs.existsSync(wav)) {
    const sec = wavSeconds(wav);
    check(Math.abs(sec - plan.voiceSeconds) < 0.15, `voice length ${sec.toFixed(2)} s matches plan ${plan.voiceSeconds} s`);
    check(W[W.length - 1].end <= sec + 0.05, 'last word ends inside the audio');
  }
  const script = fs.existsSync(path.join(ROOT, 'public', plan.voice.replace(/\.wav$/, '.txt')))
    ? rd(path.join('public', plan.voice.replace(/\.wav$/, '.txt'))).replace(/\[\w+\]/g, ' ').split(/\s+/).filter(Boolean).length : null;
  check(script === null || script === W.length, `word timings cover the script (${W.length} words${script !== null ? ` / script ${script}` : ''})`);
  const bad0 = W.filter((w) => !(w.end > w.start));
  check(bad0.length === 0, 'no zero-length words', bad0.map((w) => w.word).join(' '));
  const mono = W.every((w, i) => i === 0 || w.start >= W[i - 1].start);
  check(mono, 'word starts are in order');
  const garbled = W.filter((w) => /â|Ã|�/.test(w.word));
  check(garbled.length === 0, 'no garbled characters in captions', garbled.map((w) => w.word).join(' '));
  const gaps = W.slice(1).map((w, i) => [w.start - W[i].end, W[i].word]).filter(([g]) => g >= 0.9);
  if (gaps.length) meh(`long pauses (>= 0.9 s) after: ${gaps.map(([g, w]) => `${w} ${g.toFixed(2)}s`).join(', ')}`);

  // host bookends
  check(shots[0].set === 'archive' && shots[0].scene === 'host', 'opens in the Archive with the Archivist');
  check(shots[shots.length - 1].set === 'archive' && shots[shots.length - 1].scene === 'host', 'closes in the Archive with the Archivist');

  // camera grammar
  const wrong = shots.filter((s) => !(MOVES.includes(s.move) || (s.move === 'caseFile' && s.set === 'file')));
  check(wrong.length === 0, 'every shot uses one benchmark move', wrong.map((s) => `${s.id}:${s.move}`).join(', '));
  const missing = MOVES.filter((m) => !shots.some((s) => s.move === m));
  check(missing.length === 0, 'all five benchmark moves appear (push-in, pull-back, slide, tilt, reveal cut)', `missing ${missing.join(', ')}`);
  const noSting = shots.filter((s) => s.move === 'revealCut' && !s.stinger);
  check(noSting.length === 0, 'every reveal cut has its stinger', noSting.map((s) => s.id).join(', '));
  const scenesSrc = fs.readFileSync(path.join(dir, 'scenes.tsx'), 'utf8');
  const recon = [...new Set(shots.filter((s) => s.set === 'recon').map((s) => s.scene))];
  const block = (scene) => {
    const comp = scene[0].toUpperCase() + scene.slice(1);
    const i = scenesSrc.indexOf(`export const ${comp}:`);
    if (i < 0) return '';
    const j = scenesSrc.indexOf('export const ', i + 10);
    return scenesSrc.slice(i, j < 0 ? undefined : j);
  };
  const mism = shots.filter((s) => s.set === 'recon').filter((s) => !new RegExp(`cam=\\{${s.move}\\(`).test(block(s.scene)));
  check(mism.length === 0, 'each scene camera matches the move in shots.json', mism.map((s) => `${s.id} ${s.scene}`).join(', '));
  const revealNoPupils = shots.filter((s) => s.move === 'revealCut').filter((s) => !/pupils/.test(block(s.scene)));
  check(revealNoPupils.length === 0, 'reveal cuts snap pupils', revealNoPupils.map((s) => s.id).join(', '));
  const missingScenes = recon.filter((sc) => !block(sc));
  check(missingScenes.length === 0, 'every recon scene in shots.json exists in scenes.tsx', missingScenes.join(', '));

  // pacing
  const lens = shots.map((_, i) => (end(i) - start(i)) / FPS);
  const short = shots.filter((_, i) => lens[i] < 0.9).map((s, k) => s.id);
  const long = shots.filter((_, i) => lens[i] > 6.0).map((s) => s.id);
  check(short.length === 0 && long.length === 0, 'shot lengths 0.9-6.0 s', `short ${short} long ${long}`);
  const avg = lens.reduce((a, b) => a + b, 0) / lens.length;
  check(avg <= 3.5, `new image every ~2-3 s (average ${avg.toFixed(2)} s over ${shots.length} shots)`);

  // cat
  const catShot = shots.findIndex((s) => s.id === plan.cat.shot);
  const tc = plan.cat.atSeconds * FPS;
  check(catShot >= 0 && tc >= start(catShot) - 2 && tc < end(catShot), `cat shot ${plan.cat.shot} covers ${plan.cat.atSeconds} s (${(start(catShot) / FPS).toFixed(2)}-${(end(catShot) / FPS).toFixed(2)} s)`);
  const cats = (scenesSrc.match(/<PaperCat\b/g) || []).length;
  check(cats === 1 && /<PaperCat\b/.test(block(shots[catShot].scene)), `exactly one hidden cat, in scene "${shots[catShot]?.scene}"`, `${cats} cats`);
  if (/left parachute/i.test(plan.cat.where)) {
    const b = block(shots[catShot].scene);
    const xs = (b.match(/const xs = \[([^\]]+)\]/) || [])[1]?.split(',').map(Number) ?? [];
    const catX = Number((b.match(/<PaperCat x=\{(-?[\d.]+)\}/) || [])[1]);
    check(xs.length > 0 && Math.abs(catX - Math.min(...xs)) < 0.3 && /f >= pops\[i\]/.test(b) && /pops = \[0,/.test(b),
      'cat sits on the LEFT parachute pack, which is on screen from the first frame of the shot');
  }

  // composition wiring
  const comp = fs.readFileSync(path.join(dir, `${name[0].toUpperCase()}${name.slice(1)}.tsx`), 'utf8');
  check(/frame === 0\) return null/.test(comp), 'captions hidden on frame 0');
  check(/staticFile\(plan\.voice\)/.test(comp), 'voiceover wired into the composition');
  check(plan.clueWords.length === 1, `one amber clue word (${plan.clueWords.join(', ')})`);
  console.log(`  info  duration ${dur} frames = ${(dur / FPS).toFixed(2)} s`);
}

// self-test: the ban must catch the old Short #11 sunset colours and leave the house colours alone
const selfTest = [['#FFD27A', 1], ['#D58E6A', 1], ['#38BDF8', 1], ['#FFE7B0', 1], ['#F2A93B', 0], ['#C3CAD6', 0], ['#0B1220', 0], ['#D2493F', 0]];
const st = selfTest.filter(([c, want]) => !!banned(c) !== !!want);
if (st.length) { console.log('gates self-test failed:', st); process.exit(2); }

// ---------------------------------------------------------------- run
const only = process.argv[2];
houseChecks();
const caseDirs = fs.readdirSync(path.join(ROOT, 'src', 'thriller'), { withFileTypes: true })
  .filter((e) => e.isDirectory() && /^case\d+/.test(e.name) && (!only || e.name === only))
  .map((e) => path.join(ROOT, 'src', 'thriller', e.name));
caseDirs.forEach(caseChecks);
console.log(`\n${hard ? 'FAIL' : 'PASS'}  hard=${hard} warn=${warn}  (${caseDirs.length} case${caseDirs.length === 1 ? '' : 's'})`);
process.exit(hard ? 1 : 0);
