// 13_garbage_barge cast: the TOON CAST (CLAUDE.md s15; the user scratched Noodle for a new design like the reference cartoons).
// Everyone is built the same way (big round head over an egg body, thin ink limbs: NOODLE_CARTOON skeleton); who is who comes from the
// costume set with setToon(): hat / hair, face, outfit kind and colours. Inspired by the references' construction, never their characters.
import {LOOKS, SHAPES, setFaceStyle, type Who} from '../../engine/chars/charparts';
import type {Accessories} from '../../engine/chars/wardrobe';
import {applyOutfit} from '../../engine/chars/outfits';
import {setCharModel} from '../../engine/characters/NoxbitCharacter';
import {setNoodleOutfit, setNoodleBuild, NOODLE_CARTOON_TALL} from '../../engine/characters/NoodleCharacter';
import {setToonEyes} from '../../engine/characters/toonStyle';
import {setToon, setToonCloth, type ToonStyle} from '../../engine/characters/toonStyle';
/** 3D CLOTHES (the user: "one of my competitor's character shirts is 3D, replicate that"): round shading, the head's shadow on the
 *  shoulders, a fine weave, stitched seams, raised pockets / belts on every costume and hat */
setToonCloth({shade: 0.6, weave: 0.55, stitch: true});
setNoodleBuild(NOODLE_CARTOON_TALL);   // the toon cast's skeleton, long-body version (the user's face-off reference): round head over a tall egg body, long ink legs
import {tallCoat} from '../../engine/characters/ClerkCharacter';
setFaceStyle({shine: true, crisp: true});
setToonEyes({rest: 0.45});   // the user's reference: resting eyes half-lidded (flat lid over a dark half-oval); surprise eyes stay wide open
setCharModel('noodle');
// BIG ACTIONS (CLAUDE.md s14): jumps, squash and hits sized to read on a phone (engine defaults are 0.3 m / 1 / 1)
import {ACTION_STYLE, HOLD_STYLE} from '../../engine/chars/actionStyle';
Object.assign(ACTION_STYLE, {jumpH: 0.5, squash: 1.8, impact: 2.5});   // hop 0.8 -> 0.5 m: the camera now holds steady through a hop (takes.ts track 12), 0.8 m left the frame top
HOLD_STYLE.drift = 2.2;   // held poses visibly settle and tilt instead of freezing
// real lip sync: audio.cmd writes ./mouth.ts from the finished voice (Rhubarb); `talk: true` only on whoever SAYS the line.
import {setMouthCues} from '../../engine/chars/lipsync';
import {MOUTH} from './mouth';
import {realOf, warp} from '../../engine/core/clock';
setMouthCues(MOUTH, realOf, warp);

// ---- HERO: pick this Short's torso colour
export const HERO = 'deckhand' as Who;
/** the hero's hoodie this Short: mustard yellow (changes per Short; never cyan: that is his beanie) */
export const NOODLE_TOP = '#D9A21B';
setNoodleOutfit(NOODLE_TOP);
/** THE HERO (new design): Noxbit-cyan knit beanie with a pom-pom over dark hair tufts, a hoodie (pouch pocket + drawstrings) in this
 *  Short's colour, navy jeans, white sneakers; deadpan lopsided squint (one eye open, one half-lidded). Fixed every Short except the hoodie. */
setToon(HERO, {skin: '#F5E4CF', top: NOODLE_TOP, bottom: '#3A4864', shoe: '#F3F3EE', sole: '#AEB6C0', costume: 'hoodie', accent: '#F3F3EE',
  hat: {kind: 'beanie', col: '#22D3EE', band: '#0EA5C4', pom: '#F3F3EE'}, hair: {kind: 'tufts', col: '#3A2A22'}, eyes: 'squint', glint: null});
/** gives the hero's scale (1.3 = ~1.85 m, matched to the set kits); the drawing itself comes from the Noodle model */
export const OUTFIT_ID = 'plum_vest';
applyOutfit(LOOKS, HERO, OUTFIT_ID, {scale: 1.3});
(SHAPES as any).deckhand = {w: 1.0, h: 0.99, jaw: 0.02, sq: 2.15, sk: 0, lean: 0, tilt: 0.06};

// ---- SUPPORT: the 'tallCoat' preset, fresh colours this Short. No real person is depicted: both are generic fictional characters.
/** the harbour official (stamps NO): slate-green suit + peaked cap, brick-red tie, grey moustache, glasses */
export const SIDE = 'official' as Who;
export const SIDE_COAT = '#3F5B52';
tallCoat(LOOKS, SIDE, {coat: SIDE_COAT, tie: '#B5483A', shirt: '#E9EEF0', tag: 'PORT', glasses: true}, 1.38);   // the Look gives the scale
setToon(SIDE, {skin: '#EBD3BC', top: SIDE_COAT, bottom: '#26322F', shoe: '#2B2622', sole: '#141210', costume: 'suit', shirt: '#E9EEF0', tie: '#B5483A',
  hat: {kind: 'cap', col: '#2E4842', band: '#1B2724', badge: '#E3C46A'}, eyes: 'round', glint: null, tache: '#7A7A7A', specs: '#2A2A2A'});
(SHAPES as any).official = {w: 1.0, h: 1.0, jaw: 0, sq: 2.1, sk: 0, lean: 0, tilt: 0};
/** the house-party host (s07 analogy): wine vest + butter bow tie + a striped paper party hat; never in a shot with the official */
export const HOST = 'host' as Who;
export const HOST_COAT = '#7A2E4A';
tallCoat(LOOKS, HOST, {coat: HOST_COAT, tie: '#F2C94C', shirt: '#F7EFD8', tag: 'HOST', glasses: false}, 1.33);
setToon(HOST, {skin: '#F0D8C0', top: HOST_COAT, bottom: '#2C2836', shoe: '#3A2A22', sole: '#140F0C', costume: 'vest', shirt: '#F7EFD8', tie: '#F2C94C',
  hat: {kind: 'party', col: '#F2C94C', stripe: '#38BDF8', pom: '#E35D6A'}, hair: {kind: 'slick', col: '#2A2A2E'}, eyes: 'round', glint: null});
(SHAPES as any).host = {w: 1.0, h: 1.0, jaw: 0, sq: 2.1, sk: 0, lean: 0, tilt: 0};
/** main colour of every supporting character (CAST gate: must not repeat the previous Short's) */
export const SUPPORT_COLOURS = [SIDE_COAT, HOST_COAT];

// ---- EXTRAS (background people, bg: true): the competitor's scenes are never empty. Same toon build, their own costumes; nobody wears the
// hero's beanie or hoodie, no two share a head shape + colour in one shot. Party guests (s07), dock workers (harbour), a dog walker (park).
const extra = (who: string, scale: number, t: ToonStyle) => { tallCoat(LOOKS, who as Who, {coat: t.top, tie: t.tie ?? t.top, shirt: t.shirt ?? '#EEE', tag: '', glasses: !!t.specs}, scale);
  setToon(who, t); (SHAPES as any)[who] = {w: 1.0, h: 1.0, jaw: 0, sq: 2.1, sk: 0, lean: 0, tilt: 0}; return who as Who; };
const SK = {skin: '#F0D8C0', glint: null, eyes: 'round' as const};
export const GUESTS = [
  extra('guestA', 1.27, {...SK, skin: '#E8C9A8', top: '#3E78A8', bottom: '#2F3440', shoe: '#2A2420', sole: '#120E0C', costume: 'shirt', hair: {kind: 'spiky', col: '#2B1D16'}, cloth: {print: {kind: 'stripes', col: '#335F86'}}}),
  extra('guestB', 1.24, {...SK, top: '#2F7A5E', bottom: '#2A2C33', shoe: '#5A2E22', sole: '#1A0E0A', costume: 'vest', shirt: '#F1E8D8', tie: '#D9573B', hair: {kind: 'bob', col: '#B8692E'},
    hat: {kind: 'party', col: '#5BC0A8', stripe: '#F4F1E8', pom: '#F2C94C'}}),
  extra('guestC', 1.33, {...SK, skin: '#D9B28E', top: '#8A78C0', bottom: '#24222E', shoe: '#1E1C22', sole: '#0C0B0E', costume: 'suit', shirt: '#EDEAF2', tie: '#E0B43A', hat: {kind: 'bowler', col: '#2A2A2E', band: '#6B5B95'}, tache: '#3A2A22',
    cloth: {print: {kind: 'dots', col: '#6E5E98'}}}),
  // three more for the hallway face-off (s07): the guests line both walls like the reference's rows of extras
  extra('guestD', 1.25, {...SK, skin: '#C99872', top: '#B8863B', bottom: '#2E2A28', shoe: '#3A2A22', sole: '#140F0C', costume: 'shirt', hair: {kind: 'tufts', col: '#1E1612'}, hat: {kind: 'party', col: '#E05A6A', stripe: '#F4F1E8', pom: '#38BDF8'}}),
  extra('guestE', 1.3, {...SK, top: '#3D4E7A', bottom: '#24242C', shoe: '#5A2E22', sole: '#1A0E0A', costume: 'vest', shirt: '#EDE6D6', tie: '#E0B43A', hair: {kind: 'slick', col: '#5A3A22'}, specs: '#2A2A2A'}),
  extra('guestF', 1.22, {...SK, skin: '#E6C2A0', top: '#8E3B52', bottom: '#2A2630', shoe: '#2B2622', sole: '#141210', costume: 'shirt', hair: {kind: 'bob', col: '#2B1D16'}, cloth: {print: {kind: 'check', col: '#6E2A3E'}}}),
];
export const DOCKERS = [
  extra('dockerA', 1.32, {...SK, top: '#C8553D', bottom: '#33404E', shoe: '#3A2A22', sole: '#140F0C', costume: 'vest', shirt: '#3B4A5A', tie: '#C8553D', hat: {kind: 'cap', col: '#2E3A4A', band: '#C8553D'}}),
  extra('dockerB', 1.29, {...SK, skin: '#E2C09C', top: '#5C6E8A', bottom: '#2C3038', shoe: '#2B2622', sole: '#141210', costume: 'shirt', hair: {kind: 'slick', col: '#8C8C8C'}, tache: '#8C8C8C',
    cloth: {print: {kind: 'check', col: '#2E3A55'}}}),
];
export const WALKER = extra('walker', 1.26, {...SK, top: '#4F6D7A', bottom: '#3B3530', shoe: '#E8E4DA', sole: '#9C978C', costume: 'shirt', hair: {kind: 'bob', col: '#3A2A22'}, specs: '#2A2A2A',
  cloth: {print: {kind: 'stripes', col: '#E7E2D6'}}});
export const EXTRA_FIT = {accessories: {} as Accessories, zl: 10};

type Fit = {accessories: Accessories; zl: number};
export const HERO_FIT: Fit = {accessories: {}, zl: 10};
export const SIDE_FIT: Fit = {accessories: {}, zl: 10};
export const HOST_FIT: Fit = {accessories: {}, zl: 10};
