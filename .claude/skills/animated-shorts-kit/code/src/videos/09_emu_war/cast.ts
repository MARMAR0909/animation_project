// Short #9 cast (1932 Emu War). Outfit presets from engine/chars/outfits.ts (CAST gate: HERO outfit must differ from the previous Short's).
// ONE head accessory per character (hat in the preset), zl 10-20 = 0.01-0.02 layer offset. Append OUTFIT_ID to chars/cast_history.ts when the Short ships.
// Rig has no slouch-hat kind: khaki fedora (military) / straw boater (farmer) stand in for it.
import {LOOKS, SHAPES, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';
import {applyOutfit} from '../../engine/chars/outfits';

export const OUTFIT_ID = 'khaki_major';
/** Major G.P.W. Meredith, the hero: khaki tunic, pale hat, moustache. */
export const HERO = 'meredith' as Who;
applyOutfit(LOOKS, HERO, OUTFIT_ID);
(SHAPES as any).meredith = {w: 1.07, h: 0.99, jaw: 0.07, sq: 2.3, sk: 0.015, lean: -0.014, tilt: 0.05};
/** The wide-eyed rank-and-file soldier (frame 0 thumbnail, s01, s04 viewer). Also the generic second slot of the later shots. */
export const SIDE = 'digger' as Who;
applyOutfit(LOOKS, SIDE, 'khaki_soldier');
(SHAPES as any).digger = {w: 0.99, h: 1.0, jaw: -0.05, sq: 2.05, sk: 0.025, lean: 0.015, tilt: 0.04};
/** The 1932 wheat farmer (s02). */
export const FARMER = 'farmer' as Who;
applyOutfit(LOOKS, FARMER, 'outback_farmer');
(SHAPES as any).farmer = {w: 1.04, h: 0.98, jaw: 0.03, sq: 2.15, sk: 0.02, lean: 0.01, tilt: 0.03};

type Fit = {accessories: Accessories; zl: number};
export const HERO_FIT: Fit = {accessories: {}, zl: 10};
export const SIDE_FIT: Fit = {accessories: {}, zl: 12};
export const FARMER_FIT: Fit = {accessories: {}, zl: 14};
