// STORY timing helpers for s09-s12, shared by staging, props, light and overlay. Pure functions of the frame.
import {CUES, SHOT_START} from './timeline';

/** the warm-gold -> cold-blue snap: s09 opens warm, the lights flip inside the word "Over" (36.30-36.44 s) */
export const SNAP = CUES.lightSnapBlue + 4;
/** s09: the mileage odometer starts rolling / lands on 10,000,000; the cost counter starts / lands */
export const MILES_FROM = SNAP + 6, MILES_TO = CUES.tenMillionMiles + 12, COST_FROM = CUES.costCounter, COST_TO = SHOT_START.s10 - 12;
/** s10: the tall loss bill finishes unrolling / the red total lands / the executives realize */
export const BILL_TO = CUES.bill21M + 13, TOTAL_HIT = CUES.bill21M + 17, REALIZE = 1296;
/** s11: the AAirpass is snatched out of Steve's hand / is clipped upright on the podium */
export const SNATCH = CUES.ambush + 14, PLANTED = CUES.passVoided - 9;
