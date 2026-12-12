// Writes the story's cross-dissolves (crossDissolve() entries of takes.ts CAM_FX) as JSON for tools/dissolve.py.
// usage (render.ps1 runs it):  npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/tools/dissolves.ts out/<id>_dissolves.json
import * as fs from 'fs';
import * as TAKES_MOD from '@story/takes';
import {CUTS} from '../camera/camera';
import {dissolveList, cutFramesOf, type CamFx} from '../camera/punch';

const fx = (((TAKES_MOD as any).CAM_FX ?? []) as CamFx[]);
const {list, off} = dissolveList(fx, cutFramesOf(CUTS));
if (off.length) { console.error(`crossDissolve not on a take boundary (frames ${off.join(', ')}); cuts are at ${cutFramesOf(CUTS).join(', ')}`); process.exit(1); }
fs.writeFileSync(process.argv[2], JSON.stringify(list));
console.log(`${list.length} dissolve(s): ${list.map((d) => `f${d.at} (${d.len} fr)`).join(', ') || 'none'}`);
