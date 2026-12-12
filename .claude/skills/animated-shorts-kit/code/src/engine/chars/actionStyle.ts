// Video-wide action / hold sizes (opt-in; set in a story's cast.ts). A LEAF module on purpose (no imports): cast.ts runs while rig.tsx /
// acting.ts are still loading (they import the story), so the knobs must live where nothing can be half-initialised.
/** ACTION SIZE: jumpH = hop height in metres, squash = how much bodies squash / stretch on jumps and hits (1 = the old amount), impact =
 *  how far a hit knocks the head and shoves the body. Defaults = the old values, so Shorts #1-#12 are unchanged.
 *  Short #13 / _template: {jumpH: 0.8, squash: 1.8, impact: 2.5} (the old moves were too small to read on a phone). */
export const ACTION_STYLE = {jumpH: 0.3, squash: 1, impact: 1};
/** HOLD SIZE: drift = how far a held pose's head tilts / body sinks while it holds (1 = the old hair-width) */
export const HOLD_STYLE = {drift: 1};
