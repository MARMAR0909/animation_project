// v3.5 showcase cast: the two new outfit presets + face polish (glossy eyes, crisp mouths).
import {LOOKS, SHAPES, setFaceStyle, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';
import {applyOutfit} from '../../engine/chars/outfits';
setFaceStyle({shine: true, crisp: true});

export const OUTFIT_ID = 'suitTie';
export const HERO = 'banker' as Who;
applyOutfit(LOOKS, HERO, OUTFIT_ID);
(SHAPES as any).banker = {w: 1.04, h: 1.0, jaw: 0.04, sq: 2.2, sk: 0.015, lean: -0.012, tilt: 0.04};
export const SIDE = 'detective' as Who;
applyOutfit(LOOKS, SIDE, 'trenchCoat');
(SHAPES as any).detective = {w: 0.99, h: 1.0, jaw: -0.04, sq: 2.05, sk: 0.02, lean: 0.012, tilt: 0.04};

export const FIT: {accessories: Accessories; zl: number} = {accessories: {}, zl: 10};
