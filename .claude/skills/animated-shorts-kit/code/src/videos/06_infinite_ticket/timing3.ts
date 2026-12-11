// STORY timing helpers for s07-s08, shared by staging and props. Pure functions of the frame.
import {CUES} from './timeline';

/** s07: the free boarding pass leaves Steve's hand / is in the stranger's hands */
export const GIVE_FROM = 835, GIVE_TO = 849;
/** s07: Steve brings out the AAirpass / starts the downward stab into the punch (lands on CUES.busPass) */
export const DRAW = CUES.busPass - 27, STAB = CUES.busPass - 8;
/** s08: the bed starts rolling / is parked beside the shrimp (just before "bed") */
export const BED_FROM = CUES.bedRollsIn - 17, BED_PARK = CUES.bedRollsIn + 2;
/** s08: how far the bed still is from its parking spot (m, to the right), with a small overshoot at the stop */
export const bedDx = (f: number) => {
  const u = Math.min(1, Math.max(0, (f - BED_FROM) / (BED_PARK - BED_FROM))), d = f - BED_PARK;
  return 1.7 * Math.pow(1 - u, 3) + (d > 0 ? 0.035 * Math.exp(-d / 4) * Math.sin(d * 0.9) : 0);
};
