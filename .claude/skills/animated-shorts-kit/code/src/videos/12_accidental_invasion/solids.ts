// Short #12 solids for the checkers: [x0, x1, y0, y1, z0, z1, name].
import {SIGN, VILLAGE_SIGN, MARKER, STUMP_P, STUMP_H, CAT_TREE, HOUSES, ROOF_RISE, FLAG, ROOM, SENTRY, DOOR} from './layout';
type Box = [number, number, number, number, number, number, string];
const around = (p: readonly number[], rx: number, rz: number, y0: number, y1: number, name: string): Box => [p[0] - rx, p[0] + rx, y0, y1, p[2] - rz, p[2] + rz, name];
const {c, w, d, h} = ROOM;
export const SOLIDS: Box[] = [
  ...HOUSES.flatMap((k): Box[] => [
    [k.x - k.w / 2, k.x + k.w / 2, 0, k.h, k.z - k.d / 2, k.z + k.d / 2, 'house'],
    [k.x - k.w / 2 - 0.22, k.x + k.w / 2 + 0.22, k.h, k.h + ROOF_RISE, k.z - k.d / 2 - 0.3, k.z + k.d / 2 + 0.3, 'house roof'],
  ]),
  around(SIGN.p, SIGN.w / 2, 0.05, SIGN.p[1] - SIGN.h / 2, SIGN.p[1] + SIGN.h / 2, 'border sign'),
  around(VILLAGE_SIGN.p, VILLAGE_SIGN.w / 2, 0.1, VILLAGE_SIGN.p[1] - VILLAGE_SIGN.h / 2, VILLAGE_SIGN.p[1] + VILLAGE_SIGN.h / 2, 'village sign'),
  around(MARKER, 0.065, 0.045, 0, 0.27, 'border stone'),
  around(STUMP_P, 0.26, 0.26, 0, STUMP_H, 'stump table'),
  around(CAT_TREE, 0.27, 0.27, 0, 3.1, 'cat tree'),
  around(FLAG.p, 0.06, 0.06, 0, FLAG.h, 'flag pole'),
  // back wall split around the doorway
  [c[0] - w / 2, ROOM.door[0] - DOOR.w / 2, 0, h, c[2] - d / 2 - 0.16, c[2] - d / 2, 'room back wall left'],
  [ROOM.door[0] + DOOR.w / 2, c[0] + w / 2, 0, h, c[2] - d / 2 - 0.16, c[2] - d / 2, 'room back wall right'],
  [ROOM.door[0] - DOOR.w / 2, ROOM.door[0] + DOOR.w / 2, DOOR.h, h, c[2] - d / 2 - 0.16, c[2] - d / 2, 'room lintel'],
  around(SENTRY.p, SENTRY.w / 2, SENTRY.d / 2, 0, SENTRY.h + 0.3, 'sentry box'),
  [c[0] - w / 2 - 0.16, c[0] - w / 2, 0, h, c[2] - d / 2, c[2] + d / 2, 'room left wall'],
  [c[0] + w / 2, c[0] + w / 2 + 0.16, 0, h, c[2] - d / 2, c[2] + d / 2, 'room right wall'],
  [c[0] - w / 2 - 0.16, c[0] + w / 2 + 0.16, h, h + 0.16, c[2] - d / 2 - 0.08, c[2] + d / 2 + 0.08, 'room ceiling'],
  around(ROOM.couch, 1.05, 0.39, 0, 0.99, 'couch'),
  around(ROOM.table, 0.28, 0.28, 0, 0.75, 'side table'),
];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
export const INTERIOR_SHOTS = ['s13', 's14'];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
