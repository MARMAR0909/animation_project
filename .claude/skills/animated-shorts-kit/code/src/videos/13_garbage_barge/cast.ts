// TEMPLATE cast (LOCKED LOOK, CLAUDE.md s13; never edit the engine from a video: older Shorts must keep their looks).
// HERO = Noodle 2.0, the recurring protagonist. His traits are fixed (cowlick, squint + cyan glint, wedge torso, cyan scarf, long tapered
// limbs, big cyan shoes); the ONLY thing that changes per Short is the torso colour (setNoodleOutfit below; never cyan or navy).
// SUPPORT = fresh every Short in colours and outfit. Give each supporting person their own model in stage.ts (tallCoat -> model 'clerk');
// a person without one would render as a second Noodle (gate NOODLE fails).
import {LOOKS, SHAPES, setFaceStyle, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';
import {applyOutfit} from '../../engine/chars/outfits';
import {setCharModel} from '../../engine/characters/NoxbitCharacter';
import {setNoodleOutfit, setNoodleBuild} from '../../engine/characters/NoodleCharacter';
// DIRECTING KIT (CLAUDE.md s15): the reference build: big head (~3 heads tall), chunkier body and limbs; traits unchanged
setNoodleBuild({head: 1.45, body: 1.5, limbs: 2.5, legs: 0.78, hands: 1.5, feet: 1.25});
import {tallCoat} from '../../engine/characters/ClerkCharacter';
setFaceStyle({shine: true, crisp: true});
setCharModel('noodle');
// BIG ACTIONS (CLAUDE.md s14): jumps, squash and hits sized to read on a phone (engine defaults are 0.3 m / 1 / 1)
import {ACTION_STYLE, HOLD_STYLE} from '../../engine/chars/actionStyle';
Object.assign(ACTION_STYLE, {jumpH: 0.8, squash: 1.8, impact: 2.5});
HOLD_STYLE.drift = 2.2;   // held poses visibly settle and tilt instead of freezing
// real lip sync: audio.cmd writes ./mouth.ts from the finished voice (Rhubarb); `talk: true` only on whoever SAYS the line.
import {setMouthCues} from '../../engine/chars/lipsync';
import {MOUTH} from './mouth';
import {realOf, warp} from '../../engine/core/clock';
setMouthCues(MOUTH, realOf, warp);

// ---- HERO: pick this Short's torso colour
export const HERO = 'deckhand' as Who;
/** Noodle's rain jacket this Short: mustard yellow (not coral, not cyan / navy). Torso colour only; every other trait stays as designed. */
export const NOODLE_TOP = '#D9A21B';
setNoodleOutfit(NOODLE_TOP);
/** gives the hero's scale (1.3 = ~1.85 m, matched to the set kits); the drawing itself comes from the Noodle model */
export const OUTFIT_ID = 'plum_vest';
applyOutfit(LOOKS, HERO, OUTFIT_ID, {scale: 1.3});
(SHAPES as any).deckhand = {w: 1.0, h: 0.99, jaw: 0.02, sq: 2.15, sk: 0, lean: 0, tilt: 0.06};

// ---- SUPPORT: the 'tallCoat' preset, fresh colours this Short. No real person is depicted: both are generic fictional characters.
/** the harbour official (stamps NO): dark slate-green coat, brick-red tie (NOT mustard: that is Noodle's jacket) */
export const SIDE = 'official' as Who;
export const SIDE_COAT = '#3F5B52';
tallCoat(LOOKS, SIDE, {coat: SIDE_COAT, tie: '#B5483A', shirt: '#E9EEF0', tag: 'PORT', glasses: true});
(SHAPES as any).official = {w: 1.0, h: 1.0, jaw: 0, sq: 2.1, sk: 0, lean: 0, tilt: 0};
/** the house-party host (s07 analogy): same preset, wine coat + butter shirt + a paper party hat drawn in set.tsx; never in a shot with the official */
export const HOST = 'host' as Who;
export const HOST_COAT = '#7A2E4A';
tallCoat(LOOKS, HOST, {coat: HOST_COAT, tie: '#F2C94C', shirt: '#F7EFD8', tag: 'HOST', glasses: false});
(SHAPES as any).host = {w: 1.0, h: 1.0, jaw: 0, sq: 2.1, sk: 0, lean: 0, tilt: 0};
/** main colour of every supporting character (CAST gate: must not repeat the previous Short's) */
export const SUPPORT_COLOURS = [SIDE_COAT, HOST_COAT];

type Fit = {accessories: Accessories; zl: number};
export const HERO_FIT: Fit = {accessories: {}, zl: 10};
export const SIDE_FIT: Fit = {accessories: {}, zl: 10};
export const HOST_FIT: Fit = {accessories: {}, zl: 10};
