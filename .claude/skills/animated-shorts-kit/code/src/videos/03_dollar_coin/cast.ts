// STORY cast additions for Short #2. The engine's LOOKS / SHAPES define 13 of the 20 library characters; the story registers
// the missing ones it needs here (no engine edit). In the Full tier this import resolves to chars_full.
import {LOOKS, SHAPES, type Who} from '../../engine/chars/charparts';
import type {OutfitKind, Accessories} from '../../engine/chars/wardrobe';

export const BANKER = 'banker' as Who;   // the Mint official: black fedora, grey suit, red tie, mustache
(LOOKS as any).banker = {skin: '#f2d6bd', hair: '#2a2024', hairStyle: 'part', hat: 'fedora', hatCol: '#222028', hatBand: '#55505c', outfit: 'suit', main: '#85878f', second: '#f4ead6', accent: '#c4241c',
  pants: '#6a6c76', mustache: true, shoe: '#1a1618'};
(SHAPES as any).banker = {w: 1.04, h: 0.98, jaw: 0.09, sq: 2.4, sk: -0.02, lean: -0.026, tilt: -0.1};

export const TELLER = 'teller' as Who;   // bank teller: green cap, round glasses, waistcoat
(LOOKS as any).teller = {skin: '#f6dcc4', hair: '#4a3626', hairStyle: 'part', hat: 'cap', hatCol: '#2f6f53', hatBand: '#1f4a37', outfit: 'vest', main: '#e9dfc4', second: '#f4ead6', accent: '#2f6f53',
  pants: '#3a3f4e', glasses: true, shoe: '#2a1d1a'};
(SHAPES as any).teller = {w: 1.01, h: 0.99, jaw: 0.02, sq: 2.1, sk: 0.02, lean: 0.01, tilt: 0.06};

// WARDROBE per role (engine wardrobe props, spread into each PersonP in stage.ts)
type Fit = {outfit: OutfitKind; accessories: Accessories};
export const HACKER_FIT: Fit = {outfit: 'casual', accessories: {glasses: true}};                 // travel hacker: hoodie + glasses
export const TELLER_FIT: Fit = {outfit: 'teller', accessories: {tie: true}};                      // bank teller: collared shirt + vest + tie
export const MINT_FIT: Fit = {outfit: 'suit', accessories: {idBadge: true}};                      // U.S. Mint official: suit + ID badge
