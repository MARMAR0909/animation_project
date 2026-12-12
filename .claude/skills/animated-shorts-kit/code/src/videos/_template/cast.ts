// TEMPLATE cast: the TOON CAST (CLAUDE.md s15; never edit the engine from a video: older Shorts must keep their looks).
// Everyone is built the same way (big round head over an egg body, thin ink limbs: NOODLE_CARTOON skeleton); who is who comes from the
// costume, set with setToon(): hat / hair, face, outfit kind and colours. The HERO's look is fixed except the hoodie colour (HERO_TOP).
// SUPPORT = a fresh toon look every Short (hat, face, outfit, colours). Everyone on stage needs a setToon() look (gate NOODLE).
import {LOOKS, SHAPES, setFaceStyle, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';
import {applyOutfit} from '../../engine/chars/outfits';
import {setCharModel} from '../../engine/characters/NoxbitCharacter';
import {setNoodleOutfit, setNoodleBuild, NOODLE_CARTOON} from '../../engine/characters/NoodleCharacter';
import {setToon} from '../../engine/characters/toonStyle';
setNoodleBuild(NOODLE_CARTOON);   // the toon cast's skeleton: big round head over an egg body, thin ink limbs
import {tallCoat} from '../../engine/characters/ClerkCharacter';
setFaceStyle({shine: true, crisp: true});
setCharModel('noodle');
// BIG ACTIONS (CLAUDE.md s14): jumps, squash and hits sized to read on a phone (engine defaults are 0.3 m / 1 / 1)
import {ACTION_STYLE, HOLD_STYLE} from '../../engine/chars/actionStyle';
Object.assign(ACTION_STYLE, {jumpH: 0.5, squash: 1.8, impact: 2.5});   // Short #13: 0.8 m hops left close frames at the peak
HOLD_STYLE.drift = 2.2;   // held poses visibly settle and tilt instead of freezing
// FLAT CARTOON LOOK (CLAUDE.md s14): every real 3D model (kit props, Poly Haven, Kenney) is cel-shaded to sit with the inked cast
import {MODEL_STYLE} from '../../engine/render/cinematic/CineFX';
MODEL_STYLE.toon = {shade: 0.62, sat: 1.0};
// real lip sync: audio.cmd writes ./mouth.ts from the finished voice (Rhubarb); `talk: true` only on whoever SAYS the line.
import {setMouthCues} from '../../engine/chars/lipsync';
import {MOUTH} from './mouth';
import {realOf, warp} from '../../engine/core/clock';
setMouthCues(MOUTH, realOf, warp);

// ---- HERO: pick this Short's hoodie colour (never cyan: that is his beanie; never the previous Short's)
export const HERO = 'tplhero' as Who;
export const NOODLE_TOP = '#E35D6A';
setNoodleOutfit(NOODLE_TOP);
/** THE HERO: Noxbit-cyan knit beanie with a pom-pom over dark hair tufts, a hoodie in this Short's colour, navy jeans, white sneakers,
 *  deadpan lopsided squint. Only `top` changes per Short. */
setToon(HERO, {skin: '#F5E4CF', top: NOODLE_TOP, bottom: '#3A4864', shoe: '#F3F3EE', sole: '#AEB6C0', costume: 'hoodie', accent: '#F3F3EE',
  hat: {kind: 'beanie', col: '#22D3EE', band: '#0EA5C4', pom: '#F3F3EE'}, hair: {kind: 'tufts', col: '#3A2A22'}, eyes: 'squint', glint: '#FFFFFF'});
/** gives the hero's scale (1.3 = ~1.85 m, matched to the set kits); the drawing itself comes from the Noodle model */
export const OUTFIT_ID = 'plum_vest';
applyOutfit(LOOKS, HERO, OUTFIT_ID, {scale: 1.3});
(SHAPES as any).tplhero = {w: 1.0, h: 0.99, jaw: 0.02, sq: 2.15, sk: 0, lean: 0, tilt: 0.06};

// ---- SUPPORT: a toon look per role (hat or hair = the silhouette: cap, bowler, party hat, slick / spiky / bob hair; costume suit /
// vest / shirt / hoodie; round eyes, moustache, glasses). New look every Short. tallCoat() only gives the Look its scale here.
export const SIDE = 'tplside' as Who;
export const SIDE_COAT = '#85786A';
tallCoat(LOOKS, SIDE, {coat: SIDE_COAT, tie: '#E2A72E'}, 1.36);
setToon(SIDE, {skin: '#EBD3BC', top: SIDE_COAT, bottom: '#2F2B28', shoe: '#2B2622', sole: '#141210', costume: 'suit', shirt: '#F2F2EE', tie: '#E2A72E',
  hat: {kind: 'bowler', col: '#2A2622', band: '#5B4636'}, eyes: 'round', glint: '#FFFFFF', tache: '#4A3A30'});
(SHAPES as any).tplside = {w: 1.0, h: 1.0, jaw: 0, sq: 2.1, sk: 0, lean: 0, tilt: 0};
/** main colour of every supporting character (CAST gate: must not repeat the previous Short's) */
export const SUPPORT_COLOURS = [SIDE_COAT];

type Fit = {accessories: Accessories; zl: number};
export const HERO_FIT: Fit = {accessories: {}, zl: 10};
export const SIDE_FIT: Fit = {accessories: {}, zl: 10};
