// STORY cast for Short #5. Three new ids registered by this video only (no engine edit; Shorts #1-#4 keep their looks).
// One head accessory per character, never swapped. zl spreads the face layers so glasses never z-fight.
import {LOOKS, SHAPES, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';

// Steve, the financier: emerald 1987 blazer, cream shirt, gold tie, navy trousers, round glasses, dark wavy hair, no hat.
export const STEVE = 'steve' as Who;
(LOOKS as any).steve = {skin: '#eec7a6', hair: '#3b2418', hairStyle: 'wave', outfit: 'suit', main: '#17785a', second: '#f8ecc9', accent: '#f0b72f', pants: '#27406e', glasses: true, shoe: '#6a3418'};
(SHAPES as any).steve = {w: 1.09, h: 0.98, jaw: 0.08, sq: 2.3, sk: 0.015, lean: -0.014, tilt: 0.05};
// Airline boss: silver hair, mustache, slate power suit, red tie.
export const BOSS = 'airboss' as Who;
(LOOKS as any).airboss = {skin: '#f2d2b8', hair: '#b9bcc6', hairStyle: 'part', outfit: 'suit', main: '#4b5670', second: '#f6f2e6', accent: '#c4281c', pants: '#343c52', mustache: true, shoe: '#17141a'};
(SHAPES as any).airboss = {w: 1.05, h: 1.0, jaw: 0.1, sq: 2.45, sk: -0.02, lean: -0.018, tilt: -0.05};
// Finance aide: auburn bob, mustard blazer, teal skirt suit.
export const AIDE = 'airaide' as Who;
(LOOKS as any).airaide = {skin: '#d9a982', hair: '#7a3218', hairStyle: 'bob', outfit: 'suit', main: '#c8902c', second: '#f8f2e4', accent: '#1f6f73', pants: '#2c4a5c', shoe: '#2a1a14'};
(SHAPES as any).airaide = {w: 0.99, h: 0.99, jaw: -0.05, sq: 2.05, sk: 0.025, lean: 0.015, tilt: 0.04};

// s06 random stranger at the gate: orange hoodie, red cap, jeans.
export const GUEST = 's6guest' as Who;
(LOOKS as any).s6guest = {skin: '#b98263', hair: '#1e1612', hairStyle: 'slick', hat: 'cap', hatCol: '#b9362a', outfit: 'vest', style: 'hoodie', main: '#d9722b', trim: '#a9551d', second: '#f4ead6', accent: '#2f6f73', pants: '#4a5a7a', shoe: '#e9e5da'};
(SHAPES as any).s6guest = {w: 1.02, h: 0.98, jaw: 0.02, sq: 2.2, sk: 0.02, lean: 0.012, tilt: -0.04};

// s08 analogy: Steve in pale-blue pyjamas (same face, hair and glasses; no hat).
export const SLEEPER = 's8sleeper' as Who;
(LOOKS as any).s8sleeper = {skin: '#eec7a6', hair: '#3b2418', hairStyle: 'wave', outfit: 'vest', style: 'hoodie', main: '#9cc4f0', trim: '#5f86c4', second: '#f8f4ea', accent: '#f0b72f', pants: '#7ea6d8', glasses: true, shoe: '#e9e5da'};
(SHAPES as any).s8sleeper = (SHAPES as any).steve;

// s10-s11 third executive: dark skin, slicked black hair, charcoal-navy suit, violet tie.
export const EXEC = 's10exec' as Who;
(LOOKS as any).s10exec = {skin: '#8a5a3e', hair: '#17120f', hairStyle: 'slick', outfit: 'suit', main: '#2b3450', second: '#e8eef8', accent: '#6a4ac4', pants: '#222a40', shoe: '#14121a'};
(SHAPES as any).s10exec = {w: 1.04, h: 1.02, jaw: 0.06, sq: 2.35, sk: -0.01, lean: -0.012, tilt: 0.04};

type Fit = {accessories: Accessories; zl: number};
export const EXEC_FIT: Fit = {accessories: {}, zl: 10};
export const SLEEPER_FIT: Fit = {accessories: {}, zl: 10};
export const GUEST_FIT: Fit = {accessories: {}, zl: 10};
export const STEVE_FIT: Fit = {accessories: {}, zl: 10};
export const BOSS_FIT: Fit = {accessories: {}, zl: 10};
export const AIDE_FIT: Fit = {accessories: {idBadge: true}, zl: 10};
