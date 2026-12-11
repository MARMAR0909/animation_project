// Short #9 solids for the checkers: one box per one-shot prop [x0, x1, y0, y1, z0, z1, name]. Exterior set (no interior shots; the shed has a closed roof anyway).
import {FENCE, SHED, TANK, CRATE_P, CRATE} from './layout';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [
  [FENCE.x0, FENCE.x1, 0, FENCE.h, FENCE.z - 0.1, FENCE.z + 0.2, 'wooden fence'],
  [SHED.x - SHED.w / 2, SHED.x + SHED.w / 2, 0, SHED.h + 1.0, SHED.z - SHED.d / 2, SHED.z + SHED.d / 2, 'tin shed'],
  [TANK.x - TANK.r, TANK.x + TANK.r, 0, 2.7, TANK.z - TANK.r, TANK.z + TANK.r, 'water tank'],
  [CRATE_P[0] - CRATE.w / 2, CRATE_P[0] + CRATE.w / 2, 0, CRATE.h + 0.04, CRATE_P[2] - CRATE.d / 2, CRATE_P[2] + CRATE.d / 2, 'ammo crate'],
];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
const DRIVER = 'the driver stands on the truck cab floor (y 0.55), not floating';
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [...['s090', 's100', 's101', 's101~'].map((key) => ({key, kind: 'FLOOR', why: DRIVER})),
  {key: 's100', kind: 'FGBLOCK', why: 'the driver inside the charging truck IS the subject of the crash shot'}];

