// v3.5 showcase layout: open floor of the 04 pub (SetB), in front of the stools; camera looks toward the bar (-z).
import type {V3} from '../../engine/core/clock';
import type {ThumbnailSpec} from '../../engine/noxbit/thumbnail';
import {CX} from '../04_atm_glitch/layout';
export const PUB = CX.B;
export const HERO_P: V3 = [PUB - 0.4, 0, 6.2];
export const SIDE_P: V3 = [PUB + 0.4, 0, 6.2];
export const SIDE_FROM_X = PUB + 1.25;
/** side table between the two, a little in front; the cat sits on its top */
export const TABLE_P: V3 = [PUB, 0, 6.5];
export const TABLE_H = 0.6;
export const CAT_P: V3 = [TABLE_P[0], TABLE_H, TABLE_P[2]];
/** frame 0: banker + the cat on its table */
export const THUMB: ThumbnailSpec = {hero: {p: HERO_P, height: 1.3}, prop: {p: [PUB, 0.75, 6.5], size: [0.4, 0.5, 0.3]}};
