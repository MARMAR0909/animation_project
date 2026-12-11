// TEMPLATE solids for the checkers + gate waivers (every waiver needs a reason the user accepted).
// The set kits bring their own boxes; add one per one-shot prop you build: [x0, x1, y0, y1, z0, z1, name].
import {KIT_DATA} from '../../engine/kits/cine/data';
import {KIT_OF} from './layout';
import {SHOT_REAL} from './timeline';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = Object.values(KIT_DATA).flatMap((k) => k.solids);
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
/** shots that play indoors (gate ROOF: a ceiling above every character) */
export const INTERIOR_SHOTS = Object.keys(KIT_OF).filter((s) => KIT_OF[s] === 'cosyInterior');
// Noodle stands ON TOP of the trash pile (y ~ 4.1) in t00, s01 and s13 by design (approved plan): FLOOR is waived for the camera keys of those shots.
// Camera key = take name + key index (+ '~' while the camera moves between keys).
const WHY = 'Noodle stands on top of the trash pile by design (approved Step 2 plan: hook, thumbnail, loop close)';
void SHOT_REAL;
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = ['t000', 's010', 's011', 's010~', 's011~', 's130', 's131', 's130~', 's131~'].map((key) => ({key, kind: 'FLOOR', why: WHY}));
