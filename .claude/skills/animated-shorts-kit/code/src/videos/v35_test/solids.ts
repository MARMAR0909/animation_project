// v3.5 showcase solids: the 04 pub room boxes + the cat's side table.
import {SOLIDS as ALL04} from '../04_atm_glitch/solids';
import {TABLE_P, TABLE_H} from './layout';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [...(ALL04 as Box[]).filter((b) => b[6].startsWith('pub')),
  [TABLE_P[0] - 0.18, TABLE_P[0] + 0.18, 0, TABLE_H, TABLE_P[2] - 0.15, TABLE_P[2] + 0.15, 'side table']];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0 && !b[6].includes('ceiling'));
export const INTERIOR_SHOTS: string[] = ['s01', 's02'];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
