// Short #8 cast (fresh outfits; presets in engine/chars/outfits.ts). ONE head accessory per character, never swapped (hat comes from the preset).
import {LOOKS, SHAPES, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';
import {applyOutfit} from '../../engine/chars/outfits';

export const OUTFIT_ID = 'mike_tweed';                 // CAST gate: must differ from the previous Short's outfit (07 = singlet_white)
export const HERO = 'mike' as Who;                     // Iron Mike Malloy: brown tweed + flat cap, permanent grin
applyOutfit(LOOKS, HERO, OUTFIT_ID);
(SHAPES as any).mike = {w: 1.08, h: 1.0, jaw: 0.08, sq: 2.3, sk: 0.015, lean: -0.014, tilt: 0.05};
export const SIDE = 'barman' as Who;                   // the broke Bronx bartender
applyOutfit(LOOKS, SIDE, 'barkeep_vest');
(SHAPES as any).barman = {w: 0.99, h: 1.0, jaw: -0.05, sq: 2.05, sk: 0.025, lean: 0.015, tilt: 0.04};
export const REG_A = 'regA' as Who, REG_B = 'regB' as Who, REG_C = 'regC' as Who;   // the three regulars (distinct hat + coat colours)
applyOutfit(LOOKS, REG_A, 'regular_navy');
applyOutfit(LOOKS, REG_B, 'regular_maroon');
applyOutfit(LOOKS, REG_C, 'regular_olive');
(SHAPES as any).regA = {w: 1.04, h: 0.98, jaw: 0.02, sq: 2.1, sk: 0.02, lean: 0.01, tilt: 0.03};
(SHAPES as any).regB = {w: 0.95, h: 1.02, jaw: -0.02, sq: 2.0, sk: 0.02, lean: -0.01, tilt: 0.04};
(SHAPES as any).regC = {w: 1.1, h: 0.97, jaw: 0.06, sq: 2.2, sk: 0.01, lean: 0.012, tilt: 0.03};

type Fit = {accessories: Accessories; zl: number};
export const HERO_FIT: Fit = {accessories: {}, zl: 10};
export const SIDE_FIT: Fit = {accessories: {}, zl: 10};
export const REG_FIT: Fit = {accessories: {}, zl: 10};
