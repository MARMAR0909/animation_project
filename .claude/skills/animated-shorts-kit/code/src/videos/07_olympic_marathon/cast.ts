// Short #7 cast (1904 marathon). Outfit presets from engine/chars/outfits.ts (CAST gate: HERO outfit must differ from Short #5's teal_blazer).
// ONE head accessory per character (hat in the preset), zl 10-20 = 0.01-0.02 layer offset. Append OUTFIT_ID to chars/cast_history.ts when the Short ships.
import {LOOKS, SHAPES, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';
import {applyOutfit} from '../../engine/chars/outfits';

export const OUTFIT_ID = 'singlet_white';
/** Thomas Hicks, the hero: white singlet, dark shorts, mustache. */
export const HERO = 'hicks' as Who;
applyOutfit(LOOKS, HERO, OUTFIT_ID);
(SHAPES as any).hicks = {w: 1.05, h: 0.99, jaw: 0.06, sq: 2.3, sk: 0.015, lean: -0.014, tilt: 0.05};
/** Fred Lorz (cheater): red singlet. Also the "side" cast member of the template shots. */
export const SIDE = 'lorz' as Who;
applyOutfit(LOOKS, SIDE, 'singlet_red');
(SHAPES as any).lorz = {w: 0.99, h: 0.99, jaw: -0.05, sq: 2.05, sk: 0.025, lean: 0.015, tilt: 0.04};
/** South African runner (Len Tau): green singlet. */
export const SAFR = 'tau' as Who;
applyOutfit(LOOKS, SAFR, 'singlet_green');
(SHAPES as any).tau = {w: 0.96, h: 1.0, jaw: 0.02, sq: 2.1, sk: 0.02, lean: 0.01, tilt: 0.03};
/** The two trainers (boater / fedora) and the race organizer (dark suit). */
export const TRAINER1 = 'trainer1' as Who;
applyOutfit(LOOKS, TRAINER1, 'trainer_brown');
(SHAPES as any).trainer1 = {w: 1.08, h: 0.98, jaw: 0.04, sq: 2.2, sk: 0.02, lean: 0.0, tilt: 0.03};
export const TRAINER2 = 'trainer2' as Who;
applyOutfit(LOOKS, TRAINER2, 'trainer_grey');
(SHAPES as any).trainer2 = {w: 0.97, h: 1.02, jaw: -0.02, sq: 2.0, sk: 0.02, lean: 0.01, tilt: 0.02};
export const ORGANIZER = 'sullivan' as Who;
applyOutfit(LOOKS, ORGANIZER, 'organizer_black');
(SHAPES as any).sullivan = {w: 1.1, h: 0.97, jaw: 0.07, sq: 2.35, sk: 0.015, lean: -0.01, tilt: 0.04};

type Fit = {accessories: Accessories; zl: number};
export const HERO_FIT: Fit = {accessories: {}, zl: 10};
export const SIDE_FIT: Fit = {accessories: {}, zl: 12};
export const SAFR_FIT: Fit = {accessories: {}, zl: 14};
export const TRAINER1_FIT: Fit = {accessories: {}, zl: 16};
export const TRAINER2_FIT: Fit = {accessories: {}, zl: 18};
export const ORGANIZER_FIT: Fit = {accessories: {}, zl: 20};
