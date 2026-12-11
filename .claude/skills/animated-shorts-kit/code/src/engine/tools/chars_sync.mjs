// chars/ (Lite) vs chars_full/ (Full) divergence check. Run by `npm.cmd run gates`; `node src/engine/tools/chars_sync.mjs --update` re-baselines.
//  - wardrobe.ts MUST be byte-identical in both folders (FAIL otherwise).
//  - charparts.ts / rig.tsx / faceLight.ts differ on purpose. chars_sync.json stores the hash pair last reviewed together:
//    if only one side changed since, a warning says which side to port. Warnings never block.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import {fileURLToPath} from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), eng = path.join(here, '..'), base = path.join(here, 'chars_sync.json');
const h = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 10);
const FILES = ['wardrobe.ts', 'charparts.ts', 'rig.tsx', 'faceLight.ts'];
const cur = {}; for (const f of FILES) cur[f] = {lite: h(path.join(eng, 'chars', f)), full: h(path.join(eng, 'chars_full', f))};
if (process.argv.includes('--update')) { fs.writeFileSync(base, JSON.stringify(cur, null, 1)); console.log('chars_sync.json updated'); process.exit(0); }
const old = fs.existsSync(base) ? JSON.parse(fs.readFileSync(base, 'utf8')) : {};
let fail = 0;
if (cur['wardrobe.ts'].lite !== cur['wardrobe.ts'].full) { fail = 1; console.log('FAIL   CHARS wardrobe.ts differs between chars/ and chars_full/ (must be identical: copy the edited one over the other)'); }
for (const f of FILES.slice(1)) {
  const o = old[f]; if (!o) { console.log(`warn   CHARS ${f}: no baseline (run chars_sync.mjs --update)`); continue; }
  const l = o.lite !== cur[f].lite, u = o.full !== cur[f].full;
  if (l && !u) console.log(`warn   CHARS ${f}: chars/ changed, chars_full/ did not: port the edit, then --update`);
  if (u && !l) console.log(`warn   CHARS ${f}: chars_full/ changed, chars/ did not: port the edit if it is not Full-only, then --update`);
}
console.log(`CHARS SYNC: ${fail ? 'FAIL' : 'ok'}`);
process.exit(fail);
