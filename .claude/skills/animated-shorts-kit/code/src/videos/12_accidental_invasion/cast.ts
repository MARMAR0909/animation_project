// Short #12 cast (Studio v5 stickmen). Four silhouettes, one head accessory each, never swapped:
// lieutenant = red beret | infantry = steel helmet | villager = floppy nightcap | 1868 soldier = tall plumed shako.
import {LOOKS, SHAPES, setFaceStyle, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';
import {applyOutfit} from '../../engine/chars/outfits';
setFaceStyle({shine: true, crisp: true});
import {setCharModel} from '../../engine/characters/NoxbitCharacter';
setCharModel('stick');
// real lip sync: mouth.ts is written by audio.cmd from the finished voice
import {setMouthCues} from '../../engine/chars/lipsync';
import {MOUTH} from './mouth';
import {realOf, warp} from '../../engine/core/clock';
setMouthCues(MOUTH, realOf, warp);

export const HERO = 'swisslt' as Who;
/** the CAST gate fails if this repeats the previous Short's preset; append to chars/cast_history.ts when the Short ships */
export const OUTFIT_ID = 'swiss_lieutenant';
applyOutfit(LOOKS, HERO, OUTFIT_ID);
export const INF = 'swissinf' as Who;
applyOutfit(LOOKS, INF, 'swiss_infantry');
export const VILLAGER = 'lievillager' as Who;
applyOutfit(LOOKS, VILLAGER, 'liech_villager');
export const VET = 'vet1868' as Who;
applyOutfit(LOOKS, VET, 'army_1868');
(SHAPES as any).swisslt = {w: 1.04, h: 0.99, jaw: 0.07, sq: 2.3, sk: 0.015, lean: -0.012, tilt: 0.03};
(SHAPES as any).swissinf = {w: 0.98, h: 0.99, jaw: -0.03, sq: 2.15, sk: 0.02, lean: 0.012, tilt: 0.04};
(SHAPES as any).lievillager = {w: 1.02, h: 0.98, jaw: -0.05, sq: 2.05, sk: 0.025, lean: 0.015, tilt: 0.05};
(SHAPES as any).vet1868 = {w: 1.0, h: 1.0, jaw: 0.04, sq: 2.2, sk: 0.015, lean: -0.014, tilt: 0.04};

type Fit = {accessories: Accessories; zl: number};
export const FIT: Fit = {accessories: {}, zl: 10};
