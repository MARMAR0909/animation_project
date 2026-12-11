// Short #10 solids for the checkers + gate waivers. [x0, x1, y0, y1, z0, z1, name]
import {OFFICE, DESK, CABINET, BOOKCASE, CABIN, CONSOLE, SHELVES, SHELF, HOUSE, BRIDGE, CRATES, BEDROOM, BED, OPS, CHART} from './layout';
type Box = [number, number, number, number, number, number, string];
type R = {x0: number; x1: number; h: number; z0: number; z1: number};
const room = (n: string, {x0, x1, h, z0, z1}: R): Box[] => [
  [x0, x1, h, h + 0.1, z0, z1, `${n} ceiling`],
  [x0 - 0.1, x0, 0, h, z0, z1, `${n} wall left`], [x1, x1 + 0.1, 0, h, z0, z1, `${n} wall right`],
  [x0, x1, 0, h, z0 - 0.1, z0, `${n} wall back`], [x0, x1, 0, h, z1, z1 + 0.1, `${n} wall front`],
];
const on = (p: [number, number, number], s: [number, number, number], name: string): Box => [p[0] - s[0] / 2, p[0] + s[0] / 2, 0, s[1], p[2] - s[2] / 2, p[2] + s[2] / 2, name];
export const SOLIDS: Box[] = [
  ...room('office', OFFICE), on(DESK.p, DESK.size, 'office desk'), on(CABINET.p, CABINET.size, 'office filing cabinet'), on(BOOKCASE.p, BOOKCASE.size, 'office bookshelf'),
  ...room('radio cabin', CABIN), on(CONSOLE.p, CONSOLE.size, 'radio console table'),
  ...SHELVES.map((s, i) => on([s.x, 0, SHELF.z], [s.w, SHELF.h, SHELF.d], `record shelf ${i + 1}`)),
  ...room('bedroom', BEDROOM), on(BED.p, BED.size, 'bed'),
  ...room('ops room', OPS), on(CHART.p, CHART.size, 'chart table'),
  on(HOUSE.p, HOUSE.size, 'ship deck house'), on(BRIDGE.p, BRIDGE.size, 'ship wheelhouse'),
  ...CRATES.map((c, i) => on(c.p, [c.s, c.s, c.s], `deck crate ${i + 1}`)),
];
export const INTERIOR_SHOTS = ['s01', 's02', 's07', 's08', 's09', 's10', 's11', 's12', 's13'];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
