// TEMPLATE cast: register this video's fresh characters here (never edit the engine; older Shorts must keep their looks).
// RULES (CLAUDE.md s2, s4): a new protagonist outfit every Short; ONE head accessory per character, never swapped; zl spreads face layers
// so glasses / hats never z-fight (offset 0.01-0.02 outward). Rename HERO / the ids when you copy this folder.
import {LOOKS, SHAPES, setFaceStyle, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';
import {applyOutfit} from '../../engine/chars/outfits';
// Studio v3.5 face polish for this video's whole cast: glossy eye catch-lights + crisp mouths (engine default is off so older Shorts are unchanged).
setFaceStyle({shine: true, crisp: true});
// Studio v5: the whole cast renders as STICKMEN (round white head + heavy ink outline, slim garment torso in the outfit colours, ink
// stick limbs, ball hands, tiny dark shoes). Same rig as the Capsule Hero: every act, face, brow, hat, held prop and the framing work
// unchanged. One person in another body: PersonP.model: 'capsule' | 'card'. Engine default stays 'card', so Shorts 01-11 are unchanged.
// Proportions: Object.assign(STICK, {limbR: 0.015, trx: 0.12}) here, before anything renders. Per Look: stickCol (limb ink colour),
// stickShoe (shoe colour). Costume = the silhouette: give every role its own hat / uniform (outfits.ts presets).
import {setCharModel} from '../../engine/characters/NoxbitCharacter';
setCharModel('stick');
// Studio v5 real lip sync: audio.cmd writes ./mouth.ts from the finished voice (Rhubarb); every character with `talk: true` then moves its
// mouth to the real words and shuts it in the pauses. Set talk: true only on the character who is SAYING the line (quotes, asides).
import {setMouthCues} from '../../engine/chars/lipsync';
import {MOUTH} from './mouth';
import {realOf, warp} from '../../engine/core/clock';
setMouthCues(MOUTH, realOf, warp);

// HERO: pick a fresh outfit preset (OUTFIT_ID below); append it to engine/chars/cast_history.ts when the Short ships.
export const HERO = 'tplhero' as Who;
/** OUTFIT_ID: a preset from engine/chars/outfits.ts. The CAST gate FAILS if it equals the previous Short's (chars/cast_history.ts); outfitSuggestion(2, '<your id>') in outfits.ts names the next free one. */
export const OUTFIT_ID = 'plum_vest';
applyOutfit(LOOKS, HERO, OUTFIT_ID);
(SHAPES as any).tplhero = {w: 1.05, h: 0.99, jaw: 0.06, sq: 2.3, sk: 0.015, lean: -0.014, tilt: 0.05};
// SIDEKICK: a second distinct silhouette (hat / hair / colour) so two-shots read at a glance.
export const SIDE = 'tplside' as Who;
applyOutfit(LOOKS, SIDE, 'forest_overalls');
(SHAPES as any).tplside = {w: 0.99, h: 0.99, jaw: -0.05, sq: 2.05, sk: 0.025, lean: 0.015, tilt: 0.04};

type Fit = {accessories: Accessories; zl: number};
export const HERO_FIT: Fit = {accessories: {}, zl: 10};
export const SIDE_FIT: Fit = {accessories: {}, zl: 10};


