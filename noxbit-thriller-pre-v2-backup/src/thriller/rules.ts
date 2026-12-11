// noxbit-thriller house rules, as code. tools/gates.mjs checks every Short
// against these (see CLAUDE.md in this folder for the written rulebook).

/** The Archivist's lantern. Also the one amber clue per story. Nothing else is amber. */
export const LANTERN = '#F2A93B';

/** Zero daylight. Sky + silhouettes live in this range. */
export const NIGHT = {
  ink: '#050811', // deepest sky / silhouettes
  navy: '#0B1220', // horizon / far silhouettes
  slate: '#141D31', // far layer, lifted only for depth
  steel: '#1F2A42', // props and rims under moonlight
  moon: '#C3CAD6', // cold moonlight: desaturated steel, never pastel
  rain: '#7F92B5',
  rimMoon: '#5B6B8C',
  windowLit: '#8E9BB3', // lit cabin windows seen from outside
};

/** Moonlit cast colours (no peach skin under the thriller lights). */
export const CAST = {
  skin: '#A39390',
  hair: '#1B1A24',
  uniform: '#22305A', // flight attendant
  coat: '#2A3045', // passengers, agent
  kid: '#33405E',
};

/** Cold moonlight key for reconstructions (Stage already gives ambient). */
export const MOONLIGHT = { color: '#8A9CC0', intensity: 2.2 };

/** The only camera moves allowed: the five in camera-moves-demo.mp4. */
export const MOVES = ['pushIn', 'pullBack', 'slide', 'tilt', 'revealCut'] as const;
export type Move = (typeof MOVES)[number] | 'caseFile';
