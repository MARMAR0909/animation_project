// TEMPLATE solids for the checkers + gate waivers (every waiver needs a reason the user accepted).
// The set kits bring their own boxes; add one per one-shot prop you build: [x0, x1, y0, y1, z0, z1, name].
import {KIT_DATA} from '../../engine/kits/cine/data';
import {KIT_OF, PARTY_O, HALL} from './layout';
import {SHOT_REAL} from './timeline';
type Box = [number, number, number, number, number, number, string];
const [hx, , hz] = PARTY_O, hw = HALL.w / 2, t = 0.2, dw = HALL.door.w / 2;
/** the party hallway (s07): side walls, ceiling, the end wall around the party doorway, the wall behind the camera */
const HALL_SOLIDS: Box[] = [[hx - hw - t, hx - hw, 0, HALL.h, hz + HALL.z0, hz + HALL.z1, 'hall wall left'], [hx + hw, hx + hw + t, 0, HALL.h, hz + HALL.z0, hz + HALL.z1, 'hall wall right'],
  [hx - hw, hx + hw, HALL.h, HALL.h + t, hz + HALL.z0, hz + HALL.z1, 'hall ceiling'],
  [hx - hw, hx - dw, 0, HALL.h, hz + HALL.z0 - t, hz + HALL.z0, 'hall end left'], [hx + dw, hx + hw, 0, HALL.h, hz + HALL.z0 - t, hz + HALL.z0, 'hall end right'],
  [hx - dw, hx + dw, HALL.door.h, HALL.h, hz + HALL.z0 - t, hz + HALL.z0, 'hall door lintel'], [hx - hw, hx + hw, 0, HALL.h, hz + HALL.z1, hz + HALL.z1 + t, 'hall wall front']];
export const SOLIDS: Box[] = [...Object.values(KIT_DATA).flatMap((k) => k.solids), ...HALL_SOLIDS];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
/** shots that play indoors (gate ROOF: a ceiling above every character) */
export const INTERIOR_SHOTS = Object.keys(KIT_OF).filter((s) => KIT_OF[s] === 'cosyInterior' || KIT_OF[s] === 'partyHall');
// Noodle stands ON TOP of the trash pile (y ~ 4.1) in t00, s01 and s13 by design (approved plan): FLOOR is waived for the camera keys of those shots.
// Camera key = take name + key index (+ '~' while the camera moves between keys).
const WHY = 'Noodle stands on top of the trash pile by design (approved Step 2 plan: hook, thumbnail, loop close)';
void SHOT_REAL;
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = ['t000', 's010', 's011', 's010~', 's011~', 's130', 's131', 's130~', 's131~'].map((key) => ({key, kind: 'FLOOR', why: WHY}));
