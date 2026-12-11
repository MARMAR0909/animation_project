// Short #10 cast: three Capsule Heroes. One head accessory each: bureaucrat = glasses, DJ = vintage headphones, admiral = white peaked cap.
import {LOOKS, SHAPES, setFaceStyle, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';
import {applyOutfit} from '../../engine/chars/outfits';
import {setCharModel} from '../../engine/characters/NoxbitCharacter';
setFaceStyle({shine: true, crisp: true});
setCharModel('capsule');

/** protagonist (CAST gate) */
export const OUTFIT_ID = 'pirate_dj';
export const DJ = 'dj' as Who;
applyOutfit(LOOKS, DJ, OUTFIT_ID);
(SHAPES as any).dj = {w: 1.04, h: 1.0, jaw: 0.02, sq: 2.2, sk: 0.015, lean: -0.012, tilt: 0.05};
export const BUREAU = 'bureau' as Who;
applyOutfit(LOOKS, BUREAU, 'bbc_pinstripe');
(SHAPES as any).bureau = {w: 0.96, h: 1.04, jaw: -0.06, sq: 2.05, sk: 0.02, lean: 0.01, tilt: 0.02};
export const ADMIRAL = 'admiral' as Who;
applyOutfit(LOOKS, ADMIRAL, 'navy_admiral');
(SHAPES as any).admiral = {w: 1.1, h: 0.98, jaw: 0.1, sq: 2.4, sk: 0.01, lean: 0, tilt: 0.03};

export const TEEN = 'teen' as Who;
applyOutfit(LOOKS, TEEN, 'teen_pyjamas');
(SHAPES as any).teen = {w: 1.06, h: 0.96, jaw: -0.02, sq: 2.15, sk: 0.01, lean: 0, tilt: 0.04};
export const COP_A = 'copa' as Who;
applyOutfit(LOOKS, COP_A, 'london_bobby');
(SHAPES as any).copa = {w: 1.02, h: 1.02, jaw: 0.06, sq: 2.3, sk: 0.01, lean: 0, tilt: 0.02};
export const COP_B = 'copb' as Who;
applyOutfit(LOOKS, COP_B, 'london_bobby');
(LOOKS as any).copb = {...(LOOKS as any).copb, skin: '#c99272', mustache: false};
(SHAPES as any).copb = {w: 0.95, h: 1.05, jaw: -0.04, sq: 2.1, sk: 0.015, lean: 0, tilt: 0.02};

export const FIT: {accessories: Accessories; zl: number} = {accessories: {}, zl: 10};
