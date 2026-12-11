// STORY cast for Short #4 (fake rooftop suburb). All ids are library characters the engine already defines; this video re-dresses
// them (only this video imports this file, so Shorts #1-#3 keep their looks). One head accessory per character, never swapped.
import {LOOKS} from '../../engine/chars/charparts';
import type {OutfitKind, Accessories} from '../../engine/chars/wardrobe';

// Art director (John Detlie): goldman as a Hollywood man: cream suit, rust neckerchief, round glasses, no fedora, no apron.
Object.assign(LOOKS.goldman, {main: '#efe2c0', second: '#a9c8d8', accent: '#c2502c', pants: '#d6c49c', shoe: '#7a4326', hair: '#4a2e1c', hairStyle: 'slick', mustache: true, apron: false});
delete (LOOKS.goldman as any).hat; delete (LOOKS.goldman as any).hatCol; delete (LOOKS.goldman as any).hatBand;
// Set painter: youngwoman in paint overalls (cream shirt, denim bib) and a red dotted headscarf.
Object.assign(LOOKS.youngwoman, {outfit: 'overalls', main: '#f1e3c4', second: '#35618e', accent: '#e8b53c', pants: '#35618e', hatCol: '#c63d34', shoe: '#5a3522'});
delete (LOOKS.youngwoman as any).dots;
// Set carpenter: man with rolled sleeves, olive-drab work shirt, rust-brown overalls, flat cap, clean shaven.
Object.assign(LOOKS.man, {main: '#8f9a68', second: '#7a4a32', accent: '#e0a638', hatCol: '#8a4a30', hatBand: '#5c2e1c', mustache: false, shoe: '#2e1e16'});

// Rooftop "resident" (s08): woman in a periwinkle house dress, bare bob (no cloche).
Object.assign(LOOKS.woman, {main: '#7f8fd0', second: '#fbf3e2', accent: '#4a5590', dots: '#f6ecd4', shoe: '#5a3522'});
delete (LOOKS.woman as any).hat; delete (LOOKS.woman as any).hatCol; delete (LOOKS.woman as any).hatBand;
// Factory floor (s09, s13): riveter = shopper2 in slate coveralls + red bandana; two floor hands = youngman and shopper.
Object.assign(LOOKS.shopper2, {outfit: 'overalls', main: '#b9c8d2', second: '#3f5f7a', accent: '#e0b040', pants: '#3f5f7a', hatCol: '#b3262e', mustache: false});
delete (LOOKS.shopper2 as any).hat; delete (LOOKS.shopper2 as any).hatBand;
Object.assign(LOOKS.youngman, {outfit: 'overalls', main: '#d8d2c0', second: '#4c6a5a', accent: '#d9a52c', pants: '#4c6a5a', hat: 'cap', hatCol: '#34465e', hatBand: '#22304a'});
Object.assign(LOOKS.shopper, {outfit: 'overalls', main: '#e4d8bc', second: '#5a5f78', accent: '#c4564a', pants: '#5a5f78', hatCol: '#c9962c'});
delete (LOOKS.shopper as any).hat; delete (LOOKS.shopper as any).hatBand; delete (LOOKS.shopper as any).dots;

// s03 roof detail: sergeant = cop in olive drab (peaked cap, mustache, stripes); soldier = preacher in fatigues + steel helmet.
Object.assign(LOOKS.cop, {main: '#7d7648', second: '#d2c49a', accent: '#e0b83e', pants: '#917f56', hatCol: '#6c663e', hatBand: '#45402a', shoe: '#4a2e1c'});
Object.assign(LOOKS.preacher, {main: '#66714a', second: '#cdc29a', accent: '#66714a', pants: '#837a56', hair: '#7a4c28', hatCol: '#58623e', hatBand: '#3a4028', shoe: '#4a2e1c'});
delete (LOOKS.preacher as any).hat;

type Fit = {outfit?: OutfitKind; accessories: Accessories; zl: number};
const Z = 10;   // head layers spread apart in depth so they never z-fight (see Short #3 fix)
export const LEAD_FIT: Fit = {accessories: {idBadge: true}, zl: Z};                         // engineer1940: work vest, flat cap, plant ID badge
export const DETLIE_FIT: Fit = {accessories: {neckerchief: '#c2502c', hat: 'none'}, zl: Z};
export const PAINTER_FIT: Fit = {accessories: {hat: 'scarf', paint: true}, zl: Z};
export const CARPENTER_FIT: Fit = {accessories: {}, zl: Z};
export const RESIDENT_FIT: Fit = {accessories: {}, zl: Z};
export const RIVETER_FIT: Fit = {accessories: {hat: 'scarf'}, zl: Z};
export const HAND_FIT: Fit = {accessories: {}, zl: Z};                                         // youngman: his own flat cap
export const SARGE_FIT: Fit = {accessories: {chevrons: true}, zl: Z};                          // cop: his own peaked cap
export const SOLDIER_FIT: Fit = {accessories: {hat: 'helmet'}, zl: Z};
export const HAND2_FIT: Fit = {accessories: {hat: 'scarf'}, zl: Z};
