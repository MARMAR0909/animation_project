// TEMPLATE solids for the checkers + gate waivers (every waiver needs a reason the user accepted).
// The set kits bring their own boxes; add one per one-shot prop you build: [x0, x1, y0, y1, z0, z1, name].
import {KIT_DATA} from '../../engine/kits/cine/data';
import {KIT_OF} from './layout';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = Object.values(KIT_DATA).flatMap((k) => k.solids);
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
/** shots that play indoors (gate ROOF: a ceiling above every character) */
export const INTERIOR_SHOTS = Object.keys(KIT_OF).filter((s) => KIT_DATA[KIT_OF[s]].interior);
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
