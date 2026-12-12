// TOON CAST (CLAUDE.md s15, default from Short #13 on the user's request "scratch noodle, just make a new design like the references").
// Every character is built the same way, like the reference cartoons: a big round head (~45 % of the height) sitting OVER the top of an
// upright egg body, no neck, thin ink arms and legs, small shoes. WHO someone is comes from the costume: hat / hair, face (eyes, moustache,
// glasses), outfit kind and colours. Inspired by the references' construction, never their characters: no copied hats, hair or outfits.
// Drawn by the Noodle renderer (engine characters/NoodleCharacter, model 'noodle') with the NOODLE_CARTOON skeleton; a person whose `who`
// has a TOON style gets that look instead of Noodle's (no cowlick, no scarf, own shoes / glint / mitts). Leaf module: no engine imports.

export type ToonHat =
  | {kind: 'beanie'; col: string; band: string; pom?: string}          // knit hat with a folded band (+ pom-pom)
  | {kind: 'cap'; col: string; band: string; badge?: string}           // peaked uniform cap (port official, conductor, guard)
  | {kind: 'party'; col: string; stripe: string; pom?: string}         // paper cone party hat, tilted
  | {kind: 'bowler'; col: string; band: string};                       // round bowler
export type ToonHair = {kind: 'tufts' | 'slick' | 'bob' | 'spiky'; col: string};
export type ToonCostume = 'hoodie' | 'shirt' | 'suit' | 'vest';
export type ToonStyle = {
  skin: string;            // head + hands
  top: string;             // the outfit (hoodie / shirt / jacket / vest)
  bottom: string;          // trousers (the egg below the hips)
  shoe: string; sole: string;
  costume: ToonCostume;
  /** suit / vest: shirt colour under the V; tie (suit) or bow tie (vest) colour */
  shirt?: string; tie?: string;
  /** small accent (hoodie strings, buttons, pocket pen) */
  accent?: string;
  hat?: ToonHat; hair?: ToonHair;
  /** 'squint' = one eye open, one half-lidded (the hero's deadpan); 'round' = both eyes open the same */
  eyes: 'squint' | 'round';
  /** eye catch-light colour; null = none */
  glint: string | null;
  tache?: string;          // moustache colour
  specs?: string;          // glasses frame colour
  mitt?: string;           // hands (default = skin)
  /** CLOTH: painted fabric volume for this person (merged over setToonCloth's default); unset + no default = the flat look */
  cloth?: ToonCloth;
  /** resting eyelid for this person (0 open .. ~0.6 heavy), over setToonEyes' default; see TOON_EYES */
  lidRest?: number;
};
/** EYES (opt-in, Short #13 from the user's reference): ordinary open eyes rest HALF-LIDDED (a flat lid over a dark half-oval, the knowing
 *  deadpan look); surprise ('wide'), happy arcs, closed and blinks are unchanged. 0 = the old fully open eyes (every Short that never calls it). */
export const TOON_EYES: {rest: number} = {rest: 0};
export const setToonEyes = (o: {rest: number}) => { TOON_EYES.rest = o.rest; };
/** CLOTH (opt-in, from Short #13 "make the clothes 3D like the references"): the costume reads as fabric over a round body instead of a
 *  flat colour: `shade` soft round shading (lit centre, darker edges, the head's shadow on the shoulders; 0..1, ~0.5), `weave` a fine
 *  cloth grain (0..1, ~0.5), `stitch` dashed seams (side seams, waistband, pocket, hat panels), raised pockets / belts / ties (a small drop
 *  shadow), `print` an all-over pattern on the top (dots / stripes / check, in `col`). Shorts that never call setToonCloth are unchanged. */
export type ToonCloth = {shade?: number; weave?: number; stitch?: boolean; print?: {kind: 'dots' | 'stripes' | 'check'; col: string}};
export const TOON_CLOTH: {all: ToonCloth | null} = {all: null};
/** cast.ts: the cloth look for every toon person (each can add / override with its own `cloth`) */
export const setToonCloth = (c: ToonCloth | null) => { TOON_CLOTH.all = c; };
/** the cloth in effect for a style (null = flat) */
export const clothOf = (s: ToonStyle | null): ToonCloth | null => (!s ? null : s.cloth || TOON_CLOTH.all ? {...(TOON_CLOTH.all ?? {}), ...(s.cloth ?? {})} : null);
export const TOON: Record<string, ToonStyle> = {};
/** cast.ts: give `who` its toon look (call once per character, before anything renders) */
export const setToon = (who: string, s: ToonStyle) => { TOON[who] = s; };
export const toonOf = (who?: string): ToonStyle | null => (who !== undefined && TOON[who]) || null;
