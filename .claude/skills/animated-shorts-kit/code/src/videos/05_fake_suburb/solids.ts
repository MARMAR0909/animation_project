// STORY solids for the checkers: rooftop houses, the factory bomber line, the drafting room and the dentist room.
// The roof slabs are not listed: in the cutaway shots the camera looks (and dives) through the see-through roof.
import {HOUSES, HOUSE, HOUSE_K, PLANES, B as PB, C as PC, D as PD, ROOF, FH, MODEL_P, MODEL_TOP, PLANT_P} from './layout';
type Box = [number, number, number, number, number, number, string];
const houses: Box[] = HOUSES.map(([p], i) => [p[0] - HOUSE.w * HOUSE_K / 2, p[0] + HOUSE.w * HOUSE_K / 2, 0, HOUSE.top * HOUSE_K, p[2] - HOUSE.d * HOUSE_K / 2, p[2] + HOUSE.d * HOUSE_K / 2, 'house ' + i]);
const planes: Box[] = PLANES.map(([p], i) => [p[0] - 0.8, p[0] + 0.8, 0, 2.2, p[2] - 3.2, p[2] + 3.2, 'B-17 fuselage ' + i]);
const hw = ROOF.w / 2;
const factory: Box[] = [
  [PB.cx - hw - 0.3, PB.cx - hw + 0.3, 0, FH, ROOF.z0, ROOF.z1, 'factory left wall'], [PB.cx + hw - 0.3, PB.cx + hw + 0.3, 0, FH, ROOF.z0, ROOF.z1, 'factory right wall'],
  [PB.cx - hw, PB.cx + hw, 0, FH, ROOF.z0, ROOF.z0 + 0.3, 'factory back wall'],
];
const room = (n: string, cx: number, w: number, d: number, h: number): Box[] => [
  [cx - w / 2 - 0.3, cx + w / 2 + 0.3, 0, h, -0.3, 0, n + ' back wall'], [cx - w / 2 - 0.3, cx - w / 2, 0, h, 0, d, n + ' left wall'],
  [cx + w / 2, cx + w / 2 + 0.3, 0, h, 0, d, n + ' right wall'], [cx - w / 2 - 0.3, cx + w / 2 + 0.3, 0, h, d, d + 0.3, n + ' front wall'],
  [cx - w / 2 - 0.4, cx + w / 2 + 0.4, h, h + 0.3, -0.3, d + 0.4, n + ' ceiling'],
];
const drafting: Box[] = [...room('drafting', PC.cx, PC.w, PC.d, PC.h), [MODEL_P[0] - 0.85, MODEL_P[0] + 0.85, 0, MODEL_TOP, MODEL_P[2] - 0.5, MODEL_P[2] + 0.5, 'model table']];
const dentist: Box[] = [...room('dentist', PD.cx, PD.w, PD.d, PD.h), [PLANT_P[0] - 0.23, PLANT_P[0] + 0.23, 0, 0.8, PLANT_P[2] - 0.23, PLANT_P[2] + 0.23, 'plant stand'],
  [PD.cx + 1.85, PD.cx + 3.65, 0, 1.1, 0.55, 1.45, 'reception desk']];
export const SOLIDS: Box[] = [...houses, ...planes, ...factory, ...drafting, ...dentist];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0 && !b[6].includes('ceiling'));
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [
  {key: 's030', kind: 'OCCL', why: 's03 shows the bare factory roof: no house is drawn there, the static house solids only apply to the camouflaged shots'},
];