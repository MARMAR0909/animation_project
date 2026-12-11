// Gate runner.   npm.cmd run gates -- <video_id>     one video (default: $env:VIDEO, else the default in remotion.config.ts)
//                npm.cmd run gates:all                every folder in src/videos (regression)
// Flags: --no-frame0 (skip every headless render: FRAME0 and BLACK), --no-black (skip BLACK only), --black-n=10 (repeats per frame; gates:all uses 2),
//        --seed=<int> (repeat a BLACK run's random shots), --verbose (print every gate line, not just FAIL/warn headlines)
// Per video: (1) engine gates.ts  (2) gates_ext.ts (timing, loudness, geometry, determinism, safe zone, cat)  (3) FRAME0 pixels (remotion still f0 + f1)
//            (4) BLACK (tools/black_check.mjs: frame 0 + the first frame of 3 random shots, 10 cold stills each, none black / different; one tab at a time)
// Then once: chars_sync. Full logs: out/gates/<id>/*.txt. Exit code 1 if any hard gate fails.
import fs from 'fs';
import path from 'path';
import {spawnSync} from 'child_process';
import './tmp.cjs';

const CODE = process.cwd();
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const all = flag('--all'), noF0 = flag('--no-frame0'), noBlack = noF0 || flag('--no-black'), verbose = flag('--verbose');
const val = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
const ids0 = args.filter((a) => !a.startsWith('--'));
const cfgDefault = (/process\.env\.VIDEO \|\| '([^']+)'/.exec(fs.readFileSync(path.join(CODE, 'remotion.config.ts'), 'utf8')) || [])[1];
const vdir = path.join(CODE, 'src', 'videos');
const ids = all ? fs.readdirSync(vdir, {withFileTypes: true}).filter((e) => e.isDirectory() && /^(\d\d_|_template)/.test(e.name)).map((e) => e.name).sort()
  : [ids0[0] || process.env.VIDEO || cfgDefault];
const run = (cmd, a, env = {}) => { const r = spawnSync(cmd, a, {cwd: CODE, shell: true, encoding: 'utf8', env: {...process.env, ...env}, maxBuffer: 1 << 28}); return {code: r.status ?? 1, out: (r.stdout || '') + (r.stderr || '')}; };
const tsx = path.join('node_modules', '.bin', 'tsx.cmd');
let anyHard = false;
const summary = [];

for (const id of ids) {
  if (!fs.existsSync(path.join(vdir, id))) { console.log(`unknown video ${id}`); process.exit(2); }
  console.log(`\n=== ${id} ===`);
  const od = path.join(CODE, 'out', 'gates', id); fs.mkdirSync(od, {recursive: true});
  const legacy = /^0[1-5]_/.test(id);
  const lines = []; let hard = 0, warns = 0;
  const tsc = `src/videos/${id}/tsconfig.json`;

  // 1. engine gates
  const g = run(tsx, ['--tsconfig', tsc, 'src/engine/check/gates.ts']);
  fs.writeFileSync(path.join(od, 'engine.txt'), g.out);
  const gl = (g.out.match(/^GATES:.*$/m) || ['GATES: did not finish (see out/gates/' + id + '/engine.txt)'])[0];
  if (g.code !== 0) { hard++; }
  lines.push(`${g.code === 0 ? 'ok   ' : 'FAIL '} ENGINE ${gl}`);
  for (const l of g.out.split(/\r?\n/).filter((l) => /^(FAIL|WAIVED)/.test(l)).slice(0, 8)) lines.push('       ' + l);

  // 2. extended gates
  const x = run(tsx, ['--tsconfig', tsc, 'src/engine/check/gates_ext.ts'], {GATE_VIDEO: id});
  fs.writeFileSync(path.join(od, 'ext.txt'), x.out);
  const xl = x.out.split(/\r?\n/).filter((l) => /^(FAIL |warn |ok   )/.test(l));
  if (!xl.length) { hard++; lines.push('FAIL  EXT    gates_ext did not run: ' + x.out.trim().split(/\r?\n/).slice(-3).join(' | ')); }
  for (const l of xl) { if (l.startsWith('FAIL')) hard++; else if (l.startsWith('warn')) warns++; }
  const keep = verbose ? xl : xl.filter((l) => !l.startsWith('ok'));
  for (const l of keep) lines.push(l.replace(/^(FAIL |warn |ok   )/, (m) => m));

  // 3. FRAME0 pixels
  const f0 = (lvl, msg) => { lines.push(`${lvl.padEnd(5)} FRAME0 ${msg}`); if (lvl === 'FAIL') hard++; else if (lvl === 'warn') warns++; };
  if (noF0) f0('warn', 'pixel check skipped (--no-frame0)');
  else if (legacy) f0('warn', 'legacy video (thumbnail rule starts at Short #5/06): pixel check skipped');
  else {
    const env = {VIDEO: id, REMOTION_LOOK: 'full'};
    const p0 = path.join(od, 'f0.png'), p1 = path.join(od, 'f1.png');
    for (const p of [p0, p1]) if (fs.existsSync(p)) fs.unlinkSync(p);
    run('npx.cmd', ['remotion', 'still', 'src/index.ts', 'Preview', `"${p0}"`, '--frame=0', '--gl=angle'], env);
    run('npx.cmd', ['remotion', 'still', 'src/index.ts', 'Preview', `"${p1}"`, '--frame=1', '--gl=angle'], env);
    if (!fs.existsSync(p0) || !fs.existsSync(p1)) f0('FAIL', 'could not render frame 0 / frame 1 headless');
    else {
      const r = run('python', [path.join('src', 'engine', 'tools', 'frame0_check.py'), `"${p0}"`, `"${p1}"`]);
      let m; try { m = JSON.parse(r.out.trim().split(/\r?\n/).pop()); } catch { m = null; }
      if (!m) f0('FAIL', 'frame0_check.py failed: ' + r.out.trim().slice(-200));
      else {
        if (m.mean < 85) f0('FAIL', `frame 0 mean luminance ${m.mean} < 85 (dark / empty hook)`); else f0('ok', `frame 0 mean luminance ${m.mean} (>= 85), contrast std ${m.std}`);
        if (m.std < 30) f0('warn', `frame 0 contrast std ${m.std} < 30 (flat picture)`);
        if (m.diff < 2) f0('FAIL', `frame 0 differs from frame 1 by only ${m.diff} (need >= 2): thumbnail is not its own staging`); else f0('ok', `frame 0 differs from frame 1 (mean abs diff ${m.diff})`);
        if (m.white > 0.004 && m.black > 0.004) f0('warn', `caption band (62-74 % height) has white ${(m.white * 100).toFixed(1)} % + black ${(m.black * 100).toFixed(1)} % pixels: look for a caption on frame 0 (${path.relative(CODE, p0)})`);
        else f0('ok', 'no white-fill/black-stroke text pattern in the caption band');
      }
    }
  }

  // 4. BLACK: cold render tabs never capture a frame before the 3D scene is drawn
  if (noBlack) { warns++; lines.push(`warn  BLACK  cold-start check skipped (${noF0 ? '--no-frame0' : '--no-black'})`); }
  else if (legacy) { warns++; lines.push('warn  BLACK  legacy video: cold-start check skipped'); }
  else {
    const n = val('black-n', all ? 2 : 10), seed = val('seed', '');
    console.log(`(BLACK: ${n} cold stills of 4 frames, one at a time: some minutes)`);
    const b = run('node', ['src/engine/tools/black_check.mjs', id, `--n=${n}`, ...(seed ? [`--seed=${seed}`] : [])]);
    fs.writeFileSync(path.join(od, 'black.txt'), b.out);
    const bl = b.out.split(/\r?\n/).filter((l) => /^(FAIL |warn |ok   | {7}#|BLACK \S+:)/.test(l));
    if (!bl.some((l) => /^(FAIL |ok   )/.test(l))) { hard++; lines.push('FAIL  BLACK  black_check did not run: ' + b.out.trim().split(/\r?\n/).slice(-3).join(' | ')); }
    for (const l of bl) { if (l.startsWith('FAIL')) hard++; else if (l.startsWith('warn')) warns++; lines.push(l.startsWith('BLACK ') ? `ok    ${l}` : l); }
    if (b.code !== 0 && !bl.some((l) => l.startsWith('FAIL'))) { hard++; lines.push(`FAIL  BLACK  black_check exit code ${b.code} (out/gates/${id}/black.txt)`); }
  }
  fs.writeFileSync(path.join(od, 'summary.txt'), lines.join('\n') + '\n');
  const shown = verbose ? lines : lines.filter((l) => !/^ok /.test(l));
  console.log(shown.join('\n'));
  console.log(`${id}: ${hard === 0 ? 'PASS' : 'FAIL'}  hard=${hard}  warnings=${warns}`);
  summary.push(`${id.padEnd(22)} ${hard === 0 ? 'PASS' : 'FAIL'}  hard=${hard}  warnings=${warns}`);
  if (hard) anyHard = true;
}

// chars/ vs chars_full/ sync (once)
const cs = run('node', ['src/engine/tools/chars_sync.mjs']);
const csl = cs.out.trim().split(/\r?\n/).filter((l) => /^(warn|FAIL)|PASS|OK/i.test(l)).slice(-2).join(' | ') || cs.out.trim().split(/\r?\n/).pop();
console.log(`\nchars_sync: ${cs.code === 0 ? 'ok' : 'FAIL'}  ${csl}`);
if (cs.code !== 0) anyHard = true;
console.log('\n=== GATES SUMMARY ===\n' + summary.join('\n') + `\nOVERALL: ${anyHard ? 'FAIL' : 'PASS'}`);
process.exit(anyHard ? 1 : 0);
