// STORY cast for Short #3 (ATM glitch). All ids are library characters the engine already defines (youngman, goldman, cop, man, woman,
// youngwoman, shopper2, kid); the story only dresses them with the engine wardrobe (outfit + accessories), no registration needed.
import {LOOKS} from '../../engine/chars/charparts';
import type {OutfitKind, Accessories} from '../../engine/chars/wardrobe';

// Dan Saunders' own palette (no engine edit: only this video imports this file). Replaces the library youngman's mustard vest / navy pants so he
// does not look like the heroes of Shorts #1 and #2. Head, hair and skin are untouched. One look drives all three outfits:
//   casual hoodie = midnight-navy hoodie (ATM, interview room); teller = cream shirt + midnight waistcoat + gold tie (pub); suit = midnight-black jacket (penthouse).
// Pants are burgundy for contrast. The base boater is dropped: his head accessory is set only by ccessories below and never changes inside a shot.
Object.assign(LOOKS.youngman, {main: '#161c2c', second: '#efe6d2', accent: '#c9a227', pants: '#7a2e3a', shoe: '#14110f'});
delete (LOOKS.youngman as any).hat; delete (LOOKS.youngman as any).hatCol; delete (LOOKS.youngman as any).hatBand;
type Fit = {outfit: OutfitKind; accessories: Accessories; zl?: number};
export const DAN_NIGHT: Fit = {outfit: 'casual', accessories: {glasses: true, hat: 'none'}};     // Dan at the ATM at night: dark hoodie, glasses
// Same look as DAN_NIGHT, but head layers (eyes, brows, mouth, glasses) spread ~0.02 apart in depth so they never z-fight with the head card (s08-s09, f650-730)
export const DAN_NIGHT_Z: Fit = {...DAN_NIGHT, zl: 10};
export const DAN_PUB: Fit = {outfit: 'teller', accessories: {tie: true, hat: 'none'}};            // Dan the bartender: white shirt, waistcoat, bow tie
export const DAN_RICH: Fit = {outfit: 'suit', accessories: {glasses: true, hat: 'none'}};         // Dan in the penthouse: suit jacket
export const DAN_COP: Fit = {outfit: 'casual', accessories: {hat: 'none'}};                       // Dan at the police station: plain hoodie
export const MANAGER_FIT: Fit = {outfit: 'suit', accessories: {tie: true, glasses: true}};        // bank manager (goldman look)
export const OFFICER1_FIT: Fit = {outfit: 'suit', accessories: {idBadge: true, hat: 'cap'}};      // officer 1 (cop look) with a police cap
export const OFFICER2_FIT: Fit = {outfit: 'teller', accessories: {idBadge: true, hat: 'cap'}};    // officer 2 (man look) in shirt sleeves + cap
export const REGULAR_FIT: Fit = {outfit: 'casual', accessories: {}};
