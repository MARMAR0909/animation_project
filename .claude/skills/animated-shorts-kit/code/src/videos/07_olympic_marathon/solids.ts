// Short #7 solids for the checkers: one box per one-shot prop [x0, x1, y0, y1, z0, z1, name]. Exterior set (no interior shots, no roof needed).
import {FENCE, TABLE_P, BANNER, APPLES_P, MOWER_P} from './layout';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [
  [FENCE.x0, FENCE.x1, 0, FENCE.h, FENCE.z - 0.1, FENCE.z + 0.2, 'wooden spectator fence'],
  [TABLE_P[0] - 0.85, TABLE_P[0] + 0.85, 0, 0.9, TABLE_P[2] - 0.4, TABLE_P[2] + 0.4, 'water station table'],
  [BANNER.x0 - 0.12, BANNER.x0 + 0.12, 0, BANNER.h, BANNER.z - 0.12, BANNER.z + 0.12, 'finish banner post L'],
  [BANNER.x1 - 0.12, BANNER.x1 + 0.12, 0, BANNER.h, BANNER.z - 0.12, BANNER.z + 0.12, 'finish banner post R'],
  [APPLES_P[0] - 0.5, APPLES_P[0] + 0.5, 0, 0.4, APPLES_P[2] - 0.5, APPLES_P[2] + 0.5, 'rotten apples crate pile'],
];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
const CARRIED = 'Hicks is deliberately carried 0.3 m above the ground by his two trainers, legs pedalling in the air (the s17 climax joke)';
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = ['s170', 's180', 's181', 's181~'].map((key) => ({key, kind: 'FLOOR', why: CARRIED}));

