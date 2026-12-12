// EXTENDED GATES (Chunk A, Noxbit studio upgrade). Run per video by src/engine/tools/run_gates.mjs (env GATE_VIDEO = video id):
//   npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/check/gates_ext.ts
// Groups (HARD = blocks, warn = printed only):
//   TIMING   pause gap >= 0.35 s (except a pinned CUT_IN_GAP), zero-duration word, shot cut inside a word, word count 160-175, runtime 50-54 s
//   LOUD     ffmpeg ebur128 on the mix of voice + bed: -14 +-1 LUFS, true peak <= -1 dBTP, bed 10-15 LU under voice
//   GROUND   lowest y of tagged furniture / crates / tables in solids.ts is ~0
//   ROOF     straight-up ray from every person in an interior shot hits a ceiling / roof solid
//   GLASS    windshield opacity 0.2-0.3 (static scan of the video folder)
//   ACCESS   head-layer offset zl*0.001 in 0.01-0.02 (cast.ts) + frustumCulled={false} on the rig's head layers
//   DETERM   no Math.random / useFrame / THREE.Clock / Date.now in the video folder
//   SAFE     NoxbitPillHUD at top:12 %; subjects (faces / hero props) inside the safe box (x <= 85 %, y <= 78 %; subjects: template and 13+)
//   CAST     OUTFIT_ID in cast.ts is a known preset and differs from the previous Short's (chars/cast_history.ts)
//   NOODLE / TALK / ALIVE / LINE / EMOTE  locked look + staging rules (template and 13+, see the block below)
//   CAT      exactly one shot carries the dark-blue cat and its shot + timestamp is logged in PROGRESS
// Videos 01-05 predate these rules: their hard fails are reported as warnings (legacy).
import * as fs from 'fs';
import * as path from 'path';
import {spawnSync} from 'child_process';
import * as THREE from 'three';
import * as TL from '@story/timeline';
import * as SOL from '@story/solids';
import * as TAKES_MOD from '@story/takes';
import * as LOOKMOD from '@story/look';
import * as CASTMOD from '@story/cast';
import {computePose} from '../chars/rig';
import {NOODLE_STYLE, isNoodle} from '../characters/NoodleCharacter';
import {toonOf} from '../characters/toonStyle';
import {realOf} from '../core/clock';
import * as OUT from '../chars/outfits';
import {TOTAL} from '../core/clock';
import {stage, velocities} from '../core/staging';
import {camAt, applyCam, oldF, setupAt, charPts, findPerson, propBox, inWhip, ASPECT, CUTS} from '../camera/camera';
import {dissolveList, cutFramesOf} from '../camera/punch';

const ID = process.env.GATE_VIDEO || '';
if (!ID) { console.log('GATE_VIDEO not set'); process.exit(2); }
const CODE = process.cwd();
const VDIR = path.join(CODE, 'src', 'videos', ID);
const YT = path.resolve(CODE, '..', '..', '..', '..');            // youtube-shorts root
const LEGACY = /^0[1-5]_/.test(ID);
const TEMPLATE = ID.startsWith('_');
const tl: any = TL, sol: any = SOL;

type R = {lvl: 'FAIL' | 'warn' | 'ok'; gate: string; msg: string};
const res: R[] = [];
const fail = (gate: string, msg: string) => res.push({lvl: LEGACY ? 'warn' : 'FAIL', gate, msg: LEGACY ? msg + ' (legacy video, rule postdates it)' : msg});
const warn = (gate: string, msg: string) => res.push({lvl: 'warn', gate, msg});
const ok = (gate: string, msg: string) => res.push({lvl: 'ok', gate, msg});

const walk = (d: string, exts: RegExp, out: string[] = []): string[] => {
  if (!fs.existsSync(d)) return out;
  for (const e of fs.readdirSync(d, {withFileTypes: true})) {
    if (e.name === 'node_modules') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, exts, out); else if (exts.test(e.name)) out.push(p);
  }
  return out;
};
const codeLines = (f: string) => fs.readFileSync(f, 'utf8').split(/\r?\n/).map((l, i) => ({l, i: i + 1})).filter(({l}) => !/^\s*(\/\/|\*|\/\*)/.test(l));
const rel = (p: string) => path.relative(CODE, p).replace(/\\/g, '/');

// ============================================================ TIMING
(() => {
  const G = 'TIMING';
  const words: [string, number, number][] = tl.WORDS_REAL ?? tl.WORDS;
  // words.json (single source) if present
  const cands = [path.join(VDIR, 'words.json'), ...walk(path.join(YT, ID), /^words\.json$/)];
  const wj = cands.find((p) => fs.existsSync(p));
  let wjw: [string, number, number][] | null = null;
  if (wj) {
    try {
      const raw = JSON.parse(fs.readFileSync(wj, 'utf8'));
      wjw = raw.map((x: any) => Array.isArray(x) ? [String(x[0]), +x[1], +x[2]] : [String(x.w ?? x.word ?? x.text), +(x.s ?? x.start), +(x.e ?? x.end)]);
    } catch (e) { warn(G, `words.json unreadable (${rel(wj)}): ${(e as Error).message}`); }
  } else warn(G, 'no words.json found (checked src/videos/<id>/ and the project folder); timeline.ts only');
  if (wjw && wjw.length !== words.length) warn(G, `words.json has ${wjw.length} words, timeline.ts ${words.length}`);

  const pinned: number[] = tl.CUT_IN_GAP === undefined ? [] : ([] as number[]).concat(tl.CUT_IN_GAP);
  const checkSet = (name: string, ws: [string, number, number][]) => {
    let bad = 0;
    for (let i = 0; i < ws.length; i++) {
      const [w, s, e] = ws[i];
      if (!(e > s)) { fail(G, `${name}: zero/negative-duration word #${i} "${w}" (${s}-${e})`); bad++; }
      if (i > 0) {
        const gap = s - ws[i - 1][2];
        if (gap >= 0.35 - 1e-9) {
          const pin = pinned.some((t) => t >= ws[i - 1][2] - 0.02 && t <= s + 0.02);
          if (pin) ok(G, `${name}: pinned CUT_IN_GAP ${gap.toFixed(2)} s at ${ws[i - 1][2].toFixed(2)}-${s.toFixed(2)}`);
          else { fail(G, `${name}: pause ${gap.toFixed(2)} s between "${ws[i - 1][0]}" and "${w}" at ${ws[i - 1][2].toFixed(2)} s (>= 0.35; pin with CUT_IN_GAP)`); bad++; }
        }
      }
    }
    if (!bad) ok(G, `${name}: ${ws.length} words, no zero-duration word, no pause >= 0.35 s`);
  };
  checkSet('timeline.ts', words);
  const same = wjw && wjw.length === words.length && wjw.every((w, i) => Math.abs(w[1] - words[i][1]) < 0.005 && Math.abs(w[2] - words[i][2]) < 0.005);
  if (wjw && same) ok(G, `words.json (${rel(wj!)}) matches timeline.ts word for word`);
  else if (wjw) checkSet('words.json', wjw);   // only reported separately when it differs from timeline.ts

  // shot cuts inside a word
  const cuts = Object.entries(tl.SHOT_REAL as Record<string, number>).filter(([, t]) => t > 0.05);
  let inside = 0;
  for (const [s, t] of cuts) {
    const w = words.find((x) => t > x[1] + 0.02 && t < x[2] - 0.02);
    if (w) { fail(G, `cut ${s} at ${t.toFixed(2)} s lands inside "${w[0]}" (${w[1].toFixed(2)}-${w[2].toFixed(2)})`); inside++; }
  }
  if (!inside) ok(G, `${cuts.length} shot cuts, none inside a word`);

  // cross-dissolves (crossDissolve() in takes.ts CAM_FX, blended after the render by tools/dissolve.py): each must sit on a take boundary
  const DIS = dissolveList((((TAKES_MOD as any).CAM_FX ?? []) as any[]), cutFramesOf(CUTS));
  if (DIS.off.length) fail(G, `crossDissolve not on a take boundary: frame(s) ${DIS.off.join(', ')} (take cuts at ${cutFramesOf(CUTS).join(', ')})`);
  else if (DIS.list.length) ok(G, `${DIS.list.length} cross-dissolve(s) on take boundaries: ${DIS.list.map((d) => `f${d.at}`).join(', ')}`);

  // word count + runtime
  const n = words.length, rtm = tl.VOICE_END ?? tl.END_REAL;
  if (n < 150 || n > 185) fail(G, `word count ${n} (hard limits 150-185)`);
  else if (n < 160 || n > 175) warn(G, `word count ${n} outside the 160-175 target`);
  else ok(G, `word count ${n} (target 160-175)`);
  if (rtm < 46 || rtm > 58) fail(G, `runtime ${rtm.toFixed(2)} s (hard limits 46-58)`);
  else if (rtm < 50 || rtm > 54) warn(G, `runtime ${rtm.toFixed(2)} s outside the 50-54 s target`);
  else ok(G, `runtime ${rtm.toFixed(2)} s (target 50-54)`);
})();

// ============================================================ FRAME0 (timeline half; the rendered-pixel half runs in run_gates.mjs)
(() => {
  const G = 'FRAME0';
  const words: [string, number, number][] = tl.WORDS_REAL ?? tl.WORDS;
  const th = tl.THUMBNAIL;
  if (!th) fail(G, 'timeline.ts exports no THUMBNAIL (frame-0 thumbnail slot, CLAUDE.md s8)');
  else if (th.frame !== 0 || th.captions !== false) fail(G, `THUMBNAIL must be {frame: 0, captions: false} (got frame ${th.frame}, captions ${th.captions})`);
  else ok(G, 'THUMBNAIL declared: frame 0, captions false');
  // Video.tsx Caption shows caption i at t when WORDS[first][1] <= t; frame 0 is t = 0
  if (words[0][1] <= 0) fail(G, `first word "${words[0][0]}" starts at ${words[0][1]} s: a caption would show on frame 0`);
  else ok(G, `first word starts at ${words[0][1].toFixed(2)} s: no caption on frame 0`);
})();

// ============================================================ LOUDNESS
(() => {
  const G = 'LOUD';
  const setSrc = fs.readFileSync(path.join(VDIR, 'set.tsx'), 'utf8');
  const audioObj = (/AUDIO[^=\r\n]*=\s*\{([^}]*)\}/.exec(setSrc) ?? [])[1] ?? '';   // the real object, not the e.g. in the trailing comment
  const m = (k: string) => { const r = new RegExp(`\\b${k}:\\s*'([^']+)'`).exec(audioObj); return r ? r[1] : null; };
  const find = (rp: string | null) => rp ? [path.join(CODE, 'public', rp), path.join(YT, ID, 'public', rp)].find((p) => fs.existsSync(p)) ?? null : null;
  const voice = find(m('voice')), bed = find(m('bed'));
  if (!m('voice')) { warn(G, 'AUDIO.voice is null in set.tsx: no audio to measure (skipped)'); return; }
  if (!voice) { fail(G, `AUDIO.voice ${m('voice')} not found under public/`); return; }
  const ff = path.join(CODE, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');
  if (!fs.existsSync(ff)) { fail(G, `ffmpeg not found: ${ff}`); return; }
  const meas = (args: string[]) => {
    // Remotion's bundled ffmpeg is a minimal build WITHOUT the ebur128 filter; loudnorm's measurement pass (print_format=json) reports the same
    // BS.1770 integrated loudness (input_i, LUFS) and true peak (input_tp, dBTP), so that is what we read.
    const r = spawnSync(ff, ['-hide_banner', '-nostats', ...args, '-f', 'null', '-'], {encoding: 'utf8', maxBuffer: 1 << 28});
    const t = (r.stderr || '');
    const I = /"input_i"\s*:\s*"(-?[\d.]+)"/.exec(t), P = /"input_tp"\s*:\s*"(-?[\d.]+)"/.exec(t);
    return {i: I ? +I[1] : NaN, tp: P ? +P[1] : NaN};
  };
  const LN = 'loudnorm=I=-14:TP=-1:print_format=json';
  const v = meas(['-i', voice, '-af', LN]);
  let mix = v;
  if (bed) {
    const b = meas(['-i', bed, '-af', LN]);
    const off = v.i - b.i;
    if (!isFinite(off)) fail(G, 'could not measure voice/bed loudness');
    else if (off < 10 || off > 15) fail(G, `bed is ${off.toFixed(1)} LU under the voice (voice ${v.i.toFixed(1)}, bed ${b.i.toFixed(1)} LUFS; need 10-15)`);
    else ok(G, `bed ${off.toFixed(1)} LU under voice (voice ${v.i.toFixed(1)}, bed ${b.i.toFixed(1)} LUFS)`);
    mix = meas(['-i', voice, '-i', bed, '-filter_complex', '[0:a][1:a]amix=inputs=2:duration=longest:normalize=0,' + LN]);
  } else fail(G, 'no bed track: bed 10-15 dB under voice cannot be verified');
  if (!isFinite(mix.i)) fail(G, 'could not measure the mix');
  else {
    const tol = TEMPLATE || parseInt(ID, 10) >= 13 ? 0.5 : 1;
    if (Math.abs(mix.i + 14) > tol) fail(G, `mix ${mix.i.toFixed(1)} LUFS (need -14 +-${tol})`); else ok(G, `mix ${mix.i.toFixed(1)} LUFS`);
    if (mix.tp > -1) fail(G, `true peak ${mix.tp.toFixed(1)} dBTP (need <= -1)`); else ok(G, `true peak ${mix.tp.toFixed(1)} dBTP`);
  }
})();

// ============================================================ GEOMETRY: ground + roof
type Box = [number, number, number, number, number, number, string];
const SOLIDS: Box[] = sol.SOLIDS ?? [];
const SH = Object.entries(tl.SHOT_START as Record<string, number>).sort((a, b) => a[1] - b[1]);
const shotRange = (i: number): [number, number] => [SH[i][1], i + 1 < SH.length ? SH[i + 1][1] : tl.OLD_TOTAL];
(() => {
  const G = 'GROUND';
  const tag = /table|crate|desk|counter|podium|plinth|drum|\bbed\b|sofa|couch|chair|bench|shelf|cabinet|furniture|stool/i, skip = /wall|ceiling|roof|window|easel|board|awning|canopy|sign|lamp|banner|sail/i;
  const tagged = SOLIDS.filter((b) => tag.test(b[6]) && !skip.test(b[6]));
  const bad = tagged.filter((b) => Math.abs(b[2]) > 0.03);
  for (const b of bad) fail(G, `"${b[6]}" lowest y = ${b[2].toFixed(2)} (floating, must be ~0)`);
  if (!bad.length) ok(G, `${tagged.length} tagged furniture solids rest at y~0`);
  const waived = ((sol.GATE_WAIVERS ?? []) as any[]).filter((w) => w.kind === 'GROUND');
  if (waived.length) warn(G, `${waived.length} GROUND waiver(s) in solids.ts`);
})();
(() => {
  const G = 'ROOF';
  const interiorDecl: string[] | undefined = sol.INTERIOR_SHOTS;
  const shots: any[] | undefined = tl.SHOTS;
  const outdoor = /street|outdoor|exterior|town|sky|aerial|road|plaza/i;
  const interior = interiorDecl ?? (shots ? shots.filter((s) => !outdoor.test(s.set)).map((s) => s.id) : []);
  if (!interior.length) { warn(G, 'no interior shots declared (INTERIOR_SHOTS in solids.ts or SHOTS[].set in timeline.ts): roof raycast skipped'); return; }
  const roofs = SOLIDS.filter((b) => /ceiling|roof/i.test(b[6]));
  if (!roofs.length) { fail(G, `${interior.length} interior shots but solids.ts has no ceiling/roof solid`); return; }
  let bad = 0, n = 0;
  SH.forEach(([name], i) => {
    if (!interior.includes(name)) return;
    const [a, b] = shotRange(i);
    for (const f of [a + 10, Math.floor((a + b) / 2), b - 10]) {
      for (const p of stage(f).people) {
        if (p.bg || p.inCar) continue;
        n++;
        const y = p.p[1] + 1.5, hit = roofs.find((r) => p.p[0] >= r[0] && p.p[0] <= r[1] && p.p[2] >= r[4] && p.p[2] <= r[5] && r[2] >= y - 0.01);
        if (!hit) { fail(G, `${name} f${f}: ${p.who} at (${p.p[0].toFixed(1)}, ${p.p[2].toFixed(1)}) has open sky above (interior shot)`); bad++; }
      }
    }
  });
  if (!bad) ok(G, `${interior.length} interior shots: ${n} upward rays all hit a ceiling/roof`);
})();

// ============================================================ STATIC SCANS
const vfiles = walk(VDIR, /\.(ts|tsx)$/);
(() => {   // GLASS
  const G = 'GLASS';
  let seen = 0, bad = 0;
  for (const f of vfiles) {
    const raw = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    raw.forEach((l, i) => {
      if (/^\s*(\/\/|\*)/.test(l) || !/windshield|windscreen/i.test(l)) return;
      const win = raw.slice(Math.max(0, i - 4), i + 5).join('\n');
      for (const mm of win.matchAll(/opacity\s*[=:]\s*\{?\s*([0-9.]+)/g)) {
        seen++; const o = +mm[1];
        if (o < 0.2 - 1e-9 || o > 0.3 + 1e-9) { fail(G, `${rel(f)}:${i + 1} windshield opacity ${o} (need 0.2-0.3)`); bad++; }
      }
    });
  }
  if (!seen) ok(G, 'no windshield opacity literal in this video folder (n/a)'); else if (!bad) ok(G, `${seen} windshield opacity value(s) within 0.2-0.3`);
})();
(() => {   // ACCESS
  const G = 'ACCESS';
  const cast = path.join(VDIR, 'cast.ts');
  if (fs.existsSync(cast)) {
    const zls = [...fs.readFileSync(cast, 'utf8').matchAll(/zl:\s*([0-9.]+)/g)].map((m) => +m[1]);
    const bad = zls.filter((z) => z * 0.001 < 0.01 - 1e-9 || z * 0.001 > 0.02 + 1e-9);
    if (bad.length) fail(G, `cast.ts zl ${[...new Set(bad)].join(',')} -> layer offset ${bad.map((z) => (z * 0.001).toFixed(3)).join(',')} (need 0.01-0.02, i.e. zl 10-20)`);
    else ok(G, `${zls.length} cast zl value(s) -> offset ${[...new Set(zls)].map((z) => z * 0.001).join(',')}`);
  } else warn(G, 'no cast.ts');
  for (const dir of ['chars', 'chars_full']) {
    const rig = path.join(CODE, 'src', 'engine', dir, 'rig.tsx');
    const src = fs.existsSync(rig) ? fs.readFileSync(rig, 'utf8') : '';
    const part = src.split(/\r?\n/).find((l) => /<mesh geometry=\{unit\}/.test(l)) ?? '';
    if (/frustumCulled=\{false\}/.test(part)) ok(G, `${dir}/rig.tsx head-layer Part has frustumCulled={false}`);
    else fail(G, `${dir}/rig.tsx head-layer Part lacks frustumCulled={false}`);
  }
})();
(() => {   // DETERM
  const G = 'DETERM';
  const bad: string[] = [];
  for (const f of vfiles) for (const {l, i} of codeLines(f)) if (/Math\.random|\buseFrame\s*\(|THREE\.Clock|new Clock\(|Date\.now|performance\.now|requestAnimationFrame/.test(l)) bad.push(`${rel(f)}:${i}`);
  if (bad.length) fail(G, `${bad.length} non-deterministic call(s): ${bad.slice(0, 4).join(', ')}${bad.length > 4 ? ' ...' : ''} (drive everything with useCurrentFrame())`);
  else ok(G, `${vfiles.length} files clean (no Math.random / useFrame / THREE.Clock / Date.now)`);
})();

// ============================================================ SAFE ZONE
(() => {
  const G = 'SAFE';
  // HUD pill at top 12 %
  const fx = fs.readFileSync(path.join(CODE, 'src', 'engine', 'noxbit', 'NoxbitFX.tsx'), 'utf8');
  if (!/top\s*=\s*'12%'/.test(fx)) fail(G, "NoxbitPillHUD default top is not '12%'");
  let used = 0, badTop = 0;
  for (const f of vfiles) {
    const src = fs.readFileSync(f, 'utf8');
    for (const mm of src.matchAll(/<NoxbitPillHUD\b([\s\S]*?)\/>/g)) {
      used++;
      const t = /\btop=(?:\{?['"]([^'"]+)['"]\}?)/.exec(mm[1]);
      if (t && t[1] !== '12%') { fail(G, `${rel(f)}: NoxbitPillHUD top="${t[1]}" (must be 12%)`); badTop++; }
    }
  }
  if (!badTop) ok(G, `HUD pill at top:12% (${used} NoxbitPillHUD use(s) in this video)`);
  if (vfiles.some((f) => /<StatBoard3D\b/.test(fs.readFileSync(f, 'utf8')))) warn(G, 'StatBoard3D is used: its position is not projected by this gate (check the contact sheet)');

  // subjects inside the safe box, every 6th frame. The take's subject list is setupAt(rt).s.sub. Shorts before #13 shipped while this gate
  // read setupAt(rt).sub (always undefined, so no face or prop was checked); they keep that behaviour.
  const enforced = TEMPLATE || parseInt(ID, 10) >= 13;
  const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80);
  const per: Record<string, {n: number; out: number; ex: string}> = {};
  const inBox = (v: THREE.Vector3) => { const n = v.clone().project(cam); if (n.z >= 1) return true; const u = (n.x + 1) / 2, w = (1 - n.y) / 2; return u >= 0.0 && u <= 0.85 && w >= 0.04 && w <= 0.78; };
  for (let fr = 1; fr < TOTAL; fr += 6) {
    const rt = fr / 30, f = oldF(rt);
    if (inWhip(rt)) continue;
    const s: any = setupAt(rt); if (!s || (enforced ? s.s.ecu : s.ecu)) continue;
    const st = stage(f), vel = velocities(f, st), c = camAt(rt); applyCam(cam, c); cam.updateMatrixWorld(true);
    const key = c.key.split(/[._]/)[0];
    const rec = per[key] ?? (per[key] = {n: 0, out: 0, ex: ''});
    let any = false, outAny = false, why = '';
    for (const sub of ((enforced ? s.s.sub : s.sub) ?? []) as string[]) {
      const [k, arg] = sub.includes(':') ? sub.split(':') : ['char', sub];
      if (k === 'char' || k === 'arms') {
        const i = findPerson(st, arg); if (i < 0) continue;
        const q = charPts(st.people[i], f, c.p, vel[i]); any = true;
        for (const [nm, pt] of [['top', q.top], ['chin', q.chin], ['cheekL', q.cheekL], ['cheekR', q.cheekR]] as [string, THREE.Vector3][]) if (!inBox(pt)) { outAny = true; why = `${arg} ${nm}`; }
      } else if (k === 'prop') {
        try { const [pp] = propBox(k, arg); any = true; if (!inBox(new THREE.Vector3(...pp))) { outAny = true; why = `prop ${arg}`; } } catch { /* unknown prop: MISS is reported by check_framing */ }
      }
    }
    if (any) { rec.n++; if (outAny) { rec.out++; rec.ex = rec.ex || `f${fr} ${why}`; } }
  }
  const bad = Object.entries(per).filter(([, r]) => r.n && r.out / r.n >= 0.5);
  const some = Object.entries(per).filter(([, r]) => r.out > 0 && !(r.n && r.out / r.n >= 0.5));
  for (const [k, r] of bad) fail(G, `${k}: subject outside the safe box in ${r.out}/${r.n} sampled frames (first: ${r.ex}); keep faces/props x<=85%, y<=78%`);
  if (some.length) warn(G, `${some.length} shot(s) briefly leave the safe box (<50% of frames): ${some.slice(0, 6).map(([k, r]) => `${k} ${r.out}/${r.n}`).join(', ')}`);
  if (!bad.length) ok(G, `subjects inside the safe box in ${Object.keys(per).length} shots (sampled every 6th frame)`);
})();

// ============================================================ BLUE CAT
(() => {
  const G = 'CAT';
  const found = new Map<string, string[]>();
  const add = (s: string, why: string) => found.set(s, [...(found.get(s) ?? []), why]);
  if (tl.BLUE_CAT?.shot) add(tl.BLUE_CAT.shot, 'BLUE_CAT export');
  for (const s of (tl.SHOTS ?? []) as any[]) if (/blue cat/i.test(s.picture ?? '')) add(s.id, 'SHOTS picture');
  SH.forEach(([name], i) => { const [a, b] = shotRange(i); for (const f of [a + 5, Math.floor((a + b) / 2), b - 5]) if ((stage(f) as any).story?.cat) { add(name, 'stage story.cat'); break; } });
  const shots = [...found.keys()];
  if (shots.length !== 1) { fail(G, shots.length === 0 ? 'no shot carries the dark-blue cat (need exactly 1)' : `cat in ${shots.length} shots: ${shots.join(', ')} (need exactly 1)`); return; }
  const shot = shots[0], i = SH.findIndex(([n]) => n === shot), [a, b] = shotRange(i);
  const t0 = (tl.SHOT_REAL[shot] as number), t1 = i + 1 < SH.length ? tl.SHOT_REAL[SH[i + 1][0]] : tl.END_REAL;
  ok(G, `cat in ${shot}, frames ${a}-${b} (${t0.toFixed(2)}-${(t1 as number).toFixed(2)} s) [${found.get(shot)!.join(', ')}]`);
  const n = parseInt(ID, 10), logs = [path.join(YT, 'PROGRESS.md'), path.join(YT, 'archive', `PROGRESS_short_${n - 1}.md`), path.join(YT, ID, 'PROGRESS.md')].filter((p) => fs.existsSync(p));
  const logged = logs.some((p) => fs.readFileSync(p, 'utf8').split(/\r?\n/).some((l) => /blue cat/i.test(l) && new RegExp(`\\b${shot}\\b`).test(l) && /\d+(\.\d+)?\s*[-\u2013]\s*\d+(\.\d+)?\s*s/.test(l)));
  if (logged) ok(G, `cat shot + timestamp logged in PROGRESS (${shot})`);
  else if (TEMPLATE) warn(G, `template: cat ${shot} ${t0.toFixed(1)}-${(t1 as number).toFixed(1)} s is not logged (log it when the Short is real)`);
  else fail(G, `cat shot ${shot} (${t0.toFixed(2)}-${(t1 as number).toFixed(2)} s) not logged in PROGRESS.md / archive (need a line with "blue cat", the shot id and "x-y s")`);
})();

// ============================================================ CAST (fresh protagonist outfit every Short)
(() => {
  const G = 'CAST';
  const f = path.join(VDIR, 'cast.ts');
  if (!fs.existsSync(f)) { warn(G, 'no cast.ts'); return; }
  const m = /OUTFIT_ID\s*=\s*['"]([\w-]+)['"]/.exec(fs.readFileSync(f, 'utf8'));
  if (!m) { (TEMPLATE || LEGACY || /^06_/.test(ID) ? warn : fail)(G, 'cast.ts exports no OUTFIT_ID (pick one from engine/chars/outfits.ts: applyOutfit(LOOKS, HERO, OUTFIT_ID))'); return; }
  const hist = (OUT.CAST_HISTORY.order as {video: string; outfit: string; noodleTop?: string; support?: string[]}[]).filter((h) => h.video !== ID);
  const last = hist.length ? hist[hist.length - 1] : null;
  if (TEMPLATE || parseInt(ID, 10) >= 13) {   // Noodle recurs: his torso colour and the supporting colours must be fresh
    const mine = (CASTMOD as any).SUPPORT_COLOURS as string[] | undefined, top = NOODLE_STYLE.top.toLowerCase();
    if (!mine) fail(G, 'cast.ts exports no SUPPORT_COLOURS (the main colour of every supporting character)');
    else if (last?.noodleTop && last.noodleTop.toLowerCase() === top) fail(G, `Noodle torso ${top} repeats ${last.video} (setNoodleOutfit a new colour)`);
    else if (mine.some((c) => (last?.support ?? []).map((s) => s.toLowerCase()).includes(c.toLowerCase()))) fail(G, `a supporting colour repeats ${last!.video}`);
    else ok(G, `Noodle torso ${top}, supporting ${mine.join(' ')} (fresh vs ${last?.video ?? 'none'})`);
  }
  if (!OUT.OUTFIT_IDS.includes(m[1])) { fail(G, `OUTFIT_ID '${m[1]}' is not a preset in outfits.ts (${OUT.OUTFIT_IDS.join(', ')})`); return; }
  if (last && last.outfit === m[1]) fail(G, `outfit '${m[1]}' repeats the previous Short (${last.video}); pick another (suggestion: ${OUT.outfitSuggestion(2, ID)})`);
  else ok(G, `outfit '${m[1]}' differs from the last Short (${last ? `${last.video}: ${last.outfit}` : 'none'})`);
})();
// ============================================================ V3 (Studio v3 motion & texture rules, CLAUDE.md s10)
// Static source scan of the video folder. Enforced (FAIL) for the template and Shorts 08+; videos 01-07 predate the rule: warnings only.
(() => {
  const G = 'V3';
  const enforced = TEMPLATE || parseInt(ID, 10) >= 8;
  const bad = (msg: string) => (enforced ? fail : warn)(G, msg + (enforced ? '' : ' (pre-v3 video: warn only)'));
  const src = vfiles.map((f) => codeLines(f).map(({l}) => l.replace(/\s\/\/\s.*$/, '')).join('\n')).join('\n');   // trailing // comments dropped
  const count = (re: RegExp) => (src.match(re) ?? []).length;
  const reuseV3 = count(/<(BankLobby|MintHall|FirstClassCabin|SetA|SetB|SetC|SetD|Cabin|AirlineHQ)\b[^>]*\bv3\b/g);
  // 1. hopWalk + handheld
  // either walk passes: the default hopWalk, or the Noodle 2.0 'stride' (4-pose walk with foot locking, chars/stride.ts)
  if (/walkStyle\s*:\s*['"]classic['"]/.test(src)) bad("walkStyle: 'classic' used: Studio v3 Shorts walk with the default hopWalk or the Noodle walkStyle 'stride'");
  else ok(G, /walkStyle\s*:\s*['"]stride['"]/.test(src) ? "walks use the Noodle 'stride' walk (accepted in place of hopWalk)" : 'walks use the default hopWalk (no walkStyle classic)');
  if (/export\s+const\s+HANDHELD\s*=\s*0\b/.test(src) || /handheldDrift\(\s*0\s*\)/.test(src)) bad('handheld breathing switched off (HANDHELD = 0 / handheldDrift(0)): keep it on (default)');
  else ok(G, 'handheld breathing on');
  // 2. >= 3 punch beats
  const punches = count(/\bcrashZoom\(/g) + count(/\breactionPunch\(/g) + count(/\bpunch\s*:/g);
  if (punches < 3) bad(`${punches} crashZoom / reactionPunch beat(s) in the source (need >= 3: CAM_FX crashZoom(...) in takes.ts, PersonP punch in stage.ts)`);
  else ok(G, `${punches} crashZoom / reactionPunch beats`);
  // 3. >= 1 povProp or XRayShell
  const pov = count(/\bpovProp\(/g) + count(/<XRayShell\b/g);
  if (pov < 1) bad('no povProp close-up and no <XRayShell> cutaway (need >= 1)');
  else ok(G, `${pov} povProp / XRayShell use(s)`);
  // 4. ProceduralMaterials + >= 2 comic accents
  const proc = count(/\b(brickWall|woodPlank|metalRivet|cobblestone|carpetPattern|plasterWall|proceduralMaterial)\(/g) + reuseV3;
  if (proc < 1) bad('no ProceduralMaterials on the set (brickWall() / woodPlank() / ... or a reused set with v3)');
  else ok(G, `${proc} ProceduralMaterials use(s)${reuseV3 ? ` (incl. ${reuseV3} reused set(s) with v3)` : ''}`);
  const fx = count(/<(SpeedLines|RadialStarburst|VolumetricSunbeam|ReuseSunbeams)\b/g) + reuseV3;
  if (fx < 2) bad(`${fx} comic accent(s) (SpeedLines / RadialStarburst / VolumetricSunbeam; need >= 2)`);
  else ok(G, `${fx} comic accent(s)`);
  const reuseFlat = count(/<(BankLobby|MintHall|FirstClassCabin|SetA|SetB|SetC|SetD|Cabin|AirlineHQ)\b(?![^>]*\bv3\b)[^>]*\/>/g);
  if (reuseFlat && enforced) warn(G, `${reuseFlat} reused shared set(s) rendered without v3 (flat legacy look): add v3`);
})();
// ============================================================ V5 (pose-to-pose acting, CLAUDE.md s12.4)
// Static scan. Enforced for the template and Shorts 12+: no looping 'panic' flail / 'tremble' jitter, and reactions are key poses (beats).
(() => {
  const G = 'V5';
  if (!(TEMPLATE || parseInt(ID, 10) >= 12)) return;
  const src = vfiles.map((f) => codeLines(f).map(({l}) => l.replace(/\s\/\/\s.*$/, '')).join('\n')).join('\n');
  if (/['"]panic['"]/.test(src)) fail(G, "act 'panic' used: replace it with a key-pose reaction, e.g. beats(f - lf, REACT.ohNo()) (chars/acting.ts)");
  else ok(G, "no 'panic' flail");
  if (/\btremble\s*:/.test(src)) fail(G, "tremble used: hold a pose instead (REACT.shock / 'recoil'); the hold sells fear, jitter reads as a glitch");
  else ok(G, 'no tremble jitter');
  if (/act\s*:\s*['"]talk['"]|,\s*['"]talk['"]\s*[,\]]/.test(src)) warn(G, "act 'talk' (random gesture every 0.5 s): prefer beats(f - lf, REACT.explain(...)) + talk: true for the mouth");
  // real lip sync: a talking character with an empty mouth.ts = random mouth shapes (audio.cmd <id> --from lipsync, needs Rhubarb)
  if (!TEMPLATE && /\btalk\s*:\s*(true|[^,}\n]*===)/.test(src)) {
    const mp = path.join(VDIR, 'mouth.ts'), n = fs.existsSync(mp) ? (fs.readFileSync(mp, 'utf8').match(/^\s*\[\d/gm) ?? []).length : 0;
    if (!n) warn(G, 'characters talk but mouth.ts has no cues: run audio.cmd ' + ID + ' --from lipsync (install Rhubarb once: python src/engine/tools/lipsync.py --install)');
    else ok(G, `lip sync: ${n} mouth cues from the voice`);
  }
  const nb = (src.match(/\bbeats\(/g) ?? []).length;
  if (nb < 3) fail(G, `${nb} beats(...) track(s) in the source (need >= 3: the hook reaction, the twist reaction and one more key-pose beat)`);
  else ok(G, `${nb} beats(...) tracks (pose-to-pose acting)`);
})();
// ============================================================ LOCKED LOOK + STAGING (CLAUDE.md s13; template and Short #13+ only)
//   NOODLE  cinematic look on; the hero is Noodle 2.0 with his scarf and 'stride' walk; nobody else is a Noodle; traits not overridden
//   TALK    dialogue = a 3/4 two-shot turned toward each other, knees up (feet allowed in takes.ts FACE_OFF takes), slow push-in; a single only for a punchline / big reaction
//           (with crashZoom / reactionPunch), knees out; no cut on every line
//   ALIVE   no on-screen character holds without doing something for more than 2 s; a prop held out gets a reaction
//   LINE    takes.ts LINE_PROPS: the prop a line refers to is in frame on that line
//   EMOTE   takes.ts REVEAL: the reveal shot reacts with shock / double take, never 'sad'
(() => {
  if (!(TEMPLATE || parseInt(ID, 10) >= 13)) return;
  const src = vfiles.map((f) => codeLines(f).map(({l}) => l.replace(/\s\/\/\s.*$/, '')).join('\n')).join('\n');
  const TK: any = TAKES_MOD, hero: string = (CASTMOD as any).HERO;
  const names = SH.map(([n]) => n), frames = (i: number) => shotRange(i);

  // ---- NOODLE
  let G = 'NOODLE', bad: string[] = [];
  if ((LOOKMOD as any).LOOK_PRESET !== 'cinematic') bad.push("look.ts LOOK_PRESET is not 'cinematic'");
  if (/\bNOODLE_(STYLE|SK)\b|\bSTRIDE\.|Object\.assign\(\s*(NOODLE|STRIDE)/.test(src)) bad.push('the video overrides Noodle style / skeleton / walk constants (only setNoodleOutfit may change him)');
  const top = new THREE.Color(NOODLE_STYLE.top), hsl = {h: 0, s: 0, l: 0}; top.getHSL(hsl, THREE.SRGBColorSpace);
  const hue = hsl.h * 360;
  if (hsl.s > 0.35 && hue >= 170 && hue <= 205) bad.push(`torso ${NOODLE_STYLE.top} is cyan (merges with the scarf)`);
  if (hsl.l < 0.3 && hue >= 205 && hue <= 260 && hsl.s > 0.25) bad.push(`torso ${NOODLE_STYLE.top} is navy (merges with the ink)`);
  if (!hero) bad.push('cast.ts exports no HERO');
  // TOON CAST (CLAUDE.md s15): a hero with a setToon() look is the new design: no scarf rule; every other person on the Noodle renderer
  // needs their OWN toon look (else they would draw as a second hero / a classic Noodle)
  const toonHero = !!toonOf(hero);
  let seen = 0, noScarf = -1, notNoodle = -1, clone = '', recolour = -1, noStride = -1;
  for (let f = 0; f < TOTAL; f += 3) for (const p of stage(f).people) {
    const noodle = isNoodle(p.model, p.who);
    if (p.who !== hero) { if (noodle && !(toonHero && toonOf(p.who)) && !clone) clone = `${p.who} at f${f}`; continue; }
    seen++;
    if (!noodle && notNoodle < 0) notNoodle = f;
    if (!p.scarf && noScarf < 0 && !toonHero) noScarf = f;
    const sc: any = p.scarf; if (sc && (sc.color || sc.back || sc.ink) && recolour < 0) recolour = f;
    if (p.act === 'walk' && p.walkStyle !== 'stride' && noStride < 0) noStride = f;
  }
  if (!seen) bad.push('the hero is never on stage');
  if (notNoodle >= 0) bad.push(`hero is not the Noodle model at f${notNoodle}`);
  if (noScarf >= 0) bad.push(`hero has no scarf at f${noScarf}`);
  if (recolour >= 0) bad.push(`hero scarf recoloured at f${recolour}`);
  if (noStride >= 0) bad.push(`hero walks without walkStyle 'stride' at f${noStride}`);
  if (clone) bad.push(`a second Noodle: ${clone} (give supporting cast their own model, e.g. tallCoat + model 'clerk')`);
  if (bad.length) bad.forEach((m) => fail(G, m)); else ok(G, toonHero ? `cinematic look; toon cast, hero ${hero} on ${seen} sampled frames` : `cinematic look; hero = Noodle + scarf on ${seen} sampled frames; torso ${NOODLE_STYLE.top}`);

  // ---- TALK (dialogue staging). Default = 3/4 two-shot, knees up, slow push-in. A single close shot only for the punchline / a big reaction.
  // Opt-in: takes.ts `export const FACE_OFF = ['s07']` lists takes framed as the full-body face-off (camera preset faceOff): feet may show there.
  const FACE_OFF = new Set<string>(((TAKES_MOD as any).FACE_OFF as string[] | undefined) ?? []);
  G = 'TALK';
  let talks = 0, nTalkBad = 0;
  const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80);
  const talkBad = (m: string) => { fail(G, m); nTalkBad++; };
  const pairAt = (f: number) => { const P = stage(f).people.filter((p) => !p.bg); return P.length >= 2 && Math.hypot(P[0].p[0] - P[1].p[0], P[0].p[2] - P[1].p[2]) <= 3 ? P.slice(0, 2) : null; };
  // a dialogue scene = consecutive shots with two characters together and one of them speaking
  const scenes: number[][] = [];
  let prevTalk = -2;
  names.forEach((_, i) => {
    const [a, b] = frames(i);
    let speaking = false;
    for (let f = a; f < b && !speaking; f += 3) speaking = !!pairAt(f)?.some((p) => p.talk);
    if (!speaking) return;
    talks++;
    if (prevTalk === i - 1) scenes[scenes.length - 1].push(i); else scenes.push([i]);
    prevTalk = i;
  });
  const crashes: number[] = ((TK.CAM_FX ?? []) as any[]).filter((e) => e.k === 'crash').map((e) => e.at);
  for (const sc of scenes) {
    const a = frames(sc[0])[0], b = frames(sc[sc.length - 1])[1], label = sc.length > 1 ? `${names[sc[0]]}-${names[sc[sc.length - 1]]}` : names[sc[0]];
    type Seg = {take: string; two: number; one: number; punch: boolean; wide: string; sizes: number[]};
    const segs: Seg[] = [];
    let two = 0, all = 0;
    for (const i of sc) {
      const [sa, sb] = frames(i);
      let n = 0, turned = 0, flat = 0;
      for (let f = sa; f < sb; f += 3) {
        const pair = pairAt(f);
        if (!pair) continue;
        const rt = realOf(f / 30), c = camAt(rt); applyCam(cam, c); cam.updateMatrixWorld(true);
        const sx = pair.map((p) => new THREE.Vector3(p.p[0], 1.2, p.p[2]).project(cam).x);
        pair.forEach((p, k) => {
          const want = Math.sign(sx[1 - k] - sx[k]) || 1, view = p.view === 'side' || p.view === 'back' ? p.view : 'front';
          const toward = view === 'side' ? (p.dir ?? 1) * want > 0 : computePose(p, f, view as any, p.dir ?? 1, c.p).turn * want >= 0.18;
          turned += toward ? 1 : 0; n++;
          if (!toward && p.gaze === 'cam') flat++;
        });
        const set: any = setupAt(rt);
        let s = segs[segs.length - 1];
        if (!s || s.take !== set.shot) segs.push((s = {take: set.shot, two: 0, one: 0, punch: false, wide: '', sizes: []}));
        const punched = pair.some((p) => [p.punch].flat().some((t: any) => typeof t === 'number' && f >= t && f < t + 20)) || crashes.some((t) => rt * 30 >= t && rt * 30 < t + 40);
        if (punched) s.punch = true;
        if (set.s.pov || inWhip(rt)) continue;   // povProp insert / crash snap: not a framing to measure
        // measured, not the take's label: who has their head in frame, and where the frame cuts them
        const seen = pair.filter((p) => { const h = charPts(p, f, c.p).head.clone().project(cam); return h.z < 1 && Math.abs(h.x) < 0.92 && Math.abs(h.y) < 1; });
        if (!seen.length) continue;
        all++;
        const inShot = (p: any, y: number) => { const v = new THREE.Vector3(p.p[0], p.p[1] + y, p.p[2]).project(cam); return v.z < 1 && Math.abs(v.x) < 1 && v.y > -1; };
        const opening = f < a + 30;   // a dialogue scene may open wide for its first second
        if (seen.length === 2) {
          two++; s.two++;
          const full = seen.find((p) => inShot(p, 0.08));
          if (full && !opening && !s.wide && !FACE_OFF.has(set.shot)) s.wide = `f${f}, ${full.who}'s feet are in frame (two-shot: knees up)`;   // a face-off take shows them whole on purpose
          if (!opening && !punched) {   // on-screen size of 1 m at the pair: grows during a push-in
            const mid = new THREE.Vector3((pair[0].p[0] + pair[1].p[0]) / 2, 1.2, (pair[0].p[2] + pair[1].p[2]) / 2);
            s.sizes.push(mid.clone().add(new THREE.Vector3(0, 0.5, 0)).project(cam).y - mid.clone().add(new THREE.Vector3(0, -0.5, 0)).project(cam).y);
          }
        } else {
          s.one++;
          if (inShot(seen[0], 0.55) && !opening && !s.wide) s.wide = `f${f}, ${seen[0].who}'s knees are in frame (single: MS or closer)`;
        }
      }
      if (n && turned / n < 0.65) talkBad(`${names[i]}: the two turn toward each other on only ${Math.round((100 * turned) / n)} % of frames (need ~3/4 toward the partner${flat ? "; gaze 'cam' is facing the lens" : ''})`);
    }
    for (const s of segs) {
      if (s.wide) talkBad(`take ${s.take}: dialogue framed too wide (${s.wide})`);
      if (s.one > s.two && !s.punch) talkBad(`take ${s.take}: a single in dialogue without crashZoom / reactionPunch (use the two-shot; singles are for the punchline or a big reaction)`);
      const z = s.sizes, grow = z.length >= 8 ? z[z.length - 1] / z[0] : 1.02;
      if (grow < 1.02) talkBad(`take ${s.take}: two-shot without a slow push-in (size x${grow.toFixed(3)}, need >= 1.02)`);
    }
    if (all && two / all < 0.5) talkBad(`${label}: two-shot on only ${Math.round((100 * two) / all)} % of the dialogue (it is the default framing, need >= 50 %)`);
    const ra = realOf(a / 30), rb = realOf(b / 30), cuts = CUTS.filter((t: number) => t > ra + 0.2 && t < rb - 0.2).length, max = Math.max(1, Math.floor((rb - ra) / 3.5) - 1);
    if (cuts > max) talkBad(`${label}: ${cuts} cuts in ${(rb - ra).toFixed(1)} s of dialogue (max ${max}: keep the 3.5-5 s average, do not cut on every line)`);
  }
  if (!nTalkBad) ok(G, `${talks} dialogue shot(s): 3/4 two-shot with push-in, singles only on a punch, no cut per line`);
  if (TK.CINE_CAM) warn(G, 'takes.ts uses CINE_CAM: this gate reads TAKES, so check dialogue framing on stills');

  // ---- ALIVE (no dead holds; a handed-over prop is answered)
  G = 'ALIVE';
  const q = (v: number | undefined, s: number) => (v === undefined ? '' : Math.round(v / s));
  const sig = (p: any, f: number) => {
    let key = -1;
    if (p.beats) p.beats.keys.forEach((k: any, j: number) => { if (f >= p.beats.at + k[0]) key = j; });
    const hit = [p.punch, p.jump, p.impact].flat().some((t: any) => typeof t === 'number' && f >= t && f < t + 20);
    return [p.act, p.expr, JSON.stringify(p.brows ?? ''), p.view, p.dir, q(p.p[0], 0.15), q(p.p[2], 0.15), Array.isArray(p.gaze) ? p.gaze.map((v: number) => q(v, 0.3)).join() : p.gaze,
      q(p.turn, 0.2), q(p.look, 0.3), p.held, q(p.heldK, 0.5), key, hit].join('|');
  };
  const last = new Map<string, {s: string; since: number; f: number}>(), changes = new Map<string, number[]>(), worst = new Map<string, [number, number]>();
  const gives: {who: string; others: string[]; f: number}[] = [];
  const prevHeld = new Map<string, number>();
  for (let f = 1; f < TOTAL; f++) {
    const people = stage(f).people.filter((p) => !p.bg);
    for (const p of people) {
      const s = sig(p, f), l = last.get(p.who);
      const busy = p.talk || p.act === 'walk';
      if (!l || l.f !== f - 1) last.set(p.who, {s, since: f, f});
      else {
        if (l.s !== s) changes.set(p.who, [...(changes.get(p.who) ?? []), f]);
        const since = l.s !== s || busy ? f : l.since;
        last.set(p.who, {s, since, f});
        const w = worst.get(p.who);
        if (!w || f - since > w[0]) worst.set(p.who, [f - since, since]);
      }
      const reach = (p.beats?.keys ?? []).some((k: any) => p.beats!.at + k[0] === f && [k[1], k[2]].some((o: any) => o && typeof o === 'object' && (o.reach || o.reachR || o.reachL)));
      const held = p.held ? (p.heldK ?? 1) : 0, rose = held > 0.5 && (prevHeld.get(p.who) ?? held) <= 0.5;
      prevHeld.set(p.who, held);
      const near = people.filter((o) => o !== p && Math.hypot(o.p[0] - p.p[0], o.p[2] - p.p[2]) < 2).map((o) => o.who as string);
      if ((reach || rose) && near.length) gives.push({who: p.who, others: near, f});
    }
  }
  let dead = 0;
  for (const [who, [len, from]] of worst) if (len > 60) { fail(G, `${who} does nothing for ${(len / 30).toFixed(1)} s from f${from} (add a reaction, look or small move at least every 2 s)`); dead++; }
  for (const g of gives) if (!g.others.some((o) => (changes.get(o) ?? []).some((f) => f > g.f && f <= g.f + 60))) { fail(G, `${g.who} holds a prop out at f${g.f} and nobody takes it or reacts within 2 s`); dead++; }
  if (!dead) ok(G, `no hold longer than 2 s; ${gives.length} hand-over(s) answered`);

  // ---- LINE (the referred prop is in frame)
  G = 'LINE';
  const lines: {from: number; to: number; prop: string}[] = TK.LINE_PROPS ?? [];
  if (!lines.length) warn(G, 'takes.ts exports no LINE_PROPS: list {from, to (real s), prop} for every line that names an object');
  let lineBad = 0;
  for (const l of lines) {
    let n = 0, inside = 0;
    let box: [any, any];
    try { box = propBox('prop', l.prop); } catch { fail(G, `LINE_PROPS prop '${l.prop}' has no PROPS entry`); lineBad++; continue; }
    for (let rt = l.from + 0.1; rt < l.to; rt += 0.1) {
      const c = camAt(rt); applyCam(cam, c); cam.updateMatrixWorld(true);
      const v = new THREE.Vector3(...(box[0] as [number, number, number])).project(cam);
      n++; if (v.z < 1 && Math.abs(v.x) <= 0.95 && Math.abs(v.y) <= 0.95) inside++;
    }
    if (n && inside / n < 0.8) { fail(G, `'${l.prop}' is in frame on only ${Math.round((100 * inside) / n)} % of its line (${l.from.toFixed(1)}-${l.to.toFixed(1)} s)`); lineBad++; }
  }
  if (lines.length && !lineBad) ok(G, `${lines.length} referred prop(s) in frame on their lines`);

  // ---- EMOTE (reveal = shock, not sad)
  G = 'EMOTE';
  const rev: string | undefined = TK.REVEAL?.shot, ri = rev ? names.indexOf(rev) : -1;
  if (ri < 0) { fail(G, "takes.ts exports no REVEAL = {shot: 'sNN'} (the reveal / twist shot)"); return; }
  const [ra, rb] = frames(ri);
  let sad = '', shock = false;
  for (let f = ra; f < rb; f++) for (const p of stage(f).people) {
    if (p.bg) continue;
    let expr: any = p.expr, pose: any = '';
    for (const k of (p.beats?.keys ?? []) as any[]) if (f >= p.beats!.at + k[0]) { if (typeof k[1] === 'string') pose = k[1]; expr = k[2]?.expr ?? expr; }
    if (expr === 'sad' && !sad) sad = `${p.who} at f${f}`;
    if (['recoil', 'handsUp', 'coverMouth', 'clutchHead', 'takeBack'].includes(pose) || ['shock', 'surprised'].includes(expr)) shock = true;
  }
  if (sad) fail(G, `${rev} is the reveal but ${sad} is 'sad' (use shock / REACT.doubleTake)`);
  if (!shock) fail(G, `${rev} is the reveal but nobody reacts with shock / double take`);
  if (!sad && shock) ok(G, `${rev}: the reveal lands with a shock reaction`);
})();
// ============================================================ report
const hard = res.filter((r) => r.lvl === 'FAIL').length, wn = res.filter((r) => r.lvl === 'warn').length;
for (const r of res) console.log(`${r.lvl.padEnd(5)} ${r.gate.padEnd(6)} ${r.msg}`);
console.log(`\nEXT: ${hard === 0 ? 'PASS' : 'FAIL'}  hard=${hard}  warnings=${wn}${LEGACY ? '  (legacy video: hard fails downgraded)' : ''}`);
process.exit(hard === 0 ? 0 : 1);
