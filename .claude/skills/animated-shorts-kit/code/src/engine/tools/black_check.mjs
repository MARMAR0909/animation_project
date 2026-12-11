// BLACK gate: does a COLD render tab ever capture a frame before the 3D scene is drawn?
//   node src/engine/tools/black_check.mjs <video_id> [--n=10] [--shots=3] [--seed=<int>] [--frames=0,648] [--bundle=<dir>] [--out=<dir>]
// Renders frame 0 + the first frame of `shots` random shots, `n` times each, and FAILS (exit 1) if any still is black / near-empty, differs
// from the other repeats of the same frame (a model or texture missing), or does not render at all.
// Every still gets its own fresh browser (what `remotion still` does, and what each render tab is on its first frame); one at a time, so the
// memory use is one tab. The project is bundled once. run_gates.mjs runs this; the random shots are printed with their seed.
import fs from 'fs';
import path from 'path';
import {spawnSync} from 'child_process';
import {createRequire} from 'module';
import './tmp.cjs';
const require = createRequire(import.meta.url);

const CODE = process.cwd();
const args = process.argv.slice(2), id = args.find((a) => !a.startsWith('--'));
const opt = (k, d) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
if (!id || !fs.existsSync(path.join(CODE, 'src', 'videos', id))) { console.log(`black_check: unknown video ${id}`); process.exit(2); }
const N = +opt('n', 10), NSHOTS = +opt('shots', 3), SEED = +opt('seed', Math.floor(Math.random() * 1e6)), TIMEOUT = +opt('timeout', 120000);
const OUT = path.resolve(opt('out', path.join('out', 'gates', id, 'black'))), TMP = process.env.TEMP;
export const LIMITS = {live: 0.5, diff: 1.5, blob: 12};   // share of live tiles; mean / worst-tile difference to the median repeat (0-255)

process.env.VIDEO = id; process.env.REMOTION_LOOK = 'full';
const sh = (cmd, a) => spawnSync(cmd, a, {cwd: CODE, shell: true, encoding: 'utf8', env: process.env, maxBuffer: 1 << 28});

// frames: 0 + the first frame of random shots (seeded, so a failure can be repeated)
const sf = sh(path.join('node_modules', '.bin', 'tsx.cmd'), ['--tsconfig', `src/videos/${id}/tsconfig.json`, 'src/engine/check/shot_frames.ts']);
let info; try { info = JSON.parse(sf.stdout.trim().split(/\r?\n/).pop()); } catch { console.log('FAIL  BLACK  shot list failed: ' + (sf.stderr || sf.stdout).trim().slice(-300)); process.exit(1); }
let s = SEED; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
const pool = info.shots.filter(([, f]) => f > 0), picks = [];
while (picks.length < Math.min(NSHOTS, info.shots.length - 1) && pool.length) picks.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
const custom = opt('frames', null);
const frames = custom ? custom.split(',').map((f) => [`f${f}`, +f]) : [['frame 0', 0], ...picks.sort((a, b) => a[1] - b[1])];

// one bundle for all stills
const own = !opt('bundle', null), bundle = path.resolve(opt('bundle', path.join(TMP, `black-bundle-${id}`)));
if (own || !fs.existsSync(path.join(bundle, 'index.html'))) {
  fs.rmSync(bundle, {recursive: true, force: true});
  const b = sh('npx.cmd', ['remotion', 'bundle', 'src/index.ts', `--out-dir="${bundle}"`]);
  if (!fs.existsSync(path.join(bundle, 'index.html'))) { console.log('FAIL  BLACK  bundling failed: ' + (b.stderr || b.stdout).trim().slice(-400)); process.exit(1); }
}

const {renderStill, selectComposition} = require('@remotion/renderer');
const common = {serveUrl: bundle, chromiumOptions: {gl: 'angle'}, timeoutInMilliseconds: TIMEOUT, logLevel: 'error'};
fs.rmSync(OUT, {recursive: true, force: true}); fs.mkdirSync(OUT, {recursive: true});
const composition = await selectComposition({...common, id: 'Preview'});
console.log(`BLACK ${id}: ${frames.map(([n, f]) => `${n}${f ? ` (f${f})` : ''}`).join(', ')} x ${N}, seed ${SEED}`);
const rows = [], log = fs.createWriteStream(path.join(OUT, 'browser.log'));
let bad = 0;
for (const [name, frame] of frames) {
  const files = [], notes = [];
  for (let k = 1; k <= N; k++) {
    const p = path.join(OUT, `f${String(frame).padStart(4, '0')}_${String(k).padStart(2, '0')}.png`), t = Date.now();
    log.write(`--- f${frame} #${k}\n`);
    try { await renderStill({...common, composition, output: p, frame, overwrite: true, onBrowserLog: (l) => log.write(`[${l.type}] ${l.text}\n`)}); files.push(p); rows.push({frame, k, ms: Date.now() - t}); }
    catch (e) { const m = String(e?.message ?? e).split('\n')[0].slice(0, 300); notes.push(`#${k} did not render: ${m}`); log.write(String(e?.stack ?? e) + '\n'); rows.push({frame, k, ms: Date.now() - t, error: m}); }
  }
  let st = [];
  if (files.length) {
    const r = spawnSync('python', [path.join('src', 'engine', 'tools', 'black_check.py'), ...files], {cwd: CODE, encoding: 'utf8', maxBuffer: 1 << 28});
    try { st = r.stdout.trim().split(/\r?\n/).map((l) => JSON.parse(l)); } catch { notes.push('black_check.py failed: ' + (r.stderr || '').trim().slice(-200)); }
  }
  st.forEach((m) => {
    const k = +/_(\d+)\.png$/.exec(m.file)[1], row = rows.find((q) => q.frame === frame && q.k === k); Object.assign(row, m, {file: path.basename(m.file)});
    if (m.live < LIMITS.live) notes.push(`#${k} is BLACK / near-empty (${Math.round(m.live * 100)} % of the picture is live, mean luma ${m.mean})`);
    else if (m.diff > LIMITS.diff || m.blob > LIMITS.blob) notes.push(`#${k} differs from the other repeats (mean ${m.diff}, worst tile ${m.blob}): something had not loaded`);
  });
  const ms = rows.filter((q) => q.frame === frame).map((q) => q.ms), lv = st.map((m) => m.live), tag = `${name}${frame ? ` f${frame}` : ''}`;
  if (notes.length) { bad++; console.log(`FAIL  BLACK  ${tag}: ${notes.length}/${N} bad`); for (const n of notes) console.log(`       ${n}`); }
  else console.log(`ok    BLACK  ${tag}: ${N}/${N} identical and filled (live ${Math.min(...lv)}-${Math.max(...lv)}, max diff ${Math.max(...st.map((m) => m.diff))} / tile ${Math.max(...st.map((m) => m.blob))}; ${(ms.reduce((a, b) => a + b, 0) / ms.length / 1000).toFixed(1)} s each)`);
}
log.end(); await new Promise((ok) => log.on('close', ok));
const late = [...new Set([...fs.readFileSync(path.join(OUT, 'browser.log'), 'utf8').matchAll(/not preloaded: (\S+)/g)].map((m) => m[1]))];
if (late.length) console.log(`warn  BLACK  ${late.length} file(s) loaded late instead of before the first frame: ${late.slice(0, 4).join(', ')} (set.tsx export const ASSETS)`);
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({id, seed: SEED, n: N, limits: LIMITS, rows}, null, 1));
if (own && !args.includes('--keep')) fs.rmSync(bundle, {recursive: true, force: true});
console.log(`BLACK: ${bad ? 'FAIL' : 'PASS'}`);
process.exit(bad ? 1 : 0);
