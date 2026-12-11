// STORY cast additions. The library lists `baker`, `nurse` and `banker` but the engine's LOOKS / SHAPES do not
// define them, so the story registers them here (no engine edit). In the Full tier this import resolves to chars_full.
import {LOOKS, SHAPES, type Who} from '../../engine/chars/charparts';

export const BAKER = 'baker' as Who;
(LOOKS as any).baker = {skin: '#fbe6d8', hair: '#8a4a22', hairStyle: 'wave', outfit: 'dress', main: '#e0708c', second: '#f4ead6', accent: '#a83a58',
  dots: '#f8cdd6', apron: true, scale: 0.97, shoe: '#7a3b22'};
(SHAPES as any).baker = {w: 1.02, h: 0.98, jaw: 0.04, sq: 2.05, sk: 0.025, lean: 0.012, tilt: 0.0};

export const NURSE = 'nurse' as Who;   // white cloche with teal band, white dress, teal trim; round egg
(LOOKS as any).nurse = {skin: '#f8e6d6', hair: '#6a3a22', hairStyle: 'bob', hat: 'cloche', hatCol: '#f6f2ea', hatBand: '#2f8a86', outfit: 'dress', main: '#f1ede4', second: '#2f8a86', accent: '#2f8a86',
  shoe: '#e4ded2'};
(SHAPES as any).nurse = {w: 1.0, h: 0.99, jaw: -0.05, sq: 2.0, sk: -0.025, lean: -0.012, tilt: 0.12};

export const BANKER = 'banker' as Who;   // black fedora, grey suit, red tie, mustache; squarish, leans back
(LOOKS as any).banker = {skin: '#f2d6bd', hair: '#2a2024', hairStyle: 'part', hat: 'fedora', hatCol: '#222028', hatBand: '#55505c', outfit: 'suit', main: '#85878f', second: '#f4ead6', accent: '#c4241c',
  pants: '#6a6c76', mustache: true, shoe: '#1a1618'};
(SHAPES as any).banker = {w: 1.04, h: 0.98, jaw: 0.09, sq: 2.4, sk: -0.02, lean: -0.026, tilt: -0.1};
