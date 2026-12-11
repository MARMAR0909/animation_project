// STORY solids for the checkers: the two enclosed rooms and their big furniture.
import {CAB, HQ, DESK_P, DESK_W, DESK_D, DESK_TOP, FILE_P, CHART_P, TRAY_P, TRAY_TOP, CTR, CTR_DX, CTR_W, CTR_D, CTR_TOP, WIN_P, GATE_DX, GPOD, GPOD_W, GPOD_D, GPOD_TOP, FXR, DOME_P, DOME_R, DRUM_H, SHRIMP_P, SHRIMP_TOP, SHRIMP_R, WAR_DX, BILL_P, BILL_W, BILL_H, CAL_P, GOOSE_P, GOOSE_TOP} from './layout';
type Box = [number, number, number, number, number, number, string];
const room = (n: string, x0: number, x1: number, back: number, front: number, h: number): Box[] => [
  [x0 - 0.1, x0, 0, h, back, front, n + ' left wall'], [x1, x1 + 0.1, 0, h, back, front, n + ' right wall'],
  [x0, x1, 0, h, back - 0.1, back, n + ' back wall'], [x0, x1, 0, h, front, front + 0.15, n + ' front wall'],
  [x0 - 0.1, x1 + 0.1, h, h + 0.4, back - 0.1, front + 0.15, n + ' ceiling'],
];
export const SOLIDS: Box[] = [
  ...room('cabin', CAB.x0, CAB.x1, CAB.back, CAB.front, CAB.h),
  ...room('hq', HQ.x0, HQ.x1, HQ.back, HQ.front, HQ.h - 0.15),
  ...room('counter hall', HQ.x0 + CTR_DX, HQ.x1 + CTR_DX, HQ.back, HQ.front, HQ.h - 0.15),
  ...room('gate', HQ.x0 + GATE_DX, HQ.x1 + GATE_DX, HQ.back, HQ.front, HQ.h - 0.15),
  ...room('dream hall', FXR.x0, FXR.x1, FXR.back, FXR.front, FXR.h - 0.15),
  ...room('war room', HQ.x0 + WAR_DX, HQ.x1 + WAR_DX, HQ.back, HQ.front, HQ.h - 0.15),

  [BILL_P[0] - BILL_W / 2 - 0.12, BILL_P[0] + BILL_W / 2 + 0.12, 0, BILL_H + 0.1, BILL_P[2] - 0.2, BILL_P[2] + 0.1, 'loss bill'],
  [CAL_P[0] - 0.28, CAL_P[0] + 0.28, 0, 1.98, CAL_P[2] - 0.2, CAL_P[2] + 0.08, 'calendar easel'],
  [GOOSE_P[0] - 0.29, GOOSE_P[0] + 0.29, 0, GOOSE_TOP, GOOSE_P[2] - 0.23, GOOSE_P[2] + 0.23, 'goose plinth'],
  [GPOD[0] - GPOD_W / 2, GPOD[0] + GPOD_W / 2, 0, GPOD_TOP, GPOD[2] - GPOD_D / 2, GPOD[2] + GPOD_D / 2, 'gate podium'],
  [DOME_P[0] - DOME_R, DOME_P[0] + DOME_R, 0, DRUM_H, DOME_P[2] - DOME_R, DOME_P[2] + DOME_R, 'buffet drum'],
  [SHRIMP_P[0] - SHRIMP_R, SHRIMP_P[0] + SHRIMP_R, 0, SHRIMP_TOP, SHRIMP_P[2] - SHRIMP_R, SHRIMP_P[2] + SHRIMP_R, 'shrimp table'],
  [CTR[0] - CTR_W / 2, CTR[0] + CTR_W / 2, 0, CTR_TOP, CTR[2] - CTR_D / 2, CTR[2] + CTR_D / 2, 'ticket counter'],
  [WIN_P[0] - 0.55, WIN_P[0] + 0.55, 0, 2.08, CAB.back, WIN_P[2] + 0.04, 'window bay'],
  [TRAY_P[0] - 0.17, TRAY_P[0] + 0.17, 0, TRAY_TOP, TRAY_P[2] - 0.17, TRAY_P[2] + 0.17, 'tray table'],
  [DESK_P[0] - DESK_W / 2, DESK_P[0] + DESK_W / 2, 0, DESK_TOP, DESK_P[2] - DESK_D / 2, DESK_P[2] + DESK_D / 2, 'desk'],
  [FILE_P[0] - 0.4, FILE_P[0] + 0.4, 0.45, 1.5, FILE_P[2] - 0.08, FILE_P[2] + 0.06, 'file easel'],
  [CHART_P[0] - 0.46, CHART_P[0] + 0.46, 0.62, 1.44, CHART_P[2] - 0.12, CHART_P[2] + 0.08, 'chart easel'],
];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0 && !b[6].includes('ceiling'));
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
