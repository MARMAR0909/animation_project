// STORY solids for the checkers: the four enclosed sets (walls, roofs, big furniture). One-shot small props are not listed.
import {A, CX, FRONT, B as PB, C as PC, D as PD, ATM_P, TABLE_D} from './layout';
type Box = [number, number, number, number, number, number, string];
const room = (n: string, cx: number, w: number, d: number, h: number): Box[] => [
  [cx - w / 2 - 0.3, cx + w / 2 + 0.3, 0, h, -0.3, 0, n + ' back wall'], [cx - w / 2 - 0.3, cx - w / 2, 0, h, 0, d, n + ' left wall'],
  [cx + w / 2, cx + w / 2 + 0.3, 0, h, 0, d, n + ' right wall'], [cx - w / 2 - 0.3, cx + w / 2 + 0.3, 0, h, d, d + 0.3, n + ' front wall'],
  [cx - w / 2 - 0.4, cx + w / 2 + 0.4, h, h + 0.3, -0.3, d + 0.4, n + ' ceiling'],
];
const SET_A: Box[] = [
  [A.cx - 3.2, A.cx - 3.0, 0, 3.3, 0, 6, 'booth left wall'], [A.cx + 3.0, A.cx + 3.2, 0, 3.3, 0, 6, 'booth right wall'], [A.cx - 3.2, A.cx + 3.2, 0, 3.3, -0.3, 0, 'booth back wall'],
  [A.cx - 3.2, A.cx + 3.2, 3.3, 5.7, -0.3, 6, 'booth roof block'],
  [A.cx + 3.0, A.cx + 10.7, 0, 5.7, -0.3, 6, 'shop right'], [A.cx - 10.7, A.cx - 3.0, 0, 5.7, -0.3, 6, 'shop left'],
  [A.cx - 12.4, A.cx - 10.7, 0, 6.2, 0, 25.7, 'street end left'], [A.cx + 10.7, A.cx + 12.4, 0, 6.2, 0, 25.7, 'street end right'], [A.cx - 12.4, A.cx + 12.4, 0, 6.2, 24.7, 25.7, 'street far block'],
  [ATM_P[0] - 0.5, ATM_P[0] + 0.5, 0, 2.05, 0.0, 0.65, 'ATM'], [A.cx - 2.4, A.cx - 1.4, 0, 2.05, 0.0, 0.65, 'ATM 2'], [A.cx + 1.45, A.cx + 2.45, 0, 0.95, 0.1, 0.6, 'booth shelf'],
];
const SET_B: Box[] = [...room('pub', PB.cx, 9, FRONT, PB.h), [PB.cx - 3.6, PB.cx + 3.6, 0, 0.95, 2.85, 3.75, 'pub bar'], [PB.cx - 4.2, PB.cx + 4.2, 0, 0.95, 0.07, 0.63, 'pub back bar']];
const SET_C: Box[] = [...room('penthouse', PC.cx, 9, FRONT, PC.h), [PC.cx - 0.6, PC.cx + 1.0, 0, 0.85, 0.85, 1.35, 'sideboard']];
const SET_D: Box[] = [...room('police', PD.cx, 7, 14, PD.h), [TABLE_D[0] - 0.95, TABLE_D[0] + 0.95, 0, 0.78, 3.9, 4.9, 'steel table'], [PD.cx - 3.2, PD.cx - 2.6, 0, 1.3, 0.2, 0.8, 'filing cabinet']];
export const SOLIDS: Box[] = [...SET_A, ...SET_B, ...SET_C, ...SET_D];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0 && !b[6].includes('ceiling'));
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
void CX;
